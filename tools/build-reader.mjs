// node tools/build-reader.mjs [--check]
// Assemble the portable edition from the same static HTML a script-free visitor reads.
// No network access, browser, package installation or system fonts are needed to build.
import { readFileSync } from 'node:fs';
import { exhibitionBody, file, publish, read } from './site.mjs';
import { editions } from '../js/editions.js';

const site = 'https://wilis-veil.sinaida.eu/';
const destination = 'downloads/giselle.html';
const exhibitions = ['evening', 'gestures', 'lineage', 'wilis', 'premiere', 'scorebook', 'perspectives', 'table'];
if (editions.length !== exhibitions.length || editions.some(e => !exhibitions.includes(e.slug))) {
  throw Error('Update the reading order for the exhibitions in tools/build-reader.mjs');
}
const ids = html => [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const label = html => html.replace(/<span class="src-tag[^"]*">[^<]*<\/span>/g, '').replaceAll('<br>', ' ').replace(/<[^>]*>/g, '').trim();
const chapter = (id, title) => `<a href="#${id}">${title}</a>`;
const list = links => `<ul>${links.map(link => `<li>${link}</li>`).join('\n')}</ul>`;

function data(path) {
  const format = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2' }[path.split('.').at(-1)];
  if (!format || !/^(?:fonts|tools\/reader|archive|assets)\//.test(path) || path.includes('..')) {
    throw new Error(`Expected a local reader asset, got ${path}`);
  }
  return `data:${format};base64,${readFileSync(file(path)).toString('base64')}`;
}

function fonts() {
  const faces = { Inter: 'fonts/Inter-var.woff2' };
  for (const name of ['Cyrillic', 'Hebrew', 'JP', 'KR', 'SC', 'TC']) {
    faces[name] = `fonts/NotoSans-${name}.woff2`;
  }
  return Object.entries(faces).map(([name, path]) =>
    `@font-face { font-family: "${name}"; font-weight: ${name === 'Inter' ? '100 900' : '400'}; src: url("${data(path)}") format("woff2"); }`
  ).join('\n');
}

// These fragments use paired tags. Skip controls and their descendants, including
// the nested controls in the manuscript viewer, without trimming neighbouring prose.
function staticContent(html) {
  const skip = /^(?:button|canvas|script|search|select|style|textarea|output)$/;
  const single = /^(?:br|hr|img|input|source|wbr)$/;
  const hidden = [];
  const content = html.replace(/<!--[\s\S]*?-->|<\/?([a-z][\w-]*)\b(?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+/gi, (token, tag) => {
    if (!tag) return hidden.length || token.startsWith('<!--') ? '' : token;
    if (token.startsWith('</')) {
      if (!hidden.length) return token;
      if (tag === hidden.at(-1)) hidden.pop();
      return '';
    }
    if (hidden.length || skip.test(tag) || tag === 'input' || /\shidden(?=[\s=>])/.test(token)) {
      if (!single.test(tag) && !token.endsWith('/>')) hidden.push(tag);
      return '';
    }
    return token;
  });
  if (hidden.length) throw new Error(`Unclosed interactive element <${hidden.at(-1)}>`);
  return content
    .replace(/<nav class="sb-step"[^>]*>([\s\S]*?)<\/nav>/g, '<div class="sb-step">$1</div>')
    .replace(/<details\b([^>]*)>/g, '<div$1>').replaceAll('</details>', '</div>')
    .replace(/<summary\b([^>]*)>/g, '<h4$1>').replaceAll('</summary>', '</h4>')
    .replace(/<label\b[^>]*>/g, '<div>').replaceAll('</label>', '</div>')
    .replace(/\s(?:loading|target|aria-live|tabindex|style)="[^"]*"/g, '');
}

const text = read('text.html').split('<!-- built by tools/build-text.mjs -->')[1]?.split('<!-- end of built text -->')[0];
if (!text?.includes('<div class="txt-chapters">')) throw new Error('Run node tools/build-text.mjs first');
const original = text.slice(text.indexOf('<section ')).trim().replace(/<\/div>$/, '');
const sources = read('sources.html').match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
const entry = /<li id="(reading-[^"]+)" data-language="([^"]+)"[^>]*>/g;
const readings = [...sources.matchAll(entry)];
if (!readings.length) throw new Error('No reading guide found in sources.html');

const pages = new Map();
function add(name, html) {
  const content = staticContent(html);
  pages.set(name, { content, anchors: new Set(ids(content)) });
}
add('text', original);
for (const name of exhibitions) {
  const path = name + '.html';
  const source = exhibitionBody(path);
  // A printed programme is a separate, personalised download. Include both short visits
  // here and keep the interactive builder's URL for readers who want the fold-out.
  const exhibition = name === 'evening'
    ? '<h1>Your evening with Giselle</h1>' + source.slice(source.indexOf('<section class="ev-before"'), source.indexOf('<section id="programme"'))
      .replace(/<a class="ev-link" href="#programme">.*?<\/a>/, '<a href="evening.html#programme">Make a programme online ↗</a>') +
      source.slice(source.indexOf('<section class="ev-after"'))
    : source;
  const body = exhibition
    .replace('<ol class="wl-forms">', '<h2>Seven formations</h2><ol class="wl-forms">')
    // Keep instructions for the movable plates and the baton next to their online tools.
    .replace('Choose a&nbsp;detail to&nbsp;move closer, then drag the&nbsp;plate.', `<a href="${site}wilis.html#costume">$&</a>`)
    .replace('Lighting modes', `<a href="${site}table.html#light-table">Lighting modes</a>`)
    .replace('Turn it&nbsp;over, open it&nbsp;and draw out the disc.', `<a href="${site}scorebook.html#sleeve">$&</a>`)
    .replace('Move the baton', `<a href="${site}scorebook.html#desk">Move the baton</a>`)
    // The plate on paper shows the moonlit stage. Do not pack the two unused sets.
    .replace(/<image class="pr-backdrop pr-(?:village|dawn)"[^>]*\/>/g, '')
    // The catalogue links can enlarge each local scan by targeting the embedded plate.
    .replace(/<a class="mt-thumb" href="(?:assets|archive)\/[^"]+"([^>]+)>\s*<img src="([^"]+)"/g,
      (_, attrs, src) => {
        const id = 'plate-' + src.split('/').at(-1).split('.')[0];
        return `<a class="mt-thumb" href="#${id}"${attrs}><img id="${id}" src="${src}"`;
      });
  if (!/<h1\b/.test(body)) throw new Error(`No title in ${path}`);
  add(name, body.replace(/<(\/?)h([1-5])\b/g, (_, close, level) => `<${close}h${Number(level) + 1}`));
}
add('sources', sources
  .replace(/<h1\b[^>]*>Sources<\/h1>/, '<h2 id="overview">Sources</h2>')
  .replace(/<h2 class="print">([\s\S]*?)<\/h2>/g, (_, heading) => {
    const slug = label(heading).toLowerCase().replace(/&nbsp;/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
    return `<h2 id="${slug}">${heading}</h2>`;
  })
  .replace(/Open a permalink to copy [^.]+\./, 'The language of publication appears beside each entry.')
  .replace(entry, '$&<span class="language">$2</span> '));

// Read all destinations before rewriting any links. The same identifier can occur
// on several pages. Only destinations available here should become local links.
function href(from, url) {
  if (/^(?:https?:|mailto:)/i.test(url)) return url;
  const path = url.replace(/^\.?\//, '');
  const [page, hash] = path.split('#');
  const target = page ? page.replace(/\.html$/, '') : from;
  const local = pages.get(target);
  if (local && hash === 'main') return '#' + target;
  if (local && (!hash || local.anchors.has(hash))) return '#' + target + (hash ? '-' + hash : '');
  if (hash && ['versions', 'giselles', 'ballet-101'].includes(target) && pages.get('text').anchors.has(hash) && hash !== 'b101-house') {
    return '#text-' + hash;
  }
  return site + (page || from + '.html') + (hash ? '#' + hash : '');
}

function rewrite(name, html) {
  return html.replace(/<[a-z][^>]*>/gi, tag => tag
    .replace(/href="downloads\/(giselle\.(?:ris|bib|json))" download/g, (_, filename) =>
      `href="data:application/octet-stream;base64,${readFileSync(file('downloads/' + filename)).toString('base64')}" download="${filename}"`)
    .replace(/\s(id|aria-labelledby|aria-describedby|headers)="([^"]+)"/g,
      (_, key, values) => ` ${key}="${values.split(/\s+/).map(v => name + '-' + v).join(' ')}"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${name}-$1)`)
    .replace(/\s(src|href)="([^"]+)"/g, (_, attr, url) => {
      if (url.startsWith('data:')) return ` ${attr}="${url}"`;
      const asset = attr === 'src' || tag.startsWith('<image ');
      return ` ${attr}="${asset ? data(url) : href(name, url)}"`;
    }));
}

function part(title, links, body, className = '') {
  return `<div class="part ${className}">
    <nav class="rail" aria-label="${title}"><a href="#contents">↑ Contents</a><strong>${title}</strong>${list(links)}</nav>
    <div class="prose">${body}</div>
  </div>`;
}

const contents = [];
function group(title, links) {
  contents.push(`<section><h3>${title}</h3>${list(links)}</section>`);
}

const guide = rewrite('text', pages.get('text').content);
// Keep the short navigation labels for scenes, stagings and individual essays.
const jumps = new Map([...text.matchAll(/<li><a href="#([^"]+)">[^<]+<\/a><details><summary[^>]*><\/summary>(<ol>.*?<\/ol>)<\/details>/g)]
  .map(([, id, links]) => ['text-' + id, rewrite('text', links)]));
const chapters = guide.split(/(?=<section aria-labelledby="text-)/);
const parts = new Map([
  ['text-ballet-101', 'At the ballet'], ['text-theatre', 'The theatre'],
  ['text-versions', 'Productions and dancers'], ['text-primary', 'The archive'],
]);
const sections = [];
for (const body of chapters) {
  const [, id, title] = body.match(/<h2 [^>]*id="([^"]+)"[^>]*>(.*?)<\/h2>/);
  if (parts.has(id)) sections.push({ title: parts.get(id), links: [], body: [] });
  const section = sections.at(-1);
  section.links.push(chapter(id, title));
  const index = jumps.get(id);
  section.body.push(index ? body.replace('</h2>', () =>
    `</h2><details class="jump"><summary>In this chapter</summary>${index}</details>`) : body);
}
const volumes = sections.map(({ title, links, body }) => {
  group(title, links);
  return part(title, links, body.join('\n'), 'guide');
});
const exhibitLinks = [], exhibits = [];
for (const name of exhibitions) {
  const html = rewrite(name, pages.get(name).content);
  const title = label(html.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)[1]);
  exhibitLinks.push(chapter(name, title));
  exhibits.push(`<article class="exhibit" id="${name}">${html}
    <p class="online"><a href="${site}${name}.html">Open the interactive edition of ${title} ↗</a></p>
  </article>`);
}
group('Exhibitions', exhibitLinks);
volumes.push(part('Exhibitions', exhibitLinks, exhibits.join('\n'), 'exhibitions'));

const bibliography = rewrite('sources', pages.get('sources').content);
const headings = [...bibliography.matchAll(/<h2 [^>]*id="([^"]+)"[^>]*>(.*?)<\/h2>/g)]
  .map(([, id, title]) => chapter(id, label(title)));
group('For reference', [
  chapter('perspectives-glossary', 'Multilingual glossary'),
  chapter('table-excerpts', 'Originals and translations'),
  chapter('table-scholars', 'Scholars and witnesses'),
  chapter('sources', 'Sources and evidence'),
  chapter('sources-reading-by-topic', `Reading guide · ${readings.length} works`),
  chapter('sources-archive-images', 'Archive images'),
  chapter('sources-changes', 'Editorial history'),
  chapter('colophon', 'Colophon'),
]);
volumes.push(part('Sources and evidence', headings, `<div id="sources">${bibliography}</div>`, 'bibliography'));

const values = {
  fonts: fonts(), css: read('tools/reader/reader.css'),
  licence: (read('fonts/NOTICES.txt') + read('fonts/OFL-inter.txt')).replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
  cover: data('archive/clean/1841-grisi-petipa-pas-des-vendanges-nypl-5243494.webp'),
  contents: contents.join('\n'), volumes: volumes.join('\n'),
  readings: readings.length, languages: new Set(readings.map(m => m[2])).size,
};
const result = read('tools/reader/reader.html').replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!(key in values)) throw new Error(`Unknown reader template field ${key}`);
  return values[key];
}).replace(/[ \t]+$/gm, '');

const targets = new Set();
for (const id of ids(result)) {
  if (targets.has(id)) throw new Error(`Duplicate reader id #${id}`);
  targets.add(id);
}
for (const [, ref] of result.matchAll(/\shref="#([^"]+)"/g)) {
  if (!targets.has(ref)) throw new Error(`Missing reader destination #${ref}`);
}
for (const [, refs] of result.matchAll(/\s(?:aria-labelledby|aria-describedby|headers)="([^"]+)"/g)) {
  for (const ref of refs.split(/\s+/)) {
    if (!targets.has(ref)) throw new Error(`Missing label #${ref}`);
  }
}
for (const [name, page] of pages) {
  for (const ref of page.anchors) {
    if (!targets.has(name + '-' + ref)) throw new Error(`Lost ${name}.html#${ref}`);
  }
}
if (/<(?:script|iframe|object|embed|link|audio|video)\b|\s(?:srcset|on\w+)=|\ssrc="(?!data:)|\shref="(?!#|https?:|mailto:|data:)|url\(["']?(?!data:|#)[a-z]/i.test(result)) {
  throw new Error('Unexpected resource or active content in the portable edition');
}
publish(destination, result);
if (!process.exitCode) console.log(`${destination} · ${exhibits.length} exhibitions · ${values.readings} readings · ${values.languages} languages`);
