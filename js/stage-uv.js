// Where the layer notes (js/layers.js) sit on the two stage pictures of the acts (js/acts.js): Act I, the 1841
// premiere set as a vignette in Les Beautés de l'Opéra (1845); Act II, the 1910 photograph of Pavlova and Mordkin.
// { [layerId]: { uv: [u, t], act } }: u from the left, t from the top (0..1); act as in layers.js (1 = Act I,
// 2 = Act II); at: { [scene]: uv } for a scene that walks in its own print or looks another way across one (Berthe at her cottage,
// the hunt and the harvest on the 1845 Beautés de l’Opéra vignettes). js/spots.js prefers these over layers.js.
export const STAGE_UV = {
  // Act I: the village of 1841
  'why-they-dance': { uv: [0.41, 0.8], act: 2 },   // the line of Wilis on the right of the 1910 photograph
  'moon-phase': { uv: [0.53, 0.5], act: 2 },   // the night sky over the lake
  'how-wilis-flew': { uv: [0.6, 0.6], act: 2, at: { 8: [0.52, 0.62] } },   // the hem of Myrtha's skirt, where the stage car would carry her
  'wili-hops': { uv: [0.42, 0.72], act: 2 },
  'wili-wings': { uv: [0.7, 0.4], act: 2, at: { 8: [0.83, 0.6] } },   // Myrtha's wings on the 1844 Fleury print
  'valley-thuringia': { uv: [0.44, 0.36], act: 1 },      // the hills on the backdrop
  'castle-prince': { uv: [0.6, 0.3], act: 1, at: { 4: [0.47, 0.47] } },        // the castle hill, below the castle orb
  'gas-ciceri': { uv: [0.68, 0.3], act: 1 },             // Ciceri's painted backdrop, the hillside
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
  // Act II: the forest of 1910
  'fx-moon': { uv: [0.45, 0.32], act: 2, at: { 8: [0.48, 0.4], 10: [0.42, 0.3] } },   // forest prints: the moonlit sky through the trees
  'danced-to-death': { uv: [0.3, 0.4], act: 2, at: { 9: [0.45, 0.5] } },   // forest prints: the path into the forest
  'vila-scholars': { uv: [0.72, 0.4], act: 2, at: { 8: [0.75, 0.3] } },   // forest prints: the trees over the Wilis
  'wili-skirts': { uv: [0.16, 0.3], act: 2, at: { 8: [0.36, 0.6] } },   // forest prints: the Wilis in the clearing
  'whose-orchestra': { uv: [0.62, 0.3], act: 2, at: { 9: [0.88, 0.55] } },   // forest prints: the thicket on the right
  'many-versions': { uv: [0.51, 0.22], act: 2, at: { 9: [0.42, 0.3] } },   // forest prints: the far trees
  'sylph-wings': { uv: [0.69, 0.36], act: 2, at: { 9: [0.58, 0.2] } },   // forest prints: the great oak
  'karr-puccini': { uv: [0.72, 0.72], act: 2, at: { 10: [0.85, 0.65] } },   // forest prints: the trunk on the right
  'stepanov-notes': { uv: [0.24, 0.34], act: 2, at: { 10: [0.25, 0.3] } },   // forest prints: the canopy
  'white-wedding': { uv: [0.5, 0.5], act: 2, at: { 10: [0.54, 0.5] } },   // forest prints: Giselle in white, rising
  'marble-cross': { uv: [0.07, 0.74], act: 2, at: { 9: [0.08, 0.32] } },          // the foot of the cross lettered GISELLE (the cross orb sits on its arms)
  'brides-heine': { uv: [0.62, 0.82], act: 2, at: { 8: [0.44, 0.74] } },   // the line of Wilis; Fleury print: the cross behind Myrtha
  'lost-comic-scene': { uv: [0.27, 0.7], act: 2 },       // the arch in the trees, the path into the forest
  'myrtha-rosemary': { uv: [0.3, 0.8], act: 2, at: { 8: [0.62, 0.76] } },   // the Wili at the head of the line; Fleury print: Myrtha's hands
  'ek-asylum': { uv: [0.62, 0.58], act: 2, at: { 8: [0.3, 0.45] } },             // the far trees (N7: clear of the phone's “What you see” toggle)
  'albert-at-grave': { uv: [0.07, 0.74], act: 2, at: { 9: [0.68, 0.68] } },       // Albrecht by the cross
  'hilarion-lake-cross': { uv: [0.48, 0.73], act: 2, at: { 9: [0.36, 0.8] } },   // the lake on the backdrop
  'first-light': { uv: [0.6, 0.3], act: 2, at: { 10: [0.62, 0.24] } },             // the sky over the lake
  'albert-dies': { uv: [0.14, 0.78], act: 2, at: { 10: [0.68, 0.79] } },           // Giselle beside him
  // N7, the Scholar's lens (Marian Smith): one point per scene
  'smith-intro': { uv: [0.52, 0.42], act: 1 },           // the middle trees under the castle hill
  'smith-opera': { uv: [0.36, 0.7], act: 1 },            // the road onto the stage
  'smith-feisty': { uv: [0.5, 0.62], act: 1 },           // the clearing behind Giselle and Loys
  'smith-berthe': { uv: [0.24, 0.66], act: 1 },          // the tree by the cottage
  'smith-hunt': { uv: [0.34, 0.6], act: 1, at: { 4: [0.06, 0.46] } },             // the road the hunt comes down
  'smith-peasant': { uv: [0.66, 0.66], act: 1, at: { 5: [0.82, 0.6] } },         // the floor before the great tree
  'smith-laughter': { uv: [0.46, 0.7], act: 1 },         // centre stage
  'smith-two-worlds': { uv: [0.45, 0.45], act: 2 },      // the far trees over the lake
  'smith-myrtha': { uv: [0.42, 0.68], act: 2, at: { 8: [0.52, 0.88] } },          // the clearing before the Wilis
  'smith-mirror': { uv: [0.14, 0.62], act: 2, at: { 9: [0.8, 0.84] } },          // Albrecht at the grave
  'smith-petipa': { uv: [0.4, 0.55], act: 2, at: { 10: [0.38, 0.64] } },           // the clearing at dawn
};

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
