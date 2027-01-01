// A picture made of points that only breathes. Each point is a stroke of ink (or a patch of light) from the picture
// itself, with its depth from the picture's depth map. Near points rise and fall a little against far ones over one
// slow breath, the points glimmer, and the eye drifts with the pointer. Reduced motion: the picture stands still.
//
//   breathe(canvas, { src, depth, mode, place })
//     mode   'ink'   dark strokes on light paper become points (engravings, lithographs)
//            'light' bright parts become points (photographs of the stage)
//     place  (W, H, aspect) => [x, y, w, h], where the picture sits inside the canvas; default: contained, centred
//     scatter  () => 0..1, how far the picture has burst apart (Versions ties it to the scroll); default: never
//     follow   false keeps the eye still: the picture only breathes
//     rise     how far near points rise against far ones over a breath, in pixels; default 3 (barely)

import { loadPrint } from './scene-depth.js';
import { clamp, rng } from './math.js';

const contain = (W, H, a) => { const w = Math.min(W, H * a), h = w / a; return [(W - w) / 2, (H - h) / 2, w, h]; };
const BREATH = 7;                                   // seconds per breath

export function breathe(cv, { src, depth, mode = 'ink', place = contain, density = 420, scatter = null, follow = true, rise = 3 }) {
  const cx = cv && cv.getContext('2d');
  if (!cx) return;
  loadPrint({ src, depth }).then(([img, dimg]) => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const sw = density, sh = Math.round(sw * img.naturalHeight / img.naturalWidth), aspect = sw / sh;
    const oc = document.createElement('canvas'); oc.width = sw; oc.height = sh;
    const o = oc.getContext('2d', { willReadFrequently: true });
    o.drawImage(img, 0, 0, sw, sh); const px = o.getImageData(0, 0, sw, sh).data;
    o.drawImage(dimg, 0, 0, sw, sh); const dz = o.getImageData(0, 0, sw, sh).data;
    // Points: x, y in 0..1 of the picture, depth 0 (far) .. 1 (near), strength, glimmer phase,
    // and the way each one flies when the picture bursts: a direction out from the centre and a speed.
    // Keep fine strokes in the shaded parts of a print. A seeded screen
    // gives a returning visitor the very same impression, even when still.
    const P = [], random = rng(1841);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const k = (y * sw + x) * 4, lum = (px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11) / 255;
      const v = mode === 'light' ? lum : 1 - lum;
      if (v < 0.23 || random() > v) continue;
      const u = (x + random()) / sw, w = (y + random()) / sh, d = dz[k] / 255;
      const a = Math.atan2(w - 0.5, u - 0.5) + (random() - 0.5) * 1.2;
      P.push([u, w, d, v, random() * Math.PI * 2, Math.cos(a), Math.sin(a), 0.25 + random() * 0.9 + d * 0.6]);
    }
    let W = 0, H = 0, eye = 0, aim = 0, last = 0, raf = 0, burst = 0;
    const t0 = performance.now();
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    function draw(now) {
      const still = motion.matches;
      const s = still ? 0 : (now - t0) / 1000, b = Math.sin(s * Math.PI * 2 / BREATH);
      const [ox, oy, pw, ph] = place(W, H, aspect);
      cx.clearRect(0, 0, W, H);
      if (pw <= 0 || ph <= 0) return;
      cx.fillStyle = '#e3edf7';
      const grain = clamp(pw / sw, 0.74, 1.65);
      const e = burst * burst * (3 - 2 * burst), reach = Math.max(W, H) * 0.5;   // eased: slow start, then flight
      for (const [u, v, d, k, ph0, dx, dy, sp] of P) {
        const x = ox + u * pw + eye * (d - 0.4) * 40 + dx * e * reach * sp;
        const y = oy + v * ph - b * (d - 0.4) * rise + dy * e * reach * sp;
        cx.globalAlpha = k * (0.58 + 0.42 * d) * (still ? 1 : 0.88 + 0.12 * Math.sin(s * 0.8 + ph0)) * (1 - e * 0.7);
        const r = grain * (1.1 + d * 0.7 * (1 + e));
        cx.fillRect(x, y, r, r);
      }
      cx.globalAlpha = 1;
    }
    function loop(now) {
      raf = requestAnimationFrame(loop); if (now - last < 33) return; last = now;
      eye += (aim - eye) * 0.08;
      if (scatter) burst += (Math.min(1, Math.max(0, scatter())) - burst) * 0.18;   // follows the scroll, never runs on its own
      draw(now);
    }
    // Let a covered or offscreen picture sleep. Recalculate its size on return,
    // including when the window was resized while the index was open.
    let visible = false;
    function sync() {
      cancelAnimationFrame(raf);
      if (!visible || document.hidden || document.documentElement.hasAttribute('data-wv-covered')) return;
      if (motion.matches) eye = aim = burst = 0;
      size(); draw(performance.now());
      if (!motion.matches) raf = requestAnimationFrame(loop);
    }
    if (follow) addEventListener('pointermove', (e) => { if (visible && !motion.matches) aim = (e.clientX / innerWidth - 0.5) * 2; }, { passive: true });
    document.addEventListener('visibilitychange', sync);
    addEventListener('wv:covered', sync);
    motion.addEventListener('change', sync);
    new ResizeObserver(sync).observe(cv);
    new IntersectionObserver((entries) => { visible = entries.at(-1).isIntersecting; sync(); }).observe(cv);
  }).catch(() => { /* the page reads fine without the picture */ });
}
// Je suis le spectre d'une rose que tu portais hier au bal.
