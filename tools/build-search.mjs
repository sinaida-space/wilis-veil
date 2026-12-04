// Builds js/search-index.json from the site's own texts: the rooms (js/sections.js), the notes on the stage
// pictures (js/layers.js), the versions (js/versions.js) and the long pages (another.html, ballet-101.html).
// Each entry gets its concept weights (js/search-concepts.js) so the page only has to read the query.
// Run: node tools/build-search.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { CONCEPTS } from '../js/search-concepts.js';
import { SECTIONS } from '../js/sections.js';
import { LAYERS } from '../js/layers.js';
import { CHARACTERS } from '../js/through-veil-data.js';
import { words } from '../js/search-text.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const strip = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;|&#160;/g, ' ').replace(/&#8202;/g, '').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ')
  .replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

// The VERSIONS array imports DOM modules in its file, so it is read as data from its source.
const vsrc = read('js/versions.js');
const vArr = vsrc.slice(vsrc.indexOf('export const VERSIONS = [') + 'export const VERSIONS = '.length, vsrc.indexOf('\n];', vsrc.indexOf('export const VERSIONS')) + 2);
const VERSIONS = new Function('W', 'NB', 'nb', `return ${vArr};`)((t, u) => ({ t, u }), ' ', (s) => s);

const ROOM = { auditorium: 'Auditorium', street: 'Rue Le Peletier', backstage: 'Stage machinery', pit: 'Orchestra pit' };
const ROOMKEY = { street: 'rue' };
const docs = [];
const add = (d) => { if (d.x && d.x.length > 40) docs.push(d); };

for (const s of SECTIONS) for (const sp of s.spreads) {
  const ch = s.id === 'pit' ? 'music' : 'premiere', head = ch === 'music' ? 'Music' : 'The 1841 Theatre';
  add({ t: sp.h, w: `${head} · ${ROOM[s.id] || s.title}`, ch, href: `walk.html#${ROOMKEY[s.id] || s.id}`, x: strip(sp.body) });
}
const actName = ['Act I', 'Act II'];
for (const l of LAYERS) {
  const sc = (l.scenes && l.scenes.length ? l.scenes[0] : 0) + 1;
  add({ t: l.title, w: `Scenes · ${actName[(l.act || 1) - 1]}, scene ${sc}`, ch: 'scenes', href: `theatre.html#scene-${sc}`, x: strip(l.body || '') });
}
for (const v of VERSIONS) {
  add({ t: `${v.name}, ${v.year}`, w: `Versions & Cast · ${v.place || 'All versions'}`, ch: 'versions', href: `versions.html#${v.id}`, x: strip([v.maker, v.why, v.symbols, v.design].filter(Boolean).join(' ')) });
}
for (const c of CHARACTERS) {
  add({ t: c.name, w: 'Versions & Cast · Through the Veil', ch: 'versions', href: `through-the-veil.html#${c.id}`, x: strip([c.note, c.x.lo, c.x.hi, c.y.lo, c.y.hi, ...c.places.map((p) => `${p.v} ${p.why}`)].join(' ')) });
}
const gram = read('gramophone.html');
const gramMain = (gram.match(/<main[^>]*>([\s\S]*?)<\/main>/) || ['', ''])[1];
const motifNames = [...read('js/sound.js').matchAll(/name:\s*'([^']+)'/g)].map((m) => m[1]);
add({ t: 'The gramophone', w: 'Music · The gramophone', ch: 'music', href: 'gramophone.html', x: `${strip(gramMain)} ${motifNames.join('. ')}` });

// Long pages: one entry per h2 section (another.html, sources.html) or per evening step (ballet-101.html, giselles.html).
const another = read('another.html');
for (const m of another.matchAll(/<h2[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2|<\/main>)/g)) {
  add({ t: strip(m[2]), w: 'Archive · From the other side', ch: 'readings', href: `another.html#${m[1]}`, x: strip(m[3]) });
}
const sources = read('sources.html');
for (const m of sources.matchAll(/<h2([^>]*)>([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2|<\/main>)/g)) {
  const id = (m[1].match(/id="([^"]+)"/) || [])[1];
  add({ t: strip(m[2]), w: 'Archive · Sources', ch: 'readings', href: id ? `sources.html#${id}` : 'sources.html', x: strip(m[3]) });
}
const giselles = read('giselles.html');
for (const m of giselles.matchAll(/<li class="ev-step" id="([^"]+)"[\s\S]*?<h2>([\s\S]*?)<\/h2>([\s\S]*?)(?=<li class="ev-step"|<\/ol>)/g)) {
  add({ t: strip(m[2]), w: 'Versions & Cast · The Giselles', ch: 'versions', href: `giselles.html#${m[1]}`, x: strip(m[3]) });
}
const b101 = read('ballet-101.html');
for (const m of b101.matchAll(/<li class="ev-step" id="([^"]+)"[\s\S]*?<h2>([\s\S]*?)<\/h2>([\s\S]*?)(?=<li class="ev-step"|<\/ol>)/g)) {
  add({ t: strip(m[2]), w: 'Ballet 101', ch: 'basics', href: `ballet-101.html#${m[1]}`, x: strip(m[3]) });
}

// Concept weights: how often each concept's English words open a word in the entry, title counted three times.
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Words of four letters or fewer must stand whole ("mad" is not "made"); longer ones open a word.
const term = (t) => (t.length <= 4 ? `${esc(t)}(?:s|es)?(?![\\p{L}])` : esc(t));
const RX = CONCEPTS.map((c) => new RegExp(`(^|[^\\p{L}])(${c.en.map(term).join('|')})`, 'giu'));
const counts = docs.map((d) => RX.map((rx) => ((d.t + ' ').repeat(3) + d.x).match(rx)?.length || 0));
const df = CONCEPTS.map((_, i) => counts.filter((c) => c[i] > 0).length);
const N = docs.length;
docs.forEach((d, j) => {
  const w = {};
  counts[j].forEach((n, i) => { if (n) w[CONCEPTS[i].id] = +(Math.log(1 + n) * Math.log(1 + N / df[i])).toFixed(3); });
  d.c = w;
  if (d.x.length > 1400) d.x = d.x.slice(0, 1400);
});
// ---------- Vectors of meaning (latent semantic analysis) ----------
// Words that keep company in the guide's texts end up close together: "orchestra" near "score" and "Adam" even in
// a text that never says "music". TF-IDF over the entries, then the strongest K directions of the entries' Gram
// matrix (Jacobi eigen-decomposition, exact for a corpus this size). Term vectors ship as int8 to keep it small.
const K = 32;
const toks = docs.map((d) => [...Array(3).fill(words(d.t)).flat(), ...words(d.x)]);
const dfm = new Map(); toks.forEach((t) => new Set(t).forEach((w) => dfm.set(w, (dfm.get(w) || 0) + 1)));
const vocab = [...dfm].filter(([, n]) => n >= 2 && n <= N * 0.5).sort((a, b) => b[1] - a[1]).slice(0, 2400).map(([w]) => w);
const vi = new Map(vocab.map((w, i) => [w, i])), V = vocab.length;
const idf = vocab.map((w) => Math.log(N / dfm.get(w)));
const A = toks.map((t) => {   // rows: entries; sparse map term index → weight, length 1
  const tf = new Map(); t.forEach((w) => { if (vi.has(w)) tf.set(vi.get(w), (tf.get(vi.get(w)) || 0) + 1); });
  const row = new Map(); let n2 = 0;
  tf.forEach((c, j) => { const v = (1 + Math.log(c)) * idf[j]; row.set(j, v); n2 += v * v; });
  const n = Math.sqrt(n2) || 1; row.forEach((v, j) => row.set(j, v / n)); return row;
});
const G = A.map((ri) => A.map((rj) => { let s = 0; ri.forEach((v, j) => { const w = rj.get(j); if (w) s += v * w; }); return s; }));
function jacobi(M) {   // symmetric eigen-decomposition: returns eigenvalues and eigenvectors (columns)
  const n = M.length, a = M.map((r) => r.slice()), v = a.map((_, i) => a.map((__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-12) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-12) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  return { val: a.map((r, i) => r[i]), vec: v };
}
const { val, vec } = jacobi(G);
const order = val.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]).slice(0, K);
const sig = order.map(([x]) => Math.sqrt(Math.max(x, 1e-9)));
// Entry i in the space: U_i * sigma. Term j: (A^T U sigma^-1)_j, so a query q maps to q·T and compares with entries.
const D = docs.map((_, i) => order.map(([, c], k) => vec[i][c] * sig[k]));
const T = Array.from({ length: V }, () => new Float32Array(K));
A.forEach((row, i) => row.forEach((w, j) => { for (let k = 0; k < K; k++) T[j][k] += w * vec[i][order[k][1]] / sig[k]; }));
let tmax = 0; T.forEach((r) => r.forEach((x) => { tmax = Math.max(tmax, Math.abs(x)); }));
const q8 = new Int8Array(V * K); T.forEach((r, j) => r.forEach((x, k) => { q8[j * K + k] = Math.round(x / tmax * 127); }));
docs.forEach((d, i) => { d.v = D[i].map((x) => +x.toFixed(4)); });
const lsa = { k: K, vocab, idf: idf.map((x) => +x.toFixed(3)), scale: tmax / 127, terms: Buffer.from(q8.buffer).toString('base64') };

writeFileSync(new URL('js/search-index.json', root), JSON.stringify({ built: new Date().toISOString().slice(0, 10), docs, lsa }));
console.log(`${docs.length} entries, ${V} terms, k ${K}:`, Object.entries(docs.reduce((a, d) => ((a[d.ch] = (a[d.ch] || 0) + 1), a), {})).map((e) => e.join(' ')).join(', '));
// Je suis le spectre d'une rose que tu portais hier au bal.
