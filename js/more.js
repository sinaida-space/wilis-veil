// More about the ballet. Three data sets and one small panel.
//   SCENE_MORE  one "More about this scene" note for each of the 11 plot scenes of the acts (opened from the scene bar).
//   GISELLES    the Giselles through time (a sequence in the Foyer de la danse).
//   BEHIND      "Essays" (a reading sequence in the Archive).
// Every claim here is checked against a source that was read; full references are in sources.html.
// W(title, url, short): short is the label shown in an essay margin.
const W = (t, u, short) => (short ? { t, u, short } : { t, u });
const SRC = {
  gautier: W('Gautier, Giselle ou les Wilis, in Théâtre (1882), pp. 245 to 266', 'https://fr.wikisource.org/wiki/Giselle', 'Gautier 1882'),
  gautier1841: W('Gautier, letter to Heine on Giselle (La Presse, 5 July 1841), in Histoire de l’art dramatique en France, vol. 2 (1858), pp. 133 to 142', 'https://archive.org/details/histoiredelartdr02gautuoft/page/133', 'Gautier 1841'),
  lovenjoul: W('Spoelberch de Lovenjoul, Histoire des œuvres de Théophile Gautier, vol. 1 (Charpentier, 1887), p. 220, no. 515', 'https://archive.org/details/histoiredesoeuvr01spoeuoft/page/n301', 'Lovenjoul 1887'),
  gautier1872: W('Gautier, note on Giselle, in Théâtre: mystère, comédies et ballets (Charpentier, 1872), pp. 565 to 567', 'https://archive.org/details/thtremystere00gautuoft/page/n374', 'Gautier 1872'),
  adam1857: W('Adam, notes biographiques, in Souvenirs d’un musicien (Michel Lévy frères, 1857), pp. xxvii to xxxi', 'https://archive.org/details/souvenirsdunmus00adam/page/n32', 'Adam 1857'),
  baschet1851: W('Gautier, letter to Armand Baschet, 27 October 1851, printed in Lovenjoul, Histoire des œuvres de Théophile Gautier, vol. 1 (1887), pp. xxiii to xxvi', 'https://archive.org/details/histoiredesoeuvr01spoeuoft/page/n47', 'Gautier 1851'),
  lovcast: W('Spoelberch de Lovenjoul, Histoire des œuvres de Théophile Gautier, vol. 2 (Charpentier, 1887), p. 568, on no. 513', 'https://archive.org/details/histoiredesoeuvr02spoeuoft/page/n607', 'Lovenjoul 1887'),
  lov684: W('Spoelberch de Lovenjoul, Histoire des œuvres de Théophile Gautier, vol. 1 (Charpentier, 1887), no. 684', 'https://archive.org/details/histoiredesoeuvr01spoeuoft', 'Lovenjoul 1887'),
  beautes: W('Gautier, Giselle, in Les Beautés de l’Opéra (Soulié, 1845), pp. 3 to 4', 'https://archive.org/details/lesbeautsdelop00gaut/page/n67', 'Beautés de l’Opéra'),
  moncrieff: W('Moncrieff, Giselle; or, The Phantom Night Dancers (J. Limbird, 1842)', 'https://archive.org/details/giselleorthephantomnightdancersmonc00', 'Moncrieff 1842'),
  mac: W('Macaulay, Giselle: Ninety-Seven Questions, with Hundreds of Answers', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers', 'Macaulay, 97 Questions'),
  skeaping: W('English National Ballet (2024), Mary Skeaping and her research into recreating Giselle in the original Romantic style', 'https://www.ballet.org.uk/blog/mary-skeapings-research-into-recreating-giselle/'),
  heine: W('Heine, Elementargeister, in Der Salon, vol. 3 (1837)', 'https://de.wikisource.org/wiki/Elementargeister', 'Heine 1837'),
  hugo: W('Hugo, Fantômes, in Les Orientales', 'https://fr.wikisource.org/wiki/Les_Orientales/Fant%C3%B4mes', 'Hugo, Les Orientales'),
  eifman: W('Eifman Ballet, Red Giselle (official)', 'https://eifmanballet.com/performances/5'),
  rbo: W('Royal Ballet and Opera, Ballet essentials: Giselle', 'https://www.rbo.org.uk/ballet-essentials-giselle', 'Royal Ballet and Opera'),
  // Ballet mime.
  pnbmime: W('Pacific Northwest Ballet, Giselle pantomime guide (2026)', 'https://www.pnb.org/blog/giselle-pantomime-guide/', 'PNB pantomime guide'),
  pbt: W('Pittsburgh Ballet Theatre, Mime vocabulary (education resource)', 'https://www.pbt.org/wp-content/uploads/2020/12/Mime-Vocabulary.pdf', 'Pittsburgh Ballet Theatre'),
  numeridanse: W('Numeridanse, Pantomimes (thematic dossier)', 'https://numeridanse.com/app/uploads/2024/12/PantomimesVLEN.pdf', 'Numeridanse'),
  // Marian Smith. The book itself was not read: its pages are cited as Hibberd (2002) and Urista (2011) cite them.
  smith2000: W('Smith, Ballet and Opera in the Age of Giselle (Princeton University Press, 2000)', 'https://doi.org/10.1515/9781400832477'),
  hibberd: W('Hibberd, review of Smith (2000), Current Musicology 74 (2002), pp. 228 to 236', 'https://doi.org/10.7916/cm.v0i74.4918', 'Hibberd 2002'),
  clark: W('Clark, review of Smith (2000), Cambridge Opera Journal 13(2) (2001), pp. 191 to 196', 'https://doi.org/10.1017/S0954586701001914', 'Clark 2001'),
  scala1843: W('Bajetti, G. and Cortesi, A., Gisella ossia Le Willi, ballo fantastico in cinque quadri (Milan, 1843), Bayerische Staatsbibliothek', 'https://www.deutsche-digitale-bibliothek.de/item/SXPDJ3AC4QYVLGRG2UZL2EOGGQCMLBPJ', 'Libretto 1843'),
  urista: W('Urista, Giselle’s mad scene (MFA thesis, University of Oregon, 2011)', 'https://hdl.handle.net/1794/11502', 'Urista 2011'),
  pnb: W('Pacific Northwest Ballet, Giselle: notes by Marian Smith and an essay by Marian Smith and Doug Fullington', 'https://www.pnb.org/repertory/giselle/', 'Pacific Northwest Ballet'),
  takte: W('Fullington and Smith, Meticulous revision: Giselle on a firm footing at last, [t]akte 2/2024 (Bärenreiter)', 'https://www.takte-online.de/en/orchestra/detail/artikel/akribische-revision-giselle-endlich-auf-sicherem-boden/index.htm', 'Fullington and Smith 2024'),
  smith1990: W('Smith, What killed Giselle?, Dance Chronicle 13(1) (1990), pp. 68 to 81', 'https://doi.org/10.1080/01472529008569025'),
  smith2000dc: W('Smith, The earliest Giselle? A preliminary report on a St. Petersburg manuscript, Dance Chronicle 23(1) (2000), pp. 29 to 48', 'https://doi.org/10.1080/01472520008569370'),
  smith2010: W('Smith, Beyond the veil: Giselle revealed, Dance Chronicle 33(3) (2010), pp. 460 to 464', 'https://doi.org/10.1080/01472526.2010.517499'),
  recreer: W('Fullington and Smith, Recréer Petipa: Giselle et Paquita, Slavica Occitania 43 (2016), pp. 383 to 396, in French', 'https://doi.org/10.3406/slaoc.2016.1097'),
  five: W('Fullington and Smith, Five Ballets from Paris and St. Petersburg (Oxford University Press, 2024)', 'https://doi.org/10.1093/oso/9780190944506.001.0001', 'Fullington and Smith, Five Ballets'),
  princeton: W('Princeton University Press, Ballet and Opera in the Age of Giselle (book page)', 'https://press.princeton.edu/books/paperback/9780691146492/ballet-and-opera-in-the-age-of-giselle', 'Princeton University Press'),
  // The claque. The books of Castel (1829), Véron (1856–1857), Gautier (1858), Ginisty (1898) and Hemmings (1993) are cited as Chabernaud (2022) cites them.
  chabernaud: W('Chabernaud, Claque (théâtre), Publictionnaire: Dictionnaire encyclopédique et critique des publics (2022), in French', 'https://publictionnaire.huma-num.fr/notice/claque-theatre/', 'Chabernaud 2022'),
  waller2008: W('Waller, In a spin: the mysterious dancing epidemic of 1518, Endeavour 32(3) (2008), pp. 117 to 121', 'https://doi.org/10.1016/j.endeavour.2008.05.001', 'Waller 2008'),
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
  foyerHead: 'Foyer de la danse · The Giselles', archiveHead: 'Archive · Essays', primaryHead: 'Archive · Primary sources', primary: 'Primary sources', credit: 'Picture',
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
    'Alastair Macaulay’s Q&A reports that Gautier was inspired by Hugo’s poem, and that the music historian Marian Smith links it to the weak heart ascribed to Giselle.',
  ], s: ['hugo', 'mac'] },
  { p: [
    'In the libretto Berthe describes her daughter as “bien délicate”, a mother’s worry about a fragile heart.',
    'The Wilis come from Heinrich Heine. In his essay Elementargeister, in Der Salon (volume 3, Hamburg, 1837), Heine writes that the Willis are brides who died before their wedding, and that a man they meet on the road must dance with them until he drops dead. Heine places the belief in a part of Austria and calls it Slavic in origin. The French version that Gautier prints at the head of his libretto says the tradition is known in the Slavic lands.',
    'Gautier’s libretto opens with the same legend: the Wilis are brides who died before their wedding day, doomed to dance at midnight.',
    'Marian Smith says in Alastair Macaulay’s Q&A that the 1842 rehearsal score gives Giselle cues of disbelief during Berthe’s tale of the Wilis. For Smith these cues show Giselle’s rebellious streak.',
  ], s: ['gautier', 'heine', 'mac'] },
  { p: [
    'In the libretto Bathilde is the daughter of the Prince of Courland and the fiancée of Albert.',
    'Later stagings changed the court. Macaulay dates to 17 January 1843 a four-act version danced by Fanny Cerrito at La Scala in Milan, in which the Duke of Courland becomes a “Prince of Serbia” and the action moves to Bosnia. The printed libretto for that carnival season, by Giovanni Bajetti and Antonio Cortesi, calls it a ballet in five scenes.',
    'Marian Smith says in Alastair Macaulay’s Q&A that the 1842 rehearsal score scripts a real conversation between the two young women. Bathilde asks about Giselle’s life, Giselle answers that she works in the morning and dances in the evening, and Bathilde gives her a necklace and invites her to her own wedding.',
  ], s: ['gautier', 'mac', 'scala1843'] },
  { p: [
    'In Gautier’s libretto the villagers declare Giselle queen of the grape harvest and crown her with flowers and vine leaves. Hilarion then exposes Loys by showing the village the sword and cloak found in his hut.',
  ], s: ['gautier'] },
  { p: [
    'In Gautier’s libretto Giselle, after learning of Albert’s betrayal, loses her reason and takes up his sword, and is about to fall on its point when her mother Berthe tears it from her. Giselle then dances until she is exhausted, and she dies.',
    'Gautier’s open letter to Heine, printed in La Presse on 5 July 1841, tells the scene differently: Giselle seizes the sword Hilarion brought, Albrecht turns the blade aside, and Gautier calls this a useless precaution, since “le coup de poignard est porté; il a atteint le cœur” (the blow has been struck; it has reached the heart). Marian Smith, in Alastair Macaulay’s Q&A, reads the letter as the point reaching Giselle’s heart. Smith adds that the Titus and Justamant manuscripts show that Giselle did not stab herself in performance, and in her reading Giselle dies because Albert breaks her heart.',
    'English National Ballet’s article on Mary Skeaping states that Fanny Elssler’s dramatic interpretation is the basis of every present-day mad scene. Alastair Macaulay writes that in the 1840s Elssler made the scene more powerful than Carlotta Grisi did.',
    'Marian Smith hears Giselle’s voice in Adam’s score: a high, trembling figure in the violins at the start of the mad scene is her laughter (Smith, 2000, p. 183, as cited in Urista, 2011, p. 21). Dawn Urista notes that Henri Justamant’s notation of the 1860s also has Giselle laugh foolishly at this point.',
  ], s: ['gautier', 'gautier1841', 'mac', 'skeaping', 'smith2000', 'urista'] },
  { p: [
    'Act II is set in a forest beside a pond, lit by the moon. Gautier’s libretto gives Giselle’s grave a cross of white marble.',
    'A review of Fanny Elssler in the Morning Herald of 1843, quoted by Macaulay, already mentions “the pale glimmer of the moon”.',
    'Some productions say Giselle lies in unconsecrated ground because she took her life. Peter Wright, quoted in Macaulay’s Q&A, said suicide was a mortal sin that denied her a Christian burial in hallowed ground. Marian Smith calls that idea “fan fiction”, according to Macaulay.',
    'Pacific Northwest Ballet’s Giselle has no cross on the grave. Doug Fullington, quoted in Macaulay’s Q&A, says the grave follows the Dutch National Opera & Ballet staging, and thinks the cross may also have been seen as too religious in Seattle.',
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
// The Archive's primary sources: documents of the time, each read in a scan, summarised and linked.
export const PRIMARY = [
  { id: 'gautier-letter', name: 'Gautier’s letter to Heine', sub: 'La Presse, July 1841', kicker: 'Primary source · Gautier, 1841',
    lede: 'A week after the premiere, Théophile Gautier wrote to Heinrich Heine in La Presse to tell him how his legend of the Wilis had become a ballet.',
    p: [
      { k: 'Gautier found the Wilis in Heine’s book De l’Allemagne.', d: 'He writes that the passage on elves, nixes and Wilis made him exclaim what a pretty ballet it would make. He wrote “Les Wilis, ballet” at the top of a sheet of paper, then laughed and threw it away, sure that such a legend could never be staged.', m: 'The idea', s: 'gautier1841' },
      { k: 'Three days after he told the legend to a colleague at the Opéra, Gautier writes, the ballet was written and accepted.', d: 'Within a week, he adds, Adolphe Adam had improvised the music and rehearsals were well under way. Later in the letter he credits Saint-Georges with making the legend possible on the Opéra stage.', m: 'Three days', s: 'gautier1841' },
      { k: 'Illness kept Heine from the premiere, so Gautier tells him the whole ballet.', d: 'The letter is addressed to Heine at Cauterets and retells both acts scene by scene, set somewhere in Germany beyond the Rhine.', m: 'Cauterets', s: 'gautier1841' },
      { k: 'Gautier first thought of staging Victor Hugo’s poem “Fantômes” as Act I.', d: 'He imagined a ball at a prince’s palace, where Giselle dances all night and the queen of the Wilis lays her icy hand on her heart. He adds that his plan would have lost the moving scene that ends Act I.', m: 'A first plan', s: 'gautier1841' },
      { k: 'In the letter Albrecht turns the sword aside, yet the blow has already reached Giselle’s heart.', d: 'Gautier calls Albrecht’s gesture a useless precaution. Whether the blow is the blade or grief, the letter leaves open; in the printed libretto it is Berthe who takes the sword away.', m: 'The sword', s: 'gautier1841',
        q: { lang: 'fr', text: 'Hélas ! c’est une précaution inutile ! le coup de poignard est porté ; il a atteint le cœur et Giselle expire, consolée du moins par la profonde douleur de son amant et la douce pitié de Bathilde.',
          cite: 'Théophile Gautier, letter to Heine, La Presse, July 1841, reprinted in Histoire de l’art dramatique en France, vol. 2 (Hetzel, 1858), p. 137.' } },
      { k: 'Gautier praises the dancers, the music and the sets.', d: 'He ranks Carlotta Grisi between Elssler and Taglioni, finds Lucien Petipa’s Loys graceful and touching, calls Adam’s score better than ordinary ballet music, fugue included, and singles out Cicéri’s sunrise at the end.', m: 'The premiere', s: 'gautier1841' },
      { k: 'He closes: “vos wilis allemandes ont parfaitement réussi à l’Opéra français.”', d: 'Gautier reprinted the letter in the second volume of his Histoire de l’art dramatique en France (Hetzel, 1858), pp. 133 to 142, which the Internet Archive has scanned.', m: 'Read the letter', s: 'gautier1841' },
      { k: 'Gautier’s bibliographer dates the letter to La Presse of 5 July 1841.', d: 'Charles de Spoelberch de Lovenjoul lists it as number 515 of Gautier’s works, under the title “À M. Henri Heine, à Cauterets”, and notes a reprint in Paris élégant of 10 July 1841.', m: '5 July 1841', s: 'lovenjoul' },
      { k: 'In 1872 Gautier added a note recalling scenes cut from Act II.', d: 'In his Théâtre he describes a grand reception of the Wilis by the pond at midnight: a cachucha dancer from Seville, a gitana, a Hungarian dancer in a fur cap, a bayadère and, last and shy, a little “rat” of the Opéra in her practice clothes, all their costumes faded to one spectral sameness. He also recalls asking for the moonlit lake to be made of pieces of glass, “morceaux de glace”, an idea carried out, he writes, twenty-two years later at the ballet’s revival.', m: 'The 1872 note', s: 'gautier1872' },
    ], s: ['gautier1841', 'lovenjoul', 'gautier1872', 'heine', 'hugo', 'gautier'] },
  { id: 'adam-memoirs', name: 'Adam’s memoirs', sub: 'Souvenirs d’un musicien, 1857', kicker: 'Primary source · Adam, 1857',
    lede: 'In the autobiographical notes printed with his Souvenirs d’un musicien, Adolphe Adam says that part of Giselle’s music came from an earlier ballet of his.',
    p: [
      { k: 'Adam reused music from his London ballet Faust in Giselle.', d: 'He writes that the ballet he wrote for the King’s Theatre in London, to a libretto by the ballet master Deshayes, was a great success, its music included, and that he used some fragments of it in Giselle. His own list of works dates Faust, a ballet in three acts, to London in 1833.', m: 'Faust, 1833', s: 'adam1857',
        q: { lang: 'fr', text: 'Il eut un grand succès, même de musique. J’en ai employé quelques fragments dans Giselle et un des motifs m’a servi à faire le chœur de la Bacchanale du Chalet.', cite: 'Adolphe Adam, notes biographiques, in Souvenirs d’un musicien (Michel Lévy frères, 1857), pp. xxvii to xxviii.' } },
      { k: 'Giselle’s success consoled him for his failures at the Opéra-Comique.', d: 'Adam names Giselle and La Jolie Fille de Gand as the successes at the Opéra that made up a little for his defeats at the Opéra-Comique.', m: 'A consolation', s: 'adam1857' },
      { k: 'His list of works gives Giselle as a ballet in two acts for the Opéra, 1841.', d: 'The list closes the notes he wrote himself, printed at the head of the book.', m: '1841', s: 'adam1857' },
    ], s: ['adam1857', 'mac'] },
  { id: 'gautier-baschet', name: 'Gautier on his ballet', sub: 'A letter to Armand Baschet, 1851', kicker: 'Primary source · Gautier, 1851',
    lede: 'Ten years after the premiere, Gautier looked back on Giselle in a letter about his own career.',
    p: [
      { k: 'Gautier wrote the letter to the writer Armand Baschet, who planned a study of his work.', d: 'It is dated Paris, 27 October 1851. Spoelberch de Lovenjoul printed it from the autograph in the introduction to his Histoire des œuvres de Théophile Gautier of 1887.', m: '27 October 1851', s: 'baschet1851' },
      { k: 'He calls Giselle his first work for the theatre, and its success humiliating for a poet.', d: 'Gautier writes that he began with a ballet so that no one would accuse him of abusing effects of style, and that the ballet, oddly, had an immense success and was danced all over the world.', m: 'A poet’s ballet', s: 'baschet1851',
        q: { lang: 'fr', text: 'Je n’avais encore rien fait pour le théâtre, et, pour qu’on ne m’accusât pas d’abuser des effets de style, je débutai par un ballet : Giselle, où Carlotta parût pour la première fois. Ce ballet, chose bizarre, a eu un succès immense ; il s’est joué et se joue encore dans toutes les parties du monde. Pour un poète, ce succès chorégraphique ne laisse pas que d’être humiliant.', cite: 'Théophile Gautier, letter to Armand Baschet, 27 October 1851, in Lovenjoul, Histoire des œuvres de Théophile Gautier, vol. 1 (1887), p. xxvi.' } },
      { k: 'Lovenjoul corrects one detail in a footnote.', d: 'Carlotta Grisi had already appeared at the Opéra in March 1841, in a pas de deux added to La Favorite; Lovenjoul suggests that Gautier meant her first new role.', m: 'A footnote', s: 'baschet1851' },
    ], s: ['baschet1851'] },
  { id: 'premiere-cast', name: 'The first-night cast', sub: 'Corrected by Lovenjoul, 1887', kicker: 'Primary source · Lovenjoul, 1887',
    lede: 'Gautier’s bibliographer writes that the cast printed in both editions of Gautier’s Théâtre is wrong, and gives the cast of the first performance instead.',
    p: [
      { k: 'Lovenjoul’s cast for 28 June 1841.', d: 'Giselle, Carlotta Grisi; Myrtha, queen of the Wilis, the younger Mlle Dumilâtre; Bathilde, Forster; Berthe, Roland; Zulma, the elder Mlle Dumilâtre; Moyna, Carré; Duke Albert, Petipa; Hilarion, Simon; the Prince of Courland, Quériau; Wilfrid, Coralli; an old peasant, L. Petit.', m: '28 June 1841', s: 'lovcast' },
      { k: 'Gautier’s letter to Heine matches it.', d: 'He names the three Graces of the Opéra in Giselle as Carlotta Grisi, Adèle Dumilâtre and Forster, the dancers Lovenjoul gives for Giselle, Myrtha and Bathilde.', m: 'Three Graces', s: 'gautier1841' },
    ], s: ['lovcast', 'gautier1841'] },
  { id: 'gautier-grisi', name: 'Gautier on Carlotta Grisi', sub: 'Les Beautés de l’Opéra, 1845', kicker: 'Primary source · Gautier, 1844 and 1845',
    lede: 'In an illustrated book on the works of the Paris Opéra, the chapter on Giselle opens with a portrait of its first Giselle.',
    p: [
      { k: 'The chapter appeared unsigned on 1 June 1844; Lovenjoul attributes it to Gautier.', d: 'Les Beautés de l’Opéra came out in monthly parts, and only the table of the complete volume of 1845 named the authors. Lovenjoul lists the Giselle chapter as number 684 of Gautier’s works.', m: '1844 and 1845', s: 'lov684' },
      { k: 'Gautier presents Grisi as the dancer who consoled Paris for Taglioni and Elssler.', d: 'He writes that she is light and modest like the first, lively and precise like the second, with the advantage of being only twenty-two.', m: 'After Taglioni', s: 'beautes' },
      { k: 'He tells her birth as a legend.', d: 'Gautier writes that she was born in 1821 at Visinada in upper Istria, in an abandoned palace where Emperor Francis II had spent a few nights, in a place so wild that mice ate from the table and bears walked the streets. He offers it as an omen, and it reads as a story told about a star. Macaulay gives her birth as 28 June 1819: the premiere fell on her twenty-second birthday.', m: 'Visinada, 1821', s: 'beautes',
        q: { lang: 'fr', text: 'C’est dans le lit même du César que vint au monde celle qui devait être plus tard l’impératrice de la danse.', cite: 'Théophile Gautier, Giselle, in Les Beautés de l’Opéra (Soulié, 1845), p. 4.' } },
    ], s: ['beautes', 'lov684'] },
  { id: 'moncrieff', name: 'Giselle in London, 1841', sub: 'Moncrieff’s play at Sadler’s Wells', kicker: 'Primary source · Moncrieff, 1842',
    lede: 'Eight weeks after the Paris premiere, Giselle reached London as a spoken play with dances.',
    p: [
      { k: 'William Moncrieff’s Giselle; or, The Phantom Night Dancers opened at Sadler’s Wells on 23 August 1841.', d: 'The printed edition, published by J. Limbird in 1842, calls it a domestic, melodramatic and choreographic tale of superstition in two acts.', m: '23 August 1841', s: 'moncrieff' },
      { k: 'Moncrieff wrote it without the French libretto.', d: 'In his preface he says he worked from his friend Gruneisen’s analysis of the ballet in The Morning Post, and that the libretto reached him only long after he had finished.', m: 'The Morning Post', s: 'moncrieff' },
      { k: 'He changed the ending and added characters.', d: 'Moncrieff writes that he departed widely from most of the incidents and that the dénouement is entirely different. Among the new characters is Father Christoph, the hermit of St Walburg and Giselle’s godfather.', m: 'A new ending', s: 'moncrieff' },
      { k: 'Mrs Honner played Giselle.', d: 'Moncrieff, by then blind, thanks the manager Honner for the staging and writes that Mrs Honner gave a voice to the part that Carlotta Grisi played in mute eloquence.', m: 'Mrs Honner', s: 'moncrieff' },
      { k: 'He traces the Wilis to the Serbian Vilas.', d: 'Moncrieff prints a Serbian Vila song in two English versions, by Keightley and by Bowring, and suggests that the legend may also echo the will-o’-the-wisp.', m: 'Vilas', s: 'moncrieff' },
    ], s: ['moncrieff'] },
];

export const BEHIND = [
  { id: 'sources', name: 'Where the story came from', sub: 'Heine, Hugo, Gautier', kicker: 'The literary sources',
    lede: 'Giselle has two literary parents: an essay by Heinrich Heine and a poem by Victor Hugo, both named by Gautier in his letter to Heine of July 1841.',
    p: [
      { k: 'Heinrich Heine described the Willis in his essay Elementargeister.', d: 'The essay appeared in Der Salon, volume 3, published in Hamburg in 1837.', m: 'Hamburg, 1837', s: 'heine' },
      { k: 'In Heine’s essay the Willis are brides who died before their wedding.', d: 'Heine’s Willis dance a man to death.', m: 'Heine', s: 'heine' },
      { k: 'Victor Hugo’s poem “Fantômes” mourns a fifteen-year-old Spanish girl who loved to dance.', d: 'The poem is number XXXIII of Les Orientales and is dated April 1828. In it the girl dies after a ball. The stanza below is the third of the poem’s third part.', m: 'April 1828', s: 'hugo',
        q: { lang: 'fr', text: 'Elle aimait trop le bal, c’est ce qui l’a tuée.\nLe bal éblouissant ! le bal délicieux !\nSa cendre encor frémit, doucement remuée,\nQuand, dans la nuit sereine, une blanche nuée\nDanse autour du croissant des cieux.',
          cite: 'Victor Hugo, “Fantômes”, part III, in Les Orientales (1829), French text from the Imprimerie nationale edition (Ollendorf, 1912), pp. 727 to 732.' } },
      { k: 'Gautier himself names Hugo’s poem as his first idea for Act I.', d: 'In his letter to Heine he writes that he had thought of staging “la délicieuse orientale de Victor Hugo”: a ball at a prince’s palace, where Giselle dances all night and the queen of the Wilis lays her icy hand on her heart. He adds that his plan would have lost the moving scene that ends Act I.', m: 'Gautier, July 1841', s: 'gautier1841' },
      { k: 'Marian Smith also links the ballet to Hugo’s poem in Macaulay’s Q&A.', d: 'She gives this in her answers to Macaulay’s questions on the ballet’s sources and setting.', m: 'Smith in Macaulay', s: 'mac' },
      { k: 'Théophile Gautier’s Giselle ou les Wilis appears in his Théâtre, published by Charpentier in 1882.', d: 'There it is credited as written in collaboration with Saint-Georges and Coralli.', m: 'Charpentier, 1882', s: 'gautier' },
    ], s: ['heine', 'hugo', 'gautier1841', 'gautier', 'mac'] },
  { id: 'smith', name: 'Marian Smith', sub: 'A musicologist on Giselle’s Paris', kicker: 'Musicology · Smith, 2000',
    lede: 'In Hibberd’s review, Smith argues that opera and ballet were still partners at the Paris Opéra in Giselle’s time.',
    p: [
      { k: 'Marian Smith is a musicologist who studies ballet and opera at the Paris Opéra side by side.', d: 'Princeton University Press, which published her book Ballet and Opera in the Age of Giselle in 2000, describes her as Associate Professor of Music at the University of Oregon. The press lists the book as winner of the 2001 de la Torre Bueno Prize, given by the Dance Perspectives Foundation for the most distinguished book in dance scholarship.', m: 'Princeton, 2000', s: 'princeton' },
      { k: 'Pacific Northwest Ballet credits Doug Fullington and Marian Smith as historical advisers of its Giselle.', d: 'The company dates the production, Peter Boal’s, to 3 June 2011. Fullington and Smith later edited Adam’s score for Bärenreiter, and they write that no authentic edition of the score had been produced before it (Fullington and Smith, 2024).', m: '2011 and 2024', s: 'pnb' },
      { k: 'Hibberd gives Smith’s central argument: in the 1830s and 1840s the long partnership of opera and ballet at the Opéra had not yet ended.', d: 'In Smith’s account, audiences followed the conventions of both (Smith, 2000, pp. xiii–xiv, as cited in Hibberd, 2002, p. 228). Her second chapter sets out the family resemblance of the two genres (Smith, 2000, chapter 2, as cited in Hibberd, 2002, p. 230), and her fifth studies three works in which singers and dancers shared one drama: Auber’s La Muette de Portici (1828), Auber’s Le Dieu et la bayadère (1830) and Halévy’s La Tentation (1832) (Smith, 2000, chapter 5, as cited in Hibberd, 2002, pp. 232–233).', m: '1830s and 1840s', s: 'hibberd' },
      { k: 'Smith argues that a ballet-pantomime told its story largely through the orchestra.', d: 'In her account its mime music could set a mood, sketch a character, imitate noises, quote national tunes and bring back recurring motifs (Smith, 2000, chapter 1, as cited in Hibberd, 2002, p. 229). Smith describes the air parlant, a “speaking tune”: a few bars of a song or opera air that the audience knew, whose unsung words explained the action on stage (Smith, 2000, chapter 1, as cited in Hibberd, 2002, p. 229).', m: 'Air parlant', s: 'hibberd' },
      { k: 'In her last chapter, Smith suggests that the first Giselle behaved much more like an opera than most of today’s productions would lead one to guess.', d: 'Smith observes that one would not guess from most of today’s productions how much the original Giselle behaved like opera (Smith, 2000, p. 167, as cited in Hibberd, 2002, p. 234). In Hibberd’s summary of Smith, today’s productions cut mime and action scenes, let the speaking tunes slip by unnoticed and put the dancer’s virtuosity above the plot (Hibberd, 2002, p. 234).', m: 'The first Giselle', s: 'hibberd' },
      { k: 'Maribeth Clark’s review lists Smith’s evidence: rehearsal and performance scores, libretti, production books, costume lists and sketches.', d: 'Clark calls the chapter on ballet-pantomime and silent language perhaps the book’s most intriguing (Clark, 2001, p. 191). Smith’s book prints the 1841 libretto of Gautier and Saint-Georges on pages 227 to 238, which Dawn Urista uses for the synopsis in her 2011 thesis (Urista, 2011, pp. 12–13).', m: 'Clark, 2001', s: 'clark' },
      { k: 'Smith has returned to Giselle in several further studies.', d: 'In Dance Chronicle she published “What killed Giselle?” (1990), “The earliest Giselle? A preliminary report on a St. Petersburg manuscript” (2000) and “Beyond the veil: Giselle revealed” (2010). With Doug Fullington she wrote “Recréer Petipa: Giselle et Paquita” (2016) and the book Five Ballets from Paris and St. Petersburg (Oxford University Press, 2024), with chapters on Giselle in Paris and Lyon and on its journey from Paris to St Petersburg and back. In the publisher’s abstract, the authors draw on archival documents to give scene-by-scene descriptions of the action and dancing.', m: 'Further reading', s: 'five' },
      { k: 'Princeton University Press quotes reviewers on what Ballet and Opera in the Age of Giselle offers.', d: 'Giannandrea Poesio of the University of Surrey writes that Smith’s views “show unknown facets of the Romantic ballet”, and M. Lignana Rosenberg in Opera News calls the book a “meticulously documented study”. In the press’s description, Smith begins by showing how gestures were encoded in the musical language of ballet and opera, and traces the gradual “divorce” of the two arts through sources that include a little-known rehearsal score for Giselle.', m: 'Further reading', s: 'princeton' },
    ], s: ['princeton', 'pnb', 'takte', 'smith2000', 'hibberd', 'clark', 'urista', 'smith1990', 'smith2000dc', 'smith2010', 'recreer', 'five'] },
  { id: 'mime', name: 'Ballet mime', sub: 'Gestures that stand for words', kicker: 'The silent language · Giselle, 1841',
    lede: 'Giselle belonged in 1841 to the genre of ballet-pantomime, and much of its story is still told in a code of conventional gestures that dancers learn as a vocabulary.',
    p: [
      { k: 'In the nineteenth century, according to a Numeridanse dossier on pantomime, ballet mime became codified into a set of defined gestures passed on to later generations.', d: 'The dossier traces the genre to Jean-Georges Noverre, who theorised the ballet d’action in his Lettres sur la danse of 1760, and notes that Marius Petipa’s ballets later favoured virtuosity over expressiveness.', m: 'Nineteenth century', s: 'numeridanse' },
      { k: 'When Giselle opened at the Paris Opéra in 1841, it was billed as a ballet-pantomime, the Royal Ballet and Opera notes.', d: 'In its account the genre, also known as ballet d’action, emerged in eighteenth-century France and told its story through the performers’ bodies, gestures and facial expressions. Pacific Northwest Ballet writes that nearly half of Giselle is made up of action and pantomime scenes.', m: 'Paris, 1841', s: 'rbo' },
      { k: 'Many conventional gestures stand for single words.', d: 'A mime vocabulary from Pittsburgh Ballet Theatre gives “marry” as pointing to the ring finger, “dance” as circling the hands overhead, “love” as both hands on the heart and “die” as crossed arms with the hands in fists. The same sheet gives “I” as pointing to oneself, “beautiful” as circling the face with the hand and “cry” as a gesture with the fingers from the eyes.', m: 'The vocabulary', s: 'pbt' },
      { k: 'In the Royal Ballet and Opera’s account, Giselle uses such signs.', d: 'She points to her finger to say that she is engaged to be married, rolls her hands above her head to show her love of dancing and clasps her hands to her chest to show her love for Albrecht. The same guide calls Berthe’s legend of the Wilis the longest narrative mime passage in the ballet.', m: 'Act I', s: 'rbo' },
      { k: 'Berthe’s warning is written out in the 1842 rehearsal score known as the Titus manuscript, which Doug Fullington quotes in Macaulay’s questions on Giselle.', d: 'There Berthe tells the villagers that at night the earth opens, phantoms in shrouds with wings on their backs come out, and they force those they meet to dance till death. In the Stepanov notation of about 1899 to 1903, Fullington reports, the mother says: “You dance, you die.”', m: 'Titus, 1842', s: 'mac' },
      { k: 'Some passages in the old sources call for gestures outside the usual vocabulary.', d: 'For Pacific Northwest Ballet’s 2011 production, Marian Smith writes, the dancer and historian Lisa Arkin devised such gestures, as when Giselle tells Albrecht at the end of Act II to forget her and go to the one he must marry. Macaulay recalls that in 1960 Tamara Karsavina taught the Royal Ballet the full mime she had known Berthe perform, and that the company has kept it since reviving the scene in 1980.', m: '2011', s: 'pnb' },
    ], s: ['rbo', 'pbt', 'pnbmime', 'mac', 'pnb', 'numeridanse'] },
  { id: 'claque', name: 'The claque', sub: 'Organised applause at the Opéra', kicker: 'The auditorium · Paris, 1830s to 1850s',
    lede: 'Clarisse Chabernaud traces how applause was organised and paid for in the Paris theatres from about 1830.',
    p: [
      { k: 'Around 1830, according to Chabernaud, every Paris theatre had a chef de claque, the leader of its hired applauders.', d: 'Her entry appears in the Publictionnaire, a French dictionary of audiences. In the subsidised theatres, she writes, quoting Paul Ginisty (1898), he was a salaried employee, paid by the year and at the disposal of the management.', m: 'Around 1830', s: 'chabernaud' },
      { k: 'At the Opéra, in Chabernaud’s account, the claque was run by Auguste Levasseur.', d: 'Louis Véron, director of the Opéra from 1831 to 1835, describes him in his memoirs as acting “like a general”. On first nights, Véron writes, Auguste had ten lieutenants, each in charge of a group, and his “army” entered before the public.', m: 'Opéra, 1831 to 1835', s: 'chabernaud' },
      { k: 'Véron writes that he and Auguste went through each new work scene by scene the night before its premiere.', d: 'Véron also required Auguste to attend every dress rehearsal of a new work, by his own account. According to Véron, several established dancers paid Auguste a pension, and a debut brought him gratuities from the dancer’s family or protectors.', m: 'Véron’s memoirs', s: 'chabernaud' },
      { k: 'In Louis Castel’s memoirs of a claqueur (1829), the “dames-claques” were women in the audience whose task was to cry and sigh at moving passages.', d: 'Castel calls the task “faire le mouchoir”.', m: 'Castel, 1829', s: 'chabernaud' },
      { k: 'In 1858 Théophile Gautier, co-author of the libretto of Giselle, defended the claque.', d: 'Gautier wrote that the claqueur made performances lively and gave heart to the trembling young lead and the debutante.', m: '1858', s: 'chabernaud' },
      { k: 'In 1853, Chabernaud writes, Auguste Romieu of the Ministry of the Interior abolished the claque in the subsidised theatres of Paris, and the ban did not last a week.', d: 'The historian F. W. J. Hemmings, as she cites him, gives the reason: when Napoléon III came to the Comédie-Française, nobody applauded. For the end of the claque late in the century, Hemmings points to the new habit of darkening the auditorium during the play, made easier by electric light, since claqueurs had to keep an eye on their leader.', m: '1853', s: 'chabernaud' },
    ], s: ['chabernaud'] },
  { id: 'dance-mania', name: 'Dancing to death', sub: 'The dancing plagues and the Wilis', kicker: 'The Rhineland and Strasbourg, 1518',
    lede: 'Alastair Macaulay suggests that Giselle’s love of dancing has a precedent in the dance plagues of the Rhineland, where, the chronicles report, people danced for days and some died.',
    p: [
      { k: 'The Wilis rise after the midnight hour to dance men to death, Alastair Macaulay writes.', d: 'In his account Saint-Georges added to Act I the idea that Giselle in life was already mad about dancing.', m: 'Act I', s: 'mac' },
      { k: 'Heine’s legend, the source of the Wilis, already gives them a love of dancing.', d: 'In Elementargeister he places the tale in a part of Austria and calls it Slavic in origin. In his telling the dead brides keep in their dead hearts and feet the love of dancing they could not satisfy in life, and at midnight they dance any young man they meet until he falls dead (Heine, 1837, pp. 170–171).', m: 'Heine, 1837', s: 'heine' },
      { k: 'Macaulay suggests that Saint-Georges did not conjure the idea from thin air.', d: 'He points to the fatal dance mania of the Rhineland in the late Middle Ages. Macaulay offers the link as a suggestion and cites no document that ties it to the libretto.', m: 'Late Middle Ages', s: 'mac' },
      { k: 'Macaulay names John Waller’s The Dancing Plague (2009) and Lincoln Kirstein’s Dance, a Short History (1934).', d: 'Waller’s book was printed in the United Kingdom as A Time to Dance, a Time to Die. Kirstein’s examples, Macaulay notes, go back at least to 1013, and Kirstein treats such outbreaks as part of the medieval Dance of Death.', m: '2009 and 1934', s: 'mac' },
      { k: 'Marian Smith, answering Macaulay, gives a theatrical reason for Giselle’s dancing.', d: 'In her answer every dancing character at the Paris Opéra of the time danced for a reason, so Gautier created a heroine who loved to dance and did so at every chance, and the Wilis are ghosts whose nature drives them to the dance. Macaulay adds two earlier comic ballets about dance-mania: Vincenzo Galeotti’s The Whims of Cupid and the Dancing Master (1786) and Pierre Gardel’s La Dansomanie (1800).', m: 'Paris Opéra', s: 'mac' },
      { k: 'In Strasbourg, Ned Pennant-Rea writes, the outbreak began with one woman, Frau Troffea.', d: 'In his account Paracelsus and several chronicles agree that she started dancing in the street on 14 July 1518 apparently with no music. Pennant-Rea cites the Imlin family chronicle, which records four hundred citizens caught up within a month.', m: '14 July 1518', s: 'pdr' },
      { k: 'The council set up platforms and paid musicians, and in Pennant-Rea’s account more people were drawn in.', d: 'The council acted on the physicians’ advice that the dancers must dance themselves free of it. The platforms stood in the horse and grain markets of Strasbourg.', m: 'Strasbourg, 1518', s: 'pdr' },
      { k: 'John Waller, writing in Endeavour in 2008, asks what could have driven as many as 400 people in Strasbourg to dance, in some cases to death.', d: 'In his abstract the chronicles agree that dozens died of exhaustion. In Pennant-Rea’s account of Waller’s book, bad harvests, political instability and the arrival of syphilis had caused extreme anguish, and a firm belief in a vengeful Saint Vitus let it take the form of dancing. Pennant-Rea also reports Waller’s finding that every European dancing plague between 1374 and 1518 occurred near Strasbourg.', m: 'Endeavour, 2008', s: 'waller2008' },
      { k: 'An astrological chronicle published in 1636, which Pennant-Rea quotes, reports that dancers died.', d: 'John Waller rejects the theory of ergot poisoning, Pennant-Rea reports, because ergot restricts blood flow to the limbs and a poisoned body could not have danced for days.', m: '1636', s: 'pdr' },
    ], s: ['mac', 'heine', 'pdr', 'waller2008'] },
  { id: 'world', name: 'Giselle around the world', sub: 'Argentina, Brazil, Taiwan, the Philippines', kicker: 'Readings outside Europe',
    lede: 'Reviews and theses from Argentina, Brazil, Taiwan and the Philippines read Giselle through gender, class and local stories.',
    p: [
      { k: 'Constanza Bertolini of La Nación asked what Giselle has to say hours before Women’s Day, in an Argentina that mourns femicides almost daily.', d: 'She was reviewing Jorge Amarante’s Giselle in Buenos Aires in March 2021. Bertolini notes that his version leaves out the nobility, though not the class difference, adds a hyper-religious mother and a pregnant Bathilde, and keeps Adam’s score.', m: 'Buenos Aires, 2021', s: 'lanacion' },
      { k: 'In Bertolini’s review, Amarante’s second act comes closer to horror than to fairy tale.', d: 'In her account the Wilis crawl, show a clenched fist and threaten to strangle.', m: 'Act II', s: 'lanacion' },
      { k: 'In Brazil, Klara Cruz de Oliveira describes staging Giselle’s Act I variation and then a re-reading of it.', d: 'Her 2023 final project for the dance degree at the Universidade do Estado do Amazonas discusses Akram Khan’s version and uses autoethnography as its method. Katia Aily Franco de Camargo, writing in 2012 in Odisseia, a language and literature journal of the Universidade Federal do Rio Grande do Norte, reads Giselle against the “double revolution”, French and industrial, of the nineteenth century.', m: '2023 and 2012', s: 'uea' },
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
      { k: 'Suicide: the article sets two of Gautier’s accounts side by side.', d: 'In the libretto her mother takes the sword away and grief and dancing exhaust Giselle’s strength; in a letter to Heine, as the authors cite it, she dies on the point of Albrecht’s sword. They argue that her grave in the forest, outside consecrated ground, is a strong argument for suicide, and note that productions differ: in one she stabs herself, in another the sword is taken from her first.', m: 'Wainwright and Williams', s: 'wainwright' },
      { k: 'Asylum: in Mats Ek’s version the second act becomes a psychiatric asylum.', d: 'Giselle joins the mad Wilis under the watch of nurses.', m: 'Cullberg Ballet, 1982', s: 'numeridanse' },
      { k: 'Broken heart: a 2017 essay offers stress cardiomyopathy as a modern medical explanation for Giselle’s sudden death.', d: 'The syndrome, also called “broken-heart” syndrome, was described in a Japanese population in the 1990s and named takotsubo. The essay offers it, and hypertrophic cardiomyopathy, as plausible explanations.', m: 'Boyle, 2017', s: 'boyle' },
    ],
    q: [
      'Whether the libretto already speaks in medical terms is the next text to check, in Gautier’s own French. It names the exhaustion and a heart that often pains her; in Gautier’s letter after the premiere, Albrecht turns the blade aside, yet ‘the blow has reached the heart’.',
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
// A block may carry a quotation, q: { lang, text, tr, cite }, its lines split by \n.
const lines = (s) => String(s).split('\n').map(t).join('<br>');
const quote = (q) => q ? `<blockquote class="st-q"><p${q.lang ? ` lang="${esc(q.lang)}"` : ''}>${lines(q.text)}</p>${q.tr ? `<p>${lines(q.tr)}</p>` : ''}${q.cite ? `<footer>${t(q.cite)}</footer>` : ''}</blockquote>` : '';
const block = (x) => typeof x === 'string' ? `<div class="st-b"><p>${t(x)}</p></div>`
  : `<div class="st-b"><p><strong>${t(x.k)}</strong> ${t(x.d || '')}</p>${quote(x.q)}${x.m || x.s ? `<p class="st-m">${x.m ? `<b>${t(x.m)}</b>` : ''}${x.s && SRC[x.s] ? `<a href="${esc(SRC[x.s].u)}" target="_blank" rel="noopener">${t(SRC[x.s].short || SRC[x.s].t)}${NB}↗</a>` : ''}</p>` : ''}</div>`;
const SETS = { giselles: { list: GISELLES, head: UI.foyerHead, label: UI.giselles }, behind: { list: BEHIND, head: UI.archiveHead, label: UI.behind }, primary: { list: PRIMARY, head: UI.primaryHead, label: UI.primary } };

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
  root.querySelector('.vs-close').textContent = set !== 'giselles' ? UI.backArchive : UI.close;
  root.querySelector('.st-head').textContent = SETS[set].head.replace(/ /g, ' ');
  root.querySelector('.vs-toc ol').innerHTML = L.map((x, k) => `<li><button type="button" data-i="${k}"${k === idx ? ' aria-current="true"' : ''}>${t(x.name)} <span>${t(x.sub)}</span></button></li>`).join('');
  const img = d.img ? `<figure class="st-fig"><img src="archive/${esc(d.img.f)}" alt="${esc(d.img.alt)}" loading="lazy"><figcaption>${t(d.img.cap)}</figcaption></figure>` : '';
  p.innerHTML = `<p class="vs-k">${t(d.kicker)}</p><h2 id="st-h" tabindex="-1">${t(d.name)}</h2>
    ${d.hyp ? `<p class="hy-tag">${UI.hypothesis}</p>` : ''}${d.lede ? `<p class="st-lede">${t(d.lede)}</p>` : ''}${d.hyp ? `<h3 class="hy-h">${UI.evidence}</h3>` : ''}<div class="st-prose">${d.p.map(block).join('')}</div>${img}
    ${d.q ? `<div class="hy-q"><h3 class="hy-h">${UI.open}</h3><ul>${d.q.map((x) => `<li>${t(x)}</li>`).join('')}</ul></div>` : ''}
    <div class="vs-foot st-foot"><h3>${UI.sources}</h3><ul class="lc-src">${srcList(d.s).map((w) => `<li><a href="${esc(w.u)}" target="_blank" rel="noopener">${t(w.t)}${NB}↗</a></li>`).join('')}</ul></div>`;
  p.classList.remove('lc-enter'); void p.offsetWidth; p.classList.add('lc-enter');
  root.querySelector('.vs-pos').textContent = `${idx + 1} / ${L.length}`;
  if (set !== 'giselles' && pushed) { history.replaceState(history.state, '', `#essay-${d.id}`); told(); }   // the address follows the essay on screen
  root.scrollTop = 0;
  if (focus) root.querySelector('#st-h').focus({ preventScroll: true });
}
// pushState and replaceState fire no event of their own; the site frame (js/nav-frame.js) listens for this one
// so the address bar and breadcrumb follow the essay window.
const told = () => dispatchEvent(new Event('wv-address'));
export function openStory(which, id, from) {
  set = which; lastFocus = from || document.activeElement;
  if (!root) build();
  root.hidden = false;
  // An essay gets its own step in the browser history, so the back button returns to the Archive.
  if (set !== 'giselles' && location.hash !== `#essay-${id}`) { history.pushState(history.state, '', `#essay-${id}`); pushed = true; told(); }
  show(Math.max(0, SETS[set].list.findIndex((x) => x.id === id)), true);
}
// Back from an essay: the history step is gone, so the window closes without moving history again.
addEventListener('popstate', () => { if (root && !root.hidden && pushed && !/^#essay-/.test(location.hash)) { pushed = false; close(); } });
function close() {
  if (pushed) { pushed = false; history.back(); }   // the Close button undoes the essay's history step
  else if (/^#essay-/.test(location.hash)) { history.replaceState(history.state, '', '#archive'); told(); }
  root.hidden = true; root.querySelector('.vs-panel').replaceChildren(); if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); }
export function initStories(giselleList, behindList, primaryList, hypoList) {
  const fill = (el, which, keep = () => true) => {
    if (!el) return;
    const L = SETS[which].list.filter(keep);
    el.innerHTML = L.map((x) => `<li><button type="button" data-st="${x.id}"><b>${t(x.name)}</b> <span>${t(x.sub)}</span></button></li>`).join('');
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-st]'); if (b) openStory(which, b.dataset.st, b); });
  };
  fill(giselleList, 'giselles');
  // Essays retell the sources; hypotheses (hyp: true) draw new conclusions, so they get their own list.
  if (hypoList) { fill(behindList, 'behind', (x) => !x.hyp); fill(hypoList, 'behind', (x) => !!x.hyp); } else fill(behindList, 'behind');
  fill(primaryList, 'primary');
}
