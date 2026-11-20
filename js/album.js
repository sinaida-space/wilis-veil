// The album around the walk: the contents page, the quiet hint, the station ribbon, and the cards
// pinned in the scene at each station (an aged print with corners and tape, tilted, with a caption).
import { ARCHIVE } from './archive.js';

const $ = (id) => document.getElementById(id);
const IDS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'b1', 'b2', 'b3', 'b4'];
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let cards = [], marks = [], bead = null, hint = null, hintUsed = false, stations = [];

// Contents: shown after "Enter", it starts the walk or jumps to the forest.
export function initContents({ onPick, onClose }) {
  const page = $('contents');
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b && b.getAttribute('aria-disabled') !== 'true') onPick(b.dataset.go);
  });
  page.addEventListener('keydown', (e) => { if (e.key === 'Escape') onClose(); });
}
export function showContents(on) {
  const page = $('contents');
  page.hidden = !on;
  if (on) page.querySelector('[data-go]').focus({ preventScroll: true });
}

export function initWalk({ list, anchors, go }) {
  stations = list;
  hint = $('hint');
  const markHint = () => { if (!hintUsed && document.body.classList.contains('in-forest')) { hintUsed = true; hint.classList.add('used'); } };
  addEventListener('wheel', markHint, { passive: true });
  addEventListener('touchmove', markHint, { passive: true });
  addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) markHint(); });

  // The ribbon: one mark per station along the walk; click a mark to go there.
  const rib = $('ribbon'), ol = rib.querySelector('ol');
  list.forEach((p, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', i < 7 ? `Act I, station ${i + 1}` : `Act II, station ${i - 6}`);
    li.style.top = `${p * 100}%`;
    if (i === 7) li.classList.add('act2');
    b.addEventListener('click', () => go(p));
    li.append(b); ol.append(li); marks.push(b);
  });
  bead = rib.querySelector('.bead');

  // The cards: per station a main print and smaller ephemera pinned round it, built once,
  // hidden until their station. Images load only when their station is first reached.
  const host = $('cards');
  const TILT = [-2.4, 1.8, -1.2, 2.6, -2, 1.4, -1.6, 2.2, -2.8, 1.6, -1.4];
  cards = IDS.map((id, i) => {
    const items = (ARCHIVE[id] || []).length ? ARCHIVE[id] : [{ src: '', w: 4, h: 5, caption: '' }];
    const els = items.map((it, k) => {
      const fig = document.createElement('figure');
      fig.className = k ? 'card extra' : 'card';
      fig.style.setProperty('--tilt', `${k ? TILT[(i + k * 3) % 11] * 2.2 : TILT[i]}deg`);
      fig.innerHTML = `${k ? '' : '<span class="tape" aria-hidden="true"></span>'}<div class="card-img" style="aspect-ratio:${it.w} / ${it.h}">${k ? '' : '<span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span>'}<span class="ph" aria-hidden="true">image</span></div>${k ? '' : '<figcaption><span class="cap"></span></figcaption>'}`;
      if (!k) fig.querySelector('.cap').textContent = it.caption;
      if (it.src) {
        fig.tabIndex = 0;
        fig.setAttribute('role', 'button');
        fig.setAttribute('aria-label', it.caption);
        const open = () => openLight(it);
        fig.addEventListener('click', open);
        fig.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      }
      fig.hidden = true;
      host.append(fig);
      return { el: fig, it };
    });
    return { els, loaded: false, p: list[i], w: anchors[i], a: 0 };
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

// Ephemera offsets round the main print, in units of its width.
const SPOT = [[-0.78, -0.42], [0.62, 0.5], [-0.7, 0.62]];

// Every frame: fade the cards of the station you stand at, pinned to their place in the scene.
export function frameWalk({ prog, vp, active, still, night }) {
  if (!hint) return;
  document.body.classList.toggle('walking', active);
  document.body.classList.toggle('night', night);
  bead.style.top = `${prog * 100}%`;
  let near = 0;
  stations.forEach((p, i) => { if (Math.abs(p - prog) < Math.abs(stations[near] - prog)) near = i; });
  marks.forEach((b, i) => { if (i === near) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  const W = innerWidth, H = innerHeight, phone = W < 700;
  for (const c of cards) {
    const target = active && !still ? 1 - sm(0.004, 0.014, Math.abs(prog - c.p)) : 0;
    c.a += (target - c.a) * 0.12;
    if (c.a < 0.01) { for (const { el } of c.els) if (!el.hidden) el.hidden = true; continue; }
    if (!c.loaded) load(c);
    const [x, y, z] = c.w;
    const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12], cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13], cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    if (cw <= 0.1) { for (const { el } of c.els) el.hidden = true; continue; }
    // Phones: the main print about a quarter of the width and its ephemera small, together under a fifth of the view.
    const base = phone ? Math.min(W * 0.27, 120) : Math.min(W * 0.17, 250);
    const s = Math.min(phone ? 1 : 1.12, Math.max(0.8, 4.2 / cw));
    const bw = base * s, half = bw / 2 + 16;
    const sx = Math.min(W - half - (phone ? 30 : 48), Math.max(half + bw * 0.5, (cx / cw * 0.5 + 0.5) * W));
    const sy = Math.min(H - half * 1.6 - 70, Math.max(half * 1.5 + 64, (0.5 - cy / cw * 0.5) * H));
    c.els.forEach(({ el }, k) => {
      const w = k ? bw * (phone ? 0.52 : 0.6) : bw;
      const [ox, oy] = k ? SPOT[(k - 1) % 3] : [0, 0];
      el.hidden = false;
      el.style.width = `${w.toFixed(1)}px`;
      el.style.zIndex = k ? 1 : 2;
      el.style.opacity = c.a.toFixed(3);
      el.style.transform = `translate(${(sx + ox * bw).toFixed(1)}px, ${(sy + oy * bw).toFixed(1)}px) translate(-50%, -50%) rotate(var(--tilt)) scale(${(0.96 + 0.04 * c.a).toFixed(3)})`;
    });
  }
}
