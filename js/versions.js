// Versions: one panel per production, opened from the Foyer de la danse (the menu's "Versions" leads there) and
// from the "In other versions" links on the walk. Single-source facts
// are attributed in the text.
// Trailers: only official uploads, behind a click-to-load notice. Nothing is requested
// from YouTube until the visitor presses Play; the player then loads from youtube-nocookie.com.
const W = (t, u) => ({ t, u });
const NB = ' ';
const nb = (s) => s.replace(/(?<=^|[\s( “])([A-Za-z’]{1,3}) /g, `$1${NB}`).replace(/ (\S+)$/, `${NB}$1`);

export const VERSIONS = [
  { id: 'coralli', name: 'Coralli and Perrot', place: 'Paris Opéra', year: '1841',
    key: 'The first Giselle, after Heine’s legend of the Wilis.',
    maker: 'Jean Coralli is the choreographer officially named for Giselle, according to Alastair Macaulay. Jules Perrot, Carlotta Grisi’s teacher and common-law husband, made her dances but was not credited on the poster and programme, the Petipa Society writes. Perrot and Grisi met in 1836, when she was sixteen, and he introduced her to London and Paris audiences. Macaulay links Théophile Gautier’s creed of art for art’s sake to the way French critics prized Grisi’s dancing.',
    why: 'A ballet fantastique after Heine’s legend of the Wilis, brides who died before their wedding: a village in Germany in Act I and a haunted forest at night in Act II.',
    symbols: 'Giselle is a peasant girl who lives to dance. Albrecht, a duke, courts her in disguise as the villager Loys, and Hilarion, the gamekeeper who loves her, unmasks him. When Giselle learns the truth, she loses her mind and dies (sources differ on whether from heartbreak or Albrecht’s sword). In Act II, Myrtha, queen of the Wilis, calls the dead girl into the ring of brides who dance men to death. Giselle’s love shields Albrecht until dawn sends the Wilis back to their graves.',
    design: 'The libretto is by Théophile Gautier and Jules-Henri Vernoy de Saint-Georges, an experienced ballet librettist who, according to Ivor Guest (cited in Macaulay’s Q&A), produced the two-act scenario in three days. Adolphe Adam wrote the music and Pierre-Luc-Charles Cicéri designed the sets. According to the Petipa Society, for the Paris premiere Coralli arranged a peasant pas de deux for Opéra ballerina Nathalie Fitzjames to music by the German composer Friedrich Burgmüller.',
    sources: [W('Petipa Society, Giselle', 'https://petipasociety.com/giselle'), W('Macaulay, Giselle: Ninety-Seven Questions, with Hundreds of Answers', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers')],
    trailer: { id: 'rqm-JMVe1Pc', channel: 'Opéra national de Paris', note: 'Official trailer from the Opéra national de Paris.' } },
  { id: 'petipa', name: 'Marius Petipa', place: 'Imperial Ballet, St Petersburg', year: '1884 to 1903',
    key: 'Perrot, with Petipa, 1850; attribution debated. Petipa’s revivals, 1884 to 1903, gave Giselle a permanent home in Russia.',
    maker: 'Marius Petipa revived Giselle in St Petersburg in 1884, 1887, 1889, 1899 and 1903. The Petipa Society calls his revival the definitive version of the ballet, the one from which all modern productions derive.',
    why: 'Perrot and Coralli’s version was performed for the last time at the Paris Opéra in 1868, and it was in Russia that Giselle found a permanent home. Perrot staged the ballet in St Petersburg on 20 October 1850, with Carlotta Grisi as Giselle; an account quoted by Macaulay has Petipa beside him as the producer, and the attribution is debated. Petipa then revived it four more times after his first revival of 1884.',
    symbols: 'For the 1884 revival, danced by the ballerina Maria Gorshenkova, Ludwig Minkus composed a new pas de deux that Petipa added to Act I. It did not find a permanent home in the ballet. According to the Petipa Society, Petipa expanded the Act II dances for the Wilis into an elaborate Grand Pas des Wilis. The Petipa Society also writes that the solo many productions keep in Act I was composed by Riccardo Drigo in 1887 for the ballerina Elena Cornalba in another ballet, Fiametta, and reasons that she must have carried it into Giselle. Doug Fullington and Marian Smith, reviewing the Bärenreiter score, call Drigo’s authorship likely, spell the ballet Fiammetta and find the solo in the St Petersburg Giselle by 1888.',
    design: 'The peasant pas de deux in Act I is older than Petipa. For the 1841 premiere, Jean Coralli arranged it to music by the German composer Friedrich Burgmüller. In 1903 Petipa staged his final revival for the young Anna Pavlova, which opened at the Mariinsky Theatre on 13 May (30 April in the old calendar), and coached her himself; the Petipa Society calls it his most important revival and writes that her jumps, abandon and soulfulness set a new standard for Giselle.',
    sources: [W('Petipa Society, Giselle', 'https://petipasociety.com/giselle'), W('Fullington, D. and Smith, M. (2024), Akribische Revision: Giselle endlich auf sicherem Boden, [t]akte 2/2024', 'https://www.takte-online.de/en/orchestra/detail/artikel/akribische-revision-giselle-endlich-auf-sicherem-boden/index.htm')],
    trailer: null },
  { id: 'fokine', name: 'Ballets Russes', place: 'Paris', year: '1910',
    key: 'Brought Giselle back to Paris after forty-two years.',
    maker: 'Mikhail Fokine made the choreographic revisions for the 1910 Ballets Russes staging of Giselle, according to the Petipa Society. Alastair Macaulay’s chronology says more cautiously that the production has been attributed to Fokine.',
    why: 'Giselle returned to Paris in 1910 after an absence of forty-two years, when Serge Diaghilev staged Petipa’s revival for the Ballets Russes, with choreographic revisions attributed to Fokine. The Ballets Russes then danced it in Monte Carlo and London from 1911 and in Buenos Aires and Rio de Janeiro in 1913, Macaulay’s chronology records.',
    symbols: 'On 17 June 1910 by the Petipa Society’s date (18 June in Macaulay’s chronology), at the Théâtre National de l’Opéra, the ballerina Tamara Karsavina danced Giselle and Vaslav Nijinsky danced Albrecht. The production was the version Petipa had revised in St Petersburg, and it gave Paris its first sight of the ballet in forty-two years.',
    design: 'Alexandre Benois made the decors and costumes of the 1910 staging. Two annotated piano scores of the production at Harvard show the whole ballet heavily cut, Doug Fullington notes in Macaulay’s questions and answers.',
    sources: [W('Petipa Society, Giselle', 'https://petipasociety.com/giselle'), W('Macaulay, Giselle: Ninety-Seven Questions, with Hundreds of Answers', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers')],
    trailer: null },
  { id: 'lifar', name: 'Serge Lifar', place: 'Paris Opéra', year: '1932',
    key: 'In Lifar’s own framing, a staging meant to ennoble Albrecht.',
    maker: 'Serge Lifar studied under Enrico Cecchetti, the teacher of the Ballets Russes soloists, after Diaghilev arranged his journey to Turin. After the success of Lifar’s Creatures of Prometheus, Jacques Rouché, director of the Paris Opéra, entrusted the Opéra’s ballet company to him, according to the Fondation Serge Lifar.',
    why: 'The Fondation dates the premiere of Lifar’s Giselle to February 1932, with Olga Spessivtseva in the title role.',
    symbols: 'In Lifar’s own words, quoted by the Fondation Serge Lifar, he wanted to give Prince Albert an ideal, with Albert’s death for love as its symbol.',
    design: 'The Fondation reports that the painter Pablo Picasso and Jean Cocteau attended the premiere with tears in their eyes, and quotes Lifar calling that night one of his finest triumphs.',
    sources: [W('Fondation Serge Lifar, the French period', 'https://www.sergelifar.org/en/biography/the-french-period/')],
    trailer: null, lifar: true },
  { id: 'alonso', name: 'Alicia Alonso', place: 'National Ballet of Cuba, Havana', year: '1963',
    key: 'Reinstated scenes that abridged stagings had cut.',
    maker: 'Alicia Alonso first danced Giselle with Ballet Theatre in New York on 2 November 1943, when Alicia Markova fell ill before a sold-out performance. The historian Lester Tomé follows her from that debut to her own stagings: the first in Havana, for the Pro-Arte Musical Society, in 1945, then for the company she founded in 1948 as the Ballet Alicia Alonso, later the National Ballet of Cuba. Tomé ties her Giselle to her struggle with partial blindness. She danced the full ballet for the last time in 1983, at sixty-three.',
    why: 'The Giselle Alonso learned was Anton Dolin’s, and Tomé writes that, like the other productions outside Russia in the 1940s, it was abridged, with cuts that compromised parts of the story. She followed Dolin closely at first. Then she expanded the ballet, put scenes back and found her own view of it, learning from Mary Skeaping’s production and from the Soviet companies she danced with as a guest in 1957 and 1958.',
    symbols: 'According to Tomé, Alonso set out to modernise the acting, drawing on Antony Tudor’s psychological ballets in a way Tomé links to Stanislavsky. For the 1963 film with the director Enrique Pineda Barnet, made in post-1959 revolutionary Cuba when the company had become a flagship of national cultural life, the whole cast and the filmmakers worked through the characters at the table. Pineda Barnet worked with Fernando Alonso, who played Hilarion, to make the gamekeeper less of a brute blinded by jealousy. The reason given in the account Tomé quotes is that Albrecht “represented the court, the exploiting classes”, which Tomé reads as shifting the village triangle into a pointed critique of class power.',
    design: 'In the 1963 film her Albrecht is the Bolshoi-trained Azari Plisetski, with Fernando Alonso as Hilarion and Mirta Plá as Myrtha. As Tomé records, Alonso gave Myrtha harder steps to “enhance the role of the Queen of the Wilis”, and Tomé reads the film as her definitive take on the ballet. In 1972 her production was mounted at the Paris Opéra; Tomé quotes Alonso saying she was proud to give “a rejuvenated Giselle” back to the house that had premiered it in 1841.',
    sources: [W('Tomé, L. (2025), Alicia Alonso’s Giselle: A Cuban Dancer’s Journey into Romantic Ballet and Modern Dramaturgy, postprint, Smith ScholarWorks', 'https://scholarworks.smith.edu/dance_books/1/')],
    trailer: null },
  { id: 'wright', name: 'Peter Wright', place: 'The Royal Ballet', year: '1985',
    key: 'The Royal Ballet’s Giselle, with sets by John Macfarlane.',
    maker: 'Peter Wright created this Giselle for The Royal Ballet in 1985.',
    why: 'The Royal Ballet and Opera traces the choreography passed down to dancers today to Marius Petipa, who adapted the 1841 staging by Jean Coralli and Jules Perrot.',
    symbols: 'The Royal Ballet and Opera describes the contrast between the two acts: the pastoral idyll of Act I and the menacing moonlit graveyard of Act II.',
    design: 'The Royal Ballet and Opera describes John Macfarlane’s painterly sets as amplifying the Romanticism of the ballet.',
    sources: [W('Royal Ballet and Opera, Giselle', 'https://www.rbo.org.uk/ballet-essentials-giselle')],
    trailer: { id: 'ynbDOO6qoeo', channel: 'Royal Ballet and Opera' } },
  { id: 'ek', name: 'Mats Ek', place: 'Cullberg Ballet', year: '1982',
    key: 'Act II moves to a mental institution.',
    maker: 'Mats Ek, born in Malmö in 1945, began in theatre before joining the Cullberg Ballet, the company his mother Birgit Cullberg had founded within Sweden’s national touring theatre. He became its artistic director in 1981, the company writes; Benois de la Danse and Dance Consortium describe a shared direction with his mother from 1978 or 1980, and Ek alone from 1985 to 1993.',
    why: 'Act II moves from the graveyard of the Wilis to a mental institution where the Wilis are patients, still dressed in white, Nancy Goldner wrote in The Christian Science Monitor. The chief nurse stands for Myrtha, INA records.',
    symbols: 'Goldner describes Giselle as a village eccentric in a beret, a pullover and bare feet. Quoted in press accounts of his staging, Ek wrote that among the Wilis she alone is still tormented by love, becoming the point where high and low, life and death meet.',
    design: 'Ek made the ballet in 1982 for Ana Laguna. He kept Adam’s music and cut twenty-five minutes of it, concentrating on the five main characters, INA writes. The company brought it to the Brooklyn Academy of Music in November 1982 for its North American debut.',
    sources: [W('Goldner, N. (1982, November 18), Messing up a classic, The Christian Science Monitor', 'https://www.csmonitor.com/1982/1118/111803.html'), W('Cullberg, Om Cullberg', 'https://cms.cullberg.com/om/'), W('Benois de la Danse, Mats Ek', 'https://benois.theatre.ru/english/participants/laureates/ek/'), W('Dance Consortium, Mats Ek', 'https://danceconsortium.com/?p=652')],
    trailer: null },
  { id: 'dth', name: 'Creole Giselle', place: 'Dance Theatre of Harlem', year: '1984',
    key: 'The story moves to Louisiana.',
    maker: 'Arthur Mitchell founded Dance Theatre of Harlem in 1969. Frederic Franklin, a Ballets Russes veteran, staged Creole Giselle at Mitchell’s request, according to Pointe.',
    why: 'Jann Parry reports that Mitchell thought there would be no point in his black American dancers pretending to be Rhineland peasants, so he set the ballet in pre-Civil War Louisiana, where free people of colour could own property. The premiere took place at the London Coliseum on 18 July 1984.',
    symbols: 'In the Dancetabs review Giselle’s mother, known as Madame Lanaux, has a small farm, Giselle does needlework to earn extra money, and her friends are field hands on sugar plantations who gather for a sugar-cane party instead of a grape harvest. The hunting party wear top hats and tailored riding habits.',
    design: 'According to Dance Theatre of Harlem and Jann Parry, designer Carl Michel and Mitchell researched the clothing, farm buildings and burial customs of pre-Civil War South Louisiana. The set of the 1987 television recording shows a farm with outbuildings, picket fencing and a veranda.',
    sources: [W('Dance Theatre of Harlem, Inside Creole Giselle (official)', 'https://dancetheatreofharlem.org/inside-creole-giselle/'), W('Parry, J. (2020), Dance Theatre of Harlem, Creole Giselle, Dancetabs', 'https://dancetabs.com/2020/06/dance-theatre-of-harlem-creole-giselle-streamed-archive-recording-of-1987-performance/'), W('Pointe, Dance Theatre of Harlem Creole Giselle', 'https://pointemagazine.com/dance-theatre-of-harlem-creole-giselle/')],
    trailer: null },
  { id: 'dawson', name: 'David Dawson', place: 'Semperoper Ballett, Dresden', year: '2008',
    key: 'Dawson’s first full-length narrative ballet, in neoclassical dance.',
    maker: 'Giselle was David Dawson’s first full-length narrative ballet. The Semperoper says it was created in 2008 for its company, in Dawson’s neoclassical vocabulary.',
    why: 'Freya Vass-Rhee, the production’s dramatic advisor, titled her dramaturg’s note for the Semperoper “Reconciling Giselle”.',
    symbols: 'Dance Voices describes a white first act, set by Arne Walther, set against the large black moon of the second act, which announces the exit of the Wilis.',
    design: 'The Semperoper credits Arne Walther with the set, Yumiko Takeshima with the costumes, Bert Dalhuysen with the lighting and David Coleman with the musical arrangement of Adam’s score.',
    sources: [W('Semperoper (official)', 'https://www.semperoper.de/en/whats-on/schedule/stid/giselle/60810.html'), W('Vass-Rhee, Kent Academic Repository', 'https://kar.kent.ac.uk/66298/'), W('Dance Voices', 'https://www.dancevoices.com/?p=1302')],
    trailer: { id: 'gaY-2sUUcqA', channel: 'Semperoper Ballett', note: 'Excerpt: the Act I pas de deux.' } },
  { id: 'khan', name: 'Akram Khan', place: 'English National Ballet', year: '2016',
    key: 'Giselle among migrant factory workers by a huge wall.',
    maker: 'Akram Khan’s Giselle merges ballet with kathak, one of the major forms of Indian classical dance, according to English National Ballet. Jennifer Homans writes in The New Yorker that in his youth Khan was part of Peter Brook’s nine-hour Mahabharata, and the British Theatre Guide places that at the age of fourteen.',
    why: 'In English National Ballet’s framing, the village becomes a divided world of migrant Outcasts, garment workers who live by a huge wall, and exploitative Landlords. Critical readings connect this setting to global labour migration and industrial exploitation: The Arts Desk reads it as the plight of low-paid workers in the global textile industry, left behind when the factories closed. Tim Yip designed it and Vincenzo Lamagna composed the score. It was co-produced by Sadler’s Wells and Manchester International Festival.',
    symbols: 'Hilarion is a fixer, a go-between for the Landlords, the British Theatre Guide writes. The Landlords include men in red velvet who come to be entertained by the workers. The Wilis are ghosts of factory workers seeking revenge, and the same review links the ruined factory to the 2013 Rana Plaza collapse in Bangladesh.',
    design: 'Tim Yip designed a vast wall, and critics read it in several ways. The critic Vera Liber, writing in the British Theatre Guide, describes a huge grey concrete wall stained with the handprints of countless desperate Outcasts, with the Landlords on the other side. The Arts Desk reads it as a national boundary, a citadel and the limit of a giant factory. A reviewer on the NYU Ballet Center site compares it to the Berlin Wall and to the border wall between the United States and Mexico. The composer Vincenzo Lamagna says he kept four chords of Adam’s mad scene and repeated them until the scene’s tragic ending, according to English National Ballet.',
    sources: [W('English National Ballet, Akram Khan’s Giselle (official)', 'https://www.ballet.org.uk/production/akram-khan-giselle/'), W('English National Ballet, five things to know (official)', 'https://www.ballet.org.uk/blog/five-things-you-should-know-about-akram-khans-giselle/'), W('The Arts Desk', 'https://theartsdesk.com/node/80156'), W('British Theatre Guide', 'https://www.britishtheatreguide.info/reviews/akram-khan-s-gi-sadlers-well-13728'), W('Jennifer Homans, The New Yorker, 2019', 'https://www.newyorker.com/magazine/2019/04/22/akram-khan-remakes-giselle')],
    trailer: { id: 'EHPT8IglL0s', channel: 'English National Ballet' } },
  { id: 'masilo', name: 'Dada Masilo', place: 'Co-produced by Sadler’s Wells', year: '2017',
    key: 'Giselle set in rural South Africa.',
    maker: 'Dada Masilo was born and raised in Soweto, the British Theatre Guide writes. Her Giselle mixes contemporary dance with African movement vocabularies, predominantly Tswana dance, set against a layered soundtrack that blends voices, percussion and strings.',
    why: 'Masilo stated that she set Giselle in rural South Africa so the work could confront local cultures, gender expectations and traditions directly, according to the British Theatre Guide. Dance scholar Raquel Monroe Demerson (Dance Research Journal) reads the staging as a decolonial reworking that places African ritual, grief and female rage at the centre rather than treating European Romantic convention as universal.',
    symbols: 'Her Giselle has no forgiveness in her heart, the British Theatre Guide writes: instead of saving Albrecht as in the 1841 libretto, she refuses absolution. In Liber’s review, Myrtha is a sangoma, a traditional South African healer and diviner, and the Wilis appear as spirit ancestors rather than ethereal European ghosts.',
    design: 'The South African visual artist William Kentridge made a distinctive backcloth, and Philip Miller composed the score. Co-produced by Sadler’s Wells and international partners, the work runs seventy minutes without an interval.',
    sources: [W('Liber, V., Dada Masilo’s Giselle, British Theatre Guide', 'https://www.britishtheatreguide.info/reviews/dada-masilo-s-g-dance-consortiu-18243'), W('Demerson, R., Dada Masilo’s Giselle: A Decolonial Love Story, Dance Research Journal', 'https://www.cambridge.org/core/journals/dance-research-journal/article/dada-masilos-giselle-a-decolonial-love-story/BB262AA23CB95C2F5FA6DD739F60F8EF')],
    trailer: { id: 'wJR9dkn4GBs', channel: 'Sadler’s Wells', note: 'Channel of the presenting venue' } },
  { id: 'ratmansky', name: 'Alexei Ratmansky', place: 'Bolshoi Theatre, Moscow', year: '2019',
    key: 'Staged from notations of the 1860s to 1903.',
    maker: 'Alexei Ratmansky has rebuilt Paquita (2014), Sleeping Beauty (2015), Harlequinade (2018) and La Bayadère (2018) from archival sources, according to Dancetabs.',
    why: 'Ratmansky staged Giselle from sources of the period. Dancetabs lists two partial Russian notations of 1899 and 1903 in the Stepanov system, and a long-hand notation with miniature drawings of the choreography by the French ballet master Henri Justamant from the 1860s, though no one is certain of the year. Doug Fullington, who served Pacific Northwest Ballet as a dance historian, worked with Ratmansky and the musicologist Marian Smith on Paquita for the Bavarian State Ballet in 2014.',
    symbols: 'Fullington and Smith also worked on Pacific Northwest Ballet’s Giselle in 2011, according to the company. In the Dancetabs review Giselle is not sickly and can be rather mischievous.',
    design: 'The designer Robert Perdziola made two thatched huts, tall skeletal trees, white cliffs and a mountain-top castle in the distance. Dancetabs writes that the look is inspired by Alexandre Benois’s designs of 1910 and 1924 for the Ballets Russes and the Paris Opéra.',
    sources: [W('Dancetabs, Bolshoi Giselle review, 2019', 'https://dancetabs.com/2019/11/bolshoi-ballet-giselle-ratmansky-premiere-moscow/'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Pacific Northwest Ballet, Doug Fullington', 'https://www.pnb.org/artists/doug-fullington/')],
    trailer: { id: 'xFFuKfyhVuE', channel: 'Bolshoi Theatre', note: 'The Bolshoi Theatre’s video of the premiere.' } },
  { id: 'eifman', name: 'Boris Eifman', place: 'Eifman Ballet, St Petersburg', year: '1997',
    key: 'The fate of the ballerina Olga Spessivtseva.',
    maker: 'Boris Eifman’s company, the Eifman Ballet, is based in St Petersburg. The company’s own page gives the premiere of Red Giselle as 28 January 1997.',
    why: 'Red Giselle follows the real dancer Olga Spessivtseva, who lived through the revolution, emigrated from Russia and, after personal dramas, ended up in a sanatorium, as the company’s page tells it.',
    symbols: 'The company’s page presents the ballet as a story about a ballerina, with the title pointing to Giselle.',
    design: 'The company’s page lists music by Pyotr Tchaikovsky, Alfred Schnittke and Georges Bizet.',
    sources: [W('Eifman Ballet, Red Giselle (official)', 'https://eifmanballet.com/performances/5')],
    trailer: { id: 'K7-eMk3WkF8', channel: 'Eifman Ballet of St. Petersburg' } },
  { id: 'skeaping', name: 'Mary Skeaping', place: 'Royal Swedish Ballet and London Festival Ballet', year: '1953 and 1971',
    key: 'Brought back lost moments of 1841, among them the Wilis’ fugue.',
    maker: 'Mary Skeaping staged Giselle for the Royal Swedish Ballet in 1953 and for London Festival Ballet, today English National Ballet, in 1971.',
    why: 'For her first staging, in Sweden in 1953, Skeaping studied piano reductions of the score that she found in the local archives, English National Ballet writes. Later, during her time in France, she obtained a microfilm of the original, unpublished orchestral score from the Paris Opéra. She restored key lost moments of the 1841 ballet, English National Ballet writes, and Macaulay notes that her production restored the fugue for the Wilis, part of Adam’s score.',
    symbols: 'Alastair Macaulay describes the 1971 staging as a historically informed Giselle in a highly Romantic style, with an added pas de deux in Act I and a fugue for the Wilis in Act II that is part of Adam’s score.',
    design: 'Macaulay writes that David Walker designed the 1971 production.',
    sources: [W('English National Ballet (2024), Mary Skeaping and her research into recreating Giselle in the original Romantic style', 'https://www.ballet.org.uk/blog/mary-skeapings-research-into-recreating-giselle/'), W('Macaulay, Giselle: Ninety-Seven Questions, with Hundreds of Answers', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers')],
    trailer: null },
  { id: 'pnb', name: 'Pacific Northwest Ballet', place: 'Seattle', year: '2011',
    key: 'Peter Boal’s staging, with the scholars Marian Smith and Doug Fullington.',
    maker: 'Peter Boal made the production with the scholars Marian Smith and Doug Fullington, Macaulay’s Q&A records. Doug Fullington, a dance historian at Pacific Northwest Ballet, answers questions about this production in Alastair Macaulay’s Giselle Q&A.',
    why: 'In Pacific Northwest Ballet’s Giselle the grave has no cross, modelled on the grave designed for Dutch National Opera & Ballet; in Macaulay’s Q&A, Doug Fullington notes the cross may also have been seen as too religious in Seattle.',
    symbols: 'Alastair Macaulay recalls that Peter Boal, who directed the Seattle production, put in the Bolshoi overhead lift.',
    design: 'Peter Boal staged the production in 2011 with the historians Marian Smith and Doug Fullington as advisers, and revised it in 2014, according to Macaulay.',
    sources: [W('Macaulay, Giselle: Ninety-Seven Questions, with Hundreds of Answers', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers')],
    trailer: { id: '2F2ULPppCGE', channel: 'Pacific Northwest Ballet' } },
  { id: 'pob', name: 'Patrice Bart and Eugène Polyakov', place: 'Paris Opéra', year: '1991',
    key: 'The Paris Opéra’s staging for the ballet’s 150th anniversary.',
    maker: 'The Paris Opera Ballet’s current staging was made for the company by Patrice Bart and Eugène Polyakov and first danced in 1991, the ballet’s 150th anniversary, Fjord Review writes.',
    why: 'After its premiere in Paris in 1841 Giselle travelled to Russia and left the French repertoire; it came back to France in 1910, the Opéra writes.',
    symbols: 'The Opéra describes the staging as faithful to Jean Coralli and Jules Perrot’s original choreography.',
    design: 'In 1998 its modernist décor by Loïc Le Groumellec gave way to a replica of Alexandre Benois’s designs of 1924, according to Fjord Review. Benois’s sets are realised by Silvano Mattei and his costumes by Claudie Gastine, the Opéra’s programme credits.',
    sources: [W('Opéra national de Paris, Giselle (Paris Opera Play)', 'https://play.operadeparis.fr/en/p/giselle'), W('Opéra national de Paris, Giselle (AROP programme)', 'https://arop.operadeparis.fr/en/programme/soiree/giselle-3'), W('Fjord Review, An eternal Giselle', 'https://fjordreview.com/blogs/all/paris-opera-ballet-giselle')],
    trailer: null },
  { id: 'inger', name: 'Johan Inger', place: 'Paris Opéra', year: '2027',
    key: 'Revisits the ballet in a more contemporary dramaturgy.',
    status: 'Announced: premiere on 25 June 2027. Described from the Opéra’s page.',
    maker: 'Johan Inger danced with Nederlands Dans Theater from 1990 to 2002, according to the company. From 2003 he led the Cullberg Ballet in Stockholm, the company for which Mats Ek had made his Giselle in 1982.',
    why: 'The Opéra describes a Giselle inspired by the romantic ballet that revisits it in a more contemporary dramaturgy, at the Palais Garnier from 25 June to 14 July 2027.',
    symbols: 'On the Opéra’s page, Giselle and Bathilde both love Albrecht, and the page sets a free spirit beside a lucid observer. Jealousy and revenge run through both women. The page names maternal love, friendship and passion, and describes two sides of love: its beauty and its destructive power.',
    design: 'The Opéra credits Inger with choreography and set design, Bregje van Balen with costumes, Tom Visser with lighting, Greet Van Poek with dramaturgy and Grégoire Hetzel with a new score.',
    sources: [W('Opéra national de Paris, Giselle 2027 (official)', 'https://www.operadeparis.fr/en/season-26-27/ballet/giselle'), W('Opéra national de Paris, Johan Inger (official)', 'https://www.operadeparis.fr/en/artists/johan-inger'), W('Nederlands Dans Theater, Johan Inger', 'https://www.ndt.nl/en/meet/choreographers/johan-inger/')],
    trailer: { id: 'ozQCj7DoQBA', channel: 'Opéra national de Paris', note: 'Johan Inger talks about his Giselle.' },
    page: { t: 'Photos and videos on the Opéra’s Giselle page', u: 'https://www.operadeparis.fr/en/season-26-27/ballet/giselle#media' } },
];

export const UI = { title: 'Versions', heads: ['The choreographer', 'Why this setting', 'What the characters stand for', 'Design and music', 'Sources'], ctx: 'In its time',
  trailer: 'Materials', none: 'No official video found', official: 'Official channel',
  notice: 'Pressing play loads YouTube’s player on this page, from youtube-nocookie.com. From then on, YouTube (Google) may receive data from your browser.',
  privacy: 'YouTube privacy', play: 'Play', prev: 'Previous', next: 'Next', close: 'Close', claims: 'Lifar’s claims', prism: 'Side by side', prismNote: 'One lens, the versions in this guide side by side. A name opens that version.', all: 'Selected versions' };

// A period picture for a version from js/media.js (MEDIA.versions, factId = version id), or nothing.
import { PRISMS, brief } from './prisms.js';
import { CONTEXTS, linkCites } from './contexts.js';
import { LIGHT } from './light.js';
let MEDIA = null;
import('./media.js').then((m) => { MEDIA = m.MEDIA || null; }).catch(() => {});
function figHTML(id) {
  const m = MEDIA && Array.isArray(MEDIA.versions) ? MEDIA.versions.find((x) => x.factId === id) : null;
  return m ? `<figure class="lc-fig vs-fig"><img src="${esc(m.src)}" alt="${esc(m.alt || '')}" loading="lazy" decoding="async"><figcaption>${t([m.caption, m.credit].filter(Boolean).join('. '))}</figcaption></figure>` : '';
}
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
    <nav class="vs-toc" aria-label="${UI.title}"><p class="vs-tl">${UI.prism}</p><ul class="vs-prisms">${PRISMS.map((q) => `<li><button type="button" data-prism="${q.key}">${t(q.name)}</button></li>`).join('')}</ul><p class="vs-tl">${UI.all}</p><ol>${VERSIONS.map((v, i) => `<li><button type="button" data-i="${i}">${t(v.name)} <span>${t(v.year)}</span></button></li>`).join('')}</ol></nav>
    <article class="vs-panel"></article>
    <footer class="vs-nav"><button type="button" class="vs-prev">${UI.prev}</button><button type="button" class="vs-next">${UI.next}</button></footer>
  </div>`;
  document.body.append(root);
  root.querySelector('.vs-close').addEventListener('click', close);
  root.querySelector('.vs-prev').addEventListener('click', () => show(idx - 1, true));
  root.querySelector('.vs-next').addEventListener('click', () => show(idx + 1, true));
  root.addEventListener('click', (e) => {
    const q = e.target.closest('[data-prism]'); if (q) { prism(q.dataset.prism, true); return; }
    const g = e.target.closest('[data-go]'); if (g) { show(VERSIONS.findIndex((v) => v.id === g.dataset.go), true); return; }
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
  if (!v.trailer) return `<p class="vs-none">${t(UI.none)}</p>${pageHTML(v)}`;
  const tr = v.trailer;
  return `<div class="vs-video" data-yt="${esc(tr.id)}">
      <div class="vs-notice"><p>${t(UI.notice)}</p>
      <p class="vs-acts"><a href="https://policies.google.com/privacy" target="_blank" rel="noopener">${t(UI.privacy)}${NB}↗</a><button type="button" class="vs-play">${UI.play}</button></p></div>
    </div>
    <p class="vs-chan">${t(`${UI.official} · ${tr.channel}`)}${tr.note ? `<br>${t(tr.note)}` : ''}</p>${pageHTML(v)}`;
}
// A link to the house's own page of photos and videos, where it has one.
const pageHTML = (v) => (v.page ? `<p class="vs-chan"><a href="${esc(v.page.u)}" target="_blank" rel="noopener">${t(v.page.t)}${NB}↗</a></p>` : '');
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

// A prism: one lens across every version (js/prisms.js).
const srcHTML = (list) => (list && list.length ? `<ul class="lc-src">${list.map((w) => `<li><a href="${esc(w.u)}" target="_blank" rel="noopener">${t(w.t)}${NB}↗</a></li>`).join('')}</ul>` : '');
function prism(key, focus) {
  const q = PRISMS.find((x) => x.key === key) || PRISMS[0];
  const p = root.querySelector('.vs-panel');
  let rows = '';
  if (q.light) {
    rows = LIGHT.rows.map((r) => `<li class="pr-row"><p class="pr-who"><b>${t(r.name)}</b> <span>${t(r.year)}</span></p><p class="pr-where">${t(r.who)}</p><p>${t(r.lines.map((l) => l.t).slice(0, 2).join(' '))}</p>${srcHTML([...new Map(r.lines.flatMap((l) => l.s || []).map((w) => [w.u, w])).values()])}</li>`).join('');
  } else {
    const list = q.rows || VERSIONS.filter((v) => v[q.field]).map((v) => ({ id: v.id, t: brief(v[q.field]), s: v.sources }));
    rows = list.map((r) => { const v = VERSIONS.find((x) => x.id === r.id); if (!v) return '';
      return `<li class="pr-row"><p class="pr-who"><button type="button" data-go="${v.id}"><b>${t(v.name)}</b> <span>${t(v.year)}</span>${NB}→</button></p>${r.where ? `<p class="pr-where">${t(r.where)}</p>` : ''}<p>${t(r.t)}</p>${q.rows ? srcHTML(r.s) : ''}</li>`; }).join('');
  }
  p.innerHTML = `<p class="vs-k">${t(UI.prism)}</p><h2 id="vs-h" tabindex="-1">${t(q.name)}</h2>
    <p class="pr-lede">${t(q.lede)}</p>${q.lede_s ? srcHTML(q.lede_s) : ''}<p class="pr-note">${t(UI.prismNote)}</p>
    <ol class="pr-rows${q.key === 'where' ? ' pr-map' : ''}">${rows}</ol>`;
  p.classList.remove('lc-enter'); void p.offsetWidth; p.classList.add('lc-enter');
  root.querySelectorAll('.vs-toc button').forEach((b) => { if (b.dataset.prism === q.key) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  root.querySelector('.vs-pos').textContent = '';
  root.scrollTop = 0; p.scrollTop = 0;
  if (focus) root.querySelector('#vs-h').focus({ preventScroll: true });
}
export function openPrism(key, from) { lastFocus = from || document.activeElement; if (!root) build(); root.hidden = false; prism(key, true); }

// The version in its own time (js/contexts.js): headed parts under the four paragraphs, where research exists.
function ctxHTML(id) {
  const c = CONTEXTS[id];
  return c ? `<div class="vs-ctx"><h3>${UI.ctx}</h3>${c.parts.map((q) => `<section><h4>${t(q.h)}</h4>${q.p.map((x) => `<p>${linkCites(t(x), c.sources)}</p>`).join('')}</section>`).join('')}</div>` : '';
}
function show(i, focus) {
  idx = (i + VERSIONS.length) % VERSIONS.length;
  const v = VERSIONS[idx], H = UI.heads;
  root.querySelector('.vs-next').textContent = idx === VERSIONS.length - 1 ? 'Start over' : UI.next;   // the last card leads back to the first
  const p = root.querySelector('.vs-panel');
  p.innerHTML = `<p class="vs-k">${t(`${v.place} · ${v.year}`)}</p>${v.status ? `<p class="vs-k">${t(v.status)}</p>` : ''}<h2 id="vs-h" tabindex="-1">${t(v.name)}</h2>
    ${figHTML(v.id)}
    <div class="vs-grid">
      <section><h3>${H[0]}</h3><p>${t(v.maker)}</p></section>
      <section><h3>${H[1]}</h3><p>${t(v.why)}</p></section>
      <section><h3>${H[2]}</h3><p>${t(v.symbols)}</p></section>
      <section><h3>${H[3]}</h3><p>${t(v.design)}</p></section>
    </div>
    ${ctxHTML(v.id)}
    ${v.trailer || v.page ? `<div class="vs-media"><h3>${UI.trailer}</h3>${videoHTML(v)}</div>` : ''}
    <div class="vs-foot"><h3>${H[4]}</h3><ul class="lc-src">${[...v.sources, ...((CONTEXTS[v.id] && CONTEXTS[v.id].sources) || [])].filter((w, k, a) => a.findIndex((x) => x.u === w.u) === k).map((w) => `<li><a href="${esc(w.u)}" target="_blank" rel="noopener">${t(w.t)}${NB}↗</a></li>`).join('')}</ul>
    ${v.lifar ? `<button type="button" class="vs-claims">${t(UI.claims)}${NB}→</button>` : ''}</div>`;
  p.classList.remove('lc-enter'); void p.offsetWidth; p.classList.add('lc-enter');
  root.querySelectorAll('.vs-toc button[data-i]').forEach((b, k) => { if (k === idx) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  root.querySelectorAll('.vs-toc button[data-prism]').forEach((b) => b.removeAttribute('aria-current'));
  root.querySelector('.vs-pos').textContent = `${idx + 1} / ${VERSIONS.length}`;
  root.scrollTop = 0;
  if (focus) root.querySelector('#vs-h').focus({ preventScroll: true });
  if (pushed) { history.replaceState(history.state, '', `#v-${v.id}`); told(); }   // the address names the version on screen
}
// pushState and replaceState fire no event of their own; the site frame (js/nav-frame.js) listens for this one.
const told = () => dispatchEvent(new Event('wv-address'));
let pushed = false;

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
  // Each version has its own address (#v-coralli), and its own step in the history, so a link opens that version.
  const want = `#v-${VERSIONS[i < 0 ? 0 : i].id}`;
  if (location.hash !== want) { history.pushState(history.state, '', want); told(); }
  pushed = true;
  show(i < 0 ? 0 : i, true);
}
// Back from a version: the history step is gone, so the window closes without moving history again.
addEventListener('popstate', () => { if (root && !root.hidden && pushed && !/^#v-/.test(location.hash)) { pushed = false; shut(); } });
// Closing removes any player, so the video stops and nothing keeps talking to YouTube.
function close() {
  if (/^#v-/.test(location.hash)) { history.replaceState(history.state, '', location.pathname + location.search); told(); }
  pushed = false;
  shut();
}
function shut() {
  root.hidden = true;
  root.querySelector('.vs-panel').replaceChildren();
  if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
}

// The list in the Foyer room panel: one button per production.
export function initFoyer(list, openClaims) {
  onClaims = openClaims;
  list.innerHTML = PRISMS.map((q) => `<li class="vs-fp"><button type="button" data-prism="${q.key}"><b>${t(q.name)}</b> <span>${t(UI.prism)}</span></button></li>`).join('')
    + VERSIONS.map((v) => `<li><button type="button" data-ver="${v.id}"><b>${t(v.name)}</b> <span>${t(v.year)}</span></button></li>`).join('');
  list.addEventListener('click', (e) => { const q = e.target.closest('[data-prism]'); if (q) { openPrism(q.dataset.prism, q); return; } const b = e.target.closest('[data-ver]'); if (b) openVersion(b.dataset.ver, b); });
}

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
