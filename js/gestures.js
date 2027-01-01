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
  const findTarget = (hash) => {
    if (!hash || hash.length < 2) return null;
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) { return null; }
  };
  const openAncestors = (target) => {
    let opened = false;
    for (let el = target; el; el = el.parentElement) {
      if (el.tagName === 'DETAILS' && !el.open) { el.open = true; opened = true; }
    }
    if (opened || target.closest('details')) syncDepth();
    return opened;
  };
  const openForHash = (hash) => {
    const target = findTarget(hash);
    if (!target) return;
    if (openAncestors(target)) {
      requestAnimationFrame(() => target.scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth', block: 'start' }));
    }
  };
  addEventListener('hashchange', () => openForHash(location.hash));
  page.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    openForHash(a.getAttribute('href'));
  });
  // Keep any initial hash target in view while images, fonts and controls finish settling, until the reader scrolls.
  const initialTarget = findTarget(location.hash);
  if (initialTarget) {
    openAncestors(initialTarget);
    const scroller = document.scrollingElement || document.documentElement;
    let active = true;
    let aligning = false;
    let raf = 0;
    let ro = null;
    let lastY = scroller.scrollTop;
    let lastHeight = scroller.scrollHeight;
    let alignedTop = initialTarget.getBoundingClientRect().top;
    const onKey = (e) => {
      if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) stop();
    };
    const onScroll = () => {
      if (!aligning && Math.abs(scroller.scrollTop - lastY) > 2 && scroller.scrollHeight === lastHeight) stop();
    };
    const stop = () => {
      if (!active) return;
      active = false;
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      removeEventListener('wheel', stop, true);
      removeEventListener('touchmove', stop, true);
      removeEventListener('pointerdown', stop, true);
      removeEventListener('keydown', onKey, true);
      removeEventListener('scroll', onScroll, true);
      removeEventListener('hashchange', stop);
    };
    const align = () => {
      if (!active) return;
      aligning = true;
      initialTarget.scrollIntoView({ behavior: 'instant', block: 'start' });
      lastY = scroller.scrollTop;
      lastHeight = scroller.scrollHeight;
      alignedTop = initialTarget.getBoundingClientRect().top;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { aligning = false; });
    };
    addEventListener('wheel', stop, { passive: true, capture: true });
    addEventListener('touchmove', stop, { passive: true, capture: true });
    addEventListener('pointerdown', stop, { passive: true, capture: true });
    addEventListener('keydown', onKey, true);
    addEventListener('scroll', onScroll, { passive: true, capture: true });
    addEventListener('hashchange', stop, { once: true });
    align();
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(() => {
        if (!active) return;
        if (Math.abs(initialTarget.getBoundingClientRect().top - alignedTop) > 2) {
          align();
        } else {
          lastY = scroller.scrollTop;
          lastHeight = scroller.scrollHeight;
        }
      });
      ro.observe(page);
      if (document.body && document.body !== page) ro.observe(document.body);
    }
    const loaded = new Promise((done) => (document.readyState === 'complete' ? done() : addEventListener('load', done, { once: true })));
    Promise.all([loaded, document.fonts ? document.fonts.ready : Promise.resolve()]).then(() => {
      if (active) requestAnimationFrame(align);
    });
  }
}
