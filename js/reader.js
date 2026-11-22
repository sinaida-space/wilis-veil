// Lifar's claims: a Swiss typographic sequence opened from the book cover on the Archive table.
// Spread 0 sets the context; spreads 1 to 7 each hold one claim, set huge, then For and Against with sources,
// then a tap-only verdict kept in 'wv-dialogue' (dialogue.js) and shown on the Your Giselle card.
// Navigation: ← → / PageUp PageDown / Home End, a horizontal swipe, or the Previous and Next buttons. Esc closes.
import { CONTEXT, CLAIMS, BY, VERDICTS, UI } from './lifar.js';
import { nb, verdict, setVerdict } from './dialogue.js';

const NB = ' ';
let root = null, idx = 0, lastFocus = null, live = null;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const t = (s) => esc(nb(s));
const links = (list) => `<ul class="lc-src">${list.map((w) => `<li><a href="${esc(w.u)}" target="_blank" rel="noopener">${t(w.t)}${NB}↗</a></li>`).join('')}</ul>`;
const TOTAL = CLAIMS.length + 2;   // the context, seven claims, the verdict page (D3)
const END = TOTAL - 1;
// D3 DRAFT strings for the vote and the verdict page.
const D3 = { ask: 'Weigh the claim first, then vote to see the evidence on both sides.', endK: 'After seven claims', endH: 'Your verdict',
  tally: (y, n, o, left) => `${y} convincing · ${n} not convinced · ${o} open${left ? ` · ${left} to${NB}go` : ''}`,
  none: 'No vote', saysFor: 'For', saysAgainst: 'Against', hall: 'Back to the hall', next: 'Next room: Auditorium', again: 'Claim 1 again' };
let NAV = null, MEDIA = null;
export function setReaderNav(fn) { NAV = fn; }
import('./media.js').then((m) => { MEDIA = m.MEDIA || m.default || null; }).catch(() => {});
// The image for a claim from js/media.js (MEDIA.lifar, matched by factId = claim id or by index), or nothing.
function figHTML(id, i) {
  const list = MEDIA && Array.isArray(MEDIA.lifar) ? MEDIA.lifar : [];
  const m = list.find((x) => x && (x.factId === id || x.index === i));
  if (!m || !m.src) return '';
  return `<figure class="lc-fig"><img src="${esc(m.src)}" alt="${esc(m.alt || '')}" loading="lazy" decoding="async"><figcaption>${t([m.caption, m.credit].filter(Boolean).join('. '))}</figcaption></figure>`;
}
const first = (s) => { const m = String(s).match(/^.*?[.!?](?=\s|$)/); return m ? m[0] : String(s); };
function counts() {
  const v = CLAIMS.map((c) => verdict(c.id));
  return { y: v.filter((x) => x === 'yes').length, n: v.filter((x) => x === 'no').length, o: v.filter((x) => x === 'open').length, left: v.filter((x) => !x).length };
}
const tallyText = () => { const k = counts(); return D3.tally(k.y, k.n, k.o, k.left); };

function build() {
  root = document.createElement('div');
  root.className = 'lc'; root.id = 'reader'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'lc-h');
  root.innerHTML = `<div class="lc-sheet">
    <header class="lc-head"><span>Archive · ${t(CONTEXT.kicker)}</span><span class="lc-pos" aria-hidden="true"></span><button type="button" class="lc-close">${UI.close}</button></header>
    <div class="lc-spread"></div>
    <footer class="lc-nav"><button type="button" class="lc-prev">${UI.prev}</button><ol class="lc-dots" aria-hidden="true">${'<li></li>'.repeat(TOTAL)}</ol><button type="button" class="lc-next">${UI.next}</button></footer>
  </div>`;
  live = document.createElement('p'); live.className = 'sr'; live.setAttribute('aria-live', 'polite');
  root.append(live);
  document.body.append(root);
  root.querySelector('.lc-close').addEventListener('click', close);
  root.querySelector('.lc-prev').addEventListener('click', () => show(idx - 1, true));
  root.querySelector('.lc-next').addEventListener('click', () => show(idx + 1, true));
  root.addEventListener('click', (e) => {
    const v = e.target.closest('[data-verdict]'); if (!v) return;
    const c = CLAIMS[idx - 1]; setVerdict(c.id, v.dataset.verdict); paintVerdict(c.id);
    live.textContent = ''; setTimeout(() => { live.textContent = `${UI.saved} ${tallyText()}`; }, 60);
  });
  root.addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]'); if (!g) return;
    const k = g.dataset.goto;
    if (k === 'first') { show(1, true); return; }
    close(); if (NAV) NAV(k);
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') { trap(e); return; }
    const step = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (step) { e.preventDefault(); show(idx + step, true); }
    else if (e.key === 'Home') { e.preventDefault(); show(0, true); }
    else if (e.key === 'End') { e.preventDefault(); show(TOTAL - 1, true); }
  });
  // Swipe: a horizontal drag of 50 px or more that is wider than it is tall.
  let x0 = null, y0 = 0;
  root.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { x0 = e.clientX; y0 = e.clientY; } });
  root.addEventListener('pointerup', (e) => {
    if (x0 == null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) show(idx + (dx < 0 ? 1 : -1), false);
  });
  root.addEventListener('pointercancel', () => { x0 = null; });
}

function contextHTML() {
  const c = CONTEXT;
  return `<p class="lc-k">${t(c.kicker)}</p><h2 id="lc-h" class="lc-claim lc-title" tabindex="-1">${t(c.title)}</h2>
    <p class="lc-lede">${t(c.lede)}</p>
    <dl class="lc-facts">${c.facts.map(([y, s]) => `<div><dt>${t(y)}</dt><dd>${t(s)}</dd></div>`).join('')}</dl>
    <div class="lc-foot"><h3>${UI.sources}</h3>${links(c.sources)}</div>`;
}
function claimHTML(c, n) {
  return `<p class="lc-k">${UI.claim} ${n} ${UI.of}${NB}${CLAIMS.length}</p>
    <h2 id="lc-h" class="lc-claim" tabindex="-1">${t(c.claim)}</h2><p class="lc-by">${t(BY)}</p>
    ${figHTML(c.id, n - 1)}
    <div class="lc-verdict" role="group" aria-labelledby="lc-vh"><h3 id="lc-vh">${UI.verdict}</h3>${VERDICTS.map(([v, l]) => `<button type="button" data-verdict="${v}" aria-pressed="false">${t(l)}</button>`).join('')}</div>
    <p class="lc-ask">${t(D3.ask)}</p><p class="lc-tally" aria-hidden="true"></p>
    <div class="lc-cols" hidden><section><h3>${UI.for}</h3><p>${t(c.for)}</p></section><section><h3>${UI.against}</h3><p>${t(c.against)}</p></section></div>
    <div class="lc-foot lc-ev" hidden><h3>${UI.sources}</h3>${links(c.sources)}</div>`;
}
function paintVerdict(id) {
  const v = verdict(id);
  root.querySelectorAll('[data-verdict]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.verdict === v)));
  // A vote reveals the evidence on both sides and the running tally.
  root.querySelectorAll('.lc-cols, .lc-ev').forEach((el) => { el.hidden = !v; });
  const ask = root.querySelector('.lc-ask'); if (ask) ask.hidden = !!v;
  const tl = root.querySelector('.lc-tally'); if (tl) tl.textContent = v ? tallyText() : '';
}
function endHTML() {
  const label = (v) => (VERDICTS.find((x) => x[0] === v) || [0, D3.none])[1];
  const rows = CLAIMS.map((c) => `<li><b>${t(c.short)}</b><span class="v">${t(label(verdict(c.id)))}</span><p>${D3.saysFor}: ${t(first(c.for))}</p><p>${D3.saysAgainst}: ${t(first(c.against))}</p></li>`).join('');
  return `<p class="lc-k">${t(D3.endK)}</p><h2 id="lc-h" class="lc-claim lc-title" tabindex="-1">${t(D3.endH)}</h2>
    <p class="lc-lede">${t(tallyText())}</p><ol class="lc-end-list">${rows}</ol>
    <div class="lc-end-go"><button type="button" data-goto="hall">${t(D3.hall)}</button><button type="button" data-goto="auditorium">${t(D3.next)}</button><button type="button" data-goto="first">${t(D3.again)}</button></div>`;
}

function show(i, focus) {
  const n = Math.max(0, Math.min(TOTAL - 1, i));
  const dir = n >= idx ? 1 : -1;
  idx = n;
  const sp = root.querySelector('.lc-spread');
  const claim = idx > 0 && idx < END;
  sp.className = `lc-spread ${claim ? 'is-claim' : idx ? 'is-end' : 'is-context'}`;
  sp.innerHTML = claim ? claimHTML(CLAIMS[idx - 1], idx) : idx ? endHTML() : contextHTML();
  if (claim) paintVerdict(CLAIMS[idx - 1].id);
  sp.style.setProperty('--dir', dir);
  sp.classList.add('lc-enter');
  root.querySelector('.lc-pos').textContent = claim ? `${idx} / ${CLAIMS.length}` : '';
  root.querySelectorAll('.lc-dots li').forEach((d, k) => d.classList.toggle('on', k === idx));
  root.querySelector('.lc-prev').disabled = idx === 0;
  root.querySelector('.lc-next').disabled = idx === TOTAL - 1;
  root.scrollTop = 0;
  if (focus) root.querySelector('#lc-h').focus({ preventScroll: true });
}

function trap(e) {
  const shell = document.querySelector('.shell');   // the frame (wordmark, Sound, Menu) stays in reach (D3)
  const f = [...(shell ? shell.querySelectorAll('button, a[href]') : []), ...root.querySelectorAll('button:not([disabled]), a[href]')].filter((x) => x.offsetParent);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || !f.includes(document.activeElement))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

export function openReader(from, at) {
  lastFocus = from || document.activeElement;
  if (!root) build();
  root.hidden = false;
  show(at ?? idx, true);
}
function close() {
  root.hidden = true;
  if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
}
window.__lc = { open: (i) => openReader(null, i) };   // dev hook (remove before release)

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
