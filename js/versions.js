// Versions: one panel per production, opened from the Foyer de la danse (the menu's "Versions" leads there) and
// from the "In other versions" links on the walk. Facts follow research 09 (versions pack); single-source facts
// are attributed in the text. Every visible string here is DRAFT (see the pass 17 handoff).
// Trailers: only the official uploads listed in research 09, behind a click-to-load notice. Nothing is requested
// from YouTube until the visitor presses Play; the player then loads from youtube-nocookie.com.
const W = (t, u) => ({ t, u });
const NB = ' ';
const nb = (s) => s.replace(/(?<=^|[\s( “])([A-Za-z’]{1,3}) /g, `$1${NB}`).replace(/ (\S+)$/, `${NB}$1`);

export const VERSIONS = [
  { id: 'coralli', name: 'Coralli and Perrot', place: 'Paris Opéra', year: '1841',
    maker: 'Jean Coralli, ballet master of the Opéra from 1831, made his name with supernatural subjects. Jules Perrot, born in Lyon in 1810, partnered Marie Taglioni and coached Carlotta Grisi.',
    why: 'A ballet fantastique after Heine’s legend of the Wilis: a Rhineland village at the grape harvest in Act I, a haunted forest at night in Act II.',
    symbols: 'Giselle is a peasant girl, Albrecht a duke in disguise, Hilarion the gamekeeper who unmasks him. Myrtha rules the Wilis, brides who died before their wedding. At dawn Giselle’s love saves Albrecht.',
    design: 'Sets by Pierre Ciceri, costumes by Paul Lormier, a score by Adolphe Adam built on recurring themes. Only Coralli is named on the poster; Perrot made Grisi’s dances without credit.',
    sources: [W('Wikipedia, Giselle', 'https://en.wikipedia.org/wiki/Giselle'), W('Petipa Society', 'https://petipasociety.com/giselle'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers')],
    trailer: { id: 'rqm-JMVe1Pc', channel: 'Opéra national de Paris', note: 'The Opéra’s current staging, after Coralli, Perrot and Petipa' } },
  { id: 'petipa', name: 'Marius Petipa', place: 'Imperial Ballet, St Petersburg', year: '1850 to 1903',
    maker: 'Born in Marseille in 1818, Petipa reached St Petersburg in 1847 and was principal choreographer of the Imperial Ballet from 1871 to 1903, a master of grand classical spectacle.',
    why: 'He kept the ballet alive after Paris dropped it. He assisted Perrot’s Russian staging of 1850 and revived it in 1884, 1887, 1899 and 1903.',
    symbols: 'Giselle and Albrecht gain star numbers, while Hilarion and the scenes with Bathilde shrink. Act II grows a grand ensemble for the Wilis.',
    design: 'New music joined Adam’s score: a pas seul by Riccardo Drigo in 1887 and the Burgmüller peasant dances. Anna Pavlova’s Giselle of 1903, coached by Petipa, set the Russian tradition.',
    sources: [W('Wikipedia, Marius Petipa', 'https://en.wikipedia.org/wiki/Marius_Petipa'), W('Petipa Society', 'https://petipasociety.com/giselle'), W('Opéra national de Paris, Giselle', 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle')],
    trailer: null },
  { id: 'fokine', name: 'Ballets Russes', place: 'Paris', year: '1910',
    maker: 'Michel Fokine, trained at the Imperial Theatre School, was resident choreographer of Diaghilev’s Paris seasons from 1909. He preferred expressive movement to display.',
    why: 'Diaghilev brought Petipa’s version back to Paris on 17 June 1910, after 42 years away, with revisions by Fokine.',
    symbols: 'Tamara Karsavina as Giselle and Vaslav Nijinsky as Albrecht gave the West its first sight of the Russian text.',
    design: 'Sets and costumes by Alexandre Benois, which the Opéra’s current staging still uses.',
    sources: [W('Petipa Society', 'https://petipasociety.com/giselle'), W('Wikipedia, Michel Fokine', 'https://en.wikipedia.org/wiki/Michel_Fokine'), W('V&A collections', 'https://collections.vam.ac.uk/item/O1254684/giselle-drawing-valentine-gross/')],
    trailer: null },
  { id: 'lifar', name: 'Serge Lifar', place: 'Paris Opéra', year: '1932 and 1941',
    maker: 'Born in Kyiv, Lifar trained with Bronislava Nijinska and Enrico Cecchetti and was a principal of the Ballets Russes from 1925. He led the Opéra’s ballet from 1930.',
    why: 'He called his staging a reconstruction. According to his 1942 book, he kept Act II unreal and moonlit and cut the peasants and the court’s return at dawn.',
    symbols: 'In his account Albrecht enters slowly with lilies and a long dark cloak. The Fondation Serge Lifar says he wanted to give Albrecht an ideal.',
    design: 'No neutral review of the staging was found. The Fondation claims that Picasso and Cocteau wept at the 1932 premiere.',
    sources: [W('Opéra national de Paris, Serge Lifar', 'https://www.operadeparis.fr/en/artists/serge-lifar'), W('Fondation Serge Lifar', 'https://www.sergelifar.org/en/biography/the-french-period/'), W('Wikipedia, Serge Lifar', 'https://en.wikipedia.org/wiki/Serge_Lifar')],
    trailer: null, lifar: true },
  { id: 'wright', name: 'Peter Wright', place: 'The Royal Ballet', year: '1985',
    maker: 'Wright worked with Kurt Jooss and trained with Vera Volkova; his Giselle for John Cranko’s Stuttgart Ballet made his name. He directed Sadler’s Wells Royal Ballet from 1977 to 1995 and was knighted in 1993.',
    why: 'A classical staging after Petipa, Coralli and Perrot, first danced at the Royal Opera House on 28 November 1985 and still the house’s Giselle.',
    symbols: 'Wright restored Berthe’s long mime of the Wili legend, as Tamara Karsavina passed it on, which ties Act I to Act II.',
    design: 'John Macfarlane’s designs: a painterly Rhineland village and a moonlit graveyard. The Royal Opera House counts more than 550 performances.',
    sources: [W('Royal Ballet and Opera, Giselle', 'https://www.rbo.org.uk/ballet-essentials-giselle'), W('Wikipedia, Peter Wright', 'https://en.wikipedia.org/wiki/Peter_Wright_(choreographer)'), W('The Spectator, 1985', 'https://archive.spectator.co.uk/article/7th-december-1985/49/dance')],
    trailer: { id: 'ynbDOO6qoeo', channel: 'Royal Ballet and Opera' } },
  { id: 'ek', name: 'Mats Ek', place: 'Cullberg Ballet', year: '1982',
    maker: 'Born in Malmö in 1945, the son of the choreographer Birgit Cullberg and the actor Anders Ek, he worked in puppet and drama theatre before he made dances. He directed the Cullberg Ballet from 1985 to 1993.',
    why: 'Act II moves to an asylum. A Numeridanse note says Ek kept Adam’s music and the scenario.',
    symbols: 'In the New York Times review of 1982 Giselle is the village outsider, already mad, so there is no mad scene. Hilarion is kind, Myrtha is the nurse and the Wilis are patients.',
    design: 'Marie-Louise De Geer Bergenstråhle designed a backcloth of body parts for the asylum. Anna Kisselgoff of the New York Times found the concept did not entirely hold together.',
    sources: [W('NYT review, 1982 (blog copy)', 'https://naomi-gisellehistory.blogspot.com/2012/03/ny-times-review-cullberg-giselle.html'), W('Numeridanse', 'https://numeridanse.com/en/dance-videotheque/giselle-1'), W('Wikipedia, Mats Ek', 'https://en.wikipedia.org/wiki/Mats_Ek')],
    trailer: null },
  { id: 'dth', name: 'Creole Giselle', place: 'Dance Theatre of Harlem', year: '1984',
    maker: 'Arthur Mitchell was the first African American dancer at New York City Ballet. In 1969 he founded Dance Theatre of Harlem with Karel Shook. Frederic Franklin staged the production.',
    why: 'Mitchell argued that his dancers had no reason to play Rhineland peasants, so the ballet moves to an Afro-Creole community in 1840s Louisiana.',
    symbols: 'The class gap follows the line between the old Creole families and the newly freed. In the Dancetabs review Giselle is a field hand and Albert the planter’s son.',
    design: 'Carl Michel researched clothing, farm buildings and burial customs of 1840s Louisiana: a veranda and a picket fence. The Wilis wear grey silk.',
    sources: [W('Wikipedia, Creole Giselle', 'https://en.wikipedia.org/wiki/Creole_Giselle'), W('Dancetabs', 'https://dancetabs.com/2020/06/dance-theatre-of-harlem-creole-giselle-streamed-archive-recording-of-1987-performance/'), W('Pointe', 'https://pointemagazine.com/dance-theatre-of-harlem-creole-giselle/')],
    trailer: null },
  { id: 'dawson', name: 'David Dawson', place: 'Semperoper Ballett, Dresden', year: '2008',
    maker: 'Born in London in 1972, Dawson trained at the Royal Ballet School and danced with English National Ballet, Dutch National Ballet and William Forsythe’s Frankfurt company. Giselle was his first full-length narrative ballet.',
    why: 'A present-day telling with less supernatural machinery. His dramaturg Freya Vass-Rhee describes it as reconciling the ballet.',
    symbols: 'The cast keeps Giselle, Albrecht, Hilarion, Bathilde and Myrtha, with no Berthe. In Vass-Rhee’s account the class divide is gone and cherry blossom replaces the flowers.',
    design: 'Set by Arne Walther, costumes by Yumiko Takeshima, light by Bert Dalhuysen: a white Act I and a huge black moon in Act II. David Coleman arranged Adam’s music.',
    sources: [W('Semperoper', 'https://www.semperoper.de/en/whats-on/schedule/stid/giselle/60810.html'), W('Vass-Rhee, Kent', 'https://kar.kent.ac.uk/66298/'), W('Dance Voices', 'https://www.dancevoices.com/?p=1302')],
    trailer: null },
  { id: 'khan', name: 'Akram Khan', place: 'English National Ballet', year: '2016',
    maker: 'Born in London in 1974 to a family from Dhaka, Khan trained in kathak from the age of seven and studied contemporary dance. He founded his company in 2000 and won an Olivier Award in 2012.',
    why: 'The Rhineland village becomes a community of migrant garment workers living by a vast wall. The factory has closed and the nobles are the Landlords who own it.',
    symbols: 'Hilarion is a fixer who serves the Landlords, the British Theatre Guide writes. The Landlords wear velvet stitched by the workers they laid off. The Wilis are ghosts of factory workers seeking revenge, and one critic, in the British Theatre Guide, linked the ruined factory to the 2013 Rana Plaza collapse.',
    design: 'Tim Yip’s concrete wall bears handprints at human height and turns to reveal the factory. Vincenzo Lamagna’s industrial score keeps four chords of Adam’s mad scene.',
    sources: [W('English National Ballet', 'https://www.ballet.org.uk/blog/five-things-you-should-know-about-akram-khans-giselle/'), W('The Arts Desk', 'https://theartsdesk.com/node/80156'), W('British Theatre Guide', 'https://www.britishtheatreguide.info/reviews/akram-khan-s-gi-sadlers-well-13728')],
    trailer: { id: 'EHPT8IglL0s', channel: 'English National Ballet' } },
  { id: 'masilo', name: 'Dada Masilo', place: 'The Dance Factory, Johannesburg', year: '2017',
    maker: 'Born in Soweto in 1985, Masilo trained in Johannesburg, Cape Town and at P.A.R.T.S. in Brussels. She joined ballet with Tswana and contemporary dance. She died on 29 December 2024, aged 39.',
    why: 'She set Giselle in rural South Africa. The scholar Demerson reads it as decolonial: ballet as a colonial tool, love reimagined.',
    symbols: 'Her Giselle refused forgiveness. Myrtha was a sangoma, a healer, and the Wilis were ancestral spirits who beat Hilarion to death, as the British Theatre Guide describes.',
    design: 'A backcloth of drawings by William Kentridge, music by Philip Miller, no interval.',
    sources: [W('British Theatre Guide', 'https://www.britishtheatreguide.info/reviews/dada-masilo-s-g-dance-consortiu-18243'), W('Demerson, Dance Research Journal', 'https://doi.org/10.1017/S0149767722000304'), W('Wikipedia, Dada Masilo', 'https://en.wikipedia.org/wiki/Dada_Masilo')],
    trailer: { id: 'wJR9dkn4GBs', channel: 'Sadler’s Wells', note: 'Channel of the presenting venue' } },
  { id: 'ratmansky', name: 'Alexei Ratmansky', place: 'Bolshoi Theatre, Moscow', year: '2019',
    maker: 'Born in Leningrad in 1968, Ratmansky directed the Bolshoi Ballet from 2004 to 2008 and has reconstructed several Petipa ballets from notation. He left Russia in 2022 and condemned the invasion of Ukraine.',
    why: 'A reading of notation: the Stepanov scores of about 1900 for the steps and the Justamant manuscript for mime and action, staged with Doug Fullington.',
    symbols: 'In the Dancetabs review Berthe’s warning, Giselle urging Albrecht to marry Bathilde and the nobles’ return at the end all come back. Giselle is less frail, more mischievous.',
    design: 'Robert Perdziola designed after Benois: thatched huts, white cliffs and a castle in Act I, a bluish dark with gnarled trees in Act II.',
    sources: [W('Dancetabs', 'https://dancetabs.com/2019/11/bolshoi-ballet-giselle-ratmansky-premiere-moscow/'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Wikipedia, Alexei Ratmansky', 'https://en.wikipedia.org/wiki/Alexei_Ratmansky')],
    trailer: null },
];

export const UI = { title: 'Versions', heads: ['The choreographer', 'Why this setting', 'What the characters stand for', 'Design and music', 'Sources'],
  trailer: 'Trailer', none: 'No official trailer available', official: 'Official trailer',
  notice: 'This video is hosted by YouTube, not by this site. Playing it loads content from YouTube and Google, who may set cookies and collect data under their own terms.',
  privacy: 'YouTube privacy', play: 'Play', prev: 'Previous', next: 'Next', close: 'Close', claims: 'Lifar’s claims' };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const t = (s) => esc(nb(s));
export const versionName = (id) => { const v = VERSIONS.find((x) => x.id === id); return v ? `${v.name}, ${v.year}` : id; };

let root = null, idx = 0, lastFocus = null, onClaims = null;

function build() {
  root = document.createElement('div');
  root.className = 'vs'; root.id = 'versions'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'vs-h');
  root.innerHTML = `<div class="vs-sheet">
    <header class="vs-head"><span>Foyer de${NB}la${NB}danse · ${UI.title}</span><span class="vs-pos" aria-hidden="true"></span><button type="button" class="vs-close">${UI.close}</button></header>
    <nav class="vs-toc" aria-label="${UI.title}"><ol>${VERSIONS.map((v, i) => `<li><button type="button" data-i="${i}">${t(v.name)} <span>${t(v.year)}</span></button></li>`).join('')}</ol></nav>
    <article class="vs-panel"></article>
    <footer class="vs-nav"><button type="button" class="vs-prev">${UI.prev}</button><button type="button" class="vs-next">${UI.next}</button></footer>
  </div>`;
  document.body.append(root);
  root.querySelector('.vs-close').addEventListener('click', close);
  root.querySelector('.vs-prev').addEventListener('click', () => show(idx - 1, true));
  root.querySelector('.vs-next').addEventListener('click', () => show(idx + 1, true));
  root.addEventListener('click', (e) => {
    const b = e.target.closest('.vs-toc button'); if (b) { show(+b.dataset.i, true); return; }
    if (e.target.closest('.vs-play')) { play(e.target.closest('.vs-video')); return; }
    if (e.target.closest('.vs-claims') && onClaims) { const from = lastFocus; close(); onClaims(from); }
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') trap(e);
  });
}

// The trailer slot: the notice until Play is pressed. The player is created only then.
function videoHTML(v) {
  if (!v.trailer) return `<p class="vs-none">${t(UI.none)}</p>`;
  const tr = v.trailer;
  return `<div class="vs-video" data-yt="${esc(tr.id)}">
      <div class="vs-notice"><p>${t(UI.notice)}</p>
      <p class="vs-acts"><a href="https://policies.google.com/privacy" target="_blank" rel="noopener">${t(UI.privacy)}${NB}↗</a><button type="button" class="vs-play">${UI.play}</button></p></div>
    </div>
    <p class="vs-chan">${t(`${UI.official} · ${tr.channel}`)}${tr.note ? `<br>${t(tr.note)}` : ''}</p>`;
}
function play(box) {
  if (!box || box.querySelector('iframe')) return;
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(box.dataset.yt)}?autoplay=1&rel=0`;
  f.title = `${UI.trailer}: ${VERSIONS[idx].name}`;
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  box.replaceChildren(f);
  f.focus();
}

function show(i, focus) {
  idx = (i + VERSIONS.length) % VERSIONS.length;
  const v = VERSIONS[idx], H = UI.heads;
  const p = root.querySelector('.vs-panel');
  p.innerHTML = `<p class="vs-k">${t(`${v.place} · ${v.year}`)}</p><h2 id="vs-h" tabindex="-1">${t(v.name)}</h2>
    <div class="vs-grid">
      <section><h3>${H[0]}</h3><p>${t(v.maker)}</p></section>
      <section><h3>${H[1]}</h3><p>${t(v.why)}</p></section>
      <section><h3>${H[2]}</h3><p>${t(v.symbols)}</p></section>
      <section><h3>${H[3]}</h3><p>${t(v.design)}</p></section>
    </div>
    <div class="vs-media"><h3>${UI.trailer}</h3>${videoHTML(v)}</div>
    <div class="vs-foot"><h3>${H[4]}</h3><ul class="lc-src">${v.sources.map((w) => `<li><a href="${esc(w.u)}" target="_blank" rel="noopener">${t(w.t)}${NB}↗</a></li>`).join('')}</ul>
    ${v.lifar ? `<button type="button" class="vs-claims">${t(UI.claims)}${NB}→</button>` : ''}</div>`;
  p.classList.remove('lc-enter'); void p.offsetWidth; p.classList.add('lc-enter');
  root.querySelectorAll('.vs-toc button').forEach((b, k) => { if (k === idx) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  root.querySelector('.vs-pos').textContent = `${idx + 1} / ${VERSIONS.length}`;
  root.scrollTop = 0;
  if (focus) root.querySelector('#vs-h').focus({ preventScroll: true });
}

function trap(e) {
  const f = [...root.querySelectorAll('button:not([disabled]), a[href], iframe')].filter((x) => x.offsetParent);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

export function openVersion(id, from) {
  lastFocus = from || document.activeElement;
  if (!root) build();
  root.hidden = false;
  const i = VERSIONS.findIndex((v) => v.id === id);
  show(i < 0 ? 0 : i, true);
}
// Closing removes any player, so the video stops and nothing keeps talking to YouTube.
function close() {
  root.hidden = true;
  root.querySelector('.vs-panel').replaceChildren();
  if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
}

// The list in the Foyer room panel: one button per production.
export function initFoyer(list, openClaims) {
  onClaims = openClaims;
  list.innerHTML = VERSIONS.map((v) => `<li><button type="button" data-ver="${v.id}"><b>${t(v.name)}</b> <span>${t(v.year)}</span></button></li>`).join('');
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-ver]'); if (b) openVersion(b.dataset.ver, b); });
}

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
