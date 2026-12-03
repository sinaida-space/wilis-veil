// Variant G, figures: the chapter index on the 12-column night grid. At rest the right side holds the plan of the
// Salle Le Peletier, drawn and named as on the site's plan page, while the orchestra tunes. A chapter in focus (or a
// room on the plan) lights its rooms, and the chapter's figure rises out of them in faint points like a genie from a
// lamp, cut from a print in the chapter's colour; when nothing is in focus it sinks
// back. The plan lies in an isometric view throughout. Movement leaves a faint trail, after Hofmann's Giselle poster. Search is the field in the top line; its
// results take the place of the chapters.
import { CHAPTERS, FIGURES, tintRGB } from './nav-map.js';
import { createPoints } from './nav-points.js';
import { createPlan } from './nav-plan.js';
import { startHall, stopHall, hallVolume } from './nav-hall.js';
import { search } from './nav-search.js';
import { $, setup, youAreHere } from './nav-common.js';
import { foldWord } from './nav-word.js';
import { createVeil } from './nav-veil.js';
import { createSfx } from './nav-sfx.js';
import { menuHistory } from './menu-history.js';

const el = $('#ov'), list = $('.gx-list'), fig = $('.gx-fig'), cv = $('.fg-cv'), nameEl = $('.gx-name'), srcEl = $('.gx-src');
const fq = $('#fg-q'), found = $('.fg-found'), res = $('.fg-res'), count = $('.fg-count'), sndBtn = $('.gx-sound');
const root = document.documentElement;
root.style.setProperty('--nv-player-h', '0px');
const nvBar = document.querySelector('.nv-bar');
if (nvBar) {
  const setBarH = () => root.style.setProperty('--nv-bar-h', `${Math.ceil(nvBar.getBoundingClientRect().height)}px`);
  setBarH();
  new ResizeObserver(setBarH).observe(nvBar);
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SCALE = 0.96, PLAN_CAP = ['Salle Le&nbsp;Peletier<span>The Paris Opéra from 1821 to&nbsp;1873, a&nbsp;new drawing after François Debret’s&nbsp;plan</span>', ''];
// How a print on the stage is made, said beside its credit wherever it shows in points.
const POINTS = 'Drawn in&nbsp;points by&nbsp;code, with depth estimated from the&nbsp;print.';
// Where a figure appears: above the model, in the free space at the top right of the picture box.
const FIG_AT = [0.36, 0.3, 0.5];
let here = null, cur = null, shown = null, capTimer = 0, restTimer = 0, goTimer = 0, plan = null, veil = null;

function paint() {
  list.innerHTML = CHAPTERS.map((c, i) => `<li class="gx-ch${c.id === cur ? ' on' : ''}" data-ch="${c.id}" style="--t: var(--tint-${c.tint}); --i: ${i}">
    <button type="button" class="gx-t" aria-expanded="${c.id === cur}" aria-controls="g-${c.id}"><span>${c.title}</span></button><p class="gx-meta">${c.line}</p>
    <div class="gx-sub" id="g-${c.id}"><div><ul><li class="gx-line">${c.line}</li>${c.items.map((it) => `<li><a href="${it.href}">${it.t}${youAreHere(here, it)}<span>${it.s}</span></a></li>`).join('')}</ul></div></div></li>`).join('');
}
paint();
const pts = createPoints(cv, { mode: 'depth', depth: 0.85, gain: 0.12, size: 0.68, scale: SCALE, fit: 'contain', points: 148, pointsLight: 99, yaw: 0.22, sway: 0.07, genie: true, dur: 2000, trail: 0.1, active: () => ov.isOpen });
if (!pts) { cv.hidden = true; $('.ci-img').hidden = false; }

// A print whose ground is as grey as the dancer gets a hand-drawn outline: everything outside it turns to paper,
// so only the figure takes points.
function cut(f) {
  if (!f.mask) return Promise.resolve();
  return f.cutting || (f.cutting = (async () => {
    const im = new Image(); im.src = f.src; await im.decode();
    const c = document.createElement('canvas'), W = c.width = im.naturalWidth, H = c.height = im.naturalHeight, x = c.getContext('2d');
    x.drawImage(im, 0, 0); x.fillStyle = '#fff'; x.beginPath(); x.rect(0, 0, W, H);
    f.mask.forEach((poly) => { poly.forEach(([u, v], i) => (i ? x.lineTo(u * W, v * H) : x.moveTo(u * W, v * H))); x.closePath(); });
    x.fill('evenodd');
    f.canvas = c;
  })());
}

// The plan's place: the same contain fit as the points, so the drawing and its points lie on each other.
function placePlan() {
  if (!plan) return;
  // the names begin under the introduction, with air between (only where they share its column)
  // and under the tallest chapter title, which stands in the introduction's place while a chapter is open
  const intro = $('.gx-intro'), fr = cv.getBoundingClientRect(), ir = intro && intro.offsetParent ? intro.getBoundingClientRect() : null;
  // (the title stands at the head of the column, where the introduction begins, at 1.45 times its resting size)
  const main = $('.gx-main'), t = $('.gx-t');
  const tb = main && t ? main.getBoundingClientRect().top + parseFloat(getComputedStyle(main).paddingTop) + parseFloat(getComputedStyle(t).fontSize) * 1.45 + 48 : 0;
  plan.layout(cv.clientWidth, cv.clientHeight, innerWidth >= 768 ? Math.max(ir ? ir.bottom + 56 : 0, tb) - fr.top : 0);
  if (veil && !veil.done()) veil.resample();
}
// A turned phone or a resized window lays the drawing out again (once per frame at most).
let placing = 0;
new ResizeObserver(() => { cancelAnimationFrame(placing); placing = requestAnimationFrame(placePlan); }).observe(cv);
function caption(html, src, tint) {
  el.classList.add('cap-out'); clearTimeout(capTimer);
  capTimer = setTimeout(() => { el.style.setProperty('--t', tint ? `var(--tint-${tint})` : 'var(--paper)'); nameEl.innerHTML = html; srcEl.innerHTML = src; el.classList.remove('cap-out'); }, pts ? 600 : 0);
}
// At rest: the plan, drawn, with its names; the figure sinks back into its rooms.
function rest() {
  clearTimeout(restTimer);
  if (plan) plan.open(null);
  if (cur) { cur = null; list.querySelectorAll('.gx-ch').forEach((li) => { li.classList.remove('on'); li.querySelector('.gx-t').setAttribute('aria-expanded', 'false'); }); }
  if (shown === 'plan' || !plan) return; shown = 'plan';
  clearTimeout(goTimer); plan.unflash();
  el.classList.remove('figure');
  caption(PLAN_CAP[0], PLAN_CAP[1]);
  if (pts) pts.show(plan.pic);
}
const restSoon = () => { clearTimeout(restTimer); restTimer = setTimeout(rest, 700); };
function setActive(id, open = true) {
  clearTimeout(restTimer);
  if (!id) return;
  if (!CHAPTERS.some((x) => x.id === id)) return;
  if (open && id !== cur) {
    cur = id;
    list.querySelectorAll('.gx-ch').forEach((li) => { const on = li.dataset.ch === id; li.classList.toggle('on', on); li.querySelector('.gx-t').setAttribute('aria-expanded', on); });
  }
  if (shown === id) return;
  const fromPlan = shown === 'plan' || (shown === null && plan); shown = id;
  const c = CHAPTERS.find((x) => x.id === id), f = FIGURES[id];
  if (!c || !f) return;   // a page outside the six rooms (Readings, Sources) has no figure
  caption(`${f.name}<span>${c.title}</span>`, `${esc(f.credit)}. ${POINTS}`, c.tint);
  // The chapter's rooms light up, then the figure rises out of them.
  clearTimeout(goTimer);
  // the pages under a name open on a click (js/nav-plan.js), never on hover: nothing slides from under the hand
  if (plan && pts) plan.flash(id, c.tint);
  goTimer = setTimeout(() => {
    if (shown !== id) return;
    el.classList.add('figure');
    sfx.rustle(0.8);
    if (pts) cut(f).then(() => { if (shown === id) pts.show({ ...f, col: tintRGB(c.tint), at: FIG_AT }, { from: plan ? plan.anchor(id) : null }); }); else $('.ci-img').src = f.src;
  }, plan && pts ? 300 : 0);
}
const fine = matchMedia('(hover: hover)');
// Hover intent: a chapter opens once the pointer rests on it for a moment, so passing over the list never flickers.
let hoverTimer = 0;
list.addEventListener('pointerover', (e) => { const li = e.target.closest('.gx-ch'); if (!li || !fine.matches) return; clearTimeout(hoverTimer); clearTimeout(restTimer); hoverTimer = setTimeout(() => setActive(li.dataset.ch), li.dataset.ch === cur ? 0 : 140); });
list.addEventListener('pointerleave', () => { clearTimeout(hoverTimer); if (fine.matches && !el.classList.contains('finding')) restSoon(); });
// On touch the press focuses the title (which opens it), so the click compares with what was open before the press.
let wasCur = null;
list.addEventListener('pointerdown', () => { wasCur = cur; });
list.addEventListener('click', (e) => { const b = e.target.closest('.gx-t'); if (!b) return; const id = b.closest('.gx-ch').dataset.ch; if (!fine.matches && id === wasCur) { const a = b.closest('.gx-ch').querySelector('.gx-sub a'); if (a) a.click(); } else setActive(id); });
list.addEventListener('focusin', (e) => { const li = e.target.closest('.gx-ch'); if (li) setActive(li.dataset.ch); });
list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) restSoon(); });
// The pointer tilts the points a little.
el.addEventListener('pointermove', (e) => { if (pts && fine.matches) pts.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); });
// The composition on the grid, while three are compared: ?v=a (playbill), b (overprint) or c (programme).
el.dataset.v = ['a', 'b', 'c'].includes(new URLSearchParams(location.search).get('v')) ? new URLSearchParams(location.search).get('v') : 'a';
// The name stands large on the page; scrolled past it, the top line becomes a bar with the small mark.
el.addEventListener('scroll', () => el.classList.toggle('scrolled', el.scrollTop > 48), { passive: true });
// ...and the large name folds into that mark through points, scrubbed by the scroll.
// Small sounds, only once the reader has turned the sound on.
const sfx = createSfx({ level: () => (soundOn && soundStarted ? vol : 0) });
const fold = foldWord({ scroller: el, word: $('.gx-word'), mark: $('.gx-mark') });

// ---------- Menu: the site's menu, top right everywhere ----------
const menu = $('#menu');
let menuFrom = null;
function openMenu(from) { menuFrom = from || document.activeElement; menu.hidden = false; document.documentElement.classList.add('nv-lock'); $('#mn-title').focus({ preventScroll: true }); }
function closeMenu() { menu.hidden = true; if (!ov.isOpen) document.documentElement.classList.remove('nv-lock'); if (menuFrom && menuFrom.focus) menuFrom.focus(); }
document.querySelectorAll('.nv-menu').forEach((b) => b.addEventListener('click', () => openMenu(b)));
$('.mn-close').addEventListener('click', closeMenu);
menuHistory(menu, () => openMenu(), closeMenu);
menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); } });

// ---------- Sound: the hall before the curtain, started from the speaker or the volume line in the top line: the orchestra tuning up (the site's own
// synthesis, js/sound.js) and the hall around it (js/nav-hall.js). In the top line a speaker turns it off and on, its
// a volume line beside it sets the level, as on a phone. ----------
let soundOn = true, soundStarted = false;
try { soundOn = localStorage.getItem('wv-nav-sound') !== 'off'; } catch (e) { /* storage unavailable */ }
const volEl = $('.gx-vol');
let vol = 0.5;
try { const v = parseFloat(localStorage.getItem('wv-nav-vol')); if (v >= 0 && v <= 1) vol = v; } catch (e) { /* storage unavailable */ }
function showSound() {
  const on = soundOn && soundStarted && vol > 0;
  sndBtn.setAttribute('aria-pressed', String(on)); sndBtn.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); sndBtn.classList.toggle('off', !on);
  volEl.value = String(Math.round(vol * 100)); volEl.style.setProperty('--v', `${vol * 100}%`);
}
function setVol(v) {
  vol = Math.min(1, Math.max(0, v));
  if (soundStarted && typeof Sound !== 'undefined' && Sound.volume) Sound.volume(vol); hallVolume(vol);
  try { localStorage.setItem('wv-nav-vol', String(vol)); } catch (e) { /* storage unavailable */ }
  showSound();
}
// The volume line, as on a phone: drag it, and the hall starts if it was not on yet.
volEl.addEventListener('input', () => { setVol(volEl.value / 100); if (vol > 0 && !(soundOn && soundStarted)) { soundOn = true; try { localStorage.setItem('wv-nav-sound', 'on'); } catch (e) { /* storage unavailable */ } startSound(); } });
function startSound() {
  if (!soundOn || typeof Sound === 'undefined') return;
  try { localStorage.setItem('wv-sound', 'on'); } catch (e) { /* storage unavailable */ }
  // Only the hall before the curtain here: the scene is set before init so no theme starts, and Adam's motifs stay off.
  if (!soundStarted) { soundStarted = true; Sound.setScene('plan'); Sound.useMotifs(false); Sound.init(); }
  Sound.volume(vol); hallVolume(vol); Sound.mute((ovRef && !ovRef.isOpen) || pageIsQuiet()); el.classList.add('seated'); showSound(); placeSound();
}
// A page that sets its own near-silence (<meta name="wv-ambient" content="quiet"> for Sources, "silence" for the plain
// text and privacy pages) is read without the orchestra behind the wall: the page's own sound is the only one.
function pageIsQuiet() {
  if (ovRef && ovRef.isOpen) return false;
  try { const m = document.querySelector('.nv-page').contentDocument.querySelector('meta[name="wv-ambient"]'); return !!m && /^(quiet|silence)$/.test(m.content); } catch (e) { return false; }   // a page from elsewhere
}
// Where the visitor is: in the hall while the index is open; in the corridor round the boxes while a page is read,
// the orchestra behind the wall turning round them as the page scrolls (js/sound.js, wall), the hall's own steps and
// seats left to the page's room.
let ovRef = null;
function placeSound() {
  if (!(soundOn && soundStarted)) return;
  const home = !ovRef || ovRef.isOpen;
  // The tuning orchestra belongs to the home page; every other page brings its own sound.
  Sound.wall(!home); Sound.mute(!home || pageIsQuiet()); if (home) startHall(); else stopHall();
}
sndBtn.addEventListener('click', () => {
  soundOn = !(soundOn && soundStarted); showSound();
  try { localStorage.setItem('wv-nav-sound', soundOn ? 'on' : 'off'); } catch (e) { /* storage unavailable */ }
  if (soundOn) startSound(); else if (soundStarted) { Sound.mute(true); stopHall(); }
});
showSound();
// The entry screen (js/gate.js): its Enter is the tap that lets the orchestra start tuning.
addEventListener('wv-enter', (e) => {
  soundOn = e.detail.sound === 'on';
  if (soundOn) startSound(); else { if (soundStarted) { Sound.mute(true); stopHall(); } showSound(); }

  // The walk under the screen asked with its own gate: now that the visit has chosen, it opens straight on its room.
  try { const f = document.querySelector('.nv-page'), g = f && f.contentDocument.querySelector('#gate'); if (g && !g.classList.contains('gone')) f.contentWindow.location.reload(); } catch (err) { /* another page: nothing to do */ }
});

// ---------- Search: the field in the top line ----------
let seq = 0, timer = 0;
async function run() {
  const v = fq.value.trim(), my = ++seq;
  if (!v) { found.hidden = true; list.hidden = false; el.classList.remove('finding'); rest(); return; }
  const r = await search(v, 7);
  if (my !== seq) return;
  el.classList.add('finding'); list.hidden = true; found.hidden = false;
  count.textContent = r.length ? `${r.length} places in the guide` : 'Nothing close yet. Try different words.';
  res.innerHTML = r.map((x) => `<li style="--t: var(--tint-${(CHAPTERS.find((c) => c.id === x.ch) || { tint: 'archive' }).tint})"><a href="${esc(x.href)}" data-ch="${x.ch}"><span class="fg-w">${esc(x.w)}</span><span class="fg-rt">${esc(x.t)}</span><span class="fg-sn">${x.snip}</span></a></li>`).join('');
  if (r[0]) setActive(r[0].ch, false);
}
fq.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 120); });
fq.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && fq.value) { e.stopPropagation(); fq.value = ''; run(); }
  if (e.key === 'ArrowDown') { const a = res.querySelector('a'); if (a && !found.hidden) { e.preventDefault(); a.focus(); } }
});
$('.gx-search').addEventListener('submit', (e) => { e.preventDefault(); const a = res.querySelector('a'); if (a) a.focus(); });
res.addEventListener('keydown', (e) => {
  const as = [...res.querySelectorAll('a')], i = as.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' && i < as.length - 1) { e.preventDefault(); as[i + 1].focus(); }
  if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? as[i - 1] : fq).focus(); }
});
const follow = (e) => { const a = e.target.closest('a[data-ch]'); if (a) setActive(a.dataset.ch, false); };
res.addEventListener('pointerover', (e) => { if (fine.matches) follow(e); });
res.addEventListener('focusin', follow);

const { ov, frame } = setup({
  ownSearch: true,
  onClose: () => placeSound(),
  onPage: (w) => { here = w; paint(); },
  // the chapter prints load once the plan and its names are up, not alongside them
  onOpen: () => { placeSound(); if (pts) { pts.resize(); const warm = () => Object.values(FIGURES).forEach((f) => { pts.preload(f); cut(f); }); if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 2500 }); else setTimeout(warm, 1200); } placePlan(); requestAnimationFrame(() => fold.rebuild()); shown = null; cur = null; rest(); },
});
// The page's sound in the top bar: the page's own switch (hidden in the frame) and the same volume as the index.
const pSnd = document.querySelector('.nv-sound'), pVol = document.querySelector('.nv-vol'), pageFrame = document.querySelector('.nv-page');
const pageOn = () => { try { return localStorage.getItem('wv-sound') === 'on'; } catch (e) { return false; } };
function showPageSound() {
  const on = pageOn() && vol > 0;
  pSnd.setAttribute('aria-pressed', String(on)); pSnd.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); pSnd.classList.toggle('off', !on);
  pVol.value = String(Math.round(vol * 100)); pVol.style.setProperty('--v', `${vol * 100}%`);
}
function pageSound(on) {
  let sw = null; try { sw = pageFrame.contentDocument && pageFrame.contentDocument.getElementById('snd'); } catch (e) { /* a page from elsewhere */ }
  if (sw) { if ((sw.getAttribute('aria-pressed') === 'true') !== on) sw.click(); }   // the click is the gesture that starts the page's audio
  else { try { localStorage.setItem('wv-sound', on ? 'on' : 'off'); } catch (e) { /* storage unavailable */ } }
  showPageSound();
}
pSnd.addEventListener('click', () => pageSound(!(pageOn() && vol > 0)));
pVol.addEventListener('input', () => { setVol(pVol.value / 100); if (vol > 0 && !pageOn()) pageSound(true); showPageSound(); });
addEventListener('storage', (e) => { if (e.key === 'wv-sound') showPageSound(); });
pageFrame.addEventListener('load', showPageSound);
ovRef = ov; placeSound();
pageFrame.addEventListener('load', placeSound);   // the page just opened may keep to its own quiet
// The page's scroll walks the corridor: any scroller in the page that holds most of its length.
pageFrame.addEventListener('load', () => {
  let d = null; try { d = pageFrame.contentDocument; } catch (e) { return; }
  if (!d) return;
  let raf = 0;
  d.addEventListener('scroll', (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const t = e.target === d ? d.scrollingElement : e.target;
      if (!t || t.scrollHeight < t.clientHeight * 1.5) return;
      if (typeof Sound !== 'undefined' && Sound.wallPos) Sound.wallPos(t.scrollTop / (t.scrollHeight - t.clientHeight));
    });
  }, { capture: true, passive: true });
  if (typeof Sound !== 'undefined' && Sound.wallPos) Sound.wallPos(0);
});
showPageSound();
// A room on the plan lights itself and its chapter's other rooms, and names the chapter in the list; the plan stays.
// The rooms' names are the index: resting on one opens its chapter (the figure rises, the title stands large where the
// introduction was), with the same hover intent as the list.
function roomOn(ch) { clearTimeout(hoverTimer); clearTimeout(restTimer); hoverTimer = setTimeout(() => setActive(ch), ch === cur ? 0 : 140); }
createPlan(fig, { onRoom: roomOn, subs: Object.fromEntries(CHAPTERS.map((c) => [c.id, c.items])) }).then((p) => {
  plan = p; el.classList.add('plan-menu'); placePlan();
  veil = createVeil({ fig, host: el, onDone: () => sfx.rustle(1.4, 1.4) });
  const names = fig.querySelector('.pl-names');
  // every room's name has its own string
  names.addEventListener('pointerover', (e) => { const a = e.target.closest('.pl-name'); if (a && !(e.relatedTarget && a.contains(e.relatedTarget))) sfx.pluck(CHAPTERS.findIndex((c) => c.id === a.dataset.ch)); });
  names.addEventListener('pointerleave', () => { clearTimeout(hoverTimer); if (fine.matches && !el.classList.contains('finding')) restSoon(); });
  names.addEventListener('focusout', (e) => { if (!names.contains(e.relatedTarget)) restSoon(); });
  if (ov.isOpen) { shown = null; rest(); }
});
menu.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]'); if (!a) return;
  const h = a.getAttribute('href'); if (/^https?:/.test(h)) return;
  e.preventDefault(); closeMenu(); frame.go(h); if (ov.isOpen) ov.close();   // the page first, so closing the index adds no step of its own
});
// The bar's Search and the "/" key open the index with the field ready.
const toSearch = (from) => { if (!ov.isOpen) ov.open(from); fq.focus(); };
document.querySelectorAll('.nv-search').forEach((b) => b.addEventListener('click', () => toSearch(b)));
addEventListener('keydown', (e) => { if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); toSearch(); } });
// Once the dots of the reveal have closed, the screen is lifted for good, so the text at rest is always solid, even
// where a browser keeps the last frame's mask.
addEventListener('animationend', (e) => { if (e.animationName === 'dot-in') e.target.classList.add('inked'); }, true);

// Je suis le spectre d'une rose que tu portais hier au bal.
