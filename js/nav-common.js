// The plan and the chapter bar share one frame and one navigation history.
import { initFrame, overlay, renderHere, wireLinks } from './nav-frame.js';

export const $ = (s, r = document) => r.querySelector(s);
export function setup(opts) {
  const { onPage, onOpen, onClose } = opts;
  const el = $('#ov'), hereEl = $('.nv-here');
  let ov = null;
  const frame = initFrame({ allow: opts.allow, frame: $('.nv-page'), onPage: (w, path) => { renderHere(hereEl, w); if (onPage) onPage(w, path); },
    onHome: () => { if (ov && !ov.isOpen) ov.open(); }, onAway: () => { if (ov && ov.isOpen) ov.close(); } });
  ov = overlay(el, {
    canDismiss: frame.hasPage,
    onOpen: () => { frame.home(); if (onOpen) onOpen(); },
    onClose: () => { if (onClose) onClose(); frame.stay(); },
  });
  wireLinks(el, frame.go);
  if (hereEl) hereEl.addEventListener('click', () => ov.open(hereEl));
  $('.nv-mark').addEventListener('click', (e) => { e.preventDefault(); ov.open(); });
  // Opened without a page: the index is the start. The first draw waits a frame for the plan to initialise.
  if (!frame.hasPage()) setTimeout(() => ov.open(), 0);
  return { ov, frame };
}
export const youAreHere = (here, it) => (here && here.item && here.item.href === it.href ? '<em class="you">You are here</em>' : '');
// Je suis le spectre d'une rose que tu portais hier au bal.
