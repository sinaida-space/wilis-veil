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
const TOTAL = CLAIMS.length + 1;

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
    live.textContent = ''; setTimeout(() => { live.textContent = UI.saved; }, 60);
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
    <div class="lc-cols"><section><h3>${UI.for}</h3><p>${t(c.for)}</p></section><section><h3>${UI.against}</h3><p>${t(c.against)}</p></section></div>
    <div class="lc-foot"><h3>${UI.sources}</h3>${links(c.sources)}</div>
    <div class="lc-verdict" role="group" aria-labelledby="lc-vh"><h3 id="lc-vh">${UI.verdict}</h3>${VERDICTS.map(([v, l]) => `<button type="button" data-verdict="${v}" aria-pressed="false">${t(l)}</button>`).join('')}</div>`;
}
function paintVerdict(id) {
  const v = verdict(id);
  root.querySelectorAll('[data-verdict]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.verdict === v)));
}

function show(i, focus) {
  const n = Math.max(0, Math.min(TOTAL - 1, i));
  const dir = n >= idx ? 1 : -1;
  idx = n;
  const sp = root.querySelector('.lc-spread');
  sp.className = `lc-spread ${idx ? 'is-claim' : 'is-context'}`;
  sp.innerHTML = idx ? claimHTML(CLAIMS[idx - 1], idx) : contextHTML();
  if (idx) paintVerdict(CLAIMS[idx - 1].id);
  sp.style.setProperty('--dir', dir);
  sp.classList.add('lc-enter');
  root.querySelector('.lc-pos').textContent = idx ? `${idx} / ${CLAIMS.length}` : '';
  root.querySelectorAll('.lc-dots li').forEach((d, k) => d.classList.toggle('on', k === idx));
  root.querySelector('.lc-prev').disabled = idx === 0;
  root.querySelector('.lc-next').disabled = idx === TOTAL - 1;
  root.scrollTop = 0;
  if (focus) root.querySelector('#lc-h').focus({ preventScroll: true });
}

function trap(e) {
  const f = [...root.querySelectorAll('button:not([disabled]), a[href]')].filter((x) => x.offsetParent);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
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
