import { read } from './site.mjs';
import { plates } from '../js/plates.js';
import { CHAPTERS } from '../js/nav-map.js';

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
export function navigation(html, path) {
  return html.replace(/(<nav class="mn-nav"[^>]*>)[\s\S]*?<\/nav>/, '$1\n' + nav + '\n    </nav>')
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
