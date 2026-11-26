// Giselle's evolution (comment 91): a lily of light (js/lily-gl.js) opens as the visitor scrolls and sends sparks
// down its stem into a braid of story lines in 3D (js/braid.js): one thread per version round the 1841 thread, one
// step of the 1841 story (js/spine.js) per turn of the braid. Where a version turns the story, its thread leaves the
// braid toward the side of that kind of change; where the sources say nothing, it stays faint. The camera descends
// with the reading; the steps' titles, the four kinds and the versions' names hang in the scene, the full text runs
// beside it. Below, every version in a list with its line back to 1841 (js/tree.js). Renders only while on screen,
// rests under the Versions dialog; reduced motion gets an open, still lily and a braid that turns only as you read;
// without WebGL, the text alone.
import { VERSIONS, openVersion, openPrism } from './versions.js';
import { PRISMS } from './prisms.js';
import { lilyGL, lilyPoints, rnd } from './lily-gl.js';
import { lineage } from './tree.js';
import { BEATS, TURNS, KINDS } from './spine.js';
import { braidPoints, turnsOf, project, yOf, TOP, STEP, KIND_ANGLE } from './braid.js';

const NB = '\u00a0';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nb = (s) => esc(s).replace(/(^|[\s(“])([A-Za-z’]{1,3}) /g, `$1$2${NB}`).replace(/ (\S+)$/, `${NB}$1`);
const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
const LIST = VERSIONS.slice().sort((a, b) => yearOf(a) - yearOf(b));
const IDX = new Map(LIST.map((v, i) => [v.id, i]));
const T = { open: 'Open this version →' };
const cite = (src) => src.map((s) => (s.u ? `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>` : esc(s.t))).join('; ');
const KN = Object.fromEntries(KINDS.map((k) => [k.key, k.name]));

// ---------- the story, as text ----------
const spine = document.getElementById('sp-list');
spine.innerHTML = BEATS.map((b) => {
  const turns = TURNS.filter((t) => t.beat === b.key).sort((p, q) => IDX.get(p.v) - IDX.get(q.v));
  return `<li class="sp-beat" data-beat="${b.key}">
    <h3>${nb(b.title)}</h3><p class="sp-text">${nb(b.text)}</p><p class="sp-src">1841 · ${cite(b.src)}</p>
    <ul class="sp-turns">${turns.map((t) => { const i = IDX.get(t.v), v = LIST[i]; return `<li class="sp-turn" data-i="${i}"><button type="button" data-i="${i}"><span class="sp-y">${yearOf(v)}</span> <b>${esc(v.name)}</b></button><p>${nb(t.text)}</p><p class="sp-src">${cite(t.src)}</p></li>`; }).join('')}</ul>
  </li>`;
}).join('');

// ---------- every version, with its line back to 1841 ----------
const list = document.getElementById('cr-list');
const panel = document.getElementById('tr-path');
const LIN = lineage(LIST);
list.innerHTML = LIST.map((v, i) => `<li><button type="button" data-i="${i}"><span class="cr-ly">${yearOf(v)}</span><b>${esc(v.name)}</b><span class="cr-lp">${esc(v.place)}, ${esc(v.year)}</span></button></li>`).join('');
let shown = -1;
const show = (i) => { if (i === shown || i < 0) return; shown = i; LIN.say(i, [panel], T.open); [...list.querySelectorAll('button')].forEach((b, k) => b.toggleAttribute('aria-current', k === i)); };
show(0);
list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) openVersion(LIST[+b.dataset.i].id, b); });
list.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-i]'); if (b) show(+b.dataset.i); });
list.addEventListener('focusin', (e) => { const b = e.target.closest('[data-i]'); if (b) show(+b.dataset.i); });
panel.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openVersion(LIST[+b.dataset.open].id, b); });
spine.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) openVersion(LIST[+b.dataset.i].id, b); });
const lenses = document.getElementById('cr-lenses');
if (lenses) {
  lenses.innerHTML = PRISMS.map((q) => `<li><button type="button" data-prism="${q.key}"><b>${esc(q.name)}</b></button></li>`).join('');
  lenses.addEventListener('click', (e) => { const b = e.target.closest('[data-prism]'); if (b) openPrism(b.dataset.prism, b); });
}

// ---------- the light ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const wrap = document.getElementById('lw');
const cv = document.getElementById('lw-gl');
const anchor = document.getElementById('lw-lily');
const labels = document.getElementById('lw-labels');
const R = lilyGL(cv, { maxDpr: coarse ? 1.25 : 1.5 });
if (R) init();

function init() {
  wrap.classList.add('lw-on');
  if (calm) wrap.classList.add('lw-calm');
  R.lily(lilyPoints(coarse));
  const TW = turnsOf(LIST, BEATS, TURNS);
  R.braid(braidPoints(LIST.length, TW, BEATS.length));
  const sec = document.getElementById('sp'), shead = sec.querySelector('.sp-head');
  const beats = [...spine.querySelectorAll('.sp-beat')];
  const turns = [...spine.querySelectorAll('.sp-turn')];
  const hero = document.querySelector('.lw-hero'), pinEl = document.querySelector('.lw-pin'), head = hero.querySelector('.crp-head');
  let lily = { x: 0, y0: 0, y1: 0, s: 100 }, pin = { start: 0, run: 1 }, stem = [0, 0, 0, 0, 0, 0, 0, 0];
  const clamp = (v) => Math.max(0, Math.min(pin.run, v));
  const bez = (t, A, B, C, D) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * A[k] + 3 * u * u * t * B[k] + 3 * u * t * t * C[k] + t * t * t * D[k]); };

  // The labels that hang in the scene: the steps' titles, the four kinds of change, every turn's version.
  const el = (cls, html, i) => { const e = document.createElement('span'); e.className = `lb ${cls}`; e.innerHTML = html; if (i !== undefined) e.dataset.i = i; labels.append(e); return e; };
  const LB = [
    ...BEATS.map((b, k) => ({ e: el('lb-step', nb(b.title)), k, kind: 'step' })),
    ...TW.map((t, j) => ({ e: el('lb-v', `<b>${yearOf(LIST[t.i])}</b> ${esc(LIST[t.i].name)}`, t.i), t, j, kind: 'v' })),
  ];
  // Every turn's thread is tied to its line in the text: it snaps out of the braid when that line reaches the reading
  // line, and folds back when the reader scrolls back above it. tw = (tip x, tip z, out, seconds since it snapped).
  const TL = TW.map((t) => beats[t.k].querySelector(`.sp-turn[data-i="${t.i}"]`));
  const tw = new Float32Array(TW.length * 4), t0 = TW.map(() => -1);
  TW.forEach((t, j) => { tw[j * 4] = Math.cos(t.a) * t.amp; tw[j * 4 + 1] = Math.sin(t.a) * t.amp; });
  const firstTurn = beats.map((b) => b.querySelector('.sp-turn'));
  let fresh = true, prevT = 0;
  const snap = (line, now, dt) => {
    TL.forEach((li, j) => {
      const r = li.getBoundingClientRect(), yes = r.top <= line;
      if (yes && t0[j] < 0) { t0[j] = fresh && r.bottom < 0 ? now - 10 : now; li.classList.add('sp-on'); }
      else if (!yes && t0[j] >= 0) { t0[j] = -1; li.classList.remove('sp-on'); }
      const tau = t0[j] >= 0 ? now - t0[j] : 0;
      // A whip: out past full reach, back, and settled within a second.
      tw[j * 4 + 2] = calm ? (yes ? 1 : 0) : t0[j] >= 0 ? 1 - Math.exp(-5 * tau) * Math.cos(9 * tau) : tw[j * 4 + 2] * Math.exp(-dt * 7);
      tw[j * 4 + 3] = calm ? 0 : tau;
    });
    fresh = false;
  };

  // The stage: where the braid is drawn and how big, for this screen.
  const D = 3.2, PITCH = 0.3;
  const stage = () => {
    const W = document.documentElement.clientWidth, vh = innerHeight, wide = innerWidth > 760;
    return wide ? { wide, cx: W * 0.72, cy: 64 + (vh - 64) * 0.5, f: Math.min(W * 0.13, vh * 0.19) * D, band: [-1e5, 1e5], read: vh * 0.42, left: spine.getBoundingClientRect().right + 20 }
      : { wide, cx: W / 2, cy: 64 + vh * 0.23, f: W * 0.24 * D, band: [0, 64 + vh * 0.48], read: 64 + vh * 0.52, left: 8 };
  };
  const CAM0 = yOf(0) + 0.6;
  // At each step the camera turns so that step's threads leave the braid across the screen, never toward the eye.
  const YAW = BEATS.map((b, k) => { const ts = TW.filter((t) => t.k === k); const a = Math.atan2(ts.reduce((q, t) => q + Math.sin(t.a), 0), ts.reduce((q, t) => q + Math.cos(t.a), 0)); return a + 0.5; });
  for (let k = 1; k < YAW.length; k++) { while (YAW[k] - YAW[k - 1] > Math.PI) YAW[k] -= Math.PI * 2; while (YAW[k] - YAW[k - 1] < -Math.PI) YAW[k] += Math.PI * 2; }
  // The turn happens between two steps' threads, so it never swings a lobe toward the eye while it is out.
  const yawAt = (y) => {
    const g = Math.max(0, -y / STEP), k = Math.min(YAW.length - 1, Math.floor(g));
    if (k + 1 >= YAW.length) return YAW[k];
    const u = Math.max(0, Math.min(1, (g - k - 0.45) / 0.55)), e = u * u * (3 - 2 * u);
    return YAW[k] + (YAW[k + 1] - YAW[k]) * e;
  };

  // Measure the page: the lily's pin, and the stem from the lily down to where the braid begins.
  function layout() {
    const sy = scrollY, a = anchor.getBoundingClientRect();
    const start = head.getBoundingClientRect().bottom + sy - 64;
    pin = { start, run: Math.max(1, hero.getBoundingClientRect().bottom + sy - (start + 64) - pinEl.offsetHeight) };
    const y0 = a.top + a.height * 0.5 + sy - clamp(sy - start);
    lily = { x: a.left + a.width / 2, y0, y1: y0 + pin.run, s: Math.min(a.width * 0.42, a.height * 0.5) };
    const st = stage(), top = project(0, TOP, 0, { ...st, y: CAM0, yaw: 0, pitch: PITCH, d: D, shift: 0 });
    const A = (st.wide ? sec.getBoundingClientRect().top : shead.getBoundingClientRect().bottom) + sy - 64;
    const out = [], Rr = rnd(7), put = (x, y, s, along, type, seed, slot) => out.push(x, y, s, along, type, seed, slot, 0);
    const step = coarse ? 3.4 : 2.6;
    const P0 = [lily.x, lily.y1 + lily.s * 0.15], P3 = [st.cx, A + top[1]];
    const P1 = [lily.x, P0[1] + (P3[1] - P0[1]) * 0.55], P2 = [P3[0], P0[1] + (P3[1] - P0[1]) * 0.45];
    stem = [...P0, ...P1, ...P2, ...P3];
    const stemPts = [];
    for (let y = lily.y0; y < P0[1]; y += step) stemPts.push([lily.x, y]);
    let len = 0, prev = P0;
    for (let t = 0; t <= 1; t += 0.002) { const q = bez(t, P0, P1, P2, P3); len += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; if (len >= step) { len = 0; stemPts.push(q); } }
    stemPts.forEach(([x, y]) => put(x, y, y, 0, 10, Rr(), -1));
    const wt = wrap.getBoundingClientRect().top + sy, H = wrap.offsetHeight, W = innerWidth;
    for (let k = 0; k < (coarse ? 260 : 520); k++) put(Rr() * W, wt + Rr() * H, 0, 0, 13, Rr(), -1);
    const upper = stemPts.filter(([, y]) => y > lily.y1 && y < P3[1]);
    for (let k = 0; k < (coarse ? 120 : 220); k++) { const [x, y] = upper[Math.floor(Rr() * upper.length)] || P0; put(x, y, 0, 0, 14, Rr(), -1); }
    R.page(new Float32Array(out));
  }

  const breathe = (t) => {
    if (calm) return 0.6;
    const u = (t / 7.6) % 1;
    if (u < 0.4) { const x = u / 0.4; return x * x * (3 - 2 * x); }
    const x = (u - 0.4) / 0.6; return 1 - x * x * (3 - 2 * x);
  };
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const covered = () => { const d = document.getElementById('versions'); return !!(d && !d.hidden); };
  const lit = new Float32Array(24);
  let hover = -1, on = false, raf = 0, seen = false, last = 0, frames = 0, spent = 0, ask = true, drag = 0, band = false, cur = -1;

  // Where the reading is: the step whose title has passed the reading line, and how far into it.
  const reading = (line) => {
    let y = CAM0, k = -1;
    for (let i = 0; i < beats.length; i++) {
      const r = beats[i].getBoundingClientRect();
      if (r.top > line) continue;
      // Down to the step while its title and text are read, then held on its threads while its turns fly out.
      const ft = firstTurn[i].getBoundingClientRect().top;
      k = i;
      if (line < ft) y = yOf(i) + 0.35 - 0.4 * (line - r.top) / Math.max(1, ft - r.top);
      else { const p = Math.min(1, (line - ft) / Math.max(1, r.bottom - ft)); y = yOf(i) - 0.05 - (STEP - 0.4) * p * p; }
    }
    if (k < 0) { const r = beats[0].getBoundingClientRect(); y = yOf(0) + 0.35 + Math.min(0.25, Math.max(0, (r.top - line) / innerHeight)); }
    return { y, k };
  };

  function labelsAt(cam, st, alive) {
    const W = document.documentElement.clientWidth, now = Math.max(0, Math.min(BEATS.length - 1, Math.round(-cam.y / STEP))), boxes = [];
    for (const L of LB) {
      let P, op = 0;
      if (!alive) { L.e.style.opacity = 0; L.e.style.pointerEvents = 'none'; continue; }
      // A step's title floats in the gap above its ring, where the threads are back in the braid.
      if (L.kind === 'step') { const y = yOf(L.k) + 0.46; P = [0, y, 0]; op = Math.exp(-((y - 0.3 - cam.y) ** 2) / 0.9); }
      else if (L.kind === 'kind') { const y = yOf(now) - 0.42; P = [Math.cos(L.a) * 1.25, y, Math.sin(L.a) * 1.25]; op = 0.6 * Math.exp(-((yOf(now) - cam.y) ** 2) / 0.6); }
      else {
        const t = L.t, o = tw[L.j * 4 + 2];
        P = [tw[L.j * 4] * o, t.y, tw[L.j * 4 + 1] * o]; op = Math.exp(-((t.y - cam.y) ** 2) / 0.3) * Math.min(1, Math.max(0, o * 1.4 - 0.2));
        if (hover >= 0) op = t.i === hover && o > 0.3 ? Math.max(op, 0.95) : op * 0.35;
      }
      const [x, y, dp] = project(P[0], P[1], P[2], cam);
      if (P[1] < cam.y - 1.7 || dp < 0.5 || y < st.band[0] + 8 || y > st.band[1] - 16 || y < 70) op = 0;
      L.op = op; L.e.style.opacity = op.toFixed(3);
      L.e.style.pointerEvents = op > 0.4 ? 'auto' : 'none';
      if (op < 0.03) continue;
      const w = L.e.offsetWidth || 100, h = L.kind === 'step' ? 26 : 18;
      const x0 = L.kind === 'step' ? x - w / 2 : x < cam.cx ? x - 12 - w : x + 12;
      boxes.push({ L, x: Math.max(st.left, Math.min(W - 8 - w, x0)), y: y - h / 2, w, h, fixed: L.kind === 'step', pri: L.kind === 'step' ? (1 - op) * 0.5 : L.kind === 'v' ? 1 + (1 - op) : 3 });
    }
    // The titles stay put; names and kinds that would land on something already placed step down past it.
    boxes.sort((p, q) => p.pri - q.pri || p.y - q.y);
    const placed = [];
    for (const B of boxes) {
      const over = (p) => B.x < p.x + p.w + 6 && B.x + B.w + 6 > p.x && B.y < p.y + p.h && B.y + B.h > p.y;
      if (B.fixed && placed.some(over)) { B.L.e.style.opacity = 0; B.L.e.style.pointerEvents = 'none'; continue; }   // a title behind another
      if (!B.fixed) for (let n = 0; n < 12; n++) {
        const hit = placed.find(over);
        if (!hit) break;
        B.y = hit.y + hit.h + 1;
      }
      placed.push(B);
      B.L.e.style.transform = `translate(${B.x.toFixed(1)}px, ${B.y.toFixed(1)}px)`;
    }
  }

  const loop = (t) => {
    raf = 0;
    if (covered()) { setTimeout(() => wake(), 400); return; }   // the Versions dialog is on top: rest
    // Too slow on this machine: render fewer pixels; back up again when frames are quick (a stalled tab does not count).
    if (last && t - last < 100) { frames++; spent += t - last; if (frames >= 90) { const avg = spent / frames; if (avg > 24 && R.scale > 0.56) R.setScale(R.scale * 0.85); else if (avg < 17.5 && R.scale < 1) R.setScale(Math.min(1, R.scale / 0.85)); frames = 0; spent = 0; } }
    last = t;
    const vh = innerHeight, sy = scrollY, off = sy + cv.getBoundingClientRect().top;
    const time = calm ? 20 : t / 1000, k = clamp(sy - pin.start) / pin.run;
    const ly = lily.y0 + clamp(sy - pin.start);
    const st = stage(), sr = sec.getBoundingClientRect();
    const A = st.wide ? sr.top : shead.getBoundingClientRect().bottom;
    const shift = Math.max(0, A - 64) + Math.min(0, sr.bottom - vh);
    const rd = reading(st.read);
    snap(st.read, t / 1000, prevT ? Math.min(0.1, (t - prevT) / 1000) : 0); prevT = t;
    const cam = { ...st, y: rd.y, yaw: yawAt(rd.y) + drag + (calm ? 0 : 0.12 * Math.sin(time * 0.1)), pitch: PITCH, d: D, shift };
    const inBand = !st.wide && shift === 0 && sr.bottom > st.band[1];
    if (inBand !== band) { band = inBand; wrap.classList.toggle('lw-band', band); }
    if (rd.k !== cur) { cur = rd.k; beats.forEach((b, i) => b.classList.toggle('sp-cur', i === cur)); }
    lit.fill(0); if (hover >= 0) lit[hover] = 1;
    // Past the pin the tepals shed and their light lays down the trail, top to bottom, as it lands.
    const fall = calm ? 0 : sm(0.7, 1.9, (sy - pin.start) / pin.run), landed = Math.max(0, Math.min(1, (fall - 0.45) / 0.55));
    const front = calm ? 1e9 : fall <= 0 ? lily.y0 : landed >= 1 ? 1e9 : stem[1] + (stem[7] - stem[1]) * landed;
    R.draw({ lily: [lily.x, ly - off], scale: lily.s, open: calm ? 1 : sm(0.04, 0.55, k), time, breath: breathe(time), off, front, fall, stem,
      spark: calm ? 0 : sm(0.35, 1.25, k), yaw: calm ? 0.4 : time * 0.12, lit, any: hover >= 0,
      band: band ? st.band : [-1e5, 1e5], cam, tw, grow: calm ? -100 : Math.max(rd.y - 1.4, TOP - (sr.top < vh ? (vh - sr.top) / vh * 1.6 : 0)) });
    labelsAt(cam, st, sr.top < vh && sr.bottom > 0);
    raf = on && (!calm || ask) ? requestAnimationFrame(loop) : 0;
    ask = false;
  };
  const go = (yes) => { on = yes && !document.hidden; if (on && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  const wake = () => { ask = true; go(seen); };
  const relayout = () => { R.fit(); layout(); wake(); };
  new ResizeObserver(relayout).observe(wrap);
  if (document.fonts) document.fonts.ready.then(relayout);
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; go(seen); }).observe(wrap);
  document.addEventListener('visibilitychange', () => go(seen));
  addEventListener('scroll', () => { if (calm) wake(); }, { passive: true });

  // Pointing at or focusing a version, in the text or in the scene, lights its whole thread.
  const at = (e) => { const b = e.target.closest('[data-i]'); return b ? +b.dataset.i : -1; };
  const set = (i) => { if (i !== hover) { hover = i; spine.classList.toggle('sp-any', i >= 0); turns.forEach((li) => li.classList.toggle('sp-me', +li.dataset.i === i)); wake(); } };
  for (const host of [spine, labels]) {
    host.addEventListener('pointerover', (e) => set(at(e)));
    host.addEventListener('pointerleave', () => set(-1));
  }
  spine.addEventListener('focusin', (e) => set(at(e)));
  spine.addEventListener('focusout', (e) => { if (!spine.contains(e.relatedTarget)) set(-1); });
  labels.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) openVersion(LIST[+b.dataset.i].id, b); });
  // Drag across the empty side of the story to turn the braid by hand.
  let dx = null;
  sec.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' && !e.target.closest('.sp-head, .sp-beat, .sp-arc p')) { dx = e.clientX; sec.setPointerCapture(e.pointerId); sec.classList.add('sp-drag'); } });
  sec.addEventListener('pointermove', (e) => { if (dx !== null) { drag += (e.clientX - dx) * 0.008; dx = e.clientX; wake(); } });
  const up = () => { dx = null; sec.classList.remove('sp-drag'); };
  sec.addEventListener('pointerup', up); sec.addEventListener('pointercancel', up);
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
