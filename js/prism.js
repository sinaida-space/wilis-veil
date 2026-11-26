// The crystal (comments 84 and 90): a lunar octahedron that breathes Act II moonlight (js/crystal-gl.js). Every version
// of Giselle is one step of its turn; the version facing you names itself and a click opens the Versions dialog
// (js/versions.js). Scrolling down, the observer steps back: the crystal shrinks to the one core and the versions grow
// out of it as roots of light into a glade (geometry and reasons in js/tree.js). The version in front, or the one you
// point at, lights its root back to the crystal. The labels are the version list. Renders only while on screen, rests
// under the Versions dialog; reduced motion gets a still crystal and grown roots; without WebGL, the list and text.
import { VERSIONS, openVersion, openPrism } from './versions.js';
import { PRISMS } from './prisms.js';
import { crystalGL } from './crystal-gl.js';
import { roots, labels, FLOOR } from './tree.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
const LIST = VERSIONS.slice().sort((a, b) => yearOf(a) - yearOf(b));
const N = LIST.length;
const T = { open: 'Open this version →' };

const run = document.getElementById('cr-run');
const stage = document.getElementById('cr-stage');
const cv = document.getElementById('cr-gl');
const now = document.getElementById('cr-now');
const live = document.getElementById('cr-live');
const list = document.getElementById('cr-list');
const side = document.getElementById('tr-side');
const rings = [...document.querySelectorAll('.rt-rings span')];
const panels = [document.getElementById('tr-path'), document.getElementById('tr-path-more')];
const lenses = document.getElementById('cr-lenses');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;

const G = roots(LIST, { lite: coarse });
const angle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

// The list: one button per version, in order of year; it is the label layer of the glade.
list.innerHTML = LIST.map((v, i) => `<li><button type="button" data-i="${i}"><span class="cr-ly">${yearOf(v)}</span><b>${esc(v.name)}</b><span class="cr-lp">${esc(v.place)}, ${esc(v.year)}</span></button></li>`).join('');
list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { turnTo(+b.dataset.i); openVersion(LIST[+b.dataset.i].id, b); } });
panels.forEach((p) => p && p.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openVersion(LIST[+b.dataset.open].id, b); }));
if (lenses) {
  lenses.innerHTML = PRISMS.map((q) => `<li><button type="button" data-prism="${q.key}"><b>${esc(q.name)}</b></button></li>`).join('');
  lenses.addEventListener('click', (e) => { const b = e.target.closest('[data-prism]'); if (b) openPrism(b.dataset.prism, b); });
}

// Turning: rot is the crystal's turn (and the glade's with it); version i faces you when rot = -phi[i].
let sayCur = false, rot = 0, vel = 0, tilt = 0.3, target = null, dragging = false, moved = 0, lastX = 0, lastY = 0, idle = 0, cur = -1, hover = -1, wake = () => {};
const facing = () => { let best = 0, d = 9; G.phi.forEach((f, i) => { const q = Math.abs(angle(f + rot)); if (q < d) { d = q; best = i; } }); return best; };
let road = { lit: new Float32Array(48), any: false, nodes: new Set() };
function lightUp() {
  const i = hover >= 0 ? hover : cur;
  const r = G.light(i);
  road = { lit: r.lit, any: r.any, nodes: new Set([...r.nodes].map((id) => LIST.findIndex((v) => v.id === id))) };
  G.say(i, r.road, panels, T.open);
}
function turnTo(i, say) {
  const t = rot + angle(-G.phi[i] - rot);
  if (say) sayCur = true;
  if (!R || calm) { rot = t; target = null; label(facing()); wake(); return; }
  target = t; vel = 0; idle = 0; wake();
}
function label(i) {
  if (i === cur) return; cur = i;
  const v = LIST[i];
  now.innerHTML = `<span class="cr-y" aria-hidden="true">${yearOf(v)}</span><b class="cr-n">${esc(v.name)}</b><span class="cr-p">${esc(v.place)}, ${esc(v.year)}</span><button type="button" class="cr-open">${T.open}</button>`;
  [...list.querySelectorAll('button')].forEach((b, k) => b.toggleAttribute('aria-current', k === i));
  lightUp();
  if (sayCur) { live.textContent = `${v.name}, ${v.year}`; sayCur = false; }
}
now.addEventListener('click', (e) => { if (e.target.closest('.cr-open')) openVersion(LIST[cur].id, e.target); });

const start = decodeURIComponent(location.hash.slice(1));
const startI = LIST.findIndex((v) => v.id === start);
if (startI >= 0) rot = -G.phi[startI];
else rot = -G.phi[LIST.findIndex((v) => v.id === 'coralli')];

// ---------- WebGL ----------
const R = crystalGL(cv, { lite: coarse, maxDpr: coarse ? 1 : 1.25 });
label(facing());
if (!R) stage.classList.add('cr-flat'); else init();

function init() {
  R.points(G.points);
  run.classList.add('rt-on');
  if (calm) run.classList.add('rt-calm');
  const lab = labels(list, stage);
  lab.measure();
  if (document.fonts) document.fonts.ready.then(() => { lab.measure(); wake(); });

  // The observer: from close to the crystal (hero) to high over the glade. Wide screens keep the left columns for text.
  const views = (wide) => wide
    ? [{ t: [0, 0, 0], d: 4.2, pitch: 0.0, focal: 1.733, c: [0.26, 0.02] }, { t: [0, -1.55, 0], d: 13.5, pitch: 0.62, focal: 1.733, c: [0.36, 0.0] }]
    : [{ t: [0, 0, 0], d: 4.2, pitch: 0.0, focal: 1.13, c: [0, 0.45] }, { t: [0, -1.75, 0], d: 16, pitch: 0.95, focal: 1.13, c: [0, -0.3] }];
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  let W = 1, H = 1, wide = true, keep = [];
  const measure = () => {
    W = stage.clientWidth; H = stage.clientHeight; wide = W / H > 1.1 && W > 760;
    const s = stage.getBoundingClientRect();
    keep = [...stage.querySelectorAll('.crp-head, .tr-side')].map((el) => el.getBoundingClientRect()).filter((r) => r.width)
      .map((r) => [r.left - s.left - 8, r.top - s.top - 4, r.right - s.left + 8, r.bottom - s.top + 4]);
  };
  measure();
  const camera = (pull) => {
    const [a, b] = views(wide), asp = W / H;
    const t = [0, 1, 2].map((k) => lerp(a.t[k], b.t[k], pull));
    const d = a.d * Math.pow(b.d / a.d, pull), pitch = lerp(a.pitch, b.pitch, pull);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    return {
      cam: { pos: [t[0], t[1] + d * sp, t[2] + d * cp], r: [1, 0, 0], u: [0, cp, -sp], f: [0, -sp, -cp] },
      focal: lerp(a.focal, b.focal, pull),
      center: [lerp(a.c[0], b.c[0], pull) * (wide ? asp : 1), lerp(a.c[1], b.c[1], pull)],
    };
  };
  // World point (after the glade's turn) to CSS pixels of the stage, with nearness.
  const project = (p, V, out) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    const w = [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]];
    const v = [w[0] - V.cam.pos[0], w[1] - V.cam.pos[1], w[2] - V.cam.pos[2]];
    const zc = v[1] * V.cam.f[1] + v[2] * V.cam.f[2];
    const sx = (V.focal * v[0]) / zc + V.center[0], sy = (V.focal * (v[1] * V.cam.u[1] + v[2] * V.cam.u[2])) / zc + V.center[1];
    out[0] = W / 2 + (sx * H) / 2; out[1] = H / 2 - (sy * H) / 2; out[2] = Math.max(0, Math.min(1, 0.5 - (w[2] / 7) * -0.5)); out[3] = zc > 0.3 && out[0] > 0 && out[0] < W && out[1] > 0 && out[1] < H;
    return out;
  };
  const S = LIST.map(() => [0, 0, 0, false]);
  const ringAt = [0, 0, 0, 0];

  // Breath: in for three seconds, out for four and a half. On the out-breath a wave of light runs out along the roots.
  const breathe = (t) => {
    if (calm) return { b: 0.6, wave: -9 };
    const u = (t / 7.6) % 1;
    if (u < 0.4) { const x = u / 0.4; return { b: x * x * (3 - 2 * x), wave: -9 }; }
    const x = (u - 0.4) / 0.6; return { b: 1 - x * x * (3 - 2 * x), wave: x * 9.5 };
  };

  const covered = () => { const d = document.getElementById('versions'); return !!(d && !d.hidden); };
  let on = false, raf = 0, last = 0, seen = false, pLast = -1, glade = false, ask = true;
  let frames = 0, spent = 0;
  const progress = () => {
    if (calm) return 1;
    const r = run.getBoundingClientRect(), span = r.height - innerHeight;
    return span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 1;
  };
  const loop = (t) => {
    raf = 0;
    if (covered()) { setTimeout(() => wake(), 400); return; }   // the Versions dialog is on top: rest
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    // Too slow on this machine: render fewer pixels; back up again when frames are quick (a stalled tab does not count).
    if (last && t - last < 100) { frames++; spent += t - last; if (frames >= 90) { const avg = spent / frames; if (avg > 24 && R.scale > 0.56) R.setScale(R.scale * 0.85); else if (avg < 17.5 && R.scale < 1) R.setScale(Math.min(1, R.scale / 0.85)); frames = 0; spent = 0; } }
    last = t;
    const p = progress();
    if (p !== pLast) {
      pLast = p; stage.style.setProperty('--p', p.toFixed(3));
      const g = p > 0.5; if (g !== glade) { glade = g; stage.classList.toggle('is-glade', g); measure(); }
    }
    if (!dragging) {
      if (target !== null) { const d = target - rot; rot += d * Math.min(1, dt * 7); if (Math.abs(d) < 0.0005) { rot = target; target = null; } }
      else if (Math.abs(vel) > 0.02) { rot += vel * dt; vel *= Math.pow(0.04, dt); if (Math.abs(vel) <= 0.25) turnTo(facing()); }
      else if (!calm && p < 0.3 && hover < 0) { idle += dt; if (idle > 4) rot -= dt * 0.12; }
    }
    label(facing());
    const pull = calm ? 0.82 : sm(0.06, 0.78, p), grow = calm ? 1 : sm(0.2, 0.93, p);
    const V = camera(pull), time = calm ? 14 : t / 1000, br = breathe(time);
    R.draw({ rot, tilt: tilt * (1 - pull), cam: V.cam, focal: V.focal, center: V.center, time, breath: br.b, grow, wave: br.wave, lit: road.lit, any: road.any, vis: sm(0.12, 0.3, p) || (calm ? 1 : 0) });
    // Labels and year rings follow their nodes once the roots are out.
    const lv = calm ? 1 : sm(0.55, 0.8, p);
    if (lv > 0) {
      LIST.forEach((v, i) => { project(G.pos[i], V, S[i]); });
      const ringBoxes = [];
      rings.forEach((el, k) => {
        const r = G.rings[k].r; project([-r * Math.sin(rot - 0.55), FLOOR, r * Math.cos(rot - 0.55)], V, ringAt);
        el.style.transform = `translate(${(ringAt[0] - 16).toFixed(1)}px, ${(ringAt[1] - 8).toFixed(1)}px)`;
        el.style.opacity = ringAt[3] ? 0.7 * lv * Math.min(1, Math.max(0, (grow - G.rings[k].s) * 6)) : 0;
        if (ringAt[3]) ringBoxes.push([ringAt[0] - 18, ringAt[1] - 9, ringAt[0] + 18, ringAt[1] + 9]);
      });
      lab.place(S, hover >= 0 ? hover : cur, road.nodes, keep.concat(ringBoxes), W, H);
    } else rings.forEach((el) => { el.style.opacity = 0; });
    raf = on && (!calm || ask) ? requestAnimationFrame(loop) : 0;
    ask = false;
  };
  const go = (yes) => { on = yes && !document.hidden; if (on && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  wake = () => { ask = true; go(seen); };
  new ResizeObserver(() => { R.fit(); measure(); lab.measure(); wake(); }).observe(cv);
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; go(seen); }).observe(stage);
  document.addEventListener('visibilitychange', () => go(seen));
  addEventListener('scroll', () => { if (calm) wake(); }, { passive: true });

  // Pointer: drag turns the crystal and the glade; a tap opens the version in front, or, over the glade, the one tapped.
  const nearest = (e) => {
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = -1, d = 22 * 22;
    if (!glade) return -1;
    S.forEach(([sx, sy, , ok], i) => { const q = (sx - x) ** 2 + (sy - y) ** 2; if (ok && q < d) { d = q; best = i; } });
    return best;
  };
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button, a, .tr-side')) return; dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; vel = 0; target = null; idle = 0; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => {
    if (!dragging) {
      if (e.pointerType !== 'mouse' || e.target.closest('button, .tr-side')) return;
      const i = nearest(e);
      if (i !== hover) { hover = i; stage.style.cursor = i >= 0 ? 'pointer' : ''; lightUp(); wake(); }
      return;
    }
    const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    const k = 3.2 / Math.max(240, cv.clientWidth);
    rot += dx * k; vel = dx * k * 60; tilt = Math.max(-0.35, Math.min(0.6, tilt + dy * k * 0.5));
    wake();
  });
  const up = (e) => {
    if (!dragging) return; dragging = false;
    if (moved < 6 && e.type === 'pointerup') {
      if (!glade) { turnTo(facing()); openVersion(LIST[facing()].id, stage); }
      else { const i = nearest(e); if (i >= 0) { turnTo(i); openVersion(LIST[i].id, stage); } }
    } else if (Math.abs(vel) <= 0.25) turnTo(facing());
    wake();
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('pointerleave', () => { if (hover >= 0) { hover = -1; stage.style.cursor = ''; lightUp(); wake(); } });

  // Pointing at or focusing a label lights its root; leaving returns to the version in front.
  const at = (e) => { const b = e.target.closest('[data-i]'); return b ? +b.dataset.i : -1; };
  const set = (i) => { if (i !== hover) { hover = i; lightUp(); wake(); } };
  list.addEventListener('pointerover', (e) => { const i = at(e); if (i >= 0) set(i); });
  list.addEventListener('pointerout', (e) => { if (!list.contains(e.relatedTarget)) set(-1); });
  list.addEventListener('focusin', (e) => { const i = at(e); if (i >= 0) set(i); });
  list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) set(-1); });
}

// Keyboard on the crystal itself: arrows step through the versions in order of year.
stage.addEventListener('pointerdown', () => { delete stage.dataset.kb; });
stage.addEventListener('keyup', (e) => { if (e.key === 'Tab') stage.dataset.kb = ''; });
stage.addEventListener('keydown', (e) => {
  if (e.target !== stage) return;
  stage.dataset.kb = '';
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); turnTo((cur + 1) % N, true); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); turnTo((cur + N - 1) % N, true); }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openVersion(LIST[cur].id, stage); }
});

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
