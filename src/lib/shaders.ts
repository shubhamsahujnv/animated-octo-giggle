/* Shared GLSL. Ashima's 3D simplex noise (MIT) powers the continent field,
   so the planet needs no texture downloads at all. */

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

/* Landmass field. Ridged low frequencies make coherent continents; the higher
   octaves break the coastline up so it never reads as noise-on-a-ball. */
export const CONTINENTS = /* glsl */ `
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

float continentField(vec3 n, int octaves) {
  vec3 p = n * 1.45 + vec3(11.3, 4.7, 21.9);
  float base = fbm(p, octaves);
  float warp = fbm(n * 2.9 + vec3(5.2, 1.3, 9.4), 2);
  return base * 0.78 + warp * 0.22;
}
`;

export const GLOBE_VERT = /* glsl */ `
uniform float uTime;

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vViewDir;
varying vec3 vSphere;

${SIMPLEX3D}
${CONTINENTS}

void main() {
  vUv = uv;
  vec3 n = normalize(position);
  vSphere = n;

  float field = continentField(n, 4);
  float land = smoothstep(0.098, 0.148, field);

  // Relief: land rises, shelves dip slightly so coastlines catch the light.
  float relief = land * 0.022 + fbm(n * 7.3, 3) * land * 0.012;
  vec3 displaced = position + n * relief;

  vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * n);
  vViewDir = normalize(cameraPosition - worldPos.xyz);

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const GLOBE_FRAG = /* glsl */ `
precision highp float;

uniform sampler2D uMask;
uniform float uRestore;
uniform float uTime;
uniform float uOctaves;
uniform vec3 uLight;

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vViewDir;
varying vec3 vSphere;

${SIMPLEX3D}
${CONTINENTS}

void main() {
  vec3 n = normalize(vNormalW);
  int oct = int(uOctaves);

  float field = continentField(vSphere, oct);
  float land = smoothstep(0.100, 0.145, field);
  float shore = smoothstep(0.045, 0.100, field) * (1.0 - smoothstep(0.100, 0.185, field));

  float grain = fbm(vSphere * 16.0, 3) * 0.5 + 0.5;
  float coarse = fbm(vSphere * 5.0, 2) * 0.5 + 0.5;

  // Painted regeneration + the permanent floor earned by restoring.
  float painted = texture2D(uMask, vUv).r;
  float green = clamp(max(painted, uRestore * land), 0.0, 1.0);

  // Ocean
  float depth = smoothstep(-0.30, 0.100, field);
  vec3 ocean = mix(vec3(0.0009, 0.0284, 0.0296), vec3(0.0033, 0.0931, 0.0823), depth);
  ocean = mix(ocean, vec3(0.0130, 0.1946, 0.1529), shore * 0.8);

  // Land: dust → canopy
  vec3 barrenLo = vec3(0.0452, 0.0369, 0.0252);
  vec3 barrenHi = vec3(0.2918, 0.2122, 0.1170);
  vec3 barren = mix(barrenLo, barrenHi, coarse * 0.75 + grain * 0.25);

  vec3 lushLo = vec3(0.0086, 0.0685, 0.0331);
  vec3 lushHi = vec3(0.1144, 0.4793, 0.1714);
  vec3 lush = mix(lushLo, lushHi, coarse * 0.6 + grain * 0.4);

  vec3 landCol = mix(barren, lush, smoothstep(0.02, 0.46, green));

  // Growth front: a thin lime edge where the canopy is advancing.
  float front = smoothstep(0.02, 0.09, green) * (1.0 - smoothstep(0.09, 0.21, green));
  landCol += vec3(0.7605, 1.0000, 0.0742) * front * 0.20;

  vec3 col = mix(ocean, landCol, land);

  // Lighting
  vec3 L = normalize(uLight);
  float diff = max(dot(n, L), 0.0);
  float wrap = max(dot(n, L) * 0.5 + 0.5, 0.0);
  col *= 0.30 + 0.80 * diff + 0.16 * wrap;

  // Specular glint on water only
  vec3 H = normalize(L + vViewDir);
  float spec = pow(max(dot(n, H), 0.0), 48.0) * (1.0 - land) * 0.5;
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
