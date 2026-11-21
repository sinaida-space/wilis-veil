// Pass 23: the Theatre Atlas, inside the Auditorium room. Tabs per theatre, one large picture, tappable points on it.
// Every visible sentence below is a DRAFT for the author's approval. Facts and sources: sources.html, group "Theatres".
// Hotspot positions are percentages of the picture (x, y). `off` items sit under the picture as chips (things the picture does not show).

const IMG = 'archive/theatres/';
const BOX = 'boxes', AMPH = 'boxes and amphitheatre', BALC = 'two balconies';

export const THEATRES = [
  {
    id: 'peletier', w: 1600, h: 1352, name: 'Salle Le Peletier, Paris', year: '1841', plan: AMPH,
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
    id: 'majesty', w: 1280, h: 896, name: 'Her Majesty’s Theatre, London', year: '1842', plan: '',
    img: '1842-her-majestys-theatre-haymarket-shepherd.webp', pos: '50% 50%',
    alt: 'A hand-coloured print of the Haymarket opera house seen from Pall Mall East: a long stone frontage with an arcade at street level, carriages and walkers in front.',
    credit: 'Thomas Hosmer Shepherd, “Italian Opera House, Haymarket, from Pall Mall East”, engraved by M. Dubourg, published 1828. Public domain.',
    link: 'https://commons.wikimedia.org/wiki/File:Italian_Opera_House,_Haymarket_by_Thomas_Hosmer_Shepherd_1827-28.JPG',
    why: 'London first saw Giselle here on 12 March 1842, with Carlotta Grisi in the title role and Jules Perrot, the ballet’s co-choreographer, as Albrecht.',
    spots: [
      { x: 27, y: 62, t: 'The arcade', d: 'The arcade at street level is the Royal Opera Arcade, built to designs by John Nash and George Repton in 1816 to 1818 as part of the theatre’s alterations.' },
      { x: 62, y: 40, t: 'A new name', d: 'The house, called the Italian Opera House when this print was made, became Her Majesty’s on Queen Victoria’s accession in 1837. Benjamin Lumley took over as manager in 1842 after the sudden death of his predecessor, Laporte.' },
      { x: 50, y: 16, t: 'The fire', d: 'Fire destroyed this building on 6 December 1867. A stove is thought to have overheated.' },
    ],
  },
  {
    id: 'kamenny', w: 1600, h: 986, name: 'Bolshoi Kamenny Theatre, St Petersburg', year: '1842', plan: '',
    img: '1886-bolshoi-kamenny-theatre.webp', pos: '50% 50%',
    alt: 'A black-and-white photograph of a long neoclassical theatre with a pillared portico on a wide square, a carriage and a few people in front.',
    credit: 'Bolshoi Kamenny Theatre, photograph of 1886, author unknown, from G. K. Lukomsky, Old Petersburg. Public domain.',
    link: 'https://commons.wikimedia.org/wiki/File:Bolshoi_Kamenny_Theatre,_1886.jpg',
    why: 'Russia first saw Giselle here on 30 December 1842 (18 December in the Russian calendar of the day), with Yelena Andreyanova in the title role, staged by Antoine Titus.',
    spots: [
      { x: 28, y: 46, t: 'The portico', d: 'The stone theatre opened in 1783 to a design by Antonio Rinaldi. It was rebuilt by Thomas de Thomon in 1802, burned in 1811 and was restored in 1818.' },
      { x: 76, y: 50, t: 'The stage machinery', d: 'Albert Cavos altered the building between 1826 and 1836 to fit it with stage machinery.' },
      { x: 55, y: 20, t: 'The last year', d: 'The building was declared unsafe in 1886, the ballet moved to the Mariinsky Theatre and the site became the Conservatory. Marius Petipa’s revival of Giselle, on 17 February 1884, had already been staged at the Mariinsky.' },
    ],
  },
  {
    id: 'garnier', w: 1216, h: 1600, name: 'Palais Garnier, Paris', year: '1910', plan: BOX,
    img: '1890-palais-garnier-grand-escalier-neurdein.webp', pos: '50% 40%',
    alt: 'A sepia photograph of the Grand Staircase of the Palais Garnier: a wide white flight of marble steps divides under arches and columns, with bronze lamp-bearing figures at the balustrade.',
    credit: 'Neurdein Frères, “Le Grand Escalier de l’Opéra”, between 1880 and 1900, Musée Carnavalet, Paris Musées, CC0.',
    link: 'https://commons.wikimedia.org/wiki/File:Le_Grand_Escalier_de_l%27Op%C3%A9ra,_9%C3%A8me_arrondissement,_Paris._PH2801.jpg',
    why: 'The Ballets Russes brought Giselle back to the Paris Opéra in June 1910 with Tamara Karsavina and Vaslav Nijinsky, and Olga Spessivtseva danced it there in the 1924 revival.',
    spots: [
      { x: 41, y: 73, t: 'The Grand Staircase', d: 'The staircase is white marble with a balustrade of red and green marble, and it divides into two flights up to the Grand Foyer. The house opened on 5 January 1875.' },
      { x: 71, y: 46, t: 'Lamps', d: 'Bronze figures bearing lamps stand at the foot of the balustrade, as this photograph from the 1880s or 1890s shows.' },
      { off: 1, t: 'Under the dome', d: 'In 1964 Marc Chagall painted a new ceiling for the hall, unveiled on 23 September 1964. It hangs on a removable frame over Jules-Eugène Lenepveu’s painted ceiling of 1872, which is still there beneath it.' },
      { off: 1, t: 'The chandelier', d: 'A bronze and crystal chandelier of about seven tonnes hangs in the hall.' },
      { off: 1, t: 'Box 5', d: 'The Opéra places Box 5, the one the Phantom claims in Gaston Leroux’s novel, beside the stage on the garden side.' },
      { off: 1, t: 'The architect’s box', d: 'Charles Garnier, who won the competition for this house in 1860, had to pay 120 francs for his own box in the second circle.' },
    ],
  },
  {
    id: 'roh', w: 1600, h: 1062, name: 'Royal Opera House, London', year: '1946', plan: AMPH,
    img: '2011-royal-opera-house-auditorium.webp', pos: '50% 50%',
    alt: 'The gilded auditorium of the Royal Opera House seen from the upper tiers: a domed ceiling, a black stage opening framed by a decorated arch, and tiers of boxes lit along both sides.',
    credit: 'Auditorium of the Royal Opera House, photograph by the user FA2010, June 2011, released to the public domain.',
    link: 'https://commons.wikimedia.org/wiki/File:ROH_auditorium_001.jpg',
    why: 'The Sadler’s Wells Ballet, the company that became The Royal Ballet, first danced Giselle on this stage on 12 June 1946, and Peter Wright made The Royal Ballet’s own staging here in 1985.',
    spots: [
      { x: 42, y: 26, t: 'Above the stage', d: 'Edward Middleton Barry rebuilt the house in 1858, and his proscenium carried a medallion portrait of Queen Victoria.' },
      { x: 50, y: 8, t: 'The ceiling', d: 'A great gas chandelier hung in the 1858 hall and could be lowered through the ceiling.' },
      { x: 9, y: 66, t: 'Boxes by the stage', d: 'The royal box sat beside the proscenium on the grand tier and had its own entrance from Floral Street.' },
      { off: 1, t: 'A smoking-room', d: 'The royal suite had an ante-room with a mirror, so that attendants could see the stage, and a basement foyer that the Survey of London calls a “foyer or smoking-room”.' },
    ],
  },
  {
    id: 'dno', w: 1600, h: 1200, name: 'Dutch National Opera & Ballet, Amsterdam', year: '2009', plan: BALC,
    img: '2025-dutch-national-opera-ballet-auditorium.webp', pos: '50% 50%',
    alt: 'A view along a curved balcony rail in the auditorium of the Dutch National Opera & Ballet, with rows of seats rising to the right and the stage and orchestra pit at the far left.',
    credit: 'Auditorium of the Dutch National Opera & Ballet, photograph by Christian Michelides, 7 November 2025. CC BY-SA 4.0.',
    link: 'https://commons.wikimedia.org/wiki/File:De_Nationale_Opera_-_Innenansicht_(Amsterdam).jpg',
    why: 'Dutch National Ballet’s Giselle by Rachel Beaujean and Ricardo Bustamante premiered here on 10 February 2009 and returned in autumn 2023.',
    spots: [
      { x: 52, y: 46, t: 'The balconies', d: 'The hall is a proscenium theatre with two semi-circular balconies, which keep the balcony seats comparatively close to the stage.' },
      { x: 12, y: 24, t: 'The stage', d: 'The house opened on 23 September 1986 and seats about 1,600 people.' },
      { x: 90, y: 50, t: 'A bowl', d: 'Where Le Peletier arranged the audience as a ring to be seen, this hall arranges it as a bowl pointed at the stage.' },
    ],
  },
  {
    id: 'bolshoi', w: 1600, h: 1196, name: 'Bolshoi Theatre, Moscow', year: '2019', plan: BOX,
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
  el.innerHTML = `<p class="atlas-k">Where Giselle played</p>
<div class="atlas-tabs" role="group" aria-label="Theatres">${THEATRES.map((t, i) => `<button type="button" data-i="${i}" aria-pressed="false"><b>${esc(t.name)}</b><span>${esc(t.year)}</span></button>`).join('')}</div>
<figure class="atlas-fig"><div class="atlas-img"><img alt="" decoding="async"><span class="atlas-pts"></span></div></figure>
<div class="atlas-card" role="region" aria-live="polite" aria-label="Details"><h5></h5><p></p></div>
<p class="atlas-why"></p>
<p class="atlas-tag"><svg viewBox="0 0 60 44" width="40" height="30" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"></svg><span></span></p>
<div class="atlas-chips" role="group" aria-label="Not in the picture"></div>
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
  function select(i) {
    if (i === cur) return;
    cur = i; const T = THEATRES[i]; open = null; card.classList.remove('on');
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
    const first = T.spots.find((s) => !s.off); if (first && pts.firstChild) show(pts.firstChild, first);
  }
  tabs.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) select(+b.dataset.i); });
  select(0);
  return { el, select };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
