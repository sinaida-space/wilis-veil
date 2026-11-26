// How Giselle changed (comment 91): a lily of light (js/lily-gl.js) opens as the visitor scrolls, sends sparks down,
// and its stem becomes the spine of the 1841 story in six steps (js/spine.js). At each step, side roots lead to the
// versions that turn the story there; pointing at a version lights its roots. Below, every version in a list, with
// its line back to 1841 (js/tree.js) and the Versions dialog (js/versions.js). Renders only while on screen, rests
// under the Versions dialog; reduced motion gets an open, still lily and grown roots; without WebGL, the text alone.
import { VERSIONS, openVersion, openPrism } from './versions.js';
import { PRISMS } from './prisms.js';
import { lilyGL, lilyPoints, rnd } from './lily-gl.js';
import { lineage } from './tree.js';
import { BEATS, TURNS } from './spine.js';

const NB = ' ';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nb = (s) => esc(s).replace(/(^|[\s(“])([A-Za-z’]{1,3}) /g, `$1$2${NB}`).replace(/ (\S+)$/, `${NB}$1`);
const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
const LIST = VERSIONS.slice().sort((a, b) => yearOf(a) - yearOf(b));
const IDX = new Map(LIST.map((v, i) => [v.id, i]));
const T = { open: 'Open this version →' };
const cite = (src) => src.map((s) => (s.u ? `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>` : esc(s.t))).join('; ');

// ---------- the spine, as text ----------
const spine = document.getElementById('sp-list');
spine.innerHTML = BEATS.map((b) => {
  const turns = TURNS.filter((t) => t.beat === b.key).sort((p, q) => IDX.get(p.v) - IDX.get(q.v));
  return `<li class="sp-beat" data-beat="${b.key}">
    <div class="sp-step"><h3>${nb(b.title)}</h3><p>${nb(b.text)}</p><p class="sp-src">1841 · ${cite(b.src)}</p></div>
    <span class="sp-node" aria-hidden="true"></span>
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
const R = lilyGL(cv, { maxDpr: coarse ? 1.25 : 1.5 });
if (R) init();

function init() {
  wrap.classList.add('lw-on');
  if (calm) wrap.classList.add('lw-calm');
  R.lily(lilyPoints(coarse));
  const turns = [...spine.querySelectorAll('.sp-turn')];
  const hero = document.querySelector('.lw-hero'), pinEl = document.querySelector('.lw-pin'), head = hero.querySelector('.crp-head');
  let lily = { x: 0, y0: 0, y1: 0, s: 100 }, pin = { start: 0, run: 1 }, cards = [];
  const clamp = (v) => Math.max(0, Math.min(pin.run, v));
  const bez = (t, A, B, C, D) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * A[k] + 3 * u * u * t * B[k] + 3 * u * t * t * C[k] + t * t * t * D[k]); };

  // Measure the page and lay the spine, the vertebrae, the side roots, the motes and the sparks at page coordinates.
  function layout() {
    const sy = scrollY, a = anchor.getBoundingClientRect();
    // The lily is pinned while the hero scrolls: it hangs at the same screen height from the pin's start to its release.
    const start = head.getBoundingClientRect().bottom + sy - 64;            // scroll at which the pin starts to hold
    pin = { start, run: Math.max(1, hero.getBoundingClientRect().bottom + sy - (start + 64) - pinEl.offsetHeight) };
    const y0 = a.top + a.height * 0.5 + sy - clamp(sy - start);             // page y of the lily before the pin holds
    lily = { x: a.left + a.width / 2, y0, y1: y0 + pin.run, s: Math.min(a.width * 0.42, a.height * 0.5) };
    const nodes = [...spine.querySelectorAll('.sp-node')].map((n) => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + sy + r.height / 2]; });
    if (!nodes.length) return;
    const out = [], Rr = rnd(7), put = (x, y, s, along, type, seed, slot) => out.push(x, y, s, along, type, seed, slot, 0);
    const X = nodes[0][0], lastY = nodes[nodes.length - 1][1];
    const step = coarse ? 3.4 : 2.6;
    // The stem: from the lily's heart down and across to the spine, then through every vertebra.
    const P0 = [lily.x, lily.y1 + lily.s * 0.15], P3 = [X, nodes[0][1] - 40];
    const stemPts = [];
    for (let y = lily.y0; y < P0[1]; y += step) stemPts.push([lily.x, y]);   // hidden above the lily by the shader
    const P1 = [lily.x, P0[1] + (P3[1] - P0[1]) * 0.55], P2 = [X, P0[1] + (P3[1] - P0[1]) * 0.45];
    let len = 0, prev = P0;
    for (let t = 0; t <= 1; t += 0.002) { const q = bez(t, P0, P1, P2, P3); len += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; if (len >= step) { len = 0; stemPts.push(q); } }
    for (let y = P3[1]; y < lastY + 240; y += step) stemPts.push([X + 3 * Math.sin(y / 70) + 2 * Math.sin(y / 23), y]);
    stemPts.forEach(([x, y]) => put(x, y, y, 0, 10, Rr(), -1));
    // Root hairs at the foot of the spine.
    for (let k = 0; k < 9; k++) {
      const ang = (k - 4) * 0.28 + (Rr() - 0.5) * 0.2, L = 110 + Rr() * 140;
      for (let d = 0; d < L; d += step * 1.3) { const t = d / L; put(X + Math.sin(ang) * d + 8 * Math.sin(t * 7 + k), lastY + 240 + Math.cos(ang) * d * 0.8, lastY + 200 + d, t, 15, Rr(), -1); }
    }
    // Vertebrae.
    nodes.forEach(([x, y]) => { for (let k = 0; k < 20; k++) { const f = (k / 20) * 6.283; put(x + Math.cos(f) * 7, y + Math.sin(f) * 7, y, 0, 11, Rr(), -1); } put(x, y, y, 0, 11, 1, -1); });
    // Side roots: from the vertebra to each version that turns the story at this step.
    cards = turns.map((li) => {
      const beat = li.closest('.sp-beat'), n = [...spine.children].indexOf(beat), [vx, vy] = nodes[n];
      const b = li.querySelector('button').getBoundingClientRect();
      const ex = b.left > vx ? b.left - 10 : b.right + 10, ey = b.top + sy + b.height / 2;
      // Each root leaves the spine a little above its card and curls out to the year, so no two roots cross.
      const ay = Math.max(vy + 12, ey - 46), ax = X + 3 * Math.sin(ay / 70) + 2 * Math.sin(ay / 23);
      const A = [ax, ay], D = [ex, ey], B = [ax + (ex - ax) * 0.1, ay + (ey - ay) * 0.8], C = [ax + (ex - ax) * 0.5, ey];
      let L = 0, pv = A; const pts = [];
      for (let t = 0; t <= 1; t += 0.004) { const q = bez(t, A, B, C, D); L += Math.hypot(q[0] - pv[0], q[1] - pv[1]); pv = q; if (L >= pts.length * step) pts.push([q[0], q[1], L]); }
      const total = L || 1, slot = +li.dataset.i;
      pts.forEach(([x, y, l]) => put(x, y, ay + (l / total) * 120, l, 12, Rr(), slot));
      return { li, reveal: ay + 120 };
    });
    // Motes over the whole run, and sparks that fly from the lily to the upper spine.
    const top = wrap.getBoundingClientRect().top + sy, H = wrap.offsetHeight, W = innerWidth;
    for (let k = 0; k < (coarse ? 260 : 520); k++) put(Rr() * W, top + Rr() * H, 0, 0, 13, Rr(), -1);
    const upper = stemPts.filter(([, y]) => y < nodes[Math.min(1, nodes.length - 1)][1]);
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
  let hover = -1, on = false, raf = 0, seen = false, last = 0, frames = 0, spent = 0, ask = true;
  const loop = (t) => {
    raf = 0;
    if (covered()) { setTimeout(() => wake(), 400); return; }   // the Versions dialog is on top: rest
    // Too slow on this machine: render fewer pixels; back up again when frames are quick (a stalled tab does not count).
    if (last && t - last < 100) { frames++; spent += t - last; if (frames >= 90) { const avg = spent / frames; if (avg > 24 && R.scale > 0.56) R.setScale(R.scale * 0.85); else if (avg < 17.5 && R.scale < 1) R.setScale(Math.min(1, R.scale / 0.85)); frames = 0; spent = 0; } }
    last = t;
    const vh = innerHeight, sy = scrollY, off = sy + cv.getBoundingClientRect().top;
    const time = calm ? 20 : t / 1000, k = clamp(sy - pin.start) / pin.run;
    const ly = lily.y0 + clamp(sy - pin.start);
    const front = calm ? 1e9 : sy + vh * 0.8;
    lit.fill(0); if (hover >= 0) lit[hover] = 1;
    R.draw({ lily: [lily.x, ly - off], scale: lily.s, open: calm ? 1 : sm(0.04, 0.55, k), time, breath: breathe(time), off, front,
      spark: calm ? 0 : sm(0.35, 1.25, k), yaw: calm ? 0.4 : time * 0.12, lit, any: hover >= 0 });
    cards.forEach((c) => c.li.classList.toggle('on', c.reveal < front + 40));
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

  // Pointing at or focusing a version at any step lights all its side roots.
  const at = (e) => { const b = e.target.closest('.sp-turn'); return b ? +b.dataset.i : -1; };
  const set = (i) => { if (i !== hover) { hover = i; spine.classList.toggle('sp-any', i >= 0); turns.forEach((li) => li.classList.toggle('sp-me', +li.dataset.i === i)); wake(); } };
  spine.addEventListener('pointerover', (e) => set(at(e)));
  spine.addEventListener('pointerleave', () => set(-1));
  spine.addEventListener('focusin', (e) => set(at(e)));
  spine.addEventListener('focusout', (e) => { if (!spine.contains(e.relatedTarget)) set(-1); });
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
