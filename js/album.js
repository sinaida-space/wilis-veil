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

  // The cards: built once, hidden until their station.
  const host = $('cards');
  cards = IDS.map((id, i) => {
    const a = ARCHIVE[id] || {}, fig = document.createElement('figure');
    fig.className = 'card';
    fig.style.setProperty('--tilt', `${[-2.4, 1.8, -1.2, 2.6, -2, 1.4, -1.6, 2.2, -2.8, 1.6, -1.4][i]}deg`);
    fig.innerHTML = '<span class="tape" aria-hidden="true"></span><div class="card-img"><span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span><span class="ph" aria-hidden="true">image</span></div><figcaption><span class="cap"></span><span class="cred"></span></figcaption>';
    fig.querySelector('.cap').textContent = a.caption || '';
    fig.querySelector('.cred').textContent = a.credit || '';
    fig.hidden = true;
    host.append(fig);
    return { el: fig, id, src: a.src, alt: a.caption || '', loaded: false, p: list[i], w: anchors[i], a: 0 };
  });
}

function load(c) {
  c.loaded = true;
  if (!c.src) return;
  const img = new Image();
  img.decoding = 'async';
  img.loading = 'lazy';
  img.alt = c.alt;
  img.onload = () => { c.el.querySelector('.card-img').classList.add('has'); };
  img.src = c.src;
  c.el.querySelector('.card-img').prepend(img);
}

// Every frame: fade the card of the station you stand at, pinned to its place in the scene.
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
    if (c.a < 0.01) { if (!c.el.hidden) c.el.hidden = true; continue; }
    if (!c.loaded) load(c);
    const [x, y, z] = c.w;
    const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12], cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13], cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    if (cw <= 0.1) { c.el.hidden = true; continue; }
    const base = phone ? Math.min(W * 0.34, 150) : Math.min(W * 0.2, 280);
    const s = Math.min(phone ? 1 : 1.15, Math.max(0.75, 4.2 / cw));
    const half = base * s / 2 + 16;
    const sx = Math.min(W - half - (phone ? 28 : 44), Math.max(half, (cx / cw * 0.5 + 0.5) * W));
    const sy = Math.min(H - half * 1.4 - 70, Math.max(half * 1.2 + 60, (0.5 - cy / cw * 0.5) * H));
    c.el.hidden = false;
    c.el.style.width = `${base}px`;
    c.el.style.opacity = c.a.toFixed(3);
    c.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%) rotate(var(--tilt)) scale(${(s * (0.96 + 0.04 * c.a)).toFixed(3)})`;
  }
}
