// The entrance: Myrtha's veil hangs folded beside the two doors and opens a little by itself. In the libretto her wings are
// sheer as gauze, and their opening gives the signal. The visitor's answer opens it, and the house stands behind it.
import { createVeil } from './veil.js';
import { loadSound } from './sound-load.js';

function getTier() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'reduced';
  return window.WV_SYS?.getTier?.() || (window.matchMedia?.('(pointer: coarse)').matches ? 'light' : 'balanced');
}

export function mountVeil({ gate }) {
  gate.classList.add('gate-veil');
  const bg = document.createElement('div');
  bg.className = 'veil-bg';
  bg.setAttribute('aria-hidden', 'true');
  bg.innerHTML = '<div class="veil-fallback"></div><canvas class="veil-cv"></canvas>';
  gate.prepend(bg);
  const plate = document.createElement('div');
  plate.className = 'gate-plate';
  plate.setAttribute('aria-hidden', 'true');
  gate.querySelector('.gate-in').append(plate);

  const canvas = bg.querySelector('canvas');
  const tier = getTier();
  const still = tier === 'reduced';
  let disposed = false, finishing = false, rafId = 0, smokeRaf = 0, onDoneCb = null, veil = null, born = 0, entering = 0, open = 0;

  // Site-wide logo hover motion + #veil-smoke turbulence onto #gate-title
  const titleEl = gate.querySelector('#gate-title');
  if (titleEl && tier !== 'reduced') {
    const turb = document.getElementById('veil-smoke-turb');
    const disp = document.getElementById('veil-smoke-disp');
    const blur = document.getElementById('veil-smoke-blur');
    let smokeTarget = 0, smokeAmt = 0, smokeLast = 0, smokePhase = 0;
    const stepSmoke = (now) => {
      smokeRaf = 0;
      if (disposed) return;
      const dt = smokeLast ? Math.min(0.05, (now - smokeLast) * 0.001) : 0.016;
      smokeLast = now;
      const rate = smokeTarget > smokeAmt ? 10.5 : 1.65;
      smokeAmt += (smokeTarget - smokeAmt) * (1 - Math.exp(-rate * dt));
      smokePhase += dt;
      if (smokeAmt < 0.003 && smokeTarget === 0) {
        smokeAmt = 0;
        titleEl.classList.remove('smoking');
        if (disp) disp.setAttribute('scale', '0');
        if (blur) blur.setAttribute('stdDeviation', '0');
        return;
      }
      if (turb && disp && blur) {
        titleEl.classList.add('smoking');
        const fx = (0.018 + 0.004 * Math.sin(smokePhase * 0.85)).toFixed(4);
        const fy = (0.044 + 0.010 * Math.cos(smokePhase * 1.1)).toFixed(4);
        turb.setAttribute('baseFrequency', `${fx} ${fy}`);
        disp.setAttribute('scale', (smokeAmt * 12.5).toFixed(1));
        blur.setAttribute('stdDeviation', (smokeAmt * 1.05).toFixed(2));
      }
      smokeRaf = requestAnimationFrame(stepSmoke);
    };
    const wakeSmoke = () => { if (!smokeRaf) { smokeLast = 0; smokeRaf = requestAnimationFrame(stepSmoke); } };
    titleEl.addEventListener('pointerenter', () => { smokeTarget = 1; wakeSmoke(); });
    titleEl.addEventListener('pointermove', (e) => {
      const r = titleEl.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dx = (e.clientX - r.left) / r.width - 0.5;
      const dy = (e.clientY - r.top) / r.height - 0.5;
      titleEl.style.translate = `${(dx * 10).toFixed(1)}px ${(dy * 14).toFixed(1)}px`;
    }, { passive: true });
    titleEl.addEventListener('pointerleave', () => {
      smokeTarget = 0;
      titleEl.style.translate = '';
      wakeSmoke();
    });
  }

  function finishNow(fast = false) {
    if (finishing) return;
    finishing = true;
    gate.classList.add('veil-reveal', fast ? 'veil-skip-out' : 'veil-fade');
    setTimeout(() => {
      if (onDoneCb) onDoneCb();
      dispose();
    }, fast ? 240 : 520);
  }
  function onKeyDown(e) {
    if (entering && e.key === 'Escape') { e.preventDefault(); finishNow(true); }
  }
  // The hand moves the threads. A finger lets go of them when it leaves the glass.
  const hand = (e) => veil?.touch(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 1);
  const release = (e) => { if (e.pointerType !== 'mouse') veil?.touch(0, 0, 0); };
  // The veil hangs in the plate of the grid, whatever the screen.
  function place() {
    if (!veil) return;
    const { left, top, width, height } = plate.getBoundingClientRect(), asp = innerWidth / innerHeight;
    const size = Math.min(1.5, width / innerWidth * (asp < 1 ? 1.18 : 2.0));
    veil.sit((left + width / 2) / innerWidth * 2 - 1, 1 - (top + height * .5) / innerHeight * 2 - (asp < 1 ? .13 : .34) * size, size);
    if (still) veil.frame(performance.now());
  }
  function frame(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(frame);
    if (document.hidden) return;
    born ||= now;
    // Folded, and in the first seconds a little less so; then one slow opening and closing in eighteen seconds.
    const wait = 1 - Math.exp(-(now - born) / 2600), goal = entering ? 1 : wait * (.4 + .12 * Math.sin((now - born) / 2860));
    open = goal;
    veil.to(open);
    veil.frame(now);
    if (entering && now - entering > 1500) finishNow(false);
  }
  const observer = new ResizeObserver(place);
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    cancelAnimationFrame(smokeRaf);
    observer.disconnect();
    for (const [n, f] of events) removeEventListener(n, f);
    gate.removeEventListener('scroll', place);
    veil?.free();
    veil = null;
  }
  const events = [['keydown', onKeyDown], ['resize', place], ...(still ? [] : [['pointermove', hand], ['pointerdown', hand], ['pointerup', release], ['pointercancel', release]])];
  for (const [n, f] of events) addEventListener(n, f, { passive: n !== 'keydown' });
  gate.addEventListener('scroll', place, { passive: true });

  try { veil = createVeil(canvas, { calm: still, start: still ? .4 : 0 }); } catch { /* the words and the doors stay */ }
  if (veil) {
    observer.observe(plate);
    observer.observe(gate);
    place();
    if (!still) rafId = requestAnimationFrame(frame);
    gate.classList.add('gl-ready');
  } else plate.remove();

  return {
    enter({ sound, onDone }) {
      onDoneCb = onDone;
      if (sound === 'on') loadSound().then((S) => S?.playMotif?.('wilis', { short: true })).catch(() => {});
      if (still || !veil) { finishNow(true); return; }
      entering = performance.now();
      gate.classList.add('entering');
      setTimeout(() => finishNow(false), 2600);
    },
    dispose,
  };
}
