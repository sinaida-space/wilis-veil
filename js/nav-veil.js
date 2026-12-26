// The veil: the index opens on a mist of points, the wilis' veil, which gathers by itself into the plan of the Salle
// Le Peletier; then the drawing and its names come in. The page never waits for the reader and never takes the scroll.
// Once a session: a later visit sees only a short dissolve. With reduced motion there is no veil at all.
// A 2D canvas over the figure, drawn only while the veil is moving.

import { planStrokes } from './nav-plan.js';

const KEY = 'wv-veil';

export function createVeil({ fig, host, onDone }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; } catch (e) { /* storage unavailable */ }
  const finish = () => {
    planStrokes.delete(fig);
    host.classList.remove('veiled'); host.classList.add('gathered');
    try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* storage unavailable */ }
    if (onDone) onDone();
  };
  if (reduced) { finish(); return { done: () => true, resample() {} }; }

  const cv = document.createElement('canvas');
  cv.className = 'gx-veil'; cv.setAttribute('aria-hidden', 'true');
  fig.append(cv);
  const g = cv.getContext('2d');
  if (!g) { cv.remove(); finish(); return { done: () => true, resample() {} }; }
  const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 768;
  const N = coarse ? 1400 : 2600;
  host.classList.add('veiled');

  let W = 1, H = 1, dpr = 1, raf = 0, p = 0, gone = 0, done = false, from = 0;
  const DUR = seen ? 600 : 1800;   // ms for the gathering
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
    // The three paths share one SVG transform. Preserve their paint order and the
    // half-pixel cutoff as the plan scales, without reading the path strings back.
    const strokes = planStrokes.get(fig), m = strokes?.group.getScreenCTM();
    const paths = m ? strokes.paths : [];
    const size = paths.reduce((sum, path) => sum + path.length / 4, 0);
    // Each entry holds distance from the start, length, origin and displacement.
    const stride = 6, segments = new Float64Array(size * stride);
    let count = 0, total = 0;
    for (const path of paths) {
      for (let i = 0; i < path.length; i += 4) {
        const ax = path[i], ay = path[i + 1], bx = path[i + 2], by = path[i + 3];
        const x = m.a * ax + m.c * ay + m.e - r.left, y = m.b * ax + m.d * ay + m.f - r.top;
        const dx = m.a * bx + m.c * by + m.e - r.left - x, dy = m.b * bx + m.d * by + m.f - r.top - y;
        const len = Math.hypot(dx, dy);
        if (len < 0.5) continue;
        const k = count++ * stride;
        segments[k] = total; segments[k + 1] = len;
        segments[k + 2] = x; segments[k + 3] = y;
        segments[k + 4] = dx; segments[k + 5] = dy;
        total += len;
      }
    }
    if (!count) { for (let i = 0; i < N; i++) { tx[i] = W * (0.3 + Math.random() * 0.4); ty[i] = H * (0.4 + Math.random() * 0.3); } return; }
    // Independent random distances jump all over the plan. Binary search the
    // cumulative lengths instead of walking back from the previous point.
    for (let i = 0; i < N; i++) {
      const at = Math.random() * total;
      let lo = 0, hi = count;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (segments[mid * stride] <= at) lo = mid;
        else hi = mid;
      }
      const k = lo * stride, f = Math.min(1, (at - segments[k]) / segments[k + 1]);
      tx[i] = segments[k + 2] + segments[k + 4] * f;
      ty[i] = segments[k + 3] + segments[k + 5] * f;
    }
  }

  const ease = (t) => t * t * (3 - 2 * t);
  const LV = 8, cnt = new Int32Array(LV), bx = new Float32Array(LV * N * 3);
  function draw(now) {
    raf = 0;
    if (!from) from = now;
    p = Math.min(1, (now - from) / DUR);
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
    else cv.remove();
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };

  resample(); kick();
  // the names never wait on the animation: if frames stall (a hidden tab), the page comes in anyway
  setTimeout(() => { if (!done) { done = true; finish(); } }, DUR + 1500);
  return { done: () => done, resample: () => { resample(); kick(); } };
}
// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
