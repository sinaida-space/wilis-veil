// The Theatre Atlas, inside the Auditorium room: a night-ground Swiss-poster scroll following From the other side.
// At the top, the 3D point-cloud Salle Le Peletier turns slowly and can be dragged in any direction. Below it, vertical
// scroll drives horizontal rows of the 1841 hall essays and the theatres by year, with Bayer-dithered photographs that
// reveal the original print on hover (or tap on touch screens).
// Facts and sources: sources.html, group "Theatres".

const IMG = 'archive/theatres/';
const BOX = 'boxes', AMPH = 'boxes and amphitheatre', BALC = 'two balconies';

export const THEATRES = [
  {
    id: 'peletier', g: 'lost', w: 1600, h: 1352, name: 'Salle Le Peletier, Paris', year: '1841', plan: AMPH,
    img: '1820-le-peletier-facade-maquette.webp', pos: '50% 50%',
    alt: 'A pale model of the Salle Le Peletier façade standing on an oval gilded base, with arched windows in two storeys and a pitched roof.',
    credit: 'Model of the façade, maker Duclaux, between 1820 and 1873, Musée Carnavalet, Paris Musées, CC0.',
    link: 'https://www.parismuseescollections.paris.fr/fr/musee-carnavalet/oeuvres/facade-de-l-ancien-opera-de-paris',
    why: 'Giselle was born in this house: Carlotta Grisi danced the first Giselle at the Salle Le Peletier on 28 June 1841. The hall burned in October 1873 and was demolished in 1875.',
    spots: [
      { x: 38, y: 36, t: 'The façade', d: 'Alexis Donnet, who recorded the Paris theatres, measured the façade at 180 feet across, with two storeys of nine arches each. The Opéra’s own history says the hall was designed and built as a temporary theatre, and the company stayed fifty-two years, until it moved to the Palais Garnier in 1875.' },
      { off: 1, t: '41 boxes a tier', d: 'Donnet counted 41 boxes on each tier of the hall.' },
      { off: 1, t: 'The amphitheatre', d: 'The fourth tier opened at the back into an amphitheatre for about 200 spectators, with a fifth row of boxes above it, according to Donnet’s survey.' },
      { off: 1, t: 'The Foyer de la Danse', d: 'Subscribers mingled with the dancers in the Foyer de la Danse before performances. The foyer stood backstage in the former Hôtel de Choiseul.' },
    ],
  },
  {
    id: 'majesty', g: 'lost', name: 'Her Majesty’s Theatre, London', year: '1842', plan: '',
    w: 1600, h: 1184, img: '1850s-her-majestys-theatre-plan-nypl.webp',
    alt: 'A coloured seating plan of Her Majesty’s Theatre: a horseshoe of numbered boxes in tiers around the pit, with the orchestra and the stage at the bottom and gallery stalls at the top.',
    credit: 'A Plan of Her Majesty’s Theatre, chromolithograph by M. & N. Hanhart, London, 1850s. NYPL believes it is in the public domain (record checked 1 December 2026).',
    link: 'https://digitalcollections.nypl.org/items/79a73ff0-2a5e-0133-4988-58d385a7b928',
    why: 'London first saw Giselle here on 12 March 1842, with Carlotta Grisi in the title role and Jules Perrot, the ballet’s co-choreographer, as Albrecht. Fire destroyed this house in 1867.',
    spots: [
      { x: 27, y: 62, t: 'The arcade', d: 'The arcade at street level is the colonnade of the theatre front, which John Nash and George Repton added in 1816 to 1818; the covered Royal Opera Arcade on the west side belongs to the same scheme.' },
      { x: 62, y: 40, t: 'A new name', d: 'The house was called the King’s Theatre until Queen Victoria’s accession in 1837 and Her Majesty’s Theatre from 1837 to 1901. John Nash and George Repton gave it new façades in 1816 to 1818.' },
      { x: 50, y: 16, t: 'The fire', d: 'Fire destroyed the house in 1867, and Charles Lee rebuilt it in 1868 to 1869.' },
    ],
  },
  {
    id: 'kamenny', g: 'lost', name: 'Bolshoi Kamenny Theatre, St Petersburg', year: '1842', plan: '',
    why: 'Russia first saw Giselle here on 30 December 1842 (18 December in the Russian calendar of the day), with Yelena Andreyanova in the title role, staged by Antoine Titus. The building was later rebuilt into the St Petersburg Conservatory.',
    spots: [
      { x: 55, y: 20, t: 'A benefit night', d: 'The Russian premiere of Giselle was a benefit night for Antoine Titus, the ballet master who staged it. Doug Fullington notes in Alastair Macaulay’s Q&A that in St Petersburg in 1842 the ballet appears to have been given on its own, while in Paris it shared the bill with an act of an opera.' },
    ],
  },
  {
    id: 'garnier', today: [{ t: 'Paris Opera Ballet, season 2025/26', u: 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle' }, { t: 'season 2026/27', u: 'https://www.operadeparis.fr/en/season-26-27/ballet/giselle' }], g: 'standing', w: 1216, h: 1600, name: 'Palais Garnier, Paris', year: '1875', plan: BOX,
    img: '1890-palais-garnier-grand-escalier-neurdein.webp', pos: '50% 40%',
    alt: 'A sepia photograph of the Grand Staircase of the Palais Garnier: a wide white flight of marble steps divides under arches and columns, with bronze lamp-bearing figures at the balustrade.',
    credit: 'Neurdein Frères, “Le Grand Escalier de l’Opéra”, between 1880 and 1900, Musée Carnavalet, Paris Musées, CC0.',
    link: 'https://www.parismuseescollections.paris.fr/fr/musee-carnavalet/oeuvres/le-grand-escalier-de-l-opera-9eme-arrondissement-paris',
    why: 'The Ballets Russes brought Giselle back to the Paris Opéra in June 1910 with Tamara Karsavina and Vaslav Nijinsky, and Olga Spessivtseva danced it there in the 1924 revival.',
    spots: [
      { x: 41, y: 73, t: 'The Grand Staircase', d: 'The staircase is white Carrara marble set with marbles of other colours, and each step has its own curve, from concave to convex, to sharpen the perspective. The Opéra’s guide calls it a stage of its own, where the audience paraded and watched from the balconies. The house opened on 5 January 1875.' },
      { x: 71, y: 46, t: 'Lamps', d: 'Bronze figures bearing lamps stand at the foot of the balustrade, as this photograph from the 1880s or 1890s shows.' },
    ],
  },
  {
    id: 'roh', today: [{ t: 'The Royal Ballet', u: 'https://www.rbo.org.uk/tickets-and-events/giselle-marius-petipa-details' }], w: 900, h: 1600, g: 'standing', name: 'Royal Opera House, London', year: '1858', plan: AMPH,
    img: 'photo-royal-opera-house.webp',
    alt: 'The auditorium of the Royal Opera House in low light: a pale ribbed dome with a round opening at its centre, and three curving tiers of balconies lined with small lamps, with red-curtained boxes on the lowest tier.',
    credit: 'Photo: Sinaida Krivchenko.',
    why: 'The Royal Ballet first danced Giselle on this stage on 12 June 1946, under its old name, the Sadler’s Wells Ballet. Peter Wright made The Royal Ballet’s own staging of Giselle here in 1985.',
    spots: [
      { x: 42, y: 26, t: 'Above the stage', d: 'Edward Middleton Barry rebuilt the house in 1858, and his proscenium carried a medallion portrait of Queen Victoria.' },
      { x: 50, y: 8, t: 'The ceiling', d: 'A great gas chandelier hung in the 1858 hall and was lowered through the opening in the domed ceiling.' },
      { x: 9, y: 66, t: 'Boxes by the stage', d: 'The royal box sat on the north side of the grand tier next to the proscenium, and the royal boxes were entered from Floral Street.' },
      { off: 1, t: 'A smoking-room', d: 'The royal suite had an ante-room with a mirror, so that attendants could see the stage, and a basement foyer that the Survey of London calls a “foyer or smoking-room”.' },
    ],
  },
  {
    id: 'dno', today: [{ t: 'Dutch National Ballet', u: 'https://www.operaballet.nl/en/dutch-national-ballet/2023-2024/giselle' }], g: 'modern', w: 1600, h: 1057, name: 'Dutch National Opera & Ballet, Amsterdam', year: '1986', plan: BALC,
    img: '1986-muziektheater-opening-demonstrators-anefo.webp', pos: '50% 50%',
    alt: 'Opening night of the Muziektheater in Amsterdam on 23 September 1986: demonstrators outside the building.',
    credit: 'Opening night, 23 September 1986, photograph by Rob Croes / Anefo, Nationaal Archief, 933-7681. CC0.',
    link: 'https://commons.wikimedia.org/wiki/File:Opening_Muziektheater_in_Amsterdam_in_aanwezigheid_van_Koningin_Beatrix_en_Prins_Claus,_23_september_1986,_Bestanddeelnr_933-7681.jpg',
    why: 'Rachel Beaujean and Ricardo Bustamante made Dutch National Ballet’s own Giselle in 2009, after Petipa, Coralli and Perrot, with designs by Toer van Schayk. It returned to the main stage from 12 October to 19 November 2023.',
    spots: [
      { off: 1, t: 'The balconies', d: 'The hall is a proscenium theatre with two semi-circular balconies, which keep the balcony seats comparatively close to the stage.' },
      { off: 1, t: 'The stage', d: 'The house opened on 23 September 1986 and seats about 1,600 people.' },
      { off: 1, t: 'A bowl', d: 'Where Le Peletier arranged the audience as a ring to be seen, this hall arranges it as a bowl pointed at the stage.' },
      { off: 1, t: 'Opening night, 1986', d: 'On 23 September 1986, the evening the house opened, demonstrators gathered outside. Riot police pushed them back over the Blaauwbrug, and Queen Beatrix and Prince Claus came in through the artists’ entrance because of the disturbances, according to the captions of the Nationaal Archief photographs.' },
      { off: 1, t: 'Royal evenings', d: 'The house is also where the company that dances Giselle here marks its royal occasions. On 13 September 2011 Dutch National Ballet opened its fiftieth anniversary season with a gala attended by Queen Beatrix, Crown Prince Willem-Alexander and Princess Máxima.' },
      { off: 1, t: 'Het', d: 'In Dutch the company is Het Nationale Ballet, and het is the Dutch article, like the English the. Hans van Manen’s Three Pieces for HET, first danced in Amsterdam on 14 June 1997, carries that short form in its title.' },
    ],
    archive: [
      { src: '1986-muziektheater-opening-artists-entrance-anefo.webp', alt: 'Queen Beatrix and Prince Claus arriving at the Muziektheater on 23 September 1986.', caption: 'The Queen and the Prince arrive by the artists’ entrance because of the disturbances.', credit: 'Rob Croes / Anefo, Nationaal Archief, 933-7684. CC0.' },
    ],
  },
  {
    id: 'bolshoi', w: 1200, h: 1600, g: 'standing', name: 'Bolshoi Theatre, Moscow', year: '1856', plan: BOX,
    img: 'photo-bolshoi.webp',
    alt: 'Looking up in the Bolshoi Theatre: the painted ceiling with figures in its panels and a round gilded chandelier, curving tiers of gilded balconies, and the royal box under a red canopy with gold tassels.',
    credit: 'Photo: Sinaida Krivchenko.',
    why: 'Alexei Ratmansky’s Giselle premiered at the Bolshoi on 21 November 2019, built from the notations of 1899 and 1903 and Justamant’s manuscript.',
    spots: [
      { x: 64, y: 38, t: 'The central box', d: 'In Moscow the Bolshoi’s central box was the royal box, and the Russian imperial crest of 1856 still hangs above it.' },
      { x: 38, y: 44, t: 'Tiers of boxes', d: 'The hall rises in tiers of gilded boxes around the stalls. Mihály Zichy, a court painter, showed it full for the coronation of Alexander II in 1856.' },
      { off: 1, t: 'After the fire', d: 'A fire in 1853 caused extensive damage, and the architect Alberto Cavos led the rebuilding.' },
    ],
  },
  {
    id: 'mariinsky', today: [{ t: 'Mariinsky Theatre', u: 'https://www.mariinsky.ru/playbill/repertoire/ballet/giselle/' }], w: 1600, h: 582, g: 'standing', name: 'Mariinsky Theatre, St Petersburg', year: '1860', plan: BOX,
    img: 'photo-mariinsky.webp',
    alt: 'A panorama of the Mariinsky Theatre auditorium from the stalls: the painted curtain closed on the stage, tiers of gilded boxes lit by small lamps on both sides, and the audience in the stalls.',
    credit: 'Photo: Sinaida Krivchenko.',
    why: 'Marius Petipa’s first revival of Giselle opened here on 17 February 1884, and he revived it again in 1887, 1889, 1899, and 1903.',
    spots: [
      { off: 1, t: 'The house', d: 'The Mariinsky opened on 2 October 1860 with Glinka’s A Life for the Tsar, in a building by the architect Alberto Cavos.' },
      { x: 82, y: 30, t: 'The last revival', d: 'Petipa’s final revival of Giselle, on 13 May 1903, was made for the ballerina Anna Pavlova.' },
    ],
  },
  {
    id: 'met', today: [{ t: 'American Ballet Theatre', u: 'https://www.abt.org/events/giselle/' }], w: 1200, h: 1600, g: 'modern', name: 'Metropolitan Opera House, New York', year: '1966', plan: '',
    img: 'photo-metropolitan-opera.webp',
    alt: 'Starburst chandeliers of glass rods and small lights hanging one below another in front of tall arched windows, under a gold ceiling, at the Metropolitan Opera House.',
    credit: 'Photo: Sinaida Krivchenko.',
    why: 'Ballet Theatre, now American Ballet Theatre, first staged Giselle on 12 January 1940 in New York, a day after the company’s debut at the Center Theatre. The Metropolitan Opera House at Lincoln Center dates from 1966.',
    spots: [
      { x: 45, y: 62, t: 'Chandeliers', d: 'The chandeliers were a gift of the Republic of Austria to the United States. Hans Harald Rath of the Viennese glassmakers Lobmeyr designed them in close work with Wallace K. Harrison, the architect of the house, according to Lobmeyr.' },
      { off: 1, t: 'The 1940 staging', d: 'Google Arts & Culture credits the dancer Anton Dolin with the 1940 staging, after Jean Coralli.' },
    ],
  },
  {
    id: 'coliseum', today: [{ t: 'English National Ballet', u: 'https://www.ballet.org.uk/production/akram-khans-giselle/' }], g: 'standing', name: 'London Coliseum', year: '1904', plan: '',
    why: 'Dance Theatre of Harlem first danced Creole Giselle at the London Coliseum in July 1984, in a staging by Frederic Franklin of an idea by the company’s founder, Arthur Mitchell.',
    spots: [
      { x: 50, y: 68, t: 'The premiere', d: 'Jann Parry dates the premiere of Creole Giselle to 18 July 1984 at the London Coliseum.' },
      { off: 1, t: 'Louisiana', d: 'Creole Giselle moves the story from the German village of the 1841 libretto to pre-Civil War Louisiana, among free people of colour, with sets and costumes by Carl Michel.' },
      { off: 1, t: 'Class, not nobility', d: 'Rank in the story follows how many generations a family stands from slavery, an idea Mitchell took from a New Orleans tour, where he heard of wealthy free Black plantation owners.' },
      { off: 1, t: 'Why Mitchell did it', d: 'Jann Parry reports that Arthur Mitchell, who founded Dance Theatre of Harlem in 1969, saw no point in his dancers pretending to be Rhineland peasants.' },
    ],
  },
  {
    id: 'ncpa', g: 'modern', name: 'National Centre for the Performing Arts, Beijing', year: '2007', plan: '',
    why: 'The National Ballet of China danced Giselle in the Opera House of this centre on 4 December 2015, in a production credited to Coralli, Perrot and Petipa and directed by Ying Feng.',
    spots: [
      { x: 46, y: 46, t: 'Four halls', d: 'The centre lists four major auditoriums: the Opera House, the Concert Hall, the Theatre and a multi-functional theatre.' },
      { off: 1, t: 'The Opera House', d: 'The centre says its Opera House holds 2,081 seats and serves mainly opera, dance drama and large-scale performances.' },
    ],
  },
  {
    id: 'guangzhou', g: 'modern', name: 'Guangzhou Opera House', year: '2010', plan: '',
    why: 'The National Ballet of China brought La Bayadère to this house on 8 and 9 March 2025, its first staging of that ballet in Guangzhou.',
    spots: [
      { x: 70, y: 60, t: 'Two boulders', d: 'Zaha Hadid Architects, who worked on the project from 2004 to 2010, describe a twin boulder design and a building overlooking the Pearl River.' },
    ],
  },
  {
    id: 'harbin', g: 'modern', name: 'Harbin Opera House', year: '2015', plan: '',
    why: 'MAD, the studio of Ma Yansong, completed this house in December 2015 among the wetlands of the Songhua River.',
    spots: [
      { x: 46, y: 52, t: 'The shell', d: 'Dezeen describes an exterior of smooth white aluminium panels and glass.' },
      { off: 1, t: 'Two theatres', d: 'The grand theatre holds up to 1,600 people, and a smaller, more intimate hall 400.' },
    ],
  },
  {
    id: 'basel', g: 'openair', name: 'Rosenfeldpark, Basel', year: '1959', plan: '',
    why: 'Basler Freilichtspiele staged Giselle under the open sky in Rosenfeldpark from 19 to 31 August 1959. Armin Hofmann’s celebrated 1959 poster for this exact open-air production (a blurred ballerina photographed by Paul Merkle beside vertical white type on black) is the graphic model behind Wili’s Veil.',
    today: [
      { t: 'See the 1959 poster at MoMA', u: 'https://www.moma.org/collection/works/6775' },
      { t: 'Cooper Hewitt record (1997-19-142)', u: 'https://collection.cooperhewitt.org/objects/18666261/' },
    ],
    spots: [
      { off: 1, t: 'The poster', d: 'Printed as an offset lithograph by Wassermann A.G., Basel (127.6 × 90.2 cm), held by MoMA, SFMOMA and Cooper Hewitt. Because Armin Hofmann died in 2020, the poster remains in copyright and is linked directly in museum collections rather than reproduced here.' },
      { off: 1, t: 'Park as stage', d: 'Without a fly tower, traps or gaslight wings, open-air Giselle depends on a temporary sprung floor, side lighting towers and the real night sky for Act II.' },
    ],
  },
  {
    id: 'caracalla', g: 'openair', w: 1400, h: 1087, name: 'Terme di Caracalla, Rome', year: 'Open air', plan: '',
    img: '1890s-terme-di-caracalla-anderson.webp',
    alt: 'Monumental brick arches and vaulted ruins of the Baths of Caracalla in Rome under bright sunlight, photographed in the late nineteenth century.',
    credit: 'Domenico Anderson (1854–1938), Roma: Terme di Caracalla, n. 116. Public domain.',
    link: 'https://commons.wikimedia.org/wiki/File:Anderson,_Domenico_(1854-1938)_-_n._0116_-_Roma_-_Terme_di_Caracalla.jpg',
    why: 'Teatro dell’Opera di Roma uses the ancient Roman Baths of Caracalla as its summer open-air stage; its historical archive records Giselle staged among the ruins in 1988, 2008 and 2012.',
    today: [{ t: 'Teatro dell’Opera di Roma Historical Archive', u: 'https://archiviostorico.operaroma.it/' }],
    spots: [
      { off: 1, t: 'Three summer stagings', d: 'The Rome Opera archive documents stagings after Coralli and Perrot by Mario Pistoni (July–August 1988), Carla Fracci (August 2008) and Patrice Bart (June–July 2012).' },
    ],
  },
  {
    id: 'herodes', g: 'openair', w: 902, h: 642, name: 'Odeon of Herodes Atticus, Athens', year: 'Open air', plan: '',
    img: '1869-odeon-herodes-atticus-des-granges.webp',
    alt: 'The stone arches and tiered facade of the ancient Odeon of Herodes Atticus below the Acropolis in Athens, photographed in 1869.',
    credit: 'Paul des Granges (1825–1911), L’Odéon d’Hérode Atticus, negative 1869, print 1881, Numistral (Gl.I.A.b.33). Public domain.',
    link: 'https://commons.wikimedia.org/wiki/File:L%27Od%C3%A9on_d%27H%C3%A9rode_Atticus._-_(Gl.I.A.b.33).jpg',
    why: 'Built on the southwest slope of the Acropolis in the second century AD, this stone amphitheatre hosts summer classical ballet and Giselle performances during the Athens Epidaurus Festival.',
    spots: [
      { off: 1, t: 'Return to the amphitheatre', d: 'Wagner looked to the ancient amphitheatre when he swept away side boxes at Bayreuth in 1876; open-air stagings in Athens place the Romantic ballet back inside an actual ancient stone semi-circle.' },
    ],
  },
];

export const GROUPS = [
  { id: 'lost', name: 'Lost houses', blurb: 'All three theatres of Giselle’s 1841–1842 premieres (Paris, London and St Petersburg) burned or were rebuilt beyond recognition.' },
  { id: 'standing', name: 'Historic houses still standing', blurb: 'Nineteenth- and early twentieth-century horseshoe halls with gilded tiers where Giselle is still danced today.' },
  { id: 'modern', name: 'Modern halls', blurb: 'Acoustic bowls, open sightlines and civic foyers built after the tiered box hierarchy gave way.' },
  { id: 'openair', name: 'Under the open sky', blurb: 'Parks, Roman ruins and ancient stone amphitheatres where Giselle leaves the fly tower behind, including the 1959 Basel open-air staging that inspired this site’s poster.' },
];

const GLYPH = {
  [AMPH]: '<path d="M10 6h40" /><path d="M8 12c0 20 8 28 22 28s22-8 22-28" /><path d="M14 14c0 14 6 20 16 20s16-6 16-20" /><path d="M20 16c0 8 4 12 10 12s10-4 10-12" />',
  [BOX]: '<path d="M10 6h40" /><path d="M8 12c0 20 8 28 22 28s22-8 22-28" /><path d="M14 14c0 14 6 20 16 20s16-6 16-20" />',
  [BALC]: '<path d="M10 6h40" /><path d="M18 14c0 8 5 12 12 12s12-4 12-12" /><path d="M10 22c0 12 8 18 20 18s20-6 20-18" />',
};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const nb = (s) => String(s).replace(/(^|\s)([A-Za-z]{1,2}|[0-9]{1,2})\s(?=\S)/g, '$1$2\u00a0').replace(/\s(\S+)$/, '\u00a0$1');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function split(name) { const i = name.lastIndexOf(', '); return i < 0 ? [name, ''] : [name.slice(0, i), name.slice(i + 2)]; }

function figure(src, w, h, alt, cap, credit, link) {
  const a = link ? ` <a href="${esc(link)}" rel="noopener" target="_blank">Source&nbsp;↗</a>` : '';
  return `<figure class="atl-fig"><img src="${IMG + esc(src)}"${w ? ` width="${w}" height="${h}"` : ''} alt="${esc(alt)}" loading="lazy" decoding="async"><figcaption>${cap ? `${esc(nb(cap))} ` : ''}<span>${esc(credit)}${a}</span></figcaption></figure>`;
}

function theatreCard(T) {
  const [name, city] = split(T.name);
  const notes = (T.spots || []).map((s) => `<li><b>${esc(s.t)}.</b> ${esc(nb(s.d))}</li>`).join('');
  const pics = T.img ? figure(T.img, T.w, T.h, T.alt, '', T.credit, T.link) + (T.archive || []).map((p) => figure(p.src, 0, 0, p.alt, p.caption, p.credit)).join('') : '';
  return `<article class="atl-card dot-in${pics ? ' has-pic' : ''}" id="atl-${T.id}">
    <p class="atl-y">${esc(T.year)}</p>
    <h4 class="atl-n">${esc(name)}</h4>${city ? `<p class="atl-c">${esc(city)}</p>` : ''}
    ${T.plan ? `<p class="atl-plan"><svg viewBox="0 0 60 44" width="32" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">${GLYPH[T.plan]}</svg><span>Seating: ${esc(T.plan)}</span></p>` : ''}
    ${pics ? `<div class="atl-pics">${pics}</div>` : ''}
    <p class="atl-why">${esc(nb(T.why))}</p>
    ${T.today ? `<p class="atl-next"><b>Giselle here today.</b> ${T.today.map((l) => `<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(nb(l.t))}\u00a0↗</a>`).join(' · ')}</p>` : ''}
    ${notes ? `<ul class="atl-notes">${notes}</ul>` : ''}
  </article>`;
}

function spreadCard(sp) {
  const paras = Array.isArray(sp.body) ? sp.body : String(sp.body || '').split(/\n\s*\n/);
  const srcs = (sp.sources || []).map((so) => `<li><a href="${esc(so.u)}" target="_blank" rel="noopener">${esc(so.t)}\u00a0↗</a></li>`).join('');
  return `<article class="atl-card atl-spread dot-in">
    ${sp.h ? `<h4 class="atl-n">${esc(sp.h)}</h4>` : ''}
    ${paras.filter((t) => t.trim()).map((t) => `<p class="atl-p">${esc(nb(t.trim()))}</p>`).join('')}
    ${srcs ? `<ul class="atl-srcs">${srcs}</ul>` : ''}
  </article>`;
}

export function theatreAtlas(isReduced, { scroller, onOrbit } = {}) {
  const el = document.createElement('div');
  el.className = 'atlas atl-ev-wrap';
  el.setAttribute('aria-label', 'The auditorium and theatre atlas');

  const byYear = THEATRES.map((t, i) => [t, i]).sort((a, b) => (+a[0].year - +b[0].year) || (a[1] - b[1])).map((x) => x[0]);
  const eraHtml = GROUPS.map((g) => {
    const items = byYear.filter((t) => t.g === g.id);
    return `<li class="atl-step" id="atl-g-${g.id}">
      <div class="atl-pin">
        <div class="atl-head dot-in">
          <p class="atl-span">${esc(g.span)}</p>
          <h3>${esc(g.name)}</h3>
          <p class="atl-blurb">${esc(nb(g.blurb))}</p>
        </div>
        <div class="atl-track"><div class="atl-row">${items.map(theatreCard).join('')}</div></div>
      </div>
    </li>`;
  }).join('');

  el.innerHTML = `<div class="atl-stage" aria-label="Salle Le Peletier in points: drag to turn">
      <div class="atl-stage-bar">
        <span class="atl-drag-hint">Drag to turn the 1841 hall</span>
        <button type="button" class="pel-back atl-back">← Back to the hall</button>
      </div>
    </div>
    <div class="atl-body">
      <header class="atl-intro">
        <h3 tabindex="-1" class="atl-title print">The auditorium</h3>
        <p class="atl-sub">Salle Le&nbsp;Peletier in&nbsp;1841, and&nbsp;the&nbsp;houses where Giselle played after&nbsp;it. Scroll down to&nbsp;move through each&nbsp;era; hover a&nbsp;photograph to&nbsp;clear the&nbsp;dots.</p>
        <nav class="atl-toc" aria-label="Eras in the auditorium">
          <ol>
            <li><button type="button" data-atl-to="atl-g-hall">1841 · The hall</button></li>
            ${GROUPS.map((g) => `<li><button type="button" data-atl-to="atl-g-${g.id}">${esc(g.span)} · ${esc(g.name)}</button></li>`).join('')}
          </ol>
        </nav>
      </header>
      <ol class="atl-steps">
        <li class="atl-step" id="atl-g-hall">
          <div class="atl-pin">
            <div class="atl-head dot-in">
              <p class="atl-span">1841</p>
              <h3>The Salle Le&nbsp;Peletier</h3>
              <p class="atl-blurb">Boxes built for&nbsp;looking, the&nbsp;foyer behind the&nbsp;stage, premiere night, and&nbsp;the&nbsp;hall that turned the&nbsp;audience around.</p>
            </div>
            <div class="atl-track"><div class="atl-row" data-atl-spreads></div></div>
          </div>
        </li>
        ${eraHtml}
      </ol>
      <div class="atl-foot">
        <button type="button" class="pel-next atl-next-btn" data-room="pit">Next: Orchestra pit →</button>
      </div>
    </div>`;

  const stage = el.querySelector('.atl-stage');
  const intro = el.querySelector('.atl-intro');
  const tocBtns = [...el.querySelectorAll('[data-atl-to]')];
  const spreadRow = el.querySelector('[data-atl-spreads]');
  let blocks = [];
  let active = false, ticking = false;
  let userYaw = 0, userTilt = 0, scrollYaw = -0.55, scrollTilt = -0.04, drag = null;

  function emitOrbit() {
    if (onOrbit) onOrbit({ yaw: userYaw + scrollYaw, tilt: userTilt + scrollTilt, hand: !!drag });
  }

  function collectBlocks() {
    blocks = [...el.querySelectorAll('.atl-step')].map((step) => ({
      el: step,
      pin: step.querySelector('.atl-pin'),
      track: step.querySelector('.atl-track'),
      row: step.querySelector('.atl-row'),
      items: [...step.querySelectorAll('.dot-in')],
      dist: 0, stick: 0, dwell: 0,
    }));
  }
  collectBlocks();

  const setA = (node, a) => {
    a = isReduced() ? 1 : clamp(a);
    const r = Math.round(a * 50) / 50;
    if (node._a === r) return;
    node._a = r;
    node.style.setProperty('--a', r);
    node.classList.toggle('whole', r >= 1);
  };

  function measure() {
    if (!scroller || !active) return;
    const vh = scroller.clientHeight || innerHeight;
    const stageH = stage ? stage.offsetHeight : 0;
    const stickTop = Math.round(stageH + 12);
    const dwell = Math.round(vh * (isReduced() ? 0.04 : 0.1));
    for (const b of blocks) {
      b.el.style.height = 'auto';
      b.pin.style.position = 'static';
      if (b.row) b.row.style.transform = 'none';
    }
    for (const b of blocks) {
      const h = b.pin.offsetHeight;
      const last = b.row && b.row.lastElementChild;
      b.dist = last ? Math.max(0, last.offsetLeft) : 0;
      b.dwell = dwell;
      b.stick = Math.max(24, Math.round(stageH));
      b.pin.style.position = '';
      b.pin.style.top = `${b.stick}px`;
      b.el.style.height = `${Math.ceil(h + dwell * 2 + b.dist)}px`;
    }
    frame();
  }

  function frame() {
    ticking = false;
    if (!scroller || !active) return;
    const sRect = scroller.getBoundingClientRect();
    const vw = sRect.width || innerWidth, vh = sRect.height || innerHeight;
    const stageH = stage ? stage.offsetHeight : 0;
    // Scroll drives the 3D hall's orbit (no idle spinning when the visitor is still).
    const maxS = Math.max(1, scroller.scrollHeight - vh);
    const q = clamp(scroller.scrollTop / maxS);
    const nextYaw = isReduced() ? 0 : -0.55 + 1.65 * q;
    const nextTilt = isReduced() ? 0 : -0.04 + 0.16 * Math.sin(q * Math.PI);
    if (Math.abs(nextYaw - scrollYaw) > 1e-4 || Math.abs(nextTilt - scrollTilt) > 1e-4) {
      scrollYaw = nextYaw;
      scrollTilt = nextTilt;
      emitOrbit();
    }
    if (intro) {
      const ir = intro.getBoundingClientRect();
      const ia = clamp((ir.bottom - stageH) / 90);
      intro.style.opacity = ia.toFixed(3);
    }
    let curId = blocks[0] ? blocks[0].el.id : '';
    for (const b of blocks) {
      const r = b.el.getBoundingClientRect();
      const top = r.top - sRect.top;
      const bot = r.bottom - sRect.top;
      if (top <= b.stick + 48) curId = b.el.id;
      if (bot < -vh * 0.5 || top > vh * 1.5) continue;
      const p = b.dist > 0 ? clamp((b.stick - top - b.dwell) / b.dist) : 0;
      if (b.row) b.row.style.transform = `translate3d(${(-p * b.dist).toFixed(1)}px, 0, 0)`;
      const pr = b.pin.getBoundingClientRect();
      const pinTop = pr.top - sRect.top;
      const pinA = clamp((pinTop - (b.stick - 64)) / 64);
      b.pin.style.setProperty('--pin-a', pinA.toFixed(3));
      const edge = b.track ? b.track.getBoundingClientRect().left : sRect.left;
      for (const node of b.items) {
        const e = node.getBoundingClientRect();
        const inRow = node.parentElement === b.row;
        const fromRight = (sRect.right - e.left) / (vw * 0.18);
        const fromLeft = inRow ? 1 - (edge - e.left) / Math.max(40, e.width * 0.35) : 9;
        const fromBelow = (sRect.bottom - e.top) / (vh * 0.14);
        setA(node, Math.min(fromRight, fromLeft, fromBelow));
      }
    }
    for (const btn of tocBtns) {
      const on = btn.dataset.atlTo === curId;
      btn.setAttribute('aria-current', on ? 'step' : 'false');
    }
  }

  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  if (scroller) scroller.addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { if (active) measure(); });

  // Jump to era or specific theatre row
  el.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-atl-to]');
    if (!btn || !scroller) return;
    const target = el.querySelector(`#${btn.dataset.atlTo}`);
    if (!target) return;
    const y = target.offsetTop - (stage ? stage.offsetHeight : 0) - 8;
    scroller.scrollTo({ top: Math.max(0, y), behavior: isReduced() ? 'auto' : 'smooth' });
  });

  // Drag to turn the 3D point-cloud auditorium at the top (no idle spin when the visitor is still).
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: userYaw, tilt: userTilt };
    stage.classList.add('turning');
    try { stage.setPointerCapture(e.pointerId); } catch {}
    emitOrbit();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    userYaw = drag.yaw + (e.clientX - drag.x) * 0.008;
    userTilt = clamp(drag.tilt + (e.clientY - drag.y) * 0.004, -0.35, 0.45);
    emitOrbit();
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    stage.classList.remove('turning');
    emitOrbit();
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  function setSpreads(spreads) {
    if (!spreadRow) return;
    spreadRow.innerHTML = (spreads || []).map(spreadCard).join('');
    collectBlocks();
    if (active) requestAnimationFrame(measure);
  }

  function setActive(on) {
    active = !!on;
    if (active) {
      userYaw = 0; userTilt = 0;
      scrollYaw = isReduced() ? 0 : -0.55;
      scrollTilt = isReduced() ? 0 : -0.04;
      if (scroller) scroller.scrollTop = 0;
      emitOrbit();
      requestAnimationFrame(measure);
    } else {
      drag = null; stage.classList.remove('turning');
    }
  }

  function select(i) {
    const T = THEATRES[i];
    if (!T || !scroller) return;
    const step = el.querySelector(`#atl-g-${T.g}`);
    if (step) {
      const y = step.offsetTop - (stage ? stage.offsetHeight : 0) - 8;
      scroller.scrollTo({ top: Math.max(0, y), behavior: isReduced() ? 'auto' : 'smooth' });
    }
  }

  return { el, select, setSpreads, setActive, measure };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
