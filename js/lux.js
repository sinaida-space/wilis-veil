// The moon-crystal (comment 84): a small traced octahedron (js/crystal-gl.js) hangs above the print in the paper
// theatre as its light source, warm in Act I and moonlit in Act II. Hover or focus names the versions one by one;
// a click opens that version on prism.html. theatre.js gives it a point on the set and moves it each frame.
import { VERSIONS } from './versions.js';
import { crystalGL } from './crystal-gl.js';

const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
const LIST = VERSIONS.slice().sort((a, b) => yearOf(a) - yearOf(b));
const N = LIST.length;

export function lux(parent) {
  const el = document.createElement('div');
  el.className = 'lx';
  el.innerHTML = `<a class="lx-gem" href="prism.html" aria-label="The crystal: every version in one turn"><canvas aria-hidden="true"></canvas><span class="lx-name" aria-hidden="true"></span></a>`;
  parent.append(el);
  const gem = el.querySelector('.lx-gem'), name = el.querySelector('.lx-name'), cv = el.querySelector('canvas');
  const R = crystalGL(cv, { maxDpr: 2, zoom: 1.05, glow: 2.5 });
  if (!R) el.classList.add('lx-off');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hover or focus: the versions are named one after another; a click opens the one shown.
  let i = 0, timer = 0;
  const light = (k) => { i = k; const v = LIST[k]; name.textContent = `${v.name}, ${v.year}`; gem.href = `prism.html#${encodeURIComponent(v.id)}`; gem.setAttribute('aria-label', `The crystal: ${v.name}, ${v.year}`); };
  const start = () => { el.classList.add('lit'); light(i); clearInterval(timer); if (!calm) timer = setInterval(() => light((i + 1) % N), 1400); };
  const stop = () => { el.classList.remove('lit'); clearInterval(timer); gem.href = 'prism.html'; gem.setAttribute('aria-label', 'The crystal: every version in one turn'); };
  gem.addEventListener('pointerenter', start); gem.addEventListener('pointerleave', stop);
  gem.addEventListener('focus', start); gem.addEventListener('blur', stop);
  gem.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); clearInterval(timer); light((i + (e.key === 'ArrowRight' ? 1 : N - 1)) % N); }
  });

  // Drawn from the theatre's own frame loop (paused under overlays), at most 30 times a second, only while shown.
  let lastDraw = 0, drawn = false;
  return {
    move(x, y, vis) {
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; el.classList.toggle('on', vis); gem.tabIndex = vis ? 0 : -1;
      if (!R || !vis) return;
      const now = performance.now();
      if ((calm && drawn) || now - lastDraw < 33) return;
      lastDraw = now; drawn = true;
      const t = calm ? 0.6 : now / 1000;
      R.draw(t * 0.35, 0.3, t, document.body.classList.contains('night') ? 0 : 1);
    },
  };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
