// Through the Veil: where each version stands, character by character. x and y are sides (1 or -1), or null where no
// source speaks to that axis. Every placement carries the sentence that justifies it and the sources behind it.
// Evidence base: studio/wilis-veil/spectra-draft.md (2026-12-02); every source below is listed on sources.html.
const W = (t, u) => ({ t, u });
const QA = W('Macaulay et al. (2020), Giselle: Ninety-Seven Questions, with Hundreds of Answers', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers');
const PS = W('Petipa Society, Giselle', 'https://petipasociety.com/giselle');
const DT = W('Dancetabs, Bolshoi Giselle review, 2019', 'https://dancetabs.com/2019/11/bolshoi-ballet-giselle-ratmansky-premiere-moscow/');
const MAI = W('Mainiece, V. (2020), Moscow Giselles, Vestnik of the Vaganova Academy, in Russian', 'https://vaganov.elpub.ru/jour/article/view/1415');
const KUZ = W('Kuznetsova, T. (2019), interview with the choreographer, Kommersant Weekend, in Russian', 'https://www.kommersant.ru/doc/4149723');
const LK = W('Liber, V. (2016), Akram Khan’s Giselle, British Theatre Guide', 'https://www.britishtheatreguide.info/reviews/akram-khan-s-gi-sadlers-well-13728');
const LM = W('Liber, V. (2019), Dada Masilo’s Giselle, British Theatre Guide', 'https://www.britishtheatreguide.info/reviews/dada-masilo-s-g-dance-consortiu-18243');
const HOM = W('Homans, J. (2019), Akram Khan remakes Giselle, The New Yorker', 'https://www.newyorker.com/magazine/2019/04/22/akram-khan-remakes-giselle');
const AKS = W('Akram Khan Company, Giselle synopsis', 'https://www.akramkhancompany.net/article/giselle-synopsis/');
const TOME = W('Tomé, L. (2025), Alicia Alonso’s Giselle, Smith ScholarWorks', 'https://scholarworks.smith.edu/dance_books/1/');
const PARRY = W('Parry, J. (2020), Dance Theatre of Harlem, Creole Giselle, Dancetabs', 'https://dancetabs.com/2020/06/dance-theatre-of-harlem-creole-giselle-streamed-archive-recording-of-1987-performance/');
const LIFAR = W('Fondation Serge Lifar, the French period', 'https://www.sergelifar.org/en/biography/the-french-period/');
const INA = W('INA, Giselle de Mats Ek à l’Opéra de Paris, in French', 'https://fresques.ina.fr/en-scenes/fiche-media/Scenes00704/giselle-de-mats-ek-a-l-opera-de-paris.html');
const GOLD = W('Goldner, N. (1982), Messing up a classic, The Christian Science Monitor', 'https://www.csmonitor.com/1982/1118/111803.html');

export const CHARACTERS = [
  { id: 'giselle', name: 'Giselle',
    note: 'The village girl who dies in Act I and stands between Albrecht and the Wilis in Act II. Alastair Macaulay saw a meek, penitential Giselle in Kirov performances of the 1980s; no version on this site is placed on that side by a source.',
    x: { lo: 'Meek', hi: 'Willful' }, y: { lo: 'Withholds forgiveness', hi: 'Forgives and saves him' },
    places: [
      { v: 'coralli', x: 1, y: 1, tag: 'libretto & 1860s notation', why: 'In Macaulay’s Q&A, Marian Smith reads Henri Justamant’s undated notation (usually placed in the 1860s) as showing a strong young woman who stands up to everyone, “willful, in fact”; the 1841 libretto has her hold back Myrtha’s arm and shield Albrecht until dawn.', src: [QA, PS] },
      { v: 'ratmansky', x: 1, y: 1, why: 'The Dancetabs review finds her not sickly, and rather mischievous. Mainiece writes that she saves and forgives the man who killed her.', src: [DT, MAI] },
      { v: 'khan', x: 1, y: 1, why: 'Liber writes that her defiant nature saves Albrecht. Homans writes that she forgives him and releases him.', src: [LK, HOM] },
      { v: 'masilo', x: null, y: -1, why: 'Liber writes that her Giselle has no forgiveness in her heart.', src: [LM] },
    ] },
  { id: 'albrecht', name: 'Albrecht',
    note: 'The nobleman who courts Giselle in disguise. The sources split on why he lies, and on whether the ballet lets him walk away.',
    x: { lo: 'Deceiver', hi: 'Sincere' }, y: { lo: 'Returns to his world', hi: 'Pays a price' },
    places: [
      { v: 'coralli', x: null, y: -1, why: 'As summarised in Macaulay’s Q&A, in the 1841 libretto he lives and reaches out a hand to Bathilde, while early scores have Giselle’s last gesture send him to marry her.', src: [QA] },
      { v: 'petipa', x: null, y: 1, why: 'As reported in Macaulay’s Q&A and the Petipa Society chronology, in the Stepanov notation of 1899 Albrecht dies, found by his squire.', src: [QA, PS] },
      { v: 'lifar', x: 1, y: 1, why: 'In Lifar’s own account (quoted by the Fondation Serge Lifar), he wanted to give Albrecht an ideal, with his death for love as its symbol.', src: [LIFAR] },
      { v: 'alonso', x: -1, y: null, why: 'Tomé records a Cuban rehearsal backstory in which the duke fixes on Giselle as a target for seduction, quoting a production account of Albrecht as “lies and deceit”.', src: [TOME] },
      { v: 'ek', x: -1, y: null, why: 'INA describes a man of the town who seduces a country girl for amusement, until the sincerity of her feelings touches him.', src: [INA] },
      { v: 'dth', x: -1, y: null, why: 'Parry calls him a practised philanderer in Act I, truly repentant in Act II.', src: [PARRY] },
      { v: 'khan', x: null, y: 1, why: 'The company synopsis leaves him alone by the Wall, an outcast from his own community.', src: [AKS] },
      { v: 'masilo', x: -1, y: null, why: 'Liber calls him a cheat whose duplicity shows in his false smile.', src: [LM] },
      { v: 'ratmansky', x: null, y: -1, why: 'Mainiece and Dancetabs describe Giselle urging him to marry, and the nobles arriving with Bathilde.', src: [MAI, DT] },
    ] },
  { id: 'hilarion', name: 'Hilarion',
    note: 'The gamekeeper who loves Giselle and exposes Albrecht. Scholars such as Smith and Fullington contrast later villainous traditions with warmer readings in the early documents.',
    x: { lo: 'Villain', hi: 'Sympathetic' }, y: { lo: 'Of the village', hi: 'Serves the powerful' },
    places: [
      { v: 'coralli', x: 1, y: -1, why: 'In Macaulay’s Q&A, Smith finds him somewhat sympathetic, confused and heartbroken in the manuscripts, while Fullington reads him as an upstanding citizen and community leader.', src: [QA] },
      { v: 'alonso', x: 1, y: -1, why: 'Tomé records the 1963 film making him human, a man of flesh and bone, close to the exploited classes.', src: [TOME] },
      { v: 'khan', x: -1, y: 1, why: 'The company calls him a shape-changing fixer who trades with the Landlords; Liber calls him their go-between.', src: [AKS, LK] },
      { v: 'masilo', x: -1, y: null, why: 'Liber counts both Hilarion and Albrecht among Giselle’s betrayers.', src: [LM] },
    ] },
  { id: 'bathilde', name: 'Bathilde',
    note: 'Albrecht’s fiancée, who meets Giselle in Act I. Scholars reading the 1841 libretto and early scores find more warmth in her than in many later stagings.',
    x: { lo: 'Haughty or hostile', hi: 'Kind to Giselle' }, y: { lo: 'Gone after Act I', hi: 'Back for him at dawn' },
    places: [
      { v: 'coralli', x: 1, y: 1, why: 'As noted in Macaulay’s Q&A and the Petipa Society account, the libretto calls her “good and generous” and has her weep at Giselle’s death, while the 1842 score brings her back at dawn to take Albrecht back.', src: [QA, PS] },
      { v: 'petipa', x: 1, y: null, why: 'In Macaulay’s Q&A, Fullington notes she is called “Duchess” in the Stepanov notation, friendly and kind.', src: [QA] },
      { v: 'ratmansky', x: 1, y: 1, why: 'The choreographer told Kuznetsova that his Bathilde stays and weeps when Giselle dies; Mainiece describes the nobles returning with her at the end.', src: [KUZ, MAI] },
      { v: 'dth', x: -1, y: null, why: 'Parry writes that Bathilde and her retinue behave as though they are superior beings.', src: [PARRY] },
      { v: 'masilo', x: -1, y: null, why: 'Liber writes that she smashes Giselle in the face.', src: [LM] },
    ] },
  { id: 'myrtha', name: 'Myrtha',
    note: 'The Queen of the Wilis. Across the contemporary reworkings gathered here, grounding the Wilis in a specific social setting often gives Myrtha a role in this world.',
    x: { lo: 'Queen of the dead', hi: 'A role in this world' }, y: { lo: 'Imperious, unbending', hi: 'Many-sided, once a victim' },
    places: [
      { v: 'coralli', x: -1, y: 1, why: 'In Macaulay’s Q&A, Smith describes her as a multifaceted figure close to nature, and Fullington urges playing her duality alongside her dread.', src: [QA] },
      { v: 'alonso', x: null, y: -1, why: 'Tomé records harder steps to enhance the role, and her power and imperiousness.', src: [TOME] },
      { v: 'ek', x: 1, y: null, why: 'INA’s archive note records that the chief nurse of the institution stands for Myrtha.', src: [INA, GOLD] },
      { v: 'dth', x: null, y: -1, why: 'Parry describes Myrta as imperious, strong and solid.', src: [PARRY] },
      { v: 'khan', x: -1, y: -1, why: 'The company synopsis makes her queen of the ghosts of factory workers seeking revenge; Liber writes that she reigns over the Wilis.', src: [AKS, LK] },
      { v: 'masilo', x: 1, y: -1, why: 'Liber describes her as a sangoma, a traditional healer, and ends the ballet with justice and Myrtha satisfied.', src: [LM] },
      { v: 'ratmansky', x: null, y: -1, why: 'Mainiece reports the choreographer reminding the cast that the Wilis are terrible pagan beings, bound to earth by hatred.', src: [MAI] },
    ] },
  { id: 'berthe', name: 'Berthe',
    note: 'Giselle’s mother, who warns her about the Wilis in Act I. Whether she tells that legend at all is a choice each staging makes.',
    x: { lo: 'Protects her', hi: 'Part of the harm' }, y: { lo: 'No Wili legend', hi: 'Tells the Wili legend' },
    places: [
      { v: 'coralli', x: -1, y: 1, why: 'As discussed in Macaulay’s Q&A, in the libretto she mimes the dead who rise to dance and holds Giselle at her death, and Smith highlights her protective attitude.', src: [QA] },
      { v: 'wright', x: null, y: 1, why: 'Macaulay records the full mime back at the Royal Ballet from 1960, and kept in this production.', src: [QA] },
      { v: 'dth', x: null, y: -1, why: 'Parry writes that the mime sequences stay, apart from Berthe’s warning.', src: [PARRY] },
      { v: 'masilo', x: 1, y: null, why: 'Liber writes that she strips and beats her daughter, “so no support there”.', src: [LM] },
    ] },
];
// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
