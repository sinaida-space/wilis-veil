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

// Read as text carries its prebuilt text, and that text matches the data.
const { render } = await import('./build-text.mjs');
const textPage = read('text.html');
check('text.html is prebuilt and current', render(textPage) === textPage ? [] : ['run: node tools/build-text.mjs']);

// The versions are not scored: a count of changes reads as a measurement the sources do not support.
check('no change scores', [...pages, ...scripts].flatMap((f) => (/Changes \$?\{?\w*\}? of|Changes \d+ of/.test(read(f)) ? [f] : [])));

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
