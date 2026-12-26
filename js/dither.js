// Pictures at rest as an ordered dither: paper-tone dots on black, one device pixel each, like an old print seen up
// close. Hovering a picture (or its tile) on a desktop dissolves the dots into the original; on a touch screen a tap
// on an opened picture does it, and a second tap brings the dots back. The original image stays in the page as it
// is (its alt text, its size, its link); the dots are a canvas laid over it and hidden from assistive technology.
// field tiles and their opened pictures, the timeline pictures beside them, and the essay windows of the walk's Archive
const SEL = '.bbp summary img, .bbp-body figure img, .ev-fig img, .st-fig img' + (document.getElementById('pel-archive') ? ', .vs-fig img' : '');
const PAPER = [207, 204, 197];
// 4 × 4 Bayer matrix: the brightness each dot position needs to light up
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

// a grid or a padded box can place the canvas elsewhere than the offsets say: line it up with the picture on screen
function align(img, cv) {
  if (cv.style.display === 'none') return;
  const a = img.getBoundingClientRect(), z = cv.getBoundingClientRect();
  if (Math.abs(a.left - z.left) > 0.5 || Math.abs(a.top - z.top) > 0.5) {
    cv.style.left = (parseFloat(cv.style.left) || 0) + a.left - z.left + 'px'; cv.style.top = (parseFloat(cv.style.top) || 0) + a.top - z.top + 'px';
  }
}

function paint(img, cv) {
  const w = img.offsetWidth, h = img.offsetHeight;
  // no dots until there is a picture to draw them from; a picture hidden by its layout hides its dots too
  if (!w || !h || !img.naturalWidth) { cv.style.display = 'none'; return; }
  cv.style.display = '';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.round(w * dpr), H = Math.round(h * dpr);
  Object.assign(cv.style, { left: img.offsetLeft + 'px', top: img.offsetTop + 'px', width: w + 'px', height: h + 'px' });
  align(img, cv);
  if (cv.width === W && cv.height === H && cv.dataset.src === img.currentSrc) return;
  cv.width = W; cv.height = H; cv.dataset.src = img.currentSrc;
  const g = cv.getContext('2d', { willReadFrequently: true });
  if (!g) { cv.style.display = 'none'; return; }
  // the same crop as the picture: object-fit cover, centred
  const fit = getComputedStyle(img).objectFit;
  const s = fit === 'cover' ? Math.max(W / img.naturalWidth, H / img.naturalHeight) : Math.min(W / img.naturalWidth, H / img.naturalHeight);
  const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  const d = g.getImageData(0, 0, W, H), px = d.data;
  for (let y = 0; y < H; y++) {
    const row = (y & 3) * 4;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const on = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255 > BAYER[row + (x & 3)];
      px[i] = on ? PAPER[0] : 0; px[i + 1] = on ? PAPER[1] : 0; px[i + 2] = on ? PAPER[2] : 0; px[i + 3] = 255;
    }
  }
  g.putImageData(d, 0, 0);
}

const pairs = new Map();
const ro = new ResizeObserver(() => later());
const pending = new Set();
let flushId = 0;
function flush() {
  flushId = 0;
  const it = pending.values().next();
  if (it.done) return;
  const img = it.value;
  pending.delete(img);
  const cv = pairs.get(img);
  if (cv && img.isConnected) paint(img, cv);
  if (pending.size) flushId = requestAnimationFrame(flush);
}
function enqueue(img) {
  pending.add(img);
  if (!flushId) flushId = requestAnimationFrame(flush);
}

function attach(img) {
  if (pairs.has(img)) return;
  const host = img.parentElement;
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  const cv = document.createElement('canvas');
  cv.className = 'dz'; cv.setAttribute('aria-hidden', 'true'); cv.style.display = 'none';
  img.after(cv); pairs.set(img, cv);
  const go = () => enqueue(img);
  ro.observe(img); ro.observe(host);   // the dots follow the picture when anything around it moves
  if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  // a tap on an opened picture shows the original; a tile in a closed field keeps its own job of opening the field
  if (!host.matches('summary')) host.addEventListener('click', (e) => { if (!e.target.closest('a, button, figcaption')) host.classList.toggle('dz-clear'); });
}

function scan(root = document) {
  root.querySelectorAll(SEL).forEach(attach);
  for (const [img] of pairs) if (!img.isConnected) { pairs.delete(img); pending.delete(img); } else enqueue(img);
}

let t = 0;
function later() { cancelAnimationFrame(t); t = requestAnimationFrame(() => scan()); }
addEventListener('resize', later);
let s2 = 0;   // a layout that settles while scrolling (pictures loading above) moves the pictures: the dots follow
addEventListener('scroll', () => { cancelAnimationFrame(s2); s2 = requestAnimationFrame(() => { for (const [img, cv] of pairs) align(img, cv); }); }, { passive: true, capture: true });
document.addEventListener('toggle', later, true);   // a field opened: its pictures now have a size
// An essay can bring new prints. Changing counters and text should not repaint every image.
function hasImage(node) {
  return node.nodeType === 1 && (node.tagName === 'IMG' || node.querySelector('img'));
}
new MutationObserver(changes => {
  for (const change of changes) {
    if ([...change.addedNodes, ...change.removedNodes].some(hasImage)) { later(); break; }
  }
}).observe(document.body, { childList: true, subtree: true });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
addEventListener('load', later);
later();

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
