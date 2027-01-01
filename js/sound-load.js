// Lazy loader for js/sound.js (113 KB) and js/sound-lab.js (75 KB), plus the static Gramophone track metadata
// so the shell player, Gramophone and Orchestra pit render without downloading the synthesis engine until needed.

export const GRAMOPHONE_TRACKS = [
  { k: 'vendanges', title: 'Les Vendanges', sub: 'No. 1, Act I', act: 'act1' },
  { k: 'giselle', title: 'Giselle’s entrance', sub: 'Act I', act: 'act1' },
  { k: 'love', title: 'Love theme', sub: 'Scène d’amour, Act I', act: 'act1' },
  { k: 'marche', title: 'Marche des vignerons, opening', sub: 'No. 7, Act I', act: 'act1' },
  { k: 'valse', title: 'Valse', sub: 'Act I', act: 'act1' },
  { k: 'chasse', title: 'The hunt', sub: 'La Chasse, Act I', act: 'act1' },
  { k: 'berthe', title: 'Berthe’s entrance', sub: 'Act I', act: 'act1' },
  { k: 'wiliTale', title: 'Berthe’s tale: “Tu seras changée en Wili”', sub: 'Act I', act: 'act1' },
  { k: 'reveal', title: 'The reveal', sub: 'No. 8 Final, Act I', act: 'act1' },
  { k: 'halte', title: 'La Halte des chasseurs, the call', sub: 'No. 9, Act II', act: 'act2' },
  { k: 'wilis', title: 'Myrtha / the Wilis', sub: 'Act II', act: 'act2' },
  { k: 'wdance', title: 'The Wilis’ dance', sub: 'No. 10, Act II', act: 'act2' },
  { k: 'albert', title: 'Albrecht alone at the grave', sub: 'Act II', act: 'act2' },
  { k: 'adagio', title: 'Grand pas de deux, the Andante', sub: 'No. 15, Act II', act: 'act2' },
  { k: 'finale', title: 'Giselle sinks back', sub: 'the end of Act II', act: 'act2' },
];

export const getSound = () => (typeof Sound !== 'undefined' ? Sound : null);
export const getLab = () => (typeof Lab !== 'undefined' ? Lab : null);

function audioHost() {
  try {
    if (window.parent && window.parent !== window && window.parent.location.origin === location.origin) {
      return window.parent;
    }
  } catch (e) { /* cross-origin parent */ }
  return window;
}

// Where a page's sound goes: its own output, which the index closes when the page leaves (js/nav-g.js).
export function pageOut(ctx) {
  const host = audioHost();
  return host !== window && host.__wvPageOut ? host.__wvPageOut(ctx, window) : ctx.destination;
}

export function getAudioContext() {
  const host = audioHost();
  const ctx = host.__wvAudioCtx;
  return ctx && ctx.state !== 'closed' ? ctx : null;
}

// Create and resume one shared AudioContext synchronously inside a user click, before any lazy script loads.
export function unlockAudio() {
  const host = audioHost();
  let ctx = host.__wvAudioCtx;
  if (ctx && ctx.state === 'closed') ctx = host.__wvAudioCtx = null;
  if (!ctx) {
    const AC = host.AudioContext || host.webkitAudioContext || window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC({ latencyHint: 'playback' });
    } catch (e) {
      try { ctx = new AC(); } catch (e2) { return null; }
    }
    host.__wvAudioCtx = ctx;
  }
  try {
    if (ctx.state !== 'running') {   // suspended, or interrupted by a call on an iPhone
      const p = ctx.resume();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
    if (!ctx.__wvUnlocked) {
      ctx.__wvUnlocked = true;
      const b = ctx.createBuffer(1, 1, ctx.sampleRate);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(0);
    }
  } catch (e) { /* resume unavailable */ }
  return ctx;
}

// An iPhone on silent plays nothing from a page until the page says that sound is its purpose. Said only when the
// visitor turns the sound on by hand, never by the quiet start, so a silenced phone stays silent until asked.
export function soundChosen() {
  try { const s = audioHost().navigator.audioSession; if (s) s.type = 'playback'; } catch (e) { /* not on this browser */ }
  return unlockAudio();
}

let soundP = null;
let labP = null;

function inject(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

export function loadSound({ lab = false } = {}) {
  if (!soundP) {
    soundP = getSound()
      ? Promise.resolve()
      : inject('js/sound.js').catch((e) => { soundP = null; throw e; });
  }
  if (!lab) return soundP.then(() => ({ Sound: getSound(), Lab: getLab() }));
  if (!labP) {
    labP = soundP
      .then(() => (getLab() ? undefined : inject('js/sound-lab.js')))
      .catch((e) => { labP = null; throw e; });
  }
  return labP.then(() => ({ Sound: getSound(), Lab: getLab() }));
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
