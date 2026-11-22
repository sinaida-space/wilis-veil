// Pass 23: the Theatre Atlas, inside the Auditorium room. Tabs per theatre, one large picture, tappable points on it.
// Every visible sentence below is a DRAFT for the author's approval. Facts and sources: sources.html, group "Theatres".
// Hotspot positions are percentages of the picture (x, y). `off` items sit under the picture as chips (things the picture does not show).

const IMG = 'archive/theatres/';
const BOX = 'boxes', AMPH = 'boxes and amphitheatre', BALC = 'two balconies';

export const THEATRES = [
  {
    id: 'peletier', g: 'premieres', w: 1600, h: 1352, name: 'Salle Le Peletier, Paris', year: '1841', plan: AMPH,
    img: '1820-le-peletier-facade-maquette.webp', pos: '50% 50%',
    alt: 'A pale model of the Salle Le Peletier façade standing on an oval gilded base, with arched windows in two storeys and a pitched roof.',
    credit: 'Model of the façade, maker Duclaux, between 1820 and 1873, Musée Carnavalet, Paris Musées, CC0.',
    link: 'https://commons.wikimedia.org/wiki/File:Fa%C3%A7ade_de_l%27ancien_Op%C3%A9ra_de_Paris,_PM43(01).jpg',
    why: 'Giselle was born in this house: Carlotta Grisi danced the first Giselle at the Salle Le Peletier on 28 June 1841.',
    spots: [
      { x: 38, y: 36, t: 'The façade', d: 'Alexis Donnet, who recorded the Paris theatres, measured the façade at 180 feet across, with two storeys of nine arches each. The Opéra’s own history says the hall was designed and built as a temporary theatre, and the company stayed fifty-two years, until it moved to the Palais Garnier in 1875.' },
      { off: 1, t: '41 boxes a tier', d: 'Donnet counted 41 boxes on each tier of the hall. In a ring of boxes, every box faces the stage and every other box across the hall.' },
      { off: 1, t: 'The amphitheatre', d: 'The top tier opened into an amphitheatre for about 200 spectators at the back, according to Donnet’s survey.' },
      { off: 1, t: 'The Foyer de la Danse', d: 'Subscribers, who paid for a season in advance, mingled with the dancers in the Foyer de la Danse before performances. The foyer stood backstage in the former Hôtel de Choiseul.' },
    ],
  },
  {
    id: 'majesty', g: 'premieres', w: 1280, h: 896, name: 'Her Majesty’s Theatre, London', year: '1842', plan: '',
    img: '1842-her-majestys-theatre-haymarket-shepherd.webp', pos: '50% 50%',
    alt: 'A hand-coloured print of the Haymarket opera house seen from Pall Mall East: a long stone frontage with an arcade at street level, carriages and walkers in front.',
    credit: 'Thomas Hosmer Shepherd, “Italian Opera House, Haymarket, from Pall Mall East”, engraved by M. Dubourg, published 1828. Public domain.',
    link: 'https://commons.wikimedia.org/wiki/File:Italian_Opera_House,_Haymarket_by_Thomas_Hosmer_Shepherd_1827-28.JPG',
    why: 'London first saw Giselle here on 12 March 1842, with Carlotta Grisi in the title role and Jules Perrot, the ballet’s co-choreographer, as Albrecht.',
    spots: [
      { x: 27, y: 62, t: 'The arcade', d: 'The arcade at street level is the Royal Opera Arcade, built to designs by John Nash and George Repton in 1816 to 1818 as part of the theatre’s alterations.' },
      { x: 62, y: 40, t: 'A new name', d: 'The house was called the King’s Theatre until Queen Victoria’s accession in 1837 and Her Majesty’s Theatre from 1837 to 1901. John Nash and George Repton gave it new façades in 1816 to 1818.' },
      { x: 50, y: 16, t: 'The fire', d: 'Fire destroyed the house in 1867, and Charles Lee rebuilt it in 1868 to 1869.' },
    ],
  },
  {
    id: 'kamenny', g: 'premieres', w: 1600, h: 986, name: 'Bolshoi Kamenny Theatre, St Petersburg', year: '1842', plan: '',
    img: '1886-bolshoi-kamenny-theatre.webp', pos: '50% 50%',
    alt: 'A black-and-white photograph of a long neoclassical theatre with a pillared portico on a wide square, a carriage and a few people in front.',
    credit: 'Bolshoi Kamenny Theatre, photograph of 1886, author unknown, from G. K. Lukomsky, Old Petersburg. Public domain.',
    link: 'https://commons.wikimedia.org/wiki/File:Bolshoi_Kamenny_Theatre,_1886.jpg',
    why: 'Russia first saw Giselle here on 30 December 1842 (18 December in the Russian calendar of the day), with Yelena Andreyanova in the title role, staged by Antoine Titus.',
    spots: [
      { x: 55, y: 20, t: 'A benefit night', d: 'The Russian premiere of Giselle was a benefit night for Antoine Titus, the ballet master who staged it. Doug Fullington notes in Alastair Macaulay’s Q&A that in St Petersburg in 1842 the ballet appears to have been given on its own, while in Paris it shared the bill with an act of an opera.' },
    ],
  },
  {
    id: 'garnier', g: 'revivals', w: 1216, h: 1600, name: 'Palais Garnier, Paris', year: '1910', plan: BOX,
    img: '1890-palais-garnier-grand-escalier-neurdein.webp', pos: '50% 40%',
    alt: 'A sepia photograph of the Grand Staircase of the Palais Garnier: a wide white flight of marble steps divides under arches and columns, with bronze lamp-bearing figures at the balustrade.',
    credit: 'Neurdein Frères, “Le Grand Escalier de l’Opéra”, between 1880 and 1900, Musée Carnavalet, Paris Musées, CC0.',
    link: 'https://commons.wikimedia.org/wiki/File:Le_Grand_Escalier_de_l%27Op%C3%A9ra,_9%C3%A8me_arrondissement,_Paris._PH2801.jpg',
    why: 'The Ballets Russes brought Giselle back to the Paris Opéra in June 1910 with Tamara Karsavina and Vaslav Nijinsky, and Olga Spessivtseva danced it there in the 1924 revival.',
    spots: [
      { x: 41, y: 73, t: 'The Grand Staircase', d: 'The staircase is white marble with a balustrade of red and green marble, and it divides into two flights up to the Grand Foyer. The house opened on 5 January 1875.' },
      { x: 71, y: 46, t: 'Lamps', d: 'Bronze figures bearing lamps stand at the foot of the balustrade, as this photograph from the 1880s or 1890s shows.' },
    ],
  },
  {
    id: 'roh', g: 'travels', w: 1600, h: 1062, name: 'Royal Opera House, London', year: '1946', plan: AMPH,
    img: '2011-royal-opera-house-auditorium.webp', pos: '50% 50%',
    alt: 'The gilded auditorium of the Royal Opera House seen from the upper tiers: a domed ceiling, a black stage opening framed by a decorated arch, and tiers of boxes lit along both sides.',
    credit: 'Auditorium of the Royal Opera House, photograph by the user FA2010, June 2011, released to the public domain.',
    link: 'https://commons.wikimedia.org/wiki/File:ROH_auditorium_001.jpg',
    why: 'The Royal Ballet first danced Giselle on this stage on 12 June 1946, under its old name, the Sadler’s Wells Ballet. Peter Wright made The Royal Ballet’s own staging of Giselle here in 1985.',
    spots: [
      { x: 42, y: 26, t: 'Above the stage', d: 'Edward Middleton Barry rebuilt the house in 1858, and his proscenium carried a medallion portrait of Queen Victoria.' },
      { x: 50, y: 8, t: 'The ceiling', d: 'A great gas chandelier hung in the 1858 hall and was lowered through the opening in the domed ceiling.' },
      { x: 9, y: 66, t: 'Boxes by the stage', d: 'The royal box sat on the north side of the grand tier next to the proscenium, and the royal boxes were entered from Floral Street.' },
      { off: 1, t: 'A smoking-room', d: 'The royal suite had an ante-room with a mirror, so that attendants could see the stage, and a basement foyer that the Survey of London calls a “foyer or smoking-room”.' },
    ],
  },
  {
    id: 'dno', g: 'travels', w: 1600, h: 1200, name: 'Dutch National Opera & Ballet, Amsterdam', year: '2009', plan: BALC,
    img: '2025-dutch-national-opera-ballet-auditorium.webp', pos: '50% 50%',
    alt: 'A view along a curved balcony rail in the auditorium of the Dutch National Opera & Ballet, with rows of seats rising to the right and the stage and orchestra pit at the far left.',
    credit: 'Auditorium of the Dutch National Opera & Ballet, photograph by Christian Michelides, 7 November 2025. CC BY-SA 4.0.',
    link: 'https://commons.wikimedia.org/wiki/File:De_Nationale_Opera_-_Innenansicht_(Amsterdam).jpg',
    why: 'Dutch National Ballet’s Giselle by Rachel Beaujean and Ricardo Bustamante premiered here on 10 February 2009 and returned in autumn 2023.',
    spots: [
      { x: 52, y: 46, t: 'The balconies', d: 'The hall is a proscenium theatre with two semi-circular balconies, which keep the balcony seats comparatively close to the stage.' },
      { x: 12, y: 24, t: 'The stage', d: 'The house opened on 23 September 1986 and seats about 1,600 people.' },
      { x: 90, y: 50, t: 'A bowl', d: 'Where Le Peletier arranged the audience as a ring to be seen, this hall arranges it as a bowl pointed at the stage.' },
      { off: 1, t: 'The nickname', d: 'Newspapers were already calling the combined city hall and music theatre on Waterlooplein “Stopera” in October 1979, years before the house opened. Dutch National Opera & Ballet links the name to the protests of the late 1970s and early 1980s, which ran under the slogan “Stop Opera”. The name carries the memory of those protests, and the house prefers not to use it.' },
      { off: 1, t: 'Opening night, 1986', d: 'On 23 September 1986, the evening the house opened, demonstrators gathered outside. Riot police pushed them back over the Blaauwbrug, and Queen Beatrix and Prince Claus came in through the artists’ entrance because of the disturbances, according to the captions of the Nationaal Archief photographs.' },
      { off: 1, t: 'Royal evenings', d: 'The house is also where the company that dances Giselle here marks its royal occasions. On 13 September 2011 Dutch National Ballet opened its fiftieth anniversary season with a gala attended by Queen Beatrix, Crown Prince Willem-Alexander and Princess Máxima.' },
      { off: 1, t: 'Het', d: 'The company that dances Giselle here is Het Nationale Ballet in Dutch. Hans van Manen made Three Pieces for HET for Rachel Beaujean, who later staged the company’s Giselle with Ricardo Bustamante, and the piece, first danced in Amsterdam on 14 June 1997, carries the short form in its title.' },
    ],
    archive: [
      { src: '1986-muziektheater-opening-demonstrators-anefo.webp', alt: 'Opening night of the Muziektheater in Amsterdam on 23 September 1986: demonstrators outside the building.', caption: 'Opening night, 23 September 1986: demonstrators outside the new house.', credit: 'Rob Croes / Anefo, Nationaal Archief, 933-7682. CC0.' },
      { src: '1986-muziektheater-opening-artists-entrance-anefo.webp', alt: 'Queen Beatrix and Prince Claus arriving at the Muziektheater on 23 September 1986.', caption: 'The Queen and the Prince arrive by the artists’ entrance because of the disturbances.', credit: 'Rob Croes / Anefo, Nationaal Archief, 933-7684. CC0.' },
    ],
  },
  {
    id: 'bolshoi', g: 'travels', w: 1600, h: 1196, name: 'Bolshoi Theatre, Moscow', year: '2019', plan: BOX,
    img: '1856-bolshoi-theatre-zichy.webp', pos: '50% 50%',
    alt: 'A painting of the Bolshoi Theatre auditorium in Moscow: a huge crystal chandelier, tiers of gilded boxes full of spectators, and a royal party in the large central box.',
    credit: 'Mihály Zichy, “Performance in the Bolshoi Theatre”, 1856, from the coronation album of Alexander II. Public domain.',
    link: 'https://commons.wikimedia.org/wiki/File:Performance_in_the_Bolshoi_Theatre.JPG',
    why: 'Alexei Ratmansky’s Giselle premiered on this stage on 21 November 2019, and the Bolshoi says it has performed the ballet since 1843.',
    spots: [
      { x: 64, y: 38, t: 'The central box', d: 'In Moscow the Bolshoi’s central box was the royal box, and the Russian imperial crest of 1856 still hangs above it.' },
      { x: 38, y: 44, t: 'Tiers of boxes', d: 'The hall rises in tiers of gilded boxes around the stalls. Mihály Zichy, a court painter, showed it full for the coronation of Alexander II in 1856.' },
      { off: 1, t: 'After the fire', d: 'A fire in 1853 caused extensive damage, and the architect Alberto Cavos led the rebuilding.' },
    ],
  },
  {
    id: 'mariinsky', g: 'revivals', w: 1280, h: 882, name: 'Mariinsky Theatre, St Petersburg', year: '1884', plan: BOX,
    img: '2022-mariinsky-theatre-stalls-and-boxes.webp',
    alt: 'The gilded main hall of the Mariinsky Theatre seen from the stalls: a painted ceiling with a chandelier, curving tiers of gold-ornamented boxes and a large central box under a canopy.',
    credit: 'Stalls and boxes of the main hall of the Mariinsky Theatre, photograph by Voltmetro, 18 May 2022. CC BY-SA 4.0.',
    link: 'https://commons.wikimedia.org/wiki/File:2022-05-18_-_Panorama_of_Stalls_and_Boxes_at_the_Main_Mariinsky_Theatre.jpg',
    why: 'Marius Petipa’s first revival of Giselle opened here on 17 February 1884, and he revived it again in 1887, 1889, 1899, and 1903.',
    spots: [
      { off: 1, t: 'The house', d: 'The Mariinsky opened on 2 October 1860 with Glinka’s A Life for the Tsar, in a building by the architect Alberto Cavos.' },
      { x: 82, y: 30, t: 'The last revival', d: 'Petipa’s final revival of Giselle, on 13 May 1903, was made for the ballerina Anna Pavlova.' },
    ],
  },
  {
    id: 'met', g: 'travels', w: 1280, h: 854, name: 'Metropolitan Opera House, New York', year: '1940', plan: '',
    img: '2025-metropolitan-opera-house-auditorium.webp',
    alt: 'Three starburst chandeliers of gold-coloured rods and small lights hanging in the dark auditorium of the Metropolitan Opera House.',
    credit: 'Chandeliers in the auditorium of the Metropolitan Opera House, photograph by Julian Lupyan, 5 November 2025. CC0.',
    link: 'https://commons.wikimedia.org/wiki/File:Chandeliers_inside_the_Auditorium_of_the_Metropolitan_Opera_House.jpg',
    why: 'Ballet Theatre, now American Ballet Theatre, first staged Giselle on 12 January 1940 at the Center Theatre in New York, and the company dances it today at the Metropolitan Opera House.',
    spots: [
      { x: 45, y: 62, t: 'Chandeliers', d: 'The chandeliers were a gift of the Republic of Austria to the United States. Hans Harald Rath of the Viennese glassmakers Lobmeyr designed them in close work with Wallace K. Harrison, the architect of the house, according to Lobmeyr.' },
      { off: 1, t: 'The 1940 staging', d: 'Google Arts & Culture credits the dancer Anton Dolin with the 1940 staging, after Jean Coralli.' },
    ],
  },
  {
    id: 'coliseum', g: 'travels', w: 1280, h: 812, name: 'London Coliseum', year: '1984', plan: '',
    img: '2011-london-coliseum-auditorium.webp',
    alt: 'The ornate Edwardian auditorium of the London Coliseum: a curved proscenium arch with the word Coliseum on the curtain, sculpted figures in niches and a pale painted dome above.',
    credit: 'Auditorium of the London Coliseum, photograph by the user FA2010, June 2011, released to the public domain.',
    link: 'https://commons.wikimedia.org/wiki/File:London_Coliseum_auditorium_001.jpg',
    why: 'Dance Theatre of Harlem first danced Creole Giselle at the London Coliseum in July 1984, in a staging by Frederic Franklin of an idea by the company’s founder, Arthur Mitchell.',
    spots: [
      { x: 50, y: 68, t: 'The premiere', d: 'Jann Parry dates the premiere of Creole Giselle to 18 July 1984 at the London Coliseum.' },
      { off: 1, t: 'Louisiana', d: 'Creole Giselle moves the story from the German village of the 1841 libretto to pre-Civil War Louisiana, among free people of colour, with sets and costumes by Carl Michel.' },
      { off: 1, t: 'Class, not nobility', d: 'Rank in the story follows how many generations a family stands from slavery, an idea Mitchell took from a New Orleans tour, where he heard of wealthy free Black plantation owners.' },
      { off: 1, t: 'Why Mitchell did it', d: 'Jann Parry reports that Arthur Mitchell, who founded Dance Theatre of Harlem in 1969, saw no point in his dancers pretending to be Rhineland peasants.' },
    ],
  },
  {
    id: 'ncpa', g: 'halls', w: 1280, h: 854, name: 'National Centre for the Performing Arts, Beijing', year: '2015', plan: '',
    img: '2009-ncpa-beijing-dome.webp',
    alt: 'A huge silver dome of titanium and glass, shaped like an egg, low above green lawns and clipped hedges under a blue sky.',
    credit: 'National Centre for the Performing Arts, Beijing, photograph by Gary Todd, 26 October 2009. CC0.',
    link: 'https://commons.wikimedia.org/wiki/File:National_Center_for_Performing_Arts_(9870577115).jpg',
    why: 'The National Ballet of China danced Giselle in the Opera Hall of this centre on 4 December 2015, in a production credited to Coralli, Perrot and Petipa and directed by Ying Feng.',
    spots: [
      { x: 46, y: 46, t: 'The dome', d: 'The French architect Paul Andreu designed the National Centre for the Performing Arts, which stands beside an artificial lake.' },
      { off: 1, t: 'Three halls', d: 'The centre says its Opera Hall holds 2,081 seats and serves mainly opera, dance drama and large-scale productions.' },
    ],
  },
  {
    id: 'guangzhou', g: 'halls', w: 1280, h: 720, name: 'Guangzhou Opera House', year: '2010', plan: '',
    img: '2011-guangzhou-opera-house.webp',
    alt: 'The Guangzhou Opera House by daylight: a large white pebble-shaped volume with a faceted skin and a wall of triangulated glass, a second smaller volume behind it, and still water in front.',
    credit: 'Guangzhou Opera House, photograph by Mr a, 23 November 2011. CC BY 3.0.',
    link: 'https://commons.wikimedia.org/wiki/File:Guangzhou_Opera_House(Near).JPG',
    why: 'The National Ballet of China brought La Bayadère to this house on 8 and 9 March 2025, its first staging of that ballet in Guangzhou.',
    spots: [
      { x: 70, y: 60, t: 'Two boulders', d: 'Zaha Hadid Architects, who worked on the project from 2004 to 2010, describe a twin boulder design and a building overlooking the Pearl River.' },
    ],
  },
  {
    id: 'harbin', g: 'halls', w: 1280, h: 960, name: 'Harbin Opera House', year: '2015', plan: '',
    img: '2023-harbin-opera-house.webp',
    alt: 'A tree-lined road leads towards the white, flowing, sculpted shell of the Harbin Opera House, with smooth white mounds rising on both sides under a blue sky.',
    credit: 'Harbin Opera House, photograph by EditQ, 15 October 2023. CC BY-SA 4.0.',
    link: 'https://commons.wikimedia.org/wiki/File:Harbin_Grand_Theatre_1.jpg',
    why: 'MAD, the studio of Ma Yansong, completed this house in December 2015 among the wetlands of the Songhua River.',
    spots: [
      { x: 46, y: 52, t: 'The shell', d: 'Dezeen describes an exterior of smooth white aluminium panels and glass.' },
      { off: 1, t: 'Two theatres', d: 'The grand theatre holds up to 1,600 people, and a smaller, more intimate hall 400.' },
    ],
  },
];

export const GROUPS = [
  { id: 'premieres', name: 'Premieres', blurb: 'Where Giselle was made and first staged.' },
  { id: 'revivals', name: 'Revivals', blurb: 'Where Giselle was rebuilt by Petipa and brought back to Paris.' },
  { id: 'travels', name: 'Travels', blurb: 'Where Giselle went next, in companies that made it their own.' },
  { id: 'halls', name: 'New halls', blurb: 'Halls of this century, built as landscapes: a dome beside a lake, two boulders above a river, a shell among wetlands. The ballet repertoire is staged in them, and Giselle has been danced in Beijing.' },
];

const GLYPH = {   // a plan glyph per seating type, stage at the top, drawn in currentColor
  [AMPH]: '<path d="M10 6h40" /><path d="M8 12c0 20 8 28 22 28s22-8 22-28" /><path d="M14 14c0 14 6 20 16 20s16-6 16-20" /><path d="M20 16c0 8 4 12 10 12s10-4 10-12" />',
  [BOX]: '<path d="M10 6h40" /><path d="M8 12c0 20 8 28 22 28s22-8 22-28" /><path d="M14 14c0 14 6 20 16 20s16-6 16-20" />',
  [BALC]: '<path d="M10 6h40" /><path d="M18 14c0 8 5 12 12 12s12-4 12-12" /><path d="M10 22c0 12 8 18 20 18s20-6 20-18" />',
};

// Typography: a no-break space after one- and two-letter words and between the last two words of a line of text.
const nb = (s) => String(s).replace(/(^|\s)([A-Za-z]{1,2}|[0-9]{1,2})\s(?=\S)/g, '$1$2\u00a0').replace(/\s(\S+)$/, '\u00a0$1');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function theatreAtlas(isReduced) {
  const el = document.createElement('section');
  el.className = 'atlas'; el.setAttribute('aria-label', 'Theatre atlas');
  el.innerHTML = `<div class="atlas-k"><span>Where Giselle played</span><span class="atlas-groups" role="group" aria-label="Groups">${GROUPS.map((g) => `<button type="button" data-g="${g.id}" aria-pressed="false">${esc(g.name)}</button>`).join('')}</span><span class="atlas-blurb"></span></div>
<div class="atlas-tabs" role="group" aria-label="Theatres">${THEATRES.map((t, i) => `<button type="button" data-i="${i}" data-g="${t.g}" aria-pressed="false"><b>${esc(t.name)}</b><span>${esc(t.year)}</span></button>`).join('')}</div>
<figure class="atlas-fig"><div class="atlas-img"><img alt="" decoding="async"><span class="atlas-pts"></span></div></figure>
<div class="atlas-card" role="region" aria-live="polite" aria-label="Details"><h5></h5><p></p></div>
<p class="atlas-why"></p>
<p class="atlas-tag"><svg viewBox="0 0 60 44" width="40" height="30" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"></svg><span></span></p>
<div class="atlas-chips" role="group" aria-label="Not in the picture"></div>
<div class="atlas-arch" hidden aria-label="Archive photographs"></div>
<p class="atlas-credit"></p>`;
  const $ = (s) => el.querySelector(s), img = $('img'), pts = $('.atlas-pts'), chips = $('.atlas-chips'), card = $('.atlas-card'), tabs = $('.atlas-tabs');
  let cur = -1, open = null;

  function show(btn, s) {
    el.querySelectorAll('.atlas-pt[aria-pressed="true"], .atlas-chips button[aria-pressed="true"]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    if (!s || btn === open) { open = null; card.classList.remove('on'); return; }
    open = btn; btn.setAttribute('aria-pressed', 'true');
    card.querySelector('h5').textContent = s.t; card.querySelector('p').textContent = nb(s.d); card.classList.add('on');
    if (!isReduced()) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); else card.scrollIntoView({ block: 'nearest' });
  }
  function setGroup(g) {
    el.querySelectorAll('.atlas-groups button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === g)));
    tabs.querySelectorAll('button').forEach((b) => { b.hidden = b.dataset.g !== g; });
    $('.atlas-blurb').textContent = nb(GROUPS.find((x) => x.id === g).blurb);
  }
  function select(i) {
    if (i === cur) return;
    cur = i; const T = THEATRES[i]; open = null; card.classList.remove('on'); setGroup(T.g);
    tabs.querySelectorAll('button').forEach((b) => { const on = +b.dataset.i === i; b.setAttribute('aria-pressed', String(on)); if (on && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: Math.max(0, b.offsetLeft - 16), behavior: isReduced() ? 'auto' : 'smooth' }); });
    img.classList.remove('in'); img.alt = T.alt; img.parentElement.style.aspectRatio = `${T.w} / ${T.h}`; img.src = IMG + T.img;   // the picture loads when its tab is first chosen
    const done = () => img.classList.add('in'); img.complete ? done() : (img.onload = done);
    $('.atlas-credit').innerHTML = `${esc(T.credit)} <a href="${esc(T.link)}" rel="noopener" target="_blank">Source&nbsp;↗</a>`;
    $('.atlas-why').textContent = nb(T.why);
    const tag = $('.atlas-tag'); tag.hidden = !T.plan; if (T.plan) { tag.querySelector('svg').innerHTML = GLYPH[T.plan]; tag.querySelector('span').textContent = `Seating: ${T.plan}`; }
    pts.replaceChildren(); chips.replaceChildren();
    T.spots.forEach((s) => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      if (s.off) { b.textContent = s.t; chips.appendChild(b); }
      else { b.className = 'atlas-pt'; b.style.left = s.x + '%'; b.style.top = s.y + '%'; b.setAttribute('aria-label', s.t); b.innerHTML = `<i aria-hidden="true">+</i>`; pts.appendChild(b); }
      b.addEventListener('click', () => show(b, s));
    });
    chips.hidden = !chips.children.length;
    const arch = $('.atlas-arch'); arch.replaceChildren(); arch.hidden = !(T.archive && T.archive.length); arch.style.cssText = arch.hidden ? '' : 'display:flex;flex-wrap:wrap;gap:12px;margin:0 0 10px';
    (T.archive || []).forEach((p) => {
      const f = document.createElement('figure'); f.style.cssText = 'flex:1 1 240px;margin:0';
      f.innerHTML = `<img src="${IMG + esc(p.src)}" alt="${esc(p.alt)}" loading="lazy" decoding="async" style="display:block;width:100%;height:auto"><figcaption style="font-size:13px;line-height:20px;margin-top:4px">${esc(nb(p.caption))}<br><span style="opacity:.7">${esc(p.credit)}</span></figcaption>`;
      arch.appendChild(f);
    });
    const first = T.spots.find((s) => !s.off); if (first && pts.firstChild) show(pts.firstChild, first);
  }
  tabs.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) select(+b.dataset.i); });
  el.querySelector('.atlas-groups').addEventListener('click', (e) => { const b = e.target.closest('button[data-g]'); if (b) select(THEATRES.findIndex((t) => t.g === b.dataset.g)); });
  select(0);
  return { el, select };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
