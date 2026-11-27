// Search by meaning for Wili's Veil (prototype). The query is read as ideas (js/search-concepts.js): "музыка в
// балете" and "music in the ballet" both become music, the orchestra pit and ballet basics, and each text is ranked
// by how much it is about those ideas, plus a plain word match for exact names. No model, no server: the index
// (js/search-index.json, built by tools/build-search.mjs) loads on the first search, about 100 kB.
import { CONCEPTS, STOP } from './search-concepts.js';
import { words } from './search-text.js';

const norm = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/[’'`]/g, '').replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rxEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let INDEX = null, LSA = null;
const load = () => INDEX || (INDEX = fetch('js/search-index.json').then((r) => r.json()).then((j) => {
  j.docs.forEach((d) => { d.low = norm(d.t + ' ' + d.x); d.tlow = norm(d.t); d.vn = Math.hypot(...d.v) || 1; });
  const L = j.lsa, raw = Uint8Array.from(atob(L.terms), (c) => c.charCodeAt(0));
  L.T = new Int8Array(raw.buffer); L.at = new Map(L.vocab.map((w, i) => [w, i]));
  LSA = L; return j.docs;
}));

// Which ideas the query is about, with a weight: 1 when named, 0.35 when only a neighbour of a named idea.
export function readQuery(q) {
  const n = norm(q), all = n.split(' ').filter((t) => t && !STOP.has(t));
  // "ballet" and "Giselle" are what the whole guide is about: they count only when nothing else is asked.
  const rest = all.filter((t) => !DOMAIN.some((d) => t.startsWith(d)));
  const toks = rest.length ? rest : all;
  const stem = (t) => (t.length >= 6 ? t.slice(0, t.length - 2) : t);
  const hit = (term) => {
    term = norm(term);
    if (term.includes(' ')) return n.includes(term);
    return toks.some((t) => t.startsWith(term) || (t.length >= 4 && term.startsWith(stem(t))));
  };
  const w = {};
  for (const c of CONCEPTS) if (c.q.some(hit) || c.en.some((e) => e.length > 3 && hit(e))) w[c.id] = 1;
  for (const c of CONCEPTS) if (w[c.id] === 1) for (const r of c.rel || []) if (!w[r]) w[r] = 0.35;
  return { w, toks };
}
const DOMAIN = ['ballet', 'балет', 'giselle', 'жизел'];

// The query as a vector of meaning: its own words, plus the English words of the ideas it names (so a query in
// different words, or another language, still lands in the right part of the space).
function queryVector(q, w) {
  const bag = new Map(), add = (t, x) => { if (LSA.at.has(t)) bag.set(t, (bag.get(t) || 0) + x); };
  words(q).forEach((t) => add(t, 1));
  for (const c of CONCEPTS) if (w[c.id]) c.en.forEach((e) => words(e).forEach((t) => add(t, 0.5 * w[c.id])));
  if (!bag.size) return null;
  const v = new Float32Array(LSA.k);
  bag.forEach((x, t) => { const j = LSA.at.get(t), f = x * LSA.idf[j]; for (let k = 0; k < LSA.k; k++) v[k] += f * LSA.T[j * LSA.k + k]; });
  const n = Math.hypot(...v) || 1; return v.map((x) => x / n);
}

export async function search(q, max = 8) {
  const docs = await load();
  const { w, toks } = readQuery(q);
  if (!toks.length) return [];
  const qv = queryVector(q, w);
  const wordsQ = toks.filter((t) => t.length > 2);
  // Three signals, each scaled to 0..1 across the entries: the ideas named, the vector of meaning, exact words.
  const rows = docs.map((d) => {
    let c = 0, x = 0; const why = [];
    for (const k in w) if (d.c[k]) { c += w[k] * d.c[k]; if (w[k] === 1) why.push(k); }
    for (const t of wordsQ) {
      const m = d.low.match(new RegExp(`(^|\\s)${rxEsc(t.slice(0, Math.max(4, t.length - 1)))}`, 'g'));
      if (m) x += Math.log(1 + m.length) + (d.tlow.includes(t) ? 1.5 : 0);
    }
    let v = 0; if (qv) { for (let k = 0; k < qv.length; k++) v += qv[k] * d.v[k]; v = Math.max(0, v / d.vn); }
    return { d, c, x, v, why };
  });
  const mc = Math.max(1e-6, ...rows.map((r) => r.c)), mx = Math.max(1e-6, ...rows.map((r) => r.x)), mv = Math.max(1e-6, ...rows.map((r) => r.v));
  rows.forEach((r) => { r.s = 0.4 * r.c / mc + 0.4 * r.v / mv + 0.2 * r.x / mx; });
  return rows.filter((r) => r.s > 0.28).sort((a, b) => b.s - a.s).slice(0, max)
    .map(({ d, s, why }) => ({ ...d, score: s, why: why.sort((a, b) => (d.c[b] || 0) - (d.c[a] || 0)).slice(0, 2).map((id) => CONCEPTS.find((c) => c.id === id).label), snip: snippet(d, w, wordsQ) }));
}

// The sentence that carries the most of the query, with the matching words marked.
function snippet(d, w, words) {
  const terms = [...words.map((t) => t.slice(0, Math.max(4, t.length - 1)))];
  for (const c of CONCEPTS) if (w[c.id] === 1) terms.push(...c.en);
  // Short words mark only themselves and their plain endings, so "mad" marks "madness" and never "made".
  const long = terms.filter((t) => t.length > 4).map(rxEsc), short = terms.filter((t) => t.length <= 4).map(rxEsc);
  const alts = [long.length && `(?:${long.join('|')})[\\p{L}]*`, short.length && `(?:${short.join('|')})(?:s|es|ness)?(?![\\p{L}])`].filter(Boolean);
  if (!alts.length) alts.push('(?!)');
  const rx = new RegExp(`(^|[^\\p{L}])(?:${alts.join('|')})`, 'giu');
  const sents = d.x.match(/[^.!?]+[.!?”]*/g) || [d.x];
  let best = sents[0], n = -1;
  for (const s of sents) { const m = s.match(rx); const k = m ? m.length : 0; if (k > n) { n = k; best = s; } }
  best = best.trim(); if (best.length > 220) best = best.slice(0, 217).replace(/\s\S*$/, '') + '…';
  return esc(best).replace(rx, (m, pre) => `${pre}<mark>${m.slice(pre.length)}</mark>`);
}

// The dialog: a field, the results, Escape to close. go(href) is the variant's way of opening a page.
export function initSearch({ go, openers = [] }) {
  const el = document.createElement('div');
  el.className = 'sr'; el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Search the guide');
  el.innerHTML = `<div class="sr-in">
    <div class="sr-head"><label for="sr-q" class="sr-l">Search the guide by meaning</label><button type="button" class="sr-x">Close</button></div>
    <input id="sr-q" class="sr-q" type="search" autocomplete="off" spellcheck="false" placeholder="music in the ballet" aria-describedby="sr-note" aria-controls="sr-res">
    <p id="sr-note" class="sr-note">Ask in&nbsp;your own words. Try:</p>
    <ul class="sr-try">${['music in the ballet', 'why does Giselle go mad', 'gas light on stage', 'who were the Wilis', 'how to watch a ballet'].map((t) => `<li><button type="button">${t}</button></li>`).join('')}</ul>
    <p class="sr-count" aria-live="polite"></p>
    <ol id="sr-res" class="sr-res"></ol>
  </div>`;
  document.body.appendChild(el);
  const q = el.querySelector('.sr-q'), res = el.querySelector('.sr-res'), count = el.querySelector('.sr-count');
  let last = null, timer = 0, seq = 0;
  async function run() {
    const my = ++seq, v = q.value.trim();
    if (!v) { res.innerHTML = ''; count.textContent = ''; el.classList.remove('has'); return; }
    const r = await search(v);
    if (my !== seq) return;
    el.classList.add('has');
    count.textContent = r.length ? `${r.length} places in the guide` : 'Nothing close yet. Try different words.';
    res.innerHTML = r.map((x) => `<li><a href="${esc(x.href)}"><span class="sr-w">${esc(x.w)}</span><span class="sr-t">${esc(x.t)}</span><span class="sr-s">${x.snip}</span>${x.why.length ? `<span class="sr-why">About ${x.why.map(esc).join(' and ')}</span>` : ''}</a></li>`).join('');
  }
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 120); });
  q.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { const a = res.querySelector('a'); if (a) { e.preventDefault(); a.focus(); } } });
  res.addEventListener('keydown', (e) => {
    const as = [...res.querySelectorAll('a')], i = as.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' && i < as.length - 1) { e.preventDefault(); as[i + 1].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? as[i - 1] : q).focus(); }
  });
  el.querySelector('.sr-try').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { q.value = b.textContent; run(); q.focus(); } });
  res.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a && go) { e.preventDefault(); close(); go(a.getAttribute('href')); } });
  el.querySelector('.sr-x').addEventListener('click', () => close());
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  function open(from, value) {
    last = from || document.activeElement; el.hidden = false; document.documentElement.classList.add('sr-open'); load();
    if (value != null) { q.value = value; run(); q.focus(); q.setSelectionRange(value.length, value.length); } else { q.focus(); q.select(); }
  }
  function close() { el.hidden = true; document.documentElement.classList.remove('sr-open'); if (last && last.focus) last.focus(); }
  openers.forEach((b) => b.addEventListener('click', () => open(b)));
  addEventListener('keydown', (e) => {
    if (e.key === '/' && el.hidden && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); open(); }
  });
  return { open, close };
}
// Je suis le spectre d'une rose que tu portais hier au bal.
