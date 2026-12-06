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
