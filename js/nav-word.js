// The name folds into the bar. Once the index scrolls past its first lines, the large name on the page comes apart
// into points that stream, like the figures' genie, into the small mark in the top line; scrolling back to the top
// pours them out again. Each fold runs on its own clock to the end, so the name is never left half way as a cloud
// of points wherever the reader's hand stops. A 2D canvas over the index, drawn only while the name is moving.

export function foldWord({ scroller, word, mark, at = 24, ms = 900 }) {
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  cv.className = 'gx-fold'; cv.setAttribute('aria-hidden', 'true');
  scroller.append(cv);
  const g = cv.getContext('2d');
  if (!g) { cv.remove(); return { rebuild() {} }; }
  const N = matchMedia('(pointer: coarse)').matches ? 700 : 1400;
  let pts = null, dpr = 1, raf = 0, p = 0, t0 = 0;

  // Ink of a text box as offsets from its top left: the text drawn as the page shows it (upright, or turned to run
  // upward), fitted to the box, then sampled.
  function ink(node, n) {
    const r = node.getBoundingClientRect(), cs = getComputedStyle(node);
    const up = cs.writingMode.startsWith('vertical');
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    if (!x) return new Float32Array(n * 2);
    const text = node.textContent.replace(/\s+/g, ' ').trim();
    x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing;
    const m = x.measureText(text), tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, th = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    x.fillStyle = '#fff';
    if (up) {   // runs from the foot of the box to its head
      const s = Math.min(h / tw, w / th);
      x.translate(w / 2, h); x.rotate(-Math.PI / 2); x.scale(s, s);
      x.fillText(text, m.actualBoundingBoxLeft + (h / s - tw) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    } else {
      const s = Math.min(w / tw, h / th);
      x.scale(s, s); x.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent + (h / s - th) / 2);
    }
    const d = x.getImageData(0, 0, w, h).data, on = [];
    for (let i = 0; i < w * h; i += 2) if (d[i * 4 + 3] > 128) on.push(i);
    const out = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) { const i = on[(Math.random() * on.length) | 0] || 0; out[k * 2] = (i % w) + Math.random(); out[k * 2 + 1] = ((i / w) | 0) + Math.random(); }
    return out;
  }
  function build() {
    if (!word.offsetParent && getComputedStyle(word).display === 'none') return;
    const a = ink(word, N), b = ink(mark, N), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) seed[i] = Math.random();
    pts = { a, b, seed };
  }
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  }
  const ease = (t) => t * t * (3 - 2 * t);

  function draw() {
    raf = 0;
    // the fold heads for the bar once the page has moved, and back out at the very top; it eases there on its clock
    const goal = scroller.scrollTop > at ? 1 : 0;
    const now = performance.now(), dt = t0 ? Math.min(64, now - t0) : 16; t0 = now;
    if (reduced()) p = goal;
    else if (p !== goal) { p += Math.sign(goal - p) * dt / ms; p = Math.min(1, Math.max(0, p)); if (Math.abs(goal - p) < 0.002) p = goal; }
    if (p !== goal) raf = requestAnimationFrame(draw); else t0 = 0;
    scroller.style.setProperty('--fold', p.toFixed(3));
    scroller.classList.toggle('folding', p > 0 && p < 1 && !reduced());
    scroller.classList.toggle('folded', p >= 1);
    // Cross-fades at both ends, so nothing blinks: the large name hands over to its points in the first steps of the
    // fold, and the points hand over to the mark in the last, once every one of them has arrived.
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const inP = sm(0, 0.08, p), outP = 1 - sm(0.9, 1, p);
    word.style.opacity = reduced() ? '' : String(1 - inP);
    mark.style.opacity = reduced() ? '' : String(sm(0.9, 1, p));
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    if (p <= 0 || p >= 1 || reduced() || !pts) return;
    // where both ends stand now: the name scrolls with the page, the mark stays in the bar
    const ra = word.getBoundingClientRect(), rb = mark.getBoundingClientRect();
    const sx = rb.width / Math.max(1, Math.round(rb.width)), sy = rb.height / Math.max(1, Math.round(rb.height));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#cfccc5';
    const { a, b, seed } = pts;
    for (let i = 0; i < N; i++) {
      const z = seed[i];
      // each point leaves at its own moment; the last of them arrive as the fold ends
      const e = ease(Math.min(1, Math.max(0, (p - z * 0.45) / 0.45)));   // all of them in by nine tenths of the way
      const x0 = ra.left + a[i * 2], y0 = ra.top + a[i * 2 + 1], x1 = rb.left + b[i * 2] * sx, y1 = rb.top + b[i * 2 + 1] * sy;
      // the genie: the stream narrows toward the mark along a soft curve and turns a little round its own axis
      const cx = x1 + (x0 - x1) * 0.15, cy = y0 + (y1 - y0) * 0.75;
      let x = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * cx + e * e * x1;
      let y = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * cy + e * e * y1;
      const r = 14 * Math.sin(Math.PI * e), t = z * 40 + e * 5;
      x += Math.cos(t) * r; y += Math.sin(t) * r * 0.5;
      const s = 2.2 - 1.2 * e;   // a point of the large name is larger than a point of the small mark
      g.globalAlpha = (0.85 - 0.25 * Math.sin(Math.PI * e)) * inP * outP;
      g.fillRect(x - s / 2, y - s / 2, s, s);
    }
    g.globalAlpha = 1;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  scroller.addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { size(); build(); kick(); });
  size();
  // the name is set in a web font: sample it once that font is in
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { build(); kick(); });
  return { rebuild: () => { build(); kick(); } };
}
// Je suis le spectre d'une rose que tu portais hier au bal.
