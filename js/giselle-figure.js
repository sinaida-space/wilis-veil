// The Giselles: a figure in points under the intro, drawn from a picture and its depth map (assets/giselles/). It breathes,
// barely, with a faint glow. Once the reader has scrolled 15% of its height, a wind carries the points off to the right
// and up for two seconds while they fade, and the figure does not come back until the page is loaded again.
// Canvas 2D: points are drawn in batches of one colour and one alpha (a counting sort per frame, no allocation), the glow
// is a pre-rendered soft sprite added with 'lighter'. Reduced motion: a still figure that fades on the same trigger.
const box = document.querySelector('.gz-fig');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const light = (() => { try { return localStorage.getItem('wv-graphics') === 'light'; } catch (e) { return false; } })();
const small = matchMedia('(max-width: 700px)').matches;

const BREATH = 7.2;     // seconds per breath
const GUST = 2;         // seconds the wind takes to carry everything away
const LEVELS = 16;      // alpha steps for batching
const COLOURS = 8;      // colour steps from silver to warm white

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (v) => v * v * (3 - 2 * v);
const load = (src) => { const im = new Image(); im.src = src; return im.decode().then(() => im); };

// Value noise on a lattice, for the curl of the wind (seeded, so every visit blows the same way).
const perm = new Uint8Array(512);
{ let s = 1337; const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const X = xi & 255, Y = yi & 255;
  const a = perm[perm[X] + Y] / 255, b = perm[perm[X + 1] + Y] / 255, c = perm[perm[X] + Y + 1] / 255, d = perm[perm[X + 1] + Y + 1] / 255;
  const u = smooth(xf), v = smooth(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

if (box) init().catch(() => {});

async function init() {
  const [colour, depth] = await Promise.all([load('assets/giselles/giselle-colour.webp'), load('assets/giselles/giselle-depth.webp')]);
  // Loaded already past the trigger (a reload further down the page): the figure is simply not shown.
  if (scrollY >= 0.15 * box.offsetHeight) return;

  // Read the picture and its depth at the picture's size.
  const iw = colour.naturalWidth, ih = colour.naturalHeight;
  const rd = document.createElement('canvas'); rd.width = iw; rd.height = ih;
  const rx = rd.getContext('2d', { willReadFrequently: true });
  rx.drawImage(colour, 0, 0); const px = rx.getImageData(0, 0, iw, ih).data;
  rx.clearRect(0, 0, iw, ih); rx.drawImage(depth, 0, 0, iw, ih); const dz = rx.getImageData(0, 0, iw, ih).data;

  // Points fall where the picture is light: the dark ground gives none, the veil and the lilies give the most.
  const cum = new Float32Array(iw * ih); let total = 0;
  for (let i = 0, k = 0; i < cum.length; i++, k += 4) {
    const l = (0.25 * px[k] + 0.45 * px[k + 1] + 0.3 * px[k + 2]) / 255;
    total += Math.pow(Math.max(0, l - 0.1), 1.25); cum[i] = total;
  }
  const N = small || light ? 3600 : 8500;
  const U = new Float32Array(N), V = new Float32Array(N), Z = new Float32Array(N), A0 = new Float32Array(N), S0 = new Float32Array(N);
  const C = new Uint8Array(N), R1 = new Float32Array(N), R2 = new Float32Array(N), D = new Float32Array(N);
  const OX = new Float32Array(N), OY = new Float32Array(N), X = new Float32Array(N), Y = new Float32Array(N), SZ = new Float32Array(N);
  const KEY = new Uint8Array(N), ORDER = new Uint16Array(N), FADE = new Float32Array(N);
  const count = new Uint16Array(COLOURS * LEVELS), start = new Uint16Array(COLOURS * LEVELS);
  for (let n = 0; n < N; n++) {
    const r = Math.random() * total; let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; }
    const x = lo % iw, y = (lo / iw) | 0, k = lo * 4;
    const l = clamp(((0.25 * px[k] + 0.45 * px[k + 1] + 0.3 * px[k + 2]) / 255 - 0.1) / 0.75);
    const white = clamp(((px[k] + px[k + 1]) / 2 / Math.max(px[k + 2], 1) - 0.45) / 0.5);
    U[n] = (x + Math.random()) / iw; V[n] = (y + Math.random()) / ih;
    Z[n] = dz[k] / 255;                                   // 0 far .. 1 near
    A0[n] = 0.38 + 0.6 * l;
    S0[n] = 0.8 + 1.2 * Math.pow(l, 1.2);
    C[n] = Math.round(clamp(white * 0.45 + l * 0.45 - 0.08) * (COLOURS - 1));
    R1[n] = Math.random(); R2[n] = Math.random();
  }
  // The brightest few carry the glow.
  const glowN = Math.min(small || light ? 160 : 420, N);
  const GLOW = new Uint16Array(glowN);
  { const idx = [...Array(N).keys()].sort((a, b) => A0[b] - A0[a]); for (let i = 0; i < glowN; i++) GLOW[i] = idx[i * Math.floor(N * 0.12 / glowN) || i]; }

  // The cool palette of the picture, from silver to warm white.
  const FILL = [];
  for (let c = 0; c < COLOURS; c++) { const t = c / (COLOURS - 1); FILL.push(`rgb(${Math.round(132 + 116 * t)},${Math.round(150 + 97 * t)},${Math.round(182 + 60 * t)})`); }
  const sprite = document.createElement('canvas'); sprite.width = sprite.height = 64;
  { const g = sprite.getContext('2d');
    if (g) {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(214,228,255,1)'); gr.addColorStop(0.35, 'rgba(150,180,245,0.35)'); gr.addColorStop(1, 'rgba(120,150,235,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    } }

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  box.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return; }
  let W = 0, H = 0, dpr = 1, scale = 1;
  let visible = true, done = false, fired = false, raf = 0, last = 0, clock = 0, gust = -1, shownAt = 0;

  function size() {
    const r = box.getBoundingClientRect();
    W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(W * dpr)); canvas.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = clamp(Math.sqrt(W / 1000), 0.7, 1.25);
  }

  // One frame: where every point is, then the points in batches, then the glow.
  function draw(dt) {
    const breath = reduce ? 0 : Math.sin((clock / BREATH) * Math.PI * 2);
    const pulse = 0.5 + 0.5 * Math.sin((clock / BREATH) * Math.PI * 2 - 0.8);
    const wind = gust >= 0, g = gust, f = 2.6 / W;
    count.fill(0);
    for (let n = 0; n < N; n++) {
      const x0 = U[n] * W, y0 = V[n] * H, z = Z[n];
      // Breath: the near parts swell outward by up to about a pixel and rise a little.
      const b = breath * (0.35 + 0.65 * z);
      let x = x0 + (U[n] - 0.5) * 1.6 * b, y = y0 + (V[n] - 0.5) * 1.0 * b - 0.4 * z * breath;
      let a = A0[n] * (0.93 + 0.07 * pulse), s = S0[n] * scale, p = 0;
      if (wind) {
        p = clamp((g - D[n]) / (GUST - D[n]));
        if (p > 0) {
          // Carried right and a little up, faster for the near points, turned by the curl of a slow noise field.
          const ramp = smooth(clamp(p * 1.6)), sp = W * (0.28 + 0.42 * R2[n]) * (0.6 + 0.8 * z);
          const nx = (x0 + OX[n]) * f + g * 0.5, ny = (y0 + OY[n]) * f, e = 0.05;
          const cx = (noise(nx, ny + e) - noise(nx, ny - e)) / (2 * e), cy = -(noise(nx + e, ny) - noise(nx - e, ny)) / (2 * e);
          const tw = W * 0.16 * (0.5 + R1[n]);
          OX[n] += ramp * (sp + cx * tw) * dt;
          OY[n] += ramp * (-0.3 * sp + cy * tw - W * 0.04) * dt;
          x += OX[n]; y += OY[n];
          a *= 1 - smooth(clamp((p - 0.08) / 0.92));
          s *= 1 + 0.7 * p;
        }
      }
      X[n] = x; Y[n] = y; SZ[n] = s; FADE[n] = wind ? 1 - smooth(clamp((p - 0.08) / 0.92)) : 1;
      const k = C[n] * LEVELS + Math.min(LEVELS - 1, Math.round(a * (LEVELS - 1)));
      KEY[n] = k; count[k]++;
    }
    for (let k = 0, acc = 0; k < count.length; k++) { start[k] = acc; acc += count[k]; }
    for (let n = 0; n < N; n++) ORDER[start[KEY[n]]++] = n;

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    for (let k = 0, i = 0; k < count.length; k++) {
      const m = count[k]; if (!m) continue;
      const level = k % LEVELS;
      if (!level) { i += m; continue; }
      ctx.fillStyle = FILL[(k / LEVELS) | 0]; ctx.globalAlpha = level / (LEVELS - 1);
      for (const e = i + m; i < e; i++) { const n = ORDER[i], h = SZ[n] * 0.5; ctx.fillRect(X[n] - h, Y[n] - h, SZ[n], SZ[n]); }
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < glowN; i++) {
      const n = GLOW[i], fa = FADE[n]; if (fa < 0.01) continue;
      const r = (6 + 9 * Z[n]) * scale * (1 + 0.5 * (1 - fa));
      ctx.globalAlpha = (0.045 + 0.03 * pulse) * fa;
      ctx.drawImage(sprite, X[n] - r, Y[n] - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  function finish() {
    done = true; cancelAnimationFrame(raf); raf = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    removeEventListener('scroll', check); io.disconnect(); ro.disconnect();
    document.removeEventListener('visibilitychange', run);
  }
  function tick(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
    clock += dt;
    if (gust >= 0) gust += dt;
    if (gust >= GUST) { finish(); return; }
    draw(dt);
    run();
  }
  function run() {
    if (done || reduce) return;
    if (visible && !document.hidden) { if (!raf) raf = requestAnimationFrame(tick); }
    else { cancelAnimationFrame(raf); raf = 0; last = 0; }
  }
  function fire() {
    fired = true;
    // A scroll restored by the browser straight after load counts as loading past the trigger: no gust, just gone.
    if (performance.now() - shownAt < 300) { finish(); return; }
    if (reduce) {
      canvas.style.transition = 'opacity 600ms ease'; canvas.style.opacity = '0';
      setTimeout(finish, 650); return;
    }
    for (let n = 0; n < N; n++) D[n] = 0.42 * U[n] + 0.12 * R1[n];   // the wind reaches the left side first
    gust = 0; run();
  }
  function check() { if (!fired && !done && scrollY >= 0.15 * box.offsetHeight) fire(); }

  const io = new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; run(); }, { rootMargin: '80px' });
  const ro = new ResizeObserver(() => { if (done) return; size(); if (reduce || !raf) draw(0); });
  size(); draw(0); shownAt = performance.now();
  io.observe(box); ro.observe(box);
  addEventListener('scroll', check, { passive: true });
  document.addEventListener('visibilitychange', run);
  check(); run();
}

// Open any closed ancestor <details> when a hash or in-page link targets an id inside it.
function openForHash(hash) {
  if (!hash || hash.length < 2) return;
  let id;
  try { id = decodeURIComponent(hash.slice(1)); } catch (e) { return; }
  const target = document.getElementById(id);
  if (!target) return;
  let opened = false;
  for (let el = target; el; el = el.parentElement) {
    if (el.tagName === 'DETAILS' && !el.open) { el.open = true; opened = true; }
  }
  if (opened) requestAnimationFrame(() => target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }));
}
addEventListener('hashchange', () => openForHash(location.hash));
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  openForHash(a.getAttribute('href'));
});
if (location.hash) openForHash(location.hash);

// Gentle Pair emphasis shift across the two Carlotta Grisi plates while the name holds steady.
const g41 = document.getElementById('grisi-1841'), g42 = document.getElementById('grisi-1842');
if (g41 && g42 && !reduce) {
  const wide = matchMedia('(min-width: 781px)');
  let rafPair = 0;
  const syncPair = () => {
    rafPair = 0;
    if (!wide.matches) { g41.classList.remove('gz-quiet'); g42.classList.remove('gz-quiet'); return; }
    const r = g41.getBoundingClientRect();
    const p = clamp((innerHeight * 0.55 - r.top) / Math.max(1, r.height * 0.7));
    const inView = r.top < innerHeight * 0.85 && r.bottom > innerHeight * 0.15;
    g41.classList.toggle('gz-quiet', inView && p > 0.62);
    g42.classList.toggle('gz-quiet', inView && p < 0.35);
  };
  addEventListener('scroll', () => { if (!rafPair) rafPair = requestAnimationFrame(syncPair); }, { passive: true });
  wide.addEventListener('change', syncPair);
  syncPair();
}

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
