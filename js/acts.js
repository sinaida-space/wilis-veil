// The two acts as two public-domain pictures of the ballet itself, opened into worlds you walk through, drawn the way
// the theatre is drawn (js/peletier.js): a raymarched haze at a fraction of the screen, glow particles, one print pass.
// Act I: the set of the 1841 premiere (Cicéri), from the 1845 vignette in Les Beautés de l'Opéra: Giselle's cottage left, Loys's hut
// right, the road up to the castle in the distance. The engraving's ink is turned into warm light (offline grade).
// Act II: the forest at Giselle's cross, from the same book (the 1845 vignette in Les Beautés de l'Opéra): the cross top left, the pond
// below it, the path through the trees, Albrecht and his squire at the lower right. Graded to moonlight, its edges lifted as silver light.
// Depth: one small depth map per act (assets/acts/act*-depth.webp), estimated offline from the source pictures with a
// monocular depth model and snapped at depth steps (the model is asset preparation only; nothing of it ships). Every
// pixel is unprojected from the act's home eye into a real volume, so the scene cameras stand INSIDE the world.
// Full: the volume as textured Gaussian splats: each carries its own patch of the picture, is stretched along the local
// brush direction (the image gradient), shimmers and drifts a little. Past the picture's edges the world goes on
// (mirrored colour and depth, the ground running on toward the walker) into the stage box round every set, so no edge
// of the picture is ever seen. Splats on a depth step are shrunk, so foreground and background part cleanly.
// One stage: all eleven sets stand in the same place. A scene change dissolves one set into dust while the next
// unfolds out of it, its depth gathered into pop-up paper layers (see popup and buildShell).
// Light: the same volume as one displaced mesh (torn at depth steps), with the same haze, light and glow particles.
import { clamp, lerp, smoothstep } from './math.js';

const TAU = Math.PI * 2;

// ---------- Quality tiers: chosen once, render targets are allocated once and never resized by the tier ----------
// splat: the splat cloud (Full) or the depth mesh (Light); pts: share of the built splats drawn; fd: fog divisor;
// steps: fog march steps.
export const TIERS = [
  { name: 'light', splat: false, dpr: 1, pts: 0, fd: 3, steps: 6 },
  { name: 'medium', splat: true, dpr: 1.5, pts: 0.6, fd: 3, steps: 8 },
  { name: 'high', splat: true, dpr: 2, pts: 1, fd: 2, steps: 10 },
];

// ---------- The stage pictures ----------
// The picture is W metres wide on the plane z = 0 with its foot at y = 0, seen from home (the eye the depth map was
// estimated from). depth: the depth map; near, far: the distance from home (metres) of the nearest and the farthest
// value in it (the map holds relative inverse depth, so distance = 1 / lerp(1 / far, 1 / near, d)).
const W = 16;
export const PAINTINGS = [
  { src: 'assets/acts/act-village-1845.webp', depth: 'assets/acts/act-village-1845-depth.webp', aspect: 1845 / 939, home: [0, 3.99, 13], near: 5, far: 55, n: 170000,
    credit: 'Giselle’s village, a vignette in Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  { src: 'assets/acts/act-cross-1845.webp', depth: 'assets/acts/act-cross-1845-depth.webp', aspect: 1600 / 862, home: [0, 4.2, 13], near: 5, far: 50, n: 130000,
    credit: 'At the cross in the forest, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  // Scene pictures: each scene walks inside its own print; the change of print is the cloud of points re-forming.
  { src: 'assets/acts/act-waltz-1844.webp', depth: 'assets/acts/act-waltz-1844-depth.webp', aspect: 1239 / 1450, act: 0, near: 5, far: 45, n: 120000,
    credit: 'The Night Dancers Waltzes, J. Brandard (lithographer), c. 1844. New York Public Library Digital Collections, b12169173. Public\u00a0domain (published 1844; faithful\u00a0scan).' },
  // Act II: the forest of Les Beautés de l'Opéra (1845), the same book as Act I, so both acts are one hand.
  { src: 'assets/acts/act-clearing-1845.webp', depth: 'assets/acts/act-clearing-1845-depth.webp', aspect: 1600 / 984, act: 1, near: 5, far: 50, n: 130000,
    credit: 'Giselle in the clearing, the cross on the left, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  { src: 'assets/acts/act-harvest-1847.webp', depth: 'assets/acts/act-harvest-1847-depth.webp', aspect: 1998 / 2338, act: 0, near: 5, far: 45, n: 120000,
    credit: 'Admired Songs from the Opera of Giselle, or the Night Dancers, lith. E. Brown Jr., music E. J. Loder, 1847. New York Public Library Digital Collections, b12147557. Public\u00a0domain (published 1847; faithful\u00a0scan).' },
  { src: 'assets/acts/act-wilis-glade-1845.webp', depth: 'assets/acts/act-wilis-glade-1845-depth.webp', aspect: 1600 / 990, act: 1, near: 5, far: 50, n: 130000,
    credit: 'The Wilis under the trees, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  { src: 'assets/acts/act-cross-1845.webp', depth: 'assets/acts/act-cross-1845-depth.webp', aspect: 1600 / 862, act: 1, near: 5, far: 50, n: 130000,
    credit: 'At the cross in the forest, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  // Act I scenes from Les Beautés de l'Opéra (1845), the Giselle chapter: the harvest queen, the hunt, Giselle's death.
  { src: 'assets/acts/act-harvest-1845.webp', depth: 'assets/acts/act-harvest-1845-depth.webp', aspect: 1602 / 1126, act: 0, near: 5, far: 45, n: 120000,
    credit: 'Giselle crowned at the harvest, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  { src: 'assets/acts/act-hunt-1845.webp', depth: 'assets/acts/act-hunt-1845-depth.webp', aspect: 1611 / 1074, act: 0, near: 5, far: 45, n: 120000,
    credit: 'The hunting party arrives, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  { src: 'assets/acts/act-mad-1845.webp', depth: 'assets/acts/act-mad-1845-depth.webp', aspect: 1855 / 1091, act: 0, near: 5, far: 45, n: 120000,
    credit: 'Giselle falls among the villagers, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
];
PAINTINGS[0].act = 0; PAINTINGS[1].act = 1;
// A home for the new pictures: centred, close enough that the picture's width fills a wide screen (16:10), so the set
// fills the frame and its run-on stays at the edges of the view.
PAINTINGS.forEach((P) => { if (!P.home) { const ht = W / P.aspect; P.home = [0, ht * 0.5, 11.5]; } });
const HT = PAINTINGS.map((P) => W / P.aspect);
// The stage floor under each set (the hinge its pop-up layers fold on): the foot of the picture seen 1.6 times as far
// as the picture plane, about where its ground meets the front of the set.
const FLOOR = PAINTINGS.map((P) => P.home[1] * (1 - 1.6));
// How far the world runs on past the picture, in picture heights (it has faded out by FADE).
const FADE = 0.12, OUT_KEEP = 0.45;
const margins = (i) => ({ u: FADE / PAINTINGS[i].aspect, top: FADE, bot: FADE * 1.3 });
const mirror = (x) => (x < 0 ? -x : x > 1 ? 2 - x : x);
// Relative inverse depth (0 far .. 1 near) to metres from home.
const toDist = (i, d) => 1 / lerp(1 / PAINTINGS[i].far, 1 / PAINTINGS[i].near, d);
// A place on a picture (u from the left, t from the top, 0..1) as a point on its picture plane.
const on = (i, u, t) => [(u - 0.5) * W, (1 - t) * HT[i], 0];
// The world point dist metres (along z) from home, on the ray through a place on the picture. s: dist / home distance.
function place(i, u, t, dist) {
  const E = PAINTINGS[i].home, q = on(i, u, t), s = dist / E[2];
  return { p: [E[0] + (q[0] - E[0]) * s, E[1] + (q[1] - E[1]) * s, E[2] - dist], s };
}

// ---------- The scenes: cameras as places to stand inside the world ----------
// eye: [u, t, dist, up]: dist metres from home on the ray through (u, t), then up metres higher;
// look: [u, t, d]: the place looked at, d its relative depth as read off the depth map.
// print: where the scene's archive print sits ([u, t] on the act's picture).
// READ keeps every eye close to home, so the picture itself stays legible and the depth only adds parallax.
const READ = 0.15;
const stand = (i, eye, look) => {
  const det = [look[0], look[1]];   // the detail the scene is about, as authored (the walk goes toward it)
  eye = [lerp(0.5, eye[0], READ * 2), lerp(0.5, eye[1], READ * 2), eye[2] * READ, eye[3] * READ];
  look = [lerp(0.5, look[0], 0.55), lerp(0.5, look[1], 0.7)];   // keep the frame on the picture, never past its edge
  const e = place(i, eye[0], eye[1], eye[2]).p, l = place(i, look[0], look[1], PAINTINGS[i].home[2]).p;   // look at the picture plane, so the frame matches the picture
  return { eye: [e[0], e[1] + eye[3], e[2]], look: l, det };
};
export const SCENES = [
  { ...stand(0, [0.5, 0.52, 3, 0], [0.5, 0.42, 0.05]), act: 0, pic: 0, print: [0.4, 0.56] },         // the village: under the arch of leaves
  { ...stand(0, [0.5, 0.9, 5.5, 1.3], [0.5, 0.6, 0.3]), act: 0, pic: 0, print: null },              // two doors: on the stage between them
  { ...stand(0, [0.65, 0.9, 4, 0.5], [0.82, 0.86, 0.5]), act: 0, pic: 0, print: null, step: 0.8 },   // the petals: Giselle and Loys in the village, further in
  { ...stand(0, [0.62, 0.9, 4, 0.6], [0.18, 0.6, 0.5]), act: 0, pic: 0, print: [0.3, 0.82], step: 0.4 },   // Berthe's warning: a turn to the left, to her cottage
  { ...stand(8, [0.5, 0.9, 4, 0.8], [0.45, 0.55, 0.4]), act: 0, pic: 8, print: [0.8, 0.6] },   // up the road toward the castle: the hunt
  { ...stand(7, [0.5, 0.9, 4, 0.8], [0.5, 0.45, 0.4]), act: 0, pic: 7, print: null },             // the centre of the stage: the harvest
  { ...stand(9, [0.5, 0.9, 4, 0.8], [0.45, 0.6, 0.4]), act: 0, pic: 9, print: [0.2, 0.75] },     // the centre again: the sword, the mad scene
  { ...stand(1, [0.3, 0.95, 3.2, 0.6], [0.08, 0.3, 0.75]), act: 1, pic: 1, print: [0.13, 0.92] },   // the grave and the cross
  { ...stand(5, [0.52, 0.85, 4, 0.8], [0.55, 0.58, 0.4]), act: 1, pic: 5, print: null },           // among the Wilis: the clearing under the trees where they gather, the lake behind
  { ...stand(6, [0.55, 0.85, 4, 0.8], [0.55, 0.52, 0.35]), act: 1, pic: 6, print: null },           // Albrecht and his squire on the path, the cross across the pond
  { ...stand(3, [0.5, 0.88, 4, 0.8], [0.53, 0.55, 0.3]), act: 1, pic: 3, print: [0.62, 0.4] },      // dawn: Giselle in the light of the clearing, Albrecht reaching for her, the cross on the left
];

// ---------- One stage ----------
// Every print is a set on the same stage, in the same place, as on a real stage where the scenery changes and the
// house stays: no corridor between prints. A scene change dissolves one set into mist and gathers the next out of it,
// its paper layers unfolding from the floor like a pop-up book. Around the sets stands the stage box (buildShell): its
// floor, wings, borders and back wall wear the current print, blurred, so from any place on the rails and any turn
// of the view the frame is full.
// The path into the picture: the walk only goes forward. Scenes on the same set are stations deeper along it, STEP
// metres apart, between its paper layers. The next set is placed EXIT metres ahead of the last station of the one
// before, so the walk carries on forward through the dissolve: the old set lifts as the visitor passes into it and
// the new one gathers in front. OFF moves each set to its place on the path; eyes and looks are in world space.
const STEP = 1.8, EXIT = 9;
// Light draws each set as one displaced sheet, which tears when the eye goes in among its layers: it walks a third as deep.
let DEEP = 1;
export const OFF = PAINTINGS.map(() => [0, 0, 0]);
{
  let prev = null, depth = 0;
  SCENES.forEach((sc, j) => {
    const same = prev && SCENES[j - 1].pic === sc.pic;
    depth = same ? depth + (sc.step ?? STEP) : 0;   // a scene may take a shorter step, to keep its figures in front
    if (!same && prev) { const o = OFF[sc.pic]; for (let k = 0; k < 3; k++) o[k] = prev[k] - sc.eye[k] + (k === 2 ? -EXIT : 0); }
    const o = OFF[sc.pic];
    sc.eye = [sc.eye[0] + o[0], sc.eye[1] + o[1], sc.eye[2] + o[2]];
    sc.look = [sc.look[0] + o[0], sc.look[1] + o[1], sc.look[2] + o[2]];
    sc.deep = depth;
    const q = on(sc.pic, sc.det[0], sc.det[1]); sc.D = [q[0] + o[0], q[1] + o[1], q[2] + o[2]];
    prev = [sc.eye[0], sc.eye[1], sc.eye[2] - depth];
  });
}
// How far the view may turn off the rails (radians; inPrint keeps the frame on the print, so these only shape the feel),
// and how far the visitor may walk along it (metres): soft limits,
// so a drag still answers but never looks past the box.
const YAW_MAX = 0.6, PITCH_MAX = 0.3, WALK_MIN = -2.5, WALK_MAX = 3.5;
const soft = (x, m) => m * Math.tanh(x / m);
const tr = (M, o) => mul(M, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, o[0], o[1], o[2], 1]);

// ---------- Light per moment ----------
// tint: the grade over the painting; con: contrast (a power on the graded colour); sun: where the key light comes from
// (shafts in the haze); glow: one soft source.
const n3 = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const LIGHT = {
  day: { tint: [1.04, 1.0, 0.92], con: 1.0, sun: n3([-0.6, 0.7, 0.4]), sunC: [1.0, 0.78, 0.48], amb: [0.09, 0.075, 0.05], dens: 0.4, mist: 0.12, shaft: 0.5, exp: 1.5, bg: [0.02, 0.016, 0.01], sky: 0 },
  dusk: { tint: [0.86, 0.68, 0.66], con: 1.12, sun: n3([-0.7, 0.4, 0.4]), sunC: [0.95, 0.52, 0.32], amb: [0.06, 0.045, 0.05], dens: 0.6, mist: 0.25, shaft: 0.6, exp: 1.5, bg: [0.015, 0.01, 0.012], sky: 0 },
  night: { tint: [0.78, 0.88, 1.16], con: 1.25, sun: n3([0.3, 0.75, -0.6]), sunC: [0.55, 0.68, 1.0], amb: [0.025, 0.032, 0.06], dens: 0.6, mist: 0.36, shaft: 0.75, exp: 1.6, bg: [0.004, 0.006, 0.012], sky: 0 },
  // Dawn: the sun low behind the trees, warm at the horizon and cool above, the mist lifting off the ground.
  dawn: { tint: [1.02, 0.94, 0.9], con: 1.42, sun: n3([0.15, 0.22, -0.96]), sunC: [1.0, 0.66, 0.42], amb: [0.03, 0.036, 0.06], dens: 0.42, mist: 0.16, shaft: 0.85, exp: 1.6, bg: [0.012, 0.01, 0.014], sky: 1 },
};
function mixLight(a, b, t) {
  const o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((x, i) => lerp(x, b[k][i], t)) : lerp(a[k], b[k], t);
  o.sun = n3(o.sun);
  return o;
}

// ---------- The world: depth, colour and the run-on past the picture ----------
function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const A = { paint: 0, fall: 3, fly: 6, wili: 7, drift: 9 };
// position, colour, (seed, motion kind, extra), aQ (paint: s, brush angle, stretch; Wilis: second position), (opacity, size)
const STRIDE = 14;

// The picture's pixels and its depth map (relative inverse depth, snapped at steps) with the local depth range (a
// step detector), read once.
function readImage(img, dimg, idx) {
  const P = PAINTINGS[idx], cw = 1024, ch = Math.round(cw / P.aspect), cv = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(1, 1);
  cv.width = cw; cv.height = ch;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, cw, ch);
  const px = cx.getImageData(0, 0, cw, ch).data;
  const zw = dimg.naturalWidth || dimg.width, zh = dimg.naturalHeight || dimg.height; cv.width = zw; cv.height = zh;
  cx.drawImage(dimg, 0, 0); const dd = cx.getImageData(0, 0, zw, zh).data;
  const z = new Float32Array(zw * zh), e = new Float32Array(zw * zh);
  for (let k = 0; k < zw * zh; k++) z[k] = dd[k * 4] / 255;
  for (let y = 0; y < zh; y++) for (let x = 0; x < zw; x++) {
    let mn = 1, mx = 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const v = z[clamp(y + b, 0, zh - 1) * zw + clamp(x + a, 0, zw - 1)]; mn = Math.min(mn, v); mx = Math.max(mx, v); }
    e[y * zw + x] = mx - mn;
  }
  // The map holds 8 bits: away from depth steps, an edge-aware blur turns its terraces back into smooth slopes.
  const zs = Float32Array.from(z);
  for (let y = 0; y < zh; y++) for (let x = 0; x < zw; x++) {
    const k = y * zw + x, c = z[k]; if (e[k] > 0.1) continue;
    let sum = 0, n = 0;
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const v = z[clamp(y + b, 0, zh - 1) * zw + clamp(x + a, 0, zw - 1)]; if (Math.abs(v - c) < 0.035) { sum += v; n++; } }
    zs[k] = sum / n;
  }
  return { px, cw, ch, z: zs, e, zw, zh };
}
const mapAt = (im, m, u, t) => m[clamp(Math.floor(t * im.zh), 0, im.zh - 1) * im.zw + clamp(Math.floor(u * im.zw), 0, im.zw - 1)];
const colAt = (im, u, t) => { const x = clamp(Math.floor(u * im.cw), 0, im.cw - 1), y = clamp(Math.floor(t * im.ch), 0, im.ch - 1), o = (y * im.cw + x) * 4; return [im.px[o] / 255, im.px[o + 1] / 255, im.px[o + 2] / 255]; };

// The world at a place on the picture, inside it or past its edges: the point, its s, how much of it shows (op: 1 on
// the picture, fading to 0 FADE picture heights out, a little dimmer far back) and its depth step (edge).
// Pop-up: the print's depth gathered into a few paper layers standing one behind another, each keeping a little of
// its own relief; between two layers the paper steps back (the Light mesh tears there, the splats shrink).
const LAYERS = 5, POP = 0.55;
const popup = (d) => { const x = d * LAYERS, k = Math.floor(x), f = x - k; return lerp(d, (k + smoothstep(0.25, 0.75, f)) / LAYERS, POP); };
function worldAt(im, i, u, t, jit = 1) {
  const uc = mirror(u), tc = mirror(t), d = popup(mapAt(im, im.z, uc, tc));
  let w = place(i, u, t, toDist(i, d) * jit);
  if (t > 1) {   // below the picture the ground runs on toward the walker: the bottom row's height, held level
    const E = PAINTINGS[i].home, b = place(i, u, 1, toDist(i, mapAt(im, im.z, uc, 0.998))), qy = (1 - t) * HT[i];
    const s = (E[1] - b.p[1]) / (E[1] - qy);
    if (s > 0 && s < b.s) w = place(i, u, t, s * E[2]);
  }
  const out = Math.hypot(Math.max(0, -u, u - 1) * PAINTINGS[i].aspect, Math.max(0, -t, t - 1));
  const op = (1 - smoothstep(0, FADE, out)) * (1 - 0.35 * smoothstep(0.03, 0, d));
  return { p: w.p, s: w.s, op, edge: mapAt(im, im.e, uc, tc), d };
}

// Stratified samples over the picture and past it (a jittered grid, so no clumps and no gaps at home; sparser and
// bigger outside). Each takes the colour under it, its place in the volume, the brush direction (along the edge,
// across the luminance gradient) and how much it stretches along it.
function sampleImage(im, idx) {
  const P = PAINTINGS[idx], r = rng(1841 + idx), a = [], M = margins(idx);
  const lum = (x, y) => { x = clamp(x, 0, im.cw - 1); y = clamp(y, 0, im.ch - 1); const o = (y * im.cw + x) * 4; return (0.3 * im.px[o] + 0.59 * im.px[o + 1] + 0.11 * im.px[o + 2]) / 255; };
  const gx = Math.round(Math.sqrt(P.n * P.aspect)), gy = Math.round(P.n / gx);
  let nIn = 0;
  for (let j = Math.floor(-M.top * gy); j < Math.ceil((1 + M.bot) * gy); j++) for (let i = Math.floor(-M.u * gx); i < Math.ceil((1 + M.u) * gx); i++) {
    const u = (i + r()) / gx, t = (j + r()) / gy, inside = u >= 0 && u <= 1 && t >= 0 && t <= 1;
    if (!inside && r() > OUT_KEEP) continue;
    const w = worldAt(im, idx, u, t, 1 + (r() - 0.5) * 0.03);
    if (w.op < 0.02 || w.s < 0.1) continue;
    const uc = mirror(u), tc = mirror(t), c = colAt(im, uc, tc), v = 1 - tc;
    const x = Math.floor(uc * im.cw), y = Math.floor(tc * im.ch), d = 2;
    const sx = lum(x + d, y - d) + 2 * lum(x + d, y) + lum(x + d, y + d) - lum(x - d, y - d) - 2 * lum(x - d, y) - lum(x - d, y + d);
    const sy = lum(x - d, y + d) + 2 * lum(x, y + d) + lum(x + d, y + d) - lum(x - d, y - d) - 2 * lum(x, y - d) - lum(x + d, y - d);
    const mag = Math.hypot(sx, sy), step = w.edge > 0.07 && t <= 1;
    const ang = Math.atan2(sy, sx) + Math.PI / 2, an = step ? 1 : clamp(1 - mag * 1.6, 0.4, 1);
    const L = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], green = c[1] > c[0] * 1.02 && c[1] > c[2] * 1.1;
    const size = (inside ? 1 : 1 / Math.sqrt(OUT_KEEP)) * (step ? 0.55 : 1);
    a.push(w.p[0], w.p[1], w.p[2], c[0], c[1], c[2], r() * 100, A.paint,
      w.d < 0.04 ? 0.05 : (green ? 0.6 : 0.15) * (0.4 + v) * (L > 0.1 ? 1 : 0.3), w.s, ang, an, w.op, size);
    if (inside) nIn++;
  }
  return { a, nIn };
}

// The same volume as a displaced grid (Light, and the far fill under the splats in Full). Per vertex: position, the
// picture place (u, t), (opacity, tear): tear grows where neighbouring vertices sit at very different distances.
const MX = 320, MY = 192;   // under 65,536 vertices (16-bit indices)
function buildMesh(im, idx) {
  const M = margins(idx), E = PAINTINGS[idx].home, v = new Float32Array(MX * MY * 7), dist = new Float32Array(MX * MY);
  for (let y = 0; y < MY; y++) for (let x = 0; x < MX; x++) {
    const u = lerp(-M.u, 1 + M.u, x / (MX - 1)), t = lerp(-M.top, 1 + M.bot, y / (MY - 1)), w = worldAt(im, idx, u, t), k = y * MX + x;
    v.set([w.p[0], w.p[1], w.p[2], u, t, w.op, 0], k * 7);
    dist[k] = Math.hypot(w.p[0] - E[0], w.p[1] - E[1], w.p[2] - E[2]);
  }
  for (let y = 0; y < MY; y++) for (let x = 0; x < MX; x++) {
    const k = y * MX + x; let m = 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + a, yy = y + b; if (xx < 0 || yy < 0 || xx >= MX || yy >= MY) continue;
      const o = dist[yy * MX + xx]; m = Math.max(m, Math.abs(o - dist[k]) / Math.min(o, dist[k]));
    }
    v[k * 7 + 6] = clamp(m / 0.3, 0, 1);
  }
  const ix = new Uint16Array((MX - 1) * (MY - 1) * 6);
  let n = 0;
  for (let y = 0; y < MY - 1; y++) for (let x = 0; x < MX - 1; x++) { const k = y * MX + x; ix.set([k, k + 1, k + MX, k + 1, k + MX + 1, k + MX], n); n += 6; }
  return { v, ix };
}

// The glow set: mist on the ground, fireflies, petals, and in Act II the Wilis as veiled columns of mist. G: where the
// stage floor of the act's volume lies, so the glow stands on it.
function buildGlow(idx) {
  const a = [], r = rng(77 + idx), G = idx === 0 ? [0, 2.1, 2.5] : [0, 2.0, 2.5];
  const add = (p0, c, k0, anim, ex = 0, q0 = p0) => {
    const k = Math.pow(k0, 0.6), p = p0.map((x, i) => x + G[i]), q = anim === A.wili ? q0.map((x, i) => x + G[i]) : q0;
    a.push(p[0], p[1], p[2], c[0] * k, c[1] * k, c[2] * k, r() * 100, anim, ex, q[0], q[1], q[2], 1, 1);
  };
  if (idx === 0) {
    for (let i = 0; i < 320; i++) add([(r() - 0.5) * 14, 0.5 + r() * 2, 1 - r() * 8], r() < 0.6 ? [1, 0.94, 0.82] : [0.95, 0.8, 0.4], 0.5, A.fall, 4 + r() * 4);
    for (let i = 0; i < 1800; i++) add([(r() - 0.5) * 20, r() * 1.2, 2 - r() * 16], [0.9, 0.8, 0.6], 0.04, A.drift);
    return a;
  }
  for (let i = 0; i < 2800; i++) add([(r() - 0.5) * 20, r() * 1.2, 2.5 - r() * 18], [0.6, 0.7, 0.92], 0.05, A.drift);
  for (let i = 0; i < 240; i++) add([(r() - 0.5) * 14, 0.6 + r() * 3, 2 - r() * 10], [0.86, 0.95, 1.0], 1.8, A.fly);
  // The Wilis: no limbs, a column of mist and a long veil from the crown, each a little different, never in a row.
  // aP: scattered among the graves and trees; aQ: drifting on a long diagonal (dawn). In between, at Myrtha's scene,
  // the shader moves each figure whole onto a ring round her (uRing).
  const place3 = (o, yaw, s, x, y, z) => { const c = Math.cos(yaw), sn = Math.sin(yaw); return [o[0] + (x * c + z * sn) * s, o[1] + y * s, o[2] + (-x * sn + z * c) * s]; };
  a.figA = [];
  for (let fig = 0; fig < 13; fig++) {
    const giselle = fig === 12, t = fig / 11;
    const PA = giselle ? [3.6, 0.6, 0.9] : [lerp(-6.5, 6.0, (fig * 0.618) % 1), 0.7 + r() * 0.6, 1.4 - r() * 2.4];
    a.figA.push(PA[0] + G[0], PA[1] + G[1], PA[2] + G[2]);   // where each figure stands, for Myrtha's ring
    const PB = giselle ? [2.6, 0.6, 1.2] : [lerp(-6.0, 3.0, t), 0.9 + t * 0.2 + r() * 0.2, lerp(-0.8, 1.6, t)];
    const s = (fig === 0 ? 1.15 : 0.9 + 0.2 * r()) * 1.35, lean = (r() - 0.5) * 0.3, veil = 0.8 + 0.6 * r(), k0 = 0.7 + 0.5 * r();
    const yawA = (r() - 0.5) * 1.2, yawB = 0.9 + (r() - 0.5) * 0.3;
    const put = (x, y, z, k, fl, trail) => add(place3(PA, yawA, s, x, y, z), [0.78, 0.88, 1.0], k * k0, A.wili, fig + clamp(fl, 0, 0.95), place3(PB, yawB, s, x, y, z - trail));
    for (let i = 0; i < 380; i++) { const t2 = r(), rad = (0.07 + 0.32 * (1 - t2) ** 2) * Math.sqrt(r()), an = r() * TAU; put(Math.cos(an) * rad + lean * t2, t2 * 1.68, Math.sin(an) * rad * 0.8, 0.1 + 0.1 * t2, 0.15 + 0.75 * (1 - t2), 0.35 * (1 - t2)); }
    for (let i = 0; i < 40; i++) { const an = r() * TAU, b = r() * TAU, rr = 0.08 * Math.cbrt(r()); put(lean + Math.cos(an) * Math.sin(b) * rr, 1.66 + Math.cos(b) * rr, Math.sin(an) * Math.sin(b) * rr, 0.28, 0.05, 0); }
    for (let i = 0; i < 480 * veil; i++) { const uu = r() * 2 - 1, v = r(); put(uu * (0.12 + 0.42 * v) + lean * (1 - v), 1.78 - v * 1.66, -0.08 - 0.35 * v * v - 0.04 * uu * uu, 0.08 + 0.06 * (1 - v), 0.35 + 0.6 * v, 0.9 * v * v); }
  }
  return a;
}

// Everything a print needs, built off the main thread (js/build-worker.js), so the gate and the walk never stall.
// im keeps only what worldAt reads; paint is the packed splat cloud (uploaded only in Full).
export function buildPrint(img, dimg, i) {
  const im = readImage(img, dimg, i), mesh = buildMesh(im, i), s = sampleImage(im, i), pk = pack(s.a, 7 + i);
  return { im: { z: im.z, e: im.e, zw: im.zw, zh: im.zh, cw: im.cw, ch: im.ch }, mesh, paint: { data: pk.data, n: pk.n, nIn: s.nIn } };
}


// The stage box: floor, wings, borders and back wall as one closed grid round every set and every camera. It carries
// no picture of its own: each vertex takes the colour of the current print seen from the print's home, blurred deep,
// so the print runs on into the box as its own light and colour, never as a doubled object.
const BOX = { x: 40, y0: -25, y1: 40, z0: -75, z1: 35 }, BN = 24;
function buildShell() {
  const v = [], ix = [];
  const face = (o, a, b) => {
    const base = v.length / 3;
    for (let j = 0; j <= BN; j++) for (let i = 0; i <= BN; i++) v.push(o[0] + a[0] * i / BN + b[0] * j / BN, o[1] + a[1] * i / BN + b[1] * j / BN, o[2] + a[2] * i / BN + b[2] * j / BN);
    for (let j = 0; j < BN; j++) for (let i = 0; i < BN; i++) { const k = base + j * (BN + 1) + i; ix.push(k, k + 1, k + BN + 1, k + 1, k + BN + 2, k + BN + 1); }
  };
  const { x, y0, y1, z0, z1 } = BOX, X = 2 * x, Y = y1 - y0, Z = z1 - z0;
  face([-x, y0, z0], [X, 0, 0], [0, Y, 0]);   // back wall
  face([-x, y0, z1], [X, 0, 0], [0, Y, 0]);   // the house side
  face([-x, y0, z0], [0, 0, Z], [0, Y, 0]);   // wings
  face([x, y0, z0], [0, 0, Z], [0, Y, 0]);
  face([-x, y0, z0], [X, 0, 0], [0, 0, Z]);   // floor
  face([-x, y1, z0], [X, 0, 0], [0, 0, Z]);   // borders
  return { v: new Float32Array(v), ix: new Uint16Array(ix) };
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
// Weighted blending: nearer surfaces outweigh farther ones by distance from the eye, so where they overlap the front
// one wins instead of the two averaging into a ghost.
const WT = 'float wt(float d) { return clamp(pow(12.0 / max(d, 0.1), 3.0), 0.05, 400.0); }';
// Act I is hand-coloured, the way prints of the 1840s were sold: loose watercolour washes laid over the engraved lines
// (sky blue above, leaf greens through the middle, warm earth below, ochre and rose patches for costumes and flowers).
// The ink stays dark because the wash multiplies the paper; a print that already has colour keeps its own.
const HAND = `
uniform highp float uLT;   // Act I clock: cloud shadows pass over the print
float hn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5);
  float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5), d = fract(sin(dot(i + 1.0, vec2(127.1, 311.7))) * 43758.5);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
vec3 hand(vec3 c, vec2 u, float k) {
  if (k <= 0.0) return c;
  float l = dot(c, vec3(0.3, 0.59, 0.11)), sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
  float n = hn(u * vec2(6.0, 5.0)) * 0.65 + hn(u * vec2(15.0, 13.0) + 3.1) * 0.35, m = hn(u * vec2(3.0, 2.5) + 7.7);
  vec3 sky = vec3(0.70, 0.80, 0.92), leaf = mix(vec3(0.46, 0.62, 0.30), vec3(0.32, 0.50, 0.34), n);
  vec3 earth = mix(vec3(0.78, 0.62, 0.40), vec3(0.62, 0.50, 0.34), n), dress = mix(vec3(0.92, 0.74, 0.40), vec3(0.90, 0.56, 0.52), m);
  // Mid tones (foliage, figures, ground) take the washes; bright open paper stays a warm cream, a little blue in the
  // sky; the deep ink stays ink. The height only leans the choice, so the colour follows the drawing more than a band.
  float lower = clamp(smoothstep(0.45, 0.95, u.y) + (n - 0.5) * 0.6, 0.0, 1.0);
  vec3 w = mix(leaf, earth, lower);
  w = mix(w, dress, 0.8 * smoothstep(0.6, 0.76, m) * smoothstep(0.3, 0.55, u.y));
  w = mix(vec3(dot(w, vec3(0.3, 0.59, 0.11))), w, 0.75);
  vec3 paper = mix(vec3(1.02, 0.96, 0.84), sky * 1.18, (1.0 - smoothstep(0.15, 0.4, u.y)) * 0.6);
  float mid = smoothstep(0.08, 0.32, l) * (1.0 - smoothstep(0.62, 0.9, l));
  vec3 tinted = l * mix(mix(vec3(1.0), paper, smoothstep(0.55, 0.9, l)), w * 1.3, mid);
  return mix(c, tinted, k * (1.0 - smoothstep(0.06, 0.2, sat)));
}
// Living print (Act I): cloud shadows drift across the field, a warm sun patch follows them.
vec3 live(vec3 c, vec2 u, float k) {
  if (k < 0.01) return c;
  vec2 m = u * vec2(2.2, 1.6) + vec2(uLT * 0.035, uLT * 0.008);
  float cl = hn(m) * 0.65 + hn(m * 2.3 + 4.1) * 0.35;
  float sh = smoothstep(0.42, 0.72, cl);
  vec3 sun = c * vec3(1.06, 1.03, 0.94);
  return mix(c, mix(sun, c * vec3(0.8, 0.84, 0.92), sh), k * 0.8);
}
`;
const PV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aC; layout(location=2) in vec3 aS; layout(location=3) in vec3 aQ;   // aS: seed, motion kind, extra
layout(location=4) in vec2 aO;   // paint: opacity (the fade past the picture), size
uniform mat4 uVP; uniform vec3 uEye, uHome;
uniform vec2 uCanvas;   // the picture's width and height in metres
uniform vec3 uFigA[13]; uniform float uRing;
uniform float uFloor, uLift, uPathA, uMad, uLive, uT, uMotion, uSize, uForm, uArrive, uWili, uWiliB, uScatter, uPaint, uFocal, uSpacing, uTexW;
out vec3 vC; out float vO, vF;
out vec2 vUV, vR, vAng; out float vAn, vLod;
float h1(float n) { return fract(sin(n * 91.345) * 47453.21); }
${WT}
void main() {
  float seed = aS.x, ex = aS.z, t = uT, L = 1.0, sz = 1.0;
  vUV = vec2(0.0); vR = vec2(0.0); vAng = vec2(1.0, 0.0); vAn = 1.0; vLod = 0.0; vF = 1.0;
  int k = int(aS.y + 0.5);
  vec3 p = aP;
  if (k == 0) {            // paint: where on the picture this splat came from, then leaves stir, points drift and shimmer
    vec3 q = uHome + (aP - uHome) / aQ.x;
    vUV = vec2(q.x / uCanvas.x + 0.5, 1.0 - q.y / uCanvas.y);
    vAng = vec2(cos(aQ.y), sin(aQ.y)); vAn = aQ.z;
    float w = sin(t * 0.8 + p.x * 0.5 + p.y * 0.7) + 0.5 * sin(t * 1.9 + seed * 9.0);
    p.x += w * 0.025 * ex * aQ.x * uMotion; p.y += w * 0.012 * ex * aQ.x * uMotion;
    p += vec3(sin(t * 0.23 + seed * 5.0), sin(t * 0.31 + seed * 7.0), 0.0) * 0.012 * aQ.x * uMotion;
    vec3 dir = vec3(h1(seed + 1.1) - 0.5, h1(seed + 2.3) - 0.3, h1(seed + 3.7) - 0.5);
    p += dir * uScatter * (0.3 + 1.6 * h1(seed + 4.4));
    L = 1.0 + 0.14 * uMotion * sin(t * 1.7 + seed * 37.0) * step(0.85, h1(seed + 9.1));
    if (uLive > 0.0) {   // Act I: a gust rolls across the picture every few seconds, bending the upper (leafy) part most
      float gx = fract(t * 0.06) * 1.8 - 0.4, g = exp(-pow((vUV.x - gx) * 3.5, 2.0));
      float top = 1.0 - smoothstep(0.15, 0.7, vUV.y), fl = 0.5 + h1(seed + 6.6);
      p.x += g * top * fl * 0.07 * aQ.x * uLive * uMotion;
      p.y += g * top * fl * 0.025 * aQ.x * uLive * uMotion * sin(t * 4.0 + seed * 20.0);
      L *= 1.0 + 0.12 * g * top * uLive * uMotion;
    }
    if (uMad > 0.0) {    // the mad scene: the print loses its hold. Fits come and go; in a fit the lines tremble, bands of the
                         // picture slip sideways, and a quarter of the points drift off as a double, as if seen through tears.
      float fit = 0.25 + 0.75 * pow(max(0.0, sin(t * 0.45)), 6.0), m = uMad * uMotion * aQ.x;
      p.xy += vec2(sin(t * 23.0 + seed * 91.0), sin(t * 19.0 + seed * 57.0)) * 0.012 * m * fit;
      float band = floor(vUV.y * 22.0), jump = floor(t * 3.0);
      p.x += (h1(band * 7.1 + jump) - 0.5) * 0.16 * m * fit * step(0.72, h1(band + jump * 3.3));
      float twin = step(h1(seed + 12.7), 0.25);
      p.x += twin * sin(t * 0.37) * 0.22 * m;
      L *= mix(1.0, 0.55, twin * uMad) * (1.0 + 0.25 * fit * uMad * step(0.9, h1(seed + 5.5)));
    }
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
    if (uRing > 0.001) {   // Myrtha's ring: she stands at the centre, the Wilis close round her in a slow circle, Giselle beside her
      vec3 C = vec3(0.8, 2.75, 0.4);
      float an = fig / 11.0 * 6.2832 + t * 0.12 * uMotion, ring = smoothstep(0.0, 1.0, clamp(uRing * 1.5 - h1(fig + 3.3) * 0.5, 0.0, 1.0));
      vec3 at = fig < 0.5 ? C + vec3(0.0, 0.1, -0.6) : fig > 11.5 ? C + vec3(0.7, 0.0, 0.2) : C + vec3(cos(an) * 3.1, 0.0, sin(an) * 1.9);
      p = mix(p, aP - uFigA[int(fig + 0.5)] + at, ring);
    }
    float st = fig > 11.5 ? 0.62 : 0.04 + fig * 0.025, rise = smoothstep(st, st + 0.3, uWili);
    p.x += sin(t * 0.9 + p.y * 2.0 + seed * 3.0) * 0.14 * fl * uMotion;
    p.z += cos(t * 0.7 + p.y * 1.6 + fig) * 0.12 * fl * uMotion;
    p.y += 0.05 * sin(t * 0.6 + fig * 1.7) * uMotion - (1.0 - rise) * 1.3;
    float breath = 0.5 + 0.5 * sin(t * (0.35 + 0.2 * h1(fig + 0.5)) + fig * 2.1 + p.y * 1.5);
    L = rise * mix(1.0, 0.3 + 0.7 * breath, uMotion) * (0.5 + 0.5 * h1(seed * 3.1)); sz = 1.6;
  } else if (k == 10) {    // the path's world: the wind bends the tops, everything fades into the dark with distance
    p.y += uLift;   // its ground sits a walker's height under the eye, whatever the print's scale
    p.x += sin(t * 0.9 + p.z * 0.25 + seed * 2.0) * 0.14 * ex * uMotion;
    p.z += cos(t * 0.7 + p.x * 0.2 + seed) * 0.06 * ex * uMotion;
    float dd = distance(p, uEye);
    L = 3.2 * uPathA * (1.0 - smoothstep(30.0, 75.0, dd)) * smoothstep(0.6, 2.2, dd) * (0.9 + 0.1 * sin(t * 1.3 + seed * 17.0) * uMotion); sz = 2.6 * aQ.x;
  } else if (k == 9) {     // mist drifts along the ground
    p += vec3(sin(t * 0.13 + seed * 40.0), 0.15 * sin(t * 0.21 + seed * 13.0), cos(t * 0.11 + seed * 27.0)) * 1.0;
    L = 0.6 + 0.4 * sin(t * 1.0 + seed * 30.0) * uMotion; sz = 3.0;
  }
  // The act forms out of drifting dust, and lifts back into it when the other act takes over.
  float sc = 1.0 - uForm;
  if (sc > 0.001) {
    if (k == 0) {
      // A set's paper layers fold down onto the stage floor as it goes and unfold from it as it comes, like a pop-up
      // page; each point keeps its own layer, so the fold moves whole sheets.
      float fold = smoothstep(0.0, 1.0, sc) * 1.3, h = p.y - uFloor;
      p.y = uFloor + h * cos(fold); p.z -= h * sin(fold);
    }
    vec3 dir = normalize(vec3(h1(seed + 1.1) - 0.5, h1(seed + 2.3) * 0.8, h1(seed + 3.7) - 0.5) + 1e-3);
    p += dir * sc * sc * (1.0 + 3.0 * h1(seed + 4.4)) + vec3(0.0, sc * 0.8, 0.0);   // the dust it turns into
  }
  // The curtain lands: the world starts gathered round the walker and spreads out to its places.
  if (uArrive > 0.001) {
    float a = smoothstep(0.0, 1.0, uArrive * 1.5 - h1(seed + 5.5) * 0.5);
    vec3 d = p - uEye, sw = vec3(sin(seed * 7.0), cos(seed * 3.0), sin(seed * 5.0)) * 1.5;
    p = mix(p, uEye + d * 0.22 + sw, a);
    L *= 1.0 + 1.5 * a;
  }
  gl_Position = uVP * vec4(p, 1.0);
  float wc = max(gl_Position.w, 0.4), ps;
  if (k == 0) {
    // A splat as wide as about two sample spacings at its depth, stretched along the brush (the same area either way).
    float dw = uSpacing * aQ.x * aO.y / sqrt(vAn);
    ps = clamp(dw * uFocal / wc, 1.0, 64.0);
    dw = ps * wc / uFocal;                                       // what is actually drawn, if the size was capped
    vR = vec2(0.5 * dw / (aQ.x * uCanvas.x), 0.5 * dw / (aQ.x * uCanvas.y));
    vLod = log2(max(2.0 * vR.x * uTexW / ps, 1.0));             // texels per pixel: the mip that keeps it crisp
    // Past the picture's edge the mirrored run-on is only foliage and haze: a deep mip and dimmer, so no object (the
    // cross, a figure, a word) is ever seen doubled in its own mirror image.
    float outD = max(max(-vUV.x, vUV.x - 1.0), max(-vUV.y, vUV.y - 1.0));
    vLod += clamp(outD * 150.0, 0.0, 6.0);
  } else {
    ps = clamp(uSize * sz / wc, 1.0, 8.0);
  }
  gl_PointSize = ps;
  float vis = uForm * min(1.0, ps);   // below a pixel a point dims instead of shrinking
  if (k == 0) {
    // Past the picture the world fades into darkness (colour) and thins (coverage); close to the eye it dissolves, so
    // the walker passes through leaves instead of into a wall.
    float op = aO.x, nf = smoothstep(1.2, 4.5, gl_Position.w) * (1.0 - smoothstep(30.0, 64.0, ps));   // near and oversized splats fade, so walking in passes through the picture instead of into blots
    vC = aC; vF = sqrt(op) * L * (1.0 - 0.2 * smoothstep(0.0, 0.18, max(max(-vUV.x, vUV.x - 1.0), max(-vUV.y, vUV.y - 1.0))));
    // Seen from the side a print is only a relief: it dissolves as the view turns away from its own eye line, and the
    // path's world of points takes over.
    float ax = dot(normalize(p - uEye), normalize(p - uHome));
    vO = vis * nf * sqrt(op) * wt(gl_Position.w) * smoothstep(0.8, 0.94, ax);
  } else {
    vC = aC * L * vis; vO = vis;
  }
}`;
// Paint splats: an elliptical Gaussian along the brush, each pixel taking the picture under it (a touch of the splat's
// own colour keeps it painterly); colour weighted by coverage, alpha the coverage, so the print divides back to the
// picture's true colours however many overlap. Glow points: plain additive light.
const PF = `#version 300 es
precision mediump float;
uniform highp float uPaint; uniform sampler2D uTex; uniform float uHand;
in vec3 vC; in float vO, vF; in vec2 vUV, vR, vAng; in float vAn, vLod;
out vec4 o;
${HAND}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  if (uPaint > 0.5) {
    vec2 a = vec2(dot(q, vAng), dot(q, vec2(-vAng.y, vAng.x)) / vAn);
    float r = dot(a, a); if (r > 1.0) discard;
    float e = exp(-r * 3.0) * vO;
    vec3 c = live(hand(mix(textureLod(uTex, vUV + q * vR, vLod).rgb, vC, 0.12), vUV, uHand), vUV, uHand);
    o = vec4(c * e * vF, e);
  } else {
    float r = dot(q, q); if (r > 1.0) discard;
    o = vec4(vC * exp(-r * 2.5), 0.0);
  }
}`;
// The mesh: the volume as one displaced grid. uFlat > 0: every vertex pushed back onto one far surface (the blurred fill
// under the splats in Full, whatever a step uncovers); 0: the true depths (Light), torn where the tear passes uCull.
const LV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec2 aUV; layout(location=2) in vec2 aE;
uniform mat4 uVP; uniform vec3 uHome, uEye; uniform vec2 uCanvas; uniform float uFlat, uWind;
uniform sampler2D uTex;
out vec2 vT; out float vOp, vTear, vW;
void main() {
  vT = aUV; vOp = aE.x; vTear = aE.y;
  vec3 p = aP;
  // Wind (comment 66e): the dark masses of the print above the ground (leaves, branches) sway in slow gusts; the
  // ground, the sky and the torn edges stay still.
  if (uWind > 0.0) {
    float lum = dot(textureLod(uTex, aUV, 3.0).rgb, vec3(0.3, 0.59, 0.11));
    float leaf = smoothstep(0.62, 0.3, lum) * smoothstep(0.92, 0.5, aUV.y) * (1.0 - aE.y);
    float gust = 0.45 + 0.55 * smoothstep(-0.3, 0.9, sin(uWind * 0.31 + aP.x * 0.06));
    float sway = sin(uWind * 1.35 + aP.x * 0.35 + aP.y * 0.6) * 0.6 + sin(uWind * 3.1 + aP.x * 1.3 + aP.y) * 0.4;
    p.x += leaf * gust * sway * 0.07 * (1.2 - aUV.y);
    p.y += leaf * gust * sin(uWind * 2.2 + aP.x * 0.9) * 0.025;
  }
  if (uFlat > 0.0) { vec3 q = vec3((aUV.x - 0.5) * uCanvas.x, (1.0 - aUV.y) * uCanvas.y, 0.0); p = uHome + (q - uHome) * uFlat; }
  gl_Position = uVP * vec4(p, 1.0); vW = gl_Position.w;
  vOp *= smoothstep(0.8, 0.94, dot(normalize(p - uEye), normalize(p - uHome)));   // off axis the relief dissolves
}`;
const LF = `#version 300 es
precision mediump float;
uniform sampler2D uTex; uniform float uWt, uBias, uCull, uHand;
in vec2 vT; in float vOp, vTear, vW; out vec4 o;
${WT}
${HAND}
void main() {
  if (vTear > uCull) discard;
  float f = sqrt(vOp), w = wt(vW) * uWt * f * smoothstep(0.5, 2.2, vW);
  float outD = max(max(-vT.x, vT.x - 1.0), max(-vT.y, vT.y - 1.0));
  vec3 c = live(hand(texture(uTex, vT, uBias + clamp(outD * 150.0, 0.0, 6.0)).rgb, vT, uHand), vT, uHand) * (1.0 - 0.2 * smoothstep(0.0, 0.18, outD));   // the run-on: blurred, never a mirrored object
  o = vec4(c * w * f, w);
}`;
const SV = `#version 300 es
layout(location=0) in vec3 aP;
uniform mat4 uVP; uniform vec3 uHome; uniform vec2 uCanvas;
out vec2 vT;
void main() {
  // The print as seen from its home, run on past its edges: anything beside or behind home folds back in front of it.
  vec3 d = aP - uHome; float dz = min(d.z, -0.35 * length(d));
  vec2 q = uHome.xy + d.xy * (uHome.z / -dz);
  vT = vec2(q.x / uCanvas.x + 0.5, 1.0 - q.y / uCanvas.y);
  gl_Position = uVP * vec4(aP, 1.0);
}`;
const SF = `#version 300 es
precision mediump float;
uniform sampler2D uTex; uniform float uWt, uHand;
in vec2 vT; out vec4 o;
${HAND}
void main() {
  vec2 m = 1.0 - abs(1.0 - mod(vT, 2.0));   // mirrored, as the texture wraps
  vec3 c = live(hand(textureLod(uTex, vT, 7.0).rgb, m, uHand), m, uHand) * 0.8;
  o = vec4(c * uWt, uWt);
}`;
const FS = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const ZF = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(0.0); }`;
// Haze through the world: a march out to 40 m (steps denser near the eye), a mist layer on the ground, value noise for
// the banks; the key light falls through a branch gobo, so it shows as shafts. Far off it thickens into the darkness
// the world fades into.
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
  float h = max(p.y - 2.0, 0.0);
  float lay = uMist * exp(-h / 1.1) + 0.2 * exp(-h / 5.0);
  vec3 q = p * vec3(0.2, 0.4, 0.2) + vec3(uTime * 0.05, 0.0, uTime * 0.03);
  float n = vnoise(q) * 0.6 + vnoise(q * 2.7) * 0.4;
  return lay * (0.15 + 1.5 * n * n) * uDens * smoothstep(-45.0, -30.0, p.z) * smoothstep(15.0, 11.0, p.z);
}
void main() {
  vec2 ndc = gl_FragCoord.xy / uRes * 2.0 - 1.0;
  ndc.x += uShift;   // the lens shift that keeps the subject clear of a side panel
  vec3 rd = normalize(uFw + uR * ndc.x * uTan.x + uU * ndc.y * uTan.y);
  float mu = max(dot(rd, uSun), 0.0), T = 1.0;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));   // interleaved jitter
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    if (float(i) >= uSteps) break;
    float x = (float(i) + j) / uSteps, dt = max(80.0 * x / uSteps, 0.3);
    vec3 p = uEye + rd * (0.3 + 40.0 * x * x);
    float de = dens(p);
    vec2 g2 = p.xz + uSun.xz / max(uSun.y, 0.25) * (10.0 - p.y);
    float gobo = smoothstep(0.42, 0.75, vnoise(vec3(g2 * 0.45, 1.0)) * 0.65 + vnoise(vec3(g2 * 1.5, 5.0)) * 0.35);
    vec3 g = p - uGlowP;
    vec3 c = uAmb + uSunC * (0.05 + uShaft * gobo * (0.3 + 1.3 * pow(mu, 4.0))) + uGlowC / (1.0 + dot(g, g) * 0.05);
    acc += T * de * c * dt * 0.03; T *= exp(-de * dt * 0.035);
  }
  o = vec4(acc, T);
}`;
// The print: the picture's mean colour where its splats cover, graded by the light of the moment (tint, then a
// contrast power that deepens the night), the haze over it, rolled off below white, a vignette and a fixed grain.
const CF = `#version 300 es
precision highp float;
uniform sampler2D uPts, uFogT; uniform vec2 uRes, uPtsSize, uFogSize; uniform float uFd;
uniform vec3 uTint, uBg; uniform float uExp, uGrain, uVig, uFade, uCon, uSky, uNight, uCloud;
out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 f = texture(uFogT, gl_FragCoord.xy / (uFd * uFogSize));
  vec4 pts = texture(uPts, gl_FragCoord.xy / uPtsSize);
  vec3 paint = pts.rgb / max(pts.a, 1e-4);
  vec3 g = paint * uTint;
  float l = dot(g, vec3(0.3, 0.59, 0.11));
  g = mix(vec3(l), g, 1.0 + 0.25 * (uTint.r - uTint.b));   // warm light lifts the colour, cold light drains it
  g = pow(max(g, 0.0), vec3(uCon)) * (1.0 + 0.35 * (uCon - 1.0));
  // Dawn: only the bright sky takes the light, warm at the horizon and cool above, so the trees and the cross stay
  // dark silhouettes against it.
  if (uSky > 0.0) {
    float sky = smoothstep(0.16, 0.55, l);
    vec3 grade = mix(vec3(1.4, 0.95, 0.68), vec3(0.8, 0.92, 1.2), smoothstep(0.3, 0.85, uv.y));
    float band = exp(-pow((uv.y - 0.36) / 0.15, 2.0));
    g = mix(g, g * grade + vec3(0.34, 0.16, 0.06) * band, uSky * sky);
  }
  // Night (comment 66e): thin clouds pass the moon, so slow soft shadows drift across the forest from the left.
  if (uNight > 0.0) {
    vec2 q = uv * vec2(1.6, 1.0) + vec2(-uCloud * 0.022, uCloud * 0.004);
    float cl = vnoise(q * 1.7) * 0.65 + vnoise(q * 4.1 + 3.7) * 0.35;
    g *= 1.0 - uNight * 0.15 * smoothstep(0.45, 0.8, cl);
  }
  // Coverage: thin cover (the fading run-on past the picture) sinks into the ground colour, the darkness.
  vec3 c = mix(uBg, g * 1.25, 1.0 - exp(-pts.a * 40.0)) * f.a + f.rgb;
  c = 1.0 - exp(-c * uExp);
  c *= 1.0 - uVig * smoothstep(0.4, 1.1, length((uv - 0.5) * vec2(1.0, 0.8)) * 1.6);
  float gr = hash(floor(gl_FragCoord.xy)) - 0.5;
  o = vec4(clamp(c * (1.0 + 2.0 * gr * uGrain) * uFade, 0.0, 1.0), 1.0);
}`;

// Birds over the village by day (comment 66e): a small flock drawn as ink strokes, two thin wings each, flapping and
// gliding on a slow loop across the sky behind the picture plane. Built on the CPU each frame (a few dozen vertices).
const BV = `#version 300 es
layout(location=0) in vec3 aP; uniform mat4 uVP;
void main() { gl_Position = uVP * vec4(aP, 1.0); }`;
const BF = `#version 300 es
precision mediump float; uniform vec4 uC; out vec4 o; void main() { o = uC; }`;
const FLOCK = Array.from({ length: 11 }, (_, k) => ({ ph: k * 0.37, dx: ((k * 7) % 11) / 11 - 0.5, dy: ((k * 5) % 7) / 7, z: -14 - ((k * 3) % 5) * 2.5, sp: 0.9 + ((k * 13) % 7) / 20, fl: 5 + (k % 4) }));
// bat: the Act II night, a few bats flitting in jagged loops instead of a flock in line.
function flock(t, ht, out, bat = false) {
  let n = 0;
  const loop = 70, x0 = ((t * 0.9 + 28) % loop) - loop / 2;
  for (const b of bat ? FLOCK.slice(0, 5) : FLOCK) {
    const cx = bat ? Math.sin(t * 0.21 * b.sp + b.ph * 5) * 7 + Math.sin(t * 1.7 + b.ph * 11) * 0.8 : x0 * b.sp + b.dx * 9;
    const cy = bat ? ht * 0.55 + b.dy * 2.5 + Math.sin(t * 0.9 * b.sp + b.ph * 7) * 1.2 + Math.sin(t * 2.3 + b.ph) * 0.3 : ht * 0.82 + b.dy * 2.2 + Math.sin(t * 0.4 + b.ph * 3) * 0.5, cz = bat ? b.z * 0.5 : b.z;
    const glide = !bat && Math.sin(t * 0.23 + b.ph) > 0.4, a = glide ? 0.18 : Math.sin(t * (bat ? 14 : b.fl) + b.ph * 9) * (bat ? 0.7 : 0.55), span = bat ? 0.55 : 0.42, th = bat ? 0.14 : 0.05;
    for (const sd of [-1, 1]) {
      const tip = [cx + sd * span * Math.cos(a), cy + span * Math.sin(a) * 0.9, cz], mid = [cx + sd * span * 0.45, cy + span * 0.28 * Math.sin(a) + 0.06, cz];
      out.set([cx, cy, cz, mid[0], mid[1], mid[2], mid[0], mid[1] - th, cz, mid[0], mid[1], mid[2], tip[0], tip[1], tip[2], mid[0], mid[1] - th, cz], n); n += 18;
    }
  }
  return n / 3;
}

// Veils over the Act II forest (comment 66e): three long gauze ribbons drift low between the trees, billowing, faded
// at their ends and edges. Each is a strip of two bands (edge, middle, edge) with a per-vertex alpha, added onto the print.
const VV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in float aA; uniform mat4 uVP; out float vA;
void main() { vA = aA; gl_Position = uVP * vec4(aP, 1.0); }`;
const VF = `#version 300 es
precision mediump float; uniform vec4 uC; in float vA; out vec4 o; void main() { o = uC * vA; }`;
const VEILS = [{ ph: 0.0, y: 0.22, z: -7, len: 7, sp: 0.35 }, { ph: 2.1, y: 0.34, z: -9.5, len: 9, sp: 0.25 }, { ph: 4.3, y: 0.16, z: -11, len: 6, sp: 0.3 }], VSEG = 28;
function veils(t, ht, out) {
  let n = 0;
  const put = (x, y, z, a) => { out[n++] = x; out[n++] = y; out[n++] = z; out[n++] = a; };
  for (const v of VEILS) {
    const loop = 40, cx = ((t * v.sp + v.ph * 9) % loop) - loop / 2;
    const at = (s) => {
      const x = cx + (s - 0.5) * v.len, y = ht * v.y + Math.sin(s * 3.2 + t * 0.45 + v.ph) * 0.6 + Math.sin(s * 9 + t * 1.1) * 0.06;
      const w = (0.9 + 0.45 * Math.sin(t * 0.6 + s * 5 + v.ph)) * Math.sin(Math.PI * s), a = Math.pow(Math.sin(Math.PI * s), 1.5);
      return [x, y, v.z + Math.sin(s * 2 + t * 0.3) * 0.8, w, a];
    };
    for (let k = 0; k < VSEG; k++) {
      const A = at(k / VSEG), B = at((k + 1) / VSEG);
      for (const sd of [1, -1]) {
        put(A[0], A[1], A[2], A[4]); put(A[0], A[1] + sd * A[3], A[2], 0); put(B[0], B[1], B[2], B[4]);
        put(B[0], B[1], B[2], B[4]); put(A[0], A[1] + sd * A[3], A[2], 0); put(B[0], B[1] + sd * B[3], B[2], 0);
      }
    }
  }
  return n / 4;
}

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
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// The camera at scene position s (0 = first scene, 10 = last), with the visitor's look offset and a breath. Between
// two scenes it walks an eased path; from Act I to Act II it rises and draws back while one world gives way to the other.
// walk: metres the visitor has walked along the view (forward +, back -), kept level so the horizon stays put.
// dwell (0..1): how long the visitor has stayed in this scene. The longer, the further the eye goes into the print
// toward the scene's detail (GO metres at most), the view settling on it.
const GO = 2.6;
function cameraAt(s, yaw, pitch, t, walk = 0, dwell = 0) {
  yaw = soft(yaw, YAW_MAX); pitch = soft(pitch, PITCH_MAX); walk = clamp(walk, WALK_MIN, WALK_MAX);
  const i = clamp(Math.floor(s), 0, SCENES.length - 2), f0 = clamp(s - i, 0, 1), f = f0 * f0 * (3 - 2 * f0), a = SCENES[i], b = SCENES[i + 1];
  const e = a.eye.map((x, k) => lerp(x, b.eye[k], f));
  const l = a.look.map((x, k) => lerp(x, b.look[k], f));
  const deep = lerp(a.deep, b.deep, f) * DEEP; e[2] -= deep; l[2] -= deep;
  if (dwell > 0) {
    const D = a.D.map((x, k) => lerp(x, b.D[k], f)), g = sub3(D, e), gl = Math.hypot(...g), go = Math.min(GO * dwell, gl * 0.45);
    for (let k = 0; k < 3; k++) { e[k] += (g[k] / gl) * go; l[k] = lerp(l[k], D[k], dwell * 0.8); }
  }
  e[0] += Math.sin(t * 0.21) * 0.05; e[1] += Math.sin(t * 0.17) * 0.03;
  let d = sub3(l, e);
  const len = Math.hypot(...d), cy = Math.cos(yaw), sy = Math.sin(yaw);
  d = [d[0] * cy + d[2] * sy, d[1] / len + pitch, -d[0] * sy + d[2] * cy];
  d[1] *= len;
  const hl = Math.hypot(d[0], d[2]) || 1;
  e[0] += (d[0] / hl) * walk; e[2] += (d[2] / hl) * walk;
  return { e, l: [e[0] + d[0], e[1] + d[1], e[2] + d[2]] };
}

// The view (yaw al, pitch ph, half-height tangent tn) turned and narrowed so the whole frame lands on print i, seen
// from e: each frame edge's angle has to stay inside the angle of the print's edge on its plane (the plane its home
// looks at, held at least 2 m ahead). shift: the lens shift in clip space (the frame's centre moves by it).
const MARGIN = 0.97;
function inPrint(e, d, i, tn, aspect, shift) {
  // The print's edges as a cone from its home: on a plane nearer or further than the picture plane they scale with it.
  const o = OFF[i], hm = PAINTINGS[i].home, H = add3(hm, o), zP = Math.min(o[2], e[2] - 2), dz = e[2] - zP, sc = (H[2] - zP) / hm[2];
  const at = (q, k) => H[k] + (q + o[k] - H[k]) * sc;
  const xL = at(-W / 2, 0), xR = at(W / 2, 0), yB = at(0, 1), yT = at(HT[i], 1);
  const tL = Math.atan2(xL - e[0], dz), tR = Math.atan2(xR - e[0], dz), tB = Math.atan2(yB - e[1], dz), tT = Math.atan2(yT - e[1], dz);
  const off = (k) => ({ l: Math.atan((shift - 1) * aspect * tn * k), r: Math.atan((shift + 1) * aspect * tn * k), v: Math.atan(tn * k) });
  let k = 1, f = off(1);
  const kh = MARGIN * (tR - tL) / (f.r - f.l), kv = MARGIN * (tT - tB) / (2 * f.v);
  if (kh < 1 || kv < 1) { k = Math.min(kh, kv); f = off(k); }
  let al = Math.atan2(d[0], -d[2]), ph = Math.atan2(d[1], Math.hypot(d[0], d[2]));
  const aLo = tL - f.l, aHi = tR - f.r, pLo = tB + f.v, pHi = tT - f.v;
  al = aLo <= aHi ? clamp(al, aLo, aHi) : (aLo + aHi) / 2;
  ph = pLo <= pHi ? clamp(ph, pLo, pHi) : (pLo + pHi) / 2;
  return { al, ph, tn: tn * k };
}

export function createActs(gl, { tier, onStep, onCredit }) {
  const T = { ...tier };
  const ANISO = gl.getExtension('EXT_texture_filter_anisotropic');
  const PB = finish(gl, compile(gl, BV, BF)), birdBuf = gl.createBuffer(), birdVa = gl.createVertexArray(), birdV = new Float32Array(FLOCK.length * 36);
  const PV2 = finish(gl, compile(gl, VV, VF)), veilBuf = gl.createBuffer(), veilVa = gl.createVertexArray(), veilV = new Float32Array(VEILS.length * VSEG * 12 * 4);
  gl.bindVertexArray(veilVa); gl.bindBuffer(gl.ARRAY_BUFFER, veilBuf); gl.bufferData(gl.ARRAY_BUFFER, veilV.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
  gl.bindVertexArray(birdVa); gl.bindBuffer(gl.ARRAY_BUFFER, birdBuf); gl.bufferData(gl.ARRAY_BUFFER, birdV.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const P0 = compile(gl, PV, PF), PZ0 = compile(gl, FS, ZF), PFg0 = compile(gl, FS, FG), PC0 = compile(gl, FS, CF), PL0 = compile(gl, LV, LF), PS0 = compile(gl, SV, SF);
  // Per act: the picture as a mipmapped texture, its pixels and depth, the splats (built only for Full, once), the
  // mesh (always, it is small), the glow set.
  const vao = (arr, seed) => {
    const { data, n } = arr.data ? arr : pack(arr, seed), va = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[0, 0, 3], [1, 12, 3], [2, 24, 3], [3, 36, 3], [4, 48, 2]].forEach(([loc, off, k]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, k, gl.FLOAT, false, STRIDE * 4, off); });
    gl.bindVertexArray(null);
    return { va, n };
  };
  const meshVao = ({ v, ix }) => {
    const va = gl.createVertexArray(), b = gl.createBuffer(), e = gl.createBuffer();
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    [[0, 0, 3], [1, 12, 2], [2, 20, 2]].forEach(([loc, off, k]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, k, gl.FLOAT, false, 28, off); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { va, n: ix.length };
  };
  const acts = PAINTINGS.map(() => ({ paint: { va: null, n: 0, nIn: 1 }, mesh: null, tex: null, im: null, asked: false }));
  const g1 = buildGlow(1), FIG_A = new Float32Array(g1.figA);
  const glows = [vao(buildGlow(0), 31), vao(g1, 32)];
  const paths = [{ va: null, n: 0 }, { va: null, n: 0 }];   // the old corridor of wings: no longer built (one stage now)
  const shell = (() => {
    const { v, ix } = buildShell(), va = gl.createVertexArray(), b = gl.createBuffer(), e = gl.createBuffer();
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { va, n: ix.length };
  })();
  const build = () => { if (T.splat) acts.forEach((a) => { if (a.pk && !a.paint.va) { a.paint = { ...vao(a.pk), nIn: a.pk.nIn }; a.pk = null; } }); };
  const load = (src) => new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = src; });
  // The worker builds; if module workers are missing, the same build runs here.
  let worker = null; const waiting = new Map();
  try {
    worker = new Worker(new URL('./build-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => { const key = data.i, w = waiting.get(key); waiting.delete(key); if (w) (data.err ? w[1](data.err) : w[0](data)); };
    worker.onerror = () => { worker = null; waiting.forEach((w) => w[1]('worker')); waiting.clear(); };
  } catch (e) { worker = null; }
  const abs = (u) => new URL(u, location.href).href;
  const make = (i) => {
    const P = PAINTINGS[i];
    if (worker) return new Promise((res, rej) => { waiting.set(i, [res, rej]); worker.postMessage({ i, src: abs(P.src), depth: abs(P.depth) }); });
    return Promise.all([load(P.src), load(P.depth)]).then(([img, dimg]) => ({ img, ...buildPrint(img, dimg, i) }));
  };
  // A picture loads (and builds its splats) when the walk comes near it, so only the prints in use cost memory.
  const want = (i) => {
    if (!PAINTINGS[i] || acts[i].asked) return; acts[i].asked = true;
    make(i).then(({ img, im, mesh, paint }) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (ANISO) gl.texParameterf(gl.TEXTURE_2D, ANISO.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ANISO.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));   // the ink stays sharp on the slanted ground
      // Mirrored: past the picture's edges the world goes on as the picture's mirror image (see worldAt).
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
      acts[i].tex = t; acts[i].texW = img.naturalWidth || img.width; acts[i].im = im;
      if (img.close) img.close();
      acts[i].mesh = meshVao(mesh); acts[i].pk = paint;
      build();
    }).catch(() => { acts[i].asked = false; });
  };
  [0, 1].forEach((i) => { want(i); if (onStep) onStep(i); });
  const PP = finish(gl, P0), PZ = finish(gl, PZ0), PFg = finish(gl, PFg0), PC = finish(gl, PC0), PL = finish(gl, PL0), PS = finish(gl, PS0);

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
  let dwellV = 0, dwellT = 0;
  let fresh = true, VP = null, cam = null, cw = 0, ch = 0, credited = -1, cur = 0;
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
    // Each picture's share at this point of the walk: between two scenes on different prints, the old cloud lifts
    // into dust while the new one gathers from it.
    const si = clamp(Math.floor(st.s), 0, SCENES.length - 1), sf = clamp(st.s - si, 0, 1), sn = Math.min(si + 1, SCENES.length - 1);
    const MAD = 6, madA = si === MAD ? 1 - smoothstep(0, 0.5, sf) : sn === MAD ? smoothstep(0.5, 1, sf) : 0;   // how far into the mad scene the walk is
    const pa = SCENES[si].pic, pb = SCENES[sn].pic, pf = PAINTINGS.map(() => 0);
    if (pa === pb) pf[pa] = 1; else { pf[pa] = 1 - smoothstep(0.35, 0.85, sf); pf[pb] = smoothstep(0.15, 0.6, sf); }
    // Splats only carry the change of print (the dust); on a print the sharp relief leads (comment 66d: blur, speed).
    const dust = !T.splat || pa === pb ? 0 : Math.sin(Math.PI * smoothstep(0.1, 0.9, sf));
    const gOff = OFF[pa].map((x, k) => lerp(x, OFF[pb][k], smoothstep(0, 1, sf)));
    for (let k = -1; k <= 2; k++) { const j = clamp(si + k, 0, SCENES.length - 1); want(SCENES[j].pic); }
    cur = sf < 0.5 ? pa : pb;
    if (cur !== credited && onCredit) { credited = cur; onCredit(PAINTINGS[cur].credit); }
    DEEP = T.splat ? 1 : 0.35;
    // The dwell clock: rises over DWELL seconds while the walk rests on a scene, falls fast once it moves on.
    const now = performance.now() / 1000, dt = Math.min(0.1, now - (dwellT || now)); dwellT = now;
    const resting = Math.abs(st.s - Math.round(st.s)) < 0.002 && !st.moving;
    dwellV = resting ? Math.min(1, dwellV + dt / 16) : Math.max(0, dwellV - dt / 0.8);
    const dw = st.calm ? 0 : dwellV * dwellV * (3 - 2 * dwellV);
    cam = cameraAt(st.s, st.yaw, st.pitch, st.calm ? 0 : st.t, st.walk || 0, dw);
    const aspect = w / h;
    let tn = Math.tan(0.9 * (w < h ? 1.25 : 1) / 2);
    // Inside the print: the frame never shows past the engraving. Per print in view, the view is turned (and, where
    // the print is narrower than the screen, narrowed) until all four frame edges fall on it; between two prints the
    // two framings blend with the prints' shares.
    {
      const fit = (i) => inPrint(cam.e, sub3(cam.l, cam.e), i, tn, aspect, shift);
      const A = fit(pa), B = pa === pb ? A : fit(pb), wb = pa === pb ? 0 : pf[pb] / Math.max(1e-3, pf[pa] + pf[pb]);
      const al = lerp(A.al, B.al, wb), ph = lerp(A.ph, B.ph, wb), len = Math.hypot(...sub3(cam.l, cam.e));
      tn = lerp(A.tn, B.tn, wb);
      cam.l = [cam.e[0] + Math.cos(ph) * Math.sin(al) * len, cam.e[1] + Math.sin(ph) * len, cam.e[2] - Math.cos(ph) * Math.cos(al) * len];
    }
    const fov = 2 * Math.atan(tn), focal = h / 2 / tn;
    const z = (() => { const d = sub3(cam.e, cam.l), l = Math.hypot(...d); return d.map((x) => x / l); })();
    const xr = (() => { const c = cross3([0, 1, 0], z), l = Math.hypot(...c); return c.map((x) => x / l); })(), yu = cross3(z, xr);
    const V = [xr[0], yu[0], z[0], 0, xr[1], yu[1], z[1], 0, xr[2], yu[2], z[2], 0, -dot3(xr, cam.e), -dot3(yu, cam.e), -dot3(z, cam.e), 1];
    VP = mul(persp(fov, aspect, 0.1, 400, shift), V);
    const fwd = z.map((x) => -x);
    const fs = st.s - Math.floor(st.s), scatter = st.calm ? 0 : Math.sin(Math.PI * clamp(fs, 0, 1)) * 0.12;

    const U = PP.U;
    // mem: a set drawn as a memory inside another one: { off, form, share } (where it stands, how gathered, how many splats).
    const points = (a, i, paint, mem = null) => {
      const set = paint ? a.paint : glows[i], n = paint ? Math.floor(set.n * T.pts * (mem ? mem.share : 1)) : set.n;
      if (!n || !set.va) return;
      gl.uniform1f(U.uPaint, paint ? 1 : 0);
      if (paint) {
        const P = PAINTINGS[i];
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.uniform1i(U.uTex, 0);
        gl.uniform3fv(U.uHome, P.home); gl.uniform2f(U.uCanvas, W, HT[i]); gl.uniform1f(U.uTexW, a.texW);
        gl.uniform1f(U.uSpacing, 2.1 * Math.sqrt(W * HT[i] / (set.nIn * T.pts))); gl.uniform1f(U.uFocal, focal);
        gl.uniform1f(U.uHand, P.act === 0 ? 1 : 0); gl.uniform1f(U.uLive, P.act === 0 ? 1 : 0); gl.uniform1f(U.uMad, mem ? 1 : P.src.includes('act-mad-') ? madA : 0);
        const o = mem ? mem.off : OFF[i];
        gl.uniformMatrix4fv(U.uVP, false, tr(VP, o)); gl.uniform3fv(U.uEye, sub3(cam.e, o));
        gl.uniform1f(U.uFloor, FLOOR[i]);
      } else {
        gl.uniformMatrix4fv(U.uVP, false, tr(VP, gOff)); gl.uniform3fv(U.uEye, sub3(cam.e, gOff)); gl.uniform1f(U.uLive, 0); gl.uniform1f(U.uMad, 0); gl.uniform1f(U.uSize, (h / 900) * 20 * (w < h ? 1.2 : 1)); }
      const fa = mem ? mem.form : paint ? pf[i] : form[i], ar = st.arrive[paint ? PAINTINGS[i].act : i];
      gl.uniform1f(U.uForm, fa); gl.uniform1f(U.uArrive, ar);
      gl.bindVertexArray(set.va); gl.drawArrays(gl.POINTS, 0, n);
    };
    const common = () => {
      gl.useProgram(PP.p);
      gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uEye, cam.e);
      gl.uniform1f(U.uT, st.t); gl.uniform1f(U.uLT, st.calm ? 0 : st.t); gl.uniform1f(U.uMotion, st.calm ? 0 : 1); gl.uniform1f(U.uWili, wili);
      gl.uniform1f(U.uWiliB, smoothstep(0.68, 0.8, p)); gl.uniform1f(U.uScatter, scatter);
      gl.uniform3fv(U['uFigA[0]'], FIG_A); gl.uniform1f(U.uRing, smoothstep(7.35, 7.9, st.s) * (1 - smoothstep(8.3, 8.85, st.s)));
    };
    // The mesh: the blurred far fill (both modes), then in Light the volume itself.
    const mesh = (a, i) => {
      if (!a.mesh) return;
      const Q = PL.U, P = PAINTINGS[i];
      gl.useProgram(PL.p);
      gl.uniformMatrix4fv(Q.uVP, false, tr(VP, OFF[i])); gl.uniform3fv(Q.uHome, P.home); gl.uniform3fv(Q.uEye, sub3(cam.e, OFF[i])); gl.uniform2f(Q.uCanvas, W, HT[i]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.uniform1i(Q.uTex, 0); gl.uniform1f(Q.uHand, P.act === 0 ? 1 : 0); gl.uniform1f(Q.uLT, st.calm ? 0 : st.t); gl.uniform1f(Q.uWind, st.calm ? 0 : 0.001 + st.t);
      gl.bindVertexArray(a.mesh.va);
      const pass = (flat, wt, bias, cull) => {
        gl.uniform1f(Q.uFlat, flat); gl.uniform1f(Q.uWt, wt * pf[i]); gl.uniform1f(Q.uBias, bias); gl.uniform1f(Q.uCull, cull);
        gl.drawElements(gl.TRIANGLES, a.mesh.n, gl.UNSIGNED_SHORT, 0);
      };
      // The far fill carries enough weight to cover on its own, so nothing behind a torn step is ever black; the
      // relief at true depth lies under the splats in Full too (light enough that any splat outweighs it), so a gap
      // between splats or a dissolved near splat shows the picture at its own depth.
      pass(P.far * 1.1 / P.home[2], 2.0, lerp(1.0, 2.5, dust), 2);
      pass(0, lerp(4, 0.12, dust), lerp(-0.6, 0.5, dust), lerp(0.8, 0.15, dust));   // under the splats only gentle slopes: a stretched sheet reads as spikes
    };

    // 1. The worlds: the mesh, then the splats, with a short long-exposure while things move, none when calm.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbP); gl.viewport(0, 0, w, h);
    const decay = st.calm || !fmt.hdr || fresh || dust < 0.05 ? 0 : (st.moving ? 0.6 : 0.3) * dust;
    fresh = false;
    gl.bindVertexArray(null);
    if (decay > 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA); gl.blendColor(0, 0, 0, decay); gl.useProgram(PZ.p); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    // The stage box first: it only shows where no set covers, so the frame is never black.
    gl.useProgram(PS.p);
    gl.bindVertexArray(shell.va); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(PS.U.uTex, 0);
    if (PS.U.uLT) gl.uniform1f(PS.U.uLT, st.calm ? 0 : st.t);
    acts.forEach((a, i) => {
      if (pf[i] < 0.003 || !a.tex) return;
      gl.uniformMatrix4fv(PS.U.uVP, false, tr(VP, OFF[i])); gl.uniform3fv(PS.U.uHome, PAINTINGS[i].home); gl.uniform2f(PS.U.uCanvas, W, HT[i]); gl.uniform1f(PS.U.uHand, PAINTINGS[i].act === 0 ? 1 : 0);
      gl.uniform1f(PS.U.uWt, 0.12 * pf[i]); gl.bindTexture(gl.TEXTURE_2D, a.tex);
      gl.drawElements(gl.TRIANGLES, shell.n, gl.UNSIGNED_SHORT, 0);
    });
    acts.forEach((a, i) => { if (pf[i] >= 0.003) mesh(a, i); });
    if (T.splat && dust > 0.01) {
      common(); acts.forEach((a, i) => { if (pf[i] >= 0.003) points(a, i, true, { off: OFF[i], form: pf[i], share: dust }); });
      // The mad scene remembers: as Giselle relives the daisy and the dance with Loys, the village of the first scenes
      // gathers half-way out of the dust behind the harvest crowd, a third of its splats, strongest in a fit, and
      // trembling with the same fits; it never quite forms, and it lifts again as the walk leaves the scene.
      const v = acts[0], mp = SCENES[MAD].pic;
      if (madA > 0.01 && v.paint && v.paint.va && !st.calm) {
        const fit = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(st.t * 0.45)), 6);
        points(v, 0, true, { off: add3(OFF[mp], [0, 0.4, -6]), form: madA * (0.45 + 0.25 * fit), share: 0.35 });
      }
    }
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
    // 2. Haze at a fraction of the size.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbF); gl.viewport(0, 0, fw, fh);
    const F = PFg.U;
    gl.useProgram(PFg.p);
    gl.uniform2f(F.uRes, fw, fh); gl.uniform2f(F.uTan, tn * aspect, tn); gl.uniform1f(F.uShift, shift);
    gl.uniform3fv(F.uEye, sub3(cam.e, gOff)); gl.uniform3fv(F.uFw, fwd);   // the haze travels with the set gl.uniform3fv(F.uR, xr); gl.uniform3fv(F.uU, yu);
    gl.uniform3fv(F.uSun, L.sun); gl.uniform3fv(F.uSunC, L.sunC); gl.uniform3fv(F.uAmb, L.amb);
    // One glow: the low sun at the castle side in Act I; a moon glow over the lake in Act II,
    // brighter as the Wilis rise.
    const gp = p < 0.4 ? [-5.5, 8.5, -14] : [2.24, 9.3, -12], gk = p < 0.4 ? 0.35 : 0.3 + 0.4 * wili;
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
    gl.uniform1f(C.uExp, L.exp); gl.uniform1f(C.uGrain, 0.03); gl.uniform1f(C.uVig, w < h ? 0.3 : 0.45); gl.uniform1f(C.uFade, st.fade); gl.uniform1f(C.uNight, form[1]); gl.uniform1f(C.uCloud, st.calm ? 0 : st.t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
    // 3b. Birds over the village by day, ink on the sky, gone by dusk and in the forest.
    const night = PAINTINGS[cur].act === 1, birdA = (night ? smoothstep(0.42, 0.47, p) * (1 - smoothstep(0.86, 0.92, p)) * 0.9 : 1 - smoothstep(0.26, 0.34, p)) * (st.calm ? 0 : 1);
    if (birdA > 0.01) {
      const nv = flock(st.t, HT[cur], birdV, night), ink = night ? [0.02, 0.025, 0.05] : [0.09, 0.08, 0.07];
      gl.useProgram(PB.p); gl.uniformMatrix4fv(PB.U.uVP, false, tr(VP, OFF[cur])); gl.uniform4f(PB.U.uC, ink[0] * birdA, ink[1] * birdA, ink[2] * birdA, 0.8 * birdA);
      gl.bindVertexArray(birdVa); gl.bindBuffer(gl.ARRAY_BUFFER, birdBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, birdV, 0, nv * 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, nv); gl.disable(gl.BLEND);
    }
    // 3c. Veils drifting low through the night forest, pale as the moonlight.
    if (night && birdA > 0.01) {
      const nv = veils(st.t, HT[cur], veilV), va = 0.2 * birdA;
      gl.useProgram(PV2.p); gl.uniformMatrix4fv(PV2.U.uVP, false, tr(VP, OFF[cur])); gl.uniform4f(PV2.U.uC, 0.55 * va, 0.65 * va, 0.8 * va, 0);
      gl.bindVertexArray(veilVa); gl.bindBuffer(gl.ARRAY_BUFFER, veilBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, veilV, 0, nv * 4);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.TRIANGLES, 0, nv); gl.disable(gl.BLEND);
    }
    // 4. The glow set straight onto the print: mist, fireflies, petals, the Wilis.
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    common();
    [0, 1].forEach((i) => { if (form[i] >= 0.003) points(null, i, false); });
    gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uEye, cam.e); gl.uniform1f(U.uPaint, 0); gl.uniform1f(U.uLive, 0);
    gl.uniform1f(U.uLift, lerp(SCENES[si].eye[1], SCENES[sn].eye[1], smoothstep(0, 1, sf)) - 3.2);
    // At a scene the print leads and the pieces stay dim wings; walking between scenes they come up to full.
    gl.uniform1f(U.uPathA, si === sn ? 0.3 : 0.3 + 0.7 * Math.sin(Math.PI * smoothstep(0.05, 0.95, sf)));
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
  // World point -> CSS pixels, or null when behind the camera or off screen.
  function project(q) {
    if (!VP || !q) return null;
    const x = VP[0] * q[0] + VP[4] * q[1] + VP[8] * q[2] + VP[12], y = VP[1] * q[0] + VP[5] * q[1] + VP[9] * q[2] + VP[13], w = VP[3] * q[0] + VP[7] * q[1] + VP[11] * q[2] + VP[15];
    if (w < 0.2) return null;
    const sx = (x / w * 0.5 + 0.5) * innerWidth, sy = (0.5 - y / w * 0.5) * innerHeight;
    return sx < 0 || sy < 0 || sx > innerWidth || sy > innerHeight ? null : [sx, sy];
  }
  // A place on a picture (act, u from the left, t from the top) as the world point its splats (Full) or its mesh
  // (Light) sit on, so a marker stays on its object at every camera. Before the depth map has loaded: mid depth.
  function anchor(_act, u, t) {
    const i = cur, a = acts[i];
    const q = a.im ? worldAt(a.im, i, u, t).p : place(i, u, t, toDist(i, 0.4)).p;
    return [q[0] + OFF[i][0], q[1] + OFF[i][1], q[2] + OFF[i][2]];
  }
  // A step down: fewer splats and fog steps. The targets stay as they are, so nothing stalls.
  // On a Retina screen the fill is the cost, not the number of splats: the resolution goes first (1.5, 1.25, then one
  // pixel per CSS pixel), which soft splats hardly show; only then fewer splats and fog steps.
  function stepDown() {
    const minPts = T.splat ? 0.3 : 0, dpr = devicePixelRatio || 1;
    if (T.dpr > 1 && dpr > 1) { T.dpr = T.dpr > 1.5 ? 1.5 : T.dpr > 1.25 ? 1.25 : 1; return true; }
    if (T.pts > minPts || T.steps > 6) { T.pts = Math.max(minPts, T.pts * 0.7); T.steps = Math.max(6, T.steps - 2); return true; }
    return false;
  }
  // The graphics choice (the gate, the menu): the one place a tier reallocates; Full builds its splats once.
  function retier(t) { Object.assign(T, t); alloc(); build(); }
  return { draw, project, anchor, stepDown, retier, get loaded() { return [0, 1].every((i) => acts[i].mesh && (!T.splat || acts[i].paint.va)); }, get tier() { return `${T.name} ${Math.round(T.pts * 100)}% ${T.steps} ×${T.dpr}`; }, get size() { return [cw, ch]; }, get hdr() { return fmt.hdr; }, get count() { return acts.map((a) => (T.splat ? Math.floor(a.paint.n * T.pts) : 0)).concat(glows.map((g) => g.n), paths.map((g) => g.n)); } };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
