// Text version: the page arrives with its text already written in by tools/build-text.mjs from the same modules
// the walk uses (js/text-build.js). Only when that text is missing, as on a fresh checkout before the build, is it
// built here at runtime.
const box = document.getElementById('text');
if (!box.children.length) box.innerHTML = (await import('./text-build.js')).buildText();
// On a wide screen the contents stand at the side of the text (css in text.html: main.txt.side).
const toc = document.getElementById('toc'), main = document.getElementById('main');
if (toc && main) { main.prepend(toc); main.classList.add('side'); }
// Skip link to the contents sits after the first skip link, once the contents exist.
document.querySelector('.skips').insertAdjacentHTML('beforeend', '<a class="skip" href="#toc">Skip to&nbsp;contents</a>');
if (location.hash) { const el = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el) el.scrollIntoView(); }
else window.scrollTo(0, 0);

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
