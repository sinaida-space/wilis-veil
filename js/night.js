// Night bands: a stage that stays while the page scrolls. Either Myrtha's veil of threads or the will-o'-the-wisps that light
// an engraving. The markup holds the words; without WebGL, scripts or motion they read as plain text, one after another.
// <section class="nb" data-night="wisps|act2|dawn|veil|signal|closing"> .nb-stage > canvas, .nb-cue > h2 + p
import { clamp } from './math.js';
import { glide } from './glide.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ease = (t) => t * t * (3 - 2 * t), ramp = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1)), mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const CROSS = { src: 'assets/acts/act-cross-1845.webp', depth: 'assets/acts/act-cross-1845-depth-hq.webp', tone: [.26, .66, 1.68, 1.19] };
const GRISI = { src: 'archive/clean/1845-grisi-dans-giselle-grave-nypl-b12158838.webp', depth: 'assets/depth/grave-depth-hq.webp', crop: [.126, .125, .717, .702], tone: [.10, .72, 1.35, 2.3] };

// Lines on the grid: [from letter, to letter, column, baseline, columns, height in fields]. wide: 12 by 8 fields. tall: 4 by 8.
const LINES = {
  act2: [
    { fade: 'end', wide: [[0, 8, 6, 5, 6]], tall: [[0, 3, 0, 4.75, 4], [3, 8, 0, 6.5, 4]] },
    { fade: 'start', wide: [[0, 9, 0, 3, 6]], tall: [[0, 3, 0, 4.75, 4], [4, 9, 0, 6.5, 4]] }],
  dawn: [
    { fade: 'ends', wide: [[0, 7, 0, 4, 5]], tall: [[0, 7, 0, 6, 4]] },
    { fade: 'end', wide: [[0, 4, 5, 6, 7, 2]], tall: [[0, 4, 0, 6, 4]] }],
  veil: [
    { fade: 'end', wide: [[0, 7, 0, 5, 10, 1.6], [8, 17, 3, 7, 9, 1]], tall: [[0, 7, 0, 5, 4], [8, 17, 0, 6.5, 4]] },
    { fade: 'start', wide: [[0, 3, 0, 5, 3], [4, 10, 3, 6, 8, 2]], tall: [[0, 3, 0, 5, 4], [4, 10, 0, 7, 4]] },
    { fade: 'early', wide: [[0, 3, 1, 4, 3], [4, 9, 4, 6, 8, 2]], tall: [[0, 3, 0, 5, 4], [4, 9, 0, 7, 4]] },
    { fade: 'ends', wide: [[0, 3, 0, 3, 4], [4, 8, 1, 6, 7, 2]], tall: [[0, 3, 0, 5, 4], [4, 8, 0, 7, 4]] }],
  signal: [
    { fade: 'end', wide: [[0, 6, 1, 5, 10, 2]], tall: [[0, 6, 0, 6, 4]] },
    { fade: 'start', wide: [[0, 3, 0, 5, 3], [4, 10, 3, 6, 8, 2]], tall: [[0, 3, 0, 5, 4], [4, 10, 0, 7, 4]] }],
};
// The poses of the veil at the start and the end of each band (js/veil.js: 0 closed, 1 open, 2 taut, 3 wrapped).
const POSES = { veil: [0, 3], signal: [0, 1], closing: [1, 0] };

// v: the eye. [x, y, zoom, depth, sideways]. Depth .1 is a flat print seen from afar, 1 is an eye among its trees.
const g = (...a) => a, CUES = [
  { at: 0, g: [g(-1.32, .27, .87, .13, 1), g(-1.06, .49, .79, .18, .6), g(-.71, .12, .76, .22, .28), g(-1.47, -.28, .92, .16, .18)], v: [-.80, .04, 1.18, .1, 0], s: 1 },
  { at: .17, g: [g(-1.42, .28, .80, .15, 1), g(-1.15, -.1, .82, .22, .9), g(-.75, -.45, .75, .3, .5), g(-.2, -.3, .4, .3, .3)], v: [-.55, 0, 1.75, .75, -.5], s: 1 },
  { at: .24, g: [g(-1.0, .05, .66, .24, 1), g(-.6, 0, .6, .26, .9), g(-.3, -.4, .65, .26, .8), g(-.1, .1, .35, .32, .6)], v: [-.2, -.08, 2.15, 1.05, -.9], s: 1 },
  { at: .34, g: [g(-.5, -.15, .42, .3, .8), g(.05, .1, .30, .25, .9), g(.25, -.35, .55, .2, 1), g(.02, .45, .25, .3, .7)], v: [.24, -.1, 1.5, .6, .5], s: 1 },
  { at: .47, g: [g(.28, -.12, .60, .16, 1), g(.55, -.42, .95, .24, .9), g(1.05, .35, .9, .3, .9), g(.15, .6, .3, .3, .8)], v: [.42, -.1, 1.2, .15, .1], s: 1 },
  { at: .56, g: [g(.1, .1, .05, .06, 1), g(.1, .1, .05, .06, 1), g(.1, .1, .05, .08, 1), g(.1, .1, .05, .08, 1)], v: [.3, 0, 1.9, .8, 0], s: 0 },
  // First the cross, then the hem and the hand, then the face; last a light behind her.
  { at: .561, g: [g(-.45, -.95, .7, .06, 1), g(-.4, -.95, .7, .06, 1), g(-.3, -.95, .7, .08, 1), g(-.4, -.95, .7, .08, 1)], v: [-.50, -.5, 2.3, 1, .7], s: 0 },
  { at: .65, g: [g(-.36, -.42, .85, .12, 1), g(-.62, -.72, .8, .14, .8), g(.45, -.55, .8, .16, .5), g(-.1, -.8, .7, .2, .4)], v: [-.56, -.3, 1.5, .6, .4], s: 1 },
  { at: .75, g: [g(-.5, -.4, .85, .12, .7), g(.28, -.12, .92, .13, 1), g(.42, .12, .85, .16, .9), g(.5, -.5, .8, .16, .5)], v: [-.60, 0, 1.12, .15, 0], s: 1 },
  { at: .84, g: [g(-.42, .62, .9, .12, 1), g(.22, .25, .95, .14, .8), g(.3, .45, .2, .2, 1), g(-.5, -.2, .3, .2, .6)], v: [-.34, .22, 1.7, .22, -.1], s: 1 },
  { at: .93, g: [g(-.45, -.45, .8, .2, .7), g(.1, .3, .15, .2, .5), g(.45, -.7, .8, .2, .6), g(-.1, -.65, .5, .25, .7)], v: [-.6, 0, 1.08, .2, .2], s: 1 },
  { at: 1, g: [g(-.45, -1.2, .8, .2, .06), g(.2, -1.2, .8, .2, .04), g(.45, -1.2, .8, .2, .04), g(-.38, -.42, .82, .05, .16)], v: [-.6, 0, 1.04, .1, 0], s: 1 }];
const BIRTH = [g(-1.49, .08, .91, .085, 1), g(-1.31, .53, .78, .12, .32), g(-.89, .16, .8, .2, .12), g(-1.57, -.3, .91, .1, .06)];
// Which part of the long phrase a band plays, its print, and when each of its words stands (in band time, 0 to 1).
const WISPS = {
  act2: { span: [0, .545], print: 0, words: [[-1, .24], [.6, .93]] },
  dawn: { span: [.60, 1], print: 1, words: [[-1, .42], [.8, 2]] },
};

// One curve through all cues, so the eye passes each of them without stopping.
function through(cues, s, get) {
  let i = 0; while (i < cues.length - 2 && cues[i + 1].at <= s) i++;
  const p = (k) => cues[clamp(k, 0, cues.length - 1)], a = p(i), b = p(i + 1), h = b.at - a.at, t = clamp((s - a.at) / h, 0, 1), t2 = t * t, t3 = t2 * t;
  const slope = (k, n) => (k <= 0 || k >= cues.length - 1 ? 0 : (get(p(k + 1))[n] - get(p(k - 1))[n]) / (p(k + 1).at - p(k - 1).at) * h);
  return get(a).map((x, n) => (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * slope(i, n) + (3 * t2 - 2 * t3) * get(b)[n] + (t3 - t2) * slope(i + 1, n));
}

function wisps(kind, lit, flock, cues, box) {
  const { span, print, words } = WISPS[kind]; let s = null, seeded = false, time = 0, born = 0; const cam = [0, 0], trail = glide(3.4), track = CUES.filter((c) => (print ? c.at > .56 : c.at <= .56));
  return (now, dt, p, hand) => {
    const to = span[0] + (span[1] - span[0]) * p, prior = s ??= to;
    if (!calm.matches) time += dt; s = trail(to, dt, calm.matches);
    born ||= now;
    const opening = 1 - ramp(.14, .32, s);
    // A light rises from the foot of the cross. Its path meets the first scroll cue.
    const birth = calm.matches || print ? 0 : (1 - ramp(0, 4000, now - born)) * (1 - ramp(0, .13, s));
    const goal = BIRTH.map((q, k) => { const [x, y, z, r, on] = mix(through(track, s, (c) => c.g[k]), q, birth); return { x, y, z, r: Math.max(.03, r), on: clamp(on, 0, 1) }; });
    const v = through(track, s, (c) => c.v), aspect = box.w / box.h, port = aspect < 1, lift = port ? (print ? .3 : .4) : 0;
    const zoom = v[2] * (port ? (print ? .54 : .62) + .09 * opening : Math.max(1, aspect / 1.7)) * (1 + .055 * birth);
    const follow = goal.reduce((n, q) => n + q.x * q.on ** 3, 0) / goal.reduce((n, q) => n + q.on ** 3, .001);
    // The cross stays in the picture on tall, narrow phones too.
    const anchor = -1.70 + (port ? .57 : .69) * aspect / zoom, seek = ramp(.31, .43, s), base = port ? (print ? 0 : follow + (.72 - follow) * seek) : v[0];
    const cx = base + opening * (Math.min(port ? -1.35 : v[0], anchor) - base);
    cam[0] += (hand.nx * hand.on - cam[0]) * (1 - Math.exp(-dt / .8)); cam[1] += (hand.ny * hand.on - cam[1]) * (1 - Math.exp(-dt / .8));
    const figure = print ? .89 * ramp(.62, .72, s) * (1 - ramp(.87, .97, s)) : -.83 * ramp(.28, .4, s);
    const view = { deep: clamp(v[3], .1, 1.2), x: cx, y: v[1] + (port ? .23 * opening : 0) + .055 * birth, zoom, print: 0, show: clamp(through(track, s, (c) => [c.s])[0], 0, 1), power: .55 + .16 * opening, lift, cx: cam[0] + v[4] * 12, cy: cam[1], opening, figure, pointer: [.5 + .5 * hand.nx, .5 + .5 * hand.ny, hand.on] };
    if (!seeded) { flock.seed(goal); seeded = true; }
    const pull = { x: hand.nx * aspect / zoom + view.x, y: (hand.ny - lift) / zoom + view.y, on: hand.on }, n = calm.matches ? 90 : Math.max(1, Math.ceil(dt * 60));
    for (let k = 0; k < n; k++) flock.step(calm.matches ? 1 / 60 : dt / n, goal, pull, 1 + 1.6 * birth, calm.matches ? 0 : Math.tanh((s - prior) * 6 / dt));
    lit.frame(time || .001, dt, view);
    const at = (s - span[0]) / (span[1] - span[0]); show(cues, words.findIndex(([q, w]) => at >= q && at < w), dt);
  };
}
// One word at a time: the last one is gone before the next one comes.
function show(cues, active, dt) {
  const busy = cues.findIndex((c) => c.level > 0);
  cues.forEach((c, k) => {
    const old = c.level; c.level = calm.matches ? Number(k === active) : clamp(old + (k === active && (busy < 0 || busy === k) ? 1 : -1) * dt / .3, 0, 1);
    c.ink = ease(c.level); if (c.level !== old) { c.el.style.opacity = c.ink; c.el.style.visibility = c.level ? 'visible' : 'hidden'; }
  });
}

export function band(el) {
  const kind = el.dataset.night, stage = el.querySelector('.nb-stage'), hand = { nx: 0, ny: 0, on: 0, want: 0 }, box = { w: 1, h: 1 };
  const cues = [...el.querySelectorAll('.nb-cue')].map((c, i) => ({ el: c, text: c.querySelector('h1, h2').textContent.replace(/\s+/g, ' ').trim(), level: Number(!i), ink: Number(!i), ...LINES[kind][i] }));
  let cv = stage.querySelector('canvas'), play = null, thing = null, raf = 0, last = 0, making = false, near = false;
  // Reduced motion: the picture stands still and the words follow under it as text.
  const progress = () => { if (calm.matches) return kind === 'dawn' ? .6 : kind === 'closing' ? .5 : kind in POSES ? .4 : 0; const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - stage.clientHeight), 0, 1); };
  async function make() {
    if (thing || making || el.hidden) return; making = true;
    try {
      const words = calm.matches || !cues.length ? null : (await import('./night-letters.js')).lettering, print = words && ((gl, program) => words(gl, program, stage, cues));
      if (kind in POSES) {
        const { createVeil } = await import('./veil.js'), [from, to] = POSES[kind], v = createVeil(cv, { calm: calm.matches, words: print, start: from + (to - from) * progress() });
        if (v) { thing = v; play = (now, dt, p) => { v.to(from + (to - from) * p); v.touch(hand.nx, hand.ny, hand.want); v.frame(now); show(cues, Math.min(cues.length - 1, Math.round(p * (cues.length - 1))), dt); }; }
      } else {
        const [{ createLit }, { createFlock }] = await Promise.all([import('./night-lit.js'), import('./night-flock.js')]), flock = createFlock(Math.min(innerWidth, innerHeight) < 600 ? 48 : 96);
        const l = await createLit(cv, [WISPS[kind].print ? GRISI : CROSS], flock, { words: print });
        if (l) { thing = l; play = wisps(kind, l, flock, cues, box); }
      }
    } catch { /* the words stay as text */ }
    making = false;
    el.classList.toggle('nb-on', !!thing && !calm.matches); el.classList.toggle('nb-still', !!thing && calm.matches); el.classList.toggle('nb-plain', !thing);
    if (!near) free(); else wake();
  }
  // A phone keeps few contexts, so a band that is far away gives its own back.
  function free() {
    if (!thing) return; cancelAnimationFrame(raf); raf = 0; last = 0; thing.free(); thing = play = null; stage.classList.remove('nb-lit');
    const next = cv.cloneNode(); cv.replaceWith(next); cv = next; cues.forEach((c, i) => { c.level = c.ink = Number(!i); c.el.style.opacity = c.el.style.visibility = ''; });
  }
  function frame(now) {
    raf = 0; if (!play || el.hidden) return; const r = stage.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) { last = 0; return; }
    const dt = clamp(last ? (now - last) / 1000 : 1 / 60, .001, .05); last = now; box.w = stage.clientWidth; box.h = stage.clientHeight;
    hand.on += (hand.want - hand.on) * (1 - Math.exp(-dt / .25)); if (!document.hidden) play(now, dt, progress(), hand);
    if (!calm.matches) wake();
  }
  function wake() { if (play && !raf) raf = requestAnimationFrame(frame); }
  const point = (e) => { const r = stage.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom) { hand.want = 0; return; } hand.nx = (e.clientX - r.left) / r.width * 2 - 1; hand.ny = 1 - (e.clientY - r.top) / r.height * 2; hand.want = 1; };
  const lift = (e) => { if (e.pointerType !== 'mouse') hand.want = 0; };
  if (!calm.matches) {
    for (const n of ['pointermove', 'pointerdown']) el.addEventListener(n, point, { passive: true });
    el.addEventListener('touchmove', (e) => point(e.touches[0]), { passive: true }); el.addEventListener('pointerleave', () => { hand.want = 0; });
    for (const n of ['pointerup', 'touchend']) addEventListener(n, lift, { passive: true });
  }
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); document.addEventListener('visibilitychange', wake);
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) make(); else free(); }, { rootMargin: '120% 0px' }).observe(el);
  el.querySelector('.nb-skip')?.addEventListener('click', () => { const to = el.nextElementSibling; to?.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); });
}
document.querySelectorAll('.nb').forEach(band);
