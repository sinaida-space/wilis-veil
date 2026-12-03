// Basic checks for the static site, with no dependencies: run before every merge, and on every push (see
// .github/workflows/check.yml). Each check prints what it found; the run fails if any check fails.
// Run: node tools/check.mjs
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const path = (p) => new URL(p, root);
const read = (p) => readFileSync(path(p), 'utf8');
const pages = readdirSync(root).filter((f) => f.endsWith('.html'));
const scripts = readdirSync(path('js/')).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`);
let failed = 0;
function check(name, problems) {
  if (problems.length) { failed++; console.log(`✗ ${name}`); problems.slice(0, 20).forEach((p) => console.log(`    ${p}`)); }
  else console.log(`✓ ${name}`);
}

// Every script parses as a module.
check('scripts parse', scripts.flatMap((f) => {
  try { execFileSync(process.execPath, ['--input-type=module', '--check'], { input: read(f), stdio: ['pipe', 'pipe', 'pipe'] }); return []; }
  catch (e) { return [`${f}: ${String(e.stderr).split('\n').find((l) => /Error/.test(l)) || 'syntax error'}`]; }
}));

// Every JSON file parses.
check('JSON parses', ['js/search-index.json', 'js/plan-lines.json'].filter((f) => existsSync(path(f))).flatMap((f) => {
  try { JSON.parse(read(f)); return []; } catch (e) { return [`${f}: ${e.message}`]; }
}));

// Every local link and asset in the pages points at a file that exists, and every same-site anchor at an id.
const STATIC = new Set(['text.html', 'sources.html', 'privacy.html', 'ballet-101.html']);
const ids = new Map(pages.map((p) => [p, new Set([...read(p).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
check('local links resolve', pages.flatMap((p) => [...read(p).replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/\s(?:href|src)="([^"]+)"/g)]
  .map((m) => m[1]).filter((u) => !/^(https?:|mailto:|data:|javascript:|\/\/)/.test(u))
  .flatMap((u) => {
    const [file, hash] = u.split('#'), target = file.split('?')[0] || p;
    if (!existsSync(path(target))) return [`${p}: ${u} (no file)`];
    // Most pages build their ids at runtime (rooms, scenes, versions); the plain documents are checked by id.
    if (hash && STATIC.has(target) && !ids.get(target).has(decodeURIComponent(hash))) return [`${p}: ${u} (no id)`];
    return [];
  })));

// The menu says the same thing on every page.
const subs = new Map();
pages.forEach((p) => [...read(p).matchAll(/href="([^"]+)">([^<]+)<span class="mn-sub">([^<]+)<\/span>/g)].forEach(([, href, , sub]) => {
  if (!subs.has(href)) subs.set(href, new Map());
  subs.get(href).set(sub.trim(), [...(subs.get(href).get(sub.trim()) || []), p]);
}));
check('menu lines agree', [...subs].filter(([, m]) => m.size > 1).map(([href, m]) => `${href}: ${[...m].map(([s, ps]) => `“${s}” on ${ps.length} page(s)`).join(' vs ')}`));

// The text version carries its prebuilt text (importing the builder also sets up the stand-in browser the data needs), and that text matches the data.
const { render } = await import('./build-text.mjs');
const textPage = read('text.html');
check('text.html is prebuilt and current', render(textPage) === textPage ? [] : ['run: node tools/build-text.mjs']);

// The menu's chapters say what the navigation data says (js/nav-map.js), on every page.
const { CHAPTERS } = await import('../js/nav-map.js');
const norm = (x) => String(x).replace(/&nbsp;|\u00a0/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const known = new Set(CHAPTERS.flatMap((c) => [`${c.title}|${c.line}`, ...c.items.map((i) => `${i.t}|${i.s}`)]).map(norm));
check('menu chapters match the navigation data', pages.flatMap((p) => {
  const m = read(p).match(/<h3 class="mn-h">Chapters<\/h3>\s*<ul>([\s\S]*?)<\/ul>/);
  return m ? [...m[1].matchAll(/<a class="mn-a"[^>]*>([^<]+)<span class="mn-sub">· ([^<]+)<\/span>/g)]
    .map(([, title, sub]) => `${norm(title)}|${norm(sub)}`).filter((k) => !known.has(k)).map((k) => `${p}: “${k.replace('|', ' · ')}” is not in js/nav-map.js`) : [];
}));

// A count written in words matches what it counts: Ballet 101's steps.
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
check('counts in words match', (() => {
  const b = read('ballet-101.html'), said = norm(b.match(/class="toc-k">([^<]+)</)?.[1] || '').match(/in (\w+) steps/);
  const n = (b.match(/<span class="toc-n"/g) || []).length;
  return said && NUM.indexOf(said[1]) !== n ? [`ballet-101.html: “${said[1]} steps”, but the contents list ${n}`] : [];
})());

// Every version, story moment and change carries its source, and no text is empty.
const { VERSIONS } = await import('../js/versions.js');
const { BEATS, TURNS } = await import('../js/spine.js');
const { changesOf } = await import('../js/deviation.js');
const hasSrc = (list) => Array.isArray(list) && list.length && list.every((x) => x && x.t);
check('checked cards name a source', [
  ...VERSIONS.flatMap((v) => [
    ...['name', 'place', 'year', 'maker', 'why', 'symbols', 'design'].filter((k) => !norm(v[k] || '')).map((k) => `version ${v.id}: empty ${k}`),
    ...(hasSrc(v.sources) && v.sources.every((x) => x.u) ? [] : [`version ${v.id}: a source without a link`]),
    ...changesOf(v.id).filter((c) => !norm(c.text) || !hasSrc(c.src)).map((c) => `version ${v.id}: change “${c.name}” lacks text or source`),
  ]),
  ...BEATS.filter((b) => !norm(b.text) || !hasSrc(b.src)).map((b) => `story moment ${b.key}: lacks text or source`),
  ...TURNS.filter((t) => !VERSIONS.some((v) => v.id === t.v)).map((t) => `turn at ${t.beat}: unknown version ${t.v}`),
]);

// The versions are not scored: a count of changes reads as a measurement the sources do not support.
check('no change scores', [...pages, ...scripts].flatMap((f) => (/Changes \$?\{?\w*\}? of|Changes \d+ of/.test(read(f)) ? [f] : [])));

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
