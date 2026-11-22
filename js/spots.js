// Glowing points on the stage pictures: each sits on a real object (the castle, the road, the cottage, the cross,
// the lake) and opens a layer card (Libretto, History, Productions, Interpretation) with references into sources.html.
// The scene's archive print is one more point. And Giselle's daisy, hidden in the Act I meadow.
// Positions come from acts.anchor(act, u, t): the world point the painting's splats sit on, so a point stays on its
// object at every camera. All visible strings are DRAFT.

import { STAGE_UV } from './stage-uv.js';

// A fixture with the schema of js/layers.js (LAYERS), used until that file is wired in.
export const FIXTURE = [
  { id: 'fx-castle', act: 1, scenes: [4], uv: [0.64, 0.3], type: 'Libretto', title: 'The Prince of Courland’s world',
    body: 'In Théophile Gautier’s libretto, Bathilde is the daughter of the Prince of Courland and the fiancée of Albrecht.', refs: ['gautier'] },
  { id: 'fx-procession', act: 1, scenes: [1, 2], uv: [0.42, 0.66], type: 'History', title: 'The set of 1841',
    body: 'At the premiere in 1841 Pierre Ciceri’s set put Giselle’s cottage on one side of the stage and Loys’s hut on the other, with the road to the castle between them.', refs: ['src-collignon-1841'] },
  { id: 'fx-moon', act: 2, scenes: [8, 10], uv: [0.45, 0.32], type: 'History', title: 'Brides who dance at midnight',
    body: 'Heinrich Heine wrote in 1837 that the Wilis are brides who died before their wedding. Théophile Gautier took the legend into the libretto.', refs: ['heine'] },
];

const DAISY_AT = { act: 0, uv: [0.55, 0.88], scenes: [1, 2] };
const PHRASES = ['Il m’aime', 'un peu', 'beaucoup', 'passionnément', 'à la folie', 'pas du tout'];
// DRAFT: twelve light predictions for the visitor's day.
const DAYS = [
  'Your first coffee today will taste as if someone made it only for you.',
  'A small plan of yours will work on the first try today. Count it as a clean pirouette.',
  'Somebody will laugh at your joke today before you reach the end of it.',
  'Today the bus, the lift and the kettle are all on your side.',
  'You will find the exact word you were looking for today, probably in the shower.',
  'Your feet know the steps today, on the stairs and in the harder conversations.',
  'The message you are waiting for will arrive, and it will be kinder than you expect.',
  'Today you will remind someone to water their plants, and the plants will thank you.',
  'The afternoon has a soft spot for you. Spend it on the task you keep moving to tomorrow.',
  'Something you lost will turn up today in a pocket you already checked twice.',
  'Today you will say no to one thing and feel lighter by exactly that thing.',
  'By evening you will have done one small brave thing. The daisy saw it coming.',
];
export const UI = {
  count: (f, n) => `${f} of ${n} found in this scene`,
  close: 'Close',
  print: 'Print',
  openPrint: 'Open the print',
  refs: 'References',
  daisy: 'A daisy in the meadow',
  daisyH: 'Giselle’s daisy',
  daisyIntro: 'In Act I Giselle asks a daisy whether Loys loves her. Pull the petals one by one.',
  pull: 'Pull a petal',
  again: 'Pick another daisy',
  last: (p) => `The last petal says “${p}”. And for your day:`,
};

const KEY = 'wv-found';
let found = new Set();
try { found = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { /* storage unavailable */ }
const keep = (id) => { found.add(id); try { localStorage.setItem(KEY, JSON.stringify([...found])); } catch (e) { /* storage unavailable */ } };

// The Scholar's lens: layers of type 'Smith' show the tag "Marian Smith" and a diamond marker (css .lp-smith).
const tagOf = (L) => (L.type === 'Smith' ? 'Marian Smith' : L.type);
export function initSpots({ acts, layers, nb, esc, print, onOpen }) {
  const host = document.createElement('div'); host.className = 'lp-host'; document.body.append(host);
  const count = document.createElement('p'); count.className = 'lp-count'; document.getElementById('scenes').append(count);
  const card = document.createElement('section');
  card.className = 'lp-card'; card.hidden = true; card.tabIndex = -1; card.setAttribute('role', 'region'); card.setAttribute('aria-labelledby', 'lp-h');
  document.body.append(card);
  let items = [], from = null, scene = -1, daisyBtn = null, petals = 0, total = 0;
  // D3: Marian Smith made visible. A one-time introduction chip, and a "Smith's lens" toggle that lifts her diamonds.
  const SMITH = { lens: 'Smith’s lens', chipH: 'Marian Smith’s lens', chipP: 'A music historian of the 1841 Paris Giselle and author of Ballet and Opera in the Age of Giselle (2000). The diamonds mark her points.', ok: 'Got it' };   // DRAFT D3
  const st = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } } };
  const lens = document.createElement('button');
  lens.type = 'button'; lens.className = 'gl-toggle lp-lens'; lens.textContent = SMITH.lens;
  let lensOn = st.get('wv-smith-lens') === 'on';
  const paintLens = () => { lens.setAttribute('aria-pressed', String(lensOn)); document.body.classList.toggle('smith-lens', lensOn); };
  lens.addEventListener('click', () => { lensOn = !lensOn; st.set('wv-smith-lens', lensOn ? 'on' : 'off'); paintLens(); });
  paintLens();
  const chip = document.createElement('div');
  chip.className = 'sm-chip'; chip.hidden = true; chip.setAttribute('role', 'status');
  chip.innerHTML = `<span class="dia" aria-hidden="true"></span><b>${nb(SMITH.chipH)}</b><button type="button">${SMITH.ok}</button><p>${nb(SMITH.chipP)}</p>`;
  document.body.append(chip);
  let chipT = 0;
  const hideChip = () => { chip.hidden = true; clearTimeout(chipT); };
  chip.querySelector('button').addEventListener('click', hideChip);
  function introSmith() {
    if (st.get('wv-smith-intro')) return;
    st.set('wv-smith-intro', '1'); chip.hidden = false; chipT = setTimeout(hideChip, 12000);
  }

  function close(back = true) {
    if (card.hidden) return;
    card.hidden = true; items.forEach((it) => it.el.setAttribute('aria-expanded', 'false'));
    if (back && from && from.isConnected) from.focus({ preventScroll: true });
    onOpen(false);
  }
  function show(html, btn) {
    from = btn; card.innerHTML = html; card.hidden = false; onOpen(true);
    card.querySelector('h2').focus({ preventScroll: true });
  }
  card.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } if (e.key !== 'Tab') e.stopPropagation(); });
  card.addEventListener('click', (e) => {
    if (e.target.closest('.lp-x')) close();
    else if (e.target.closest('.dz-pull, .dz-petal')) pull();
    else if (e.target.closest('.dz-again')) daisy(true);
  });

  // References read as short citations from sources.html (fetched once, on the first card).
  let cites = null;
  const cite = (r) => (cites && cites[r]) || 'Source';
  function loadCites() {
    if (cites) return;
    cites = {};
    fetch('sources.html').then((x) => x.text()).then((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('[id]').forEach((el) => { const tx = el.textContent.replace(/\s+/g, ' ').trim(); cites[el.id] = tx.length > 90 ? `${tx.slice(0, 88).replace(/\s\S*$/, '')}…` : tx; });
      card.querySelectorAll('[data-ref]').forEach((a) => { a.textContent = cite(a.dataset.ref); });
    }).catch(() => {});
  }
  function openLayer(it) {
    loadCites();
    const L = it.data;
    keep(it.id); it.el.classList.add('found'); it.el.setAttribute('aria-expanded', 'true'); renderCount();
    const refs = (L.refs || []).map((r) => `<li><a href="sources.html#${encodeURIComponent(r)}" data-ref="${esc(r)}">${esc(cite(r))}</a></li>`).join('');
    show(`<header><p class="lp-tag${L.type === 'Smith' ? ' lp-tag-smith' : ''}">${esc(tagOf(L))}</p><button type="button" class="lp-x">${UI.close}</button></header>
      <h2 id="lp-h" tabindex="-1">${esc(nb(L.title))}</h2><p class="lp-body">${esc(nb(L.body))}</p>
      ${refs ? `<h3>${UI.refs}</h3><ul class="lp-refs">${refs}</ul>` : ''}`, it.el);
  }

  // ---------- The daisy ----------
  function daisy(fresh) {
    if (fresh || !petals) { total = 9 + Math.floor(Math.random() * 3); petals = total; }   // 9 to 11 petals: it ends warmly
    const svg = drawDaisy();
    show(`<header><p class="lp-tag">${esc(UI.daisyH)}</p><button type="button" class="lp-x">${UI.close}</button></header>
      <h2 id="lp-h" tabindex="-1">${esc(nb(UI.daisyH))}</h2><p class="lp-body">${esc(nb(UI.daisyIntro))}</p>
      <div class="dz">${svg}</div><p class="dz-say" aria-live="polite"></p>
      <button type="button" class="dz-pull">${UI.pull}</button>`, daisyBtn);
    keep('daisy');
  }
  function drawDaisy() {
    let s = '<svg viewBox="-50 -50 100 100" width="120" height="120" aria-hidden="true">';
    for (let k = 0; k < total; k++) {
      const a = (k / total) * 360, gone = k >= petals;
      s += `<ellipse class="dz-petal${gone ? ' gone' : ''}" data-k="${k}" cx="0" cy="-26" rx="7" ry="20" transform="rotate(${a.toFixed(1)})"/>`;
    }
    return `${s}<circle class="dz-heart" r="11"/></svg>`;
  }
  function pull() {
    if (petals <= 0) return;
    petals--;
    const k = total - petals - 1, say = card.querySelector('.dz-say'), p = card.querySelector(`.dz-petal[data-k="${petals}"]`);
    if (p) p.classList.add('gone');
    const phrase = PHRASES[k % PHRASES.length];
    if (petals > 0) { say.textContent = `${phrase}…`; return; }
    const day = DAYS[Math.floor(Math.random() * DAYS.length)];
    say.innerHTML = `${esc(nb(UI.last(phrase)))}<b>${esc(nb(day))}</b>`;
    const b = card.querySelector('.dz-pull'); b.className = 'dz-again'; b.textContent = UI.again; b.focus({ preventScroll: true });
  }

  // ---------- Per scene ----------
  function renderCount() {
    const n = items.length, f = items.filter((it) => found.has(it.id)).length;
    count.textContent = n ? UI.count(f, n) : '';
  }
  function render(i, act) {
    scene = i; close(false);
    host.textContent = ''; items = [];
    // The stage pictures' own anchors (js/stage-uv.js) win over the uv set on the earlier paintings.
    const at = (L) => STAGE_UV[L.id] || L;
    const list = layers.filter((L) => at(L).act === act + 1 && L.scenes.includes(i)).map((L) => ({ id: L.id, act, uv: at(L).uv, data: L, label: `${tagOf(L)}: ${L.title}`, smith: L.type === 'Smith' }));
    const pr = print(i);
    if (pr) list.push({ id: `print-${i}`, act, uv: pr.uv, print: true, label: `${UI.openPrint}: ${pr.caption}` });
    for (const it of list) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = `lp${it.print ? ' lp-print' : ''}${it.smith ? ' lp-smith' : ''}${found.has(it.id) ? ' found' : ''}`;
      b.setAttribute('aria-label', nb(it.label)); b.setAttribute('aria-expanded', 'false'); b.hidden = true;
      if (it.smith) b.innerHTML = '<span class="lp-name" aria-hidden="true">Marian Smith</span>';
      b.addEventListener('click', () => {
        if (it.print) { keep(it.id); b.classList.add('found'); renderCount(); const o = pr.toggle(); b.setAttribute('aria-expanded', String(o)); return; }
        if (!card.hidden && from === b) close(); else openLayer(it);
      });
      host.append(b); it.el = b; items.push(it);
    }
    daisyBtn = null;
    if (DAISY_AT.scenes.includes(i)) {
      daisyBtn = document.createElement('button'); daisyBtn.type = 'button'; daisyBtn.className = 'dz-btn'; daisyBtn.hidden = true;
      daisyBtn.setAttribute('aria-label', UI.daisy);
      daisyBtn.innerHTML = '<svg viewBox="-10 -10 20 20" width="22" height="22" aria-hidden="true"><g>' + Array.from({ length: 9 }, (_, k) => `<ellipse cx="0" cy="-5" rx="1.7" ry="4.2" transform="rotate(${k * 40})"/>`).join('') + '</g><circle r="2.4"/></svg>';
      daisyBtn.addEventListener('click', () => daisy(false));
      host.append(daisyBtn);
    }
    renderCount();
    if (!lens.isConnected) { const bar = document.querySelector('.tg-bar'); if (bar) bar.prepend(lens); }
    if (!list.some((it) => it.smith)) hideChip();
  }
  // Every frame: place the points while the walk rests at the scene; hide them while it moves.
  function frame(here, avoid) {
    const place = (el, act, uv) => {
      const q = here ? acts.project(acts.anchor(act, uv[0], uv[1])) : null;
      const under = q && avoid.some((r) => q[0] > r.left - 12 && q[0] < r.right + 12 && q[1] > r.top - 12 && q[1] < r.bottom + 12);
      if (q && !under) { el.hidden = false; el.style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px)`; } else if (!el.hidden) el.hidden = true;
    };
    items.forEach((it) => place(it.el, it.act, it.uv));
    if (here && !document.querySelector('.ac.on, .or.on') && items.some((it) => it.smith && !it.el.hidden)) introSmith();
    if (daisyBtn) place(daisyBtn, DAISY_AT.act, DAISY_AT.uv);
    count.hidden = !here;
  }
  return { render, frame, close, get open() { return !card.hidden; }, get el() { return card; } };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
