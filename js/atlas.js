// The Theatre Atlas, inside the Auditorium room. Tabs per theatre, one large picture, tappable points on it.
// Facts and sources: sources.html, group "Theatres".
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
      { off: 1, t: '41 boxes a tier', d: 'Donnet counted 41 boxes on each tier of the hall.' },
      { off: 1, t: 'The amphitheatre', d: 'The fourth tier opened at the back into an amphitheatre for about 200 spectators, with a fifth row of boxes above it, according to Donnet’s survey.' },
      { off: 1, t: 'The Foyer de la Danse', d: 'Subscribers mingled with the dancers in the Foyer de la Danse before performances. The foyer stood backstage in the former Hôtel de Choiseul.' },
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
      { x: 41, y: 73, t: 'The Grand Staircase', d: 'The staircase is white Carrara marble set with marbles of other colours, and each step has its own curve, from concave to convex, to sharpen the perspective. The Opéra’s guide calls it a stage of its own, where the audience paraded and watched from the balconies. The house opened on 5 January 1875.' },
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
    id: 'dno', g: 'travels', w: 1600, h: 1057, name: 'Dutch National Opera & Ballet, Amsterdam', year: '2009', plan: BALC,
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
    id: 'met', g: 'travels', w: 1280, h: 854, name: 'Metropolitan Opera House, New York', year: '1966', plan: '',
    img: '2025-metropolitan-opera-house-auditorium.webp',
    alt: 'Three starburst chandeliers of gold-coloured rods and small lights hanging in the dark auditorium of the Metropolitan Opera House.',
    credit: 'Chandeliers in the auditorium of the Metropolitan Opera House, photograph by Julian Lupyan, 5 November 2025. CC0.',
    link: 'https://commons.wikimedia.org/wiki/File:Chandeliers_inside_the_Auditorium_of_the_Metropolitan_Opera_House.jpg',
    why: 'Ballet Theatre, now American Ballet Theatre, first staged Giselle on 12 January 1940 in New York, a day after the company’s debut at the Center Theatre. The Metropolitan Opera House at Lincoln Center dates from 1966.',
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
    why: 'The National Ballet of China danced Giselle in the Opera House of this centre on 4 December 2015, in a production credited to Coralli, Perrot and Petipa and directed by Ying Feng.',
    spots: [
      { x: 46, y: 46, t: 'Four halls', d: 'The centre lists four major auditoriums: the Opera House, the Concert Hall, the Theatre and a multi-functional theatre.' },
      { off: 1, t: 'The Opera House', d: 'The centre says its Opera House holds 2,081 seats and serves mainly opera, dance drama and large-scale performances.' },
    ],
  },
];

export const GROUPS = [
  { id: 'premieres', name: 'Premieres', blurb: 'Where Giselle was made and first staged.' },
  { id: 'revivals', name: 'Revivals', blurb: 'Where Giselle was rebuilt by Petipa and brought back to Paris.' },
  { id: 'travels', name: 'Travels', blurb: 'Where Giselle went next, in companies that made it their own.' },
  { id: 'halls', name: 'New halls', blurb: 'A hall of this century: the Beijing centre where Giselle was danced in 2015.' },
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
