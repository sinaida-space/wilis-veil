// What every chapter-index prototype (E to H) shares: the frame with the real page, the index as a dialog over it,
// the utilities, search and the bar's "you are here". Each variant passes its own drawing.
import { UTIL } from './nav-map.js';
import { initFrame, overlay, renderHere, wireLinks, utilHTML } from './nav-frame.js';
import { initSearch } from './nav-search.js';

export const $ = (s, r = document) => r.querySelector(s);
export function setup(opts) {
  const { onPage, onOpen, onClose } = opts;
  const el = $('#ov'), openBtn = $('.nv-open'), hereEl = $('.nv-here');
  document.querySelectorAll('.nv-util').forEach((u) => { u.innerHTML = utilHTML(UTIL); });
  let ov = null;
  const frame = initFrame({ frame: $('.nv-page'), fallback: null, onPage: (w, path) => { renderHere(hereEl, w); if (onPage) onPage(w, path); },
    onHome: () => { if (ov && !ov.isOpen) ov.open(); }, onAway: () => { if (ov && ov.isOpen) ov.close(); } });
  ov = overlay(el, {
    onOpen: () => { frame.home(); if (openBtn) openBtn.setAttribute('aria-expanded', 'true'); if (onOpen) onOpen(); },
    onClose: () => { if (openBtn) openBtn.setAttribute('aria-expanded', 'false'); if (onClose) onClose(); if (!frame.hasPage()) frame.go('index.html'); else frame.stay(); },
  });
  wireLinks(el, frame.go, () => ov.close());
  if (openBtn) openBtn.addEventListener('click', () => ov.open(openBtn));
  if (hereEl) hereEl.addEventListener('click', () => ov.open(hereEl));
  $('.nv-mark').addEventListener('click', (e) => { e.preventDefault(); ov.open(); });
  const search = opts.ownSearch ? null : initSearch({ go: (h) => { frame.go(h); if (ov.isOpen) ov.close(); }, openers: [...document.querySelectorAll('.nv-search')] });
  // Opened without a page: the index is the start. The first draw waits a frame so the variant can set up.
  if (!frame.hasPage()) setTimeout(() => ov.open(), 0);
  return { ov, frame, search };
}
export const youAreHere = (here, it) => (here && here.item && here.item.href === it.href ? '<em class="you">You are here</em>' : '');
// Je suis le spectre d'une rose que tu portais hier au bal.
