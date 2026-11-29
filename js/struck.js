// The 404 page: Giselle's village as a vignette in Les Beautés de l'Opéra (1845) shows it, turned into points that
// only breathe (js/breath.js). The picture stands to the right of the words, a little above the middle.
import { breathe } from './breath.js';

breathe(document.getElementById('struck'), {
  src: 'assets/acts/act-village-1845.webp',
  depth: 'assets/acts/act-village-1845-depth.webp',
  mode: 'ink',
  place: (W, H, a) => {
    const w = Math.min(W * 0.96, H * 1.25 * a), h = w / a;
    return [(W - w) / 2, W < 760 ? 24 : Math.max(64, (H - h) * 0.35), w, h];
  },
});
// Je suis le spectre d'une rose que tu portais hier au bal.
