// The frame shared by the navigation prototypes: a real page of the site in an iframe under the variant's own
// navigation. The page's own header is hidden inside the frame so only the variant's navigation shows.
// ?p=another.html keeps the page in the address, so a prototype link can be shared.
import { whereIs } from './nav-map.js';

const HIDE = '.wv-top, header.shell .shell-brand, .pt-walk, #menu-open, header.shell #snd { display: none !important; }';

export function initFrame({ frame, fallback = 'another.html', onPage }) {
  const start = new URLSearchParams(location.search).get('p');
  const ok = (h) => /^[a-z0-9-]+\.html(#[\w-]*)?$/i.test(h || '');
  function go(href) {
    if (/^https?:/.test(href)) { open(href, '_blank', 'noopener'); return; }
    if (!ok(href)) return;
    const cur = frame.getAttribute('src') || '';
    // Same file, new hash: the page does not reload, so tell the variant at once.
    if (cur.split('#')[0] === href.split('#')[0] && href.includes('#')) { frame.contentWindow.location.hash = href.split('#')[1]; report(href); return; }
    frame.setAttribute('src', href);
  }
  function report(path) {
    const u = new URL(location.href); u.searchParams.set('p', path); history.replaceState(null, '', u);
    if (onPage) onPage(whereIs(path), path);
  }
  frame.addEventListener('load', () => {
    let path = frame.getAttribute('src');
    try {
      const d = frame.contentDocument, l = frame.contentWindow.location;
      path = l.pathname.replace(/^.*\//, '') + l.hash;
      const st = d.createElement('style'); st.textContent = HIDE; d.head.appendChild(st);
      frame.title = d.title || 'Page';
      frame.contentWindow.addEventListener('hashchange', () => { const L = frame.contentWindow.location; report(L.pathname.replace(/^.*\//, '') + L.hash); });
    } catch (e) { /* a page from elsewhere: leave it as it is */ }
    report(path);
  });
  if (ok(start)) frame.setAttribute('src', start); else if (fallback) frame.setAttribute('src', fallback);
  return { go, hasPage: () => !!frame.getAttribute('src') };
}

// "You are here" in the bar: the chapter's tint, the chapter, the page.
export function renderHere(el, w, chapterWord = (c) => c.title) {
  if (!el) return;
  const t = w.ch ? `var(--tint-${w.ch.tint})` : 'var(--paper)';
  el.style.setProperty('--t', t);
  el.innerHTML = w.ch ? `<i aria-hidden="true"></i><span class="vh">You are in </span>${chapterWord(w.ch)} · <b>${w.item.t}</b>`
    : `<i aria-hidden="true"></i><b>${w.label || 'Wili’s Veil'}</b>`;
}

// Links inside a variant's navigation open in the frame; the variant then closes its index.
export function wireLinks(root, go, after) {
  root.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;   // a link that opened something in place (a name's pages on the plan) stays put
    const a = e.target.closest('a[href]'); if (!a || !root.contains(a)) return;
    const h = a.getAttribute('href'); if (/^https?:/.test(h) || /^nav-/.test(h) || !/\.html(#|$)/.test(h)) return;
    e.preventDefault(); go(h); if (after) after(h);
  });
}
export const utilHTML = (UTIL) => UTIL.map((u) => `<li><a href="${u.href}"${u.ext ? ' target="_blank" rel="noopener"' : ''}>${u.t}</a></li>`).join('');

// A dialog that opens over everything: focus goes in, Escape and the close button bring it back.
export function overlay(el, { onOpen, onClose } = {}) {
  let last = null;
  const api = {
    open(from) { last = from || document.activeElement; el.hidden = false; void el.offsetWidth; el.classList.add('on'); document.documentElement.classList.add('nv-lock'); onOpen && onOpen(); (el.querySelector('[data-first]') || el.querySelector('a, button')).focus({ preventScroll: true }); },
    close() { el.classList.remove('on'); el.hidden = true; document.documentElement.classList.remove('nv-lock'); onClose && onClose(); if (last && last.focus) last.focus(); },
    get isOpen() { return !el.hidden; },
  };
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') api.close(); });
  el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => api.close()));
  return api;
}
// Je suis le spectre d'une rose que tu portais hier au bal.
