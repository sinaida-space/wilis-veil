// More about the ballet. Three data sets and one small panel.
//   SCENE_MORE  one "More about this scene" note for each of the 11 plot scenes of the acts (opened from the scene bar).
//   GISELLES    the Giselles through time (a sequence in the Foyer de la danse).
//   BEHIND      "Essays" (a reading sequence in the Archive).
// Every claim here is checked against a source that was read; full references are in sources.html.
// W(title, url, short): short is the label shown in an essay margin.
const W = (t, u, short) => (short ? { t, u, short } : { t, u });
const SRC = {
  gautier: W('Gautier, Giselle ou les Wilis, in Théâtre (1882), pp. 245 to 266', 'https://fr.wikisource.org/wiki/Giselle', 'Gautier 1882'),
  mac: W('Macaulay, Giselle: Ninety-Seven Questions, with Hundreds of Answers', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers', 'Macaulay, 97 Questions'),
  skeaping: W('English National Ballet (2024), Mary Skeaping and her research into recreating Giselle in the original Romantic style', 'https://www.ballet.org.uk/blog/mary-skeapings-research-into-recreating-giselle/'),
  heine: W('Heine, Elementargeister, in Der Salon, vol. 3 (1837)', 'https://de.wikisource.org/wiki/Elementargeister', 'Heine 1837'),
  hugo: W('Hugo, Fantômes, in Les Orientales', 'https://fr.wikisource.org/wiki/Les_Orientales/Fant%C3%B4mes', 'Hugo, Les Orientales'),
  eifman: W('Eifman Ballet, Red Giselle (official)', 'https://eifmanballet.com/performances/5'),
  rbo: W('Royal Ballet and Opera, Ballet essentials: Giselle', 'https://www.rbo.org.uk/ballet-essentials-giselle'),
  // Marian Smith. The book itself was not read: its pages are cited as Hibberd (2002) and Urista (2011) cite them.
  smith2000: W('Smith, Ballet and Opera in the Age of Giselle (Princeton University Press, 2000)', 'https://doi.org/10.1515/9781400832477'),
  hibberd: W('Hibberd, review of Smith (2000), Current Musicology 74 (2002), pp. 228 to 236', 'https://doi.org/10.7916/cm.v0i74.4918', 'Hibberd 2002'),
  clark: W('Clark, review of Smith (2000), Cambridge Opera Journal 13(2) (2001), pp. 191 to 196', 'https://doi.org/10.1017/S0954586701001914', 'Clark 2001'),
  urista: W('Urista, Giselle’s mad scene (MFA thesis, University of Oregon, 2011)', 'https://hdl.handle.net/1794/11502', 'Urista 2011'),
  pnb: W('Pacific Northwest Ballet, Giselle: notes by Marian Smith and an essay by Marian Smith and Doug Fullington', 'https://www.pnb.org/repertory/giselle/', 'Pacific Northwest Ballet'),
  takte: W('Fullington and Smith, Meticulous revision: Giselle on a firm footing at last, [t]akte 2/2024 (Bärenreiter)', 'https://www.takte-online.de/en/orchestra/detail/artikel/akribische-revision-giselle-endlich-auf-sicherem-boden/index.htm', 'Fullington and Smith 2024'),
  princeton: W('Princeton University Press, Ballet and Opera in the Age of Giselle (book page)', 'https://press.princeton.edu/books/paperback/9780691146492/ballet-and-opera-in-the-age-of-giselle', 'Princeton University Press'),
  // The claque. The books of Castel (1829), Véron (1856–1857), Gautier (1858), Ginisty (1898) and Hemmings (1993) are cited as Chabernaud (2022) cites them.
  chabernaud: W('Chabernaud, Claque (théâtre), Publictionnaire: Dictionnaire encyclopédique et critique des publics (2022), in French', 'https://publictionnaire.huma-num.fr/notice/claque-theatre/', 'Chabernaud 2022'),
  pdr: W('Pennant-Rea, The Dancing Plague of 1518, The Public Domain Review (2018)', 'https://publicdomainreview.org/essay/the-dancing-plague-of-1518/', 'Pennant-Rea 2018'),
  // Giselle outside Europe. Spanish, Portuguese and Chinese texts in our own translation.
  lanacion: W('Bertolini, Poderosa versión de cámara de una Giselle siglo XXI, La Nación (2021), in Spanish', 'https://www.lanacion.com.ar/espectaculos/danza/poderosa-version-de-camara-de-una-giselle-siglo-xxi-nid08032021/', 'Bertolini 2021'),
  uea: W('Oliveira, Considerações poéticas e autoetnográficas (BA final project, Universidade do Estado do Amazonas, 2023), in Portuguese', 'https://ri.uea.edu.br/handle/riuea/2761', 'Oliveira 2023'),
  odisseia: W('Camargo, Giselle e o Romantismo na primeira metade do século XIX, Odisseia 9 (2012), in Portuguese', 'https://periodicos.ufrn.br/odisseia/article/download/10826/7625/30842', 'Camargo 2012'),
  ntus: W('Chen Shih-Yun, Research the role of female ballet dancers under the social consciousness of the patriarchy (MA thesis, National Taiwan College of Physical Education, 2004), in Chinese', 'https://ir.ntus.edu.tw/bitstreams/38d21b8e-4733-499c-9485-7fba3aabe860/download', 'Chen 2004'),
  rappler: W('Jorge, Love, madness, mortality in ‘Giselle’, Rappler (27 September 2014)', 'https://www.rappler.com/life-and-style/arts-and-culture/70294-giselle-ballet-philippines-2014', 'Jorge 2014'),
  // Hypotheses. Sources already gathered for the versions, readings and medicine notes; Italian and Chinese texts in our own translation.
  brandt: W('Brandt, What to watch: Dance Theatre of Harlem streams its historic Creole Giselle, Pointe (2020)', 'https://pointemagazine.com/dance-theatre-of-harlem-creole-giselle/', 'Brandt 2020'),
  notizie: W('Redazione Notizie.it, Giselle di Mats Ek (2010), in Italian', 'https://www.notizie.it/giselle-di-mats-ek-1982/', 'Notizie.it 2010'),
  numeridanse: W('Numeridanse, La relecture des œuvres: Le Lac des cygnes, Giselle, in French', 'https://numeridanse.com/app/uploads/2024/12/La_relecture_des_oeuvresVLFR_0.pdf', 'Numeridanse'),
  ina: W('INA, Giselle de Mats Ek à l’Opéra de Paris, Fresques En scènes, in French', 'https://fresques.ina.fr/en-scenes/fiche-media/Scenes00704/giselle-de-mats-ek-a-l-opera-de-paris.html', 'INA'),
  wos: W('WhatsOnStage, Akram Khan: I wanted to portray Giselle as a strong leader (2018)', 'https://www.whatsonstage.com/london-theatre/news/akram-khan-giselle-strong-woman-interview-xenos_46261.html', 'WhatsOnStage 2018'),
  tatler: W('Huang, Akram Khan’s Giselle comes in May, Tatler Asia Taiwan (2025), in Chinese', 'https://www.tatlerasia.com/lifestyle/arts/art-tifa-akram-khan-interview-zh-hant-zh-hant', 'Huang 2025'),
  plaatjie: W('Plaatjie, Dada’s feminist revision of Giselle on NAF stage, Daily Dispatch (2017)', 'https://www.dispatchlive.co.za/lifestyle/entertainment/2017-04-19-dadas-feminist-revision-of-giselle-on-naf-stage/', 'Plaatjie 2017'),
  karr: W('Karr, Les Willis, in Contes et nouvelles (Hachette, 1857), in French', 'https://archive.org/details/contesetnouvell00karrgoog', 'Karr 1857'),
  seymour: W('Seymour, Puccini’s Le Willis: a fine new recording from Opera Rara, Opera Today (2019)', 'https://operatoday.com/2019/10/puccinis_le_willis_a_fine_new_recording_from_opera_rara/', 'Seymour 2019'),
  seaver: W('Seaver, Dance to the end of love, The Irish Times (2003)', 'https://www.irishtimes.com/news/dance-to-the-end-of-love-1.398037', 'Seaver 2003'),
  siddiqi: W('Siddiqi, What’s happening in Bangladesh’s garment industry?, Economics Observatory', 'https://www.economicsobservatory.com/?p=30832', 'Siddiqi'),
  hrw: W('Human Rights Watch, Bangladesh: Tragedy shows urgency of worker protections (2013)', 'https://www.hrw.org/news/2013/04/25/bangladesh-tragedy-shows-urgency-worker-protections', 'Human Rights Watch 2013'),
  ccc: W('Clean Clothes Campaign, Rana Plaza', 'https://cleanclothes.org/campaigns/past/ua/2013/cases/ranaplaza', 'Clean Clothes Campaign'),
  ilo: W('International Labour Organization, Rana Plaza anniversary event (2014)', 'https://www.ilo.org/dhaka/Informationresources/Publicinformation/Pressreleases/WCMS_241591/lang--en/index.htm', 'ILO 2014'),
  wainwright: W('Wainwright and Williams, Giselle, madness and death, Medical Humanities 30 (2004), pp. 79 to 81', 'https://doi.org/10.1136/jmh.2003.000149', 'Wainwright and Williams 2004'),
  enbkhan: W('English National Ballet, Akram Khan’s Giselle: the story (production page)', 'https://www.ballet.org.uk/production/akram-khan-giselle/', 'English National Ballet'),
  parry: W('Parry, Dance Theatre of Harlem: Creole Giselle, DanceTabs (2020)', 'https://dancetabs.com/2020/06/dance-theatre-of-harlem-creole-giselle-streamed-archive-recording-of-1987-performance/', 'Parry 2020'),
  boyle: W('Boyle, The heart of Giselle, Hektoen International (2017)', 'https://hekint.org/2017/01/27/the-heart-of-giselle/', 'Boyle 2017'),
};
export { SRC };

export const UI = { theatre: 'Through the veil: see this scene', more: 'More about this scene', close: 'Close', giselles: 'The Giselles', behind: 'Essays', sources: 'Sources', prev: 'Previous', next: 'Next',
  foyerHead: 'Foyer de la danse · The Giselles', archiveHead: 'Archive · Essays', credit: 'Picture',
  backArchive: '← Back to Archive', hypothesis: 'Hypothesis', evidence: 'Evidence', open: 'Open questions' };

export const LINES = [
  'The first scene of Gautier’s 1841 libretto. Tap the glowing light for a print of the first Giselle.',
  'Giselle lives in one cottage. Albrecht lives in another, disguised as the peasant Loys.',
  'Giselle plucks daisies to find out whether Loys loves her, and the test turns out well.',
  'Berthe, Giselle’s mother, worries about her delicate daughter. Tap the light for a print.',
  'Bathilde, Albrecht’s fiancée, arrives with her father, the Prince of Courland. Tap the light for a print.',
  'Giselle is crowned queen of the harvest, and the truth about Loys is revealed to everyone.',
  'Giselle loses her mind, seizes the sword, dances until she dies. Tap the light for an 1842 lithograph.',
  'Night in a moonlit forest beside a pond. Giselle’s grave carries a cross of white marble. Tap the light for a print.',
  'Myrtha is Queen of the Wilis, brides who died before their wedding day and must dance at midnight.',
  'Giselle rises from her grave as a Wili. Albrecht comes to the grave in grief, and she protects him.',
  'At dawn Giselle sinks back into her grave. Bathilde and her court arrive. Tap the light for a print.',
]

// ---------- Scene notes, one per plot scene (index = scene index 0..10) ----------
export const SCENE_MORE = [
  { p: [
    'Théophile Gautier’s libretto opens in a village of vine-growers, in what the text calls “une riante vallée de l’Allemagne”, among the hills of Thuringia. The Royal Ballet’s synopsis for Peter Wright’s production calls the place a Rhineland village.',
    'Gautier’s printed version names the lover Albert, Duke of Silesia, and gives the premiere as 28 June 1841 at the Académie royale de musique in Paris, with music by Adolphe Adam.',
    'Marian Smith writes in her notes for Pacific Northwest Ballet that Gautier overstated the speed of the work, and that Giselle took about two months to create. Smith adds that the Opéra’s director Léon Pillet pushed the project on to profit from Carlotta Grisi’s recent success dancing in Donizetti’s opera La Favorite.',
  ], s: ['gautier', 'rbo', 'pnb'] },
  { p: [
    'In Gautier’s libretto the lover is Albert, Duke of Silesia, who lives in the village disguised as the peasant Loys. Hilarion, the gamekeeper, is his rival for Giselle.',
    'The musicologist Marian Smith hears the first quarrel between Albert and his squire Wilfrid as a dialogue in the orchestra: two instruments answer each other while Wilfrid begs Albert to drop the disguise, until Albert sends him away (Smith, 2000, p. 178, as cited in Urista, 2011, p. 20). Smith adds in Alastair Macaulay’s Q&A that the 1842 rehearsal score has Wilfrid question Albert’s costume, and that their argument returns at the grave in Act II.',
  ], s: ['gautier', 'smith2000', 'urista', 'mac'] },
  { p: [
    'Giselle’s love of dancing has a literary source. In Victor Hugo’s poem “Fantômes”, poem XXXIII of Les Orientales, dated April 1828, a Spanish girl of fifteen loves the ball too much, catches a chill when she leaves it in the early morning, and dies.',
    'Alastair Macaulay’s Q&A reports that Gautier was inspired by Hugo’s poem, and that the music historian Marian Smith links it to Giselle’s weak heart.',
  ], s: ['hugo', 'mac'] },
  { p: [
    'In the libretto Berthe describes her daughter as “bien délicate”, a mother’s worry about a fragile heart.',
    'The Wilis come from Heinrich Heine. In his essay Elementargeister, in Der Salon (volume 3, Hamburg, 1837), Heine writes that the Willis are brides who died before their wedding, and that a man they meet on the road must dance with them until he drops dead. Heine places the belief in a part of Austria and calls it Slavic in origin. The French version that Gautier prints at the head of his libretto says the tradition is known in the Slavic lands.',
    'Gautier’s libretto opens with the same legend: the Wilis are brides who died before their wedding day, doomed to dance at midnight.',
    'Marian Smith says in Alastair Macaulay’s Q&A that the 1842 rehearsal score gives Giselle cues of disbelief during Berthe’s tale of the Wilis. For Smith these cues show Giselle’s rebellious streak.',
  ], s: ['gautier', 'heine', 'mac'] },
  { p: [
    'In the libretto Bathilde is the daughter of the Prince of Courland and the fiancée of Albert.',
    'Later stagings changed the court. On 17 January 1843 Fanny Cerrito danced a four-act version at La Scala in Milan, in which the Duke of Courland becomes a “Prince of Serbia” and the action moves to Bosnia.',
    'Marian Smith says in Alastair Macaulay’s Q&A that the 1842 rehearsal score scripts a real conversation between the two young women. Bathilde asks about Giselle’s life, Giselle answers that she works in the morning and dances in the evening, and Bathilde gives her a necklace and invites her to her own wedding.',
  ], s: ['gautier', 'mac'] },
  { p: [
    'In Gautier’s libretto the villagers declare Giselle queen of the grape harvest and crown her with flowers and vine leaves. Hilarion then exposes Loys by showing the village the sword and cloak found in his hut.',
  ], s: ['gautier'] },
  { p: [
    'In Gautier’s libretto Giselle, after learning of Albert’s betrayal, loses her reason and takes up his sword, and is about to fall on its point when her mother Berthe tears it from her. Giselle then dances until she is exhausted, and she dies.',
    'Marian Smith notes in Alastair Macaulay’s Q&A that Gautier’s open letter to Heine, printed in La Presse on 5 July 1841, has the sword’s point pierce Giselle’s heart before it is snatched away. Smith adds that the Titus and Justamant manuscripts show that Giselle did not stab herself in performance, and in her reading Giselle dies because Albert breaks her heart.',
    'English National Ballet’s article on Mary Skeaping states that Fanny Elssler’s dramatic interpretation is the basis of every present-day mad scene. Alastair Macaulay writes that in the 1840s Elssler made the scene more powerful than Carlotta Grisi did.',
    'Marian Smith hears Giselle’s voice in Adam’s score: a high, trembling figure in the violins at the start of the mad scene is her laughter (Smith, 2000, p. 183, as cited in Urista, 2011, p. 21). Dawn Urista notes that Henri Justamant’s notation of the 1860s also has Giselle laugh foolishly at this point.',
  ], s: ['gautier', 'mac', 'skeaping', 'smith2000', 'urista'] },
  { p: [
    'Act II is set in a forest beside a pond, lit by the moon. Gautier’s libretto gives Giselle’s grave a cross of white marble.',
    'A review of Fanny Elssler in the Morning Herald of 1843, quoted by Macaulay, already mentions “the pale glimmer of the moon”.',
    'Some productions say Giselle lies in unconsecrated ground because she took her life. Peter Wright, quoted in Macaulay’s Q&A, said suicide was a mortal sin that denied her a Christian burial in hallowed ground. Marian Smith calls that idea “fan fiction”, according to Macaulay.',
    'Pacific Northwest Ballet’s Giselle has no cross on the grave. Doug Fullington, quoted in Macaulay’s Q&A, says the cross was seen as “too religious”, and the grave is modelled on the one designed for Dutch National Opera & Ballet.',
    'Marian Smith says in Alastair Macaulay’s Q&A that Act II first opened with a comic scene. Gamekeepers camp and drink in the woods, Hilarion warns them, they take off their caps at Giselle’s grave, count the midnight chimes on their fingers and leap away from the will-o’-the-wisps. Smith and Doug Fullington write for Pacific Northwest Ballet that light scenes often leavened serious operas and ballets at the Paris Opéra.',
  ], s: ['gautier', 'mac', 'pnb'] },
  { p: [
    'Myrtha is the queen of the Wilis. Moyna and Zulmé are two of the Wilis in Gautier’s libretto, and Hilarion, driven by the Wilis, falls into the lake and drowns.',
    'Sources differ on Anna Pavlova’s first Zulma. Keith Money’s biography of Pavlova, cited by Alastair Macaulay, casts her with Lubov Egorova as Moyna on 5 September 1899. Doug Fullington answers that the printed programme for that night lists Lubov Petipa as Zulme, and dates Pavlova’s debut in the role to 26 September 1899. In 1901 Pavlova and Egorova danced Zulme and Moyna together.',
    'In Vladimir Vasiliev’s Bolshoi production of 1997, Moyna and Zulma hurl a still-dancing Hilarion into the lake.',
    'Marian Smith says in Alastair Macaulay’s Q&A that Myrtha’s solo follows the sections of an operatic recitative and cabaletta, though Adam never names them, because the Opéra’s audience knew both genres. Smith also places the Wilis’ first ensemble in a popular type of the 1840s, the scene for women alone, such as the bathing scene in Meyerbeer’s Les Huguenots.',
  ], s: ['gautier', 'mac'] },
  { p: [
    'In Gautier’s libretto Albert, pale and in disarray after Giselle’s death, comes with his squire Wilfrid to the cross at her grave. Giselle, now a Wili, throws him a flower and protects him when the other Wilis pursue him to the cross.',
  ], s: ['gautier', 'mac'] },
  { p: [
    'In Gautier’s libretto the Wilis fade at dawn and Giselle sinks into her grave. Bathilde and her court arrive, and Giselle indicates that Albert must love Bathilde.',
    'Other endings exist. At La Scala on 15 February 1844 Fanny Elssler danced a three-act version in which Albert dies and is seen united with Giselle. The Stepanov notation of 1899 records Albrecht collapsing fatally, with the huntsmen finding his body at dawn.',
    'In Moscow in 1850 a critic wrote that Elssler was the first dancer to have made the end of Giselle intelligible to him. Ivor Guest, as Macaulay reports him, notes that the original ending, in which Bathilde finds Albrecht, must have been cut by then. The Royal Ballet reinstated the Bathilde ending in 1960, but only for a few performances.',
  ], s: ['gautier', 'mac'] },
];

// ---------- The Giselles: dancers through time ----------
export const GISELLES = [
  { id: 'grisi', name: 'Carlotta Grisi', sub: '1840s', kicker: 'Paris and London · 1840s', p: [
    'Macaulay, after the scholar John Chapman, notes that French critics praised Grisi for seeming to dance for dance’s sake, while Elssler was the great actress of the day.',
    'At the Opéra, Macaulay notes, Grisi danced the title role through the 1840s. In London, at Her Majesty’s Theatre, Fanny Elssler first danced it on 30 March 1843, coached by Jules Perrot (after Ivor Guest).',
  ], img: { f: '1844-grisi-la-giselle-nypl.webp', alt: 'Print of Carlotta Grisi as Giselle, seated, with a wreath of leaves and berries.', cap: 'Carlotta Grisi as Giselle, print by A. E. Chalon and J. H. Robinson, 1844–45 (questionable). New York Public Library. Public domain by age. NYPL Digital Collections.' }, s: ['mac'] },
  { id: 'elssler', name: 'Fanny Elssler', sub: '1843 to 1850', kicker: 'London, Milan and Moscow', p: [
    'Fanny Elssler danced Giselle in London in 1843, in Milan on 15 February 1844 in a three-act version, and at the Bolshoi in Moscow in 1850.',
    'A Moscow critic wrote in 1850 that Elssler was the first dancer to have made the end of Giselle intelligible to him. English National Ballet’s article on Mary Skeaping states that Elssler’s dramatic interpretation is the basis of every present-day mad scene.',
  ], s: ['mac', 'skeaping'] },
  { id: 'pavlova', name: 'Anna Pavlova', sub: '1899 to 1903', kicker: 'St Petersburg', p: [
    'Anna Pavlova first danced Zulme, one of the two soloist Wilis, in 1899. Doug Fullington dates her debut in the role to 26 September 1899, when she took over from Lubov Petipa, while Keith Money’s biography, cited by Macaulay, places it earlier that month. In 1901 she danced Zulme again, with Lubov Egorova as Moyna.',
    'Doug Fullington notes in Macaulay’s Q&A that the Stepanov notation names Pavlova as Giselle in Act I and as Zulme in Act II. Pavlova first danced Giselle on 30 April 1903 (Old Style; 13 May in the new calendar).',
  ], img: null, s: ['mac'] },
  { id: 'spessivtseva', name: 'Olga Spessivtseva', sub: 'Red Giselle', kicker: 'A Giselle on film and on stage', p: [
    'In London in 1932 Spessivtseva danced Giselle with Anton Dolin in Nicholas Sergueyev’s staging for the Camargo Society; Macaulay notes that a silent film survives of parts of her Act I.',
    'Maina Gielgud says in Macaulay’s Q&A that the mime Anton Dolin used in Act II, which she believes he learned from Spessivtseva, runs “Do you remember, when we plucked the marguerite, and danced”.',
    'Boris Eifman’s ballet Red Giselle, premiered on 28 January 1997, follows Spessivtseva’s life, according to the company’s page: a dancer who lived through the revolution, emigrated from Russia and ended up in a sanatorium.',
  ], img: { f: '1917-spessivtseva-bain-loc.webp', alt: 'Portrait photograph of the ballerina Olga Spessivtseva, 1917.', cap: 'Olga Spessivtseva, 1917. Bain, Library of Congress, via Wikimedia Commons. Public domain by age.' }, s: ['mac', 'eifman'] },
  { id: 'markova', name: 'Alicia Markova', sub: '1934 to 1959', kicker: 'London', p: [
    'Alicia Markova danced Giselle until 1959. Macaulay calls her interpretation legendary and influential, and notes that films of it survive from 1940 into the 1950s.',
  ], img: { f: '1948-markova-van-vechten-loc.webp', alt: 'Portrait photograph of the ballerina Alicia Markova by Carl Van Vechten, 1948.', cap: 'Alicia Markova, photograph by Carl Van Vechten, 1948. Library of Congress (LCCN2004663270), via Wikimedia Commons. Public domain.' }, s: ['mac'] },
  { id: 'fracci', name: 'Carla Fracci', sub: '1969', kicker: 'American Ballet Theatre on film', p: [
    'A 1969 film of American Ballet Theatre’s Giselle shows Erik Bruhn and Carla Fracci. Alastair Macaulay finds it at least fairly clear there that Albrecht makes a choice between the cross and Giselle.',
  ], img: null, s: ['mac'] },
]

// ---------- Essays: reading sequence in the Archive ----------
export const BEHIND = [
  { id: 'sources', name: 'Where the story came from', sub: 'Heine, Hugo, Gautier', kicker: 'The literary sources',
    lede: 'Giselle has two literary parents: an essay by Heinrich Heine and, according to Macaulay, a poem by Victor Hugo.',
    p: [
      { k: 'Heinrich Heine described the Willis in his essay Elementargeister.', d: 'The essay appeared in Der Salon, volume 3, published in Hamburg in 1837.', m: 'Hamburg, 1837', s: 'heine' },
      { k: 'In Heine’s essay the Willis are brides who died before their wedding.', d: 'Heine’s Willis dance a man to death.', m: 'Heine', s: 'heine' },
      { k: 'Victor Hugo’s poem “Fantômes” mourns a fifteen-year-old Spanish girl who loved to dance.', d: 'The poem is number XXXIII of Les Orientales and is dated April 1828. In it the girl dies after a ball.', m: 'April 1828', s: 'hugo' },
      { k: 'Gautier drew inspiration from Hugo’s poem, according to Macaulay.', d: 'The link between “Fantômes” and Gautier rests on Macaulay’s account.', m: 'Macaulay', s: 'mac' },
      { k: 'Théophile Gautier’s Giselle ou les Wilis appears in his Théâtre, published by Charpentier in 1882.', d: 'There it is credited as written in collaboration with Saint-Georges and Coralli.', m: 'Charpentier, 1882', s: 'gautier' },
    ], s: ['heine', 'hugo', 'gautier', 'mac'] },
  { id: 'smith', name: 'Marian Smith', sub: 'A musicologist on Giselle’s Paris', kicker: 'Musicology · Smith, 2000',
    lede: 'In Hibberd’s review, Smith argues that opera and ballet were still partners at the Paris Opéra in Giselle’s time.',
    p: [
      { k: 'Marian Smith is a musicologist who studies ballet and opera at the Paris Opéra side by side.', d: 'Princeton University Press, which published her book Ballet and Opera in the Age of Giselle in 2000, describes her as Associate Professor of Music at the University of Oregon. The press lists the book as winner of the 2001 de la Torre Bueno Prize, given by the Dance Perspectives Foundation for the most distinguished book in dance scholarship.', m: 'Princeton, 2000', s: 'princeton' },
      { k: 'Pacific Northwest Ballet credits Doug Fullington and Marian Smith as historical advisers of its Giselle.', d: 'The company dates the production, Peter Boal’s, to 3 June 2011. Fullington and Smith later edited Adam’s score for Bärenreiter, and they write that no authentic edition of the score had been produced before it (Fullington and Smith, 2024).', m: '2011 and 2024', s: 'pnb' },
      { k: 'Hibberd gives Smith’s central argument: in the 1830s and 1840s the long partnership of opera and ballet at the Opéra had not yet ended.', d: 'In Smith’s account, audiences followed the conventions of both (Smith, 2000, pp. xiii–xiv, as cited in Hibberd, 2002, p. 228). Her second chapter sets out the family resemblance of the two genres (Smith, 2000, chapter 2, as cited in Hibberd, 2002, p. 230), and her fifth studies three works in which singers and dancers shared one drama: Auber’s La Muette de Portici (1828), Auber’s Le Dieu et la bayadère (1830) and Halévy’s La Tentation (1832) (Smith, 2000, chapter 5, pp. 124–166, as cited in Hibberd, 2002, pp. 232–233).', m: '1830s and 1840s', s: 'hibberd' },
      { k: 'Smith argues that a ballet-pantomime told its story largely through the orchestra.', d: 'In her account its mime music could set a mood, sketch a character, imitate noises, quote national tunes and bring back recurring motifs (Smith, 2000, chapter 1, as cited in Hibberd, 2002, p. 229). Smith describes the air parlant, a “speaking tune”: a few bars of a song or opera air that the audience knew, whose unsung words explained the action on stage (Smith, 2000, chapter 1, as cited in Hibberd, 2002, p. 229).', m: 'Air parlant', s: 'hibberd' },
      { k: 'Smith argues that the first Giselle behaved much more like an opera than most productions today suggest.', d: 'She makes the case in her last chapter (Smith, 2000, p. 167, as cited in Hibberd, 2002, p. 234). In Hibberd’s summary of Smith, later stagings cut mime and action scenes, let the speaking tunes slip by unnoticed and put the dancer’s virtuosity above the plot (Hibberd, 2002, p. 234).', m: 'The first Giselle', s: 'hibberd' },
      { k: 'Maribeth Clark’s review lists Smith’s evidence: rehearsal and performance scores, libretti, production books, costume lists and sketches.', d: 'Clark calls the chapter on ballet-pantomime and silent language the book’s most intriguing (Clark, 2001, p. 191). Smith’s book prints the 1841 libretto of Gautier and Saint-Georges on pages 227 to 238, which Dawn Urista uses for the synopsis in her 2011 thesis (Urista, 2011, pp. 12–13).', m: 'Clark, 2001', s: 'clark' },
    ], s: ['princeton', 'pnb', 'takte', 'smith2000', 'hibberd', 'clark', 'urista'] },
  { id: 'claque', name: 'The claque', sub: 'Paid applause at the Opéra', kicker: 'The auditorium · Paris, 1830s to 1850s',
    lede: 'Clarisse Chabernaud traces how paid applause was organised in the Paris theatres from about 1830.',
    p: [
      { k: 'Around 1830, according to Chabernaud, every Paris theatre had a chef de claque, the leader of its paid applause.', d: 'Her entry appears in the Publictionnaire, a French dictionary of audiences. In the subsidised theatres, she writes, quoting Paul Ginisty (1898), he was a salaried employee, paid by the year and at the disposal of the management.', m: 'Around 1830', s: 'chabernaud' },
      { k: 'At the Opéra, in Chabernaud’s account, the claque was run by Auguste Levasseur.', d: 'Louis Véron, director of the Opéra from 1831 to 1835, describes him in his memoirs as acting “like a general”. On first nights, Véron writes, Auguste had ten lieutenants, each in charge of a group, and his “army” entered before the public.', m: 'Opéra, 1831 to 1835', s: 'chabernaud' },
      { k: 'Véron writes that he and Auguste went through each new work scene by scene the night before its premiere.', d: 'Véron also required Auguste to attend every dress rehearsal of a new work, by his own account. According to Véron, several established dancers paid Auguste a pension, and a debut brought him gratuities from the dancer’s family or protectors.', m: 'Véron’s memoirs', s: 'chabernaud' },
      { k: 'In Louis Castel’s memoirs of a claqueur (1829), the “dames-claques” were women in the audience whose task was to cry and sigh at moving passages.', d: 'Castel calls the task “faire le mouchoir”.', m: 'Castel, 1829', s: 'chabernaud' },
      { k: 'In 1858 Théophile Gautier, co-author of the libretto of Giselle, defended the claque.', d: 'Gautier wrote that the claqueur made performances lively and gave heart to the trembling young lead and the debutante.', m: '1858', s: 'chabernaud' },
      { k: 'In 1853, Chabernaud writes, Auguste Romieu of the Ministry of the Interior abolished the claque in the subsidised theatres of Paris, and the ban did not last a week.', d: 'The historian F. W. J. Hemmings, as she cites him, gives the reason: when Napoléon III came to the Comédie-Française, nobody applauded. For the end of the claque late in the century, Hemmings points to the new habit of darkening the auditorium during the play, made easier by electric light, since claqueurs had to keep an eye on their leader.', m: '1853', s: 'chabernaud' },
    ], s: ['chabernaud'] },
  { id: 'dance-mania', name: 'Dancing to death', sub: 'The dancing plagues and the Wilis', kicker: 'The Rhineland and Strasbourg, 1518',
    lede: 'Alastair Macaulay suggests that Giselle’s love of dancing may echo the dance plagues of the late medieval Rhineland.',
    p: [
      { k: 'The Wilis rise after the midnight hour to dance men to death, Alastair Macaulay writes.', d: 'In his account Saint-Georges added to Act I the idea that Giselle in life was already mad about dancing.', m: 'Act I', s: 'mac' },
      { k: 'Macaulay suggests that Saint-Georges did not conjure the idea from thin air.', d: 'He points to the fatal dance mania of the Rhineland in the late Middle Ages. Macaulay offers the link as a suggestion and cites no document that ties it to the libretto.', m: 'Late Middle Ages', s: 'mac' },
      { k: 'Macaulay names John Waller’s The Dancing Plague (2009) and Lincoln Kirstein’s Dance, a Short History (1934).', d: 'Waller’s book was printed in the United Kingdom as A Time to Dance, a Time to Die. Kirstein’s examples, Macaulay notes, go back at least to 1013, and Kirstein treats such outbreaks as part of the medieval Dance of Death.', m: '2009 and 1934', s: 'mac' },
      { k: 'In Strasbourg, Ned Pennant-Rea writes, the outbreak began with one woman, Frau Troffea.', d: 'In his account Paracelsus and several chronicles agree that she started dancing in the street on 14 July 1518 with no music. Pennant-Rea cites the Imlin family chronicle, which records four hundred citizens caught up within a month.', m: '14 July 1518', s: 'pdr' },
      { k: 'The council set up platforms and paid musicians, and in Pennant-Rea’s account more people were drawn in.', d: 'The council acted on the physicians’ advice that the dancers must dance themselves free of it. The platforms stood in the horse and grain markets of Strasbourg.', m: 'Strasbourg, 1518', s: 'pdr' },
      { k: 'An astrological chronicle published in 1636, which Pennant-Rea quotes, reports that dancers died.', d: 'John Waller rejects the theory of ergot poisoning, Pennant-Rea reports, because ergot restricts blood flow to the limbs and a poisoned body could not have danced for days.', m: '1636', s: 'pdr' },
    ], s: ['mac', 'pdr'] },
  { id: 'world', name: 'Giselle around the world', sub: 'Argentina, Brazil, Taiwan, the Philippines', kicker: 'Readings outside Europe',
    lede: 'Reviews and theses from Argentina, Brazil, Taiwan and the Philippines read Giselle through gender, class and local stories.',
    p: [
      { k: 'Constanza Bertolini of La Nación asked what Giselle has to say hours before Women’s Day, in an Argentina that mourns femicides almost daily.', d: 'She was reviewing Jorge Amarante’s Giselle in Buenos Aires in March 2021. Bertolini notes that his version leaves out the nobility, though not the class difference, adds a hyper-religious mother and a pregnant Bathilde, and keeps Adam’s score.', m: 'Buenos Aires, 2021', s: 'lanacion' },
      { k: 'In Bertolini’s review, Amarante’s second act comes closer to horror than to fairy tale.', d: 'In her account the Wilis crawl, show a clenched fist and threaten to strangle.', m: 'Act II', s: 'lanacion' },
      { k: 'In Brazil, Klara Cruz de Oliveira describes staging Giselle’s Act I variation and then a re-reading of it.', d: 'Her 2023 final project for the dance degree at the Universidade do Estado do Amazonas discusses Akram Khan’s version and uses autoethnography as its method. Katia Aily Franco de Camargo, writing in 2012 in Odisseia, a literary studies journal of the Universidade Federal do Rio Grande do Norte, reads Giselle against the “double revolution”, French and industrial, of the nineteenth century.', m: '2023 and 2012', s: 'uea' },
      { k: 'Chen Shih-Yun places Giselle among ballets that divide women in two: Princess Bathilde is the “angel in the house”, and the peasant girl Giselle the “fallen woman”.', d: 'Chen’s 2004 master’s thesis was written at the National Taiwan College of Physical Education, now the National Taiwan University of Sport. Chen also reads Giselle as a typical altruist and argues that such ballets expect women to give unconditionally without expecting any return.', m: 'Taiwan, 2004', s: 'ntus' },
      { k: 'Writing for Rappler in September 2014, Rome Jorge called Giselle “a favorite of Filipino ballet lovers”.', d: 'That year Ballet Philippines staged it for the seventh time, by his count, since first performing it in August 1979. Jorge calls the story “very Pinoy” and suggests that it may have shaped popular local narratives: a love that cannot be between rich and poor, as in the telenovela Ikaw Lamang, a girl driven mad by grief, like Sisa in Rizal’s Noli Me Tangere, and the self-sacrificing “martir” heroine who loves despite deceit.', m: 'September 2014', s: 'rappler' },
      { k: 'Other Giselles from outside Europe appear elsewhere on this site.', d: 'They include Alicia Alonso’s Giselle in Cuba, Dance Theatre of Harlem’s Creole Giselle, Dada Masilo’s Giselle from South Africa and the ballet’s arrival in China.', m: 'On this site' },
    ], s: ['lanacion', 'uea', 'odisseia', 'ntus', 'rappler'] },
  // ---------- Hypotheses: new conclusions drawn from the sources above. Each page states one hypothesis, its evidence and what is still open. ----------
  { id: 'atlas', name: 'Atlas of endings', sub: 'What restagings keep and what they rewrite', kicker: 'Versions, 1841 to 2021', hyp: true,
    lede: 'Restagings of Giselle move her across places and centuries, yet two things survive almost every move: the gap between rich and poor, and Giselle’s forgiveness. The versions that drop the forgiveness are the exceptions.',
    p: [
      { k: 'In the 1841 libretto Giselle is a peasant girl and Albert a duke in disguise.', d: 'In Act II she protects him from the Wilis until dawn.', m: 'Paris, 1841', s: 'gautier' },
      { k: 'Critics still divide over that gap.', d: 'Michael Seaver wrote in 2003 that, depending on whom you read, Giselle is “a blatant exploitation of a working-class woman by an aristocratic man” or a role as large as Hamlet.', m: 'Seaver, 2003', s: 'seaver' },
      { k: 'Mats Ek kept the gap and removed the death.', d: 'Ek named the contrasts he wanted to bring out, among them “between the common people and the court” (our translation from Italian). His Giselle does not die: she is committed to a psychiatric asylum.', m: 'Cullberg Ballet, 1982', s: 'notizie' },
      { k: 'Dance Theatre of Harlem moved the class gap to free Black Louisiana.', d: 'There class depended on how many generations a family stood from slavery: Giselle is a field hand, Albert the son of a wealthy aristocrat.', m: 'Creole Giselle, 1984', s: 'brandt' },
      { k: 'Creole Giselle keeps the forgiveness.', d: 'Reviewing the 1987 recording streamed in 2020, Jann Parry writes: “It’s clear that Giselle forgives him.”', m: 'Parry, 2020', s: 'parry' },
      { k: 'Akram Khan’s Giselle and her community are migrants, and the landowners are the rich.', d: 'A Taiwanese festival text of 2025 calls it a cross-class love story of a textile-factory worker (our translation from Chinese).', m: 'English National Ballet, 2016', s: 'wos' },
      { k: 'Khan’s Giselle forgives Albrecht too.', d: 'In English National Ballet’s synopsis she defies Myrtha’s command, forgives him and “releases him into life”; the Wilis leave with her, and Albrecht is left alone by the Wall.', m: 'English National Ballet', s: 'enbkhan' },
      { k: 'Jorge Amarante removed the nobility and kept the class difference.', d: 'So writes Constanza Bertolini of his Giselle in Buenos Aires.', m: 'Buenos Aires, 2021', s: 'lanacion' },
      { k: 'Dada Masilo is the exception: she rewrote the forgiveness.', d: 'Her Wilis “want revenge”, she said in 2017: “Giselle does not forgive.”', m: 'National Arts Festival, 2017', s: 'plaatjie' },
      { k: 'The same legend had already ended in revenge outside ballet.', d: 'In Alphonse Karr’s story “Les Willis” the dead girls dance the faithless man to death; in Puccini’s opera Le Villi (1884), based on it, the girl’s father asks the Willis to avenge her.', m: 'Karr, Puccini', s: 'seymour' },
    ],
    q: [
      'No staging found so far removes the class gap entirely. One that does would weaken this hypothesis.',
      'How Giselle chooses at the end of Amarante’s version, and whether Ek’s Giselle forgives at all, is not yet documented here.',
      'The versions here are the ones this archive already holds, chosen because they are well known. A wider sample could tell a different story.',
    ],
    s: ['gautier', 'seaver', 'notizie', 'numeridanse', 'brandt', 'parry', 'wos', 'tatler', 'enbkhan', 'lanacion', 'plaatjie', 'karr', 'seymour'] },
  { id: 'cheapest-work', name: 'The cheapest work', sub: 'Who Giselle works as, in each new setting', kicker: 'Labour, 1841 to 2016', hyp: true,
    lede: 'Each restaging that moves Giselle in place or time also moves her to the least protected work of its audience’s world.',
    p: [
      { k: 'In 1841 Giselle is a peasant girl in a village of vine-growers.', d: 'She is crowned queen of the harvest in Act I.', m: 'Paris, 1841', s: 'gautier' },
      { k: 'At the Opéra itself, a dancer’s applause could be bought.', d: 'Louis Véron, director from 1831 to 1835, writes that several established dancers paid the chief of the claque a pension, as Chabernaud cites him. Women of the claque were paid to cry at moving passages.', m: 'Paris, 1830s', s: 'chabernaud' },
      { k: 'Wainwright and Williams, drawing on Felicia McCarren, describe the typical Opéra dancer of the 1840s as a lower-class woman dancing for a largely male upper-class audience.', d: 'In their account, members of the Jockey Club went to the Foyer de la danse after the performance to choose a mistress. McCarren, as they quote her, reads Giselle as “a ballet not simply about dancing but also about its own dancers”.', m: 'Paris, 1840s', s: 'wainwright' },
      { k: 'In Creole Giselle she is a field hand.', d: 'Louisiana’s free Black society ranked families by how many generations they stood from slavery.', m: 'Louisiana, 1984', s: 'brandt' },
      { k: 'In Akram Khan’s version she belongs to migrant workers.', d: 'Khan said he was “fascinated by the factories, in China, but also Bangladesh”, where his parents come from.', m: 'London, 2016', s: 'wos' },
      { k: 'Bangladesh’s garment industry employed up to about four million people, around 80 per cent of them reported to be women.', d: 'Dina M. Siddiqi gives these figures for the industry at its largest, writing for the Economics Observatory in 2025.', m: 'Bangladesh', s: 'siddiqi' },
      { k: 'On 24 April 2013 the Rana Plaza building near Dhaka collapsed.', d: 'It housed five garment factories. The Clean Clothes Campaign reports that managers gave workers a choice that morning: work or go home and never come back. The ILO gives 1,135 lives lost.', m: 'Savar, 2013', s: 'hrw' },
    ],
    q: [
      'Mats Ek and Dada Masilo move Giselle without making her a worker. They may break the pattern, or move it from money to mental health and gender.',
      'What the women who danced the Wilis in 1841 were paid is not yet documented here; the Opéra’s pay registers would answer it.',
      'Khan names factories and migration. A statement by him about Rana Plaza has not been found, so this page shows the two facts side by side and leaves the link open.',
    ],
    s: ['gautier', 'chabernaud', 'wainwright', 'brandt', 'wos', 'siddiqi', 'hrw', 'ccc', 'ilo'] },
  { id: 'diagnosis', name: 'Diagnosing the Wilis', sub: 'Plague, hysteria, asylum, broken heart', kicker: 'Medicine, 1518 to 2017', hyp: true,
    lede: 'Giselle’s dancing has been diagnosed again by the medicine of each age that staged or studied it: as a dancing plague, as hysteria or syphilis, as suicide, as a case for the asylum, as a broken heart.',
    p: [
      { k: 'The legend comes first.', d: 'Heine’s Willis are brides who died before their wedding and dance a man to death.', m: 'Heine, 1837', s: 'heine' },
      { k: 'Plague: Macaulay asks whether the fatal dance came from thin air, and points to the dancing mania of the Rhineland.', d: 'He offers it as a suggestion. In Strasbourg in July 1518 a woman began dancing in the street and many followed; a chronicle of 1636 reports deaths.', m: 'Strasbourg, 1518', s: 'pdr' },
      { k: 'Hysteria: in a 2004 article in Medical Humanities, S. P. Wainwright and C. Williams read Giselle as a narrative of hysteria and of suicide.', d: 'In their reading the mad scene distils the history of hysteria into a few minutes, and they draw on medical history to link ballet and medicine in the France of Giselle’s time.', m: 'Medical Humanities, 2004', s: 'wainwright' },
      { k: 'The same authors note that chorea, the medical name for disorders of involuntary movement, is the Greek word for dance.', d: 'In the nineteenth century, they write, such disorders were seen as a silent madness in which the performing body carried the symptoms. Later in the century Charcot showed his patients at the Salpêtrière to audiences at his Tuesday lectures.', m: 'Wainwright and Williams', s: 'wainwright' },
      { k: 'Syphilis: Wainwright and Williams quote Felicia McCarren, who links the Wilis’ power to dance men to death with “the sexual revenge of the pox”.', d: 'This is McCarren’s argument as the article presents it; the libretto does not name the disease.', m: 'McCarren, quoted 2004', s: 'wainwright' },
      { k: 'Suicide: the article sets two of Gautier’s accounts side by side.', d: 'In the libretto Giselle dies of a broken heart; in a letter to Heine, as the authors cite it, she dies on the point of Albrecht’s sword. They argue that her grave in the forest, outside consecrated ground, is a strong argument for suicide, and note that productions differ: in one she stabs herself, in another the sword is taken from her first.', m: 'Wainwright and Williams', s: 'wainwright' },
      { k: 'Asylum: in Mats Ek’s version the second act becomes a psychiatric asylum.', d: 'Giselle joins the mad Wilis under the watch of nurses.', m: 'Cullberg Ballet, 1982', s: 'numeridanse' },
      { k: 'Broken heart: a 2017 essay reads Giselle’s death as stress cardiomyopathy.', d: 'The syndrome, also called “broken-heart” syndrome, was described in a Japanese population in the 1990s and named takotsubo.', m: 'Boyle, 2017', s: 'boyle' },
    ],
    q: [
      'Whether the 1841 libretto already speaks in medical terms (a weak heart, madness) is the next text to check, in Gautier’s own French.',
      'No nineteenth-century doctor writing about Giselle or the mad scene has been found yet. Wainwright and Williams read the ballet through medical history; they do not report a doctor of the time doing so.',
      'The readings do not form one history: the plague is older than the ballet, the asylum and the broken heart are much younger. Each keeps its own date here.',
    ],
    s: ['heine', 'mac', 'pdr', 'wainwright', 'numeridanse', 'ina', 'boyle'] },
]

// ---------- A small dialog for GISELLES and BEHIND, in the look of the Versions panel ----------
const NB = ' ';
const nb = (s) => String(s).replace(/(?<=^|[\s( “])([A-Za-z’]{1,3}) /g, `$1${NB}`).replace(/ (\S+)$/, `${NB}$1`);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const t = (s) => esc(nb(s));
export const srcList = (keys) => keys.map((k) => SRC[k]).filter(Boolean);
// An essay block: its key sentence in bold, the detail after it, and in the margin its date or name and its source.
// A plain string is a paragraph with no key and no margin.
const block = (x) => typeof x === 'string' ? `<div class="st-b"><p>${t(x)}</p></div>`
  : `<div class="st-b"><p><strong>${t(x.k)}</strong> ${t(x.d || '')}</p>${x.m || x.s ? `<p class="st-m">${x.m ? `<b>${t(x.m)}</b>` : ''}${x.s && SRC[x.s] ? `<a href="${esc(SRC[x.s].u)}" target="_blank" rel="noopener">${t(SRC[x.s].short || SRC[x.s].t)}${NB}↗</a>` : ''}</p>` : ''}</div>`;
const SETS = { giselles: { list: GISELLES, head: UI.foyerHead, label: UI.giselles }, behind: { list: BEHIND, head: UI.archiveHead, label: UI.behind } };

let root = null, set = 'giselles', idx = 0, lastFocus = null, pushed = false;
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
  root.querySelector('.vs-close').textContent = set === 'behind' ? UI.backArchive : UI.close;
  root.querySelector('.st-head').textContent = SETS[set].head.replace(/ /g, ' ');
  root.querySelector('.vs-toc ol').innerHTML = L.map((x, k) => `<li><button type="button" data-i="${k}"${k === idx ? ' aria-current="true"' : ''}>${t(x.name)} <span>${t(x.sub)}</span></button></li>`).join('');
  const img = d.img ? `<figure class="st-fig"><img src="archive/${esc(d.img.f)}" alt="${esc(d.img.alt)}" loading="lazy"><figcaption>${t(d.img.cap)}</figcaption></figure>` : '';
  p.innerHTML = `<p class="vs-k">${t(d.kicker)}</p><h2 id="st-h" tabindex="-1">${t(d.name)}</h2>
    ${d.hyp ? `<p class="hy-tag">${UI.hypothesis}</p>` : ''}${d.lede ? `<p class="st-lede">${t(d.lede)}</p>` : ''}${d.hyp ? `<h3 class="hy-h">${UI.evidence}</h3>` : ''}<div class="st-prose">${d.p.map(block).join('')}</div>${img}
    ${d.q ? `<div class="hy-q"><h3 class="hy-h">${UI.open}</h3><ul>${d.q.map((x) => `<li>${t(x)}</li>`).join('')}</ul></div>` : ''}
    <div class="vs-foot st-foot"><h3>${UI.sources}</h3><ul class="lc-src">${srcList(d.s).map((w) => `<li><a href="${esc(w.u)}" target="_blank" rel="noopener">${t(w.t)}${NB}↗</a></li>`).join('')}</ul></div>`;
  p.classList.remove('lc-enter'); void p.offsetWidth; p.classList.add('lc-enter');
  root.querySelector('.vs-pos').textContent = `${idx + 1} / ${L.length}`;
  if (set === 'behind' && pushed) history.replaceState(history.state, '', `#essay-${d.id}`);   // the address follows the essay on screen
  root.scrollTop = 0;
  if (focus) root.querySelector('#st-h').focus({ preventScroll: true });
}
export function openStory(which, id, from) {
  set = which; lastFocus = from || document.activeElement;
  if (!root) build();
  root.hidden = false;
  // An essay gets its own step in the browser history, so the back button returns to the Archive.
  if (set === 'behind' && location.hash !== `#essay-${id}`) { history.pushState(history.state, '', `#essay-${id}`); pushed = true; }
  show(Math.max(0, SETS[set].list.findIndex((x) => x.id === id)), true);
}
// Back from an essay: the history step is gone, so the window closes without moving history again.
addEventListener('popstate', () => { if (root && !root.hidden && pushed && !/^#essay-/.test(location.hash)) { pushed = false; close(); } });
function close() {
  if (pushed) { pushed = false; history.back(); }   // the Close button undoes the essay's history step
  else if (/^#essay-/.test(location.hash)) history.replaceState(history.state, '', '#archive');
  root.hidden = true; root.querySelector('.vs-panel').replaceChildren(); if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); }
export function initStories(giselleList, behindList, hypoList) {
  const fill = (el, which, keep = () => true) => {
    if (!el) return;
    const L = SETS[which].list.filter(keep);
    el.innerHTML = L.map((x) => `<li><button type="button" data-st="${x.id}"><b>${t(x.name)}</b> <span>${t(x.sub)}</span></button></li>`).join('');
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-st]'); if (b) openStory(which, b.dataset.st, b); });
  };
  fill(giselleList, 'giselles');
  // Essays retell the sources; hypotheses (hyp: true) draw new conclusions, so they get their own list.
  if (hypoList) { fill(behindList, 'behind', (x) => !x.hyp); fill(hypoList, 'behind', (x) => !!x.hyp); } else fill(behindList, 'behind');
}
