// Variant F, contact sheet: every page of the guide as a tile on one Swiss grid. On wide screens the whole sheet
// is one picture in points (each tile's print drawn into its frame); pointing at a tile lifts its print to the full
// screen, leaving the sheet gathers it back. On phones the tiles carry small prints and the grid scrolls.
import { CHAPTERS, PAGES, tintRGB } from './nav-map.js';
import { createPoints } from './nav-points.js';
import { $, setup } from './nav-common.js';

const el = $('#ov'), grid = $('.cs-grid'), cap = $('.cs-cap');
const chap = (id) => CHAPTERS.find((c) => c.id === id);
const order = CHAPTERS.map((c) => c.id), pages = [...PAGES].sort((a, b) => order.indexOf(a.ch) - order.indexOf(b.ch));
let herePath = '', cur = null, back = 0;
function paint() {
  grid.querySelectorAll('.cs-tile').forEach((t) => t.remove());
  grid.insertAdjacentHTML('beforeend', pages.map((p, i) => `<a class="cs-tile${p.href === herePath ? ' here' : ''}" href="${p.href}" data-i="${i}" style="--t: var(--tint-${chap(p.ch).tint})"${p.href === herePath ? ' aria-current="page"' : ''}>
    <span class="cs-frame"><img data-src="${p.pic.src}" alt="" loading="lazy"></span><span class="cs-k">${chap(p.ch).title}</span><span class="cs-t">${p.t}</span></a>`).join(''));
  if (!wide()) grid.querySelectorAll('img[data-src]').forEach((im) => { im.src = im.dataset.src; });
}
const wide = () => matchMedia('(min-width: 900px)').matches;
paint();
const pts = wide() ? createPoints($('.cs-cv'), { mode: 'depth', depth: 0.7, gain: 1.3, points: 440, dur: 1300, yaw: 0.08, active: () => ov.isOpen }) : null;

// The sheet as one picture: each print drawn into its tile's frame, cut to fill it.
const images = new Map(), sc = document.createElement('canvas');
const load = (src) => images.get(src) || images.set(src, new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; })).get(src);
async function sheetPic() {
  const W = innerWidth, H = innerHeight, g = sc.getContext('2d');
  const ims = await Promise.all(pages.map((p) => load(p.pic.src)));
  sc.width = W; sc.height = H; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  grid.querySelectorAll('.cs-tile').forEach((t) => {
    const im = ims[+t.dataset.i], r = t.querySelector('.cs-frame').getBoundingClientRect();
    if (!im || r.width < 8 || r.height < 8) return;
    const s = Math.max(r.width / im.width, r.height / im.height), w = r.width / s, h = r.height / s;
    g.drawImage(im, (im.width - w) / 2, (im.height - h) / 2, w, h, r.left, r.top, r.width, r.height - 6);
  });
  return { canvas: sc, w: W, h: H, flat: true };
}
async function toSheet(how) { if (!pts) return; cur = null; el.classList.remove('peek'); grid.querySelectorAll('.cs-tile').forEach((t) => t.classList.remove('on')); cap.textContent = ''; pts.show(await sheetPic(), how || { dur: 1200 }); }
function toTile(i) {
  clearTimeout(back); if (!pts || i === cur) return; cur = i;
  const p = pages[i];
  el.classList.add('peek'); grid.querySelectorAll('.cs-tile').forEach((t) => t.classList.toggle('on', +t.dataset.i === i));
  cap.textContent = p.pic.credit + '.';
  pts.show({ ...p.pic, col: tintRGB(chap(p.ch).tint) });
}
grid.addEventListener('pointerover', (e) => { const t = e.target.closest('.cs-tile'); if (t) toTile(+t.dataset.i); });
grid.addEventListener('pointerleave', () => { back = setTimeout(() => toSheet(), 400); });
grid.addEventListener('focusin', (e) => { const t = e.target.closest('.cs-tile'); if (t) toTile(+t.dataset.i); });
grid.addEventListener('focusout', (e) => { if (!grid.contains(e.relatedTarget)) back = setTimeout(() => toSheet(), 300); });
el.addEventListener('pointermove', (e) => { if (pts) pts.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); });
addEventListener('resize', () => { if (ov.isOpen && cur === null) toSheet({ instant: true }); });

const { ov } = setup({
  onPage: (w, path) => { herePath = path; paint(); },
  onOpen: async () => { if (!pts) return; pts.resize(); await toSheet({ instant: true }); },
});
// Je suis le spectre d'une rose que tu portais hier au bal.
