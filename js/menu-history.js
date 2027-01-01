// The menu and the breadcrumb share one destination for each nested route.
export function menuTarget(path) {
  const [file, fragment = ''] = path.split('#');
  const hash = fragment.split('/')[0];
  if (file === 'on-watching-research.html') return 'on-watching.html';
  if (file === 'sources.html' && hash.startsWith('reading-')) return 'sources.html#reading-by-topic';
  if (file === 'theatre.html') {
    const scene = Number(hash.match(/^scene-(\d+)$/)?.[1]);
    return 'theatre.html#scene-' + (scene >= 8 ? 8 : 1);
  }
  if (file === 'walk.html') {
    if (hash.startsWith('essay-') && hash !== 'essay-smith') return 'walk.html#archive';
    if (hash === 'act2') return 'theatre.html#scene-8';
    if (hash === 'pit') return 'pit.html';
    if (hash === 'versions') return 'versions.html';
    if (hash === 'auditorium') return 'auditorium.html';
    if (['hall', 'rue', 'backstage', 'archive', 'lifar', 'essay-smith'].includes(hash)) return file + '#' + hash;
    return 'theatre.html#scene-1';
  }
  return file;
}

// Pages omitted from the site menu still keep their own breadcrumb under their chapter.
const BREADCRUMB_TITLE = {
  'on-watching-research.html': 'The research',
};

export function breadcrumbFor(path, where) {
  if (!path || !where || !where.ch) return where;
  const file = path.split('#')[0].replace(/^.*\//, '');
  const title = BREADCRUMB_TITLE[file];
  if (!title) return where;
  return { ...where, item: { ...where.item, t: title, href: file }, label: title };
}

// Mark the active link inside the menu using pathname + hash (or ?p= on index.html).
export function markMenu(menu) {
  if (!menu) return;
  const p = new URLSearchParams(location.search).get('p');
  const raw = p || ((location.pathname.replace(/^.*\//, '') || 'index.html') + location.hash);
  const target = menuTarget(raw);
  const links = [...menu.querySelectorAll('a[href]')];
  const active = links.find((a) => a.getAttribute('href') === target);
  links.forEach((a) => {
    if (a === active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

// The site menu is a step in the browser history: opening it adds a step, Back closes it, Forward opens it again.
// A place chosen in the menu takes that step's place, so Back from there returns to the page itself.
export function menuHistory(menu, open, close) {
  if (!menu) return;
  markMenu(menu);
  let mine = false, going = null;
  const flagged = () => !!(history.state && history.state.menu);
  new MutationObserver(() => {
    if (!menu.hidden) markMenu(menu);
    if (!menu.hidden && !mine) { mine = true; if (!flagged()) history.pushState({ ...(history.state || {}), menu: 1 }, ''); }
    else if (menu.hidden && mine) { mine = false; if (flagged()) history.back(); }
  }).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('popstate', () => {
    if (going) { const el = going; going = null; setTimeout(() => el.click(), 0); return; }   // the menu step is gone: now follow the choice
    if (mine && !flagged()) { mine = false; close(); }
    else if (!mine && flagged()) { mine = true; open(); }
  });
  menu.addEventListener('click', (e) => {
    const el = e.target.closest('a[href], [data-go]');
    if (!el || !mine || !flagged() || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (el.matches('a') && (el.target === '_blank' || new URL(el.href, location.href).origin !== location.origin)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    going = el; mine = false; close(); history.back();
  }, true);
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
