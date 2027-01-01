// What each headline does while its text stands still. One weight always: only place and light change. Every movement says what the stop says.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const tf = (e, v) => { if (e._t !== v) { e._t = v; e.style.transform = v; } }, op = (e, v) => { v = v.toFixed(2); if (e._o !== v) { e._o = v; e.style.opacity = v; } };
const LETTERS = new Set(['wake', 'pulse', 'twice', 'dot', 'fill', 'learn', 'return', 'gaze']);

export function split(plan) {
  for (let p = 0; p < plan.length; p++) {
    const s = plan[p], fx = s.el.dataset.fx;
    if (fx === 'count') {
      s.el._cnt = [...s.el.querySelectorAll('[data-n]')].map(e => ({ e, n: +e.dataset.n, r: -1 }));
    }
    if (!LETTERS.has(fx)) continue;
    const h = s.el.querySelector('h1,h2'); h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
    s.glyphs = [];
    for (let l = 0; l < s.lines.length; l++) {
      const line = s.lines[l];
      line.setAttribute('aria-hidden', 'true');
      // words stay whole when a phone breaks the line
      const brk = line.querySelector('br') ? '<br>' : '';
      line.innerHTML = line.textContent.split(' ').map(w => `<span class="w">${[...w].map(c => `<i>${c}</i>`).join('')}</span>`).join(brk + ' ');
      s.glyphs.push(...line.querySelectorAll('i'));
    }
    s.el._g = s.glyphs;
    if (fx === 'twice') s.el._tw = [...s.lines[1].querySelectorAll('i')];
    if (fx === 'return') s.el._ret = [...s.lines[2].querySelectorAll('i')];
    if (fx === 'fill') s.el._vowels = s.glyphs.filter(g => 'aeiou'.includes(g.textContent));
    if (fx === 'dot') {
      const i = s.glyphs.find(g => g.textContent === 'i');
      if (i) {
        i.textContent = 'ı';
        s.el._i = i;
        s.el._dot = document.createElement('b');
        s.el._dot.className = 'dot';
        i.style.position = 'relative';
        i.append(s.el._dot);
        s.el._x = s.el._y = 0;
      }
    }
  }
}

// Cache element positions relative to the stop outside the frame so effects
// never force layout during animation.
export function measureStop(s) {
  const el = s.el, fx = el.dataset.fx;
  if (fx === 'dot' && el._i) {
    let x = 0, y = 0, n = el._i;
    while (n && n !== el) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    el._ix = x + el._i.offsetWidth * .5;
    el._iy = y + el._i.offsetHeight * .2;
  } else if (fx === 'gaze' && el._g) {
    const g = el._g, len = g.length;
    const gx = el._gx || (el._gx = new Float32Array(len));
    const gy = el._gy || (el._gy = new Float32Array(len));
    for (let i = 0; i < len; i++) {
      let x = 0, y = 0, n = g[i];
      while (n && n !== el) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      gx[i] = x + g[i].offsetWidth * .5;
      gy[i] = y + g[i].offsetHeight * .5;
    }
  } else if (fx === 'again') {
    const l = s.lines[0];
    l._ox = l.offsetLeft;
    l._ow = l.offsetWidth;
  }
}

const reducedMotion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
// A headline must be readable the moment it stands still: most of the way is made while it arrives, the scroll finishes it.
const come = (on, p) => Math.min(1, .62 * on + 1.1 * p);
export const effects = {
  // the title comes up letter by letter on the compositor, like house lights
  wake({ el, still }) {
    const g = el._g;
    if (still || reducedMotion?.matches) {
      if (el._anims) {
        for (let i = 0; i < el._anims.length; i++) el._anims[i].cancel();
        el._anims = null;
      }
      for (let i = 0; i < g.length; i++) {
        if (g[i]._o !== undefined) { g[i]._o = undefined; g[i].style.opacity = ''; }
        if (g[i]._t !== undefined) { g[i]._t = undefined; g[i].style.transform = ''; }
      }
      el._woke = true;
      return;
    }
    if (el._woke) return;
    el._woke = true;
    const anims = [];
    el._anims = anims;
    // cubic-bezier(1/3, 0, 2/3, 1) matches smoothstep 3t^2 - 2t^3 exactly
    const opts = { duration: 700, delay: 0, easing: 'cubic-bezier(0.3333, 0, 0.6667, 1)', fill: 'backwards' };
    const frames = [{ opacity: 0.12, transform: 'translateY(0.16em)' }, { opacity: 1, transform: 'translateY(0)' }];
    for (let i = 0; i < g.length; i++) {
      if (typeof g[i].animate !== 'function') continue;
      opts.delay = 50 + i * 70;
      const a = g[i].animate(frames, opts);
      anims.push(a);
      a.onfinish = () => {
        if (el._anims !== anims) return;
        const idx = anims.indexOf(a);
        if (idx >= 0) anims.splice(idx, 1);
        if (!anims.length) el._anims = null;
      };
    }
  },
  // the curtain lifts from the word
  grow({ p, on, lines, still }) {
    const l = lines[2], k = still ? 1 : ss(0, .9, come(on, p)), v = k > .999 ? 'none' : `inset(${(34 * (1 - k)).toFixed(1)}% -10% -30% -10%)`;
    if (l._c !== v) { l._c = v; l.style.clipPath = v; }
  },
  // "first?" is told first
  first({ on, p, lines, still }) { const k = still ? 1 : on; op(lines[2], 1); op(lines[0], still ? 1 : ss(.35, 1, k) * ss(-.01, .1, p + .1 * k)); op(lines[1], still ? 1 : .4 + .6 * ss(.02, .2, p)); },
  // every letter has its own beat; they come partly together
  pulse({ p, t, el, still }) {
    const g = el._g, k = ss(.1, .8, p) * .8, b = Math.pow(.5 + .5 * Math.sin(t * 5.2), 3);
    for (let i = 0; i < g.length; i++) {
      if (still) { tf(g[i], 'none'); op(g[i], 1); continue; }
      const a = Math.pow(.5 + .5 * Math.sin(t * (4.4 + 1.6 * rnd(i)) + 6.28 * rnd(i + 9)), 3), v = mix(a, b, k);
      tf(g[i], `translateY(${(-.055 * v).toFixed(3)}em)`); op(g[i], .66 + .34 * v);
    }
  },
  // three lines dance along the columns
  sway({ p, lines, still, tall }) {
    const s = tall ? .1 : .5;
    for (let i = 0; i < lines.length; i++) tf(lines[i], still ? 'none' : `translate3d(${((.5 - .5 * Math.cos(p * 6.283 + i * 2.1)) * s * (i === 2 ? .5 : 1) * (lines[i].classList.contains(tall ? 'endp' : 'endw') ? -1 : 1)).toFixed(3)}em,0,0)`);
  },
  // one word, two dancers
  twice({ p, t, el, still }) {
    const w = el._tw, k = ss(.15, .85, p);
    for (let i = 0; i < w.length; i++) { const s = Math.sin(t * 1.3 - i * .55); tf(w[i], still ? 'none' : `translateY(${(mix((rnd(i + 3) - .5) * 1.6, s * .4, k) * .1).toFixed(3)}em) skewX(${mix(-14, 5 * s, k).toFixed(1)}deg)`); }
  },
  // the dot of the i leaves its place and goes where you look
  dot({ p, el, mouse, W, H, still, on }) {
    const d = el._dot;
    if (!d) return;
    if (still) { el._x = el._y = 0; return tf(d, 'none'); }
    if (on < .5) { el._x *= .9; el._y *= .9; return tf(d, `translate3d(${el._x.toFixed(1)}px,${el._y.toFixed(1)}px,0)`); }
    let x = 0, y = 0; const k = ss(.08, .3, p) * (1 - ss(.85, 1, p));
    if (mouse.on) { x = (mouse.px - el._ix) * k; y = (mouse.py - el._iy) * k; }
    else { x = Math.sin(p * 9) * W * .22 * k; y = H * .3 * k; }
    el._x += (x - el._x) * .09; el._y += (y - el._y) * .09; tf(d, `translate3d(${el._x.toFixed(1)}px,${el._y.toFixed(1)}px,0)`);
  },
  // letters near your light are brighter
  gaze({ p, el, mouse, VH, still }) {
    const g = el._g, n = g.length, c = p * (n + 4) - 2;
    for (let i = 0; i < n; i++) {
      if (still) { op(g[i], 1); continue; }
      const d = mouse.on ? Math.hypot(el._gx[i] - mouse.px, el._gy[i] - mouse.py) / VH * 2.4 : Math.abs(i - c) / 4;
      g[i]._s = mix(g[i]._s ?? .8, mix(1, .5, ss(.1, 1.4, d)), .12); op(g[i], g[i]._s);
    }
  },
  // day gives its light to night
  day({ p, lines, still }) { const k = ss(.25, .8, p); op(lines[0], still ? 1 : mix(1, .5, k)); op(lines[1], still ? 1 : mix(.5, 1, k)); },
  // home is a small screen
  small({ p, lines, still }) { const l = lines[2]; if (!l._to) { l._to = 1; l.style.transformOrigin = '0 14%'; } tf(l, `scale(${mix(1, .25, still ? 1 : ss(.1, .6, p)).toFixed(4)})`); },
  // everyone fills the gaps
  fill({ p, el, still }) {
    const v = el._vowels;
    for (let n = 0; n < v.length; n++) { const k = still ? 1 : ss(.05 + n * .12, .2 + n * .12, p); op(v[n], .35 + .65 * k); tf(v[n], k > .999 ? 'none' : `translateY(${(-.16 * (1 - k)).toFixed(3)}em)`); }
  },
  // four days of practice
  learn({ p, on, el, still }) {
    const day = still ? 4 : p * 5;
    let k = Math.floor(clamp(day, 0, 4));
    k = still ? 1 : Math.max(p > 0 ? .5 : 0, .5 * on) + .5 * Math.min(1, (k + ss(0, .6, day - k)) / 4);
    const g = el._g;
    for (let i = 0; i < g.length; i++) tf(g[i], k > .999 ? 'none' : `translateY(${((rnd(i + 5) - .5) * .55 * (1 - k)).toFixed(3)}em) rotate(${((rnd(i + 17) - .5) * 50 * (1 - k)).toFixed(1)}deg)`);
  },
  // it goes past, and comes back
  again({ p, lines, still, W }) {
    const l = lines[0], a = ss(.08, .32, p), b = ss(.38, .66, p);
    tf(l, still ? 'none' : `translate3d(${(b > 0 ? (1 - b) * -(l._ox + l._ow + 40) : a * (W - l._ox + 40)).toFixed(1)}px,0,0)`);
  },
  count({ on, p, el, t, still }) {
    const list = el._cnt;
    if (on < .3) el._c = 0; else if (!el._c) el._c = t;
    const base = el._c || t;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const k = still || p > .5 ? 1 : ss(i * .5, 1.1 + i * .5, t - base);
      const r = Math.round(item.n * k);
      if (item.r !== r) { item.r = r; item.e.textContent = r.toLocaleString('en-GB'); }
    }
  },
  // the question turns round
  me({ p, lines, still, tall }) { const k = still ? 1 : ss(.02, .6, p), o = still ? 1 : mix(1, .5, k); op(lines[0], o); op(lines[1], o); tf(lines[2], k > .999 ? 'none' : `translate3d(${((tall ? -.25 : -.9) * (1 - k)).toFixed(3)}em,0,0)`); },
  fog({ p, lines, still }) { const k = still ? 1 : ss(.05, .7, p), l = lines[lines.length - 1], b = ((1 - k) * .022).toFixed(3); if (l._b !== b) { l._b = b; l.style.filter = +b ? `blur(${b}em)` : 'none'; } op(l, .7 + .3 * k); },
  // what stays comes back letter by letter
  return({ p, el, still }) {
    const g = el._ret;
    for (let i = 0; i < g.length; i++) op(g[i], still ? 1 : .45 + .55 * ss(rnd(i + 2) * .4, rnd(i + 2) * .4 + .2, p + .02));
  },
};
