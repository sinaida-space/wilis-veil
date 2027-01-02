// A passage index, loaded only when somebody searches or chooses quiet reading.
// Use the same records as the text edition; never index the repeated menus or visitors' notes.
import { exhibitionBody, publish, read } from './site.mjs';
import { CHAPTERS, chapterPages } from '../js/nav-map.js';
import { plates } from '../js/plates.js';
import { editions } from '../js/editions.js';
import { SECTIONS } from '../js/sections.js';
import { LAYERS } from '../js/layers.js';
import { TITLES, LINES } from '../js/scenes.js';
import { CHARACTERS } from '../js/through-veil-data.js';
import { fold } from '../js/search-text.js';
import './build-text.mjs'; // Provides the DOM stand-ins used by the production timeline.
const { VERSIONS } = await import('../js/versions.js');
const { BEHIND, PRIMARY } = await import('../js/more.js');
const strip = html => String(html || '').replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<(script|svg|style|button|form|select|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<\/(p|h[1-6]|figcaption|blockquote|li|dt|dd|summary)>/g, '\n')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;|&#8202;|&thinsp;/gi, ' ').replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"').replace(/&[lr]squo;|&#39;/g, '’').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/[^\S\n]+/g, ' ').replace(/ *\n\s*/g, '\n').replace(/ ([.,?!])/g, '$1').trim();
const rows = new Map();
function add(href, title, where, html) {
  const x = strip(html);
  if (!title || !x) return;
  if (rows.has(href)) {
    const row = rows.get(href);
    row.x += '\n' + x;
    return;
  }
  rows.set(href, { href, t: strip(title).replace(/\s+/g,' '), w: strip(where), x });
}
for (const c of CHAPTERS) for (const page of chapterPages(c)) add(page.href, page.t, c.title, page.description || page.s);
for (const s of SECTIONS) {
  const link = { auditorium:'auditorium.html#aud-hall', street:'walk.html#rue', backstage:'walk.html#backstage', pit:'pit.html' }[s.id];
  for (const p of s.spreads) add(link, p.h, s.title, p.h + '\n' + p.body);
}
for (const [i, title] of TITLES.entries()) add('theatre.html#scene-' + (i + 1), title, 'Scene ' + (i + 1), title + ' · ' + LINES[i]);
for (const l of LAYERS) {
  const scene = Math.min(...l.scenes) + 1;
  add('theatre.html#scene-' + scene + '/' + l.id, l.title, 'Scene ' + scene + ' · ' + l.type, l.body);
}
for (const item of [...BEHIND, ...PRIMARY]) {
  const copy = [item.lede, ...item.p.flatMap(p => [p.k,p.d,p.q?.text])].filter(Boolean).join('\n');
  add('walk.html#essay-' + item.id, item.name, 'Archive · ' + item.kicker, copy);
}
for (const v of VERSIONS) add('versions.html#v-' + v.id, v.name + ', ' + v.year, 'Versions · ' + v.place,
  [v.key, v.maker, v.why, v.symbols, v.design].filter(Boolean).join('\n'));
for (const c of CHARACTERS) add('through-the-veil.html#' + c.id, c.name, 'Through the veil',
  [c.note, c.x.lo, c.x.hi, c.y.lo, c.y.hi, ...c.places.map(p => p.why)].join('\n'));

function passages(source, file, label, pattern) {
  const hits = [...source.matchAll(pattern)];
  for (const [i, m] of hits.entries()) {
    const chunk = source.slice(m.index, hits[i + 1]?.index ?? source.length);
    const heading = chunk.match(/<(dt|h[1-5])\b[^>]*>([\s\S]*?)<\/\1>/)?.[2];
    if (!heading && !strip(chunk)) continue;
    const fallback = m[1].replaceAll('-', ' ');
    const title = file === 'gestures.html' ? fallback[0].toUpperCase() + fallback.slice(1) + ' · ' + heading : heading || fallback;
    add(file + '#' + m[1], title, label, chunk);
  }
}
for (const e of editions) {
  passages(exhibitionBody(e.href), e.href, e.t, /<(?:section|article|details|dt)\b[^>]*\sid="([\w-]+)"/g);
}
for (const slug of ['ballet-101','giselles','another','versions','auditorium','pit','gramophone']) {
  const source = read(slug + '.html').split('<footer class="wv-foot">')[0].split('<main ')[1];
  const label = CHAPTERS.flatMap(c => c.items).find(i => i.href === slug + '.html').t;
  passages(source, slug + '.html', label, /<(?:li class="ev-step"|h[23])[^>]*\sid="([\w-]+)"/g);
}
const sources = read('sources.html').split('<main ')[1].split('</main>')[0];
for (const [id, plate] of Object.entries(plates)) {
  add('sources.html#depth-' + id, plate.title, 'Sources · Depth maps',
    plate.description || 'Compare the original with its Marigold depth map and turn the print in points of light.');
}
for (const m of sources.matchAll(/<details id="(witnesses)">\s*<summary>([^<]+)<\/summary>([\s\S]*?)<\/details>/g)) {
  add('sources.html#' + m[1], m[2], 'Sources · Evidence', m[3]);
}
for (const m of sources.matchAll(/<li\b[^>]*\sid="(src-[\w-]+)"[^>]*>([\s\S]*?)<\/li>/g)) {
  const text = strip(m[2]);
  add('sources.html#' + m[1], text.length > 95 ? text.slice(0, 94) + '…' : text, 'Sources', text);
}
for (const r of JSON.parse(read('data/library.json'))) {
  const by = [...r.authors, ...r.editors || []].map(n => n.literal || [n.given,n.family].filter(Boolean).join(' ')).join(', ');
  add('sources.html#' + r.id, r.title, [by, r.year, r.language].filter(Boolean).join(' · '),
    [r.annotation, r.publication, r.doi, r.isbn, r.url].filter(Boolean).join('\n'));
}
for (const m of sources.matchAll(/<h2\b[^>]*\sid="([\w-]+)"[^>]*>([\s\S]*?)<\/h2>/g)) add('sources.html#' + m[1], m[2], 'Sources', m[2]);
passages(read('text.html').split('<!-- built by tools/build-text.mjs -->')[1].split('<!-- end of built text -->')[0],
  'text.html', 'Text edition', /<h[23]\b[^>]*\sid="([\w-]+)"/g);
const body = row => {
  const title = fold(row.t);
  let text = fold(row.x);
  if (title && text.startsWith(title + ' ')) text = text.slice(title.length + 1);
  else if (title && text === title) text = '';
  return text;
};
const shingles = text => {
  const words = text.split(' '), set = new Set();
  for (let i = 0; i <= words.length - 4; i++) set.add(words.slice(i, i + 4).join(' '));
  return set;
};
const others = [...rows.values()].filter(row => !row.href.startsWith('text.html'))
  .map(row => ({ href: row.href, sh: shingles(body(row)) }))
  .filter(item => item.sh.size >= 10);
for (const row of rows.values()) {
  if (!row.href.startsWith('text.html')) continue;
  const sh = shingles(body(row));
  if (sh.size < 10) continue;
  let best = null, bestScore = 0;
  for (const other of others) {
    let common = 0;
    for (const s of sh) if (other.sh.has(s)) common++;
    const inOther = common / sh.size;
    if (inOther < 0.8) continue;
    const inText = common / other.sh.size;
    const score = inOther * 2 + inText + common / (sh.size + other.sh.size - common);
    if (score > bestScore) { bestScore = score; best = other.href; }
  }
  if (best) row.same = best;
}
const result = '[\n' + [...rows.values()].map(row => JSON.stringify(row)).join(',\n') + '\n]\n';
publish('js/search-index.json', result);
console.log(rows.size + ' searchable destinations');
