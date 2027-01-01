// From the other side: each open field has its own address, so it can be shared, reloaded and left with Back.
const fields = [...document.querySelectorAll('.bbp > li[id] > details')];
let quiet = 0;
const bring = (li, smooth) => requestAnimationFrame(() => requestAnimationFrame(() => li.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' })));
const follow = () => {
  const li = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const d = li && fields.includes(li.firstElementChild) ? li.firstElementChild : null;
  if (!d && !(location.hash && li)) fields.forEach((f) => { if (f.open) { quiet++; f.open = false; } });
  if (d && !d.open) { quiet++; d.open = true; }
  if (d) { bring(li, false); setTimeout(() => bring(li, false), 600); }   // again once the pictures above have their size
};
fields.forEach((d) => d.addEventListener('toggle', () => {
  // a closed field folds back into the grid; keep it on screen
  if (!d.open && !fields.some((f) => f.open)) setTimeout(() => { const r = d.parentElement.getBoundingClientRect(); if (r.top < 80 || r.top > innerHeight - 120) d.parentElement.scrollIntoView({ block: 'center' }); }, 120);
  if (quiet) { quiet--; return; }
  const h = '#' + d.parentElement.id;
  if (d.open) {
    if (location.hash !== h) { history.pushState({ field: 1 }, '', h); dispatchEvent(new Event('wv-address')); }
    bring(d.parentElement, true);
  }
  else if (location.hash === h && !fields.some((f) => f.open)) {
    if (history.state && history.state.field) history.back();
    else { history.replaceState(null, '', location.pathname + location.search); dispatchEvent(new Event('wv-address')); }
  }
}));
addEventListener('popstate', follow);
if (fields.length) {
  history.scrollRestoration = 'manual';
  if (location.hash) {
    if (document.readyState === 'complete') follow();
    else addEventListener('load', follow, { once: true });
  }
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
