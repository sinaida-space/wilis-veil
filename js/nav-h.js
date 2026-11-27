// Variant H, spread by spread: the chapters as magazine spreads that slide past sideways as you scroll down. The
// left page is the chapter's print in points at its depth; scrolling through a spread turns the view, so the
// layers of the print drift past each other like the flats of a paper theatre. Phones read the spreads top to bottom.
import { CHAPTERS, tintRGB } from './nav-map.js';
import { createPoints } from './nav-points.js';
import { $, setup, youAreHere } from './nav-common.js';

const el = $('#ov'), hz = $('.hz'), track = $('.hz-track'), dots = $('.hz-dots'), n = CHAPTERS.length;
let here = null, cur = -1;
hz.style.setProperty('--n', n); track.style.setProperty('--n', n);
dots.innerHTML = CHAPTERS.map(() => '<i></i>').join('');
function paint() {
  track.innerHTML = CHAPTERS.map((c, i) => `<section class="hz-sp" data-i="${i}" style="--t: var(--tint-${c.tint})" aria-labelledby="hz-${c.id}">
    <p class="hz-art">${c.pic.credit}.</p>
    <div class="hz-copy"><p class="hz-k">${c.line}</p><h2 id="hz-${c.id}">${c.title}</h2>
    <ul>${c.items.map((it) => `<li><a href="${it.href}">${it.t}${youAreHere(here, it)}<span>${it.s}</span></a></li>`).join('')}</ul></div></section>`).join('');
}
paint();
const pts = createPoints($('.hz-cv'), { mode: 'depth', depth: 1.5, gain: 1.25, fit: 'contain', scale: 0.86, points: 300, pointsLight: 180, yaw: 0.5, dur: 1300, active: () => ov.isOpen });
const narrow = () => matchMedia('(max-width: 760px)').matches;
function setChapter(i) {
  if (i === cur) return; cur = i;
  const c = CHAPTERS[i];
  dots.querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k === i));
  if (pts) pts.show({ ...c.pic, col: tintRGB(c.tint) });
}
// Scroll: the spreads slide by the share of the way down; within a spread the print turns from left to right.
function onScroll() {
  if (narrow()) {
    const secs = [...track.children], mid = innerHeight * 0.6;
    let i = 0; secs.forEach((s, k) => { if (s.getBoundingClientRect().top < mid) i = k; });
    const r = secs[i].getBoundingClientRect(), local = Math.max(-1, Math.min(1, (mid - r.top) / r.height * 2 - 1));
    setChapter(i); if (pts) pts.pointer(local, 0); return;
  }
  const span = hz.offsetHeight - innerHeight, p = Math.max(0, Math.min(1, (el.scrollTop - hz.offsetTop) / span));
  track.style.setProperty('--p', p);
  const f = p * (n - 1), i = Math.round(f);
  setChapter(i); if (pts) pts.pointer((f - i) * 2, 0);
}
el.addEventListener('scroll', onScroll, { passive: true });
// Keyboard: a link in a spread that is off to the side brings its spread in.
track.addEventListener('focusin', (e) => {
  const s = e.target.closest('.hz-sp'); if (!s || narrow()) return;
  const span = hz.offsetHeight - innerHeight; el.scrollTop = hz.offsetTop + span * (+s.dataset.i / (n - 1));
});
addEventListener('resize', onScroll);

const { ov } = setup({
  onPage: (w) => { here = w; paint(); },
  onOpen: () => { if (pts) { pts.resize(); CHAPTERS.forEach((c) => pts.preload(c.pic)); } cur = -1; el.scrollTop = 0; onScroll(); },
});
// Je suis le spectre d'une rose que tu portais hier au bal.
