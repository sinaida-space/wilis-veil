// The index pairs a room on the isometric plan with a print in its own field.
import { createGuide } from './site-search.js';
import { CHAPTERS, FIGURES, tintRGB } from './nav-map.js';
import { createPoints } from './nav-points.js';
import { createPlan } from './nav-plan.js';
import { startHall, stopHall, hallVolume } from './nav-hall.js';
import { $, setup, youAreHere } from './nav-common.js';
import { foldWord } from './nav-word.js';
import { createVeil } from './nav-veil.js';
import { createSfx } from './nav-sfx.js';
import { menuHistory } from './menu-history.js';
import { createShellAudio } from './nav-player.js';
import { loadSound, getSound, unlockAudio, soundChosen, getAudioContext } from './sound-load.js';

const el = $('#ov'), list = $('.gx-list'), fig = $('.gx-fig'), cv = $('.fg-cv'), nameEl = $('.gx-name'), srcEl = $('.gx-src');
const sndBtn = $('.gx-sound');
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
const POINTS = 'Points of&nbsp;light, with depth estimated from the&nbsp;original image.';
let here = null, cur = null, shown = null, capTimer = 0, restTimer = 0, goTimer = 0, plan = null, veil = null;

function paint() {
  list.innerHTML = CHAPTERS.map((c, i) => `<li class="gx-ch${c.id === cur ? ' on' : ''}" data-ch="${c.id}" style="--t: var(--tint-${c.tint}); --i: ${i}">
    <button type="button" class="gx-t" aria-expanded="${c.id === cur}" aria-controls="g-${c.id}"><span>${c.title}</span></button><p class="gx-meta">${c.line}</p>
    <div class="gx-sub" id="g-${c.id}"><div><ul><li class="gx-line">${c.line}</li>${c.items.map((it) => `<li><a href="${it.href}">${it.t}${youAreHere(here, it)}<span>${it.s}</span></a></li>`).join('')}</ul></div></div></li>`).join('');
}
paint();
let pts, planStarted = false;

// A print whose ground is as grey as the dancer gets a hand-drawn outline: everything outside it turns to paper,
// so only the figure takes points.
function cut(f) {
  if (!f.mask) return Promise.resolve();
  return f.cutting || (f.cutting = (async () => {
    const im = new Image(); im.src = f.src; await im.decode();
    const c = document.createElement('canvas'), W = c.width = im.naturalWidth, H = c.height = im.naturalHeight, x = c.getContext('2d');
    if (!x) return;
    x.drawImage(im, 0, 0); x.fillStyle = '#fff'; x.beginPath(); x.rect(0, 0, W, H);
    f.mask.forEach((poly) => { poly.forEach(([u, v], i) => (i ? x.lineTo(u * W, v * H) : x.moveTo(u * W, v * H))); x.closePath(); });
    x.fill('evenodd');
    f.canvas = c;
  })());
}

function placePlan() {
  if (!plan) return;
  plan.layout(fig.clientWidth, fig.clientHeight);
  if (veil && !veil.done()) veil.resample();
}
// A turned phone or a resized window lays the drawing out again (once per frame at most).
let placing = 0;
new ResizeObserver(() => { cancelAnimationFrame(placing); placing = requestAnimationFrame(placePlan); }).observe(fig);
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
  const c = CHAPTERS.find(x => x.id === id);
  if (!c) return;
  if (open && id !== cur) {
    cur = id;
    list.querySelectorAll('.gx-ch').forEach((li) => { const on = li.dataset.ch === id; li.classList.toggle('on', on); li.querySelector('.gx-t').setAttribute('aria-expanded', on); });
  }
  if (shown === id) return;
  shown = id;
  const f = FIGURES[id];
  if (!f) return;   // a page outside the six rooms (Readings, Sources) has no figure
  caption(`${f.name}<span>${c.title}</span>`, `${esc(f.credit)}. ${POINTS}`, c.tint);
  // Light the room before revealing its print.
  clearTimeout(goTimer);
  if (plan && pts) plan.flash(id, c.tint);
  goTimer = setTimeout(() => {
    if (shown !== id) return;
    el.classList.add('figure');
    sfx.rustle(0.8);
    if (pts) cut(f).then(() => {
      if (shown === id) return pts.show({ ...f, col: tintRGB(c.tint), at: [.5, .5, .84] }, { from: [.5, .9] });
    }).catch(() => { if (shown === id) rest(); });
    else $('.ci-img').src = f.src;
  }, plan && pts ? 300 : 0);
}
const fine = matchMedia('(hover: hover)');
// Hover intent: a chapter opens once the pointer rests on it for a moment, so passing over the list never flickers.
let hoverTimer = 0;
list.addEventListener('pointerover', (e) => { const li = e.target.closest('.gx-ch'); if (!li || !fine.matches) return; clearTimeout(hoverTimer); clearTimeout(restTimer); hoverTimer = setTimeout(() => setActive(li.dataset.ch), li.dataset.ch === cur ? 0 : 140); });
list.addEventListener('pointerleave', () => { clearTimeout(hoverTimer); if (fine.matches) restSoon(); });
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
let shellAudio = null;
// Small sounds, only once the reader has turned the sound on.
const sfx = createSfx({ level: () => (shellAudio && !shellAudio.getMuted() ? shellAudio.getSiteVolume() : 0) });
const fold = foldWord({ scroller: el, word: $('.gx-word'), mark: $('.gx-mark') });

// ---------- Menu: the site's menu, top right everywhere ----------
const menu = $('#menu');
const tierBtn = menu.querySelector('[data-tier-toggle]');
let menuFrom = null;

function syncTierUI() {
  if (!tierBtn) return;
  const tier = window.WV_SYS ? window.WV_SYS.getTier() : (root.classList.contains('gfx-light') ? 'light' : 'full');
  const isLight = tier === 'light';
  tierBtn.textContent = isLight ? 'Graphics: Light' : 'Graphics: Full';
  tierBtn.setAttribute('aria-pressed', String(isLight));
}

function forwardTierToFrame(tier) {
  try {
    const f = document.querySelector('.nv-page');
    if (f && f.contentDocument && f.contentDocument.documentElement) {
      f.contentDocument.documentElement.dataset.tier = tier;
      f.contentDocument.documentElement.classList.toggle('gfx-light', tier === 'light');
    }
    if (f && f.contentWindow) {
      f.contentWindow.dispatchEvent(new CustomEvent('wv:tier-change', { detail: { tier } }));
    }
  } catch (e) { /* frame unavailable */ }
}

if (tierBtn) {
  tierBtn.addEventListener('click', () => {
    const curTier = window.WV_SYS ? window.WV_SYS.getTier() : (root.classList.contains('gfx-light') ? 'light' : 'full');
    const nextTier = curTier === 'light' ? 'full' : 'light';
    if (window.WV_SYS) window.WV_SYS.setTier(nextTier);
    else {
      root.dataset.tier = nextTier;
      root.classList.toggle('gfx-light', nextTier === 'light');
      dispatchEvent(new CustomEvent('wv:tier-change', { detail: { tier: nextTier } }));
    }
  });
}
addEventListener('wv:tier-change', (e) => {
  syncTierUI();
  const tier = e.detail && e.detail.tier;
  if (tier) forwardTierToFrame(tier);
});
syncTierUI();
if (window.WV_SYS && typeof window.WV_SYS.detect === 'function') {
  window.WV_SYS.detect().then(syncTierUI);
}

function openMenu(from) { menuFrom = from || document.activeElement; syncTierUI(); menu.hidden = false; document.documentElement.classList.add('nv-lock'); $('#mn-title').focus({ preventScroll: true }); }
function closeMenu() { menu.hidden = true; if (!ov.isOpen) document.documentElement.classList.remove('nv-lock'); if (menuFrom && menuFrom.focus) menuFrom.focus(); }
document.querySelectorAll('.nv-menu').forEach((b) => b.addEventListener('click', () => openMenu(b)));
$('.mn-close').addEventListener('click', closeMenu);
menuHistory(menu, () => openMenu(), closeMenu);
menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); } });
// Both sheets cover the frame. Keep keyboard navigation on the active sheet
// without making the iframe inert (see the browser caveat in gate.js).
for (const sheet of [menu, el]) sheet.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || e.defaultPrevented) return;
  const stops = [...sheet.querySelectorAll('a[href], button, input, [tabindex]')].filter((node) =>
    node.tabIndex >= 0 && !node.disabled && node.getClientRects().length && getComputedStyle(node).visibility === 'visible');
  if (!stops.length) return;
  const index = stops.indexOf(document.activeElement);
  if (e.shiftKey ? index <= 0 : index === stops.length - 1) {
    e.preventDefault();
    (e.shiftKey ? stops.at(-1) : stops[0]).focus();
  }
});

// ---------- Sound: the hall before the curtain, one output for the open page, and the persistent Gramophone player ----------
const volEl = $('.gx-vol');
const pSnd = document.querySelector('.nv-sound'), pVol = document.querySelector('.nv-vol'), pageFrame = document.querySelector('.nv-page');
let ovRef = null, frameRef = null, soundStarted = false, soundLoading = false;

// visibility:hidden on a frame leaves its animation callbacks running.
function syncCover() {
  const doc = pageFrame.contentDocument?.documentElement;
  const covered = !menu.hidden || !!ovRef?.isOpen || $('#my-guide').open;
  if (!doc || doc.hasAttribute('data-wv-covered') === covered) return;
  doc.toggleAttribute('data-wv-covered', covered);
  pageFrame.contentWindow.dispatchEvent(new CustomEvent('wv:covered', { detail: covered }));
}
new MutationObserver(syncCover).observe($('#my-guide'), { attributes:true, attributeFilter:['open'] });
new MutationObserver(syncCover).observe(menu, { attributes: true, attributeFilter: ['hidden'] });

function currentPageName() {
  try {
    const p = pageFrame.contentWindow.location.pathname.split('/').pop();
    if (p) return p;
  } catch (e) { /* frame unloading or cross-origin */ }
  const s = pageFrame.dataset.src || pageFrame.getAttribute('src') || '';
  return s.split('#')[0].split('?')[0].split('/').pop();
}

// One rule for the whole site: the hall (talk, steps, the orchestra tuning) is heard only while the index is open.
// A page brings its own sound or none; nothing of the hall goes with it.
const inHall = () => !!ovRef && ovRef.isOpen;

// The open page plays through this output. It closes when the page leaves, whatever the page itself still does.
let pageBus = null;
function closePageOut() {
  const bus = pageBus; pageBus = null;
  if (!bus) return;
  bus.gain.setTargetAtTime(0, bus.context.currentTime, 0.12);
  setTimeout(() => bus.disconnect(), 800);
}
window.__wvPageOut = (ctx, win) => {
  if (!pageBus || pageBus.win !== win) {
    closePageOut();
    pageBus = ctx.createGain(); pageBus.win = win; pageBus.connect(ctx.destination);
    win.addEventListener('pagehide', closePageOut, { once: true });
  }
  return pageBus;
};

function soundNeedsWake() {
  if (!inHall()) return false;
  const Snd = getSound();
  if (!Snd) return !soundLoading;
  if (!soundStarted) return true;
  const st = Snd.debug && Snd.debug().state;
  return !!st && st !== 'running';
}

function ensureShellSound() {
  if (!shellAudio || shellAudio.getMuted()) return;
  const Snd = getSound();
  if (!Snd) {
    if (!soundLoading) {
      soundLoading = true;
      loadSound().then(() => { soundLoading = false; placeSound(); }, () => { soundLoading = false; });
    }
    return;
  }
  if (soundNeedsWake()) {
    if (!soundStarted) { Snd.setScene('plan'); Snd.useMotifs(false); }
    soundStarted = !!Snd.init();
    if (soundStarted) el.classList.add('seated');
  }
}

function placeSound() {
  if (!shellAudio) return;
  const muted = shellAudio.getMuted(), vol = shellAudio.getSiteVolume(), home = !ovRef || ovRef.isOpen;
  if (shellAudio.setOverlayOpen) shellAudio.setOverlayOpen(home);
  dispatchMaster(vol, muted, home);
  if (muted || !inHall()) {
    stopHall();
    if (soundStarted && typeof Sound !== 'undefined') Sound.mute(true);
    if (!home && currentPageName() === 'privacy.html' && shellAudio.player.isPlaying()) shellAudio.player.pause();
    return;
  }
  ensureShellSound();
  if (typeof Sound !== 'undefined' && soundStarted) {
    Sound.setScene('plan');
    Sound.volume(vol);
    Sound.mute(false);
  }
  hallVolume(vol);
  startHall();
}

function showSoundUI() {
  if (!shellAudio) return;
  const vol = shellAudio.getSiteVolume(), on = !shellAudio.getMuted() && vol > 0, pct = Math.round(vol * 100);
  for (const b of [sndBtn, pSnd]) {
    if (!b) continue;
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
    b.classList.toggle('off', !on);
  }
  for (const s of [volEl, pVol]) {
    if (!s) continue;
    if (document.activeElement !== s) s.value = String(pct);
    s.style.setProperty('--v', `${vol * 100}%`);
  }
}

function dispatchMaster(vol, muted, overlayOpen = !ovRef || ovRef.isOpen) {
  try {
    if (pageFrame && pageFrame.contentWindow) {
      pageFrame.contentWindow.dispatchEvent(new CustomEvent('wv-audio-master', { detail: { vol, muted, overlayOpen } }));
    }
  } catch (e) { /* frame unavailable */ }
}

const deckBtn = document.querySelector('.nv-deck'), deckTxt = document.querySelector('.nv-deck-t');
function syncDeckBtn(st) {
  if (!deckBtn) return;
  deckBtn.setAttribute('aria-pressed', String(!!(st && st.playing)));
  if (deckTxt) deckTxt.textContent = st && st.playing && st.track ? st.track.title : 'Player';
}

shellAudio = createShellAudio({
  el: $('#nv-player'),
  onMaster: ({ vol, muted }) => {
    showSoundUI();
    placeSound();
    dispatchMaster(vol, muted);
  },
  onPlayer: (st) => { placeSound(); syncDeckBtn(st); },
  onOpenGramophone: () => {
    if (frameRef) frameRef.go('gramophone.html');
  },
});

if (deckBtn) deckBtn.addEventListener('click', () => {
  soundChosen();
  const st = shellAudio.player.getState();
  if (!st.active) shellAudio.player.drop(0);
  else shellAudio.player.toggle();
});

for (const b of [sndBtn, pSnd]) {
  if (b) b.addEventListener('click', () => {
    const turningOn = shellAudio.getMuted();
    if (turningOn) soundChosen();
    // A phone has no volume line here: turned on by hand, the sound leaves the quiet start behind.
    if (turningOn && shellAudio.getSiteVolume() < 0.35 && !(pVol?.getClientRects().length || volEl?.getClientRects().length)) shellAudio.setSiteVolume(0.35);
    if (window.WVGate && window.WVGate.pending()) window.WVGate.answer(turningOn ? 'on' : 'off');
    shellAudio.setMuted(!turningOn);
  });
}
for (const s of [volEl, pVol]) {
  if (s) s.addEventListener('input', () => {
    const v = s.value / 100;
    if (v > 0) soundChosen();
    if (window.WVGate && window.WVGate.pending()) window.WVGate.answer(v > 0 ? 'on' : 'off');
    shellAudio.setSiteVolume(v);
    if (v > 0 && shellAudio.getMuted()) shellAudio.setMuted(false);
  });
}
showSoundUI();

['pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, () => {
  if (!shellAudio.getMuted() && soundNeedsWake()) { unlockAudio(); placeSound(); }
}, { passive: true }));

// The entry screen or direct-link notice (js/gate.js): turning sound on lets the orchestra start tuning.
addEventListener('wv-enter', (e) => {
  if (e.detail && e.detail.sound === 'on') (e.detail.vol <= 0.1 ? unlockAudio : soundChosen)();
  if (typeof e.detail.vol === 'number') shellAudio.setSiteVolume(e.detail.vol);
  shellAudio.setMuted(e.detail.sound !== 'on');
});

addEventListener('storage', (e) => {
  if (e.key === 'wv-sound') shellAudio.setMuted(e.newValue !== 'on');
  else if (e.key === 'wv-nav-vol') { const v = parseFloat(e.newValue); if (v >= 0 && v <= 1) shellAudio.setSiteVolume(v); }
});

const guide = createGuide({ pageFrame, go: h => frame.go(h), onPlan: () => ov.isOpen, menu });
let firstPage = null;
const { ov, frame } = setup({
  onClose: () => { syncCover(); placeSound(); },
  onPage: (w, path) => {
    const file = (path || '').match(/^[^#?]+\.html/)?.[0];   // the empty frame loads too, before any page
    if (!firstPage && file) firstPage = file;
    else if (firstPage && file && file !== firstPage && window.WVGate && window.WVGate.pending()) {
      window.WVGate.answer(shellAudio.getMuted() ? 'off' : 'on');
    }
    here = w; paint(); guide.visit(w, path);
  },
  // the chapter prints load once the plan and its names are up, not alongside them
  onOpen: () => {
    syncCover(); placeSound();
    if (!planStarted) startPlan();
    else { pts?.resize(); placePlan(); shown = null; cur = null; rest(); }
    requestAnimationFrame(() => fold.rebuild());
  },
});
ovRef = ov; frameRef = frame; placeSound();
// The pages answer the hand as the index does: a string under every link or button, tulle when a note opens or folds.
// Rooms where the visitor plays music keep their silence.
function pageSounds(d, path) {
  if (/(gramophone|pit|scorebook)\.html$/.test(path)) return;
  const quiet = () => shellAudio.player?.isPlaying?.();
  d.addEventListener('pointerover', (e) => {
    const a = e.pointerType === 'mouse' && e.target.closest?.('a[href], button, summary');
    if (!a || quiet() || (e.relatedTarget && a.contains(e.relatedTarget))) return;
    sfx.pluck([...(a.parentElement?.parentElement?.querySelectorAll('a[href], button, summary') || [])].indexOf(a), 0.5);
  }, { passive: true });
  d.addEventListener('toggle', (e) => { if (e.target.matches?.('details') && !quiet()) sfx.rustle(e.target.open ? 0.9 : 0.5, 1.2); }, true);
}
// Print the open chapter through its own window; leave home, menu and dialogs to the browser default.
function printChapter(e) {
  if (e.defaultPrevented || e.repeat || e.isComposing || e.altKey || e.shiftKey) return;
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'p') return;
  if (!frame.hasPage() || ov.isOpen || !menu.hidden || $('#my-guide').open ||
      document.querySelector('#gate:not(.gone):not([hidden]), dialog[open], [aria-modal="true"]:not(#ov):not([hidden])')) return;
  const win = pageFrame.contentWindow;
  if (!win) return;
  e.preventDefault();
  win.print();
}
document.addEventListener('keydown', printChapter);
pageFrame.addEventListener('load', () => {
  try {
    pageFrame.contentDocument?.addEventListener('keydown', printChapter);
    // a first click or key on the page itself, before the notice is answered
    const d = pageFrame.contentDocument;
    if (d) pageSounds(d, pageFrame.contentWindow.location.pathname);
    for (const ev of ['click', 'keydown']) pageFrame.contentDocument?.addEventListener(ev, (e) => window.WVGate?.touched?.(e), true);
  }
  catch (e) { /* frame unavailable */ }
});
pageFrame.addEventListener('load', () => {
  syncCover();
  forwardTierToFrame(window.WV_SYS?.getTier() || root.dataset.tier || 'full');
  placeSound();
});
pageFrame.addEventListener('load', () => {
  let d = null; try { d = pageFrame.contentDocument; } catch (e) { return; }
  if (!d) return;
  ['pointerdown', 'keydown'].forEach((ev) => d.addEventListener(ev, () => {
    if (!shellAudio.getMuted() && getAudioContext()?.state !== 'running') unlockAudio();
  }, { passive: true }));
  d.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (window.WVGate && typeof window.WVGate.onEscape === 'function') window.WVGate.onEscape(e, d);
  });
});
showSoundUI();
// A room on the plan lights itself and its chapter's other rooms, and names the chapter in the list; the plan stays.
// The rooms' names are the index: resting on one opens its chapter (the figure rises, the title stands large where the
// introduction was), with the same hover intent as the list.
function roomOn(ch) { clearTimeout(hoverTimer); clearTimeout(restTimer); hoverTimer = setTimeout(() => setActive(ch), ch === cur ? 0 : 140); }
// A shared chapter link can stay in the frame for the whole visit without opening the plan.
async function startPlan() {
  planStarted = true;
  pts = createPoints(cv, { depth: 0.85, gain: .5, size: .93, scale: SCALE, points: 308, pointsLight: 197, yaw: 0.22, dur: 1350, trail: .33, active: () => ov.isOpen });
  if (!pts) { cv.hidden = true; $('.ci-img').hidden = false; }
  plan = await createPlan(fig, { onRoom: roomOn, subs: Object.fromEntries(CHAPTERS.map((c) => [c.id, c.items])) });
  el.classList.add('plan-menu'); placePlan();
  veil = createVeil({ fig, host: el, onDone: () => sfx.rustle(1.4, 1.4) });
  const names = fig.querySelector('.pl-names');
  // every room's name has its own string
  names.addEventListener('pointerover', (e) => { const a = e.target.closest('.pl-name'); if (a && !(e.relatedTarget && a.contains(e.relatedTarget))) sfx.pluck(CHAPTERS.findIndex((c) => c.id === a.dataset.ch)); });
  names.addEventListener('pointerleave', () => { clearTimeout(hoverTimer); if (fine.matches) restSoon(); });
  names.addEventListener('focusout', (e) => { if (!names.contains(e.relatedTarget)) restSoon(); });
  if (ov.isOpen) { shown = null; rest(); }
}
menu.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href]'); if (!a) return;
  const h = a.getAttribute('href'); if (/^https?:/.test(h) || !/\.html(#|$)/.test(h)) return;
  e.preventDefault(); closeMenu(); frame.go(h);
});
// Once the dots of the reveal have closed, the screen is lifted for good, so the text at rest is always solid, even
// where a browser keeps the last frame's mask.
addEventListener('animationend', (e) => { if (e.animationName === 'dot-in') e.target.classList.add('inked'); }, true);

// Ghostly Act II smoke dissolve when hovering the Wili's Veil display wordmark on the menu page.
{
  const word = $('.gx-word');
  const turb = document.getElementById('veil-smoke-turb');
  const disp = document.getElementById('veil-smoke-disp');
  const blur = document.getElementById('veil-smoke-blur');
  if (word && turb && disp && blur && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let target = 0, amt = 0, raf = 0, last = 0, phase = 0;
    const step = (now) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) * 0.001) : 0.016;
      last = now;
      // Fast onset on hover-in, slower velvety lingering settle when leaving
      const rate = target > amt ? 10.5 : 1.65;
      amt += (target - amt) * (1 - Math.exp(-rate * dt));
      phase += dt;
      if (amt < 0.003 && target === 0) {
        amt = 0;
        word.classList.remove('smoking');
        disp.setAttribute('scale', '0');
        blur.setAttribute('stdDeviation', '0');
        return;
      }
      word.classList.add('smoking');
      const fx = (0.018 + 0.004 * Math.sin(phase * 0.85)).toFixed(4);
      const fy = (0.044 + 0.010 * Math.cos(phase * 1.1)).toFixed(4);
      turb.setAttribute('baseFrequency', `${fx} ${fy}`);
      disp.setAttribute('scale', (amt * 12.5).toFixed(1));
      blur.setAttribute('stdDeviation', (amt * 1.05).toFixed(2));
      raf = requestAnimationFrame(step);
    };
    const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(step); } };
    word.addEventListener('pointerenter', () => { target = 1; wake(); });
    word.addEventListener('pointerleave', () => { target = 0; wake(); });
  }
}

// Je suis le spectre d'une rose que tu portais hier au bal.
