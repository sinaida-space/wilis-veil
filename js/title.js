// Titles as posters: the line is fitted to its columns and comes up under a raking light (js/title-light.js). Act I stands heavy; in Act II the letters weigh almost nothing.
import { lightTitle } from './title-light.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TRACK = -0.055, LEAD = 0.86;

// Every way to break the words into one, two or three lines; the breaks that let the letters be largest win.
function breaks(words) {
  const out = [[words.join(' ')]];
  for (let i = 1; i < words.length; i++) {
    out.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
    for (let j = i + 1; j < words.length; j++) out.push([words.slice(0, i).join(' '), words.slice(i, j).join(' '), words.slice(j).join(' ')]);
  }
  return out;
}

export function posterTitle(el, { weight = 800, onfit } = {}) {
  const ctx = document.createElement('canvas').getContext('2d');
  for (const br of el.querySelectorAll('br')) br.replaceWith(' ');
  let text = el.textContent.replace(/\s+/g, ' ').trim(), lines = [], size = 0, w = weight;
  const width = (s, wt) => { ctx.font = `${wt} 100px Inter, sans-serif`; return ctx.measureText(s).width / 100 + TRACK * s.length; };

  function fit() {
    const room = el.clientWidth, cap = parseFloat(getComputedStyle(el).getPropertyValue('--title-cap')) || 0.34, tall = innerHeight * cap;
    if (!room) return;
    let best = null;
    for (const set of breaks(text.split(' '))) {
      const s = Math.min(room / Math.max(...set.map((x) => width(x, w))) * 0.985, tall / (LEAD * set.length));
      const k = s * (set.length > 1 && set.some((x) => x.length < 4) ? 0.7 : 1) * (1 - 0.06 * (set.length - 1));   // no orphan "on" on a line of its own
      if (!best || k > best.k) best = { s, k, set };
    }
    size = Math.max(24, Math.floor(best.s * LEAD / 12) * 12) / LEAD;   // the lines of the title stand on the 24 px leading
    el.style.fontSize = size.toFixed(1) + 'px';
    if (best.set.join('|') !== lines.map((l) => l.s).join('|')) {
      const box = document.createElement('span'); box.setAttribute('aria-hidden', 'true');
      lines = best.set.map((s, i) => {
        const n = document.createElement('span'); n.className = 'pt-line';
        const chars = [...s].map((c) => { const k = document.createElement('span'); k.className = 'pt-ch'; k.textContent = c; n.append(k); return { n: k, w: 0 }; });
        box.append(n); if (i < best.set.length - 1) box.append(' ');
        return { s, n, chars };
      });
      el.replaceChildren(box);
    }
    el.setAttribute('aria-label', text);
    show(false); onfit?.();
  }

  let light = null, made = false;
  function show(again) {
    for (const l of lines) for (const c of l.chars) if (c.w !== w) { c.w = w; c.n.style.fontWeight = w; }
    if (calm.matches) { el.classList.remove('pt-lit'); return; }
    if (!made) { made = true; try { light = lightTitle(el, () => lines); } catch (e) { light = null; } }
    if (again) light?.rise(); else light?.press();
  }

  new ResizeObserver(fit).observe(el.parentElement);
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);
  el.classList.add('pt-title'); el.style.lineHeight = LEAD; el.style.letterSpacing = TRACK + 'em';
  fit(); show(true);
  return { set(next, wt = w) { if (next === text && wt === w) return; text = next; w = wt; lines = []; fit(); show(true); } };
}

// Any page: <h1 data-poster="800">. The number is the weight at rest.
for (const el of document.querySelectorAll('[data-poster]')) posterTitle(el, { weight: +el.dataset.poster || 800 });
