// The map of Wili's Veil for the navigation prototypes: one list of every place in the guide, grouped by what it
// is about. Every variant (nav-a … nav-d) reads this file, so they differ only in how they show it.
// Room links (walk.html#pit …) are routed by js/main.js.

export const CHAPTERS = [
  // Six top-level chapters of the guide, one heading each; each chapter takes its room's colour. Lines under
  // the titles say what is inside, never the room's name again (the plan names the room).
  { id: 'scenes', title: 'Scenes', line: 'The&nbsp;village, then the&nbsp;forest', tint: 'act1',
    pic: { src: 'assets/acts/act-village-1845.webp', depth: 'assets/acts/act-village-1845-depth.webp', w: 1845, h: 939, credit: 'Giselle’s village, vignette by Jules Collignon, Les Beautés de l’Opéra, 1845. Internet Archive' },
    items: [
      { t: 'Act I', s: 'The&nbsp;village', href: 'theatre.html#scene-1' },
      { t: 'Act II', s: 'The&nbsp;forest', href: 'theatre.html#scene-8' },
    ] },
  { id: 'premiere', title: 'The 1841 Theatre', line: 'Salle Le&nbsp;Peletier, 28&nbsp;June&nbsp;1841', tint: 'auditorium',
    pic: { src: 'archive/peletier/carnavalet-maquette-facade-PM43-01.webp', w: 1600, h: 1352, credit: 'Model of the facade on rue Le Peletier. Musée Carnavalet, CC0' },
    items: [
      { t: 'Le Peletier', s: 'Home of&nbsp;the Paris&nbsp;Opéra', href: 'walk.html#hall' },
      { t: 'Auditorium', s: 'The&nbsp;first evening', href: 'walk.html#auditorium' },
      { t: 'Stage machinery', s: 'Traps, flies and&nbsp;gaslight', href: 'walk.html#backstage' },
      { t: 'Orchestra pit', s: 'How the&nbsp;music tells the&nbsp;story', href: 'walk.html#pit' },
      { t: 'Rue Le Peletier', s: 'The&nbsp;lost opera&nbsp;house', href: 'walk.html#rue' },
    ] },
  { id: 'music', title: 'Music', line: 'Adolphe Adam’s&nbsp;score', tint: 'pit',
    items: [
      { t: 'The gramophone', s: 'Adam’s themes, synthesised&nbsp;live', href: 'gramophone.html' },
      { t: 'Orchestra pit', s: 'Themes in&nbsp;the&nbsp;score', href: 'walk.html#pit' },
    ] },
  { id: 'basics', title: 'Ballet 101', line: 'How a&nbsp;ballet is&nbsp;built', tint: 'foyer',
    pic: { src: 'archive/clean/1874-degas-the-dance-class-met-1987.47.1.webp', w: 1111, h: 1200, credit: 'Edgar Degas, The Dance Class, 1874. The Metropolitan Museum of Art' },
    items: [
      { t: 'Ballet 101', s: 'One evening, in&nbsp;twenty&nbsp;steps', href: 'ballet-101.html' },
    ] },
  { id: 'versions', title: 'Versions & Cast', line: 'From 1841 to&nbsp;today', tint: 'act2',
    items: [
      { t: 'Versions', s: 'From 1841 to&nbsp;today in&nbsp;one&nbsp;turn', href: 'versions.html' },
      { t: 'Through the Veil', s: 'Seven characters across&nbsp;versions', href: 'through-the-veil.html' },
      { t: 'The Giselles', s: 'First Giselles of&nbsp;nine&nbsp;cities', href: 'giselles.html' },
    ] },
  // The archive: Lifar's book, the scholar Marian Smith, the essay from the other side, the Archive's essays and every
  // reference. The essays open by their own links (walk.html#essay-…).
  { id: 'readings', title: 'Archive', line: 'Books, essays and&nbsp;sources', tint: 'archive',
    items: [
      { t: 'From the other side', s: 'Who tells the&nbsp;story', href: 'another.html' },
      { t: 'Primary sources', s: 'Letters, memoirs and&nbsp;reviews of&nbsp;1841', href: 'walk.html#essay-gautier-letter' },
      { t: 'Lifar’s 1942 book', s: 'Serge Lifar’s claims and&nbsp;the&nbsp;sources', href: 'walk.html#lifar' },
      { t: 'Marian Smith', s: 'A&nbsp;musicologist on&nbsp;Giselle’s&nbsp;Paris', href: 'walk.html#essay-smith' },
      { t: 'Essays', s: 'Stories and&nbsp;hypotheses', href: 'walk.html#archive' },
      { t: 'Your Giselle', s: 'Questions to&nbsp;keep', href: 'walk.html#yours' },
      { t: 'Sources', s: 'Every&nbsp;reference', href: 'sources.html' },
    ] },
];

export const UTIL = [
  { t: 'Your Giselle', href: 'walk.html#yours' },
  { t: 'Text version', href: 'text.html' },
  { t: 'Sources', href: 'sources.html' },
  { t: 'Privacy', href: 'privacy.html' },
  { t: 'Contact ↗', href: 'https://sinaida.eu/#contact', ext: true },
];

// Variant D: the same places in the order of one evening at the theatre.
export const EVENING = [
  { id: 'before', t: 'Before', s: 'Arrive and take your seat', tint: 'rue',
    items: [{ t: 'Ballet 101', s: 'How a ballet is built', href: 'ballet-101.html' }, { t: 'The lost theatre', s: 'Rue Le Peletier', href: 'walk.html#rue' }, { t: 'Auditorium', s: 'Premiere night', href: 'walk.html#auditorium' }] },
  { id: 'act1', t: 'Act I', s: 'The village', tint: 'act1',
    items: [{ t: 'Walk into Act I', s: 'The village in points of light', href: 'theatre.html#scene-1' }] },
  { id: 'interval', t: 'Entr’acte', s: 'Behind the curtain', tint: 'backstage',
    items: [{ t: 'Orchestra pit', s: 'Adam’s score', href: 'walk.html#pit' }, { t: 'Stage machinery', s: 'Backstage', href: 'walk.html#backstage' }, { t: 'Versions', s: 'From 1841 to today in one turn', href: 'versions.html' }] },
  { id: 'act2', t: 'Act II', s: 'The forest', tint: 'act2',
    items: [{ t: 'Walk into Act II', s: 'The forest in points of light', href: 'theatre.html#scene-8' }] },
  { id: 'after', t: 'After', s: 'Talk it over', tint: 'archive',
    items: [{ t: 'From the other side', s: 'Who tells the story', href: 'another.html' }, { t: 'Essays', s: 'Archive', href: 'walk.html#archive' }, { t: 'Your Giselle', s: 'Your answers', href: 'walk.html#yours' }, { t: 'Sources', s: 'Every reference', href: 'sources.html' }] },
];

// Gaslight tints of css/tokens.css as colours for points, lifted halfway toward the paper so they read on black.
const TINT = { act1: '#c9a46c', act2: '#8fa5c2', foyer: '#c3a0a4', archive: '#a68e70', auditorium: '#b5736a', rue: '#93a98b', backstage: '#a39dbb', pit: '#a99a58' };
export const tintRGB = (k) => { const h = TINT[k] || '#cfccc5'; return [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255 + 0.95) / 2); };

// Variant G: one figure per chapter, cut close (crop: u0, v0, u1, v1 of the print) so the points draw a silhouette.
// pin: where its name sits on the picture, in the picture's own 0..1 coordinates.
export const FIGURES = {
  music: { src: 'archive/1844-night-dancers-waltzes-cover-nypl.webp', w: 826, h: 1200, pin: [0.5, 0.1], name: 'The Night Dancers Waltzes', credit: 'The Night Dancers Waltzes, cover, 1844. New York Public Library' },
  scenes: { src: 'archive/1841-grisi-petipa-pas-des-vendanges-nypl-1.webp', w: 941, h: 1200, crop: [0.29, 0.21, 0.64, 0.52], ink: [0.93, 0.55], pin: [0.66, 0.13], name: 'Giselle and Albrecht',
    mask: [[[0.593, 0.232], [0.616, 0.246], [0.607, 0.277], [0.6, 0.314], [0.597, 0.343], [0.58, 0.366], [0.567, 0.408], [0.54, 0.465], [0.527, 0.497], [0.509, 0.497], [0.52, 0.455], [0.473, 0.46], [0.447, 0.497], [0.433, 0.491], [0.44, 0.45], [0.387, 0.423], [0.367, 0.423], [0.313, 0.418], [0.32, 0.408], [0.353, 0.392], [0.36, 0.371], [0.42, 0.335], [0.48, 0.314], [0.5, 0.288], [0.509, 0.256], [0.527, 0.246], [0.549, 0.256], [0.56, 0.272], [0.576, 0.24]]], credit: 'Carlotta Grisi and Lucien Petipa in the pas des vendanges, 1841. New York Public Library' },
  premiere: { src: 'archive/peletier/carnavalet-maquette-facade-PM43-01.webp', w: 1600, h: 1352, pin: [0.7, 0.32], name: 'The Salle Le Peletier', credit: 'Model of the facade on rue Le Peletier. Musée Carnavalet, CC0' },
  versions: { src: 'archive/clean/1845-grisi-dans-giselle-grave-nypl-b12158838.webp', w: 879, h: 1200, crop: [0.13, 0.23, 0.78, 0.78], ink: [0.95, 0.45], pin: [0.32, 0.08], name: 'Giselle at her grave',
    mask: [[[0.333, 0.256], [0.38, 0.271], [0.424, 0.291], [0.447, 0.332], [0.507, 0.356], [0.593, 0.356], [0.64, 0.376], [0.649, 0.42], [0.627, 0.469], [0.687, 0.527], [0.757, 0.552], [0.727, 0.566], [0.7, 0.561], [0.731, 0.61], [0.7, 0.613], [0.64, 0.571], [0.56, 0.561], [0.44, 0.581], [0.4, 0.561], [0.393, 0.488], [0.38, 0.42], [0.32, 0.391], [0.24, 0.381], [0.224, 0.347], [0.26, 0.303], [0.304, 0.275]], [[0.233, 0.604], [0.267, 0.604], [0.273, 0.649], [0.367, 0.664], [0.367, 0.684], [0.273, 0.693], [0.273, 0.752], [0.24, 0.752], [0.24, 0.693], [0.153, 0.684], [0.153, 0.664], [0.24, 0.649]]], credit: 'Carlotta Grisi in Giselle, 1845. New York Public Library, b12158838. Public domain (published 1845; faithful scan)' },
  readings: { src: 'archive/1836-die-willy-lyser-nypl.webp', w: 759, h: 504, pin: [0.5, 0.12], name: 'Die Willy', credit: 'Die Willy, Johann Peter Lyser, 1836. New York Public Library. Public domain (published 1836; faithful scan)' },
  basics: { src: 'archive/1842-fitzjames-mabille-giselle-lithograph-nypl.webp', w: 899, h: 1200, crop: [0.32, 0.36, 0.69, 0.71], ink: [0.92, 0.45], pin: [0.45, 0.15], name: 'A pas de deux',
    mask: [[[0.527, 0.378], [0.553, 0.385], [0.587, 0.41], [0.58, 0.45], [0.633, 0.49], [0.667, 0.514], [0.653, 0.554], [0.613, 0.594], [0.587, 0.629], [0.609, 0.689], [0.596, 0.694], [0.56, 0.644], [0.52, 0.684], [0.503, 0.684], [0.513, 0.629], [0.5, 0.629], [0.487, 0.559], [0.447, 0.5], [0.427, 0.475], [0.353, 0.465], [0.343, 0.445], [0.36, 0.445], [0.427, 0.455], [0.431, 0.43], [0.453, 0.42], [0.5, 0.405], [0.52, 0.405], [0.533, 0.395]]], credit: 'Nathalie Fitzjames and Auguste Mabille in Giselle, lithograph, 1842. New York Public Library' },
};

// Variant F: every page of the guide as one tile, with its own picture.
const ART = (src, w, h, credit, depth) => ({ src, w, h, credit, depth });
export const PAGES = [
  { ch: 'scenes', t: 'Act I', s: 'The village', href: 'theatre.html#scene-1', pic: ART('assets/acts/act-village-1845.webp', 1845, 939, 'Giselle’s village, vignette by Jules Collignon, Les Beautés de l’Opéra, 1845. Internet Archive', 'assets/acts/act-village-1845-depth.webp') },
  { ch: 'scenes', t: 'Act II', s: 'The forest', href: 'theatre.html#scene-8', pic: ART('assets/acts/act-wilis-glade-1845.webp', 1600, 990, 'The Wilis under the trees, vignette, Les Beautés de l’Opéra, 1845. Internet Archive', 'assets/acts/act-wilis-glade-1845-depth.webp') },
  { ch: 'scenes', t: 'Scenes', s: 'Every star holds a note', href: 'theatre.html', pic: ART('assets/acts/act-hunt-1845.webp', 1600, 1067, 'The hunting party arrives, vignette, Les Beautés de l’Opéra, 1845. University of Toronto copy, Internet Archive. Public domain (author died 70+ years ago; faithful scan)', 'assets/acts/act-hunt-1845-depth.webp') },
  { ch: 'premiere', t: 'Le Peletier', s: 'The theatre', href: 'walk.html#hall', pic: ART('archive/peletier/carnavalet-maquette-facade-PM43-01.webp', 1600, 1352, 'Model of the facade on rue Le Peletier. Musée Carnavalet, CC0') },
  { ch: 'premiere', t: 'Auditorium', s: 'Premiere night', href: 'walk.html#auditorium', pic: ART('archive/peletier/1845-lami-staines-foyer-des-acteurs-nypl.webp', 1600, 1199, 'Foyer des acteurs à l’Opéra, Robert Staines after Eugène Lami, 1845. New York Public Library, b19561826. Public domain (published 1845; faithful scan)') },
  { ch: 'music', t: 'Orchestra pit', s: 'Adam’s score', href: 'walk.html#pit', pic: ART('assets/media/pit-adam.webp', 720, 981, 'Adolphe Adam, lithograph by Van Lier frères, between 1834 and 1850. Rijksmuseum, RP-P-OB-76.156. Public domain') },
  { ch: 'premiere', t: 'Stage machinery', s: 'Backstage', href: 'walk.html#backstage', pic: ART('assets/media/bs-section.webp', 720, 1147, 'A cross-section of a stage, from Moynet’s L’envers du théâtre, 1888. National Library of Poland (Polona). Public domain (author died 70+ years ago; faithful scan)') },
  { ch: 'premiere', t: 'The lost theatre', s: 'Rue Le Peletier', href: 'walk.html#rue', pic: ART('archive/peletier/1875-leymonnerye-ruines-opera.webp', 1483, 1600, 'Ruins of the Opéra in rue Le Peletier, March 1875, drawing by Léon Leymonnerye. Musée Carnavalet, D.8021(1350). CC0') },
  { ch: 'versions', t: 'Versions', s: 'From 1841 to today in one turn', href: 'versions.html', pic: ART('assets/media/ver-grisi.webp', 720, 1013, 'Carlotta Grisi as Giselle, print by A. E. Chalon and J. H. Robinson, 1844–45. New York Public Library, b12149132. Public domain (published 1840s; faithful scan)') },
  { ch: 'versions', t: 'Through the Veil', s: 'Seven characters across versions', href: 'through-the-veil.html', pic: ART('archive/1842-fitzjames-mabille-giselle-lithograph-nypl.webp', 899, 1200, 'Nathalie Fitzjames and Auguste Mabille in Giselle, lithograph, 1842. New York Public Library') },
  { ch: 'versions', t: 'The Giselles', s: 'First Giselles of nine cities', href: 'giselles.html', pic: ART('archive/clean/1841-grisi-petipa-pas-des-vendanges-nypl-5243494.webp', 941, 1200, 'Carlotta Grisi and Petipa in the pas des vendanges from Giselle, a lithograph by Victor Coindre, 1840 to 1849. New York Public Library, b12149133. Public domain (published 1840s; faithful scan)') },
  { ch: 'readings', t: 'From the other side', s: 'Who tells the story', href: 'another.html', pic: ART('archive/clean/1845-grisi-dans-giselle-grave-nypl-b12158838.webp', 879, 1200, 'Carlotta Grisi in Giselle, 1845. New York Public Library, b12158838. Public domain (published 1845; faithful scan)') },
  { ch: 'readings', t: 'Essays', s: 'Archive', href: 'walk.html#archive', pic: ART('archive/1836-die-willy-lyser-nypl.webp', 759, 504, 'Die Willy, Johann Peter Lyser, 1836. New York Public Library. Public domain (published 1836; faithful scan)') },
  { ch: 'basics', t: 'Ballet 101', s: 'An evening at the ballet', href: 'ballet-101.html', pic: ART('archive/clean/1874-degas-the-dance-class-met-1987.47.1.webp', 1111, 1200, 'Edgar Degas, The Dance Class, 1874. The Metropolitan Museum of Art') },
  { ch: 'readings', t: 'Sources', s: 'Every reference', href: 'sources.html', pic: ART('archive/peletier/1865-marville-passage-opera-PH418.webp', 1041, 1600, 'Charles Marville, Passage de l’Opéra, 1865 to 1868. Musée Carnavalet') },
];

// Where a page sits: its chapter, item and evening stop. Theatre scenes 8 to 11 are Act II.
export function whereIs(path) {
  const [dir, full = ''] = path.split('#'), file = dir.replace(/^.*\//, ''), hash = full.split('/')[0];   // #backstage/1720-… sits under Stage machinery
  const f = file || 'walk.html', href = hash ? (/^essay-(gautier-letter|adam-memoirs|gautier-baschet|premiere-cast|gautier-grisi|moncrieff)$/.test(hash) ? 'walk.html#essay-gautier-letter' : /^essay-/.test(hash) && hash !== 'essay-smith' ? 'walk.html#archive' : `${f}#${hash}`) : f;   // a primary source sits under Archive · Primary sources, any other essay under Archive · Essays
  let ch = null, item = null;
  exact: for (const c of CHAPTERS) for (const it of c.items) {
    if (it.href === href) { ch = c; item = it; break exact; }
  }
  if (!ch) bare: for (const c of CHAPTERS) for (const it of c.items) {
    if (it.href.split('#')[0] === f && !it.href.includes('#')) { ch = c; item = it; break bare; }
  }
  const scene = +((hash.match(/^scene-(\d+)$/) || [])[1] || 0);
  if (!ch && f === 'theatre.html') { ch = CHAPTERS[0]; item = ch.items.find((it) => it.href === `theatre.html#scene-${scene >= 8 ? 8 : 1}`) || ch.items[0]; }   // every scene sits under its act
  if (!ch && f === 'walk.html') { ch = CHAPTERS[1]; item = ch.items[0]; }
  const stop = f === 'theatre.html' ? (scene >= 8 ? 'act2' : 'act1')
    : (EVENING.find((e) => e.items.some((i) => i.href === href)) || EVENING.find((e) => e.items.some((i) => i.href.split('#')[0] === f && f !== 'walk.html')) || { id: f === 'walk.html' ? 'act1' : 'after' }).id;
  return { ch, item, stop, file: f, label: UTIL.find((u) => u.href === f)?.t || (f === '404.html' ? 'Page not found' : null) };
}
// Je suis le spectre d'une rose que tu portais hier au bal.
