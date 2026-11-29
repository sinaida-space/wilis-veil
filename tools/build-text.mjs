// Writes the Read as text page ahead of time: js/text-build.js turns the site's own modules into HTML, and the
// result goes into text.html between the build markers, so the page reads in full without scripts.
// The modules expect a browser, so a minimal stand-in for one is set up first; nothing in it renders.
// Run: node tools/build-text.mjs   (tools/check.mjs fails when text.html is out of date)
import { readFileSync, writeFileSync } from 'node:fs';

const noop = () => {};
const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : any), apply: () => any, construct: () => any });
Object.assign(globalThis, {
  window: globalThis,
  document: { readyState: 'loading', addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => any, documentElement: any, body: any },
  location: { hash: '', pathname: '/text.html', search: '' },
  matchMedia: () => ({ matches: false, addEventListener: noop }),
  localStorage: { getItem: () => null, setItem: noop },
  addEventListener: noop, requestAnimationFrame: noop,
});

const { buildText } = await import('../js/text-build.js');
export const START = '<!-- built by tools/build-text.mjs -->', END = '<!-- end of built text -->';

export function render(page) {
  const a = page.indexOf(START), b = page.indexOf(END);
  if (a < 0 || b < a) throw new Error('text.html: build markers not found');
  return page.slice(0, a + START.length) + buildText() + page.slice(b);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = new URL('../text.html', import.meta.url);
  const before = readFileSync(file, 'utf8'), after = render(before);
  if (after !== before) writeFileSync(file, after);
  console.log(after === before ? 'text.html is up to date' : 'text.html rebuilt');
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
