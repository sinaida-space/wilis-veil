// The moon-crystal (comment 84): a small cut crystal hangs above the print in the paper theatre as its light source,
// warm in Act I and moonlit in Act II, and lets faint rainbow beams fall on the print, one beam per version.
// Hover or focus lights the beams one by one and names each version; a click opens that facet on prism.html.
// SVG and CSS only, no second WebGL context. theatre.js gives it a point on the set and moves it each frame.
import { VERSIONS } from './versions.js';

const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
const LIST = VERSIONS.slice().sort((a, b) => yearOf(a) - yearOf(b));
const N = LIST.length, SPREAD = 62;   // degrees either side of straight down
const NS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function lux(parent) {
  const el = document.createElement('div');
  el.className = 'lx';
  // Beams: thin wedges from the crystal down onto the print, each split into colour across its width.
  let beams = '';
  for (let i = 0; i < N; i++) {
    const a = (-SPREAD + (2 * SPREAD * i) / (N - 1)) * Math.PI / 180, L = 300 + (i % 3) * 40, w = 0.035;
    const p = (t, r) => `${(Math.sin(a + t) * r).toFixed(1)},${(Math.cos(a + t) * r).toFixed(1)}`;
    beams += `<polygon class="lx-b" data-i="${i}" points="${p(-0.004, 14)} ${p(-w, L)} ${p(w, L)} ${p(0.004, 14)}" fill="url(#lx-g${i % 2})" style="--d:${(i * 0.37) % 5}s"/>`;
  }
  el.innerHTML = `<svg class="lx-rays" viewBox="-340 -30 680 400" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lx-g0" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff5a6e"/><stop offset="0.3" stop-color="#ffd25a"/><stop offset="0.55" stop-color="#7dffb0"/><stop offset="0.8" stop-color="#6aa8ff"/><stop offset="1" stop-color="#b07dff"/></linearGradient>
        <linearGradient id="lx-g1" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ff5a6e"/><stop offset="0.3" stop-color="#ffd25a"/><stop offset="0.55" stop-color="#7dffb0"/><stop offset="0.8" stop-color="#6aa8ff"/><stop offset="1" stop-color="#b07dff"/></linearGradient>
        <radialGradient id="lx-h"><stop offset="0" stop-color="var(--lx-glow)" stop-opacity="0.55"/><stop offset="1" stop-color="var(--lx-glow)" stop-opacity="0"/></radialGradient>
      </defs>
      <circle cx="0" cy="0" r="46" fill="url(#lx-h)"/>
      <g class="lx-fan">${beams}</g>
    </svg>
    <a class="lx-gem" href="prism.html" aria-label="The crystal: every version as a facet">
      <svg viewBox="-14 -22 28 44" aria-hidden="true" focusable="false">
        <polygon points="0,-21 -9,-9 -9,9 0,21 9,9 9,-9" fill="var(--lx-c0)"/>
        <polygon points="0,-21 -9,-9 -2,-7" fill="var(--lx-c2)"/><polygon points="0,-21 -2,-7 4,-7 9,-9" fill="var(--lx-c1)"/>
        <polygon points="-9,-9 -2,-7 -3,8 -9,9" fill="var(--lx-c1)"/><polygon points="-2,-7 4,-7 3,8 -3,8" fill="var(--lx-c3)"/><polygon points="4,-7 9,-9 9,9 3,8" fill="var(--lx-c0)"/>
        <polygon points="-9,9 -3,8 0,21" fill="var(--lx-c0)"/><polygon points="-3,8 3,8 0,21" fill="var(--lx-c2)"/><polygon points="3,8 9,9 0,21" fill="var(--lx-c1)"/>
        <polyline points="0,-21 -9,-9 -9,9 0,21 9,9 9,-9 0,-21" fill="none" stroke="var(--lx-edge)" stroke-width="0.6"/>
      </svg>
      <span class="lx-name" aria-hidden="true"></span>
    </a>`;
  parent.append(el);
  const gem = el.querySelector('.lx-gem'), name = el.querySelector('.lx-name'), bs = [...el.querySelectorAll('.lx-b')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hover or focus: the beams light one after another, each named; a click opens that version's facet.
  let i = 0, timer = 0;
  const light = (k) => { i = k; bs.forEach((b, j) => b.classList.toggle('on', j === k)); const v = LIST[k]; name.textContent = `${v.name}, ${v.year}`; gem.href = `prism.html#${encodeURIComponent(v.id)}`; gem.setAttribute('aria-label', `The crystal: ${v.name}, ${v.year}`); };
  const start = () => { el.classList.add('lit'); light(i); clearInterval(timer); if (!calm) timer = setInterval(() => light((i + 1) % N), 1400); };
  const stop = () => { el.classList.remove('lit'); clearInterval(timer); bs.forEach((b) => b.classList.remove('on')); gem.href = 'prism.html'; gem.setAttribute('aria-label', 'The crystal: every version as a facet'); };
  gem.addEventListener('pointerenter', start); gem.addEventListener('pointerleave', stop);
  gem.addEventListener('focus', start); gem.addEventListener('blur', stop);
  gem.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); clearInterval(timer); light((i + (e.key === 'ArrowRight' ? 1 : N - 1)) % N); }
  });

  return {
    move(x, y, vis) { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; el.classList.toggle('on', vis); gem.tabIndex = vis ? 0 : -1; },
  };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
