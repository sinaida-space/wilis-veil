// The text always stays in reading order. Only pan when the tallest page fits.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const tracks = [...document.querySelectorAll('.study-track')].map(track => {
  const pin = track.querySelector('.study-pin');
  const controls = pin.querySelector('.study-controls');
  const select = controls.querySelector('select');
  const [prev, next] = controls.querySelectorAll('button');
  const row = pin.querySelector('.study-row');
  const pages = [...row.children];
  const headings = pages.map(page => page.querySelector('h3'));
  const state = { track, pin, select, prev, next, row, pages, headings, index: -1 };
  headings.forEach(h => select.add(new Option(h.textContent, '#' + h.id)));
  select.addEventListener('change', () => jump(select.value));
  prev.addEventListener('click', () => jump('#' + headings[state.index - 1].id));
  next.addEventListener('click', () => jump('#' + headings[state.index + 1].id));
  controls.hidden = false;
  row.addEventListener('focusin', e => {
    if (!state.pan || !e.target.matches(':focus-visible')) return;
    const i = pages.indexOf(e.target.closest('.study-page'));
    const rect = e.target.getBoundingClientRect();
    if (i !== -1 && (i !== state.index || rect.left < 0 || rect.right > innerWidth)) show(state, i);
  });
  return state;
});

// A resize can move the entire essay before its event fires. Remember what
// was on screen during the last paint at the old width.
let measuredWidth, visible;
function measure() {
  measuredWidth = innerWidth;
  const canPan = !motion.matches && innerWidth >= 720 && CSS.supports('overflow', 'clip');
  for (const s of tracks) {
    s.track.style.height = '';
    s.row.style.transform = '';
    s.track.classList.toggle('sweep', canPan);
  }
  for (const s of tracks) {
    s.top = parseFloat(getComputedStyle(s.select.parentNode).top) || 0;
    s.pan = canPan && s.pin.offsetHeight + s.top + 10 <= innerHeight;
    if (s.pan) {
      s.x = s.pages.map(page => page.offsetLeft);
      s.track.style.height = (s.pin.offsetHeight + s.x.at(-1)) + 'px';
    } else {
      s.track.classList.remove('sweep');
    }
  }
  paint();
}

let scheduled = false;
function paint() {
  scheduled = false;
  if (innerWidth !== measuredWidth) return;
  visible = null;
  for (const s of tracks) {
    const rect = s.track.getBoundingClientRect();
    if (rect.top >= innerHeight || rect.bottom <= 0) continue;
    let i = 0;
    if (s.pan) {
      const x = Math.min(s.x.at(-1), Math.max(0, s.top - rect.top));
      s.row.style.transform = 'translateX(' + -x + 'px)';
      while (i + 1 < s.x.length && x >= (s.x[i] + s.x[i + 1]) / 2) i++;
    } else {
      // Neighbouring pages usually settle this in two layout reads.
      i = Math.max(0, s.index);
      while (i > 0 && s.pages[i].getBoundingClientRect().top > s.top + 90) i--;
      while (i + 1 < s.pages.length && s.pages[i + 1].getBoundingClientRect().top <= s.top + 90) i++;
    }
    if (rect.top <= s.top + 90 && rect.bottom > s.top + 100) visible = s;
    if (i === s.index) continue;
    s.index = s.select.selectedIndex = i;
    s.prev.disabled = i === 0;
    s.next.disabled = i === s.pages.length - 1;
  }
}
function show(s, i) {
  const top = s.track.getBoundingClientRect().top + scrollY - s.top + s.x[i];
  scrollTo({ top, behavior: 'instant' });
  paint();
}
function align() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target?.closest('.study-reader')) return;
  const state = tracks.find(s => s.headings.includes(target));
  if (state?.pan) show(state, state.headings.indexOf(target));
  else target.scrollIntoView({ behavior: 'instant' });
  paint();
}
function jump(hash) {
  if (hash === location.hash) align();
  else location.hash = hash;
}
addEventListener('scroll', () => {
  if (!scheduled) requestAnimationFrame(paint);
  scheduled = true;
}, { passive: true });
addEventListener('hashchange', align);
function reflow() {
  const track = visible;
  const index = track?.index;
  const wasPanning = track?.pan;
  const widthChanged = measuredWidth !== innerWidth;
  measure();
  if (!track) return;
  if (track.pan) show(track, index);
  else if (wasPanning || widthChanged) {
    track.headings[index].scrollIntoView({ behavior: 'instant' });
    paint();
  }
}
// The index expands in flow, above the track. Preserve native anchor navigation.
for (const index of document.querySelectorAll('.study-jumps')) {
  index.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
    index.open = false;
    if (link.hash === location.hash) requestAnimationFrame(align);
  });
}
addEventListener('resize', reflow);
motion.addEventListener('change', reflow);
measure();

// The Giselles can finish laying out its biographies after the first fragment jump.
// Keep a direct link aligned until the reader takes over scrolling.
const initialHash = location.hash;
const above = document.querySelector('.ev');
const observer = above && initialHash && new ResizeObserver(() => requestAnimationFrame(settle));
function settle() {
  if (!arrived.signal.aborted && location.hash === initialHash) align();
}
const arrived = new AbortController();
const release = () => {
  arrived.abort();
  if (observer) observer.disconnect();
};
if (document.getElementById(initialHash.slice(1))?.closest('.study-reader')) {
  if (observer) observer.observe(above);
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'hashchange']) {
    addEventListener(type, release, { passive: true, signal: arrived.signal });
  }
  addEventListener('load', () => requestAnimationFrame(settle), { once: true });
}
document.fonts.ready.then(() => {
  measure();
  settle();
});

const toggle = document.querySelector('.print-toggle');
if (toggle) {
  const print = document.querySelector('.duet');
  const caption = document.querySelector('.print-state');
  toggle.addEventListener('click', () => {
    const whole = print.classList.toggle('whole');
    toggle.textContent = whole ? 'Show detail' : 'Show whole print';
    caption.textContent = whole ? 'Full print.' : 'Detail in negative.';
  });
  toggle.hidden = false;
}
