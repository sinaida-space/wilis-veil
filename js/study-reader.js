// Long studies read vertically on every width: sticky contents on desktop,
// compact passage controls on narrower screens, and native fragment navigation.
const tracks = [...document.querySelectorAll('.study-track')].map(track => {
  const study = track.closest('.study');
  const pin = track.querySelector('.study-pin');
  const controls = pin.querySelector('.study-controls');
  const select = controls.querySelector('select');
  const [prev, next] = controls.querySelectorAll('button');
  const row = pin.querySelector('.study-row');
  const pages = [...row.children];
  const headings = pages.map(page => page.querySelector('h3'));
  const toc = document.createElement('nav');
  toc.className = 'study-toc';
  toc.setAttribute('aria-label', select.getAttribute('aria-label') || 'Passages');
  const list = document.createElement('ol');
  const links = headings.map(h => {
    select.add(new Option(h.textContent, '#' + h.id));
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = '#' + h.id;
    a.textContent = h.textContent;
    li.append(a);
    list.append(li);
    return a;
  });
  toc.append(list);
  controls.after(toc);
  controls.hidden = false;

  const after = study?.querySelector('.study-next');
  if (after && !after.querySelector('.study-next-in')) {
    const inner = document.createElement('div');
    inner.className = 'study-next-in';
    inner.append(...after.childNodes);
    after.append(inner);
  }

  const state = { track, pin, controls, select, prev, next, pages, headings, links, index: -1 };
  select.addEventListener('change', () => jump(select.value));
  prev.addEventListener('click', () => { if (state.index > 0) jump('#' + headings[state.index - 1].id); });
  next.addEventListener('click', () => { if (state.index + 1 < headings.length) jump('#' + headings[state.index + 1].id); });
  return state;
});

let scheduled = false;
function paint() {
  scheduled = false;
  reading = null;
  const bar = document.querySelector('.wv-top');
  const barHeight = bar ? bar.getBoundingClientRect().height : 52;
  for (const s of tracks) {
    const top = barHeight + 84;
    const rect = s.track.getBoundingClientRect();
    if (rect.top >= innerHeight || rect.bottom <= 0) continue;
    let i = Math.max(0, s.index);
    while (i > 0 && s.pages[i].getBoundingClientRect().top > top) i--;
    while (i + 1 < s.pages.length && s.pages[i + 1].getBoundingClientRect().top <= top) i++;
    if (rect.top <= top) reading = s.headings[i];
    if (i === s.index) continue;
    s.index = s.select.selectedIndex = i;
    s.prev.disabled = i === 0;
    s.next.disabled = i === s.pages.length - 1;
    s.links.forEach((a, k) => {
      if (k === i) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
}

let reading = null;   // the passage at the top of the window, known before a resize moves it

function align() {
  const id = location.hash.slice(1);
  if (!id) return;
  const target = document.getElementById(id);
  if (!target?.closest('.study-reader')) return;
  target.scrollIntoView({ behavior: 'instant' });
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
// A new width reflows the page: the passage being read stays in view.
let wide = innerWidth;
addEventListener('resize', () => {
  const same = innerWidth === wide;
  wide = innerWidth;
  const kept = !same && reading;
  requestAnimationFrame(() => {
    if (kept) kept.scrollIntoView({ behavior: 'instant' });
    paint();
  });
});

for (const index of document.querySelectorAll('.study-jumps')) {
  index.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
    index.open = false;
    if (link.hash === location.hash) requestAnimationFrame(align);
  });
}

paint();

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
  paint();
  settle();
});

const toggle = document.querySelector('.print-toggle');
if (toggle) {
  const print = document.querySelector('.duet');
  const caption = document.querySelector('.print-state');
  toggle.addEventListener('click', () => {
    const whole = print.classList.toggle('whole');
    toggle.textContent = whole ? 'Show detail' : 'Show whole print';
    caption.textContent = whole ? 'Full print.' : 'Detail.';
  });
  toggle.hidden = false;
}
