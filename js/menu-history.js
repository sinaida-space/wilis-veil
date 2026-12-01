// The site menu is a step in the browser history: opening it adds a step, Back closes it, Forward opens it again.
// A place chosen in the menu takes that step's place, so Back from there returns to the page itself.
export function menuHistory(menu, open, close) {
  if (!menu) return;
  let mine = false, going = null;
  const flagged = () => !!(history.state && history.state.menu);
  new MutationObserver(() => {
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
