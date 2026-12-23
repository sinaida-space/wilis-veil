// Basic checks for the static site, with no dependencies: run before every merge, and on every push (see
// .github/workflows/check.yml). Each check prints what it found; the run fails if any check fails.
// Run: node tools/check.mjs
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const rootDir = fileURLToPath(root);
const path = (p) => new URL(p, root);
const read = (p) => readFileSync(path(p), 'utf8');
const pages = (() => {
  try {
    return execFileSync('git', ['ls-files', '*.html'], { cwd: rootDir, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
      .trim().split(/\r?\n/).filter((f) => f && !f.includes('/') && f.endsWith('.html'));
  } catch {
    return readdirSync(root).filter((f) => f.endsWith('.html') && f !== 'dither-demo.html');
  }
})();
const scripts = readdirSync(path('js/')).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`);
const styles = readdirSync(path('css/')).filter((f) => f.endsWith('.css')).map((f) => `css/${f}`);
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

// Registry of required sections and key headings in text.html so major content cannot silently drop out.
const REQUIRED_TEXT_IDS = [
  'ballet-101', 'b101-what', 'b101-french', 'b101-seat', 'b101-history', 'b101-theatres',
  'act1', 'act2', 'choices', 'theatre', 'light', 'atlas', 'versions', 'giselles',
  'primary', 'behind', 'smith', 'lifar', 'sources',
];
check('text.html covers required sections', REQUIRED_TEXT_IDS.filter((id) => !ids.get('text.html').has(id)).map((id) => `text.html: missing #${id}`));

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

// Every page with #menu shares the exact same link hrefs and labels, covering all six chapters.
const EXPECTED_CHAPTERS = ['basics', 'scenes', 'music', 'premiere', 'versions', 'readings'];
const stripHtml = (s) => norm(String(s).replace(/<[^>]+>/g, ' '));
check('menu parity across pages', (() => {
  const problems = [];
  if (CHAPTERS.map((c) => c.id).join(',') !== EXPECTED_CHAPTERS.join(',')) {
    problems.push(`CHAPTERS ids mismatch: ${CHAPTERS.map((c) => c.id).join(', ')}`);
  }
  const menus = [];
  for (const p of pages) {
    const html = read(p);
    const m = html.match(/<div id="menu"[\s\S]*?<footer class="mn-foot">[\s\S]*?<\/footer>\s*<\/div>\s*<\/div>/);
    if (!m) continue;
    const links = [...m[0].matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
      .map(([, href, label]) => `${href}|${stripHtml(label)}`);
    menus.push({ p, block: m[0], links });
  }
  if (!menus.length) return ['no pages contain <div id="menu"'];
  const base = menus[0];
  for (const m of menus.slice(1)) {
    if (m.links.length !== base.links.length || m.links.some((x, i) => x !== base.links[i])) {
      problems.push(`${m.p}: menu links differ from ${base.p}`);
    }
  }
  const navBlock = base.block.match(/<nav class="mn-nav"[\s\S]*?<\/nav>/);
  const navText = navBlock ? stripHtml(navBlock[0]) : '';
  for (const c of CHAPTERS) {
    const title = norm(c.title);
    if (!navText.includes(title)) problems.push(`menu missing chapter ${c.id} (${title})`);
  }
  return problems;
})());

// Every tracked HTML page carries a Content-Security-Policy and strict-origin-when-cross-origin referrer policy.
check('CSP and referrer meta tags', pages.flatMap((p) => {
  const html = read(p);
  const missing = [];
  if (!/<meta\s+http-equiv="Content-Security-Policy"/i.test(html)) missing.push(`${p}: missing Content-Security-Policy meta`);
  if (!/<meta\s+name="referrer"\s+content="strict-origin-when-cross-origin"/i.test(html)) missing.push(`${p}: missing strict-origin-when-cross-origin referrer meta`);
  return missing;
}));

// Every local .html link in llms.txt and sitemap.xml exists on disk, and all 12 content pages appear in sitemap.xml.
const CONTENT_PAGES = ['index', 'walk', 'theatre', 'auditorium', 'pit', 'through-the-veil', 'versions', 'giselles', 'ballet-101', 'another', 'gramophone', 'sources', 'text', 'privacy'];
check('llms.txt and sitemap.xml resolve', (() => {
  const problems = [];
  const llms = read('llms.txt');
  const llmsLinks = new Set([...llms.matchAll(/\b([a-z0-9-]+\.html)\b/gi)].map((m) => m[1]));
  for (const f of llmsLinks) if (!existsSync(path(f))) problems.push(`llms.txt: ${f} not found`);

  const sm = read('sitemap.xml');
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const seen = new Set();
  for (const loc of locs) {
    const file = loc.endsWith('/') ? 'index.html' : loc.split('/').pop();
    if (!/\.html$/i.test(file)) continue;
    seen.add(file);
    if (!existsSync(path(file))) problems.push(`sitemap.xml: ${file} not found`);
  }
  for (const name of CONTENT_PAGES) {
    const file = `${name}.html`;
    if (!seen.has(file)) problems.push(`sitemap.xml: missing ${file}`);
  }
  return problems;
})());

// Every CSS file has balanced braces outside comments and quoted strings.
check('CSS brace balance', styles.flatMap((f) => {
  const s = read(f);
  let depth = 0, quote = '', inComment = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i], n = s[i + 1];
    if (inComment) { if (c === '*' && n === '/') { inComment = false; i++; } continue; }
    if (quote) { if (c === '\\') { i++; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '*') { inComment = true; i++; continue; }
    if (c === '\'' || c === '"') { quote = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth < 0) return [`${f}: unexpected closing brace`]; }
  }
  if (inComment) return [`${f}: unclosed comment`];
  if (quote) return [`${f}: unclosed string`];
  return depth === 0 ? [] : [`${f}: unclosed brace(s) (depth ${depth})`];
}));

// Every version stamp across HTML pages matches version.json, and sitemap.xml lastmod matches the release date.
check('version stamps and sitemap lastmod match version.json', (() => {
  const { version } = JSON.parse(read('version.json'));
  const problems = [];
  if (!version) return ['version.json: missing version'];
  for (const p of pages) {
    const html = read(p);
    const stamps = [...html.matchAll(/<span data-wv-version>([^<]*)<\/span>/g)];
    if (!stamps.length) problems.push(`${p}: missing <span data-wv-version>`);
    for (const [, v] of stamps) {
      if (v !== version) problems.push(`${p}: version "${v}" differs from version.json "${version}"`);
    }
  }
  const m = version.match(/^(\d{2})\.(\d{2})\.(\d{2})\b/);
  if (m) {
    const expectedDate = `20${m[1]}-${m[2]}-${m[3]}`;
    const sm = read('sitemap.xml');
    const mods = [...sm.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((x) => x[1].trim());
    if (!mods.length || mods.some((d) => d !== expectedDate)) {
      problems.push(`sitemap.xml: lastmod should match release date ${expectedDate} (run: node tools/stamp-version.mjs)`);
    }
  }
  return problems;
})());

// Machine-readable rights register covers every tracked asset in archive/ and assets/.
check('rights-register.json covers all tracked assets', (() => {
  if (!existsSync(path('rights-register.json'))) return ['rights-register.json not found'];
  let reg;
  try { reg = JSON.parse(read('rights-register.json')); }
  catch (e) { return [`rights-register.json: ${e.message}`]; }
  const map = new Map((reg.assets || []).map((a) => [a.file, a]));
  let tracked = [];
  try {
    tracked = execFileSync('git', ['ls-files', 'archive/', 'assets/'], { cwd: rootDir, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
      .trim().split(/\r?\n/).filter(Boolean);
  } catch { return []; }
  const required = ['file', 'source', 'author', 'rightsStatus', 'euLegalBasis', 'usLegalBasis', 'territory', 'attribution', 'derivativeProcessing'];
  const problems = [];
  for (const f of tracked) {
    const item = map.get(f);
    if (!item) { problems.push(`missing entry for ${f}`); continue; }
    for (const k of required) if (!item[k]) problems.push(`${f}: missing ${k}`);
  }
  return problems;
})());

// Index accessibility fundamentals: <main>, accessible <h1>, <noscript> fallback, and iframe title.
check('index.html accessibility fundamentals', (() => {
  const html = read('index.html');
  const problems = [];
  if (!/<main\b/.test(html)) problems.push('index.html: missing <main>');
  if (/<h1[^>]*aria-hidden="true"/.test(html)) problems.push('index.html: <h1> must not be aria-hidden="true"');
  if (!/<noscript>[\s\S]*text\.html[\s\S]*<\/noscript>/.test(html)) problems.push('index.html: missing <noscript> fallback linking to text.html');
  if (!/<iframe[^>]*class="nv-page"[^>]*title="[^"]+"/.test(html)) problems.push('index.html: iframe.nv-page missing title attribute');
  const robots = read('robots.txt');
  const wildcards = robots.match(/^User-agent:\s*\*/gm) || [];
  if (wildcards.length > 1) problems.push('robots.txt: multiple User-agent: * blocks');
  return problems;
})());

check('legacy redirect generation and Cloudflare isolation', (() => {
  const problems = [];
  try { execFileSync(process.execPath, ['tools/build-legacy.mjs', '--check'], { cwd: rootDir, stdio: 'pipe' }); }
  catch { problems.push('run: node tools/build-legacy.mjs'); }
  if (!read('.assetsignore').split(/\r?\n/).includes('docs')) problems.push('docs must stay excluded from Cloudflare assets');
  return problems;
})());

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
