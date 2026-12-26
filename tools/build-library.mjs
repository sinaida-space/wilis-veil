// Edit data/library.json, then run node tools/build-library.mjs. Use --check in CI.
// All paths are relative to the project. Exports never contain HTML or editorial commentary.
import { read, publish } from './site.mjs';
import { template } from './page.mjs';
import assert from 'node:assert/strict';

const records = JSON.parse(read('data/library.json'));
const languages = {
  Bangla: 'bn', Chinese: 'zh', Croatian: 'hr', Danish: 'da', English: 'en', Finnish: 'fi', French: 'fr', German: 'de',
  Hebrew: 'he', Hungarian: 'hu', Italian: 'it', Japanese: 'ja', Korean: 'ko', Lithuanian: 'lt', Norwegian: 'nb',
  Polish: 'pl', Portuguese: 'pt', Russian: 'ru', Serbian: 'sr', Slovak: 'sk', Spanish: 'es', Turkish: 'tr', Ukrainian: 'uk',
};
const formats = {
  'article-newspaper': ['NEWS', 'article'], 'article-magazine': ['MGZN', 'article'], report: ['RPRT', 'techreport'],
  'article-journal': ['JOUR', 'article'], book: ['BOOK', 'book'], chapter: ['CHAP', 'incollection'],
  'entry-encyclopedia': ['ENCYC', 'incollection'], manuscript: ['MANSCPT', 'unpublished'],
  'paper-conference': ['CONF', 'inproceedings'], thesis: ['THES', 'phdthesis'], webpage: ['ELEC', 'misc'],
};
const ids = new Set(), urls = new Set();
const contributors = r => [...r.authors, ...(r.editors || [])];
for (const r of records) {
  assert(/^reading-[a-z0-9-]+$/.test(r.id) && !ids.has(r.id), 'Invalid or duplicate ID ' + r.id);
  ids.add(r.id);
  assert(languages[r.language] && formats[r.type] && r.title && r.annotation && r.publication, 'Missing metadata for ' + r.id);
  assert(contributors(r).length && contributors(r).every(p => p.literal || (p.family && p.given)), 'Check names in ' + r.id);
  assert(r.year === null || Number.isInteger(r.year), 'Invalid year for ' + r.id);
  assert(!urls.has(r.url) && new URL(r.url).protocol === 'https:', 'Invalid or duplicate URL for ' + r.id);
  urls.add(r.url);
  if (r.doi) assert(/^10\.\d{4,9}\/\S+$/.test(r.doi), r.doi);
  if (r.isbn) assert(/^\d{13}$/.test(r.isbn) && [...r.isbn].reduce((n, d, i) => n + d * (i % 2 ? 3 : 1), 0) % 10 === 0, r.isbn);
  for (const [label, url] of Object.entries(r.links || {})) {
    assert(r.annotation.includes(label) && new URL(url).protocol === 'https:', 'Invalid annotation link for ' + r.id);
  }
  assert(!/\\[nr]/.test(JSON.stringify(r)), 'Unexpected line break in ' + r.id);
}

const name = p => p.literal || p.family + ', ' + p.given;
const natural = p => p.literal || p.given + ' ' + p.family;
const language = r => r.languageTag || languages[r.language];
const join = (list, sep = ', ') => list.filter(Boolean).join(sep);
const dateParts = r => [r.year, r.month, r.day].filter(Boolean);
const month = n => new Date(Date.UTC(2000, n - 1)).toLocaleString('en', { month: 'long', timeZone: 'UTC' });
const dateLabel = r => r.month ? r.year + ', ' + month(r.month) + (r.day ? ' ' + r.day : '') : join([r.year, r.endYear], '–') || 'n.d.';
const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const fullName = {
  'Smith, M.': 'Smith, Marian', 'Smith, M. E.': 'Smith, Marian', 'Ранди, Е.': 'Randi, Elena',
  'Randi, E.': 'Randi, Elena', 'Cervellati, E.': 'Cervellati, Elena', 'Zanta, S.': 'Zanta, Silvia',
  'Garafola, L.': 'Garafola, Lynn', 'Venuso, M.': 'Venuso, Maria', 'Fullington, D.': 'Fullington, Doug',
  'Adam, A.': 'Adam, Adolphe', 'Gautier, T.': 'Gautier, Théophile', 'Coralli, J.': 'Coralli, Jean',
};
function credits(people, order = name) {
  const values = people.map(order);
  if (values.length > 4) return values[0] + ', et al.';
  if (values.length === 1) return values[0];
  return values.slice(0, -1).join(', ') + (values.length > 2 ? ', & ' : ' & ') + values.at(-1);
}
function publication(r) {
  const editors = r.editors && r.authors.length ? credits(r.editors, natural) + (r.editors.length > 1 ? ' (eds.)' : ' (ed.)') : '';
  const issue = join([r.volume, r.issue && (r.volume ? '(' + r.issue + ')' : r.issue)], '');
  const series = r.series && join([r.series, r.seriesEditor && 'series edited by ' + natural(r.seriesEditor)]);
  const metadata = join([r.edition, editors, r.genre !== 'Score' && r.genre]);
  const source = join([metadata, r.publication, issue, r.chapter && 'chapter ' + r.chapter,
    r.pages || (r.articleNumber && 'article ' + r.articleNumber) || r.section, !r.publisher && r.place, !r.publisher && r.number]);
  const imprint = r.publisher && join([r.publisher, r.place, series, r.number]);
  return join([!imprint && series, r.type === 'chapter' ? 'In ' + source : source, imprint, r.note], '. ');
}
function row(r) {
  const by = [...new Set(contributors(r).map(p => fullName[name(p)] || name(p)))].join('|');
  const label = r.authors.length ? credits(r.authors) : credits(r.editors) + ' (' + (r.role || (r.editors.length > 1 ? 'eds.' : 'ed.')) + ')';
  const lang = r.titleLanguage || language(r);
  const author = lang === 'he' ? '<bdi lang="he">' + esc(label) + '</bdi>' : esc(label);
  const direction = lang === 'he' ? ' dir="rtl"' : '';
  const link = '<a href="' + esc(r.url) + '" rel="noopener" lang="' + lang + '"' + direction + '>' + esc(r.title) + '&nbsp;↗</a>';
  let note = esc(r.annotation);
  for (const [label, url] of Object.entries(r.links || {})) {
    note = note.replace(esc(label), () => '<a href="' + esc(url) + '" rel="noopener">' + esc(label) + '&nbsp;↗</a>');
  }
  const pub = r.authors[0]?.literal === r.publication ? '' : '<em>' + esc(publication(r)) + '</em>. ';
  return '    <li id="' + r.id + '" data-language="' + r.language + '" data-kind="' + r.type + '" data-by="' + esc(by) + '">' +
    author + ' (' + dateLabel(r) + '). ' + link + '. ' + pub + '<span class="lic">' + note + '</span></li>';
}

// Only the rows are generated. Headings, introductions and navigation stay hand-edited.
function renderGuide(html) {
  let total = 0;
  const guide = html.replace(/These \d+ readings/, 'These ' + records.length + ' readings').replace(
    /(<h3 id="(reading-[a-z-]+)">[^\n]+[\s\n]*<p [^\n]+[\s\n]*<ul class="src">\n)[\s\S]*?(\n  <\/ul>)/g,
    (_, start, topic, end) => {
      const rows = records.filter(r => r.topic === topic);
      assert(rows.length, 'Empty topic ' + topic);
      total += rows.length;
      return start + rows.map(row).join('\n') + end;
    });
  assert.equal(total, records.length, 'Check topic IDs and reading guide markup');
  return guide;
}

// Keep the work's publisher distinct from its journal, host volume or website.
function csl(r) {
  const hasContainer = ['article-journal', 'article-newspaper', 'article-magazine', 'chapter', 'entry-encyclopedia', 'paper-conference', 'webpage'].includes(r.type);
  const dates = r.endYear ? [dateParts(r), [r.endYear]] : [dateParts(r)];
  return {
    id: r.id, type: r.type, title: r.title, language: language(r), author: r.authors.length ? r.authors : undefined,
    editor: r.editors, 'collection-editor': r.seriesEditor && [r.seriesEditor],
    issued: r.year ? { 'date-parts': dates } : undefined,
    'container-title': hasContainer ? r.publication : undefined, publisher: hasContainer ? r.publisher : r.publication,
    'publisher-place': r.place, 'collection-title': r.series, 'collection-number': r.series ? r.number : undefined,
    number: !r.series ? r.number : undefined, edition: r.edition, genre: r.genre, volume: r.volume, issue: r.issue,
    'chapter-number': r.chapter, section: r.section, page: r.pages || r.articleNumber,
    ISBN: r.isbn, DOI: r.doi, URL: r.url, note: r.note,
  };
}
function ris(r, c) {
  const lines = [];
  function tag(k, v) { if (v) lines.push(k + '  - ' + v); }
  tag('TY', formats[r.type][0]);
  tag('ID', r.id);
  tag('TI', r.title);
  for (const p of r.authors) tag('AU', name(p));
  for (const p of r.editors || []) tag('ED', name(p));
  if (r.seriesEditor) tag('A3', name(r.seriesEditor));
  tag('PY', r.year);
  if (r.month) tag('DA', dateParts(r).map(n => String(n).padStart(2, '0')).join('/'));
  tag(r.type === 'article-journal' ? 'JO' : 'T2', c['container-title']);
  tag('T3', r.series);
  tag('PB', c.publisher);
  tag('CY', r.place);
  tag('VL', r.volume);
  tag('IS', r.issue);
  tag('ET', r.edition);
  tag('M3', r.genre);
  const [start, end] = r.pages?.split('–') || [];
  tag('SP', start || r.articleNumber);
  tag('EP', end);
  tag('N1', join([r.note, r.endYear && dateLabel(r), r.section, r.number, r.chapter && 'Chapter ' + r.chapter], '. '));
  tag('LA', c.language);
  tag('SN', r.isbn);
  tag('DO', r.doi);
  tag('UR', r.url);
  return lines.join('\n') + '\nER  -';
}
function bib(r, c) {
  const kind = r.type === 'thesis' && !r.genre.startsWith('PhD') ? 'mastersthesis' : formats[r.type][1];
  const tex = s => s.replace(/[&%_#$]/g, '\\$&');
  const people = list => list?.map(p => p.literal ? '{' + tex(p.literal) + '}' : tex(name(p))).join(' and ');
  const article = r.type.startsWith('article-'), web = r.type === 'webpage';
  const fields = {
    author: people(r.authors), editor: people(r.editors), title: '{' + tex(r.title) + '}',
    journal: article && tex(r.publication), booktitle: !article && !web && c['container-title'] && tex(r.publication),
    howpublished: web && tex(r.publication), year: r.year, month: r.month && month(r.month),
    institution: r.type === 'report' && tex(c.publisher), publisher: !['thesis', 'report'].includes(r.type) && c.publisher && tex(c.publisher), school: r.type === 'thesis' && tex(r.publication),
    type: r.genre, edition: r.edition, address: r.place, series: r.series, volume: r.volume, number: r.issue || r.number,
    chapter: r.chapter, pages: r.pages?.replace('–', '--') || r.articleNumber,
    note: join([r.note, (r.endYear || r.day) && dateLabel(r), r.section, r.type === 'manuscript' && r.genre], '. '),
    language: c.language, isbn: r.isbn, doi: r.doi, url: r.url,
  };
  const lines = Object.entries(fields).filter(([, v]) => v).map(([k, v]) => '  ' + k + ' = {' + v + '}');
  return '@' + kind + '{' + r.id + ',\n' + lines.join(',\n') + '\n}';
}

const items = records.map(csl);
const outputs = {
  'sources.html': renderGuide(template('sources.html')),
  'downloads/giselle.ris': records.map((r, i) => ris(r, items[i])).join('\n\n') + '\n',
  'downloads/giselle.bib': records.map((r, i) => bib(r, items[i])).join('\n\n') + '\n',
  'downloads/giselle.json': JSON.stringify(items, null, 2) + '\n',
};
for (const [path, content] of Object.entries(outputs)) publish(path, content);
if (!process.exitCode) console.log('Library · ' + records.length + ' records in the reading guide, RIS, BibTeX and CSL JSON.');
