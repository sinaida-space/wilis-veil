// Variant E, words into pictures: the chapter titles are first drawn in points of light, exactly where the type
// sits. Pointing at a chapter scatters the letters and gathers them into that chapter's print; leaving the list
// gathers the points back into words. The real titles stay in the page for keyboards, readers and no-WebGL.
import { CHAPTERS, tintRGB } from './nav-map.js';
import { createPoints } from './nav-points.js';
import { $, setup, youAreHere } from './nav-common.js';

const el = $('#ov'), list = $('.ew-list'), cap = $('.ew-cap');
let here = null, cur = null, back = 0;
function paint() {
  list.innerHTML = CHAPTERS.map((c) => `<li class="ew-ch" data-ch="${c.id}" style="--t: var(--tint-${c.tint})">
    <button type="button" class="ew-t" aria-pressed="false">${c.title}</button>
    <ul>${c.items.map((it) => `<li><a href="${it.href}">${it.t}${youAreHere(here, it)}</a></li>`).join('')}</ul></li>`).join('');
}
paint();
const pts = createPoints($('.ew-cv'), { mode: 'depth', depth: 1, gain: 1.35, points: 420, pointsLight: 280, dur: 1500, yaw: 0.1, active: () => ov.isOpen });
if (!pts) el.classList.remove('words');

// The words as a picture: the titles drawn black on white at their place on the screen, in their own font.
const wc = document.createElement('canvas');
function wordsPic() {
  const W = innerWidth, H = innerHeight, g = wc.getContext('2d');
  wc.width = W; wc.height = H;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000';
  list.querySelectorAll('.ew-t').forEach((b) => {
    const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
    g.font = `${cs.fontWeight} ${cs.fontSize} Inter, sans-serif`;
    if ('letterSpacing' in g) g.letterSpacing = cs.letterSpacing;
    const m = g.measureText(b.textContent);
    g.fillText(b.textContent, r.left + parseFloat(cs.paddingLeft), r.top + (r.height + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  });
  return { canvas: wc, w: W, h: H, flat: true, col: [0.96, 0.95, 0.91] };
}
function toWords(how) {
  if (!pts) return;
  cur = null; el.classList.add('words');
  list.querySelectorAll('.ew-ch').forEach((li) => { li.classList.remove('on'); li.querySelector('.ew-t').setAttribute('aria-pressed', 'false'); });
  pts.show(wordsPic(), how || { dur: 1300 });
}
function toPic(id) {
  clearTimeout(back);
  if (id === cur) return; cur = id;
  const c = CHAPTERS.find((x) => x.id === id);
  el.classList.remove('words');
  list.querySelectorAll('.ew-ch').forEach((li) => { const on = li.dataset.ch === id; li.classList.toggle('on', on); li.querySelector('.ew-t').setAttribute('aria-pressed', on); });
  cap.innerHTML = `<b>${c.title} · ${c.line}</b>${c.pic.credit}.`;
  if (pts) pts.show({ ...c.pic, col: tintRGB(c.tint) });
}
const fine = matchMedia('(hover: hover)');
list.addEventListener('pointerover', (e) => { const li = e.target.closest('.ew-ch'); if (li && fine.matches) toPic(li.dataset.ch); });
list.addEventListener('pointerleave', () => { if (fine.matches) back = setTimeout(() => toWords(), 450); });
list.addEventListener('click', (e) => { const b = e.target.closest('.ew-t'); if (!b) return; const id = b.closest('.ew-ch').dataset.ch; if (id === cur && !fine.matches) toWords(); else toPic(id); });
list.addEventListener('focusin', (e) => { const li = e.target.closest('.ew-ch'); if (li) toPic(li.dataset.ch); });
list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) back = setTimeout(() => toWords(), 300); });
el.addEventListener('pointermove', (e) => { if (pts) pts.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); });
addEventListener('resize', () => { if (ov.isOpen && !cur) toWords({ instant: true }); });
el.addEventListener('scroll', () => { if (!cur) toWords({ instant: true }); }, { passive: true });

const { ov } = setup({
  onPage: (w) => { here = w; paint(); },
  // Opening: the first chapter's print stands for a moment, then breaks up into the words.
  onOpen: async () => {
    if (!pts) return;
    pts.resize(); cur = null; CHAPTERS.forEach((c) => pts.preload(c.pic));
    await document.fonts.ready;
    await pts.show({ ...CHAPTERS[0].pic, col: tintRGB(CHAPTERS[0].tint) }, { instant: true });
    setTimeout(() => { if (!cur) toWords({ dur: 2200 }); }, 900);
  },
});
// Je suis le spectre d'une rose que tu portais hier au bal.
