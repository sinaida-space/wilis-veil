// Wili's Veil: the theatre, then the village (Act I) and the forest (Act II) as plot scenes in points of light.
import * as A from './album.js';
import { menuHistory, markMenu } from './menu-history.js';
import './dither.js';
import { initPeletier } from './peletier.js';
import * as PG from './programme.js';
import { openReader, setReaderNav } from './reader.js';
import { initFoyer } from './versions.js';
import { LINES as RAW_LINES, SCENE_MORE, SRC, UI as MUI, initStories, srcList } from './more.js';
import * as D from './dialogue.js';
import { clamp, lerp, smoothstep } from './math.js';
import { createActs, TIERS, SCENES } from './acts.js';
import { TITLES } from './programme.js';
import { ARCHIVE } from './archive.js';
import { soundControl, readVolume } from './sound-ui.js';
import { getSound, loadSound } from './sound-load.js';
import { initSpots } from './spots.js';
import { LAYERS } from './layers.js';
import { initGuide, initLabels, initMap } from './guide.js';
// The walk itself is theatre.html; this page opens only for a room of the hall (walk.html#pit and the like).
if (!location.hash) location.replace('theatre.html');
if (location.hash === '#versions') location.replace('versions.html');   // the old Foyer room is closed: the Versions page took its place
// The acts live in theatre.html now: an old link to the walk's acts, its guide or its programme lands there.
if (/^#(act1|act2|walk|guide|programme)$/.test(location.hash)) location.replace(location.hash === '#act2' ? 'theatre.html#scene-8' : 'theatre.html#scene-1');

const $ = (id) => document.getElementById(id);
const canvas = $('scene'), overlay = $('overlay'), enterBtn = $('enter'), hud = $('hud');
const gate = $('gate'), gateBar = $('gate-bar');
const furniture = [document.querySelector('.shell'), document.querySelector('.bar-bottom')];   // the poster (#overlay) wakes only in leave()
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
// Reduced motion: the menu toggle overrides the OS setting and is remembered ('wv-motion' = 'reduce' | 'full').
let reduced = motionQuery.matches, motionPref = null;
try { motionPref = localStorage.getItem('wv-motion'); } catch (e) { /* storage unavailable */ }
const motionBtn = $('mn-motion');
function applyMotion() {
  reduced = motionPref ? motionPref === 'reduce' : motionQuery.matches;
  document.documentElement.classList.toggle('reduce', reduced);
  document.documentElement.classList.toggle('full', !reduced);   // undoes the OS reduced-motion CSS (css: html:not(.full))
  motionBtn.setAttribute('aria-pressed', String(reduced));
}
motionQuery.addEventListener('change', applyMotion);
motionBtn.addEventListener('click', () => {
  motionPref = reduced ? 'full' : 'reduce';
  try { localStorage.setItem('wv-motion', motionPref); } catch (e) { /* storage unavailable */ }
  applyMotion();
});
applyMotion();
const TAU = Math.PI * 2;

const coarse = matchMedia('(pointer: coarse)').matches;
const safariUA = /^((?!chrome|chromium|crios|fxios|android|edg).)*safari/i.test(navigator.userAgent);   // starts low, never upgrades mid-walk

// ---------- State ----------
// One road from the village (0) to Giselle's grave (1); the forest edge sits at EDGE.
const EDGE = 0.45;
const STATIONS = [EDGE, 0.632, 0.813, 1];                  // keys 1-4: the Act II stations
// Act I, seven plot scenes along the village road: dawn on the hill, two doors, the petals, Berthe's warning,
// horns, harvest and the reveal, the sword and the mad scene. The cameras live in js/acts.js SCENES.
const ACT1 = [0, 0.042, 0.079, 0.108, 0.208, 0.275, 0.335];
const ANCHORS = [...ACT1, ...STATIONS];   // every stop on the walk (reduced-motion steps, the station magnet)
// Your walk is the clock: autumn sun in the village, dusk past the last station, moonlight from the forest edge.
const dayAt = (p) => 1 - smoothstep(0.33, EDGE, p);
const floodAt = (p) => smoothstep(0.34, EDGE - 0.004, p);   // the exposure falls between the last village station and the forest edge

// Act I light and dust. dust.arrive: 1 = the curtain's particles have just landed, 0 = settled.
const dust = { arrive: 0, mist: 0 };   // mist: the same for Act II (mist and fireflies)
let entered = false, veil = 1, time = 0, mtime = 0, last = performance.now();
let prog = 0, progTarget = 0, shift = 0.3, curAct = '', soundScene = '', soundCue = -2;
let ready = false, gateDone = false, wantIn = false, readyMs = 0, light = false;
const calm = () => reduced || light;   // reduced motion or the Light version: non-essential motion stops
let walk = 0, lastWalkIn = 0;
const look = { hx: 0, hy: 0, dragYaw: 0, dragPitch: 0, keyYaw: 0, yaw: 0, pitch: 0 };
const ptr = { x: 0, y: 0, moved: -10, down: false, id: -1, lx: 0, ly: 0, w: 0.2, world: [0, 0, 0] };
const keys = new Set();
const touches = new Set();

// Restore position after a context-loss reload (the gate was already answered).
let restore = null;
try {
  restore = JSON.parse(sessionStorage.getItem('wv-state') || 'null');
  sessionStorage.removeItem('wv-state');
  if (restore) { progTarget = prog = restore.p; light = localStorage.getItem('wv-graphics') === 'light'; document.documentElement.classList.toggle('gfx-light', light); }
} catch (e) { /* storage unavailable */ }

// ---------- Entry: one consent step on black, the scene loads behind it ----------
function setProgress(f) { gateBar.style.transform = `scaleX(${clamp(f, 0, 1)})`; }
function openPoster() {
  if (gateDone) return;
  gateDone = true;
  gate.classList.add('gone');
  furniture.forEach((el) => { el.inert = false; });
  overlay.classList.remove('wait');
  const k = hashRoute();   // a room linked from the index (walk.html#pit) opens straight after the choices
  if (k) { ROUTES[k](); return; }
  if (restore && restore.e) { enter(); return; }
  walkTo(0);   // after the choices: the walk at its first step (the plan of the house is the contents page)
}
// Two choices, nothing preselected: sound (only remembered, sound is not built yet) and graphics.
// Light = the Low tier without SSAO, SSR or trails, less bloom, calm motion. It doubles as the low-power mode.
const choice = { sound: null, graphics: null };
const goBtn = $('go'), goHint = $('go-hint');
const HINTS = { both: 'Choose sound and graphics to enter.', sound: 'Choose sound to enter.', graphics: 'Choose graphics to enter.' };
const missing = () => (!choice.sound && !choice.graphics ? 'both' : !choice.sound ? 'sound' : !choice.graphics ? 'graphics' : null);
function refreshGate() {
  const m = missing();
  goBtn.setAttribute('aria-disabled', String(!!m));
  goHint.textContent = m ? HINTS[m] : '';
}
gate.addEventListener('change', (e) => {
  if (e.target.name in choice) { choice[e.target.name] = e.target.value; refreshGate(); }
});
refreshGate();
let onLight = null;
goBtn.addEventListener('click', () => {
  const m = missing();
  if (m) { gate.querySelector(`input[name="${m === 'graphics' ? 'graphics' : 'sound'}"]`).focus(); return; }
  try { localStorage.setItem('wv-sound', choice.sound); localStorage.setItem('wv-graphics', choice.graphics); } catch (e) { /* storage unavailable */ }
  if (choice.sound === 'on') wakeWalkSound();   // user gesture: the audio context may start here
  soundOn = choice.sound === 'on'; showSound();
  light = choice.graphics === 'light';
  document.documentElement.classList.toggle('gfx-light', light);   // light.js reads it
  if (light && onLight) onLight();
  wantIn = true;
  if (ready) openPoster(); else gate.classList.add('waiting');
});
// The entry step comes first on every visit (js/gate.js keeps it for the other pages). Choices made on this device
// come preselected. Arriving by a room link (walk.html#pit from the index or the Menu) in a visit that has already
// chosen skips the step: the screen only shows the scene loading.
const G = window.WVGate;
{
  const r = G ? G.remembered() : { sound: null, graphics: null };
  for (const k of ['sound', 'graphics']) { const el = r[k] && gate.querySelector(`input[name="${k}"][value="${r[k]}"]`); if (el) { el.checked = true; choice[k] = r[k]; } }
  refreshGate();
}
goBtn.addEventListener('click', () => {
  if (!missing() && G) G.remember(choice);
  if (!missing() && shellAudio) shellAudio.setMuted(choice.sound !== 'on');
});
if (G && G.entered() && choice.sound && choice.graphics) {   // same test as js/gate.js (html.wv-auto)
  gate.classList.add('auto');   // css: the choices give way to the loading line
  setTimeout(() => goBtn.click());   // after this module has set up the routes
  // Sound chosen earlier in this visit: browsers let it start only after a tap or a key here.
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { if (soundOn) wakeWalkSound(); }, { once: true, passive: true });
}
function becomeReady() {
  ready = true;
  readyMs = Math.round(performance.now());
  setProgress(1);
  if (wantIn || restore) openPoster();
}


// Keep Tab inside an open modal (the gate, Le Peletier), as js/versions.js does for its dialogs.
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
// boxes: the dialog, plus the frame when its Menu is a way out of it. Other dialogs opened on top keep their own focus.
function holdFocus(boxes, isOpen) {
  const inside = (el) => boxes.some((b) => b.contains(el));
  const stops = () => boxes.flatMap((b) => [...b.querySelectorAll(FOCUSABLE)]).filter((el) => !el.closest('[hidden], [inert]') && el.getClientRects().length
    && (el.type !== 'radio' || el.checked || (!document.querySelector(`input[name="${el.name}"]:checked`) && document.querySelector(`input[name="${el.name}"]`) === el)));
  addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !isOpen() || !inside(document.activeElement)) return;
    const f = stops(); if (!f.length) return;
    const at = document.activeElement, i = f.indexOf(at);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
    else if (i >= 0) { e.preventDefault(); f[i + (e.shiftKey ? -1 : 1)].focus(); }   // keeps the frame and the dialog in one ring
  }, true);
  document.addEventListener('focusin', (e) => {
    if (!isOpen() || inside(e.target) || e.target.closest('[role="dialog"]:not(#gate):not(#peletier)')) return;
    const f = stops(); if (f.length) f[0].focus();
  });
}
holdFocus([gate], () => !gateDone);
function enter() {
  if (!gateDone) return;
  if (entered) { progTarget = ANCHORS.find((a) => a > progTarget + 1e-3) ?? 1; return; }   // walk on to the next station
  entered = true;
  document.body.classList.add('in-forest');
  overlay.classList.add('gone');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.inert = true;   // the hidden poster button must not take focus
  canvas.focus({ preventScroll: true });
}
function leave() {
  entered = false;
  document.body.classList.remove('in-forest');
  overlay.classList.remove('gone');
  overlay.removeAttribute('aria-hidden');
  overlay.inert = false;
  enterBtn.focus();
}
enterBtn.addEventListener('click', () => enter());
// The Salle Le Peletier replaces the contents page. Its stage opens onto the world: Act I lands in the first
// village scene, Act II in the forest. The foyer and the archive live inside it.
let guide = null;   // js/guide.js: the act cards and the orientation, set up in init()
const pel = initPeletier({
  isLight: () => light, isReduced: () => reduced,
  onVisit: (k) => PG.visit(k), onBook: (el) => openReader(el),
  onRoom: (k) => {
    if (k === 'act1') { if (guide) guide.arrive(); goTo(0); prog = 0; }
    else { goTo(EDGE); prog = EDGE; }
  },
});
holdFocus([document.querySelector('.shell'), $('peletier')], () => pel.covering && !document.querySelector('[role="dialog"]:not(#gate):not(#peletier):not([hidden])'));
PG.init(ANCHORS);
document.querySelector('.pel-book').addEventListener('click', (e) => openReader(e.currentTarget));
initStories(document.getElementById('gs-list'), document.getElementById('bs-list'), document.getElementById('ps-list'), document.getElementById('hy-list'));
initFoyer(document.querySelector('#pel-foyer .vs-list'), (from) => openReader(from, 0));
function goTo(p) { if (!gateDone) return; if (!entered) enter(); progTarget = p; }

// ---------- The frame: wordmark, sound toggle, menu ----------
const menu = $('menu'), menuBtn = $('menu-open');
const shellAudio = (() => {
  try { return window.parent && window.parent !== window && window.parent.WVShellAudio ? window.parent.WVShellAudio : null; }
  catch (e) { return null; }
})();
let soundOn = false, menuFrom = null;
if (shellAudio) soundOn = !shellAudio.getMuted();
else { try { soundOn = localStorage.getItem('wv-sound') === 'on'; } catch (e) { /* storage unavailable */ } }
// The speaker and the volume line, as on every page (js/sound-ui.js), in place of the old Sound button.
const sndCtl = soundControl({
  on: soundOn,
  onToggle: () => setSound(!soundOn),
  onVolume: (v) => {
    if (shellAudio) shellAudio.setSiteVolume(v);
    if (typeof Sound !== 'undefined') Sound.volume(v);
    if (v > 0 && !soundOn) setSound(true);
  },
});
$('snd').replaceWith(sndCtl.el);
let soundLoading = false;
function wakeWalkSound() {
  const grPlaying = shellAudio && shellAudio.player && shellAudio.player.isPlaying();
  const Snd = getSound();
  if (Snd) {
    Snd.volume(shellAudio ? shellAudio.getSiteVolume() : readVolume());
    Snd.mute(!soundOn || grPlaying);
    if (soundOn && !grPlaying) Snd.init();
    return;
  }
  if (!soundOn || grPlaying || soundLoading) return;
  soundLoading = true;
  loadSound().then(({ Sound: S }) => {
    soundLoading = false;
    if (!S) return;
    const grNow = shellAudio && shellAudio.player && shellAudio.player.isPlaying();
    S.volume(shellAudio ? shellAudio.getSiteVolume() : readVolume());
    S.mute(!soundOn || grNow);
    if (soundOn && !grNow && gateDone) S.init();
  }, () => { soundLoading = false; });
}
if (typeof Sound !== 'undefined') {
  Sound.volume(readVolume());
  if (!soundOn || (shellAudio && shellAudio.player && shellAudio.player.isPlaying())) Sound.mute(true);
}
function showSound() { sndCtl.show(soundOn); }
// Turning sound on is a user gesture: a visitor who entered without sound gets the audio context on this click.
function setSound(on) {
  soundOn = on;
  if (on && shellAudio && shellAudio.player && shellAudio.player.isPlaying()) shellAudio.player.pause();
  if (shellAudio) shellAudio.setMuted(!on);
  else { try { localStorage.setItem('wv-sound', on ? 'on' : 'off'); } catch (e) { /* storage unavailable */ } }
  if (on) wakeWalkSound();
  else { const Snd = getSound(); if (Snd) Snd.mute(true); }
  showSound();
}
if (shellAudio && shellAudio.player && shellAudio.player.subscribe) {
  const unsubPlayer = shellAudio.player.subscribe((st) => {
    const Snd = getSound();
    if (st.playing) { if (Snd) Snd.mute(true); }
    else if (soundOn && !shellAudio.getMuted()) { if (gateDone) wakeWalkSound(); }
  });
  addEventListener('pagehide', unsubPlayer, { once: true });
}
addEventListener('wv-audio-master', (e) => {
  const d = e.detail || {};
  const Snd = getSound();
  if (typeof d.vol === 'number' && Snd) Snd.volume(d.vol);
  if (typeof d.muted === 'boolean') {
    soundOn = !d.muted;
    const grPlaying = shellAudio && shellAudio.player && shellAudio.player.isPlaying();
    if (!d.muted && !grPlaying && gateDone) wakeWalkSound();
    else if (Snd) Snd.mute(true);
    showSound();
  }
});
showSound();
addEventListener('keydown', (e) => {
  if (e.code !== 'KeyM' || !gateDone || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (e.target.closest && e.target.closest('input, textarea, select')) return;
  setSound(!soundOn);
});
const menuOpen = () => !menu.hidden;
function openMenu() {
  menuFrom = document.activeElement;
  markMenu(menu);
  menu.hidden = false; menuBtn.setAttribute('aria-expanded', 'true');
  menu.querySelector('.mn-title').focus({ preventScroll: true });
}
function closeMenu(back = true) {
  menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false');
  if (back && menuFrom && menuFrom.isConnected) menuFrom.focus({ preventScroll: true });
}
function home() {   // the start: the contents page, the plan of the Salle Le Peletier
  location.href = 'index.html';
}
function walkTo(p) {
  if (!gateDone) return;
  if (pel.covering) pel.close();
  enter(); prog = progTarget = p;
}
const ROUTES = {
  hall: () => { if (gateDone) pel.open('hall'); }, versions: () => { location.href = 'versions.html'; },
  auditorium: () => { location.href = 'auditorium.html'; },
  ...Object.fromEntries(['pit', 'backstage', 'rue'].map((k) => [k, () => { if (gateDone) pel.open(k); }])),
  act1: () => walkTo(0), programme: () => PG.open(menuBtn), yours: () => PG.open(menuBtn, 'yours'), start: home,
  station: (b) => { const p = PG.anchorOf(+b.dataset.i); if (p != null) walkTo(p); },   // the programme's way to a station not seen yet
  walk: () => walkTo(progTarget), archive: () => { if (gateDone) pel.open('archive'); },
  // Lifar's book by its own link: the Archive, with the book already open.
  lifar: () => { if (!gateDone) return; pel.open('archive'); const b = document.querySelector('.pel-book'); if (b) setTimeout(() => openReader(b), 1300); },   // after the entry fades (css .gate.gone, 1.2 s)
  // One essay of the Archive by its own link (walk.html#essay-smith): the Archive, with that essay open.
  essay: () => { if (!gateDone) return; const id = location.hash.slice(7); pel.open('archive'); setTimeout(() => { const b = document.querySelector(`#pel-archive [data-st="${CSS.escape(id)}"]`); if (b) b.click(); }, 1300); },
  act2: () => { const fromAct1 = entered && !pel.covering && prog < EDGE - 0.02; walkTo(EDGE); if (fromAct1 && guide) guide.act(1); },
  guide: () => { if (!gateDone || !guide) return; if (!entered || pel.covering) walkTo(progTarget); guide.want(); },
};
// D3: the menu is reachable from every page (the frame sits above the paper pages); a route closes what is open on top.
function closeOverlays() {
  document.querySelectorAll('.lc, .vs, .pg, .rd, .lightbox, .gl-card').forEach((el) => { if (!el.hidden) el.hidden = true; });
}
setReaderNav((k) => { closeOverlays(); (ROUTES[k] || ROUTES.hall)(); });
// Room links from the index and the search: walk.html#pit, #act2, #yours … (only the routes a link can name)
function hashRoute() { const k = decodeURIComponent(location.hash.slice(1)); if (/^essay-[\w-]+$/.test(k)) return 'essay'; if (/^backstage\/[\w-]+$/.test(k)) return 'backstage'; return k !== 'station' && k !== 'essay' && Object.hasOwn(ROUTES, k) ? k : null; }
addEventListener('hashchange', () => { const k = hashRoute(); if (k && gateDone) { closeOverlays(); ROUTES[k](); } });
menuBtn.addEventListener('click', openMenu);
// Journey pass: route buttons on the paper pages (the programme's way back to the theatre).
document.addEventListener('click', (e) => { const b = e.target.closest('.pg [data-go]'); if (b && ROUTES[b.dataset.go]) { closeOverlays(); ROUTES[b.dataset.go](b); } });
menuHistory(menu, openMenu, () => closeMenu());
menu.addEventListener('click', (e) => {
  if (e.target.closest('.mn-close')) { closeMenu(); return; }
  const b = e.target.closest('[data-go]');
  if (b) { closeMenu(false); closeOverlays(); ROUTES[b.dataset.go](); return; }
  const a = e.target.closest('a.mn-a[href^="walk.html#"]');
  if (a) {
    const h = a.getAttribute('href').slice('walk.html#'.length);
    const k = /^essay-[\w-]+$/.test(h) ? 'essay' : Object.hasOwn(ROUTES, h) ? h : null;
    if (k) { e.preventDefault(); closeMenu(false); closeOverlays(); history.replaceState(null, '', '#' + h); ROUTES[k](); }
  }
});
menu.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.preventDefault(); closeMenu(); }
  else if (e.key === 'Tab') {
    const f = [...menu.querySelectorAll('button, a[href]')].filter((x) => x.offsetParent);
    const first = f[0], lastEl = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || !menu.contains(document.activeElement))) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
  }
  if (e.code !== 'KeyM') e.stopPropagation();   // the walk does not move under the menu
});
document.querySelector('.shell-mark').addEventListener('click', (e) => { e.preventDefault(); home(); });
// The one controls line, in the walk and in the menu.
// The digits jump to the four Act II stations.
// Says plainly what moves the walk.
const HINT = coarse ? 'Drag up to walk in · sideways to look around' : 'Scroll or ↓ ↑ to walk · drag or ← → to look around · M for sound';
document.querySelectorAll('[data-hint]').forEach((el) => { el.textContent = HINT; });
// After the Act I card and the orientation, the stage stays clear for a few seconds before the first question slip,
// so the visitor sees the cottage, the road and the castle first.
let quietUntil = 0;
D.init({ isBlocked: () => pel.covering || PG.isOpen() || menuOpen() || !!(guide && guide.busy) || performance.now() < quietUntil, openCard: () => PG.open(menuBtn) });
const walkline = document.querySelector('.walkline span');
function setAct(act) {
  if (act === curAct) return;
  curAct = act;
  document.body.classList.toggle('act-ii', act === 'act2');
  document.querySelectorAll('[data-nav="act1"], [data-nav="act2"]').forEach((b) => {
    if (b.dataset.nav === act) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
}

// ---------- WebGL: the acts (js/acts.js) ----------
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
function fallback() {
  $('nogl').hidden = false;
  enterBtn.hidden = true;
  document.body.classList.add('no-gl');
  becomeReady();
}
if (!gl) fallback();
else init().catch((err) => { console.error(err); fallback(); });

// Yield to the browser between loading steps (rAF while visible, a task when hidden).
function nextFrame() { return new Promise((r) => { requestAnimationFrame(() => r()); setTimeout(r, 34); }); }


const NB = ' ';
// Short words keep to the next one, and the last two words stay together.
const nb = (s) => s.replace(/(?<=^|\s)(a|an|the|of|on|to|in|at|by|is|as|up|and|her|his|for|who|she|he)\s/gi, `$1${NB}`).replace(/\s(\S+)$/, `${NB}$1`);
// One line per scene, what happens and what can be tapped. The titles are TITLES in programme.js.
// The libretto scene by scene, from js/more.js; the glowing points now sit on the stage pictures.
const LINES = [
  coarse ? 'The first scene of Gautier’s 1841 libretto. Tap a glowing point for its story, then swipe up for the next scene.'
    : 'The first scene of Gautier’s 1841 libretto. Click a glowing point for its story, then scroll down for the next scene.',
  RAW_LINES[1],
  'Giselle plucks a daisy to find out whether Loys loves her, and the test turns out well.',
  'Berthe, Giselle’s mother, worries about her delicate daughter.',
  'Bathilde, Albrecht’s fiancée, arrives from the hunt with her father, the Prince of Courland.',
  RAW_LINES[5],
  'Giselle loses her mind, seizes the sword and dances until she dies.',
  'Night in a moonlit forest beside a pond. Giselle’s grave carries a cross of white marble.',
  RAW_LINES[8], RAW_LINES[9],
  'At dawn Giselle sinks back into her grave. Bathilde and her court arrive.',
].map(nb);
// The graphics choice, with what each costs.
const GFX_NOTE = `Both download about${NB}1${NB}MB to${NB}begin.`;   // each mode's own line sits in its label (index.html, .seg-sub)
   // measured with the cache off: 973 KB to scene 1, Full and Light alike
const IDS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'b1', 'b2', 'b3', 'b4'];
const perf = { acc: 0, frames: 0, fps: 0, dts: [], since: 0 };

async function init() {
  setProgress(0.1); await nextFrame();
  const tierOf = () => {
    const t = { ...TIERS[light ? 0 : (coarse ? 1 : 2)] };
    if (safariUA && !light) { t.dpr = Math.min(t.dpr, 1.5); t.fd = 3; t.steps = Math.min(t.steps, 9); }   // Safari: same points, a lighter fill
    return t;
  };
  // The painting the act is made of, credited in a small line above the scene bar, with how the scene is made.
  const POINTS = 'Drawn in\u00a0points by\u00a0code, with depth estimated from the\u00a0print.';
  const credit = document.createElement('p');
  credit.className = 'act-credit';
  // Styled in css/main.css (13 px on an ink plate for contrast over the bright paintings).
  document.getElementById('scenes').append(credit);   // inside the scene bar, so it shows only in the acts
  const acts = createActs(gl, { tier: tierOf(), onStep: (i) => setProgress(0.3 + i * 0.3), onCredit: (t) => { credit.textContent = `${t} ${POINTS}`; } });
  onLight = () => acts.retier(tierOf());   // at the gate, and from the menu
  setProgress(0.8); await nextFrame();
  $('graphics-note').textContent = GFX_NOTE;
  // The menu switch between Full and Light, any time.
  const gfxBtn = document.createElement('button');
  gfxBtn.id = 'mn-gfx'; gfxBtn.className = 'mn-toggle'; gfxBtn.type = 'button'; gfxBtn.textContent = 'Light graphics';
  const showGfx = () => gfxBtn.setAttribute('aria-pressed', String(light));
  motionBtn.after(gfxBtn); showGfx();
  gfxBtn.addEventListener('click', () => {
    light = !light; document.documentElement.classList.toggle('gfx-light', light); showGfx(); onLight(); perf.since = time + 3;
    try { localStorage.setItem('wv-graphics', light ? 'light' : 'full'); } catch (e) { /* storage unavailable */ }
  });
  // Your Giselle: a small chip during the walk, once there is an answer; it opens the programme.
  const chip = document.createElement('button');
  chip.type = 'button'; chip.className = 'yg-chip'; chip.hidden = true;
  document.body.append(chip);
  // Always there during the walk, so the answers a question card keeps have a place you can see (comment 53).
  let chipN = D.answerCount();
  const showChip = () => {
    chip.hidden = true;
  };
  chip.addEventListener('click', () => PG.open(chip, 'yours'));
  addEventListener('wv:dialogue', showChip); showChip();
  // Phone: a question slip folds to its kicker line after a few seconds untouched, so the glowing points show; a tap
  // on the kicker opens it again. Only questions fold (they carry answer buttons), never a revealed fact.
  const PHONE = matchMedia('(max-width: 560px), (max-height: 520px)');
  const foldLater = (dq) => {
    let timer = 0, touched = false;
    dq.addEventListener('pointerdown', () => { touched = true; clearTimeout(timer); });
    dq.addEventListener('focusin', (e) => { if (e.target.closest('.dq-opt, .dq-acts')) { touched = true; clearTimeout(timer); } });
    new MutationObserver(() => {
      clearTimeout(timer);
      if (!PHONE.matches || dq.hidden || !dq.classList.contains('on') || dq.classList.contains('dock') || !dq.querySelector('.dq-opt')) { touched = false; return; }
      if (touched) return;
      timer = setTimeout(() => { if (!dq.hidden && !dq.classList.contains('dock') && !touched) { const b = dq.querySelector('.dq-fold'); if (b) b.click(); } }, 4500);
    }).observe(dq, { attributes: true, attributeFilter: ['class', 'hidden'] });
  };
  if ($('dq')) foldLater($('dq'));
  else { const mo = new MutationObserver(() => { const dq = $('dq'); if (dq) { mo.disconnect(); foldLater(dq); } }); mo.observe(document.body, { childList: true }); }
  // The glowing points on the paintings (js/spots.js), the scene's print among them.
  const printOf = (i) => {
    const it = (ARCHIVE[IDS[i]] || []).find((x) => x.src), uv = SCENES[i].print;
    return it && uv ? { uv, caption: it.caption, toggle: () => { open = !open; return open; } } : null;
  };
  let lensShift = 0;
  const spots = initSpots({ acts, layers: LAYERS, nb, esc: (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), print: printOf, onOpen: () => {} });

  // ---------- The scene bar: Previous, where you are, what happens here, Next ----------
  const bar = $('scenes'), prevB = bar.querySelector('.sc-prev'), nextB = bar.querySelector('.sc-next');
  const posEl = bar.querySelector('.sc-pos'), titleEl = bar.querySelector('.sc-title'), lineEl = bar.querySelector('.sc-line');
  let shown = -1, open = false, floor = innerHeight;
  const map = initMap({ bar, titles: TITLES, onJump: (i) => jump(i) });
  const labels = initLabels({ acts });
  guide = initGuide({ coarse, chip, mapEl: bar.querySelector('.sc-map'), onDone: () => { quietUntil = performance.now() + 8000; canvas.focus({ preventScroll: true }); } });
  addEventListener('resize', () => { floor = bar.querySelector('.sc-map').getBoundingClientRect().top; });
  const sOf = (p) => {
    for (let i = 0; i < ANCHORS.length - 1; i++) if (p <= ANCHORS[i + 1]) return i + clamp((p - ANCHORS[i]) / (ANCHORS[i + 1] - ANCHORS[i]), 0, 1);
    return ANCHORS.length - 1;
  };
  const progAt = (x) => { const i = clamp(Math.floor(x), 0, ANCHORS.length - 2); return lerp(ANCHORS[i], ANCHORS[i + 1], clamp(x - i, 0, 1)); };
  const idxOf = (p) => Math.round(clamp(sOf(p), 0, ANCHORS.length - 1));
  function renderBar(i) {
    const a1 = i < 7;
    posEl.textContent = a1 ? `Act${NB}I · ${i + 1} of${NB}7` : `Act${NB}II · ${i - 6} of${NB}4`;
    titleEl.textContent = TITLES[i];
    lineEl.textContent = LINES[i];
    prevB.disabled = i === 0;
    // Journey pass: the last scene's Next leads on to the visitor's programme, so the walk never ends on a dead button.
    const last = i === ANCHORS.length - 1;
    nextB.disabled = false; nextB.dataset.end = last ? '1' : '';
    nextB.innerHTML = `${last ? 'Your Giselle' : 'Next'} <span aria-hidden="true">→</span>`;
    spots.render(i, SCENES[i].act);
    renderMore(i);
    map.set(i); labels.render(i); floor = bar.querySelector('.sc-map').getBoundingClientRect().top;
  }
  // ---------- "More about this scene": an optional panel above the bar, closed by default ----------
  const smOpen = $('sm-open'), sm = $('sm-panel'), smBody = sm.querySelector('.sm-body');
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function renderMore(i) {
    const d = SCENE_MORE[i]; if (!d) return;
    smBody.innerHTML = d.p.map((x) => `<p>${esc(nb(x))}</p>`).join('') + `<p class="sm-pt"><a href="theatre.html#scene-${i + 1}">${esc(nb(MUI.theatre))}${NB}→</a></p><h3>${MUI.sources}</h3><ul>${srcList(d.s).map((w) => `<li><a href="${esc(w.u)}" target="_blank" rel="noopener">${esc(nb(w.t))}${NB}↗</a></li>`).join('')}</ul>`;
    sm.scrollTop = 0;
  }
  function setMore(on) {
    sm.hidden = !on; smOpen.setAttribute('aria-expanded', String(on));
    document.body.classList.toggle('sm-on', on);   // the credit and the count step aside while the notes are open
    if (on) { sm.focus({ preventScroll: true }); } else smOpen.focus({ preventScroll: true });
  }
  smOpen.addEventListener('click', () => setMore(sm.hidden));
  $('sm-x').addEventListener('click', () => setMore(false));
  sm.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setMore(false); } else if (e.key !== 'Tab') e.stopPropagation(); });
  bar.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sm.hidden) { e.stopPropagation(); setMore(false); } });
  let fadeGoal = null, fadeA = 1;
  function step(d) {   // the bar, the keys, the wheel and the swipe all come here
    if (!entered || pel.covering) return;
    if (guide.onStep(d)) return;   // a card is up: the step closes it (an act card) or waits (the orientation)
    jump(clamp(idxOf(progTarget) + d, 0, ANCHORS.length - 1));
  }
  // Scene i from wherever the walk stands. Between the acts there is no flight: Act I ends, the Act II card comes up
  // over a fade to black, and the forest is there when it lifts. Back into the village is a short fade.
  function jump(i) {
    if (!entered || pel.covering || guide.busy) return;
    const from = fadeGoal ?? idxOf(progTarget);
    if (from <= 6 && i >= 7) { fadeGoal = i; guide.act(1); return; }
    if (from >= 7 && i <= 6) { fadeGoal = i; return; }
    if (reduced) { fadeGoal = i; return; }   // calm: a short fade instead of the flight
    progTarget = ANCHORS[i];
  }
  bar.addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (b && !b.disabled) { if (b.dataset.end === '1') PG.open(b); else step(+b.dataset.step); } });

  // ---------- Input: scroll and swipe step through the scenes, a drag looks around ----------
  // Walking: the wheel, Up/Down (W/S) and a vertical drag on a phone move the visitor along the path; the mouse,
  // Left/Right (A/D) and a sideways drag turn the head.
  // One continuous path: every input moves the visitor along it, a scene is a place on it (ANCHORS). Reduced motion
  // steps from scene to scene instead. Resting near a scene settles on it (see the frame), nothing jumps.
  let walkAcc = 0;
  function walkBy(m) {
    if (!m || guide.busy) return;
    lastWalkIn = performance.now();
    if (reduced) { walkAcc += m; if (Math.abs(walkAcc) > 1.5) { step(Math.sign(walkAcc)); walkAcc = 0; } return; }
    progTarget = progAt(clamp(sOf(progTarget) + m / 10, 0, ANCHORS.length - 1));
  }
  addEventListener('wheel', (e) => {
    if (e.target.closest && e.target.closest('.sm')) return;   // the note panel scrolls on its own
    if (pel.covering || !entered || menuOpen() || PG.isOpen()) return;
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    walkBy(e.deltaY * k * 0.012);
  }, { passive: true });
  let downX = 0, downY = 0;
  canvas.addEventListener('pointerdown', (e) => {
    touches.add(e.pointerId);
    if (ptr.down) return;
    ptr.down = true; ptr.id = e.pointerId; ptr.lx = downX = e.clientX; ptr.ly = downY = e.clientY; ptr.type = e.pointerType;
    canvas.setPointerCapture(e.pointerId);
  });
  const release = (e) => {
    touches.delete(e.pointerId);
    if (e.pointerId !== ptr.id || !ptr.down) return;
    ptr.down = false;
    const dx = e.clientX - downX, dy = e.clientY - downY;
    if (Math.hypot(dx, dy) < 8) { open = false; spots.close(false); return; }   // a tap on the scene closes the print and the card

  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  addEventListener('pointermove', (e) => {
    ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = 1 - e.clientY / innerHeight * 2; ptr.moved = time;
    ptr.over = e.target === canvas;
    if (!ptr.down || e.pointerId !== ptr.id) return;
    const dx = e.clientX - ptr.lx, dy = e.clientY - ptr.ly;
    ptr.lx = e.clientX; ptr.ly = e.clientY;
    look.dragYaw = clamp(look.dragYaw - dx * 0.004, -1.2, 1.2);
    if (ptr.type === 'touch' && Math.abs(dy) > Math.abs(dx)) walkBy(-dy * 0.03);   // drag up: walk in
    if (ptr.type !== 'touch') look.dragPitch = clamp(look.dragPitch + dy * 0.002, -0.2, 0.2);
  });
  addEventListener('mouseout', (e) => { if (!e.relatedTarget) ptr.over = false; });   // the pointer left the window
  addEventListener('keydown', (e) => {
    if (pel.covering || menuOpen() || PG.isOpen()) return;   // the theatre and the panels have their own keys
    if (e.code === 'KeyH') { hud.hidden = !hud.hidden; return; }
    if (e.code === 'KeyT') { acts.stepDown(); return; }
    if (!entered) return;
    if (e.code === 'Escape') { leave(); return; }
    const d = /^Digit([1-4])$/.exec(e.code);
    if (d) { jump(7 + (+d[1] - 1)); return; }
    // Down walks forward, as the wheel does; W and S keep the game-pad sense.
    if (e.code === 'PageDown') { e.preventDefault(); if (!e.repeat) step(1); }
    else if (e.code === 'PageUp') { e.preventDefault(); if (!e.repeat) step(-1); }
    else if (['ArrowDown', 'KeyW', 'ArrowUp', 'KeyS'].includes(e.code)) {   // a tap walks a quarter scene; holding keeps walking
      e.preventDefault(); if (!e.repeat) walkBy(e.code === 'ArrowDown' || e.code === 'KeyW' ? 2.5 : -2.5); keys.add(e.code);
    }
    else if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) { e.preventDefault(); keys.add(e.code); }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  // ---------- Frame ----------
  let s = sOf(prog), sv = 0, lastProg = prog, yaw = 0, pitch = 0, raf = 0, warmed = false;
  // Steady frames or fewer points: a slow second (after the first two in a scene) drops a step. Never upward,
  // never a reallocation, so the step itself cannot hitch.
  function adapt(dt) {
    perf.acc += dt; perf.frames++;
    if (perf.acc < 1) return;
    const avg = perf.acc / perf.frames;
    perf.fps = Math.round(1 / avg); perf.acc = 0; perf.frames = 0;
    if (avg > 1 / 50 && time - perf.since > 2 && !document.hidden) { if (acts.stepDown()) perf.since = time; }
    if (!hud.hidden) hud.textContent = `${perf.fps} fps · ${acts.tier} · ${acts.size.join('×')} · ready ${readyMs} ms`;
  }
  // Each room of the hall has its own sound (comment 67h); the corridors between them are 'theatre'.
  const ROOM_SOUND = { rue: 'street', auditorium: 'hall', pit: 'pit', foyer: 'foyer', backstage: 'backstage', archive: 'archive' };
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (typeof Sound !== 'undefined') {   // the mix follows the place: theatre, then the village and the forest
      const sc = pel.covering ? (pel.phase === 'plan' ? 'plan' : (ROOM_SOUND[pel.room] || 'theatre')) : (prog < EDGE ? 'act1' : 'act2');
      if (sc !== soundScene) { soundScene = sc; Sound.setScene(sc); }
      Sound.setProgress(prog);
      const cue = pel.covering ? -1 : idxOf(prog);   // the plot scene under the camera picks the scene cue
      if (cue !== soundCue) { soundCue = cue; Sound.setSceneCue(cue); }
    }
    D.frame(prog, ANCHORS, entered && !pel.covering, Math.abs(progTarget - prog) < 0.004);
    walkline.style.transform = `scaleX(${prog.toFixed(4)})`;
    if (pel.covering) {   // the theatre covers the world: it rests
      perf.since = time + 1;
      // Once, as soon as the first two prints are built: one hidden frame of the walk, so the GPU prepares every
      // program the walk uses here, under the theatre, and the first frame after Begin does not stall.
      if (!warmed && acts.loaded) { warmed = true; acts.draw({ s: 0, prog: 0, t: 4, calm: true, yaw: 0, pitch: 0, arrive: [0, 0], moving: false, fade: 1 }); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
      return;
    }
    time += dt;
    if (!reduced) mtime += dt;   // Light keeps its drifting particles; reduced motion stops them
    // Reduced motion: fade out, move, fade in.
    if (fadeGoal !== null) { fadeA = Math.max(0, fadeA - dt / 0.2); if (fadeA === 0) { prog = progTarget = ANCHORS[fadeGoal]; fadeGoal = null; } }
    else fadeA = Math.min(1, fadeA + dt / 0.2);
    // The glide: a critically damped spring in scene units; the flight into the forest takes longer.
    if (prog !== lastProg) { s = sOf(prog); sv = 0; }
    const ti = sOf(progTarget), k = (Math.min(ti, s) < 6.9 && Math.max(ti, s) > 6.1) ? 2.1 : 4.2;
    for (let n = 0; n < 4; n++) { const h = dt / 4; sv += ((ti - s) * k * k - 2 * k * sv) * h; s += sv * h; }
    if (Math.abs(ti - s) < 2e-4 && Math.abs(sv) < 2e-3) { s = ti; sv = 0; }
    prog = lastProg = progAt(s);
    const moving = Math.abs(ti - s) > 0.004;
    walkBy(((keys.has('ArrowDown') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('KeyS') ? 1 : 0)) * dt * 3.2);
    // Resting close to a scene, the walk settles on it, so its glowing points and its text come up.
    if (!keys.size && !ptr.down && performance.now() - lastWalkIn > 700) {
      const st0 = sOf(progTarget), near = Math.round(st0);
      if (Math.abs(st0 - near) < 0.22 && Math.abs(st0 - near) > 1e-4) progTarget = ANCHORS[near];
    }
    walk = 0;
    look.keyYaw = clamp(look.keyYaw + ((keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0) - (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0)) * dt * 1.4, -1.2, 1.2);
    // The head turns only on a drag (mouse button held) or the arrow keys: a pointer that just moves stays free
    // to catch the glowing points.
    const yawT = clamp(look.dragYaw + look.keyYaw, -1.25, 1.25), pitchT = -look.dragPitch;
    const e = 1 - Math.exp(-dt * (calm() ? 12 : 4));
    yaw += (yawT - yaw) * e; pitch += (pitchT - pitch) * e;
    setAct(prog < EDGE - 0.02 ? 'act1' : 'act2');
    // Side panels (the question slip on the left, a layer card on the right) shift the lens on a wide screen, so the
    // scene's subject stays centred in the free part of the screen.
    const avoid = [], wide = innerWidth >= 900;
    let lw = 0, rw = 0;
    const dq = $('dq');
    if (dq && !dq.hidden && dq.classList.contains('on')) { const r = dq.getBoundingClientRect(); if (r.height > 60) { avoid.push(r); if (wide) lw = r.right; } }
    if (spots.open) { const r = spots.el.getBoundingClientRect(); avoid.push(r); if (wide) rw = innerWidth - r.left; }
    const shiftGoal = -(lw - rw) / innerWidth;
    lensShift = reduced ? shiftGoal : lensShift + (shiftGoal - lensShift) * (1 - Math.exp(-dt * 3));
    acts.draw({ s, prog, t: mtime, calm: reduced, yaw, pitch, walk, arrive: [dust.arrive, dust.mist], moving, fade: fadeA, shift: lensShift });
    // The scene under the camera: the bar, the glowing points, the print.
    const i = idxOf(prog), here = !moving && Math.abs(ANCHORS[i] - prog) < 0.004;
    if (i !== shown) { shown = i; open = false; renderBar(i); }
    spots.frame(here && entered, avoid);
    labels.frame(here && entered && !guide.busy, avoid, floor);
    if (entered && !pel.covering) guide.tick(here, i, time, reduced, dust.arrive < 0.15);
    chip.classList.toggle('on', entered);
    A.frameWalk({ prog, active: entered, still: moving, night: true, show: entered && open && here });
    if (entered) PG.walk(prog);
    adapt(dt);
  }
  // Context loss: stop drawing; on restore, reload where the visitor stood.
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); });
  canvas.addEventListener('webglcontextrestored', () => {
    try { sessionStorage.setItem('wv-state', JSON.stringify({ p: progTarget, e: entered })); } catch (err) { /* ignore */ }
    location.reload();
  });
  // The hooks for the curtain-to-dust landing (js/peletier.js settle): t 0 = just arrived .. 1 = settled.
  window.__world = Object.assign(window.__world || {}, {
    dustSettle: (t) => { dust.arrive = 1 - clamp(+t || 0, 0, 1); },
    mistSettle: (t) => { dust.mist = 1 - clamp(+t || 0, 0, 1); },
  });
  window.__wv = { perf, get tier() { return acts.tier; }, get size() { return acts.size; }, get readyMs() { return readyMs; }, get prog() { return prog; }, get scene() { return idxOf(prog); }, go: (p) => { progTarget = p; }, jump: (p) => { prog = progTarget = p; }, step, get light() { return light; }, get count() { return acts.count; } };

  A.initWalk({ list: ANCHORS, go: goTo, anchors: [] });
  renderBar(idxOf(prog)); shown = idxOf(prog);

  // Warm-up: draw once while the gate still covers the canvas.
  if (light) onLight();
  acts.draw({ s, prog, t: 4, calm: true, yaw: 0, pitch: 0, arrive: [0, 0], moving: false, fade: 1 });
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  becomeReady();
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

/*! Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837 (La Comédie de la mort, 1838). Public domain. */
