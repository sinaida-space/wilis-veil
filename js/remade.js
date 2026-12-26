// Keep old shared addresses working, including links inside the guide's frame.
(() => {
  const hash = location.hash;
  const dancers = /^#(rehearsal$|studio-)/.test(hash);
  location.replace((dancers ? 'giselles.html' : 'versions.html') + location.search + hash);
})();
