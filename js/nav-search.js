// First use only. Fuzzy concept matches never outrank a literal title or identifier.
import { CONCEPTS, STOP } from './search-concepts.js';
import { fold } from './search-text.js';
import { editions } from './editions.js';

// Visitors may remember a chapter's short label, or ask for all the exhibitions.
const labels = new Map(editions.map(item => [item.href, [item.s, item.slug, 'exhibition exhibitions'].join(' ')]));
let pending;
export function library() {
  if (!pending) pending = fetch(new URL('./search-index.json', import.meta.url)).then(async response => {
    if (!response.ok) throw Error('Index unavailable');
    return (await response.json()).map(row => ({
      ...row, title: fold(row.t), by: fold(row.w), text: fold(row.x),
      label: labels.has(row.href) ? fold(labels.get(row.href)) : '',
    }));
  }).catch(error => { pending = null; throw error; });
  return pending;
}
const contains = (str, word) => word.length > 3 || /[^\x00-\x7F]/.test(word) ?
  str.includes(word) : (' ' + str + ' ').includes(' ' + word + ' ');
const concepts = CONCEPTS.map(c => ({ terms:c.en.map(fold), keys:c.q.map(fold), label:c.label }));
export function find(rows, input) {
  const q = fold(input);
  if (!q) return [];
  let words = [...new Set(q.split(' ').filter(term => !STOP.has(term)))];
  if (!words.length) words = [q];
  const hints = concepts.filter(c => c.keys.some(key => words.some(w => w === key || (key.length >= 4 && w.startsWith(key)))));
  const ranked = [];
  for (const row of rows) {
    const { title, by, text, label = '' } = row;
    let score = title === q ? 125 : contains(label, q) ? 70 : title.includes(q) ? 58 : by.includes(q) ? 44 : text.includes(q) ? 24 : 0;
    let hits = 0;
    for (const term of words) {
      const match = contains(title, term) ? 22 : contains(label, term) || contains(by, term) ? 16 : contains(text, term) ? 6 : 0;
      if (match) hits++;
      score += match;
    }
    let related = '';
    if (hits < words.length && !text.includes(q) && !title.includes(q) && !by.includes(q)) {
      if (hits || words.length !== 1) continue;
      const hint = hints.find(c => c.terms.some(t => contains(title, t)));
      if (!hint) continue;
      related = hint.label;
      score = 1;
    }
    // Prefer a scene or study to a second copy in the long text edition.
    if (row.href.startsWith('text.html')) score *= .6;
    if (row.href.startsWith('sources.html#src-')) score *= .8;
    const pos = text.includes(q) ? text.indexOf(q) : text.indexOf(words[0]);
    const start = pos > 52 ? Math.max(0, row.x.lastIndexOf(' ', pos - 38)) : 0;
    const excerpt = (start ? '…' : '') + row.x.slice(start, start + 149).trim().replace(/\s+/g,' ') + (row.x.length > start + 149 ? '…' : '');
    ranked.push({ ...row, score, excerpt, related });
  }
  const shown = new Set(ranked.map(row => row.href));
  return ranked
    .filter(row => !(row.href.startsWith('text.html') && row.same && shown.has(row.same)))
    .sort((a,b) => b.score - a.score);
}
