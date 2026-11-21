// Quiet questions on the walk. No typing: a tap on an answer, or Skip. One panel at a time, after the visitor
// has stood at a station for a while. Answers stay on this device under localStorage 'wv-dialogue' and are set on
// the Your Giselle card (programme.js). Every visible string here is DRAFT (see the pass 16 handoff).
// Shape: { first, last, q: { station index: option id | 'skip' }, dir: { mad, end }, pair, d }.
import { TITLES } from './programme.js';
import { CLAIMS as LC, VERDICTS, CONTEXT as LCUI } from './lifar.js';
import { openVersion, versionName } from './versions.js';

const KEY = 'wv-dialogue', NB = ' ', LINGER = 5;
// Typography: a non-breaking space after short words and before the last word (no widows).
export const nb = (s) => s.replace(/(?<=^|[\s( “])([A-Za-z’]{1,3}) /g, `$1${NB}`).replace(/ (\S+)$/, `${NB}$1`);

const IMPRESSION = [['love', 'A love story'], ['ghost', 'A ghost story'], ['betrayal', 'A story of betrayal'], ['unsure', 'I don’t know yet']];
export const FIRST = { kicker: 'Before the walk', q: 'What do you expect Giselle to be?', options: IMPRESSION };
export const LAST = { kicker: 'After the walk', q: 'What is Giselle to you now?', options: IMPRESSION };
// Station questions (VTS: what is going on here), keyed by the walk index of the station.
export const ASK = {
  2: { q: 'She pulls the petals one by one. What is she really asking?', options: [['love', 'Does he love me?'], ['trust', 'Can I trust him?'], ['future', 'What will become of me?']] },
  3: { q: 'Her mother warns her about dancing and the Wilis. What does she fear?', options: [['heart', 'Her daughter’s heart'], ['stranger', 'The stranger'], ['forest', 'The forest']] },
  7: { q: 'Her vine crown hangs on the cross. Who grieves for her most?', options: [['albrecht', 'Albrecht'], ['hilarion', 'Hilarion'], ['mother', 'Her mother']] },
  9: { q: 'In some productions he comes with lilies. What brings him here?', options: [['love', 'Love'], ['guilt', 'Guilt'], ['both', 'Both']] },
};
// Director's choices: facts only from research 02 (versions) and 03 (theories).
export const DIRECT = {
  mad: { at: 6, label: 'The mad scene', q: 'You stage the mad scene. How does Giselle die?', options: [
    ['heart', 'Her heart gives way', 'The 1841 libretto: her mother takes the sword away and Giselle dies in her arms. Mary Skeaping (1971) and Alexei Ratmansky (2019) follow it.', 'the 1841 libretto, Skeaping, Ratmansky', ['coralli', 'ratmansky']],
    ['sword', 'She falls on the sword', 'Gautier’s open letter to Heine of July 1841, as the scholar Marian Smith reports, has her stab herself. The Royal Opera House today describes her death by Albrecht’s sword.', 'Gautier’s 1841 letter, the Royal Opera House', ['wright']],
    ['open', 'Leave it open', 'The historian Ivor Guest wrote that the moment was staged to pass in a flash, perhaps leaving the audience in doubt.', 'Ivor Guest’s reading', []],
  ] },
  end: { at: 10, label: 'The end of Act II', q: 'Dawn breaks and the Wilis fade. How does your Act II end?', options: [
    ['court', 'The court returns', 'The 1841 libretto brings Bathilde and the hunters back after dawn. Alexei Ratmansky brought the nobles back at the Bolshoi in 2019, as the Dancetabs review reports.', 'the 1841 libretto, Ratmansky 2019', ['coralli', 'ratmansky']],
    ['alone', 'Albrecht is left alone', 'Serge Lifar wrote that he cut the court’s return at the Paris Opéra. In Akram Khan’s Giselle (2016) Albrecht is left alone on the wrong side of the Wall.', 'Lifar, Khan 2016', ['lifar', 'khan']],
    ['refuse', 'Giselle does not forgive', 'In Dada Masilo’s Giselle, first staged in 2017, she refuses forgiveness.', 'Masilo 2017', ['masilo']],
  ] },
};
// Two versions side by side (text panels now, trailers next pass).
export const PAIR = { at: 8, q: 'The same moment, two productions. Which moves you?', options: [
  ['ek', 'Mats Ek, Cullberg Ballet, 1982', 'Act II moves to an asylum. In the New York Times review of 1982 the Wilis are patients and Myrtha is their nurse.'],
  ['khan', 'Akram Khan, English National Ballet, 2016', 'The Wilis are ghosts of factory workers seeking revenge. Myrtha carries a bamboo stick.'],
] };
export const UI = { kicker: 'A question', direct: 'You direct', pair: 'Two versions', skip: 'Skip', go: 'Continue', same: 'Productions that chose the same', kept: 'Kept for your card.',
  before: 'Before the walk you chose', card: 'Your choices', empty: 'The choices you make will be set here.', stations: 'At the stations', director: 'As director',
  other: 'In other versions', fold: 'Later', unfold: 'Answer', listening: 'By ear', wilis: 'The Wilis’ theme', found: 'Found it', heard: { giselle: 'Chose Giselle’s own theme', love: 'Chose the love theme' }, versions: 'Two versions', moves: 'Which moves you', shared: 'Shared with', skipped: 'Skipped', clear: 'Clear my answers', cleared: 'Your answers are cleared.' };

let st = { first: null, last: null, q: {}, dir: {}, pair: null, lifar: {}, theme: null, d: null };
let panel = null, live = null, showing = null, here = -1, dwell = 0, lastT = 0, queue = [], blocked = () => false, timer = 0;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const t = (s) => esc(nb(s));

function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object') st = { ...st, ...v, q: v.q || {}, dir: v.dir || {}, lifar: v.lifar || {}, theme: v.theme || null }; } catch (e) { /* storage unavailable */ }
}
function save() { st.d = new Date().toISOString(); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage unavailable: the session keeps it */ } }
function say(msg) { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 60); }
const label = (opts, id) => (opts.find((o) => o[0] === id) || [])[1];

// What waits at station i, in order (the last station holds the director's ending, then the last impression).
function pending(i) {
  const out = [];
  if (ASK[i] && !(i in st.q)) out.push({ kind: 'ask', i });
  for (const [k, d] of Object.entries(DIRECT)) if (d.at === i && !st.dir[k]) out.push({ kind: 'direct', k });
  if (PAIR.at === i && !st.pair) out.push({ kind: 'pair' });
  if (i === 10 && st.first && !st.last) out.push({ kind: 'last' });
  return out;
}

// Links to the Foyer panels (versions.js) for the productions a choice or a pair names.
function others(ids) {
  if (!ids || !ids.length) return '';
  return `<p class="dq-other"><span>${t(UI.other)}</span> ${ids.map((id) => `<button type="button" class="dq-ver" data-ver="${id}">${t(versionName(id))}${NB}→</button>`).join(' ')}</p>`;
}
function buttons(opts, cls = '') { return opts.map((o) => `<button type="button" class="dq-opt${cls}" data-v="${o[0]}">${t(o[1])}</button>`).join(''); }
function render(item) {
  showing = item;
  let kicker = UI.kicker, q = '', body = '', pre = '';
  if (item.kind === 'first' || item.kind === 'last') {
    const s = item.kind === 'first' ? FIRST : LAST;
    kicker = s.kicker; q = s.q; body = buttons(s.options);
    if (item.kind === 'last') pre = `<p class="dq-pre">${t(`${UI.before} “${label(IMPRESSION, st.first)}”.`)}</p>`;
  } else if (item.kind === 'ask') { q = ASK[item.i].q; body = buttons(ASK[item.i].options); }
  else if (item.kind === 'direct') { kicker = UI.direct; q = DIRECT[item.k].q; body = buttons(DIRECT[item.k].options); }
  else if (item.kind === 'pair') {
    kicker = UI.pair; q = PAIR.q;
    body = PAIR.options.map((o) => `<button type="button" class="dq-opt dq-card" data-v="${o[0]}"><span class="dq-h">${t(o[1])}</span><span class="dq-t">${t(o[2])}</span></button>`).join('');
  }
  panel.className = `dq dq-${item.kind}`;
  panel.innerHTML = `<button type="button" class="dq-fold" aria-expanded="true">${t(UI.fold)}</button><p class="dq-k">${t(kicker)}</p>${pre}<h2 id="dq-q" class="dq-q">${t(q)}</h2>
    <div class="dq-opts" role="group" aria-labelledby="dq-q">${body}</div>${item.kind === 'pair' ? others(PAIR.options.map((o) => o[0])) : ''}
    ${item.kind === 'first' || item.kind === 'last' ? '' : `<button type="button" class="dq-skip">${UI.skip}</button>`}`;
  panel.hidden = false;
  requestAnimationFrame(() => panel.classList.add('on'));
  say(`${kicker}. ${q}`);
}
function reveal(k, v) {
  const o = DIRECT[k].options.find((x) => x[0] === v);
  panel.className = 'dq dq-direct on';
  panel.innerHTML = `<p class="dq-k">${t(UI.direct)} · ${t(o[1])}</p><h2 class="dq-q dq-same" tabindex="-1">${t(UI.same)}</h2>
    <p class="dq-fact">${t(o[2])}</p>${others(o[4])}<button type="button" class="dq-skip dq-go">${UI.go}</button>`;
  panel.querySelector('.dq-same').focus({ preventScroll: true });
  say(`${UI.same}. ${o[2]}`);
}
// On a phone the slip can fold down to its kicker line, so the station stays in view until the visitor answers.
function dock(on) {
  panel.classList.toggle('dock', on);
  const b = panel.querySelector('.dq-fold'); if (b) { b.textContent = on ? UI.unfold : UI.fold; b.setAttribute('aria-expanded', String(!on)); }
}
function hide() {
  showing = null; clearTimeout(timer);
  if (!panel) return;
  if (panel.contains(document.activeElement)) document.getElementById('scene').focus({ preventScroll: true });
  panel.classList.remove('on'); panel.hidden = true;
}
function kept() {
  panel.innerHTML = `<p class="dq-k">${t(UI.kept)}</p>`;
  if (panel.contains(document.activeElement)) document.getElementById('scene').focus({ preventScroll: true });
  say(UI.kept);
  timer = setTimeout(next, 2200);
}
function next() { hide(); const n = queue.shift(); if (n) render(n); }

function answer(v) {
  const it = showing; if (!it) return;
  if (it.kind === 'first') st.first = v;
  else if (it.kind === 'last') st.last = v;
  else if (it.kind === 'ask') st.q[it.i] = v;
  else if (it.kind === 'pair') st.pair = v;
  else if (it.kind === 'direct') { st.dir[it.k] = v; save(); dispatchEvent(new Event('wv:dialogue')); reveal(it.k, v); showing = { kind: 'reveal' }; return; }
  save(); dispatchEvent(new Event('wv:dialogue'));
  kept();
}
function skip() {
  const it = showing; if (!it) return;
  if (it.kind === 'reveal') { next(); return; }
  if (it.kind === 'ask') st.q[it.i] = 'skip';
  else if (it.kind === 'pair') st.pair = 'skip';
  else if (it.kind === 'direct') st.dir[it.k] = 'skip';
  save(); dispatchEvent(new Event('wv:dialogue'));
  next();
}

export function init({ isBlocked }) {
  blocked = isBlocked; load();
  panel = document.createElement('section'); panel.id = 'dq'; panel.className = 'dq'; panel.hidden = true;
  panel.setAttribute('aria-label', 'A question');
  live = document.createElement('p'); live.className = 'sr'; live.setAttribute('aria-live', 'polite');
  document.body.append(panel, live);
  panel.addEventListener('click', (e) => {
    if (e.target.closest('.dq-fold') || (panel.classList.contains('dock') && e.target.closest('.dq-k'))) { dock(!panel.classList.contains('dock')); return; }
    const vb = e.target.closest('.dq-ver'); if (vb) { openVersion(vb.dataset.ver, vb); return; }
    const o = e.target.closest('.dq-opt'); if (o) { answer(o.dataset.v); return; }
    if (e.target.closest('.dq-skip')) skip();
  });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); skip(); } });
  addEventListener('wv:theme', (e) => { load(); st.theme = e.detail && { pick: e.detail.pick, right: !!e.detail.right }; save(); dispatchEvent(new Event('wv:dialogue')); });
  window.__dq = { show: (item) => { queue = []; render(item); }, reset: () => clear(), get state() { return st; } };   // dev hook (remove before release)
}
// Every frame: the first impression comes soon after the visitor steps into the walk; a station's question rises
// after LINGER seconds of standing there. Walking away, or the theatre, the menu or the programme covering the
// walk, puts the question away; it is asked again next time.
let firstT = 0;
export function frame(prog, anchors, walk, still) {
  const now = performance.now() / 1000, dt = Math.min(now - (lastT || now), 0.1); lastT = now;
  if (!walk || blocked()) { if (showing) { hide(); queue = []; } here = -1; firstT = 0; return; }
  if (!st.first) { if (!showing && (firstT += dt) > 1.6) render({ kind: 'first' }); return; }
  let at = -1;
  if (still) for (let i = 0; i < anchors.length; i++) if (Math.abs(anchors[i] - prog) < 0.004) { at = i; break; }
  if (at !== here) {
    here = at; dwell = 0;
    if (showing && showing.kind !== 'reveal') { hide(); queue = []; }
  }
  if (at < 0 || showing) return;
  dwell += dt;
  if (dwell < LINGER) return;
  queue = pending(at);
  if (queue.length) next();
  else dwell = -1e9;   // nothing waits here
}
export function clear() { st = { first: null, last: null, q: {}, dir: {}, pair: null, lifar: {}, theme: null, d: null }; try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } hide(); say(UI.cleared); dwell = 0; }
export const isOpen = () => !!showing;
// Lifar's claims (reader.js): one verdict per claim id, 'yes' | 'no' | 'open'.
export const verdict = (id) => st.lifar[id] || null;
export function setVerdict(id, v) { load(); st.lifar[id] = v; save(); dispatchEvent(new Event('wv:dialogue')); }

// The Your Giselle card: the answers in Swiss columns.
export function cardHTML() {
  const rows = [];
  const imp = (id) => (id ? t(label(IMPRESSION, id)) : `<span class="pg-none">${t('Not answered yet.')}</span>`);
  if (st.first || st.last) {
    rows.push(`<div class="pg-pair"><div><h4>${t(FIRST.kicker)}</h4><p>${imp(st.first)}</p></div><div><h4>${t(LAST.kicker)}</h4><p>${imp(st.last)}</p></div></div>`);
  }
  const asks = Object.keys(ASK).filter((i) => i in st.q).map((i) => `<li><span>${t(TITLES[i])}</span><b>${st.q[i] === 'skip' ? t(UI.skipped) : t(label(ASK[i].options, st.q[i]))}</b></li>`);
  if (asks.length) rows.push(`<h4>${t(UI.stations)}</h4><ul class="pg-ans">${asks.join('')}</ul>`);
  const dirs = Object.entries(DIRECT).filter(([k]) => st.dir[k]).map(([k, d]) => {
    const o = d.options.find((x) => x[0] === st.dir[k]);
    return `<li><span>${t(d.label)}</span><b>${o ? `${t(o[1])}<small>${t(`${UI.shared}: ${o[3]}`)}</small>` : t(UI.skipped)}</b></li>`;
  });
  if (dirs.length) rows.push(`<h4>${t(UI.director)}</h4><ul class="pg-ans">${dirs.join('')}</ul>`);
  if (st.pair) { const o = PAIR.options.find((x) => x[0] === st.pair); rows.push(`<h4>${t(UI.versions)}</h4><ul class="pg-ans"><li><span>${t(UI.moves)}</span><b>${o ? t(o[1]) : t(UI.skipped)}</b></li></ul>`); }
  if (st.theme) rows.push(`<h4>${t(UI.listening)}</h4><ul class="pg-ans"><li><span>${t(UI.wilis)}</span><b>${t(st.theme.right ? UI.found : (UI.heard[st.theme.pick] || UI.skipped))}</b></li></ul>`);
  const lc = LC.filter((c) => st.lifar[c.id]).map((c) => `<li><span>${t(c.short)}</span><b>${t(label(VERDICTS, st.lifar[c.id]) || '')}</b></li>`);
  if (lc.length) rows.push(`<h4>${t(LCUI.kicker)}</h4><ul class="pg-ans">${lc.join('')}</ul>`);
  if (!rows.length) return `<section class="pg-slot"><h3>${t(UI.card)}</h3><p>${t(UI.empty)}</p></section>`;
  return `<section class="pg-slot pg-answers"><h3>${t(UI.card)}</h3>${rows.join('')}<button type="button" class="pg-clear">${t(UI.clear)}</button></section>`;
}

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
