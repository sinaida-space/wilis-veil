/* Wili's Veil: hidden things.
 *   2. console greeting and a hidden giselle() command
 *      humans() prints the maker's humans.txt; dance() opens the 8-bit game (js/deadance.js)
 *   3. "Pairs": a matching-pairs memory game, opened from the lily in the frame ([data-egg]) or with openGame()
 *   4. Giselle's playlist: the lily in the footer, or playlist() in the console; the name in the footer goes back to the top
 * Hints: the console greeting names giselle(); humans.txt names the lily.
 */
// ---- 2. Console ----
const LINES = [
  'Giselle, a village girl, loses her mind and dies when she learns that Albrecht is a duke, promised to another.',
  'In the forest the Wilis, brides who died before their wedding, dance every traveller to death at midnight.',
  'Giselle’s love holds Albrecht up through the night. When the sun rises, the Wilis lose their power.',
  'Music by Adolphe Adam. Libretto by Théophile Gautier and Jules-Henri Vernoy de Saint-Georges. Paris Opéra, 28 June 1841.',
  'Choreography by Jean Coralli and Jules Perrot, 1841.',
];
let lineAt = 0;
window.giselle = function giselle() {
  const line = LINES[lineAt++ % LINES.length];
  console.log('%c' + line, 'font: 14px/1.6 Georgia, serif; color: #b6c4d2; background: #000; padding: 6px 10px;');
  return '♪';
};
// humans(): the maker's own humans.txt, as published on sinaida.eu (a copy, so nothing is fetched from another site).
const HUMANS = "--------------------------------------------------\n  USER PROFILE: SINAIDA\n--------------------------------------------------\n\nsinaida may be good at designing experiences, but first of all she is a person.\nin earlier papers she is zinaida krivchenko, in russian зинаида кривченко.\n\nshe loves to stare at moon reflections on the water from a high-rise window.\nshe loves skylines at night.\nshe is a little obsessed with her music and would put her life in the hands of rock’n’roll band and feel supersonic about it.\nshe is a hopeless nighthawk, and even claude says her peak hour is 2 am.\n\nshe enjoys conversations with humans much more than with machines.\n\nso if you have an idea that should be seen, heard and felt, reach out.\nif you just want to talk, reach out too. and if you want to challenge her belief that meddle beats the dark side of the moon or that grigorovich’s spartacus at the bolshoi is the peak of the performing arts, definitely reach out.\n\n--------------------------------------------------\n> STATUS: READY FOR TRANSMISSION\n> contact_channel: https://sinaida.eu/#contact\n--------------------------------------------------";
window.humans = function humans() {
  console.log('%c' + HUMANS, 'font: 12px/1.6 "PgPixel", "Geist Pixel", ui-monospace, monospace; color: #9fb4ff; background: #04060f; padding: 10px 14px;');
  return '☾';
};
console.log('%cWili’s Veil', 'font: 700 28px/1.4 Georgia, serif; color: #e3edf7; background: #000; padding: 8px 14px;');
console.log(
  '%cAn interactive guide to the ballet Giselle, made by Sinaida Krivchenko, a new media artist currently based in Prague.\n' +
  'https://sinaida.eu\n' +
  'Type giselle() for a line from the libretto, dance() to join the Wilis, humans() to meet the maker, playlist() for the music the site was made to. The lily in the frame hides a game of pairs.',
  'font: 13px/1.7 Georgia, serif; color: #b6c4d2; background: #000; padding: 8px 14px;');

// The Act II game has its own canvas. Load it only when somebody opens it.
export async function openDance(trigger = document.activeElement) {
  const game = await import('./deadance.js');
  game.openDance(trigger);
}
// Console: dance()
window.dance = function dance() { openDance(); return '♪ ♪ ♪'; };
window.openDance = openDance;

// Crosses open it too: three clicks on any element marked [data-cross] (the marble cross notes).
let crossClicks = 0, crossTimer = 0;
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('[data-cross]');
  if (!el) return;
  crossClicks++; clearTimeout(crossTimer); crossTimer = setTimeout(() => { crossClicks = 0; }, 900);
  if (crossClicks >= 3) { crossClicks = 0; openDance(el); }
}, true);

// ---- 3. Pairs ----
// Twelve cards, six pairs, all public-domain images already on the site. Each matched pair reveals a one-line
// caption taken from the site's sourced texts. Plain DOM and CSS, no libraries; images load only when the game opens.
const PAIRS = [
  { id: 'act1', src: 'assets/acts/act-village-1845.webp', fit: 'cover', pos: '50% 50%', alt: 'Engraving of Giselle’s village, 1845',
    cap: 'Giselle’s village, a vignette in Les Beautés de l’Opéra, 1845', ref: 'src-beautes-1845' },
  { id: 'act2', src: 'archive/clean/1845-grisi-dans-giselle-grave-nypl-b12158838.webp', fit: 'cover', pos: '50% 30%', alt: 'Print of Carlotta Grisi as Giselle at her grave, 1845',
    cap: 'Carlotta Grisi as Giselle at her grave, 1845', ref: 'img-aud-grisi' },
  { id: 'grisi', src: 'archive/1844-grisi-la-giselle-nypl.webp', fit: 'cover', pos: '50% 30%', alt: 'Print of Carlotta Grisi as Giselle, 1844',
    cap: 'Carlotta Grisi, the first Giselle, 1841', ref: 'src-opera-19c' },
  { id: 'willy', src: 'archive/1836-die-willy-lyser-nypl.webp', fit: 'cover', pos: '50% 40%', alt: 'Lithograph of a Willy, 1836',
    cap: 'Die Willy, a lithograph published in 1836, five years before the ballet', ref: 'img-willy-lyser' },
  { id: 'fitzjames', src: 'archive/1842-fitzjames-mabille-giselle-lithograph-nypl.webp', fit: 'cover', pos: '50% 30%', alt: 'Lithograph of Nathalie Fitzjames and Auguste Mabille in Giselle, 1842',
    cap: 'Nathalie Fitzjames and Auguste Mabille (probably) in Giselle, lithograph, 1842', ref: 'img-fitzjames-mabille' },
  { id: 'albrecht', bg: '#0b0b0b', src: 'assets/albrecht.webp', fit: 'contain', pos: '50% 50%', alt: 'Albrecht cut from the 1841 sheet-music illustration of Grisi and Petipa',
    cap: 'Albrecht, from the 1841 sheet-music illustration, danced by Grisi and Petipa', ref: 'src-valse-1841' },
];
const T = {
  title: 'Pairs',
  purpose: 'Find the pairs from Giselle’s history',
  win: 'All six pairs found. Each one is a page of Giselle’s history.',
  facts: 'What you found',
};
const css = `
.mx { position: fixed; inset: 0; z-index: 40; background: #050505; color: #e3edf7; font-family: var(--font, system-ui, sans-serif);
  display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto; gap: 8px; overflow: hidden;
  padding: max(12px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); }
.mx * { box-sizing: border-box; }
.mx-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; }
.mx h2, .mx-pix { font-family: "PgPixel", "Geist Pixel", monospace; font-weight: 400; letter-spacing: .02em; }
.mx h2 { font-size: 22px; margin: 0; }
.mx button { font: inherit; font-size: 15px; color: #e3edf7; background: #050505; border: 1px solid #8393a4; min-height: 44px; padding: 0 16px;
  cursor: pointer; touch-action: manipulation; }
.mx button:hover { background: #e3edf7; color: #050505; }
.mx button:focus-visible { outline: 2px solid #ff1a1a; outline-offset: 2px; }
.mx-btns { display: flex; gap: 8px; }
.mx-btns button, .mx-end button { font-family: "PgPixel", "Geist Pixel", monospace; }
.mx-sub { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 16px; margin: 0; font-size: 14px; color: #a1b1c2; }
.mx-stats { font-variant-numeric: tabular-nums; color: #c5d2df; white-space: nowrap; }
.mx-area { position: relative; min-height: 0; display: grid; place-items: center; }
.mx-grid { display: grid; gap: 10px; width: 100%; height: 100%; max-width: 860px; grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(3, 1fr); }
.mx-card { position: relative; padding: 0 !important; min-height: 0 !important; border: 1px solid #8393a4; background: #050505; perspective: 700px; overflow: visible; }
.mx-card:hover { background: #050505 !important; border-color: #e3edf7; }
.mx-in { position: absolute; inset: 0; transform-style: preserve-3d; transition: transform .45s ease; }
.mx-card.up .mx-in { transform: rotateY(180deg); }
.mx-face { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; overflow: hidden; }
.mx-front { transform: rotateY(180deg); background: #e3edf7; }
.mx-front img { width: 100%; height: 100%; display: block; }
.mx-back { background-color: #050505; background-image: repeating-linear-gradient(45deg, #262626 0 1px, transparent 1px 9px), repeating-linear-gradient(-45deg, #1a1a1a 0 1px, transparent 1px 9px); display: grid; place-items: center; }
.mx-back svg { width: 46%; height: auto; max-height: 70%; }
.mx-card.done { border-color: #e3edf7; }
.mx-card.done .mx-front { outline: 2px solid #e3edf7; outline-offset: -2px; }
.mx-foot { min-height: 44px; margin: 0; font-size: 15px; line-height: 1.4; color: #e3edf7; text-align: center; display: flex; align-items: center; justify-content: center; }
.mx-end { position: absolute; inset: 0; background: #050505; border: 1px solid #8393a4; padding: 16px; overflow: auto; }
.mx-end[hidden] { display: none; }
.mx-end h3 { font-family: "PgPixel", "Geist Pixel", monospace; font-weight: 400; font-size: 20px; margin: 0 0 8px; }
.mx-end p { margin: 0 0 10px; font-size: 15px; line-height: 1.5; }
.mx-end ul { list-style: none; margin: 0 0 14px; padding: 0; font-size: 14px; line-height: 1.45; }
.mx-end li { padding: 0 0 6px 14px; position: relative; }
.mx-end li::before { content: ""; position: absolute; left: 0; top: .6em; width: 5px; height: 5px; background: #a1b1c2; }
.mx-end a { color: #e3edf7; text-underline-offset: 3px; }
.mx-end a:focus-visible { outline: 2px solid #ff1a1a; outline-offset: 2px; }
.mx-row { display: flex; gap: 10px; flex-wrap: wrap; }
.mx-row button { flex: 1 1 140px; }
.mx-primary { background: #e3edf7 !important; color: #050505 !important; }
.mx .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (max-width: 560px) and (orientation: portrait) { .mx-grid { grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(4, 1fr); gap: 8px; } .mx h2 { font-size: 20px; } }
@media (max-width: 360px) { .mx { padding-left: max(10px, env(safe-area-inset-left)); padding-right: max(10px, env(safe-area-inset-right)); } .mx button { padding: 0 12px; } }
@media (max-height: 560px) { .mx-sub { display: none; } .mx-foot { min-height: 32px; font-size: 14px; } }
@media (prefers-reduced-motion: reduce) {
  .mx-in { transform: none !important; transition: none; }
  .mx-face { transition: opacity .35s ease; backface-visibility: visible; -webkit-backface-visibility: visible; }
  .mx-front { transform: none; opacity: 0; }
  .mx-back { opacity: 1; }
  .mx-card.up .mx-front { opacity: 1; }
  .mx-card.up .mx-back { opacity: 0; }
}
@font-face { font-family: "PgPixel"; src: url("fonts/GeistPixel-Regular.woff2") format("woff2"); font-display: swap; }
`;
// Card back: a veil of fine diagonals with a lily in one pale line.
const LILY = '<svg viewBox="0 0 60 80" aria-hidden="true" fill="none" stroke="#e3edf7" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M30 16C23 30 23 42 30 52C37 42 37 30 30 16Z"/><path d="M30 52C17 47 10 36 8 25C20 28 28 38 30 52Z"/>' +
  '<path d="M30 52C43 47 50 36 52 25C40 28 32 38 30 52Z"/><path d="M30 52V70"/><path d="M30 62C24 60 21 57 20 54"/></svg>';

let open = false;

function openGame(returnFocus) {
  if (open) return;
  open = true;
  const prevFocus = returnFocus && returnFocus.focus ? returnFocus : document.activeElement;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  const root = document.createElement('div');
  root.className = 'mx'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'mx-t');
  root.innerHTML = `
    <div class="mx-bar"><h2 id="mx-t">${T.title}</h2>
      <div class="mx-btns"><button type="button" class="mx-again">Play again</button><button type="button" class="mx-x" aria-label="Close the game, back to the guide">Close ×</button></div></div>
    <p class="mx-sub"><span>${T.purpose}</span><span class="mx-stats mx-pix"><span class="mx-moves">Moves 0</span> · <span class="mx-time">0:00</span></span></p>
    <div class="mx-area">
      <div class="mx-grid" role="group" aria-label="Twelve cards. Arrow keys move, Enter turns a card."></div>
      <section class="mx-end" hidden aria-labelledby="mx-e"><h3 id="mx-e" tabindex="-1">${T.win}</h3><p class="mx-res"></p><p>${T.facts}</p><ul class="mx-list"></ul>
        <div class="mx-row"><button type="button" class="mx-primary mx-again2">Play again</button><button type="button" class="mx-close2">Close</button></div></section>
    </div>
    <p class="mx-foot" aria-hidden="true"></p>
    <div class="sr" role="status" aria-live="polite"></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const grid = $('.mx-grid'), movesEl = $('.mx-moves'), timeEl = $('.mx-time'), foot = $('.mx-foot'), live = $('.sr'), end = $('.mx-end');

  let cards = [], up = [], matched = 0, moves = 0, busy = false, t0 = 0, tick = 0, timer = 0, finished = false, focusAt = 0;
  const cols = () => getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const say = (s) => { live.textContent = ''; setTimeout(() => { live.textContent = s; }, 30); };
  const label = (c, i) => 'Card ' + (i + 1) + ' of 12, ' + (c.up ? c.p.alt : 'face down');
  const paint = (c, i) => { c.el.setAttribute('aria-label', c.done ? label(c, i) + ', matched' : label(c, i)); c.el.classList.toggle('up', c.up); c.el.classList.toggle('done', c.done); };
  const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const setFocus = (i) => { focusAt = i; cards.forEach((c, k) => { c.el.tabIndex = k === i ? 0 : -1; }); };

  function deal() {
    clearTimeout(timer); clearInterval(tick);
    grid.textContent = ''; end.hidden = true; grid.style.visibility = '';
    const deck = PAIRS.concat(PAIRS).map((p) => ({ p, up: false, done: false }));
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    cards = deck; up = []; matched = 0; moves = 0; busy = false; t0 = 0; finished = false;
    movesEl.textContent = 'Moves 0'; timeEl.textContent = '0:00'; foot.textContent = '';
    cards.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'mx-card'; b.dataset.i = i;
      b.innerHTML = '<span class="mx-in"><span class="mx-face mx-back">' + LILY + '</span><span class="mx-face mx-front"></span></span>';
      const img = new Image(); img.alt = ''; img.decoding = 'async'; img.loading = 'lazy'; img.src = c.p.src;
      img.style.objectFit = c.p.fit; img.style.objectPosition = c.p.pos; img.draggable = false;
      if (c.p.bg) b.querySelector('.mx-front').style.background = c.p.bg;
      b.querySelector('.mx-front').appendChild(img);
      c.el = b; paint(c, i); b.addEventListener('click', () => flip(i)); grid.appendChild(b);
    });
    setFocus(0);
  }

  function flip(i) {
    const c = cards[i];
    if (busy || finished || c.up || c.done) return;
    if (!t0) { t0 = performance.now(); tick = setInterval(() => { timeEl.textContent = fmt((performance.now() - t0) / 1000); }, 500); }
    c.up = true; up.push(i); paint(c, i); setFocus(i);
    if (up.length < 2) { say(label(c, i)); return; }
    moves++; movesEl.textContent = 'Moves ' + moves;
    const [a, b] = up; up = [];
    if (cards[a].p === cards[b].p) {
      cards[a].done = cards[b].done = true; matched++; paint(cards[a], a); paint(cards[b], b);
      foot.textContent = cards[a].p.cap; say('Match. ' + cards[a].p.cap + '. ' + matched + ' of 6 pairs found.');
      if (matched === PAIRS.length) setTimeout(finish, 900);
    } else {
      busy = true; say('No match. ' + label(cards[a], a) + ' and ' + label(cards[b], b) + '. Turning back.');
      timer = setTimeout(() => {
        cards[a].up = cards[b].up = false; paint(cards[a], a); paint(cards[b], b); busy = false; say('Cards turned back.');
      }, 1000);
    }
  }

  function finish() {
    finished = true; clearInterval(tick);
    const secs = (performance.now() - t0) / 1000; timeEl.textContent = fmt(secs);
    $('.mx-res').textContent = 'Done in ' + moves + ' moves, ' + fmt(secs) + '.';
    const ul = $('.mx-list'); ul.textContent = '';
    PAIRS.forEach((p) => {
      const li = document.createElement('li'); li.append(p.cap + '. ');
      const a = document.createElement('a'); a.href = 'sources.html#' + p.ref; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Source'; li.appendChild(a); ul.appendChild(li);
    });
    end.hidden = false; foot.textContent = ''; $('#mx-e').focus(); say(T.win + ' ' + $('.mx-res').textContent);
  }

  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') {                                   // keep Tab inside the window
      const f = [...root.querySelectorAll('button:not([disabled]), a[href]')].filter((n) => n.tabIndex >= 0 && n.offsetParent !== null && !n.closest('[hidden]'));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (!root.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    const onCard = document.activeElement && document.activeElement.classList.contains('mx-card');
    if (onCard && !finished) {
      const n = cols(); let i = +document.activeElement.dataset.i, k = null;
      if (e.key === 'ArrowRight') k = Math.min(11, i + 1); else if (e.key === 'ArrowLeft') k = Math.max(0, i - 1);
      else if (e.key === 'ArrowDown') k = Math.min(11, i + n); else if (e.key === 'ArrowUp') k = Math.max(0, i - n);
      else if (e.key === 'Home') k = 0; else if (e.key === 'End') k = 11;
      if (k !== null) { e.preventDefault(); setFocus(k); cards[k].el.focus(); }
    }
    e.stopPropagation();                                     // nothing under the window hears the keys
  };
  const again = () => { deal(); cards[0].el.focus(); say('New game. Twelve cards, face down.'); };
  window.addEventListener('keydown', onKey, true);
  $('.mx-again').addEventListener('click', again); $('.mx-again2').addEventListener('click', again);
  $('.mx-x').addEventListener('click', () => close()); $('.mx-close2').addEventListener('click', () => close());

  function close() {
    clearTimeout(timer); clearInterval(tick);
    window.removeEventListener('keydown', onKey, true);
    root.remove(); style.remove(); open = false;
    if (prevFocus && prevFocus.focus && document.contains(prevFocus)) prevFocus.focus();
  }
  deal(); cards[0].el.focus();
}
window.openGame = openGame;
export { openGame };

// The lily in the frame (data-egg) opens the game. Delegated, so it works whenever the lily is added.
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('[data-egg]');
  if (!el) return;
  e.preventDefault(); e.stopImmediatePropagation(); openGame(el);
}, true);

// ---- 4. Giselle's playlist ----
// A small window in the style of Pairs. The playlist is only linked: nothing from Spotify loads on the site.
const PLAYLIST = 'https://open.spotify.com/playlist/2B1NO6cTx0St5PVdyPOTEy';
const PL = {
  title: 'Giselle’s playlist',
  text: 'In the libretto, after Loys, dancing is what Giselle loves most in the world. Here is a playlist for you &lt;3',
  listen: 'Listen on Spotify ↗',
  back: 'Back to Wili’s Veil',
};
const plCss = `
.pl { position: fixed; inset: 0; z-index: 40; display: grid; place-items: center; padding: 16px; background: rgba(5, 5, 5, 0.86); font-family: var(--font, system-ui, sans-serif); }
.pl-box { width: min(440px, 100%); background: #050505; color: #e3edf7; border: 1px solid #8393a4; padding: 20px; }
.pl h2 { font-family: "PgPixel", "Geist Pixel", monospace; font-weight: 400; letter-spacing: .02em; font-size: 22px; margin: 0 0 12px; }
.pl p { margin: 0 0 20px; font-size: 15px; line-height: 1.5; color: #c5d2df; }
.pl-row { display: flex; gap: 10px; flex-wrap: wrap; }
.pl-row a, .pl-row button { flex: 1 1 160px; display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 16px;
  font: 15px "PgPixel", "Geist Pixel", monospace; color: #e3edf7; background: #050505; border: 1px solid #8393a4; text-decoration: none; cursor: pointer; touch-action: manipulation; }
.pl-row a { background: #e3edf7; color: #050505; border-color: #e3edf7; }
.pl-row button:hover { background: #e3edf7; color: #050505; }
.pl-row a:hover { background: #e3edf7; }
.pl a:focus-visible, .pl button:focus-visible { outline: 2px solid #ff1a1a; outline-offset: 2px; }
@font-face { font-family: "PgPixel"; src: url("fonts/GeistPixel-Regular.woff2") format("woff2"); font-display: swap; }
`;
function openPlaylist(from) {
  if (document.querySelector('.pl')) return;
  const prev = from && from.focus ? from : document.activeElement;
  const style = document.createElement('style'); style.textContent = plCss; document.head.appendChild(style);
  const root = document.createElement('div');
  root.className = 'pl';
  root.innerHTML = `<div class="pl-box" role="dialog" aria-modal="true" aria-labelledby="pl-t">
    <h2 id="pl-t">${PL.title}</h2><p>${PL.text}</p>
    <div class="pl-row"><a href="${PLAYLIST}" target="_blank" rel="noopener">${PL.listen}</a><button type="button">${PL.back}</button></div></div>`;
  document.body.appendChild(root);
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') {                                   // keep Tab inside the window
      const a = root.querySelector('a'), b = root.querySelector('button');
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); }
      else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); }
    }
    e.stopPropagation();
  };
  function close() {
    window.removeEventListener('keydown', onKey, true);
    root.remove(); style.remove();
    if (prev && prev.focus && document.contains(prev)) prev.focus();
  }
  window.addEventListener('keydown', onKey, true);
  root.querySelector('button').addEventListener('click', close);
  root.addEventListener('click', (e) => { if (e.target === root) close(); });   // a tap outside the window closes it
  root.querySelector('a').focus();
}
window.playlist = function playlist() {
  console.log('%cGiselle’s playlist: the music the site was made to, apart from the score of Giselle.\n' + PLAYLIST, 'font: 13px/1.7 Georgia, serif; color: #b6c4d2; background: #000; padding: 8px 14px;');
  return '♫';
};

// The footer: the lily opens the playlist, the name scrolls back to the top of the page (or of the sheet it sits in).
document.addEventListener('click', (e) => {
  const brand = e.target.closest && e.target.closest('.wv-foot .wv-brand');
  if (!brand) return;
  e.preventDefault();
  if (e.target.closest('svg')) { openPlaylist(brand); return; }
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  for (let n = brand.parentElement; n; n = n.parentElement) if (n.scrollHeight > n.clientHeight && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) n.scrollTo({ top: 0, behavior });
  window.scrollTo({ top: 0, behavior });
});

/* Je suis le spectre d'une rose que tu portais hier au bal. (Théophile Gautier, "Le Spectre de la rose", 1837) */
