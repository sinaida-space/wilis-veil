// How far each version moves from 1841 (comment 91): nine elements, the six scenes of the 1841 story (js/spine.js)
// plus the setting, the music and the language of the dance. An element counts as changed only where a source this
// guide holds says so; where the sources are silent it counts as kept. Every line here restates a sentence of the
// version's own text in js/versions.js and cites that version's source. DRAFT copy.
import { VERSIONS } from './versions.js';
import { BEATS, TURNS } from './spine.js';

const src = (id, k) => [VERSIONS.find((v) => v.id === id).sources[k]];
export const OTHER = [
  { key: 'setting', name: 'Setting' },
  { key: 'music', name: 'Music' },
  { key: 'dance', name: 'Dance' },
];
export const TOTAL = BEATS.length + OTHER.length;

const LINES = {
  dth: { setting: { text: 'South Louisiana before the Civil War.', src: src('dth', 1) } },
  dawson: { dance: { text: 'Dawson’s neoclassical vocabulary.', src: src('dawson', 0) } },
  eifman: {
    setting: { text: 'The life of the ballerina Olga Spessivtseva, through the revolution and emigration.', src: src('eifman', 0) },
    music: { text: 'Tchaikovsky, Schnittke and Bizet.', src: src('eifman', 0) },
  },
  khan: {
    setting: { text: 'A divided world of migrant Outcasts by a huge wall, and the Landlords.', src: src('khan', 0) },
    music: { text: 'A new score by Vincenzo Lamagna, keeping four chords of Adam’s mad scene.', src: src('khan', 1) },
    dance: { text: 'Ballet merged with kathak, the classical dance of north India.', src: src('khan', 0) },
  },
  masilo: {
    setting: { text: 'Rural South Africa.', src: src('masilo', 0) },
    music: { text: 'A score by Philip Miller, with a mix of voices.', src: src('masilo', 0) },
    dance: { text: 'Contemporary and African dance, mostly Tswana.', src: src('masilo', 0) },
  },
};

// Every change of a version, in the order of the elements: { name, text, src }.
export function changesOf(id) {
  const out = [];
  BEATS.forEach((b) => TURNS.filter((t) => t.v === id && t.beat === b.key).forEach((t) => out.push({ name: b.title, text: t.text, src: t.src })));
  OTHER.forEach((o) => { const l = (LINES[id] || {})[o.key]; if (l) out.push({ name: o.name, ...l }); });
  return out;
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
