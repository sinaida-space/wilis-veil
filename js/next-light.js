// The light beside "Next" in the theatre. Act I, among the living: one guide light between the word and the name of the
// next scene. Act II, and the step into it: the wilis' veil, a ribbon of points that leaves the last letter and leads on.
// A small 2D canvas, thirty frames a second at most, asleep while the bar is out of sight.
const TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x) => x * x * (3 - 2 * x);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function nextLight(button) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.className = 'nx-light'; cv.setAttribute('aria-hidden', 'true');
  button.append(cv);
  let seed = 1841; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Along the ribbon, across it (more points on the two hems), its own brightness and how loosely it hangs.
  const cloth = Array.from({ length: 3400 }, (_, i) => ({ u: rnd(), v: i % 5 ? rnd() * 2 - 1 : (i % 2 ? 1 : -1) * (1 - rnd() ** 3 * 0.06), l: 0.25 + rnd() * 0.75, d: (rnd() - 0.5) * (rnd() ** 4) }));
  const dust = Array.from({ length: 420 }, () => ({ a: rnd() * TAU, r: rnd() ** 2, l: rnd(), s: rnd() - 0.5 }));
  let kind = '', W = 0, H = 0, dpr = 1, x0 = 0, x1 = 0, mid = 0, raf = 0, last = 0, t = 0, power = 0, want = 0, shown = 0, awake = true;

  function measure() {
    const b = button.getBoundingClientRect(), w = button.querySelector('.nx-w')?.getBoundingClientRect(), n = button.querySelector('.nx-t')?.getBoundingClientRect();
    if (!b.width || !w || !n) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    const cs = getComputedStyle(cv).getPropertyValue('--under').trim() === '1', box = cv.getBoundingClientRect();
    W = box.width; H = box.height;
    if (cv.width !== Math.round(W * dpr)) cv.width = Math.round(W * dpr);
    if (cv.height !== Math.round(H * dpr)) cv.height = Math.round(H * dpr);
    if (kind === 'light') { x0 = (w.right + n.left) / 2 - box.left; mid = (w.top + w.bottom) / 2 - box.top; }
    else if (cs) { x0 = 0; x1 = W; mid = H - 17; }
    else { x0 = n.right - box.left - 6; x1 = W; mid = (n.top + n.bottom) / 2 - box.top; }
    wake();
  }
  function light() {
    const x = x0 + Math.sin(t * 0.49) * 2.5, y = mid + Math.sin(t * 0.77) * 3, r = Math.min(H * 0.4, 38 + power * 12) * (1 + Math.sin(t * 1.1) * 0.05), a = shown * (0.86 + power * 0.14);
    const glow = (sx, sy, size, k) => {
      c.save(); c.translate(x, y); c.scale(sx, sy);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, size);
      for (const [p, q] of [[0, 1], [0.1, 0.7], [0.3, 0.24], [0.6, 0.06], [1, 0]]) g.addColorStop(p, `rgba(255,247,232,${q * k * a})`);
      c.fillStyle = g; c.fillRect(-size, -size, size * 2, size * 2); c.restore();
    };
    glow(1, 1, Math.min(r * 1.3, mid + 2), 0.5); glow(1, 1, r * 0.42, 1); glow(1, 0.05, r * 0.85, 0.9); glow(0.06, 1, r * 0.7, 0.9);
    c.fillStyle = '#fffaf0';
    for (const p of dust) { const q = p.a + t * p.s * 0.25, d = p.r * r; c.globalAlpha = p.l * 0.4 * (1 - p.r) * a; c.fillRect(x + Math.cos(q) * d, y + Math.sin(q) * d, 0.8, 0.8); }
    c.globalAlpha = 1;
  }
  // The cloth: height of a thread v at the place u, and how brightly it stands there. The sheet turns over its own spine;
  // where it is seen edge on the threads lie close together and shine.
  const turnAt = (u, v) => u * 5.2 - t * 0.4 + Math.sin(u * 3.1 + t * 0.23) * 0.8 + v * 0.75;
  function thread(u, v, wide) {
    const turn = turnAt(u, v), hang = Math.sin(u * 4.1 - t * 0.55) * 5 + Math.sin(u * 8.3 - t * 0.31) * 1.6;
    return mid + hang + v * wide * Math.cos(turn) * (0.4 + 0.6 * Math.sin(Math.PI * clamp(u * 0.92 + 0.06, 0, 1)));
  }
  function shine(u, v) {
    const ends = smooth(clamp(u / 0.2, 0, 1)) * smooth(clamp((1 - u) / 0.5, 0, 1)), lamp = Math.exp(-(((u - 0.32 - power * 0.18 - Math.sin(t * 0.3) * 0.08) / 0.24) ** 2));
    return ends * (0.10 + 0.34 * (1 - Math.abs(Math.cos(turnAt(u, v)))) ** 2 + lamp * 0.30) * (0.85 + power * 0.45) * shown;
  }
  function veil() {
    const L = x1 - x0; if (L < 60) return;
    const wide = Math.min(H * 0.24, 21) * (1 + power * 0.2), steps = 44, sheets = 9;
    for (let k = 0; k < sheets; k++) {
      const a = -1 + 2 * k / sheets, b = -1 + 2 * (k + 1) / sheets, g = c.createLinearGradient(x0, 0, x1, 0);
      for (let i = 0; i <= 14; i++) { const u = i / 14; g.addColorStop(u, `rgba(236,240,244,${Math.min(1, shine(u, (a + b) / 2) * 0.85)})`); }
      c.fillStyle = g; c.beginPath();
      for (let i = 0; i <= steps; i++) c.lineTo(x0 + i / steps * L, thread(i / steps, a, wide));
      for (let i = steps; i >= 0; i--) c.lineTo(x0 + i / steps * L, thread(i / steps, b, wide));
      c.fill();
      if (k === 0 || k === sheets - 1) {   // the hem
        c.strokeStyle = g; c.lineWidth = 0.9; c.beginPath();
        for (let i = 0; i <= steps; i++) c.lineTo(x0 + i / steps * L, thread(i / steps, k ? 1 : -1, wide));
        c.stroke();
      }
    }
    // Grain of the cloth: bright points on it, dark ones out of it.
    const n = Math.round(cloth.length * clamp(L / 520, 0.4, 1));
    for (const [from, to, colour, mode] of [[0, n * 0.55, '#fffdf6', 'lighter'], [n * 0.55, n, '#000', 'source-atop']]) {
      c.fillStyle = colour; c.globalCompositeOperation = mode;
      for (let i = from | 0; i < (to | 0); i++) {
        const p = cloth[i], a = mode === 'lighter' ? p.l * shine(p.u, p.v) * 1.5 : p.l * 0.42;
        if (a < 0.03) continue;
        c.globalAlpha = Math.min(1, a); c.fillRect(x0 + p.u * L, thread(p.u, p.v, wide) + p.d * 18, 1, 1);
      }
    }
    c.globalAlpha = 1;
  }
  function draw(now) {
    raf = 0; if (!awake || !W) return;
    if (!calm.matches && now - last < 31) { raf = requestAnimationFrame(draw); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (calm.matches) { power = want; shown = 1; t = 2.4; } else { t += dt * (1 + power * 0.9); power += (want - power) * (1 - Math.exp(-dt * 3.2)); shown += (1 - shown) * (1 - Math.exp(-dt * 1.7)); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
    if (kind === 'light') light(); else veil();
    if (!calm.matches) raf = requestAnimationFrame(draw);
  }
  const wake = () => { if (!raf && awake && !document.hidden) raf = requestAnimationFrame(draw); };
  const warm = (on) => { want = on ? 1 : 0; wake(); };
  button.addEventListener('pointerenter', () => warm(true)); button.addEventListener('pointerleave', () => warm(button.matches(':focus-visible')));
  button.addEventListener('focus', () => warm(button.matches(':focus-visible'))); button.addEventListener('blur', () => warm(false));
  document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake);
  new ResizeObserver(measure).observe(button); document.fonts?.ready.then(measure);
  return {
    set(next) { if (next !== kind) shown = 0; kind = next; button.append(cv); measure(); },
    sleep(on) { awake = !on; wake(); },
  };
}
