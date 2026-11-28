// The site footer at the end of every page the walk opens over itself (the programme, the reader, the foyer's
// versions): the same footer as on the reading pages, from <template id="wv-foot-tpl"> in walk.html.
const tpl = document.getElementById('wv-foot-tpl');
const add = () => {
  for (const s of document.querySelectorAll('.pg-sheet, .rd-sheet')) {
    if (!s.querySelector(':scope > .wv-foot')) s.appendChild(tpl.content.cloneNode(true));
  }
};
if (tpl) { add(); new MutationObserver(add).observe(document.body, { childList: true, subtree: true }); }
// Je suis le spectre d'une rose que tu portais hier au bal.
