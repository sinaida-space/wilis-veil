// Builds the isolated GitHub Pages redirect, including no-script chapter entry points.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root));
const pages = execFileSync('git', ['ls-files', '*.html'], { cwd: root, encoding: 'utf8' })
  .trim().split('\n').filter((file) => !file.includes('/') && file !== '404.html');
const canonical = 'https://wilis-veil.sinaida.eu';
const outputs = new Map();
for (const page of [...pages, '404.html']) {
  const target = `${canonical}/${page === 'index.html' || page === '404.html' ? '' : page}`;
  outputs.set(page, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex, follow">
<meta name="color-scheme" content="dark">
<title>Wili’s Veil</title>
<link rel="canonical" href="${target}">
<link rel="icon" href="/wilis-veil/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/wilis-veil/redirect.css">
<noscript><meta http-equiv="refresh" content="0; url=${target}"></noscript>
<script src="/wilis-veil/redirect.js" defer></script>
</head>
<body>
<main>
  <h1>Wili’s<br>Veil</h1>
  <div class="invitation">
    <p>The story continues at&nbsp;a&nbsp;new&nbsp;address.</p>
    <a class="enter" data-destination href="${target}">Enter Wili’s Veil&nbsp;→</a>
    <p class="address"><a href="${canonical}/">https://wilis-veil.sinaida.eu/</a></p>
  </div>
</main>
<footer><a href="${canonical}/privacy.html">Privacy</a></footer>
</body>
</html>
`);
}
outputs.set('redirect.js', `// Only the legacy GitHub Pages origin may initiate a redirect.
(() => {
  if (location.origin !== 'https://sinaida-space.github.io') return;
  const prefix = '/wilis-veil/';
  const suffix = location.pathname.startsWith(prefix)
    ? location.pathname.slice(prefix.length)
    : location.pathname === '/wilis-veil' ? '' : null;
  if (suffix === null) return;
  const pages = new Set(${JSON.stringify(pages)});
  const known = suffix === '' || pages.has(suffix);
  const target = new URL('https://wilis-veil.sinaida.eu/');
  if (known) {
    target.pathname = suffix === 'index.html' ? '/' : '/' + suffix;
    target.search = location.search;
    target.hash = location.hash;
  }
  document.querySelector('[data-destination]').href = target.href;
  location.replace(target.href);
})();
`);
outputs.set('redirect.css', read('tools/legacy-redirect.css'));
outputs.set('Inter-var.woff2', read('fonts/Inter-var.woff2'));
outputs.set('OFL-inter.txt', read('fonts/OFL-inter.txt'));
outputs.set('favicon.svg', read('favicon.svg'));
outputs.set('.nojekyll', '');

const check = process.argv.includes('--check');
if (!check) mkdirSync(new URL('docs/', root), { recursive: true });
const errors = [];
for (const [file, content] of outputs) {
  const url = new URL(`docs/${file}`, root);
  if (check) {
    try { if (!readFileSync(url).equals(Buffer.from(content))) errors.push(file); }
    catch { errors.push(file); }
  } else writeFileSync(url, content);
}
if (check) {
  for (const file of readdirSync(new URL('docs/', root))) if (!outputs.has(file)) errors.push(file);
  if (errors.length) throw new Error(`Rebuild legacy redirects: ${errors.join(', ')}`);
}
console.log(`${check ? 'Checked' : 'Built'} ${outputs.size} isolated redirect files.`);

// Je suis le spectre d'une rose que tu portais hier au bal.
// Théophile Gautier, "Le Spectre de la rose", 1837 (La Comédie de la mort, 1838). Public domain.
