// The printed programme: an 1841 Opéra programme set on a 1959 grid. Visiting a station ticks its place in
// the programme (grey ink), opening an image in the lightbox ticks it under Images seen. When every station is
// stamped, the programme turns into the "Your Giselle" card, a page to print or save.
// Progress stays on this device: localStorage 'wv-programme' = { s: station indices, r: rooms, p: plate srcs, d: date }.
import { ARCHIVE } from './archive.js';
import * as D from './dialogue.js';
import { openVersion } from './versions.js';

const KEY = 'wv-programme', NB = ' ';
const ACTS = [['Act I', 'The village', 7, 'I'], ['Act II', 'The forest', 4, 'II']];
const TOTAL = 11;
// What each station is, in walk order: Act I the village, Act II the forest. Shared with the ribbon (album.js).
export const TITLES = ['Dawn on the hill', 'Two doors', 'The petals', 'Berthe’s warning', 'The hunt arrives', 'Harvest and the reveal',
  'The sword and the mad scene', 'The grave', 'Myrtha and the Wilis', 'Albrecht’s entrance', 'Dawn and the ending'];
const ROOMS = [['hall', 'Stage', 'S'], ['foyer', `Foyer de${NB}la${NB}danse`, 'F'], ['archive', 'Archive', 'A']];
const PLATES = [];
// Each image remembers the first station it is pinned at (a1-a7 the village, b1-b4 the forest), so the programme can
// lead to it.
for (const [key, list] of Object.entries(ARCHIVE)) for (const it of list || []) if (it && it.src && !PLATES.some((p) => p.src === it.src)) PLATES.push({ ...it, at: key[0] === 'a' ? +key.slice(1) - 1 : 6 + +key.slice(1) });

let anchors = [], st = { s: [], r: [], p: [], d: null }, root = null, live = null, lastFocus = null;

function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Array.isArray(v.s)) st = { s: v.s, r: v.r || [], p: v.p || [], d: v.d || null }; } catch (e) { /* storage unavailable */ }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage unavailable */ } }
function say(msg) { if (!live) return; live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 60); }
const stationName = (i) => TITLES[i];
const counts = () => `${st.s.length} of${NB}${TOTAL} stations · ${st.p.length} of${NB}${PLATES.length} images seen`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// A plain tick box per place, filled once visited.
function stamp(label, seed, on) { return `<span class="pg-tick${on ? ' on' : ''}" aria-hidden="true"></span>`; }

function head() {
  return `<header class="pg-head"><span>Académie royale de${NB}musique · Salle Le${NB}Peletier</span><button type="button" class="pg-close">Close</button></header>`;
}
function programme() {
  let k = 0, acts = '';
  ACTS.forEach(([act, sub, n, rn], a) => {
    acts += `<section class="pg-sec ${a ? 'pg-b' : 'pg-a'}"><h3>${act} · ${sub}</h3><ol>`;
    for (let i = 0; i < n; i++, k++) {
      const on = st.s.includes(k);
      acts += `<li><button type="button" class="pg-go" data-go="station" data-i="${k}"><span>${TITLES[k].replace(/ (\S+)$/, `${NB}$1`)}<span class="sr">, ${on ? 'visited' : 'not visited yet'}</span></span><span class="pg-how">${on ? 'Walk there again' : `Not seen yet: walk there, ${act}`}</span></button>${stamp(`${rn}.${i + 1}`, k + 3, on)}</li>`;   // DRAFT copy
    }
    acts += '</ol></section>';
  });
  const rooms = ROOMS.map(([id, name, ab], j) => { const on = st.r.includes(id); return `<li><button type="button" class="pg-go" data-go="${id === 'foyer' ? 'versions' : id}"><span>${name}<span class="sr">, ${on ? 'visited' : 'not visited yet'}</span></span><span class="pg-how">${on ? 'Go there again' : 'Not seen yet: go there'}</span></button>${stamp(ab, j + 20, on)}</li>`; }).join('');   // DRAFT copy
  const plates = PLATES.map((p) => { const on = st.p.includes(p.src); return `<li${on ? ' class="on"' : ''}><span class="pg-tick" aria-hidden="true"></span>${on ? `<span>${esc(p.caption)}<span class="sr">, seen</span></span>` : `<button type="button" class="pg-go" data-go="station" data-i="${p.at}"><span>${esc(p.caption)}<span class="sr">, not seen yet</span></span><span class="pg-how">Pinned at ${esc(TITLES[p.at])}: walk there</span></button>`}</li>`; }).join('');   // DRAFT copy
  return `<div class="pg-sheet">${head()}
    <h2 id="pg-title" class="pg-title" tabindex="-1">Programme</h2>
    <div class="pg-meta">
      <p class="pg-count">${counts()}</p>
      <p>Giselle, ou Les${NB}Wilis. Ballet fantastique en${NB}deux${NB}actes. First performed on${NB}28${NB}June${NB}1841.</p>
      <p class="pg-note">Each station you visit is ticked here. Each image you open is ticked under Images${NB}seen. Tap anything not ticked yet to go where it is.</p>
    </div>
    ${acts.replace('</section><section class="pg-sec pg-b">', '</section><div class="pg-col"><section class="pg-sec pg-b">')}
      <section class="pg-sec pg-c"><h3>The theatre</h3><ol>${rooms}</ol></section></div>
    ${D.cardHTML()}
    <section class="pg-plates"><h3>Images seen <span class="pg-n">${st.p.length} of${NB}${PLATES.length}</span></h3><ol>${plates}</ol></section>
    <div class="pg-actions"><button type="button" class="pg-hall" data-go="hall">Back to${NB}the${NB}theatre</button><button type="button" class="pg-reset">Reset the${NB}programme</button></div>
  </div>`;
}
// Marian Smith's note on the "Your Giselle" card (DRAFT N7): chosen by the last Scholar's lens point the visitor
// opened (spots.js keeps found ids in localStorage 'wv-found'); the opera line when none was opened.
const SMITH_NOTE = {
  opera: `Marian Smith’s note: the${NB}first Giselle of${NB}1841 behaved much more like an${NB}opera than most stagings today suggest, with mime and action scenes that later productions cut (Smith, 2000, p.${NB}167, as${NB}cited in${NB}Hibberd, 2002, p.${NB}234).`,
  music: `Marian Smith’s note: Adam’s orchestra told much of${NB}the${NB}story, down to${NB}Giselle’s laughter in${NB}the${NB}violins (Smith, 2000, p.${NB}183, as${NB}cited in${NB}Urista, 2011, p.${NB}21).`,
  sources: `Marian Smith’s note: Petipa drew quite a${NB}bit from${NB}the${NB}Paris production, and comparing the${NB}notations will likely show that his Giselle was no complete overhaul (Smith, in${NB}Macaulay’s Q&A).`,
};
const SMITH_GROUP = { 'smith-intro': 'opera', 'smith-opera': 'opera', 'smith-feisty': 'opera', 'smith-berthe': 'opera', 'smith-hunt': 'opera',
  'smith-peasant': 'music', 'smith-laughter': 'music', 'smith-two-worlds': 'music', 'smith-myrtha': 'music', 'smith-mirror': 'sources', 'smith-petipa': 'sources' };
function smithNote() {
  let ids = []; try { ids = JSON.parse(localStorage.getItem('wv-found') || '[]'); } catch (e) { /* storage unavailable */ }
  const last = ids.filter((id) => SMITH_GROUP[id]).pop();
  return SMITH_NOTE[last ? SMITH_GROUP[last] : 'opera'];
}
function card() {
  const date = new Date(st.d || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/ /g, NB);
  return `<div class="pg-sheet pg-card">${head()}
    <h2 id="pg-title" class="pg-title" tabindex="-1">Your Giselle</h2>
    <div class="pg-meta">
      <p class="pg-count">Every station visited, ${date}.</p>
      <p>Giselle, ou Les${NB}Wilis. Ballet fantastique en${NB}deux${NB}actes. Salle Le${NB}Peletier, 1841.</p>
      <p>${st.p.length} of${NB}${PLATES.length} images seen.</p>
      <p class="pg-smith">${smithNote()}</p>
    </div>
    ${D.cardHTML()}
    <div class="pg-actions"><button type="button" class="pg-hall" data-go="hall">Back to${NB}the${NB}theatre</button><button type="button" class="pg-print">Print or${NB}save</button><button type="button" class="pg-reset">Reset the${NB}programme</button></div>
  </div>`;
}
function render() { if (root) root.innerHTML = st.s.length >= TOTAL ? card() : programme(); }

function trap(e) {
  const f = [...root.querySelectorAll('button, a[href]')].filter((x) => x.offsetParent);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
export const isOpen = () => !!root && !root.hidden;
export const anchorOf = (i) => anchors[i];   // where station i lies on the walk
// open(from, 'yours') lands on the visitor's own answers ("Your Giselle") instead of the top of the programme.
export function open(from, at) {
  lastFocus = from || document.activeElement;
  render(); root.hidden = false; root.scrollTop = 0;
  const slot = at === 'yours' && root.querySelector('.pg-slot h3');
  if (slot) { slot.tabIndex = -1; slot.scrollIntoView({ block: 'start' }); slot.focus({ preventScroll: true }); }
  else root.querySelector('.pg-title').focus({ preventScroll: true });
}
function close() { root.hidden = true; if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); }

function stampStation(i) {
  if (i < 0 || i >= TOTAL || st.s.includes(i)) return;
  st.s.push(i);
  const done = st.s.length >= TOTAL;
  if (done && !st.d) st.d = new Date().toISOString();
  save();
  say(done ? 'Every station visited. Your Giselle is in the programme.' : `Visited: ${stationName(i)}. ${st.s.length} of ${TOTAL} stations.`);
  if (!root.hidden) render();
}
// Called every frame of the walk: a station counts once you stand at it.
export function walk(p) { for (let i = 0; i < anchors.length; i++) if (Math.abs(anchors[i] - p) < 0.004) { stampStation(i); return; } }
export function visit(room) {
  const r = ROOMS.find((x) => x[0] === room);
  if (!r || st.r.includes(room)) return;
  st.r.push(room); save();
  say(`Stamped: ${r[1].replace(/ /g, ' ')}.`);
}

export function init(list) {
  anchors = list; load();
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.setAttribute('aria-hidden', 'true'); defs.style.position = 'absolute';
  defs.innerHTML = '<defs><path id="pg-arc" d="M32,32 m-22.6,0 a22.6,22.6 0 1,1 45.2,0 a22.6,22.6 0 1,1 -45.2,0"/></defs>';
  live = document.createElement('p'); live.className = 'sr'; live.setAttribute('aria-live', 'polite');
  root = document.createElement('div'); root.id = 'programme'; root.className = 'pg'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'pg-title');
  document.body.append(defs, root, live);
  document.querySelectorAll('[data-prog]').forEach((b) => b.addEventListener('click', () => open(b)));
  root.addEventListener('click', (e) => {
    const vb = e.target.closest('.dq-ver');
    if (vb) { const id = vb.dataset.ver; close(); openVersion(id, document.querySelector('[data-prog]')); return; }
    if (e.target.closest('.pg-close')) close();
    else if (e.target.closest('.pg-print')) print();
    else if (e.target.closest('.pg-clear')) { D.clear(); render(); root.querySelector('.pg-title').focus(); }
    else if (e.target.closest('.pg-reset')) { st = { s: [], r: [], p: [], d: null }; save(); render(); root.querySelector('.pg-title').focus(); say('Programme reset.'); }
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'Tab') trap(e);
  });
  addEventListener('wv:dialogue', () => { if (!root.hidden) render(); });
  addEventListener('wv:plate', (e) => {
    const src = e.detail;
    if (!PLATES.some((p) => p.src === src) || st.p.includes(src)) return;
    st.p.push(src); save();
    say(`Image seen. ${st.p.length} of ${PLATES.length}.`);
  });
  // Dev hook for screenshots (remove before release): fill n stations and m plates.
}

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
