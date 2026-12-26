// The print and its map always share a coordinate system, including the margins.
// Windows are centre x/y and width as fractions of the original sheet.
// Levels are the black and white points of the ink. Light paper falls away.
export const plates = {
  vendanges: {
    title: 'Pas des vendanges', ref: 'src-nypl-giselles-vendanges',
    src: 'archive/clean/1841-grisi-petipa-pas-des-vendanges-nypl-5243494.webp',
    ratio: 1.14, detail: [.477, .368, .475], levels: [.16, .64], range: [.02, .38],
  },
  willy: {
    title: 'Die Willy', ref: 'img-willy-lyser', src: 'archive/1836-die-willy-lyser-nypl.webp',
    ratio: 1.75, detail: [.5, .47, .83], levels: [.21, .94], range: [.08, .95],
  },
  duet: {
    title: 'A pas de deux', ref: 'img-fitzjames-mabille',
    src: 'archive/1842-fitzjames-mabille-giselle-lithograph-nypl.webp',
    ratio: 1.07, detail: [.505, .535, .514], levels: [.19, .87], range: [.77,.998],
  },
  grave: {
    title: 'Grisi at the grave', ref: 'img-aud-grisi',
    src: 'archive/clean/1845-grisi-dans-giselle-grave-nypl-b12158838.webp',
    ratio: 8/7, detail: [.492, .448, .78], levels: [.126, .78], range: [.09,.52],
  },
  waltzes: {
    title: 'The Night Dancers Waltzes', ref: 'img-waltzes',
    src: 'archive/1844-night-dancers-waltzes-cover-nypl.webp', ratio: 1.25, detail: [.5,.53,.85], levels: [.16, .99],
  },
  portrait: {
    title: 'Carlotta Grisi · La Giselle', ref: 'src-nypl-giselles-chalon',
    src: 'archive/clean/1844-grisi-la-giselle-nypl-b12149132.webp', ratio: .89, detail: [.493,.503,.51], levels: [.16, .76],
  },
  opera: {
    title: 'The façade of the Opéra', ref: 'img-rue-facade',
    src: 'archive/peletier/carnavalet-maquette-facade-PM43-01.webp',
    ratio: 1.56, detail: [.49, .348, .75], levels: [.275, .82], range: [.44, .99],
    description: 'Turn Duclaux’s model of the Salle Le Peletier and compare the arched windows with the Marigold depth map. Musée Carnavalet.',
  },
};
for (const [id, plate] of Object.entries(plates)) plate.depth = 'assets/depth/' + id + '-depth-hq.webp';

// The nine scenes in the theatre, including two music covers.
for (const [id, title, year = 1845, ref = 'src-beautes-1845-scan'] of [
  ['village', 'Giselle’s village'],
  ['hunt', 'The hunting party'],
  ['harvest', 'Queen of the harvest'],
  ['songs', 'Admired Songs from the Opera of Giselle', 1847, 'img-songs'],
  ['mad', 'Giselle falls'],
  ['waltz', 'The waltz', 1844, 'img-waltzes'],
  ['clearing', 'The clearing'],
  ['glade', 'The Wilis under the trees'],
  ['cross', 'At the cross'],
]) {
  const name = ({ glade: 'wilis-glade', songs: 'harvest' })[id] || id;
  const stem = 'assets/acts/act-' + name + '-' + year;
  plates[id] = { title, ref, src: stem + '.webp', depth: stem + '-depth-hq.webp' };
}
