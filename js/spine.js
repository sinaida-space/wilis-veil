// The story spine (comment 91): key moments of the 1841 libretto, picked by this guide for comparison (the libretto
// itself runs in scènes, see js/contexts.js), and the turns later versions take at each moment. Every turn is a
// sentence that the text it cites states; the version ids are those of js/versions.js. A version not named at a
// moment means only that the sources this guide holds do not record a change there.

const S = {
  gautier: { t: 'Gautier and Saint-Georges, Giselle, libretto (1841), as reprinted in Gautier, Théâtre (1882), French Wikisource', u: 'https://fr.wikisource.org/wiki/Giselle' },
  letter: { t: 'Gautier, letter to Heine on Giselle (La Presse, 5 July 1841), in Histoire de l’art dramatique en France, vol. 2 (1858), pp. 133 to 142, Internet Archive', u: 'https://archive.org/details/histoiredelartdr02gautuoft/page/133' },
  mac: { t: 'Macaulay, Giselle: Ninety-Seven Questions, with Hundreds of Answers', u: 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers' },
  ps: { t: 'Petipa Society, Giselle', u: 'https://petipasociety.com/giselle' },
  goldner: { t: 'Goldner, N. (1982, November 18), Messing up a classic, The Christian Science Monitor', u: 'https://www.csmonitor.com/1982/1118/111803.html' },
  kisselgoff: { t: 'Kisselgoff, A. (1982, November 10), Ballet: Cullberg ‘Giselle’, The New York Times', u: '' },
  parry: { t: 'Parry, J. (2020), Dance Theatre of Harlem, Creole Giselle, Dancetabs', u: 'https://dancetabs.com/2020/06/dance-theatre-of-harlem-creole-giselle-streamed-archive-recording-of-1987-performance/' },
  eifman: { t: 'Eifman Ballet, Red Giselle (official)', u: 'https://eifmanballet.com/performances/5' },
  enb: { t: 'English National Ballet, five things to know about Akram Khan’s Giselle (official)', u: 'https://www.ballet.org.uk/blog/five-things-you-should-know-about-akram-khans-giselle/' },
  btgKhan: { t: 'British Theatre Guide, Akram Khan’s Giselle', u: 'https://www.britishtheatreguide.info/reviews/akram-khan-s-gi-sadlers-well-13728' },
  akc: { t: 'Akram Khan Company, Giselle synopsis', u: 'https://www.akramkhancompany.net/article/giselle-synopsis/' },
  btgMasilo: { t: 'Liber, V., Dada Masilo’s Giselle, British Theatre Guide', u: 'https://www.britishtheatreguide.info/reviews/dada-masilo-s-g-dance-consortiu-18243' },
  harss: { t: 'Harss, M. (2019, November 24), Bolshoi Ballet, Giselle, Dancetabs', u: 'https://dancetabs.com/2019/11/bolshoi-ballet-giselle-ratmansky-premiere-moscow/' },
  vass: { t: 'Vass-Rhee, F., Reconciling Giselle, Kent Academic Repository', u: 'https://kar.kent.ac.uk/66298/' },
  tome: { t: 'Tomé, L. (2025), Alicia Alonso’s Giselle, Smith ScholarWorks', u: 'https://scholarworks.smith.edu/dance_books/1/' },
  lifarF: { t: 'Fondation Serge Lifar, the French period', u: 'https://www.sergelifar.org/en/biography/the-french-period/' },
  lifar42: { t: 'Lifar, S. (1942), Giselle, apothéose du ballet romantique, Paris: Albin Michel', u: '' },
  opera: { t: 'Opéra national de Paris, Giselle 2027 (official)', u: 'https://www.operadeparis.fr/en/season-26-27/ballet/giselle' },
  ina: { t: 'INA, Giselle de Mats Ek à l’Opéra de Paris, in French', u: 'https://fresques.ina.fr/en-scenes/fiche-media/Scenes00704/giselle-de-mats-ek-a-l-opera-de-paris.html' },
  khanProgramme: { t: 'Auckland Arts Festival (2018), Akram Khan’s Giselle, programme, p. 5 of the PDF', u: 'https://2018.aaf.co.nz/assets/2018-Documents/Giselle-ShowProgramme-WEB.pdf#page=5' },
  allen: { t: 'Allen, Z. (n.d.), Arthur Mitchell’s Dance Theatre of Harlem: The early years, Columbia University Libraries', u: 'https://exhibitions.library.columbia.edu/exhibits/show/mitchell/dance-theatre-of-harlem--compa/zita-allen' },
  crimson: { t: 'Fastenberg, A. (1984, November 7), Challenging the norms, The Harvard Crimson', u: 'https://thecrimson.com/article/1984/11/7/challenging-the-norms-pbtbhe-dance-theatre' },
  mead: { t: 'Mead, D. (2020, June 8), Dance Theatre of Harlem’s Creole Giselle, SeeingDance', u: 'https://www.seeingdance.com/dance-theatre-of-harlem-creole-giselle-08062020/' },
  kuznetsova: { t: 'Kuznetsova, T. (2019, November 15), Interview with Alexei Ratmansky on his Giselle, Kommersant Weekend, in Russian', u: 'https://www.kommersant.ru/doc/4149723' },
  mainiece: { t: 'Mainiece, V. (2020), Moscow Giselles, Vestnik of the Vaganova Academy, archived abstract in Russian', u: 'https://web.archive.org/web/20200928114958/https://vaganov.elpub.ru/jour/article/view/1415' },
  skeaping: { t: 'English National Ballet, Mary Skeaping’s research into recreating Giselle (official)', u: 'https://www.ballet.org.uk/blog/mary-skeapings-research-into-recreating-giselle/' },
};

export const BEATS = [
  { key: 'dance', title: 'She lives to dance', text: 'Giselle, a peasant girl in a German village, loves Loys, and after Loys, dancing is what she loves most in the world. Her mother warns her about the Wilis.', src: [S.gautier] },
  { key: 'lie', title: 'A duke in disguise', text: 'Albrecht, a duke engaged to Bathilde, courts her as the villager Loys.', src: [S.gautier] },
  { key: 'mask', title: 'The unmasking', text: 'Hilarion, the gamekeeper who loves her, proves who Loys really is.', src: [S.gautier] },
  { key: 'death', title: 'Madness and death', text: 'The truth breaks her mind and her heart. In the published libretto she takes up his sword and her mother takes it away; grief and dancing exhaust her strength, and she presses a hand to her heart, which often pains her. In Gautier’s letter after the premiere, Albrecht turns the blade aside, yet ‘the blow has reached the heart’.', src: [S.gautier, S.letter, S.mac] },
  { key: 'wilis', title: 'Among the Wilis', text: 'Myrtha, queen of the Wilis, calls the dead girl into the ring of brides who dance men to death. They waltz Hilarion to the edge of the lake, and he falls in.', src: [S.gautier] },
  { key: 'dawn', title: 'Dawn and forgiveness', text: 'Giselle shelters Albrecht at the cross. Myrtha orders her to dance. He leaves the cross, seizes the enchanted branch and dances with her until dawn saves him. He carries her away from the grave. She points him to Bathilde and disappears among the flowers.', src: [S.gautier] },
];

// Each turn's kind of change decides the side its thread leaves the braid on (js/braid-gl.js).
export const KINDS = [
  { key: 'world', name: 'Place and staging' },
  { key: 'people', name: 'Who they are' },
  { key: 'death', name: 'How she dies' },
  { key: 'end', name: 'How it ends' },
];

export const TURNS = [
  { beat: 'dance', v: 'ek', kind: 'people', text: 'In Nancy Goldner’s review, Giselle is a village eccentric in a beret, a pullover and bare feet.', src: [S.goldner] },
  { beat: 'dance', v: 'dth', kind: 'world', text: 'As Jann Parry reviews it, the village moves to pre-Civil War Louisiana, where Giselle does needlework to earn extra money.', src: [S.parry] },
  { beat: 'dance', v: 'eifman', kind: 'people', text: 'The heroine is the real ballerina Olga Spessivtseva, who lived through the revolution and emigrated.', src: [S.eifman] },
  { beat: 'dance', v: 'khan', kind: 'world', text: 'Giselle is one of the Outcasts, migrant workers who live by a huge wall.', src: [S.enb] },
  { beat: 'dance', v: 'masilo', kind: 'world', text: 'The village is in rural South Africa.', src: [S.btgMasilo] },
  { beat: 'dance', v: 'ratmansky', kind: 'people', text: 'In Marina Harss’s review, Giselle is healthy and at times mischievous.', src: [S.harss] },
  { beat: 'lie', v: 'lifar', kind: 'people', text: 'In Lifar’s own framing (quoted by the Fondation Serge Lifar), he wanted Albrecht to have an ideal, symbolised by his death for love.', src: [S.lifarF] },
  { beat: 'lie', v: 'alonso', kind: 'people', text: 'In a Cuban production account quoted by Lester Tomé, Albrecht stands for the court, “the exploiting classes”.', src: [S.tome] },
  { beat: 'lie', v: 'khan', kind: 'people', text: 'Albrecht is one of the Landlords, who own the factory.', src: [S.enb] },
  { beat: 'lie', v: 'ek', kind: 'people', text: 'INA describes Albrecht as a young dandy from the town, touched at last by the sincerity of her feelings.', src: [S.ina] },
  { beat: 'lie', v: 'dth', kind: 'people', text: 'Albrecht is renamed Albert. By the Creole customs behind the staging, the daughter of a recently freed slave could not marry the son of a family freed a century earlier.', src: [S.allen, S.crimson] },
  { beat: 'lie', v: 'masilo', kind: 'people', text: 'Vera Liber calls Albrecht a cheat whose duplicity shows in his false smile.', src: [S.btgMasilo] },
  { beat: 'lie', v: 'ratmansky', kind: 'people', text: 'Ratmansky says that at the start everyone has long known each other, and Giselle’s mother has seen the two together.', src: [S.kuznetsova] },
  { beat: 'lie', v: 'inger', kind: 'people', text: 'As announced, Giselle and Bathilde both love Albrecht, and jealousy and revenge run through both women.', src: [S.opera] },
  { beat: 'mask', v: 'alonso', kind: 'people', text: 'Tomé notes that the 1963 film makes Hilarion less of a brute blinded by jealousy.', src: [S.tome] },
  { beat: 'mask', v: 'ek', kind: 'people', text: 'In Anna Kisselgoff’s review, Hilarion, in a grey suit, dances Giselle’s big solo.', src: [S.kisselgoff] },
  { beat: 'mask', v: 'khan', kind: 'people', text: 'The British Theatre Guide describes Hilarion as a fixer, a go-between for the Landlords.', src: [S.btgKhan] },
  { beat: 'death', v: 'alonso', kind: 'death', text: 'As noted in Macaulay’s Q&A, she dies by the sword.', src: [S.mac] },
  { beat: 'death', v: 'skeaping', kind: 'death', text: 'According to English National Ballet, in 1971 her heart gives out from the shock, as Anna Pavlova played it.', src: [S.skeaping] },
  { beat: 'death', v: 'eifman', kind: 'death', text: 'The ballerina breaks down and ends up in a sanatorium.', src: [S.eifman] },
  { beat: 'death', v: 'dth', kind: 'death', text: 'In the 1987 recording reviewed by Jann Parry, Giselle dies by her lover’s swordstick.', src: [S.parry] },
  { beat: 'death', v: 'dawson', kind: 'death', text: 'In dramaturg Freya Vass-Rhee’s note, a shock exposes a weakness in a robust Giselle.', src: [S.vass] },
  { beat: 'death', v: 'khan', kind: 'death', text: 'In one critic’s reading, Hilarion kills her on the landlord’s order; the synopsis leaves what happens inside the crowd open.', src: [S.btgKhan, S.akc] },
  { beat: 'death', v: 'ek', kind: 'death', text: 'In INA’s account, Giselle does not die of love: she ends up in a psychiatric hospital.', src: [S.ina] },
  { beat: 'death', v: 'ratmansky', kind: 'death', text: 'In Macaulay’s Q&A, she throws herself on the sword, it is taken from her in time, and she dies of a broken heart.', src: [S.mac] },
  { beat: 'wilis', v: 'petipa', kind: 'world', text: 'According to the Petipa Society, the dances of the Wilis grow into an elaborate Grand Pas des Wilis.', src: [S.ps] },
  { beat: 'wilis', v: 'skeaping', kind: 'world', restored: true, text: 'As Macaulay notes, in 1971 a fugue for the Wilis from Adam’s score returns.', src: [S.mac] },
  { beat: 'wilis', v: 'ek', kind: 'world', text: 'In Goldner’s review and INA’s note, the graveyard becomes a mental institution where the Wilis are patients and Myrtha is their chief nurse.', src: [S.goldner] },
  { beat: 'wilis', v: 'pnb', kind: 'world', text: 'The grave has no cross; in Macaulay’s Q&A, Doug Fullington thinks it may also have been seen as too religious in Seattle.', src: [S.mac] },
  { beat: 'wilis', v: 'khan', kind: 'people', text: 'In the British Theatre Guide review, the Wilis are ghosts of factory workers seeking revenge who beat and stab Hilarion to death.', src: [S.btgKhan] },
  { beat: 'wilis', v: 'masilo', kind: 'people', text: 'In Vera Liber’s review, Myrtha is a sangoma, a healer, and the Wilis are spirit ancestors.', src: [S.btgMasilo] },
  { beat: 'wilis', v: 'dth', kind: 'world', text: 'In Mead’s review, the grave is an above-ground mausoleum in the swamps, and the Wilis wear pale mauve-grey silk.', src: [S.mead] },
  { beat: 'wilis', v: 'ratmansky', kind: 'world', text: 'In Violetta Mainiece’s account of the rehearsals, the great circling dance becomes a whirlpool that sucks in its victim.', src: [S.mainiece] },
  { beat: 'wilis', v: 'ratmansky', kind: 'world', restored: true, text: 'The long-lost fugue, in which the Wilis rush at Giselle and Albrecht by the cross, returns.', src: [S.mainiece] },
  { beat: 'dawn', v: 'petipa', kind: 'end', text: 'As cited in Macaulay’s Q&A, in the 1899 notation of the St Petersburg staging Albrecht collapses and dies.', src: [S.mac] },
  { beat: 'dawn', v: 'lifar', kind: 'end', text: 'In Lifar’s 1942 account of his staging, Bathilde and the hunters are cut and Albrecht ends as a spectre.', src: [S.lifar42] },
  { beat: 'dawn', v: 'ek', kind: 'end', text: 'In Kisselgoff’s review, Albrecht ends naked in the real world and Hilarion gives him a blanket.', src: [S.kisselgoff] },
  { beat: 'dawn', v: 'dth', kind: 'end', text: 'Parry sees forgiveness in Giselle’s face. Her lover ends the ballet alone at her tomb.', src: [S.parry] },
  { beat: 'dawn', v: 'masilo', kind: 'end', text: 'As Liber reviews the ending, there is no forgiveness in Giselle’s heart.', src: [S.btgMasilo] },
  { beat: 'dawn', v: 'khan', kind: 'end', text: 'In the programme’s synopsis, Giselle forgives Albrecht and the Wilis leave with her. He is left alone by the Wall.', src: [S.khanProgramme] },
  { beat: 'dawn', v: 'ratmansky', kind: 'end', text: 'Mainiece and Marina Harss describe Giselle urging Albrecht to marry, and the nobles arriving with Bathilde.', src: [S.mainiece, S.harss] },
];

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
