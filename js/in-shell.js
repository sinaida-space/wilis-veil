// A page opened on its own (a new tab, a bookmark, a search result) moves into the site's frame, index.html?p=…,
// so every page has the same header, menu, sound control and footer. Inside the frame, or for a test browser, it stays.
(function () {
  // A room linked from the menu (walk.html#pit) opens straight into the room: the entry page with its choices is
  // never painted, so it cannot flash with a choice already made and slide away by itself.
  if (/walk\.html$/.test(location.pathname) && /^#(act1|act2|hall|versions|archive|lifar|auditorium|pit|backstage|rue|yours|guide|programme|walk|essay-[\w-]+)$/.test(location.hash)) document.documentElement.classList.add('arrive');
  try {
    if (window.top !== window.self || navigator.webdriver) return;
    var page = location.pathname.split('/').pop() || 'index.html';
    if (page === 'index.html') return;
    location.replace('index.html?p=' + encodeURIComponent(page + location.search + location.hash));
  } catch (e) { /* a page that cannot see its frame simply shows itself */ }
})();
// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
