// Versions: key moments of the 1841 story in its two acts (js/spine.js), then every version on a line of time that
// the vertical scroll carries sideways. There is no score: each card lists only the changes the sources this guide
// holds record (js/deviation.js), with their dates where the sources give them.
import { TIMELINE as LIST, openVersion, openPrism, followVersions } from './versions.js';
import { PRISMS } from './prisms.js';
import { BEATS, TURNS } from './spine.js';

const NB = '\u00a0';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nb = (s) => esc(s).replace(/(^|[\s(“])([A-Za-z’]{1,3}) /g, `$1$2${NB}`).replace(/ (\S+)$/, `${NB}$1`);
const cite = (src) => src.map((s) => (s.u ? `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>` : esc(s.t))).join('; ');

// ---------- the 1841 story, in key moments ----------
// The 1841 story in its two acts: the village up to her death, then the night among the Wilis.
const beat = (b) => `<li class="sp-beat"><h4>${nb(b.title)}</h4><p class="sp-text">${nb(b.text)}</p></li>`;
document.getElementById('sp-list').innerHTML = [['Act I', BEATS.slice(0, 4)], ['Act II', BEATS.slice(4)]]
  .map(([act, bs]) => `<section class="sp-act" aria-label="${act}"><h3>${act}</h3><ol>${bs.map(beat).join('')}</ol></section>`).join('');
const sources = [...new Map(BEATS.flatMap((b) => b.src).map((s) => [s.t, s])).values()];
document.getElementById('sp-src').innerHTML = `Sources · ${cite(sources)}`;

// ---------- every version on a line of time, with the changes on record ----------
// The big year is where the version starts; when it spans years, the card gives the whole span.
const row = document.getElementById('tl-row');
// Without scripts the same headings lead to the full text edition.
for (const link of row.querySelectorAll('.tl-card h3 a')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.i = link.closest('.tl-col').dataset.i;
  button.setAttribute('aria-haspopup', 'dialog');
  button.textContent = link.textContent;
  link.replaceWith(button);
}
row.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) openVersion(LIST[+b.dataset.i].id, b); });

// ---------- compare two versions side by side (Pair) ----------
const pairHost = document.getElementById('cr-pair');
let settlePair = () => {};
let followPair = () => {};
if (pairHost) {
  const byId = new Map(LIST.map((v) => [v.id, v]));
  let idA = byId.has('coralli') ? 'coralli' : LIST[0].id;
  let idB = byId.has('khan') ? 'khan' : (LIST[1] || LIST[0]).id;
  const COPY_LABEL = 'Copy link to this comparison';

  const opts = LIST.map((v) => `<option value="${esc(v.id)}">${esc(v.year)} · ${esc(v.name)}</option>`).join('');
  pairHost.innerHTML = `<div class="cr-pair-picks">
    <div class="cr-pair-pick">
      <label for="cr-pair-a">First staging</label>
      <select id="cr-pair-a">${opts}</select>
      <button type="button" class="cr-pair-open" data-side="a" aria-haspopup="dialog"></button>
      <p class="cr-pair-src" data-status="a" hidden></p>
    </div>
    <div class="cr-pair-pick">
      <label for="cr-pair-b">Second staging</label>
      <select id="cr-pair-b">${opts}</select>
      <button type="button" class="cr-pair-open" data-side="b" aria-haspopup="dialog"></button>
      <p class="cr-pair-src" data-status="b" hidden></p>
    </div>
  </div>
  <p><button type="button" class="cr-pair-open" data-copy>${COPY_LABEL}</button><span class="sr" role="status" aria-live="polite"></span></p>
  <ol class="cr-pair-rows" aria-label="Moment by moment comparison"></ol>`;

  const selA = pairHost.querySelector('#cr-pair-a');
  const selB = pairHost.querySelector('#cr-pair-b');
  const openA = pairHost.querySelector('[data-side="a"]');
  const openB = pairHost.querySelector('[data-side="b"]');
  const statusA = pairHost.querySelector('[data-status="a"]');
  const statusB = pairHost.querySelector('[data-status="b"]');
  const copyBtn = pairHost.querySelector('[data-copy]');
  const copyStatus = pairHost.querySelector('[role="status"]');
  const rows = pairHost.querySelector('.cr-pair-rows');
  selA.value = idA;
  selB.value = idB;

  let copyFallback = null, copyReq = 0;
  const resetCopy = () => {
    copyReq++;
    if (copyFallback) { copyFallback.replaceWith(copyBtn); copyFallback = null; }
    copyBtn.textContent = COPY_LABEL;
    copyStatus.textContent = '';
  };

  const cellHTML = (b, v) => {
    const label = `<p class="cr-pair-who">${esc(v.year)} · ${esc(v.name)}</p>`;
    if (v.id === 'coralli') {
      return `${label}<p class="cr-pair-body">${nb(b.text)}</p><p class="cr-pair-src">${cite(b.src)}</p>`;
    }
    const hits = TURNS.filter((t) => t.beat === b.key && t.v === v.id);
    if (!hits.length) {
      return `${label}<p class="cr-pair-empty">${nb(v.status ? 'Not announced yet.' : 'No change recorded in our sources.')}</p>`;
    }
    const srcs = [...new Map(hits.flatMap((t) => t.src).map((s) => [s.t, s])).values()];
    const body = hits.map((t) => `<p class="cr-pair-body">${t.restored ? '<i>Restored.</i> ' : ''}${nb(t.text)}</p>`).join('');
    return `${label}${body}${srcs.length ? `<p class="cr-pair-src">${cite(srcs)}</p>` : ''}`;
  };

  const renderPair = () => {
    const vA = byId.get(idA) || LIST[0];
    const vB = byId.get(idB) || LIST[1] || LIST[0];
    openA.textContent = `Open ${vA.name}`;
    openA.dataset.version = vA.id;
    openB.textContent = `Open ${vB.name}`;
    openB.dataset.version = vB.id;
    statusA.textContent = vA.status || '';
    statusA.hidden = !vA.status;
    statusB.textContent = vB.status || '';
    statusB.hidden = !vB.status;
    rows.innerHTML = BEATS.map((b) => `<li class="cr-pair-row">
      <h3 class="cr-pair-moment">${nb(b.title)}</h3>
      <div class="cr-pair-col">${cellHTML(b, vA)}</div>
      <div class="cr-pair-col">${cellHTML(b, vB)}</div>
    </li>`).join('');
  };

  const parsePair = (hash) => {
    const m = /^#pair\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(hash || '');
    return m && byId.has(m[1]) && byId.has(m[2]) ? [m[1], m[2]] : null;
  };

  let arriveAbort = null, arriveObserver = null, arriveHash = '';
  const stopArrive = () => {
    if (arriveAbort) { arriveAbort.abort(); arriveAbort = null; }
    if (arriveObserver) { arriveObserver.disconnect(); arriveObserver = null; }
    arriveHash = '';
  };
  const alignPair = () => pairHost.scrollIntoView({ behavior: 'instant', block: 'start' });
  settlePair = () => { if (arriveHash && location.hash === arriveHash) alignPair(); };
  const watchPair = (hash) => {
    stopArrive();
    arriveHash = hash;
    arriveAbort = new AbortController();
    const { signal } = arriveAbort;
    for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'hashchange']) {
      addEventListener(type, stopArrive, { passive: true, signal });
    }
    const tlTrack = document.getElementById('tl-track');
    if (tlTrack && 'ResizeObserver' in window) {
      arriveObserver = new ResizeObserver(() => requestAnimationFrame(settlePair));
      arriveObserver.observe(tlTrack);
    }
    addEventListener('load', () => requestAnimationFrame(settlePair), { once: true, signal });
    if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(settlePair));
    alignPair();
    requestAnimationFrame(settlePair);
  };

  followPair = () => {
    const pair = parsePair(location.hash);
    if (!pair) return;
    const changed = pair[0] !== idA || pair[1] !== idB;
    [idA, idB] = pair;
    selA.value = idA;
    selB.value = idB;
    if (changed) { renderPair(); resetCopy(); }
    watchPair(location.hash);
  };

  const onSelect = () => {
    idA = selA.value;
    idB = selB.value;
    renderPair();
    resetCopy();
    history.replaceState(history.state, '', `#pair/${idA}/${idB}`);
    dispatchEvent(new Event('wv-address'));
  };
  selA.addEventListener('change', onSelect);
  selB.addEventListener('change', onSelect);

  copyBtn.addEventListener('click', async () => {
    const req = ++copyReq;
    const url = new URL(`#pair/${idA}/${idB}`, location.href.split(/[?#]/)[0]).href;
    try {
      await navigator.clipboard.writeText(url);
      if (req !== copyReq) return;
      copyBtn.textContent = copyStatus.textContent = 'Link copied';
    } catch {
      if (req !== copyReq) return;
      const input = document.createElement('input');
      input.readOnly = true;
      input.value = url;
      input.setAttribute('aria-label', COPY_LABEL);
      copyBtn.replaceWith(input);
      copyFallback = input;
      input.focus();
      input.select();
    }
  });

  pairHost.addEventListener('click', (e) => {
    const btn = e.target.closest('.cr-pair-open[data-version]');
    if (btn) openVersion(btn.dataset.version, btn);
  });
  renderPair();
  pairHost.hidden = false;
}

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
  lenses.innerHTML = PRISMS.map((q) => `<li><button type="button" aria-haspopup="dialog" data-prism="${q.key}"><h3>${esc(q.name)}</h3>${ABOUT[q.key] ? `<p>${nb(ABOUT[q.key])}</p>` : ''}</button></li>`).join('');
  lenses.addEventListener('click', (e) => { const b = e.target.closest('[data-prism]'); if (b) openPrism(b.dataset.prism, b); });
}


// ---------- the line of time ----------
const compact = matchMedia('(max-width: 959px), (max-height: 620px), (prefers-reduced-motion: reduce)');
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
  if (compact.matches) return;
  const t = Math.max(0, Math.min(travel, 64 - track.getBoundingClientRect().top));
  row.style.transform = `translate3d(${-Math.round(t)}px, 0, 0)`;
}
// Four three-column spans, measured against the resolved page gutter.
function place() {
  if (compact.matches) {
    track.style.height = row.style.width = row.style.transform = '';
    for (const c of cols) c.style.left = c.style.width = '';
    settlePair();
    return;
  }
  const W = document.documentElement.clientWidth;
  const pad = parseFloat(getComputedStyle(track).paddingLeft);
  const pitch = (W - 2 * pad + 24) / 12;
  const colW = 3 * pitch - 24;
  cols.forEach((c, i) => {
    const x = pad + i * 3 * pitch;
    c.style.left = `${x}px`; c.style.width = `${colW}px`;
  });
  row.style.width = `${2 * pad + cols.length * 3 * pitch - 24}px`;
  measure(); slide(); settlePair();
}
addEventListener('scroll', slide, { passive: true });
compact.addEventListener('change', place);
new ResizeObserver(place).observe(view);
if (document.fonts) document.fonts.ready.then(place);
place();
// Keyboard focus on a version scrolls the page until its column is in view.
row.addEventListener('focusin', (e) => {
  const c = e.target.closest('.tl-col'); if (!c) return;
  const r = e.target.getBoundingClientRect();
  if (r.top >= 64 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth) return;
  if (compact.matches) { c.scrollIntoView({ block: 'center', behavior: 'instant' }); return; }
  const want = Math.max(0, Math.min(travel, c.offsetLeft + c.offsetWidth / 2 - document.documentElement.clientWidth / 2));
  scrollTo({ top: track.getBoundingClientRect().top + scrollY - 64 + want, behavior: 'instant' });
});
// The chronological strip can be several screens long. Also offer a direct route.
const pick = document.getElementById('production');
for (const v of LIST) pick.add(new Option(`${v.year} · ${v.name}`, v.id));
pick.addEventListener('change', () => {
  if (pick.value) openVersion(pick.value, pick);
  pick.value = '';
});
document.getElementById('production-pick').hidden = false;
followVersions(row, lenses);
addEventListener('hashchange', followPair);
followPair();

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
