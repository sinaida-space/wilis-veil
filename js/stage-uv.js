// Where the layer notes (js/layers.js) sit on the two stage pictures of the acts (js/acts.js): Act I, the 1841
// premiere set as a vignette in Les Beautés de l'Opéra (1845); Act II, the vignette "At the cross in the forest" in the same book (1845).
// { [layerId]: { uv: [u, t], act } }: u from the left, t from the top (0..1); act as in layers.js (1 = Act I,
// 2 = Act II); at: { [scene]: uv } for a scene that walks in its own print or looks another way across one (Berthe at her cottage,
// the hunt and the harvest on the 1845 Beautés de l’Opéra vignettes). js/spots.js prefers these over layers.js.
export const STAGE_UV = {
  // Act I: the village of 1841
  'why-they-dance': { uv: [0.4, 0.62], act: 2 },   // the path where the Wilis gather
  'moon-phase': { uv: [0.38, 0.14], act: 2 },   // the pale gap of sky through the trees
  'how-wilis-flew': { uv: [0.46, 0.58], act: 2, at: { 8: [0.52, 0.62] } },   // the clearing where the Wilis rise; Fleury print: the hem of Myrtha’s skirt
  'wili-hops': { uv: [0.5, 0.64], act: 2, at: { 8: [0.6, 0.77] } },   // the path where the Wilis dance; the glade print: the Wilis in the grass
  'wili-wings': { uv: [0.46, 0.6], act: 2, at: { 8: [0.83, 0.6] } },   // the clearing; Fleury print: Myrtha’s wings
  'valley-thuringia': { uv: [0.44, 0.36], act: 1 },      // the hills on the backdrop
  'castle-prince': { uv: [0.6, 0.3], act: 1, at: { 4: [0.47, 0.47] } },        // the castle hill, below the castle orb
  'gas-ciceri': { uv: [0.68, 0.3], act: 1 },             // Cicéri's painted backdrop, the hillside
  'cottage-sides': { uv: [0.14, 0.78], act: 1 },         // the cottage door
  'speaking-music': { uv: [0.6, 0.74], act: 1 },         // Giselle and Loys at centre stage
  'daisy-test': { uv: [0.62, 0.84], act: 1 },            // Giselle and Loys, closer
  'berthe-warning': { uv: [0.13, 0.6], act: 1 },         // the cottage window
  'prince-knew-berthe': { uv: [0.47, 0.5], act: 1, at: { 4: [0.9, 0.68] } },     // the road up to the castle
  'potter-father': { uv: [0.19, 0.45], act: 1, at: { 4: [0.8, 0.42] } },         // the cottage gable
  'harvest-crown': { uv: [0.48, 0.84], act: 1, at: { 5: [0.5, 0.34] } },         // the centre of the stage floor
  'creole-father': { uv: [0.8, 0.89], act: 1, at: { 4: [0.2, 0.86], 5: [0.2, 0.84] } },          // the bench by the hut
  'bathilde-jewels': { uv: [0.62, 0.58], act: 1 },           // the hunting party
  'sword-mad-scene': { uv: [0.62, 0.72], act: 1 },
  'curse-mime': { uv: [0.4, 0.64], act: 1 },                // the crowd at Giselle's left       // Giselle at centre stage
  'reading-mime': { uv: [0.8, 0.36], act: 1, at: { 3: [0.48, 0.62] } },          // Berthe's scene in the village: the path before the cottage
  'heart-not-in-sources': { uv: [0.6, 0.4], act: 1, at: { 3: [0.2, 0.4] } },     // the cottage roof
  'willy-1836': { uv: [0.4, 0.25], act: 1, at: { 3: [0.38, 0.28] } },            // the crown of the great tree
  // Act II: the vignette at the cross (uv are for the home print; at: the scene prints)
  'fx-moon': { uv: [0.4, 0.15], act: 2, at: { 8: [0.48, 0.4], 10: [0.42, 0.3] } },   // the gap of sky through the trees
  'danced-to-death': { uv: [0.45, 0.5], act: 2, at: { 9: [0.45, 0.5] } },   // the path into the forest
  'vila-scholars': { uv: [0.72, 0.15], act: 2, at: { 8: [0.75, 0.3] } },   // the crown of the great tree
  'wili-skirts': { uv: [0.45, 0.62], act: 2, at: { 8: [0.36, 0.6] } },   // the clearing where the Wilis dance
  'whose-orchestra': { uv: [0.9, 0.5], act: 2, at: { 9: [0.88, 0.55] } },   // the thicket on the right
  'many-versions': { uv: [0.42, 0.3], act: 2, at: { 9: [0.42, 0.3] } },   // the far trees
  'sylph-wings': { uv: [0.72, 0.2], act: 2, at: { 9: [0.58, 0.2] } },   // the great tree
  'karr-puccini': { uv: [0.78, 0.45], act: 2, at: { 10: [0.85, 0.65] } },   // the trunk on the right
  'stepanov-notes': { uv: [0.8, 0.07], act: 2, at: { 10: [0.25, 0.3] } },   // the canopy
  'white-wedding': { uv: [0.42, 0.55], act: 2, at: { 10: [0.54, 0.5] } },   // the path
  'marble-cross': { uv: [0.05, 0.38], act: 2, at: { 9: [0.08, 0.32] } },   // the foot of the cross (the cross orb sits on its arms)
  'brides-heine': { uv: [0.5, 0.62], act: 2, at: { 8: [0.44, 0.74] } },   // the path where the Wilis gather; Fleury print: the cross behind Myrtha
  'lost-comic-scene': { uv: [0.32, 0.5], act: 2 },   // the opening in the trees near the cross, the path into the forest
  'myrtha-rosemary': { uv: [0.36, 0.6], act: 2, at: { 8: [0.72, 0.62] } },   // the clearing where Myrtha would rise; Fleury print: Myrtha’s hands
  'ek-asylum': { uv: [0.6, 0.46], act: 2, at: { 8: [0.3, 0.45] } },   // the dark roots of the great tree (clear of the phone’s “What you see” toggle)
  'albert-at-grave': { uv: [0.7, 0.7], act: 2, at: { 9: [0.68, 0.68] } },   // Albrecht, with his squire
  'hilarion-lake-cross': { uv: [0.4, 0.9], act: 2, at: { 9: [0.36, 0.8] } },   // the pond
  'first-light': { uv: [0.4, 0.15], act: 2, at: { 10: [0.62, 0.24] } },   // the light through the trees
  'albert-dies': { uv: [0.76, 0.74], act: 2, at: { 10: [0.68, 0.79] } },   // the second figure beside him
  // N7, the Scholar's lens (Marian Smith): one point per scene
  'smith-intro': { uv: [0.52, 0.42], act: 1 },           // the middle trees under the castle hill
  'smith-opera': { uv: [0.36, 0.7], act: 1 },            // the road onto the stage
  'smith-feisty': { uv: [0.5, 0.62], act: 1 },           // the clearing behind Giselle and Loys
  'smith-berthe': { uv: [0.24, 0.66], act: 1 },          // the tree by the cottage
  'smith-hunt': { uv: [0.34, 0.6], act: 1, at: { 4: [0.06, 0.46] } },             // the road the hunt comes down
  'smith-peasant': { uv: [0.66, 0.66], act: 1, at: { 5: [0.82, 0.6] } },         // the floor before the great tree
  'smith-laughter': { uv: [0.46, 0.7], act: 1 },         // centre stage
  'smith-two-worlds': { uv: [0.47, 0.33], act: 2 },   // the far trees
  'smith-myrtha': { uv: [0.42, 0.66], act: 2, at: { 8: [0.52, 0.88] } },   // the clearing before the path
  'smith-mirror': { uv: [0.72, 0.7], act: 2, at: { 9: [0.8, 0.84] } },   // Albrecht and his squire
  'smith-petipa': { uv: [0.4, 0.55], act: 2, at: { 10: [0.38, 0.64] } },   // the path at dawn
};

// The same note may be pinned to different details in successive prints.
export function notePosition(note, scene, act) {
  const marker = STAGE_UV[note.id] || note;
  return marker.act === act + 1 ? marker.at?.[scene] ?? marker.uv : null;
}

// A mark found in either view is also found in the other one. Merge the
// current page's discoveries with any saved in another tab.
const KEY = 'wv-found';
export const found = new Set();
function readFound() {
  try {
    JSON.parse(localStorage.getItem(KEY) || '[]').forEach(id => found.add(id));
  } catch { /* storage unavailable */ }
}
readFound();
export function remember(id) {
  found.add(id);
  try {
    if (localStorage.getItem('wv-no-remember') === '1') return;
    readFound();
    localStorage.setItem(KEY, JSON.stringify([...found]));
  } catch { /* storage unavailable */ }
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
