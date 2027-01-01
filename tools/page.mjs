import { branches } from '../js/lineage.js';
import { veilDiagrams } from '../js/through-veil.js';
import { read } from './site.mjs';
import { plates } from '../js/plates.js';
import { CHAPTERS } from '../js/nav-map.js';
import { nextOf, prevOf } from '../js/route.js';

export const escape = s => s.replace(/&(?!(?:amp|nbsp);)/g, '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const nav = CHAPTERS.map(c => [
  '      <h3 class="mn-h">' + escape(c.title).replace(/ (\S+)$/, '&nbsp;$1') + '</h3>',
  '      <ul>',
  ...c.items.map(it => '        <li><a class="mn-a" href="' + it.href + '">' + escape(it.t) + ' <span class="mn-sub">· ' + escape(it.s) + '</span></a></li>'),
  '      </ul>'
].join('\n')).join('\n');
const footer = path => [...CHAPTERS, { title: 'Read', items: [{href:'sources.html',t:'Sources'},{href:'text.html',t:'Text version'},{href:'privacy.html',t:'Privacy'}] }]
  .map(c => '<li><span class="wv-map-h">' + escape(c.title) + '</span><ul>' + c.items.map(it =>
    '<li><a href="' + it.href + '"' + (path === it.href ? ' aria-current="page"' : '') + '>' + escape(it.t) + '</a></li>').join('') + '</ul></li>').join('');
// The speaker and the volume line stand in the top bar of every page. A page with no sound of its own is a 'silence' room.
// The pages for reading are a 'library' room: no music under a text.
const READING = /^(?:another|lineage|on-watching-research|perspectives|remade|sources|table|through-the-veil|versions)\.html$/;
const sound = (html, path) => !html.includes('class="wv-top"') || html.includes('js/gramophone.js') ? html : [
  h => h.includes('name="wv-ambient"') ? h : h.replace('</head>', '<meta name="wv-ambient" content="' + (READING.test(path) ? 'library' : 'silence') + '">\n</head>'),
  h => h.includes('js/ambient.js') ? h : h.replace('</body>', '<script type="module" src="js/ambient.js"></script>\n</body>'),
].reduce((h, f) => f(h), html);
// One onward link before the footer of every page (the walk fills its rooms itself).
const onward = (html, path) => {
  const next = nextOf(path), foot = '<footer class="wv-foot';
  if (!next || path === 'index.html' || !html.includes(foot)) return html;   // the home page is itself the list
  const prev = prevOf(path), tie = s => escape(s).replace(/ (\S+)$/, '&nbsp;$1');
  const link = '<nav class="wv-next" aria-label="Continue">' + (prev ? '<a class="wv-prev" href="' + prev.href + '"><span>Previous: ' + tie(prev.name) + '</span></a>' : '') +
    '<a class="wv-on" href="' + next.href + '"><b>' + (next.href === 'index.html' ? '' : 'Next: ') + tie(next.name) + '</b>' + (next.line ? '<span>' + tie(next.line) + '</span>' : '') + '</a></nav>\n';
  html = html.replace(/[ \t]*<nav class="(?:wv-next|wv-onward|th-onward)"[\s\S]*?<\/nav>\n?/g, '');
  // The reading guide ends long before the page of sources does, so the way on stands there too.
  return html.replace(foot, link + foot).replace('<!-- guide ends -->', '<!-- guide ends -->\n' + link.trim().replace('wv-next"', 'wv-next wv-mid"').replace('Continue', 'After the reading guide'));
};
// The portable reader keeps the catalogue order. Prepare the interactive
// edition's first branch before the browser measures the inline accordion.
function lineagePage(html) {
  const records = new Map();
  html = html.replace(/<article id="([^"]+)" data-label="([^"]+)"([^>]*)>\s*(<p class="ln-place"><span>(.*?)<\/span> (.*?)<\/p>)\s*(<h2>.*?<\/h2>)/g,
    (match, id, label, attrs, location, year, place, title) => {
      records.set(id, { label, year, place: place.split('·')[0].trim(), attrs });
      return match.slice(0, match.indexOf(location)) + title + '\n      ' + location;
    });
  const first = branches.stages[0][0];
  const nodes = branches.stages.map(([id, x]) => {
    const { label, year, place } = records.get(id);
    return `<button class="ln-node" type="button" aria-controls="${id}" aria-expanded="${id === first}"${id === first ? ' aria-current="true"' : ''}><span class="ln-stem"><span class="ln-dot" style="left:${x}%"></span></span><span class="ln-year">${year} · ${place}</span><span class="ln-name">${label}</span></button>`;
  });
  const links = [];
  for (const [id, { label, year, attrs }] of records) {
    const kind = attrs.match(new RegExp(first + ':(\\w+)'))?.[1];
    if (kind) links.push(`<a href="#${id}" class="ln-${kind}">To ${label} · ${year}</a>`);
  }
  return html.replace('class="edition ed-lineage"', 'class="edition ed-lineage ln-initial"')
    .replace('class="ln-tools" hidden', 'class="ln-tools"')
    .replace('data-branch="stages"', 'data-branch="stages" aria-pressed="true"')
    .replace(/<div class="ln-track" hidden><\/div>\s*(<div class="ln-notes">)([\s\S]*?<\/article>\s*<\/div>)/,
      (_, notes, body) => `<div class="ln-track">${nodes.shift()}
    ${notes}
${body.replace(/\s*<\/div>$/, `\n      <nav class="ln-related" aria-label="Connected records">${links.join('')}</nav>\n    </div>`)}
    ${nodes.join('\n    ')}
  </div>`);
}

export function navigation(html, path) {
  if (path === 'lineage.html') html = lineagePage(html);
  if (path === 'through-the-veil.html') {
    html = html.replace(/<!-- diagrams -->[\s\S]*?<!-- end diagrams -->/, () =>
      '<!-- diagrams -->\n' + veilDiagrams() + '\n  <!-- end diagrams -->');
  }
  return onward(sound(html, path), path).replace(/(<nav class="mn-nav"[^>]*>)[\s\S]*?<\/nav>/, '$1\n' + nav + '\n    </nav>')
    .replace(/(<nav class="wv-map"[^>]*><h2>Site map<\/h2><ul>)[\s\S]*?<\/ul><\/nav>/, '$1' + footer(path) + '</ul></nav>');
}

// Fragment links work with or without WebGL. Without scripts each leads to
// the pair of original files in the list. The reader keeps those links too.
const plateLinks = Object.entries(plates).map(([id, p]) =>
  '      <li id="depth-' + id + '">' + escape(p.title) + ' · <a href="' + p.src + '">Original</a> · <a href="' + p.depth + '">Depth map</a></li>'
).join('\n');
const desk = '  <!-- depth plates -->\n  <div class="depth-desk">\n    <ul class="src depth-files">\n' +
  plateLinks + '\n    </ul>\n  </div>\n  <!-- /depth plates -->';

// Expand the shared parts before the individual builders insert their own sections.
export function template(path) {
  const html = read('data/templates/' + path).replace('  <!-- depth plates -->', desk);
  return navigation(html, path);
}
