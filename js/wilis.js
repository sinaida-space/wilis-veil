// Anatomy of a Wili. One night in one shot: twenty-four Wilis drawn in points of light move through the ground plans of
// Act II, the sun comes up through the opening in the 1845 print, and one of them stays behind as a drawing in ink.
//
// Every position is a pure function of the time of night, so the night can be frozen, scrubbed and played backwards.
// The notes beside each formation in wilis.html distinguish the evidence from the illustration.
// circles around Hilarion, a diagonal for Giselle, lines of four and the entrance from both sides are in the Justamant
// and Stepanov notations as Doug Fullington compares them (sources.html#src-macaulay-qa); the crossing arabesques are in
// Stepanov; the touch of the rosemary, the attack on the cross and the Wilis going out at sunrise are in the libretto
// (sources.html#src-gautier-1882). Steps, spacing, timing and the number of dancers are ours.
//
// The canvas is light on black and lies over the page in the blend mode "difference". When the ground behind it turns
// from night to paper, the same points turn from light to ink: the negative of the engraving becomes a print again.
import { clamp, lerp, smoothstep, lookAt, mul, rng } from './math.js';

const TAU = Math.PI * 2;
const ease = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
// The dancer: twenty joints, in metres, x to her left, y up, z forward
// ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
const NJ = 20;
// pelvis, chest, neck, head · left shoulder, elbow, wrist, hand · right · left hip, knee, ankle, toe · right
const POSE = [
  // 0 bourrée: fifth position on pointe, arms crossed on the breast like the dead
  [[0, 1.02, 0], [0, 1.3, .01], [0, 1.475, 0], [0, 1.615, .035],
    [.165, 1.425, 0], [.24, 1.2, .1], [.02, 1.29, .205], [-.075, 1.36, .185], [-.165, 1.425, 0], [-.24, 1.2, .1], [-.02, 1.26, .225], [.075, 1.33, .205],
    [.085, .98, 0], [.1, .56, .05], [.03, .15, .045], [.015, 0, .05], [-.085, .98, 0], [-.09, .56, 0], [-.03, .15, -.045], [-.015, 0, -.05]],
  // 1 arabesque
  [[0, .93, -.03], [0, 1.185, .1], [0, 1.35, .185], [0, 1.475, .27],
    [.155, 1.3, .15], [.4, 1.22, .1], [.64, 1.17, .02], [.77, 1.14, -.02], [-.16, 1.3, .17], [-.13, 1.3, .43], [-.1, 1.33, .68], [-.09, 1.34, .82],
    [.085, .92, -.05], [.12, 1.02, -.46], [.11, 1.13, -.86], [.1, 1.17, -1.01], [-.085, .9, -.02], [-.08, .49, .03], [-.07, .08, 0], [-.08, .01, .15]],
  // 2 refusal: wrists crossed low, the mime for death
  [[0, .92, 0], [0, 1.2, .02], [0, 1.375, .02], [.02, 1.51, .06],
    [.165, 1.325, .01], [.2, 1.08, .06], [.03, .93, .22], [-.05, .84, .25], [-.165, 1.325, .01], [-.2, 1.08, .06], [-.03, .9, .24], [.05, .81, .27],
    [.085, .89, 0], [.12, .49, -.1], [.08, .15, -.36], [.08, .01, -.44], [-.085, .89, 0], [-.09, .48, .04], [-.08, .07, 0], [-.11, .01, .14]],
  // 3 command: one arm out
  [[0, .92, 0], [0, 1.2, .02], [0, 1.375, .02], [-.02, 1.51, .06],
    [.165, 1.325, .01], [.3, 1.1, -.02], [.36, .87, .05], [.37, .77, .08], [-.165, 1.335, .02], [-.3, 1.35, .24], [-.38, 1.39, .48], [-.41, 1.41, .61],
    [.085, .89, 0], [.12, .49, -.1], [.08, .15, -.36], [.08, .01, -.44], [-.085, .89, 0], [-.09, .48, .04], [-.08, .07, 0], [-.11, .01, .14]],
  // 4 waltz: arms wide
  [[0, .98, 0], [.02, 1.26, .02], [.03, 1.435, .02], [.07, 1.57, .05],
    [.185, 1.385, 0], [.43, 1.34, .08], [.67, 1.36, .13], [.8, 1.34, .14], [-.15, 1.39, 0], [-.39, 1.42, .08], [-.61, 1.52, .14], [-.73, 1.56, .15],
    [.085, .94, 0], [.12, .55, .12], [.1, .2, -.06], [.09, .07, 0], [-.085, .94, 0], [-.08, .52, 0], [-.07, .12, -.02], [-.07, 0, .07]],
  // 5 crown: both arms overhead
  [[0, 1.02, 0], [0, 1.3, .01], [0, 1.475, 0], [.01, 1.615, .035],
    [.165, 1.44, 0], [.29, 1.64, .06], [.16, 1.85, .12], [.05, 1.9, .14], [-.165, 1.44, 0], [-.29, 1.64, .06], [-.16, 1.85, .12], [-.05, 1.9, .14],
    [.085, .98, 0], [.1, .56, .05], [.03, .15, .045], [.015, 0, .05], [-.085, .98, 0], [-.09, .56, 0], [-.03, .15, -.045], [-.015, 0, -.05]],
  // 6 rush: a lunge with both arms thrown forward
  [[0, .84, .05], [0, 1.1, .2], [0, 1.26, .29], [0, 1.39, .38],
    [.16, 1.215, .25], [.2, 1.3, .5], [.16, 1.42, .72], [.13, 1.48, .84], [-.16, 1.215, .27], [-.2, 1.28, .52], [-.17, 1.38, .75], [-.14, 1.44, .87],
    [.085, .82, .03], [.11, .48, -.22], [.1, .22, -.54], [.1, .04, -.6], [-.085, .82, .06], [-.09, .55, .38], [-.08, .13, .32], [-.09, .02, .46]],
  // 7 bow
  [[0, .55, -.12], [0, .74, .1], [0, .8, .26], [0, .76, .39],
    [.15, .77, .22], [.2, .52, .3], [.16, .29, .38], [.13, .2, .42], [-.15, .77, .22], [-.2, .52, .3], [-.16, .29, .38], [-.13, .2, .42],
    [.08, .52, -.1], [.12, .14, -.12], [.1, .09, -.5], [.1, .03, -.63], [-.08, .52, -.1], [-.12, .42, .3], [-.1, .08, .06], [-.1, .01, .2]],
  // 8 on the ground, the skirt spread like a flower
  [[0, .17, -.12], [0, .26, .14], [0, .24, .31], [0, .17, .43],
    [.15, .24, .26], [.24, .08, .42], [.2, .04, .66], [.17, .03, .78], [-.15, .24, .26], [-.24, .08, .42], [-.2, .04, .66], [-.17, .03, .78],
    [.08, .15, -.1], [.2, .1, .28], [.12, .06, -.05], [.1, .03, -.2], [-.08, .15, -.1], [-.22, .1, .24], [-.14, .06, -.08], [-.1, .03, -.22]],
  // 9 kneeling, one arm raised: the man at the cross
  [[0, .52, 0], [0, .82, .03], [0, 1, .04], [0, 1.14, .08],
    [.19, .95, .03], [.25, .72, .15], [.12, .66, .36], [.05, .68, .45], [-.19, .95, .03], [-.36, 1.05, .2], [-.46, 1.22, .36], [-.5, 1.3, .42],
    [.09, .5, 0], [.1, .08, 0], [.1, .08, -.4], [.1, .02, -.52], [-.09, .5, 0], [-.13, .48, .4], [-.12, .08, .38], [-.12, .01, .52]],
].map((p) => new Float32Array(p.flat()));
const NP = POSE.length;
const [BOURREE, ARABESQUE, REFUSE, COMMAND, WALTZ, CROWN, RUSH, BOW, FLOOR, KNEEL] = POSE.keys();
// Bones keep their length when two poses are mixed: child, parent, length taken from the first pose.
const BONES = [[5, 4], [6, 5], [7, 6], [9, 8], [10, 9], [11, 10], [13, 12], [14, 13], [15, 14], [17, 16], [18, 17], [19, 18]]
  .map(([c, p]) => [c * 3, p * 3, Math.hypot(...[0, 1, 2].map((k) => POSE[0][c * 3 + k] - POSE[0][p * 3 + k]))]);

// ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
// The night: seven formations as functions of time. The stage is 14 m wide; the audience sits at +z.
// ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
const N = 24, QUEEN = N, GISELLE = N + 1, MAN = N + 2, CAST = N + 3;
const LAST = [20, 22, 18, 26, 18, 24, 20];                       // seconds in each formation
const START = LAST.map((_, k) => LAST.slice(0, k).reduce((a, b) => a + b, 0));
const NIGHT = LAST.reduce((a, b) => a + b, 0);
const TURN = 4.4;                                                // seconds from one formation into the next
const SHOW = [17, 6.4, 9, 13.6, 5.2, 10.4, 6.5];                 // the moment of each formation that shows its plan best
const GRAVE = [-4.4, .9], MOUND = [3.5, 1.7], RING = [.2, -.5];  // the cross stands on the audience's left, as the libretto says
const partAt = (T) => { let k = 6; while (k && T < START[k]) k--; return k; };

// Where each Wili's plant grows: she steps out of it at midnight and falls back on it at dawn.
const HOME = Array.from({ length: N }, (_, i) => {
  const s = i < 12 ? -1 : 1, j = i % 12, c = j % 3, r = (j - c) / 3;
  return [s * (2.5 + c * 1.55 + hash(i) * .7), -5 + r * 2.25 + hash(i + 40) * 1.1];
});

const state = () => ({ x: 0, y: 0, z: 0, h: 0, tilt: 0, out: 0, wing: 1, veil: 0, spin: 0, w: new Float32Array(NP) });
function set(o, x, z, h, p, q = p, m = 0) {
  o.x = x; o.z = z; o.h = h; o.y = o.tilt = o.out = o.veil = o.spin = 0; o.wing = 1;
  o.w.fill(0); o.w[p] += 1 - m; o.w[q] += m;
}
const turn = (a, b, t) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * t; };
// Mix two states. A dancer who has to travel does it in bourrée, facing the way she goes.
function mix(a, b, t) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), go = 4 * t * (1 - t) * clamp(d / 2, 0, 1);
  a.h = turn(a.h, b.h, t);
  if (d > .3) a.h = turn(a.h, Math.atan2(dx, dz), go * .8);
  for (const k of ['x', 'y', 'z', 'tilt', 'out', 'wing', 'veil', 'spin']) a[k] = lerp(a[k], b[k], t);
  for (let p = 0; p < NP; p++) a.w[p] = lerp(lerp(a.w[p], b.w[p], t), p === BOURREE ? 1 : 0, go * .7);
}
// Down on the ground (1) or up on her feet (0), through the bow.
function rise(o, down) {
  const a = ease((down - .0) * 2), b = ease(down * 2 - 1);
  for (let p = 0; p < NP; p++) o.w[p] *= 1 - a;
  o.w[BOW] += a * (1 - b); o.w[FLOOR] += a * b;
}

const FORM = [
  // Out of the plants. The queen touches them one after the other; the arcs around her are ours.
  (i, u, o) => {
    const [hx, hz] = HOME[i], j = i % 12, up = 2.2 + (hash(i + 9) * .7 + j * .42);
    const row = i < 6 ? 0 : i < 14 ? 1 : 2, n = [6, 8, 10][row], k = i - [0, 6, 14][row];
    const a = lerp(-.2, Math.PI + .2, (k + .5) / n), r = 2 + row * 1.25;
    const g = ease((u - 9.4 - hash(i) * 1.4) / 4.4);
    const x = -Math.cos(a) * r, z = -.1 - Math.sin(a) * r * .94;
    set(o, lerp(hx, x, g), lerp(hz, z, g), turn(Math.atan2(-hx, 2.5 - hz) * (1 - g), Math.atan2(-x, 1.6 - z) * .5, g), BOURREE, CROWN,
      ease((u - 14.2 - row * .5) / 1.4) * ease((20 - u) / 1.6));
    const down = 1 - ease((u - up) / 2.6);
    rise(o, down); o.out = 1 - ease((u - up + .3) / 1.5);
    o.veil = 1 - ease((u - 13.4 - hash(i + 3)) / 1.6); o.wing = 1 - o.veil;
  },
  // The lines cross. Two blocks hop through each other in arabesque and come back.
  (i, u, o) => {
    const s = i < 12 ? -1 : 1, j = i % 12, c = j % 3, r = (j - c) / 3, home = 2.1 + c * 1.35;
    const go = ease((u - 1.4) / 8.2) - ease((u - 12) / 8.2), fwd = u < 10.8 ? 1 : -1;
    const x = s * (home - go * 6.9), z = -3.5 + r * 1.75 + (s > 0 ? .88 : 0);
    const moving = smoothstep(.02, .1, go) * (1 - smoothstep(.9, .98, go)), beat = Math.abs(Math.sin(u * 3.3));
    const h = turn(-s * Math.PI / 2, s * Math.PI / 2, ease((u - 9.9) / 1.8));
    set(o, x, z, fwd > 0 && u < 9.9 ? -s * Math.PI / 2 : h, REFUSE, ARABESQUE, moving);
    o.y = beat * .085 * moving; o.tilt = .02 * moving;
  },
  // A line for the new sister. Two ranks on the diagonal to the grave; a bow runs along them.
  (i, u, o) => {
    const rank = i % 2, j = (i - rank) / 2;
    const x = 5.5 - .8 * j * .92 + rank * .72 - rank * .4, z = -5.5 + .6 * j * .92 + rank * .98;
    const wave = u - 4 - j * .34 - rank * .2, b = ease(wave / .9) * ease((3 - wave) / 1.2);
    set(o, x, z, .62, REFUSE, BOW, b * .5);
    const c = ease((u - 11.5 - (11 - j) * .16) / 1); o.w[CROWN] += c * o.w[REFUSE]; o.w[REFUSE] *= 1 - c;
  },
  // The ring closes. One wide circle narrows, splits in two and turns faster.
  (i, u, o) => {
    const inner = i % 2, shut = ease((u - 4) / 11), t = Math.max(0, u);
    const turnBy = .16 * u + .011 * t * t + (inner ? 0 : 1) * shut * .06 * t;
    const a = i / N * TAU + turnBy, r = lerp(5, inner ? 1.95 : 3.2, shut);
    const x = RING[0] + Math.cos(a) * r, z = RING[1] + Math.sin(a) * r * .92;
    const fast = ease((u - 9) / 6), inward = Math.atan2(RING[0] - x, RING[1] - z);
    set(o, x, z, inward - fast * .85, REFUSE, WALTZ, ease((u - 1) / 3));
    o.tilt = .07 * shut; o.y = Math.abs(Math.sin(u * 2.6 + inner * 1.57)) * .05 * fast; o.spin = -.5 * fast;
  },
  // Lines of four. Six ranks weave across each other on the two diagonals.
  (i, u, o) => {
    const rank = Math.floor(i / 4), k = i % 4, side = rank % 2 ? 1 : -1;
    const c = clamp(u, 0, LAST[4] - TURN), q = c * 1.15 + rank * 2.45 - 6;        // off one side and in at the other, but not while the plan changes
    const p = ((q + 7.35) % 14.7 + 14.7) % 14.7 - 7.35 + (u - c) * .8;
    const dx = side * .83, dz = .56, off = (k - 1.5) * 1.08;
    set(o, dx * p - dz * side * off, -.7 + dz * p + Math.abs(dx) * off * .9, Math.atan2(dx, dz), WALTZ, ARABESQUE, .62 * (0.5 + .5 * Math.sin(u * 3 + rank)));
    o.y = Math.pow(Math.abs(Math.sin(u * 1.5 + rank * .5)), 1.4) * .2; o.out = smoothstep(5.7, 7.1, Math.abs(p));
  },
  // The wall at the cross. Four groups of six rush in one after the other, like the voices of a fugue, and are thrown back.
  (i, u, o) => {
    const v = Math.floor(i / 6), k = i % 6, back = k > 2 ? 1 : 0, t = strike(u, v);
    const a = -1.12 + v * .68 + (k % 3 - 1) * .235 + back * .1, r = lerp(5.3, 2.12, t.near) + back * .95;
    const x = GRAVE[0] + Math.cos(a) * r, z = GRAVE[1] + Math.sin(a) * r;
    set(o, x, z, Math.atan2(GRAVE[0] - x, GRAVE[1] - z), REFUSE, RUSH, t.run);
    o.w[WALTZ] += t.fall * o.w[REFUSE]; o.w[REFUSE] *= 1 - t.fall;
    o.tilt = .14 * t.run - .3 * t.fall; o.y = .1 * t.fall;
  },
  // First light. Each one bows, sinks and goes out on the plant that bore her.
  (i, u, o) => {
    const [hx, hz] = HOME[i], go = 4.4 + hash(i + 77) * 6.6;
    set(o, hx, hz, Math.atan2(-hx, 3 - hz) * .4, BOURREE, REFUSE, .5);
    rise(o, ease((u - go) / 3.6)); o.tilt = .05 * Math.sin(u * 1.2 + i) * (1 - ease((u - go) / 2));
    o.out = ease((u - go - 2.6) / 3.4);
  },
];
// One voice of the attack: how close it is, how much of it runs, how much of it falls back, and the time since it struck.
const EVERY = 7.4, IN = 1.5;
function strike(u, v) {
  const t = u - 3.2 - v * 1.35; if (t < 0) return { near: 0, run: 0, fall: 0, age: 99 };
  const c = t % EVERY;
  if (c < IN) return { near: Math.pow(c / IN, 1.7), run: ease(c / .5), fall: 0, age: 99 };
  const d = c - IN;
  return { near: 1 - .66 * (1 - Math.exp(-d * 3.4)) - .34 * ease((d - .6) / 3), run: Math.exp(-d * 9), fall: ease(d / .18) * (1 - ease((d - .5) / 1.6)), age: d };
}

const other = state();
function corps(i, T, o) {
  const k = partAt(T); FORM[k](i, T - START[k], o);
  const left = k < 6 ? START[k + 1] - T : TURN;
  if (left < TURN) {
    const t = ease((TURN - left - hash(i + 5) * .9) / (TURN - .9));
    if (t > 0) { FORM[k + 1](i, T - START[k + 1], other); mix(o, other, t); }
  }
}
// The three who are not in the corps follow marks: [time, x, z, facing, pose, how far gone out].
const MARKS = {
  [QUEEN]: [[0, 0, -4.8, 0, FLOOR, 1], [.6, 0, -4.8, 0, BOURREE, 1], [2.6, 0, -4.6, 0, BOURREE, 0], [5, -3.7, -3.2, -1, COMMAND, 0], [7, -4.4, .6, -.6, COMMAND, 0],
    [9, 0, 2.6, 1.6, COMMAND, 0], [11, 4.4, .4, 2.6, COMMAND, 0], [13.4, 2.4, -2.6, -1.2, BOURREE, 0], [15.4, 0, -.2, 0, CROWN, 0], [20, 0, -.4, 0, CROWN, 0],
    [24.5, 0, -5.6, 0, COMMAND, 0], [42, 0, -5.8, 0, REFUSE, 0], [46.4, -2.7, 2.9, -2.5, COMMAND, 0], [55, -2.5, 3, -2.5, COMMAND, 0], [60, 2, 3.6, 2.4, REFUSE, 0],
    [65, 5.6, 2.4, -2, COMMAND, 0], [84, 5.4, 2, -2, COMMAND, 0], [88, 0, -.7, 0, CROWN, 0], [102, 0, -.7, 0, CROWN, 0], [107, 1.4, 3.5, -1.5, COMMAND, 0],
    [128, 1.6, 3.4, -1.4, COMMAND, 0], [133, 0, -4.8, 0, REFUSE, 0], [138, 0, -4.8, 0, BOW, 0], [142, 0, -4.8, 0, FLOOR, 1], [148, 0, -4.8, 0, FLOOR, 1]],
  [GISELLE]: [[0, -3.7, 1.5, 0, FLOOR, 1], [44.5, -3.7, 1.5, .5, FLOOR, 1], [48, -3.6, 1.6, .6, BOURREE, 0], [49.5, -3.4, 1.7, .8, ARABESQUE, 0], [53, -3.2, 1.8, .8 + TAU * 2, ARABESQUE, 0],
    [55, -.9, 3.5, 1, ARABESQUE, 0], [56.8, 1.6, 1.5, 2.1, ARABESQUE, 0], [58.6, 3.4, 3.6, .8, ARABESQUE, 0], [61, 5.6, 1.6, 2, CROWN, 1], [103, -2.9, 1.3, 1.4, WALTZ, 1],
    [106, -3.1, 1.2, 1.4, WALTZ, 0], [128, -3.1, 1.2, 1.4, WALTZ, 0], [133.5, 3.2, 1.7, -.6, BOURREE, 0], [138, 3.4, 1.8, -.8, BOW, 0], [144.4, 3.5, 1.8, -.8, FLOOR, 0], [147.6, 3.5, 1.8, -.8, FLOOR, 1]],
  [MAN]: [[0, .2, 3.4, Math.PI, WALTZ, 1], [60.5, .2, 3.2, Math.PI, WALTZ, 1], [63, .2, -.3, 2, WALTZ, 0], [68, .5, -.7, 8, RUSH, 0], [73, 0, -.2, 16, WALTZ, 0], [77, .4, -.6, 28, CROWN, 0],
    [79.4, .1, -.5, 36, WALTZ, 0], [82.6, -4.6, -6, 37.2, RUSH, 0], [84, -5, -6.6, 37.2, FLOOR, 1], [103, -3.95, 1.25, 1.1, KNEEL, 1], [105.6, -3.95, 1.25, 1.1, KNEEL, 0],
    [128, -3.95, 1.25, 1.1, KNEEL, 0], [133.5, 4.15, 2.05, -2, KNEEL, 0], [148, 4.15, 2.05, -2, KNEEL, .35]],
};
function soloist(r, T, o) {
  const m = MARKS[r]; let k = 0; while (k < m.length - 2 && T >= m[k + 1][0]) k++;
  const a = m[k], b = m[k + 1], t = ease((T - a[0]) / (b[0] - a[0]));
  set(o, lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t), a[4], b[4], t);
  o.out = lerp(a[5], b[5], t); o.wing = r === MAN ? 0 : 1;
  const d = Math.hypot(b[1] - a[1], b[2] - a[2]), go = 4 * t * (1 - t) * clamp(d / 3, 0, 1);
  if (r !== MAN) for (let p = 0; p < NP; p++) o.w[p] = lerp(o.w[p], p === BOURREE ? 1 : 0, go * .5);
  else if (T > 63 && T < 82) { o.tilt = .16 * Math.sin(T * 2.3); o.spin = 1; }
  if (r === QUEEN && T < 5) o.veil = 1 - ease((T - 2) / 1.2);      // Justamant: the veil drops through the floor as she reaches stage level
  if (r === GISELLE && T < 51) { o.veil = 1 - ease((T - 48) / 1.4); o.wing = ease((T - 49) / 2); }
  if (T > 49.5 && T < 53 && r === GISELLE) o.spin = 1.2;
}
export const NIGHT_LENGTH = NIGHT;
export function stateAt(r, T, o) { if (r < N) corps(r, T, o); else soloist(r, T, o); return o; }

// The ground plan of one formation as an SVG path pair (used once, to draw the static diagrams in the page).
export function plan(k) {
  const a = state(), b = state(), T = START[k] + SHOW[k], f = (n) => String(Math.round(n * 100) / 100);
  let dots = '', tails = '';
  for (let i = 0; i < N; i++) {
    stateAt(i, T, a); stateAt(i, T - .55, b);
    dots += `M${f(a.x)} ${f(a.z)}h0`;
    if (Math.hypot(a.x - b.x, a.z - b.z) > .12) tails += `M${f(b.x)} ${f(b.z)}L${f(a.x)} ${f(a.z)}`;
  }
  return { dots, tails, queen: stateAt(QUEEN, T, a) && [f(a.x), f(a.z)] };
}

// ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
// Points
// ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
const P_LIMB = 0, P_TORSO = 1, P_HEAD = 2, P_SKIRT = 3, P_WING = 4, P_VEIL = 5, P_CROWN = 6, P_BRANCH = 7, P_HEART = 8, P_RING = 9, P_FACE = 10;

// One body as a cloud: every point knows its part, its place on that part and a seed. On each part the points follow a
// low-discrepancy sequence, evenly spaced like the dots of a stipple engraver, so any prefix of the list is the whole
// body at a lower density, without clumps or holes.
function body(count) {
  const r = rng(1841), d = new Float32Array(count * 8), next = new Map(), frac = (x) => x - Math.floor(x);
  const even = (key) => { const n = (next.get(key) || 0) + 1; next.set(key, n); return [frac(.5 + n * .7548776662 + (r() - .5) * .01), frac(.5 + n * .5698402910 + (r() - .5) * .01)]; };
  const limbs = [[4, 5, .037, .03], [5, 6, .03, .02], [6, 7, .021, .009], [8, 9, .037, .03], [9, 10, .03, .02], [10, 11, .021, .009],
    [12, 13, .074, .047], [13, 14, .047, .027], [14, 15, .029, .013], [16, 17, .074, .047], [17, 18, .047, .027], [18, 19, .029, .013]];
  limbs.push([2, 3, .047, .041]);                                 // the neck
  const share = [1.1, .9, .5, 1.1, .9, .5, 1.2, 1.4, .9, 1.2, 1.4, .9, .34], sum = share.reduce((a, b) => a + b, 0);
  const parts = [[P_SKIRT, .385], [P_LIMB, .26], [P_TORSO, .105], [P_HEAD, .067], [P_WING, .065], [P_VEIL, .06], [P_CROWN, .028], [P_BRANCH, .012], [P_HEART, .01], [P_RING, .006], [P_FACE, .012]];
  for (let k = 0; k < count; k++) {
    let x = r(), p = 0; while (p < parts.length - 1 && (x -= parts[p][1]) > 0) p++;
    const part = parts[p][0], o = k * 8; let [u, a] = even(part), b0 = 0, b1 = 0, b2 = 0, b3 = 0; a *= TAU;
    if (part === P_LIMB) {
      let y = r() * sum, l = 0; while (l < 12 && (y -= share[l]) > 0) l++;
      const [A, B, ra, rb] = limbs[l], arm = l < 6, end = l < 12 && l % 3 === 2; [u, a] = even('l' + l); a *= TAU;
      b0 = A; b1 = B; b2 = lerp(ra, rb, u); b3 = l > 5 && l < 12 ? (end ? 2 : 1) : 0;
      if (l === 12) u *= .72;
      else if (arm && !end) {                                        // shoulder and elbow are round: each length ends in half a ball
        const long = Math.hypot(...[0, 1, 2].map((q) => POSE[0][A * 3 + q] - POSE[0][B * 3 + q])), at = lerp(-ra, long + rb, u), past = at < 0 ? -at / ra : at > long ? (at - long) / rb : 0;
        u = at / long; b2 = lerp(ra, rb, clamp(u, 0, 1)) * Math.sqrt(1 - past * past);
      }
      if (l === 7 || l === 10) b2 += .012 * Math.sin(clamp(u * 1.55, 0, 1) * Math.PI);             // the calf
      else if (l === 6 || l === 9) b2 += .006 * Math.sin(clamp(u, 0, 1) * Math.PI);
      else if (end && arm) { b2 = u < .4 ? lerp(.019, .031, u / .4) : lerp(.031, .008, (u - .4) / .6); b3 = -1; }   // a flat hand: wrist, palm, fingertips
      else if (end) b2 = u < .3 ? lerp(.028, .034, u / .3) : lerp(.034, .017, (u - .3) / .7);          // a slipper with a small blunt tip
      else if (l % 3 === 1) b2 += .004 * Math.sin(clamp(u * 1.8, 0, 1) * Math.PI);
    } else if (part === P_SKIRT) {
      b0 = Math.floor(r() * 3); const hem = r() < .15; [u, a] = even((hem ? 'h' : 's') + b0); a *= TAU; u = hem ? 1 - u * .004 : Math.sqrt(u) * .985;      // a clean line of points along each hem
    } else if (part === P_WING) {
      b0 = r() < .5 ? -1 : 1; const low = r() < .36, edge = r() < .45, q = even((low ? 'w' : 'W') + edge + b0), rad = edge ? 1 : Math.sqrt(q[0]), t = q[1] * TAU;
      const ex = Math.cos(t) * rad * (low ? .12 : .2), ey = Math.sin(t) * rad * (low ? .07 : .1), c = low ? -.55 : .82;
      u = (low ? .13 : .2) + ex * Math.cos(c) - ey * Math.sin(c); a = (low ? -.07 : .17) + ex * Math.sin(c) + ey * Math.cos(c);
      const eye = Math.hypot(u - .27, a - .25); b2 = rad === 1 ? 1.5 : Math.abs(eye - .035) < .013 ? 1.8 : .5;     // the eyed wing of Brandard's print
    } else if (part === P_HEAD) { b0 = r() < .24 ? 1 : 0; [u, a] = even('H' + b0); a *= TAU; u = Math.acos(1 - 2 * u); }
    else if (part === P_BRANCH) { b2 = Math.pow(r(), 1.5) * .05; }
    else if (part === P_FACE) {                                       // lowered eyelids, brows, the line of the nose, a closed mouth
      const f = Math.floor(r() * 10), t = r() * 2 - 1, e = f % 2 ? 1 : -1, c = 1 - t * t;
      if (f < 4) { u = e * .031 + t * .0165; a = .006 - c * .0075; } else if (f < 6) { u = e * .033 + t * .02; a = .03 + c * .006; }
      else if (f < 7) { u = .004 + (t > .4 ? (t - .4) * .008 : 0); a = -.012 - t * .016; } else { u = t * .0155; a = f < 9 ? -.047 - c * .002 : -.053 - c * .005; }
      u += (r() - .5) * .0016; a += (r() - .5) * .0016;
    }
    d.set([part, u, a, r(), b0, b1, b2, b3], o);
  }
  return d;
}

const VERT_BODY = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) in vec4 a; layout(location=1) in vec4 b;
uniform sampler2D uJ; uniform int uRow; uniform mat4 uVP; uniform vec3 uEye;
uniform float uPpm, uDpr, uT, uGain, uMirror, uGlow, uSun, uSkirt, uFocus, uBig, uSolo;
uniform vec4 uLight, uPage; uniform vec3 uLightCol;
out vec4 vC;
float h1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
#define J(k) texelFetch(uJ, ivec2(k, row), 0)
float hide(vec3 p, vec3 c, float r) { vec3 d = normalize(p - uEye); float t = dot(c - uEye, d); return t < distance(p, uEye) - .03 ? smoothstep(r * .8, r, distance(uEye + d * t, c)) : 1.; }
// Does the limb from A to B, r thick, stand between the eye and p?
float past(vec3 p, vec3 A, vec3 B, float r) {
  vec3 d = normalize(p - uEye), w = A - uEye, l = B - A; float b = dot(d, l), s = clamp((b * dot(d, w) - dot(l, w)) / max(dot(l, l) - b * b, 1e-5), 0., 1.);
  vec3 q = A + l * s; float t = dot(q - uEye, d); return t < distance(p, uEye) - .035 ? smoothstep(r * .92, r * 1.12, distance(uEye + d * t, q)) : 1.;
}
// The two halves of an arm are one skin: nothing is drawn where one runs inside the other.
float outside(vec3 p, vec3 A, vec3 B, float r) { vec3 l = B - A; return step(r, distance(p, A + l * clamp(dot(p - A, l) / dot(l, l), 0., 1.))); }
void main() {
  int row = uRow + gl_InstanceID; float id = float(row % ${CAST});
  vec4 mV = J(20), mH = J(21), mW = J(22), mC = J(23);
  int part = int(a.x + .5); float u = a.y, an = a.z, sd = a.w;
  gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; vC = vec4(0.);
  if (mH.z < .004) return;
  vec3 P = J(0).xyz, C = J(1).xyz, K = J(2).xyz, H = J(3).xyz;
  vec3 F = vec3(mH.x, 0., mH.y), S = vec3(mH.y, 0., -mH.x);
  vec3 up = normalize(C - P), X = normalize(J(4).xyz - J(8).xyz), Z = normalize(cross(X, up));
  vec3 p, n = up; float br = 1., ink = uPage.a * min(1., uPage.r * 1.06); bool thin = false;
  if (part == 0) {
    vec3 A = J(int(b.x)).xyz, B = J(int(b.y)).xyz, d = normalize(B - A + vec3(1e-5));
    vec3 U = normalize(cross(d, abs(d.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), V = cross(d, U);
    vec2 slab = b.w < -.5 ? vec2(1.25, .5) : vec2(1.); n = cos(an) * U + sin(an) * V; p = mix(A, B, u) + (cos(an) * U * slab.x + sin(an) * V * slab.y) * b.z; br = .66;
    if (uFocus > .5 && uFocus < 1.5) br *= b.w > 1.5 ? 2.6 : .5;
    if (uFocus > 2.5) br *= b.w > .5 ? 1.7 : 1.1;
  } else if (part == 1) {
    vec3 c = u < .55 ? mix(P + up * .03, C, u / .55) : mix(C, K, (u - .55) / .45);
    float w = mix(.118, .086, smoothstep(0., .3, u)); w = mix(w, .128, smoothstep(.3, .66, u)); w = mix(w, .15, smoothstep(.66, .86, u)); w = mix(w, .042, smoothstep(.86, 1., u));
    n = normalize(cos(an) * X + sin(an) * Z * 1.3); p = c + X * cos(an) * w + Z * sin(an) * w * .66; br = u > .8 ? mix(.6, .34, ink) : .84;     // the low neck of the bodice
    if (uFocus > .5 && uFocus < 1.5) br *= .5;
  } else if (part == 2) {
    vec3 hu = normalize(H - K);
    n = sin(u) * cos(an) * X + cos(u) * hu + sin(u) * sin(an) * Z;
    p = b.x > .5 ? H - Z * .085 + hu * .035 + n * .047 : H + n * vec3(1.) * .083 + hu * cos(u) * .026;
    float hair = b.x > .5 ? 1. : smoothstep(-.05, .05, cos(u) * .75 - sin(u) * sin(an) * .62 + .12);
    br = mix(mix(uSolo > .5 ? .8 : 2.3, .13, ink), mix(.42, 1.7, ink) * (.65 + .45 * sin(an * 26.)), hair); if (b.x < .5 && hair > .5 && abs(sin(u) * cos(an)) < .06) br *= .25;
  } else if (part == 3) {
    float s = u, len = mV.w * (1. - .085 * b.x), an2 = an + mW.w * s * .55;
    vec3 dn = normalize(mix(vec3(0., -1., 0.), -up, .38)), w0 = mix(P, C, .2);
    vec3 dir = cos(an2) * S + sin(an2) * F;
    float fold = cos(an2 * (13. + b.x * 4.) + id * 2.1 + b.x), wide = mV.w > .5 ? .5 - .045 * b.x : .2;
    float r = (.088 + wide * (1. - pow(1. - s, 2.1))) * (1. + .055 * s * fold);
    p = w0 + dir * r + dn * len * pow(s, 1.18);
    for (int l = 0; l < 2; l++) {                                      // the raised leg carries the tulle with it
      vec3 hp = J(12 + l * 4).xyz, ld = normalize(J(13 + l * 4).xyz - hp);
      float hz = smoothstep(-.7, -.02, ld.y); if (hz <= 0.) continue;
      vec2 lh = normalize(ld.xz + vec2(1e-4)); float c = dot(dir.xz, lh), w = hz * smoothstep(-.2, .85, c) * (.3 + .7 * s);
      vec3 side = dir - vec3(lh.x, 0., lh.y) * c;
      vec3 q = hp + ld * (.08 + len * s * .97) + side * (.1 + .4 * s) + vec3(0., .085 - .62 * s * (1. - c), 0.);
      p = mix(p, q, w);
    }
    vec3 lag = mV.xyz; lag *= min(1., 2.2 / (length(lag) + .001));
    p -= lag * s * s * .12; p += dir * sin(uT * 1.6 + an2 * 3. + id) * .012 * s;
    if (p.y < .012) { p += dir * (.012 - p.y) * .7; p.y = .012 + h1(sd) * .025; }
    n = normalize(dir + vec3(0., .3, 0.)); thin = true;
    br = (.5 + .34 * fold) * (s > .984 ? 1.9 : .8) * uSkirt;
    if (uFocus > .5 && uFocus < 1.5) br *= .55;
  } else if (part == 4) {
    if (mW.x < .02) return;
    float fl = .55 + .22 * sin(uT * 4.2 + id * 1.7); vec3 w = mix(C, K, .35) - Z * .085;
    p = w + (X * b.x * cos(fl) - Z * sin(fl)) * u * 1.25 * mW.x + up * a.z * 1.25 * mW.x; n = Z; br = b.z * .62 * mW.x * mix(1., hide(p, H, .1) * hide(p, K, .06) * hide(p, C, .13) * hide(p, mix(C, K, .5), .13), uPage.a); an = 0.;
  } else if (part == 5) {
    if (mW.y < .02) return;
    float s = u, r = .115 + .12 * sqrt(s) + .17 * s; vec3 c = mix(H + vec3(0., .13, 0.), P - vec3(0., .42, 0.), s);
    c.xz = mix(H.xz, P.xz, smoothstep(0., .6, s)); vec3 dir = cos(an) * S + sin(an) * F;
    p = c + dir * r * (1. + .06 * cos(an * 9.)) - mV.xyz * s * .1; n = dir; thin = true; br = .62 * mW.y;
  } else if (part == 6) {
    if (mH.w > .5) return; vec3 hu = normalize(H - K);
    float f = floor(sd * 11.), g = (f + .3 * h1(f + id)) / 11. * 6.2832, t = an, c = step(u, .16); vec3 N = cos(g) * X + sin(g) * Z, V = -sin(g) * X + cos(g) * Z;   // eleven small flowers, five petals each
    p = H + hu * (.08 + .014 * sin(g)) + N * (.079 + .004 * c) + (cos(t) * V + sin(t) * hu) * mix((.022 + .004 * h1(f)) * (.42 + .58 * pow(abs(cos(t * 2.5)), .7)) * (.94 + .06 * u), .004 * u * 6., c);
    br = mix(.6, 1.5, smoothstep(110., 260., uPpm / distance(uEye, H))) * smoothstep(-.1, .25, dot(N, normalize(uEye - H)));
  } else if (part == 7) {
    if (mC.w < .5) return; vec3 A = J(11).xyz, d = normalize(A - J(9).xyz + vec3(0., .35, 0.));
    vec3 U = normalize(cross(d, vec3(1., .1, 0.))); p = A + d * u * .46 + (cos(an) * U + sin(an) * cross(d, U)) * b.z; br = 1.2;
  } else if (part == 8) {
    if (uFocus < .5 || uFocus > 1.5) return; float q = pow(h1(sd * 5.), .6) * .05 * (1. + .12 * sin(uT * 1.2));
    p = C + X * .035 + Z * .03 + up * .02 + (vec3(cos(an) * sin(u * 3.14), cos(u * 3.14), sin(an) * sin(u * 3.14))) * q; br = 3.2;
  } else if (part == 9) {
    if (uFocus < 1.5 || uFocus > 2.5) return; vec3 A = mix(J(6).xyz, J(7).xyz, .62), d = normalize(J(7).xyz - J(6).xyz), U = normalize(cross(d, vec3(0., 1., .1)));
    p = A + (cos(an) * U + sin(an) * cross(d, U)) * .017; br = 3.;
  }
  if (part == 10) {
    float z = 1. - (u * u) / .0069 - (an * an) / .0119; vec3 hu = normalize(H - K); p = H + X * u + hu * an + Z * (.083 * sqrt(max(0., z)) + (an < .006 && an > -.03 && abs(u) < .012 ? .012 : .002)); n = Z; br = 1.5; an = 0.;
  }
  // A ghost is seen through. A drawing in ink, and every head, hides its far side.
  if (part < 3) { vec3 v = normalize(uEye - p); float seen = smoothstep(-.2, .15, dot(part == 2 && b.x > .5 ? normalize(n - Z * 1.6) : n, v)); br *= mix(1., seen, part == 2 ? 1. : uPage.a); }
  // The body on its own is drawn like a plate: what stands in front hides what lies behind, so crossed arms read as arms.
  if (uSolo > .5 && part != 8 && part != 9) {
    int j = part == 0 ? int(b.x) : -1; bool left = j >= 4 && j < 7, right = j >= 8 && j < 11;
    if (!left) br *= past(p, J(4).xyz, J(5).xyz, .036) * past(p, J(5).xyz, J(6).xyz, .029) * past(p, J(6).xyz, J(7).xyz, .025);
    if (!right) br *= past(p, J(8).xyz, J(9).xyz, .036) * past(p, J(9).xyz, J(10).xyz, .029) * past(p, J(10).xyz, J(11).xyz, .025);
    if (j == 4 || j == 8) br *= outside(p, J(j + 1).xyz, J(j + 2).xyz, .028); if (j == 5 || j == 9) br *= outside(p, J(j - 1).xyz, J(j).xyz, .028);
    if (part == 3 || part == 5 || left || right) br *= mix(1., past(p, mix(P, C, .35), C, .1), part == 5 ? .5 : 1.);
  }
  // Going out: the points let go one after the other and drop on the grass.
  float gone = mW.z, k = clamp(gone * 1.7 - h1(sd * 7.7) * .7, 0., 1.);
  p.xz += (vec2(h1(sd * 3.1), h1(sd * 5.3)) - .5) * k * .5; p.y = mix(p.y, .03 + h1(sd * 2.2) * .1, k * k); br *= 1. - k;
  vec3 e = uEye - p; float dist = length(e), facing = abs(dot(n, e / dist)), rim = 1. - facing;
  if (part != 6 && part != 10) {
    float form = dot(n, normalize(vec3(-.5, .72, .48)));                // moonlight from the upper left; in ink the same side is left white
    float lit = thin ? mix(.5, 1.5, rim * rim) : mix(.5, 1.05, rim * rim) * (.72 + .5 * max(0., form));
    float cut = thin ? mix(.42, 1.7, rim * rim) : .2 + .62 * smoothstep(.45, -.75, form) + 1.35 * rim * rim * rim;
    br *= mix(lit, cut, ink);
  }
  if (uLight.w > .01) { float l = max(0., dot(n, uLight.xyz)), fall = uLight.y < 0. ? 1.5 * exp(-p.y * 1.15) + .1 : .35 + p.y * .5; br *= mix(1., (.1 + 1.9 * l) * fall, uLight.w); }
  if (uMirror > .5) { br *= .2 * exp(-p.y * 1.5); p.y = -p.y; }
  gl_Position = uVP * vec4(p, 1.);
  float ppm = uPpm / dist, near = smoothstep(1.7, 3.4, dist);
  float px = clamp(ppm * .0088 * (.65 + .75 * h1(sd * 1.7)) * uBig, uDpr * .95, uDpr * 3.4);
  br *= clamp(pow(ppm / 80., 1.1), .55, 1.5) * near * mH.z * uGain * 1.1;
  if (uGlow > 1.5) {                                                    // her shadow: it keeps the trees and the dancers behind her out of her body
    if (part > 3) return; gl_PointSize = clamp(ppm * (part == 3 ? .17 : part == 0 ? .075 : .16), uDpr * 2., 260.);
    vC = vec4((part == 3 ? .3 : .62) * (1. - k) * near * min(1., mH.z) * uGain, 0., 0., 2.); return;
  }
  if (uGlow > .5) { px = min(ppm * .3, 240.); br *= .016; }
  if (uSolo > .5) { px *= mix(1., .62 + .5 * sqrt(clamp(br, 0., 1.6)), ink); br = mix(br, pow(max(br, 0.), .7) * 1.15, ink); }     // tone by the size of the dot, as in stipple
  if (part == 10) { br *= smoothstep(110., 240., ppm) * smoothstep(0., .35, dot(n, normalize(e))); px = min(px, uDpr * 1.5); }
  gl_PointSize = px;
  vec3 col = mix(mC.rgb, vec3(1., .74, .52), uSun * .62); col = mix(col, uLightCol, uLight.w * .8);
  vC = vec4(col * br, uGlow > .5 ? 1. : 0.);
}`;

// What lies behind the canvas: the sun of css/wilis.css and the paper. Over a bright ground a point has to take away
// exactly as much light as is there, or "difference" would turn it into a false colour.
const GROUND = `
uniform vec4 uDay, uPage; uniform float uEdge;
vec3 ground() {
  float d = distance(gl_FragCoord.xy, uDay.xy) / max(uDay.z, 1.); vec3 c = mix(vec3(1., .953, .863), vec3(.973, .851, .659), smoothstep(0., .07, d));
  c = mix(c, vec3(.867, .616, .424), smoothstep(.07, .19, d)); c = mix(c, vec3(.604, .373, .353), smoothstep(.19, .35, d)); c = mix(c, vec3(.294, .227, .298), smoothstep(.35, .55, d)); c = mix(c, vec3(.106, .11, .157), smoothstep(.55, .78, d));
  return mix(c * (1. - smoothstep(.78, 1., d)) * uDay.w, uPage.rgb, uPage.a);
}
// At night light adds up. By day ink covers ink: alpha 1 replaces what is there, alpha 0 adds to it.
vec4 onto(vec3 c, float a) {
  vec3 g = ground(); float cover = min(1., dot(c, vec3(.3, .4, .3)) * 1.25) * a, day = smoothstep(.1, .34, dot(g, vec3(.3, .5, .2)));
  return vec4(mix(c * a, g * cover, day), day * cover) * mix(.05, 1., smoothstep(uEdge * .82, uEdge * 1.16 + 1., gl_FragCoord.x));
}`;
const FRAG = `#version 300 es
precision highp float; in vec4 vC; out vec4 o;${GROUND}
void main() { float d = length(gl_PointCoord - .5) * 2.;
  if (vC.a > 1.5) { o = vec4(0., 0., 0., vC.r * smoothstep(1., .35, d) * (1. - smoothstep(.1, .34, dot(ground(), vec3(.3, .5, .2))))); return; }
  float a = vC.a > .5 ? pow(max(0., 1. - d), 2.2) : smoothstep(1.05, .55, d); o = onto(vC.rgb, a); }`;

// Everything that is not a dancer: 0 the print, 1 grass, 2 the cross, 3 night flowers, 4 will-o'-the-wisps, 5 mist,
// 6 the wall around the cross.
const VERT_WORLD = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec4 a; layout(location=1) in vec4 b;
uniform mat4 uVP; uniform vec3 uEye, uOpen; uniform float uPpm, uDpr, uT, uGain, uSun, uFlower, uBeam, uWisp; uniform vec4 uHit;
out vec4 vC;
void main() {
  vec3 p = a.xyz; int kind = int(a.w + .5); float br = b.x, sd = b.z, px = uDpr * b.y; vec3 col = vec3(.66, .75, .88); float soft = 0.;
  if (kind == 0) {
    float hgt = max(0., p.y - 1.); p.x += sin(uT * .5 + p.y * .7 + p.x * .3) * .009 * hgt; br *= 1. + .1 * sin(uT * .8 + sd * 40.);
    col = mix(vec3(.34, .47, .9), vec3(.93, .96, 1.), smoothstep(.3, .9, b.w));     // the deepest ink is the brightest light, as in the theatre of this site
    float warm = exp(-distance(p.xy, uOpen.xy) / 7.); col = mix(col, vec3(1., .8, .6), uSun * warm); br *= 1. + uSun * .5;
  } else if (kind == 1) { br *= .55 + .25 * sin(uT * .7 + sd * 30.); p.x += sin(uT + sd * 9.) * .02 * p.y; }
  else if (kind == 2) { br *= .8; col = vec3(.93, .93, .9); }
  else if (kind == 3) { float o = clamp(uFlower * 1.8 - sd * .8, 0., 1.); if (o <= 0.) { gl_Position = vec4(2., 2., 2., 1.); vC = vec4(0.); return; } p.y *= o; br *= o; col = mix(vec3(.86, .92, 1.), vec3(1., .86, .74), uSun); }
  else if (kind == 4) { float t = uT * (.22 + sd * .3) + sd * 60.; p += vec3(sin(t) * 1.6, sin(t * 1.7) * .4, cos(t * .8) * 1.3); br *= uWisp * pow(.5 + .5 * sin(t * 5.), 3.); col = vec3(.75, .9, 1.); }
  else if (kind == 5) { p.x += sin(uT * .06 + sd * 50.) * 1.8; p.z += cos(uT * .05 + sd * 30.) * .8; soft = 1.; br *= 1. + uSun; }
  else {
    float hit = 0.; vec3 d = normalize(a.xyz - vec3(${GRAVE[0].toFixed(2)}, 0., ${GRAVE[1].toFixed(2)}));
    for (int v = 0; v < 4; v++) { float age = uHit[v]; if (age > 6.) continue; float an = -1.12 + float(v) * .68; vec3 c = normalize(vec3(cos(an), .55, sin(an)));
      float g = acos(clamp(dot(d, c), -1., 1.)); hit += exp(-age * 1.7) * (exp(-pow((g - age * .95) * 5., 2.)) + .5 * exp(-g * g * 5.)); }
    br *= hit; col = vec3(.95, .96, 1.);
  }
  br *= 1. + uBeam * 4.5 * exp(-dot(p.xz - vec2(-3.7, 1.5), p.xz - vec2(-3.7, 1.5)) * .55);
  gl_Position = uVP * vec4(p, 1.); float dist = distance(uEye, p), ppm = uPpm / dist;
  if (soft > .5) { gl_PointSize = min(ppm * b.y, 420.); br *= smoothstep(1.5, 6., dist); }
  else gl_PointSize = clamp(px * clamp(ppm / 60., .75, 2.2), uDpr * .8, uDpr * 3.2);
  br *= kind == 0 ? smoothstep(2., 6.5, dist) : smoothstep(.4, 2.2, dist); vC = vec4(col * br * uGain, soft);
}`;

const VERT_TRAIL = `#version 300 es
precision highp float; layout(location=0) in vec4 a; uniform mat4 uVP; uniform float uDpr, uGain; out vec4 vC;
void main() { gl_Position = uVP * vec4(a.x, .015, a.y, 1.); gl_PointSize = uDpr * mix(1.1, 2., a.z); vC = vec4(mix(vec3(.56, .65, .76), vec3(.95, .74, .5), a.w) * a.z * uGain, 0.); }`;

// The 1845 engraving as a relief of light. Every point is a grain of its ink, in negative, and Marigold's depth map says how
// far it stands from the stalls: dark hollows recede, branches and banks come forward. From the seat the drawing lines up;
// from the side it opens. What lies below the ground line becomes a strip of meadow at the foot of the trees, and the
// stage in front of it stays clear for the dancers.
const PIC = { w: 22, ratio: 990 / 1600, back: -11, ground: .74, eye: [0, 2.4, 16], relief: 4.4 };
const OPENING = [.095 * PIC.w, (PIC.ground - .52) * PIC.w * PIC.ratio, PIC.back - .6];
function place(nx, ny, d) {
  const E = PIC.eye, h = PIC.w * PIC.ratio, up = (PIC.ground - ny) * h, z = PIC.back + d * PIC.relief + Math.pow(Math.abs(nx) * 2, 2.4) * 4.6, s = (E[2] - z) / (E[2] - PIC.back), x = nx * PIC.w * s;
  if (up < 0) return [x, .02, z - up / h / (1 - PIC.ground) * 4.4];
  return [x, up > E[1] ? E[1] + (up - E[1]) * s : up, z];
}
async function forest(target) {
  const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
  const [im, dm] = await Promise.all([load('assets/acts/act-wilis-glade-1845.webp'), load('assets/acts/act-wilis-glade-1845-depth-hq.webp')]);
  const w = im.naturalWidth, h = im.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(im, 0, 0); const px = cx.getImageData(0, 0, w, h).data;
  // Depth is read at a quarter of the size: the grain of the map would only roughen the relief.
  const dw = w >> 2, dh = h >> 2; cx.drawImage(dm, 0, 0, dw, dh); const dz = cx.getImageData(0, 0, dw, dh).data, seen = new Uint32Array(256);
  for (let k = 0; k < dw * dh; k++) seen[dz[k * 4]]++;
  const level = (q) => { let v = 0, n = seen[0]; while (v < 255 && n < q * dw * dh) n += seen[++v]; return v; }, lo = level(.02), hi = Math.max(lo + 1, level(.98));
  const depth = (u, v) => { const x = clamp(u * dw - .5, 0, dw - 1.001), y = clamp(v * dh - .5, 0, dh - 1.001), i = x | 0, j = y | 0, k = (j * dw + i) * 4, fx = x - i, fy = y - j;
    return clamp((lerp(lerp(dz[k], dz[k + 4], fx), lerp(dz[k + dw * 4], dz[k + dw * 4 + 4], fx), fy) - lo) / (hi - lo), 0, 1); };
  const r = rng(24), ink = new Float32Array(w * h), pick = []; let sum = 0;
  for (let k = 0; k < w * h; k++) {
    const v = 1 - (px[k * 4] * .3 + px[k * 4 + 1] * .59 + px[k * 4 + 2] * .11) / 255, u = (k % w) / w, t = k / w / h;
    // The sheet has no straight edge: towards its border the grains thin out along an uneven line.
    const rag = Math.min(u, 1 - u, t * 1.3, (1 - t) * 1.4) + Math.sin(u * 17) * .012 + Math.cos(t * 15) * .012 + Math.sin((u - t) * 29) * .008;
    ink[k] = v < .3 ? 0 : clamp((v - .24) * 1.5, 0, 1) * smoothstep(.01, .13, rag); sum += ink[k];
  }
  for (let k = 0; k < w * h; k++) if (ink[k] > 0 && r() * sum < ink[k] * target) pick.push(k);
  for (let k = pick.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)), t = pick[k]; pick[k] = pick[j]; pick[j] = t; }      // any prefix is the whole wood
  const points = new Float32Array(pick.length * 8);
  pick.forEach((k, n) => {
    const u = (k % w + r()) / w, v = (Math.floor(k / w) + r()) / h, d = depth(u, v), [x, y, z] = place(u - .5, v, d), low = Math.max(0, (v - PIC.ground) / (1 - PIC.ground));
    points.set([x, y + (low ? r() * r() * .5 * d : 0), z, 0, Math.pow(ink[k], 1.35) * (.62 + .36 * d) * (low ? .34 * (1 - low) : 1), 1 + d * .4, r(), ink[k]], n * 8);
  });
  return points;
}
function scenery() {
  const r = rng(7), out = [], put = (x, y, z, kind, br, size, sd = r()) => out.push([x, y, z, kind, br, size, sd, 0]);
  for (let k = 0; k < 5200; k++) { const a = r() * TAU, q = Math.sqrt(r()) * 9; put(Math.cos(a) * q, Math.pow(r(), 3) * .16, Math.sin(a) * q * .82 - .6, 1, .2 + r() * .4 * (1 - q / 10), 1.1); }
  // The marble cross, with the name band the 1845 lithograph gives it: ruled edges and a quiet face
  const [gx, gz] = GRAVE, box = (cy, w, h, deep, b) => {
    const line = (p, q, n, m = 1) => { for (let k = 0; k <= n; k++) { const t = k / n; put(gx + lerp(p[0], q[0], t), cy + lerp(p[1], q[1], t), gz + lerp(p[2], q[2], t), 2, b * m, 1.15); } }, X = w / 2, Y = h / 2, Z = deep / 2;
    for (const [sx, sy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) line([sx * X, sy * Y, -Z], [sx * X, sy * Y, Z], Math.ceil(deep * 60), .35);
    for (const z of [-Z, Z]) for (const e of [-1, 1]) { line([-X, e * Y, z], [X, e * Y, z], Math.ceil(w * 95), z < 0 ? .16 : 1); line([e * X, -Y, z], [e * X, Y, z], Math.ceil(h * 95), z < 0 ? .16 : 1); }
    for (let k = 1; k < w * h * 2600; k++) put(gx + ((k * .7548776662) % 1 - .5) * w, cy + ((k * .5698402910) % 1 - .5) * h, gz + Z, 2, b * .5, 1);
  };
  box(.82, .2, 1.64, .15, .9); box(1.2, .95, .19, .15, .9);
  // A tuft of night flowers on each plant, on the grave and on the mound
  const tuft = (x, z, n, wide, tall, sd) => { for (let f = 0; f < n; f++) { const a = r() * TAU, q = Math.sqrt(r()) * wide, h = tall * (.45 + r() * .7), fx = x + Math.cos(a) * q, fz = z + Math.sin(a) * q, s = clamp(sd + r() * .1, 0, 1), l = (r() - .5) * .16;
    for (let k = 0; k < 9; k++) put(fx + l * (k / 9) ** 2, h * k / 9, fz, 3, .22, .9, s);
    for (let k = 0; k < 22; k++) { const t = r() * TAU, e = Math.sqrt(r()) * (.35 + .65 * Math.abs(Math.cos(t * 2.5))); put(fx + l + Math.cos(t) * .062 * e, h + .05 * e * e, fz + Math.sin(t) * .062 * e, 3, .62, 1, s); } } };
  HOME.forEach(([x, z], i) => tuft(x, z, 7, .42, .34, hash(i + 77))); tuft(gx + .6, gz + .5, 12, .6, .3, .1); tuft(MOUND[0], MOUND[1], 16, .8, .32, .9);
  for (let k = 0; k < 90; k++) put((r() - .5) * 15, .3 + r() * 1.8, -5.5 + r() * 8, 4, 1.1, 2.2);
  for (let k = 0; k < 46; k++) put((r() - .5) * 20, .2 + r() * 1.6, -9 + r() * 11, 5, .017, 2.6 + r() * 2.6);
  for (let k = 0; k < 3400; k++) { const y = r(), a = r() * TAU, q = Math.sqrt(1 - y * y) * 1.95; put(gx + Math.cos(a) * q, y * 2.15, gz + Math.sin(a) * q, 6, 1.1, 1.05); }
  return new Float32Array(out.flat());
}

// ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
// Viewpoints: what to look at, from how far, the angle round the stage and above it, and the half width and height in
// metres that must fit the free part of the screen
// ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
const DEG = Math.PI / 180;
const VIEW = {
  stalls: { t: [0, 1.95, -.6], r: 17, yaw: 0, pitch: 4 * DEG, w: 6.2, h: 2.75 },
  balcony: { t: [0, 1.75, -1], r: 17, yaw: 0, pitch: 8.5 * DEG, w: 6, h: 2.8 },
  gallery: { t: [0, 1.25, -.7], r: 18, yaw: 0, pitch: 17 * DEG, w: 6.4, h: 3.15 },
  ring: { t: [.55, .75, -.5], r: 18, yaw: -6 * DEG, pitch: 30 * DEG, w: 5.7, h: 2.8 },
  flies: { t: [0, 0, -.7], r: 21, yaw: 0, pitch: 87 * DEG, w: 6.7, h: 6.1 },
  among: { t: [-.4, 1.2, -1.3], r: 5.6, yaw: 26 * DEG, pitch: 5 * DEG, w: 2.5, h: 1.45 },
  cross: { t: [-1.3, 1.15, -.1], r: 5.4, yaw: -66 * DEG, pitch: 6 * DEG, w: 2.9, h: 1.55 },
  dawn: { t: [.1, 2.8, -8], r: 17.5, yaw: -3 * DEG, pitch: 3 * DEG, w: 6.4, h: 4.1 },
};
const FOLLOW = ['balcony', 'stalls', 'gallery', 'ring', 'gallery', 'cross', 'stalls'];

if (typeof document !== 'undefined') { const root = document.querySelector('.ed-wilis .wl'); if (root) night(root); plates(); }

function night(root) {
  const $ = (s, from = root) => from.querySelector(s), $$ = (s, from = root) => [...from.querySelectorAll(s)];
  const cv = $('.wl-canvas'), hero = $('#constellation'), dawn = $('#dawn'), anatomy = $('#anatomy'), ground = $('.wl-ground'), sun = $('.wl-sun'), paper = $('.wl-paper');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), portrait = matchMedia('(max-aspect-ratio: 1/1)');
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return;                                   // the page keeps the engraving, the seven plans and all of its text

  // ——— What is on screen
  const ROWS = CAST * 4 + 1, COLS = 24, tex = new Float32Array(ROWS * COLS * 4), ECHO = [0, .13, .28, .46];
  const FULL = 30000;
  const COLOUR = [[.7, .82, 1, 0], [.84, .92, 1, 1], [1, .97, .92, 0], [1, .68, .38, 0]];
  let G = null, W = 0, H = 0, dpr = 1, level = 0;
  const LEVELS = [{ dpr: 2, n: 4600, e: 900, f: 1 }, { dpr: 1.5, n: 3600, e: 700, f: .75 }, { dpr: 1.1, n: 2600, e: 500, f: .5 }, { dpr: .9, n: 1700, e: 0, f: .3 }];

  function build() {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = (vs, fs = FRAG) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); const u = {}; for (let k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; k >= 0; k--) { const n = gl.getActiveUniform(p, k).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    const cloud = (data, stride = 8, usage = gl.STATIC_DRAW) => { const v = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, usage); for (let k = 0; k < stride / 4; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, stride * 4, k * 16); } return { v, buf, n: data.length / stride }; };
    G = { body: prog(VERT_BODY), world: prog(VERT_WORLD), trail: prog(VERT_TRAIL), figure: cloud(body(FULL)), scene: cloud(scenery()), print: null, path: cloud(new Float32Array(CAST * 44 * 4), 4, gl.DYNAMIC_DRAW) };
    G.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, G.tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, COLS, ROWS, 0, gl.RGBA, gl.FLOAT, null);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 1);
    forest(innerWidth < 700 ? 170000 : 420000).then((points) => {
      if (!G || gl.isContextLost()) return;
      G.print = cloud(points); G.since = clock; wake();
    }).catch(() => { /* the dancers do without the trees */ });
  }

  // ——— Time
  let T = SHOW[0] - 6, playing = !calm.matches, clock = 0, jump = null, view = 'follow', drag = [0, 0], slide = [0, 0];
  let S = 0, P = 0, sunNow = 0, page = 1, behind = null, chapter = 0, light = 'moon', tulle = true;
  if (calm.matches) T = START[3] + SHOW[3];
  const cam = { ...VIEW.gallery, t: [...VIEW.gallery.t] }, frame = { l: 0, t: 0, r: 1, b: 1 };
  const solo = { yaw: .5, veil: 0, wing: 0, skirt: 1, w: new Float32Array(NP), lit: 0 }; solo.w[BOURREE] = 1;
  const st = state(), st2 = state(), J = new Float32Array(NJ * 3);

  function who(r, t, o) {
    stateAt(r, clamp(t, 0, NIGHT), o);
    if (jump) { stateAt(r, clamp(jump.from + (t - T), 0, NIGHT), st2); const k = 1 - ease((clock - jump.at) / 2.4); if (k > 0) mix(o, st2, k); }
    if (S > 0) { stateAt(r, START[6] + S * (LAST[6] + 1.5) - (T - t), st2); mix(o, st2, ease(S / .22)); }
    return o;
  }
  // Write one dancer into the texture: joints in the world, then speed, facing, dress and colour.
  function pose(row, o, seed, scale, meta) {
    J.fill(0); for (let p = 0; p < NP; p++) if (o.w[p] > .001) for (let k = 0; k < NJ * 3; k++) J[k] += POSE[p][k] * o.w[p];
    const still = o.w[BOURREE], tap = Math.sin(clock * 21 + seed * 9) * .022 * still * (meta.quiet ? 0 : 1), air = Math.sin(clock * 1.25 + seed * 5);
    J[14 * 3 + 1] += Math.max(0, tap); J[15 * 3 + 1] += Math.max(0, tap); J[18 * 3 + 1] += Math.max(0, -tap); J[19 * 3 + 1] += Math.max(0, -tap);
    for (const k of [6, 7, 10, 11]) J[k * 3 + 1] += air * .014; J[1 * 3 + 1] += air * .004; J[3 * 3] += Math.sin(clock * .7 + seed * 3) * .012;
    for (const [c, p, len] of BONES) { const x = J[c] - J[p], y = J[c + 1] - J[p + 1], z = J[c + 2] - J[p + 2], q = lerp(1, len / (Math.hypot(x, y, z) || 1), .85); J[c] = J[p] + x * q; J[c + 1] = Math.max(.004, J[p + 1] + y * q); J[c + 2] = J[p + 2] + z * q; }
    const sn = Math.sin(o.h), cs = Math.cos(o.h), ts = Math.sin(o.tilt), tc = Math.cos(o.tilt), at = row * COLS * 4;
    for (let k = 0; k < NJ; k++) {
      const x = J[k * 3] * scale, y0 = J[k * 3 + 1] * scale, z0 = J[k * 3 + 2] * scale, y = y0 * tc - z0 * ts * .3, z = z0 * tc + y0 * ts;
      tex[at + k * 4] = o.x + x * cs + z * sn; tex[at + k * 4 + 1] = o.y + y; tex[at + k * 4 + 2] = o.z - x * sn + z * cs;
    }
    tex.set([meta.vx || 0, meta.vy || 0, meta.vz || 0, meta.skirt, sn, cs, meta.alpha, meta.man ? 1 : 0, o.wing, o.veil, o.out, o.spin, ...meta.colour], at + NJ * 4);
  }
  function cast() {
    const now = Array.from({ length: CAST }, () => null);
    for (let e = ECHO.length - 1; e >= 0; e--) for (let r = 0; r < CAST; r++) {
      const o = who(r, T - ECHO[e], st), c = r < N ? 0 : r - N + 1, before = now[r], dt = e < 3 ? ECHO[e + 1] - ECHO[e] : 1;
      const v = before ? [(o.x - before[0]) / dt, (o.y - before[1]) / dt, (o.z - before[2]) / dt] : [0, 0, 0], speed = Math.hypot(...v);
      now[r] = [o.x, o.y, o.z];
      pose(e * CAST + r, o, r, 1 + (hash(r + 31) - .5) * .05, { vx: v[0], vy: v[1], vz: v[2], skirt: r === MAN ? .34 : .8, man: r === MAN, colour: COLOUR[c],
        alpha: e ? [0, .3, .16, .08][e] * clamp(speed / 1.4 - .12, 0, 1) : c === 1 || c === 2 ? 1.35 : 1 });
    }
    return now;
  }

  // ——— The body on its own
  const LOOK = [
    { p: BOURREE, yaw: .42, veil: 0, wing: 0, focus: 1 }, { p: REFUSE, yaw: -.5, veil: .55, wing: 1, focus: 2 },
    { p: ARABESQUE, yaw: 1.25, veil: 0, wing: 0, focus: 3 }, { p: WALTZ, yaw: .3, veil: 0, wing: 1, focus: 0 }];
  function single(dt) {
    const k = LOOK[chapter], a = calm.matches ? 1 : 1 - Math.exp(-dt * 2.6);
    for (let p = 0; p < NP; p++) solo.w[p] = lerp(solo.w[p], p === k.p ? 1 : 0, a);
    solo.yaw = lerp(solo.yaw, k.yaw + slide[0], a); solo.veil = lerp(solo.veil, k.veil, a); solo.wing = lerp(solo.wing, k.wing, a); solo.skirt = lerp(solo.skirt, tulle ? 1 : .07, a); solo.lit = lerp(solo.lit, chapter === 3 ? 1 : 0, a);
    set(st, 0, 0, solo.yaw + Math.sin(clock * .23) * .14, BOURREE); st.w.set(solo.w); st.veil = solo.veil; st.wing = solo.wing;
    const hop = solo.w[ARABESQUE]; st.y = hop * Math.pow(Math.abs(Math.sin(clock * 1.7)), 1.5) * .07;
    pose(CAST * 4, st, 2, 1, { skirt: .82, colour: [.72, .8, .92, 0], alpha: 1, quiet: hop < .5 && chapter !== 0, vz: hop * .5 });
  }

  // ——— Camera
  let free = { l: 0, t: 0, r: 1, b: 1 };
  function measure() {
    const r = cv.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    const want = Math.min(devicePixelRatio || 1, LEVELS[level].dpr); dpr = Math.min(want, 4096 / Math.max(W, H));
    const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const head = $('.wl-title').getBoundingClientRect(), score = $('.wl-score').getBoundingClientRect(), top = hero.getBoundingClientRect().top, side = getComputedStyle($('.wl-title')).writingMode !== 'horizontal-tb';
    free = { l: side ? Math.max(0, head.right - r.left) / W : 0, r: 1, t: side && H > 720 ? .05 : clamp(($('.wl-lede').getBoundingClientRect().bottom - top) / H, 0, .46), b: clamp((score.top - top + 12) / H, .45, 1) };
    root.classList.toggle('wl-side', side);
  }
  const aim = { t: [0, 0, 0] };
  function camera(dt) {
    const k = view === 'follow' ? FOLLOW[partAt(T)] : view; const tall = portrait.matches && view === 'follow' && partAt(T) < 6 && 'stalls balcony gallery ring'.includes(k);
    const v = VIEW[k], d = VIEW.dawn, s = ease(S * 1.15), a = calm.matches || !dt ? 1 : 1 - Math.exp(-dt * 1.7);
    for (let i = 0; i < 3; i++) aim.t[i] = lerp(v.t[i], d.t[i], s);
    for (const n of ['r', 'yaw', 'pitch', 'w', 'h']) aim[n] = lerp(tall && n === 'pitch' ? 31 * DEG : v[n], d[n], s);      // an upright pane is filled from higher up
    if (tall && k === 'ring') aim.w = lerp(4.3, d.w, s);
    aim.yaw += drag[0] * (1 - s); aim.pitch = clamp(aim.pitch + drag[1] * (1 - s), .02, 88 * DEG);
    const b = S > 0 ? Math.max(a, .16) : a;
    for (let i = 0; i < 3; i++) cam.t[i] = lerp(cam.t[i], aim.t[i], b);
    for (const n of ['r', 'yaw', 'pitch', 'w', 'h']) cam[n] = lerp(cam[n], aim[n], b);
    const f = { l: lerp(free.l, 0, s), t: lerp(free.t, .05, s), r: 1, b: lerp(free.b, .95, s) };
    for (const n of ['l', 't', 'r', 'b']) frame[n] = lerp(frame[n], f[n], b);
    return shot(cam, frame);
  }
  function shot(c, f) {
    const cp = Math.cos(c.pitch), eye = [c.t[0] + c.r * Math.sin(c.yaw) * cp, c.t[1] + c.r * Math.sin(c.pitch), c.t[2] + c.r * Math.cos(c.yaw) * cp];
    const asp = W / H, zoom = clamp(Math.min((f.r - f.l) * asp * c.r / c.w, (f.b - f.t) * c.r / c.h), .55, 12), n = .15, z = 90;
    const pr = new Float32Array(16); pr[0] = zoom / asp; pr[5] = zoom; pr[8] = -(f.l + f.r - 1); pr[9] = -(1 - f.t - f.b); pr[10] = (z + n) / (n - z); pr[11] = -1; pr[14] = 2 * z * n / (n - z);
    return { eye, vp: new Float32Array(mul(pr, new Float32Array(lookAt(eye, c.t)))), ppm: zoom * H * dpr / 2 };
  }
  const at = (m, x, y, z) => { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w]; };

  // ——— Drawing
  const paths = new Float32Array(CAST * 44 * 4);
  function draw(dt) {
    const L = LEVELS[level], c = camera(dt), { body: B, world: Q, trail: R } = G;
    const dusk = calm.matches ? 1 : 1 - Math.exp(-(dt || 0) * 2.4), late = ease((T - START[6] - 1.5) / 13) * .62;
    sunNow = S > 0 ? Math.max(S, sunNow * .9) : lerp(sunNow, late, dt ? dusk : 1);
    // The ground: black, then a sun in the opening of the print, then paper, and black again for the gaslight.
    const o = at(c.vp, ...OPENING), dark = chapter === 3 && P > .99;
    sun.style.transform = `translate3d(${((o[0] + 1) / 2 * W).toFixed(1)}px,${((1 - o[1]) / 2 * H).toFixed(1)}px,0) scale(${(sunNow * (1 + P * 2)).toFixed(3)})`;
    sun.style.opacity = clamp(sunNow * 2.2, 0, 1).toFixed(3); paper.style.opacity = P.toFixed(3);
    root.dataset.ground = dark ? 'night' : P > .55 ? 'paper' : 'dusk';
    const lamp = dark ? 0 : 1; page = dt && !calm.matches ? lerp(page, lamp, 1 - Math.exp(-dt * 5)) : lamp;
    const day = [(o[0] + 1) / 2 * cv.width, (o[1] + 1) / 2 * cv.height, Math.max(innerWidth, innerHeight) * .9 * dpr * sunNow * (1 + P * 2), clamp(sunNow * 2.2, 0, 1)];
    behind = (u, edge = 0) => { gl.uniform4fv(u.uDay, day); gl.uniform4f(u.uPage, .949 * page, .941 * page, .925 * page, P); gl.uniform1f(u.uEdge, edge); };
    gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT);
    const world = 1 - ease(P * 2.2), alone = ease(P * 2 - 1);
    const now = world > .01 ? cast() : null; if (alone > .01) single(dt || 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, ROWS, gl.RGBA, gl.FLOAT, tex);
    if (world > .01) {
      const part = partAt(T), u5 = T - START[5], hits = part === 5 && S < .1 && !jump ? [0, 1, 2, 3].map((v) => strike(u5, v).age) : [99, 99, 99, 99];
      const side = root.classList.contains('wl-side'), veil = side ? .36 * ease(S * 3) * (1 - ease((S - .7) * 5)) * cv.width : 0, edge = side ? Math.max(veil, frame.l * cv.width * (1 - S)) : 0, come = G.print ? world * ease((clock - G.since + (calm.matches ? 9 : 0)) / 2.5) * lerp(1, .1, ease((cam.pitch - .7) * 1.6)) : 0;
      gl.useProgram(Q.p); behind(Q.u, edge); gl.uniformMatrix4fv(Q.u.uVP, false, c.vp); gl.uniform3fv(Q.u.uEye, c.eye); gl.uniform3fv(Q.u.uOpen, OPENING);
      gl.uniform1f(Q.u.uPpm, c.ppm); gl.uniform1f(Q.u.uDpr, dpr); gl.uniform1f(Q.u.uT, clock); gl.uniform1f(Q.u.uSun, sunNow);
      gl.uniform1f(Q.u.uFlower, S > 0 ? ease(S * 1.4 - .15) : Math.max(.3 * (1 - ease((T - 14) / 6)), ease((T - START[6] - 5) / 9)));
      gl.uniform1f(Q.u.uBeam, S > 0 ? 0 : ease((T - 42.5) / 2) * ease((55 - T) / 3)); gl.uniform1f(Q.u.uWisp, S > 0 ? 0 : T < 16 ? ease((16 - T) / 5) : .12); gl.uniform4fv(Q.u.uHit, hits);
      gl.uniform1f(Q.u.uGain, world); gl.bindVertexArray(G.scene.v); gl.drawArrays(gl.POINTS, 0, G.scene.n);
      if (come) { gl.uniform1f(Q.u.uGain, come * lerp(1, 1.35, sunNow) / Math.sqrt(L.f)); gl.bindVertexArray(G.print.v);
        // As many grains as the drawing has room for: a small stage would only fill up with white.
        const wide = PIC.w * c.ppm / (cam.r + 9.5) / 1000; gl.drawArrays(gl.POINTS, 0, Math.min(G.print.n, Math.floor(420000 * L.f * clamp(wide * wide, .08, 1)))); }
      const trace = ease((cam.pitch - .22) * 2.2) * (1 - ease(S * 5));
      if (trace > .03) {
        let k = 0; for (let r = 0; r < CAST; r++) for (let e = 1; e < 44; e++) { who(r, T - e * .13, st); paths.set([st.x, st.z, (1 - e / 44) * (1 - st.out) * .8, r === MAN ? 1 : 0], k); k += 4; }
        gl.useProgram(R.p); gl.uniformMatrix4fv(R.u.uVP, false, c.vp); gl.uniform1f(R.u.uDpr, dpr); gl.uniform1f(R.u.uGain, trace * world); behind(R.u);
        gl.bindVertexArray(G.path.v); gl.bindBuffer(gl.ARRAY_BUFFER, G.path.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, paths); gl.drawArrays(gl.POINTS, 0, k / 4);
      }
      dancers(B, c, world, veil); gl.uniform4f(B.u.uLight, 0, 1, 0, 0); gl.uniform1f(B.u.uSkirt, 1); gl.uniform1f(B.u.uFocus, 0); gl.uniform1f(B.u.uBig, 1); gl.uniform1f(B.u.uSolo, 0);
      const dense = clamp(c.ppm / cam.r / 62, .22, 1.6), put = (row, rows, n, mirror, glow) => { gl.uniform1i(B.u.uRow, row); gl.uniform1f(B.u.uMirror, mirror); gl.uniform1f(B.u.uGlow, glow); gl.drawArraysInstanced(gl.POINTS, 0, n, rows); };
      if (cam.pitch < .5) put(0, CAST, Math.floor(L.n * dense / 4), 1, 0); put(0, CAST, 60, 0, 1); if (L.e) put(CAST, CAST * 3, Math.floor(L.e * dense), 0, 0);
      // From the back of the stage to the front, each one first clears her own outline, so that a line of dancers stays a line of bodies.
      const order = now.map((p, r) => [Math.hypot(p[0] - c.eye[0], p[1] - c.eye[1], p[2] - c.eye[2]), r]).sort((a, b) => b[0] - a[0]);
      for (const [, r] of order) { put(r, 1, 420, 0, 2); put(r, 1, Math.floor(L.n * dense), 0, 0); }
    }
    if (alone > .01) {
      const wide = W > 820, lit = LOOK[chapter], c2 = shot({ t: [0, .94, 0], r: 6.4, yaw: 0, pitch: .05, w: chapter === 2 ? 1.12 : .8, h: 1.1 }, wide ? { l: .46, t: .07, r: .98, b: .95 } : { l: .04, t: .06, r: .96, b: .72 });
      dancers(B, c2, alone * lerp(1.05, .5, page)); gl.uniform1f(B.u.uSun, 0); gl.uniform1f(B.u.uSkirt, solo.skirt); gl.uniform1f(B.u.uFocus, lit.focus); gl.uniform1f(B.u.uBig, .62); gl.uniform1f(B.u.uSolo, 1);
      if (light === 'gas') { gl.uniform4f(B.u.uLight, .15, -.62, .77, solo.lit); gl.uniform3f(B.u.uLightCol, 1, .72, .42); } else { gl.uniform4f(B.u.uLight, -.45, .78, .43, solo.lit); gl.uniform3f(B.u.uLightCol, .66, .8, 1); }
      gl.uniform1i(B.u.uRow, CAST * 4); gl.uniform1f(B.u.uMirror, 0); gl.uniform1f(B.u.uGlow, 0); gl.drawArraysInstanced(gl.POINTS, 0, Math.floor(FULL * (wide ? [1, .9, .75, .6][level] : .5)), 1);
      callouts(c2.vp, wide && alone > .6);
    } else callouts(null, false);
  }
  function dancers(B, c, gain, edge = 0) {
    gl.useProgram(B.p); gl.bindVertexArray(G.figure.v); gl.uniform1i(B.u.uJ, 0); gl.uniformMatrix4fv(B.u.uVP, false, c.vp); gl.uniform3fv(B.u.uEye, c.eye);
    gl.uniform1f(B.u.uPpm, c.ppm); gl.uniform1f(B.u.uDpr, dpr); gl.uniform1f(B.u.uT, clock); gl.uniform1f(B.u.uGain, gain); gl.uniform1f(B.u.uSun, sunNow); behind(B.u, edge);
  }

  // ——— Leader lines from the body to its labels, as on an anatomical plate. The same words stand in the chapter's list.
  const notes = $('.wl-notes'), lines = notes && $('path', notes), tags = $$('.wl-chapter').map((c) => $$('.wl-marks li', c).map((li) => {
    const s = document.createElement('span'); s.innerHTML = li.innerHTML; notes.append(s); return { s, j: +li.dataset.joint, up: +(li.dataset.up || 0), x: +li.dataset.x, y: +li.dataset.y }; }));
  function callouts(vp, on) {
    if (!notes) return; notes.classList.toggle('on', on); if (!on) return;
    let d = ''; const row = CAST * 4 * COLS * 4;
    tags.forEach((set, k) => set.forEach((m) => {
      m.s.classList.toggle('on', k === chapter); if (k !== chapter) return;
      const p = at(vp, tex[row + m.j * 4], tex[row + m.j * 4 + 1] + m.up, tex[row + m.j * 4 + 2]), x = (p[0] + 1) / 2 * W, y = (1 - p[1]) / 2 * H, tx = m.x * W, ty = m.y * H;
      m.s.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`; m.s.classList.toggle('left', m.x < .7);
      d += `M${x.toFixed(1)} ${y.toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}`;
    }));
    lines.setAttribute('d', d);
  }

  // ——— Where the page stands
  const chapters = $$('.wl-chapter');
  function scrolled() {
    const h = H || 1, base = cv.getBoundingClientRect().top, top = dawn.getBoundingClientRect().top - base, r = chapters.map((c) => Math.abs((c.getBoundingClientRect().top + c.getBoundingClientRect().bottom) / 2 - base - h / 2));
    chapter = r.indexOf(Math.min(...r));
    if (calm.matches) { S = top < h * .55 ? .64 : 0; P = top < -h * .95 ? 1 : 0; } else { S = clamp((h - top) / (h * 1.75), 0, 1); P = smoothstep(-h * .98, -h * 1.55, top) || (top < -h * 1.55 ? 1 : 0); }
  }

  // ——— The loop: it sleeps offscreen, behind the menu, in a hidden tab, and when nothing moves
  let raf = 0, last = 0, seen = false, slow = [], until = 0;
  const covered = () => document.hidden || document.documentElement.hasAttribute('data-wv-covered');
  function tick(now) {
    raf = 0; if (!seen || covered() || !G) { last = 0; return; }
    const gap = last ? now - last : 16, dt = Math.min(.06, gap / 1000); last = now; scrolled();
    const moving = playing;
    if (moving) { clock += dt; if (S === 0) { T += dt; if (T >= NIGHT) T = 0; } } else if (jump) clock += dt;
    if (jump && clock - jump.at > 2.5) jump = null;
    drag[0] += (slide[0] - drag[0]) * Math.min(1, dt * 7); drag[1] += (slide[1] - drag[1]) * Math.min(1, dt * 7);
    draw(dt); if (S < .02) panel();
    if (moving) { slow.push(gap); if (slow.length > 50) { slow.sort((a, b) => a - b); if (slow[25] > 27 && level < LEVELS.length - 1) { level++; measure(); } slow = []; } }
    if (moving || jump || now < until) raf = requestAnimationFrame(tick); else last = 0;
  }
  function wake(ms = 1600) { until = Math.max(until, performance.now() + (calm.matches ? 60 : ms)); if (!raf && seen && !covered()) raf = requestAnimationFrame(tick); }

  // ——— The score: seven ground plans, one line of time, the viewpoints
  const score = $('.wl-score'), forms = $$('.wl-form'), range = $('.wl-range'), say = $('.wl-say'), caption = $('.wl-now');
  const planRow = $('.wl-plans'); let shown = -1;
  planRow.style.gridTemplateColumns = LAST.map((s) => `minmax(0, ${s}fr)`).join(' ');
  const planButtons = forms.map((f, k) => {
    const b = document.createElement('button'), name = $('h2', f).textContent; b.type = 'button'; b.append($('svg', f).cloneNode(true)); b.insertAdjacentHTML('beforeend', `<span>${$('h2', f).innerHTML}</span>`);
    b.title = name; b.addEventListener('click', () => { leap(START[k] + SHOW[k]); say.textContent = name; }); planRow.append(b); return b;
  });
  range.max = NIGHT; range.step = .1;
  function panel() {
    const k = partAt(T); range.value = T; range.style.setProperty('--at', (T / NIGHT * 100).toFixed(2) + '%');
    if (k === shown) return; shown = k;
    forms.forEach((f, i) => f.classList.toggle('on', i === k)); planButtons.forEach((b, i) => { if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    range.setAttribute('aria-valuetext', $('h2', forms[k]).textContent); if (caption) caption.innerHTML = `<b>${k + 1}/${forms.length}</b> ${$('h2', forms[k]).innerHTML}`;
  }
  function leap(t) { if (!calm.matches) { jump = { from: T, at: clock }; } T = clamp(t, 0, NIGHT - .01); panel(); wake(2800); }
  function play(on) { playing = on; $$('.wl-hold').forEach((b) => { b.dataset.state = on ? 'moving' : 'still'; b.textContent = on ? 'Freeze' : 'Dance on'; }); wake(); }
  range.addEventListener('input', () => { const t = +range.value; if (playing) play(false); if (Math.abs(t - T) > 6) leap(t); else { T = clamp(t, 0, NIGHT - .01); panel(); wake(400); } });
  $$('.wl-hold').forEach((b) => b.addEventListener('click', () => play(!playing)));
  const viewButtons = $$('.wl-views button');
  viewButtons.forEach((b) => b.addEventListener('click', () => { view = b.dataset.view; slide = [0, 0]; viewButtons.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); wake(3200); }));
  // Turning the stage by hand, sideways or up into the flies. Touch keeps vertical movement for the page.
  let held = null;
  const grab = (el, tilt) => {
    el.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('a, button, input, .wl-score, .wl-text')) return; held = { id: e.pointerId, x: e.clientX, y: e.clientY, s: [...slide], tilt: tilt && e.pointerType !== 'touch' }; el.classList.add('held'); });
    el.addEventListener('pointermove', (e) => { if (!held || e.pointerId !== held.id) return; slide = [held.s[0] - (e.clientX - held.x) / W * 3.2, held.tilt ? clamp(held.s[1] + (e.clientY - held.y) / H * 1.8, -1.2, 1.2) : held.s[1]]; wake(900); });
  };
  const drop = () => { held = null; root.querySelectorAll('.held').forEach((x) => x.classList.remove('held')); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  grab(hero, true); grab(anatomy, false);
  // The two switches of the anatomy: lift the tulle, change the lamp
  const lift = $('.wl-lift'); lift?.addEventListener('click', () => { tulle = !tulle; lift.setAttribute('aria-pressed', String(!tulle)); wake(2600); });
  const lamps = $$('.wl-lamps button'); lamps.forEach((b) => b.addEventListener('click', () => { light = b.dataset.light; lamps.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); wake(900); }));

  try { build(); } catch (e) { console.warn('Anatomy of a Wili: the stage stays dark.', e); return; }
  root.classList.add('wl-on'); measure(); cam.r = VIEW.gallery.r + 4; Object.assign(frame, free); play(playing); panel();
  addEventListener('scroll', () => wake(700), { passive: true });
  document.addEventListener('visibilitychange', () => wake()); addEventListener('wv:covered', () => wake());
  calm.addEventListener('change', () => { if (calm.matches) play(false); wake(); });
  new ResizeObserver(() => { measure(); wake(); }).observe(cv); new ResizeObserver(() => { measure(); wake(); }).observe(score); document.fonts?.ready.then(() => { measure(); wake(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(root);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G = null; root.classList.remove('wl-on'); });
  cv.addEventListener('webglcontextrestored', () => { try { build(); root.classList.add('wl-on'); measure(); wake(); } catch (e) { /* the engraving stays */ } });
}

// ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
// The costume room: move closer to a detail of a plate, or drag it. Without scripts the plates and all comments stand open.
// ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
function plates() {
  for (const fig of document.querySelectorAll('.ed-wilis .wl-plate')) {
    const pane = fig.querySelector('.wl-pane'), img = pane.querySelector('img'), items = [...fig.querySelectorAll('.wl-details li')];
    const num = (s) => s.split(',').map(Number), home = num(pane.dataset.home || '.5,.5,1,0'); let now = home;
    const lay = (v) => {
      const w = pane.clientWidth, h = pane.clientHeight, ih = w * img.height / img.width; if (!w) return;
      let [cx, cy, z, rot = 0] = v; if (!rot) { const hx = .5 / z, hy = h / (2 * z * ih); cx = hx >= .5 ? .5 : clamp(cx, hx, 1 - hx); cy = hy >= .5 ? .5 : clamp(cy, hy, 1 - hy); }
      now = [cx, cy, z, rot]; img.style.transform = `translate(${(w / 2).toFixed(1)}px,${(h / 2).toFixed(1)}px) rotate(${rot}deg) scale(${z}) translate(${(-cx * w).toFixed(1)}px,${(-cy * ih).toFixed(1)}px)`;
    };
    const near = () => now[2] > home[2] + .01;
    const go = (v, on) => { lay(v); fig.classList.toggle('near', near()); buttons.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === on)); items[i].classList.toggle('on', i === on); }); whole.hidden = !near(); };
    const buttons = items.map((li, i) => { const dt = li.querySelector('b'), b = document.createElement('button'); b.type = 'button'; b.innerHTML = dt.innerHTML; dt.replaceWith(b); b.addEventListener('click', () => (b.getAttribute('aria-pressed') === 'true' ? go(home, -1) : go(num(li.dataset.at), i))); return b; });
    const back = document.createElement('li'), whole = document.createElement('button'); whole.type = 'button'; whole.className = 'wl-whole'; whole.textContent = 'Whole plate'; back.append(whole); fig.querySelector('.wl-details').append(back);
    whole.addEventListener('click', () => { const i = Math.max(0, items.findIndex((li) => li.classList.contains('on'))); go(home, -1); buttons[i].focus({ preventScroll: true }); });
    let held = null;
    pane.addEventListener('pointerdown', (e) => { if (e.button || !near()) return; held = { x: e.clientX, y: e.clientY, v: now }; pane.setPointerCapture(e.pointerId); pane.classList.add('held'); });
    pane.addEventListener('pointermove', (e) => {
      if (!held) return; const w = pane.clientWidth, ih = w * img.height / img.width, [cx, cy, z, rot] = held.v, a = -rot * DEG, dx = e.clientX - held.x, dy = e.clientY - held.y;
      lay([clamp(cx - (dx * Math.cos(a) - dy * Math.sin(a)) / w / z, 0, 1), clamp(cy - (dx * Math.sin(a) + dy * Math.cos(a)) / ih / z, 0, 1), z, rot]);
    });
    const drop = () => { held = null; pane.classList.remove('held'); }; pane.addEventListener('pointerup', drop); pane.addEventListener('pointercancel', drop);
    fig.classList.add('live'); go(home, -1); new ResizeObserver(() => lay(now)).observe(pane);
  }
}
// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
