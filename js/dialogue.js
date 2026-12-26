// Quiet questions on the walk. No typing: a tap on an answer, or Skip. One panel at a time, after the visitor
// has stood at a station for a while. Answers stay on this device under localStorage 'wv-dialogue' and are set on
// the Your Giselle card (programme.js).
// Shape: { first, last, q: { station index: option id | 'skip' }, dir: { who, mad, place, end }, d }.
import { TITLES } from './scenes.js';
import { CLAIMS as LC, VERDICTS, CONTEXT as LCUI } from './lifar.js';
import { PRODUCTIONS } from './productions.js';

const versionName = (id) => { const v = PRODUCTIONS.find((x) => x.id === id); return v ? `${v.name}, ${v.year}` : id; };
export async function openVersion(id, from) {
  const versions = await import('./versions.js');
  versions.openVersion(id, from);
}

const KEY = 'wv-dialogue', NB = ' ', LINGER = 5;
// Typography: a non-breaking space after short words and before the last word (no widows).
export const nb = (s) => s.replace(/(?<=^|[\s( “])([A-Za-z’]{1,3}) /g, `$1${NB}`).replace(/ (\S+)$/, `${NB}$1`);

// Every question asks how the walk lands with you and has no right answer. Option = [id, label, reading].
// The reading is the sentence the Your Giselle card sets down for that answer.
export const FIRST = { kicker: 'Before the walk', q: 'What do you expect Giselle to be about?', options: [
  ['love', 'A love story', 'You came expecting a love story.'], ['ghost', 'A ghost story', 'You came expecting a ghost story.'],
  ['betrayal', 'A story of betrayal', 'You came expecting a story of betrayal.'], ['unsure', 'I don’t know yet', 'You came without an expectation.']] };
export const LAST = { kicker: 'After the walk', q: 'Having walked it, what is Giselle about for you?', options: [
  ['love', 'A love that outlasts death', 'You leave with a love that outlasts death.'], ['betrayal', 'A betrayal that cannot be undone', 'You leave with a betrayal that cannot be undone.'],
  ['forgive', 'Forgiveness, and what it costs', 'You leave with forgiveness and what it costs.'], ['unsure', 'Something I can’t name yet', 'You leave with something you cannot name yet.']] };
const IMPRESSION = FIRST.options;
// Station questions, keyed by the walk index of the station: how it looks to you, to start a conversation after the show.
export const ASK = {
  3: { q: 'Does Albrecht love Giselle, or the idea of her?', options: [
    ['her', 'He loves Giselle', 'You believe Albrecht loves Giselle herself.'],
    ['idea', 'He loves the idea of her', 'You suspect Albrecht loves the idea of her more than the woman.'],
    ['both', 'He loves her and deceives her', 'You see Albrecht as sincere and deceiving at the same time.'],
    ['unsure', 'I can’t tell yet', 'You could not yet tell what Albrecht feels.']] },
  5: { q: 'Hilarion has shown who Albrecht really is. Whose side are you on?', options: [
    ['giselle', 'Giselle’s', 'When the truth came out you stood with Giselle.'],
    ['albrecht', 'Albrecht’s', 'When the truth came out you stood with Albrecht.'],
    ['hilarion', 'Hilarion’s', 'When the truth came out you stood with Hilarion, who told it.'],
    ['none', 'Nobody’s, each had a reason', 'When the truth came out you took nobody’s side, because each had a reason.']] },
  9: { q: 'Myrtha condemns every man who enters the forest. To you she is a judge, or a victim?', options: [
    ['judge', 'A judge', 'You see Myrtha as a judge who keeps a law.'],
    ['victim', 'A victim', 'You see Myrtha as a victim whose pain became a rule.'],
    ['both', 'Both at once', 'You see Myrtha as judge and victim at once.'],
    ['unsure', 'I can’t say yet', 'You could not yet say what Myrtha is.']] },
};
// Branches in the story: where would you take it? Each answer then shows the productions that took the same path.
// Facts only from js/versions.js and its sources. Option = [id, label, fact shown after, shared with, version ids, reading].
export const DIRECT = {
  who: { at: 1, kicker: 'The story forks', label: 'Who Albrecht is', q: 'Who is the man at the second door, in your telling?', options: [
    ['duke', 'A duke in disguise as a villager', 'In the 1841 Paris Opéra staging Albrecht is a duke who courts Giselle disguised as the villager Loys.', 'Coralli and Perrot, 1841', ['coralli'], 'In your telling Albrecht is a duke hiding in a villager’s clothes.'],
    ['landlord', 'One of the owners, across a class divide', 'In Akram Khan’s Giselle (2016) Giselle belongs to the Outcasts, migrant factory workers who live by a huge wall, and Albrecht to the wealthy Landlords; he passes for an Outcast to be with her, English National Ballet writes.', 'Khan 2016', ['khan'], 'In your telling Albrecht stands on the owners’ side of a class divide.'],
    ['man', 'Just a man, with no class divide', 'In David Dawson’s Giselle (Dresden, 2008) the Semperoper’s synopsis names no rank: Albrecht is not quite who he pretends to be, and he hides another relationship from her.', 'Dawson 2008', ['dawson'], 'In your telling Albrecht is just a man, with no class divide between them.'],
  ] },
  mad: { at: 6, kicker: 'The story forks', label: 'The mad scene', q: 'You stage the mad scene. How does Giselle die?', options: [
    ['heart', 'Her heart gives way', 'The published libretto: her mother takes the sword away, and grief and dancing exhaust her strength; earlier she presses a hand to her heart, which often pains her. In Gautier’s letter after the premiere, Albrecht turns the blade aside, yet ‘the blow has reached the heart’. In Mary Skeaping’s version (1971) the sword is snatched away and her weak heart gives way. Alexei Ratmansky (2019) says she dies of a broken heart.', 'the 1841 libretto, Skeaping, Ratmansky', ['coralli', 'ratmansky'], 'You let Giselle’s heart give way.'],
    ['sword', 'She falls on the sword', 'In Gautier’s letter to Heine, printed in La Presse on 5 July 1841, Albrecht turns the sword aside, yet the blow has already reached Giselle’s heart. The Royal Ballet and Opera’s synopsis today has her kill herself with Albrecht’s sword.', 'Gautier’s 1841 letter, the Royal Opera House', ['wright'], 'You let Giselle fall on the sword.'],
    ['open', 'Leave it open', 'In Gautier’s letter to Heine, Albrecht turns the blade aside, yet ‘the blow has reached the heart’. Marian Smith notes in Alastair Macaulay’s Q&A that the Titus and Justamant manuscripts show Giselle did not stab herself in performance.', 'Gautier’s letter and the staging manuscripts', [], 'You leave the manner of her death open.'],
  ] },
  place: { at: 7, kicker: 'The story forks', label: 'Where she goes next', q: 'After the mad scene, where does Giselle go next?', options: [
    ['forest', 'To a grave in a haunted forest', 'The 1841 Paris Opéra staging sets Act II in a haunted forest at night, where Myrtha calls the dead girl into the ring of the Wilis.', 'Coralli and Perrot, 1841', ['coralli'], 'Giselle goes on to a grave in a haunted forest.'],
    ['asylum', 'To a psychiatric hospital', 'In Mats Ek’s Giselle (Cullberg Ballet, 1982) Act II moves to a mental institution, and the Wilis become its patients, as Nancy Goldner described it in 1982.', 'Mats Ek, Cullberg Ballet, 1982', ['ek'], 'Giselle goes on to a psychiatric hospital.'],
    ['ghosts', 'Among the ghosts of the wronged', 'In Akram Khan’s version the Wilis are ghosts of factory workers seeking revenge. In Dada Masilo’s they are spirit ancestors, and Myrtha is a sangoma, a healer.', 'Khan 2016, Masilo 2017', ['khan', 'masilo'], 'Giselle goes on among the ghosts of the wronged.'],
  ] },
  end: { at: 10, kicker: 'The story forks', label: 'The end of Act II', q: 'Dawn breaks and the Wilis fade. How does your Act II end?', options: [
    ['court', 'The court returns', 'The 1841 libretto brings Bathilde and the hunters back after dawn. Alexei Ratmansky brought the nobles back at the Bolshoi in 2019, as the Dancetabs review reports.', 'the 1841 libretto, Ratmansky 2019', ['coralli', 'ratmansky'], 'You end Act II with the court returning.'],
    ['alone', 'Albrecht is left alone', 'Serge Lifar argued that the Russian cuts, the court’s return at dawn among them, came closer to what Gautier wanted, the Paris Opéra reports. In Akram Khan’s Giselle (2016) Albrecht is left alone by the Wall.', 'Lifar, Khan 2016', ['lifar', 'khan'], 'You leave Albrecht alone at dawn.'],
    ['refuse', 'Giselle does not forgive', 'In Dada Masilo’s Giselle, created in 2017, there is no forgiveness in her heart, the British Theatre Guide writes.', 'Masilo 2017', ['masilo'], 'You have Giselle refuse to forgive.'],
  ] },
};
export const UI = { kicker: 'A question', whyAsk: 'There is no right answer. Your answer goes into your own programme card, “Your Giselle”, kept on this device.', whyDir: 'There is no right answer. You choose, then see which productions chose the same. Your choice stays on this device in “Your Giselle”.', whyFrame: 'There is no right answer. This answer and the one at the end of the walk stay on this device for your card, “Your Giselle”; you can disable saving or clear it any time in Privacy.', later: 'Later', seeIt: 'See it', keptIn: 'Kept in “Your Giselle”.', keptWhere: 'Find it any time: the “Your Giselle” button at the top left, or Menu › Your Giselle.', talk: 'Talk it over with whoever you went to the ballet with. Where do your answers differ, and why?', reading: 'Your reading', path: 'Productions that took your turns', direct: 'You direct', pair: 'Two versions', skip: 'Skip', go: 'Continue', same: 'Productions that chose the same', kept: 'Kept in “Your Giselle”: the button at the top left, or Menu › Your Giselle.',
  before: 'Before the walk you chose', card: 'Your Giselle', seeNext: 'Versions to see next', seeNextWhy: 'These productions took the same turns in the story as you did. Open one to read why it was made and what it changes.', canonH: 'Where every Giselle comes from', canon: 'The Petipa Society calls Marius Petipa’s St Petersburg revival, staged five times between 1884 and 1903, the definitive version of Giselle, the one from which all modern productions derive. The Royal Ballet and Opera names Petipa as the choreographer of Giselle as we know it today, who adapted the 1841 production by Jean Coralli and Jules Perrot.', empty: 'The choices you make will be set here.', stations: 'At the stations', director: 'As director',
  other: 'In other versions', fold: 'Later', unfold: 'Answer', listening: 'By ear', wilis: 'The Wilis’ theme', found: 'Found it', heard: { giselle: 'Chose Giselle’s own theme', love: 'Chose the love theme' }, versions: 'Two versions', moves: 'Which moves you', shared: 'Shared with', skipped: 'Skipped', clear: 'Clear my answers', cleared: 'Your answers are cleared.' };

let st = { first: null, last: null, q: {}, dir: {}, lifar: {}, theme: null, d: null };
let panel = null, live = null, showing = null, here = -1, dwell = 0, lastT = 0, queue = [], blocked = () => false, timer = 0;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const t = (s) => esc(nb(s));

function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object') st = { ...st, ...v, q: v.q || {}, dir: v.dir || {}, lifar: v.lifar || {}, theme: v.theme || null }; } catch (e) { /* storage unavailable */ }
}
function save() {
  st.d = new Date().toISOString();
  try {
    if (localStorage.getItem('wv-no-remember') === '1') return;
    localStorage.setItem(KEY, JSON.stringify(st));
  } catch (e) { /* storage unavailable: the session keeps it */ }
}
function say(msg) { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 60); }
const label = (opts, id) => (opts.find((o) => o[0] === id) || [])[1];

// What waits at station i, in order (the last station holds the director's ending, then the last impression).
function pending(i) {
  const out = [];
  if (ASK[i] && !(i in st.q)) out.push({ kind: 'ask', i });
  for (const [k, d] of Object.entries(DIRECT)) if (d.at === i && !st.dir[k]) out.push({ kind: 'direct', k });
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
    if (item.kind === 'last' && label(IMPRESSION, st.first)) pre = `<p class="dq-pre">${t(`${UI.before} “${label(IMPRESSION, st.first)}”.`)}</p>`;
  } else if (item.kind === 'ask') { q = ASK[item.i].q; body = buttons(ASK[item.i].options); }
  else if (item.kind === 'direct') { kicker = DIRECT[item.k].kicker || UI.direct; q = DIRECT[item.k].q; body = buttons(DIRECT[item.k].options); }
  // Two answer columns on a phone hold about sixteen characters each; a longer run glued by non-breaking spaces
  // ("her and deceives her") would be split mid-word, so such a card keeps one column.
  const glued = Math.max(...[...body.matchAll(/class="dq-opt[^>]*>([^<]*)</g)].map((m) => Math.max(...m[1].replace(/&nbsp;/g, '\u00a0').split(' ').map((r) => r.length))), 0);
  panel.className = `dq dq-${item.kind}${glued > 16 ? ' dq-one' : ''}`;
  panel.innerHTML = `<button type="button" class="dq-fold" aria-expanded="true">${t(UI.unfold)}</button><p class="dq-k">${t(kicker)}</p>${pre}<h2 id="dq-q" class="dq-q">${t(q)}</h2>
    <div class="dq-opts" role="group" aria-labelledby="dq-q">${body}</div>
    <p class="dq-why">${t(item.kind === 'first' || item.kind === 'last' ? UI.whyFrame : item.kind === 'direct' ? UI.whyDir : UI.whyAsk)}</p>
    <div class="dq-acts"><button type="button" class="dq-skip">${UI.skip}</button><button type="button" class="dq-later">${UI.later}</button></div>`;
  panel.hidden = false;
  requestAnimationFrame(() => panel.classList.add('on'));
  say(`${kicker}. ${q}`);
}
function reveal(k, v) {
  const o = DIRECT[k].options.find((x) => x[0] === v);
  panel.className = 'dq dq-direct on';
  panel.innerHTML = `<p class="dq-k">${t(DIRECT[k].kicker || UI.direct)} · ${t(o[1])}</p><h2 class="dq-q dq-same" tabindex="-1">${t(UI.same)}</h2>
    <p class="dq-fact">${t(o[2])}</p>${others(o[4])}<p class="dq-why">${t(UI.kept)}</p><div class="dq-acts"><button type="button" class="dq-see">${UI.seeIt}</button><button type="button" class="dq-skip dq-go">${UI.go}</button></div>`;
  panel.querySelector('.dq-same').focus({ preventScroll: true });
  say(`${UI.same}. ${o[2]}`);
}
// On a phone the slip can fold down to its kicker line, so the station stays in view until the visitor answers.
function dock(on) {
  panel.classList.toggle('dock', on);
  const b = panel.querySelector('.dq-fold'); if (b) { b.textContent = UI.unfold; b.setAttribute('aria-expanded', String(!on)); }
}
function hide() {
  showing = null; clearTimeout(timer);
  if (!panel) return;
  if (panel.contains(document.activeElement)) document.getElementById('scene').focus({ preventScroll: true });
  panel.classList.remove('on'); panel.hidden = true;
}
function kept() {
  panel.innerHTML = `<p class="dq-k">${t(UI.keptIn)}</p><p class="dq-why">${t(UI.keptWhere)}</p><div class="dq-acts"><button type="button" class="dq-see">${UI.seeIt}</button><button type="button" class="dq-skip dq-go">${UI.go}</button></div>`;
  if (panel.contains(document.activeElement)) document.getElementById('scene').focus({ preventScroll: true });
  showing = { kind: 'kept' };
  say(UI.kept);
  timer = setTimeout(next, 6000);
}
function next() { hide(); const n = queue.shift(); if (n) render(n); }

function answer(v) {
  const it = showing; if (!it) return;
  if (it.kind === 'first') st.first = v;
  else if (it.kind === 'last') st.last = v;
  else if (it.kind === 'ask') st.q[it.i] = v;
  else if (it.kind === 'direct') { st.dir[it.k] = v; save(); dispatchEvent(new Event('wv:dialogue')); reveal(it.k, v); showing = { kind: 'reveal' }; return; }
  save(); dispatchEvent(new Event('wv:dialogue'));
  kept();
}
// Later: the slip goes away and is not asked again at this station until the visitor has walked on and come back.
function later() {
  if (!showing) return;
  if (matchMedia('(max-width: 560px), (max-height: 520px)').matches && showing.kind !== 'reveal') { dock(true); return; }   // phone: fold to its kicker line
  hide(); queue = []; dwell = -1e9;
}
function skip() {
  const it = showing; if (!it) return;
  if (it.kind === 'reveal' || it.kind === 'kept') { next(); return; }
  if (it.kind === 'first') st.first = 'skip';
  else if (it.kind === 'last') st.last = 'skip';
  else if (it.kind === 'ask') st.q[it.i] = 'skip';
  else if (it.kind === 'direct') st.dir[it.k] = 'skip';
  save(); dispatchEvent(new Event('wv:dialogue'));
  next();
}

let openCard = () => {};
export function init({ isBlocked, openCard: oc }) {
  blocked = isBlocked; if (oc) openCard = oc; load();
  panel = document.createElement('section'); panel.id = 'dq'; panel.className = 'dq'; panel.hidden = true;
  panel.setAttribute('aria-label', 'A question');
  live = document.createElement('p'); live.className = 'sr'; live.setAttribute('aria-live', 'polite');
  document.body.append(panel, live);
  panel.addEventListener('click', (e) => {
    if (e.target.closest('.dq-fold') || (panel.classList.contains('dock') && e.target.closest('.dq-k'))) { dock(!panel.classList.contains('dock')); return; }
    const vb = e.target.closest('.dq-ver'); if (vb) { openVersion(vb.dataset.ver, vb); return; }
    const o = e.target.closest('.dq-opt'); if (o) { answer(o.dataset.v); return; }
    if (e.target.closest('.dq-see')) { hide(); queue = []; dwell = -1e9; openCard(); return; }
    if (e.target.closest('.dq-later')) { later(); return; }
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
    if (showing && showing.kind !== 'reveal' && showing.kind !== 'kept') { hide(); queue = []; }
  }
  if (at < 0 || showing) return;
  dwell += dt;
  if (dwell < LINGER) return;
  queue = pending(at);
  if (queue.length) next();
  else dwell = -1e9;   // nothing waits here
}
export function clear() { st = { first: null, last: null, q: {}, dir: {}, lifar: {}, theme: null, d: null }; try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } hide(); say(UI.cleared); dwell = 0; }
export const isOpen = () => !!showing;
// Lifar's claims (reader.js): one verdict per claim id, 'yes' | 'no' | 'open'.
export const verdict = (id) => st.lifar[id] || null;
export function setVerdict(id, v) { load(); st.lifar[id] = v; save(); dispatchEvent(new Event('wv:dialogue')); }

// The Your Giselle card: a short personal reading, then the answers in Swiss columns.
// How many answers Your Giselle holds (skips do not count): the chip in the walk shows it.
export const answerCount = () => [st.first, st.last, ...Object.values(st.q), ...Object.values(st.dir)].filter((v) => v && v !== 'skip').length;
export const hasAnswers = () => !!(st.first || st.last || Object.keys(st.q).length || Object.keys(st.dir).length);
const said = (opts, id) => (id && id !== 'skip' ? (opts.find((o) => o[0] === id) || [])[2] : '');
// The reading follows the walk: opening impression, then every answer and branch in station order, then the closing one.
function reading() {
  const mid = [...Object.keys(ASK).map((i) => [+i, said(ASK[i].options, st.q[i])]),
    ...Object.entries(DIRECT).map(([k, d]) => { const o = d.options.find((x) => x[0] === st.dir[k]); return [d.at, o ? o[5] : '']; })].sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const parts = [said(FIRST.options, st.first), ...mid, said(LAST.options, st.last)].filter(Boolean);
  if (!parts.length) return '';
  return `<h4>${t(UI.reading)}</h4><p class="pg-read">${parts.map(t).join(' ')}</p><p class="pg-talk">${t(UI.talk)}</p>`;
}
// Versions to see next: the productions that took the most of the visitor's turns, up to three, each a button
// that opens its panel. Then the canonical version every staging descends from.
function nextVersions() {
  const tally = {};
  for (const [k, d] of Object.entries(DIRECT)) { const o = d.options.find((x) => x[0] === st.dir[k]); if (o) for (const id of o[4]) tally[id] = (tally[id] || 0) + 1; }
  const near = Object.entries(tally).sort((x, y) => y[1] - x[1]).slice(0, 3);
  if (!near.length) return '';
  const n = Object.keys(DIRECT).length;
  return `<h4>${t(UI.seeNext)}</h4><p class="pg-note">${t(UI.seeNextWhy)}</p><ul class="pg-next">${near.map(([id, k]) => `<li><button type="button" class="dq-ver" data-ver="${id}">${t(versionName(id))}${NB}→</button><small>${t(`Shares ${k} of${NB}your ${n}${NB}turns`)}</small></li>`).join('')}</ul>`;
}
function canon() {
  return `<div class="pg-canon"><h4>${t(UI.canonH)}</h4><p>${t(UI.canon)}</p><p><button type="button" class="dq-ver" data-ver="petipa">${t(versionName('petipa'))}${NB}→</button></p></div>`;
}
export function cardHTML() {
  const rows = [];
  const rd = reading(); if (rd) rows.push(rd);
  const nv = nextVersions(); if (nv) rows.push(nv);
  rows.push(canon());
  const imp = (opts, id) => (id && id !== 'skip' ? t(label(opts, id)) : `<span class="pg-none">${t(id === 'skip' ? UI.skipped : 'Not answered yet.')}</span>`);
  if (st.first || st.last) {
    rows.push(`<div class="pg-pair"><div><h4>${t(FIRST.kicker)}</h4><p>${imp(FIRST.options, st.first)}</p></div><div><h4>${t(LAST.kicker)}</h4><p>${imp(LAST.options, st.last)}</p></div></div>`);
  }
  const asks = Object.keys(ASK).filter((i) => i in st.q).map((i) => `<li><span>${t(TITLES[i])}</span><b>${st.q[i] === 'skip' ? t(UI.skipped) : t(label(ASK[i].options, st.q[i]) || '')}</b></li>`);
  if (asks.length) rows.push(`<h4>${t(UI.stations)}</h4><ul class="pg-ans">${asks.join('')}</ul>`);
  const dirs = Object.entries(DIRECT).filter(([k]) => st.dir[k]).map(([k, d]) => {
    const o = d.options.find((x) => x[0] === st.dir[k]);
    return `<li><span>${t(d.label)}</span><b>${o ? `${t(o[1])}<small>${t(`${UI.shared}: ${o[3]}`)}</small>` : t(UI.skipped)}</b></li>`;
  });
  if (dirs.length) rows.push(`<h4>${t(UI.director)}</h4><ul class="pg-ans">${dirs.join('')}</ul>`);
  if (st.theme) rows.push(`<h4>${t(UI.listening)}</h4><ul class="pg-ans"><li><span>${t(UI.wilis)}</span><b>${t(st.theme.right ? UI.found : (UI.heard[st.theme.pick] || UI.skipped))}</b></li></ul>`);
  const lc = LC.filter((c) => st.lifar[c.id]).map((c) => `<li><span>${t(c.short)}</span><b>${t(label(VERDICTS, st.lifar[c.id]) || '')}</b></li>`);
  if (lc.length) rows.push(`<h4>${t(LCUI.kicker)}</h4><ul class="pg-ans">${lc.join('')}</ul>`);
  if (rows.length === 1) return `<section class="pg-slot"><h3>${t(UI.card)}</h3><p>${t(UI.empty)}</p>${rows[0]}</section>`;
  return `<section class="pg-slot pg-answers"><h3>${t(UI.card)}</h3>${rows.join('')}<button type="button" class="pg-clear">${t(UI.clear)}</button></section>`;
}

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
