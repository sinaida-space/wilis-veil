// Variant D, the evening: a thin rail on every page that reads the guide as one evening at the theatre, before,
// Act I, the entr'acte, Act II and after. The stop you are at glows in its tint; stops you have visited fill in
// (kept in this browser only). A stop opens a card with its pages and the way on to the next stop.
import { EVENING } from './nav-map.js';
import { initFrame, wireLinks } from './nav-frame.js';
import { initSearch } from './nav-search.js';

const $ = (s, r = document) => r.querySelector(s);
const rail = $('.rl-rail ol'), panel = $('#rl-panel'), fill = $('.rl-fill');
let seen = new Set(), hereStop = null, openStop = null, herePath = '';
try { seen = new Set(JSON.parse(localStorage.getItem('wv-nav-seen') || '[]')); } catch (e) { /* private window: nothing kept */ }

rail.innerHTML = EVENING.map((s) => `<li><button type="button" class="rl-stop" data-stop="${s.id}" aria-expanded="false" aria-controls="rl-panel" style="--t: var(--tint-${s.tint})"><span class="rl-dot" aria-hidden="true"></span><span class="rl-t">${s.t}</span><span class="vh rl-state"></span></button></li>`).join('');
function mark() {
  rail.querySelectorAll('.rl-stop').forEach((b) => {
    const id = b.dataset.stop;
    b.classList.toggle('here', id === hereStop); b.classList.toggle('seen', seen.has(id));
    b.querySelector('.rl-state').textContent = id === hereStop ? ', you are here' : seen.has(id) ? ', visited' : '';
    if (id === hereStop) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  const i = EVENING.findIndex((s) => s.id === hereStop);
  fill.style.setProperty('--fill', `${Math.max(0, i) / (EVENING.length - 1) * 80}%`);
}
function show(id, from) {
  const i = EVENING.findIndex((s) => s.id === id), s = EVENING[i], next = EVENING[i + 1];
  openStop = id;
  rail.querySelectorAll('.rl-stop').forEach((b) => b.setAttribute('aria-expanded', b.dataset.stop === id));
  panel.style.setProperty('--t', `var(--tint-${s.tint})`);
  panel.setAttribute('aria-label', s.t);
  panel.innerHTML = `<h2>${s.t}</h2><p class="rl-s">${s.s}</p><ul>${s.items.map((it) => `<li><a href="${it.href}">${it.t}${it.href === herePath ? '<em class="you">You are here</em>' : ''}<span>${it.s}</span></a></li>`).join('')}</ul>
    <p class="rl-next">${next ? `<span>Then</span><button type="button" data-stop="${next.id}">${next.t} →</button>` : '<span>The end of the evening</span>'}</p>`;
  panel.hidden = false;
  if (matchMedia('(min-width: 761px)').matches) {   // the card hangs under its stop
    const r = from.getBoundingClientRect(), w = panel.offsetWidth;
    panel.style.left = `${Math.max(16, Math.min(innerWidth - w - 16, r.left + r.width / 2 - w / 2))}px`;
  } else panel.style.left = '';
}
function hide() { openStop = null; panel.hidden = true; rail.querySelectorAll('.rl-stop').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
rail.addEventListener('click', (e) => { const b = e.target.closest('.rl-stop'); if (!b) return; if (openStop === b.dataset.stop) hide(); else show(b.dataset.stop, b); });
panel.addEventListener('click', (e) => { const n = e.target.closest('button[data-stop]'); if (n) { const b = rail.querySelector(`[data-stop="${n.dataset.stop}"]`); show(n.dataset.stop, b); panel.querySelector('a').focus(); } });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && openStop) { const b = rail.querySelector(`[data-stop="${openStop}"]`); hide(); b.focus(); } });
addEventListener('pointerdown', (e) => { if (openStop && !panel.contains(e.target) && !e.target.closest('.rl-stop')) hide(); });

const frame = initFrame({ frame: $('.nv-page'), fallback: 'index.html', onPage: (w, path) => {
  herePath = path; hereStop = w.stop; seen.add(w.stop);
  try { localStorage.setItem('wv-nav-seen', JSON.stringify([...seen])); } catch (e) { /* nothing kept */ }
  mark();
} });
wireLinks(panel, frame.go, hide);
$('.nv-mark').addEventListener('click', (e) => { e.preventDefault(); frame.go('index.html'); });
initSearch({ go: (h) => { hide(); frame.go(h); }, openers: [...document.querySelectorAll('.nv-search')] });
mark();
// Je suis le spectre d'une rose que tu portais hier au bal.
