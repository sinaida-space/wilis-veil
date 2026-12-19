#!/usr/bin/env node
// Stamps the release version into version.json and every <span data-wv-version> across root HTML pages.
// Usage: node tools/stamp-version.mjs 26.12.19.03
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const verPath = join(root, 'version.json');
const current = JSON.parse(readFileSync(verPath, 'utf8')).version;
const version = (process.argv[2] || current || '').trim();
if (!version) throw new Error('stamp-version: missing version');

writeFileSync(verPath, `${JSON.stringify({ version }, null, 2)}\n`);

const pages = readdirSync(root).filter((f) => f.endsWith('.html')).sort();
let changed = 0;
for (const file of pages) {
  const full = join(root, file);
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
console.log(`Stamped version ${version} (${changed} HTML files updated)`);
