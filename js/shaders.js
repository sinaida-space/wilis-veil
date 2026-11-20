// GLSL sources for the forest. Every scene shader shares COMMON:
// noise, fog, the moon's shadow map and the light the Wilis cast on their surroundings.
// Scene fragment shaders write two targets: colour (alpha = reflectance for SSR)
// and a G-buffer (world normal, distance from the camera) for SSAO and SSR.

const V = '#version 300 es\n';

export const COMMON = `
precision highp float;
precision highp int;
float gDec(float w) { return w * w * 1000.0; }   // G-buffer distance back to metres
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
#define MOON (mix(MOON_N, vec3(1.0, 0.8, 0.52), uDay) * (1.0 + 3.4 * uDay))
// Amber: the one warm accent of Act I (sunlight in the haze, dust, backlit vines).
const vec3 AMBER = vec3(1.0, 0.7, 0.36);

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
  return mix(acc / 9.0, 1.0, uDay * 0.18);   // late sun: long shadows, opened a little by the sky
}
// One tap, for per-vertex lighting (grass).
float shadow1(vec3 wp) {
  vec3 s = shadowCoord(wp, vec3(0.0, 1.0, 0.0));
  if (any(lessThan(s, vec3(0.0))) || any(greaterThan(s, vec3(1.0)))) return 1.0;
  return mix(texture(uShadow, vec3(s.xy, s.z - 0.0012)), 1.0, uDay * 0.18);
}

// Fog colour: deep ink, lifted toward the moon (in-scattering).
vec3 fogCol(vec3 rd) {
  float m = max(dot(rd, uMoonDir), 0.0);
  vec3 night = vec3(0.004, 0.008, 0.016) + vec3(0.035, 0.055, 0.085) * pow(m, 12.0) + vec3(0.012, 0.022, 0.04) * m * m + vec3(0.008, 0.012, 0.02) * pow(m, 5.0);
  // By day the haze scatters the low sun forward: a wide warm aureole and a tight bright core.
  vec3 day = DAY_FOG * (0.78 + 0.1 * m) + AMBER * (pow(m, 8.0) * 0.07 + pow(m, 60.0) * 0.3);
  return mix(night, day, uDay);
}

// Exponential height fog, broken up by slowly drifting 3D noise.
vec3 fog(vec3 col, vec3 wp) {
  vec3 d = wp - uCam;
  float dist = length(d);
  vec3 rd = d / dist;
  float a = mix(0.045, 0.017, uDay), b = 0.3;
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
  float a = mix(0.045, 0.017, uDay), b = 0.3;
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
layout(location = 1) out vec4 oG;   // world normal, distance from the camera (encoded, see gEnc)
// Distance stored as sqrt(d / 1000): float targets lose nothing, RGBA8 keeps about 0.5 m near and the sky at 1.
float gEnc(float d) { return sqrt(clamp(d, 0.0, 1000.0) * 0.001); }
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
  float sm = max(dot(rd, uMoonDir), 0.0);
  overcast += AMBER * (pow(sm, 8.0) * 0.05 + pow(sm, 80.0) * 0.4 + smoothstep(0.9993, 0.9997, sm) * 4.0);
  col = mix(col, overcast, uDay);
  o = vec4(col, 0.0);
  oG = vec4(0.0, 1.0, 0.0, 1.0);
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

  // Fine relief fades with distance so the ground never sparkles; a photograph shows it as soft texture.
  float hgt = fbm2(vWP.xz * 3.0) * 0.7 + vn(vWP.xz * 14.0) * 0.3 * (1.0 - smoothstep(5.0, 22.0, length(uCam - vWP)));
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
  oG = vec4(mix(n0, nr, wet), gEnc(dist));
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
  oG = vec4(n * 0.5, gEnc(length(uCam - vWP)));   // half-length normal: the print knows this is grass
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
  oG = vec4(n0, gEnc(length(uCam - vWP)));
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
  oG = vec4(n0, gEnc(dist));
}`;

// ---------- Act I: painted scenery ----------
// Every flat is painted procedurally in its own metres (u across, v up): gouache in 1841 colour,
// flat shapes with hand-wobbled edges and brush streaks. No red anywhere: ambers, ochres, saffron,
// sap greens and a pale sky. The colour drains by road progress, flat by flat (vD), into the silver print.
// ---------- Act I: the village meshes ----------
// Solid geometry with a paper value per vertex (0 = ink, 1 = bare paper). Lit by the sun or the moon,
// fogged, written to the G-buffer; the composite engraves it.
export const VILLAGE_VERT = V + `
in vec3 aPos; in vec3 aNor; in float aC;
uniform mat4 uVP; uniform float uTime;
out vec3 vWP; out vec3 vN; out float vC;
void main() {
  vec3 p = aPos;
  // Tones above 3.5 are leaves (world.js LEAF = 4): a soft breeze, travelling gusts along the wind.
  if (aC > 3.5) {
    float gust = 0.45 + 0.55 * sin(uTime * 0.31 + dot(p.xz, vec2(0.07, 0.03)));
    float w = sin(uTime * 1.4 + p.x * 0.8 + p.z * 0.5) * 0.6 + sin(uTime * 2.9 + p.x * 2.1 - p.z * 1.7 + p.y) * 0.4;
    p.xz += vec2(0.94, 0.34) * w * 0.05 * gust;
    p.y += w * 0.012 * gust;
  }
  vWP = p; vN = aNor; vC = aC; gl_Position = uVP * vec4(p, 1.0);
}`;

export const VILLAGE_FRAG = V + COMMON + FRAG_LIB + `
in vec3 vWP; in vec3 vN; in float vC;
layout(location = 0) out vec4 o;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float sh = shadowAt(vWP, n);
  float dif = max(dot(n, uMoonDir), 0.0) * sh;
  // Tones above 1.5 mark plaster (world.js PLASTER = 2): limewash over uneven render, broken into
  // soft blotches and faint vertical weathering, fixed in world space so it never crawls.
  float t = vC, leaf = 0.0;
  if (vC > 3.5) { t = vC - 4.0; leaf = 1.0; }
  else if (vC > 1.5) {
    t = vC - 2.0;
    float pl = vn3(vWP * 1.3) * 0.6 + vn3(vWP * 4.3 + 7.0) * 0.4;
    t *= (0.72 + 0.42 * pl) * (0.9 + 0.1 * vn3(vec3(vWP.x * 7.0, vWP.y * 0.5, vWP.z * 7.0)));
  }
  vec3 alb = vec3(t * t);
  vec3 col = alb * MOON * (0.05 + 0.16 * dif) + alb * vec3(0.02, 0.022, 0.024) * (0.5 + 0.5 * n.y);
  // Overcast day: the whole sky is the light, so faces facing up and walls in shade stay open.
  col += alb * uDay * vec3(0.15, 0.155, 0.16) * (0.55 + 0.45 * n.y);
  // Contre-jour: leaves glow where the low sun shines through them, and every edge facing it takes a rim.
  vec3 vd = normalize(vWP - uCam);
  float back = max(dot(vd, uMoonDir), 0.0);
  col += alb * MOON * AMBER * leaf * pow(back, 4.0) * sh * 0.12 * uDay;
  col += alb * MOON * pow(1.0 - abs(dot(n, vd)), 4.0) * back * sh * 0.15 * uDay;
  col += alb * wiliLight(vWP, n) * 2.0;
  o = vec4(fog(col, vWP), 0.0);
  oG = vec4(n, gEnc(length(uCam - vWP)));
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
  float sd = gDec(texture(uG, gl_FragCoord.xy / vec2(textureSize(uG, 0))).w);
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
uniform float uMode;     // 0 = night mist specks, 1 = day dust and pollen
uniform float uSettle;   // 1 = the curtain's particles have just arrived, 0 = settled into the drift
uniform float uBase;     // dust count at rest; ids above it exist only while the arrival settles
out float vA; out float vS;
void main() {
  float id = float(gl_VertexID);
  vec3 h = vec3(h11(id * 1.31), h11(id * 7.17 + 1.0), h11(id * 3.73 + 2.0));
  if (uMode < 0.5) {
    vec3 box = vec3(36.0, 3.5, 36.0);
    vec3 p = h * box + vec3(sin(uTime * 0.05 + id), 0.0, cos(uTime * 0.04 + id * 0.5)) * 1.5 + vec3(uTime * 0.008, 0.0, 0.0);
    p.xz = mod(p.xz - uCam.xz + box.xz * 0.5, box.xz) - box.xz * 0.5 + uCam.xz;
    p.y = uCam.y - 1.4 + mod(h.y * box.y + uTime * 0.01 * (h.x - 0.5), box.y);
    vec4 c;
    float b = clamp(uSettle, 0.0, 1.0);
    // Arrival from the curtain: the mist crowds in round the walker and sinks; a few specks are fireflies.
    vec2 o = (p.xz - uCam.xz) * mix(1.0, 0.42, b);
    p.xz = uCam.xz + o;
    p.y += b * b * (0.6 + 1.6 * h.z);
    float ff = step(0.93, h.z) * step(0.05, b);
    c = uVP * vec4(p, 1.0);
    gl_Position = c;
    gl_PointSize = ff > 0.5 ? clamp(uPx * 0.012 / max(c.w, 0.1), 2.0, 7.0) : clamp(uPx * 0.35 / max(c.w, 0.1), 2.0, 48.0);
    vA = 0.03 * (1.0 - uDay) * (0.6 + 0.4 * sin(uTime * 0.3 + id * 2.1)) * smoothstep(28.0, 4.0, c.w) * smoothstep(0.3, 1.5, c.w);
    vA = mix(vA, 0.07 * (0.6 + 0.4 * sin(uTime * 0.3 + id * 2.1)) * smoothstep(0.3, 1.5, c.w), b * b);
    if (ff > 0.5) vA = b * 0.55 * (0.5 + 0.5 * sin(uTime * 9.0 + id * 50.0)) * smoothstep(0.3, 1.2, c.w);
    if (id >= uBase) vA *= b;
    vS = ff * 2.0;
    return;
  }
  // Day: dust and pollen in a box that travels with the walker, carried along the wind, rising a little.
  float b = clamp(uSettle, 0.0, 1.0);
  vec3 box = vec3(22.0, 5.0, 22.0);
  vec3 p = h * box + vec3(WIND_DIR.x, 0.0, WIND_DIR.y) * uTime * (0.22 + 0.25 * h.z)
         + vec3(sin(uTime * 0.37 + id * 1.7), 0.0, cos(uTime * 0.29 + id * 0.6)) * 0.4;
  p.xz = mod(p.xz - uCam.xz + box.xz * 0.5, box.xz) - box.xz * 0.5 + uCam.xz;
  p.y = uCam.y - 1.7 + mod(h.y * box.y + uTime * 0.05 * (h.x - 0.25) + 0.12 * sin(uTime * 0.6 + id), box.y);
  // Arrival: the particles crowd in close round the walker, high, slowly turning, then sink and spread.
  vec2 o = p.xz - uCam.xz;
  float sw = b * b * (h.x - 0.5) * 2.4, cs = cos(sw), sn = sin(sw);
  o = mat2(cs, -sn, sn, cs) * o * mix(1.0, 0.38, b);
  p.xz = uCam.xz + o;
  p.y += b * b * (1.0 + 2.5 * h.z);
  vec4 c = uVP * vec4(p, 1.0);
  gl_Position = c;
  float near = smoothstep(1.2, 3.0, c.w), far = smoothstep(16.0, 3.0, c.w);
  gl_PointSize = clamp(uPx * (0.004 + 0.006 * h.z) / max(c.w, 0.1) * 2.6, 1.5, 9.0);
  // Lit only in the sun, brightest looking toward it (forward scattering).
  float lit = shadow1(p);
  float ph = pow(max(dot(normalize(p - uCam), uMoonDir), 0.0), 5.0);
  float twinkle = 0.65 + 0.35 * sin(uTime * (1.3 + h.z * 2.0) + id * 3.1);
  float a = uDay * (0.04 + 0.5 * ph) * lit * twinkle;
  a = mix(a, 0.22 + 0.5 * ph, b * b);
  if (id >= uBase) a *= b;
  vA = a * near * far * mix(0.6, 1.0, h.y);
  vS = 1.0;
}`;

export const MOTE_FRAG = V + COMMON + `
in float vA; in float vS; out vec4 o;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float k = exp(-dot(d, d) * mix(9.0, 14.0, min(vS, 1.0)));
  vec3 tone = vS > 1.5 ? vec3(0.86, 0.93, 0.8) : mix(GLOW, AMBER, vS);   // 2 = firefly, the overlay's colour
  o = vec4(tone * max(vA, 0.0) * k, 1.0);
}`;

// ---------- Screen-space passes ----------
const RECON = `
uniform sampler2D uG;
float gDec(float w) { return w * w * 1000.0; }   // G-buffer distance back to metres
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
  vec4 g = texture(uG, vUv); g.w = gDec(g.w);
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
    float sd = gDec(texture(uG, su.xy).w);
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
  vec4 g = texture(uG, vUv); g.w = gDec(g.w);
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
    float sd = gDec(texture(uG, su.xy).w);
    float sdist = length(s - uCam);
    if (sdist > sd + 0.02 && sdist - sd < 0.35 + t * 0.12) {
      // Refine between the last two steps.
      float a = t - step_, bnd = t;
      for (int j = 0; j < 5; j++) {
        float m = 0.5 * (a + bnd);
        vec3 sm = p + R * m; vec3 mu = toUv(sm);
        if (length(sm - uCam) > gDec(texture(uG, mu.xy).w)) bnd = m; else a = m;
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

// ---------- Act I god-rays, at half resolution ----------
// March from the pixel toward the sun over the G-buffer and gather the open sky near the disc.
// Rooftops, crowns and the castle cut it into shafts (crepuscular rays). The composite reads .r.
export const RAY_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uG;
uniform vec2 uSunUV; uniform float uAspect; uniform int uRayN;
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
void main() {
  vec2 uv = vUv, asp = vec2(uAspect, 1.0) / min(uAspect, 1.0);
  vec2 st = (uSunUV - uv) * 0.9 / float(uRayN);
  vec2 q = uv + st * hash(gl_FragCoord.xy);
  float w = 1.0, acc = 0.0, ws = 0.0;
  for (int i = 0; i < 48; i++) {
    if (i >= uRayN) break;
    float open = step(0.7, texture(uG, q).w) * step(abs(q.x - 0.5), 0.5) * step(abs(q.y - 0.5), 0.5);
    acc += open * exp(-length((uSunUV - q) * asp) * 5.0) * w;
    ws += w; w *= 0.965; q += st;
  }
  o = vec4(pow(acc / ws, 1.6), 0.0, 0.0, 1.0);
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
// ---------- The print: the whole world engraved live onto aged paper ----------
// Act I is bistre ink on cream: tonal hatching that follows the surface (world-space lines, so they
// hold still as you walk), cross-hatching in the shadows, stipple in the soft tones, a contour line from
// depth and normals, and ruled lines in the sky. From the forest edge the ink floods the page and the
// same engraving turns to night: dense ink, with only the light (the moon, the Wilis) left as bare paper.
export const COMPOSITE_FRAG = V + `
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uScene, uTrail, uBloom, uAO, uSSR, uG;
float gDec(float w) { return w * w * 1000.0; }
uniform float uBloomNorm, uVeil, uAspect, uExposure, uUseAO, uUseSSR, uPosterW, uFlood, uLite;
uniform vec2 uRes, uGTexel, uTan;
uniform vec3 uCam, uRight, uUp, uFwd;
uniform float uShift;
uniform vec2 uSunUV;     // the sun on screen (may lie off it)
uniform float uSunOn;    // 0..1: daylight times the sun being ahead of the camera
uniform sampler2D uRay;  // god-ray mask from RAY_FRAG (half resolution)
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float vnz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnz(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
vec3 aces(vec3 x) { return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

// The print. Every act is one silver-gelatin photograph from a 1959 magazine: soft optics, a full
// tonal range, static grain, halation around the lights, a gentle vignette. Act I is an overcast day,
// printed light and airy; Act II is the night print. Between them the exposure falls.
void main() {
  vec2 uv = vUv, fc = gl_FragCoord.xy;
  float pxs = max(uRes.y / 900.0, 1.0);
  vec3 c = texture(uScene, uv).rgb;
  // Soft optics: an older lens wide open. Four taps a pixel and a half out take the edge off detail,
  // so foliage and grass read as photographic texture and nothing shimmers.
  if (uLite < 0.5) {
    vec2 t = uGTexel * 1.5;
    vec3 s4 = texture(uScene, uv + vec2(t.x, t.y * 0.4)).rgb + texture(uScene, uv - vec2(t.x, t.y * 0.4)).rgb
            + texture(uScene, uv + vec2(-t.x * 0.4, t.y)).rgb + texture(uScene, uv + vec2(t.x * 0.4, -t.y)).rgb;
    c = mix(c, s4 * 0.25, 0.45);
  }
  if (uUseAO > 0.5) c *= mix(0.45, 1.0, texture(uAO, uv).r);
  if (uUseSSR > 0.5) c += texture(uSSR, uv).rgb;
  vec3 trail = texture(uTrail, uv).rgb;
  c += trail;
  vec3 bl = texture(uBloom, uv).rgb * uBloomNorm;
  c = mix(c, bl, 0.06) + bl * 0.07;
  c = pow(aces(c * uExposure), vec3(1.0 / 2.2));
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float glow = dot(bl, vec3(0.33)) * uExposure;

  vec4 g = texture(uG, uv);
  float grass = smoothstep(0.85, 0.6, length(g.xyz));   // grass writes a half-length normal
  float d = gDec(g.w), sky = step(500.0, d);
  float haze = smoothstep(18.0, 220.0, min(d, 400.0)) * (1.0 - sky);

  // Act I, light through haze: march from the pixel toward the sun over the G-buffer and gather the open
  // sky near the disc. Rooftops, crowns and the castle cut it into shafts (crepuscular rays).
  vec2 asp = vec2(uAspect, 1.0) / min(uAspect, 1.0);   // distances in units of the short side (portrait too)
  float ray = 0.0, sunG = 0.0;
  if (uSunOn > 0.002) {
    float sd = length((uSunUV - uv) * asp);
    sunG = (exp(-sd * 9.0) * 0.12 + exp(-sd * 34.0) * 0.6) * uSunOn;
    ray = texture(uRay, uv).r * uSunOn;
  }
  float dustL = dot(trail, vec3(0.33));

  // Act I, the day print: open shadows, soft highlights, the distance veiled in light.
  float tD = smoothstep(0.0, 1.0, smoothstep(0.03, 0.95, pow(l, 1.05)));   // a full S: real blacks under the eaves
  tD += grass * 0.03;
  tD = mix(tD, 0.82, haze * 0.32);
  float skyD = mix(0.93, 0.74, smoothstep(0.35, 1.05, uv.y));   // the printer burns the top of the sky in
  tD = mix(tD, mix(skyD, tD, 0.25), sky);
  tD += glow * 0.08;
  tD += (ray * 0.75 + sunG * 0.2) * (1.0 - 0.6 * tD);   // the shafts and the aureole lift the print

  // Act II, the night print: the moonlit tones of the forest, near-black ground.
  float lt = clamp(pow(clamp(l * 1.3, 0.0, 1.0), 2.0) + glow * 0.6, 0.0, 1.0);
  lt *= 1.0 - 0.5 * grass;
  lt *= mix(0.3, 1.0, smoothstep(0.75, 1.0, uFlood));   // as the exposure falls, the day's light goes first
  lt = mix(lt, lt * 0.75, sky * (1.0 - smoothstep(0.7, 0.95, lt)));
  float tN = clamp(max((lt - 0.05) * 1.1, smoothstep(0.55, 0.95, lt)), 0.0, 1.0);

  // The exposure falls: the far forest and the sky darken first, then the road toward the walker,
  // with no front and no rim, only a slow gradient (blended in log space, like stopping down).
  float fl = step(0.999, uFlood);
  if (uFlood > 0.0 && uFlood < 0.999) {
    vec2 m = min(uv, 1.0 - uv) * vec2(uAspect, 1.0);
    float spread = (1.0 - smoothstep(4.0, 70.0, d)) * 0.5 + smoothstep(0.3, 0.0, min(m.x, m.y)) * 0.1;
    fl = smoothstep(spread - 0.35, spread + 0.35, uFlood * 1.7 - 0.35);
  }
  float tone = exp(mix(log(tD + 0.02), log(tN + 0.02), fl)) - 0.02;

  // Halation: light spreads into the emulsion around the brightest parts.
  tone += glow * mix(0.11, 0.05, fl) * (1.0 - tone);
  // Gentle vignette from the lens.
  float r = length((uv - 0.5) * vec2(uAspect, 1.0)) / max(uAspect, 1.0) * 1.4;
  tone *= 1.0 - 0.17 * smoothstep(0.35, 1.0, r);
  // Static grain, fixed to the print: strongest in the mid-tones, as in a fast film.
  // Medium and High get a finer, quieter grain (a slow film); Light keeps the coarser one.
  bool lite = uLite > 0.5;
  vec2 gq = fc / ((lite ? 1.15 : 0.8) * pxs);
  float gr = (hash(floor(gq)) - 0.5) * 0.65 + (vnz(gq * 0.55) - 0.5) * 0.7;
  tone += gr * (lite ? 0.7 * mix(0.035, 0.06, 4.0 * tone * (1.0 - tone)) : mix(0.02, 0.034, 4.0 * tone * (1.0 - tone)));
  tone = clamp(tone, 0.0, 1.0);

  // Silver-gelatin paper: near-neutral blacks, a barely warm paper white.
  vec3 black = vec3(0.022, 0.022, 0.026), white = vec3(0.955, 0.948, 0.925);
  vec3 col = mix(black, white, tone);
  // Act I's one warm accent: amber only where the sun is (shafts, aureole, dust, sunlit highlights).
  float amb = clamp(ray * 1.3 + sunG * 0.35 + dustL * 4.0 + glow * 0.2, 0.0, 1.0) * (1.0 - fl);
  col = mix(col, col * vec3(1.08, 0.9, 0.66) + vec3(0.02, 0.01, 0.0), amb * 0.6);

  // Poster: the band under the title falls to black so the approved type reads.
  col = mix(col, black, uVeil * 0.94 * smoothstep(uPosterW * 1.3, uPosterW * 0.3, vUv.x));
  col = mix(col, col * 0.7, uVeil * 0.3);
  o = vec4(col, 1.0);
}`;
