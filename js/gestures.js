// One gesture, two centuries. All text, credits and folded evidence remain available without script.
const page = document.querySelector('.ed-gestures');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

if (page) {
  const view = page.querySelector('.ge-print');
  const views = page.querySelectorAll('[data-view]');
  for (const button of views) {
    button.addEventListener('click', () => {
      view.dataset.view = button.dataset.view;
      for (const choice of views) choice.setAttribute('aria-pressed', String(choice === button));
    });
  }
  const plateSwitch = page.querySelector('.ge-plate .ge-switch');
  if (plateSwitch) plateSwitch.hidden = false;

  // Reading depth control for the seven gesture evidence disclosures.
  const notes = [...page.querySelectorAll('.ge-study details.more-in')];
  const presets = [...page.querySelectorAll('[data-depth]')];
  const syncDepth = () => {
    const allOpen = notes.length > 0 && notes.every((d) => d.open);
    const allClosed = notes.every((d) => !d.open);
    for (const preset of presets) {
      const depth = Number(preset.dataset.depth);
      preset.setAttribute('aria-pressed', String(depth === 0 ? allClosed : allOpen));
    }
  };
  for (const preset of presets) {
    preset.addEventListener('click', () => {
      const open = Number(preset.dataset.depth) > 0;
      for (const note of notes) note.open = open;
      syncDepth();
    });
  }
  for (const note of notes) note.addEventListener('toggle', syncDepth);
  syncDepth();
  const level = page.querySelector('.ge-level');
  if (level) level.hidden = false;

  // Open any closed ancestor <details> when a link or hash targets an id inside it.
  const openForHash = (hash, arriving = false) => {
    if (!hash || hash.length < 2) return;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch (e) { return; }
    const target = document.getElementById(id);
    if (!target) return;
    let opened = false;
    for (let el = target; el; el = el.parentElement) {
      if (el.tagName === 'DETAILS' && !el.open) { el.open = true; opened = true; }
    }
    // On arrival the browser may have opened the disclosure itself and scrolled before the page settled.
    if (opened || (arriving && target.closest('details'))) {
      syncDepth();
      requestAnimationFrame(() => target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' }));
    }
  };
  addEventListener('hashchange', () => openForHash(location.hash));
  page.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    openForHash(a.getAttribute('href'));
  });
  if (location.hash) document.fonts.ready.then(() => openForHash(location.hash, true));
}
