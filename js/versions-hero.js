// The Versions hero: the moment every version retells differently, Giselle falling among the villagers
// (Les Beautés de l'Opéra, 1845), in points beside the lede. At rest it only breathes; as the page scrolls on,
// the picture bursts apart, and it gathers again on the way back.
import { breathe } from './breath.js';

const cv = document.getElementById('lw-pic');
const hero = cv && cv.closest('.lw-hero');
const slot = hero && hero.querySelector('.lw-slot');
if (cv && slot) {
  breathe(cv, {
    src: 'assets/acts/act-mad-1845.webp',
    depth: 'assets/acts/act-mad-1845-depth.webp',
    mode: 'ink',
    follow: false,
    rise: 16,                      // a deep breath: near figures rise and settle against the trees
    // The picture keeps to its slot in the grid; the canvas covers the whole hero and reaches below it,
    // so the points have room to fly.
    place: () => {
      const h = hero.getBoundingClientRect(), r = slot.getBoundingClientRect();
      return [r.left - h.left, r.top - h.top, r.width, r.height];
    },
    // Burst: none while the hero fills the screen, complete once it has scrolled its full height away.
    scatter: () => -hero.getBoundingClientRect().top / hero.offsetHeight,
  });
}
// Je suis le spectre d'une rose que tu portais hier au bal.
