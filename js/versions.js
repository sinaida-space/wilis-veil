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
    maker: 'Jean Coralli became the Opéra’s ballet master in 1831 and made his name with ballets about spirits and the supernatural: La Tentation (1832), La Tempête, set among magic spirits (1834), Le Diable boiteux, about a lame devil (1836), and later La Péri, about an Oriental fairy (1843). Jules Perrot, born in Lyon in 1810, danced opposite Marie Taglioni, the star of La Sylphide (1832), the ballet that made the airy, weightless ballerina on pointe the fashion of the age. Carlotta Grisi, the Italian dancer for whom Giselle was made, danced the first Giselle in 1841. Perrot made her dances and her mime.',
    why: 'A ballet fantastique after Heine’s legend of the Wilis, brides who died before their wedding: a Rhineland village in Act I and a haunted forest at night in Act II.',
    symbols: 'Giselle is a peasant girl who lives to dance. Albrecht, a duke, courts her in disguise as the villager Loys, and Hilarion, the gamekeeper who loves her, unmasks him. When Giselle learns the truth, she loses her reason and dies. In Act II, Myrtha, queen of the Wilis, calls the dead girl into the ring of brides who dance men to death. Giselle’s love shields Albrecht until dawn sends the Wilis back to their graves.',
    design: 'These were the designers and composer of the original Paris Opéra production of 28 June 1841: sets by Pierre Ciceri, costumes by Paul Lormier, music by Adolphe Adam, a score built on recurring themes, and a libretto by Théophile Gautier and Jules-Henri Vernoy de Saint-Georges. Coralli arranged a peasant pas de deux to music by Friedrich Burgmüller for the dancer Nathalie Fitz-James. Only Coralli is named on the poster; Perrot made Grisi’s dances without credit.',
    sources: [W('Wikipedia, Giselle', 'https://en.wikipedia.org/wiki/Giselle'), W('Wikipedia, Jean Coralli', 'https://en.wikipedia.org/wiki/Jean_Coralli'), W('Petipa Society', 'https://petipasociety.com/giselle'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Opéra national de Paris, Giselle (official)', 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle'), W('French Wikipedia, Giselle', 'https://fr.wikipedia.org/wiki/Giselle_(ballet)')],
    trailer: { id: 'rqm-JMVe1Pc', channel: 'Opéra national de Paris', note: 'Trailer for the Opéra’s current staging, not 1841. Choreography by Jean Coralli and Jules Perrot, adapted by Patrice Bart and Eugène Polyakov (French Wikipedia dates this adaptation to 1991, the ballet’s 150th anniversary). Sets and costumes by Alexandre Benois, realised by Silvano Mattei and Claudie Gastine. Music by Adolphe Adam.' } },
  { id: 'petipa', name: 'Marius Petipa', place: 'Imperial Ballet, St Petersburg', year: '1850 to 1903',
    maker: 'Marius Petipa was born in Marseille in 1818, the son of a ballet master and an actress, and trained with his father. He danced in Brussels, Bordeaux, Nantes, Madrid and Paris before he reached St Petersburg in 1847. From 1871 to 1903 Petipa was principal choreographer of the Imperial Ballet. His grand classical spectacles include The Pharaoh’s Daughter (1862), La Bayadère (1877), The Sleeping Beauty (1890, to Tchaikovsky’s score), Swan Lake (1895, with Lev Ivanov) and Raymonda (1898). Petipa also revived older ballets such as Giselle, Le Corsaire and Coppélia, and his revivals became the basis for later productions.',
    why: 'The Paris Opéra dropped Giselle in 1868. The Opéra’s own page says only that the ballet seems to have gone out of fashion, and no other reason is documented. In St Petersburg, Petipa kept Giselle alive: he assisted Perrot’s Russian staging of 1850 and revived the ballet in 1884, 1887, 1899 and 1903.',
    symbols: 'Petipa made Giselle a stage for the ballerina. For Maria Gorshenkova’s revival of 1884, Ludwig Minkus wrote a new pas de deux for Act I, which did not stay in the ballet. In 1887 Riccardo Drigo’s solo (a pas seul) arrived in Act I, written for the ballerina Elena Cornalba, who took it into Giselle. In Act II, Petipa expanded Perrot’s dances for the Wilis into the Grand Pas des Wilis, an ensemble for the whole corps. The Opéra’s page adds that the Russian versions cut elements judged purely decorative.',
    design: 'Music was added to Adam’s score for particular ballerinas: Minkus in 1884 and Drigo in 1887. The Burgmüller peasant pas de deux is older than Petipa: Coralli arranged it before the 1841 premiere. Anna Pavlova danced Giselle in 1903, in Petipa’s last revival, and Petipa coached her himself. The Petipa Society credits her jumps, abandon and soulfulness with a new standard for the role.',
    sources: [W('Wikipedia, Marius Petipa', 'https://en.wikipedia.org/wiki/Marius_Petipa'), W('Petipa Society, Giselle', 'https://petipasociety.com/giselle'), W('Opéra national de Paris, Giselle (official)', 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle'), W('Mariinsky Theatre, Giselle (official)', 'https://www.mariinsky.ru/about/exhibitions/petipa200/giselle/')],
    trailer: null },
  { id: 'fokine', name: 'Ballets Russes', place: 'Paris', year: '1910',
    maker: 'Michel Fokine was born in St Petersburg in 1880, trained at the Imperial Theatre School from the age of nine and danced at the Mariinsky from 1898. In 1907 Fokine made The Dying Swan for Anna Pavlova and Chopiniana, renamed Les Sylphides in 1909. From 1909 Diaghilev made Fokine resident choreographer of the Ballets Russes in Paris, where Fokine created The Firebird (1910) and Le Spectre de la rose (1911), in which Vaslav Nijinsky dances the spirit of a rose. In a letter to The Times of 6 July 1914, Fokine set out five principles for a new ballet: each work finds its own form for its subject; dance and mime serve the drama; the whole body speaks, not only the hands; groups express feeling and do not just decorate; and dance stands equal to music and design.',
    why: 'Diaghilev brought Petipa’s version back to Paris on 17 June 1910, after 42 years away, with revisions by Fokine.',
    symbols: 'On 17 June 1910, at the Théâtre National de l’Opéra, Tamara Karsavina as Giselle and Vaslav Nijinsky as Albrecht danced what the Ballets Russes called Giselle. The Russian text is the version Petipa had revised in St Petersburg and that survived there. It gave Paris its first sight of the ballet in 42 years.',
    design: 'Alexandre Benois designed the sets and costumes of 1910. The Paris Opéra’s current staging still uses Benois’ designs, and the Opéra performed it at the Palais Garnier in September and October 2025. A new Giselle by Johan Inger follows in summer 2027.',
    sources: [W('Petipa Society', 'https://petipasociety.com/giselle'), W('Wikipedia, Michel Fokine', 'https://en.wikipedia.org/wiki/Michel_Fokine'), W('Fokine, letter to The Times, 1914 (Beaumont)', 'https://balletbooks.blogspot.com/2010/08/michel-fokine-letter-to-times-6th-july.html'), W('V&A collections', 'https://collections.vam.ac.uk/item/O1254684/giselle-drawing-valentine-gross/'), W('Opéra national de Paris, Giselle 2025 (official)', 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle'), W('Opéra national de Paris, Giselle 2027 (official)', 'https://www.operadeparis.fr/en/season-26-27/ballet/giselle')],
    trailer: null },
  { id: 'lifar', name: 'Serge Lifar', place: 'Paris Opéra', year: '1932 and 1941',
    maker: 'Serge Lifar was born in Kyiv (then part of the Russian Empire, now in Ukraine). Lifar trained with Bronislava Nijinska and Enrico Cecchetti, became a principal of the Ballets Russes in 1925 and led the Opéra’s ballet from 1930.',
    why: 'Lifar called his staging a reconstruction. In his 1942 book, Lifar says he kept Act II unreal and moonlit. Lifar also cut the peasants and the court’s return at dawn.',
    symbols: 'In Lifar’s account, Albrecht enters slowly with lilies and a long dark cloak. The Fondation Serge Lifar says Lifar wanted to give Albrecht an ideal, with Albrecht’s death for love as its symbol. The other flowers come from the ballet itself: in Act I, Giselle plucks petals to ask whether Albrecht loves her, and in Act II he lays flowers on her grave. The sources found do not say why Lifar chose lilies.',
    design: 'No neutral review of the staging was found. The Fondation claims that Picasso and Cocteau wept at the 1932 premiere.',
    sources: [W('Opéra national de Paris, Serge Lifar (official)', 'https://www.operadeparis.fr/en/artists/serge-lifar'), W('Fondation Serge Lifar', 'https://www.sergelifar.org/en/biography/the-french-period/'), W('Wikipedia, Serge Lifar', 'https://en.wikipedia.org/wiki/Serge_Lifar'), W('Wikipedia, Giselle', 'https://en.wikipedia.org/wiki/Giselle'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers')],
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
    why: 'Act II moves from a haunted forest to a mental hospital: in 1982 the Christian Science Monitor described the Wilis as mental patients. A Numeridanse note says Ek kept Adam’s music and the scenario.',
    symbols: 'In the New York Times review of 1982 Giselle is the village outsider, already mad, so there is no mad scene. Hilarion is kind, Myrtha is the nurse and the Wilis are patients.',
    design: 'Marie-Louise De Geer Bergenstråhle designed a backcloth of body parts for the hospital. Anna Kisselgoff of the New York Times found the concept did not entirely hold together.',
    sources: [W('NYT review, 1982 (blog copy)', 'https://naomi-gisellehistory.blogspot.com/2012/03/ny-times-review-cullberg-giselle.html'), W('Christian Science Monitor, 1982', 'https://csmonitor.com/1982/1118/111803.html'), W('Numeridanse', 'https://numeridanse.com/en/dance-videotheque/giselle-1'), W('Wikipedia, Mats Ek', 'https://en.wikipedia.org/wiki/Mats_Ek')],
    trailer: null },
  { id: 'dth', name: 'Creole Giselle', place: 'Dance Theatre of Harlem', year: '1984',
    maker: 'Arthur Mitchell was the first African American dancer at New York City Ballet. In 1969 he founded Dance Theatre of Harlem with Karel Shook. Frederic Franklin staged the production.',
    why: 'Mitchell argued that his dancers had no reason to play Rhineland peasants, so the ballet moves to an Afro-Creole community in 1840s Louisiana.',
    symbols: 'The class gap follows the line between the old Creole families and the newly freed. In the Dancetabs review Giselle is a field hand and Albert the planter’s son.',
    design: 'Carl Michel researched clothing, farm buildings and burial customs of 1840s Louisiana: a veranda and a picket fence. The Wilis wear grey silk.',
    sources: [W('Dance Theatre of Harlem, Inside Creole Giselle (official)', 'https://dancetheatreofharlem.org/inside-creole-giselle/'), W('Wikipedia, Creole Giselle', 'https://en.wikipedia.org/wiki/Creole_Giselle'), W('Dancetabs', 'https://dancetabs.com/2020/06/dance-theatre-of-harlem-creole-giselle-streamed-archive-recording-of-1987-performance/'), W('Pointe', 'https://pointemagazine.com/dance-theatre-of-harlem-creole-giselle/')],
    trailer: null },
  { id: 'dawson', name: 'David Dawson', place: 'Semperoper Ballett, Dresden', year: '2008',
    maker: 'Born in London in 1972, Dawson trained at the Royal Ballet School and danced with English National Ballet, Dutch National Ballet and William Forsythe’s Frankfurt company. Giselle was his first full-length narrative ballet.',
    why: 'A present-day telling with less supernatural machinery. His dramaturg Freya Vass-Rhee describes it as reconciling the ballet.',
    symbols: 'The cast keeps Giselle, Albrecht, Hilarion, Bathilde and Myrtha, with no Berthe. In Vass-Rhee’s account the class divide is gone and cherry blossom replaces the flowers.',
    design: 'Set by Arne Walther, costumes by Yumiko Takeshima, light by Bert Dalhuysen: a white Act I and a huge black moon in Act II. David Coleman arranged Adam’s music.',
    sources: [W('Semperoper (official)', 'https://www.semperoper.de/en/whats-on/schedule/stid/giselle/60810.html'), W('David Dawson, Giselle (official)', 'https://www.daviddawson.com/work/giselle/'), W('Vass-Rhee, Kent', 'https://kar.kent.ac.uk/66298/'), W('Dance Voices', 'https://www.dancevoices.com/?p=1302')],
    trailer: null },
  { id: 'khan', name: 'Akram Khan', place: 'English National Ballet', year: '2016',
    maker: 'Akram Khan was born in London in 1974 to a family of Bangladeshi descent. At seven, Khan began training in kathak, the classical dance of north India, with Pratap Pawar. At thirteen Khan joined Peter Brook’s Mahabharata and toured with it from 1987 to 1989. Khan studied at De Montfort University and the Northern School of Contemporary Dance, and founded the Akram Khan Company with Farooq Chaudhry in 2000. Key works include Kaash (2002), Desh (Olivier Award, 2012) and Dust for English National Ballet (2014), and Khan made in-i with Juliette Binoche (2008). Khan’s company performed in the opening ceremony of the London 2012 Olympics.',
    why: 'The Rhineland village becomes a community of migrant garment workers living by a vast wall. The factory has closed and the nobles are the Landlords who own it.',
    symbols: 'Hilarion is a fixer who serves the Landlords, the British Theatre Guide writes. The Landlords wear velvet stitched by the workers they laid off. The Wilis are ghosts of factory workers seeking revenge, and one critic, in the British Theatre Guide, linked the ruined factory to the 2013 Rana Plaza collapse.',
    design: 'Tim Yip designed a vast wall that turns to reveal the factory. Critics read it in several ways. Vera Liber, in the British Theatre Guide, sees a border and a class line: the workers on one side, the Landlords behind the fortress wall, and Albrecht cast out on the wrong side of it. Liber also describes the wall as stained with the handprints of countless desperate Outcasts. The Arts Desk reads the wall as a national boundary, a citadel and the limit of a giant factory. A reviewer on the NYU Ballet Center site compares it to the Berlin Wall and to border walls elsewhere, and calls hands Khan’s great tool and metaphor, as Giselle follows a trail of handprints. English National Ballet describes the Outcasts as migrant factory workers living beside an enormous barrier that sets them apart from everyone else. Vincenzo Lamagna’s industrial score keeps four chords of Adam’s mad scene.',
    sources: [W('English National Ballet, Akram Khan’s Giselle (official)', 'https://www.ballet.org.uk/production/akram-khan-giselle/'), W('English National Ballet, five things to know (official)', 'https://www.ballet.org.uk/blog/five-things-you-should-know-about-akram-khans-giselle/'), W('The Arts Desk', 'https://theartsdesk.com/node/80156'), W('British Theatre Guide', 'https://www.britishtheatreguide.info/reviews/akram-khan-s-gi-sadlers-well-13728'), W('NYU Ballet Center', 'https://balletcenter.nyu.edu/?p=16612'), W('Wikipedia, Akram Khan', 'https://en.wikipedia.org/wiki/Akram_Khan_(dancer)')],
    trailer: { id: 'EHPT8IglL0s', channel: 'English National Ballet' } },
  { id: 'masilo', name: 'Dada Masilo', place: 'The Dance Factory, Johannesburg', year: '2017',
    maker: 'Born in Soweto in 1985, Masilo trained in Johannesburg, Cape Town and at P.A.R.T.S. in Brussels. She joined ballet with Tswana and contemporary dance. She died on 29 December 2024, aged 39.',
    why: 'She set Giselle in rural South Africa. The scholar Demerson reads it as decolonial: ballet as a colonial tool, love reimagined.',
    symbols: 'Her Giselle refused forgiveness. Myrtha was a sangoma, a healer, and the Wilis were ancestral spirits who beat Hilarion to death, as the British Theatre Guide describes.',
    design: 'A backcloth of drawings by William Kentridge, music by Philip Miller, no interval.',
    sources: [W('British Theatre Guide', 'https://www.britishtheatreguide.info/reviews/dada-masilo-s-g-dance-consortiu-18243'), W('Demerson, Dance Research Journal', 'https://doi.org/10.1017/S0149767722000304'), W('Wikipedia, Dada Masilo', 'https://en.wikipedia.org/wiki/Dada_Masilo')],
    trailer: { id: 'wJR9dkn4GBs', channel: 'Sadler’s Wells', note: 'Channel of the presenting venue' } },
  { id: 'ratmansky', name: 'Alexei Ratmansky', place: 'Bolshoi Theatre, Moscow', year: '2019',
    maker: 'Alexei Ratmansky was born in Leningrad (now Saint Petersburg) in 1968. Ratmansky directed the Bolshoi Ballet from 2004 to 2008 and has reconstructed several Petipa ballets from notation.',
    why: 'A reading of notation: the Stepanov scores of about 1900 for the steps and the Justamant manuscript for mime and action, staged with Doug Fullington.',
    symbols: 'Ratmansky’s main source is the Stepanov notation, a dance script made around 1899 and 1903 and kept in the Sergeyev Collection of the Harvard Theatre Collection. For mime and action Ratmansky turned to the manuscript of Henri Justamant, a French ballet master who wrote the ballet down in words and miniature drawings, which Ratmansky calls a major discovery. Doug Fullington helped read the notation. In the Dancetabs review, Berthe’s warning, Giselle urging Albrecht to marry Bathilde and the nobles’ return at the end all come back. Giselle is less frail, more mischievous.',
    design: 'Robert Perdziola designed after Benois: thatched huts, white cliffs and a castle in Act I, a bluish dark with gnarled trees in Act II.',
    sources: [W('Bolshoi Theatre, Giselle (official)', 'https://www.bolshoi.ru/en/performances/7095/'), W('Dancetabs', 'https://dancetabs.com/2019/11/bolshoi-ballet-giselle-ratmansky-premiere-moscow/'), W('Macaulay, Giselle Q&A (Ratmansky’s answers)', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Harss, interview with Ratmansky on Stepanov notation, Dancetabs', 'https://dancetabs.com/2019/02/interview-thinking-about-petipa-a-conversation-with-alexei-ratmansky/'), W('Harvard Library, How to notate dance?', 'https://takenote.library.harvard.edu/16-how-notate-dance'), W('Wikipedia, Alexei Ratmansky', 'https://en.wikipedia.org/wiki/Alexei_Ratmansky')],
    trailer: null },
  { id: 'inger', name: 'Johan Inger', place: 'Paris Opéra', year: '2027',
    maker: 'Johan Inger was born in Stockholm in 1967 and trained at the Royal Swedish Ballet School and the National Ballet School in Canada. Inger danced with Nederlands Dans Theater from 1990 to 2002, then became artistic director of the Cullberg Ballet in Stockholm, and has worked as a freelance choreographer since 2008. Inger won the Benois de la Danse in 2016 for Carmen and One on One. Walking Mad, made for Nederlands Dans Theater in 2001, won the Lucas Hoving Production Award and the Danza & Danza Prize.',
    why: 'The Opéra describes a Giselle inspired by the romantic ballet that revisits it in a more contemporary dramaturgy, at the Palais Garnier from 25 June to 14 July 2027.',
    symbols: 'On the Opéra’s page, Giselle and Bathilde both love Albrecht, and the page sets a free spirit beside a lucid observer. Jealousy and revenge run through both women. The page names maternal love, friendship and passion, and describes two sides of love: its beauty and its destructive power.',
    design: 'The Opéra credits Inger with choreography and set design, Bregje van Balen with costumes, Tom Visser with lighting and Greet Van Poek with dramaturgy. The new score is by Grégoire Hetzel, born in 1972. The page gives no description of the sets, costumes or lighting.',
    sources: [W('Opéra national de Paris, Giselle 2027 (official)', 'https://www.operadeparis.fr/en/season-26-27/ballet/giselle'), W('Opéra national de Paris, Johan Inger (official)', 'https://www.operadeparis.fr/en/artists/johan-inger'), W('Nederlands Dans Theater, Johan Inger', 'https://www.ndt.nl/en/meet/choreographers/johan-inger/')],
    trailer: null },
];

export const UI = { title: 'Versions', heads: ['The choreographer', 'Why this setting', 'What the characters stand for', 'Design and music', 'Sources'],
  trailer: 'Trailer', none: 'No official trailer available', official: 'Official trailer',
  notice: 'Pressing play leaves this website. The video is played by YouTube (Google), which may set its own cookies.',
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
