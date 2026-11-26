// Giselle's evolution (comment 91): a veil of light for 1841 hangs beside the title (js/veil-gl.js); below, the
// 1841 story in six scenes (js/spine.js), then every version on a line of time that the vertical scroll carries
// sideways. Each version hangs as a veil, as high as the number of the nine elements of 1841 it changes, by our
// sources (js/deviation.js): the more it changes, the more its veil twists and tears. Each card lists what changes.
// Below, every version in a list with its line back to 1841 (js/tree.js). Without WebGL the cards alone; reduced
// motion gets still veils.
import { VERSIONS, openVersion, openPrism } from './versions.js';
import { PRISMS } from './prisms.js';
import { veilGL } from './veil-gl.js';
import { lineage } from './tree.js';
import { BEATS } from './spine.js';
import { changesOf, TOTAL } from './deviation.js';

const NB = '\u00a0';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nb = (s) => esc(s).replace(/(^|[\s(“])([A-Za-z’]{1,3}) /g, `$1$2${NB}`).replace(/ (\S+)$/, `${NB}$1`);
const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
const LIST = VERSIONS.slice().sort((a, b) => yearOf(a) - yearOf(b));
const IDX = new Map(LIST.map((v, i) => [v.id, i]));
const T = { open: 'Open this version →' };
const cite = (src) => src.map((s) => (s.u ? `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>` : esc(s.t))).join('; ');

// ---------- the 1841 story, in six scenes ----------
document.getElementById('sp-list').innerHTML = BEATS.map((b) => `<li class="sp-beat"><h3>${nb(b.title)}</h3><p class="sp-text">${nb(b.text)}</p></li>`).join('');
document.getElementById('sp-src').innerHTML = `Source: ${cite(BEATS[0].src)}`;

// ---------- every version on a line of time, as high as it moves from 1841 ----------
const row = document.getElementById('tl-row');
const COUNT = LIST.map((v) => changesOf(v.id).length);
row.innerHTML = LIST.map((v, i) => {
  const ch = changesOf(v.id);
  return `<li class="tl-col" data-i="${i}" style="--h:${(COUNT[i] / TOTAL).toFixed(3)}">
    <div class="tl-veil" aria-hidden="true"></div>
    <div class="tl-card"><p class="tl-y">${yearOf(v)}</p><h3><button type="button" data-i="${i}">${esc(v.name)}</button></h3><p class="tl-p">${esc(v.place)}</p>
    <p class="tl-n">${i === 0 ? 'The original' : `Changes ${COUNT[i]} of${NB}${TOTAL}`}</p>
    ${ch.length ? `<ul>${ch.map((c) => `<li><b>${esc(c.name)}.</b> ${nb(c.text)}</li>`).join('')}</ul>` : ''}</div>
  </li>`;
}).join('');
row.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) openVersion(LIST[+b.dataset.i].id, b); });

// ---------- every version, with its line back to 1841 ----------
const list = document.getElementById('cr-list');
const panel = document.getElementById('tr-path');
const LIN = lineage(LIST);
list.innerHTML = LIST.map((v, i) => `<li><button type="button" data-i="${i}"><span class="cr-ly">${yearOf(v)}</span><b>${esc(v.name)}</b><span class="cr-lp">${esc(v.place)}, ${esc(v.year)}</span></button></li>`).join('');
let shown = -1;
const show = (i) => { if (i === shown || i < 0) return; shown = i; LIN.say(i, [panel], T.open); [...list.querySelectorAll('button')].forEach((b, k) => b.toggleAttribute('aria-current', k === i)); };
show(0);
list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) openVersion(LIST[+b.dataset.i].id, b); });
list.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-i]'); if (b) show(+b.dataset.i); });
list.addEventListener('focusin', (e) => { const b = e.target.closest('[data-i]'); if (b) show(+b.dataset.i); });
panel.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openVersion(LIST[+b.dataset.open].id, b); });
const lenses = document.getElementById('cr-lenses');
if (lenses) {
  lenses.innerHTML = PRISMS.map((q) => `<li><button type="button" data-prism="${q.key}"><b>${esc(q.name)}</b></button></li>`).join('');
  lenses.addEventListener('click', (e) => { const b = e.target.closest('[data-prism]'); if (b) openPrism(b.dataset.prism, b); });
}


// ---------- the light ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const wrap = document.getElementById('lw');
const R = veilGL(document.getElementById('lw-gl'), { maxDpr: coarse ? 1 : 1.25 });
const track = document.getElementById('tl-track'), view = track.querySelector('.tl-view');
const cols = [...row.querySelectorAll('.tl-col')], slots = cols.map((c) => c.querySelector('.tl-veil'));
let travel = 0;

// The strip pins under the header while its track passes, and the vertical scroll carries it sideways one to one;
// it lets go once the last version reaches the middle of the screen.
function measure() {
  const W = document.documentElement.clientWidth, last = cols[cols.length - 1];
  travel = Math.max(0, last.offsetLeft + last.offsetWidth / 2 - W / 2);
  track.style.height = `${travel + view.offsetHeight}px`;
}
function slide() {
  const t = Math.max(0, Math.min(travel, 64 - track.getBoundingClientRect().top));
  row.style.transform = `translate3d(${-Math.round(t)}px, 0, 0)`;
}
// Columns stand apart by the years between them, never closer than a card's width.
function place() {
  const W = document.documentElement.clientWidth, colW = W > 760 ? 300 : Math.round(W * 0.78), pad = W > 760 ? Math.max(24, W * 0.06) : 16;
  let x = pad;
  cols.forEach((c, i) => {
    if (i) x += colW + 24 + Math.min(40, yearOf(LIST[i]) - yearOf(LIST[i - 1])) * (W > 760 ? 3 : 1.5);
    c.style.left = `${x}px`; c.style.width = `${colW}px`;
  });
  row.style.width = `${x + colW + pad}px`;
  measure(); slide();
}
addEventListener('scroll', slide, { passive: true });
new ResizeObserver(place).observe(view);
if (document.fonts) document.fonts.ready.then(place);
place();
// Keyboard focus on a version scrolls the page until its column is in view.
row.addEventListener('focusin', (e) => {
  const c = e.target.closest('.tl-col'); if (!c) return;
  const want = Math.max(0, Math.min(travel, c.offsetLeft + c.offsetWidth / 2 - document.documentElement.clientWidth / 2));
  scrollTo({ top: track.getBoundingClientRect().top + scrollY - 64 + want, behavior: calm ? 'auto' : 'smooth' });
});

if (R) {
  wrap.classList.add('lw-on');
  const hero = document.getElementById('lw-veil');
  let hover = -1, on = false, raf = 0, last = 0, frames = 0, spent = 0;
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const boxOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2, h: r.height / 2 }; };
  const loop = (t) => {
    raf = 0;
    if (document.getElementById('versions') && !document.getElementById('versions').hidden) { setTimeout(() => go(), 400); return; }
    // Too slow on this machine: render fewer pixels; back up again when frames are quick.
    if (last && t - last < 100) { frames++; spent += t - last; if (frames >= 60) { const avg = spent / frames; if (avg > 24 && R.scale > 0.5) R.setScale(R.scale * 0.85); else if (avg < 17.5 && R.scale < 1) R.setScale(Math.min(1, R.scale / 0.85)); frames = 0; spent = 0; } }
    last = t;
    const W = innerWidth, vh = innerHeight, veils = [];
    // The 1841 veil hangs large beside the title, then flies to its place at the start of the line of time.
    const k = calm ? (track.getBoundingClientRect().top < vh ? 1 : 0) : sm(vh, 64, track.getBoundingClientRect().top);
    const a = boxOf(hero), b = boxOf(slots[0]), mix = (p, q) => p + (q - p) * k;
    veils.push({ x: mix(a.x, b.x), y: mix(a.y, b.y), w: mix(a.w, b.w), h: mix(a.h, b.h), dev: 0, bright: 1, seed: 0.3, lit: hover === 0 ? 1 : 0 });
    for (let i = 1; i < cols.length && veils.length < 8; i++) {
      const B = boxOf(slots[i]);
      if (B.x + B.w * 2 < 0 || B.x - B.w * 2 > W || B.y + B.h * 2 < 0 || B.y - B.h * 2 > vh) continue;
      veils.push({ ...B, dev: COUNT[i] / TOTAL, bright: hover >= 0 && hover !== i ? 0.55 : 1, seed: i * 0.37, lit: hover === i ? 1 : 0 });
    }
    R.draw(calm ? 12 : t / 1000, veils);
    raf = on && !calm ? requestAnimationFrame(loop) : 0;
  };
  const go = () => { if (on && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  new IntersectionObserver((es) => { on = es[0].isIntersecting && !document.hidden; go(); }).observe(wrap);
  document.addEventListener('visibilitychange', () => { on = !document.hidden; go(); });
  addEventListener('scroll', () => { if (calm) go(); }, { passive: true });
  addEventListener('resize', () => { R.fit(); go(); });
  const at = (e) => { const c = e.target.closest('.tl-col'); return c ? +c.dataset.i : -1; };
  row.addEventListener('pointerover', (e) => { const i = at(e); if (i !== hover) { hover = i; cols.forEach((c, j) => c.classList.toggle('tl-me', j === i)); go(); } });
  row.addEventListener('pointerleave', () => { hover = -1; cols.forEach((c) => c.classList.remove('tl-me')); go(); });
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
