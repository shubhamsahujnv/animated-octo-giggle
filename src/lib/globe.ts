import * as THREE from "three";
import {
  ATMOS_FRAG,
  ATMOS_VERT,
  GLOBE_FRAG,
  GLOBE_VERT,
} from "./shaders";

/* ── Tunables ─────────────────────────────────────────────────────────── */
const MASK_W = 512;
const MASK_H = 256;
/** Brush half-size in mask pixels. */
const BRUSH_R = 24;
/** Seconds for a stamp to decay by 1/e. */
const FADE_TAU = 1.9;
/** Stamps weaker than this are dropped. */
const MIN_ALPHA = 0.004;
/** Hard cap so a fast cursor can never stall the frame. */
const MAX_STAMPS = 170;
/** Spacing along the cursor path, as a fraction of the brush radius. */
const STEP_FRAC = 0.42;
const STRENGTH_MOVE = 0.55;
const STRENGTH_REST = 0.3;
/** Resting cadence, seconds. */
const REST_EVERY = 0.05;
/** How much permanent canopy a full session of painting can earn. */
const RESTORE_CAP = 0.34;
const RESTORE_PER_STAMP = 0.0016;

/** Base spin, radians per second. */
const SPIN = 0.045;
/** How much the spin eases over land and hurries over the Pacific. */
const SPIN_SHAPE = 0.5;
/** Phase of the fastest point, tuned to the middle of the empty Pacific. */
const SPIN_FAST_AT = 1.25;

const CAMERA_Z = 3.15;
const GLOBE_RADIUS = 1;

/** Downscale used when reading the Earth map back for per-vertex relief. */
const RELIEF_W = 1024;
const RELIEF_H = 512;

type Stamp = { x: number; y: number; strength: number; born: number };

export type GlobeHandle = {
  render: (nowSeconds: number, zoom: number, pixelBlock: number) => void;
  /** 0 while the hero fills the screen, 1 once it has scrolled away. */
  setScroll: (progress: number) => void;
  resize: () => void;
  setPointer: (clientX: number, clientY: number) => void;
  clearPointer: () => void;
  /** 0 → 1: permanent canopy earned so far. */
  getRestored: () => number;
  compile: () => void;
  dispose: () => void;
};

function makeBrush(radius: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = radius * 2;
  const g = c.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(radius, radius, 0, radius, radius, radius);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.45, "rgba(255,255,255,0.85)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, radius * 2, radius * 2);
  }
  return c;
}

function makeDot(size: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (g) {
    const r = size / 2;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(255,255,255,0.75)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return c;
}

/** Reads land coverage out of the Earth map, once, into a vertex attribute.
 *  Cheaper and more portable than a vertex texture fetch, and the geometry
 *  never changes, so it only has to happen at build time. */
function bakeLandAttribute(
  geo: THREE.SphereGeometry,
  image: CanvasImageSource,
): THREE.BufferAttribute {
  const uv = geo.getAttribute("uv");
  const land = new Float32Array(uv.count);

  const c = document.createElement("canvas");
  c.width = RELIEF_W;
  c.height = RELIEF_H;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return new THREE.BufferAttribute(land, 1);

  ctx.drawImage(image, 0, 0, RELIEF_W, RELIEF_H);
  const px = ctx.getImageData(0, 0, RELIEF_W, RELIEF_H).data;

  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const x = Math.min(RELIEF_W - 1, Math.max(0, Math.round(u * (RELIEF_W - 1))));
    // The texture is sampled flipped, so the attribute has to match.
    const y = Math.min(RELIEF_H - 1, Math.max(0, Math.round((1 - v) * (RELIEF_H - 1))));
    land[i] = px[(y * RELIEF_W + x) * 4] / 255;
  }

  return new THREE.BufferAttribute(land, 1);
}

export function createGlobe(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  opts: { reducedMotion: boolean; fullCanopy: boolean; earth: THREE.Texture },
): GlobeHandle {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, CAMERA_Z);

  /* ── Regeneration mask ──────────────────────────────────────────────── */
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = MASK_W;
  maskCanvas.height = MASK_H;
  const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: false });
  const maskTexture = new THREE.CanvasTexture(maskCanvas);
  maskTexture.wrapS = THREE.RepeatWrapping;
  maskTexture.wrapT = THREE.ClampToEdgeWrapping;
  maskTexture.minFilter = THREE.LinearFilter;
  maskTexture.magFilter = THREE.LinearFilter;
  maskTexture.generateMipmaps = false;

  if (maskCtx && opts.fullCanopy) {
    maskCtx.fillStyle = "#fff";
    maskCtx.fillRect(0, 0, MASK_W, MASK_H);
    maskTexture.needsUpdate = true;
  }

  const brush = makeBrush(BRUSH_R);
  let stamps: Stamp[] = [];
  let restored = 0;

  /* ── Planet ─────────────────────────────────────────────────────────── */
  const globeGroup = new THREE.Group();
  scene.add(globeGroup);

  const earth = opts.earth;
  earth.colorSpace = THREE.NoColorSpace; // packed data, not a picture
  earth.wrapS = THREE.RepeatWrapping;
  earth.wrapT = THREE.ClampToEdgeWrapping;
  earth.minFilter = THREE.LinearMipmapLinearFilter;
  earth.magFilter = THREE.LinearFilter;
  earth.generateMipmaps = true;
  earth.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  earth.needsUpdate = true;

  const uniforms = {
    uEarth: { value: earth },
    uMask: { value: maskTexture },
    uRestore: { value: 0 },
    uTime: { value: 0 },
    uOctaves: { value: 5 },
    uLines: { value: 0.22 },
    uLight: { value: new THREE.Vector3(0.75, 0.55, 0.78).normalize() },
  };

  const globeGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 192, 128);
  const earthImage = earth.image as CanvasImageSource | undefined;
  if (earthImage) {
    globeGeo.setAttribute("aLand", bakeLandAttribute(globeGeo, earthImage));
  } else {
    globeGeo.setAttribute(
      "aLand",
      new THREE.BufferAttribute(new Float32Array(globeGeo.getAttribute("uv").count), 1),
    );
  }
  const globeMat = new THREE.ShaderMaterial({
    vertexShader: GLOBE_VERT,
    fragmentShader: GLOBE_FRAG,
    uniforms,
  });
  const globe = new THREE.Mesh(globeGeo, globeMat);
  globeGroup.add(globe);

  // Raycast against the undisplaced sphere — cheap and accurate enough.
  const pickGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 48, 32);
  const pickMesh = new THREE.Mesh(
    pickGeo,
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  globeGroup.add(pickMesh);

  const atmosUniforms = {
    uColor: { value: new THREE.Color(0x8fd0a3) },
    uStrength: { value: 0.95 },
  };
  const atmosGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.085, 64, 48);
  const atmos = new THREE.Mesh(
    atmosGeo,
    new THREE.ShaderMaterial({
      vertexShader: ATMOS_VERT,
      fragmentShader: ATMOS_FRAG,
      uniforms: atmosUniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false,
    }),
  );
  globeGroup.add(atmos);

  /* ── Orbiting credit motes ──────────────────────────────────────────── */
  const MOTES = 900;
  const motePos = new Float32Array(MOTES * 3);
  const moteSize = new Float32Array(MOTES);
  for (let i = 0; i < MOTES; i++) {
    const a = Math.random() * Math.PI * 2;
    const band = 1.20 + Math.pow(Math.random(), 2.2) * 0.46;
    const tilt = (Math.random() - 0.5) * 0.10;
    motePos[i * 3] = Math.cos(a) * band;
    motePos[i * 3 + 1] = tilt * band + (Math.random() - 0.5) * 0.04;
    motePos[i * 3 + 2] = Math.sin(a) * band;
    moteSize[i] = 0.004 + Math.random() * 0.012;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute("size", new THREE.BufferAttribute(moteSize, 1));

  const moteTex = new THREE.CanvasTexture(makeDot(64));
  moteTex.colorSpace = THREE.SRGBColorSpace;

  const moteMat = new THREE.PointsMaterial({
    size: 0.022,
    map: moteTex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    color: new THREE.Color(0xe2ff4d),
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.rotation.z = 0.46;
  motes.rotation.x = 0.1;
  globeGroup.add(motes);

  /* ── Layout ─────────────────────────────────────────────────────────── */
  let cssW = 1;
  let cssH = 1;
  let dpr = 1;
  let lastBlock = -1;
  let baseScale = 1;
  let baseY = 0;
  let scroll = 0;

  function layout() {
    const rect = host.getBoundingClientRect();
    cssW = Math.max(1, rect.width);
    cssH = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    camera.aspect = cssW / cssH;
    camera.updateProjectionMatrix();

    const narrow = cssW < 1024;
    // The planet sits low, cropped by the fold, so the headline keeps clear sky.
    baseScale = narrow ? 0.62 : 0.88;
    baseY = narrow ? -0.56 : -0.8;

    uniforms.uOctaves.value = narrow || dpr > 1.5 ? 4 : 5;
    // The coast hairline turns to mush on a small globe, so ease it off.
    uniforms.uLines.value = narrow ? 0.12 : 0.22;
    lastBlock = -1;
  }
  layout();

  /* ── Pointer → mask ─────────────────────────────────────────────────── */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hasPointer = false;
  let pointerClient: { x: number; y: number } | null = null;
  let lastUv: { x: number; y: number } | null = null;
  let travel = 0;
  let lastRest = 0;
  let pointerMoved = false;

  function setPointer(clientX: number, clientY: number) {
    pointerClient = { x: clientX, y: clientY };
    hasPointer = true;
    pointerMoved = true;
  }

  function clearPointer() {
    hasPointer = false;
    pointerClient = null;
    lastUv = null;
    travel = 0;
  }

  function addStamp(x: number, y: number, strength: number, now: number) {
    stamps.push({ x, y, strength, born: now });
    if (stamps.length > MAX_STAMPS) stamps.splice(0, stamps.length - MAX_STAMPS);
    restored = Math.min(RESTORE_CAP, restored + RESTORE_PER_STAMP);
  }

  function sampleUv(): { x: number; y: number } | null {
    if (!pointerClient) return null;
    const rect = host.getBoundingClientRect();
    ndc.x = ((pointerClient.x - rect.left) / rect.width) * 2 - 1;
    ndc.y = -(((pointerClient.y - rect.top) / rect.height) * 2 - 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObject(pickMesh, false)[0];
    if (!hit || !hit.uv) return null;
    return { x: hit.uv.x, y: hit.uv.y };
  }

  function paint(now: number) {
    if (opts.fullCanopy) return;

    if (hasPointer) {
      const uv = sampleUv();
      if (uv) {
        const px = uv.x * MASK_W;
        const py = (1 - uv.y) * MASK_H;
        const step = BRUSH_R * STEP_FRAC;

        if (lastUv && pointerMoved) {
          let dx = px - lastUv.x;
          const dy = py - lastUv.y;
          // Shortest path across the texture seam.
          if (dx > MASK_W / 2) dx -= MASK_W;
          if (dx < -MASK_W / 2) dx += MASK_W;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.0001 && dist < MASK_W / 2) {
            for (let d = step - travel; d <= dist; d += step) {
              addStamp(
                lastUv.x + (dx * d) / dist,
                lastUv.y + (dy * d) / dist,
                STRENGTH_MOVE,
                now,
              );
            }
            travel = (travel + dist) % step;
          } else {
            addStamp(px, py, STRENGTH_MOVE, now);
            travel = 0;
          }
        } else {
          addStamp(px, py, STRENGTH_MOVE, now);
        }

        if (!pointerMoved && now - lastRest >= REST_EVERY) {
          addStamp(px, py, STRENGTH_REST, now);
          lastRest = now;
        }
        lastUv = { x: px, y: py };
      } else {
        lastUv = null;
        travel = 0;
      }
    }
    pointerMoved = false;

    if (!maskCtx) return;
    maskCtx.clearRect(0, 0, MASK_W, MASK_H);
    maskCtx.fillStyle = "#000";
    maskCtx.fillRect(0, 0, MASK_W, MASK_H);
    maskCtx.globalCompositeOperation = "lighter";

    const kept: Stamp[] = [];
    for (const s of stamps) {
      const a = s.strength * Math.exp(-(now - s.born) / FADE_TAU);
      if (a < MIN_ALPHA) continue;
      kept.push(s);
      maskCtx.globalAlpha = a;
      // Longitudes bunch up near the poles, so widen the brush to match.
      const lat = (s.y / MASK_H) * Math.PI;
      const wide = BRUSH_R / Math.max(Math.sin(lat), 0.33);
      const x = s.x - wide;
      const y = s.y - BRUSH_R;
      const w = wide * 2;
      const h = BRUSH_R * 2;
      maskCtx.drawImage(brush, x, y, w, h);
      if (x < 0) maskCtx.drawImage(brush, x + MASK_W, y, w, h);
      if (x + w > MASK_W) maskCtx.drawImage(brush, x - MASK_W, y, w, h);
    }
    stamps = kept;
    maskCtx.globalAlpha = 1;
    maskCtx.globalCompositeOperation = "source-over";
    maskTexture.needsUpdate = true;
  }

  /* ── Frame ──────────────────────────────────────────────────────────── */
  function setScroll(progress: number) {
    scroll = Math.min(1, Math.max(0, progress));
  }

  function render(nowSeconds: number, zoom: number, pixelBlock: number) {
    if (cssW <= 0 || cssH <= 0) return;
    // Nothing to draw once the hero is off screen.
    if (scroll >= 1) return;

    paint(nowSeconds);

    // The planet sinks and recedes as the page scrolls past the hero.
    const ease = scroll * scroll;
    globeGroup.scale.setScalar(baseScale * (1 - ease * 0.22));
    globeGroup.position.y = baseY - ease * 0.55;

    uniforms.uTime.value = nowSeconds;
    uniforms.uRestore.value = opts.fullCanopy ? 1 : restored;

    if (!opts.reducedMotion) {
      // A third of the globe is open Pacific. The spin never reverses, it just
      // lingers over the continents and crosses the water a little faster.
      const spin = nowSeconds * SPIN;
      globeGroup.rotation.y =
        spin +
        SPIN_SHAPE * (Math.sin(spin - SPIN_FAST_AT) + Math.sin(SPIN_FAST_AT));
      motes.rotation.y = -nowSeconds * 0.11;
      globeGroup.rotation.x = Math.sin(nowSeconds * 0.17) * 0.035 - 0.12;
    } else {
      // Parked over the Americas rather than the open Pacific.
      globeGroup.rotation.y = -0.3;
      globeGroup.rotation.x = -0.12;
    }

    camera.position.z = CAMERA_Z / Math.max(zoom, 0.0001);

    const block = Math.max(1, Math.round(pixelBlock));
    if (block !== lastBlock) {
      renderer.setSize(
        Math.max(1, Math.round((cssW * dpr) / block)),
        Math.max(1, Math.round((cssH * dpr) / block)),
        false,
      );
      lastBlock = block;
    }

    renderer.render(scene, camera);
  }

  function compile() {
    renderer.compile(scene, camera);
  }

  function dispose() {
    globeGeo.dispose();
    globeMat.dispose();
    pickGeo.dispose();
    (pickMesh.material as THREE.Material).dispose();
    atmosGeo.dispose();
    (atmos.material as THREE.Material).dispose();
    moteGeo.dispose();
    moteMat.dispose();
    moteTex.dispose();
    maskTexture.dispose();
    renderer.dispose();
  }

  return {
    render,
    setScroll,
    resize: layout,
    setPointer,
    clearPointer,
    getRestored: () => (opts.fullCanopy ? 1 : restored / RESTORE_CAP),
    compile,
    dispose,
  };
}
