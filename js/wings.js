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

// Je suis le spectre d'une rose que tu portais hier au bal.
