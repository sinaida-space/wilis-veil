// Scene and page changes as flats flown from the flies: the twelve columns of the grid drop in one after another,
// cover the view while it changes, and rise back up in the same order, like a set change in a ballet. Reduced motion:
// they appear and go without travel (css/main.css). Pages: a link to another page of the site closes the flats, the
// next page opens with them (a session flag carries the state across the load).
const N = 12, STEP = 26, IN = 320, OUT = 360;
let el = null;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function make(state = '') {
  if (el) return el;
  el = document.createElement('div');
  el.className = `wings ${state}`.trim(); el.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < N; i++) { const c = document.createElement('span'); c.style.setProperty('--i', i); el.append(c); }
  document.body.append(el);
  return el;
}
const wait = (ms) => new Promise((r) => setTimeout(r, reduced() ? 0 : ms));
export function wingsClose() { make(); void el.offsetWidth; el.className = 'wings in'; return wait(IN + N * STEP); }
export function wingsOpen() {
  if (!el) return Promise.resolve();
  el.className = 'wings shut'; void el.offsetWidth; el.className = 'wings out';
  return wait(OUT + N * STEP).then(() => { el.className = 'wings'; });
}

// Between pages.
try {
  if (sessionStorage.getItem('wv-wings')) {
    sessionStorage.removeItem('wv-wings');
    make('shut');
    // Modules run once the document is parsed, so the flats rise straight away instead of waiting for every image.
    requestAnimationFrame(() => requestAnimationFrame(() => wingsOpen()));
  }
} catch (e) { /* storage unavailable: pages simply load */ }
addEventListener('pageshow', (e) => { if (e.persisted && el) el.className = 'wings'; });   // back/forward cache: never stay shut
addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || a.target || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || !/\.html$|\/$/.test(u.pathname) || (u.pathname === location.pathname && u.hash)) return;
  e.preventDefault();
  try { sessionStorage.setItem('wv-wings', '1'); } catch (err) { /* fine without */ }
  wingsClose().then(() => { location.href = u.href; });
});

import { menuHistory, markMenu } from './menu-history.js';
// The site menu, one sheet on every page: Menu opens it, Close and Escape return to the button, Tab stays inside.
const menu = document.getElementById('menu'), menuBtn = document.getElementById('menu-open');
if (menu && menuBtn && !('own' in menu.dataset)) {   // the walk drives its own menu (js/main.js)
  const close = () => { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); document.documentElement.style.overflow = ''; menuBtn.focus({ preventScroll: true }); };
  const open = () => { markMenu(menu); menu.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); document.documentElement.style.overflow = 'hidden'; };
  menuHistory(menu, open, close);
  addEventListener('hashchange', () => markMenu(menu));
  menuBtn.addEventListener('click', () => { markMenu(menu); menu.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); document.documentElement.style.overflow = 'hidden'; menu.querySelector('.mn-title').focus({ preventScroll: true }); });
  menu.addEventListener('click', (e) => { if (e.target.closest('.mn-close')) close(); });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = [...menu.querySelectorAll('a, button')], first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === menu.querySelector('.mn-title'))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}

// Je suis le spectre d'une rose que tu portais hier au bal.
