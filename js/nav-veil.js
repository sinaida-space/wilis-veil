// The veil: the index opens on a mist of points, the wilis' veil, and the reader's scroll gathers it into the plan of
// the Salle Le Peletier. Until it has gathered, the wheel, the arrow keys and a swipe move the veil and not the page;
// a click, a tab to a link or a few quiet seconds gather the rest by itself. Then the drawing and its names come in, and
// the page scrolls as before. Once a session: a later visit to the index sees the mist only for a short dissolve. On a
// phone it gathers by itself. With reduced motion there is no veil at all.
// A 2D canvas over the figure, drawn only while the veil is moving.

const KEY = 'wv-veil';

export function createVeil({ scroller, fig, host, onDone }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; } catch (e) { /* storage unavailable */ }
  const finish = () => { host.classList.remove('veiled'); host.classList.add('gathered'); try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* storage unavailable */ } if (onDone) onDone(); };
  if (reduced) { finish(); return { done: () => true, resample() {}, poke() {} }; }

  const cv = document.createElement('canvas');
  cv.className = 'gx-veil'; cv.setAttribute('aria-hidden', 'true');
  fig.append(cv);
  const g = cv.getContext('2d');
  const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 768;
  const N = coarse ? 1400 : 2600;
  host.classList.add('veiled');

  let W = 1, H = 1, dpr = 1, raf = 0, p = 0, target = 0, gone = 0, done = false, lastInput = performance.now();
  let auto = coarse ? 2000 : seen ? 700 : 0;   // ms for a gathering that runs by itself (0: the reader's scroll leads)
  let autoFrom = 0, autoP = 0;
  let wisp = null;   // the cursor on the figure, the points part round it
  // Each point: where it floats in the mist (x, y and its own drift), where it lands on the plan, and its own delay.
  const mx = new Float32Array(N), my = new Float32Array(N), ph = new Float32Array(N), tx = new Float32Array(N), ty = new Float32Array(N), dl = new Float32Array(N);
  // The mist hangs as a cloud, thick in the middle and thinning to nothing at the figure's edges (a sum of randoms).
  const cloud = () => (Math.random() + Math.random() + Math.random()) / 3;
  for (let i = 0; i < N; i++) { mx[i] = cloud(); my[i] = cloud(); ph[i] = Math.random() * 6.283; dl[i] = Math.random() * 0.45; }

  // The landing places: points along the plan's lines as the page draws them now.
  function resample() {
    const r = fig.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const paths = [...fig.querySelectorAll('.pl-svg .pl-floor, .pl-svg .pl-top-w, .pl-svg .pl-up')];
    const segs = [];
    let total = 0;
    for (const path of paths) {
      const m = path.getScreenCTM(); if (!m) continue;
      const d = path.getAttribute('d') || '', re = /M([-\d.]+) ([-\d.]+)(?:L([-\d.]+) ([-\d.]+)|v([-\d.]+))/g;
      let k;
      while ((k = re.exec(d))) {
        const ax = +k[1], ay = +k[2], bx = k[3] !== undefined ? +k[3] : ax, by = k[3] !== undefined ? +k[4] : ay + +k[5];
        const A = [m.a * ax + m.c * ay + m.e - r.left, m.b * ax + m.d * ay + m.f - r.top], B = [m.a * bx + m.c * by + m.e - r.left, m.b * bx + m.d * by + m.f - r.top];
        const len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 0.5) continue;
        segs.push([A, B, total]); total += len;
      }
    }
    if (!segs.length) { for (let i = 0; i < N; i++) { tx[i] = W * (0.3 + Math.random() * 0.4); ty[i] = H * (0.4 + Math.random() * 0.3); } return; }
    let s = 0;
    for (let i = 0; i < N; i++) {
      const at = Math.random() * total;
      while (s > 0 && segs[s][2] > at) s--;
      while (s < segs.length - 1 && segs[s + 1][2] <= at) s++;
      const [A, B, from] = segs[s], len = Math.hypot(B[0] - A[0], B[1] - A[1]), f = Math.min(1, (at - from) / len);
      tx[i] = A[0] + (B[0] - A[0]) * f; ty[i] = A[1] + (B[1] - A[1]) * f;
    }
  }

  const ease = (t) => t * t * (3 - 2 * t);
  const LV = 8, cnt = new Int32Array(LV), bx = new Float32Array(LV * N * 3);
  function draw(now) {
    raf = 0;
    if (auto) { if (!autoFrom) { autoFrom = now; autoP = p; } p = Math.min(1, autoP + (now - autoFrom) / auto); target = p; }
    else {
      p += (target - p) * 0.12; if (Math.abs(target - p) < 0.001) p = target;
      // a reader who has stopped for a while sees the rest gather by itself
      if (now - lastInput > 6000 && p > 0 && target < 1) { auto = 2200; }
      if (now - lastInput > 9000 && p === 0) { auto = 3000; }
    }
    if (p >= 1 && !done) { done = true; finish(); }
    if (done) gone = Math.min(1, gone + 1 / 40);
    const t = now / 1000;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    for (let i = 0; i < N; i++) {
      const q = ease(Math.min(1, Math.max(0, (p - dl[i]) / 0.55)));
      // the mist: wide, slow, a little wider than the figure, every point on its own swell
      let x = (mx[i] * 1.3 - 0.15) * W + Math.sin(t * 0.21 + ph[i]) * 24 + Math.sin(t * 0.07 + my[i] * 9) * 40;
      let y = (my[i] * 1.2 - 0.1) * H + Math.cos(t * 0.17 + ph[i] * 1.3) * 18 + Math.sin(t * 0.11 + mx[i] * 7) * 14;
      x += (tx[i] - x) * q; y += (ty[i] - y) * q;
      if (wisp && q < 1) {   // the points part round the cursor while they still float
        const dx = x - wisp[0], dy = y - wisp[1], d2 = dx * dx + dy * dy;
        if (d2 < 9000) { const k = (1 - d2 / 9000) * 26 * (1 - q) / Math.sqrt(d2 + 1); x += dx * k; y += dy * k; }
      }
      // thin towards the edges of the figure so the mist has no frame, full once a point has landed
      const edge = Math.min(1, Math.max(0, Math.min(x, W - x) / 60), Math.max(0, Math.min(y, H - y) / 60));
      const a = (0.3 + 0.45 * q + 0.2 * Math.sin(t * 0.8 + ph[i]) * (1 - q)) * (q + (1 - q) * edge);
      // sorted into a few levels of brightness, so a frame sets its colour eight times, not once a point
      const b = Math.max(0, Math.min(LV - 1, (a * LV) | 0)), k = (b * N + cnt[b]++) * 3;
      bx[k] = x; bx[k + 1] = y; bx[k + 2] = 1.2 + (1 - q) * 0.6;
    }
    g.fillStyle = 'rgb(207, 204, 197)';
    for (let b = 0; b < LV; b++) {
      if (!cnt[b]) continue;
      g.globalAlpha = ((b + 0.5) / LV) * (1 - gone); g.beginPath();
      for (let j = 0; j < cnt[b]; j++) { const k = (b * N + j) * 3, z = bx[k + 2]; g.rect(bx[k] - z / 2, bx[k + 1] - z / 2, z, z); }
      g.fill(); cnt[b] = 0;
    }
    if (gone < 1) raf = requestAnimationFrame(draw);
    else { cv.remove(); detach(); }
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };

  // The reader's hand moves the veil while it is still open.
  const step = (d) => { lastInput = performance.now(); if (done) return; auto = 0; autoFrom = 0; target = Math.min(1, Math.max(0, target + d)); kick(); };
  const all = () => { if (done) return; lastInput = performance.now(); if (!auto) { auto = 600; autoFrom = 0; } kick(); };
  const wheel = (e) => {
    if (done || e.ctrlKey) return;
    e.preventDefault();
    const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * H : e.deltaY;
    step(Math.max(-0.12, Math.min(0.12, px / 900)));
  };
  const KEYS = { ArrowDown: 0.12, PageDown: 0.3, ' ': 0.3, End: 1, ArrowUp: -0.12, PageUp: -0.3, Home: -1 };
  const key = (e) => {
    if (done || e.target.closest && e.target.closest('input, textarea, select')) return;
    if (e.key in KEYS) { e.preventDefault(); step(KEYS[e.key]); } else if (e.key === 'Tab' || e.key === 'Enter') all();
  };
  let ty0 = null;
  const tstart = (e) => { ty0 = e.touches[0].clientY; };
  const tmove = (e) => { if (done || ty0 === null) return; const y = e.touches[0].clientY; e.preventDefault(); step((ty0 - y) / 500); ty0 = y; };
  const move = (e) => { const r = fig.getBoundingClientRect(); wisp = [e.clientX - r.left, e.clientY - r.top]; if (!done) kick(); };
  scroller.addEventListener('wheel', wheel, { passive: false });
  addEventListener('keydown', key);
  scroller.addEventListener('pointerdown', all);
  if (!coarse) { scroller.addEventListener('touchstart', tstart, { passive: true }); scroller.addEventListener('touchmove', tmove, { passive: false }); }
  scroller.addEventListener('pointermove', move);
  function detach() {
    scroller.removeEventListener('wheel', wheel); removeEventListener('keydown', key); scroller.removeEventListener('pointerdown', all);
    scroller.removeEventListener('touchstart', tstart); scroller.removeEventListener('touchmove', tmove); scroller.removeEventListener('pointermove', move);
  }

  resample(); kick();
  return { done: () => done, resample: () => { resample(); kick(); }, poke: all };
}
// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
