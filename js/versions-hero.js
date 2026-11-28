// The Versions hero: the moment every version retells differently, Giselle falling among the villagers
// (Les Beautés de l'Opéra, 1845), breathing in points beside the lede. Only on wide screens, where the hero has room.
import { breathe } from './breath.js';

const cv = document.getElementById('lw-pic');
if (cv && matchMedia('(min-width: 861px)').matches) {
  breathe(cv, { src: 'assets/acts/act-mad-1845.webp', depth: 'assets/acts/act-mad-1845-depth.webp', mode: 'ink' });
}
// Je suis le spectre d'une rose que tu portais hier au bal.
