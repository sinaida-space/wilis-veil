// The record sleeve: a companion to the Gramophone that never makes a sound. The page is complete without this file.
// Here the parts take shape: the sleeve turns, opens and gives up its record, the booklet turns its pages, and the baton
// moves over the score map. The record is the Gramophone's own pressing (js/vinyl.js), cut as two sides.
// Every card on the desk keeps its address (#stop-3, #theme-love, #thread-horn), so a link can open any of them.
import { CUT, dice, printVinyl, reflectVinyl } from './vinyl.js';

const root = document.querySelector('.ed-scorebook');
const part = (name) => root.querySelector(`[data-sb="${name}"]`);
const all = (q, from = root) => [...from.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((done) => setTimeout(done, calm.matches ? 0 : ms));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const address = (id) => { history.replaceState(history.state, '', '#' + id); dispatchEvent(new Event('wv-address')); };

root.classList.add('is-live');

/* ---- the sleeve ---- */
const stage = part('stage'), object = part('object'), disc = part('disc'), say = part('say');
const buttons = Object.fromEntries(all('[data-do]').map((b) => [b.dataset.do, b]));
const titles = all('.sb-sidelist a').map((a) => ({ k: a.dataset.theme, t: a.textContent, act: a.closest('.sb-sidelist') }));
const lists = all('.sb-sidelist');
const sides = lists.map((l) => titles.filter((t) => t.act === l));
const state = { view: 'front', side: 1, busy: false, manual: false };

const SAY = {
  front: 'Front. Fifteen rings for fifteen themes, clockwise through both acts. The label shows through the hole.',
  back: 'Back. Choose a title to follow it on the conductor’s desk.',
  open: () => `Open. Side ${state.side === 1 ? 'one, Act I' : 'two, Act II'}. Choose a groove to find its theme on the desk.`,
};
const tell = (text) => { if (say.textContent !== text) say.textContent = text; };
const resting = () => tell(typeof SAY[state.view] === 'function' ? SAY[state.view]() : SAY[state.view]);
const set = (el, props) => { for (const [k, v] of Object.entries(props)) el.style.setProperty(k, v); };

function pose() {
  const S = object.offsetWidth, W = stage.clientWidth, tall = W < 620, open = state.view === 'open';
  stage.dataset.view = state.view;
  stage.classList.toggle('is-tall', tall);
  // The titles need more room than a small square has, so the back of a small sleeve runs long.
  const back = part('back'), more = back.firstElementChild.offsetHeight - S, long = more > (tall ? 1 : 72);
  stage.classList.toggle('is-long', long);
  if (long) set(stage, { '--back': S + more + 'px' });
  back.style.height = more > 0 ? S + more + 'px' : '';
  const k = open && !tall ? Math.min(1, W / (S * 2.5)) : 1;
  set(object, {
    '--k': k.toFixed(4),
    '--turn': state.view === 'back' ? '180deg' : '0deg',
    '--door': open ? (tall ? '178deg' : '-178deg') : '0deg',
    '--sx': open && !tall ? (S * k * 0.258).toFixed(1) + 'px' : '0px',
    '--sy': open && tall ? S + 'px' : state.view === 'back' && !long && more > 0 ? -more / 2 + 'px' : '0px',
    '--px': open && !tall ? '51.5%' : tall ? '0%' : '2.6%',
    '--py': open && tall ? '49%' : '0%',
    '--roll': open ? '38deg' : '0deg',
    '--side': state.side === 2 ? '180deg' : '0deg',
  });
  const shown = { front: state.view === 'front', back: state.view === 'back', inside: open, pocket: open };
  for (const [name, on] of Object.entries(shown)) {
    const face = part(name);
    face.inert = !on;
    face.setAttribute('aria-hidden', String(!on));
  }
  buttons.turn.hidden = open;
  buttons.turn.textContent = state.view === 'back' ? 'Turn it back' : 'Turn it over';
  buttons.open.textContent = open ? 'Close the sleeve' : 'Open the sleeve';
  buttons.side.hidden = !open;
  buttons.side.textContent = `Turn to side ${state.side === 1 ? 'two' : 'one'}`;
  resting();
}
function view(next, { auto = false } = {}) {
  if (state.busy) return;
  if (!auto) state.manual = true;
  if (state.view === next) return;
  state.view = next; mark(-1);
  if (next !== 'open') state.side = 1;
  pose();
}
// The record has to leave the pocket before it can be turned.
async function turnRecord() {
  if (state.busy || state.view !== 'open') return;
  state.manual = true;
  state.busy = true; mark(-1);
  const tall = stage.classList.contains('is-tall'), S = object.offsetWidth, k = Math.min(1, stage.clientWidth / (S * 3.08));
  set(object, tall ? { '--py': '103%' } : { '--px': '104%', '--k': k.toFixed(4), '--sx': (S * k * -0.02).toFixed(1) + 'px' });
  if (tall) disc.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  await wait(620);
  state.side = 3 - state.side;
  set(object, { '--side': state.side === 2 ? '180deg' : '0deg' });
  await wait(640);
  state.busy = false; pose();
}
buttons.turn.addEventListener('click', () => view(state.view === 'back' ? 'front' : 'back'));
buttons.open.addEventListener('click', () => view(state.view === 'open' ? 'front' : 'open'));
buttons.side.addEventListener('click', turnRecord);
part('buttons').hidden = false;

// The hand on the paper: a light tilt under the pointer, and a drag across the sleeve turns it over.
let grip = null, pull = null, dragged = -1e4;
stage.addEventListener('pointermove', (e) => {
  if (grip) {
    const d = e.clientX - grip.x;
    if (!grip.moved && Math.abs(d) < 8) return;
    if (!grip.moved) { grip.moved = true; object.classList.add('is-held'); object.setPointerCapture?.(e.pointerId); }
    grip.d = d;
    set(object, { '--turn': grip.from + d / object.offsetWidth * 170 + 'deg' });
    return;
  }
  if (e.pointerType !== 'mouse' || calm.matches || state.view === 'open') return;
  const b = stage.getBoundingClientRect();
  set(object, { '--ry': ((e.clientX - b.left) / b.width - 0.5) * 16 + 'deg', '--rx': (0.5 - (e.clientY - b.top) / b.height) * 9 + 'deg' });
});
stage.addEventListener('pointerleave', () => { if (!grip) set(object, { '--rx': '0deg', '--ry': '0deg' }); });
object.addEventListener('pointerdown', (e) => {
  if (e.button || state.busy) return;
  if (state.view === 'open') { if (disc.contains(e.target)) pull = e.clientX; return; }
  grip = { x: e.clientX, d: 0, moved: false, from: state.view === 'back' ? 180 : 0 };
});
object.addEventListener('pointermove', (e) => {            // a sideways pull on the record itself turns the record
  if (pull === null || Math.abs(e.clientX - pull) < 36) return;
  pull = null; dragged = performance.now(); turnRecord();
});
object.addEventListener('click', (e) => {
  if (performance.now() - dragged < 400) { e.preventDefault(); e.stopPropagation(); return; }
  if (state.view === 'front' && part('front').contains(e.target)) view('open');
}, true);
function release() {
  pull = null;
  if (!grip) return;
  const { d, moved, from } = grip; grip = null;
  if (!moved) return;
  object.classList.remove('is-held');
  dragged = performance.now();
  const turned = Math.abs(d) > object.offsetWidth * 0.24;
  if (!turned) { pose(); return; }
  // Let the paper finish in the direction it was going, then set the angle back to its plain value unseen.
  state.manual = true;
  state.view = state.view === 'back' ? 'front' : 'back';
  const end = from + (d < 0 ? -180 : 180);
  set(object, { '--turn': end + 'deg' });
  wait(1050).then(() => { if (grip) return; object.classList.add('is-held'); pose(); void object.offsetWidth; object.classList.remove('is-held'); });
  stage.dataset.view = state.view; resting();
}
addEventListener('pointerup', release);
addEventListener('pointercancel', release);

/* the pressing, cut twice: nine themes on one side, six on the other */
const bandOf = (n) => (i) => { const w = (CUT[1] - CUT[0]) / n; return [CUT[1] - i * w, CUT[1] - (i + 1) * w]; };
const faces = all('.sb-side');
let pressed = 0;
function press(art) {
  const size = Math.round(disc.offsetWidth * Math.min(2, Math.max(1.5, devicePixelRatio || 1)));
  if (!size || size === pressed) return;
  pressed = size;
  faces.forEach((face, n) => {
    const tracks = sides[n], band = bandOf(tracks.length), R = size / 2 - 1;
    all('canvas', face).forEach((c) => c.remove());
    for (const kind of ['is-face', 'is-light']) {
      const c = document.createElement('canvas'); c.width = c.height = size; c.className = kind;
      const g = c.getContext('2d'); if (!g) return;
      g.translate(size / 2, size / 2);
      if (kind === 'is-face') printVinyl(g, R, tracks, band, dice(7 + n), art);
      else if (g.createConicGradient) reflectVinyl(g, R, 1, band, tracks.length);
      face.append(c);
    }
    face.hidden = false;
  });
}
const groove = document.createElement('span');
groove.className = 'sb-groove';
let lit = -1;
function mark(i) {
  if (i === lit) return;
  lit = i;
  if (i < 0) { groove.classList.remove('is-on'); return; }
  const [o, n] = bandOf(sides[state.side - 1].length)(i);
  faces[state.side - 1].append(groove);
  set(groove, { '--i': (1 - o) * 50 + '%', '--w': (o - n) / 2 * disc.offsetWidth + 'px' });
  groove.classList.add('is-on');
  tell(`Groove ${titles.indexOf(sides[state.side - 1][i]) + 1}. ${sides[state.side - 1][i].t}. Choose it to see where it belongs.`);
}
function grooveAt(e) {
  if (state.view !== 'open' || state.busy) return -1;
  const b = disc.getBoundingClientRect(), r = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / (b.width / 2);
  const band = bandOf(sides[state.side - 1].length);
  return sides[state.side - 1].findIndex((_, i) => r <= band(i)[0] && r > band(i)[1]);
}
disc.addEventListener('pointermove', (e) => { const i = grooveAt(e); if (i >= 0) mark(i); else if (lit >= 0) { mark(-1); resting(); } });
disc.addEventListener('pointerleave', () => { if (lit >= 0) { mark(-1); resting(); } });
disc.addEventListener('click', (e) => { const i = grooveAt(e); if (i >= 0) open('theme-' + sides[state.side - 1][i].k, { go: true }); });

const art = new Image();
art.src = all('.p-plate img')[0].getAttribute('src');
Promise.allSettled([art.decode(), document.fonts.load('650 22px Inter'), document.fonts.load('900 60px Inter')]).then(() => press(art));

let settle = 0;
new ResizeObserver(() => {
  object.classList.add('is-held'); pose();
  clearTimeout(settle); settle = setTimeout(() => { object.classList.remove('is-held'); if (pressed) press(art); }, 160);
}).observe(stage);

/* ---- the booklet: eight pages on four leaves, or one page at a time in a narrow pane ---- */
const book = part('book'), leaves = all('.sb-leaf'), pages = all('.sb-page'), folio = part('folio'), turner = part('turner');
const steps = all('[data-page]', turner);
let page = 0;
const spread = () => root.clientWidth >= 860;
function leafTo(p, turned) {
  const wide = spread(), last = pages.length - 1;
  page = clamp(p, 0, last);
  if (wide && page % 2 === 0 && page > 0) page--;          // a spread is named by its left-hand page
  const s = Math.ceil(page / 2);                           // how many leaves lie on the left
  const on = wide ? [s * 2 - 1, s * 2].filter((i) => i >= 0 && i <= last) : [page];
  leaves.forEach((leaf, i) => {
    const left = wide && i < s, was = leaf.classList.contains('is-turned');
    leaf.classList.toggle('is-turned', left);
    leaf.style.zIndex = left ? i + 1 : leaves.length - i;
    if (turned && left !== was && !calm.matches) {
      leaf.style.zIndex = 20;
      setTimeout(() => { leaf.style.zIndex = leaf.classList.contains('is-turned') ? i + 1 : leaves.length - i; }, 560);
    }
  });
  pages.forEach((el, i) => {
    const visible = on.includes(i);
    el.classList.toggle('is-open', visible);
    el.inert = !visible;
    el.setAttribute('aria-hidden', String(!visible));
  });
  book.dataset.at = s === 0 ? 'start' : s === leaves.length ? 'end' : 'middle';
  const named = on.map((i) => i + 1);
  folio.textContent = named.length > 1 ? `Pages ${named[0]} and ${named[1]} of ${pages.length}` : `Page ${named[0]} of ${pages.length}`;
  steps[0].setAttribute('aria-disabled', String(on[0] === 0));
  steps[1].setAttribute('aria-disabled', String(on.at(-1) === last));
}
function turnPage(by) {
  const wide = spread();
  if (!wide) return leafTo(page + by, true);
  const s = clamp(Math.ceil(page / 2) + by, 0, leaves.length);
  leafTo(s ? s * 2 - 1 : 0, true);
}
steps.forEach((b) => b.addEventListener('click', () => turnPage(Number(b.dataset.page))));
turner.hidden = false;
root.querySelector('#booklet').addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault(); turnPage(e.key === 'ArrowRight' ? 1 : -1);
});
book.addEventListener('click', (e) => {                    // the paper itself: a click on either half turns that way
  if (e.target.closest('a') || !getSelection().isCollapsed) return;
  const i = pages.indexOf(e.target.closest('.sb-page'));
  if (i >= 0 && spread()) turnPage(i % 2 ? -1 : 1);
});
let wide = spread();
new ResizeObserver(() => { if (spread() !== wide) { wide = spread(); leafTo(page); } }).observe(root);
const bookletFold = part('bookletFold');
if (bookletFold) bookletFold.addEventListener('toggle', () => { if (bookletFold.open) leafTo(page); });
leafTo(0);

// At the act boundary (scrolling past the top of the sleeve), show the reverse track list unless the user chose a side manually.
const sleeveSec = root.querySelector('#sleeve');
if (sleeveSec) {
  let sRaf = 0;
  const syncSleeveScroll = () => {
    sRaf = 0;
    if (state.manual || state.busy || calm.matches || state.view === 'open') return;
    const r = sleeveSec.getBoundingClientRect();
    const pastBoundary = r.top < -Math.min(180, innerHeight * 0.22);
    const back = root.querySelector('.sb-back');
    if (back && back.offsetHeight > back.parentElement.offsetHeight + 24) return;   // a longer back would push the page about under the reader: it turns by hand
    if (pastBoundary && state.view === 'front') view('back', { auto: true });
    else if (!pastBoundary && state.view === 'back') view('front', { auto: true });
  };
  addEventListener('scroll', () => { if (!sRaf) sRaf = requestAnimationFrame(syncSleeveScroll); }, { passive: true });
}

/* ---- the desk ---- */
const work = part('work'), sheet = part('sheet'), map = part('map'), field = part('field'), baton = part('baton'), run = part('run'), status = part('status');
const cards = new Map(all('.sb-card').map((c) => [c.id, c]));
const rows = all('.sb-row'), arcs = all('.sb-arcs path'), nums = all('.sb-nums li'), chips = all('.sb-chips a');
const at = nums.map((li) => parseFloat(li.style.getPropertyValue('--x')));
const names = nums.map((li, i) => cards.get(`stop-${i + 1}`).querySelector('h4').textContent);
let now = '', stop = 1;
const shaft = document.createElement('i');
shaft.className = 'sb-shaft'; field.before(shaft); shaft.append(field.querySelector('.sb-baton'));
part('ledge').hidden = false;

function place(x) { map.style.setProperty('--at', x.toFixed(2) + '%'); }
function light(s) {                                        // what is in play at stop s, what it prepares and what it recalls
  rows.forEach((r) => {
    const hit = r.dataset.stops.split(' ').includes(String(s)); r.classList.toggle('is-hit', hit);
    all('.mk', r).forEach((m) => m.classList.toggle('is-now', hit && Number(m.dataset.s) === s));
  });
  arcs.forEach((a) => { a.classList.toggle('is-ahead', Number(a.dataset.a) === s); a.classList.toggle('is-past', Number(a.dataset.b) === s); });
  nums.forEach((li, i) => { const a = li.firstElementChild; if (i + 1 === s) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
}
const clear = () => {
  light(0); map.classList.remove('is-tracing');
  rows.forEach((r) => { r.classList.remove('is-on'); r.querySelector('a').removeAttribute('aria-current'); });
  arcs.forEach((a) => a.classList.remove('is-lit'));
  nums.forEach((li) => li.classList.remove('is-in'));
  chips.forEach((c) => c.removeAttribute('aria-current'));
};
const beside = () => work.clientWidth >= 1040;

function open(id, { go = false, focus = false, quiet = false } = {}) {
  const card = cards.get(id);
  if (!card) return false;
  halt();
  if (id !== now) {
    if (now) cards.get(now).classList.remove('is-open');
    card.classList.add('is-open'); now = id;
    clear();
    const [kind, key] = [id.slice(0, id.indexOf('-')), id.slice(id.indexOf('-') + 1)];
    if (kind === 'stop') {
      stop = Number(key); baton.value = stop; place(at[stop - 1]); light(stop);
    } else if (kind === 'theme') {
      map.classList.add('is-tracing');
      const row = rows.find((r) => r.dataset.theme === key);
      row.classList.add('is-on'); row.querySelector('a').setAttribute('aria-current', 'true');
      nums.forEach((li, i) => li.classList.toggle('is-in', row.dataset.stops.split(' ').includes(String(i + 1))));
    } else {
      const lit = arcs.filter((a) => a.parentNode.dataset.thread === key);
      lit.forEach((a) => a.classList.add('is-lit'));
      const on = new Set(lit.flatMap((a) => [Number(a.dataset.a), Number(a.dataset.b)]));
      nums.forEach((li, i) => li.classList.toggle('is-in', on.has(i + 1)));
      chips.find((c) => c.dataset.thread === key).setAttribute('aria-current', 'true');
      const threadsFold = part('threadsFold');
      if (threadsFold && !threadsFold.open) threadsFold.open = true;
    }
    baton.setAttribute('aria-valuetext', `Stop ${stop}, ${names[stop - 1]}, Act ${stop < 8 ? 'I' : 'II'}`);
  }
  if (!quiet) { address(id); status.textContent = card.querySelector('h4').textContent; }
  const behavior = calm.matches ? 'auto' : 'smooth';
  if (go) (beside() ? work : card).scrollIntoView({ block: 'start', behavior });
  if (focus) card.querySelector('h4').focus({ preventScroll: true });
  return true;
}

// Open any closed ancestor <details> when a hash or in-page link targets an id inside it.
const openAncestors = (target) => {
  let opened = false;
  for (let el = target; el; el = el.parentElement) {
    if (el.tagName === 'DETAILS' && !el.open) { el.open = true; opened = true; }
  }
  return opened;
};

root.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const id = a.getAttribute('href').slice(1);
  if (id === 'booklet' && bookletFold && !bookletFold.open) { bookletFold.open = true; leafTo(page); }
  const target = document.getElementById(id);
  if (target && !cards.has(id)) {
    const opened = openAncestors(target);
    const pg = target.closest('.sb-page');
    if (pg) { const idx = pages.indexOf(pg); if (idx >= 0) leafTo(idx); }
    if (opened) requestAnimationFrame(() => target.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }));
    return;
  }
  if (!cards.has(id)) return;
  e.preventDefault();
  const fromSheet = sheet.contains(a), fromCard = !!a.closest('.sb-card');
  if (fromSheet) open(id, { go: !beside() });              // keep the hand on the map when the card is beside it
  else open(id, { go: !fromCard || !beside(), focus: true });
});

// The baton: drag anywhere on the map or along the ledge, or use the arrow keys.
baton.addEventListener('input', () => open('stop-' + baton.value));
const nearest = (x) => at.reduce((best, v, i) => (Math.abs(v - x) < Math.abs(at[best] - x) ? i : best), 0) + 1;
let beat = false;
const lead = (e) => {
  const b = field.getBoundingClientRect(), x = clamp((e.clientX - b.left) / b.width * 100, at[0], at[10]);
  const s = nearest(x);
  if (now !== 'stop-' + s) open('stop-' + s, { quiet: true });
  place(x);
};
for (const el of [field, part('ledge')]) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    beat = true; el.setPointerCapture(e.pointerId); lead(e);
    if (e.pointerType === 'mouse') { e.preventDefault(); map.classList.add('is-held'); }
  });
  el.addEventListener('pointermove', (e) => { if (beat) { map.classList.add('is-held'); lead(e); } });
  const drop = () => {
    if (!beat) return;
    beat = false; map.classList.remove('is-held');
    now = now || 'stop-1'; place(at[stop - 1]); open('stop-' + stop);
    baton.focus({ preventScroll: true });
  };
  el.addEventListener('pointerup', drop);
  el.addEventListener('pointercancel', drop);
}

// Both acts in eighteen seconds, without a sound: the marks light as the baton passes, with a rest for the interval.
let frame = 0;
function halt() {
  if (!frame) return;
  cancelAnimationFrame(frame); frame = 0;
  map.classList.remove('is-held'); run.setAttribute('aria-pressed', 'false'); run.textContent = 'Run both acts in silence';
}
function silentRun() {
  if (frame) { halt(); open('stop-' + stop); return; }
  open('stop-1', { quiet: true });
  run.setAttribute('aria-pressed', 'true'); run.textContent = 'Stop the run';
  map.classList.add('is-held');
  const total = 18000, start = performance.now(); let seen = 1;
  const tick = (t) => {
    const p = (t - start) / total;
    if (p >= 1) { halt(); open('stop-11'); return; }
    place(at[0] + (at[10] - at[0]) * p);
    const s = nearest(at[0] + (at[10] - at[0]) * p);
    if (s !== seen) { seen = stop = s; light(s); }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}
run.addEventListener('click', silentRun);
const mayRun = () => { run.hidden = calm.matches; if (calm.matches) halt(); };
mayRun(); calm.addEventListener('change', mayRun);
document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); });

// An address opens its card or ancestor disclosure, on arrival and afterwards.
const arrive = (first) => {
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
  if (cards.has(id)) { open(id, { go: true, quiet: true }); return; }
  if (!id) return;
  if (id === 'booklet' && bookletFold && !bookletFold.open) { bookletFold.open = true; leafTo(page); }
  const target = document.getElementById(id);
  if (!target) return;
  const opened = openAncestors(target);
  const pg = target.closest('.sb-page');
  if (pg) { const idx = pages.indexOf(pg); if (idx >= 0) leafTo(idx); }
  if (first || opened) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
};
open('stop-1', { quiet: true });
pose();
addEventListener('hashchange', () => arrive(false));
arrive(true);

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
