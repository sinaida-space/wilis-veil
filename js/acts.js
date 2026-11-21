// The two acts as one world of points, drawn the way the theatre is drawn (js/peletier.js): grains of light
// with short trails, a raymarched fog at a fraction of the screen, and one print pass that adds the sky.
// Act I is the village at the end of a warm afternoon; Act II is the same road at night, the forest in moon-blue.
// Each act is a sequence of plot scenes; the camera glides between them.
import { pathX, terrainH, GRAVE, clamp, lerp, smoothstep } from './math.js';

const G = (x, z) => terrainH(x, z);
const P = (z) => pathX(z);
const TAU = Math.PI * 2;

// ---------- Quality tiers: chosen once, render targets are allocated once and never resized by the tier ----------
// pts: share of the built points that are drawn; fd: fog divisor; steps: fog march steps.
export const TIERS = [
  { name: 'light', dpr: 1, pts: 0.3, fd: 3, steps: 6 },
  { name: 'medium', dpr: 1.5, pts: 0.6, fd: 3, steps: 8 },
  { name: 'high', dpr: 2, pts: 1, fd: 2, steps: 11 },
];

// ---------- The scenes ----------
// eye and look in world metres; spot: where the glowing point for the scene's plate sits (null: no plate).
const GX = GRAVE.x, GZ = GRAVE.z;
const W0 = [GX + 6, GZ + 9];            // the Wilis' clearing, between the grave and the lake
const LAKE = [GX + 17, GZ + 22, 11, 7]; // centre x, z, radius x, z
const at = (x, z, y = 0) => [x, G(x, z) + y, z];
export const SCENES = [
  { eye: at(P(80) + 5, 80, 6.5), look: at(P(46) - 3, 46, 1.5), spot: at(P(44) - 8.2, 44, 3.2) },
  { eye: at(P(54), 54, 1.75), look: at(P(43), 43, 1.6), spot: null },
  { eye: at(P(48.5) - 2.6, 48.5, 1.5), look: at(P(44) - 7.6, 45.6, 0.9), spot: null },
  { eye: at(P(35.5) + 0.5, 35.5, 2.1), look: at(P(44) - 7.4, 45, 1.5), spot: at(P(44) - 6.4, 44.6, 1.6) },
  { eye: at(P(38) + 1, 38, 2.0), look: [-40, 9, -24], spot: at(P(33), 33, 1.6) },
  { eye: at(P(28) + 2.8, 28, 2.1), look: at(P(21) - 6, 21, 1.0), spot: null },
  { eye: at(P(19) + 1.2, 19, 1.6), look: at(P(13) - 1.5, 13, 1.1), spot: at(P(14) - 0.6, 14, 1.2) },
  { eye: at(GX + 5.5, GZ + 7.5, 1.9), look: at(GX, GZ, 0.8), spot: at(GX, GZ, 1.9) },
  { eye: at(GX - 5, GZ + 22, 2.6), look: at(W0[0], W0[1], 1.0), spot: null },
  { eye: at(P(GZ + 16) - 1, GZ + 16, 1.7), look: at(GX, GZ, 1.0), spot: null },
  { eye: at(GX - 3, GZ + 5, 1.25), look: at(GX + 3, GZ - 4, 2.2), spot: at(GX + 0.2, GZ, 1.0) },
];

// ---------- Light per moment: late afternoon, dusk, night, dawn ----------
const n3 = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const LIGHT = {
  day: { hor: [0.5, 0.31, 0.13], zen: [0.13, 0.15, 0.24], gnd: [0.1, 0.07, 0.04], sun: n3([-0.55, 0.16, -0.82]), sunC: [1.0, 0.64, 0.28], disc: 5000, amb: [0.17, 0.12, 0.075], dens: 1.0, fogK: 0.006, exp: 1.25 },
  dusk: { hor: [0.44, 0.27, 0.2], zen: [0.08, 0.08, 0.15], gnd: [0.06, 0.045, 0.04], sun: n3([-0.6, 0.05, -0.8]), sunC: [0.9, 0.48, 0.24], disc: 5000, amb: [0.1, 0.075, 0.07], dens: 1.15, fogK: 0.007, exp: 1.25 },
  night: { hor: [0.07, 0.1, 0.16], zen: [0.012, 0.018, 0.035], gnd: [0.012, 0.016, 0.026], sun: n3([0.32, 0.3, -0.9]), sunC: [0.62, 0.74, 1.0], disc: 9000, amb: [0.05, 0.07, 0.11], dens: 1.5, fogK: 0.009, exp: 1.35 },
  dawn: { hor: [0.3, 0.35, 0.44], zen: [0.07, 0.09, 0.14], gnd: [0.03, 0.035, 0.05], sun: n3([0.75, 0.06, -0.65]), sunC: [0.62, 0.68, 0.8], disc: 6000, amb: [0.1, 0.12, 0.16], dens: 1.3, fogK: 0.008, exp: 1.3 },
};
function mixLight(a, b, t) {
  const o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((x, i) => lerp(x, b[k][i], t)) : lerp(a[k], b[k], t);
  o.sun = n3(o.sun);
  return o;
}

// ---------- Building the points ----------
function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const A = { still: 0, sway: 1, bird: 2, fall: 3, smoke: 4, lamp: 5, fly: 6, wili: 7, water: 8, drift: 9 };

function cloud(seed) {
  const a = [], r = rng(seed);
  // Intensity is compressed (k^0.6) so dim surfaces still read next to bright edges and lamps.
  const add = (p, c, k0, anim = 0, ex = 0) => { const k = Math.pow(k0, 0.6); a.push(p[0], p[1], p[2], c[0] * k, c[1] * k, c[2] * k, r() * 100, anim, ex); };
  // A local frame: origin, yaw; returns local -> world.
  const frame = (o, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (x, y, z) => [o[0] + x * c + z * s, o[1] + y, o[2] - x * s + z * c]; };
  const line = (p0, p1, n, c, k, anim = 0, ex = 0) => { for (let i = 0; i < n; i++) { const t = r(); add([lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t), lerp(p0[2], p1[2], t)], c, k, anim, ex); } };
  // A box's walls (no floor) with its edges brighter; F is a frame at the box's foot.
  const box = (F, w, h, d, n, c, k, edge = 2.6) => {
    const faces = [[w, h], [w, h], [d, h], [d, h], [w, d]], tot = 2 * w * h + 2 * d * h + w * d;
    faces.forEach(([u, v], fi) => {
      const m = Math.round(n * 0.8 * u * v / tot);
      for (let i = 0; i < m; i++) {
        const a1 = (r() - 0.5) * u, b1 = r() * v;
        const p = fi === 0 ? [a1, b1, d / 2] : fi === 1 ? [a1, b1, -d / 2] : fi === 2 ? [w / 2, b1, a1] : fi === 3 ? [-w / 2, b1, a1] : [a1, h, (b1 / v - 0.5) * d];
        add(F(...p), c, k);
      }
    });
    const E = [[-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2]];
    for (let i = 0; i < 4; i++) {
      const q = E[i], q2 = E[(i + 1) % 4];
      line(F(...q), F(q[0], h, q[2]), Math.round(n * 0.03), c, k * edge);
      line(F(q[0], h, q[2]), F(q2[0], h, q2[2]), Math.round(n * 0.04), c, k * edge);
    }
  };
  // A pitched roof: two slopes from the eaves to a ridge along x.
  const roof = (F, w, d, y0, rise, over, n, c, k) => {
    for (let i = 0; i < n; i++) {
      const x = (r() - 0.5) * (w + over * 2), t = r(), side = r() < 0.5 ? -1 : 1;
      add(F(x, y0 + rise * t, side * (d / 2 + over) * (1 - t)), c, k * (side > 0 ? 1.15 : 0.75));
    }
    line(F(-w / 2 - over, y0 + rise, 0), F(w / 2 + over, y0 + rise, 0), Math.round(n * 0.06), c, k * 2.4);
  };
  const blob = (o, rx, ry, rz, n, c, k, anim = A.sway, sun = null, upper = false) => {
    for (let i = 0; i < n; i++) {
      const u = r() * TAU, v = Math.acos(upper ? r() : 2 * r() - 1), s = Math.cbrt(0.35 + 0.65 * r());
      const nx = Math.sin(v) * Math.cos(u), ny = Math.cos(v), nz = Math.sin(v) * Math.sin(u);
      const lit = sun ? 0.55 + 0.9 * Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2]) : 1;
      add([o[0] + nx * rx * s, o[1] + ny * ry * s, o[2] + nz * rz * s], c, k * lit, anim, anim === A.sway ? clamp(0.4 + ny, 0, 1.4) : 0);
    }
  };
  const ring = (o, rad, y0, y1, n, c, k, taper = 1) => {
    for (let i = 0; i < n; i++) { const a = r() * TAU, t = r(), rr = rad * lerp(1, taper, t); add([o[0] + Math.cos(a) * rr, o[1] + lerp(y0, y1, t), o[2] + Math.sin(a) * rr], c, k); }
  };
  return { a, r, add, frame, line, box, roof, blob, ring };
}

// Act I: after Ciceri's 1841 Rhine hillside, the layout of the old world.js (cottage, hut, vines, lindens, cart, castle).
function buildVillage() {
  const C = cloud(1841), { r, add, frame, line, box, roof, blob, ring } = C;
  const sun = LIGHT.day.sun;
  const MEADOW = [0.62, 0.52, 0.24], ROAD = [0.92, 0.74, 0.46], PLASTER = [0.98, 0.84, 0.64], THATCH = [0.8, 0.58, 0.27];
  const WOOD = [0.66, 0.44, 0.24], LEAF = [0.62, 0.66, 0.22], GRAPE = [0.42, 0.34, 0.62], WIN = [1.0, 0.66, 0.3];
  const CASTLE = [0.86, 0.82, 0.76], SMOKE = [0.6, 0.56, 0.52];
  const chimneys = [];
  // The meadow and the hills: denser near the road, thinning outwards; the far slopes ahead and behind.
  for (let i = 0; i < 26000; i++) {
    const z = lerp(-4, 98, r()), off = (r() < 0.5 ? -1 : 1) * (2 + Math.pow(r(), 1.6) * 62), x = P(z) + off;
    const tone = 0.75 + 0.5 * r();
    add([x, G(x, z) + 0.05, z], MEADOW, 0.14 * tone, A.sway, 0.12);
  }
  for (let i = 0; i < 5000; i++) { const z = lerp(-2, 96, r()), x = P(z) + (r() - 0.5) * 3.2; add([x, G(x, z) + 0.03, z], ROAD, 0.2); }
  for (let i = 0; i < 6000; i++) {   // the valley ahead: blue-gold hills under the low sun
    const z = lerp(-90, -10, r()), x = (r() - 0.5) * 180, y = 2 + 9 * Math.pow(Math.sin(x * 0.04 + 1.3) * 0.5 + 0.5, 2) + (z + 90) * -0.02;
    add([x, y + r() * 0.6, z], [0.66, 0.58, 0.46], 0.16);
  }
  // A house: walls, a thatch, lit windows, a chimney with smoke.
  const house = (x, z, yaw, w, h, d, n, wall, lit = 2) => {
    const y = G(x, z) - 0.1, F = frame([x, y, z], yaw);
    box(F, w, h, d, n, wall, 0.34);
    roof(F, w, d, h, 1.7, 0.35, Math.round(n * 0.5), THATCH, 0.3);
    for (let k = 0; k < lit; k++) {
      const wx = (k - (lit - 1) / 2) * w * 0.4;
      for (let i = 0; i < 70; i++) add(F(wx + (r() - 0.5) * 0.5, h * 0.42 + r() * 0.55, d / 2 + 0.02), WIN, 2.2, A.lamp);
    }
    const ch = F(-w * 0.3, h + 1.6, -d * 0.15);
    line([ch[0], ch[1] - 1.4, ch[2]], ch, 60, PLASTER, 0.9);
    chimneys.push(ch);
  };
  house(P(44) - 8.2, 44, 0.75, 3.6, 2.4, 3.0, 6000, PLASTER);                          // Giselle's cottage
  {
    const F = frame([P(44) - 8.2, G(P(44) - 8.2, 44) - 0.1, 44], 0.75);
    line(F(0.2, 0.46, 2.0), F(1.9, 0.46, 2.0), 120, WOOD, 1.1);                        // the bench by the door
    for (let i = 0; i < 1800; i++) {                                                     // the vine over the wall and the trellis
      const a = r() * Math.PI, y = r() * 2.6;
      add(F(-1.9 + Math.cos(a) * 0.3 + r() * 0.3, y, 1.0 + Math.sin(a) * 1.0 - 0.5 + r() * 0.4), LEAF, 0.36 * (0.7 + 0.6 * r()), A.sway, 0.2 + y * 0.2);
    }
    for (let i = 0; i < 900; i++) { const a = r() * Math.PI; add(F(Math.cos(a) * 0.8, 2.0 + Math.sin(a) * 0.6, 2.7 + r() * 0.2), LEAF, 0.4, A.sway, 0.8); }
  }
  house(P(42) + 8.4, 42, -0.75, 4.2, 2.2, 3.4, 4500, WOOD, 1);                         // Loys's hut
  { const F = frame([P(42) + 8.4, G(P(42) + 8.4, 42), 42], -0.75); for (let i = 0; i < 500; i++) add(F(2.6 + r() * 0.8, r() * 1.0, (r() - 0.5) * 2.4), WOOD, 0.4); }
  // The rest of the village behind: houses up the slope, each with a lit window and smoke.
  [[66, -19, 0.4], [70, 16, -0.3], [58, 24, -0.6], [74, -30, 0.2], [62, 33, -0.2]].forEach(([z, o, yaw]) => house(P(z) + o, z, yaw, 4 + r() * 1.5, 2.6, 3.2, 3000, PLASTER, 2));
  // Vine terraces: the rows of world.js, leaves on stakes, the grapes darker.
  const row = (z0, z1, off, n) => {
    for (let i = 0; i < n; i++) {
      const z = lerp(z1, z0, r()), x = P(z) + off + (r() - 0.5) * 0.35, y = G(x, z), h = r() * 1.05, g = r() < 0.12;
      add([x, y + h, z], g ? GRAPE : LEAF, (g ? 0.45 : 0.26) * (0.7 + 0.6 * r()), A.sway, h * 0.8);
    }
    for (let z = z1; z < z0; z += 1.6) { const x = P(z) + off; line([x, G(x, z), z], [x, G(x, z) + 1.2, z], 6, WOOD, 0.7); }
  };
  for (let k = 0; k < 11; k++) row(66 - (k % 3), 41 + k * 0.6, 12.5 + k * 2.3, 900);
  for (let k = 0; k < 13; k++) row(70 - (k % 2), 22 + k * 0.9, -13 - k * 2.3, 900);
  // Linden trees in pairs down the road, lit from the sun's side.
  [[60, -11], [60, 10.5], [47, -14], [46, 13.5], [33, -10], [31, 11], [24, -12], [17, 10.5], [26, 7]].forEach(([z, o], i) => {
    const x = P(z) + o, y = G(x, z), s = 0.9 + (i % 3) * 0.15;
    line([x, y, z], [x, y + 3.2 * s, z], 160, WOOD, 0.6);
    blob([x, y + 5 * s, z], 2.7 * s, 2.4 * s, 2.7 * s, 2000, [0.7, 0.66, 0.26], 0.28, A.sway, sun);
  });
  // The harvest cart and the pole with its crown of vine.
  {
    const x = P(21) - 6, F = frame([x, G(x, 21), 21], 0.64);
    box(F, 1.4, 0.9, 2.6, 1200, WOOD, 0.4);
    [[-0.8, 0.6], [0.8, 0.6]].forEach(([wx]) => { for (let i = 0; i < 120; i++) { const a = r() * TAU; add(F(wx, 0.5 + Math.sin(a) * 0.5, 0.4 + Math.cos(a) * 0.5), WOOD, 1.0); } });
    blob(F(0, 1.1, 0), 0.7, 0.4, 1.2, 700, GRAPE, 0.5, A.still);
    const pb = F(-2.6, 0, 1.4);
    line(pb, [pb[0], pb[1] + 4.2, pb[2]], 90, WOOD, 0.9);
    for (let i = 0; i < 300; i++) { const a = r() * TAU; add([pb[0] + Math.cos(a) * 0.45, pb[1] + 4.1 + r() * 0.3, pb[2] + Math.sin(a) * 0.45], LEAF, 0.6, A.sway, 0.8); }
  }
  // The castle on its rock crest, far and pale: keep, turrets, the curtain wall.
  {
    const cx = -46, cz = -36, gy = G(cx, cz);
    blob([cx, gy, cz], 13, 9, 11, 3200, [0.7, 0.6, 0.48], 0.17, A.still, sun, true);
    const top = gy + 8.6;
    ring([cx, top, cz], 6.5, 0, 2.2, 1300, CASTLE, 0.42);
    ring([cx + 1, top, cz - 1], 1.9, 0, 9, 1100, CASTLE, 0.5);
    ring([cx + 1, top + 9, cz - 1], 2.1, 0, 3.2, 500, CASTLE, 0.55, 0);
    [[-5, -3, 5], [4.5, -4, 6.5], [-4, 4, 4.4], [5, 3.5, 5.6]].forEach(([dx, dz, h]) => {
      ring([cx + dx, top, cz + dz], 0.75, 0, h, 300, CASTLE, 0.55);
      ring([cx + dx, top + h, cz + dz], 0.95, 0, 1.8, 160, CASTLE, 0.7, 0);
    });
    for (let i = 0; i < 90; i++) add([cx + 1 + (r() - 0.5) * 0.6, top + 5 + r() * 0.5, cz + 0.9], WIN, 1.6, A.lamp);
  }
  // The forest edge at the end of the road: dark crowns waiting for Act II.
  for (let t = 0; t < 60; t++) {
    const z = lerp(-6, 6, r()), o = (r() < 0.5 ? -1 : 1) * (3 + r() * 40), x = P(z) + o, y = G(x, z), h = 6 + r() * 5;
    blob([x, y + h * 0.6, z], 2 + r(), h * 0.55, 2 + r(), 140, [0.3, 0.36, 0.2], 0.16, A.sway, sun);
  }
  // Smoke from every chimney.
  chimneys.forEach((c) => { for (let i = 0; i < 360; i++) add(c, SMOKE, 0.2, A.smoke); });
  // Petals and leaves falling round the cottage and down the road.
  for (let i = 0; i < 3200; i++) {
    const z = lerp(12, 62, r()), x = P(z) + (r() - 0.5) * 26, petal = r() < 0.4;
    add([x, G(x, z), z], petal ? [1.0, 0.93, 0.84] : [0.95, 0.62, 0.2], petal ? 0.75 : 0.6, A.fall, 4 + r() * 4);
  }
  // A flock of birds over the village: three grains each, a body and two wings.
  for (let b = 0; b < 80; b++) {
    const o = [(r() - 0.5) * 14, (r() - 0.5) * 4, (r() - 0.5) * 10];
    [-1, 0, 1].forEach((side) => { C.a.push(o[0], o[1], o[2], 0.5 * 0.6, 0.42 * 0.6, 0.32 * 0.6, b * 1.37 + 0.11, A.bird, side); });
  }
  // Golden motes in the low sun.
  for (let i = 0; i < 3000; i++) { const z = lerp(10, 80, r()), x = P(z) + (r() - 0.5) * 30; add([x, G(x, z) + 0.3 + r() * 5, z], [1.0, 0.8, 0.5], 0.5, A.drift); }
  return C.a;
}

// Act II: the forest round the same road at night: birches, dark pines, the lake, the grave, the Wilis.
function buildForest() {
  const C = cloud(1842), { r, add, line, blob } = C;
  const moon = LIGHT.night.sun;
  const GROUND = [0.38, 0.48, 0.68], BARK = [0.85, 0.9, 1.0], CROWN = [0.55, 0.66, 0.84], PINE = [0.28, 0.36, 0.52];
  const inLake = (x, z) => ((x - LAKE[0]) / LAKE[2]) ** 2 + ((z - LAKE[1]) / LAKE[3]) ** 2 < 1;
  const clear = (x, z) => Math.hypot(x - GX, z - GZ) < 6 || Math.hypot(x - W0[0], z - W0[1]) < 7 || inLake(x, z) || Math.abs(x - P(z)) < 2.5;
  const LY = G(LAKE[0], LAKE[1]) - 0.1;
  for (let i = 0; i < 22000; i++) {
    const z = lerp(-95, 12, r()), x = P(z) + (r() - 0.5) * 120;
    if (inLake(x, z)) continue;
    add([x, G(x, z) + 0.04, z], GROUND, 0.12 * (0.6 + 0.8 * r()), A.sway, 0.08);
  }
  for (let i = 0; i < 2600; i++) { const z = lerp(-80, 12, r()), x = P(z) + (r() - 0.5) * 2.6; add([x, G(x, z) + 0.03, z], GROUND, 0.2); }
  // Birches: white trunks with dark bands, thin branches, a drooping crown of small leaves.
  let placed = 0;
  for (let tries = 0; placed < 150 && tries < 3000; tries++) {
    const z = lerp(-92, 10, r()), x = P(z) + (r() - 0.5) * 70;
    if (clear(x, z)) continue;
    placed++;
    const y = G(x, z), h = 7 + r() * 6, lx = (r() - 0.5) * 0.8, lz = (r() - 0.5) * 0.8;
    for (let i = 0; i < 170; i++) {
      const t = r(); if (Math.sin(t * 40 + placed) > 0.75) continue;     // the dark bands
      const a = r() * TAU;
      add([x + lx * t + Math.cos(a) * 0.12, y + h * t, z + lz * t + Math.sin(a) * 0.12], BARK, 0.85 * (Math.cos(a - 2.5) * 0.4 + 0.7), A.sway, t * 0.6);
    }
    for (let b = 0; b < 4; b++) {
      const t = 0.5 + r() * 0.4, a = r() * TAU, s = [x + lx * t, y + h * t, z + lz * t];
      line(s, [s[0] + Math.cos(a) * 1.6, s[1] + 1.2, s[2] + Math.sin(a) * 1.6], 14, BARK, 0.35, A.sway, 0.8);
    }
    blob([x + lx * 0.8, y + h * 0.82, z + lz * 0.8], 1.8, h * 0.22, 1.8, 200, CROWN, 0.17, A.sway, moon);
  }
  // Dark pines behind, a wall of cones.
  for (let t = 0; t < 90; t++) {
    const z = lerp(-100, 12, r()), x = P(z) + (r() < 0.5 ? -1 : 1) * (22 + r() * 40), y = G(x, z), h = 9 + r() * 8;
    for (let i = 0; i < 240; i++) { const k = r(), a = r() * TAU, rad = (1 - k) * 2.6 * Math.sqrt(r()); add([x + Math.cos(a) * rad, y + k * h, z + Math.sin(a) * rad], PINE, 0.15, A.sway, k * 0.4); }
  }
  // The lake: still water with the moon's path on it.
  for (let i = 0; i < 9000; i++) {
    const a = r() * TAU, d = Math.sqrt(r());
    add([LAKE[0] + Math.cos(a) * d * LAKE[2], LY, LAKE[1] + Math.sin(a) * d * LAKE[3]], [0.5, 0.62, 0.85], 0.13, A.water);
  }
  // Giselle's grave: the mound, the cross, lilies.
  {
    const y = G(GX, GZ);
    blob([GX, y, GZ], 0.8, 0.35, 1.5, 1200, [0.62, 0.72, 0.88], 0.3, A.still, moon, true);
    line([GX, y, GZ - 1.3], [GX, y + 1.7, GZ - 1.3], 260, BARK, 1.3);
    line([GX - 0.55, y + 1.25, GZ - 1.3], [GX + 0.55, y + 1.25, GZ - 1.3], 160, BARK, 1.3);
    for (let i = 0; i < 70; i++) add([GX + (r() - 0.5) * 1.2, y + 0.35 + r() * 0.12, GZ + (r() - 0.5) * 1.8], [1, 1, 1], 1.2);
  }
  // Fireflies along the path and round the clearing.
  for (let i = 0; i < 700; i++) {
    const near = r() < 0.5, z = near ? GZ + (r() - 0.3) * 30 : lerp(-80, 10, r()), x = near ? GX + (r() - 0.5) * 30 : P(z) + (r() - 0.5) * 24;
    add([x, G(x, z) + 0.4 + r() * 2.2, z], [0.86, 0.95, 1.0], 2.4, A.fly);
  }
  // Ground mist.
  for (let i = 0; i < 7000; i++) { const z = lerp(-95, 12, r()), x = P(z) + (r() - 0.5) * 70; add([x, G(x, z) + r() * 1.3, z], [0.62, 0.72, 0.92], 0.05, A.drift); }
  // The Wilis: veiled figures in a romantic tutu, arms raised, a long veil behind. Myrtha first, Giselle last.
  const spots = [];
  for (let i = 0; i < 11; i++) {
    const a = -0.9 + (i / 10) * 1.8 + Math.PI * 0.5, rad = i === 0 ? 0 : 4 + (i % 2) * 1.6;
    spots.push([W0[0] + Math.cos(a) * rad * 1.1, W0[1] - Math.sin(a) * rad * 0.6 - (i ? 1.2 : -1.5)]);
  }
  spots.push([GX + 0.2, GZ - 0.1]);   // Giselle at her grave
  spots.forEach(([x, z], fig) => {
    const y = G(x, z) + (fig === 11 ? 0.2 : 0), s = fig === 0 ? 1.08 : 0.96 + r() * 0.08;
    const yaw = Math.atan2(SCENES[8].eye[0] - x, SCENES[8].eye[2] - z) + (r() - 0.5) * 0.6, c = Math.cos(yaw), sn = Math.sin(yaw);
    const put = (lx, ly, lz, k, fl) => add([x + (lx * c + lz * sn) * s, y + ly * s, z + (-lx * sn + lz * c) * s], [0.84, 0.92, 1.0], k, A.wili, fig + clamp(fl, 0, 0.95));
    for (let i = 0; i < 70; i++) { const u = r() * TAU, v = Math.acos(2 * r() - 1); put(Math.sin(v) * Math.cos(u) * 0.1, 1.6 + Math.cos(v) * 0.11, Math.sin(v) * Math.sin(u) * 0.1, 0.8, 0.05); }
    for (let i = 0; i < 200; i++) { const t = r(), a = r() * TAU, rr = lerp(0.11, 0.13, t); put(Math.cos(a) * rr, lerp(1.05, 1.47, t), Math.sin(a) * rr * 0.8, 0.7, 0.05); }
    [-1, 1].forEach((side) => { for (let i = 0; i < 70; i++) { const t = r(); put(side * (0.14 + 0.32 * t), 1.42 + 0.45 * t * t + 0.15 * Math.sin(t * 3), 0.05 * t, 0.9, 0.25 * t); } });
    for (let i = 0; i < 650; i++) { const t = Math.sqrt(r()), a = r() * TAU, rr = lerp(0.12, 0.52, t) * (0.85 + 0.15 * r()); put(Math.cos(a) * rr, lerp(1.06, 0.42, t), Math.sin(a) * rr, 0.55, 0.15 + 0.6 * t); }
    [-1, 1].forEach((side) => { for (let i = 0; i < 25; i++) { const t = r(); put(side * 0.06, t * 0.42, 0, 0.4, 0); } });
    for (let i = 0; i < 700; i++) { const u = r() * 2 - 1, v = r(); put(u * (0.13 + 0.42 * v), 1.72 - v * 1.25, -0.1 - 0.38 * v - 0.06 * u * u, 0.4, 0.3 + 0.65 * v); }
  });
  return C.a;
}

// Shuffle whole points so that any prefix is an even sample: a lower tier draws the first n.
function pack(arr, seed) {
  const n = arr.length / 9, out = new Float32Array(arr.length), idx = new Uint32Array(n), r = rng(seed);
  for (let i = 0; i < n; i++) idx[i] = i;
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
  for (let i = 0; i < n; i++) out.set(arr.subarray ? arr.subarray(idx[i] * 9, idx[i] * 9 + 9) : arr.slice(idx[i] * 9, idx[i] * 9 + 9), i * 9);
  return { data: out, n };
}

// ---------- Shaders ----------
const PV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aC; layout(location=2) in vec3 aS;   // seed, motion kind, extra
uniform mat4 uVP; uniform vec3 uEye, uSun;
uniform float uT, uMotion, uSize, uForm, uArrive, uFogK, uWili;
out vec3 vC;
float h1(float n) { return fract(sin(n * 91.345) * 47453.21); }
void main() {
  float seed = aS.x, ex = aS.z, t = uT, L = 1.0, sz = 1.0;
  int k = int(aS.y + 0.5);
  vec3 p = aP;
  if (k == 1) {            // vines, leaves, grass: sway, more with height
    float w = sin(t * 1.1 + p.x * 0.21 + p.z * 0.17) + 0.5 * sin(t * 2.3 + seed * 9.0);
    p.x += w * 0.06 * ex * uMotion; p.z += w * 0.035 * ex * uMotion;
  } else if (k == 2) {     // the flock: a slow loop over the village, each bird drifting round it, wings beating
    vec3 c = vec3(sin(t * 0.11) * 26.0 - 4.0, 17.0 + 3.0 * sin(t * 0.23), 44.0 + cos(t * 0.11) * 16.0);
    float b = floor(seed / 1.37);
    p = c + aP + vec3(sin(t * 0.5 + b * 3.1), 0.6 * sin(t * 0.7 + b * 1.7), cos(t * 0.45 + b * 2.3)) * 1.4;
    p.y += abs(ex) * sin(t * 11.0 + b * 4.0) * 0.22; p.x += ex * 0.3; sz = 1.2;
  } else if (k == 3) {     // petals and leaves fall and drift on the wind
    float ph = fract(seed * 7.31 + t * (0.05 + 0.04 * h1(seed)));
    p.y = aP.y + ex * (1.0 - ph); p.x += sin(t * 0.8 + seed * 30.0) * 0.5 + ph * 2.5; p.z += cos(t * 0.6 + seed * 12.0) * 0.5;
    L = smoothstep(0.0, 0.08, ph) * smoothstep(1.0, 0.9, ph);
  } else if (k == 4) {     // chimney smoke rises, leans with the wind and thins
    float ph = fract(h1(seed) + t * 0.07);
    p.y += ph * 8.0; p.x += ph * ph * 5.0 + sin(t * 0.5 + seed * 20.0) * ph * 0.8; p.z += cos(t * 0.4 + seed * 11.0) * ph * 0.8;
    L = smoothstep(0.0, 0.05, ph) * (1.0 - ph); sz = 1.0 + 2.5 * ph;
  } else if (k == 5) {     // windows and lamps: a fire's flicker
    L = 0.85 + 0.15 * sin(t * 7.0 + seed * 50.0) * sin(t * 3.1 + seed * 20.0); sz = 1.3;
  } else if (k == 6) {     // fireflies wander and blink
    p += vec3(sin(t * 0.3 + seed * 40.0), 0.4 * sin(t * 0.5 + seed * 13.0), cos(t * 0.27 + seed * 27.0)) * 1.6;
    L = pow(max(0.0, sin(t * (0.8 + h1(seed)) + seed * 60.0)), 6.0) + 0.05; sz = 1.3;
  } else if (k == 7) {     // the Wilis: they rise from the ground one after another; veils and skirts float
    float fig = floor(ex), fl = fract(ex);
    float st = fig > 10.5 ? 0.62 : fig * 0.025, rise = smoothstep(st, st + 0.35, uWili);
    p.x += sin(t * 1.6 + p.y * 2.5 + seed * 3.0) * 0.12 * fl * uMotion;
    p.z += cos(t * 1.3 + p.y * 2.0 + fig) * 0.1 * fl * uMotion;
    p.y += 0.07 * sin(t * 0.9 + fig * 1.7) * uMotion - (1.0 - rise) * 1.4;
    L = rise * (0.9 + 0.1 * sin(t * 2.0 + seed));
  } else if (k == 8) {     // water: a slow shimmer, the moon's path where it reflects
    vec3 v = normalize(p - uEye), rf = reflect(v, vec3(0.0, 1.0, 0.0));
    L = (0.6 + 0.4 * sin(t * 1.5 + p.x * 1.3 + p.z * 0.7 + seed * 6.0)) * (1.0 + 9.0 * pow(max(dot(rf, uSun), 0.0), 60.0));
  } else if (k == 9) {     // motes and mist drift
    p += vec3(sin(t * 0.13 + seed * 40.0), 0.3 * sin(t * 0.21 + seed * 13.0), cos(t * 0.11 + seed * 27.0)) * 1.2;
    L = 0.6 + 0.4 * sin(t * 2.0 + seed * 30.0) * uMotion; sz = aC.r < 0.2 ? 3.0 : 1.0;
  }
  // The act forms out of drifting dust, and lifts back into it when the other act takes over.
  float sc = 1.0 - uForm;
  if (sc > 0.001) {
    vec3 dir = normalize(vec3(h1(seed + 1.1) - 0.5, h1(seed + 2.3) * 0.8, h1(seed + 3.7) - 0.5) + 1e-3);
    p += dir * sc * (3.0 + 9.0 * h1(seed + 4.4)) + vec3(0.0, sc * 2.0, 0.0);
  }
  // The curtain lands: the world starts gathered round the walker and spreads out to its places.
  if (uArrive > 0.001) {
    float a = smoothstep(0.0, 1.0, uArrive * 1.5 - h1(seed + 5.5) * 0.5);
    vec3 d = p - uEye, sw = vec3(sin(seed * 7.0), cos(seed * 3.0), sin(seed * 5.0)) * 1.5;
    p = mix(p, uEye + d * 0.22 + sw, a);
    L *= 1.0 + 1.5 * a;
  }
  gl_Position = uVP * vec4(p, 1.0);
  float ps = uSize * sz / max(gl_Position.w, 0.4);
  gl_PointSize = clamp(ps, 1.0, 8.0);
  vC = aC * L * uForm * min(1.0, ps) * exp(-length(p - uEye) * uFogK);   // below a pixel a point dims instead of shrinking
}`;
const PF = `#version 300 es
precision mediump float;
in vec3 vC; out vec4 o;
void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; o = vec4(vC * exp(-r * 2.5), 1.0); }`;
const FS = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const ZF = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(0.0); }`;
// Fog: a short march near the ground, value noise for the banks; light from the sun or moon (stronger looking
// towards it) and a soft ambient. Output: the light it adds, and how much of what is behind still shows.
const FG = `#version 300 es
precision highp float;
uniform vec2 uRes, uTan; uniform vec3 uEye, uFw, uR, uU, uSun, uSunC, uAmb, uGlowP, uGlowC;
uniform float uTime, uSteps, uGround, uDens;
out vec4 o;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float dens(vec3 p) {
  float h = max(p.y - uGround, 0.0);
  float lay = exp(-h / 1.6) + 0.12 * exp(-h / 8.0);
  vec3 q = p * 0.09 + vec3(uTime * 0.03, 0.0, uTime * 0.02);
  float n = vnoise(q) * 0.6 + vnoise(q * 2.7) * 0.4;
  return lay * (0.12 + 1.4 * n * n) * uDens;
}
void main() {
  vec2 ndc = gl_FragCoord.xy / uRes * 2.0 - 1.0;
  vec3 rd = normalize(uFw + uR * ndc.x * uTan.x + uU * ndc.y * uTan.y);
  float mu = max(dot(rd, uSun), 0.0);
  vec3 lc = uAmb + uSunC * (0.1 + 0.7 * pow(mu, 6.0) + 1.2 * pow(mu, 40.0));
  float far = 75.0, dt = far / uSteps, T = 1.0;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));   // interleaved jitter
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    if (float(i) >= uSteps) break;
    vec3 p = uEye + rd * (0.5 + (float(i) + j) * dt);
    float de = dens(p);
    vec3 g = p - uGlowP;
    vec3 c = lc + uGlowC / (1.0 + dot(g, g) * 0.08);
    acc += T * de * c * dt * 0.007; T *= exp(-de * dt * 0.012);
  }
  o = vec4(acc, T);
}`;
// The print: sky, fog and points, rolled off below white, a vignette and a fixed grain, as in the hall.
const CF = `#version 300 es
precision highp float;
uniform sampler2D uPts, uFogT; uniform vec2 uRes, uPtsSize, uFogSize, uTan; uniform float uFd;
uniform vec3 uFw, uR, uU, uSun, uSunC, uHor, uZen, uGnd;
uniform float uDisc, uExp, uGrain, uVig, uFade;
out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, ndc = uv * 2.0 - 1.0;
  vec3 rd = normalize(uFw + uR * ndc.x * uTan.x + uU * ndc.y * uTan.y);
  vec3 sky = mix(uHor, uZen, smoothstep(0.0, 0.55, rd.y));
  sky = mix(sky, uGnd, smoothstep(0.0, -0.1, rd.y));
  float s = max(dot(rd, uSun), 0.0);
  sky += uSunC * (smoothstep(1.0 - 1.0 / uDisc, 1.0 - 0.5 / uDisc, s) * 2.5 + pow(s, 30.0) * 0.35 + pow(s, 5.0) * 0.12);
  vec4 f = texture(uFogT, gl_FragCoord.xy / (uFd * uFogSize));
  vec3 pts = texture(uPts, gl_FragCoord.xy / uPtsSize).rgb;
  vec3 c = sky * f.a + f.rgb + pts * (0.4 + 0.6 * f.a) * 2.6;
  c = 1.0 - exp(-c * uExp);
  c *= 1.0 - uVig * smoothstep(0.4, 1.1, length((uv - 0.5) * vec2(1.0, 0.8)) * 1.6);
  float g = hash(floor(gl_FragCoord.xy)) - 0.5;
  o = vec4(clamp(c * (1.0 + 2.0 * g * uGrain) * uFade, 0.0, 1.0), 1.0);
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
  // Across the act break the camera keeps above the trees for the middle of the flight.
  const lift = i === 6 ? Math.sin(Math.PI * f) * 9 : 0;
  const e = a.eye.map((x, k) => lerp(x, b.eye[k], f) + (k === 1 ? lift : 0));
  const l = a.look.map((x, k) => lerp(x, b.look[k], f));
  e[0] += Math.sin(t * 0.21) * 0.06; e[1] += Math.sin(t * 0.17) * 0.04;
  let d = sub3(l, e);
  const len = Math.hypot(...d), cy = Math.cos(yaw), sy = Math.sin(yaw);
  d = [d[0] * cy + d[2] * sy, d[1] / len + pitch, -d[0] * sy + d[2] * cy];
  d[1] *= len;
  return { e, l: [e[0] + d[0], e[1] + d[1], e[2] + d[2]] };
}

export function createActs(gl, { tier, onStep }) {
  const T = { ...tier };
  const P0 = compile(gl, PV, PF), PZ0 = compile(gl, FS, ZF), PFg0 = compile(gl, FS, FG), PC0 = compile(gl, FS, CF);
  // Geometry is built while the driver compiles.
  const acts = [buildVillage(), buildForest()].map((arr, i) => {
    const { data, n } = pack(arr, 7 + i);
    const va = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[0, 0], [1, 12], [2, 24]].forEach(([loc, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 36, off); });
    gl.bindVertexArray(null);
    if (onStep) onStep(i);
    return { va, n };
  });
  const NMAX = Math.max(acts[0].n, acts[1].n);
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
  let fresh = true, VP = null, cam = null, cw = 0, ch = 0;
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
    cam = cameraAt(st.s, st.yaw, st.pitch, st.calm ? 0 : st.t);
    const fov = 0.9 * (w < h ? 1.25 : 1), aspect = w / h, tn = Math.tan(fov / 2);
    const z = (() => { const d = sub3(cam.e, cam.l), l = Math.hypot(...d); return d.map((x) => x / l); })();
    const xr = (() => { const c = cross3([0, 1, 0], z), l = Math.hypot(...c); return c.map((x) => x / l); })(), yu = cross3(z, xr);
    const V = [xr[0], yu[0], z[0], 0, xr[1], yu[1], z[1], 0, xr[2], yu[2], z[2], 0, -dot3(xr, cam.e), -dot3(yu, cam.e), -dot3(z, cam.e), 1];
    VP = mul(persp(fov, aspect, 0.1, 400), V);
    const fwd = z.map((x) => -x);

    // 1. Points: a short long-exposure while things move, none when calm.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbP); gl.viewport(0, 0, w, h);
    const decay = st.calm || !fmt.hdr || fresh ? 0 : (st.moving ? 0.8 : 0.45);
    fresh = false;
    gl.bindVertexArray(null);
    if (decay > 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA); gl.blendColor(0, 0, 0, decay); gl.useProgram(PZ.p); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const U = PP.U;
    gl.useProgram(PP.p);
    gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uEye, cam.e); gl.uniform3fv(U.uSun, L.sun);
    gl.uniform1f(U.uT, st.t); gl.uniform1f(U.uMotion, st.calm ? 0 : 1); gl.uniform1f(U.uFogK, L.fogK); gl.uniform1f(U.uWili, wili);
    acts.forEach((a, i) => {
      if (form[i] < 0.003) return;
      const n = Math.floor(a.n * T.pts);
      gl.uniform1f(U.uSize, (h / 900) * 20 * Math.sqrt(NMAX / Math.max(n, 1)) * (w < h ? 1.2 : 1));
      gl.uniform1f(U.uForm, form[i]); gl.uniform1f(U.uArrive, st.arrive[i]);
      gl.bindVertexArray(a.va); gl.drawArrays(gl.POINTS, 0, n);
    });
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
    // 2. Fog at a fraction of the size.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbF); gl.viewport(0, 0, fw, fh);
    const F = PFg.U;
    gl.useProgram(PFg.p);
    gl.uniform2f(F.uRes, fw, fh); gl.uniform2f(F.uTan, tn * aspect, tn);
    gl.uniform3fv(F.uEye, cam.e); gl.uniform3fv(F.uFw, fwd); gl.uniform3fv(F.uR, xr); gl.uniform3fv(F.uU, yu);
    gl.uniform3fv(F.uSun, L.sun); gl.uniform3fv(F.uSunC, L.sunC); gl.uniform3fv(F.uAmb, L.amb);
    // One warm glow: the cottage window in Act I; the Wilis' clearing in Act II.
    const gp = p < 0.4 ? at(P(44) - 7, 45, 1.4) : at(W0[0], W0[1], 1.2), gk = p < 0.4 ? 0.35 : 0.5 * wili;
    gl.uniform3fv(F.uGlowP, gp); gl.uniform3fv(F.uGlowC, p < 0.4 ? [1.0 * gk, 0.62 * gk, 0.28 * gk] : [0.6 * gk, 0.72 * gk, 1.0 * gk]);
    gl.uniform1f(F.uTime, st.calm ? 0 : st.t); gl.uniform1f(F.uSteps, T.steps); gl.uniform1f(F.uGround, G(cam.e[0], cam.e[2]) - 0.3); gl.uniform1f(F.uDens, L.dens);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 3. The print.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    const C = PC.U;
    gl.useProgram(PC.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, txP); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, txF);
    gl.uniform1i(C.uPts, 0); gl.uniform1i(C.uFogT, 1);
    gl.uniform2f(C.uRes, w, h); gl.uniform2f(C.uPtsSize, TW, TH); gl.uniform2f(C.uFogSize, Math.ceil(TW / fd), Math.ceil(TH / fd)); gl.uniform1f(C.uFd, fd);
    gl.uniform2f(C.uTan, tn * aspect, tn); gl.uniform3fv(C.uFw, fwd); gl.uniform3fv(C.uR, xr); gl.uniform3fv(C.uU, yu);
    gl.uniform3fv(C.uSun, L.sun); gl.uniform3fv(C.uSunC, L.sunC); gl.uniform3fv(C.uHor, L.hor); gl.uniform3fv(C.uZen, L.zen); gl.uniform3fv(C.uGnd, L.gnd);
    gl.uniform1f(C.uDisc, L.disc); gl.uniform1f(C.uExp, L.exp); gl.uniform1f(C.uGrain, 0.03); gl.uniform1f(C.uVig, w < h ? 0.3 : 0.45); gl.uniform1f(C.uFade, st.fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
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
  return { draw, project, stepDown, retier, get tier() { return `${T.name} ${Math.round(T.pts * 100)}% ${T.steps}`; }, get size() { return [cw, ch]; }, get hdr() { return fmt.hdr; }, get count() { return [acts[0].n, acts[1].n]; } };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
