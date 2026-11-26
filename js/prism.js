// Giselle's evolution (comment 91): a lily of light (js/lily-gl.js) opens as the visitor scrolls, and its sparks
// become the 1841 story, a river of stars running left to right, one step of the story after another (js/fish.js,
// js/spine.js). Where a later version changes a step, a rib of stars snaps out of the river toward the side of that
// kind of change, longer the later the version. The camera travels along the river as the visitor scrolls down;
// each step's text hangs large in the sky, each rib's version and change at its tip. Pointing at a version draws its
// whole path; choosing it makes it the spine, and 1841 bends away wherever the version changes the story. The text
// stays in the page for screen readers. Below, every version in a list with its line back to 1841 (js/tree.js).
// Renders only while on screen, rests under the Versions dialog; reduced motion gets no whip, sparks or drift;
// without WebGL, the text alone.
import { VERSIONS, openVersion, openPrism } from './versions.js';
import { PRISMS } from './prisms.js';
import { lilyGL, lilyPoints, rnd } from './lily-gl.js';
import { lineage } from './tree.js';
import { BEATS, TURNS, KINDS } from './spine.js';
import { fishPoints, turnsOf, devOf, project, xOf, SX, X0 } from './fish.js';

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
    <ul class="sp-turns">${turns.map((t) => { const i = IDX.get(t.v), v = LIST[i]; return `<li class="sp-turn" data-i="${i}"><button type="button" data-i="${i}"><span class="sp-y">${yearOf(v)}</span> <b>${esc(v.name)}</b></button> <span class="sp-kind">${esc(KN[t.kind])}</span><p>${nb(t.text)}</p><p class="sp-src">${cite(t.src)}</p></li>`; }).join('')}</ul>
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
let select = null;   // set by init(): makes a version the spine, or (-1) gives the spine back to 1841
spine.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) { if (select) select(+b.dataset.i); else openVersion(LIST[+b.dataset.i].id, b); } });
if (R) init();

function init() {
  wrap.classList.add('lw-on');
  if (calm) wrap.classList.add('lw-calm');
  R.lily(lilyPoints(coarse));
  const N = BEATS.length, TW = turnsOf(LIST, BEATS, TURNS, yearOf);
  R.stars(fishPoints(TW, N, coarse));
  const sec = document.getElementById('sp'), track = document.getElementById('sp-track');
  const own = document.getElementById('sp-own'), ownName = own.querySelector('.sp-own-v');
  const hero = document.querySelector('.lw-hero'), pinEl = document.querySelector('.lw-pin'), head = hero.querySelector('.crp-head');
  let lily = { x: 0, y0: 0, y1: 0, s: 100 }, pin = { start: 0, run: 1 };
  const clamp = (v) => Math.max(0, Math.min(pin.run, v));
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const bez = (t, A, B, C, D) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * A[k] + 3 * u * u * t * B[k] + 3 * u * t * t * C[k] + t * t * t * D[k]); };
  const DV0 = devOf(-1, TW, N);
  track.style.height = `calc(${N} * 110svh + 120svh)`;

  // The sky: each step's title and 1841 text, large; at every rib's tip, its version and what it changes.
  const el = (cls, html, i) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; if (i !== undefined) e.dataset.i = i; labels.append(e); return e; };
  const SKY = BEATS.map((b) => el('sk', `<h3>${nb(b.title)}</h3><p>${nb(b.text)}</p>`));
  const TIP = TW.map((t) => {
    const v = LIST[t.i], tx = TURNS.find((q) => q.v === v.id && q.beat === BEATS[t.k].key);
    return el('tp', `<span class="tp-v"><b>${yearOf(v)}</b> ${esc(v.name)}</span> <span class="tp-k">${esc(KN[t.kind])}</span><p>${nb(tx.text)}</p>`, t.i);
  });

  // Each rib is tied to its step: it snaps out as the step arrives and folds back if the reader scrolls back past it.
  // rib = (out, seconds since it snapped, lit, origin x) per turn.
  const rib = new Float32Array(28 * 4), t0 = TW.map(() => -1), order = TW.map((t, j) => TW.slice(0, j).filter((q) => q.k === t.k).length);
  TW.forEach((t, j) => { rib[j * 4 + 3] = t.o; });
  const snap = (s, now, dt) => TW.forEach((t, j) => {
    const yes = s >= t.k - 0.3;
    if (yes && t0[j] < 0) t0[j] = now + (calm ? 0 : order[j] * 0.13);
    else if (!yes && t0[j] >= 0) t0[j] = -1;
    const tau = t0[j] >= 0 ? Math.max(0, now - t0[j]) : 0, live = t0[j] >= 0 && now >= t0[j];
    // A whip: out past full reach, back, settled within a second.
    rib[j * 4] = calm ? (yes ? 1 : 0) : live ? 1 - Math.exp(-5 * tau) * Math.cos(9 * tau) : t0[j] >= 0 ? 0 : rib[j * 4] * Math.exp(-dt * 6);
    rib[j * 4 + 1] = calm ? 0 : tau;
  });

  // The stage: where the spine runs on the screen and how big the sky is.
  const D = 6, PITCH = 0.16, YAW = -0.42;
  const stage = () => {
    const W = document.documentElement.clientWidth, vh = innerHeight, wide = innerWidth > 760;
    return wide ? { wide, W, vh, cx: W * 0.56, cy: vh * 0.62, f: Math.min(W * 0.1, vh * 0.15) * D }
      : { wide, W, vh, cx: W * 0.5, cy: vh * 0.64, f: W * 0.15 * D };
  };
  // At each step the spine rolls so that step's ribs open across the screen, never toward the eye.
  const ROLL = BEATS.map((b, k) => {
    const ts = TW.filter((t) => t.k === k);
    return -0.5 * Math.atan2(ts.reduce((q, t) => q + Math.sin(2 * t.a), 0), ts.reduce((q, t) => q + Math.cos(2 * t.a), 0)) + 0.22;
  });
  for (let k = 1; k < N; k++) { while (ROLL[k] - ROLL[k - 1] > Math.PI / 2) ROLL[k] -= Math.PI; while (ROLL[k] - ROLL[k - 1] < -Math.PI / 2) ROLL[k] += Math.PI; }
  // Scroll position in steps: -0.4 before the story, k while step k is read; the camera holds, then travels on.
  const along = (s, A, lead) => {
    if (s < 0) return A[0] + Math.max(s, -0.4) * lead;
    const k = Math.min(N - 1, Math.floor(s));
    return k >= N - 1 ? A[N - 1] : A[k] + (A[k + 1] - A[k]) * sm(0.55, 1, s - k);
  };
  const XS = BEATS.map((b, k) => xOf(k));
  const stepAt = () => {
    const r = track.getBoundingClientRect(), S = innerHeight * 1.1;
    return { s: r.top > 0 ? -0.4 : -r.top / S - 0.4, shift: Math.max(0, r.top) + Math.min(0, r.bottom - innerHeight) };
  };
  const camAt = (st, s, shift, roll) => ({ ...st, x: along(s, XS, 0.9 * SX), roll, yaw: YAW, pitch: PITCH, d: D, shift });

  // Measure the page: the lily's pin, and the stem from the lily down to where the spine of stars begins.
  function layout() {
    const sy = scrollY, a = anchor.getBoundingClientRect();
    const start = head.getBoundingClientRect().bottom + sy - 64;
    pin = { start, run: Math.max(1, hero.getBoundingClientRect().bottom + sy - (start + 64) - pinEl.offsetHeight) };
    const y0 = a.top + a.height * 0.5 + sy - clamp(sy - start);
    lily = { x: a.left + a.width / 2, y0, y1: y0 + pin.run, s: Math.min(a.width * 0.42, a.height * 0.5) };
    const st = stage(), end = project([X0, 0, 0], camAt(st, -0.4, 0, ROLL[0]), DV0, 0);
    const out = [], Rr = rnd(7), put = (x, y, s, al, type, seed, slot) => out.push(x, y, s, al, type, seed, slot, 0);
    const step = coarse ? 3.4 : 2.6;
    const P0 = [lily.x, lily.y1 + lily.s * 0.15], P3 = [Math.max(16, end[0]), track.getBoundingClientRect().top + sy + end[1]];
    const P1 = [lily.x, P0[1] + (P3[1] - P0[1]) * 0.55], P2 = [P3[0], P0[1] + (P3[1] - P0[1]) * 0.6];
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
  const covered = () => { const d = document.getElementById('versions'); return !!(d && !d.hidden); };
  const devU = new Float32Array(N * 4);
  const lit = new Float32Array(24);
  let hover = -1, sel = -1, focus = -1, m = 0, path = 0, on = false, raf = 0, seen = false, last = 0, frames = 0, spent = 0, ask = true, drag = 0, prevT = 0;
  let DV = DV0;
  const setFocus = (i) => { if (i === focus) return; focus = i; DV = devOf(i, TW, N); DV.forEach((d, k) => { devU[k * 4] = d[0]; devU[k * 4 + 1] = d[1]; }); };

  function labelsAt(cam, st, s, alive) {
    const boxes = [];
    SKY.forEach((e, k) => {
      const op = alive ? sm(k - 0.38, k - 0.18, s) * (k === N - 1 ? 1 : 1 - sm(k + 0.6, k + 0.8, s)) * (1 - 0.75 * m) : 0;
      e.style.opacity = op.toFixed(3);
      if (op < 0.01) return;
      const x = st.wide ? st.W * 0.06 - (s - k) * 70 : 16, y = (st.wide ? st.vh * 0.14 : 76) + cam.shift;
      e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      boxes.push({ x, y, w: e.offsetWidth, h: e.offsetHeight, fixed: true });
    });
    const who = hover >= 0 ? hover : sel;
    const tips = [];
    TW.forEach((t, j) => {
      const e = TIP[j], o = rib[j * 4];
      let op = alive ? Math.min(1, Math.max(0, o * 1.4 - 0.2)) * (t.k === N - 1 ? 1 : 1 - sm(t.k + 0.6, t.k + 0.85, s)) * sm(t.k - 0.3, t.k - 0.15, s) : 0;
      if (who >= 0) op = t.i === who ? (alive && o > 0.3 ? 1 : 0) : op * 0.3;
      const O = [t.o, 0, 0], P = [O[0] + (t.tip[0] - O[0]) * o, t.tip[1] * o, t.tip[2] * o];
      const [x, y, dp] = project(P, cam, DV, m);
      if (dp < 0.6 || x < -40 || x > st.W + 40 || y < 60 || y > st.vh) op = 0;
      e.style.opacity = op.toFixed(3);
      e.classList.toggle('tp-on', op > 0.4);
      e.classList.toggle('tp-me', t.i === who && op > 0.4);
      if (op >= 0.03) tips.push({ e, x, y, op, me: t.i === who });
    });
    // The step's text stays put; tips that would land on something already placed step down past it.
    tips.sort((p, q) => (q.me - p.me) || (q.op - p.op) || (p.y - q.y));
    for (const T of tips) {
      const w = T.e.offsetWidth || 160, h = T.e.offsetHeight || 40;
      const B = { x: Math.max(8, Math.min(st.W - 8 - w, T.x < cam.cx ? T.x - 12 - w : T.x + 12)), y: T.y - 10, w, h };
      const over = (p) => B.x < p.x + p.w + 8 && B.x + B.w + 8 > p.x && B.y < p.y + p.h + 4 && B.y + B.h + 4 > p.y;
      for (let n = 0; n < 14; n++) { const hit = boxes.find(over); if (!hit) break; B.y = hit.y + hit.h + 6; }
      if (B.y + B.h > st.vh - 8) { T.e.style.opacity = 0; T.e.classList.remove('tp-on'); continue; }
      boxes.push(B);
      T.e.style.transform = `translate(${B.x.toFixed(1)}px, ${B.y.toFixed(1)}px)`;
    }
  }

  const loop = (t) => {
    raf = 0;
    if (covered()) { setTimeout(() => wake(), 400); return; }   // the Versions dialog is on top: rest
    // Too slow on this machine: render fewer pixels; back up again when frames are quick (a stalled tab does not count).
    if (last && t - last < 100) { frames++; spent += t - last; if (frames >= 90) { const avg = spent / frames; if (avg > 24 && R.scale > 0.56) R.setScale(R.scale * 0.85); else if (avg < 17.5 && R.scale < 1) R.setScale(Math.min(1, R.scale / 0.85)); frames = 0; spent = 0; } }
    last = t;
    const now = t / 1000, dt = prevT ? Math.min(0.1, (t - prevT) / 1000) : 0; prevT = t;
    const sy = scrollY, off = sy + cv.getBoundingClientRect().top;
    const time = calm ? 20 : now, k = clamp(sy - pin.start) / pin.run;
    const ly = lily.y0 + clamp(sy - pin.start);
    const st = stage(), { s, shift } = stepAt(), sr = sec.getBoundingClientRect();
    snap(s, now, dt);
    // The version in focus: the chosen one, else the one pointed at; the spine gives way to it only when chosen.
    if (sel >= 0) setFocus(sel); else if (m < 0.01) setFocus(hover);
    m = calm ? (sel >= 0 ? 1 : 0) : m + ((sel >= 0 ? 1 : 0) - m) * (1 - Math.exp(-dt * 3.2));
    path = calm ? (focus >= 0 ? 1 : 0) : path + ((focus >= 0 && (sel >= 0 || hover >= 0) ? 1 : 0) - path) * (1 - Math.exp(-dt * 6));
    const who = hover >= 0 ? hover : sel;
    TW.forEach((q, j) => { rib[j * 4 + 2] = q.i === who ? 1 : 0; });
    const cam = camAt(st, s, shift, along(s, ROLL, 0) + drag + (calm ? 0 : 0.05 * Math.sin(time * 0.13)));
    lit.fill(0);
    R.draw({ lily: [lily.x, ly - off], scale: lily.s, open: calm ? 1 : sm(0.04, 0.55, k), time, breath: breathe(time), off, front: 1e9,
      spark: calm ? 0 : sm(0.35, 1.25, k), yaw: calm ? 0.4 : time * 0.12, lit, any: who >= 0,
      band: [-1e5, 1e5], cam, rib, dev: devU, m, path, sx: SX });
    labelsAt(cam, st, s, sr.top < innerHeight && sr.bottom > 0 && track.getBoundingClientRect().top < innerHeight * 0.8);
    raf = on && (!calm || ask) ? requestAnimationFrame(loop) : 0;
    ask = false;
  };

  const go = (yes) => { on = yes && !document.hidden; if (on && !raf) { last = 0; prevT = 0; raf = requestAnimationFrame(loop); } };
  const wake = () => { ask = true; go(seen); };
  const relayout = () => { R.fit(); layout(); wake(); };
  new ResizeObserver(relayout).observe(wrap);
  if (document.fonts) document.fonts.ready.then(relayout);
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; go(seen); }).observe(wrap);
  document.addEventListener('visibilitychange', () => go(seen));
  addEventListener('scroll', () => { if (calm) wake(); }, { passive: true });

  // Pointing at a version, in the sky or in the hidden text, lights its ribs and draws its whole path.
  const at = (e) => { const b = e.target.closest('[data-i]'); return b ? +b.dataset.i : -1; };
  const set = (i) => { if (i !== hover) { hover = i; wake(); } };
  for (const host of [spine, labels]) {
    host.addEventListener('pointerover', (e) => set(at(e)));
    host.addEventListener('pointerleave', () => set(-1));
  }
  spine.addEventListener('focusin', (e) => { const i = at(e), li = e.target.closest('.sp-beat'); set(i); if (li) goStep(beats.indexOf(li)); });
  spine.addEventListener('focusout', (e) => { if (!spine.contains(e.relatedTarget)) set(-1); });
  const beats = [...spine.querySelectorAll('.sp-beat')];
  const goStep = (k) => { if (k < 0) return; const r = track.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (k + 0.4 + 0.1) * innerHeight * 1.1, behavior: calm ? 'auto' : 'smooth' }); };
  // Choosing a version makes it the spine; 1841 bends away wherever the version changes it.
  select = (i) => {
    sel = i === sel ? -1 : i;
    own.hidden = sel < 0;
    if (sel >= 0) { const v = LIST[sel]; ownName.innerHTML = `<b>${yearOf(v)}</b> ${esc(v.name)}`; }
    wake();
  };
  labels.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { if (coarse && hover !== +b.dataset.i) { set(+b.dataset.i); return; } select(+b.dataset.i); } });
  own.addEventListener('click', (e) => {
    if (e.target.closest('[data-back]')) select(-1);
    else if (e.target.closest('[data-open]') && sel >= 0) openVersion(LIST[sel].id, e.target);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && sel >= 0 && !covered()) select(-1); });
  // Drag across the empty sky to roll the spine by hand.
  let dx = null;
  sec.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' && !e.target.closest('.sp-head, .sp-arc, .sp-own')) { dx = e.clientX; sec.setPointerCapture(e.pointerId); sec.classList.add('sp-drag'); } });
  sec.addEventListener('pointermove', (e) => { if (dx !== null) { drag += (e.clientX - dx) * 0.006; dx = e.clientX; wake(); } });
  const up = () => { dx = null; sec.classList.remove('sp-drag'); };
  sec.addEventListener('pointerup', up); sec.addEventListener('pointercancel', up);
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
