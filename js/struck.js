// The 404 page: Giselle's village as Jules Collignon engraved it for Les Beautés de l'Opéra (1845), turned into points
// (each point a stroke of the engraving's ink, its depth from the print's depth map). The set is struck the way flats
// were flown at the Opéra: the twelve columns of the grid rise into the flies one after another, the stage stands
// empty, and they come back down. The eye drifts with the pointer. Reduced motion: the set stands still.
const cv = document.getElementById('struck');
const cx = cv && cv.getContext('2d');
const SRC = 'assets/acts/act-village-1845.webp', DEPTH = 'assets/acts/act-village-1845-depth.webp';
const load = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });

if (cx) Promise.all([load(SRC), load(DEPTH)]).then(([img, dimg]) => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sw = 420, sh = Math.round(sw * img.naturalHeight / img.naturalWidth);
  const oc = document.createElement('canvas'); oc.width = sw; oc.height = sh;
  const o = oc.getContext('2d', { willReadFrequently: true });
  o.drawImage(img, 0, 0, sw, sh); const px = o.getImageData(0, 0, sw, sh).data;
  o.drawImage(dimg, 0, 0, sw, sh); const dz = o.getImageData(0, 0, sw, sh).data;
  // Points: x, y in 0..1 of the print, depth 0 (far) .. 1 (near), brightness, column 0..11.
  const P = [];
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const k = (y * sw + x) * 4, ink = 1 - (px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11) / 255;
    if (ink < 0.32 || Math.random() > ink * 0.9) continue;
    const u = (x + Math.random()) / sw;
    P.push([u, (y + Math.random()) / sh, dz[k] / 255, ink, Math.min(11, Math.floor(u * 12))]);
  }
  let W = 0, H = 0, eye = 0, aim = 0, last = 0, raf = 0, t0 = performance.now();
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  // One cycle, in seconds: stand 5, fly out 2.4, empty 2.5, fly in 2.4.
  const CYC = 12.3, lift = (c, s) => {
    const st = c * 0.09, out = Math.min(1, Math.max(0, (s - 5 - st) / 1.4)), back = Math.min(1, Math.max(0, (s - 9.9 - st) / 1.4));
    const e = (v) => v * v * (3 - 2 * v);
    return e(out) - e(back);
  };
  function draw(now) {
    const s = still ? 0 : ((now - t0) / 1000) % CYC;
    const pw = Math.min(W * 0.96, H * 1.25 * (sw / sh)), ph = pw * sh / sw, ox = (W - pw) / 2, oy = W < 760 ? 24 : Math.max(64, (H - ph) * 0.35);
    cx.clearRect(0, 0, W, H);
    cx.fillStyle = '#f2f0ec';
    const L = [];
    for (let c = 0; c < 12; c++) L.push(lift(c, s));
    for (const [u, v, d, ink, c] of P) {
      const up = L[c]; if (up >= 0.999) continue;
      const sx = ox + u * pw + eye * (d - 0.4) * 40, sy = oy + v * ph - up * (v * ph + oy + 20);
      cx.globalAlpha = Math.min(1, ink * (0.35 + 0.65 * d)) * (1 - up * 0.3);
      const r = 1 + d * 1.2;
      cx.fillRect(sx, sy, r, r);
    }
    cx.globalAlpha = 1;
  }
  function loop(now) { raf = requestAnimationFrame(loop); if (now - last < 33) return; last = now; eye += (aim - eye) * 0.08; draw(now); }
  size(); draw(t0);
  addEventListener('resize', () => { size(); draw(performance.now()); });
  if (!still) {
    addEventListener('pointermove', (e) => { aim = (e.clientX / innerWidth - 0.5) * 2; }, { passive: true });
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(loop); });
    raf = requestAnimationFrame(loop);
  }
}).catch(() => { /* the page reads fine without the picture */ });

// Je suis le spectre d'une rose que tu portais hier au bal.
