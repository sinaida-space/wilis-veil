// The chapter list drives the illustrated plan, links, menus and breadcrumbs.
import { plates } from './plates.js';
import { editions } from './editions.js';
import { menuTarget } from './menu-history.js';

const OPERA = {
  ...plates.opera, w: 1600, h: 1352,
  credit: 'Duclaux, model of the façade on rue Le Peletier. Musée Carnavalet, CC0',
};

// The whole evening in order: the house, the ballet, what it became and who studied it, then the art of watching and
// the visitor's own diary as the last page. Privacy and the text version stay in the menu and the footer.
export const ROUTE = [
  'index.html', 'ballet-101.html', 'walk.html#rue', 'walk.html#hall', 'auditorium.html', 'premiere.html',
  'walk.html#backstage', 'pit.html', 'gramophone.html', 'scorebook.html', 'theatre.html#scene-1', 'theatre.html#scene-8',
  'gestures.html', 'wilis.html', 'giselles.html', 'through-the-veil.html', 'versions.html', 'lineage.html', 'another.html',
  'walk.html#archive', 'walk.html#lifar', 'walk.html#essay-smith', 'table.html', 'perspectives.html',
  'sources.html#reading-by-topic', 'on-watching-research.html', 'on-watching.html', 'on-watching-diary.html',
];

export const CHAPTERS = [
  // Six top-level chapters of the guide, ordered from introductory to scholarly; each chapter takes its room's colour.
  { id: 'basics', title: 'Ballet 101', line: 'How a&nbsp;ballet is&nbsp;built', tint: 'foyer',
    items: [
      { t: 'Ballet 101', s: 'One evening, in&nbsp;twenty&nbsp;steps', href: 'ballet-101.html' },
      { t: 'On watching', s: 'The&nbsp;art of&nbsp;experiencing&nbsp;art', href: 'on-watching.html' },
      { t: 'The research', s: 'What studies say about&nbsp;watching', href: 'on-watching-research.html' },
      { t: 'Afterimage', s: 'A&nbsp;diary for&nbsp;your&nbsp;evening', href: 'on-watching-diary.html' },
    ] },
  { id: 'premiere', title: 'Explore the theatre', line: 'Salle Le&nbsp;Peletier, 28&nbsp;June&nbsp;1841', tint: 'auditorium',
    items: [
      { t: 'Salle Le Peletier', s: 'Home of&nbsp;the Paris&nbsp;Opéra', href: 'walk.html#hall' },
      { t: 'The auditorium', s: 'The&nbsp;first evening and&nbsp;world stages', href: 'auditorium.html' },
      { t: 'Stage machinery', s: 'Traps, flies and&nbsp;gaslight', href: 'walk.html#backstage' },
      { t: 'Rue Le Peletier', s: 'The&nbsp;lost opera&nbsp;house', href: 'walk.html#rue' },
    ] },
  { id: 'music', title: 'The score', line: 'Adolphe Adam’s&nbsp;music', tint: 'pit',
    items: [
      { t: 'Orchestra pit', s: 'How the&nbsp;music tells the&nbsp;story', href: 'pit.html' },
      { t: 'The gramophone', s: 'Adam’s themes, synthesised&nbsp;live', href: 'gramophone.html' },
    ] },
  { id: 'scenes', title: 'Scenes', line: 'The&nbsp;village, then the&nbsp;forest', tint: 'act1',
    items: [
      { t: 'Act I', s: 'The&nbsp;village', href: 'theatre.html#scene-1' },
      { t: 'Act II', s: 'The&nbsp;forest', href: 'theatre.html#scene-8' },
    ] },
  { id: 'versions', title: 'Versions & cast', line: 'From 1841 to&nbsp;today', tint: 'act2',
    items: [
      { t: 'Versions', s: 'From 1841 to Khan and Inger', href: 'versions.html' },
      { t: 'Through the veil', s: 'Six characters across&nbsp;versions', href: 'through-the-veil.html' },
      { t: 'The Giselles', s: 'Dancers and interviews', href: 'giselles.html' },
    ] },
  { id: 'readings', title: 'Research & archive', line: 'Books, essays and&nbsp;sources', tint: 'archive',
    items: [
      { t: 'Reading guide', s: 'Find books and papers', href: 'sources.html#reading-by-topic' },
      { t: 'From the other side', s: 'Who tells the&nbsp;story', href: 'another.html' },
      { t: 'Archive', s: 'Essays, letters and&nbsp;reviews', href: 'walk.html#archive' },
      { t: 'Serge Lifar and Giselle', s: 'His 1942 book and&nbsp;the&nbsp;sources', href: 'walk.html#lifar' },
      { t: 'Marian Smith', s: 'A&nbsp;musicologist on&nbsp;Giselle’s&nbsp;Paris', href: 'walk.html#essay-smith' },
    ] },
];

for (const item of editions) CHAPTERS.find(c => c.id === item.chapter).items.push(item);
// Inside a chapter the pages stand in the order in which the evening visits them.
const turn = (it) => (ROUTE.indexOf(it.href) + 1) || 99;
for (const c of CHAPTERS) c.items.sort((a, b) => turn(a) - turn(b));

// Every page of a chapter, with the ones the menu leaves out: the guide and the search list them all.
export const chapterPages = c => [...c.items, ...editions.filter(e => e.chapter === c.id && !c.items.includes(e))];

export const UTIL = [
  { t: 'Sources', href: 'sources.html' },
  { t: 'Text version', href: 'text.html' },
  { t: 'Privacy', href: 'privacy.html' },
  { t: 'Contact ↗', href: 'https://sinaida.eu/#contact', ext: true },
];

// Gaslight tints of css/tokens.css as colours for points, lifted halfway toward the paper so they read on black.
const TINT = { act1: '#c9a46c', act2: '#8fa5c2', foyer: '#b4b4cc', archive: '#99a9b5', auditorium: '#859cb4', rue: '#93a98b', backstage: '#a39dbb', pit: '#90b1b8' };
export const tintRGB = (k) => { const h = TINT[k] || '#e3edf7'; return [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255 + 0.95) / 2); };

// One figure per chapter, cut close (crop: u0, v0, u1, v1 of the print) so the points draw a silhouette.
// pin: where its name sits on the picture, in the picture's own 0..1 coordinates.
export const FIGURES = {
  music: { ...plates.waltzes, ink: [.78, .02], w: 826, h: 1200, pin: [0.5, 0.1], name: 'The Night Dancers Waltzes', credit: 'The Night Dancers Waltzes, cover, 1844. New York Public Library' },
  scenes: { ...plates.vendanges, w: 941, h: 1200, crop: [0.29, 0.21, 0.64, 0.52], ink: [0.88, 0.26], pin: [0.66, 0.13], name: 'Giselle and Albrecht',
    mask: [[[0.593, 0.232], [0.616, 0.246], [0.607, 0.277], [0.6, 0.314], [0.597, 0.343], [0.58, 0.366], [0.567, 0.408], [0.54, 0.465], [0.527, 0.497], [0.509, 0.497], [0.52, 0.455], [0.473, 0.46], [0.447, 0.497], [0.433, 0.491], [0.44, 0.45], [0.387, 0.423], [0.367, 0.423], [0.313, 0.418], [0.32, 0.408], [0.353, 0.392], [0.36, 0.371], [0.42, 0.335], [0.48, 0.314], [0.5, 0.288], [0.509, 0.256], [0.527, 0.246], [0.549, 0.256], [0.56, 0.272], [0.576, 0.24]]], credit: 'Carlotta Grisi and Lucien Petipa in the pas des vendanges, 1841. New York Public Library' },
  premiere: { ...OPERA, ink: [.735, .255], pin: [.7, .32], name: 'The Salle Le Peletier' },
  versions: { ...plates.grave, w: 879, h: 1200, crop: [0.13, 0.23, 0.78, 0.78], ink: [0.92, 0.25], pin: [0.32, 0.08], name: 'Giselle at her grave',
    mask: [[[0.333, 0.256], [0.38, 0.271], [0.424, 0.291], [0.447, 0.332], [0.507, 0.356], [0.593, 0.356], [0.64, 0.376], [0.649, 0.42], [0.627, 0.469], [0.687, 0.527], [0.757, 0.552], [0.727, 0.566], [0.7, 0.561], [0.731, 0.61], [0.7, 0.613], [0.64, 0.571], [0.56, 0.561], [0.44, 0.581], [0.4, 0.561], [0.393, 0.488], [0.38, 0.42], [0.32, 0.391], [0.24, 0.381], [0.224, 0.347], [0.26, 0.303], [0.304, 0.275]], [[0.233, 0.604], [0.267, 0.604], [0.273, 0.649], [0.367, 0.664], [0.367, 0.684], [0.273, 0.693], [0.273, 0.752], [0.24, 0.752], [0.24, 0.693], [0.153, 0.684], [0.153, 0.664], [0.24, 0.649]]], credit: 'Carlotta Grisi in Giselle, 1845. New York Public Library, b12158838. Public domain (published 1845; faithful scan)' },
  readings: { ...plates.willy, crop: [.115, .085, .9, .87], ink: [.73, .05], w: 759, h: 504, pin: [0.5, 0.12], name: 'Die Willy', credit: 'Die Willy, 1836, attributed to Johann Peter Lyser. New York Public Library. Public domain (published 1836; faithful scan)' },
  basics: { ...plates.duet, w: 899, h: 1200, crop: [0.32, 0.36, 0.69, 0.71], ink: [0.84, 0.22], pin: [0.45, 0.15], name: 'A pas de deux',
    mask: [[[0.527, 0.378], [0.553, 0.385], [0.587, 0.41], [0.58, 0.45], [0.633, 0.49], [0.667, 0.514], [0.653, 0.554], [0.613, 0.594], [0.587, 0.629], [0.609, 0.689], [0.596, 0.694], [0.56, 0.644], [0.52, 0.684], [0.503, 0.684], [0.513, 0.629], [0.5, 0.629], [0.487, 0.559], [0.447, 0.5], [0.427, 0.475], [0.353, 0.465], [0.343, 0.445], [0.36, 0.445], [0.427, 0.455], [0.431, 0.43], [0.453, 0.42], [0.5, 0.405], [0.52, 0.405], [0.533, 0.395]]], credit: 'Nathalie Fitzjames and Auguste Mabille in Giselle, lithograph, 1842. New York Public Library' },
};

export function whereIs(path) {
  const [dir, hash = ''] = path.split('#'), f = dir.replace(/^.*\//, '') || 'walk.html';
  const href = menuTarget(f + '#' + hash);
  let ch = null, item = null;
  exact: for (const c of CHAPTERS) for (const it of c.items) {
    if (it.href === href) { ch = c; item = it; break exact; }
  }
  return { ch, item, label: UTIL.find((u) => u.href === f)?.t || editions.find((e) => e.href === f)?.t || (f === '404.html' ? 'Page not found' : null) };
}
// Je suis le spectre d'une rose que tu portais hier au bal.
