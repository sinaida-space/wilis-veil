// Print the public destinations used by the guide, preserving fragments for review.
// No network or dependency on the site's live deployment. Run node tools/list-links.mjs.
import { readFileSync, readdirSync } from 'node:fs';
import { sitePages } from './site.mjs';
const root = new URL('../', import.meta.url);
const files = [
  ...sitePages(),
  ...readdirSync(new URL('js/', root)).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f),
  'rights-register.json',
];
const links = new Map();
for (const file of files) {
  const pattern = file.endsWith('.html')
    ? /(?:href|src)="(https?:\/\/[^"]+)"/g
    : /["'`](https?:\/\/[^"'<>\s`]+)["'`]/g;
  for (const [, literal] of readFileSync(new URL(file, root), 'utf8').matchAll(pattern)) {
    const link = literal.replaceAll('&amp;', '&').replace(/\\n$/, '');
    // The text edition supplies the watch links for click-to-load video frames.
    if (link.includes('${') || ['www.w3.org', 'wilis-veil.sinaida.eu'].includes(new URL(link).hostname)) continue;
    if (!links.has(link)) links.set(link, new Set());
    links.get(link).add(file);
  }
}
const inventory = [...links.keys()].sort().map((url) => ({ url, files: [...links.get(url)].sort() }));
console.log(JSON.stringify(inventory, null, 2));
