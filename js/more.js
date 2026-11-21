// Pass 25: more about the ballet. Three data sets and one small panel.
//   SCENE_MORE  one "More about this scene" note for each of the 11 plot scenes of the acts (opened from the scene bar).
//   GISELLES    the great Giselles through time (a sequence in the Foyer de la danse).
//   BEHIND      "Behind the story" (a reading sequence in the Archive): Romanticism, ballet blanc, sources, related ballets.
// Every visible sentence is a DRAFT for the author's approval. Facts and sources: research/13-content.md and sources.html.
const W = (t, u) => ({ t, u });
const SRC = {
  wiki: W('Wikipedia, Giselle', 'https://en.wikipedia.org/wiki/Giselle'),
  mac: W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'),
  pnb: W('Pacific Northwest Ballet, The Story of Giselle', 'https://www.pnb.org/?p=137'),
  rbo: W('Royal Ballet and Opera, Ballet essentials: Giselle', 'https://www.rbo.org.uk/ballet-essentials-giselle'),
  qb: W('Queensland Ballet, The music of Giselle', 'https://www.queenslandballet.com.au/news/the-music-of-giselle'),
  rhine: W('Wikipedia, Rhine crisis', 'https://en.wikipedia.org/wiki/Rhine_crisis'),
  heine: W('Wikipedia, Heinrich Heine', 'https://en.wikipedia.org/wiki/Heinrich_Heine'),
  rom: W('Wikipedia, Romanticism', 'https://en.wikipedia.org/wiki/Romanticism'),
  rballet: W('Wikipedia, Romantic ballet', 'https://en.wikipedia.org/wiki/Romantic_ballet'),
  sylphides: W('Wikipedia, Les Sylphides', 'https://en.wikipedia.org/wiki/Les_Sylphides'),
  bayadere: W('Wikipedia, La Bayadère', 'https://en.wikipedia.org/wiki/La_Bayad%C3%A8re'),
  swan: W('Wikipedia, Swan Lake', 'https://en.wikipedia.org/wiki/Swan_Lake'),
  sylphide: W('Wikipedia, La Sylphide', 'https://en.wikipedia.org/wiki/La_Sylphide'),
  skeaping: W('Royal Academy of Dance, Mary Skeaping and her research into recreating Giselle', 'https://www.ballet.org.uk/blog/mary-skeapings-research-into-recreating-giselle/'),
  smith: W('Marian Smith, Ballet and Opera in the Age of Giselle, Princeton University Press, 2000', 'https://www.jstor.org/stable/j.ctt13x0rcw'),
  nyt: W('Alastair Macaulay, They’ve Come Undone: Giselle, Lucia and Romantic Madness (copy)', 'https://www.newssniffer.co.uk/articles/1600158/versions/5774601'),
  harriet: W('Shakespeare in Performance, Harriet Smithson as Ophelia (Berkeley)', 'https://shakespeare.berkeley.edu/people/harriet-smithson'),
  spess: W('Wikipedia, Olga Spessivtseva', 'https://en.wikipedia.org/wiki/Olga_Spessivtseva'),
  eifman: W('Eifman Ballet, Red Giselle (official)', 'https://eifmanballet.com/performances/5'),
  ulanova: W('Wikipedia, Galina Ulanova', 'https://en.wikipedia.org/wiki/Galina_Ulanova'),
  markova: W('Wikipedia, Alicia Markova', 'https://en.wikipedia.org/wiki/Alicia_Markova'),
  fracci: W('Wikipedia, Carla Fracci', 'https://en.wikipedia.org/wiki/Carla_Fracci'),
  smirnova: W('Wikipedia, Olga Smirnova (ballet)', 'https://en.wikipedia.org/wiki/Olga_Smirnova_(ballet)'),
  smirnovaDnb: W('Dutch National Opera & Ballet, Giselle in cinemas worldwide', 'https://operaballet.nl/en/news/giselle-be-released-cinemas-worldwide'),
  smirnovaBt: W('Bachtrack, ABT Giselle with Smirnova, Metropolitan Opera House, June 2025', 'https://bachtrack.com/review-abt-giselle-smirnova-camargo-misseldine-metropolitan-opera-house-new-york-june-2025'),
  petipa: W('Petipa Society, Giselle', 'https://petipasociety.com/giselle'),
  khanEnb: W('English National Ballet, Akram Khan’s Giselle: the story so far', 'https://www.ballet.org.uk/blog/akram-khans-giselle-story-so-far/'),
  khanSpec: W('The Spectator, Yes, he Khan', 'https://www.spectator.co.uk/article/yes-he-khan'),
  webster: W('Wikipedia, Clara Vestris Webster', 'https://en.wikipedia.org/wiki/Clara_Vestris_Webster'),
  pointe: W('Wikipedia, Pointe technique', 'https://en.wikipedia.org/wiki/Pointe_technique'),
};
export { SRC };

export const UI = { more: 'More about this scene', close: 'Close', giselles: 'The Giselles', behind: 'Behind the story', sources: 'Sources', prev: 'Previous', next: 'Next',
  foyerHead: 'Foyer de la danse · The Giselles', archiveHead: 'Archive · Behind the story', credit: 'Picture' };

export const LINES = [
  'A vine-growers’ village on the Rhine at harvest time. Tap the glowing light for a print of the first Giselle.',
  'Giselle’s cottage on the left. On the right, the hut where Count Albrecht hides as the peasant Loys.',
  'Giselle plucks a daisy to ask if Loys loves her. The petals say yes, then no.',
  'Her mother Berthe warns of the Wilis, brides who died before their wedding. Tap the light for a print.',
  'Hunting horns: the Duke and his daughter Bathilde, Albrecht’s fiancée, ride in from the castle. Tap the light for a print.',
  'Giselle is crowned queen of the harvest. Hilarion shows everyone Albrecht’s sword: Loys is a count.',
  'Giselle loses her mind, dances with the sword and dies. Tap the light for an 1842 lithograph.',
  'Night in the forest. Hilarion mourns at Giselle’s grave under the birches. Tap the light for a print.',
  'Myrtha, Queen of the Wilis, calls the dead brides up from the ground. They dance any man they find to death.',
  'Albrecht brings lilies to the grave. Giselle rises as a Wili and comes to him.',
  'Giselle dances for Albrecht until dawn. The Wilis fade, and she returns to her grave. Tap the light for a print.',
]

// ---------- Scene notes, one per plot scene (index = scene index 0..10) ----------
export const SCENE_MORE = [
  { p: [
    'The libretto sets Act I in the Rhineland during the grape harvest and names no village. Théophile Gautier, the poet and critic who wrote the scenario, put the story in “some mysterious corner of Germany”, and Albrecht is a Duke of Silesia, so the ballet never points to a real town.',
    'In 1841 the Rhine was a loaded word in Paris. The Rhineland was the Rhine Province of Prussia, settled at the Congress of Vienna in 1815. In 1840 the French prime minister Adolphe Thiers demanded the Rhine as France’s eastern border, and the crisis ended without war when Thiers resigned on 29 October 1840.',
    'Giselle opened on 28 June 1841 at the Salle Le Peletier, the Paris Opéra’s hall, after the third act of Rossini’s opera Mosè in Egitto had been sung. Carlotta Grisi danced Giselle and Lucien Petipa danced Albrecht, to choreography credited to Jean Coralli and Jules Perrot.',
  ], s: ['wiki', 'rhine'] },
  { p: [
    'In the libretto Albrecht is a duke of Silesia, and many productions make him a count. In the hut he lives as the peasant Loys, with his sword hidden inside.',
    'Hilarion, the gamekeeper who loves Giselle, distrusts Loys from the start. The warnings about Loys in Act I come from Hilarion.',
  ], s: ['wiki'] },
  { p: [
    'The petals Giselle plucks have their own music: Adolphe Adam gave the flower test a motif that returns in the mad scene and again in Act II, so the audience hears the question again when it matters most.',
    'Giselle’s love of dancing has a literary source. Marian Smith, a music historian who wrote the standard study of ballet and opera in Giselle’s age, says a character in a poem by Victor Hugo inspired it. The poem is “Fantômes” in Hugo’s collection Les Orientales (1829), about a 15-year-old Spanish girl who dies of a chill after dancing at a ball. Gautier used it for Act I.',
  ], s: ['qb', 'wiki', 'mac'] },
  { p: [
    'Berthe, Giselle’s mother, is protective because Giselle has a weak heart. Berthe wants her daughter to marry Hilarion and disapproves of the dancing, which strains the heart. Her tale of the Wilis, brides who died before their wedding and rise at night to dance men to death, is the first time the audience hears of the creatures who return in Act II.',
    'The Wilis come from Heinrich Heine, the German poet who left Germany for Paris in 1831. In De l’Allemagne, a book Heine began writing in French in 1833, a prose passage describes the Wilis as young women who die before their wedding day and dance men to death. Gautier read it and built Act II on it, and he wrote to Heine about the ballet after the premiere.',
    'Peter Wright’s staging for the Royal Ballet, first danced in 1985, restores Berthe’s long mime of the legend, so that Act I tells the audience in gesture what Act II will show.',
  ], s: ['wiki', 'heine', 'mac'] },
  { p: [
    'In the original production Bathilde and her father, the Duke of Courland, were present at Giselle’s death. Courland was a duchy on the Baltic coast, in what is now western Latvia. Productions today usually send them off before she dies.',
    'Fanny Cerrito, an Italian ballerina who danced the part in Milan in 1843, changed the Duke into Albrecht’s father.',
  ], s: ['wiki', 'mac'] },
  { p: [
    'Hilarion fetches Albrecht’s sword and shows it to everyone as proof of his rank. The sword turns Loys, the peasant who danced with Giselle, into a nobleman who is already promised to Bathilde.',
    'The same sword takes part in the mad scene in some productions, where Giselle picks it up. The next scene tells that story.',
  ], s: ['wiki', 'mac'] },
  { p: [
    'In the version most companies dance, Giselle dies because her heart gives out. The ballet establishes early that her heart is weak, and Berthe tries to keep her from dancing for that reason. After Hilarion exposes Albrecht, Giselle loses her mind, dances wildly and dies in Albrecht’s arms.',
    'Another account has Giselle snatch up Albrecht’s sword and stab herself. Doug Fullington, a dance historian who reads old dance notation, says that Gautier’s writings helped spread this idea and that it was not part of the ballet’s conception. Marian Smith says that Gautier himself told different versions of her death.',
    'Critics compare the mad scene with Hamlet because of Ophelia. An English company brought Hamlet to Paris in 1827, and Harriet Smithson, the company’s Irish Ophelia, made a powerful impression there; the composer Hector Berlioz fell in love with her and wrote his Symphonie fantastique for her. The critic Alastair Macaulay traces the Romantic mad scene back to that Ophelia: Giselle, like Ophelia, is a young woman betrayed in love who loses her mind.',
    'Macaulay adds that Giselle’s scene is mostly silent acting, and that the few dance steps Giselle tries stay low and earthbound. The Royal Academy of Dance records Mary Skeaping’s finding that today’s mad scene rests on the dramatic reading that Fanny Elssler, the great Viennese ballerina, gave it. In Mats Ek’s 1982 version there is no mad scene at all, because Giselle is an outsider who is already mad.',
  ], s: ['wiki', 'mac', 'nyt', 'harriet', 'skeaping', 'smith'] },
  { p: [
    'Act II names no place. Hilarion keeps a vigil at Giselle’s grave, deep in the forest and in unconsecrated ground. It is midnight, the hour when the Wilis appear, and he flees in terror.',
    'Gautier’s first idea for the ballet was a ballroom story, which he found unsatisfying. Heine’s page about the Wilis gave him a forest instead.',
  ], s: ['pnb', 'rbo', 'wiki'] },
  { p: [
    'Myrtha is the queen of the Wilis. Adèle Dumilâtre danced her at the premiere. Myrtha calls the dead brides up from the ground, and her word decides which men dance until they die.',
    'Two other Wilis have names and rank: Moyna and Zulma, also spelled Zulme. They stand beside Myrtha as her lieutenants and present themselves to her before the Wilis begin to waltz.',
    'In St Petersburg in 1901 Anna Pavlova danced Zulme and Lubov Egorova danced Moyna. In Vladimir Vasiliev’s 1997 production at the Bolshoi, Moyna and Zulma throw Hilarion into the lake.',
  ], s: ['pnb', 'rbo', 'mac'] },
  { p: [
    'Albrecht brings flowers to the grave and Giselle rises. Myrtha orders him to dance, and the power of Giselle’s love for Albrecht keeps him alive through the night and frees her own spirit from becoming a Wili.',
    'Serge Lifar’s account of his own 1941 staging, in his 1942 book, has Albrecht enter slowly with lilies and a long dark cloak.',
  ], s: ['pnb', 'wiki'] },
  { p: [
    'At sunrise the Wilis lose their power and Giselle returns to her grave, having forgiven Albrecht. In the 1841 production Bathilde and the courtiers then came in, and Albrecht collapsed into their arms. Most productions cut them, and Albrecht leaves the stage alone. In 1841 Giselle sank into the earth on a bed of flowers, where today a trapdoor is sometimes used.',
    'Other endings exist. In Fanny Cerrito’s Milan staging of 1843, Giselle blesses Albrecht’s marriage to Bathilde before the curtain falls. In Fanny Elssler’s Milan staging of 1844, Albrecht dies and is seen reunited with Giselle. The Stepanov notation of 1899 has Albrecht collapse and be found dead at dawn. Beryl Grey’s production in Tbilisi in 1957 has Giselle bless the marriage to Bathilde.',
    'According to Ivor Guest, the historian of the Romantic ballet, the Bathilde ending was cut by the 1850 Moscow run. The Royal Ballet briefly reinstated it in 1960.',
  ], s: ['wiki', 'mac'] },
];

// ---------- The Giselles: dancers through time ----------
export const GISELLES = [
  { id: 'grisi', name: 'Carlotta Grisi', sub: '1841', kicker: 'The first Giselle · Paris, 1841', p: [
    'Carlotta Grisi, an Italian dancer, danced the first Giselle on 28 June 1841. She had made her debut at the Paris Opéra only in February of that year, and the management wanted a new ballet for her quickly.',
    'Jules Perrot, who had partnered her and who made her dances, planned flights on wires for her in Act II. Grisi was afraid of the device, and the flights were dropped.',
  ], img: null, s: ['wiki', 'petipa'] },
  { id: 'elssler', name: 'Fanny Elssler', sub: '1850', kicker: 'Moscow and Milan · 1844 to 1850', p: [
    'Fanny Elssler, the Viennese ballerina whose Cachucha in Le Diable boiteux (1836) made her a star in Paris, danced Giselle in Milan in 1844 and in Moscow in 1850.',
    'A Moscow critic who saw the 1850 performances stressed that her Giselle had already renounced earthly love by the last scene. The Royal Academy of Dance records Mary Skeaping’s finding that every present-day mad scene is based on Elssler’s dramatic interpretation.',
  ], s: ['mac', 'skeaping', 'rballet'] },
  { id: 'pavlova', name: 'Anna Pavlova', sub: '1903', kicker: 'St Petersburg · 1899 to 1903', p: [
    'Anna Pavlova, the young Mariinsky ballerina who later toured the world, danced Giselle in 1903 in Marius Petipa’s revival.',
    'Four years earlier, in 1899, she had taken over the Wili Zulme in the Imperial Theatres, and she is listed as Zulme in the Stepanov notation of Act II.',
  ], img: null, s: ['petipa', 'mac'] },
  { id: 'spessivtseva', name: 'Olga Spessivtseva', sub: '1895 to 1991', kicker: 'Mariinsky, Paris Opéra · 1913 to 1939', p: [
    'Olga Spessivtseva was born in Rostov-on-Don on 18 July 1895 and trained at the Imperial Ballet Academy in St Petersburg. She joined the Mariinsky Theatre in 1913 and became a soloist in 1916. Dance writers called her the supreme classical ballerina of the century, and Giselle suited her above all.',
    'She danced with the Ballets Russes, was a star ballerina of the Paris Opéra from 1924 to 1932, and said goodbye to the stage at the Teatro Colón in Buenos Aires in 1939. In 1932 the Camargo Society staged Giselle in London with Spessivtseva and Anton Dolin, and the young Alicia Markova watched it.',
    'Spessivtseva’s illness shadowed the career. She was hospitalised in Sydney in 1934, left the stage after a breakdown in 1937, and was hospitalised again in 1943. She died on 16 September 1991 in Valley Cottage, New York, aged 96. Boris Eifman’s ballet Red Giselle (1997) tells her story.',
  ], img: null, s: ['spess', 'markova', 'eifman'] },
  { id: 'markova', name: 'Alicia Markova', sub: '1934', kicker: 'London · 1934', p: [
    'Alicia Markova, who was born in London on 1 December 1910, made her Giselle debut on New Year’s Day 1934 at the Old Vic in London. She had been inspired by the Camargo Society’s production of 1932 with Olga Spessivtseva and Anton Dolin.',
    'Giselle became one of her signature roles, and she kept refining it. She is remembered mostly for Giselle, The Dying Swan and Les Sylphides, and she died on 2 December 2004.',
  ], img: null, s: ['markova'] },
  { id: 'ulanova', name: 'Galina Ulanova', sub: '1910 to 1998', kicker: 'Leningrad and Moscow', p: [
    'Galina Ulanova, born in St Petersburg on 8 January 1910, joined the Mariinsky Theatre in 1928 and the Bolshoi in 1944, where she was prima ballerina assoluta for 16 years. Giselle is one of the roles she is known for, alongside Romeo and Juliet and Swan Lake.',
    'Soviet ballerinas were first allowed to tour abroad late. Ulanova was 46 when she went, and British papers wrote that her London appearances brought the greatest triumph of any individual dancer since Anna Pavlova. Critics and colleagues, including the composer Sergei Prokofiev and the English ballerina Margot Fonteyn, praised her as an actress as well as a dancer. She retired from the stage at 50 and coached generations of Russian dancers.',
  ], img: { f: 'giselles/1968-ulanova-schiphol-nationaal-archief.webp', alt: 'Black and white press photograph of a woman in a coat arriving at an airport.', cap: 'Galina Ulanova arriving at Schiphol · Eric Koch for Anefo · Nationaal Archief · 5 February 1968 · CC0, Wikimedia Commons' }, s: ['ulanova'] },
  { id: 'fracci', name: 'Carla Fracci', sub: '1936 to 2021', kicker: 'La Scala, London Festival Ballet', p: [
    'Carla Fracci was born in Milan on 20 August 1936 and joined the La Scala ballet after graduating from its school in 1955. In 1958 she stepped in for Violette Verdy in Cinderella, and the performance led to her promotion to principal dancer.',
    'In 1959 she danced the title role of Giselle with London Festival Ballet. Erik Bruhn, the Danish dancer who partnered her, said that she gave the world a new idea of the ballerina in the 19th-century Romantic ballets. She died in Milan on 27 May 2021, aged 84.',
  ], img: null, s: ['fracci'] },
  { id: 'smirnova', name: 'Olga Smirnova', sub: 'today', kicker: 'Bolshoi, Dutch National Ballet, ABT', p: [
    'Olga Smirnova was born in St Petersburg on 6 November 1991 and trained at the Vaganova Academy. She joined the Bolshoi Ballet in 2011 as a soloist and became its prima ballerina in 2016.',
    'In March 2022 Smirnova left Russia, saying she was against the war in Ukraine with every fibre of her soul. She was quickly hired by Dutch National Ballet in Amsterdam, where she has been a principal dancer since 2022. Dutch National Opera & Ballet announced a Giselle with Smirnova for cinemas worldwide, and American Ballet Theatre cast her in Giselle at the Metropolitan Opera House in June 2025.',
  ], img: null, s: ['smirnova', 'smirnovaDnb', 'smirnovaBt'] },
];

// ---------- Behind the story: reading sequence in the Archive ----------
export const BEHIND = [
  { id: 'romanticism', name: 'Romanticism', sub: 'the movement', kicker: 'The movement behind the ballet', p: [
    'Romanticism was an artistic and intellectual movement that began in Europe toward the end of the 18th century and peaked between about 1800 and 1850. It reacted against the Enlightenment’s faith in reason and against the social effects of the Industrial Revolution.',
    'Romantic artists valued emotion, imagination, nature, the supernatural and the individual. They idealised the Middle Ages, and they were drawn to the exotic and mysterious and to folk art and folk legends. The legend of the Wilis is exactly that kind of story.',
    'The movement grew in different places for different reasons. In Germany the Sturm und Drang writers and Goethe’s novel The Sorrows of Young Werther (1774) laid early groundwork, in England the Lyrical Ballads of 1798 are often named as its start, and in France Romanticism arrived relatively late in literature.',
    'Heinrich Heine, who gave the ballet its Wilis, was himself sceptical. From the mid-1820s he added irony to his poems and mocked the sentimental awe of nature, including Novalis’s blue flower.',
  ], s: ['rom', 'heine'] },
  { id: 'romantic-ballet', name: 'Romanticism in ballet', sub: '1830s to 1850', kicker: 'Romantic ballet', p: [
    'Romantic ballet was the early-to-mid 19th-century era in which Romanticism shaped dance. It centred on the Paris Opéra Ballet and Her Majesty’s Theatre in London, and it is usually dated from Marie Taglioni’s Paris debut in La Sylphide in 1832 to Jules Perrot’s Pas de Quatre in London in 1845.',
    'The plots favoured supernatural women: sylphs, Wilis, ghosts. The ballets were largely written and choreographed by men, and the female roles reflect the gender attitudes of the time. Because male dancers were scarce in Paris, women often danced male roles.',
    'The stage helped the illusion: gas lighting allowed softer and more mysterious effects, wires made dancers appear to fly, and trapdoors added surprises. The era declined between 1850 and 1880, and Arthur Saint-Léon’s Coppélia of 1870 is considered its last major work. Petipa’s revivals brought it back to life in the 1890s.',
  ], s: ['rballet'] },
  { id: 'ballet-blanc', name: 'Ballet blanc', sub: 'the white act', kicker: 'What a white ballet is', p: [
    'A ballet blanc, French for white ballet, is a scene in which a corps de ballet in white dances in a spiritual, moonlit world. The dancers wear the Romantic tutu: a full, white, multi-layered tulle skirt with a white bodice. Tulle production expanded after the bobbinet machine arrived in 1808.',
    'Giselle’s Act II is the model of the form. The Wilis in white dance in the forest at night, and the movement is about floating and weightlessness, which pointe work, introduced in these years, helped create.',
    'The form lasted. Michel Fokine’s Les Sylphides (1909) is a short ballet blanc with no plot at all, in which white-clad sylphs dance in moonlight with a poet. Its designer Léon Bakst drew the long white tutu from images of Marie Taglioni in La Sylphide.',
  ], s: ['rballet', 'sylphides'] },
  { id: 'sources', name: 'Where the story came from', sub: 'Heine, Hugo, Gautier', kicker: 'The literary sources', p: [
    'Giselle has two literary parents. Heinrich Heine described the Wilis, young women who died before their wedding and dance men to death, in a prose passage of De l’Allemagne. Victor Hugo’s poem “Fantômes”, in Les Orientales (1829), is about a 15-year-old Spanish girl who dies of a chill after dancing at a ball, and it inspired Act I.',
    'Théophile Gautier, the poet and critic, read Heine’s passage, chose the Wilis for Act II and used Hugo’s poem for Act I. His first idea was a ballroom story, which he found unsatisfying. The librettist Jules-Henri Vernoy de Saint-Georges then wrote out the story as a scenario.',
    'Other Romantic writers fed the same appetite. Walter Scott’s novels and Lord Byron’s poems inspired operas such as Donizetti’s Lucia di Lammermoor and Bellini’s I puritani (both 1835), and Victor Hugo’s travel book Le Rhin (1842) ends with a call for France to extend its borders to the Rhine.',
  ], s: ['wiki', 'heine', 'rom', 'rhine'] },
  { id: 'related', name: 'Related ballets', sub: 'La Sylphide to Swan Lake', kicker: 'Ballets that echo Giselle', p: [
    'La Sylphide opened at the Paris Opéra on 12 March 1832, with Marie Taglioni as the first great ballerina of the Romantic style. It gave the form its model: a mortal man, a spirit he cannot hold, and a white world of sylphs.',
    'Les Sylphides is Fokine’s plotless reverie to piano music by Frédéric Chopin, orchestrated by Alexander Glazunov. It grew out of a 1907 piece at the Mariinsky Theatre in St Petersburg that became the ballet Chopiniana, and it opened in Paris on 2 June 1909 with Diaghilev’s Ballets Russes.',
    'La Bayadère by Marius Petipa and Ludwig Minkus opened in St Petersburg on 4 February 1877. In its Kingdom of the Shades, the hero Solor sees the dead Nikiya among the shades of other bayadères in an opium vision. The original corps de ballet of shades numbered 32 dancers, and the 1900 revival raised it to 48.',
    'Swan Lake was first staged in Moscow in 1877, and most companies today dance the St Petersburg revival of 1895 by Petipa and Lev Ivanov. In the lakeside acts, the swan maidens are women under a sorcerer’s spell. Critics have compared them with the Wilis and sylphs, and the Prince’s betrayal of his beloved echoes Giselle.',
  ], s: ['sylphide', 'sylphides', 'bayadere', 'swan'] },
];

// ---------- A small dialog for GISELLES and BEHIND, in the look of the Versions panel ----------
const NB = ' ';
const nb = (s) => String(s).replace(/(?<=^|[\s( “])([A-Za-z’]{1,3}) /g, `$1${NB}`).replace(/ (\S+)$/, `${NB}$1`);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const t = (s) => esc(nb(s));
export const srcList = (keys) => keys.map((k) => SRC[k]).filter(Boolean);
const SETS = { giselles: { list: GISELLES, head: UI.foyerHead, label: UI.giselles }, behind: { list: BEHIND, head: UI.archiveHead, label: UI.behind } };

let root = null, set = 'giselles', idx = 0, lastFocus = null;
function build() {
  root = document.createElement('div');
  root.className = 'vs vs-story'; root.id = 'stories'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'st-h');
  root.innerHTML = `<div class="vs-sheet">
    <header class="vs-head"><span class="st-head"></span><span class="vs-pos" aria-hidden="true"></span><button type="button" class="vs-close">${UI.close}</button></header>
    <nav class="vs-toc"><ol></ol></nav>
    <article class="vs-panel"></article>
    <footer class="vs-nav"><button type="button" class="vs-prev">${UI.prev}</button><button type="button" class="vs-next">${UI.next}</button></footer>
  </div>`;
  document.body.append(root);
  root.querySelector('.vs-close').addEventListener('click', close);
  root.querySelector('.vs-prev').addEventListener('click', () => show(idx - 1, true));
  root.querySelector('.vs-next').addEventListener('click', () => show(idx + 1, true));
  root.addEventListener('click', (e) => { const b = e.target.closest('.vs-toc button'); if (b) show(+b.dataset.i, true); });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') {
      const f = [...root.querySelectorAll('button:not([disabled]), a[href]')].filter((x) => x.offsetParent);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}
function show(i, focus) {
  const L = SETS[set].list;
  idx = (i + L.length) % L.length;
  const d = L[idx], p = root.querySelector('.vs-panel');
  root.querySelector('.st-head').textContent = SETS[set].head.replace(/ /g, ' ');
  root.querySelector('.vs-toc ol').innerHTML = L.map((x, k) => `<li><button type="button" data-i="${k}"${k === idx ? ' aria-current="true"' : ''}>${t(x.name)} <span>${t(x.sub)}</span></button></li>`).join('');
  const img = d.img ? `<figure class="st-fig"><img src="archive/${esc(d.img.f)}" alt="${esc(d.img.alt)}" loading="lazy"><figcaption>${t(d.img.cap)}</figcaption></figure>` : '';
  p.innerHTML = `<p class="vs-k">${t(d.kicker)}</p><h2 id="st-h" tabindex="-1">${t(d.name)}</h2>
    <div class="st-prose">${d.p.map((x) => `<p>${t(x)}</p>`).join('')}</div>${img}
    <div class="vs-foot st-foot"><h3>${UI.sources}</h3><ul class="lc-src">${srcList(d.s).map((w) => `<li><a href="${esc(w.u)}" target="_blank" rel="noopener">${t(w.t)}${NB}↗</a></li>`).join('')}</ul></div>`;
  p.classList.remove('lc-enter'); void p.offsetWidth; p.classList.add('lc-enter');
  root.querySelector('.vs-pos').textContent = `${idx + 1} / ${L.length}`;
  root.scrollTop = 0;
  if (focus) root.querySelector('#st-h').focus({ preventScroll: true });
}
export function openStory(which, id, from) {
  set = which; lastFocus = from || document.activeElement;
  if (!root) build();
  root.hidden = false;
  show(Math.max(0, SETS[set].list.findIndex((x) => x.id === id)), true);
}
function close() { root.hidden = true; root.querySelector('.vs-panel').replaceChildren(); if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); }
export function initStories(giselleList, behindList) {
  const fill = (el, which) => {
    if (!el) return;
    const L = SETS[which].list;
    el.innerHTML = L.map((x) => `<li><button type="button" data-st="${x.id}"><b>${t(x.name)}</b> <span>${t(x.sub)}</span></button></li>`).join('');
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-st]'); if (b) openStory(which, b.dataset.st, b); });
  };
  fill(giselleList, 'giselles'); fill(behindList, 'behind');
}
