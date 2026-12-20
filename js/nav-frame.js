// The frame shared by the navigation prototypes: a real page of the site in an iframe under the variant's own
// navigation. The page's own header is hidden inside the frame so only the variant's navigation shows.
// ?p=another.html keeps the page in the address, so a prototype link can be shared.
import { whereIs } from './nav-map.js';
import { createPageTransition } from './page-transition.js';

const HIDE = '.wv-top, header.shell, header.shell::before, .pt-walk, #menu-open { display: none !important; }';

export function initFrame({ frame, fallback = 'another.html', onPage, onHome, onAway }) {
  const rawStart = new URLSearchParams(location.search).get('p');
  const start = rawStart ? rawStart.replace(/\?[^#]*/, '') : null;
  const ok = (h) => /^[a-z0-9-]+\.html(#[\w/-]*)?$/i.test(h || '');   // a hash may carry a step (#backstage/1720-…)
  const canon = document.querySelector('link[rel="canonical"]');
  const syncCanonical = (p) => { if (canon) canon.href = new URL(p ? p.split('#')[0] : './', location.href).href; };
  const url = (p) => { const u = new URL(location.href); if (p) u.searchParams.set('p', p); else u.searchParams.delete('p'); return u; };
  const pageTr = createPageTransition(frame);
  // The browser's back and forward: every page opened from the index or a link is one step in the history; the index
  // itself is a step too. The frame is moved with location.replace, so it adds no steps of its own.
  function show(href, { animate = false } = {}) {
    const cur = frame.dataset.src || frame.getAttribute('src') || '';
    if (cur.split('#')[0] === href.split('#')[0] && href.includes('#') && frame.contentWindow) {
      try { frame.contentWindow.location.replace(href); report(href); return; } catch (e) { /* not loaded yet */ }
    }
    const doSwap = () => {
      frame.dataset.src = href;   // the page in the frame; changing the src attribute itself would add a step to the history
      try { frame.contentWindow.location.replace(new URL(href, location.href).href); return; } catch (e) { /* no window yet: the src does it */ }
      frame.setAttribute('src', href);
    };
    if (animate && cur) {
      const dest = whereIs(href);
      const tintVar = dest && dest.ch ? `var(--tint-${dest.ch.tint})` : 'var(--paper)';
      pageTr.run(tintVar, doSwap);
    } else {
      doSwap();
    }
  }
  function go(href) {
    if (/^https?:/.test(href)) { open(href, '_blank', 'noopener'); return; }
    if (!ok(href)) return;
    if (href === cur && !(history.state && history.state.home)) {
      if (onAway) onAway();
      return;
    }
    history.pushState({ p: href }, '', url(href));
    show(href, { animate: true });
    if (onAway) onAway();
  }
  let cur = null;   // the page the frame shows now
  function report(path) {
    cur = path;
    history.replaceState({ p: path }, '', url(path));
    syncCanonical(path);
    if (onPage) onPage(whereIs(path), path);
  }
  addEventListener('popstate', (e) => {
    const p = e.state && e.state.p;
    if (p && ok(p)) { if (p !== cur) show(p); if (onAway) onAway(); } else if (onHome) onHome();   // back from the menu to the same page: it stays as it is
  });
  frame.addEventListener('load', () => {
    pageTr.onFrameLoaded();
    let path = frame.dataset.src || frame.getAttribute('src');
    try {
      const d = frame.contentDocument, w = frame.contentWindow, l = w.location;
      path = l.pathname.replace(/^.*\//, '') + l.hash;
      d.documentElement.classList.add('in-shell');
      const st = d.createElement('style'); st.textContent = HIDE; d.head.appendChild(st);
      if (window.WVVeilFX && typeof window.WVVeilFX.attachDocument === 'function') window.WVVeilFX.attachDocument(d, w);
      frame.setAttribute('title', d.title || 'Wili’s Veil page');
      frame.setAttribute('aria-label', d.title || 'Page');
      w.addEventListener('hashchange', () => { const L = w.location; report(L.pathname.replace(/^.*\//, '') + L.hash); });
      w.addEventListener('wv-address', () => { const L = w.location; report(L.pathname.replace(/^.*\//, '') + L.hash); });   // a window over the page moved the address (js/more.js)
      // A link inside the page to another page of the guide is a step in the history too.
      d.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank') return;
        const h = a.getAttribute('href'); if (!ok(h)) return;
        if (h.split('#')[0] === l.pathname.replace(/^.*\//, '')) {
          if (!h.includes('#')) { e.preventDefault(); w.scrollTo({ top: 0, behavior: 'smooth' }); }
          return;
        }
        e.preventDefault(); go(h);
      });
    } catch (e) { /* a page from elsewhere: leave it as it is */ }
    if (history.state && history.state.home) {
      cur = path;
      if (onPage) onPage(whereIs(path), path);
    } else if (path && !(history.state && history.state.p === path)) {
      report(path);
    } else {
      cur = path;
      if (onPage) onPage(whereIs(path), path);
    }
  });
  if (ok(start)) { history.replaceState({ p: start }, '', url(start)); syncCanonical(start); frame.dataset.src = start; frame.setAttribute('src', start); }
  else { history.replaceState({ home: 1 }, '', url(null)); syncCanonical(null); if (fallback) { frame.dataset.src = fallback; frame.setAttribute('src', fallback); } }
  return { go, hasPage: () => !!(frame.dataset.src || frame.getAttribute('src')), home: () => { if (!(history.state && history.state.home)) history.pushState({ home: 1 }, '', url(null)); },
    // The menu closed without a choice: its step in the history goes, so the address names the page again.
    stay: () => { if (history.state && history.state.home && cur) history.back(); } };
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
  let hideTimer = 0;
  let openState = false;
  const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const api = {
    open(from) {
      clearTimeout(hideTimer);
      openState = true;
      last = from || document.activeElement;
      el.hidden = false;
      void el.offsetWidth;
      el.classList.add('on');
      document.documentElement.classList.add('nv-lock');
      onOpen && onOpen();
      (el.querySelector('[data-first]') || el.querySelector('a, button')).focus({ preventScroll: true });
    },
    close() {
      clearTimeout(hideTimer);
      openState = false;
      el.classList.remove('on');
      document.documentElement.classList.remove('nv-lock');
      onClose && onClose();
      if (last && last.focus) last.focus();
      if (reduced()) {
        el.hidden = true;
      } else {
        hideTimer = setTimeout(() => { if (!openState) el.hidden = true; }, 560);
      }
    },
    get isOpen() { return openState; },
  };
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') api.close(); });
  el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => api.close()));
  return api;
}
// Je suis le spectre d'une rose que tu portais hier au bal.
