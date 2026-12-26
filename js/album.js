// The album around the walk: the quiet hint and the cards
// at each station, set as plates of a Swiss magazine page on a fixed grid (print, rule, caption).
import { ARCHIVE } from './archive.js';

const $ = (id) => document.getElementById(id);
const IDS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'b1', 'b2', 'b3', 'b4'];
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let cards = [];

export function initWalk(list) {
  const hint = $('hint');
  let hintUsed = false;
  const markHint = () => { if (!hintUsed && document.body.classList.contains('in-forest')) { hintUsed = true; hint.classList.add('used'); } };
  addEventListener('wheel', markHint, { passive: true });
  addEventListener('touchmove', markHint, { passive: true });
  addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) markHint(); });

  // The plates: per station one block on the grid, the main print with its rule and caption, the
  // smaller prints in a row under it. Built once, hidden until their station; images load when it is first reached.
  const host = $('cards');
  cards = IDS.map((id, i) => {
    const items = (ARCHIVE[id] || []).filter((it) => it.src);   // a station without a print shows no card
    const set = document.createElement('div'), eph = document.createElement('div');
    set.className = 'plate'; eph.className = 'eph';
    const els = items.map((it, k) => {
      const fig = document.createElement('figure');
      fig.className = k ? 'card extra' : 'card';
      fig.innerHTML = `<div class="card-img" style="aspect-ratio:${it.w} / ${it.h}"></div>${k ? '' : '<figcaption><span class="cap"></span></figcaption>'}`;
      if (!k) fig.querySelector('.cap').textContent = it.caption;
      if (it.src) {
        fig.tabIndex = 0;
        fig.setAttribute('role', 'button');
        fig.setAttribute('aria-label', it.caption);
        const open = () => openLight(it);
        fig.addEventListener('click', open);
        fig.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      }
      (k ? eph : set).append(fig);
      return { el: fig, it };
    });
    if (eph.childElementCount) set.append(eph);
    set.hidden = true;
    host.append(set);
    return { set, els, loaded: false, p: list[i], a: 0 };
  });
  const lb = $('lightbox');
  lb.addEventListener('click', closeLight);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lb.hidden) closeLight(); });
}

// Tap or click a card: the print opens large with its caption.
let lastFocus = null;
function openLight(it) {
  const lb = $('lightbox');
  lastFocus = document.activeElement;
  const img = lb.querySelector('img');
  img.src = it.src; img.alt = it.caption;
  lb.querySelector('figcaption').textContent = it.caption;
  lb.hidden = false;
  dispatchEvent(new CustomEvent('wv:plate', { detail: it.src }));   // the programme ticks the plate
  lb.querySelector('button').focus({ preventScroll: true });
}
function closeLight() {
  const lb = $('lightbox');
  lb.hidden = true;
  if (lastFocus) lastFocus.focus({ preventScroll: true });
}

function load(c) {
  c.loaded = true;
  for (const { el, it } of c.els) {
    if (!it.src) continue;
    const img = new Image(), box = el.querySelector('.card-img');
    img.decoding = 'async';
    img.alt = '';
    img.width = it.w; img.height = it.h;
    img.onload = () => box.classList.add('has');
    img.src = it.src;
    box.prepend(img);
  }
}

// Fade in a print when the visitor opens it at a station.
export function frameWalk(prog, show) {
  for (const c of cards) {
    if (!c.els.length) continue;
    const target = show ? 1 - sm(0.004, 0.014, Math.abs(prog - c.p)) : 0;
    c.a += (target - c.a) * (target < c.a ? 0.25 : 0.12);   // leave quickly, arrive gently
    if (c.a < 0.01) { if (!c.set.hidden) c.set.hidden = true; continue; }
    if (!c.loaded) load(c);
    c.set.hidden = false;
    c.set.style.opacity = c.a.toFixed(3);
    c.set.style.transform = `translateY(${((1 - c.a) * 10).toFixed(1)}px)`;
  }
}
