// Giselle's evolution (comment 91): the 1841 story in its two acts (js/spine.js), then every version on a line of
// time that the vertical scroll carries sideways. Each version's year stands as high as the number of the nine
// elements of 1841 it changes, by our sources (js/deviation.js); its card lists what changes.
import { VERSIONS, openVersion, openPrism } from './versions.js';
import { PRISMS } from './prisms.js';
import { BEATS } from './spine.js';
import { changesOf, TOTAL } from './deviation.js';

const NB = '\u00a0';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nb = (s) => esc(s).replace(/(^|[\s(“])([A-Za-z’]{1,3}) /g, `$1$2${NB}`).replace(/ (\S+)$/, `${NB}$1`);
const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
const LIST = VERSIONS.slice().sort((a, b) => yearOf(a) - yearOf(b));
const IDX = new Map(LIST.map((v, i) => [v.id, i]));
const cite = (src) => src.map((s) => (s.u ? `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>` : esc(s.t))).join('; ');

// ---------- the 1841 story, in six scenes ----------
// The 1841 story in its two acts: the village up to her death, then the night among the Wilis.
const beat = (b) => `<li class="sp-beat"><h4>${nb(b.title)}</h4><p class="sp-text">${nb(b.text)}</p></li>`;
document.getElementById('sp-list').innerHTML = [['Act I', BEATS.slice(0, 4)], ['Act II', BEATS.slice(4)]]
  .map(([act, bs]) => `<section class="sp-act" aria-label="${act}"><h3>${act}</h3><ol>${bs.map(beat).join('')}</ol></section>`).join('');
document.getElementById('sp-src').innerHTML = `Source: ${cite(BEATS[0].src)}`;

// ---------- every version on a line of time, as high as it moves from 1841 ----------
const row = document.getElementById('tl-row');
const COUNT = LIST.map((v) => changesOf(v.id).length);
row.innerHTML = LIST.map((v, i) => {
  const ch = changesOf(v.id);
  return `<li class="tl-col" data-i="${i}" style="--h:${(COUNT[i] / TOTAL).toFixed(3)}">
    <p class="tl-y">${yearOf(v)}</p>
    <div class="tl-card"><h3><button type="button" data-i="${i}">${esc(v.name)}</button></h3><p class="tl-p">${esc(v.place)}</p>
    <p class="tl-n">${i === 0 ? 'The original' : `Changes ${COUNT[i]} of${NB}${TOTAL}`}</p>
    ${ch.length ? `<ul>${ch.map((c) => `<li><b>${esc(c.name)}.</b> ${nb(c.text)}</li>`).join('')}</ul>` : ''}</div>
  </li>`;
}).join('');
row.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) openVersion(LIST[+b.dataset.i].id, b); });

// ---------- one theme, every version side by side ----------
const lenses = document.getElementById('cr-lenses');
if (lenses) {
  // What each theme holds. DRAFT copy, approved 2026-11-27.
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


// The site menu: the same sheet as on the walk and Ballet 101.
const menu = document.getElementById('menu'), menuBtn = document.getElementById('menu-open');
if (menu && menuBtn) {
  const close = () => { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); document.documentElement.style.overflow = ''; menuBtn.focus({ preventScroll: true }); };
  menuBtn.addEventListener('click', () => { menu.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); document.documentElement.style.overflow = 'hidden'; menu.querySelector('.mn-title').focus({ preventScroll: true }); });
  menu.addEventListener('click', (e) => { if (e.target.closest('.mn-close')) close(); });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = [...menu.querySelectorAll('a, button')], first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === menu.querySelector('.mn-title'))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
