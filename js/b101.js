// Ballet 101 as an evening (comment 89): the Salle Le Peletier in points (js/peletier.js, tour mode) stays behind the
// page while the steps scroll over it. Each step flies the camera to its place and lights that room.
// Every step and both rivers are pinned while the page scrolls: the vertical scroll turns their row of notes sideways,
// in the direction of reading, and back again on the way up. The steps climb a stair across the page (one column
// further right each time, then back to the left). Text gathers out of points as it comes in, and the theatre behind
// drifts a little with a short blur while the page moves. No WebGL or reduced motion: everything still reads.
import { initPeletier } from './peletier.js';

const steps = [...document.querySelectorAll('.ev-step')];
const pins = [...document.querySelectorAll('.ev-step, .ev-coda')];
const ev = document.querySelector('.ev');
const title = document.querySelector('.b101-title');
const foot = document.querySelector('.wv-foot');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const light = () => { try { return localStorage.getItem('wv-graphics') === 'light'; } catch (e) { return false; } };

let pel = null;
try { pel = initPeletier({ isLight: light, isReduced: () => reduce.matches, onRoom() {}, onVisit() {}, onBook() {}, tour: true }); } catch (e) { pel = null; }

// The step nearest the middle of the screen is the one on stage.
let cur = null;
const show = (li) => {
  if (!pel || li === cur) return; cur = li;
  pel.tourTo(li.dataset.cam, li.dataset.sec);
};
if (pel && steps.length) {
  show(steps[0]);
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) show(e.target); }, { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach((li) => io.observe(li));
  // Draw only while the evening is on screen.
  new IntersectionObserver((es) => pel.tourOn(es[0].isIntersecting && !document.hidden)).observe(ev);
  document.addEventListener('visibilitychange', () => { const r = ev.getBoundingClientRect(); pel.tourOn(!document.hidden && r.bottom > 0 && r.top < innerHeight); });
}

// The stair: 0, 1, 2, 3, 2, 1, 0, 1 ...
steps.forEach((li, i) => { const k = i % 6; li.style.setProperty('--x', k <= 3 ? k : 6 - k); });

// Each pinned block: how far its row has to travel, and so how tall the block must be for that travel.
const blocks = pins.map((el) => ({ el, row: el.querySelector('.ev-row, .ev-river'), dist: 0, items: [...el.querySelectorAll('.dot-in')] }));
const DWELL = 0.35;   // a little scroll before and after the row moves, in screen heights
function measure() {
  const vw = innerWidth, vh = innerHeight;
  const gutter = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gutter')) || 24;
  for (const b of blocks) {
    if (!b.row) continue;
    b.row.style.transform = 'none';
    const left = b.row.getBoundingClientRect().left;
    b.dist = Math.max(0, left + b.row.scrollWidth - (vw - gutter));
    b.el.style.height = `${Math.round(vh * (1 + DWELL * 2) + b.dist)}px`;
  }
  frame();
}

// Text comes out of points: --a runs 0 to 1 as an element enters the screen from the right or from below.
const setA = (el, a) => {
  a = reduce.matches ? 1 : Math.min(1, Math.max(0, a));
  const r = Math.round(a * 50) / 50;
  if (el._a === r) return; el._a = r;
  el.style.setProperty('--a', r);
  el.classList.toggle('whole', r >= 1);
};

let ticking = false;
function frame() {
  ticking = false;
  const vw = innerWidth, vh = innerHeight;
  for (const b of blocks) {
    const r = b.el.getBoundingClientRect();
    if (r.bottom < -vh || r.top > vh * 2) continue;
    const span = r.height - vh;
    const p = span > 0 ? Math.min(1, Math.max(0, (-r.top - vh * DWELL) / Math.max(1, span - vh * DWELL * 2))) : 0;
    if (b.row) b.row.style.transform = `translate3d(${(-p * b.dist).toFixed(1)}px, 0, 0)`;
    for (const el of b.items) {
      const e = el.getBoundingClientRect();
      const fromRight = (vw - e.left) / (vw * 0.28);
      const fromBelow = (vh - e.top) / (vh * 0.3);
      const fromLeft = e.right / (vw * 0.22);   // and back into points as it leaves on the left
      setA(el, Math.min(fromRight, fromLeft, fromBelow, (e.bottom + vh * 0.1) / (vh * 0.3)));
    }
  }
  // The title leaves before the footer arrives.
  if (title && foot) title.classList.toggle('off', foot.getBoundingClientRect().top < innerHeight * 1.1);
}

// The theatre behind: a small drift against the scroll and a short blur while the page moves, like a set in flight.
const canvas = document.querySelector('.ev-pel canvas');
let lastY = scrollY, vel = 0, blur = 0, driftOn = false;
function drift() {
  const y = scrollY; vel = vel * 0.8 + (y - lastY) * 0.2; lastY = y;
  if (canvas && !reduce.matches) {
    blur += (Math.min(6, Math.abs(vel) * 0.12) - blur) * 0.25;
    const ty = Math.max(-24, Math.min(24, -vel * 0.6));
    canvas.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(1.04)`;
    canvas.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : 'none';
  }
  if (Math.abs(vel) > 0.05 || blur > 0.15) requestAnimationFrame(drift); else driftOn = false;
}
addEventListener('scroll', () => {
  if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  if (!driftOn) { driftOn = true; requestAnimationFrame(drift); }
}, { passive: true });
addEventListener('resize', () => requestAnimationFrame(measure));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
addEventListener('load', measure);
measure();

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
