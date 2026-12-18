/* Shared GLSL.

   Geography comes from a baked equirectangular texture (Natural Earth, public
   domain — see scripts/make-earth-texture.mjs), packed three ways:

     R  land coverage          → the coastline
     G  land blurred wide      → continental shelf, so the sea deepens offshore
     B  coastline + borders    → the hairlines that make it read as a map

   Ashima's 3D simplex noise (MIT) is still here, but only for surface grain:
   the shape of the world is real, the texture on it is procedural. */

export const SIMPLEX3D = /* glsl */ `
vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x){ return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

/* Surface grain. Octaves of simplex give land its mottling and the sea its
   sheen; neither decides where anything is. */
export const NOISE_FIELD = /* glsl */ `
float fbm(vec3 p, int octaves) {
  float sum = 0.0;
  float amp = 0.5;
  float norm = 0.0;
  for (int i = 0; i < 6; i++) {
    if (i >= octaves) break;
    sum += amp * snoise(p);
    norm += amp;
    p *= 2.07;
    amp *= 0.5;
  }
  return sum / max(norm, 0.0001);
}
`;

export const GLOBE_VERT = /* glsl */ `
// Land coverage per vertex, sampled off the Earth texture on the CPU so the
// relief is real without needing a vertex texture fetch.
attribute float aLand;

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vViewDir;
varying vec3 vSphere;

${SIMPLEX3D}
${NOISE_FIELD}

void main() {
  vUv = uv;
  vec3 n = normalize(position);
  vSphere = n;

  // Continents stand a little proud of the sea, with ranges worked into them.
  float relief = aLand * 0.014 + fbm(n * 7.3, 3) * aLand * 0.013;
  vec3 displaced = position + n * relief;

  vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * n);
  vViewDir = normalize(cameraPosition - worldPos.xyz);

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const GLOBE_FRAG = /* glsl */ `
precision highp float;

uniform sampler2D uEarth;
uniform sampler2D uMask;
uniform float uRestore;
uniform float uTime;
uniform float uOctaves;
uniform float uLines;
uniform vec3 uLight;

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vViewDir;
varying vec3 vSphere;

${SIMPLEX3D}
${NOISE_FIELD}

void main() {
  vec3 n = normalize(vNormalW);
  int oct = int(uOctaves);

  vec3 geo = texture2D(uEarth, vUv).rgb;
  float land = smoothstep(0.32, 0.62, geo.r);
  float shelf = geo.g;
  float lines = geo.b;

  float grain = fbm(vSphere * 16.0, 3) * 0.5 + 0.5;
  float coarse = fbm(vSphere * 5.0, 2) * 0.5 + 0.5;

  // Painted regeneration + the permanent floor earned by restoring.
  float painted = texture2D(uMask, vUv).r;
  float green = clamp(max(painted, uRestore * land), 0.0, 1.0);

  // Sea: deep ocean lifts to a shelf as it nears a coast, then breaks on it.
  float rise = smoothstep(0.04, 0.82, shelf);
  vec3 ocean = mix(vec3(0.0012, 0.0203, 0.0242), vec3(0.0030, 0.0782, 0.0844), rise);
  ocean = mix(ocean, vec3(0.0070, 0.1620, 0.1441), smoothstep(0.45, 0.98, shelf) * 0.85);
  float surf = smoothstep(0.80, 1.0, shelf) * (1.0 - land);
  ocean = mix(ocean, vec3(0.0409, 0.3916, 0.2961), surf * 0.45);
  ocean += vec3(0.0030, 0.0180, 0.0160) * (grain - 0.5) * 0.6;

  // Land: scorched dust → canopy, with a dry belt over the tropics.
  float lat = abs(vSphere.y);
  float dry = exp(-pow((lat - 0.42) / 0.16, 2.0));
  vec3 barrenLo = mix(vec3(0.0513, 0.0395, 0.0252), vec3(0.1800, 0.1300, 0.0620), dry * 0.7);
  vec3 barrenHi = mix(vec3(0.3325, 0.2423, 0.1221), vec3(0.4508, 0.3231, 0.1470), dry * 0.7);
  vec3 barren = mix(barrenLo, barrenHi, coarse * 0.72 + grain * 0.28);

  vec3 lushLo = vec3(0.0060, 0.0648, 0.0284);
  vec3 lushHi = vec3(0.1070, 0.4793, 0.1620);
  vec3 lush = mix(lushLo, lushHi, coarse * 0.6 + grain * 0.4);
  // Nothing grows a rainforest on the ice.
  lush = mix(lush, vec3(0.1559, 0.2122, 0.1683), smoothstep(0.66, 0.86, lat));

  vec3 landCol = mix(barren, lush, smoothstep(0.02, 0.46, green));

  // Growth front: a thin lime edge where the canopy is advancing.
  float front = smoothstep(0.02, 0.09, green) * (1.0 - smoothstep(0.09, 0.21, green));
  landCol += vec3(0.7605, 1.0000, 0.0742) * front * 0.20;

  vec3 col = mix(ocean, landCol, land);

  // Polar ice, over land and sea alike.
  // Pack ice has no hard edge, and there is more of it over land than sea.
  float ice = smoothstep(0.885, 0.995, lat) * (0.45 + 0.55 * coarse);
  ice *= mix(0.55, 1.0, land);
  col = mix(col, vec3(0.7157, 0.8469, 0.7913), clamp(ice, 0.0, 1.0) * 0.88);

  // Coastlines and borders, drawn as hairlines so the map stays readable.
  col = mix(col, vec3(0.3968, 0.7157, 0.5395), clamp(lines, 0.0, 1.0) * uLines);

  // Lighting
  vec3 L = normalize(uLight);
  float diff = max(dot(n, L), 0.0);
  float wrap = max(dot(n, L) * 0.5 + 0.5, 0.0);
  col *= 0.32 + 0.80 * diff + 0.16 * wrap;

  // Specular glint on water only
  vec3 H = normalize(L + vViewDir);
  float spec = pow(max(dot(n, H), 0.0), 64.0) * (1.0 - land) * 0.38;
  col += vec3(0.3968, 0.7835, 0.7157) * spec;

  // Atmospheric rim
  float fres = pow(1.0 - max(dot(n, normalize(vViewDir)), 0.0), 3.4);
  col += mix(vec3(0.0232, 0.1590, 0.1413), vec3(0.2747, 0.6308, 0.3663), green) * fres * 0.70;

  // Terminator haze keeps the dark limb from going flat black
  col += vec3(0.0030, 0.0180, 0.0160) * (1.0 - diff);

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

export const ATMOS_VERT = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vViewDir;

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * normalize(position));
  vViewDir = normalize(cameraPosition - worldPos.xyz);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const ATMOS_FRAG = /* glsl */ `
precision mediump float;

uniform vec3 uColor;
uniform float uStrength;

varying vec3 vNormalW;
varying vec3 vViewDir;

void main() {
  float fres = pow(1.0 - abs(dot(normalize(vNormalW), normalize(vViewDir))), 4.4);
  gl_FragColor = vec4(uColor, fres * uStrength);
  #include <colorspace_fragment>
}
`;
