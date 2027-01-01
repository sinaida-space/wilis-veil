// Only the legacy GitHub Pages origin may initiate a redirect.
(() => {
  if (location.origin !== 'https://sinaida-space.github.io') return;
  const prefix = '/wilis-veil/';
  const suffix = location.pathname.startsWith(prefix)
    ? location.pathname.slice(prefix.length)
    : location.pathname === '/wilis-veil' ? '' : null;
  if (suffix === null) return;
  const pages = new Set(["another.html","auditorium.html","ballet-101.html","gestures.html","giselles.html","gramophone.html","index.html","lineage.html","on-watching-diary.html","on-watching-research.html","on-watching.html","perspectives.html","pit.html","premiere.html","privacy.html","remade.html","scorebook.html","sources.html","table.html","text.html","theatre.html","through-the-veil.html","versions.html","walk.html","wilis.html"]);
  const known = suffix === '' || pages.has(suffix);
  const target = new URL('https://wilis-veil.sinaida.eu/');
  if (known) {
    target.pathname = suffix === 'index.html' ? '/' : '/' + suffix;
    target.search = location.search;
    target.hash = location.hash;
  }
  document.querySelector('[data-destination]').href = target.href;
  location.replace(target.href);
})();
