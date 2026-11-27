// Variant A, the programme: the whole guide as a theatre playbill on paper. Each chapter is a row of the
// programme; pointing at a row (or scrolling to it on a phone) sets its picture as a halftone screen of ink dots.
import { CHAPTERS, UTIL } from './nav-map.js';
import { initFrame, overlay, renderHere, wireLinks, utilHTML } from './nav-frame.js';
import { initSearch } from './nav-search.js';
import { createPoints } from './nav-points.js';

const $ = (s, r = document) => r.querySelector(s);
const pb = $('#pb'), rows = $('.pb-rows'), fig = $('.pb-fig'), cap = fig.querySelector('figcaption'), img = fig.querySelector('img');
const openBtn = $('.nv-open'), hereEl = $('.nv-here');
let here = null;

function paint() {
  rows.innerHTML = CHAPTERS.map((c) => `<li class="pb-row" data-ch="${c.id}" style="--t: var(--tint-${c.tint})">
    <h2 class="pb-h">${c.title}</h2><p class="pb-line">${c.line}</p>
    <ul class="pb-items">${c.items.map((it) => `<li><a href="${it.href}">${it.t}${here && here.item === it ? '<em class="you" style="--t: var(--tint-' + c.tint + ')">You are here</em>' : ''}<span>${it.s}</span></a></li>`).join('')}</ul></li>`).join('');
}
document.querySelectorAll('.nv-util').forEach((u) => { u.innerHTML = utilHTML(UTIL); });

const pts = createPoints(fig.querySelector('canvas'), { mode: 'flat', cell: matchMedia('(max-width: 900px)').matches ? 4 : 6, active: () => ov.isOpen });
if (!pts) { fig.querySelector('canvas').hidden = true; img.hidden = false; }
let cur = null;
function setActive(id) {
  if (id === cur) return; cur = id;
  const c = CHAPTERS.find((x) => x.id === id);
  rows.querySelectorAll('.pb-row').forEach((r) => r.classList.toggle('on', r.dataset.ch === id));
  cap.textContent = c.pic.credit + '.';
  if (pts) pts.show(c.pic); else { img.src = c.pic.src; }
}
rows.addEventListener('pointerover', (e) => { const r = e.target.closest('.pb-row'); if (r) setActive(r.dataset.ch); });
rows.addEventListener('focusin', (e) => { const r = e.target.closest('.pb-row'); if (r) setActive(r.dataset.ch); });
// Phones: the row in the middle of the screen sets the picture.
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && matchMedia('(max-width: 900px)').matches) setActive(e.target.dataset.ch); }), { root: pb, rootMargin: '-55% 0px -40% 0px' });

const frame = initFrame({ frame: $('.nv-page'), fallback: null, onPage: (w) => { here = w; renderHere(hereEl, w); paint(); observe(); } });
const ov = overlay(pb, {
  onOpen: () => { openBtn.setAttribute('aria-expanded', 'true'); if (pts) pts.resize(); setActive(here && here.ch ? here.ch.id : CHAPTERS[0].id); },
  onClose: () => { openBtn.setAttribute('aria-expanded', 'false'); if (!frame.hasPage()) frame.go('index.html'); },
});
function observe() { io.disconnect(); rows.querySelectorAll('.pb-row').forEach((r) => io.observe(r)); }
paint(); observe();
wireLinks(pb, frame.go, () => ov.close());
openBtn.addEventListener('click', () => ov.open(openBtn));
$('.nv-mark').addEventListener('click', (e) => { e.preventDefault(); ov.open(); });
initSearch({ go: (h) => { if (ov.isOpen) ov.close(); frame.go(h); }, openers: [...document.querySelectorAll('.nv-search')] });
if (!frame.hasPage()) ov.open(); else renderHere(hereEl, { label: 'Wili’s Veil' });
// Je suis le spectre d'une rose que tu portais hier au bal.
