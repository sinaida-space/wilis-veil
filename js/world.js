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
export function buildBlade() {
  const P = [], T = [], I = [];
  const rows = 4;
  for (let k = 0; k < 3; k++) {
    const o = P.length / 3;
    for (let r = 0; r < rows; r++) { const t = r / rows; P.push(-0.5, t, k, 0.5, t, k); T.push(t, t); }
    P.push(0, 1, k); T.push(1);
    for (let r = 0; r < rows - 1; r++) { const a = o + r * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const a = o + (rows - 1) * 2; I.push(a, a + 1, o + rows * 2);
  }
  return { pos: f32(P), t: f32(T), idx: u32(I) };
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

export function scatterGrass(count, seed) {
  const r = rng(seed), A = [], B = [];
  let n = 0, guard = 0;
  while (n < count && guard++ < count * 20) {
    const z = 16 - r() * 100, px = pathX(z), x = px + (r() < 0.5 ? -1 : 1) * Math.pow(r(), 1.7) * 22;
    const d = Math.abs(x - px);
    if (d < 1.0 && r() > 0.08) continue;
    const clump = fbm(x * 0.12, z * 0.12, 3);
    if (clump < r() * 0.75) continue;
    A.push(x, terrainH(x, z) - 0.02, z, r() * TAU);
    B.push(0.18 + r() * 0.35 + clump * 0.35, r() * 0.6);
    n++;
  }
  return { a: f32(A), b: f32(B), n };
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

// ---------- A Wili: tulle skirt layers, bodice, head, arms, veil, legs ----------
export function buildWili() {
  const P = [], A = [], I = [];
  const grid = (nu, nv, closed, fn) => {
    const b = P.length / 3, cols = closed ? nu : nu + 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) {
      const [p, a] = fn(i / nu, j / nv);
      P.push(...p); A.push(...a);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const i1 = closed ? (i + 1) % nu : i + 1;
      const a = b + j * cols + i, bb = b + j * cols + i1, c = b + (j + 1) * cols + i, d = b + (j + 1) * cols + i1;
      I.push(a, c, bb, bb, c, d);
    }
  };
  // Three layers of tulle: a Romantic bell from the waist to mid-calf.
  for (let k = 0; k < 3; k++) {
    const hemR = 0.5 - k * 0.07, len = 0.66 - k * 0.07;
    grid(64, 16, true, (u, v) => {
      const ang = u * TAU;
      const bell = Math.pow(Math.sin(v * Math.PI * 0.5), 0.75);
      const pleat = 1 + 0.07 * v * Math.sin(ang * 13 + k * 1.7) + 0.04 * v * Math.sin(ang * 5 + k);
      const rad = (0.08 + (hemR - 0.08) * bell) * pleat;
      return [[Math.sin(ang) * rad, 1.02 - v * len, Math.cos(ang) * rad], [0, u, v, k]];
    });
  }
  // Bodice, neck and head as one lathe with an oval torso section.
  const prof = [[0.98, 0.075], [1.06, 0.072], [1.18, 0.088], [1.3, 0.105], [1.4, 0.118], [1.45, 0.085], [1.49, 0.032], [1.53, 0.034], [1.56, 0.062], [1.61, 0.08], [1.66, 0.078], [1.71, 0.055], [1.74, 0.02]];
  grid(28, prof.length - 1, true, (u, v) => {
    const f = v * (prof.length - 1), i = Math.min(Math.floor(f), prof.length - 2), t = f - i;
    const y = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t, rr = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * t;
    const ang = u * TAU, torso = smoothstep(1.5, 1.45, y);
    const sx = 1 + 0.35 * torso, sz = 1 - 0.2 * torso;
    return [[Math.sin(ang) * rr * sx, y, Math.cos(ang) * rr * sz + (y > 1.52 ? 0.015 : 0)], [1, u, v, 0]];
  });
  // Hair bun at the nape and a small wreath of flowers around the crown.
  grid(10, 8, true, (u, v) => {
    const a = u * TAU, b = v * Math.PI, rr = 0.042;
    return [[Math.sin(a) * Math.sin(b) * rr, 1.66 + Math.cos(b) * rr * 0.9, -0.07 + Math.cos(a) * Math.sin(b) * rr], [1, u, v, 0]];
  });
  grid(40, 6, true, (u, v) => {
    const a = u * TAU, b = v * TAU, R = 0.088, rr = 0.011 * (1 + 0.6 * Math.max(0, Math.sin(a * 11)));
    const c = R + Math.cos(b) * rr;
    return [[Math.sin(a) * c, 1.675 + Math.sin(b) * rr + 0.012 * Math.cos(a), 0.012 + Math.cos(a) * c], [1, u, v, 0]];
  });
  // Arms: shape comes from the vertex shader (side, along, ring angle).
  for (const side of [-1, 1]) grid(6, 16, true, (u, v) => [[0, 0, 0], [2, side, v, u * TAU]]);
  // Veil from the crown.
  grid(10, 18, false, (u, v) => [[0, 0, 0], [3, u, v, 0]]);
  // Legs en pointe, visible below the hem.
  for (const side of [-1, 1]) grid(6, 8, true, (u, v) => {
    const ang = u * TAU, y = 0.95 - v * 0.93, x = side * (0.06 - v * 0.035), rr = 0.05 - v * 0.035;
    return [[x + Math.sin(ang) * rr, y, Math.cos(ang) * rr], [4, u, v, side]];
  });
  return { pos: f32(P), a: f32(A), idx: u32(I) };
}

// Where the Wilis gather: near the path at each station and around the grave.
export function wiliAnchors(seed) {
  const r = rng(seed);
  const spots = [[-2, 3, 2.5], [-21, 4, 3.0], [-41, 4, 3.0], [-62, 4, 2.6]];
  const list = [];
  for (const [z, n, spread] of spots) for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    const az = z - r() * 6, ax = pathX(az) + side * (2.4 + r() * spread);
    list.push({ ax: z === -62 ? GRAVE.x + (r() - 0.5) * 6 : ax, az: z === -62 ? GRAVE.z + (r() - 0.5) * 4 : az, rad: 0.5 + r() * 1.1, sp: (0.12 + r() * 0.2) * (r() < 0.5 ? -1 : 1), ph: r(), sc: 0.95 + r() * 0.1, br: 0.85 + r() * 0.35 });
  }
  return list;
}
