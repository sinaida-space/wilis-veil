// Variant C, chapters: five chapters in large type over a picture made of points of light at its depth.
// Pointing at a chapter (or tapping it) re-forms the points into that chapter's picture; its pages open beneath.
import { CHAPTERS, UTIL } from './nav-map.js';
import { initFrame, overlay, renderHere, wireLinks, utilHTML } from './nav-frame.js';
import { initSearch } from './nav-search.js';
import { createPoints } from './nav-points.js';

const $ = (s, r = document) => r.querySelector(s);
const ci = $('#ci'), list = $('.ci-list'), credit = $('.ci-credit'), img = $('.ci-img');
const openBtn = $('.nv-open'), hereEl = $('.nv-here');
let here = null, cur = null;

function paint() {
  list.innerHTML = CHAPTERS.map((c) => `<li class="ci-ch${c.id === cur ? ' on' : ''}" data-ch="${c.id}" style="--t: var(--tint-${c.tint})">
    <button type="button" class="ci-t" aria-expanded="${c.id === cur}" aria-controls="ci-s-${c.id}">${c.title}</button>
    <div class="ci-sub" id="ci-s-${c.id}"><div><p class="ci-line">${c.line}</p><ul>${c.items.map((it) => `<li><a href="${it.href}">${it.t}${here && here.item === it ? '<em class="you">You are here</em>' : ''}<span>${it.s}</span></a></li>`).join('')}</ul></div></div></li>`).join('');
}
document.querySelectorAll('.nv-util').forEach((u) => { u.innerHTML = utilHTML(UTIL); });

const pts = createPoints($('.ci-cv'), { mode: 'depth', depth: 1.1, scale: 1.04, gain: 1.15, active: () => ov.isOpen });
if (!pts) { $('.ci-cv').hidden = true; img.hidden = false; }
function setActive(id) {
  if (id === cur) return; cur = id;
  const c = CHAPTERS.find((x) => x.id === id);
  list.querySelectorAll('.ci-ch').forEach((li) => { const on = li.dataset.ch === id; li.classList.toggle('on', on); li.querySelector('.ci-t').setAttribute('aria-expanded', on); });
  credit.textContent = c.pic.credit + '.';
  if (pts) pts.show(c.pic); else img.src = c.pic.src;
}
const fine = matchMedia('(hover: hover)');
list.addEventListener('pointerover', (e) => { const li = e.target.closest('.ci-ch'); if (li && fine.matches) setActive(li.dataset.ch); });
list.addEventListener('click', (e) => { const b = e.target.closest('.ci-t'); if (b) setActive(b.closest('.ci-ch').dataset.ch); });
list.addEventListener('focusin', (e) => { const b = e.target.closest('.ci-t'); if (b) setActive(b.closest('.ci-ch').dataset.ch); });
list.addEventListener('keydown', (e) => {
  const b = e.target.closest('.ci-t'); if (!b || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
  const ts = [...list.querySelectorAll('.ci-t')], i = ts.indexOf(b), n = ts[i + (e.key === 'ArrowDown' ? 1 : -1)];
  if (n) { e.preventDefault(); n.focus(); }
});
ci.addEventListener('pointermove', (e) => { if (pts) pts.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); });
// Phones: the tilt of the phone leans the picture (only where motion needs no permission prompt).
addEventListener('deviceorientation', (e) => { if (pts && e.gamma != null && ov.isOpen) pts.pointer(Math.max(-1, Math.min(1, e.gamma / 30)), Math.max(-1, Math.min(1, (e.beta - 45) / 30))); });

const frame = initFrame({ frame: $('.nv-page'), fallback: null, onPage: (w) => { here = w; renderHere(hereEl, w); paint(); } });
const ov = overlay(ci, {
  onOpen: () => { openBtn.setAttribute('aria-expanded', 'true'); if (pts) pts.resize(); const id = here && here.ch ? here.ch.id : CHAPTERS[0].id; cur = null; setActive(id); CHAPTERS.forEach((c) => pts && pts.preload(c.pic)); },
  onClose: () => { openBtn.setAttribute('aria-expanded', 'false'); if (!frame.hasPage()) frame.go('index.html'); },
});
paint();
wireLinks(ci, frame.go, () => ov.close());
openBtn.addEventListener('click', () => ov.open(openBtn));
$('.nv-mark').addEventListener('click', (e) => { e.preventDefault(); ov.open(); });
initSearch({ go: (h) => { if (ov.isOpen) ov.close(); frame.go(h); }, openers: [...document.querySelectorAll('.nv-search')] });
if (!frame.hasPage()) ov.open();
// Je suis le spectre d'une rose que tu portais hier au bal.
