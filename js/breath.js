// A picture made of points that only breathes. Each point is a stroke of ink (or a patch of light) from the picture
// itself, with its depth from the picture's depth map. Near points rise and fall a little against far ones over one
// slow breath, the points glimmer, and the eye drifts with the pointer. Reduced motion: the picture stands still.
//
//   breathe(canvas, { src, depth, mode, place })
//     mode   'ink'   dark strokes on light paper become points (engravings, lithographs)
//            'light' bright parts become points (photographs of the stage)
//     place  (W, H, aspect) => [x, y, w, h], where the picture sits inside the canvas; default: contained, centred

const load = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
const contain = (W, H, a) => { const w = Math.min(W, H * a), h = w / a; return [(W - w) / 2, (H - h) / 2, w, h]; };
const BREATH = 7;                                   // seconds per breath

export function breathe(cv, { src, depth, mode = 'ink', place = contain, density = 420 }) {
  const cx = cv && cv.getContext('2d');
  if (!cx) return;
  Promise.all([load(src), load(depth)]).then(([img, dimg]) => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sw = density, sh = Math.round(sw * img.naturalHeight / img.naturalWidth), aspect = sw / sh;
    const oc = document.createElement('canvas'); oc.width = sw; oc.height = sh;
    const o = oc.getContext('2d', { willReadFrequently: true });
    o.drawImage(img, 0, 0, sw, sh); const px = o.getImageData(0, 0, sw, sh).data;
    o.drawImage(dimg, 0, 0, sw, sh); const dz = o.getImageData(0, 0, sw, sh).data;
    // Points: x, y in 0..1 of the picture, depth 0 (far) .. 1 (near), strength, glimmer phase.
    const P = [];
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const k = (y * sw + x) * 4, lum = (px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11) / 255;
      const v = mode === 'light' ? lum : 1 - lum;
      if (v < 0.32 || Math.random() > v * 0.9) continue;
      P.push([(x + Math.random()) / sw, (y + Math.random()) / sh, dz[k] / 255, v, Math.random() * Math.PI * 2]);
    }
    let W = 0, H = 0, eye = 0, aim = 0, last = 0, raf = 0;
    const t0 = performance.now();
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    function draw(now) {
      const s = still ? 0 : (now - t0) / 1000, b = Math.sin(s * Math.PI * 2 / BREATH);
      const [ox, oy, pw, ph] = place(W, H, aspect);
      cx.clearRect(0, 0, W, H);
      cx.fillStyle = '#cfccc5';
      for (const [u, v, d, k, ph0] of P) {
        const x = ox + u * pw + eye * (d - 0.4) * 40, y = oy + v * ph - b * (d - 0.4) * 3;
        cx.globalAlpha = Math.min(1, k * (0.35 + 0.65 * d)) * (still ? 1 : 0.88 + 0.12 * Math.sin(s * 0.8 + ph0));
        const r = 1 + d * 1.2;
        cx.fillRect(x, y, r, r);
      }
      cx.globalAlpha = 1;
    }
    function loop(now) { raf = requestAnimationFrame(loop); if (now - last < 33) return; last = now; eye += (aim - eye) * 0.08; draw(now); }
    size(); draw(t0);
    new ResizeObserver(() => { size(); draw(performance.now()); }).observe(cv);
    if (!still) {
      addEventListener('pointermove', (e) => { aim = (e.clientX / innerWidth - 0.5) * 2; }, { passive: true });
      document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(loop); });
      raf = requestAnimationFrame(loop);
    }
  }).catch(() => { /* the page reads fine without the picture */ });
}
// Je suis le spectre d'une rose que tu portais hier au bal.
