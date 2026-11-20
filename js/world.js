// Procedural geometry for the forest cemetery. No assets: everything is built here.
import { add, sub, scale, cross, norm, rotateAxis, rng, fbm, pathX, terrainH, GRAVE } from './math.js';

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

// ---------- Act I: the village as an engraved vignette ----------
// After Ciceri's 1841 Rhine hillside, composed like a plate in a book: Giselle's thatched cottage half
// buried in vines with its bench, Loys's hut opposite, vine terraces in rhythmic rows, a raised road
// on the right, linden trees framing the stations, a castle with pepper-pot turrets on a far rock,
// and ranges of hills all round. Every part is solid geometry with a tone (its paper value, 0 = ink,
// 1 = bare paper); the composite pass engraves it with hatching that follows the surface.
const at = (z, off) => [pathX(z) + off, z];
// Places where the meadow does not grow: the cottages' feet and the cart.
export const CLEAR = [[...at(44, -8.2), 3.6], [...at(42, 8.4), 3.0], [...at(21, -6), 2.2]];
// Finds: small detours off the road that will hold content later (anchors only for now).
export const FINDS = [at(47, -4.5), at(43, 5), at(28, 9), at(14, -6), at(-6, 4.5), at(-30, -5), at(-50, 5)];

function mesh() { return { P: [], N: [], C: [], I: [] }; }
// A local frame: origin o, turned by yaw about the vertical (0 = front faces +z, toward the village entrance).
const frame = (o, yaw) => {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { p: ([x, y, z]) => [o[0] + x * c + z * s, o[1] + y, o[2] - x * s + z * c], n: ([x, y, z]) => [x * c + z * s, y, -x * s + z * c] };
};
function face(m, pts, n, tone) {
  const b = m.P.length / 3;
  for (const p of pts) { m.P.push(...p); m.N.push(...n); m.C.push(tone); }
  for (let i = 1; i < pts.length - 1; i++) m.I.push(b, b + i, b + i + 1);
}
function box(m, F, c, s, tone) {
  const [cx, cy, cz] = c, [hx, hy, hz] = [s[0] / 2, s[1] / 2, s[2] / 2];
  const v = (x, y, z) => F.p([cx + x * hx, cy + y * hy, cz + z * hz]);
  face(m, [v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1)], F.n([1, 0, 0]), tone);
  face(m, [v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1)], F.n([-1, 0, 0]), tone);
  face(m, [v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1)], F.n([0, 1, 0]), tone);
  face(m, [v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)], F.n([0, 0, 1]), tone);
  face(m, [v(1, -1, -1), v(-1, -1, -1), v(-1, 1, -1), v(1, 1, -1)], F.n([0, 0, -1]), tone);
}
// A pitched roof: ridge along local x at height h above y0, eaves overhanging the walls.
function roof(m, F, y0, w, d, h, tone) {
  const p = (x, y, z) => F.p([x, y0 + y, z]);
  const sl = norm([0, d / 2, h]);
  face(m, [p(-w / 2, 0, d / 2), p(w / 2, 0, d / 2), p(w / 2, h, 0), p(-w / 2, h, 0)], F.n(sl), tone);
  face(m, [p(w / 2, 0, -d / 2), p(-w / 2, 0, -d / 2), p(-w / 2, h, 0), p(w / 2, h, 0)], F.n([0, sl[1], -sl[2]]), tone);
  face(m, [p(w / 2 - 0.3, 0, d / 2), p(w / 2 - 0.3, 0, -d / 2), p(w / 2 - 0.3, h, 0)], F.n([1, 0, 0]), tone * 0.8);
  face(m, [p(-w / 2 + 0.3, 0, -d / 2), p(-w / 2 + 0.3, 0, d / 2), p(-w / 2 + 0.3, h, 0)], F.n([-1, 0, 0]), tone * 0.8);
  face(m, [p(-w / 2, -0.25, d / 2 + 0.05), p(w / 2, -0.25, d / 2 + 0.05), p(w / 2, 0.02, d / 2), p(-w / 2, 0.02, d / 2)], F.n([0, 0, 1]), tone * 0.5);   // thick thatch eave
}
// A tube along an axis: radius r0 at a, r1 at b (r1 = 0 makes a cone), smooth round, flat cap.
function tube(m, a, b, r0, r1, tone, seg = 12) {
  const d = norm(sub(b, a)), u = norm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = cross(d, u);
  const base = m.P.length / 3;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg * TAU, n = add(scale(u, Math.cos(t)), scale(w, Math.sin(t)));
    const sn = norm(add(n, scale(d, (r0 - r1) / Math.max(0.01, Math.hypot(...sub(b, a))))));
    m.P.push(...add(a, scale(n, r0)), ...add(b, scale(n, r1)));
    m.N.push(...sn, ...sn); m.C.push(tone, tone);
  }
  for (let i = 0; i < seg; i++) { const k = base + i * 2; m.I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  if (r1 > 0) face(m, Array.from({ length: seg }, (_, i) => { const t = -i / seg * TAU; return add(b, add(scale(u, Math.cos(t) * r1), scale(w, Math.sin(t) * r1))); }), d, tone);
}
// An engraved mass: a lumpy sphere (foliage, vines, rock), normals from the sphere so the hatching curls round it.
// cn: an optional centre whose outward direction is blended into the normals (bend), so a crown of
// many small masses shades as one soft volume, the way foliage reads in a photograph.
function blob(m, c, r, sq, seed, tone, rough = 0.28, cn = null, bend = 0) {
  const R = 10, S = 14, base = m.P.length / 3;
  for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) {
    const th = j / R * Math.PI, ph = i / S * TAU;
    const n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
    const k = 1 + rough * (fbm(n[0] * 1.7 + seed * 3.1 + n[1], n[2] * 1.7 + seed * 1.3 + n[1] * 0.7, 3) - 0.5) * 2;
    m.P.push(c[0] + n[0] * r * k, c[1] + n[1] * r * sq * k, c[2] + n[2] * r * k);
    let nn = norm([n[0], n[1] / sq, n[2]]);
    if (cn) {
      const o = norm([c[0] + n[0] * r * k - cn[0], (c[1] + n[1] * r * sq * k - cn[1]) * 1.3, c[2] + n[2] * r * k - cn[2]]);
      nn = norm([nn[0] + (o[0] - nn[0]) * bend, nn[1] + (o[1] - nn[1]) * bend, nn[2] + (o[2] - nn[2]) * bend]);
    }
    m.N.push(...nn); m.C.push(tone);
  }
  for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) {
    const a = base + j * (S + 1) + i, b = a + S + 1;
    m.I.push(a, b, a + 1, a + 1, b, b + 1);
  }
}
const ground = (pts) => Math.min(...pts.map(([x, z]) => terrainH(x, z)));

function tree(m, r, x, z, size = 1) {
  const y = terrainH(x, z) - 0.2, h = (3 + r() * 1.2) * size;
  tube(m, [x, y, z], [x + (r() - 0.5) * 0.4, y + h, z], 0.32 * size, 0.18 * size, 0.22, 7);
  // The crown: many small leaf masses on a domed envelope; their normals lean to the crown's own dome,
  // so it shades as one soft mass with a broken edge, darker underneath.
  const n = 34 + Math.floor(r() * 10), cc = [x, y + h + 1.4 * size, z];
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, e = Math.acos(1 - r() * 1.3), R0 = 2.5 * size * (0.8 + r() * 0.25);
    const c = [x + Math.cos(a) * Math.sin(e) * R0, y + h + 1.4 * size + Math.cos(e) * R0 * 0.85, z + Math.sin(a) * Math.sin(e) * R0];
    blob(m, c, (0.5 + r() * 0.45) * size, 0.9, r() * 9, 0.4 + 0.08 * Math.cos(e) + r() * 0.05, 0.55, cc, 0.8);
  }
  tube(m, [x, y + h * 0.7, z], [x + 1.2 * size, y + h + 1.2 * size, z + 0.4], 0.14 * size, 0.06 * size, 0.22, 5);
  tube(m, [x, y + h * 0.8, z], [x - 1.1 * size, y + h + 1.0 * size, z - 0.5], 0.13 * size, 0.06 * size, 0.22, 5);
}

export function buildVillage() {
  const m = mesh(), r = rng(1841);

  // Giselle's cottage: whitewashed, thatched, half buried in vines, the bench by the door.
  {
    const [x, z] = at(44, -8.2), y = ground([[x - 3, z - 3], [x + 3, z + 3], [x, z]]) - 0.15, F = frame([x, y, z], 0.75);
    box(m, F, [0, 1.3, 0], [5, 2.6, 4], 0.82);
    box(m, F, [-0.9, 0.95, 2.02], [0.95, 1.9, 0.08], 0.12);   // the door
    box(m, F, [1.3, 1.6, 2.02], [0.75, 0.62, 0.06], 0.06);    // the window
    box(m, F, [1.3, 1.26, 2.12], [1.0, 0.08, 0.2], 0.6);      // its sill
    roof(m, F, 2.55, 6.4, 5.4, 2.7, 0.4);
    box(m, F, [-1.6, 4.6, -0.5], [0.6, 1.6, 0.6], 0.55);      // chimney
    box(m, F, [0.9, 0.46, 2.75], [1.8, 0.08, 0.48], 0.66);    // the bench
    box(m, F, [0.2, 0.22, 2.75], [0.1, 0.44, 0.4], 0.3);
    box(m, F, [1.6, 0.22, 2.75], [0.1, 0.44, 0.4], 0.3);
    // The vine: a dense nest on the left and back, climbing over the eave and round the door.
    // Vines climb the walls and corners up to the eave, never onto the thatch.
    const V = [[-2.6, 0.6, 1.6, 1.1], [-2.7, 1.6, 0.4, 1.0], [-2.65, 1.4, -1.2, 0.9], [-1.6, 0.5, 2.3, 0.75],
      [2.6, 0.7, 1.6, 0.85], [2.7, 1.7, 0.6, 0.8], [-3.4, 0.9, -1.9, 1.3], [3.3, 0.8, -1.4, 1.1]];
    for (let k = 0; k < 16; k++) {   // a garland under the front eave
      const gx = -2.5 + k / 15 * 5, sag = 2.25 - Math.sin(k / 15 * Math.PI * 2) * 0.12;
      blob(m, F.p([gx, sag, 2.35]), 0.17 + r() * 0.1, 0.9, 30 + k, 0.24 + r() * 0.14, 0.5);
    }
    V.forEach(([a, b, c, s], i) => {
      // Each clump is a spray of small leaf masses, thinning upward, so the vine reads as growth.
      for (let k = 0; k < 11; k++) {
        const j = [(r() - 0.5) * s * 2.0, Math.min((r() - 0.5) * s * 1.8, 2.3 - b), (r() - 0.5) * s * 1.2];
        blob(m, F.p([a + j[0], b + j[1], c + Math.sign(c || 1) * Math.abs(j[2]) * 0.4]), s * (0.16 + r() * 0.16), 0.8, i * 1.7 + k, 0.34 + r() * 0.12, 0.55);
      }
    });
    tube(m, F.p([-2.6, 0, 3.4]), F.p([-2.4, 2.4, 3.2]), 0.07, 0.05, 0.25, 5);   // a vine pole
  }
  // Loys's hut opposite: low planks, a shallow roof, a woodpile.
  {
    const [x, z] = at(42, 8.4), y = ground([[x - 2.5, z - 2.5], [x + 2.5, z + 2.5], [x, z]]) - 0.15, F = frame([x, y, z], -0.75);
    box(m, F, [0, 1.1, 0], [4.2, 2.2, 3.4], 0.6);
    for (let i = 0; i < 6; i++) box(m, F, [-2.1 + i * 0.84 + 0.42, 1.1, 1.72], [0.04, 2.2, 0.04], 0.25);   // plank seams
    box(m, F, [0.8, 0.9, 1.74], [0.9, 1.8, 0.08], 0.1);
    roof(m, F, 2.15, 5.0, 4.4, 1.3, 0.42);
    for (let i = 0; i < 3; i++) tube(m, F.p([-2.7, 0.25 + i * 0.4, 1.5]), F.p([-2.7, 0.25 + i * 0.4, -1.5]), 0.2, 0.2, 0.5, 6);
  }
  // Vine terraces: rows that follow the hill, posts in rhythm, on the slopes either side of the village.
  const terrace = (z0, z1, off, tone) => {
    for (let z = z0; z > z1; z -= 2.2) {
      const [x, zz] = at(z, off), y = terrainH(x, zz);
      box(m, frame([x, y, zz], 0), [0, 0.55, -1.1], [0.42, 1.1, 2.0], tone);
      box(m, frame([x, y, zz], 0), [0, 0.75, 0], [0.07, 1.5, 0.07], 0.15);
    }
  };
  for (let k = 0; k < 8; k++) terrace(62, 45 + k * 0.8, 13 + k * 2.4, 0.38 + (k % 2) * 0.08);
  for (let k = 0; k < 8; k++) terrace(66, 47, -15 - k * 2.4, 0.38 + (k % 2) * 0.08);
  // The raised road: an embankment climbing across the right slope into the valley, with a low parapet.
  {
    const pts = [];
    for (let i = 0; i <= 26; i++) { const t = i / 26, z = 39 - 27 * t; pts.push([pathX(z) + 12 + 17 * t, z]); }
    pts.forEach(([x, z], i) => {
      if (i === pts.length - 1) return;
      const [x1, z1] = pts[i + 1], yaw = Math.atan2(x1 - x, z1 - z), len = Math.hypot(x1 - x, z1 - z) + 0.1;
      const y = Math.max(terrainH(x, z), terrainH(x1, z1)) + 1.3, F = frame([(x + x1) / 2, 0, (z + z1) / 2], yaw);
      const yb = Math.min(terrainH(x, z), terrainH(x1, z1)) - 0.3;
      box(m, F, [0, (y + yb) / 2, 0], [2.8, y - yb, len], 0.72);
      box(m, F, [1.5, y + 0.3, 0], [0.3, 0.6, len], 0.55);
    });
  }
  // Linden trees in pairs down the road, framing each station like the wings of a stage.
  [[60, -11], [60, 10.5], [47, -14], [46, 13.5], [33, -10], [31, 11], [24, -12], [17, 10.5], [26, 7]].forEach(([z, o], i) => tree(m, rng(70 + i), ...at(z, o), 0.9 + (i % 3) * 0.15));
  // The harvest cart: a bed, two wheels, a stack of sheaves.
  {
    const [x, z] = at(21, -6), y = terrainH(x, z), F = frame([x, y, z], 0.64);
    box(m, F, [0, 0.85, 0], [2.6, 0.4, 1.5], 0.55);
    for (const s of [-1, 1]) {
      tube(m, F.p([0.2, 0.5, s * 0.8]), F.p([0.2, 0.5, s * 0.9]), 0.5, 0.5, 0.3, 16);
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI; tube(m, F.p([0.2 - Math.cos(a) * 0.46, 0.5 - Math.sin(a) * 0.46, s * 0.94]), F.p([0.2 + Math.cos(a) * 0.46, 0.5 + Math.sin(a) * 0.46, s * 0.94]), 0.035, 0.035, 0.2, 4); }
    }
    tube(m, F.p([1.3, 0.85, 0.3]), F.p([3.4, 0.4, 0.5]), 0.05, 0.05, 0.3, 5);
    blob(m, F.p([-0.1, 1.55, 0]), 1.1, 0.6, 4, 0.62, 0.2);
    // The harvest pole with its crown of vine, where Giselle is crowned queen of the vintage.
    const pb = F.p([-2.6, 0, 1.4]);
    tube(m, pb, [pb[0], pb[1] + 4.6, pb[2]], 0.07, 0.05, 0.3, 6);
    for (let k = 0; k < 14; k++) {
      const a = k / 14 * TAU;
      blob(m, [pb[0] + Math.cos(a) * 0.55, pb[1] + 4.1 + Math.sin(a * 3) * 0.06, pb[2] + Math.sin(a) * 0.55], 0.2, 0.9, 50 + k, 0.3, 0.5);
    }
    for (const [bx, bz] of [[1.9, 1.5], [2.6, 0.7]]) tube(m, F.p([bx, 0, bz]), F.p([bx, 0.95, bz]), 0.38, 0.38, 0.5, 12);
  }
  tree(m, rng(91), ...at(16, -12), 1.35);
  // The castle on its rock crest: pepper-pot turrets, drawn far and fine.
  {
    const cx = -46, cz = -36, gy = terrainH(cx, cz);
    blob(m, [cx, gy + 2, cz], 13, 0.95, 11, 0.5, 0.42);
    blob(m, [cx + 6, gy + 12, cz - 2], 7.5, 1.0, 12, 0.55, 0.35);
    const top = gy + 18.5;
    box(m, frame([cx + 5, top, cz - 2], 0.3), [0, 3.5, 0], [8, 7, 6], 0.86);
    tube(m, [cx + 4, top, cz - 2], [cx + 4, top + 12, cz - 2], 1.8, 1.8, 0.9, 14);
    tube(m, [cx + 4, top + 12, cz - 2], [cx + 4, top + 16, cz - 2], 2.2, 0, 0.6, 14);
    for (const [dx, dz] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) {
      const tx = cx + 5 + dx, tz = cz - 2 + dz;
      tube(m, [tx, top - 1, tz], [tx, top + 8, tz], 1.1, 1.1, 0.92, 12);
      tube(m, [tx, top + 8, tz], [tx, top + 10.8, tz], 1.35, 0, 0.62, 12);
    }
  }
  // Ranges of hills all round the valley: the Rhine country, far off and pale.
  for (const [R, h0, h1, tone, sd] of [[150, 10, 30, 0.82, 1], [118, 5, 14, 0.7, 2]]) {
    const SEG = 120, b = m.P.length / 3;
    for (let i = 0; i <= SEG; i++) {
      const a = i / SEG * TAU, x = Math.sin(a) * R, z = Math.cos(a) * R - 15;
      const h = h0 + (h1 - h0) * fbm(a * 3 + sd * 7, sd, 4);
      const n = norm([-Math.sin(a), 0.6, -Math.cos(a)]);
      m.P.push(x, -12, z, x, h, z); m.N.push(...n, ...n); m.C.push(tone, tone);
    }
    for (let i = 0; i < SEG; i++) { const k = b + i * 2; m.I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  }
  return { pos: f32(m.P), nor: f32(m.N), c: f32(m.C), idx: u32(m.I) };
}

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
