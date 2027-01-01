// The scroll of On Watching: one screen stands still, the stops pass through it, the threads fly behind.
import { effects, split, measureStop } from './type.js';
import { createPace } from './pace.js';
const root = document.documentElement, q = new URLSearchParams(location.search);
const stops = [...document.querySelectorAll('.stop')];
const canvas = document.getElementById('scene'), chapter = document.querySelector('.chapter');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
const STAY = innerWidth <= 860 ? 1.4 : 1.0, PASS = .9;          // screens of scroll: text stands, then one stop hands over to the next
const step = STAY + PASS, total = stops.length * step - PASS;
const IDLE_MS = 60000, HALF_DT = 1 / 32;
const SHARES = [51, 22, 24, 3];
const nums = s => s.split(' ').map(Number);
const plan = stops.map(el => ({
  el, forms: el.dataset.form.split(' '),
  wide: nums(el.dataset.place),
  tall: el.dataset.phone === 'fit' ? [.5, .5, .4] : nums(el.dataset.phone),
  light: +el.dataset.light, way: el.dataset.way, fx: effects[el.dataset.fx],
  lines: [...el.querySelectorAll('.line')], body: el.querySelector('.body'),
  near: false, here: false, open: false, out: -1, side: 0,
}));
let W = 0, H = 0, VH = 0, tall = false, staged = null, boxes = [];
let noGL = !window.WebGL2RenderingContext;

const mouse = { x: .5, y: .5, px: 0, py: 0, on: false };
const fxArg = { p: 0, t: 0, on: 1, still: false, el: null, lines: null, mouse, W: 0, H: 0, VH: 0, tall: false };
const drawPlace = [0, 0, 0], drawPointer = [0, 0], drawGaze = [0, 0, 0, 0];
const drawState = { from: '', to: '', u: 0, hold: 0, stop: '', place: drawPlace, light: 1, words: null, lamps: null, gaze: null, push: 0, pointer: drawPointer };
const sndState = { from: '', to: '', u: 0, push: 0, dt: 0 };

const probe = document.createElement('div');
probe.className = 'svh-probe';
document.body.append(probe);

function setStill(s) {
  s.near = false; s.here = false; s.out = -1; s.side = 0;
  s.el.classList.remove('near', 'here');
  s.body.style.transform = 'none';
  s.el.style.cssText = s.el.style.cssText.replace(/(opacity|transform|visibility)[^;]*;?/g, '');
  if (!s.fx) return;
  fxArg.p = 1; fxArg.t = 0; fxArg.on = 1; fxArg.still = true;
  fxArg.el = s.el; fxArg.lines = s.lines; fxArg.W = W; fxArg.H = H; fxArg.VH = VH; fxArg.tall = tall;
  s.fx(fxArg);
}

function measure() {
  W = innerWidth; VH = innerHeight; tall = W <= 860;
  H = probe.offsetHeight || VH;
  mouse.px = mouse.x * W; mouse.py = mouse.y * VH;
  const want = !calm.matches && H >= 560 && !q.has('still') && !noGL;
  if (want !== staged) {
    staged = want; root.classList.toggle('staged', want);
    if (!want) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      root.classList.remove('live');
      for (let k = 0; k < plan.length; k++) setStill(plan[k]);
    } else {
      for (let k = 0; k < plan.length; k++) { plan[k].near = false; plan[k].here = false; plan[k].out = -1; plan[k].side = 0; }
      if (scene) root.classList.add('live');
    }
  }
  for (let k = 0; k < plan.length; k++) {
    const { el } = plan[k];
    const c = el.querySelector('.credit'), b = el.querySelector('.body');
    if (c) (tall ? b.querySelector('.source') : b).after(c);
    const f = el.querySelector('.shares');
    if (f) b.before(f);
  }
  root.style.setProperty('--track', `${(total + 1) * H}px`);
  boxes = plan.map(s => {                                  // where words stand, for the light behind them
    const at = e => { let x = 0, y = 0, n = e; while (n && n !== s.el) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return [x, y, e.offsetWidth, e.offsetHeight]; };
    if (tall && (s.el.dataset.phone === 'fit')) {           // on a phone the figure stands in the space between headline and text, the head never behind letters
      const b = at(s.body), first = Math.min(...s.lines.map(e => at(e)[1])), under = b[1] > first;
      const top = under ? Math.max(...[...s.lines, ...s.el.querySelectorAll('.shares, .num')].map(e => { const [, y, , h] = at(e); return y + h; })) : b[1] + b[3], end = under ? b[1] : first, size = clamp((end - top) / H * 1.05, .34, .5);
      s.tall = [.5, (top / H) + size * (under ? .47 : .6), size];
    }
    measureStop(s);
    s.out = -1;
    return {
      words: [...s.el.querySelectorAll('.text, .source, .credit, .shares, .actions')].filter(e => e.offsetWidth).slice(0, 6).map(at),
      lamps: s.lines.slice(-3).map(e => { const r = at(e); return [r[0], r[1], r[2], r[3], 1]; }),
    };
  });
  if (staged && !scene && !booting && !needsRestore && !canvasLost && !noGL && !q.has('plain')) bootScene();
}

// the study stands in the place of the answer, so nothing on the screen moves
for (let k = 0; k < plan.length; k++) {
  const s = plan[k], el = s.el;
  const d = el.querySelector('details'), a = el.querySelector('.answer'), box = document.createElement('div');
  box.className = 'text'; a.before(box); box.append(a);
  if (!d) continue;
  const b = document.createElement('button'), st = d.querySelector('.study'), id = el.id + '-study';
  b.type = 'button'; b.className = 'know'; b.textContent = 'How do we know?'; st.id = id; b.setAttribute('aria-controls', id); b.setAttribute('aria-expanded', 'false');
  st.removeAttribute('tabindex'); box.append(st); d.replaceWith(b);
  b.onclick = () => {
    const on = el.classList.toggle('open');
    s.open = on;
    b.setAttribute('aria-expanded', on);
    b.textContent = on ? 'Back to the answer' : 'How do we know?';
    bump();
  };
}
split(plan);

const go = i => scrollTo(0, i ? (i * step + .3) * H : 0);
addEventListener('focusin', e => { const i = plan.findIndex(s => s.el.contains(e.target)); if (staged && i >= 0 && !plan[i].here) go(i); });
const hash = () => { const i = plan.findIndex(s => '#' + s.el.id === location.hash); if (staged && i >= 0) go(i); };
addEventListener('hashchange', hash);

// ---------------------------------------------------------------- one frame
let scene = null, sceneMod = null, snd = null, pace = null;
let raf = 0, last = 0, lag = null, led = 0, dim = 0, prev = 0, push = 0, now = -1, busy = 0;
let halfRate = false, sceneDt = 0, lastActive = performance.now(), lastScroll = 0;
let booting = false, canvasLost = false, needsRestore = false, currentLevel = 2;
const WAY = { up: [0, 1, 0], left: [1, 0, 0], right: [-1, 0, 0], in: [0, 0, 1], line: [.44, 1, 0] };
// The first three stops are one movement: the sheet turns to face you while it climbs, and opens as the curtain.
const ARC = 2 * step, TURN = -34 * Math.PI / 180, climb = t => .6 * t + 1.8 * t * t - 1.4 * t * t * t, ONTO = climb((ARC - PASS) / ARC);

const main = document.querySelector('main');
const soft = v => { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); };   // speed and its change both start and end at nothing
function place(way, side, k) {                             // side -1 leaving, 1 arriving; k 0..1 how far away
  const [x, y, z] = WAY[way], e = k;
  return `translate3d(${(x * side * e * W * .16).toFixed(2)}px,${(y * side * e * H * .18).toFixed(2)}px,0) scale(${(1 - z * side * e * .1).toFixed(4)})`;
}

function frame(n) {
  raf = 0; if (document.hidden || !staged) return;
  const rawMs = last ? n - last : 0;
  const dt = last ? Math.min(.05, rawMs / 1000) : 1 / 60; last = n;
  const at = clamp(scrollY / H, 0, total);
  if (!lag) { lag = [at, at, at]; led = at; }
  // However hard the hand throws the page, one stop hands over to the next in about two seconds.
  // Farther away it hurries in proportion. Three soft steps then turn the speed into a bell: it fades in and fades out.
  const gap = at - led, way = Math.abs(gap), where = led - Math.floor(led / step) * step;
  const calm = where > STAY - .06 && where < step - .02 ? .45 : 1.7;   // slow while words change, free while they stand
  const most = (calm + .3 * Math.max(0, way - step)) * dt;
  if (way > 2.2 * step || dim) {                           // a leap by key, link or a very long throw: words fade out, and the new ones fade in
    dim = Math.min(1, dim + dt / .5);
    if (dim === 1) {
      const base = Math.floor(at / step) * step;
      led = gap > 0 ? Math.max(0, base - PASS / 2) : base + STAY + PASS / 2;
      lag.fill(led); prev = led; dim = 0;
    }
    main.style.opacity = dim ? (1 - soft(dim)).toFixed(3) : '';
  } else led += clamp(gap, -most, most);
  let x = led; for (let i = 0; i < 3; i++) x = lag[i] += (x - lag[i]) * (1 - Math.exp(-dt / .13));
  push += ((x - prev) / dt - push) * (1 - Math.exp(-dt / .08)); prev = x;
  stir += (stirred(n) - stir) * (1 - Math.exp(-dt / .4));
  hover += ((mouse.on ? 1 : 0) - hover) * (1 - Math.exp(-dt / .45));
  if (Math.abs(at - x) > 1e-4) { lastActive = n; lastScroll = n; stirFrom = Math.max(1, stirred(n)); stirAt = n; }   // the three seconds begin when the page has come to rest
  const idle = (n - lastActive) >= IDLE_MS;

  const i = clamp(Math.floor(x / step), 0, plan.length - 1), inside = x - i * step, p = clamp(inside / STAY), g = clamp((inside - STAY) / PASS), j = Math.min(i + 1, plan.length - 1);
  const front = g < .5 ? i : j;
  const quiet = Math.abs(at - x) <= 1e-4 && Math.abs(push) <= .02 && (g === 0 || g === 1 || (n - lastScroll) > 1000);
  if (rawMs > 0 && (!scene || !idle)) pace?.tick(rawMs, quiet);

  // Measure stops becoming near before writing styles in this frame.
  if (!plan[i].near) measureStop(plan[i]);
  if (g > 0 && j !== i && !plan[j].near) measureStop(plan[j]);

  const tSec = n / 1000;
  fxArg.t = tSec; fxArg.still = false; fxArg.W = W; fxArg.H = H; fxArg.VH = VH; fxArg.tall = tall;
  for (let k = 0; k < plan.length; k++) {
    const s = plan[k], near = k === i || (k === j && g > 0), here = k === front;
    if (s.near !== near) { s.near = near; s.el.classList.toggle('near', near); if (!near) s.out = -1; }
    if (s.here !== here) { s.here = here; s.el.classList.toggle('here', here); }
    if (!near) continue;
    const out = k === i ? soft(g / .56) : 1 - soft((g - .44) / .56), side = k === i ? -1 : 1;
    const lean = k === 0 ? p : 0;                            // the first words answer the first touch, along the same line
    if (s.out !== out || s.side !== side || (s.lean ?? 0) !== lean) {
      s.lean = lean;                // the small text flies slower than the headline, the lines one after another
      s.out = out; s.side = side;
      const d = k === i && j !== i ? plan[j].way : s.way, [ax, ay] = WAY[d];
      s.el.style.opacity = (1 - out).toFixed(3);
      s.el.style.transform = (lean ? `translate3d(${(-lean * W * .012).toFixed(2)}px,${(-lean * H * .012).toFixed(2)}px,0) ` : '') + (out ? place(d, side, out) : lean ? '' : 'none');
      s.body.style.transform = out ? `translate3d(${(-ax * side * out * W * .06).toFixed(1)}px,${(-ay * side * out * H * .07).toFixed(1)}px,0)` : 'none';
    }
    if (s.fx) {
      fxArg.p = k === i ? p : 0; fxArg.on = 1 - out; fxArg.el = s.el; fxArg.lines = s.lines;
      s.fx(fxArg);
    }
  }
  if (front !== now) { now = front; chapter.textContent = plan[now].el.dataset.chapter; }
  if (scene) {
    const a = plan[i], b = plan[j], m = ss(.05, .95, g);
    let from = a.forms[a.forms.length - 1], to = b.forms[0], u = m;
    if (a.forms.length > 1 && g === 0) { from = a.forms[0]; to = a.forms[1]; u = ss(.3, .75, p); }
    sceneDt += dt;
    const slowCanvas = halfRate || idle;
    if (!slowCanvas || sceneDt >= HALF_DT) {
      const pa = tall ? a.tall : a.wide, pb = tall ? b.tall : b.wide;
      drawPlace[0] = mix(pa[0], pb[0], m);
      drawPlace[1] = mix(pa[1], pb[1], m);
      drawPlace[2] = mix(pa[2], pb[2], m);
      drawPointer[0] = mouse.x - .5;
      drawPointer[1] = mouse.y - .5;
      if (x < ARC - PASS) for (let r = 0, c = climb(x / ARC) / ONTO, q0 = tall ? plan[0].tall : plan[0].wide, q1 = tall ? plan[1].tall : plan[1].wide; r < 3; r++) drawPlace[r] = mix(q0[r], q1[r], c);
      drawState.turn = x < ARC ? TURN * (1 - climb(x / ARC)) : 0;
      const w = boxes[front], lit = 1 - ss(0, .5, Math.min(g, 1 - g));
      for (let r = 0; r < w.lamps.length; r++) w.lamps[r][4] = lit;
      const frontStop = plan[front], isInterval = frontStop.el.id === 'interval';
      if (isInterval) {
        for (let r = 0; r < 4; r++) drawGaze[r] = clamp(SHARES[r] / 51) * (.25 + .75 * ss(r * .14, r * .14 + .22, p));
      }
      drawState.from = from;
      drawState.to = to;
      drawState.u = u;
      drawState.hold = frontStop.el.id === 'invitation' ? 1 : g < .5 ? p : 0;   // the fog has lifted for good
      drawState.stop = frontStop.el.id;
      drawState.light = mix(a.light, b.light, m) * (frontStop.open ? .5 : 1);
      drawState.words = w.words;
      drawState.lamps = w.lamps;
      drawState.gaze = isInterval ? drawGaze : null;
      drawState.push = push;
      drawState.stir = stir;
      drawState.hover = hover;
      scene.draw(sceneDt, drawState);
      sceneDt = 0;
    }
    if (snd) {
      sndState.from = from; sndState.to = to; sndState.u = u; sndState.push = push; sndState.dt = dt;
      snd.frame(sndState);
    }
  }
  if (scene || pace?.needsCadence || Math.abs(at - x) > 1e-4 || busy > n) wake();
}

// Three seconds of strong movement after a scroll, a tap or the hand, then only breath.
const STIR_MS = 3000;
let stir = 0, stirFrom = 1, stirAt = performance.now(), hover = 0;
const stirred = n => stirFrom * (1 - ss(0, 1, (n - stirAt) / STIR_MS));
function rouse(k) { const n = performance.now(); stirFrom = Math.max(k, stirred(n)); stirAt = n; }

function wake() { if (!raf && staged && !document.hidden) raf = requestAnimationFrame(frame); }
function bump() { lastActive = performance.now(); wake(); }
function onScroll() { rouse(1); lastScroll = performance.now(); bump(); }
addEventListener('scroll', onScroll, { passive: true });
addEventListener('wheel', onScroll, { passive: true });
addEventListener('pointerdown', () => { rouse(.8); bump(); }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { mouse.on = false; });
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') {
    rouse(Math.min(.5, Math.hypot(e.movementX, e.movementY) / 60));
    mouse.px = e.clientX; mouse.py = e.clientY;
    mouse.x = W ? e.clientX / W : .5; mouse.y = VH ? e.clientY / VH : .5;
    mouse.on = true;
  }
  bump();
}, { passive: true });
addEventListener('keydown', bump, { passive: true });

document.addEventListener('visibilitychange', () => {
  last = 0; sceneDt = 0;
  if (document.hidden) {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    return;
  }
  lastActive = performance.now();
  pace?.refreshCadence();
  if (needsRestore || (staged && !scene && !booting && !canvasLost && !noGL && !q.has('plain'))) {
    needsRestore = false;
    bootScene();
  }
  wake();
});
addEventListener('pagehide', () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } last = 0; });
addEventListener('pageshow', e => { if (e.persisted) { last = 0; sceneDt = 0; pace?.refreshCadence(); bump(); } });

// ---------------------------------------------------------------- the threads and the sound come after the words
function bootScene() {
  if (booting || scene || !staged || noGL || q.has('plain') || document.hidden) return;
  booting = true;
  if (!pace) {
    const lvl = Number(q.get('level'));
    currentLevel = q.has('level') && Number.isFinite(lvl) ? clamp(Math.round(lvl), 0, 2) : Math.min(W, VH) < 600 ? 0 : matchMedia('(pointer: coarse)').matches ? 1 : 2;
    pace = createPace({
      level: currentLevel,
      onLevel(next, half) {
        currentLevel = next;
        halfRate = half;
        scene?.level(next);
      },
    });
  }
  (sceneMod ? Promise.resolve(sceneMod) : import('./scene.js'))
    .then(m => { sceneMod = m; return m.createScene(canvas, { level: currentLevel }); })
    .then(s => {
      booting = false;
      if (!staged || noGL || canvasLost) return;
      scene = s; window.__scene = s;
      sceneDt = 0;
      pace.setLive(true);
      root.classList.add('live');
      wake();
    })
    .catch(e => {
      booting = false;
      console.warn('still version:', e.message);
      if (!canvasLost && !needsRestore) {
        noGL = true;
        relay();
      }
    });
}

canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  canvasLost = true;
  scene = null;
  sceneDt = 0;
  root.classList.remove('live');
  pace?.setLive(false);
});
canvas.addEventListener('webglcontextrestored', () => {
  canvasLost = false;
  if (document.hidden) { needsRestore = true; return; }
  bootScene();
});

let width = 0;
function relay() {
  const keep = H ? scrollY / H : 0, had = H;
  measure();
  if (had && had !== H && staged) scrollTo(0, keep * H);
  scene?.resize();
  pace?.onResize();
  lag = null; dim = 0; main.style.opacity = '';
  wake();
}
addEventListener('resize', () => {
  const nextH = probe.offsetHeight || innerHeight;
  if (innerWidth !== width || Math.abs(nextH - H) > 1) {
    width = innerWidth;
    relay();
  } else {
    VH = innerHeight;
  }
});
calm.addEventListener('change', relay);

width = innerWidth; measure(); wake(); hash();
document.fonts.ready.then(() => { measure(); wake(); });

const box = document.querySelector('.wv-snd');
let shell = null;
try { if (window.parent !== window && window.parent.WVShellAudio) shell = window.parent.WVShellAudio; } catch {}

if (shell) {
  if (box) box.hidden = true;
  let muted = !!shell.getMuted?.();
  const initVol = Number(shell.getSiteVolume?.());
  let vol = Number.isFinite(initVol) ? clamp(initVol) : .35;
  let overlayOpen = !!shell.isOverlayOpen?.();
  let gramPlaying = !!shell.player?.isPlaying?.();
  let gestured = false, unsub = null;

  const activated = () => {
    if (gestured || navigator.userActivation?.hasBeenActive) return true;
    try { return !!window.parent.navigator?.userActivation?.hasBeenActive; } catch { return false; }
  };
  const apply = () => {
    if (!snd) return;
    snd.volume(vol);
    const want = !muted && vol > 0 && !overlayOpen && !gramPlaying;
    if (!want) void snd.set(false);
    else if (activated()) void snd.set(true);
  };
  const onGesture = () => { gestured = true; apply(); };

  addEventListener('wv-audio-master', e => {
    const d = e.detail;
    if (!d) return;
    if ('muted' in d) muted = !!d.muted;
    if (typeof d.vol === 'number' && Number.isFinite(d.vol)) vol = clamp(d.vol);
    if ('overlayOpen' in d) overlayOpen = d.overlayOpen === true;
    apply();
  });
  const subPlayer = () => {
    if (unsub || typeof shell.player?.subscribe !== 'function') return;
    unsub = shell.player.subscribe(st => {
      const next = !!(st ? st.playing : shell.player?.isPlaying?.());
      if (next !== gramPlaying) { gramPlaying = next; apply(); }
    });
  };
  subPlayer();
  addEventListener('pagehide', () => { unsub?.(); unsub = null; });
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    muted = !!shell.getMuted?.();
    const v = Number(shell.getSiteVolume?.());
    if (Number.isFinite(v)) vol = clamp(v);
    overlayOpen = !!shell.isOverlayOpen?.();
    gramPlaying = !!shell.player?.isPlaying?.();
    subPlayer();
    apply();
  });
  addEventListener('pointerup', onGesture, { passive: true });
  addEventListener('keydown', onGesture, { passive: true });
  import('./sound.js').then(m => { snd = m.createSound(); apply(); }).catch(() => {});
} else {
  const spk = box.querySelector('button'), line = box.querySelector('input');
  let vol = .35; try { const x = parseFloat(localStorage.getItem('wv-nav-vol')); if (x >= 0 && x <= 1) vol = x; } catch {}
  const show = () => { const on = !!snd?.on && vol > 0; spk.setAttribute('aria-pressed', on); spk.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); spk.classList.toggle('off', !on); line.value = Math.round(vol * 100); line.style.setProperty('--v', vol * 100 + '%'); };
  show();
  import('./sound.js').then(m => { snd = m.createSound(); snd.volume(vol); }).catch(() => { box.hidden = true; });
  spk.onclick = async () => { if (!snd) return; bump(); const p = snd.toggle(); show(); await p; show(); };
  line.oninput = () => { vol = line.value / 100; try { localStorage.setItem('wv-nav-vol', vol); } catch {} snd?.volume(vol); show(); bump(); };
}
