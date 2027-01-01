// The evening in order: every page hands the reader to exactly one next page. tools/page.mjs writes the link before
// each footer, js/main.js into the rooms of the walk. Names come from the menu, so the two never disagree.
import { CHAPTERS, UTIL, ROUTE } from './nav-map.js';
export { ROUTE };

const PLACES = new Map([...CHAPTERS.flatMap((c) => c.items), ...UTIL].map((it) => [it.href, { name: it.t, line: it.s || '' }]));
PLACES.set('theatre.html#scene-1', { name: 'Act I. Dawn on the hill', line: 'The ballet itself, in eleven scenes' });
PLACES.set('theatre.html#scene-8', { name: 'Act II. The grave', line: 'The forest at midnight' });
PLACES.set('index.html', { name: 'Wili’s Veil', line: 'Back to the plan of the theatre' });

// Sources is one file with the reading guide inside it; the two acts share one file and end after the last scene.
const AT = { 'sources.html': 'sources.html#reading-by-topic' };
const place = (href) => ({ href, ...PLACES.get(href) });
const find = (path) => ROUTE.indexOf(AT[path] || path);
export function nextOf(path) {
  const i = path === 'theatre.html' ? ROUTE.indexOf('theatre.html#scene-8') : find(path);
  if (i < 0 && !/^(privacy|text)\.html$/.test(path)) return null;
  return place((i >= 0 && ROUTE[i + 1]) || 'index.html');
}
export function prevOf(path) {
  const i = path === 'theatre.html' ? ROUTE.indexOf('theatre.html#scene-1') : find(path);
  // Act II is left from its last scene, so that is where the way back leads.
  if (path === 'gestures.html') return { href: 'theatre.html#scene-11', name: 'Act II. Dawn and the ending' };
  return i > 0 ? place(ROUTE[i - 1]) : null;
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
