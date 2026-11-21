// The two acts as two public-domain pictures of the ballet itself, drawn the way the theatre is drawn
// (js/peletier.js): a raymarched haze at a fraction of the screen, glow particles, one print pass.
// Act I: the set of the 1841 premiere (Ciceri), engraved by Collignon and Timms: Giselle's cottage left, Loys's hut
// right, the road up to the castle in the distance. The engraving's ink is turned into warm light (offline grade).
// Act II: Pavlova and Mordkin in Giselle, 1910: the painted forest, the grave cross, the line of Wilis, the lake.
// Graded to moonlight, its edges lifted as silver light.
// Full: each picture is cut into textured Gaussian splats on hand-drawn depth planes, like the drops, wings and
// set pieces of a real stage (the polygons in SETS, in image space). Every
// splat carries its own patch of the painting and is stretched along the local brush direction (from the image
// gradient), so overlapping splats rebuild the painting crisply from the act's home eye and open into parallax
// elsewhere. A blurred back plate at the far depth fills whatever the layers uncover.
// Light: the painting as one flat textured plane, with the same haze, light and glow particles in front of it.
import { clamp, lerp, smoothstep } from './math.js';

const TAU = Math.PI * 2;

// ---------- Quality tiers: chosen once, render targets are allocated once and never resized by the tier ----------
// splat: the splat cloud (Full) or the flat plane (Light); pts: share of the built splats drawn; fd: fog divisor;
// steps: fog march steps.
export const TIERS = [
  { name: 'light', splat: false, dpr: 1, pts: 0, fd: 3, steps: 6 },
  { name: 'medium', splat: true, dpr: 1.5, pts: 0.6, fd: 3, steps: 8 },
  { name: 'high', splat: true, dpr: 2, pts: 1, fd: 2, steps: 10 },
];

// ---------- The stage pictures ----------
// The canvas is W metres wide with its foot at y = 0 and its plane at z = 0; home: the eye it lines up from.
const W = 16;
// Credits are DRAFT (facts from the photo-research handoff n1).
export const PAINTINGS = [
  { src: 'assets/acts/giselle-1841-act1.webp', aspect: 1280 / 638, home: [0, 3.99, 13], n: 200000,
    credit: 'Act I set of the 1841 premiere, engraving by Collignon and Timms. Bibliothèque nationale de France. Public domain.' },
  { src: 'assets/acts/giselle-1910-act2.webp', aspect: 1024 / 754, home: [0, 5.89, 11.4], n: 190000,
    credit: 'Anna Pavlova and Mikhail Mordkin in Giselle, Act II, 1910. University of Washington Libraries, Sayre collection. Public domain.' },
];

// ---------- The stage sets: depth planes as polygons on each picture ----------
// Painted in order, a later piece covers an earlier one. poly: [u, t] corners (u from the left, t from the top);
// z: the plane's depth in metres (0 = the picture plane, + towards the eye); z2: a raked floor, z at the polygon's
// top edge running to z2 at its bottom edge. Whatever no piece covers is the backdrop.
const BACK_Z = -3.6;
export const SETS = [
  [ // Act I: the 1841 village
    { name: 'middle: trees and the road', z: -2.0, poly: [[0.3, 0.42], [0.68, 0.42], [0.7, 0.8], [0.28, 0.8]] },
    { name: 'floor', z: -1.4, z2: 1.2, poly: [[0.22, 0.78], [0.8, 0.78], [1, 1], [0, 1]] },
    { name: 'left tree', z: -0.6, poly: [[0.2, 0.15], [0.34, 0.15], [0.33, 0.84], [0.2, 0.84]] },
    { name: 'right tree', z: -0.8, poly: [[0.66, 0.1], [0.82, 0.1], [0.8, 0.78], [0.68, 0.78]] },
    { name: 'cottage', z: 0.0, poly: [[0, 0.18], [0.25, 0.18], [0.25, 0.93], [0, 0.93]] },
    { name: 'hut', z: 0.0, poly: [[0.79, 0.45], [1, 0.45], [1, 0.93], [0.79, 0.93]] },
    { name: 'Giselle and Loys', z: -0.4, poly: [[0.57, 0.68], [0.67, 0.68], [0.67, 0.96], [0.57, 0.96]] },
    { name: 'border: the arch of leaves', z: 1.0, poly: [[0, 0], [1, 0], [1, 0.45], [0.92, 0.45], [0.82, 0.2], [0.55, 0.15], [0.3, 0.16], [0.12, 0.3], [0, 0.4]] },
    { name: 'front: vines on the floor', z: 1.6, poly: [[0, 0.93], [1, 0.93], [1, 1], [0, 1]] },
  ],
  [ // Act II: the forest, 1910
    { name: 'far trees by the lake', z: -2.6, poly: [[0.5, 0.3], [0.82, 0.3], [0.82, 0.76], [0.5, 0.76]] },
    { name: 'left wing: the trees and the arch', z: -1.2, poly: [[0, 0.1], [0.4, 0.1], [0.4, 0.86], [0, 0.86]] },
    { name: 'right wing: the trunks', z: -0.8, poly: [[0.8, 0], [1, 0], [1, 0.9], [0.8, 0.9]] },
    { name: 'border: the leaves', z: 0.9, poly: [[0, 0], [1, 0], [1, 0.17], [0, 0.17]] },
    { name: 'floor', z: -0.5, z2: 1.2, poly: [[0, 0.9], [1, 0.9], [1, 1], [0, 1]] },
    { name: 'the Wilis', z: -0.2, poly: [[0.24, 0.72], [0.94, 0.72], [0.94, 0.99], [0.24, 0.99]] },
    { name: 'Giselle and Albrecht', z: 0.2, poly: [[0.04, 0.66], [0.21, 0.66], [0.21, 0.96], [0.04, 0.96]] },
    { name: 'the cross', z: 0.5, poly: [[0, 0.55], [0.09, 0.55], [0.09, 0.96], [0, 0.96]] },
    { name: 'front: flowers on the grave', z: 1.2, poly: [[0, 0.84], [0.12, 0.84], [0.17, 1], [0, 1]] },
  ],
];
// The set as a coarse depth map (one value per cell), built once per act: point-in-polygon per cell.
function depthMap(idx, cw, ch) {
  const map = new Float32Array(cw * ch).fill(BACK_Z);
  for (const L of SETS[idx]) {
    const P = L.poly, t0 = Math.min(...P.map((q) => q[1])), t1 = Math.max(...P.map((q) => q[1]));
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const u = (x + 0.5) / cw, t = (y + 0.5) / ch;
      let inside = false;
      for (let a = 0, b = P.length - 1; a < P.length; b = a++) {
        if ((P[a][1] > t) !== (P[b][1] > t) && u < (P[b][0] - P[a][0]) * (t - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) inside = !inside;
      }
      if (inside) map[y * cw + x] = L.z2 === undefined ? L.z : lerp(L.z, L.z2, (t - t0) / (t1 - t0));
    }
  }
  return map;
}
const HT = PAINTINGS.map((P) => W / P.aspect);
// A place on a painting (u from the left, t from the top, 0..1) as a point on its canvas plane.
const on = (i, u, t) => [(u - 0.5) * W, (1 - t) * HT[i], 0];
// A camera on the ray from the act's home eye to a place on the painting: f = 1 is home, smaller is closer. Moving
// along that ray keeps the layers almost lined up; dx, dy add a little sideways parallax.
function shot(i, u, t, f, dx = 0, dy = 0) {
  const L = on(i, u, t), E = PAINTINGS[i].home;
  return { eye: [L[0] + (E[0] - L[0]) * f + dx, L[1] + (E[1] - L[1]) * f + dy, L[2] + (E[2] - L[2]) * f], look: [L[0] + dx * 0.4, L[1] + dy * 0.4, 0] };
}
// The scenes, framed on the paintings. print: where the scene's archive print sits ([u, t] on the act's painting).
export const SCENES = [
  { ...shot(0, 0.5, 0.5, 1), act: 0, print: [0.4, 0.56] },                 // the village: the whole 1841 set
  { ...shot(0, 0.5, 0.68, 0.84, 0, -0.2), act: 0, print: null },           // two doors: the cottage and the hut
  { ...shot(0, 0.6, 0.78, 0.42, 0.2), act: 0, print: null },               // Giselle and Loys on the floor: the daisy
  { ...shot(0, 0.24, 0.6, 0.5, 0.3), act: 0, print: [0.06, 0.72] },         // the cottage: Berthe's warning
  { ...shot(0, 0.52, 0.36, 0.6, 0, 0.1), act: 0, print: [0.7, 0.34] },     // the road and the castle: the hunt
  { ...shot(0, 0.5, 0.72, 0.6, -0.2), act: 0, print: null },               // the centre of the stage: the harvest
  { ...shot(0, 0.6, 0.72, 0.45, 0.2), act: 0, print: [0.5, 0.86] },        // the centre again: the sword, the mad scene
  { ...shot(1, 0.24, 0.74, 0.52, 0.2), act: 1, print: [0.13, 0.92] },      // the grave and the cross
  { ...shot(1, 0.58, 0.8, 0.62, -0.2), act: 1, print: null },              // the line of Wilis: Myrtha
  { ...shot(1, 0.27, 0.68, 0.55, 0.2), act: 1, print: null },              // the path into the forest: Albrecht
  { ...shot(1, 0.58, 0.44, 0.75, -0.2), act: 1, print: [0.62, 0.4] },      // the backdrop and the lake: dawn
];

// ---------- Light per moment ----------
// tint: the grade over the painting; con: contrast (a power on the graded colour); sun: where the key light comes from
// (shafts in the haze); glow: one soft source.
const n3 = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const LIGHT = {
  day: { tint: [1.04, 1.0, 0.92], con: 1.0, sun: n3([-0.6, 0.7, 0.4]), sunC: [1.0, 0.78, 0.48], amb: [0.09, 0.075, 0.05], dens: 0.4, mist: 0.12, shaft: 0.5, exp: 1.5, bg: [0.02, 0.016, 0.01], sky: 0 },
  dusk: { tint: [0.86, 0.68, 0.66], con: 1.12, sun: n3([-0.7, 0.4, 0.4]), sunC: [0.95, 0.52, 0.32], amb: [0.06, 0.045, 0.05], dens: 0.6, mist: 0.25, shaft: 0.6, exp: 1.5, bg: [0.015, 0.01, 0.012], sky: 0 },
  night: { tint: [0.66, 0.78, 1.12], con: 1.4, sun: n3([0.3, 0.75, -0.6]), sunC: [0.55, 0.68, 1.0], amb: [0.015, 0.022, 0.04], dens: 0.6, mist: 0.42, shaft: 0.75, exp: 1.45, bg: [0.004, 0.006, 0.012], sky: 0 },
  // Dawn: the sun low behind the oaks, warm at the horizon and cool above, the mist lifting off the ground.
  dawn: { tint: [1.02, 0.94, 0.9], con: 1.42, sun: n3([0.15, 0.22, -0.96]), sunC: [1.0, 0.66, 0.42], amb: [0.03, 0.036, 0.06], dens: 0.42, mist: 0.16, shaft: 0.85, exp: 1.6, bg: [0.012, 0.01, 0.014], sky: 1 },
};
function mixLight(a, b, t) {
  const o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((x, i) => lerp(x, b[k][i], t)) : lerp(a[k], b[k], t);
  o.sun = n3(o.sun);
  return o;
}

// ---------- Building the splats ----------
function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const A = { paint: 0, fall: 3, fly: 6, wili: 7, drift: 9 };
const STRIDE = 12;   // position, colour, seed, motion kind, extra, aQ (paint: push-back, brush angle, stretch; Wilis: second position)
const PLATE_Z = -4.6;

// The depth of a place on a picture: the set piece it belongs to (SETS), read from the act's depth map.
function depthAt(im, u, t) {
  const x = clamp(Math.floor(u * im.zw), 0, im.zw - 1), y = clamp(Math.floor(t * im.zh), 0, im.zh - 1);
  return im.z[y * im.zw + x];
}
// The painting's pixels, kept for the splats and for placing anchors on their layer.
function readImage(img, idx) {
  const P = PAINTINGS[idx], cw = 1024, ch = Math.round(cw / P.aspect), cv = document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, cw, ch);
  const zw = 256, zh = Math.round(zw / P.aspect);
  return { px: cx.getImageData(0, 0, cw, ch).data, cw, ch, z: depthMap(idx, zw, zh), zw, zh };
}
const colAt = (im, u, t) => { const x = clamp(Math.floor(u * im.cw), 0, im.cw - 1), y = clamp(Math.floor(t * im.ch), 0, im.ch - 1), o = (y * im.cw + x) * 4; return [im.px[o] / 255, im.px[o + 1] / 255, im.px[o + 2] / 255]; };

// Stratified samples (a jittered grid, so no clumps and no gaps at home). Each takes the colour under it, a depth,
// the brush direction (along the edge, across the luminance gradient) and how much it stretches along it.
function sampleImage(im, idx) {
  const P = PAINTINGS[idx], H = HT[idx], E = P.home, r = rng(1841 + idx), a = [];
  const lum = (x, y) => { x = clamp(x, 0, im.cw - 1); y = clamp(y, 0, im.ch - 1); const o = (y * im.cw + x) * 4; return (0.3 * im.px[o] + 0.59 * im.px[o + 1] + 0.11 * im.px[o + 2]) / 255; };
  const gx = Math.round(Math.sqrt(P.n * P.aspect)), gy = Math.round(P.n / gx);
  for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
    const u = (i + r()) / gx, t = (j + r()) / gy, v = 1 - t, c = colAt(im, u, t);
    const x = Math.floor(u * im.cw), y = Math.floor(t * im.ch), d = 2;
    const sx = lum(x + d, y - d) + 2 * lum(x + d, y) + lum(x + d, y + d) - lum(x - d, y - d) - 2 * lum(x - d, y) - lum(x - d, y + d);
    const sy = lum(x - d, y + d) + 2 * lum(x, y + d) + lum(x + d, y + d) - lum(x - d, y - d) - 2 * lum(x, y - d) - lum(x + d, y - d);
    const mag = Math.hypot(sx, sy), ang = Math.atan2(sy, sx) + Math.PI / 2, an = clamp(1 - mag * 1.6, 0.4, 1);
    const z0 = depthAt(im, u, t), z = z0 + (r() - 0.5) * 0.25, s = (E[2] - z) / E[2];
    const q = [(u - 0.5) * W, v * H];
    const L = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], green = c[1] > c[0] * 1.02 && c[1] > c[2] * 1.1;
    a.push(E[0] + (q[0] - E[0]) * s, E[1] + (q[1] - E[1]) * s, z, c[0], c[1], c[2], r() * 100, A.paint,
      z0 <= BACK_Z ? 0.05 : (green ? 0.6 : 0.15) * (0.4 + v) * (L > 0.1 ? 1 : 0.3), s, ang, an);
  }
  return a;
}

// The glow set: mist on the ground, fireflies, petals, and in Act II the Wilis as veiled columns of mist.
function buildGlow(idx) {
  const a = [], r = rng(77 + idx);
  const add = (p, c, k0, anim, ex = 0, q = p) => { const k = Math.pow(k0, 0.6); a.push(p[0], p[1], p[2], c[0] * k, c[1] * k, c[2] * k, r() * 100, anim, ex, q[0], q[1], q[2]); };
  if (idx === 0) {
    for (let i = 0; i < 320; i++) add([(r() - 0.5) * 14, 0.5 + r() * 2, 1 - r() * 3], r() < 0.6 ? [1, 0.94, 0.82] : [0.95, 0.8, 0.4], 0.5, A.fall, 4 + r() * 4);
    for (let i = 0; i < 1500; i++) add([(r() - 0.5) * 18, r() * 1.2, 2 - r() * 6], [0.9, 0.8, 0.6], 0.04, A.drift);
    return a;
  }
  for (let i = 0; i < 2500; i++) add([(r() - 0.5) * 18, r() * 1.2, 2.5 - r() * 8], [0.6, 0.7, 0.92], 0.05, A.drift);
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
uniform mat4 uVP; uniform vec3 uEye, uHome;
uniform vec2 uCanvas;   // the painting's width and height in metres
uniform float uT, uMotion, uSize, uForm, uArrive, uWili, uWiliB, uScatter, uPaint, uFocal, uSpacing, uTexW;
out vec3 vC; out float vO;
out vec2 vUV, vR, vAng; out float vAn, vLod;
float h1(float n) { return fract(sin(n * 91.345) * 47453.21); }
void main() {
  float seed = aS.x, ex = aS.z, t = uT, L = 1.0, sz = 1.0;
  vUV = vec2(0.0); vR = vec2(0.0); vAng = vec2(1.0, 0.0); vAn = 1.0; vLod = 0.0;
  int k = int(aS.y + 0.5);
  vec3 p = aP;
  if (k == 0) {            // paint: where on the painting this splat came from, then leaves stir and points loosen
    vec3 q = uHome + (aP - uHome) / aQ.x;
    vUV = vec2(q.x / uCanvas.x + 0.5, 1.0 - q.y / uCanvas.y);
    vAng = vec2(cos(aQ.y), sin(aQ.y)); vAn = aQ.z;
    float w = sin(t * 0.8 + p.x * 0.5 + p.y * 0.7) + 0.5 * sin(t * 1.9 + seed * 9.0);
    p.x += w * 0.025 * ex * uMotion; p.y += w * 0.012 * ex * uMotion;
    vec3 dir = vec3(h1(seed + 1.1) - 0.5, h1(seed + 2.3) - 0.3, h1(seed + 3.7) - 0.5);
    p += dir * uScatter * (0.3 + 1.6 * h1(seed + 4.4));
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
  float wc = max(gl_Position.w, 0.4), ps;
  if (k == 0) {
    // A splat as wide as about two sample spacings on its layer, stretched along the brush (the same area either way).
    float dw = uSpacing * aQ.x / sqrt(vAn);
    ps = clamp(dw * uFocal / wc, 1.0, 64.0);
    dw = ps * wc / uFocal;                                       // what is actually drawn, if the size was capped
    vR = vec2(0.5 * dw / (aQ.x * uCanvas.x), 0.5 * dw / (aQ.x * uCanvas.y));
    vLod = log2(max(2.0 * vR.x * uTexW / ps, 1.0));             // texels per pixel: the mip that keeps it crisp
  } else {
    ps = clamp(uSize * sz / wc, 1.0, 8.0);
  }
  gl_PointSize = ps;
  float vis = uForm * min(1.0, ps);   // below a pixel a point dims instead of shrinking
  vC = aC * L * vis;
  vO = vis;
  // Nearer layers outweigh farther ones (weighted blending), so where layers part under parallax the front one wins
  // instead of the two averaging into a ghost.
  if (k == 0) { float wz = exp2(aP.z * 0.8); vC *= wz; vO *= wz; }
}`;
// Paint splats: an elliptical Gaussian along the brush, each pixel taking the painting under it (a touch of the
// splat's own colour keeps it painterly); colour weighted by coverage, alpha the coverage, so the print divides back to
// the painting's true colours however many overlap. Glow points: plain additive light.
const PF = `#version 300 es
precision mediump float;
uniform highp float uPaint; uniform sampler2D uTex;
in vec3 vC; in float vO; in vec2 vUV, vR, vAng; in float vAn, vLod;
out vec4 o;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  if (uPaint > 0.5) {
    vec2 a = vec2(dot(q, vAng), dot(q, vec2(-vAng.y, vAng.x)) / vAn);
    float r = dot(a, a); if (r > 1.0) discard;
    float e = exp(-r * 3.0) * vO;
    vec3 c = mix(textureLod(uTex, vUV + q * vR, vLod).rgb, vC / max(vO, 1e-3), 0.12);
    o = vec4(c * e, e);
  } else {
    float r = dot(q, q); if (r > 1.0) discard;
    o = vec4(vC * exp(-r * 2.5), 0.0);
  }
}`;
// The plate: the painting as one textured quad. Full: far back and blurred, it fills what the layers uncover.
// Light: on the canvas plane and sharp, it is the painting.
const LV = `#version 300 es
uniform mat4 uVP; uniform vec3 uHome; uniform vec2 uCanvas, uUV0, uUV1; uniform float uS;
out vec2 vT;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vT = mix(uUV0, uUV1, c);
  vec3 q = vec3((vT.x - 0.5) * uCanvas.x, (1.0 - vT.y) * uCanvas.y, 0.0);
  gl_Position = uVP * vec4(uHome + (q - uHome) * uS, 1.0);
}`;
const LF = `#version 300 es
precision mediump float;
uniform sampler2D uTex; uniform float uWt, uBias;
in vec2 vT; out vec4 o;
void main() { o = vec4(texture(uTex, vT, uBias).rgb * uWt, uWt); }`;
const FS = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const ZF = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(0.0); }`;
// Haze in front of the painting: a short march through the box between the canvas and the viewer, a mist layer on the
// ground, value noise for the banks; the key light falls through a branch gobo, so it shows as shafts.
const FG = `#version 300 es
precision highp float;
uniform vec2 uRes, uTan; uniform vec3 uEye, uFw, uR, uU, uSun, uSunC, uAmb, uGlowP, uGlowC;
uniform float uTime, uSteps, uDens, uMist, uShaft, uShift;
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
  ndc.x += uShift;   // the lens shift that keeps the subject clear of a side panel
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
// The print: the painting's mean colour where its splats cover, graded by the light of the moment (tint, then a
// contrast power that deepens the night), the haze over it, rolled off below white, a vignette and a fixed grain.
const CF = `#version 300 es
precision highp float;
uniform sampler2D uPts, uFogT; uniform vec2 uRes, uPtsSize, uFogSize; uniform float uFd;
uniform vec3 uTint, uBg; uniform float uExp, uGrain, uVig, uFade, uCon, uSky;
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
  g = pow(max(g, 0.0), vec3(uCon)) * (1.0 + 0.35 * (uCon - 1.0));
  // Dawn: only the bright sky takes the light, warm at the horizon and cool above, so the oaks and the ruin stay
  // dark silhouettes against it.
  if (uSky > 0.0) {
    float sky = smoothstep(0.16, 0.55, l);
    vec3 grade = mix(vec3(1.4, 0.95, 0.68), vec3(0.8, 0.92, 1.2), smoothstep(0.3, 0.85, uv.y));
    float band = exp(-pow((uv.y - 0.36) / 0.15, 2.0));
    g = mix(g, g * grade + vec3(0.34, 0.16, 0.06) * band, uSky * sky);
  }
  // Any coverage at all is the painting (the far plate always lies under the splats), so thin spots where layers
  // part show the plate instead of darkening toward the ground colour.
  vec3 c = mix(uBg, g * 1.25, 1.0 - exp(-pts.a * 400.0)) * f.a + f.rgb;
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
// Column-major matrices. sx: a horizontal lens shift in clip space (content moves left by sx).
function persp(fovy, a, n, f, sx = 0) { const t = 1 / Math.tan(fovy / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, sx, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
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
  const P0 = compile(gl, PV, PF), PZ0 = compile(gl, FS, ZF), PFg0 = compile(gl, FS, FG), PC0 = compile(gl, FS, CF), PL0 = compile(gl, LV, LF);
  // Per act: the painting as a mipmapped texture and its pixels, the splats (built only for Full, once), the glow set.
  const vao = (arr, seed) => {
    const { data, n } = pack(arr, seed), va = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[0, 0], [1, 12], [2, 24], [3, 36]].forEach(([loc, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, STRIDE * 4, off); });
    gl.bindVertexArray(null);
    return { va, n };
  };
  const acts = [0, 1].map((i) => ({ paint: { va: null, n: 0 }, glow: vao(buildGlow(i), 31 + i), tex: null, im: null }));
  const build = () => { if (T.splat) acts.forEach((a, i) => { if (a.im && !a.paint.va) a.paint = vao(sampleImage(a.im, i), 7 + i); }); };
  PAINTINGS.forEach((P, i) => {
    const img = new Image();
    img.onload = () => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
      acts[i].tex = t; acts[i].texW = img.naturalWidth; acts[i].im = readImage(img, i);
      build();
    };
    img.src = P.src;
    if (onStep) onStep(i);
  });
  const PP = finish(gl, P0), PZ = finish(gl, PZ0), PFg = finish(gl, PFg0), PC = finish(gl, PC0), PL = finish(gl, PL0);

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

  // st: { s, prog, t (motion clock), calm, yaw, pitch, arrive: [act1, act2], moving, fade, shift (clip-space x) }
  function draw(st) {
    size();
    const w = cw, h = ch, fd = T.fd, fw = Math.ceil(w / fd), fh = Math.ceil(h / fd);
    const p = st.prog, shift = st.shift || 0;
    // The light of the moment: afternoon, dusk at the mad scene, night from the forest, dawn at the end.
    const L = p < 0.4 ? mixLight(LIGHT.day, LIGHT.dusk, smoothstep(0.27, 0.36, p))
      : p < 0.9 ? mixLight(LIGHT.dusk, LIGHT.night, smoothstep(0.36, 0.44, p)) : mixLight(LIGHT.night, LIGHT.dawn, smoothstep(0.88, 1, p));
    const form = [1 - smoothstep(0.35, 0.43, p), smoothstep(0.37, 0.445, p)];
    const wili = p < 0.632 ? smoothstep(0.5, 0.632, p) * 0.6 : (p < 0.813 ? lerp(0.6, 1, smoothstep(0.66, 0.8, p)) : 1 - smoothstep(0.88, 0.99, p));
    const act = form[1] > 0.5 ? 1 : 0;
    if (act !== credited && onCredit) { credited = act; onCredit(PAINTINGS[act].credit); }
    cam = cameraAt(st.s, st.yaw, st.pitch, st.calm ? 0 : st.t);
    const fov = 0.9 * (w < h ? 1.25 : 1), aspect = w / h, tn = Math.tan(fov / 2), focal = h / 2 / tn;
    const z = (() => { const d = sub3(cam.e, cam.l), l = Math.hypot(...d); return d.map((x) => x / l); })();
    const xr = (() => { const c = cross3([0, 1, 0], z), l = Math.hypot(...c); return c.map((x) => x / l); })(), yu = cross3(z, xr);
    const V = [xr[0], yu[0], z[0], 0, xr[1], yu[1], z[1], 0, xr[2], yu[2], z[2], 0, -dot3(xr, cam.e), -dot3(yu, cam.e), -dot3(z, cam.e), 1];
    VP = mul(persp(fov, aspect, 0.1, 400, shift), V);
    const fwd = z.map((x) => -x);
    const fs = st.s - Math.floor(st.s), scatter = st.calm ? 0 : Math.sin(Math.PI * clamp(fs, 0, 1)) * 0.9;

    const U = PP.U;
    const points = (a, i, paint) => {
      const set = paint ? a.paint : a.glow, n = paint ? Math.floor(set.n * T.pts) : set.n;
      if (!n || !set.va) return;
      gl.uniform1f(U.uPaint, paint ? 1 : 0);
      if (paint) {
        const P = PAINTINGS[i];
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.uniform1i(U.uTex, 0);
        gl.uniform3fv(U.uHome, P.home); gl.uniform2f(U.uCanvas, W, HT[i]); gl.uniform1f(U.uTexW, a.texW);
        gl.uniform1f(U.uSpacing, 2.1 * Math.sqrt(W * HT[i] / n)); gl.uniform1f(U.uFocal, focal);
      } else gl.uniform1f(U.uSize, (h / 900) * 20 * (w < h ? 1.2 : 1));
      gl.uniform1f(U.uForm, form[i]); gl.uniform1f(U.uArrive, st.arrive[i]);
      gl.bindVertexArray(set.va); gl.drawArrays(gl.POINTS, 0, n);
    };
    const common = () => {
      gl.useProgram(PP.p);
      gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uEye, cam.e);
      gl.uniform1f(U.uT, st.t); gl.uniform1f(U.uMotion, st.calm ? 0 : 1); gl.uniform1f(U.uWili, wili);
      gl.uniform1f(U.uWiliB, smoothstep(0.68, 0.8, p)); gl.uniform1f(U.uScatter, scatter);
    };
    // The plate: Full far back and blurred under the splats, Light on the canvas plane as the painting itself.
    const plate = (a, i) => {
      if (!a.tex) return;
      const Q = PL.U, P = PAINTINGS[i], full = T.splat, s = full ? (P.home[2] - PLATE_Z) / P.home[2] : 1;
      gl.useProgram(PL.p);
      gl.uniformMatrix4fv(Q.uVP, false, VP); gl.uniform3fv(Q.uHome, P.home); gl.uniform2f(Q.uCanvas, W, HT[i]); gl.uniform1f(Q.uS, s);
      const o = full ? 0.6 : 0.2;
      gl.uniform2f(Q.uUV0, -o, -o); gl.uniform2f(Q.uUV1, 1 + o, 1 + o);
      gl.uniform1f(Q.uWt, (full ? 0.15 : 1) * form[i]); gl.uniform1f(Q.uBias, full ? 2.5 : 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.uniform1i(Q.uTex, 0);
      gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    // 1. The paintings: the plate, then the splats, with a short long-exposure while things move, none when calm.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbP); gl.viewport(0, 0, w, h);
    const decay = st.calm || !fmt.hdr || fresh || !T.splat ? 0 : (st.moving ? 0.6 : 0.3);
    fresh = false;
    gl.bindVertexArray(null);
    if (decay > 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA); gl.blendColor(0, 0, 0, decay); gl.useProgram(PZ.p); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    acts.forEach((a, i) => { if (form[i] >= 0.003) plate(a, i); });
    if (T.splat) { common(); acts.forEach((a, i) => { if (form[i] >= 0.003) points(a, i, true); }); }
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
    // 2. Haze at a fraction of the size.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbF); gl.viewport(0, 0, fw, fh);
    const F = PFg.U;
    gl.useProgram(PFg.p);
    gl.uniform2f(F.uRes, fw, fh); gl.uniform2f(F.uTan, tn * aspect, tn); gl.uniform1f(F.uShift, shift);
    gl.uniform3fv(F.uEye, cam.e); gl.uniform3fv(F.uFw, fwd); gl.uniform3fv(F.uR, xr); gl.uniform3fv(F.uU, yu);
    gl.uniform3fv(F.uSun, L.sun); gl.uniform3fv(F.uSunC, L.sunC); gl.uniform3fv(F.uAmb, L.amb);
    // One glow: the low sun at the castle side in Act I; the crescent moon in Act II (painted at u 0.64, t 0.29),
    // brighter as the Wilis rise.
    const gp = p < 0.4 ? [-5.5, 6.5, -2] : [2.24, 7.3, -2], gk = p < 0.4 ? 0.35 : 0.3 + 0.4 * wili;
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
    gl.uniform3fv(C.uTint, L.tint); gl.uniform3fv(C.uBg, L.bg); gl.uniform1f(C.uCon, L.con); gl.uniform1f(C.uSky, L.sky);
    gl.uniform1f(C.uExp, L.exp); gl.uniform1f(C.uGrain, 0.03); gl.uniform1f(C.uVig, w < h ? 0.3 : 0.45); gl.uniform1f(C.uFade, st.fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
    // 4. The glow set straight onto the print: mist, fireflies, petals, the Wilis.
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    common();
    acts.forEach((a, i) => { if (form[i] >= 0.003) points(a, i, false); });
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
  // A place on a painting (act, u from the left, t from the top) as the world point its splats sit on, so a marker
  // stays on its object at every camera. Light: the canvas plane.
  function anchor(i, u, t) {
    const q = on(i, u, t), a = acts[i];
    if (!T.splat || !a.im) return q;
    const E = PAINTINGS[i].home, z = depthAt(a.im, u, t), s = (E[2] - z) / E[2];
    return [E[0] + (q[0] - E[0]) * s, E[1] + (q[1] - E[1]) * s, z];
  }
  // A step down: fewer splats and fog steps. The targets stay as they are, so nothing stalls.
  function stepDown() {
    const minPts = T.splat ? 0.3 : 0;
    if (T.pts <= minPts && T.steps <= 6) return false;
    T.pts = Math.max(minPts, T.pts * 0.7); T.steps = Math.max(6, T.steps - 2);
    return true;
  }
  // The graphics choice (the gate, the menu): the one place a tier reallocates; Full builds its splats once.
  function retier(t) { Object.assign(T, t); alloc(); build(); }
  return { draw, project, anchor, stepDown, retier, get tier() { return `${T.name} ${Math.round(T.pts * 100)}% ${T.steps}`; }, get size() { return [cw, ch]; }, get hdr() { return fmt.hdr; }, get count() { return acts.map((a) => (T.splat ? Math.floor(a.paint.n * T.pts) : 0) + a.glow.n); } };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
