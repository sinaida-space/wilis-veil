// Basic checks for the static site, with no dependencies: run before every merge, and on every push (see
// .github/workflows/check.yml). Each check prints what it found; the run fails if any check fails.
// Run node tools/build.mjs once after checkout, then node tools/check.mjs.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { file as path, read, root as rootDir, sitePages, tracked } from './site.mjs';

// Validate generated and embedded content through the same pipeline that publishes it.
try {
  execFileSync(process.execPath, ['tools/build.mjs', '--check'], { cwd: rootDir, stdio: 'inherit' });
} catch {
  process.exit(1);
}

const pages = sitePages();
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
  catch (e) { return [`${f}: ${String(e.stderr).split('\n').find((l) => /Error/.test(l)) || e.message}`]; }
}));

check('JSON parses', ['js/search-index.json', 'js/plan-lines.json', 'downloads/giselle.json'].flatMap((f) => {
  try { JSON.parse(read(f)); return []; } catch (e) { return [`${f}: ${e.message}`]; }
}));

// Every local link and asset in the pages points at a file that exists, and every same-site anchor at an id.
// Include routes built by the client as well as fragments rendered in HTML.
await import('./build-text.mjs'); // DOM stand-ins for the interactive modules.
const { VERSIONS } = await import('../js/versions.js');
const { PRISMS } = await import('../js/prisms.js');
const { TITLES } = await import('../js/scenes.js');
const { BEHIND, PRIMARY } = await import('../js/more.js');
const { GROUPS } = await import('../js/atlas.js');
const { lightingSlugs } = await import('../js/light.js');
const { LAYERS } = await import('../js/layers.js');
const { CHARACTERS } = await import('../js/through-veil-data.js');
const routes = {
  'theatre.html': [...TITLES.map((_, i) => 'scene-' + (i + 1)),
    ...LAYERS.flatMap(l => l.scenes.map(s => 'scene-' + (s + 1) + '/' + l.id))],
  'through-the-veil.html': CHARACTERS.map(c => c.id),
  'versions.html': [...VERSIONS.map((v) => 'v-' + v.id), ...PRISMS.map((v) => 'compare-' + v.key)],
  'walk.html': ['hall', 'rue', 'pit', 'backstage', 'lifar', 'archive', 'act1', 'act2',
    ...[...BEHIND, ...PRIMARY].map((s) => 'essay-' + s.id),
    ...lightingSlugs().map((slug) => 'backstage/' + slug)],
  'auditorium.html': ['aud-hall', ...GROUPS.map((g) => 'aud-' + g.id)],
  'pit.html': [...read('js/pit.js').matchAll(/id: '(pit-[a-z-]+)'/g)].map((m) => m[1]),
};
const ids = new Map(pages.map((p) => [p, new Set([...read(p).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
for (const [file, fragments] of Object.entries(routes)) {
  for (const fragment of fragments) ids.get(file).add(fragment);
}
check('local links resolve', pages.flatMap((p) => [...read(p).replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/\s(?:href|src)="([^"]+)"/g)]
  .map((m) => m[1]).filter((u) => !/^(https?:|mailto:|data:|javascript:|\/\/)/.test(u))
  .flatMap((u) => {
    const [file, hash] = u.split('#'), target = file.split('?')[0] || p;
    if (!existsSync(path(target))) return [`${p}: ${u} (no file)`];
    if (hash && ids.has(target) && !ids.get(target).has(decodeURIComponent(hash))) return [`${p}: ${u} (no id)`];
    return [];
  })));

// Verify native WebP dimensions directly, without installing an image decoder in CI.
// The archival inputs and derived geometry must be the same version of the scan.
const { plates } = await import('../js/plates.js');
const { FIGURES } = await import('../js/nav-map.js');
const { createHash } = await import('node:crypto');
function webpSize(data) {
  const format = data.toString('ascii', 12, 16);
  if (format === 'VP8 ') return [data.readUInt16LE(26) & 16383, data.readUInt16LE(28) & 16383];
  if (format === 'VP8L') {
    const n = data.readUInt32LE(21);
    return [(n & 16383) + 1, ((n >>> 14) & 16383) + 1];
  }
  if (format === 'VP8X') return [data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1];
  throw new Error('Unrecognised WebP');
}
const reg = JSON.parse(read('rights-register.json'));
const assets = new Map(reg.assets.map(a => [a.file, a]));
check('each projected print uses its own registered, full-size Marigold map', (() => {
  const hash = data => createHash('sha256').update(data).digest('hex');
  const problems = [];
  for (const [id, {src, depth, ref}] of Object.entries(plates)) {
    const entry = assets.get(depth), parent = assets.get(src);
    if (!ids.get('sources.html').has(ref) || !ids.get('sources.html').has('depth-' + id)) problems.push('Missing plate reference for ' + id);
    if (!entry || !parent || entry.derivativeProcessing !== 'depth-map-marigold-v1-0' ||
        entry.sourceUrl !== parent.sourceUrl || !parent.archiveConfidence?.startsWith('confirmed-')) {
      problems.push('Check the source and rights for ' + depth);
      continue;
    }
    try {
      const photo = readFileSync(path(src)), relief = readFileSync(path(depth));
      if (String(webpSize(photo)) !== String(webpSize(relief))) problems.push('Dimensions differ at ' + depth);
      if (depth.startsWith('assets/depth/') &&
          (src !== entry.derivedFrom || hash(photo) !== entry.sourceSha256 || hash(relief) !== entry.sha256)) {
        problems.push('Review the scan and regenerate the map at ' + depth);
      }
    } catch (e) { problems.push(e.message); }
  }
  for (const f of Object.values(FIGURES)) {
    if (!Object.values(plates).some(p => p.src === f.src && p.depth === f.depth)) problems.push('Missing chapter map for ' + f.name);
  }
  return problems;
})());

// The index and suggested visits contain real, shareable URLs, including scene notes and cast entries.
const { journeys } = await import('../js/journeys.js');
const search = JSON.parse(read('js/search-index.json'));
check('guide visits, search and bookmarks use known destinations', [
  ...journeys.flatMap((j,i) => j.steps.reduce((n, step) => n + step[3], 0) === [15,30,60][i] ? [] : ['Check duration of ' + j.title]),
  ...[...search.map(row => row.href), ...journeys.flatMap(j => j.steps.map(step => step[0]))].flatMap(href => {
    const [page, anchor] = href.split('#');
    return ids.has(page) && (!anchor || ids.get(page).has(anchor)) ? [] : ['Check guide destination ' + href];
  }),
  ...TITLES.flatMap((title, i) => {
    const href = 'scorebook.html#stop-' + (i + 1);
    return search.find(row => row.href === href)?.t === title ? [] : ['Check search title for ' + href];
  }),
  ...search.filter(r => !r.t || /\[object Object\]|\bundefined\b/.test(r.t + r.w + r.x)).map(r => 'Check indexed text at ' + r.href),
]);
// Publication links, stable references and language filters share the same list.
const guide = read('sources.html').split('id="reading-by-topic">')[1]?.split('<h2')[0] || '';
const readings = [...guide.split('<h3 id="reading-paris"').at(-1).matchAll(/<li\b([^>]*)>([\s\S]*?)<\/li>/g)];
const readingIds = new Set(), readingUrls = new Set();
const readingIssues = [];
if (!readings.length || !guide.includes('These ' + readings.length + ' readings')) readingIssues.push('Check the advertised reading count');
for (const [, attrs, entry] of readings) {
  const id = attrs.match(/id="(reading-[a-z0-9-]+)"/)?.[1];
  const url = entry.match(/<a href="(https:\/\/[^"]+)"/)?.[1]?.split('#')[0];
  if (!id || readingIds.has(id) || !/data-language="[A-Za-z]+"/.test(attrs)) readingIssues.push('Invalid reading attributes ' + attrs);
  if (!url || readingUrls.has(url)) readingIssues.push('Missing or repeated publication for ' + id);
  readingIds.add(id);
  readingUrls.add(url);
}
check('readings have unique references, publication links and language labels', readingIssues);

const { studies } = await import('../js/studies.js');
const { studyLinks } = await import('../js/versions.js');
check('production studies and interviews appear on their own pages', [
  ...studies.flatMap((s) => [s, ...s.kids].flatMap(({ id }) =>
    [s.owner, 'text'].filter((f) => !ids.get(f + '.html').has(id)).map((f) => f + '.html missing #' + id))),
  ...Object.entries(studyLinks).filter(([id, [hash]]) =>
    !VERSIONS.some((v) => v.id === id) || !ids.get('versions.html').has(hash)).map(([id]) => 'Bad study link for ' + id),
]);

// Registry of required sections and key headings in text.html so major content cannot silently drop out.
const REQUIRED_TEXT_IDS = [
  'ballet-101', 'b101-what', 'b101-french', 'b101-seat', 'b101-notation', 'b101-house', 'b101-history', 'b101-theatres',
  'act1', 'act2', 'choices', 'theatre', 'light', 'atlas', 'versions', 'giselles',
  'khan', 'retellings', 'rehearsal', 'primary', 'behind', 'smith', 'lifar', 'layers-h', 'sources',
];
check('text.html covers required sections', REQUIRED_TEXT_IDS.filter((id) => !ids.get('text.html').has(id)).map((id) => `text.html: missing #${id}`));

// The menu's chapters say what the navigation data says (js/nav-map.js), on every page.
const { CHAPTERS } = await import('../js/nav-map.js');
const norm = (x) => String(x).replace(/&nbsp;|\u00a0/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
// A count written in words matches what it counts: Ballet 101's steps.
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
check('counts in words match', (() => {
  const b = read('ballet-101.html'), said = norm(b.match(/class="toc-k">([^<]+)</)?.[1] || '').match(/in (\w+) steps/);
  const n = (b.match(/<span class="toc-n"/g) || []).length;
  return said && NUM.indexOf(said[1]) !== n ? [`ballet-101.html: “${said[1]} steps”, but the contents list ${n}`] : [];
})());

// Every version, story moment and change carries its source, and no text is empty.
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
const EXPECTED_CHAPTERS = ['basics', 'premiere', 'music', 'scenes', 'versions', 'readings'];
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
    if (!m) { problems.push(`${p}: missing menu`); continue; }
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
  const expected = CHAPTERS.flatMap((c) => c.items.map((it) => norm(`${it.href}|${it.t} · ${it.s}`)));
  const actual = [...base.block.matchAll(/<a class="mn-a" href="([^"]+)">([\s\S]*?)<\/a>/g)]
    .map(([, href, label]) => `${href}|${stripHtml(label)}`);
  if (actual.length !== expected.length) problems.push(`${base.p}: expected ${expected.length} chapter links, got ${actual.length}`);
  expected.forEach((entry, i) => { if (actual[i] !== entry) problems.push(`${base.p}: expected ${entry}, got ${actual[i]}`); });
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

// Every local .html link in llms.txt and sitemap.xml exists on disk, and all content pages appear in sitemap.xml.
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
  for (const file of pages) {
    if (/<meta name="robots" content="noindex/.test(read(file))) continue;
    if (!seen.has(file)) problems.push(`sitemap.xml: missing ${file}`);
  }
  return problems;
})());

// Extensionless addresses redirect permanently to their .html pages (Cloudflare Workers Static Assets _redirects).
check('_redirects matches sitemap.xml', (() => {
  if (!existsSync(path('_redirects'))) return ['missing _redirects'];
  const problems = [];
  const sm = read('sitemap.xml');
  const expected = new Set(
    [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((m) => new URL(m[1].trim()).pathname)
      .filter((p) => p !== '/' && /\.html$/i.test(p))
      .map((p) => `${p.slice(0, -5)} ${p} 301`)
  );
  const seen = new Set();
  for (const raw of read('_redirects').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    const normLine = parts.join(' ');
    if (parts.length !== 3 || parts[2] !== '301' || `${parts[0]}.html` !== parts[1]) {
      problems.push(`_redirects: unexpected rule "${line}"`);
      continue;
    }
    if (seen.has(normLine)) problems.push(`_redirects: duplicate rule "${normLine}"`);
    seen.add(normLine);
    if (!expected.has(normLine)) problems.push(`_redirects: extra rule not in sitemap.xml: "${normLine}"`);
  }
  for (const rule of expected) {
    if (!seen.has(rule)) problems.push(`_redirects: missing rule "${rule}"`);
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

// Machine-readable rights register covers every tracked asset in archive/ and assets/,
// and every picture and recording in on-watching/.
check('rights-register.json covers all tracked assets', (() => {
  const files = [...tracked('archive/', 'assets/'), ...tracked('on-watching/').filter(f => /\.(webp|jpe?g|png|avif|m4a|mp3|ogg|mp4|webm)$/.test(f))];
  const required = ['file', 'source', 'author', 'rightsStatus', 'euLegalBasis', 'usLegalBasis', 'territory', 'attribution', 'derivativeProcessing'];
  const problems = [];
  if (assets.size !== reg.assetCount || reg.assets.length !== assets.size || files.length !== assets.size) {
    problems.push('Check the rights register count and duplicate or retired entries');
  }
  const counts = new Map();
  for (const item of reg.assets) counts.set(item.archiveConfidence, (counts.get(item.archiveConfidence) || 0) + 1);
  if (counts.size !== Object.keys(reg.confidenceSummary).length ||
      [...counts].some(([name, count]) => reg.confidenceSummary[name] !== count)) {
    problems.push('Update the rights register confidence summary');
  }
  for (const f of files) {
    const item = assets.get(f);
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

check('Cloudflare isolation', read('.assetsignore').split(/\r?\n/).includes('docs')
  ? [] : ['docs must stay excluded from Cloudflare assets']);

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
