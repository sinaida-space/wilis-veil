#!/usr/bin/env node
// Stamps the release version into version.json, every <span data-wv-version> across root HTML pages,
// and regenerates sitemap.xml lastmod dates from the release version date (YY.MM.DD.NN -> 20YY-MM-DD).
// Usage: node tools/stamp-version.mjs 26.12.19.03
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const verPath = join(root, 'version.json');
const current = JSON.parse(readFileSync(verPath, 'utf8')).version;
const version = (process.argv[2] || current || '').trim();
if (!version) throw new Error('stamp-version: missing version');

const dateMatch = version.match(/^(\d{2})\.(\d{2})\.(\d{2})\b/);
const releaseDate = dateMatch ? `20${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}` : new Date().toISOString().slice(0, 10);

writeFileSync(verPath, `${JSON.stringify({ version }, null, 2)}\n`);

const pages = [
  ...readdirSync(root).filter((f) => f.endsWith('.html')).sort().map((f) => join(root, f)),
  ...readdirSync(join(root, 'data/templates')).filter((f) => f.endsWith('.html')).sort().map((f) => join(root, 'data/templates', f)),
];
let changed = 0;
for (const full of pages) {
  const before = readFileSync(full, 'utf8');
  const after = before.replace(
    /<span data-wv-version>[^<]*<\/span>/g,
    `<span data-wv-version>${version}</span>`
  );
  if (after !== before) {
    writeFileSync(full, after);
    changed++;
  }
}

const smPath = join(root, 'sitemap.xml');
const smBefore = readFileSync(smPath, 'utf8');
const smAfter = smBefore.replace(/<lastmod>[^<]*<\/lastmod>/g, `<lastmod>${releaseDate}</lastmod>`);
if (smAfter !== smBefore) {
  writeFileSync(smPath, smAfter);
}

console.log(`Stamped version ${version} (${changed} HTML files updated, sitemap lastmod=${releaseDate})`);
