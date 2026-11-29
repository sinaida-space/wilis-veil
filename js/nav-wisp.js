// The wisp: on the index the cursor is a will-o'-the-wisp in the moon blue of Act II, a near-white core with a halo
// and a tail that fades behind it. The core sits exactly on the pointer, so links stay as precise as with the arrow;
// over a link it opens into a ring. Text fields keep their own cursor. Only with a mouse or a trackpad, and never with
// reduced motion. A fixed 2D canvas over the page, drawn only while the wisp moves or settles.

export function createWisp({ host, onMove }) {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  if (!fine.matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const cv = document.createElement('canvas');
  cv.className = 'gx-wisp'; cv.setAttribute('aria-hidden', 'true');
  host.append(cv);
  host.classList.add('wisp');
  const g = cv.getContext('2d');
  const MOON = '143, 165, 194';   // --tint-act2
  const T = 14;                   // points in the tail
  const tail = Array.from({ length: T }, () => [-99, -99]);
  let x = -99, y = -99, ring = 0, ringTo = 0, seen = 0, raf = 0, dpr = 1, W = 0, H = 0;

  function size() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; }
  function draw() {
    raf = 0;
    // each point of the tail follows the one before it, so the tail curls after a turn and gathers when the hand stops
    tail[0][0] = x; tail[0][1] = y;
    let still = true;
    for (let i = 1; i < T; i++) {
      const p = tail[i], q = tail[i - 1];
      p[0] += (q[0] - p[0]) * 0.42; p[1] += (q[1] - p[1]) * 0.42;
      if (Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) > 0.3) still = false;
    }
    ring += (ringTo - ring) * 0.25; if (Math.abs(ringTo - ring) > 0.01) still = false;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    g.globalAlpha = seen;
    g.globalCompositeOperation = 'lighter';
    for (let i = T - 1; i > 0; i--) {   // the tail: a soft stroke thinning and fading towards its end
      const a = 1 - i / T;
      g.strokeStyle = `rgba(${MOON}, ${(0.7 * a * a).toFixed(3)})`; g.lineWidth = 1 + 5 * a; g.lineCap = 'round';
      g.beginPath(); g.moveTo(tail[i][0], tail[i][1]); g.lineTo(tail[i - 1][0], tail[i - 1][1]); g.stroke();
    }
    const halo = g.createRadialGradient(x, y, 0, x, y, 30 + ring * 8);
    halo.addColorStop(0, `rgba(${MOON}, 0.95)`); halo.addColorStop(0.3, `rgba(${MOON}, 0.35)`); halo.addColorStop(1, `rgba(${MOON}, 0)`);
    g.fillStyle = halo; g.beginPath(); g.arc(x, y, 30 + ring * 8, 0, 6.283); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(232, 239, 250, 0.95)';   // the core, almost white
    g.beginPath(); g.arc(x, y, 3 - ring * 1.5, 0, 6.283); g.fill();
    if (ring > 0.02) { g.strokeStyle = `rgba(${MOON}, ${(0.9 * ring).toFixed(3)})`; g.lineWidth = 1.25; g.beginPath(); g.arc(x, y, 9 + ring * 7, 0, 6.283); g.stroke(); }
    if (!still) raf = requestAnimationFrame(draw);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const move = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (!seen) { for (const p of tail) { p[0] = e.clientX; p[1] = e.clientY; } }
    x = e.clientX; y = e.clientY; seen = 1;
    const t = e.target, field = t.closest && t.closest('input, textarea, select');
    cv.style.opacity = field ? '0' : '';
    ringTo = !field && t.closest && t.closest('a, button, [role="button"], label, summary') ? 1 : 0;
    if (onMove) onMove(e);
    kick();
  };
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerleave', () => { seen = 0; kick(); if (onMove) onMove(null); });
  addEventListener('resize', () => { size(); kick(); });
  size();
  return { kick };
}
// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
