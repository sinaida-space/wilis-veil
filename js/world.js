// Procedural geometry for the forest cemetery. No assets: everything is built here.
import { add, sub, scale, cross, norm, rotateAxis, rng, fbm, pathX, terrainH, GRAVE, smoothstep } from './math.js';

const TAU = Math.PI * 2;
const f32 = (a) => new Float32Array(a);
const u32 = (a) => new Uint32Array(a);

// ---------- Terrain ----------
export function buildTerrain() {
  const nx = 150, nz = 217, x0 = -75, x1 = 75, z0 = 92, z1 = -125;
  const P = [], N = [], I = [];
  const e = 0.5;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz;
    P.push(x, terrainH(x, z), z);
    const n = norm([terrainH(x - e, z) - terrainH(x + e, z), 2 * e, terrainH(x, z - e) - terrainH(x, z + e)]);
    N.push(...n);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    I.push(a, c, b, b, c, d);
  }
  return { pos: f32(P), nor: f32(N), idx: u32(I) };
}

// ---------- Grass ----------
// A blade: a strip of six rows; the shader bends it along a quadratic curve and tapers it.
// Two crossed diamonds at the tip become a seed plume or a flower, or collapse to nothing.
export function buildBlade() {
  const P = [], I = [], rows = 6;
  for (let r = 0; r <= rows; r++) { const t = r / rows; P.push(-0.5, t, 0, 0.5, t, 0); }
  for (let r = 0; r < rows; r++) { const a = r * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  for (const z of [1, 2]) {
    const b = P.length / 3;
    P.push(0, 0, z, -0.5, 0.5, z, 0.5, 0.5, z, 0, 1, z);
    I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  return { pos: f32(P), idx: u32(I) };
}

// The meadow grows in clumps of varied height, width, lean and tone, with a few seed heads and flowers.
// Async: it yields to the browser every few hundred clumps so the page never stalls.
export async function scatterMeadow(count, seed, tick) {
  const r = rng(seed), A = new Float32Array(count * 4), B = new Float32Array(count * 4);
  let n = 0, guard = 0, clumps = 0;
  while (n < count && guard++ < count * 4) {
    const z = 74 - r() * 158, px = pathX(z), x = px + (r() < 0.5 ? -1 : 1) * (0.7 + Math.pow(r(), 1.6) * 22);
    const dens = fbm(x * 0.12, z * 0.12, 3);
    if (dens < r() * 0.7) continue;
    if (CLEAR.some(([cx, cz, cr]) => (x - cx) ** 2 + (z - cz) ** 2 < cr * cr)) continue;   // no grass inside the houses
    const blades = 5 + Math.floor(r() * 16 * dens), rad = 0.1 + r() * 0.22;
    const hBase = 0.22 + dens * 0.5 + r() * 0.18, cy = terrainH(x, z);
    for (let j = 0; j < blades && n < count; j++) {
      const a = r() * TAU, d = Math.sqrt(r()) * rad, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d;
      if (Math.abs(bx - pathX(bz)) < 0.75 && r() > 0.05) continue;
      const edge = d / rad, kr = r();
      const kind = kr < 0.025 ? 1 : kr < 0.04 ? 2 : 0;
      const h = hBase * (0.55 + r() * 0.6) * (1 - 0.35 * edge) * (kind === 1 ? 1.55 : kind === 2 ? 1.2 : 1);
      const face = Math.atan2(Math.cos(a), Math.sin(a)) + (r() - 0.5) * 0.9;   // outer blades lean outward
      A.set([bx, cy - 0.03, bz, face], n * 4);
      B.set([h, (0.011 + r() * 0.013) * (kind ? 0.6 : 1), 0.12 + edge * 0.4 + r() * 0.15, kind + Math.min(r(), 0.999)], n * 4);
      n++;
    }
    if (++clumps % 500 === 0 && tick) await tick(n / count);
  }
  return { a: A, b: B, n };
}

// ---------- Bare trees: recursive branching into tubes ----------
export function buildTree(seed) {
  const r = rng(seed), P = [], N = [], T = [], I = [];
  const sides = 5;
  function tube(a, b, r0, r1) {
    const d = norm(sub(b, a));
    const u = norm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = cross(d, u);
    const base = P.length / 3;
    for (const [c, rad] of [[a, r0], [b, r1]]) for (let s = 0; s < sides; s++) {
      const ang = s / sides * TAU, n = add(scale(u, Math.cos(ang)), scale(w, Math.sin(ang)));
      P.push(...add(c, scale(n, rad)));
      N.push(...n);
      T.push(Math.max(c[1], 0) / 10);
    }
    for (let s = 0; s < sides; s++) {
      const a0 = base + s, a1 = base + (s + 1) % sides;
      I.push(a0, a0 + sides, a1, a1, a0 + sides, a1 + sides);
    }
  }
  function branch(p, d, len, rad, depth) {
    const segs = depth > 2 ? 3 : 2;
    let q = p, dd = d;
    for (let i = 0; i < segs; i++) {
      const nd = norm(add(dd, [(r() - 0.5) * 0.55, (r() - 0.5) * 0.3 + (depth < 2 ? -0.08 : 0.04), (r() - 0.5) * 0.55]));
      const np = add(q, scale(nd, len / segs));
      tube(q, np, rad * (1 - i / segs * 0.4), rad * (1 - (i + 1) / segs * 0.4));
      q = np; dd = nd;
    }
    if (depth === 0) return;
    const kids = 2 + (r() < (depth > 3 ? 0.35 : 0.5) ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const axis = norm(cross(dd, [r() - 0.5, r() - 0.5, r() - 0.5]));
      let cd = rotateAxis(dd, axis, 0.35 + r() * 0.55);
      cd = norm(add(cd, [0, 0.12, 0]));
      branch(q, cd, len * (0.6 + r() * 0.2), rad * 0.6, depth - 1);
    }
  }
  const lean = [(r() - 0.5) * 0.25, 1, (r() - 0.5) * 0.25];
  branch([0, -0.3, 0], norm(lean), 3.2 + r() * 1.6, 0.2 + r() * 0.1, 5);
  return { pos: f32(P), nor: f32(N), t: f32(T), idx: u32(I) };
}

export function scatterTrees(variants, seed) {
  const r = rng(seed), out = Array.from({ length: variants }, () => ({ a: [], s: [] }));
  const place = (x, z) => {
    const v = out[Math.floor(r() * variants)];
    v.a.push(x, terrainH(x, z), z, r() * TAU);
    v.s.push(0.8 + r() * 0.6);
  };
  for (let i = 0; i < 95; i++) {
    const z = 10 - r() * 132, px = pathX(z), side = r() < 0.5 ? -1 : 1;
    const x = px + side * (4.5 + Math.pow(r(), 1.3) * 45);
    if (Math.hypot(x - GRAVE.x, z - GRAVE.z) < 7) continue;
    place(x, z);
  }
  // The forest edge: a dense dark wall where the road enters, in view from the whole village.
  for (let i = 0; i < 30; i++) {
    const z = 1 + r() * 11, side = r() < 0.5 ? -1 : 1;
    place(pathX(z) + side * (3.2 + Math.pow(r(), 1.2) * 42), z);
  }
  // A few lone trees in the village.
  for (const [z, dx] of [[56, 9], [38, -5.5], [20, 6], [68, -17], [30, 24]]) place(pathX(z) + dx, z);
  // A ring framing Giselle's grave.
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.15 + i / 8 * 0.7) + Math.PI, d = 8 + r() * 5;
    place(GRAVE.x + Math.cos(a) * d * 1.3, GRAVE.z + Math.sin(a) * d);
  }
  return out.map((v) => ({ a: f32(v.a), s: f32(v.s), n: v.s.length }));
}

// ---------- Graves ----------
function boxInto(m, c, s) {
  const [cx, cy, cz] = c, [sx, sy, sz] = s.map((v) => v / 2);
  const faces = [
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
    [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
  ];
  for (const [n, u, v] of faces) {
    const b = m.P.length / 3;
    for (const [a, bb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      m.P.push(cx + (n[0] + u[0] * a + v[0] * bb) * sx, cy + (n[1] + u[1] * a + v[1] * bb) * sy, cz + (n[2] + u[2] * a + v[2] * bb) * sz);
      m.N.push(...n);
    }
    m.I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
}
const done = (m) => ({ pos: f32(m.P), nor: f32(m.N), idx: u32(m.I) });

export function buildCross() {
  const m = { P: [], N: [], I: [] };
  boxInto(m, [0, 0.55, 0], [0.11, 1.15, 0.09]);
  boxInto(m, [0, 0.82, 0], [0.56, 0.1, 0.09]);
  boxInto(m, [0, 0.06, 0], [0.3, 0.14, 0.22]);
  return done(m);
}

export function buildHeadstone() {
  const m = { P: [], N: [], I: [] };
  const w = 0.28, h = 0.55, t = 0.07, outline = [];
  outline.push([w, 0], [w, h]);
  for (let i = 1; i < 12; i++) { const a = i / 12 * Math.PI; outline.push([Math.cos(a) * w, h + Math.sin(a) * w * 0.9]); }
  outline.push([-w, h], [-w, 0]);
  for (const sz of [1, -1]) {
    const c = m.P.length / 3;
    m.P.push(0, h * 0.6, sz * t); m.N.push(0, 0, sz);
    for (const [x, y] of outline) { m.P.push(x, y, sz * t); m.N.push(0, 0, sz); }
    for (let i = 0; i < outline.length; i++) {
      const a = c + 1 + i, b = c + 1 + (i + 1) % outline.length;
      if (sz > 0) m.I.push(c, a, b); else m.I.push(c, b, a);
    }
  }
  for (let i = 0; i < outline.length; i++) {
    const [x0, y0] = outline[i], [x1, y1] = outline[(i + 1) % outline.length];
    const n = norm([y1 - y0, -(x1 - x0), 0]);
    const b = m.P.length / 3;
    m.P.push(x0, y0, t, x1, y1, t, x1, y1, -t, x0, y0, -t);
    for (let k = 0; k < 4; k++) m.N.push(...n);
    m.I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  return done(m);
}

// Giselle: a tall white cross on a plinth with a ledger stone before it.
export function buildGiselle() {
  const m = { P: [], N: [], I: [] };
  boxInto(m, [0, 0.2, 0], [0.9, 0.4, 0.55]);
  boxInto(m, [0, 0.48, 0], [0.6, 0.16, 0.4]);
  boxInto(m, [0, 1.45, 0], [0.16, 1.9, 0.13]);
  boxInto(m, [0, 1.85, 0], [0.9, 0.15, 0.13]);
  boxInto(m, [0, 0.08, 1.3], [0.95, 0.16, 1.9]);
  return done(m);
}

export function scatterGraves(seed) {
  const r = rng(seed), cross = [], stone = [];
  for (let i = 0; i < 58; i++) {
    const z = -8 - r() * 70, px = pathX(z), side = r() < 0.5 ? -1 : 1;
    const x = px + side * (2.4 + Math.pow(r(), 1.4) * 15);
    if (Math.hypot(x - GRAVE.x, z - GRAVE.z) < 3.5) continue;
    const list = r() < 0.45 ? cross : stone;
    list.push([x, terrainH(x, z) - 0.06, z, (r() - 0.5) * 0.8 + (r() < 0.2 ? Math.PI : 0)], [0.85 + r() * 0.4, (r() - 0.5) * 0.22, (r() - 0.5) * 0.2, 0]);
  }
  const pack = (l) => ({ a: f32(l.filter((_, i) => i % 2 === 0).flat()), b: f32(l.filter((_, i) => i % 2 === 1).flat()), n: l.length / 2 });
  const g = { a: f32([GRAVE.x, terrainH(GRAVE.x, GRAVE.z) - 0.1, GRAVE.z, 0.15]), b: f32([1, 0, 0, 1]), n: 1 };
  return { cross: pack(cross), stone: pack(stone), giselle: g };
}

// ---------- Act I: the village ----------
// After the Romantic Rhineland set: two cottages facing each other across the road
// (Giselle's and Loys's), a few houses, a bench, vines on the slope, a castle on its knoll.
const at = (z, off) => [pathX(z) + off, z];
const PLAN = {
  giselle: [[...at(46, -7.5), Math.PI / 2, 1, 0.35]],
  loys: [[...at(44, 8), -Math.PI / 2, 1, 0.3]],
  houses: [[...at(70, -10), Math.PI / 2 + 0.15, 1.1, 0.3], [...at(76, 11), -Math.PI / 2, 1.2, 0.3], [...at(54, 12), -Math.PI / 2 + 0.1, 1, 0.3], [...at(32, 10), -Math.PI / 2 - 0.1, 0.95, 0.3],
    [...at(26, -12), Math.PI / 2, 1.05, 0.3], [...at(86, 3), Math.PI, 1.15, 0.3]],
  bench: [[...at(49.5, -3.4), Math.PI / 2, 1, 0]],
  castle: [[-42, 22, 0.5, 1, 0.2]],
  vines: [],
};
for (let row = 0; row < 7; row++) for (let k = 0; k < 14; k++) {
  const z = 18 + k * 1.6 + (row % 2) * 0.5;
  PLAN.vines.push([pathX(z) + 14 + row * 2.3, z, (k * 1.7 + row) % 6.28, 0.85 + ((k * 7 + row * 3) % 5) * 0.06, 0]);
}
// Places where the meadow does not grow: inside the buildings.
export const CLEAR = [...PLAN.giselle, ...PLAN.loys, ...PLAN.houses].map(([x, z]) => [x, z, 5.5]).concat([[-42, 22, 12]]);
// Finds: small detours off the road that will hold content later (anchors only for now).
export const FINDS = [at(47, -4.5), at(43, 5), at(28, 9), at(14, -6), at(-6, 4.5), at(-30, -5), at(-50, 5)];

export function scatterVillage() {
  const inst = (list) => ({
    a: f32(list.flatMap((p) => [p[0], terrainH(p[0], p[1]) - 0.25, p[1], p[2]])),
    b: f32(list.flatMap((p) => [p[3], 0, 0, p[4]])), n: list.length,
  });
  return Object.fromEntries(Object.entries(PLAN).map(([k, v]) => [k, inst(v)]));
}

// A gable roof centred on (cx, cz), its ridge along z, with eaves overhanging by `over`.
function roofInto(m, cx, cz, w, d, y0, rh, over) {
  const hw = w / 2 + over, hd = d / 2 + over;
  for (const s of [-1, 1]) {
    const n = norm([s * rh, hw, 0]), b = m.P.length / 3;
    m.P.push(cx + s * hw, y0, cz - hd, cx + s * hw, y0, cz + hd, cx, y0 + rh, cz + hd, cx, y0 + rh, cz - hd);
    for (let k = 0; k < 4; k++) m.N.push(...n);
    m.I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  for (const s of [-1, 1]) {
    const b = m.P.length / 3, z = cz + s * d / 2;
    m.P.push(cx - w / 2, y0, z, cx + w / 2, y0, z, cx, y0 + rh * (w / 2) / hw, z);
    for (let k = 0; k < 3; k++) m.N.push(0, 0, s);
    m.I.push(b, b + 1, b + 2);
  }
}
function sphereInto(m, c, r, sy) {
  const b = m.P.length / 3, nu = 8, nv = 6;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const th = j / nv * Math.PI, ph = i / nu * TAU, n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
    m.P.push(c[0] + n[0] * r, c[1] + n[1] * r * sy, c[2] + n[2] * r); m.N.push(...n);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = b + j * (nu + 1) + i, c2 = a + nu + 1;
    m.I.push(a, c2, a + 1, a + 1, c2, c2 + 1);
  }
}

// A cottage with its gable to the road (+z): walls, a steep roof, a door, two windows, a chimney.
export function buildCottage(w, d, h, rh, over) {
  const m = { P: [], N: [], I: [] };
  boxInto(m, [0, h / 2, 0], [w, h, d]);
  roofInto(m, 0, 0, w, d, h, rh, over);
  boxInto(m, [0, 0.95, d / 2 + 0.04], [0.9, 1.9, 0.08]);
  for (const s of [-1, 1]) boxInto(m, [s * w * 0.3, 1.5, d / 2 + 0.03], [0.6, 0.65, 0.06]);
  boxInto(m, [w * 0.22, h + rh * 0.7, -d * 0.2], [0.42, rh * 1.1, 0.42]);
  return done(m);
}
export function buildBench() {
  const m = { P: [], N: [], I: [] };
  boxInto(m, [0, 0.45, 0], [1.6, 0.07, 0.4]);
  for (const s of [-1, 1]) boxInto(m, [s * 0.65, 0.22, 0], [0.08, 0.44, 0.36]);
  boxInto(m, [0, 0.78, -0.17], [1.6, 0.3, 0.05]);
  return done(m);
}
// A vine stock: a stake and two leafy clumps.
export function buildVine() {
  const m = { P: [], N: [], I: [] };
  boxInto(m, [0, 0.65, 0], [0.06, 1.3, 0.06]);
  sphereInto(m, [0.05, 0.95, 0], 0.36, 0.8);
  sphereInto(m, [-0.2, 0.7, 0.12], 0.27, 0.8);
  return done(m);
}
// The castle on the horizon: a keep, two towers with roofs, a crenellated wall.
export function buildCastle() {
  const m = { P: [], N: [], I: [] };
  boxInto(m, [0, 4, 0], [7, 8, 6]);
  roofInto(m, 0, 0, 7, 6, 8, 2.5, 0.3);
  for (const s of [-1, 1]) { boxInto(m, [s * 5.5, 5.5, 1], [3, 11, 3]); roofInto(m, s * 5.5, 1, 3, 3, 11, 3.2, 0.3); }
  boxInto(m, [0, 2.5, 4.6], [14, 5, 0.8]);
  for (let i = -6; i <= 6; i += 2) boxInto(m, [i, 5.4, 4.6], [0.8, 0.8, 0.8]);
  return done(m);
}

// Where the Wilis gather: near the path at each station and around the grave.
export function wiliAnchors(seed) {
  const r = rng(seed);
  const spots = [[3, 3, 2.0], [-21, 4, 3.0], [-41, 4, 3.0], [-62, 4, 2.6]];
  const list = [];
  for (const [z, n, spread] of spots) for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    const az = z - r() * 6, ax = pathX(az) + side * (2.4 + r() * spread);
    list.push({ ax: z === -62 ? GRAVE.x + (r() - 0.5) * 6 : ax, az: z === -62 ? GRAVE.z + (r() - 0.5) * 4 : az, rad: 0.5 + r() * 1.1, sp: (0.12 + r() * 0.2) * (r() < 0.5 ? -1 : 1), ph: r(), sc: 0.95 + r() * 0.1, br: 0.85 + r() * 0.35 });
  }
  return list;
}
