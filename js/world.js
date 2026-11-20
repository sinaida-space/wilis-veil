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
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// A face with a tone per corner, so a wall can darken toward its eave.
function faceC(m, pts, n, tones) {
  const b = m.P.length / 3;
  pts.forEach((p, i) => { m.P.push(...p); m.N.push(...n); m.C.push(tones[i]); });
  for (let i = 1; i < pts.length - 1; i++) m.I.push(b, b + i, b + i + 1);
}
// Plastered walls on a darker plinth. PLASTER is added to the tone so VILLAGE_FRAG knows to break the
// surface up (limewash blotches, weathering); a band under the eave darkens toward the thatch.
const PLASTER = 2;
// Leaves: LEAF is added to the tone so VILLAGE_VERT sways them in the breeze and VILLAGE_FRAG lets the low sun through.
const LEAF = 4;
function walls(m, F, w, d, h, tone, plinth, ptone) {
  box(m, F, [0, plinth / 2, 0], [w + 0.12, plinth, d + 0.12], ptone);
  const hx = w / 2, hz = d / 2, ys = [plinth, h - 1.05, h], ts = [tone, tone * 0.96, tone * 0.42];
  for (const [a, b, n] of [[[-hx, hz], [hx, hz], [0, 0, 1]], [[hx, hz], [hx, -hz], [1, 0, 0]], [[hx, -hz], [-hx, -hz], [0, 0, -1]], [[-hx, -hz], [-hx, hz], [-1, 0, 0]]]) {
    for (let k = 0; k < 2; k++) {
      const [y0, y1, t0, t1] = [ys[k], ys[k + 1], PLASTER + ts[k], PLASTER + ts[k + 1]];
      faceC(m, [F.p([a[0], y0, a[1]]), F.p([b[0], y0, b[1]]), F.p([b[0], y1, b[1]]), F.p([a[0], y1, a[1]])], F.n(n), [t0, t0, t1, t1]);
    }
  }
}
// Thatch: a thick, rounded, hipped heap of straw over a w x d footprint (eaves included), as a heightfield:
// steep rounded slopes, a rolled ridge, a bullnose lip of radius r at the eaves, a lumpy surface,
// and tones streaked down the fall line, darker on the lip.
function thatch(m, F, y0, w, d, h, tone, seed, r = 0.35) {
  const hw = w / 2, hd = d / 2, k0 = Math.sqrt(0.03), k1 = Math.sqrt(1.03);
  const smin = (a, b, k) => { const t = clamp01(0.5 + 0.5 * (b - a) / k); return b + (a - b) * t - k * t * (1 - t); };
  const edge = (x, z) => Math.max(0, Math.min(hw - Math.abs(x), hd - Math.abs(z)));
  const Y = (x, z) => {
    const zn = z / hd, e = edge(x, z);
    const fz = (k1 - Math.sqrt(zn * zn + 0.03)) / (k1 - k0);
    let y = smin(h * fz, (hw - Math.abs(x)) * 1.9, 0.6);
    y += 0.16 * Math.exp(-zn * zn * 45) * clamp01((hw - Math.abs(x) - 0.8) / 0.6);         // the rolled ridge
    y += 0.26 * (fbm(x * 0.8 + seed, z * 1.1 - seed, 3) - 0.5) * 2 * clamp01(e / (2 * r));  // uneven straw
    const q = Math.min(e, r);
    return y - r + Math.sqrt(Math.max(0, r * r - (r - q) * (r - q)));                       // the bullnose lip
  };
  const NX = 40, NZ = 30, base = m.P.length / 3, eps = 0.03;
  const sp = (t) => 0.5 * ((2 * t - 1) + -Math.cos(Math.PI * t));   // denser at the eaves, where the lip curls
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = sp(i / NX) * hw, z = sp(j / NZ) * hd, y = Y(x, z);
    const dx = (Y(x + eps, z) - Y(x - eps, z)) / (2 * eps), dz = (Y(x, z + eps) - Y(x, z - eps)) / (2 * eps);
    m.P.push(...F.p([x, y0 + y, z])); m.N.push(...F.n(norm([-dx, 1, -dz])));
    const e = edge(x, z), streak = fbm(x * 5.3 + seed, Math.abs(z) * 0.7 + seed * 2, 3);
    m.C.push(tone * (0.6 + 0.65 * streak) * (0.55 + 0.45 * clamp01(e / r)) * (0.85 + 0.15 * clamp01(y / h)));
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = base + j * (NX + 1) + i, b = a + NX + 1;
    m.I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  face(m, [F.p([-hw, y0 - r, hd]), F.p([hw, y0 - r, hd]), F.p([hw, y0 - r, -hd]), F.p([-hw, y0 - r, -hd])], F.n([0, -1, 0]), tone * 0.35);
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
  // The crown: 5 to 8 clusters of leaf masses round the envelope, each on its own bough and shading as
  // its own soft volume, with sky between them; one cluster caps the top so the silhouette stays a linden.
  const cc = [x, y + h + 1.4 * size, z], nc = 5 + Math.floor(r() * 4), a0 = r() * TAU;
  for (let k = 0; k < nc; k++) {
    const a = a0 + k / nc * TAU + (r() - 0.5) * 0.8, e = k === 0 ? 0.1 : 0.6 + r() * 0.75;
    const R0 = 2.3 * size * (0.85 + r() * 0.3), cr = (0.75 + r() * 0.35) * size;
    const ce = [x + Math.cos(a) * Math.sin(e) * R0, cc[1] + Math.cos(e) * R0 * 0.75, z + Math.sin(a) * Math.sin(e) * R0];
    tube(m, [x, y + h * (0.6 + r() * 0.25), z], ce, 0.13 * size, 0.05 * size, 0.2, 5);
    const nm = 5 + Math.floor(r() * 4);
    for (let j = 0; j < nm; j++) {
      const o = [(r() - 0.5) * 1.5 * cr, (r() - 0.5) * 1.1 * cr, (r() - 0.5) * 1.5 * cr];
      const tone = Math.min(0.38, 0.24 + 0.07 * Math.cos(e) + 0.06 * o[1] / cr + r() * 0.04);
      blob(m, add(ce, o), (0.38 + r() * 0.3) * size, 0.85, r() * 9, LEAF + tone, 0.55, ce, 0.7);
    }
  }
}

// A row of vines: a continuous hedge of leaves on stakes, following the road's curve at a fixed offset.
// Its section is a rounded hump, lumpy along the row (one clump per vine), darker underneath; the stakes
// poke out of the top every 2.2 m. All of it sways a little (LEAF).
function vineRow(m, z0, z1, off, seed) {
  const step = 0.45, S = 8, base = m.P.length / 3, r = rng(seed);
  const N = Math.max(2, Math.ceil(Math.abs(z0 - z1) / step));
  const P = (z) => [pathX(z) + off + Math.sin(z * 0.21 + seed) * 0.35, z];
  for (let i = 0; i <= N; i++) {
    const z = z0 + (z1 - z0) * i / N, [x, zz] = P(z), [xn] = P(z - 0.3), g = terrainH(x, zz);
    const dx = (xn - x) / 0.3, sl = Math.hypot(dx, 1), sd = [1 / sl, 0, dx / sl];   // across the row
    const lump = 0.7 + 0.6 * fbm(z * 0.9 + seed, seed * 1.7, 3), hgt = 0.95 + 0.4 * fbm(z * 0.35 + seed * 3, 2.5, 2);
    for (let k = 0; k <= S; k++) {
      const th = Math.PI * (1 - k / S), cs = Math.cos(th), sn = Math.sin(th);
      const rw = 0.48 * lump * (1 + 0.35 * (fbm(z * 2.3 + k * 0.7, seed + k, 2) - 0.5));
      const y = g + 0.32 + (0.2 + 0.8 * sn) * hgt * (0.9 + 0.2 * lump);
      m.P.push(x + sd[0] * cs * rw, y, zz + sd[2] * cs * rw);
      m.N.push(...norm([sd[0] * cs, sn * 0.9 + 0.15, sd[2] * cs]));
      m.C.push(LEAF + (0.2 + 0.16 * fbm(z * 1.7 + k, seed, 2)) * (0.55 + 0.45 * sn));
    }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) {
    const a = base + i * (S + 1) + k, b = a + S + 1;
    m.I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  for (let z = z0; z > z1; z -= 2.2) {
    const [x, zz] = P(z), g = terrainH(x, zz), lean = (r() - 0.5) * 0.12;
    tube(m, [x, g - 0.1, zz], [x + lean, g + 1.75 + r() * 0.2, zz], 0.045, 0.035, 0.16, 4);
  }
}

export function buildVillage() {
  const m = mesh(), r = rng(1841);

  // Giselle's cottage: whitewashed, thatched, half buried in vines, the bench by the door.
  {
    const [x, z] = at(44, -8.2), y = ground([[x - 3, z - 3], [x + 3, z + 3], [x, z]]) - 0.15, F = frame([x, y, z], 0.75);
    walls(m, F, 5, 4, 2.6, 0.58, 0.5, 0.22);
    box(m, F, [-0.9, 0.95, 2.02], [0.95, 1.9, 0.08], 0.12);   // the door
    box(m, F, [1.3, 1.6, 2.02], [0.75, 0.62, 0.06], 0.06);    // the window
    box(m, F, [1.3, 1.26, 2.12], [1.0, 0.08, 0.2], 0.36);     // its sill
    // The timber frame: sill and top plates, corner and opening posts, braces, all a little proud of the plaster.
    const T = 0.13, brace = (a, b) => tube(m, F.p(a), F.p(b), 0.06, 0.06, T, 4);
    for (const [y, sy] of [[0.55, 0.16], [2.47, 0.18]]) {
      box(m, F, [0, y, 2.03], [5.04, sy, 0.1], T); box(m, F, [0, y, -2.03], [5.04, sy, 0.1], T);
      for (const s of [-1, 1]) box(m, F, [s * 2.53, y, 0], [0.1, sy, 4.04], T);
    }
    for (const px of [-2.44, -1.44, -0.36, 0.86, 1.74, 2.44]) box(m, F, [px, 1.5, 2.04], [0.14, 1.9, 0.1], T);
    box(m, F, [-0.9, 1.98, 2.04], [1.2, 0.14, 0.1], T);
    for (const [a, b] of [[-2.44, -1.44], [-0.36, 0.86], [1.74, 2.44]]) box(m, F, [(a + b) / 2, 1.3, 2.04], [b - a, 0.12, 0.1], T);
    box(m, F, [1.3, 1.97, 2.04], [1.0, 0.13, 0.1], T);
    brace([2.36, 0.64, 2.06], [1.82, 2.38, 2.06]);
    for (const s of [-1, 1]) {
      box(m, F, [s * 2.54, 1.5, 0], [0.1, 1.9, 0.14], T);
      brace([s * 2.56, 0.64, 1.9], [s * 2.56, 2.38, 0.1]); brace([s * 2.56, 0.64, -1.9], [s * 2.56, 2.38, -0.1]);
    }
    thatch(m, F, 2.55, 6.4, 5.4, 2.7, 0.4, 3);
    box(m, F, [-1.6, 4.6, -0.5], [0.6, 1.6, 0.6], PLASTER + 0.42);   // chimney
    box(m, F, [0.9, 0.46, 2.75], [1.8, 0.08, 0.48], 0.4);    // the bench
    box(m, F, [0.2, 0.22, 2.75], [0.1, 0.44, 0.4], 0.24);
    box(m, F, [1.6, 0.22, 2.75], [0.1, 0.44, 0.4], 0.24);
    // The vine: a dense nest on the left and back, climbing over the eave and round the door.
    // Vines climb the walls and corners up to the eave, never onto the thatch.
    const V = [[-2.6, 0.6, 1.6, 1.1], [-2.7, 1.6, 0.4, 1.0], [-2.65, 1.4, -1.2, 0.9], [-1.6, 0.5, 2.3, 0.75],
      [2.6, 0.7, 1.6, 0.85], [2.7, 1.7, 0.6, 0.8], [-3.4, 0.9, -1.9, 1.3], [3.3, 0.8, -1.4, 1.1]];
    for (let k = 0; k < 16; k++) {   // a garland under the front eave
      const gx = -2.5 + k / 15 * 5, sag = 2.25 - Math.sin(k / 15 * Math.PI * 2) * 0.12;
      blob(m, F.p([gx, sag, 2.35]), 0.17 + r() * 0.1, 0.9, 30 + k, LEAF + 0.15 + r() * 0.1, 0.5);
    }
    V.forEach(([a, b, c, s], i) => {
      // Each clump is a spray of small leaf masses, thinning upward, so the vine reads as growth.
      for (let k = 0; k < 11; k++) {
        const j = [(r() - 0.5) * s * 2.0, Math.min((r() - 0.5) * s * 1.8, 2.3 - b), (r() - 0.5) * s * 1.2];
        blob(m, F.p([a + j[0], b + j[1], c + Math.sign(c || 1) * Math.abs(j[2]) * 0.4]), s * (0.16 + r() * 0.16), 0.8, i * 1.7 + k, LEAF + 0.2 + r() * 0.1, 0.55);
      }
    });
    tube(m, F.p([-2.6, 0, 3.4]), F.p([-2.4, 2.4, 3.2]), 0.07, 0.05, 0.25, 5);   // a vine pole
    // The trellis: a rustic arch of poles over the path to the door, laced with laths and grown over with vine.
    const ap = (u, h) => F.p([-0.9 + Math.cos(u) * 0.95, h + Math.sin(u) * 0.55, 3.15]);
    for (const sx of [-1, 1]) tube(m, F.p([-0.9 + sx * 0.95, 0, 3.15]), F.p([-0.9 + sx * 0.95, 2.15, 3.15]), 0.06, 0.05, 0.2, 5);
    for (let i = 0; i < 10; i++) tube(m, ap(i / 10 * Math.PI, 2.15), ap((i + 1) / 10 * Math.PI, 2.15), 0.05, 0.05, 0.2, 5);
    for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) tube(m, F.p([-0.9 + sx * 0.95, 0.4 + k * 0.5, 3.1]), F.p([-0.9 + sx * 0.95, 0.4 + k * 0.5, 2.15]), 0.025, 0.025, 0.24, 4);
    for (let k = 0; k < 34; k++) {
      const u = r(), side = r() < 0.5 ? -1 : 1;
      const c = u < 0.55 ? ap(r() * Math.PI, 2.15) : F.p([-0.9 + side * 0.95, 0.3 + r() * 1.9, 3.15]);
      blob(m, add(c, [(r() - 0.5) * 0.25, (r() - 0.5) * 0.25, (r() - 0.5) * 0.25]), 0.12 + r() * 0.12, 0.8, 200 + k, LEAF + 0.18 + r() * 0.1, 0.6);
    }
  }
  // Loys's hut opposite: low planks, a low thatch, a woodpile.
  {
    const [x, z] = at(42, 8.4), y = ground([[x - 2.5, z - 2.5], [x + 2.5, z + 2.5], [x, z]]) - 0.15, F = frame([x, y, z], -0.75);
    walls(m, F, 4.2, 3.4, 2.2, 0.5, 0.35, 0.2);
    for (let i = 0; i < 6; i++) box(m, F, [-2.1 + i * 0.84 + 0.42, 1.25, 1.72], [0.04, 1.8, 0.04], 0.22);   // plank seams
    box(m, F, [0.8, 0.9, 1.74], [0.9, 1.8, 0.08], 0.1);
    thatch(m, F, 2.15, 5.0, 4.4, 1.6, 0.36, 7, 0.26);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) tube(m, F.p([-2.7 + (j - 1 + i * 0.5) * 0.36, 0.2 + i * 0.32, 1.5]), F.p([-2.7 + (j - 1 + i * 0.5) * 0.36, 0.2 + i * 0.32, -1.5]), 0.16, 0.16, 0.3 + (j % 2) * 0.06, 7);   // the woodpile
  }
  // Vine terraces: rows that follow the hill, each a continuous leafy hedge on its stakes, the rows
  // stepping up the slope either side of the village so they read as terraces in the low light.
  for (let k = 0; k < 11; k++) vineRow(m, 66 - (k % 3), 41 + k * 0.6, 12.5 + k * 2.3, 300 + k);
  for (let k = 0; k < 13; k++) vineRow(m, 70 - (k % 2), 22 + k * 0.9, -13 - k * 2.3, 400 + k);
  // The raised road: an embankment climbing across the right slope into the valley, with a low parapet.
  {
    const pts = [];
    for (let i = 0; i <= 26; i++) { const t = i / 26, z = 39 - 27 * t; pts.push([pathX(z) + 12 + 17 * t, z]); }
    pts.forEach(([x, z], i) => {
      if (i === pts.length - 1) return;
      const [x1, z1] = pts[i + 1], yaw = Math.atan2(x1 - x, z1 - z), len = Math.hypot(x1 - x, z1 - z) + 0.1;
      const y = Math.max(terrainH(x, z), terrainH(x1, z1)) + 1.3, F = frame([(x + x1) / 2, 0, (z + z1) / 2], yaw);
      const yb = Math.min(terrainH(x, z), terrainH(x1, z1)) - 0.3;
      box(m, F, [0, (y + yb) / 2, 0], [2.8, y - yb, len], PLASTER + 0.4);   // dry stone, weathered
      box(m, F, [1.5, y + 0.3, 0], [0.3, 0.6, len], PLASTER + 0.3);
    });
  }
  // Linden trees in pairs down the road, framing each station like the wings of a stage.
  [[60, -11], [60, 10.5], [47, -14], [46, 13.5], [33, -10], [31, 11], [24, -12], [17, 10.5], [26, 7]].forEach(([z, o], i) => tree(m, rng(70 + i), ...at(z, o), 0.9 + (i % 3) * 0.15));
  // The harvest cart: a slatted wagon on two spoked wheels, heaped with grapes and vine leaves, baskets beside it.
  {
    const [x, z] = at(21, -6), y = terrainH(x, z), F = frame([x, y, z], 0.64);
    box(m, F, [0, 0.84, 0], [2.6, 0.08, 1.4], 0.26);                         // the bed
    for (const s of [-1, 1]) {
      box(m, F, [0, 0.74, s * 0.5], [2.9, 0.12, 0.12], 0.18);                // the beams under it
      for (const ry of [1.1, 1.42]) box(m, F, [0, ry, s * 0.72], [2.62, 0.07, 0.06], 0.24);
      for (let k = 0; k <= 10; k++) box(m, F, [-1.27 + k * 0.254, 1.12, s * 0.72], [0.06, 0.6, 0.05], 0.27 + (k % 3) * 0.03);
      for (const ry of [1.1, 1.42]) box(m, F, [s * 1.3, ry, 0], [0.06, 0.07, 1.46], 0.24);
      for (let k = 0; k <= 4; k++) box(m, F, [s * 1.3, 1.12, -0.6 + k * 0.3], [0.05, 0.6, 0.06], 0.27);
      // A wheel: an iron-shod rim, a hub, ten spokes.
      const wc = [0.2, 0.62, s * 0.9], R = 0.6, wp = (a, rr) => F.p([wc[0] + Math.cos(a) * rr, wc[1] + Math.sin(a) * rr, wc[2]]);
      for (let i = 0; i < 24; i++) tube(m, wp(i / 24 * TAU, R), wp((i + 1) / 24 * TAU, R), 0.055, 0.055, 0.16, 5);
      tube(m, F.p([0.2, 0.62, s * 0.78]), F.p([0.2, 0.62, s * 1.02]), 0.11, 0.08, 0.14, 8);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.2; tube(m, wp(a, 0.08), wp(a, R - 0.04), 0.028, 0.022, 0.24, 4); }
    }
    tube(m, F.p([0.2, 0.62, -0.95]), F.p([0.2, 0.62, 0.95]), 0.05, 0.05, 0.12, 6);   // the axle
    for (const s of [-1, 1]) tube(m, F.p([1.3, 0.8, s * 0.42]), F.p([3.3, 0.35, s * 0.5]), 0.05, 0.04, 0.24, 5);   // the shafts
    // The load: a heap of grape clusters and leaves over two dark mounds, highest in the middle.
    for (const sx of [-0.55, 0.55]) blob(m, F.p([sx, 1.35, 0]), 0.66, 0.75, 4 + sx, 0.16, 0.3);
    for (let i = 0; i < 70; i++) {
      let u, v;
      do { u = r() * 2 - 1; v = r() * 2 - 1; } while (u * u + v * v > 1);
      const hy = 1.3 + 0.85 * (1 - u * u - v * v) * (0.7 + 0.3 * r()), c = F.p([u * 1.1, hy, v * 0.6]);
      if (r() < 0.6) blob(m, c, 0.13 + r() * 0.09, 1.25, 60 + i, 0.14 + r() * 0.12, 0.6);   // a bunch
      else blob(m, c, 0.2 + r() * 0.12, 0.35, 60 + i, 0.3 + r() * 0.15, 0.45);              // a leaf
    }
    // Woven baskets: tapered bands in alternating tones, filled with grapes.
    for (const [bx, bz, sc] of [[1.9, 1.5, 1], [2.55, 0.65, 0.85], [-1.7, -1.35, 0.9]]) {
      const bp = (yy) => F.p([bx, yy * sc, bz]);
      for (let b = 0; b < 9; b++) tube(m, bp(b * 0.061), bp((b + 1) * 0.061), (0.27 + b * 0.014) * sc, (0.27 + (b + 1) * 0.014) * sc, (b % 2 ? 0.34 : 0.3) - b * 0.004, 14);
      tube(m, bp(0.55), bp(0.6), 0.41 * sc, 0.41 * sc, 0.22, 14);
      for (let k = 0; k < 7; k++) blob(m, add(bp(0.6), F.n([(r() - 0.5) * 0.45 * sc, 0.04, (r() - 0.5) * 0.45 * sc])), 0.11 * sc, 1.2, 90 + k, 0.15 + r() * 0.1, 0.6);
    }
    // The harvest pole with its crown of vine, where Giselle is crowned queen of the vintage.
    const pb = F.p([-2.6, 0, 1.4]);
    tube(m, pb, [pb[0], pb[1] + 4.6, pb[2]], 0.07, 0.05, 0.3, 6);
    for (let k = 0; k < 14; k++) {
      const a = k / 14 * TAU;
      blob(m, [pb[0] + Math.cos(a) * 0.55, pb[1] + 4.1 + Math.sin(a * 3) * 0.06, pb[2] + Math.sin(a) * 0.55], 0.2, 0.9, 50 + k, LEAF + 0.3, 0.5);
    }
  }
  tree(m, rng(91), ...at(16, -12), 1.35);
  // The castle on its rock crest, after Gautier's review: white pepper-pot turrets, drawn far and fine.
  // A crag of stacked rock, a crenellated curtain wall round the crest, a tall round keep with its spire,
  // a gabled hall, and four slender turrets of different heights on corbelled tops.
  {
    const cx = -46, cz = -36, gy = terrainH(cx, cz);
    blob(m, [cx, gy + 2, cz], 13, 0.95, 11, 0.5, 0.42);
    blob(m, [cx + 6, gy + 12, cz - 2], 7.5, 1.0, 12, 0.55, 0.35);
    blob(m, [cx + 1, gy + 9, cz + 3], 6, 1.1, 13, 0.46, 0.4);
    const top = gy + 18.5, ox = cx + 5, oz = cz - 2;
    // The curtain wall: an irregular ring following the crest, with merlons along the top.
    const ring = [[-6, -3], [-2, -5.5], [4, -5], [7, -1], [5.5, 4], [0, 5.5], [-5, 3.5]];
    ring.forEach(([x0, z0], i) => {
      const [x1, z1] = ring[(i + 1) % ring.length], len = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0);
      const F = frame([ox + (x0 + x1) / 2, top - 2, oz + (z0 + z1) / 2], yaw);
      box(m, F, [0, 2.2, 0], [0.9, 4.4, len + 0.9], 0.82);
      for (let t = -len / 2 + 0.4; t < len / 2; t += 1.0) box(m, F, [0, 4.75, t], [0.9, 0.7, 0.5], 0.84);
    });
    // The keep, its corbelled top and a tall spire.
    tube(m, [ox - 1, top - 2, oz], [ox - 1, top + 12, oz], 2.2, 1.9, 0.9, 16);
    tube(m, [ox - 1, top + 12, oz], [ox - 1, top + 12.8, oz], 2.3, 2.4, 0.8, 16);
    tube(m, [ox - 1, top + 12.8, oz], [ox - 1, top + 20, oz], 2.4, 0, 0.42, 16);
    // The hall: a long gabled block against the wall.
    {
      const F = frame([ox + 3, top, oz + 1], 0.35), hw = 2.2, hl = 3.6, hh = 4.2, rh = 2.6;
      box(m, F, [0, hh / 2 - 1, 0], [hw * 2, hh + 2, hl * 2], 0.8);
      const y0 = hh, y1 = hh + rh;
      for (const sx of [-1, 1]) face(m, [F.p([sx * (hw + 0.3), y0, hl + 0.3]), F.p([sx * (hw + 0.3), y0, -hl - 0.3]), F.p([0, y1, -hl - 0.3]), F.p([0, y1, hl + 0.3])].map((v, i, a) => sx > 0 ? a[a.length - 1 - i] : v), F.n(norm([sx * rh, hw, 0])), 0.36);
      for (const sz of [-1, 1]) face(m, sz > 0 ? [F.p([-hw, y0, sz * hl]), F.p([hw, y0, sz * hl]), F.p([0, y1, sz * hl])] : [F.p([hw, y0, sz * hl]), F.p([-hw, y0, sz * hl]), F.p([0, y1, sz * hl])], F.n([0, 0, sz]), 0.78);
    }
    // Pepper-pot turrets on the corners of the ring.
    [[-6, -3, 9], [4, -5, 7], [7, -1, 11], [-5, 3.5, 6.5]].forEach(([dx, dz, h]) => {
      const tx = ox + dx, tz = oz + dz;
      tube(m, [tx, top - 2, tz], [tx, top + h, tz], 1.05, 0.95, 0.92, 12);
      tube(m, [tx, top + h, tz], [tx, top + h + 0.7, tz], 0.95, 1.3, 0.86, 12);
      tube(m, [tx, top + h + 0.7, tz], [tx, top + h + 4.6, tz], 1.35, 0, 0.4, 12);
      tube(m, [tx, top + h + 4.4, tz], [tx, top + h + 5.6, tz], 0.06, 0.03, 0.3, 4);
    });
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
