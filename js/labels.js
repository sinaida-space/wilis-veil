// "What you see": small leader-line labels on the key elements of each scene's stage (js/guide.js draws them).
//
// Schema, one entry per label:
//   id      unique string
//   act     0 = Act I picture, 1 = Act II picture (the index acts.anchor(act, u, t) takes)
//   scenes  scene indices 0..10 (0-6 Act I, 7-10 Act II) where the label may show
//   uv      [u, t] on the act's picture: u from the left, t from the top, both 0..1
//   text    the visible label (DRAFT)
//   down    optional: true draws the leader line downwards (for elements near the top of the frame)
//
// PLACEHOLDER uv values: they were set on the old paintings and must be updated by the stage agent for the new
// production photos. A label whose point falls off screen or under the scene bar is simply not drawn.
export const LABELS = [
  // Act I: the village
  { id: 'cottage', act: 0, scenes: [0, 1, 2, 3, 5, 6], uv: [0.93, 0.21], text: 'Giselle’s cottage', down: true },
  { id: 'hut', act: 0, scenes: [0, 1, 2, 5, 6], uv: [0.83, 0.45], text: 'Loys’s hut' },
  { id: 'road', act: 0, scenes: [0, 1, 2, 4, 5], uv: [0.31, 0.56], text: 'The road to the castle' },
  { id: 'castle', act: 0, scenes: [0, 4], uv: [0.11, 0.42], text: 'The castle' },
  // Act II: the forest
  { id: 'grave', act: 1, scenes: [7, 8, 9, 10], uv: [0.47, 0.86], text: 'Giselle’s grave' },
  { id: 'cross', act: 1, scenes: [7, 9, 10], uv: [0.74, 0.88], text: 'The cross' },
  { id: 'forest', act: 1, scenes: [8, 9, 10], uv: [0.2, 0.55], text: 'The forest' },
  { id: 'lake', act: 1, scenes: [7, 8, 9], uv: [0.88, 0.74], text: 'The lake' },
];

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
