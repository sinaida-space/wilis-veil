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

const cleanText = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

function extractSources(block) {
  const seen = new Set(), out = [];
  for (const m of block.matchAll(/<p class="b101-src">([\s\S]*?)<\/p>/g)) {
    for (const a of m[1].matchAll(/<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
      const u = a[1].replace(/&amp;/g, '&');
      const t = cleanText(a[2]).replace(/\s*↗\s*$/, '').trim();
      if (!seen.has(u)) { seen.add(u); out.push({ t, u }); }
    }
  }
  return out;
}

function extractBodyParagraphs(block) {
  const withoutSrc = block.replace(/<p class="b101-src">[\s\S]*?<\/p>/g, '');
  return [...withoutSrc.matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/g)].map((m) => m[1].trim()).filter(Boolean);
}

function parseBallet101() {
  const raw = readFileSync(new URL('../ballet-101.html', import.meta.url), 'utf8');
  const steps = [];
  for (const m of raw.matchAll(/<li class="ev-step" id="([^"]+)"[^>]*>([\s\S]*?)<\/li>/g)) {
    const [, id, block] = m;
    const title = cleanText(block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1] || id);
    const lead = block.match(/<p class="ev-lead">([\s\S]*?)<\/p>/)?.[1]?.trim() || '';
    const cards = [...block.matchAll(/<div class="b101-i[^"]*">([\s\S]*?)<\/div>/g)].flatMap((c) => extractBodyParagraphs(c[1]));
    steps.push({ id, title, lead, paragraphs: cards, sources: extractSources(block) });
  }
  for (const m of raw.matchAll(/<section class="ev-coda" id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)) {
    const [, id, block] = m;
    const title = cleanText(block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1] || id);
    const lead = block.match(/<p class="ev-sub">([\s\S]*?)<\/p>/)?.[1]?.trim() || '';
    const entries = [...block.matchAll(/<li class="ev-r[^"]*">([\s\S]*?)<\/li>/g)].map((e) => {
      const b = e[1];
      const y = cleanText(b.match(/<p class="ev-y">([\s\S]*?)<\/p>/)?.[1] || '');
      const h = cleanText(b.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1] || '');
      const card = b.match(/<div class="b101-i[^"]*">([\s\S]*?)<\/div>/)?.[1] || '';
      return { y, h, paragraphs: extractBodyParagraphs(card) };
    });
    steps.push({ id, title, lead, entries, sources: extractSources(block) });
  }
  return steps;
}

export function render(page) {
  const a = page.indexOf(START), b = page.indexOf(END);
  if (a < 0 || b < a) throw new Error('text.html: build markers not found');
  return page.slice(0, a + START.length) + buildText({ ballet101: parseBallet101() }) + page.slice(b);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = new URL('../text.html', import.meta.url);
  const before = readFileSync(file, 'utf8'), after = render(before);
  if (after !== before) writeFileSync(file, after);
  console.log(after === before ? 'text.html is up to date' : 'text.html rebuilt');
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
