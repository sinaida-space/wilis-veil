// The two acts as two public-domain paintings dissolved into points, drawn the way the theatre is drawn
// (js/peletier.js): grains with short trails, a raymarched haze at a fraction of the screen, one print pass.
// Act I: Ludwig Richter, Bridal Procession in a Spring Landscape (1847): a sunlit valley, a castle, a wedding.
// Act II: Caspar David Friedrich, The Abbey in the Oakwood (1809-1810): oaks, a ruin, graves, a crescent moon.
// Each painting is sampled into points on a few depth layers (darker and lower = nearer), placed so that it lines up
// exactly from the act's first camera and opens into gentle parallax from the others. Between scenes the points
// loosen and re-form. Glow particles (mist, fireflies, the Wilis, petals) are a second, small set drawn over the print.
import { clamp, lerp, smoothstep } from './math.js';

const TAU = Math.PI * 2;

// ---------- Quality tiers: chosen once, render targets are allocated once and never resized by the tier ----------
// pts: share of the built points that are drawn; fd: fog divisor; steps: fog march steps.
export const TIERS = [
  { name: 'light', dpr: 1, pts: 0.3, fd: 3, steps: 6 },
  { name: 'medium', dpr: 1.5, pts: 0.6, fd: 3, steps: 8 },
  { name: 'high', dpr: 2, pts: 1, fd: 2, steps: 11 },
];

// ---------- The paintings ----------
// The canvas is W metres wide with its foot at y = 0 and its plane at z = 0; home: the eye it lines up from.
const W = 16;
export const PAINTINGS = [
  { src: 'assets/acts/richter-bridal-procession.webp', aspect: 1024 / 598, home: [0, 4.67, 9.7], n: 200000,
    credit: 'Ludwig Richter, Bridal Procession in a Spring Landscape, 1847. Public domain, via Wikimedia Commons.' },
  { src: 'assets/acts/friedrich-abbey-oakwood.webp', aspect: 1024 / 656, home: [0, 5.12, 9.9], n: 190000,
    credit: 'Caspar David Friedrich, The Abbey in the Oakwood, 1809–1810. Public domain, via Wikimedia Commons.' },
];
// A place on a painting (u from the left, v from the foot, 0..1) as a point on its canvas plane.
const on = (i, u, v, z = 0.2) => [(u - 0.5) * W, v * W / PAINTINGS[i].aspect, z];

// The scenes: eye and look; spot: where the glowing point for the scene's plate sits (null: no plate).
export const SCENES = [
  { eye: [0, 4.67, 9.7], look: [0, 4.6, 0], spot: on(0, 0.33, 0.4) },        // the valley at harvest: the whole painting
  { eye: [0.6, 3.7, 6.2], look: [0.8, 3.4, 0], spot: null },                  // the procession under the trees
  { eye: [1.5, 3.3, 3.4], look: [1.6, 3.2, 0], spot: null },                  // the bride: the daisy
  { eye: [3.6, 3.8, 4.4], look: [3.9, 3.8, 0], spot: on(0, 0.7, 0.42) },     // the dark wood: Berthe's warning
  { eye: [-5.2, 5.3, 4.2], look: [-6.1, 5.3, 0], spot: on(0, 0.11, 0.6, -1.5) },   // the castle: the hunt rides in
  { eye: [0, 4.3, 8.2], look: [0, 3.9, 0], spot: null },                      // the harvest, the reveal
  { eye: [-1.0, 2.6, 3.8], look: [-1.1, 2.5, 0], spot: on(1 - 1, 0.42, 0.2) },     // the bridge: the mad scene
  { eye: [3.3, 1.7, 3.4], look: [3.7, 1.4, 0], spot: on(1, 0.747, 0.1) },    // the cross: Hilarion at the grave
  { eye: [0, 5.12, 9.9], look: [0, 5.0, 0], spot: null },                     // the whole Abbey: Myrtha and the Wilis
  { eye: [0, 3.0, 5.2], look: [0, 2.8, 0], spot: null },                      // the ruin and the graves: the lilies
  { eye: [1.0, 5.2, 7.4], look: [1.3, 5.5, 0], spot: on(1, 0.747, 0.1) },    // the moon and the oaks: dawn
];

// ---------- Light per moment ----------
// tint: the grade over the painting; sun: where the key light comes from (shafts in the haze); glow: one soft source.
const n3 = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const LIGHT = {
  day: { tint: [1.04, 1.0, 0.92], sun: n3([-0.6, 0.7, 0.4]), sunC: [1.0, 0.78, 0.48], amb: [0.1, 0.085, 0.06], dens: 0.45, mist: 0.15, shaft: 0.5, exp: 1.5, bg: [0.02, 0.016, 0.01] },
  dusk: { tint: [0.86, 0.68, 0.66], sun: n3([-0.7, 0.4, 0.4]), sunC: [0.95, 0.52, 0.32], amb: [0.07, 0.055, 0.06], dens: 0.65, mist: 0.3, shaft: 0.6, exp: 1.5, bg: [0.015, 0.01, 0.012] },
  night: { tint: [0.8, 0.98, 1.4], sun: n3([0.3, 0.75, -0.6]), sunC: [0.6, 0.74, 1.0], amb: [0.04, 0.055, 0.09], dens: 1.0, mist: 1.3, shaft: 1.0, exp: 1.6, bg: [0.004, 0.006, 0.012] },
  dawn: { tint: [0.95, 1.0, 1.2], sun: n3([0.3, 0.6, -0.7]), sunC: [0.72, 0.76, 0.9], amb: [0.08, 0.09, 0.13], dens: 0.9, mist: 1.1, shaft: 0.7, exp: 1.6, bg: [0.01, 0.012, 0.02] },
};
function mixLight(a, b, t) {
  const o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((x, i) => lerp(x, b[k][i], t)) : lerp(a[k], b[k], t);
  o.sun = n3(o.sun);
  return o;
}

// ---------- Building the points ----------
function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const A = { paint: 0, fall: 3, fly: 6, wili: 7, drift: 9 };
const STRIDE = 12;   // position, colour, seed, motion kind, extra, second position (the Wilis only)

// Sample a painting into points. Each sample takes the colour under it and a depth from its height on the canvas and
// its darkness, snapped to four layers; it is then pushed along the ray from the home eye, so from home it sits
// exactly where it was painted. ex: how much it stirs (light, high, leafy parts more).
function sampleImage(img, idx) {
  const P = PAINTINGS[idx], cw = 1024, ch = Math.round(cw / P.aspect), cv = document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, cw, ch);
  const px = cx.getImageData(0, 0, cw, ch).data, H = W / P.aspect, E = P.home, r = rng(1841 + idx), a = [];
  for (let i = 0; i < P.n; i++) {
    const u = r(), v = r(), x = Math.min(cw - 1, Math.floor(u * cw)), y = Math.min(ch - 1, Math.floor((1 - v) * ch)), o = (y * cw + x) * 4;
    const c = [px[o] / 255, px[o + 1] / 255, px[o + 2] / 255], L = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    const sky = v > 0.45 && L > 0.42 && (idx === 1 || c[2] >= c[0] * 0.85);
    let z = sky ? -6 : lerp(2.2, -3.2, Math.pow(v, 0.8)) + (0.5 - L) * 1.4;
    z = sky ? z : Math.round(z / 1.2) * 1.2 + (r() - 0.5) * 0.3;     // four or five layers, a little loose
    const q = [(u - 0.5) * W, v * H, 0], s = (E[2] - z) / E[2];
    const p = [E[0] + (q[0] - E[0]) * s, E[1] + (q[1] - E[1]) * s, z];
    const green = c[1] > c[0] * 1.02 && c[1] > c[2] * 1.1;
    a.push(p[0], p[1], p[2], c[0], c[1], c[2], r() * 100, A.paint, sky ? 0.05 : (green ? 0.6 : 0.15) * (0.4 + v), s, 0, 0);   // aQ.x: the push-back, so far layers keep their coverage
  }
  return a;
}

// The glow set: mist on the ground, fireflies, petals, and in Act II the Wilis as veiled columns of mist.
function buildGlow(idx) {
  const a = [], r = rng(77 + idx);
  const add = (p, c, k0, anim, ex = 0, q = p) => { const k = Math.pow(k0, 0.6); a.push(p[0], p[1], p[2], c[0] * k, c[1] * k, c[2] * k, r() * 100, anim, ex, q[0], q[1], q[2]); };
  if (idx === 0) {
    for (let i = 0; i < 320; i++) add([(r() - 0.5) * 14, 0.5 + r() * 2, 1 - r() * 3], r() < 0.6 ? [1, 0.94, 0.82] : [0.95, 0.8, 0.4], 0.5, A.fall, 4 + r() * 4);
    for (let i = 0; i < 1500; i++) add([(r() - 0.5) * 18, r() * 1.2, 2 - r() * 6], [0.9, 0.8, 0.6], 0.05, A.drift);
    return a;
  }
  for (let i = 0; i < 4500; i++) add([(r() - 0.5) * 18, r() * 1.4, 2.5 - r() * 8], [0.6, 0.7, 0.92], 0.1, A.drift);
  for (let i = 0; i < 240; i++) add([(r() - 0.5) * 14, 0.6 + r() * 3, 2 - r() * 5], [0.86, 0.95, 1.0], 1.8, A.fly);
  // The Wilis: no limbs, a column of mist and a long veil from the crown, each a little different, never in a row.
  // aP: scattered among the graves and trees (scene 9); aQ: drifting on a long diagonal (scene 10).
  const place = (o, yaw, s, x, y, z) => { const c = Math.cos(yaw), sn = Math.sin(yaw); return [o[0] + (x * c + z * sn) * s, o[1] + y * s, o[2] + (-x * sn + z * c) * s]; };
  for (let fig = 0; fig < 13; fig++) {
    const giselle = fig === 12, t = fig / 11;
    const PA = giselle ? [3.6, 0.6, 0.9] : [lerp(-6.5, 6.0, (fig * 0.618) % 1), 0.7 + r() * 0.6, 1.4 - r() * 2.4];
    const PB = giselle ? [2.6, 0.6, 1.2] : [lerp(-6.0, 3.0, t), 0.9 + t * 0.2 + r() * 0.2, lerp(-0.8, 1.6, t)];
    const s = (fig === 0 ? 1.15 : 0.9 + 0.2 * r()) * 1.35, lean = (r() - 0.5) * 0.3, veil = 0.8 + 0.6 * r(), k0 = 0.7 + 0.5 * r();
    const yawA = (r() - 0.5) * 1.2, yawB = 0.9 + (r() - 0.5) * 0.3;
    const put = (x, y, z, k, fl, trail) => add(place(PA, yawA, s, x, y, z), [0.78, 0.88, 1.0], k * k0, A.wili, fig + clamp(fl, 0, 0.95), place(PB, yawB, s, x, y, z - trail));
    for (let i = 0; i < 380; i++) { const t2 = r(), rad = (0.07 + 0.32 * (1 - t2) ** 2) * Math.sqrt(r()), an = r() * TAU; put(Math.cos(an) * rad + lean * t2, t2 * 1.68, Math.sin(an) * rad * 0.8, 0.1 + 0.1 * t2, 0.15 + 0.75 * (1 - t2), 0.35 * (1 - t2)); }
    for (let i = 0; i < 40; i++) { const an = r() * TAU, b = r() * TAU, rr = 0.08 * Math.cbrt(r()); put(lean + Math.cos(an) * Math.sin(b) * rr, 1.66 + Math.cos(b) * rr, Math.sin(an) * Math.sin(b) * rr, 0.28, 0.05, 0); }
    for (let i = 0; i < 480 * veil; i++) { const uu = r() * 2 - 1, v = r(); put(uu * (0.12 + 0.42 * v) + lean * (1 - v), 1.78 - v * 1.66, -0.08 - 0.35 * v * v - 0.04 * uu * uu, 0.08 + 0.06 * (1 - v), 0.35 + 0.6 * v, 0.9 * v * v); }
  }
  return a;
}

// Shuffle whole points so that any prefix is an even sample: a lower tier draws the first n.
function pack(arr, seed) {
  const n = arr.length / STRIDE, src = Float32Array.from(arr), out = new Float32Array(arr.length), idx = new Uint32Array(n), r = rng(seed);
  for (let i = 0; i < n; i++) idx[i] = i;
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
  for (let i = 0; i < n; i++) out.set(src.subarray(idx[i] * STRIDE, idx[i] * STRIDE + STRIDE), i * STRIDE);
  return { data: out, n };
}

// ---------- Shaders ----------
const PV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aC; layout(location=2) in vec3 aS; layout(location=3) in vec3 aQ;   // aS: seed, motion kind, extra
uniform mat4 uVP; uniform vec3 uEye;
uniform float uT, uMotion, uSize, uForm, uArrive, uWili, uWiliB, uScatter, uPaint;
out vec3 vC; out float vO;
float h1(float n) { return fract(sin(n * 91.345) * 47453.21); }
void main() {
  float seed = aS.x, ex = aS.z, t = uT, L = 1.0, sz = 1.0;
  int k = int(aS.y + 0.5);
  vec3 p = aP;
  if (k == 0) {            // paint: leaves stir, the rest breathes a little; between scenes the points loosen
    float w = sin(t * 0.8 + p.x * 0.5 + p.y * 0.7) + 0.5 * sin(t * 1.9 + seed * 9.0);
    p.x += w * 0.025 * ex * uMotion; p.y += w * 0.012 * ex * uMotion;
    vec3 dir = vec3(h1(seed + 1.1) - 0.5, h1(seed + 2.3) - 0.3, h1(seed + 3.7) - 0.5);
    p += dir * uScatter * (0.3 + 1.6 * h1(seed + 4.4));
    sz = 3.2 * aQ.x;
  } else if (k == 3) {     // petals fall and drift
    float ph = fract(seed * 7.31 + t * (0.04 + 0.03 * h1(seed)));
    p.y = aP.y + ex * (1.0 - ph) - 1.0; p.x += sin(t * 0.8 + seed * 30.0) * 0.4 + ph * 1.5; p.z += cos(t * 0.6 + seed * 12.0) * 0.3;
    L = smoothstep(0.0, 0.08, ph) * smoothstep(1.0, 0.9, ph);
  } else if (k == 6) {     // fireflies wander and blink
    p += vec3(sin(t * 0.3 + seed * 40.0), 0.4 * sin(t * 0.5 + seed * 13.0), cos(t * 0.27 + seed * 27.0)) * 1.2;
    L = pow(max(0.0, sin(t * (0.8 + h1(seed)) + seed * 60.0)), 6.0) + 0.05; sz = 1.3;
  } else if (k == 7) {     // the Wilis rise out of the ground mist, drift from their places onto the diagonal, breathe and thin
    float fig = floor(ex), fl = fract(ex);
    p = mix(aP, aQ, smoothstep(0.0, 1.0, clamp(uWiliB * 1.4 - h1(fig) * 0.4, 0.0, 1.0)));
    float st = fig > 11.5 ? 0.62 : 0.04 + fig * 0.025, rise = smoothstep(st, st + 0.3, uWili);
    p.x += sin(t * 0.9 + p.y * 2.0 + seed * 3.0) * 0.14 * fl * uMotion;
    p.z += cos(t * 0.7 + p.y * 1.6 + fig) * 0.12 * fl * uMotion;
    p.y += 0.05 * sin(t * 0.6 + fig * 1.7) * uMotion - (1.0 - rise) * 1.3;
    float breath = 0.5 + 0.5 * sin(t * (0.35 + 0.2 * h1(fig + 0.5)) + fig * 2.1 + p.y * 1.5);
    L = rise * mix(1.0, 0.3 + 0.7 * breath, uMotion) * (0.5 + 0.5 * h1(seed * 3.1)); sz = 1.6;
  } else if (k == 9) {     // mist drifts along the ground
    p += vec3(sin(t * 0.13 + seed * 40.0), 0.15 * sin(t * 0.21 + seed * 13.0), cos(t * 0.11 + seed * 27.0)) * 1.0;
    L = 0.6 + 0.4 * sin(t * 1.0 + seed * 30.0) * uMotion; sz = 3.0;
  }
  // The act forms out of drifting dust, and lifts back into it when the other act takes over.
  float sc = 1.0 - uForm;
  if (sc > 0.001) {
    vec3 dir = normalize(vec3(h1(seed + 1.1) - 0.5, h1(seed + 2.3) * 0.8, h1(seed + 3.7) - 0.5) + 1e-3);
    p += dir * sc * (3.0 + 9.0 * h1(seed + 4.4)) + vec3(0.0, sc * 2.0, 0.0);
  }
  // The curtain lands: the painting starts gathered round the walker and spreads out to its places.
  if (uArrive > 0.001) {
    float a = smoothstep(0.0, 1.0, uArrive * 1.5 - h1(seed + 5.5) * 0.5);
    vec3 d = p - uEye, sw = vec3(sin(seed * 7.0), cos(seed * 3.0), sin(seed * 5.0)) * 1.5;
    p = mix(p, uEye + d * 0.22 + sw, a);
    L *= 1.0 + 1.5 * a;
  }
  gl_Position = uVP * vec4(p, 1.0);
  float ps = uSize * sz / max(gl_Position.w, 0.4);
  gl_PointSize = clamp(ps, 1.0, uPaint > 0.5 ? 22.0 : 8.0);
  float vis = uForm * min(1.0, ps);   // below a pixel a point dims instead of shrinking
  vC = aC * L * vis;
  vO = vis;
}`;
// Paint points: colour weighted by coverage, alpha the coverage (the print divides, so the painting's colours stay
// true however many points overlap). Glow points: plain additive light.
const PF = `#version 300 es
precision mediump float;
uniform highp float uPaint;
in vec3 vC; in float vO; out vec4 o;
void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float e = exp(-r * 2.5);
  o = uPaint > 0.5 ? vec4(vC * e, vO * e) : vec4(vC * e, 0.0); }`;
const FS = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const ZF = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(0.0); }`;
// Haze in front of the painting: a short march through the box between the canvas and the viewer, a mist layer on the
// ground, value noise for the banks; the key light falls through a branch gobo, so it shows as shafts.
const FG = `#version 300 es
precision highp float;
uniform vec2 uRes, uTan; uniform vec3 uEye, uFw, uR, uU, uSun, uSunC, uAmb, uGlowP, uGlowC;
uniform float uTime, uSteps, uDens, uMist, uShaft;
out vec4 o;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float dens(vec3 p) {
  float h = max(p.y - 0.2, 0.0);
  float lay = uMist * exp(-h / 1.1) + 0.2 * exp(-h / 5.0);
  vec3 q = p * vec3(0.2, 0.4, 0.2) + vec3(uTime * 0.05, 0.0, uTime * 0.03);
  float n = vnoise(q) * 0.6 + vnoise(q * 2.7) * 0.4;
  return lay * (0.15 + 1.5 * n * n) * uDens * smoothstep(-7.0, -5.0, p.z) * smoothstep(3.5, 1.5, p.z);
}
void main() {
  vec2 ndc = gl_FragCoord.xy / uRes * 2.0 - 1.0;
  vec3 rd = normalize(uFw + uR * ndc.x * uTan.x + uU * ndc.y * uTan.y);
  float mu = max(dot(rd, uSun), 0.0);
  float t0 = rd.z < -0.05 ? max(0.3, (uEye.z - 3.5) / -rd.z) : 0.3, t1 = rd.z < -0.05 ? (uEye.z + 6.5) / -rd.z : 12.0;
  float dt = max(t1 - t0, 0.5) / uSteps, T = 1.0;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));   // interleaved jitter
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    if (float(i) >= uSteps) break;
    vec3 p = uEye + rd * (t0 + (float(i) + j) * dt);
    float de = dens(p);
    vec2 g2 = p.xz + uSun.xz / max(uSun.y, 0.25) * (10.0 - p.y);
    float gobo = smoothstep(0.42, 0.75, vnoise(vec3(g2 * 0.45, 1.0)) * 0.65 + vnoise(vec3(g2 * 1.5, 5.0)) * 0.35);
    vec3 g = p - uGlowP;
    vec3 c = uAmb + uSunC * (0.05 + uShaft * gobo * (0.3 + 1.3 * pow(mu, 4.0))) + uGlowC / (1.0 + dot(g, g) * 0.12);
    acc += T * de * c * dt * 0.05; T *= exp(-de * dt * 0.06);
  }
  o = vec4(acc, T);
}`;
// The print: the painting's mean colour where its points cover, graded by the light of the moment, the haze over it,
// rolled off below white, a vignette and a fixed grain, as in the hall.
const CF = `#version 300 es
precision highp float;
uniform sampler2D uPts, uFogT; uniform vec2 uRes, uPtsSize, uFogSize; uniform float uFd;
uniform vec3 uTint, uBg; uniform float uExp, uGrain, uVig, uFade;
out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 f = texture(uFogT, gl_FragCoord.xy / (uFd * uFogSize));
  vec4 pts = texture(uPts, gl_FragCoord.xy / uPtsSize);
  vec3 paint = pts.rgb / max(pts.a, 1e-3);
  vec3 g = paint * uTint;
  float l = dot(g, vec3(0.3, 0.59, 0.11));
  g = mix(vec3(l), g, 1.0 + 0.25 * (uTint.r - uTint.b));   // warm light lifts the colour, cold light drains it
  vec3 c = mix(uBg, g * 1.25, 1.0 - exp(-pts.a * 5.0)) * f.a + f.rgb;
  c = 1.0 - exp(-c * uExp);
  c *= 1.0 - uVig * smoothstep(0.4, 1.1, length((uv - 0.5) * vec2(1.0, 0.8)) * 1.6);
  float gr = hash(floor(gl_FragCoord.xy)) - 0.5;
  o = vec4(clamp(c * (1.0 + 2.0 * gr * uGrain) * uFade, 0.0, 1.0), 1.0);
}`;

// ---------- The renderer ----------
function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  return p;
}
function finish(gl, p) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n');
    throw new Error(gl.getProgramInfoLog(p) + log);
  }
  const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; U[name] = gl.getUniformLocation(p, name); }
  return { p, U };
}
// Column-major matrices.
function persp(fovy, a, n, f) { const t = 1 / Math.tan(fovy / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// The camera at scene position s (0 = first scene, 10 = last), with the visitor's look offset and a breath.
function cameraAt(s, yaw, pitch, t) {
  const i = clamp(Math.floor(s), 0, SCENES.length - 2), f = clamp(s - i, 0, 1), a = SCENES[i], b = SCENES[i + 1];
  const pull = Math.sin(Math.PI * f) * (i === 6 ? 3 : 1.2);   // the camera draws back a little between scenes
  const e = a.eye.map((x, k) => lerp(x, b.eye[k], f) + (k === 2 ? pull : 0));
  const l = a.look.map((x, k) => lerp(x, b.look[k], f));
  e[0] += Math.sin(t * 0.21) * 0.05; e[1] += Math.sin(t * 0.17) * 0.03;
  let d = sub3(l, e);
  const len = Math.hypot(...d), cy = Math.cos(yaw), sy = Math.sin(yaw);
  d = [d[0] * cy + d[2] * sy, d[1] / len + pitch, -d[0] * sy + d[2] * cy];
  d[1] *= len;
  return { e, l: [e[0] + d[0], e[1] + d[1], e[2] + d[2]] };
}

export function createActs(gl, { tier, onStep, onCredit }) {
  const T = { ...tier };
  const P0 = compile(gl, PV, PF), PZ0 = compile(gl, FS, ZF), PFg0 = compile(gl, FS, FG), PC0 = compile(gl, FS, CF);
  // Two sets per act, paint and glow, each with a buffer allocated once. The paintings load as images; until one
  // has arrived its act draws nothing (they are small and come long before the walk reaches the acts).
  const vao = (arr, seed) => {
    const { data, n } = pack(arr, seed), va = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[0, 0], [1, 12], [2, 24], [3, 36]].forEach(([loc, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, STRIDE * 4, off); });
    gl.bindVertexArray(null);
    return { va, n };
  };
  const acts = [0, 1].map((i) => ({ paint: { va: null, n: 0 }, glow: vao(buildGlow(i), 31 + i) }));
  PAINTINGS.forEach((P, i) => {
    const img = new Image();
    img.onload = () => { acts[i].paint = vao(sampleImage(img, i), 7 + i); };
    img.src = P.src;
    if (onStep) onStep(i);
  });
  const NMAX = Math.max(...PAINTINGS.map((P) => P.n));
  const PP = finish(gl, P0), PZ = finish(gl, PZ0), PFg = finish(gl, PFg0), PC = finish(gl, PC0);

  // Targets: allocated once, at the largest size this screen can show at the tier's pixel ratio, so a resize
  // (the phone toolbar, a rotation) never reallocates. The float check runs only here.
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
  let fmt = { i: gl.RGBA16F, f: gl.RGBA, t: gl.HALF_FLOAT, hdr: true };
  let TW = 0, TH = 0, txP, fbP, txF, fbF;
  function alloc() {
    const sw = Math.max(screen.width || innerWidth, innerWidth), sh = Math.max(screen.height || innerHeight, innerHeight);
    const big = matchMedia('(pointer: coarse)').matches ? Math.max(sw, sh) : 0;
    TW = Math.ceil((big || sw) * T.dpr); TH = Math.ceil((big || sh) * T.dpr);
    [fbP, fbF].forEach((o) => o && gl.deleteFramebuffer(o)); [txP, txF].forEach((o) => o && gl.deleteTexture(o));
    const tex = (w, h) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fmt.i, w, h, 0, fmt.f, fmt.t, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const fbo = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
    txP = tex(TW, TH); fbP = fbo(txP);
    if (fmt.hdr && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { fmt = { i: gl.RGBA8, f: gl.RGBA, t: gl.UNSIGNED_BYTE, hdr: false }; alloc(); return; }
    txF = tex(Math.ceil(TW / T.fd), Math.ceil(TH / T.fd)); fbF = fbo(txF);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    fresh = true;
  }
  let fresh = true, VP = null, cam = null, cw = 0, ch = 0, credited = -1;
  alloc();

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, T.dpr);
    let w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    if (w > TW || h > TH) { alloc(); }   // only a window larger than the screen it opened on
    w = Math.min(w, TW); h = Math.min(h, TH);
    if (gl.canvas.width !== w || gl.canvas.height !== h) { gl.canvas.width = w; gl.canvas.height = h; fresh = true; }
    cw = w; ch = h;
  }

  // st: { s, prog, t (motion clock), calm, yaw, pitch, arrive: [act1, act2], moving, fade }
  function draw(st) {
    size();
    const w = cw, h = ch, fd = T.fd, fw = Math.ceil(w / fd), fh = Math.ceil(h / fd);
    const p = st.prog;
    // The light of the moment: afternoon, dusk at the mad scene, night from the forest, dawn at the end.
    const L = p < 0.4 ? mixLight(LIGHT.day, LIGHT.dusk, smoothstep(0.27, 0.36, p))
      : p < 0.9 ? mixLight(LIGHT.dusk, LIGHT.night, smoothstep(0.36, 0.44, p)) : mixLight(LIGHT.night, LIGHT.dawn, smoothstep(0.88, 1, p));
    const form = [1 - smoothstep(0.35, 0.43, p), smoothstep(0.37, 0.445, p)];
    const wili = p < 0.632 ? smoothstep(0.5, 0.632, p) * 0.6 : (p < 0.813 ? lerp(0.6, 1, smoothstep(0.66, 0.8, p)) : 1 - smoothstep(0.88, 0.99, p));
    const act = form[1] > 0.5 ? 1 : 0;
    if (act !== credited && onCredit) { credited = act; onCredit(PAINTINGS[act].credit); }
    cam = cameraAt(st.s, st.yaw, st.pitch, st.calm ? 0 : st.t);
    const fov = 0.9 * (w < h ? 1.25 : 1), aspect = w / h, tn = Math.tan(fov / 2);
    const z = (() => { const d = sub3(cam.e, cam.l), l = Math.hypot(...d); return d.map((x) => x / l); })();
    const xr = (() => { const c = cross3([0, 1, 0], z), l = Math.hypot(...c); return c.map((x) => x / l); })(), yu = cross3(z, xr);
    const V = [xr[0], yu[0], z[0], 0, xr[1], yu[1], z[1], 0, xr[2], yu[2], z[2], 0, -dot3(xr, cam.e), -dot3(yu, cam.e), -dot3(z, cam.e), 1];
    VP = mul(persp(fov, aspect, 0.1, 400), V);
    const fwd = z.map((x) => -x);
    const fs = st.s - Math.floor(st.s), scatter = st.calm ? 0 : Math.sin(Math.PI * clamp(fs, 0, 1)) * 0.9;

    const U = PP.U;
    const points = (set, i, paint) => {
      const n = Math.floor(set.n * T.pts);
      if (!n) return;
      gl.uniform1f(U.uPaint, paint ? 1 : 0);
      gl.uniform1f(U.uSize, (h / 900) * (paint ? 20 * Math.sqrt(NMAX / n) : 20) * (w < h ? 1.2 : 1));
      gl.uniform1f(U.uForm, form[i]); gl.uniform1f(U.uArrive, st.arrive[i]);
      gl.bindVertexArray(set.va); gl.drawArrays(gl.POINTS, 0, n);
    };
    const common = () => {
      gl.useProgram(PP.p);
      gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uEye, cam.e);
      gl.uniform1f(U.uT, st.t); gl.uniform1f(U.uMotion, st.calm ? 0 : 1); gl.uniform1f(U.uWili, wili);
      gl.uniform1f(U.uWiliB, smoothstep(0.68, 0.8, p)); gl.uniform1f(U.uScatter, scatter);
    };

    // 1. The paintings' points: a short long-exposure while things move, none when calm.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbP); gl.viewport(0, 0, w, h);
    const decay = st.calm || !fmt.hdr || fresh ? 0 : (st.moving ? 0.7 : 0.35);
    fresh = false;
    gl.bindVertexArray(null);
    if (decay > 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA); gl.blendColor(0, 0, 0, decay); gl.useProgram(PZ.p); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    common();
    acts.forEach((a, i) => { if (form[i] >= 0.003) points(a.paint, i, true); });
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
    // 2. Haze at a fraction of the size.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbF); gl.viewport(0, 0, fw, fh);
    const F = PFg.U;
    gl.useProgram(PFg.p);
    gl.uniform2f(F.uRes, fw, fh); gl.uniform2f(F.uTan, tn * aspect, tn);
    gl.uniform3fv(F.uEye, cam.e); gl.uniform3fv(F.uFw, fwd); gl.uniform3fv(F.uR, xr); gl.uniform3fv(F.uU, yu);
    gl.uniform3fv(F.uSun, L.sun); gl.uniform3fv(F.uSunC, L.sunC); gl.uniform3fv(F.uAmb, L.amb);
    // One glow: the low sun at the castle side in Act I; the crescent moon in Act II, brighter as the Wilis rise.
    const gp = p < 0.4 ? [-5.5, 6.5, -2] : [2.3, 7.3, -2], gk = p < 0.4 ? 0.35 : 0.25 + 0.35 * wili;
    gl.uniform3fv(F.uGlowP, gp); gl.uniform3fv(F.uGlowC, p < 0.4 ? [1.0 * gk, 0.75 * gk, 0.4 * gk] : [0.6 * gk, 0.72 * gk, 1.0 * gk]);
    gl.uniform1f(F.uTime, st.calm ? 0 : st.t); gl.uniform1f(F.uSteps, T.steps); gl.uniform1f(F.uDens, L.dens); gl.uniform1f(F.uMist, L.mist); gl.uniform1f(F.uShaft, L.shaft);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 3. The print.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    const C = PC.U;
    gl.useProgram(PC.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, txP); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, txF);
    gl.uniform1i(C.uPts, 0); gl.uniform1i(C.uFogT, 1);
    gl.uniform2f(C.uRes, w, h); gl.uniform2f(C.uPtsSize, TW, TH); gl.uniform2f(C.uFogSize, Math.ceil(TW / fd), Math.ceil(TH / fd)); gl.uniform1f(C.uFd, fd);
    gl.uniform3fv(C.uTint, L.tint); gl.uniform3fv(C.uBg, L.bg);
    gl.uniform1f(C.uExp, L.exp); gl.uniform1f(C.uGrain, 0.03); gl.uniform1f(C.uVig, w < h ? 0.3 : 0.45); gl.uniform1f(C.uFade, st.fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 4. The glow set straight onto the print: mist, fireflies, petals, the Wilis.
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    common();
    acts.forEach((a, i) => { if (form[i] >= 0.003) points(a.glow, i, false); });
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
  // World point -> CSS pixels, or null when behind the camera or off screen.
  function project(q) {
    if (!VP) return null;
    const x = VP[0] * q[0] + VP[4] * q[1] + VP[8] * q[2] + VP[12], y = VP[1] * q[0] + VP[5] * q[1] + VP[9] * q[2] + VP[13], w = VP[3] * q[0] + VP[7] * q[1] + VP[11] * q[2] + VP[15];
    if (w < 0.2) return null;
    const sx = (x / w * 0.5 + 0.5) * innerWidth, sy = (0.5 - y / w * 0.5) * innerHeight;
    return sx < 0 || sy < 0 || sx > innerWidth || sy > innerHeight ? null : [sx, sy];
  }
  // A step down: fewer points and fog steps. The targets stay as they are, so nothing stalls.
  function stepDown() {
    if (T.pts <= 0.3 && T.steps <= 6) return false;
    T.pts = Math.max(0.3, T.pts * 0.7); T.steps = Math.max(6, T.steps - 2);
    return true;
  }
  // The gate's graphics choice, before the first walk: the one place a tier reallocates.
  function retier(t) { Object.assign(T, t); alloc(); }
  return { draw, project, stepDown, retier, get tier() { return `${T.name} ${Math.round(T.pts * 100)}% ${T.steps}`; }, get size() { return [cw, ch]; }, get hdr() { return fmt.hdr; }, get count() { return acts.map((a) => a.paint.n + a.glow.n); } };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
