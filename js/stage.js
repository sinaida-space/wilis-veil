// The same prints and story stops drive the sliding sets and the continuous walk.
export const PAINTINGS = [
  { src: 'assets/acts/act-village-1845.webp', depth: 'assets/acts/act-village-1845-depth.webp', aspect: 1845 / 939, home: [0, 3.99, 13], near: 5, far: 55, n: 170000,
    credit: 'Giselle’s village, a vignette in Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  { src: 'assets/acts/act-cross-1845.webp', depth: 'assets/acts/act-cross-1845-depth.webp', aspect: 1600 / 862, home: [0, 4.2, 13], near: 5, far: 50, n: 130000,
    credit: 'At the cross in the forest, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  // Scene pictures: each scene walks inside its own print; the change of print is the cloud of points re-forming.
  { src: 'assets/acts/act-waltz-1844.webp', depth: 'assets/acts/act-waltz-1844-depth.webp', aspect: 1239 / 1450, act: 0, near: 5, far: 45, n: 120000,
    credit: 'The Night Dancers Waltzes, J. Brandard (lithographer), c. 1844. New York Public Library Digital Collections, b12169173. Public\u00a0domain (published 1844; faithful\u00a0scan).' },
  // Act II: the forest of Les Beautés de l'Opéra (1845), the same book as Act I, so both acts are one hand.
  { src: 'assets/acts/act-clearing-1845.webp', depth: 'assets/acts/act-clearing-1845-depth.webp', aspect: 1600 / 984, act: 1, near: 5, far: 50, n: 130000,
    credit: 'Giselle in the clearing, the cross on the left, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  { src: 'assets/acts/act-harvest-1847.webp', depth: 'assets/acts/act-harvest-1847-depth.webp', aspect: 1998 / 2338, act: 0, near: 5, far: 45, n: 120000,
    credit: 'Admired Songs from the Opera of Giselle, or the Night Dancers, lith. E. Brown Jr., music E. J. Loder, 1847. New York Public Library Digital Collections, b12147557. Public\u00a0domain (published 1847; faithful\u00a0scan).' },
  { src: 'assets/acts/act-wilis-glade-1845.webp', depth: 'assets/acts/act-wilis-glade-1845-depth.webp', aspect: 1600 / 990, act: 1, near: 5, far: 50, n: 130000,
    credit: 'The Wilis under the trees, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  { src: 'assets/acts/act-cross-1845.webp', depth: 'assets/acts/act-cross-1845-depth.webp', aspect: 1600 / 862, act: 1, near: 5, far: 50, n: 130000,
    credit: 'At the cross in the forest, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  // Act I scenes from Les Beautés de l'Opéra (1845), the Giselle chapter: the harvest queen, the hunt, Giselle's death.
  { src: 'assets/acts/act-harvest-1845.webp', depth: 'assets/acts/act-harvest-1845-depth.webp', aspect: 1602 / 1126, act: 0, near: 5, far: 45, n: 120000,
    credit: 'Giselle crowned at the harvest, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  { src: 'assets/acts/act-hunt-1845.webp', depth: 'assets/acts/act-hunt-1845-depth.webp', aspect: 1611 / 1074, act: 0, near: 5, far: 45, n: 120000,
    credit: 'The hunting party arrives, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
  { src: 'assets/acts/act-mad-1845.webp', depth: 'assets/acts/act-mad-1845-depth.webp', aspect: 1855 / 1091, act: 0, near: 5, far: 45, n: 120000,
    credit: 'Giselle falls among the villagers, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public\u00a0domain (author died 70+\u00a0years ago; faithful\u00a0scan).' },
];
PAINTINGS[0].act = 0; PAINTINGS[1].act = 1;

export const STOPS = [
  { pic: 0, act: 0, eye: [0.5, 0.52, 3, 0], look: [0.5, 0.42, 0.05], print: [0.4, 0.56] },         // the village: under the arch of leaves
  { pic: 0, act: 0, eye: [0.5, 0.9, 5.5, 1.3], look: [0.5, 0.6, 0.3], print: null },              // two doors: on the stage between them
  { pic: 0, act: 0, eye: [0.65, 0.9, 4, 0.5], look: [0.82, 0.86, 0.5], print: null, step: 0.8 },   // the petals: Giselle and Loys in the village, further in
  { pic: 0, act: 0, eye: [0.62, 0.9, 4, 0.6], look: [0.18, 0.6, 0.5], print: [0.3, 0.82], step: 0.4 },   // Berthe's warning: a turn to the left, to her cottage
  { pic: 8, act: 0, eye: [0.5, 0.9, 4, 0.8], look: [0.45, 0.55, 0.4], print: [0.8, 0.6] },   // up the road toward the castle: the hunt
  { pic: 7, act: 0, eye: [0.5, 0.9, 4, 0.8], look: [0.5, 0.45, 0.4], print: null },             // the centre of the stage: the harvest
  { pic: 9, act: 0, eye: [0.5, 0.9, 4, 0.8], look: [0.45, 0.6, 0.4], print: [0.2, 0.75] },     // the centre again: the sword, the mad scene
  { pic: 1, act: 1, eye: [0.3, 0.95, 3.2, 0.6], look: [0.08, 0.3, 0.75], print: [0.13, 0.92] },   // the grave and the cross
  { pic: 5, act: 1, eye: [0.52, 0.85, 4, 0.8], look: [0.55, 0.58, 0.4], print: null },           // among the Wilis: the clearing under the trees where they gather, the lake behind
  { pic: 6, act: 1, eye: [0.55, 0.85, 4, 0.8], look: [0.55, 0.52, 0.35], print: null },           // Albrecht and his squire on the path, the cross across the pond
  { pic: 3, act: 1, eye: [0.5, 0.88, 4, 0.8], look: [0.53, 0.55, 0.3], print: [0.62, 0.4] },      // dawn: Giselle in the light of the clearing, Albrecht reaching for her, the cross on the left
];
