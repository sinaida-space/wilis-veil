// GLSL sources for the forest. Every scene shader shares COMMON:
// noise, fog, the moon's shadow map and the light the Wilis cast on their surroundings.
// Scene fragment shaders write two targets: colour (alpha = reflectance for SSR)
// and a G-buffer (world normal, distance from the camera) for SSAO and SSR.

const V = '#version 300 es\n';

export const COMMON = `
precision highp float;
precision highp int;
uniform vec3 uCam;
uniform vec3 uMoonDir;
uniform float uTime;
uniform vec4 uWili[16];   // xyz = feet position, w = heading
uniform vec4 uWiliB[16];  // x = phase, y = scale, z = brightness, w = speed
uniform int uWiliN;
uniform vec4 uPtr;        // pointer in the world: xyz, w = strength
uniform highp sampler2DShadow uShadow;
uniform mat4 uLVP;        // moon light view-projection (orthographic)
uniform vec2 uShadowK;    // x = texel size, y = PCF radius in texels

const vec3 GLOW = vec3(0.52, 0.745, 1.0);
const vec3 MOON = vec3(0.80, 0.88, 0.96);

float h11(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float h31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }

float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm2(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
float vn3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

// Moon shadow: position in the light's clip space, normal offset against acne.
vec3 shadowCoord(vec3 wp, vec3 n) {
  vec4 c = uLVP * vec4(wp + n * 0.05, 1.0);
  return c.xyz / c.w * 0.5 + 0.5;
}
// Soft PCF: 3x3 hardware-filtered taps spread over uShadowK.y texels.
float shadowAt(vec3 wp, vec3 n) {
  vec3 s = shadowCoord(wp, n);
  if (any(lessThan(s, vec3(0.0))) || any(greaterThan(s, vec3(1.0)))) return 1.0;
  float r = uShadowK.x * uShadowK.y, acc = 0.0;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++)
      acc += texture(uShadow, vec3(s.xy + vec2(x, y) * r, s.z - 0.0008));
  return acc / 9.0;
}
// One tap, for per-vertex lighting (grass).
float shadow1(vec3 wp) {
  vec3 s = shadowCoord(wp, vec3(0.0, 1.0, 0.0));
  if (any(lessThan(s, vec3(0.0))) || any(greaterThan(s, vec3(1.0)))) return 1.0;
  return texture(uShadow, vec3(s.xy, s.z - 0.0012));
}

// Fog colour: deep ink, lifted toward the moon (in-scattering).
vec3 fogCol(vec3 rd) {
  float m = max(dot(rd, uMoonDir), 0.0);
  return vec3(0.006, 0.012, 0.023) + vec3(0.05, 0.08, 0.12) * pow(m, 12.0) + vec3(0.012, 0.022, 0.04) * m * m;
}

// Exponential height fog, broken up by slowly drifting 3D noise.
vec3 fog(vec3 col, vec3 wp) {
  vec3 d = wp - uCam;
  float dist = length(d);
  vec3 rd = d / dist;
  float a = 0.045, b = 0.3;
  float ry = abs(rd.y) < 1e-3 ? 1e-3 : rd.y;
  float amt = a * exp(-b * uCam.y) * (1.0 - exp(-b * ry * dist)) / (b * ry);
  vec3 mid = uCam + rd * min(dist, 40.0) * 0.5;
  amt *= 0.5 + vn3(mid * 0.16 + vec3(uTime * 0.07, 0.0, uTime * 0.045));
  return mix(col, fogCol(rd), 1.0 - exp(-amt));
}

// Faint light the Wilis and the pointer cast on nearby surfaces.
vec3 wiliLight(vec3 wp, vec3 n) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    if (i >= uWiliN) break;
    vec3 L = uWili[i].xyz + vec3(0.0, 0.8, 0.0) - wp;
    float d2 = dot(L, L);
    float ndl = 0.3 + 0.7 * max(dot(n, L * inversesqrt(d2)), 0.0);
    acc += uWiliB[i].z * ndl / (1.0 + d2 * 1.4);
  }
  vec3 Lp = uPtr.xyz - wp;
  acc += 0.5 * uPtr.w / (1.0 + dot(Lp, Lp) * 1.5);
  return GLOW * acc;
}
`;

// Fragment-only helpers: derivative bump mapping and a GGX moon highlight.
export const FRAG_LIB = `
layout(location = 1) out vec4 oG;   // world normal, distance from the camera
vec3 bumpN(vec3 n, vec3 p, float h, float k) {
  vec3 dpx = dFdx(p), dpy = dFdy(p);
  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx);
  float det = dot(dpx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - k * g);
}
vec3 ggx(vec3 n, vec3 v, vec3 l, float rough, vec3 f0) {
  vec3 h = normalize(v + l);
  float a = rough * rough, a2 = a * a;
  float nh = max(dot(n, h), 0.0), nl = max(dot(n, l), 0.0), nv = max(dot(n, v), 1e-3);
  float d = a2 / (3.14159 * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0));
  float k = (rough + 1.0) * (rough + 1.0) / 8.0;
  float g = nl / (nl * (1.0 - k) + k) * nv / (nv * (1.0 - k) + k);
  vec3 f = f0 + (1.0 - f0) * pow(1.0 - max(dot(h, v), 0.0), 5.0);
  return d * g * f / (4.0 * nv + 1e-3);
}
`;

// Fullscreen triangle.
export const FS_VERT = V + `
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

// Depth only, for the shadow pass.
export const DEPTH_FRAG = V + `
precision highp float;
void main() {}`;

// ---------- Sky: stars, wisps of cloud, a crisp moon with a controlled halo ----------
export const SKY_FRAG = V + COMMON + FRAG_LIB + `
in vec2 vUv;
layout(location = 0) out vec4 o;
uniform vec3 uRight, uUp, uFwd;
uniform vec2 uTan;
void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 rd = normalize(uFwd + ndc.x * uTan.x * uRight + ndc.y * uTan.y * uUp);
  float y = rd.y;
  vec3 col = mix(vec3(0.008, 0.016, 0.03), vec3(0.0012, 0.0025, 0.005), smoothstep(-0.05, 0.7, y));
  float ang = acos(clamp(dot(rd, uMoonDir), -1.0, 1.0));

  vec2 sp = vec2(atan(rd.x, rd.z), asin(clamp(y, -1.0, 1.0))) * 120.0;
  vec2 ci = floor(sp), cf = fract(sp) - 0.5;
  float h = h21(ci);
  if (h > 0.972) {
    vec2 off = vec2(h21(ci + 7.1), h21(ci + 3.3)) - 0.5;
    vec2 q = cf - off * 0.6;
    float s = exp(-dot(q, q) * 110.0);
    col += vec3(0.7, 0.85, 1.0) * s * (h - 0.972) * 40.0 * (0.6 + 0.4 * sin(uTime * 2.3 + h * 90.0)) * smoothstep(0.02, 0.3, y);
  }

  vec2 cp = rd.xz / (y + 0.18) * 0.9 + vec2(uTime * 0.012, 0.0);
  float cl = smoothstep(0.42, 0.8, fbm2(cp * vec2(0.7, 1.8))) * smoothstep(0.0, 0.25, y);

  // Moon: an exposed disk (never a blown-out flare) with maria and limb darkening.
  float R = 0.06;
  vec3 mcol = vec3(0.0);
  if (ang < R * 1.1) {
    vec3 mx = normalize(cross(vec3(0, 1, 0), uMoonDir));
    vec3 my = cross(uMoonDir, mx);
    vec2 mp = vec2(dot(rd, mx), dot(rd, my)) / R;
    float maria = smoothstep(0.42, 0.68, fbm2(mp * 2.0 + 3.0)) * 0.55 + smoothstep(0.55, 0.75, vn(mp * 7.0)) * 0.15;
    float limb = sqrt(max(1.0 - dot(mp, mp), 0.0));
    mcol = vec3(0.9, 0.94, 1.0) * (0.7 + 0.3 * limb) * (1.0 - maria) * 0.3 * smoothstep(R, R * 0.97, ang);
  }
  // Halo: a tight corona and a faint wide aureole.
  col += vec3(0.5, 0.65, 0.9) * (exp(-ang * 45.0) * 0.05 + exp(-ang * 9.0) * 0.008) * step(R, ang);
  col = col * (1.0 - cl * 0.6) + cl * vec3(0.2, 0.3, 0.45) * (0.03 + exp(-ang * 6.0) * 0.3);
  col += mcol * (1.0 - cl * 0.6);

  col = mix(col, fogCol(rd), exp(-max(y, 0.0) * 7.0) * 0.95);
  o = vec4(col, 0.0);
  oG = vec4(0.0, 1.0, 0.0, 1000.0);
}`;

// ---------- Terrain: moss, a bare path, puddles ----------
export const TERRAIN_VERT = V + COMMON + `
in vec3 aPos; in vec3 aNor;
uniform mat4 uVP;
out vec3 vWP; out vec3 vN;
void main() { vWP = aPos; vN = aNor; gl_Position = uVP * vec4(aPos, 1.0); }`;

export const TERRAIN_FRAG = V + COMMON + FRAG_LIB + `
in vec3 vWP; in vec3 vN;
layout(location = 0) out vec4 o;
uniform float uMirror;   // 1 = analytic Wili mirror (Low tier), 0 = SSR does it
float pathX(float z) { return sin(z * 0.045) * 5.0 + sin(z * 0.11) * 1.5; }

// Fallback mirror: closest approach of the reflected ray to each Wili's axis.
vec3 wiliRefl(vec3 p, vec3 R) {
  vec3 acc = vec3(0.0);
  vec2 rxz = R.xz;
  float rr = max(dot(rxz, rxz), 1e-4);
  for (int i = 0; i < 16; i++) {
    if (i >= uWiliN) break;
    vec3 w = uWili[i].xyz;
    float t = dot(w.xz - p.xz, rxz) / rr;
    if (t <= 0.0) continue;
    vec3 q = p + R * t;
    float dxz = length(q.xz - w.xz);
    float yy = q.y - w.y;
    float width = mix(0.42, 0.1, smoothstep(0.35, 1.05, yy)) + 0.035 * t;
    acc += exp(-pow(dxz / width, 2.0)) * smoothstep(-0.1, 0.35, yy) * smoothstep(1.8, 1.35, yy);
  }
  return MOON * acc * 0.12;
}

void main() {
  vec3 n0 = normalize(vN);
  vec3 V = normalize(uCam - vWP);
  float dp = abs(vWP.x - pathX(vWP.z)) + (vn(vWP.xz * 1.3) - 0.5) * 0.7;
  float path = 1.0 - smoothstep(0.6, 1.5, dp);
  float n1 = fbm2(vWP.xz * 0.35);
  vec3 moss = vec3(0.012, 0.019, 0.019) * (0.5 + n1);
  vec3 soil = vec3(0.034, 0.035, 0.038) * (0.7 + 0.6 * vn(vWP.xz * 5.0));
  vec3 alb = mix(moss, soil, path);

  float wet = smoothstep(0.56, 0.64, fbm2(vWP.xz * 0.17 + 3.1));
  wet = max(wet, path * smoothstep(0.42, 0.55, vn(vWP.xz * vec2(0.5, 0.2))));
  alb *= 1.0 - 0.7 * wet;

  float hgt = fbm2(vWP.xz * 3.0) * 0.7 + vn(vWP.xz * 14.0) * 0.3;
  vec3 n = bumpN(n0, vWP, hgt * (1.0 - wet), 0.06);
  float rough = mix(mix(0.85, 0.6, path), 0.08, wet);
  float sh = shadowAt(vWP, n0);
  vec3 col = alb * MOON * (0.1 + 0.6 * max(dot(n, uMoonDir), 0.0) * sh);
  col += min(MOON * ggx(n, V, uMoonDir, rough, vec3(0.03)) * 0.12, vec3(0.012)) * (1.0 - wet) * sh;
  col += alb * wiliLight(vWP, n) * 4.0;

  // Puddles: the moon's glint stays analytic; the scene in them comes from SSR.
  vec2 rip = vec2(vn(vWP.xz * 5.0 + uTime * 0.3), vn(vWP.zx * 5.0 - uTime * 0.25)) - 0.5;
  vec3 nr = normalize(vec3(rip.x * 0.03, 1.0, rip.y * 0.03));
  vec3 R = reflect(-V, nr);
  float fres = 0.05 + 0.95 * pow(1.0 - max(dot(nr, V), 0.0), 5.0);
  float m = max(dot(R, uMoonDir), 0.0);
  vec3 refl = MOON * (pow(m, 900.0) * 0.3 + pow(m, 160.0) * 0.03 + pow(m, 8.0) * 0.003) + vec3(0.004, 0.008, 0.014);
  refl += uMirror * wiliRefl(vWP, R);
  col += wet * fres * refl;

  float dist = length(uCam - vWP);
  o = vec4(fog(col, vWP), wet * fres * exp(-dist * 0.04) * (1.0 - uMirror));
  oG = vec4(mix(n0, nr, wet), dist);
}`;

// ---------- Grass and ferns (instanced, lit per vertex) ----------
export const GRASS_VERT = V + COMMON + `
in vec3 aPos; in float aT;
in vec4 aInst;   // xyz base, w rotation
in vec2 aInst2;  // height, lean
uniform mat4 uVP;
uniform float uFern;
out vec3 vWP; out vec3 vCol; out vec3 vNg;
void main() {
  float t = aT, h = aInst2.x;
  vec3 lp = aPos * h;
  float ang = aInst.w, bi = 0.0;
  if (uFern < 0.5) {
    bi = aPos.z;
    ang += bi * 2.1;
    h *= 1.0 - 0.22 * bi;
    lp = vec3(aPos.x * 0.06 * (1.0 - t * 0.9), aPos.y * h, t * t * h * 0.3 * (0.4 + bi));
  }
  float c = cos(ang), s = sin(ang);
  vec3 rp = vec3(c * lp.x + s * lp.z, lp.y, -s * lp.x + c * lp.z) + vec3(c, 0.0, s) * 0.05 * bi;
  vec3 base = aInst.xyz;

  float g = vn(base.xz * 0.12 + vec2(uTime * 0.35, uTime * 0.1));
  vec2 wind = vec2(0.55, 0.25) * (0.2 + 0.9 * g) + 0.07 * vec2(sin(uTime * 2.1 + base.x * 1.7), cos(uTime * 1.7 + base.z));
  vec2 dp = base.xz - uPtr.xz;
  wind += normalize(dp + 1e-4) * exp(-dot(dp, dp) * 0.5) * uPtr.w * 1.4;
  float bend = t * t * (uFern < 0.5 ? h : 0.35);
  rp.xz += wind * bend * 0.6 + aInst2.y * bend * vec2(c, s) * 0.5;
  rp.y -= dot(wind, wind) * bend * 0.12;
  vec3 wp = base + rp;
  vWP = wp;

  vec3 alb = uFern < 0.5 ? mix(vec3(0.004, 0.009, 0.010), vec3(0.03, 0.05, 0.055), t)
                         : mix(vec3(0.005, 0.012, 0.011), vec3(0.025, 0.05, 0.045), t);
  float var = h21(floor(base.xz * 3.0));
  alb *= 0.55 + 0.9 * var;
  alb = mix(alb, vec3(0.05, 0.05, 0.045) * t, step(0.86, var) * 0.8);
  vec3 n = normalize(vec3(0.0, 1.0, 0.0) + vec3(s, 0.0, c) * 0.4);
  vNg = n;
  float sh = shadow1(wp);
  vCol = alb * MOON * (0.12 + 0.88 * t * sh) + alb * wiliLight(wp, n) * 5.0;
  gl_Position = uVP * vec4(wp, 1.0);
}`;

export const FLAT_FRAG = V + COMMON + `
in vec3 vWP; in vec3 vCol; in vec3 vNg;
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 oG;
void main() { o = vec4(fog(vCol, vWP), 0.0); oG = vec4(normalize(vNg), length(uCam - vWP)); }`;

// ---------- Bare trees (instanced) ----------
export const TREE_VERT = V + COMMON + `
in vec3 aPos; in vec3 aNor; in float aT;
in vec4 aInst; in float aScale;
uniform mat4 uVP;
out vec3 vWP; out vec3 vN;
void main() {
  float c = cos(aInst.w), s = sin(aInst.w);
  vec3 p = aPos * aScale;
  p.x += sin(uTime * 0.5 + aInst.x * 0.3) * aT * aT * 0.25;
  p.z += cos(uTime * 0.37 + aInst.z * 0.3) * aT * aT * 0.15;
  vec3 rp = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
  vN = vec3(c * aNor.x + s * aNor.z, aNor.y, -s * aNor.x + c * aNor.z);
  vWP = aInst.xyz + rp;
  gl_Position = uVP * vec4(vWP, 1.0);
}`;

export const TREE_FRAG = V + COMMON + FRAG_LIB + `
in vec3 vWP; in vec3 vN;
layout(location = 0) out vec4 o;
void main() {
  vec3 V = normalize(uCam - vWP);
  vec2 bp = vec2((vWP.x + vWP.z) * 9.0 + vn(vWP.xy * 2.0) * 3.0, vWP.y * 1.6);
  float furrow = abs(sin(bp.x + vn(bp * vec2(0.5, 2.0)) * 4.0));
  float hgt = furrow * 0.7 + vn(bp * vec2(1.0, 6.0)) * 0.3;
  vec3 n0 = normalize(vN);
  vec3 n = bumpN(n0, vWP, hgt, 0.04);
  float sh = shadowAt(vWP, n0);
  float rim = pow(1.0 - abs(dot(n, V)), 3.0);
  vec3 alb = vec3(0.016, 0.016, 0.017) * (0.4 + 1.2 * hgt);
  vec3 col = alb * MOON * (0.08 + 0.7 * max(dot(n, uMoonDir), 0.0) * sh);
  col += rim * MOON * 0.025 * (0.3 + max(dot(-V, uMoonDir), 0.0));
  col += MOON * ggx(n, V, uMoonDir, 0.7, vec3(0.03)) * 0.4 * sh;
  col += alb * wiliLight(vWP, n) * 3.0;
  o = vec4(fog(col, vWP), 0.0);
  oG = vec4(n0, length(uCam - vWP));
}`;

// ---------- Headstones and crosses, Giselle's marble cross ----------
export const STONE_VERT = V + COMMON + `
in vec3 aPos; in vec3 aNor;
in vec4 aInst;  // xyz, rotY
in vec4 aInst2; // scale, tiltX, tiltZ, marble
uniform mat4 uVP;
out vec3 vWP; out vec3 vN; out vec3 vLP; out float vMarble;
vec3 rot(vec3 p, vec4 a, vec4 b) {
  float cx = cos(b.y), sx = sin(b.y), cz = cos(b.z), sz = sin(b.z), cy = cos(a.w), sy = sin(a.w);
  p = vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);
  p = vec3(cz * p.x - sz * p.y, sz * p.x + cz * p.y, p.z);
  return vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);
}
void main() {
  vLP = aPos;
  vMarble = aInst2.w;
  vN = rot(aNor, aInst, aInst2);
  vWP = aInst.xyz + rot(aPos * aInst2.x, aInst, aInst2);
  gl_Position = uVP * vec4(vWP, 1.0);
}`;

export const STONE_FRAG = V + COMMON + FRAG_LIB + `
in vec3 vWP; in vec3 vN; in vec3 vLP; in float vMarble;
layout(location = 0) out vec4 o;
void main() {
  vec3 V = normalize(uCam - vWP);
  float wx = vn3(vLP * 9.0) * 0.6 + vn3(vLP * 31.0) * 0.4;
  float pits = smoothstep(0.62, 0.8, vn3(vLP * 40.0));
  float lichen = smoothstep(0.58, 0.66, vn3(vLP * 7.0 + 9.0)) * (0.6 + 0.4 * vn3(vLP * 60.0));
  float moss = smoothstep(0.3, 0.0, vLP.y) * 0.8 + smoothstep(0.6, 0.8, vn3(vLP * 5.0 + 4.0)) * 0.5;
  float vein = 1.0 - smoothstep(0.0, 0.08, abs(sin(vLP.y * 6.0 + vLP.x * 9.0 + vn3(vLP * 4.0) * 7.0)));
  float hgt = mix(wx * 0.6 - pits * 0.5 + lichen * 0.3, vn3(vLP * 20.0) * 0.15, vMarble);
  vec3 n0 = normalize(vN);
  vec3 n = bumpN(n0, vWP, hgt, 0.02);
  float sh = shadowAt(vWP, n0);
  vec3 stone = vec3(0.07, 0.07, 0.072) * (0.55 + 0.7 * wx) * (1.0 - pits * 0.5);
  stone = mix(stone, vec3(0.16, 0.16, 0.15), lichen * 0.7);
  stone = mix(stone, vec3(0.012, 0.018, 0.014), clamp(moss, 0.0, 1.0));
  vec3 marble = vec3(0.4, 0.41, 0.42) * (0.9 + 0.1 * wx) * (1.0 - vein * 0.45);
  vec3 alb = mix(stone, marble, vMarble);
  float rough = mix(0.8 - lichen * 0.1, 0.22 + vein * 0.2, vMarble);
  float rim = pow(1.0 - abs(dot(n, V)), 2.5);
  vec3 col = alb * MOON * (0.06 + 0.6 * max(dot(n, uMoonDir), 0.0) * sh);
  col += MOON * ggx(n, V, uMoonDir, rough, vec3(0.04)) * 0.5 * sh;
  col += alb * wiliLight(vWP, n) * 3.0;
  col += rim * MOON * mix(0.015, 0.08, vMarble);
  float dist = length(uCam - vWP);
  o = vec4(fog(col, vWP), vMarble * 0.12 * (1.0 - rough));
  oG = vec4(n0, dist);
}`;

// ---------- The Wilis: Romantic tutus, bodices, arms in port de bras, veils ----------
// aA.x = part: 0 skirt, 1 bodice and head, 2 arm, 3 veil, 4 legs.
export const WILI_VERT = V + COMMON + `
in vec3 aPos; in vec4 aA;
uniform mat4 uVP;
out vec3 vWP; out vec4 vA; out float vB; out float vNear; out vec3 vNrm;
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
void main() {
  vec4 W = uWili[gl_InstanceID];
  vec4 B = uWiliB[gl_InstanceID];
  float ph = B.x, spd = B.w;
  float t = uTime + ph * 20.0;
  float kind = aA.x;
  vec3 p = aPos;
  vec3 nrm = normalize(vec3(aPos.x, 0.0, aPos.z) + 1e-5);
  bool arab = h11(ph * 91.7) > 0.5;
  if (kind > 3.5 && arab && aA.w > 0.0) {
    // Working leg lifted behind, hinged at the hip.
    float a = 1.35, hy = 0.95;
    p.z = -(hy - aPos.y) * sin(a);
    p.y = hy - (hy - aPos.y) * cos(a);
  }

  if (kind < 0.5) {
    // Tulle: travelling ripples, a swirl that lags the body, a hem that trails behind.
    float u = aA.y, v = aA.z, ang = u * 6.2831853;
    float ripple = sin(ang * 5.0 + t * 1.4 + v * 4.0) * 0.035 + sin(ang * 3.0 - t * 0.9 + aA.w * 2.0) * 0.03;
    p.xz += normalize(p.xz + 1e-5) * (ripple + 0.04 * sin(t * 0.8)) * v * v;
    p.xz = rot(sin(t * 0.55) * 0.35 * v * v) * p.xz;
    if (arab) { p.z += v * v * 0.1; p.y += v * 0.1 * (p.z > 0.0 ? 0.6 : -0.3); }
    p.z -= spd * v * v * 0.45;
    p.y += sin(ang * 2.0 + t * 1.1) * 0.03 * v;
    nrm = normalize(vec3(p.x, 0.35 * v, p.z) + 1e-5);
  } else if (kind < 2.5 && kind > 1.5) {
    // Arm built from a shoulder, a rounded elbow and a soft wrist.
    float side = aA.y, ta = aA.z, ring = aA.w;
    float e = mix(0.5, 2.6, 0.5 + 0.5 * sin(t * 0.42 + side * 1.1));
    vec3 sh = vec3(side * 0.13, 1.42, 0.0);
    vec3 d1 = normalize(vec3(side * sin(e) * 0.85, -cos(e), 0.4 * sin(e) + 0.12));
    if (arab) {
      // Arabesque: front arm reaching forward and up, back arm long behind.
      e = side > 0.0 ? 1.95 + 0.1 * sin(t * 0.5) : 1.5;
      d1 = normalize(vec3(side * 0.3 * sin(e), -cos(e), (side > 0.0 ? 0.9 : -0.9) * sin(e)));
    }
    vec3 d2 = normalize(d1 + normalize(vec3(-side, 0.2, 0.75)) * 0.65);
    vec3 c, T;
    if (ta < 0.5) { c = sh + d1 * ta * 0.56; T = d1; }
    else { c = sh + d1 * 0.28 + d2 * (ta - 0.5) * 0.54; T = normalize(mix(d1, d2, smoothstep(0.5, 0.62, ta))); }
    vec3 b1 = normalize(cross(T, vec3(0.3, 0.5, 1.0)));
    vec3 b2 = cross(T, b1);
    float rad = mix(0.03, 0.015, ta) * (ta > 0.96 ? 0.6 : 1.0);
    nrm = cos(ring) * b1 + sin(ring) * b2;
    p = c + nrm * rad;
  } else if (kind > 2.5 && kind < 3.5) {
    // Veil falling from the crown, streaming behind.
    float u = aA.y, v = aA.z;
    p = vec3((u - 0.5) * 0.3 * (1.0 + v * 2.0), 1.66 - v * 1.2, -0.07 - v * 0.3);
    p.z -= v * v * (0.3 + spd * 0.7);
    p.x += sin(v * 4.0 - t * 1.1 + ph) * 0.09 * v;
    p.z += sin(v * 6.0 - t * 1.7 + u * 3.0) * 0.06 * v;
    p.y += sin(u * 9.0 + t * 1.3) * 0.025 * v;
    nrm = vec3(0.0, 0.3, -1.0);
  }

  // Whole body: bourree bob, a lean into the drift.
  p.y += sin(t * 1.7) * 0.025;
  p.z += p.y * (0.05 + spd * 0.12);
  p *= B.y;
  p.xz = rot(W.w) * p.xz;
  nrm.xz = rot(W.w) * nrm.xz;
  vNrm = nrm;
  vec3 wp = W.xyz + p;

  vec2 dp = wp.xz - uPtr.xz;
  float near = exp(-dot(dp, dp) * 0.3) * uPtr.w;
  if (kind < 0.5 || (kind > 2.5 && kind < 3.5)) {
    float flex = kind < 0.5 ? aA.z * aA.z : aA.z;
    wp.xz += normalize(dp + 1e-4) * near * 0.3 * flex;
    wp.y += near * 0.06 * flex * sin(uTime * 3.0 + aA.y * 12.0);
  }
  vNear = near; vWP = wp; vA = aA; vB = B.z;
  gl_Position = uVP * vec4(wp, 1.0);
}`;

// uMode: 0 = opaque body into the scene, 1 = sheer tulle and veil (blended),
// 2 = faint glow for the long-exposure trail.
export const WILI_FRAG = V + COMMON + FRAG_LIB + `
in vec3 vWP; in vec4 vA; in float vB; in float vNear; in vec3 vNrm;
layout(location = 0) out vec4 o;
uniform float uMode;
void main() {
  float k = vA.x;
  bool fabric = k < 0.5 || (k > 2.5 && k < 3.5);
  if (uMode < 0.5 && fabric) discard;
  if (uMode > 0.5 && uMode < 1.5 && !fabric) discard;
  vec3 facet = normalize(cross(dFdx(vWP), dFdy(vWP)));
  vec3 N = normalize(vNrm);
  N = normalize(mix(N, facet * sign(dot(facet, N) + 1e-4), k > 0.5 && k < 1.5 ? 0.55 : 0.25));
  vec3 V = normalize(uCam - vWP);
  if (dot(N, V) < 0.0) N = -N;                       // two-sided cloth
  vec3 L = uMoonDir;
  float rim = pow(1.0 - abs(dot(N, V)), 3.0);
  float back = pow(max(dot(-V, L), 0.0), 2.0);       // moon behind her: light through the tulle
  float dist = length(uCam - vWP);

  if (uMode > 1.5) {
    // Long-exposure ghost: only the edges glow, never a solid blob.
    float I = (0.012 + rim * 0.05) * vB * (1.0 + vNear);
    o = vec4(GLOW * I * exp(-dist * 0.03) * smoothstep(0.5, 2.0, dist), 1.0);
    return;
  }
  float sh = shadowAt(vWP, N);
  float ndl = max(dot(N, L), 0.0);
  float wrap = max((dot(N, L) + 0.5) / 1.5, 0.0);
  vec3 col;
  float a = 1.0;
  if (fabric) {
    // Sheer layered tulle: wrapped moonlight, translucency, denser at grazing angles.
    float v = k < 0.5 ? vA.z : vA.z * 0.8;
    float hem = k < 0.5 ? smoothstep(0.88, 1.0, v) : 0.0;
    vec3 alb = vec3(0.86, 0.87, 0.88);
    col = alb * MOON * (0.16 + 0.5 * wrap * sh + 0.45 * back * (0.4 + 0.6 * sh));
    col += MOON * rim * 0.12;
    a = clamp(0.22 + rim * 0.5 + hem * 0.25, 0.0, 0.85) * (k < 0.5 ? 1.0 - vA.w * 0.12 : 0.55 * (1.0 - v * 0.7));
  } else {
    // Body: matte skin and bodice lit by the moon, a cool rim from behind.
    vec3 alb = k < 1.5 ? vec3(0.78) : vec3(0.68);
    col = alb * MOON * (0.2 + 0.7 * ndl * sh + 0.25 * wrap);
    col += MOON * rim * 0.45 * (0.4 + back);
  }
  col *= 0.34 * vB * (1.0 + vNear * 0.5);
  col += GLOW * 0.012 * vB;                          // a breath of their own light
  col = min(col, vec3(0.32));                        // never clip to a flat white shape
  o = vec4(fog(col, vWP), a);
  oG = vec4(N, dist);
}`;

// ---------- Motes: sparse mist specks drifting in the moonlight ----------
export const MOTE_VERT = V + COMMON + `
uniform mat4 uVP; uniform float uPx;
out float vA;
void main() {
  float id = float(gl_VertexID);
  vec3 h = vec3(h11(id * 1.31), h11(id * 7.17 + 1.0), h11(id * 3.73 + 2.0));
  vec3 box = vec3(36.0, 3.5, 36.0);
  vec3 p = h * box + vec3(sin(uTime * 0.05 + id), 0.0, cos(uTime * 0.04 + id * 0.5)) * 1.5 + vec3(uTime * 0.03, 0.0, 0.0);
  p.xz = mod(p.xz - uCam.xz + box.xz * 0.5, box.xz) - box.xz * 0.5 + uCam.xz;
  p.y = uCam.y - 1.4 + mod(h.y * box.y + uTime * 0.01 * (h.x - 0.5), box.y);
  vec4 c = uVP * vec4(p, 1.0);
  gl_Position = c;
  gl_PointSize = clamp(uPx * 0.35 / max(c.w, 0.1), 2.0, 48.0);
  vA = 0.03 * (0.6 + 0.4 * sin(uTime * 0.3 + id * 2.1)) * smoothstep(28.0, 4.0, c.w) * smoothstep(0.3, 1.5, c.w);
}`;

export const MOTE_FRAG = V + COMMON + `
in float vA; out vec4 o;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  o = vec4(GLOW * max(vA, 0.0) * exp(-dot(d, d) * 9.0), 1.0);
}`;

// ---------- Screen-space passes ----------
const RECON = `
uniform sampler2D uG;
uniform mat4 uVP;
uniform vec3 uCam, uRight, uUp, uFwd;
uniform vec2 uTan;
vec3 rayAt(vec2 uv) { vec2 n = uv * 2.0 - 1.0; return normalize(uFwd + n.x * uTan.x * uRight + n.y * uTan.y * uUp); }
vec3 posAt(vec2 uv, float d) { return uCam + rayAt(uv) * d; }
vec3 toUv(vec3 p) { vec4 c = uVP * vec4(p, 1.0); return vec3(c.xy / c.w * 0.5 + 0.5, c.w); }
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

// SSAO at half resolution: a world-space hemisphere of samples, range-checked.
export const SSAO_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform int uN;
` + RECON + `
void main() {
  vec4 g = texture(uG, vUv);
  if (g.w > 500.0) { o = vec4(1.0, g.w, 0.0, 1.0); return; }
  vec3 n = normalize(g.xyz), p = posAt(vUv, g.w);
  vec3 t = normalize(cross(n, abs(n.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0))), b = cross(n, t);
  float rad = 0.55, occ = 0.0, rnd = ign(gl_FragCoord.xy) * 6.2831853;
  for (int i = 0; i < 16; i++) {
    if (i >= uN) break;
    float fi = float(i) + 0.5;
    float z = fi / float(uN), r = sqrt(1.0 - z * z), a = rnd + fi * 2.3999632;
    float sc = mix(0.15, 1.0, fract(fi * 0.618034 + rnd * 0.159));
    vec3 s = p + (t * cos(a) * r + n * (z + 0.05) + b * sin(a) * r) * rad * sc * sc;
    vec3 su = toUv(s);
    if (su.z <= 0.0) continue;
    float sd = texture(uG, su.xy).w;
    float diff = length(s - uCam) - sd;
    occ += step(0.02, diff) * smoothstep(0.0, 1.0, rad / max(abs(g.w - sd), 1e-3));
  }
  float ao = clamp(1.0 - occ / float(uN) * 1.3, 0.0, 1.0);
  o = vec4(ao, g.w, 0.0, 1.0);
}`;

// Depth-aware separable blur for the AO term.
export const BLUR_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uDir;
void main() {
  vec4 c = texture(uSrc, vUv);
  float d0 = c.g, s = c.r, w = 1.0;
  for (int i = -4; i <= 4; i++) {
    if (i == 0) continue;
    vec4 x = texture(uSrc, vUv + uDir * float(i));
    float wt = exp(-float(i * i) * 0.12) * exp(-abs(x.g - d0) / (0.03 * d0 + 0.02));
    s += x.r * wt; w += wt;
  }
  o = vec4(s / w, d0, 0.0, 1.0);
}`;

// Screen-space reflections on puddles and wet stone: a world-space march with refinement.
export const SSR_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uScene, uTrail;
` + RECON + `
void main() {
  float k = texture(uScene, vUv).a;
  vec4 g = texture(uG, vUv);
  if (k < 0.004 || g.w > 500.0) { o = vec4(0.0); return; }
  vec3 p = posAt(vUv, g.w), n = normalize(g.xyz);
  vec3 R = reflect(normalize(p - uCam), n);
  float t = 0.08 + ign(gl_FragCoord.xy) * 0.12, step_ = 0.12;
  vec3 hit = vec3(-1.0);
  float fade = 0.0;
  for (int i = 0; i < 32; i++) {
    vec3 s = p + R * t;
    vec3 su = toUv(s);
    if (su.z <= 0.0 || any(lessThan(su.xy, vec2(0.0))) || any(greaterThan(su.xy, vec2(1.0)))) break;
    float sd = texture(uG, su.xy).w;
    float sdist = length(s - uCam);
    if (sdist > sd + 0.02 && sdist - sd < 0.35 + t * 0.12) {
      // Refine between the last two steps.
      float a = t - step_, bnd = t;
      for (int j = 0; j < 5; j++) {
        float m = 0.5 * (a + bnd);
        vec3 sm = p + R * m; vec3 mu = toUv(sm);
        if (length(sm - uCam) > texture(uG, mu.xy).w) bnd = m; else a = m;
      }
      hit = toUv(p + R * bnd);
      vec2 e = smoothstep(0.0, 0.08, hit.xy) * smoothstep(1.0, 0.92, hit.xy);
      fade = e.x * e.y * (1.0 - float(i) / 32.0);
      break;
    }
    t += step_;
    step_ *= 1.13;
  }
  if (hit.x < 0.0) { o = vec4(0.0); return; }
  vec3 c = texture(uScene, hit.xy).rgb + texture(uTrail, hit.xy).rgb;
  o = vec4(min(c, vec3(0.08)) * k * fade * 0.6, 1.0);
}`;

// ---------- Post ----------
// Long exposure: the glow layer is accumulated and decays with a slight rising drift.
export const TRAIL_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uPrev, uGlow;
uniform float uDecay; uniform vec2 uDrift;
void main() {
  vec3 g = texture(uGlow, vUv).rgb;
  vec2 uv = vUv - uDrift;
  vec2 px = 1.0 / vec2(textureSize(uPrev, 0));
  vec3 p = (texture(uPrev, uv + px * vec2(0.7, 0.4)).rgb + texture(uPrev, uv - px * vec2(0.7, 0.4)).rgb
          + texture(uPrev, uv + px * vec2(-0.4, 0.7)).rgb + texture(uPrev, uv - px * vec2(-0.4, 0.7)).rgb) * 0.25;
  o = vec4(max(g, mix(g, p, uDecay)), 1.0);
}`;

// 13-tap downsample. The first level also sums scene and trail.
export const DOWN_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc, uSrc2;
uniform float uUse2; uniform vec2 uTexel;
vec3 S(vec2 d) {
  vec2 uv = vUv + d * uTexel;
  vec3 c = texture(uSrc, uv).rgb;
  if (uUse2 > 0.5) c += texture(uSrc2, uv).rgb;
  return min(c, vec3(4.0));
}
void main() {
  vec3 a = S(vec2(-2, 2)), b = S(vec2(0, 2)), c = S(vec2(2, 2));
  vec3 d = S(vec2(-2, 0)), e = S(vec2(0, 0)), f = S(vec2(2, 0));
  vec3 g = S(vec2(-2, -2)), h = S(vec2(0, -2)), i = S(vec2(2, -2));
  vec3 j = S(vec2(-1, 1)), k = S(vec2(1, 1)), l = S(vec2(-1, -1)), m = S(vec2(1, -1));
  vec3 r = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  o = vec4(r, 1.0);
}`;

// 9-tap tent upsample, added onto the next larger level.
export const UP_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uTexel;
void main() {
  vec4 d = uTexel.xyxy * vec4(1, 1, -1, 0);
  vec3 s = texture(uSrc, vUv - d.xy).rgb + texture(uSrc, vUv - d.wy).rgb * 2.0 + texture(uSrc, vUv - d.zy).rgb
         + texture(uSrc, vUv + d.zw).rgb * 2.0 + texture(uSrc, vUv).rgb * 4.0 + texture(uSrc, vUv + d.xw).rgb * 2.0
         + texture(uSrc, vUv + d.zy).rgb + texture(uSrc, vUv + d.wy).rgb * 2.0 + texture(uSrc, vUv + d.xy).rgb;
  o = vec4(s / 16.0, 1.0);
}`;

// Moon shafts: a short radial blur of the moon's corona only.
export const SHAFT_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uMoonUv; uniform float uVis;
void main() {
  vec2 delta = (vUv - uMoonUv) / 24.0 * 0.6;
  vec2 uv = vUv;
  float w = 1.0;
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 24; i++) {
    uv -= delta;
    acc += max(texture(uSrc, uv).rgb - 0.12, 0.0) * w;
    w *= 0.93;
  }
  o = vec4(acc / 24.0 * uVis, 1.0);
}`;

// Gelatin silver print: hard contrast without clipping, paper-white highlights,
// heavy grain, a slight darkroom edge burn and a thin paper border.
export const COMPOSITE_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uScene, uTrail, uBloom, uShafts, uAO, uSSR;
uniform float uBloomNorm, uVeil, uTime, uAspect, uExposure, uBorder, uUseAO, uUseSSR;
uniform vec2 uRes;
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float vnz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 aces(vec3 x) { return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float rbox(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }

void main() {
  vec2 uv = vUv;
  vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
  vec3 c = texture(uScene, uv).rgb;
  if (uUseAO > 0.5) c *= mix(0.25, 1.0, texture(uAO, uv).r);
  if (uUseSSR > 0.5) c += texture(uSSR, uv).rgb;
  c += texture(uTrail, uv).rgb;
  vec3 bl = texture(uBloom, uv).rgb * uBloomNorm;
  c = mix(c, bl, 0.06) + bl * 0.05;
  c += texture(uShafts, uv).rgb * 0.12;
  c *= uExposure;
  c = mix(c, bl * uExposure * 0.9, uVeil * 0.88) * (1.0 - uVeil * 0.45);
  c = pow(aces(c), vec3(1.0 / 2.2));
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));

  // Hard paper grade: crushed blacks, a long shoulder into paper white.
  l = clamp((l - 0.03) / 0.9, 0.0, 1.0);
  l = mix(l, l * l * (3.0 - 2.0 * l), 0.65);
  l *= 1.0 - 0.28 * smoothstep(0.25, 0.85, length(q / vec2(uAspect, 1.0)));

  // Heavy grain, clumped, strongest in the mid-tones.
  float px = max(uRes.y / 900.0, 1.0);
  vec2 gp = floor(vUv * uRes / (1.5 * px));
  float g = (hash(gp + fract(uTime * 7.0) * 61.0) - 0.5) * 0.7 + (vnz(vUv * uRes / (3.5 * px) + uTime * 17.0) - 0.5) * 0.6;
  l = clamp(l + g * 0.17 * (0.35 + 0.65 * (1.0 - abs(l - 0.45) * 1.6)), 0.0, 1.0);
  vec3 col = vec3(l) * vec3(0.965, 0.958, 0.94);

  // Thin paper border with a faint inner edge.
  float bw = uBorder / uRes.y;
  float d = rbox(q, vec2(uAspect * 0.5, 0.5) - bw);
  col = mix(col, vec3(0.93, 0.925, 0.9), step(0.0, d));
  col *= 1.0 - (step(-1.5 / uRes.y, d) - step(0.0, d)) * 0.5;
  o = vec4(col, 1.0);
}`;
