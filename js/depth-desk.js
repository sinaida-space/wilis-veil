import { plates } from './plates.js';
import { relief } from './relief.js';

const root = document.querySelector('.depth-desk');
const ids = Object.keys(plates);
const files = root.querySelector('.depth-files');
const desk = document.createElement('div');
desk.className = 'depth-viewer';
desk.innerHTML = `
  <div class="dep-browse">
    <select aria-label="Choose a plate"></select>
    <button type="button" aria-label="Previous plate" data-step="-1">←</button>
    <button type="button" aria-label="Next plate" data-step="1">→</button>
  </div>
  <div class="dep-field">
    <div class="dep-window"><img alt="" decoding="async"></div>
  </div>
  <div class="dep-controls" role="group" aria-label="How to see the plate">
    <button type="button" data-layer="original">Original</button>
    <button type="button" data-layer="map">Depth map</button>
    <button type="button" data-layer="points" hidden>Points</button>
  </div>
  <div class="dep-caption">
    <div class="dep-label" aria-live="polite"></div>
    <label hidden>Turn <input type="range" min="-40" max="40" value="0" aria-label="Turn the points"></label>
    <button class="dep-zoom" type="button" hidden>Detail</button>
    <a class="dep-file" target="_blank" rel="noopener">Full size ↗</a><a class="dep-ref">Source</a>
  </div>`;
const find = sel => desk.querySelector(sel);
const select = find('select');
const host = find('.dep-field');
const img = find('img');
const turn = find('input');
const points = find('[data-layer="points"]');
const layers = [...desk.querySelectorAll('[data-layer]')];
const fromHash = () => ids.find(key => location.hash === '#depth-' + key);
let current, layer = fromHash() ? 'map' : 'original';
const zoom = find('.dep-zoom');
const crop = find('.dep-window');
let projection, detail = !!fromHash();
function frame() {
  const plate = plates[current];
  const active = detail && plate.detail;
  const [x,y,w] = active || [.5,.5,1];
  const width = Math.min(host.clientWidth, host.clientHeight * plate.ratio);
  crop.style.width = active ? width + 'px' : '100%';
  crop.style.height = active ? width / plate.ratio + 'px' : '100%';
  img.style.width = 100/w + '%';
  img.style.height = active ? 'auto' : '100%';
  img.style.transform = 'translate(-' + 100*x + '%, -' + 100*y + '%)';
  // For a detail, stretch only the grey levels used for that figure.
  // The full-size link and whole-sheet view always show the raw estimate.
  const [lo,hi] = plate.range || [0,1];
  img.style.filter = active && layer === 'map' ? 'brightness(' + 1/(hi+lo) + ') contrast(' + (hi+lo)/(hi-lo) + ')' : '';
  zoom.hidden = !plate.detail;
  zoom.textContent = active ? 'Whole plate' : 'Detail';
}
function project() {
  const p = plates[current];
  projection.show({ ...p, detail: detail ? p.detail : null, range: detail ? p.range : null, edge: 0 });
}
zoom.addEventListener('click', () => { detail = !detail; project(); render(); });
new ResizeObserver(frame).observe(host);
function render() {
  const view = layer === 'points' && points.hidden ? 'original' : layer;
  const plate = plates[current];
  const map = view === 'map';
  frame();
  desk.dataset.layer = view;
  for (const button of layers) button.setAttribute('aria-pressed', String(button.dataset.layer === view));
  const file = map ? plate.depth : plate.src;
  if (img.getAttribute('src') !== file) img.src = file;
  img.alt = plate.title + (map ? '. Estimated depth, with pale areas in front.' : view === 'points' ? ' in points of light.' : '.');
  find('label').hidden = view !== 'points';
  find('.dep-file').hidden = view === 'points';
  find('.dep-file').href = file;
  find('.dep-ref').href = '#' + plate.ref;
  find('.dep-label').textContent = (ids.indexOf(current)+1) + ' / ' + ids.length + ' · ' +
    (map ? 'White is nearer' : view === 'points' ? 'Points of light' : 'Original plate');
}
function choose(id) {
  current = select.value = id;
  turn.value = '0';
  if (!projection) return;
  projection.look(0);
  project();
  render();
}
for (const id of ids) select.add(new Option(plates[id].title, id));
function browse(id) {
  choose(id);
  history.replaceState(history.state, '', '#depth-' + id);
  dispatchEvent(new Event('wv-address'));
}
select.addEventListener('change', () => browse(select.value));
for (const b of desk.querySelectorAll('[data-step]')) {
  b.addEventListener('click', () => browse(ids[(ids.indexOf(current)+Number(b.dataset.step)+ids.length)%ids.length]));
}
for (const b of layers) b.addEventListener('click', () => { layer = b.dataset.layer; render(); });
turn.addEventListener('input', () => projection.look(Number(turn.value)*Math.PI/180));
img.addEventListener('error', () => {
  if (layer === 'map') { layer = 'original'; render(); }
});
root.prepend(desk);
// The entries remain real anchor targets and the list works on paper.
files.classList.add('dep-targets');
choose(fromHash() || ids[0]);
addEventListener('hashchange', () => {
  const id = fromHash();
  if (id) { layer = 'map'; detail = true; choose(id); }
});
const observer = new IntersectionObserver((entries) => {
  const entry = entries.at(-1);   // a batch can hold several states; the last one is current
  if (!entry.isIntersecting) return;
  observer.disconnect();
  projection = relief(host, { passive: true, change: ok => {
    points.hidden = !ok;
    render();
  }});
  choose(current);
}, { rootMargin: '320px' });
observer.observe(root);
