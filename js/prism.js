// Versions: key moments of the 1841 story in its two acts (js/spine.js), then every version on a line of time that
// the vertical scroll carries sideways. There is no score: each card lists only the changes the sources this guide
// holds record (js/deviation.js), with their dates where the sources give them.
import { VERSIONS, openVersion, openPrism } from './versions.js';
import { PRISMS } from './prisms.js';
import { BEATS } from './spine.js';
import { changesOf } from './deviation.js';

const NB = '\u00a0';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nb = (s) => esc(s).replace(/(^|[\s(“])([A-Za-z’]{1,3}) /g, `$1$2${NB}`).replace(/ (\S+)$/, `${NB}$1`);
const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
const LIST = VERSIONS.slice().sort((a, b) => yearOf(a) - yearOf(b));
const IDX = new Map(LIST.map((v, i) => [v.id, i]));
const cite = (src) => src.map((s) => (s.u ? `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>` : esc(s.t))).join('; ');

// ---------- the 1841 story, in key moments ----------
// The 1841 story in its two acts: the village up to her death, then the night among the Wilis.
const beat = (b) => `<li class="sp-beat"><h4>${nb(b.title)}</h4><p class="sp-text">${nb(b.text)}</p></li>`;
document.getElementById('sp-list').innerHTML = [['Act I', BEATS.slice(0, 4)], ['Act II', BEATS.slice(4)]]
  .map(([act, bs]) => `<section class="sp-act" aria-label="${act}"><h3>${act}</h3><ol>${bs.map(beat).join('')}</ol></section>`).join('');
document.getElementById('sp-src').innerHTML = `Source: ${cite(BEATS[0].src)}`;

// ---------- every version on a line of time, with the changes on record ----------
// The big year is where the version starts; when it spans years, the card gives the whole span.
const row = document.getElementById('tl-row');
// No note when the sources record no change: silence is never a claim that nothing changed.
const note = (v, i, ch) => (i === 0 ? 'The original' : v.status || (ch.length ? 'Changes on record' : ''));
row.innerHTML = LIST.map((v, i) => {
  const ch = changesOf(v.id), span = String(yearOf(v)) !== v.year ? ` · ${v.year}` : '';
  return `<li class="tl-col${v.status ? ' tl-soon' : ''}" data-i="${i}">
    <p class="tl-y">${yearOf(v)}</p>
    <div class="tl-card"><h3><button type="button" data-i="${i}">${esc(v.name)}</button></h3><p class="tl-p">${nb(v.place + span)}</p>
    ${v.key ? `<p class="tl-k">${nb(v.key)}</p>` : ''}
    ${note(v, i, ch) ? `<p class="tl-n">${nb(note(v, i, ch))}</p>` : ''}
    ${ch.length ? `<ul>${ch.map((c) => `<li><b>${esc(c.name)}.</b> ${c.restored ? '<i>Restored.</i> ' : ''}${nb(c.text)}</li>`).join('')}</ul>` : ''}</div>
  </li>`;
}).join('');
row.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) openVersion(LIST[+b.dataset.i].id, b); });
// A shared link to one version (versions.html#v-coralli) opens that version's window.
{ const m = /^#v-([\w-]+)$/.exec(location.hash); if (m && VERSIONS.some((v) => v.id === m[1])) openVersion(m[1], row.querySelector(`[data-i="${LIST.findIndex((v) => v.id === m[1])}"]`)); }

// ---------- one theme, every version side by side ----------
const lenses = document.getElementById('cr-lenses');
if (lenses) {
  // What each theme holds.
  const ABOUT = {
    where: 'Where each version takes place, from the German village of 1841 to the places later versions move it to.',
    maker: 'Who staged each version, and what they built it from.',
    symbols: 'What Giselle, Albrecht and the Wilis stand for in each version.',
    design: 'Sets, costumes and the score, version by version.',
    light: 'How each version lights the day of Act I and the moonlit night of Act II, from the gas lamps of 1841 to 2027.',
  };
  lenses.innerHTML = PRISMS.map((q) => `<li><button type="button" data-prism="${q.key}"><h3>${esc(q.name)}</h3>${ABOUT[q.key] ? `<p>${nb(ABOUT[q.key])}</p>` : ''}</button></li>`).join('');
  lenses.addEventListener('click', (e) => { const b = e.target.closest('[data-prism]'); if (b) openPrism(b.dataset.prism, b); });
}


// ---------- the line of time ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.getElementById('lw').classList.add('lw-on');
const track = document.getElementById('tl-track'), view = track.querySelector('.tl-view');
const cols = [...row.querySelectorAll('.tl-col')];
let travel = 0;

// The strip pins under the header while its track passes, and the vertical scroll carries it sideways one to one;
// it lets go once the last version reaches the middle of the screen.
function measure() {
  const W = document.documentElement.clientWidth, last = cols[cols.length - 1];
  travel = Math.max(0, last.offsetLeft + last.offsetWidth / 2 - W / 2);
  track.style.height = `${travel + view.offsetHeight}px`;
}
function slide() {
  const t = Math.max(0, Math.min(travel, 64 - track.getBoundingClientRect().top));
  row.style.transform = `translate3d(${-Math.round(t)}px, 0, 0)`;
}
// Columns stand apart by the years between them, never closer than a card's width.
function place() {
  const W = document.documentElement.clientWidth, colW = W > 760 ? 300 : Math.round(W * 0.78), pad = W > 760 ? Math.max(24, W * 0.06) : 16;
  let x = pad;
  cols.forEach((c, i) => {
    if (i) x += colW + 24 + Math.min(40, yearOf(LIST[i]) - yearOf(LIST[i - 1])) * (W > 760 ? 3 : 1.5);
    c.style.left = `${x}px`; c.style.width = `${colW}px`;
  });
  row.style.width = `${x + colW + pad}px`;
  measure(); slide();
}
addEventListener('scroll', slide, { passive: true });
new ResizeObserver(place).observe(view);
if (document.fonts) document.fonts.ready.then(place);
place();
// Keyboard focus on a version scrolls the page until its column is in view.
row.addEventListener('focusin', (e) => {
  const c = e.target.closest('.tl-col'); if (!c) return;
  const want = Math.max(0, Math.min(travel, c.offsetLeft + c.offsetWidth / 2 - document.documentElement.clientWidth / 2));
  scrollTo({ top: track.getBoundingClientRect().top + scrollY - 64 + want, behavior: calm ? 'auto' : 'smooth' });
});



// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
