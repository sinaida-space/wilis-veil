// Builds js/plan-lines.json: the ground plan of the Salle Le Peletier as the site draws it on its plan page,
// taken from the building model in js/peletier.js (every line seen from above), for the navigation prototype G.
// Run: node tools/build-plan.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync(new URL('../js/peletier.js', import.meta.url), 'utf8');
const head = src.slice(src.indexOf('const lerp'), src.indexOf('// Each vertex: position'));
const at = src.indexOf('function build(lite)');
let i = src.indexOf('{', at), depth = 0;
for (; i < src.length; i++) { if (src[i] === '{') depth++; else if (src[i] === '}' && --depth === 0) break; }
const { L } = new Function(`${head}\n${src.slice(at, i + 1)}\nreturn build(false);`)();

// Each line: 16 numbers (x y z nx ny nz ink group, twice). Seen from above: x across, z along the axis.
const segs = new Map();
for (let k = 0; k < L.length; k += 16) {
  const a = [L[k], L[k + 2]], b = [L[k + 8], L[k + 10]], ink = L[k + 6];
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) continue;          // a vertical edge, a point from above
  const r = (v) => Math.round(v * 10) / 10, s = [r(a[0]), r(a[1]), r(b[0]), r(b[1])];
  const key = s[0] < s[2] || (s[0] === s[2] && s[1] <= s[3]) ? s.join() : [s[2], s[3], s[0], s[1]].join();
  segs.set(key, Math.max(segs.get(key) || 0, Math.round(ink * 100) / 100));
}
const out = [...segs].map(([k, ink]) => [...k.split(',').map(Number), ink]);
const xs = out.flatMap((s) => [s[0], s[2]]), zs = out.flatMap((s) => [s[1], s[3]]);
const box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
writeFileSync(new URL('../js/plan-lines.json', import.meta.url), JSON.stringify({ box, segs: out }));
console.log(out.length, 'segments, box', box);
// Je suis le spectre d'une rose que tu portais hier au bal.
