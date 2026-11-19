// Procedural geometry for the forest cemetery. No assets: everything is built here.
import { add, sub, scale, cross, norm, rotateAxis, rng, fbm, pathX, terrainH, GRAVE, smoothstep } from './math.js';

const TAU = Math.PI * 2;
const f32 = (a) => new Float32Array(a);
const u32 = (a) => new Uint32Array(a);

// ---------- Terrain ----------
export function buildTerrain() {
  const nx = 150, nz = 170, x0 = -75, x1 = 75, z0 = 45, z1 = -125;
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

// ---------- Grass blade and fern ----------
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

export function buildFern() {
  const P = [], T = [], I = [];
  const fronds = 8, steps = 12;
  for (let f = 0; f < fronds; f++) {
    const a = f / fronds * TAU + (f % 2) * 0.3;
    const dir = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)];
    const len = 0.8 + (f % 3) * 0.15;
    const rib = (t) => add(scale(dir, t * len), [0, Math.sin(t * Math.PI * 0.85) * 0.5 * len, 0]);
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps, t1 = (s + 1) / steps, w = 0.16 * Math.sin((1 - t0) * Math.PI * 0.6 + 0.3) * (1 - t0 * 0.6);
      const p0 = rib(t0), p1 = rib(t1);
      for (const sg of [-1, 1]) {
        const tip = add(add(p0, scale(side, sg * w)), add(scale(sub(p1, p0), 0.9), [0, -0.03, 0]));
        const b = P.length / 3;
        P.push(...p0, ...p1, ...tip);
        T.push(t0, t1, t0 + 0.08);
        I.push(b, b + 1, b + 2);
      }
    }
  }
  return { pos: f32(P), t: f32(T), idx: u32(I) };
}

// The meadow grows in clumps of varied height, width, lean and tone, with a few seed heads and flowers.
// Async: it yields to the browser every few hundred clumps so the page never stalls.
export async function scatterMeadow(count, seed, tick) {
  const r = rng(seed), A = new Float32Array(count * 4), B = new Float32Array(count * 4);
  let n = 0, guard = 0, clumps = 0;
  while (n < count && guard++ < count * 4) {
    const z = 16 - r() * 100, px = pathX(z), x = px + (r() < 0.5 ? -1 : 1) * (0.7 + Math.pow(r(), 1.6) * 22);
    const dens = fbm(x * 0.12, z * 0.12, 3);
    if (dens < r() * 0.7) continue;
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

export function scatterFerns(count, seed) {
  const r = rng(seed), A = [], B = [];
  for (let i = 0; i < count; i++) {
    const z = 14 - r() * 95, px = pathX(z), side = r() < 0.5 ? -1 : 1, x = px + side * (1.6 + r() * 20);
    A.push(x, terrainH(x, z) - 0.03, z, r() * TAU);
    B.push(0.45 + r() * 0.5, 0);
  }
  return { a: f32(A), b: f32(B), n: count };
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
    const z = 30 - r() * 150, px = pathX(z), side = r() < 0.5 ? -1 : 1;
    const x = px + side * (4.5 + Math.pow(r(), 1.3) * 45);
    if (Math.hypot(x - GRAVE.x, z - GRAVE.z) < 7) continue;
    place(x, z);
  }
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
