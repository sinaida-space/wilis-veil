// The chapter page keeps its own links and history inside the shared site frame.
import { whereIs } from './nav-map.js';
import { createPageTransition } from './page-transition.js';

const HIDE = '.wv-top, header.shell, header.shell::before, .pt-walk, #menu-open { display: none !important; }';

export function initFrame({ frame, onPage, onHome, onAway, allow }) {
  const rawStart = new URLSearchParams(location.search).get('p');
  const start = rawStart ? rawStart.replace(/\?[^#]*/, '') : null;
  const home = (h) => /^index\.html(#|$)/i.test(h);
  const ok = (h) => !home(h) && /^[a-z0-9-]+\.html(#[\w/-]*)?$/i.test(h || '');
  const canon = document.querySelector('link[rel="canonical"]');
  const syncCanonical = (p) => { if (canon) canon.href = new URL(p ? p.split('#')[0] : './', location.href).href; };
  const url = (p) => { const u = new URL(location.href); if (p) u.searchParams.set('p', p); else u.searchParams.delete('p'); return u; };
  const pageTr = createPageTransition(frame);
  // The browser's back and forward: every page opened from the index or a link is one step in the history; the index
  // itself is a step too. The frame is moved with location.replace, so it adds no steps of its own.
  function show(href, { animate = false } = {}) {
    const previous = frame.dataset.src || frame.getAttribute('src') || '';
    if (previous.split('#')[0] === href.split('#')[0] && href.includes('#') && frame.contentWindow) {
      try { frame.contentWindow.location.replace(href); report(href); return; } catch (e) { /* not loaded yet */ }
    }
    const doSwap = () => {
      cur = href;   // Back can arrive while the new document is still loading
      frame.dataset.src = href;   // the page in the frame; changing the src attribute itself would add a step to the history
      try {
        // A fragment jump back into the visible document alone leaves a pending navigation alive.
        frame.contentWindow.stop();
        frame.contentWindow.location.replace(new URL(href, location.href).href);
        return;
      } catch (e) { /* no window yet: the src does it */ }
      frame.setAttribute('src', href);
    };
    if (animate && previous) {
      const dest = whereIs(href);
      const tintVar = dest && dest.ch ? `var(--tint-${dest.ch.tint})` : 'var(--paper)';
      pageTr.run(tintVar, doSwap);
    } else {
      doSwap();
    }
  }
  function go(href) {
    if (/^https?:/.test(href)) { open(href, '_blank', 'noopener'); return; }
    if (home(href)) { if (onHome) onHome(); return; }
    if (!ok(href) || (allow && !allow(href))) return false;
    if (href === cur && !(history.state && history.state.home)) {
      // A bookmark may name the current URL after the reader has scrolled past it.
      const id = href.split('#')[1];
      if (id) frame.contentDocument?.getElementById(id)?.scrollIntoView();
      else frame.contentWindow?.scrollTo(0, 0);
      if (onAway) onAway();
      return;
    }
    history.pushState({ p: href }, '', url(href));
    syncCanonical(href);
    show(href, { animate: true });
    if (onAway) onAway();
  }
  let cur = null;   // the frame's current or in-flight destination
  function report(path) {
    cur = path;
    history.replaceState({ p: path }, '', url(path));
    syncCanonical(path);
    if (onPage) onPage(whereIs(path), path);
  }
  addEventListener('popstate', (e) => {
    pageTr.cancel();
    const p = e.state && e.state.p;
    syncCanonical(ok(p) ? p : null);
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
        const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target) return;
        // External records cannot be displayed inside the guide's same-origin frame.
        if (/^https?:$/.test(a.protocol) && a.origin !== location.origin) {
          a.relList.add('noopener');
          a.target = '_blank';
          return;
        }
        const h = a.getAttribute('href');
        if (home(h)) { e.preventDefault(); go(h); return; }
        if (!ok(h)) return;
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
  else { history.replaceState({ home: 1 }, '', url(null)); syncCanonical(null); }
  return { go, hasPage: () => !!(frame.dataset.src || frame.getAttribute('src')), home: () => {
    pageTr.cancel();
    syncCanonical(null);
    if (!history.state?.home) history.pushState({ home: 1, overPage: true }, '', url(null));
  },
    // Only an index opened over a page has a previous entry we can safely return to.
    stay: () => {
      if (!history.state?.home || !cur) return;
      if (history.state.overPage) history.back();
      else report(cur);
    } };
}

// "You are here" in the bar: the chapter's tint, the chapter, the page.
export function renderHere(el, w) {
  if (!el) return;
  const t = w.ch ? `var(--tint-${w.ch.tint})` : 'var(--paper)';
  el.style.setProperty('--t', t);
  el.innerHTML = w.ch ? `<i aria-hidden="true"></i><span class="vh">You are in </span>${w.ch.title} · <b>${w.item.t}</b>`
    : `<i aria-hidden="true"></i><b>${w.label || 'Wili’s Veil'}</b>`;
}

// The frame closes the plan only after navigation succeeds.
export function wireLinks(root, go) {
  root.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;   // a link that opened something in place (a name's pages on the plan) stays put
    const a = e.target.closest('a[href]'); if (!a || !root.contains(a)) return;
    const h = a.getAttribute('href'); if (/^https?:/.test(h) || /^nav-/.test(h) || !/\.html(#|$)/.test(h)) return;
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(h);
  });
}

// A dialog that opens over everything: focus goes in, Escape and the close button bring it back.
export function overlay(el, { onOpen, onClose, canDismiss } = {}) {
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
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (!canDismiss || canDismiss())) api.close(); });
  el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => api.close()));
  return api;
}
// Je suis le spectre d'une rose que tu portais hier au bal.
