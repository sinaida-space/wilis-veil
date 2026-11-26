// The braid of story lines (comment 91): one thread per version, all twisted round the 1841 thread down a vertical
// axis, one step of the 1841 story per unit of height. Where a version turns the story at a step (js/spine.js), its
// thread leaves the braid toward the side of that kind of change and comes back; where the sources say nothing, it
// stays in the braid, drawn faint. Geometry here, drawing in js/lily-gl.js; project() is the same camera the shader
// uses, so the labels on the page sit exactly on the threads.

export const STEP = 1;                 // height of one step of the story
export const TOP = 0.75;               // where the braid leaves the stem, above the first step
export const yOf = (k) => -k * STEP;   // the height of step k
export const KIND_ANGLE = { world: 0, people: Math.PI / 2, death: Math.PI, end: Math.PI * 1.5 };
const R0 = 0.1, TWIST = 1.7, AMP = 0.9, SPREAD = 0.34, DS = 0.009;

const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// How far a thread has left the braid at height y, for a turn at step k: 0 in the braid, 1 at full reach.
const bump = (y, k) => { const c = yOf(k) - 0.05, t = (c + 0.5 - y) / 1.1; return t <= 0 || t >= 1 ? 0 : Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 1.6); };

// Every turn as { i version index, k step, a angle, amp, y peak }, spread so threads of one kind at one step fan out.
export function turnsOf(LIST, BEATS, TURNS) {
  const idx = new Map(LIST.map((v, i) => [v.id, i])), out = [];
  BEATS.forEach((b, k) => {
    const here = TURNS.filter((t) => t.beat === b.key);
    const by = {};
    here.forEach((t) => { (by[t.kind] = by[t.kind] || []).push(t); });
    Object.entries(by).forEach(([kind, ts]) => ts.forEach((t, j) => {
      out.push({ i: idx.get(t.v), k, kind, a: KIND_ANGLE[kind] + (j - (ts.length - 1) / 2) * SPREAD, amp: AMP + 0.14 * (j % 2), y: yOf(k) - 0.05 });
    }));
  });
  return out;
}

// Points of every thread: x, y, z, version index (-1 for the step rings), known (0 faint .. 1 sourced), arc length.
export function braidPoints(n, turns, steps) {
  const out = [], put = (x, y, z, i, known, s) => out.push(x, y, z, i, known, s, 0, 0);
  const bottom = yOf(steps - 1) - 0.9;
  for (let i = 0; i < n; i++) {
    const mine = turns.filter((t) => t.i === i), th = (i - 1) * (Math.PI * 2 / Math.max(1, n - 1));
    let s = 0, acc = 0, prev = null;
    for (let y = TOP; y >= bottom; y -= 0.002) {
      const r = i === 0 ? 0 : R0 * ss(TOP, TOP - 0.4, y) * (1 - 0.5 * ss(bottom + 0.5, bottom, y));
      const ang = th + TWIST * y;
      let x = Math.cos(ang) * r, z = Math.sin(ang) * r, known = i === 0 ? 1 : 0;
      for (const t of mine) {
        const b = bump(y, t.k);
        if (b > 0) {
          const sw = 0.05 * Math.sin(b * Math.PI) * Math.sin(y * 7 + i);
          x += (Math.cos(t.a) * t.amp - x) * b + sw; z += (Math.sin(t.a) * t.amp - z) * b;
          known = Math.max(known, Math.min(1, b * 3));
        }
      }
      if (prev) { const d = Math.hypot(x - prev[0], y - prev[1], z - prev[2]); s += d; acc += d; }
      prev = [x, y, z];
      if (!out.length || acc >= DS) { acc = 0; put(x, y, z, i, known, s); }
    }
  }
  for (let k = 0; k < steps; k++) for (let j = 0; j < 40; j++) { const f = (j / 40) * Math.PI * 2; put(Math.cos(f) * 0.2, yOf(k), Math.sin(f) * 0.2, -1, 1, j); }
  return new Float32Array(out);
}

// cam: { y, yaw, pitch, d (distance), f (focal, css px), cx, cy (screen centre), shift (extra screen y) }
export function project(x, y, z, cam) {
  const py = y - cam.y, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
  const x1 = c * x + s * z, z1 = -s * x + c * z;
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const y2 = cp * py - sp * z1, z2 = sp * py + cp * z1, depth = cam.d + z2;
  return [cam.cx + (x1 * cam.f) / depth, cam.cy - (y2 * cam.f) / depth + cam.shift, depth];
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
