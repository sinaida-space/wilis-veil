// What each version changes from 1841, as far as the sources this guide holds record it (comment 91). There is no
// score: a missing line means the sources are silent, never that the element was kept. Changes sit at the moments of
// the 1841 story (js/spine.js), then the music and the language of the dance. A change of place is recorded once, at
// the story moment where it shows. Every line restates a sentence of the version's own text in js/versions.js and
// cites that version's source; a line flagged `restored` brings back material of 1841 rather than replacing it.
import { VERSIONS } from './versions.js';
import { BEATS, TURNS } from './spine.js';

const src = (id, k) => [VERSIONS.find((v) => v.id === id).sources[k]];
export const OTHER = [
  { key: 'music', name: 'Music' },
  { key: 'dance', name: 'Dance' },
];

const LINES = {
  fokine: { music: { text: 'Heavily cut, as Doug Fullington notes in Macaulay’s Q&A from the 1910 piano scores at Harvard.', src: src('fokine', 1) } },
  dawson: { dance: { text: 'Dawson’s neoclassical vocabulary.', src: src('dawson', 0) } },
  eifman: { music: { text: 'Tchaikovsky, Schnittke and Bizet.', src: src('eifman', 0) } },
  khan: {
    music: { text: 'A new score by Vincenzo Lamagna, who (per English National Ballet) kept four chords of Adam’s mad scene.', src: src('khan', 1) },
    dance: { text: 'Ballet merged with kathak, the classical dance of north India.', src: src('khan', 0) },
  },
  masilo: {
    music: { text: 'A score by Philip Miller, with a mix of voices.', src: src('masilo', 0) },
    dance: { text: 'Contemporary and African dance, mostly Tswana.', src: src('masilo', 0) },
  },
  inger: { music: { text: 'A new score by Grégoire Hetzel, the Opéra credits.', src: src('inger', 0) } },
};

// Every change of a version on record, in the order of the elements: { name, text, src, restored }.
export function changesOf(id) {
  const out = [];
  BEATS.forEach((b) => TURNS.filter((t) => t.v === id && t.beat === b.key).forEach((t) => out.push({ name: b.title, text: t.text, src: t.src, restored: !!t.restored })));
  OTHER.forEach((o) => { const l = (LINES[id] || {})[o.key]; if (l) out.push({ name: o.name, ...l }); });
  return out;
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
