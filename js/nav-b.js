// Variant B, the plan: the theatre where Giselle premiered, drawn in points and tilted in space, as the map of the
// whole guide. Each room holds one part of it; the room of the page you are on carries a "you are here" pin.
// The plan is a picture (aria-hidden); the list of rooms beside it is the navigation for keyboards and readers.
import { UTIL } from './nav-map.js';
import { initFrame, overlay, renderHere, wireLinks, utilHTML } from './nav-frame.js';
import { initSearch } from './nav-search.js';

const $ = (s, r = document) => r.querySelector(s);
const ROOMS = [
  { id: 'foyer', name: 'Foyer de la danse', s: 'Versions', tint: 'foyer', box: [30, 14, 110, 52],
    items: [{ t: 'The crystal', s: 'Every version in one turn', href: 'prism.html' }, { t: 'The Giselles', s: 'Dancers of the role', href: 'index.html#versions' }] },
  { id: 'archive', name: 'Archive', s: 'Readings and sources', tint: 'archive', box: [160, 14, 110, 52],
    items: [{ t: 'From the other side', s: 'Who tells the story', href: 'another.html' }, { t: 'Behind the story', s: 'Notes and the book', href: 'index.html#archive' }, { t: 'Read as text', s: 'The whole guide', href: 'text.html' }, { t: 'Sources', s: 'Every reference', href: 'sources.html' }] },
  { id: 'backstage', name: 'Backstage', s: 'Machinery', tint: 'backstage', box: [30, 76, 240, 40],
    items: [{ t: 'Machinery', s: 'Gas, traps and flying Wilis', href: 'index.html#backstage' }] },
  { id: 'stage', name: 'Stage', s: 'The story', tint: 'act1', box: [30, 124, 240, 150],
    items: [{ t: 'Act I', s: 'The village', href: 'index.html#act1' }, { t: 'Act II', s: 'The forest', href: 'index.html#act2' }, { t: 'Through the veil', s: 'Every star holds a note', href: 'theatre.html' }] },
  { id: 'pit', name: 'Orchestra pit', s: 'Adam’s score', tint: 'pit', box: [70, 282, 160, 18],
    items: [{ t: 'Adam’s score', s: 'The music of Giselle', href: 'index.html#pit' }] },
  { id: 'auditorium', name: 'Auditorium', s: 'Premiere night', tint: 'auditorium', path: 'M50 306L50 340A100 100 0 0 0 250 340L250 306Z', c: [150, 372],
    items: [{ t: 'Premiere night', s: '28 June 1841', href: 'index.html#auditorium' }, { t: 'The theatre', s: 'Salle Le Peletier', href: 'index.html#hall' }] },
  { id: 'vestibule', name: 'Vestibule', s: 'Before you go in', tint: 'act2', box: [80, 448, 140, 28],
    items: [{ t: 'Ballet 101', s: 'An evening at the ballet', href: 'ballet-101.html' }] },
  { id: 'rue', name: 'Rue Le Peletier', s: 'The lost theatre', tint: 'rue', box: [0, 486, 300, 26],
    items: [{ t: 'The lost theatre', s: 'The street and the fire', href: 'index.html#rue' }] },
];
const center = (r) => r.c || [r.box[0] + r.box[2] / 2, r.box[1] + r.box[3] / 2];
function roomOf(path) {
  const f = path.split('#')[0] || 'index.html';
  return ROOMS.find((r) => r.items.some((i) => i.href === path))
    || ROOMS.find((r) => r.items.some((i) => i.href === f && f !== 'index.html'))
    || (f === 'theatre.html' || f === 'index.html' ? ROOMS[3] : ROOMS[1]);
}

const mp = $('#mp'), stack = $('.mp-stack'), list = $('.mp-list'), openBtn = $('.nv-open'), hereEl = $('.nv-here');
let herePath = '', hereRoom = null;

function svg(layer) {
  const shapes = ROOMS.map((r) => {
    const d = r.path || `M${r.box[0]} ${r.box[1]}h${r.box[2]}v${r.box[3]}h${-r.box[2]}Z`, [cx, cy] = center(r);
    return `<g class="mp-room${hereRoom === r ? ' here' : ''}" data-room="${r.id}" style="--t: var(--tint-${r.tint})"><path class="fill" d="${d}" fill="url(#mp-dots${layer})"/><path class="edge" d="${d}"/><text x="${cx}" y="${cy + 3}" text-anchor="middle">${r.name}</text></g>`;
  }).join('');
  const [px, py] = hereRoom ? center(hereRoom) : [0, 0];
  const pin = hereRoom ? `<g class="pin"><circle class="ring" cx="${px}" cy="${py - 14}" r="3"/><circle cx="${px}" cy="${py - 14}" r="3"/></g>` : '';
  return `<svg viewBox="0 0 300 520"${layer < 2 ? ' style="pointer-events:none"' : ''}><defs><pattern id="mp-dots${layer}" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="0.8" fill="currentColor"/></pattern></defs>${shapes}${pin}</svg>`;
}
function paint() {
  stack.innerHTML = svg(0) + svg(1) + svg(2);
  list.innerHTML = ROOMS.map((r) => `<section class="mp-li" data-room="${r.id}" style="--t: var(--tint-${r.tint})"><h2>${r.name}</h2><p>${r.s}</p><ul>${r.items.map((i) => `<li><a href="${i.href}">${i.t}${i.href === herePath ? `<em class="you">You are here</em>` : ''}</a></li>`).join('')}</ul></section>`).join('');
}
document.querySelectorAll('.nv-util').forEach((u) => { u.innerHTML = utilHTML(UTIL); });
function setActive(id) {
  stack.querySelectorAll('.mp-room').forEach((g) => g.classList.toggle('on', g.dataset.room === id));
  list.querySelectorAll('.mp-li').forEach((s) => s.classList.toggle('on', s.dataset.room === id));
}
stack.addEventListener('pointerover', (e) => { const g = e.target.closest('.mp-room'); if (g) setActive(g.dataset.room); });
stack.addEventListener('click', (e) => {
  const g = e.target.closest('.mp-room'); if (!g) return;
  const s = list.querySelector(`[data-room="${g.dataset.room}"]`);
  s.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  s.querySelector('a').focus({ preventScroll: true });
});
list.addEventListener('pointerover', (e) => { const s = e.target.closest('.mp-li'); if (s) setActive(s.dataset.room); });
list.addEventListener('focusin', (e) => { const s = e.target.closest('.mp-li'); if (s) setActive(s.dataset.room); });
// The plan leans a little toward the pointer.
const st = $('.mp-stage');
st.addEventListener('pointermove', (e) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  stack.style.setProperty('--rz', `${-24 + x * 14}deg`); stack.style.setProperty('--rx', `${52 - y * 12}deg`);
});
st.addEventListener('pointerleave', () => { stack.style.removeProperty('--rz'); stack.style.removeProperty('--rx'); });

const frame = initFrame({ frame: $('.nv-page'), fallback: null, onPage: (w, path) => {
  herePath = path; hereRoom = roomOf(path); paint(); setActive(hereRoom.id);
  hereEl.style.setProperty('--t', `var(--tint-${hereRoom.tint})`);
  const it = hereRoom.items.find((i) => i.href === path) || hereRoom.items.find((i) => i.href === path.split('#')[0]);
  hereEl.innerHTML = `<i aria-hidden="true"></i><span class="vh">You are in </span>${hereRoom.name} · <b>${it ? it.t : (w.label || hereRoom.s)}</b>`;
} });
const ov = overlay(mp, {
  onOpen: () => { openBtn.setAttribute('aria-expanded', 'true'); if (hereRoom) setActive(hereRoom.id); },
  onClose: () => { openBtn.setAttribute('aria-expanded', 'false'); if (!frame.hasPage()) frame.go('index.html'); },
});
paint();
wireLinks(mp, frame.go, () => ov.close());
openBtn.addEventListener('click', () => ov.open(openBtn));
$('.nv-mark').addEventListener('click', (e) => { e.preventDefault(); ov.open(); });
initSearch({ go: (h) => { if (ov.isOpen) ov.close(); frame.go(h); }, openers: [...document.querySelectorAll('.nv-search')] });
if (!frame.hasPage()) ov.open();
void renderHere;
// Je suis le spectre d'une rose que tu portais hier au bal.
