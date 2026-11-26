// The story as a spine of stars (comment 91): the 1841 plot runs left to right as a river of star dust, one step of
// the story every SX units. Where a later version turns the story at a step (js/spine.js), a rib of dust leaves the
// spine toward the side of that kind of change, and the further the version is in time from 1841, the longer its rib.
// A version's own path is the curve that follows the spine where it keeps the 1841 story and runs out to its ribs'
// tips where it turns; dev() gives that curve, and the same curve, subtracted, makes the version the straight spine.
// Geometry here, drawing in js/lily-gl.js; project() is the shader's camera, so the page's labels sit on the stars.

export const SX = 3;                        // distance between two steps of the story
export const X0 = -3.4, TAIL = 2.6;         // the spine starts before step 0 and runs on past the last step
export const KIND_ANGLE = { world: Math.PI / 2, people: 0, death: -Math.PI / 2, end: Math.PI };
const SPREAD = 0.36, Y0 = 1841, Y1 = 2027;
export const xOf = (k) => k * SX;

// Every turn as { i version, k step, kind, a angle round the spine, L length, o origin x, tip [x, y, z] }.
export function turnsOf(LIST, BEATS, TURNS, yearOf) {
  const idx = new Map(LIST.map((v, i) => [v.id, i])), out = [];
  BEATS.forEach((b, k) => {
    const by = {};
    TURNS.filter((t) => t.beat === b.key).forEach((t) => { (by[t.kind] = by[t.kind] || []).push(t); });
    Object.entries(by).forEach(([kind, ts]) => ts.forEach((t, j) => {
      const i = idx.get(t.v), a = KIND_ANGLE[kind] + (j - (ts.length - 1) / 2) * SPREAD;
      const L = 0.85 + 2.3 * Math.max(0, Math.min(1, (yearOf(LIST[i]) - Y0) / (Y1 - Y0)));
      out.push({ i, k, kind, a, L, o: xOf(k) + 0.55 + 0.1 * j, tip: [xOf(k), Math.cos(a) * L, Math.sin(a) * L] });
    }));
  });
  return out;
}

// One version's deviation from the spine at every step: [y, z] at its rib's tip, or [0, 0] where it keeps 1841.
export function devOf(i, turns, steps) {
  const d = Array.from({ length: steps }, () => [0, 0]);
  if (i > 0) turns.forEach((t) => { if (t.i === i) d[t.k] = [t.tip[1], t.tip[2]]; });
  return d;
}
// The version's path at x: a smooth bell round each step, so it leaves the spine only near the steps it changes.
export function dev(x, d) {
  let y = 0, z = 0;
  for (let k = 0; k < d.length; k++) {
    const u = (x - xOf(k)) / (SX * 0.48);
    if (u > -1 && u < 1) { const w = 0.5 + 0.5 * Math.cos(Math.PI * u); y += d[k][0] * w; z += d[k][1] * w; }
  }
  return [y, z];
}

// Points: x, y, z, type, a, b, c, turn. Types: 0 spine dust, 1 rib dust (at full reach; a = place along the rib),
// 2 a rib's tip star, 3 sparks thrown from a tip, 4 a step's vertebra, 5 the path of the version in focus.
export function fishPoints(turns, steps, lite) {
  const out = [], put = (x, y, z, ty, a, b, c, j) => out.push(x, y, z, ty, a, b, c, j);
  let s = 11;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const g = () => { const u = Math.max(1e-6, r()); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * r()); };
  const end = xOf(steps - 1) + TAIL, dens = lite ? 0.6 : 1;
  // The 1841 river: a dense core, a wide haze, a few bright stars.
  for (let n = 0; n < (end - X0) * 190 * dens; n++) { const x = X0 + r() * (end - X0); put(x, g() * 0.035, g() * 0.035, 0, r(), 0, 0, -1); }
  for (let n = 0; n < (end - X0) * 70 * dens; n++) { const x = X0 + r() * (end - X0); put(x, g() * 0.16, g() * 0.16, 0, r(), 1, 0, -1); }
  for (let n = 0; n < (end - X0) * 6; n++) { const x = X0 + r() * (end - X0); put(x, g() * 0.05, g() * 0.05, 0, r(), 2, 0, -1); }
  // Ribs: a curve from the spine out to the tip, bowing outward, dust scattering wider toward the tip.
  turns.forEach((t, j) => {
    const O = [t.o, 0, 0], T = t.tip, n = [0, Math.cos(t.a), Math.sin(t.a)];
    const C = [(O[0] + T[0]) / 2 + 0.25, (O[1] + T[1]) / 2 + n[1] * 0.28 * t.L, (O[2] + T[2]) / 2 + n[2] * 0.28 * t.L];
    const count = Math.round(t.L * 240 * dens);
    for (let q = 0; q < count; q++) {
      const u = Math.pow(r(), 0.8);
      if (r() > 1 - 0.5 * u) continue;                            // thinner toward the tip
      const v = 1 - u, sc = 0.012 + 0.11 * Math.pow(u, 1.6);
      put(v * v * O[0] + 2 * v * u * C[0] + u * u * T[0] + g() * sc, v * v * O[1] + 2 * v * u * C[1] + u * u * T[1] + g() * sc,
        v * v * O[2] + 2 * v * u * C[2] + u * u * T[2] + g() * sc, 1, u, r(), 0, j);
    }
    put(T[0], T[1], T[2], 2, 1, 0, 0, j);
    for (let q = 0; q < (lite ? 10 : 18); q++) put(T[0], T[1], T[2], 3, r(), r(), r(), j);
  });
  for (let k = 0; k < steps; k++) for (let q = 0; q < 48; q++) { const f = (q / 48) * 6.2832; put(xOf(k), Math.cos(f) * 0.17, Math.sin(f) * 0.17, 4, q / 48, 0, 0, -1); }
  for (let n = 0; n < (end - X0) * 220 * dens; n++) put(X0 + r() * (end - X0), 0, 0, 5, r(), g(), g(), -1);
  return new Float32Array(out);
}

// cam: { x, roll, yaw, pitch, d (distance), f (focal, css px), cx, cy (screen centre), shift (extra screen y) },
// dv: the deviation of the version in focus, m: how far it has become the spine (0..1).
export function project(P, cam, dv, m) {
  let [x, y, z] = P;
  if (m > 0) { const [a, b] = dev(x, dv); y -= a * m; z -= b * m; }
  x -= cam.x;
  const cr = Math.cos(cam.roll), sr = Math.sin(cam.roll);
  [y, z] = [cr * y - sr * z, sr * y + cr * z];
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  [x, z] = [cy * x + sy * z, -sy * x + cy * z];
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  [y, z] = [cp * y - sp * z, sp * y + cp * z];
  const depth = cam.d + z;
  return [cam.cx + (x * cam.f) / depth, cam.cy - (y * cam.f) / depth + cam.shift, depth];
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
