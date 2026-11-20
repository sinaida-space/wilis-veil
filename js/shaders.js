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
uniform float uDay;       // 1 = the warm autumn day in the village, 0 = moonlight; it follows the walk
const vec3 MOON_N = vec3(0.80, 0.88, 0.96);
const vec3 DAY_FOG = vec3(0.17, 0.152, 0.118);
// The key light: cold moonlight at night, a warm ray of autumn sun by day.
#define MOON (mix(MOON_N, vec3(1.0, 0.84, 0.6), uDay) * (1.0 + 2.2 * uDay))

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
  return mix(acc / 9.0, 1.0, uDay * 0.75);   // overcast: soft shadows
}
// One tap, for per-vertex lighting (grass).
float shadow1(vec3 wp) {
  vec3 s = shadowCoord(wp, vec3(0.0, 1.0, 0.0));
  if (any(lessThan(s, vec3(0.0))) || any(greaterThan(s, vec3(1.0)))) return 1.0;
  return mix(texture(uShadow, vec3(s.xy, s.z - 0.0012)), 1.0, uDay * 0.75);
}

// Fog colour: deep ink, lifted toward the moon (in-scattering).
vec3 fogCol(vec3 rd) {
  float m = max(dot(rd, uMoonDir), 0.0);
  vec3 night = vec3(0.004, 0.008, 0.016) + vec3(0.035, 0.055, 0.085) * pow(m, 12.0) + vec3(0.012, 0.022, 0.04) * m * m + vec3(0.008, 0.012, 0.02) * pow(m, 5.0);
  return mix(night, DAY_FOG * (0.92 + 0.16 * m), uDay);
}

// Exponential height fog, broken up by slowly drifting 3D noise.
vec3 fog(vec3 col, vec3 wp) {
  vec3 d = wp - uCam;
  float dist = length(d);
  vec3 rd = d / dist;
  float a = mix(0.045, 0.012, uDay), b = 0.3;
  float ry = abs(rd.y) < 1e-3 ? 1e-3 : rd.y;
  float amt = a * exp(-b * uCam.y) * (1.0 - exp(-b * ry * dist)) / (b * ry);
  vec3 mid = uCam + rd * min(dist, 40.0) * 0.5;
  amt *= 0.5 + vn3(mid * 0.16 + vec3(uTime * 0.015, 0.0, 0.0));
  return mix(col, fogCol(rd), 1.0 - exp(-amt));
}

// Transmittance only, for light added on top of the scene (the projected Wilis).
float fogT(vec3 wp) {
  vec3 d = wp - uCam;
  float dist = length(d);
  vec3 rd = d / dist;
  float a = mix(0.045, 0.012, uDay), b = 0.3;
  float ry = abs(rd.y) < 1e-3 ? 1e-3 : rd.y;
  float amt = a * exp(-b * uCam.y) * (1.0 - exp(-b * ry * dist)) / (b * ry);
  return exp(-amt * 0.6);
}

// A large, smooth wind field that rolls slowly across the meadow along WIND_DIR.
const vec2 WIND_DIR = vec2(0.94, 0.34);
float windField(vec2 xz) {
  vec2 q = xz * 0.045 - WIND_DIR * uTime * 0.045;
  return vn(q) * 0.65 + vn(q * 2.3 + 7.0) * 0.35;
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
  return GLOW * acc * (1.0 - uDay);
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
uniform float uShift;   // off-axis view: the poster sets the scene in the right two thirds
void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  ndc.x -= uShift;
  vec3 rd = normalize(uFwd + ndc.x * uTan.x * uRight + ndc.y * uTan.y * uUp);
  float y = rd.y;
  vec3 col = mix(vec3(0.008, 0.016, 0.03), vec3(0.0012, 0.0025, 0.005), smoothstep(-0.05, 0.7, y));
  float ang = acos(clamp(dot(rd, uMoonDir), -1.0, 1.0));

  // A thin, still veil of cloud: it never drifts, it only thins and thickens across the sky.
  vec2 cp = rd.xz / (y + 0.18) * 0.9;
  float veilD = smoothstep(0.3, 0.8, fbm2(cp * vec2(0.6, 1.5) + 2.0)) * smoothstep(0.0, 0.3, y);
  float thin = 0.45 + 0.4 * fbm2(cp * 2.5 + 5.0);

  // Stars, dimmed by the veil, with a slow breath well under 1 Hz.
  vec2 sp = vec2(atan(rd.x, rd.z), asin(clamp(y, -1.0, 1.0))) * 120.0;
  vec2 ci = floor(sp), cf = fract(sp) - 0.5;
  float h = h21(ci);
  if (h > 0.972) {
    vec2 off = vec2(h21(ci + 7.1), h21(ci + 3.3)) - 0.5;
    vec2 q = cf - off * 0.6;
    float s = exp(-dot(q, q) * 110.0);
    col += vec3(0.7, 0.85, 1.0) * s * (h - 0.972) * 30.0 * (0.8 + 0.2 * sin(uTime * 0.5 + h * 90.0)) * smoothstep(0.02, 0.3, y) * (1.0 - veilD * 0.8);
  }

  // Moon: a soft disk seen through the veil, the maria barely there.
  float R = 0.036;
  vec3 mcol = vec3(0.0);
  if (ang < R * 1.4) {
    vec3 mx = normalize(cross(vec3(0, 1, 0), uMoonDir));
    vec3 my = cross(uMoonDir, mx);
    vec2 mp = vec2(dot(rd, mx), dot(rd, my)) / R;
    float maria = smoothstep(0.42, 0.68, fbm2(mp * 2.0 + 3.0)) * 0.4;
    float limb = sqrt(max(1.0 - dot(mp, mp), 0.0));
    mcol = vec3(0.86, 0.92, 1.0) * (0.75 + 0.25 * limb) * (1.0 - maria) * 0.05 * smoothstep(R * 1.15, R * 0.75, ang) * (1.0 - 0.65 * thin);
  }
  // Cold halo from the veil: a corona, a wide aureole and a faint 22-degree ring.
  vec3 cold = vec3(0.45, 0.62, 0.95);
  float halo = exp(-ang * 36.0) * 0.028 + exp(-ang * 6.0) * 0.014 + exp(-pow((ang - 0.384) / 0.035, 2.0)) * 0.004;
  col += cold * halo * (0.6 + thin);
  // The veil itself catches the moonlight near the disk.
  col = col * (1.0 - veilD * 0.5) + veilD * cold * (0.012 + exp(-ang * 4.0) * 0.12);
  col += mcol;

  col = mix(col, fogCol(rd), exp(-max(y, 0.0) * 7.0) * 0.95);
  // Act I: a pale painted sky, cream at the horizon, a cool pale blue above, soft bands of cloud.
  float band = fbm2(cp * vec2(0.35, 1.2) + 9.0);
  vec3 overcast = mix(vec3(0.27, 0.245, 0.19), vec3(0.15, 0.175, 0.2), smoothstep(0.0, 0.6, y)) * (0.86 + 0.2 * band);
  overcast = mix(overcast, fogCol(rd), exp(-max(y, 0.0) * 9.0) * 0.9);
  col = mix(col, overcast, uDay);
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
  alb *= 1.0 - 0.85 * wet;

  float hgt = fbm2(vWP.xz * 3.0) * 0.7 + vn(vWP.xz * 14.0) * 0.3;
  vec3 n = bumpN(n0, vWP, hgt * (1.0 - wet), 0.06);
  float rough = mix(mix(0.85, 0.6, path), 0.08, wet);
  float sh = shadowAt(vWP, n0);
  vec3 col = alb * MOON * (0.1 + 0.6 * max(dot(n, uMoonDir), 0.0) * sh);
  col += min(MOON * ggx(n, V, uMoonDir, rough, vec3(0.03)) * 0.12, vec3(0.012)) * (1.0 - wet) * sh;
  col += alb * wiliLight(vWP, n) * 4.0;

  // Puddles: still black water. A small, soft moon in them; the scene comes from SSR.
  vec2 rip = vec2(vn(vWP.xz * 5.0), vn(vWP.zx * 5.0)) - 0.5;
  vec3 nr = normalize(vec3(rip.x * 0.01, 1.0, rip.y * 0.01));
  vec3 R = reflect(-V, nr);
  float fres = 0.05 + 0.95 * pow(1.0 - max(dot(nr, V), 0.0), 5.0);
  float m = max(dot(R, uMoonDir), 0.0);
  vec3 refl = MOON * (pow(m, 1500.0) * 0.06 + pow(m, 300.0) * 0.003) + vec3(0.003, 0.006, 0.011);
  refl += uMirror * wiliRefl(vWP, R);
  col += wet * fres * (refl + uDay * vec3(0.1, 0.09, 0.07));

  float dist = length(uCam - vWP);
  col *= mix(vec3(1.0), vec3(1.2, 0.98, 0.56), uDay);   // Act I: warm ochre earth
  o = vec4(fog(col, vWP), wet * fres * exp(-dist * 0.04) * (1.0 - uMirror));
  oG = vec4(mix(n0, nr, wet), dist);
}`;

// ---------- Grass and ferns (instanced, lit per vertex) ----------
export const BLADE_VERT = V + COMMON + `
in vec3 aPos;    // x across (-0.5..0.5), y along (0..1), z: 0 blade, 1 and 2 the crossed head quads
in vec4 aInst;   // xyz root, w facing (the way the blade leans)
in vec4 aInst2;  // height, width, lean, kind + tone (kind 0 blade, 1 seed head, 2 flower)
uniform mat4 uVP;
out vec3 vWP; out vec3 vCol; out vec3 vN; out float vDew; out float vT;
void main() {
  float h = aInst2.x, w = aInst2.y, lean = aInst2.z;
  float kind = floor(aInst2.w), tone = fract(aInst2.w);
  float t = aPos.y;
  float fc = cos(aInst.w), fs = sin(aInst.w);
  vec3 face = vec3(fs, 0.0, fc), side = vec3(fc, 0.0, -fs);
  vec3 root = aInst.xyz;
  float seed = h21(root.xz * 7.31);

  // Wind: the large field rolling over the meadow, a slow sway per blade, the pointer parting it.
  float gust = windField(root.xz);
  vec2 wv = WIND_DIR * (0.12 + 0.5 * gust) + 0.035 * sin(uTime * 0.9 + seed * 6.2831) * vec2(fs, fc);
  vec2 dp = root.xz - uPtr.xz;
  wv += normalize(dp + 1e-4) * exp(-dot(dp, dp) * 0.5) * uPtr.w * 0.7;

  // Quadratic Bezier spine: the root, a control point, a tip pulled by lean and wind.
  vec3 tipOff = face * lean * h + vec3(wv.x, 0.0, wv.y) * h * 0.8;
  float reach = min(length(tipOff.xz), h * 0.85);
  tipOff.xz = reach > 0.0 ? normalize(tipOff.xz) * reach : vec2(0.0);
  vec3 P1 = vec3(0.0, h * 0.62, 0.0) + face * lean * h * 0.12;
  vec3 P2 = vec3(tipOff.x, sqrt(max(h * h - reach * reach, 0.0)) * 0.95 + h * 0.05, tipOff.z);
  vec3 spine = mix(mix(vec3(0.0), P1, t), mix(P1, P2, t), t);
  vec3 tang = normalize(mix(P1, P2 - P1, t) + 1e-5);
  vec3 n = normalize(cross(tang, side));
  vec3 lp;
  if (aPos.z < 0.5) {
    lp = spine + side * aPos.x * w * (1.0 - pow(t, 1.5) * 0.9);
    n = normalize(n + side * aPos.x * 1.4);           // rounded across the blade
  } else {
    // A slim seed plume or a small flower at the tip; plain blades collapse it.
    float L = kind > 1.5 ? 0.035 : (kind > 0.5 ? 0.13 : 0.0);
    float Wd = kind > 1.5 ? 0.05 : (kind > 0.5 ? 0.028 : 0.0);
    vec3 ax = aPos.z < 1.5 ? side : normalize(cross(tang, side));
    lp = P2 + tang * t * L + ax * aPos.x * Wd * 2.0;
    n = normalize(cross(tang, ax) + vec3(0.0, 0.3, 0.0));
  }
  vec3 wp = root + lp;
  vWP = wp; vT = t; vDew = seed;

  vec3 alb = mix(vec3(0.006, 0.012, 0.012), vec3(0.06, 0.085, 0.08), t) * (0.6 + 0.8 * tone);
  alb = mix(alb, vec3(0.07, 0.065, 0.055) * (0.4 + 0.6 * t), step(0.88, tone) * 0.85);   // a few dry blades
  if (aPos.z > 0.5) alb = kind > 1.5 ? vec3(0.42, 0.41, 0.44) : vec3(0.1, 0.095, 0.08);   // pale flowers, straw plumes
  vec3 V = normalize(uCam - wp);
  float sh = shadow1(wp);
  float wrap = max((dot(n, uMoonDir) * sign(dot(n, V) + 1e-4) + 0.6) / 1.6, 0.0);
  float trans = pow(max(dot(-V, uMoonDir), 0.0), 3.0);     // moonlight through the blade
  vN = n;
  vCol = alb * MOON * (0.12 + (0.6 * wrap + 0.6 * trans) * sh * mix(0.3, 1.0, t)) + alb * wiliLight(wp, n) * 5.0;
  gl_Position = uVP * vec4(wp, 1.0);
}`;

export const GRASS_FRAG = V + COMMON + FRAG_LIB + `
in vec3 vWP; in vec3 vCol; in vec3 vN; in float vDew; in float vT;
layout(location = 0) out vec4 o;
void main() {
  vec3 V = normalize(uCam - vWP);
  vec3 n = normalize(vN);
  if (dot(n, V) < 0.0) n = -n;
  // Dew: beads at fixed places along some blades, lit only near the mirror angle to the moon.
  float bead = step(0.55, vDew) * smoothstep(0.08, 0.02, abs(fract(vT * 4.0 + vDew * 7.0) - 0.5)) * smoothstep(0.3, 0.8, vT);
  float spec = pow(max(dot(reflect(-V, n), uMoonDir), 0.0), 40.0);
  vec3 col = vCol + MOON * spec * bead * 0.12 * (1.0 - 0.85 * uDay);
  col *= mix(vec3(1.0), vec3(0.95, 1.12, 0.4), uDay);   // Act I: sap green turning gold
  o = vec4(fog(col, vWP), 0.0);
  oG = vec4(n, length(uCam - vWP));
}`;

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

// ---------- Act I: painted scenery ----------
// Every flat is painted procedurally in its own metres (u across, v up): gouache in 1841 colour,
// flat shapes with hand-wobbled edges and brush streaks. No red anywhere: ambers, ochres, saffron,
// sap greens and a pale sky. The colour drains by road progress, flat by flat (vD), into the silver print.
export const PAINT_VERT = V + `
in vec3 aPos; in vec3 aNor; in vec2 aUv; in vec4 aK; in float aD;
uniform mat4 uVP;
out vec3 vWP; out vec3 vN; out vec2 vUv;
flat out vec4 vK; flat out float vD;
void main() { vWP = aPos; vN = aNor; vUv = aUv; vK = aK; vD = aD; gl_Position = uVP * vec4(aPos, 1.0); }`;

export const PAINT_FRAG = V + COMMON + `
in vec3 vWP; in vec3 vN; in vec2 vUv;
flat in vec4 vK; flat in float vD;   // kind, width, height, seed; drain start
uniform float uProg;
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 oG;

const vec3 CREAM = vec3(0.96, 0.90, 0.74), SAFFRON = vec3(0.95, 0.70, 0.20), AMBER = vec3(0.86, 0.53, 0.15);
const vec3 OCHRE = vec3(0.74, 0.57, 0.27), SAP = vec3(0.40, 0.50, 0.17), OLIVE = vec3(0.52, 0.51, 0.22);
const vec3 UMBER = vec3(0.30, 0.21, 0.12), SLATE = vec3(0.50, 0.58, 0.66), CHALK = vec3(0.96, 0.95, 0.90);
const vec3 STRAW = vec3(0.86, 0.70, 0.36), GRAPE = vec3(0.62, 0.40, 0.12);

// A brush streak at angle a, and a colour laid with it.
float streak(vec2 p, float a) { float c = cos(a), s = sin(a); return vn(vec2(c * p.x + s * p.y, -s * p.x + c * p.y) * vec2(1.2, 7.0)); }
vec3 dab(vec3 c, vec2 p, float a) { return c * (0.84 + 0.32 * streak(p, a)); }
float wob(vec2 p) { return fbm2(p) - 0.5; }
float fill(float d, float s) { return 1.0 - smoothstep(-s, s, d); }   // d < 0 inside
void lay(inout vec4 acc, vec3 c, float m) { acc.rgb = mix(acc.rgb, c, m); acc.a = max(acc.a, m); }
float box(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float seg(vec2 p, vec2 a, vec2 b, float r) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r; }
// A gable or thatch: base from x0 to x1 at y0, ridge from r0 to r1 at y1.
float roof(vec2 p, float y0, float y1, float x0, float x1, float r0, float r1) {
  float t = clamp((p.y - y0) / (y1 - y0), 0.0, 1.0);
  return max(max(y0 - p.y, p.y - y1), max(mix(x0, r0, t) - p.x, p.x - mix(x1, r1, t)));
}
// Autumn leaves: patches of ochre, amber, saffron and olive, dabbed.
vec3 leaf(vec2 q, float s) {
  float n = vn(q * 0.9 + s * 3.0), m = vn(q * 3.3 + s);
  vec3 c = mix(OCHRE, AMBER, smoothstep(0.3, 0.6, n));
  c = mix(c, SAFFRON, smoothstep(0.55, 0.8, m));
  c = mix(c, OLIVE, smoothstep(0.55, 0.8, vn(q * 0.6 + s + 11.0)) * 0.85);
  c = mix(c, SAP, smoothstep(0.7, 0.9, vn(q * 0.45 + s + 23.0)) * 0.7);
  // Clumps: shade between the leaf masses, a lit edge on top of each.
  float cl = vn(q * 2.4 + s * 5.0);
  c *= 0.5 + 0.62 * smoothstep(0.18, 0.7, cl) + 0.12 * smoothstep(0.75, 0.95, vn(q * 7.0));
  return dab(c, q * 1.5, 0.6 + n);
}

// The panorama: pale sky with a warm ray, mountains of every colour, the Rhine below,
// vine terraces, and far off on its rock the white castle with pepper-pot turrets.
vec4 cloth(vec2 p) {
  vec2 q = p + vec2(wob(p * 0.05) * 3.0, wob(p * 0.07 + 3.0) * 1.2);
  vec2 sunP = vec2(118.0, 29.0);
  vec3 c = mix(CREAM, vec3(0.72, 0.80, 0.85), smoothstep(10.0, 40.0, q.y));
  float sd = length((q - sunP) * vec2(0.05, 0.08));
  c = mix(c, vec3(1.0, 0.88, 0.58), exp(-sd * 1.4) * 0.85);
  float ang = atan(q.y - sunP.y, q.x - sunP.x);
  c = mix(c, vec3(1.0, 0.93, 0.72), smoothstep(0.55, 1.0, sin(ang * 13.0 + 2.0)) * smoothstep(70.0, 8.0, length(q - sunP)) * 0.2);
  float cl = fbm2(q * vec2(0.04, 0.12) + 1.7);
  c = mix(c, vec3(0.99, 0.95, 0.85), smoothstep(0.55, 0.75, cl) * smoothstep(14.0, 24.0, q.y) * 0.8);
  c = dab(c, q * 0.5, 0.25);
  float m1 = 17.0 + 8.0 * fbm2(vec2(q.x * 0.03, 1.0));
  c = mix(c, dab(mix(SLATE, vec3(0.66, 0.73, 0.78), smoothstep(m1 - 7.0, m1, q.y)), q, 0.9), fill(q.y - m1, 0.12));
  float m2 = 12.5 + 6.0 * fbm2(vec2(q.x * 0.045, 7.0));
  c = mix(c, dab(mix(vec3(0.64, 0.57, 0.40), vec3(0.82, 0.72, 0.47), smoothstep(m2 - 5.0, m2, q.y)), q, 0.8), fill(q.y - m2, 0.12));
  // The rock crest and the castle.
  float rx = q.x - 138.0;
  float rock = q.y - (22.0 - pow(abs(rx) / 9.0, 1.5) * 11.0 + wob(q * 0.6) * 1.2);
  vec3 rc = mix(vec3(0.58, 0.50, 0.38), vec3(0.78, 0.70, 0.54), smoothstep(-4.0, 3.0, rx + q.y * 0.2));
  c = mix(c, dab(rc, q * 1.5, 1.4), fill(rock, 0.1));
  float keep = box(q, vec2(138.0, 24.0), vec2(3.0, 2.3));
  float tw = min(box(q, vec2(134.6, 25.0), vec2(0.8, 3.3)), min(box(q, vec2(141.4, 25.0), vec2(0.8, 3.3)), box(q, vec2(138.4, 26.5), vec2(0.9, 4.6))));
  vec3 wall = mix(vec3(0.80, 0.78, 0.72), CHALK, smoothstep(-1.0, 1.0, rx));
  c = mix(c, wall, fill(min(keep, tw), 0.06));
  float pep = min(min(roof(q, 28.3, 31.0, 133.6, 135.6, 134.6, 134.6), roof(q, 28.3, 31.0, 140.4, 142.4, 141.4, 141.4)), roof(q, 31.1, 34.6, 137.3, 139.5, 138.4, 138.4));
  c = mix(c, vec3(0.38, 0.44, 0.52), fill(pep, 0.06));
  float win = box(vec2(fract(q.x * 0.9) - 0.5, q.y), vec2(0.0, 25.2), vec2(0.07, 0.35));
  c = mix(c, vec3(0.25, 0.27, 0.30), fill(win, 0.03) * fill(min(keep, tw) + 0.25, 0.05));
  // The Rhine in the valley, then the near hills under vine terraces.
  float m3 = 9.5 + 3.5 * fbm2(vec2(q.x * 0.06, 3.0));
  c = mix(c, dab(mix(SAP, OLIVE, vn(q * 0.2)), q, 1.2), fill(q.y - m3, 0.1) * fill(-rock, 0.1));
  float rv = 7.2 + 1.6 * sin(q.x * 0.045 + 1.0) + 0.6 * sin(q.x * 0.13);
  c = mix(c, dab(vec3(0.82, 0.88, 0.88), q * vec2(0.3, 2.0), 0.0), fill(abs(q.y - rv) - 0.5 - 0.25 * sin(q.x * 0.07), 0.08));
  float m4 = 5.0 + 2.2 * fbm2(vec2(q.x * 0.05, 9.0));
  vec3 h4 = mix(AMBER, SAFFRON, vn(q * 0.15 + 2.0));
  h4 *= 1.0 - 0.3 * smoothstep(0.32, 0.5, abs(fract((q.y - q.x * 0.18) * 1.4) - 0.5));
  c = mix(c, dab(h4, q, 0.4), fill(q.y - m4, 0.1));
  return vec4(c, 1.0);
}

vec4 wing(vec2 p, vec2 S, float s) {
  vec4 acc = vec4(0.0);
  vec2 q = p + vec2(wob(p * 0.6 + s), wob(p * 0.6 + s + 5.0)) * 0.35;
  float tx = S.x * 0.42 + 0.3 * sin(q.y * 0.35 + s);
  float tr = seg(q, vec2(S.x * 0.46, -1.0), vec2(tx, S.y * 0.75), 0.2 + 0.12 * (1.0 - q.y / S.y));
  tr = min(tr, seg(q, vec2(tx, S.y * 0.5), vec2(S.x * 0.86, S.y * 0.72), 0.08));
  tr = min(tr, seg(q, vec2(tx, S.y * 0.58), vec2(S.x * 0.12, S.y * 0.8), 0.07));
  lay(acc, dab(mix(UMBER, vec3(0.46, 0.36, 0.23), smoothstep(-0.2, 0.2, q.x - tx)), q * vec2(3.0, 0.5), 1.57), fill(tr, 0.04));
  float f = 1e3;
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    vec2 c = vec2(S.x * (0.12 + 0.76 * h11(fi + s * 7.0)), S.y * (0.56 + 0.36 * h11(fi * 3.1 + s)));
    f = min(f, length((q - c) * vec2(1.0, 1.15)) - (0.9 + 0.8 * h11(fi * 5.7 + s)));
  }
  f += (vn(q * 4.0) - 0.5) * 0.5;
  lay(acc, leaf(q, s) * mix(0.7, 1.12, smoothstep(S.y * 0.5, S.y, q.y)), fill(f, 0.05));
  return acc;
}

vec4 border(vec2 p, vec2 S, float s) {
  vec4 acc = vec4(0.0);
  vec2 q = p + vec2(wob(p * 0.5 + s), 0.0) * 0.4;
  float fr = 0.5 + 1.3 * vn(vec2(q.x * 0.5, s)) + 0.35 * sin(q.x * 1.3 + s);
  float d = fr - q.y + (vn(q * 5.0) - 0.5) * 0.3;
  // A swag of grapes now and then below the leaves.
  vec2 g = vec2(mod(q.x, 4.0) - 2.0, q.y - fr + 0.3);
  float gr = length(g * vec2(1.0, 0.7)) - 0.35;
  lay(acc, dab(mix(GRAPE, AMBER, vn(q * 6.0)), q * 3.0, 0.0), fill(gr, 0.03) * step(0.5, h11(floor(q.x / 4.0) + s)));
  lay(acc, leaf(q, s + 3.0) * mix(0.62, 1.05, smoothstep(fr, S.y, q.y)), fill(d, 0.04));
  return acc;
}

vec4 vines(vec2 p, vec2 S, float s) {
  vec4 acc = vec4(0.0);
  vec2 q = p + vec2(wob(p * 0.8 + s), wob(p * 0.8 + s + 2.0)) * 0.12;
  lay(acc, dab(UMBER, q * vec2(4.0, 1.0), 1.57), fill(abs(mod(q.x, 1.6) - 0.8) - 0.05, 0.01) * step(q.y, 1.75));
  float top = 1.2 + 0.45 * vn(vec2(q.x * 0.8, s)) + 0.15 * sin(q.x * 2.1);
  float bot = 0.5 + 0.2 * vn(vec2(q.x * 1.3, s + 4.0));
  lay(acc, leaf(q * 1.4, s), fill(max(q.y - top, bot - q.y) + (vn(q * 6.0) - 0.5) * 0.15, 0.03));
  vec2 g = vec2(mod(q.x, 0.8) - 0.4, q.y - bot + 0.05);
  lay(acc, dab(mix(GRAPE, vec3(0.80, 0.58, 0.20), vn(q * 9.0)), q * 4.0, 0.0), fill(length(g * vec2(1.0, 0.6)) - 0.13, 0.02) * step(0.35, h11(floor(q.x / 0.8) + s)));
  lay(acc, dab(mix(OLIVE, OCHRE, 0.5) * 0.7, q * 2.0, 0.0), fill(q.y - 0.25, 0.03));
  return acc;
}

vec4 cottage(vec2 p, float s) {
  vec4 acc = vec4(0.0);
  vec2 q = p + vec2(wob(p * 0.7 + s), wob(p * 0.7 + 9.0)) * 0.08;
  float wall = box(q, vec2(3.9, 1.7), vec2(2.6, 1.75));
  vec3 plaster = mix(CREAM * 0.95, OCHRE, smoothstep(0.5, 0.8, fbm2(q * 0.8)) * 0.4);
  lay(acc, dab(plaster, q * 2.0, 0.2), fill(wall, 0.02));
  float beams = min(min(abs(q.x - 1.4), abs(q.x - 6.4)), min(abs(q.y - 3.3), abs(q.y - 0.12)));
  beams = min(beams, abs((q.x - 4.0) - (q.y - 1.7) * 0.7) * 0.8);
  lay(acc, dab(UMBER, q * 3.0, 0.0), fill(beams - 0.09, 0.02) * fill(wall, 0.02) * step(q.x, 4.6));
  float door = box(q, vec2(2.65, 1.05), vec2(0.5, 1.05));
  lay(acc, dab(mix(vec3(0.38, 0.45, 0.21), vec3(0.30, 0.36, 0.17), step(0.5, fract(q.x * 3.3))), q * vec2(4.0, 0.6), 1.57), fill(door, 0.02));
  float win = box(q, vec2(5.3, 1.95), vec2(0.5, 0.45));
  lay(acc, vec3(0.16, 0.13, 0.09), fill(win, 0.02));
  lay(acc, CREAM * 0.9, fill(min(abs(q.x - 5.3), abs(q.y - 1.95)) - 0.04, 0.01) * fill(win, 0.01));
  // Thatch, lumpy at the edge, streaked straw.
  float th = roof(q, 3.1, 6.3, 0.2, 7.7, 2.6, 5.2) + wob(q * 1.5 + s) * 0.35;
  vec3 straw = mix(STRAW, OCHRE, smoothstep(4.0, 3.2, q.y) * 0.7);
  lay(acc, dab(straw, q * vec2(5.0, 0.6), 1.3 + 0.3 * sign(q.x - 3.9)), fill(th, 0.03));
  // The nest of vines over the left side and the roof, heavy with amber grapes.
  float v = length(q - vec2(0.5, 1.4)) - 1.3;
  v = min(v, length(q - vec2(1.0, 3.2)) - 1.45);
  v = min(v, length(q - vec2(1.9, 5.0)) - 1.3);
  v = min(v, length(q - vec2(3.3, 6.1)) - 1.0);
  v = min(v, length(q - vec2(7.1, 0.8)) - 0.9);
  v = min(v, length((q - vec2(5.0, 3.4)) * vec2(0.6, 2.0)) - 0.6);
  v += (vn(q * 4.0 + s) - 0.5) * 0.7;
  lay(acc, leaf(q * 1.3, s), fill(v, 0.03));
  float gp = length(vec2(fract(q.x * 1.6) - 0.5, fract(q.y * 1.1) - 0.5) * vec2(1.0, 0.7)) - 0.18;
  lay(acc, dab(GRAPE, q * 5.0, 0.0), fill(gp, 0.02) * fill(v + 0.3, 0.03) * step(0.6, vn(q * 1.7)));
  return acc;
}

vec4 hut(vec2 p, float s) {
  vec4 acc = vec4(0.0);
  vec2 q = p + vec2(wob(p * 0.7 + s), wob(p * 0.7 + 4.0)) * 0.07;
  float wall = box(q, vec2(3.25, 1.45), vec2(2.5, 1.5));
  vec3 wood = vec3(0.56, 0.42, 0.25) * (0.85 + 0.25 * step(0.5, fract(q.x * 3.6)));
  lay(acc, dab(wood, q * vec2(3.0, 0.5), 1.57), fill(wall, 0.02));
  lay(acc, dab(vec3(0.36, 0.27, 0.16), q * vec2(3.0, 0.5), 1.57), fill(box(q, vec2(2.3, 1.0), vec2(0.45, 1.0)), 0.02));
  lay(acc, dab(OCHRE, q * 3.0, 1.57), fill(box(q, vec2(4.6, 1.65), vec2(0.42, 0.36)), 0.02));
  float rf = roof(q, 2.75, 5.5, 0.2, 6.3, 3.0, 3.5) + wob(q * 1.2 + s) * 0.12;
  vec3 sh = vec3(0.50, 0.40, 0.27) * (0.85 + 0.2 * step(0.5, fract(q.y * 2.6)));
  lay(acc, dab(sh, q * vec2(0.6, 3.0), 0.0), fill(rf, 0.02));
  lay(acc, dab(UMBER, q * 3.0, 0.0), fill(min(box(q, vec2(5.2, 0.5), vec2(0.8, 0.06)), min(box(q, vec2(4.6, 0.25), vec2(0.05, 0.25)), box(q, vec2(5.8, 0.25), vec2(0.05, 0.25)))), 0.02));
  return acc;
}

vec4 daisies(vec2 p, float s) {
  vec4 acc = vec4(0.0);
  vec2 q = p;
  float gh = 0.32 + 0.35 * vn(vec2(q.x * 9.0, s)) + 0.15 * vn(vec2(q.x * 31.0, 2.0));
  lay(acc, dab(mix(SAP, OLIVE, vn(q * 3.0)) * (0.55 + 0.45 * q.y / gh), q * vec2(8.0, 0.4), 1.57), fill(q.y - gh, 0.02));
  vec2 cell = floor(q / 0.32), f = q - (cell + 0.5) * 0.32;
  vec2 j = (vec2(h21(cell + s), h21(cell + s + 7.0)) - 0.5) * 0.16;
  vec2 d = f - j;
  float pet = length(d) - 0.075 * (0.75 + 0.25 * cos(atan(d.y, d.x) * 9.0));
  float on = step(q.y, gh + 0.05) * step(0.45, h21(cell + 3.0 + s));
  lay(acc, CHALK, fill(pet, 0.006) * on);
  lay(acc, SAFFRON, fill(length(d) - 0.025, 0.005) * on);
  float bench = min(box(q, vec2(4.2, 0.48), vec2(0.65, 0.05)), min(box(q, vec2(4.2, 0.82), vec2(0.65, 0.04)), min(box(q, vec2(3.65, 0.4), vec2(0.04, 0.45)), box(q, vec2(4.75, 0.4), vec2(0.04, 0.45)))));
  lay(acc, dab(vec3(0.46, 0.34, 0.20), q * 4.0, 0.0), fill(bench, 0.01));
  return acc;
}

// One rider on the raised road: horse, rider, and for the first a hunting horn.
float horse(vec2 q, vec2 b) {
  float d = length((q - b - vec2(0.0, 1.35)) * vec2(1.0, 2.2)) - 0.85;
  d = min(d, seg(q, b + vec2(0.6, 1.5), b + vec2(1.0, 2.15), 0.16));
  d = min(d, seg(q, b + vec2(1.0, 2.15), b + vec2(1.4, 1.85), 0.12));
  d = min(d, min(seg(q, b + vec2(-0.55, 1.2), b + vec2(-0.6, 0.0), 0.06), seg(q, b + vec2(-0.3, 1.2), b + vec2(-0.2, 0.0), 0.06)));
  d = min(d, min(seg(q, b + vec2(0.45, 1.2), b + vec2(0.5, 0.0), 0.06), seg(q, b + vec2(0.65, 1.2), b + vec2(0.8, 0.0), 0.06)));
  return min(d, seg(q, b + vec2(-0.8, 1.45), b + vec2(-1.05, 0.8), 0.07));
}
float rider(vec2 q, vec2 b) {
  float d = seg(q, b + vec2(-0.05, 1.75), b + vec2(0.05, 2.5), 0.19);
  d = min(d, length(q - b - vec2(0.08, 2.78)) - 0.14);
  return min(d, box(q, b + vec2(0.08, 2.98), vec2(0.2, 0.06)));
}
vec4 hunt(vec2 p, vec2 S, float s) {
  vec4 acc = vec4(0.0);
  vec2 q = p + vec2(wob(p * 0.8 + s), wob(p * 0.8 + 6.0)) * 0.06;
  float top = 1.0 + 0.085 * q.x;   // the road rises out of the valley
  lay(acc, dab(mix(OCHRE, UMBER, 0.35), q * 1.5, 0.3), fill(q.y - top, 0.03));
  lay(acc, dab(SAP, q * vec2(6.0, 0.6), 1.57), fill(abs(q.y - top + 0.12) - 0.14 - 0.08 * vn(q * 7.0), 0.02));
  for (int i = 0; i < 3; i++) {
    float x = 7.0 + float(i) * 4.4;
    vec2 b = vec2(x, 1.0 + 0.085 * x);
    lay(acc, dab(mix(vec3(0.38, 0.26, 0.15), vec3(0.24, 0.17, 0.10), float(i == 1)), q * 3.0, 0.4), fill(horse(q, b), 0.02));
    vec3 coat = i == 0 ? SAP : i == 1 ? SLATE * 0.8 : OCHRE;
    lay(acc, dab(coat, q * 3.0, 1.2), fill(rider(q, b), 0.02));
  }
  vec2 b0 = vec2(7.0, 1.6);
  float horn = min(seg(q, b0 + vec2(0.15, 2.3), b0 + vec2(0.7, 2.6), 0.04), length(q - b0 - vec2(0.78, 2.65)) - 0.13);
  lay(acc, vec3(0.88, 0.70, 0.32), fill(horn, 0.01));
  vec2 b2 = vec2(15.8, 2.34);
  lay(acc, UMBER, fill(seg(q, b2 + vec2(-0.1, 1.9), b2 + vec2(-0.1, 4.0), 0.03), 0.01));
  lay(acc, dab(SAFFRON, q * 3.0, 0.0), fill(roof(vec2(q.y, q.x), b2.y + 3.3, b2.y + 4.0, b2.x - 0.1, b2.x - 0.1, b2.x + 1.3, b2.x + 1.3), 0.02));
  for (int i = 0; i < 2; i++) {
    vec2 h = vec2(3.6 + float(i) * 1.3, 1.0 + 0.085 * (3.6 + float(i) * 1.3));
    float d = length((q - h - vec2(0.0, 0.42)) * vec2(1.0, 2.6)) - 0.42;
    d = min(d, min(seg(q, h + vec2(-0.3, 0.4), h + vec2(-0.32, 0.0), 0.04), seg(q, h + vec2(0.3, 0.4), h + vec2(0.34, 0.0), 0.04)));
    d = min(d, length(q - h - vec2(0.48, 0.6)) - 0.11);
    lay(acc, dab(mix(CHALK, OCHRE, 0.4), q * 4.0, 0.0), fill(d, 0.015));
  }
  return acc;
}

vec4 cart(vec2 p, float s) {
  vec4 acc = vec4(0.0);
  vec2 q = p + vec2(wob(p * 0.9 + s), wob(p * 0.9 + 2.0)) * 0.05;
  // The pile of grapes and leaves, the baskets, the bed, the wheel.
  float pile = length((q - vec2(3.4, 1.95)) * vec2(0.45, 1.3)) - 0.75 + (vn(q * 5.0) - 0.5) * 0.4;
  lay(acc, mix(leaf(q * 1.6, s), dab(GRAPE, q * 5.0, 0.0), step(0.55, vn(q * 3.0))), fill(pile, 0.02));
  for (int i = 0; i < 2; i++) {
    float b = box(q, vec2(2.3 + float(i) * 2.4, 2.05), vec2(0.42, 0.32));
    lay(acc, OCHRE * (0.8 + 0.3 * step(0.5, fract((q.x + q.y) * 6.0))), fill(b, 0.015));
  }
  float bed = box(q, vec2(3.4, 1.55), vec2(2.4, 0.33));
  lay(acc, dab(vec3(0.55, 0.40, 0.22) * (0.85 + 0.2 * step(0.5, fract(q.y * 4.0))), q * vec2(0.6, 4.0), 0.0), fill(bed, 0.015));
  lay(acc, dab(UMBER, q * 3.0, 0.0), fill(seg(q, vec2(5.7, 1.5), vec2(6.9, 1.05), 0.06), 0.01));
  vec2 w = q - vec2(2.6, 0.85);
  float r = length(w), sp = abs(fract(atan(w.y, w.x) / 6.2832 * 10.0) - 0.5) * r * 0.6;
  float wh = min(abs(r - 0.78) - 0.07, max(r - 0.78, sp - 0.035));
  lay(acc, UMBER, fill(min(wh, r - 0.12), 0.012));
  // The harvest crown on its pole, with streamers.
  lay(acc, UMBER, fill(seg(q, vec2(1.1, 1.8), vec2(1.1, 3.95), 0.045), 0.01));
  float cr = abs(length((q - vec2(1.1, 4.0)) * vec2(1.0, 1.4)) - 0.42) - 0.13 + (vn(q * 9.0) - 0.5) * 0.08;
  lay(acc, leaf(q * 3.0, s + 2.0) * 1.08, fill(cr, 0.012));
  float st = min(abs(q.x - 0.85 - 0.08 * sin(q.y * 6.0)) - 0.04, abs(q.x - 1.35 - 0.08 * sin(q.y * 6.0 + 1.0)) - 0.04);
  lay(acc, mix(SAFFRON, SAP, step(1.1, q.x)), fill(st, 0.008) * step(2.6, q.y) * step(q.y, 3.75));
  return acc;
}

// The floorcloth of the mad scene: a worn ochre circle, a dropped sword, scattered petals.
vec4 floorcloth(vec2 p, vec2 S, float s) {
  vec4 acc = vec4(0.0);
  vec2 q = p - S * 0.5;
  float d = length(q) - 4.1 + wob(q * 0.6 + s) * 0.5;
  lay(acc, dab(mix(vec3(0.80, 0.66, 0.42), vec3(0.70, 0.56, 0.34), vn(q * 0.7)), q * 1.2, 0.4), fill(d, 0.05));
  lay(acc, vec3(0.58, 0.45, 0.27), fill(abs(length(q) - 3.3) - 0.04, 0.02) * fill(d, 0.05) * 0.6);
  vec2 a = vec2(-1.6, -1.0), b = vec2(1.4, 0.9), t = normalize(b - a), n = vec2(-t.y, t.x);
  lay(acc, mix(vec3(0.74, 0.76, 0.78), CHALK, step(0.0, dot(q - a, n))), fill(seg(q, a, b, 0.045), 0.006));
  lay(acc, vec3(0.86, 0.68, 0.30), fill(seg(q, b - n * 0.32, b + n * 0.32, 0.04), 0.006));
  lay(acc, UMBER, fill(seg(q, b, b + t * 0.42, 0.04), 0.006));
  lay(acc, vec3(0.86, 0.68, 0.30), fill(length(q - b - t * 0.5) - 0.07, 0.006));
  vec2 cell = floor(q / 0.5), f = q - (cell + 0.5) * 0.5 - (vec2(h21(cell), h21(cell + 4.0)) - 0.5) * 0.3;
  lay(acc, CHALK, fill(length(f * vec2(1.0, 2.2)) - 0.045, 0.006) * step(0.8, h21(cell + 9.0)) * fill(d, 0.05));
  return acc;
}

// The gauze: an amber wash and a garland of vines, transparent where unpainted.
vec4 gauze(vec2 p, vec2 S, float s) {
  vec4 acc = vec4(CREAM, 0.0);
  float wash = smoothstep(2.0, S.y, p.y) * (0.6 + 0.4 * fbm2(p * 0.08));
  acc = vec4(mix(CREAM, vec3(1.0, 0.86, 0.55), wash), 0.2 + 0.5 * wash);
  float x = mod(p.x, 10.0) / 10.0 * 2.0 - 1.0;
  float swag = S.y - 1.0 - 2.2 * (1.0 - x * x);
  float g = abs(p.y - swag) - 0.5 + (vn(p * 3.0) - 0.5) * 0.5;
  lay(acc, leaf(p, s), fill(g, 0.04));
  return acc;
}

void main() {
  float kind = vK.x, s = vK.w;
  vec2 S = vK.yz, p = vUv;
  bool back = !gl_FrontFacing;
  if (back) p.x = S.x - p.x;   // a flat seen from behind: the painting shows through the canvas, reversed
  vec4 acc;
  if (kind < 0.5) acc = cloth(p);
  else if (kind < 1.5) acc = wing(p, S, s);
  else if (kind < 2.5) acc = border(p, S, s);
  else if (kind < 3.5) acc = cottage(p, s);
  else if (kind < 4.5) acc = hut(p, s);
  else if (kind < 5.5) acc = vines(p, S, s);
  else if (kind < 6.5) acc = daisies(p, s);
  else if (kind < 7.5) acc = hunt(p, S, s);
  else if (kind < 8.5) acc = cart(p, s);
  else if (kind < 9.5) acc = floorcloth(p, S, s);
  else acc = gauze(p, S, s);

  // The drain: this flat's colour leaves it over a short stretch of road.
  float dr = smoothstep(vD, vD + 0.045, uProg);
  if (kind > 9.5) {
    // Gauze: front light off, back light on. The picture fades and the cloth turns transparent;
    // close up it opens anyway so the walk passes through. Static per-pixel dither, like the grain.
    float a = acc.a * (1.0 - dr) * smoothstep(0.8, 4.0, length(uCam - vWP));
    if (h21(gl_FragCoord.xy) > a) discard;
  } else if (acc.a < 0.5) discard;

  vec3 paint = acc.rgb;
  paint = mix(paint, vec3(dot(paint, vec3(0.2126, 0.7152, 0.0722))), dr);
  vec3 col = pow(paint, vec3(2.2)) * mix(0.1, 0.3, uDay) * (back ? 0.62 : 1.0);
  vec3 n = normalize(vN) * (back ? -1.0 : 1.0);
  o = vec4(mix(col, fog(col, vWP), 0.6), 0.0);
  oG = vec4(n, length(uCam - vWP));
}`;

// ---------- The Wilis: a phantasmagoria ----------
// Each Wili is a lantern slide: a Romantic-tutu silhouette drawn as a 2D SDF into an atlas
// (4 x 4 cells, one per dancer, each cell 2 m x 2 m), then projected onto drifting fog sheets.
export const DANCER_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform vec4 uPose[16];   // x = arabesque (0 port de bras .. 1 arabesque), y = arm breath phase, z = facing (-1..1)
uniform int uN;
float seg(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
vec2 dirA(float a) { return vec2(sin(a), -cos(a)); }   // angle from straight down, positive = forward
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
void main() {
  vec2 cell = floor(vUv * 4.0);
  int i = int(cell.y * 4.0 + cell.x);
  if (i >= uN) { o = vec4(0.0); return; }
  vec2 lu = fract(vUv * 4.0);
  vec4 P = uPose[i];
  float A = P.x, breath = 0.5 + 0.5 * sin(P.y);
  float f = P.z;
  vec2 p = vec2((lu.x - 0.5) * 2.0, lu.y * 2.0 - 0.03);
  p.x /= sign(f + 1e-4) * max(abs(f), 0.45);             // turning narrows her, then mirrors
  p.x -= 0.08;
  float px = 0.014;

  float tilt = A * 0.32;                                 // the torso tips forward in arabesque
  vec2 up = vec2(sin(tilt), cos(tilt));
  vec2 hip = vec2(0.0, 0.93);
  vec2 sh = hip + up * 0.46;
  vec2 head = hip + up * 0.65 + vec2(0.02, 0.0);

  // Supporting leg en pointe.
  float d = seg(p, hip, vec2(0.015, 0.48), 0.055, 0.04);
  d = min(d, seg(p, vec2(0.015, 0.48), vec2(0.0, 0.0), 0.04, 0.014));
  // Working leg: a low tendu forward in port de bras, lifted long behind in arabesque.
  float la = mix(0.2, -1.5, A);
  vec2 kn = hip + dirA(la) * 0.46, ft = kn + dirA(la - 0.04 * A) * 0.45;
  d = min(d, seg(p, hip, kn, 0.05, 0.038));
  d = min(d, seg(p, kn, ft, 0.036, 0.012));
  // Torso, neck, head with a bun at the nape.
  d = smin(d, seg(p, hip + up * 0.05, sh - up * 0.03, 0.068, 0.092), 0.04);
  d = min(d, seg(p, sh, sh + up * 0.12, 0.03, 0.027));
  d = min(d, length((p - head) * vec2(1.0, 0.9)) - 0.082);
  d = min(d, length(p - head + vec2(0.075, 0.0)) - 0.038);
  // Arms: rounded overhead in fifth for port de bras, long and open in arabesque. They breathe slowly.
  float b = breath * 0.16;
  float aF = mix(2.7 - b, 1.95 + b * 0.4, A) + tilt, eF = mix(0.6 + b, -0.1, A);
  float aB = mix(-2.7 + b, -1.55 - b * 0.3, A) + tilt, eB = mix(-0.6 - b, 0.1, A);
  vec2 s1 = sh - up * 0.02;
  vec2 e1 = s1 + dirA(aF) * 0.27, w1 = e1 + dirA(aF + eF) * 0.25;
  vec2 e2 = s1 + dirA(aB) * 0.27, w2 = e2 + dirA(aB + eB) * 0.25;
  d = min(d, min(seg(p, s1, e1, 0.03, 0.024), seg(p, e1, w1, 0.023, 0.012)));
  d = min(d, min(seg(p, s1, e2, 0.03, 0.024), seg(p, e2, w2, 0.023, 0.012)));
  float body = smoothstep(px, -px, d);

  // Romantic tutu: a bell of tulle from the waist to mid-calf with a scalloped hem.
  vec2 q = p - (hip + up * 0.08);
  float ct = cos(tilt * 0.5), st = sin(tilt * 0.5);
  q = vec2(ct * q.x - st * q.y, st * q.x + ct * q.y);
  float v = clamp(-q.y / 0.55, 0.0, 1.0);
  float flare = A * 0.09 * v;
  float half_ = 0.07 + 0.42 * pow(v, 0.6) + flare * 0.5;
  float cx = -flare * 0.6 + sin(P.y * 0.7 + v * 3.0) * 0.015 * v;
  float hem = 0.014 * sin(q.x * 55.0) * v * v;
  float dsk = max(abs(q.x - cx) - half_, max(q.y, -q.y - 0.55 - hem));
  float tulle = smoothstep(px * 2.0, -px * 3.0, dsk) * (0.5 + 0.2 * (1.0 - v));

  float lum = clamp(max(body, tulle) + body * tulle * 0.25, 0.0, 1.0);
  o = vec4(lum, lum, lum, 1.0);
}`;

// Fog sheets: instance = dancer * 4 + k. k 0..2 are sheets at different depths
// (the image doubles slightly), k 3 is the scattering halo lit by the moon.
export const SHEET_VERT = V + COMMON + `
uniform mat4 uVP;
out vec2 vQ; out vec3 vWP; out float vNear;
flat out int vI; flat out int vK;
void main() {
  int i = gl_InstanceID / 4, k = gl_InstanceID - i * 4;
  vec2 c = vec2[6](vec2(0, 0), vec2(1, 0), vec2(1, 1), vec2(0, 0), vec2(1, 1), vec2(0, 1))[gl_VertexID];
  vec4 W = uWili[i], B = uWiliB[i];
  vec3 toC = normalize(vec3(uCam.x - W.x, 0.0, uCam.z - W.z));
  vec3 R = vec3(toC.z, 0.0, -toC.x);
  float s = B.y * 2.0, fk = float(k);
  float depth = 0.0, grow = 1.0;
  vec2 ofs = vec2(0.0);
  if (k == 1) { depth = 0.35; grow = 1.04; ofs = vec2(0.05, 0.02); }
  else if (k == 2) { depth = -0.4; grow = 1.08; ofs = vec2(-0.06, -0.01); }
  else if (k == 3) { grow = 2.4; }
  // The sheets breathe a little against each other, so the doubling shifts with the mist.
  ofs += 0.025 * vec2(sin(uTime * 0.23 + fk * 2.0 + B.x * 6.0), sin(uTime * 0.17 + fk + B.x * 4.0)) * step(0.5, fk) * step(fk, 2.5);
  vec2 q = (c - 0.5) * grow;
  vec3 wp = W.xyz + toC * depth + R * (q.x * s + ofs.x) + vec3(0.0, s * 0.5 + q.y * s + ofs.y, 0.0);
  vec2 dp = W.xz - uPtr.xz;
  vNear = exp(-dot(dp, dp) * 0.3) * uPtr.w;
  vQ = q + 0.5; vWP = wp; vI = i; vK = k;
  gl_Position = uVP * vec4(wp, 1.0);
}`;

export const SHEET_FRAG = V + COMMON + `
in vec2 vQ; in vec3 vWP; in float vNear;
flat in int vI; flat in int vK;
out vec4 o;
uniform sampler2D uAtlas, uG;
void main() {
  // Soft intersection with the scene (G-buffer distance), so no hard lines on the ground.
  float sd = texture(uG, gl_FragCoord.xy / vec2(textureSize(uG, 0))).w;
  float dist = length(uCam - vWP);
  float soft = clamp((sd - dist) / 0.6, 0.0, 1.0);
  if (soft <= 0.0) discard;
  vec4 B = uWiliB[vI];
  float fk = float(vK);
  // The drifting fog the light lands on: slowly rising, different on every sheet.
  vec2 fp = vec2(vWP.x + vWP.z * 0.7, vWP.y) * 1.6 + vec2(fk * 3.7, -uTime * 0.06);
  float mist = fbm2(fp);
  float flick = 0.94 + 0.06 * sin(uTime * 1.3 + float(vI) * 2.1 + fk);   // a lantern's soft unsteadiness, well under 3 Hz
  vec3 col;
  if (vK < 3) {
    if (any(lessThan(vQ, vec2(0.0))) || any(greaterThan(vQ, vec2(1.0)))) discard;
    vec2 warp = (vec2(vn(fp * 2.5), vn(fp * 2.5 + 9.0)) - 0.5) * 0.03;
    vec2 cell = vec2(float(vI % 4), float(vI / 4));
    vec2 auv = (cell + clamp(vQ + warp, 0.004, 0.996)) / 4.0;
    float lod = 0.5 + fk * 0.9 + (1.0 - mist) * 0.9;            // softer where the mist is thin
    float a = textureLod(uAtlas, auv, lod).r;
    float dens = smoothstep(0.2, 0.75, mist);
    col = mix(MOON, GLOW, 0.35) * a * (vK == 0 ? 1.0 : 0.4) * (0.3 + 0.9 * dens) * 0.1;
  } else {
    vec2 hq = (vQ - vec2(0.5, 0.47)) * vec2(1.0, 0.8);
    float r2 = dot(hq, hq);
    vec3 V = normalize(uCam - vWP);
    float fwd = pow(max(dot(-V, uMoonDir), 0.0), 3.0);           // brighter when she stands against the moon
    col = mix(GLOW, MOON, 0.5) * (exp(-r2 * 8.0) * 0.012 + exp(-r2 * 40.0) * 0.008) * (0.5 + mist) * (1.0 + 2.0 * fwd);
  }
  o = vec4(col * B.z * flick * fogT(vWP) * soft * (1.0 + vNear * 0.6) * (1.0 - uDay), 1.0);
}`;


// ---------- Motes: sparse mist specks drifting in the moonlight ----------
export const MOTE_VERT = V + COMMON + `
uniform mat4 uVP; uniform float uPx;
out float vA;
void main() {
  float id = float(gl_VertexID);
  vec3 h = vec3(h11(id * 1.31), h11(id * 7.17 + 1.0), h11(id * 3.73 + 2.0));
  vec3 box = vec3(36.0, 3.5, 36.0);
  vec3 p = h * box + vec3(sin(uTime * 0.05 + id), 0.0, cos(uTime * 0.04 + id * 0.5)) * 1.5 + vec3(uTime * 0.008, 0.0, 0.0);
  p.xz = mod(p.xz - uCam.xz + box.xz * 0.5, box.xz) - box.xz * 0.5 + uCam.xz;
  p.y = uCam.y - 1.4 + mod(h.y * box.y + uTime * 0.01 * (h.x - 0.5), box.y);
  vec4 c = uVP * vec4(p, 1.0);
  gl_Position = c;
  gl_PointSize = clamp(uPx * 0.35 / max(c.w, 0.1), 2.0, 48.0);
  vA = 0.03 * (1.0 - uDay) * (0.6 + 0.4 * sin(uTime * 0.3 + id * 2.1)) * smoothstep(28.0, 4.0, c.w) * smoothstep(0.3, 1.5, c.w);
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
uniform float uShift;
vec3 rayAt(vec2 uv) { vec2 n = uv * 2.0 - 1.0; n.x -= uShift; return normalize(uFwd + n.x * uTan.x * uRight + n.y * uTan.y * uUp); }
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
// Long exposure: the glow layer is accumulated and decays in place (no drift).
export const TRAIL_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uPrev, uGlow;
uniform float uDecay;
void main() {
  vec3 g = texture(uGlow, vUv).rgb;
  vec2 uv = vUv;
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


// Gelatin silver print: hard contrast without clipping, paper-white highlights,
// heavy static grain and a slight darkroom edge burn. No border.
export const COMPOSITE_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uScene, uTrail, uBloom, uAO, uSSR;
uniform float uBloomNorm, uVeil, uAspect, uExposure, uUseAO, uUseSSR, uPosterW, uChroma;
uniform vec2 uRes;
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float vnz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 aces(vec3 x) { return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

void main() {
  vec2 uv = vUv;
  vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
  vec3 c = texture(uScene, uv).rgb;
  if (uUseAO > 0.5) c *= mix(0.25, 1.0, texture(uAO, uv).r);
  if (uUseSSR > 0.5) c += texture(uSSR, uv).rgb;
  c += texture(uTrail, uv).rgb;
  vec3 bl = texture(uBloom, uv).rgb * uBloomNorm;
  c = mix(c, bl, 0.06) + bl * 0.07;
  c *= uExposure;
  // Poster: the scene softens, and the band under the title falls to black ground.
  c = mix(c, bl * uExposure, uVeil * 0.25);
  c *= 1.0 - uVeil * 0.94 * smoothstep(uPosterW * 1.3, uPosterW * 0.3, vUv.x);
  c *= 1.0 - uVeil * 0.35 * uChroma;
  c = pow(aces(c), vec3(1.0 / 2.2));
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 hue = clamp(mix(vec3(1.0), c / max(l, 1e-3), 1.05), 0.0, 2.5);   // Act I keeps its colour ratio

  // Hard paper grade: crushed blacks, a long shoulder into paper white.
  l = clamp((l - 0.03) / 0.9, 0.0, 1.0);
  l = mix(l, l * l * (3.0 - 2.0 * l), 0.65);
  l *= 1.0 - 0.28 * smoothstep(0.25, 0.85, length(q / vec2(uAspect, 1.0)));

  // Grain fixed to the print: it never crawls and never flickers.
  float px = max(uRes.y / 900.0, 1.0);
  vec2 gp = floor(vUv * uRes / (1.5 * px));
  float g = (hash(gp) - 0.5) * 0.7 + (vnz(vUv * uRes / (3.5 * px)) - 0.5) * 0.6;
  l = clamp(l + g * 0.15 * (0.35 + 0.65 * (1.0 - abs(l - 0.45) * 1.6)), 0.0, 1.0);
  vec3 paper = vec3(0.965, 0.958, 0.94);
  o = vec4(mix(vec3(l) * paper, clamp(l * hue, 0.0, 1.0) * mix(paper, vec3(1.0), 0.5), uChroma), 1.0);
}`;
