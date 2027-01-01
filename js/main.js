// Wili's Veil: the theatre, then the village (Act I) and the forest (Act II) as plot scenes in points of light.
import { nextOf } from './route.js';
import { menuHistory, markMenu } from './menu-history.js';
import './dither.js';
import { initPeletier } from './peletier.js';
import * as PG from './programme.js';
import { openReader, hideReader, setReaderNav } from './reader.js';
import * as D from './dialogue.js';
import { clamp, lerp } from './math.js';
import { TITLES } from './programme.js';
import { ARCHIVE } from './archive.js';
import { soundControl, readVolume } from './sound-ui.js';
import { getSound, loadSound } from './sound-load.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene'), overlay = $('overlay'), enterBtn = $('enter'), hud = $('hud');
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
  pel.invalidate();
}
motionQuery.addEventListener('change', applyMotion);
motionBtn.addEventListener('click', () => {
  motionPref = reduced ? 'full' : 'reduce';
  try { localStorage.setItem('wv-motion', motionPref); } catch (e) { /* storage unavailable */ }
  applyMotion();
});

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
let entered = false, time = 0, mtime = 0;
let prog = 0, progTarget = 0, curAct = '', soundScene = '', soundCue = -2;
const calm = () => reduced || light;   // reduced motion or the Light version: non-essential motion stops
let lastWalkIn = 0;
const look = { dragYaw: 0, dragPitch: 0, keyYaw: 0 };
const ptr = { down: false };
const keys = new Set();
let light = document.documentElement.classList.contains('gfx-light');

// Restore position after a context-loss reload.
let restore = null;
try {
  restore = JSON.parse(sessionStorage.getItem('wv-state') || 'null');
  sessionStorage.removeItem('wv-state');
  if (restore) progTarget = prog = restore.p;
} catch (e) { /* storage unavailable */ }

let onLight;
const gfxBtn = document.createElement('button');
gfxBtn.id = 'mn-gfx'; gfxBtn.className = 'mn-toggle'; gfxBtn.type = 'button'; gfxBtn.textContent = 'Light graphics';
motionBtn.after(gfxBtn);
gfxBtn.setAttribute('aria-pressed', String(light));
gfxBtn.addEventListener('click', () => window.WV_SYS.setTier(light ? 'full' : 'light'));
addEventListener('wv:tier-change', ({ detail }) => {
  const next = detail.tier === 'light';
  if (next === light) return;
  light = next;
  gfxBtn.setAttribute('aria-pressed', String(light));
  pel.refreshTier();
  onLight?.();
});
// Safari audio policy: wake sound on the first user gesture when enabled.
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { if (soundOn) wakeWalkSound(); }, { once: true, passive: true });

function enter() {
  if (entered) { progTarget = ANCHORS.find((a) => a > progTarget + 1e-3) ?? 1; return; }   // walk on to the next station
  entered = true;
  canvas.removeAttribute('aria-hidden');
  document.body.classList.add('in-forest', 'night', 'walking');
  overlay.classList.add('gone');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.inert = true;   // the hidden poster button must not take focus
  canvas.focus({ preventScroll: true });
}
function leave() {
  entered = false;
  canvas.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('in-forest', 'walking');
  overlay.classList.remove('gone');
  overlay.removeAttribute('aria-hidden');
  overlay.inert = false;
  enterBtn.focus();
}
enterBtn.addEventListener('click', () => enter());
// The Salle Le Peletier replaces the contents page. Its stage opens onto the world: Act I lands in the first
// village scene, Act II in the forest. The foyer and the archive live inside it.
let guide = null;   // js/guide.js: the act cards and the orientation, set up in initStage()
function roomAddress(room) {
  const hash = '#' + room;
  if (location.hash === hash) return;
  const state = history.state;
  if (room === 'hall') {
    // Unwind only steps created by this visit. A direct room link has no hall behind it.
    const steps = state?.wv === 'bs' ? state.d : state?.archiveBook ? 1 : 0;
    if (state?.walkRoom) { history.go(-steps - 1); return; }
    if (steps) {
      addEventListener('popstate', () => roomAddress('hall'), { once: true });
      history.go(-steps);
      return;
    }
    history.replaceState(null, '', hash);
  } else {
    history.pushState({ walkRoom: true }, '', hash);
  }
  dispatchEvent(new Event('wv-address'));
}
let stories;
function loadStories() {
  return stories ??= import('./more.js').then(m => {
    m.initStories($('gs-list'), $('bs-list'), $('ps-list'), $('hy-list'));
  });
}
const foyer = document.querySelector('#pel-foyer .vs-list');
const pel = initPeletier({
  isLight: () => light, isReduced: () => reduced,
  onNavigate: roomAddress,
  onVisit(k) {
    PG.visit(k);
    setRoomSound(k);
    if (k === 'archive' || k === 'foyer') loadStories();
    if (k === 'rue' || k === 'pit') enhanceStageRoom(k);
    if (k === 'hall') {
      requestAnimationFrame(() => {
        dispatchEvent(new Event('resize'));
        requestAnimationFrame(checkHallTagCollisions);
      });
    }
    if (k === 'foyer' && !foyer.childElementCount) {
      import('./versions.js').then(m => m.initFoyer(foyer, from => openReader(from, 0)));
    }
  },
  onBook: (el) => openReader(el),
});
applyMotion();
PG.init();
document.querySelector('.pel-book').addEventListener('click', (e) => openReader(e.currentTarget));

// Ensure every room and overlay of the walk can reach the shared site footer.
const footTpl = $('wv-foot-tpl');
const footDialog = $('wv-foot-dialog');
let footFrom = null;
const mountFooter = (host) => {
  if (!footTpl || !host || host.querySelector(':scope > .wv-foot')) return;
  host.appendChild(footTpl.content.cloneNode(true));
};
const openFootDialog = (from) => {
  if (!footDialog) return;
  const body = footDialog.querySelector('.wv-foot-dlg-body');
  if (body && !body.querySelector('.wv-foot')) mountFooter(body);
  footFrom = from || document.activeElement;
  if (!footDialog.open) footDialog.showModal();
};
if (footDialog) {
  footDialog.querySelector('.wv-foot-dlg-close')?.addEventListener('click', () => footDialog.close());
  footDialog.addEventListener('click', (e) => { if (e.target === footDialog) footDialog.close(); });
  footDialog.addEventListener('close', () => { if (footFrom && footFrom.isConnected) footFrom.focus({ preventScroll: true }); });
}
document.querySelector('.pel-foot-btn')?.addEventListener('click', (e) => openFootDialog(e.currentTarget));
const syncRoomFooters = () => {
  document.querySelectorAll('#peletier .pel-room').forEach(mountFooter);
  const storiesSheet = document.querySelector('#stories .vs-sheet');
  if (storiesSheet) mountFooter(storiesSheet);
  const readerSheet = document.querySelector('#reader .lc-sheet');
  if (readerSheet) mountFooter(readerSheet);
  const ltpHead = document.querySelector('#peletier .ltp-head');
  if (ltpHead && !ltpHead.querySelector('.ltp-foot-btn')) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ltp-foot-btn';
    b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-controls', 'wv-foot-dialog');
    b.textContent = 'Site map';
    b.addEventListener('click', () => openFootDialog(b));
    ltpHead.insertBefore(b, ltpHead.querySelector('.ltp-count') || null);
  }
  syncRoomSlotsAndFolds();
};

// Keep one empty, hidden .room-next slot per designated room/reader as the last thing before closing controls.
function ensureRoomNext(roomKey, parent, beforeEl) {
  if (!parent) return;
  let slot = document.querySelector(`.room-next[data-room="${roomKey}"]`);
  if (!slot) {
    slot = document.createElement('div');
    slot.className = 'room-next';
    slot.dataset.room = roomKey;
    slot.hidden = true;
  }
  if (slot.parentElement !== parent || slot.nextElementSibling !== (beforeEl || null)) {
    parent.insertBefore(slot, beforeEl || null);
  }
}

// Open any closed ancestor <details> when a link or fragment targets an id inside it.
function openAncestors(el) {
  for (let p = el?.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
}
function revealFragment() {
  if (location.hash.length <= 1) return;
  const id = decodeURIComponent(location.hash.slice(1));
  const el = document.getElementById(id);
  if (!el) return;
  openAncestors(el);
  requestAnimationFrame(() => el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }));
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = decodeURIComponent(a.getAttribute('href').slice(1));
  const el = id && document.getElementById(id);
  if (el) openAncestors(el);
});
addEventListener('hashchange', revealFragment);

// Vertical Stage flow and native <details class="more-in"> folding for Rue Le Peletier and Orchestra pit.
let roomDataPromise = null;
function loadRoomData() {
  return roomDataPromise ??= Promise.all([
    import('./sections.js').then((m) => m.SECTIONS || []),
    import('./media.js').then((m) => m.MEDIA || m.default || {}).catch(() => ({})),
  ]);
}
const STAGE_FOLDS = {
  rue: [
    { re: /Fran[cç]ois Debret/i, id: 'rue-debret' },
    { re: /After the\s+ashes/i, id: 'rue-ashes' },
  ],
  pit: [
    { re: /The\s+1841 sources/i, id: 'pit-sources' },
  ],
};
const stageRoomObserved = new WeakSet();
async function enhanceStageRoom(key) {
  const panel = $(`pel-${key}`);
  if (!panel) return;
  const box = panel.querySelector('.pel-sp');
  if (!box) return;
  if (!stageRoomObserved.has(box)) {
    stageRoomObserved.add(box);
    new MutationObserver(() => {
      if (!panel.hidden && !box.querySelector('.wv-room-flow')) enhanceStageRoom(key);
    }).observe(box, { childList: true });
  }
  if (box.querySelector('.wv-room-flow')) return;
  const [sections, media] = await loadRoomData();
  const data = sections.find((s) => s.id === (key === 'rue' ? 'street' : key));
  if (!data || box.querySelector('.wv-room-flow')) return;
  const mediaList = Array.isArray(media[key]) ? media[key] : [];
  const folds = STAGE_FOLDS[key] || [];
  const flow = document.createElement('div');
  flow.className = 'wv-room-flow';
  data.spreads.forEach((sp, i) => {
    const fold = folds.find((f) => sp.h && f.re.test(sp.h));
    const m = mediaList.find((x) => x && x.src && ((sp.id != null && x.factId === sp.id) || x.index === i));
    const bodyHost = document.createElement('div');
    if (m) {
      const fig = document.createElement('figure');
      const im = new Image();
      im.loading = 'lazy'; im.decoding = 'async'; im.alt = m.alt || ''; im.src = m.src;
      const cap = document.createElement('figcaption');
      cap.textContent = [m.caption, m.credit].filter(Boolean).join('. ');
      fig.append(im, cap);
      bodyHost.appendChild(fig);
    }
    const paras = Array.isArray(sp.body) ? sp.body : String(sp.body || '').split(/\n\s*\n/);
    for (const para of paras) {
      if (!para.trim()) continue;
      const p = document.createElement('p');
      p.textContent = para.trim();
      bodyHost.appendChild(p);
    }
    if (sp.sources && sp.sources.length) {
      const ul = document.createElement('ul');
      ul.className = 'pel-srcs';
      for (const so of sp.sources) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = so.u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = `${so.t} ↗`;
        li.appendChild(a);
        ul.appendChild(li);
      }
      bodyHost.appendChild(ul);
    }
    if (fold) {
      const det = document.createElement('details');
      det.className = 'more-in';
      det.id = fold.id;
      const sum = document.createElement('summary');
      sum.textContent = sp.h;
      bodyHost.className = 'more-in-body';
      det.append(sum, bodyHost);
      flow.appendChild(det);
    } else {
      const sec = document.createElement('section');
      sec.className = 'wv-sec';
      sec.id = `pel-${key}-${i}`;
      if (sp.h) {
        const h = document.createElement('h4');
        h.textContent = sp.h;
        sec.appendChild(h);
      }
      while (bodyHost.firstChild) sec.appendChild(bodyHost.firstChild);
      flow.appendChild(sec);
    }
  });
  box.replaceChildren(flow);
  revealFragment();
}

// Backstage (.ltp): fold "Light from gas" and "The cost of the flame", replace bare arrow glyphs with words,
// and keep native vertical wheel scrolling untrapped inside the timeline.
const BACKSTAGE_FOLDS = [
  { re: /^Light from\s+gas$/i, id: 'backstage-gas' },
  { re: /^The\s+cost of\s+the\s+flame$/i, id: 'backstage-flame' },
];
function foldBackstageCol(col) {
  if (!col) return;
  for (const h of [...col.querySelectorAll(':scope > h5.ltp-h')]) {
    const match = BACKSTAGE_FOLDS.find((f) => f.re.test(h.textContent.trim()));
    if (!match) continue;
    const det = document.createElement('details');
    det.className = 'more-in';
    det.id = match.id;
    const sum = document.createElement('summary');
    sum.textContent = h.textContent.trim();
    const body = document.createElement('div');
    body.className = 'more-in-body';
    const items = [];
    for (let sib = h.nextElementSibling; sib && sib.classList.contains('ltp-line'); sib = sib.nextElementSibling) {
      items.push(sib);
    }
    h.replaceWith(det);
    items.forEach((p) => body.appendChild(p));
    det.append(sum, body);
  }
}
function cleanLtpArrows(ltp) {
  const prev = ltp.querySelector('.ltp-prev');
  if (prev && prev.textContent.trim() === '←') prev.textContent = 'Previous';
  const next = ltp.querySelector('.ltp-next');
  if (next && next.textContent.trim() === '→') next.textContent = 'Next';
}
const wiredLtp = new WeakSet();
const wiredStories = new WeakSet();

// Prevent light.js from hijacking native vertical wheel scrolling inside Backstage.
$('peletier')?.addEventListener('wheel', (e) => {
  if (e.target.closest('.ltp')) e.stopPropagation();
}, { capture: true, passive: true });

// Hide projected hall labels when any two collide or overlap the hall text/room column, leaving the text list alone.
function checkHallTagCollisions() {
  const root = $('peletier');
  if (!root || root.dataset.phase !== 'hall') return;
  if (matchMedia('(pointer: coarse)').matches) { root.classList.add('tags-off'); return; }
  root.classList.remove('tags-off');
  const tags = [...root.querySelectorAll('.pel-tags .pel-tag.on')];
  if (!tags.length) return;
  const rects = tags.map((el) => el.getBoundingClientRect());
  const block = root.querySelector('.pel-act')?.getBoundingClientRect();
  let collide = false;
  for (let i = 0; i < rects.length && !collide; i++) {
    const a = rects[i];
    if (block && block.width && a.left < block.right + 8 && a.right > block.left - 8 && a.top < block.bottom + 8 && a.bottom > block.top - 8) {
      collide = true;
      break;
    }
    for (let j = i + 1; j < rects.length; j++) {
      const b = rects[j];
      if (a.left < b.right + 6 && a.right > b.left - 6 && a.top < b.bottom + 6 && a.bottom > b.top - 6) {
        collide = true;
        break;
      }
    }
  }
  root.classList.toggle('tags-off', collide);
}
addEventListener('resize', () => requestAnimationFrame(checkHallTagCollisions));
$('pel-canvas')?.addEventListener('pointerup', () => requestAnimationFrame(checkHallTagCollisions));

function syncRoomSlotsAndFolds() {
  const ruePanel = $('pel-rue');
  if (ruePanel) {
    ensureRoomNext('rue', ruePanel, ruePanel.querySelector('.pel-back'));
    if (!ruePanel.hidden) enhanceStageRoom('rue');
  }
  const pitPanel = $('pel-pit');
  if (pitPanel && !pitPanel.hidden) enhanceStageRoom('pit');

  const ltp = document.querySelector('#peletier .ltp');
  const bsPanel = $('pel-backstage');
  if (ltp) {
    ensureRoomNext('backstage', ltp, ltp.querySelector('.ltp-ruler'));
    if (!wiredLtp.has(ltp)) {
      wiredLtp.add(ltp);
      const col = ltp.querySelector('.ltp-col');
      const count = ltp.querySelector('.ltp-count');
      if (col) {
        foldBackstageCol(col);
        new MutationObserver(() => foldBackstageCol(col)).observe(col, { childList: true });
      }
      if (count) {
        cleanLtpArrows(ltp);
        new MutationObserver(() => cleanLtpArrows(ltp)).observe(count, { childList: true, characterData: true, subtree: true });
      }
    }
  } else if (bsPanel) {
    ensureRoomNext('backstage', bsPanel, bsPanel.querySelector('.pel-back'));
  }

  const readerSheet = document.querySelector('#reader .lc-sheet');
  if (readerSheet) {
    ensureRoomNext('lifar', readerSheet, readerSheet.querySelector(':scope > .wv-foot'));
  }

  const storiesSheet = document.querySelector('#stories .vs-sheet');
  if (storiesSheet) {
    ensureRoomNext('essay-smith', storiesSheet, storiesSheet.querySelector(':scope > .wv-foot'));
    const closeBtn = storiesSheet.querySelector('.vs-close');
    if (closeBtn && !wiredStories.has(closeBtn)) {
      wiredStories.add(closeBtn);
      const stripArrow = () => {
        if (closeBtn.textContent.startsWith('← ')) closeBtn.textContent = closeBtn.textContent.slice(2);
      };
      stripArrow();
      new MutationObserver(stripArrow).observe(closeBtn, { childList: true, characterData: true, subtree: true });
    }
  }
}

syncRoomFooters();
const footObserver = new MutationObserver(syncRoomFooters);
footObserver.observe($('peletier'), { childList: true, attributes: true, attributeFilter: ['data-phase'] });
footObserver.observe(document.body, { childList: true });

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
// Switch ambience on arrival or when sound is enabled, even if the hall is idle.
const ROOM_SOUND = { rue: 'street', auditorium: 'hall', pit: 'pit', foyer: 'foyer', backstage: 'backstage', archive: 'archive' };
function setRoomSound(k) {
  const S = getSound();
  if (!S || !pel.covering) return;
  soundScene = ROOM_SOUND[k] || 'theatre';
  S.setScene(soundScene);
  soundCue = -1;
  S.setSceneCue(soundCue);
}
let soundLoading = false;
function wakeWalkSound() {
  const grPlaying = shellAudio && shellAudio.player && shellAudio.player.isPlaying();
  const Snd = getSound();
  if (Snd) {
    setRoomSound(pel.room);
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
    setRoomSound(pel.room);
    S.volume(shellAudio ? shellAudio.getSiteVolume() : readVolume());
    S.mute(!soundOn || grNow);
    if (soundOn && !grNow) S.init();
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
    else if (soundOn && !shellAudio.getMuted()) { wakeWalkSound(); }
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
    if (!d.muted && !grPlaying) wakeWalkSound();
    else if (Snd) Snd.mute(true);
    showSound();
  }
});
showSound();
addEventListener('keydown', (e) => {
  if (e.code !== 'KeyM' || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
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
// Only a Programme station needs the walk. Keep the room in view until it is ready.
let stage, request = 0;
async function walkTo(p) {
  const id = ++request;
  stage ??= initStage().catch(() => null);
  const start = await stage;
  if (id !== request) return;
  if (!start) {
    const index = ANCHORS.findLastIndex(a => a <= p);
    location.href = 'theatre.html#scene-' + (index + 1);
    return;
  }
  if (pel.covering) pel.close();
  enter(); prog = progTarget = p;
  start();
}
const ROUTES = {
  hall: () => { pel.open('hall'); }, versions: () => { location.href = 'versions.html'; },
  auditorium: () => { location.href = 'auditorium.html'; },
  ...Object.fromEntries(['pit', 'backstage', 'rue', 'foyer'].map((k) => [k, () => { pel.open(k); }])),
  act1: () => walkTo(0), programme: () => { PG.open(menuBtn); import('./scene-engine.js').catch(() => {}); }, yours: () => PG.open(menuBtn, 'yours'), start: home,
  station: (b) => { const p = ANCHORS[+b.dataset.i]; if (p != null) walkTo(p); },   // the programme's way to a station not seen yet
  walk: () => walkTo(progTarget), archive: () => { pel.open('archive'); },
  // Lifar's book by its own link: the Archive, with the book already open.
  lifar: () => { pel.open('archive'); openReader(document.querySelector('.pel-book')); },
  // One essay of the Archive by its own link (walk.html#essay-smith): the Archive, with that essay open.
  essay: async () => {
    const hash = location.hash;
    const id = decodeURIComponent(location.hash.slice(7));
    if (pel.room !== 'archive') pel.open('archive');
    await loadStories();
    if (location.hash !== hash || pel.room !== 'archive') return;
    document.querySelector(`#pel-archive [data-st="${CSS.escape(id)}"]`)?.click();
  },
  act2: async () => { const fromAct1 = entered && !pel.covering && prog < EDGE - 0.02; await walkTo(EDGE); if (fromAct1 && guide) guide.act(1); },
  guide: async () => { if (!entered || pel.covering) await walkTo(progTarget); guide?.want(); },
};
// D3: the menu is reachable from every page (the frame sits above the paper pages); a route closes what is open on top.
function closeOverlays() {
  if (footDialog && footDialog.open) footDialog.close();
  hideReader();
  document.querySelectorAll('.vs, .pg, .lightbox, .gl-card').forEach((el) => { if (!el.hidden) el.hidden = true; });
}
setReaderNav((k) => {
  closeOverlays();
  if (k === 'hall') roomAddress('hall');
  (ROUTES[k] || ROUTES.hall)();
});
// Room links from the index and the search: walk.html#pit, #act2, #yours … (only the routes a link can name)
function hashRoute() { const k = decodeURIComponent(location.hash.slice(1)); if (/^essay-[\w-]+$/.test(k)) return 'essay'; if (/^backstage\/[\w-]+$/.test(k)) return 'backstage'; return k !== 'station' && k !== 'essay' && Object.hasOwn(ROUTES, k) ? k : null; }
addEventListener('hashchange', () => {
  request++;
  const k = hashRoute();
  if (!k) return;
  closeOverlays();
  // Keep the initiating button focused after a sheet closes. Backstage handles its own moments.
  if (pel.covering && (k === pel.room || (k === 'hall' && pel.phase === 'hall'))) return;
  ROUTES[k]();
});
menuBtn.addEventListener('click', openMenu);
// Journey pass: route buttons on the paper pages (the programme's way back to the theatre), and walk links inside footers.
document.addEventListener('click', (e) => {
  const b = e.target.closest('.pg [data-go]');
  if (b && ROUTES[b.dataset.go]) { closeOverlays(); ROUTES[b.dataset.go](b); return; }
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('.wv-foot a[href^="walk.html#"]');
  if (!a) return;
  const h = a.getAttribute('href').slice('walk.html#'.length);
  const k = /^essay-[\w-]+$/.test(h) ? 'essay' : Object.hasOwn(ROUTES, h) ? h : null;
  if (!k) return;
  e.preventDefault();
  closeOverlays();
  history.replaceState(null, '', '#' + h);
  dispatchEvent(new Event('wv-address'));
  ROUTES[k]();
});
menuHistory(menu, openMenu, () => closeMenu());
menu.addEventListener('click', (e) => {
  if (e.target.closest('.mn-close')) { closeMenu(); return; }
  const b = e.target.closest('[data-go]');
  if (b) { closeMenu(false); closeOverlays(); ROUTES[b.dataset.go](); return; }
  const a = e.target.closest('a.mn-a[href^="walk.html#"]');
  if (a) {
    const h = a.getAttribute('href').slice('walk.html#'.length);
    const k = /^essay-[\w-]+$/.test(h) ? 'essay' : Object.hasOwn(ROUTES, h) ? h : null;
    if (k) { e.preventDefault(); closeMenu(false); closeOverlays(); history.replaceState(null, '', '#' + h); dispatchEvent(new Event('wv-address')); ROUTES[k](); }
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
// Give the skip link its usual focus behaviour while keeping the room address shareable.
document.querySelector('.skip[href="#peletier"]')?.addEventListener('click', (e) => {
  e.preventDefault();
  ($('peletier').hidden ? canvas : $('peletier')).focus({ preventScroll: true });
});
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

const NB = ' ';
// Short words keep to the next one, and the last two words stay together.
const nb = (s) => s.replace(/(?<=^|\s)(a|an|the|of|on|to|in|at|by|is|as|up|and|her|his|for|who|she|he)\s/gi, `$1${NB}`).replace(/\s(\S+)$/, `${NB}$1`);
const IDS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'b1', 'b2', 'b3', 'b4'];
const perf = { acc: 0, frames: 0, fps: 0, since: 0 };

async function initStage() {
  const { createSceneEngine } = await import('./scene-engine.js');
  const engine = createSceneEngine(canvas);
  if (!engine) return null;
  const [{ createActs, TIERS, SCENES }, { initGuide, initLabels, initMap }, { initSpots }, { LAYERS }, A, more] = await Promise.all([
    import('./acts.js'), import('./guide.js'), import('./spots.js'), import('./layers.js'), import('./album.js'), import('./more.js'),
  ]);
  const { LINES: rawLines, SCENE_MORE, UI: MUI, srcList } = more;
  const LINES = rawLines.map(nb);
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
  const acts = createActs(engine, { tier: tierOf(), onCredit: (t) => { credit.textContent = `${t} ${POINTS}`; } });
  onLight = () => { acts.retier(tierOf()); perf.since = time + 3; };
  const chip = document.createElement('button');
  chip.type = 'button'; chip.className = 'yg-chip'; chip.hidden = true;
  document.body.append(chip);
  chip.addEventListener('click', () => PG.open(chip, 'yours'));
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
    if (ptr.down) return;
    ptr.down = true; ptr.id = e.pointerId; ptr.lx = downX = e.clientX; ptr.ly = downY = e.clientY; ptr.type = e.pointerType;
    canvas.setPointerCapture(e.pointerId);
  });
  const release = (e) => {
    if (e.pointerId !== ptr.id || !ptr.down) return;
    ptr.down = false;
    const dx = e.clientX - downX, dy = e.clientY - downY;
    if (Math.hypot(dx, dy) < 8) { open = false; spots.close(false); return; }   // a tap on the scene closes the print and the card

  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  addEventListener('pointermove', (e) => {
    if (!ptr.down || e.pointerId !== ptr.id) return;
    const dx = e.clientX - ptr.lx, dy = e.clientY - ptr.ly;
    ptr.lx = e.clientX; ptr.ly = e.clientY;
    look.dragYaw = clamp(look.dragYaw - dx * 0.004, -1.2, 1.2);
    if (ptr.type === 'touch' && Math.abs(dy) > Math.abs(dx)) walkBy(-dy * 0.03);   // drag up: walk in
    if (ptr.type !== 'touch') look.dragPitch = clamp(look.dragPitch + dy * 0.002, -0.2, 0.2);
  });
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
  let s = sOf(prog), sv = 0, lastProg = prog, lineProg, yaw = 0, pitch = 0;
  // Steady frames or fewer points: a slow second (after the first two in a scene) drops a step. Never upward,
  // never a reallocation, so the step itself cannot hitch.
  function adapt(dt) {
    perf.acc += dt; perf.frames++;
    if (perf.acc < 1) return;
    const avg = perf.acc / perf.frames;
    perf.fps = Math.round(1 / avg); perf.acc = 0; perf.frames = 0;
    if (avg > 1 / 50 && time - perf.since > 2 && !document.hidden) { if (acts.stepDown()) perf.since = time; }
    if (!hud.hidden) hud.textContent = `${perf.fps} fps · ${acts.tier} · ${acts.size.join('×')}`;
  }
  function frame(_now, dt) {
    if (pel.covering) {
      D.frame(prog, ANCHORS, false, false);
      return;
    }
    if (typeof Sound !== 'undefined') {   // the mix follows the place: theatre, then the village and the forest
      const sc = prog < EDGE ? 'act1' : 'act2';
      if (sc !== soundScene) { soundScene = sc; Sound.setScene(sc); }
      Sound.setProgress(prog);
      const cue = idxOf(prog);   // the plot scene under the camera picks the scene cue
      if (cue !== soundCue) { soundCue = cue; Sound.setSceneCue(cue); }
    }
    D.frame(prog, ANCHORS, entered, Math.abs(progTarget - prog) < 0.004);
    if (lineProg !== prog) {
      lineProg = prog;
      walkline.style.transform = `scaleX(${prog.toFixed(4)})`;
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
    acts.draw({ s, prog, t: mtime, calm: reduced, yaw, pitch, moving, fade: fadeA, shift: lensShift });
    // The scene under the camera: the bar, the glowing points, the print.
    const i = idxOf(prog), atStation = Math.abs(ANCHORS[i] - prog) < 0.004, here = !moving && atStation;
    if (i !== shown) { shown = i; open = false; renderBar(i); }
    spots.frame(here && entered, avoid);
    labels.frame(here && entered && !guide.busy, avoid, floor);
    if (entered) guide.tick(here, i, time, reduced);
    chip.classList.toggle('on', entered);
    A.frameWalk(prog, entered && open && here);
    if (entered && atStation) PG.stampStation(i);
    if (!reduced || !hud.hidden) adapt(dt);
    return true;
  }
  // Context loss: stop drawing; on restore, reload where the visitor stood.
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => {
    try { sessionStorage.setItem('wv-state', JSON.stringify({ p: progTarget, e: entered })); } catch (err) { /* ignore */ }
    location.reload();
  });

  A.initWalk(ANCHORS);
  renderBar(idxOf(prog)); shown = idxOf(prog);

  return engine.loop(frame);
}

// The enclosing site already handled entry. Room links never wait for the station renderer.
const route = hashRoute();
// The walk itself is theatre.html; this page opens only for a room of the hall (walk.html#pit and the like).
if (!location.hash) location.replace('theatre.html');
else if (location.hash === '#versions') location.replace('versions.html');   // the old Foyer room is closed: the Versions page took its place
// The acts live in theatre.html now: an old link to the walk's acts, its guide or its programme lands there.
else if (/^#(act1|act2|walk|guide|programme)$/.test(location.hash)) location.replace(location.hash === '#act2' ? 'theatre.html#scene-8' : 'theatre.html#scene-1');
else if (restore?.e) walkTo(progTarget);
else if (route) {
  if (route === 'yours') pel.open('hall');
  ROUTES[route]();
} else if (location.hash) {
  const fragRoom = location.hash.match(/^#(rue|pit|foyer|archive|backstage|hall)-/)?.[1];
  pel.open(fragRoom || 'hall');
  requestAnimationFrame(revealFragment);
}

/*! Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837 (La Comédie de la mort, 1838). Public domain. */

// The walk's part of the evening's route (js/route.js): each room and reader ends with one onward link.
const ROOM_AT = { hall: 'hall', backstage: 'backstage', rue: 'rue', archive: 'archive', lifar: 'lifar', 'essay-smith': 'essay-smith' };
function fillRooms() {
  for (const slot of document.querySelectorAll('.room-next[data-room]:empty')) {
    const next = nextOf('walk.html#' + ROOM_AT[slot.dataset.room]);
    if (!next) continue;
    const nav = document.createElement('nav'), a = document.createElement('a');
    nav.setAttribute('aria-label', 'Continue');
    a.href = next.href; a.textContent = 'Next: ' + next.name.replace(/ (\S+)$/, '\u00a0$1');
    nav.append(a); slot.append(nav); slot.hidden = false;
  }
}
new MutationObserver(fillRooms).observe(document.body, { childList: true, subtree: true });
fillRooms();
