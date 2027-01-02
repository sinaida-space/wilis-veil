// A page opened on its own (a new tab, a bookmark, a search result) moves into the site's frame, index.html?p=…,
// so every page has the same header, menu, sound control and footer. Inside the frame, or for a test browser, it stays.
(function () {
  try {
    if (window.top !== window.self) {
      if (window.frameElement?.classList.contains('nv-page')) document.documentElement.classList.add('in-shell');
      return;
    }
    if (navigator.webdriver) return;
    var page = location.pathname.split('/').pop() || 'index.html';
    if (/^(index|privacy|text|404)\.html$/.test(page)) return;   // the entry screen links to privacy and the plain text: they open as they are
    var hash = location.hash;
    if (/^versions\.html$/i.test(page) && /^#pair/i.test(hash) && !/^#[\w/-]*$/.test(hash)) hash = '';
    location.replace('index.html?p=' + encodeURIComponent(page + hash));
  } catch (e) { /* a page that cannot see its frame simply shows itself */ }
})();
// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
