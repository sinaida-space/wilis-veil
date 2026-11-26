// Ballet 101 as an evening (comment 89): the Salle Le Peletier in points (js/peletier.js, tour mode) stays behind the
// page while the steps scroll over it. Each step flies the camera to its place and lights that room. The coda is a
// river of dated cards: drag, wheel or arrow keys. No WebGL or reduced motion: the steps still read over the dark.
import { initPeletier } from './peletier.js';

const steps = [...document.querySelectorAll('.ev-step')];
const ev = document.querySelector('.ev');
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

// The river: a mouse drags it sideways; a wheel turned up or down scrolls it while it is under the pointer and has room.
const river = document.querySelector('.ev-river');
if (river) {
  let down = null;
  river.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.target.closest('a')) return; down = { x: e.clientX, l: river.scrollLeft, moved: false }; });
  addEventListener('pointermove', (e) => {
    if (!down) return; const dx = e.clientX - down.x;
    if (!down.moved && Math.abs(dx) > 4) { down.moved = true; river.classList.add('drag'); }
    if (down.moved) river.scrollLeft = down.l - dx;
  });
  addEventListener('pointerup', () => { if (!down) return; down = null; river.classList.remove('drag'); });
  river.addEventListener('keydown', (e) => {
    const card = river.querySelector('.ev-r'); if (!card) return;
    const w = card.getBoundingClientRect().width + 18;
    if (e.key === 'ArrowRight') { e.preventDefault(); river.scrollBy({ left: w, behavior: reduce.matches ? 'auto' : 'smooth' }); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); river.scrollBy({ left: -w, behavior: reduce.matches ? 'auto' : 'smooth' }); }
  });
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
