// The reader only ever scrolls down. A row that tells something in order (acts of a bill, stagings by year) holds its place on the screen while that scroll carries it sideways, then lets the page go on.
//   [data-ride]      the block that holds: its heading and its row
//   [data-ride-row]  the row inside it
// Without room, or with reduced motion, the row stays an ordinary one that scrolls by itself.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rides = [];

for (const pin of document.querySelectorAll('[data-ride]')) {
  const row = pin.querySelector('[data-ride-row]');
  if (!row) continue;
  const box = document.createElement('div');
  box.className = 'ride';
  pin.before(box); box.append(pin);
  const ride = { pin, row, box, on: false, dist: 0, dwell: 0, top: 0, near: false, set: 0 };
  rides.push(ride);
  // Keyboard focus can move the row by itself: the page follows. The event comes a frame late, so it is compared with
  // the last place this script gave the row, never with where the page has scrolled to since.
  row.addEventListener('scroll', () => {
    if (ride.on && Math.abs(row.scrollLeft - ride.set) > 2) scrollTo({ top: pageY(ride, row.scrollLeft), behavior: 'instant' });
  }, { passive: true });
  row.rideBy = (dx) => {
    if (!ride.on) return false;
    scrollTo({ top: pageY(ride, clamp(row.scrollLeft + dx, 0, ride.dist)), behavior: 'smooth' });
    return true;
  };
}

const want = (r) => clamp(r.top - r.box.getBoundingClientRect().top - r.dwell, 0, r.dist);
const pageY = (r, x) => r.box.getBoundingClientRect().top + scrollY - r.top + r.dwell + x;

let vw = 0;
function measure() {
  vw = innerWidth;
  const vh = innerHeight, bar = document.querySelector('.wv-top'), head = bar ? bar.getBoundingClientRect().height : 0;
  for (const r of rides) {
    const at = r.row.scrollLeft;
    r.box.classList.remove('on'); r.box.style.height = '';
    if (calm.matches) { r.on = false; continue; }
    r.box.classList.add('on');
    const h = r.pin.offsetHeight, room = vh - head;
    r.dist = r.row.scrollWidth - r.row.clientWidth;
    r.on = r.dist > 40 && h <= room;
    if (!r.on) { r.box.classList.remove('on'); r.row.scrollLeft = at; continue; }
    r.dwell = Math.round(vh * 0.1);
    r.top = Math.round(head + (room - h) / 2);
    r.pin.style.setProperty('--ride-top', `${r.top}px`);
    r.set = r.row.scrollLeft;
    r.box.style.height = `${h + r.dist + r.dwell * 2}px`;
  }
  frame();
}
let ticking = false;
function frame() {
  ticking = false;
  for (const r of rides) if (r.on && r.near) { const x = want(r); if (Math.abs(r.set - x) > 0.4) { r.row.scrollLeft = x; r.set = r.row.scrollLeft; } }
}
// A link to something inside a row brings the page to the moment when the row shows it.
function arrive() {
  let to = null;
  try { to = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { return; }
  const r = to && rides.find((x) => x.on && x.row.contains(to));
  if (r) scrollTo({ top: pageY(r, r.row === to ? 0 : clamp(to.getBoundingClientRect().left - r.row.getBoundingClientRect().left + r.row.scrollLeft, 0, r.dist)), behavior: 'instant' });
}

if (rides.length) {
  const eye = new IntersectionObserver((es) => { for (const e of es) rides.find((r) => r.box === e.target).near = e.isIntersecting; frame(); }, { rootMargin: '50% 0px' });
  rides.forEach((r) => eye.observe(r.box));
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  // A phone's address bar changes the height on every scroll: only a new width counts there.
  addEventListener('resize', () => { if (innerWidth !== vw || matchMedia('(pointer: fine)').matches) measure(); });
  addEventListener('hashchange', arrive);
  calm.addEventListener('change', measure);
  document.fonts.ready.then(() => { measure(); arrive(); });
  addEventListener('load', () => { measure(); arrive(); });
  measure();
}
