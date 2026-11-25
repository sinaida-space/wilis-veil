// The crystal (comment 84): a lunar octahedron, traced in js/crystal-gl.js. Every version of Giselle is one step of its
// turn, in order of year. Drag or the arrow keys turn it; the step facing you names its version and a click opens the Versions dialog
// (js/versions.js). Under it, the same versions as a family tree (js/tree.js), whose labels are the version list. Renders only while on screen. DRAFT copy.
import { VERSIONS, openVersion, openPrism } from './versions.js';
import { PRISMS } from './prisms.js';
import { crystalGL } from './crystal-gl.js';
import { tree } from './tree.js';

const NB = ' ';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
const LIST = VERSIONS.slice().sort((a, b) => yearOf(a) - yearOf(b));
const N = LIST.length, STEP = (Math.PI * 2) / N;
const T = { open: 'Open this version →' };

const stage = document.getElementById('cr-stage');
const cv = document.getElementById('cr-gl');
const now = document.getElementById('cr-now');
const live = document.getElementById('cr-live');
const list = document.getElementById('cr-list');
const lenses = document.getElementById('cr-lenses');

// The list: the same order as the facets, always present.
list.innerHTML = LIST.map((v, i) => `<li><button type="button" data-i="${i}"><span class="cr-ly">${yearOf(v)}</span><b>${esc(v.name)}</b><span class="cr-lp">${esc(v.place)}, ${esc(v.year)}</span></button></li>`).join('');
list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { turnTo(+b.dataset.i); openVersion(LIST[+b.dataset.i].id, b); } });
const TREE = tree(document.getElementById('tr-stage'), list, LIST, document.getElementById('tr-path'));
if (lenses) {
  lenses.innerHTML = PRISMS.map((q) => `<li><button type="button" data-prism="${q.key}"><b>${esc(q.name)}</b></button></li>`).join('');
  lenses.addEventListener('click', (e) => { const b = e.target.closest('[data-prism]'); if (b) openPrism(b.dataset.prism, b); });
}

// Rotation state: rot is the crystal's turn around its axis; facet i faces the viewer when rot = -i * STEP.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let sayCur = false, rot = 0, vel = 0, tilt = 0.3, target = null, dragging = false, moved = 0, lastX = 0, lastY = 0, idle = 0, cur = -1, wake = null;
const facing = () => (((Math.round(-rot / STEP)) % N) + N) % N;
function turnTo(i, say) {
  let t = -i * STEP; while (t - rot > Math.PI) t -= Math.PI * 2; while (rot - t > Math.PI) t += Math.PI * 2;
  if (say) sayCur = true;
  if (!wake) { rot = t; target = null; label(facing()); return; }   // no WebGL: the label alone turns
  target = t; vel = 0; idle = 0; wake();
}
function label(i) {
  if (i === cur) return; cur = i;
  const v = LIST[i];
  now.innerHTML = `<span class="cr-y" aria-hidden="true">${yearOf(v)}</span><b class="cr-n">${esc(v.name)}</b><span class="cr-p">${esc(v.place)}, ${esc(v.year)}</span><button type="button" class="cr-open">${T.open}</button>`;
  [...list.querySelectorAll('button')].forEach((b, k) => b.toggleAttribute('aria-current', k === i));
  if (TREE) TREE.mark(i);
  if (sayCur) { live.textContent = `${v.name}, ${v.year}`; sayCur = false; }
}
now.addEventListener('click', (e) => { if (e.target.closest('.cr-open')) openVersion(LIST[cur].id, e.target); });

const start = decodeURIComponent(location.hash.slice(1));
const startI = LIST.findIndex((v) => v.id === start);
if (startI >= 0) rot = -startI * STEP;
label(facing());

// ---------- WebGL: the traced octahedron (js/crystal-gl.js) ----------
// Desktop: the crystal stands right of centre, the version is set on the left. Phone: the crystal above the text.
const coarse = matchMedia('(pointer: coarse)').matches;
const R = crystalGL(cv, { maxDpr: coarse ? 1 : 1.5, fog: true, zoom: (w, h) => (w / h > 1.1 ? 1.5 : 2.3), center: (w, h) => (w / h > 1.1 ? [w / h * 0.26, 0.02] : [0, 0.45]) });
if (!R) stage.classList.add('cr-flat'); else init();

function init() {
  new ResizeObserver(() => { R.fit(); R.draw(rot, tilt, performance.now() / 1000); }).observe(cv);
  const covered = () => { const d = document.getElementById('versions'); return !!(d && !d.hidden); };
  let on = false, raf = 0, last = 0, seen = false;
  const loop = (t) => {
    if (covered()) { raf = 0; setTimeout(() => run(seen), 400); return; }   // the Versions dialog is on top: rest
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (!dragging) {
      if (target !== null) { const d = target - rot; rot += d * Math.min(1, dt * 9); if (Math.abs(d) < 0.0005) { rot = target; target = null; } }
      else if (Math.abs(vel) > 0.02) { rot += vel * dt; vel *= Math.pow(0.04, dt); if (Math.abs(vel) <= 0.25) turnTo(facing()); }
      else if (!calm) { idle += dt; if (idle > 4) rot -= dt * 0.12; }
    }
    label(facing());
    R.draw(rot, tilt, t / 1000);
    raf = on ? requestAnimationFrame(loop) : 0;
  };
  const run = (yes) => { on = yes && !document.hidden; if (on && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  wake = () => run(true);
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; run(seen); }).observe(cv);
  document.addEventListener('visibilitychange', () => run(seen));
  if (calm) turnTo(facing());

  // Pointer: drag turns, a tap without a drag opens the version in front.
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; vel = 0; target = null; idle = 0; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    const k = 3.2 / Math.max(240, cv.clientWidth);
    rot += dx * k; vel = dx * k * 60; tilt = Math.max(-0.35, Math.min(0.6, tilt + dy * k * 0.5));
  });
  const up = (e) => { if (!dragging) return; dragging = false; if (moved < 6 && e.type === 'pointerup') { turnTo(facing()); openVersion(LIST[facing()].id, stage); } else if (Math.abs(vel) <= 0.25) turnTo(facing()); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
}

// Keyboard on the crystal itself.
stage.addEventListener('pointerdown', () => { delete stage.dataset.kb; });
stage.addEventListener('keyup', (e) => { if (e.key === 'Tab') stage.dataset.kb = ''; });
stage.addEventListener('keydown', (e) => {
  stage.dataset.kb = '';
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); turnTo((facing() + 1) % N, true); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); turnTo((facing() + N - 1) % N, true); }
  else if ((e.key === 'Enter' || e.key === ' ') && e.target === stage) { e.preventDefault(); openVersion(LIST[facing()].id, stage); }
});

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
