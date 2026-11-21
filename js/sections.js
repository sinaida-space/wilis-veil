// Room texts for the Salle Le Peletier theatre (pass 20C).
// Every claim carries its sources. Wikipedia entries are flagged "secondary".

const S = {
  opera: { t: "Opéra national de Paris, “Salle Le Peletier”", u: "https://www.operadeparis.fr/en/about/history/salle-le-peletier" },
  opera19: { t: "Opéra national de Paris, “The Paris Opera in the 19th century”", u: "https://www.operadeparis.fr/en/about/history/the-paris-opera-in-the-19th-century" },
  operaFocus: { t: "Opéra national de Paris, “The Le Peletier Opera, the home of grand opera”", u: "https://www.operadeparis.fr/en/visits/exhibitions/grand-opera-1828-1867-history-made-spectacular/focus-the-le-peletier-opera-the-home-of-grand-opera" },
  veron: { t: "Opéra national de Paris, “Louis-Désiré Véron”", u: "https://www.operadeparis.fr/en/about/history/louis-desire-veron-1798-1867" },
  donnet: { t: "Alexis Donnet, Architectonographie des théâtres de Paris, entry “Théâtre de l’Opéra” (Internet Archive)", u: "https://archive.org/details/architectonograp02donn" },
  wikiPel: { t: "Wikipedia, “Salle Le Peletier” (secondary; cites Barbier 1995, Mead 1991, Pitou, Simeone 2000)", u: "https://en.wikipedia.org/wiki/Salle_Le_Peletier" },
  wikiGis: { t: "Wikipedia, “Giselle” (secondary; cites Smith 2000, Guest 2008, Beaumont 1944)", u: "https://en.wikipedia.org/wiki/Giselle" },
  rbo: { t: "Royal Ballet and Opera, “Ballet essentials: Giselle”", u: "https://www.rbo.org.uk/ballet-essentials-giselle" },
  petipa: { t: "Petipa Society, Giselle", u: "https://petipasociety.com/giselle" },
  playbill: { t: "Playbill, “The Poetry of Ballet”", u: "https://playbill.com/article/the-poetry-of-ballet" },
  lami: { t: "NYPL, Foyer des acteurs à l’Opéra, after Eugène Lami, 1845", u: "https://digitalcollections.nypl.org/items/8e0671f0-07c6-0133-5ebb-58d385a7b928" },
  survey: { t: "Survey of London vol. 35, “Covent Garden Theatre and the Royal Opera House: Buildings”, pp. 86 to 108", u: "https://www.british-history.ac.uk/survey-london/vol35/pp86-108" },
  bayreuth: { t: "Bayreuther Festspiele, history", u: "https://www.bayreuther-festspiele.de/en/about/history/" },
  timeout: { t: "Time Out Amsterdam, Nationale Opera & Ballet", u: "https://www.timeout.com/amsterdam/music/nationale-opera-ballet" },
  gaAms: { t: "Google Arts & Culture, “The auditorium”, Dutch National Opera & Ballet", u: "https://artsandculture.google.com/asset/the-auditorium/1AFXCdHFX3JtPg" },
  eArch: { t: "e-architect, Waterlooplein Amsterdam, the opera and city hall building (secondary)", u: "https://www.e-architect.com/amsterdam/waterlooplein" },
  bolshoi: { t: "Bolshoi Theatre, “The building”", u: "https://bolshoi.ru/en/about/building" },
  garnierPdf: { t: "Opéra national de Paris, Palais Garnier visitor document", u: "https://res.cloudinary.com/opera-national-de-paris/image/upload/v1648137447/Palais_Garnier_BAT_HD_yzex20.pdf" },
  leroux: { t: "Gaston Leroux, Le Fantôme de l’Opéra, Project Gutenberg", u: "https://www.gutenberg.org/ebooks/62215" },
  sylphide: { t: "Wikipedia, “La Sylphide” (secondary)", u: "https://en.wikipedia.org/wiki/La_Sylphide" },
  daniels: { t: "Barry V. Daniels, “Ciceri and Daguerre, set designers for the Paris Opera, 1820 to 1822”, Theatre Survey, 1981", u: "https://cambridge.org/core/journals/theatre-survey/article/ciceri-and-daguerre-set-designers-for-the-paris-opera-18201822/312D806663F3193B59867C2C02768835" },
  princeton: { t: "Princeton University Library, Graphic Arts, “Pierre-Luc-Charles Cicéri”", u: "https://graphicarts.princeton.edu/2013/10/08/pierre-luc-charles-ciceri-1782-1868" },
  skeaping: { t: "Royal Academy of Dance, “Mary Skeaping and her research into recreating Giselle”", u: "https://www.ballet.org.uk/blog/mary-skeapings-research-into-recreating-giselle/" },
  smith: { t: "Marian Smith, Ballet and Opera in the Age of Giselle, Princeton University Press, 2000", u: "https://www.jstor.org/stable/j.ctt13x0rcw" },
  livry: { t: "Wikipedia, “Emma Livry” (secondary; cites Roger Williams, Gaslight and Shadow, 1957)", u: "https://en.wikipedia.org/wiki/Emma_Livry" },
  livryRev: { t: "Chloé d’Arcy, “Emma Livry brûlée à l’Opéra”, Romantisme no. 193 (abstract)", u: "https://revues.armand-colin.com/lettres-langues/romantisme/romantisme-ndeg193-32021/emma-livry-brulee-lopera-evenement-mediatique-judiciaire-1862-1875" },
  adam: { t: "Wikipedia, “Adolphe Adam” (secondary; cites Forbes in Grove, Pougin 1877)", u: "https://en.wikipedia.org/wiki/Adolphe_Adam" },
  pnb: { t: "Pacific Northwest Ballet, “A History of Giselle”", u: "https://www.pnb.org/?p=12806" },
  qb: { t: "Queensland Ballet, “The music of Giselle”", u: "https://www.queenslandballet.com.au/news/the-music-of-giselle" },
  guest: { t: "Ivor Guest, The Romantic Ballet in Paris, Dance Books, 2008, p. 149 (as cited by Wikipedia, “Giselle”)", u: "https://en.wikipedia.org/wiki/Giselle#Choreography" },
  lifarBook: { t: "Serge Lifar, Giselle, apothéose du ballet romantique, Albin Michel, 1942 (paraphrased)", u: "sources.html" },
  webster: { t: "Wikipedia, “Clara Vestris Webster” (secondary)", u: "https://en.wikipedia.org/wiki/Clara_Vestris_Webster" },
  websterSpec: { t: "The Spectator, 21 December 1844, on Clara Webster", u: "https://archive.spectator.co.uk/article/21st-december-1844/9/the-sudden-and-cruel-fate-of-clara-webster-wrapt-i" },
  rballet: { t: "Wikipedia, “Romantic ballet” (secondary)", u: "https://en.wikipedia.org/wiki/Romantic_ballet" },
  pointe: { t: "Wikipedia, “Pointe technique” (secondary)", u: "https://en.wikipedia.org/wiki/Pointe_technique" },
  habeneck: { t: "Wikipedia, “François Habeneck” (secondary)", u: "https://en.wikipedia.org/wiki/Fran%C3%A7ois_Habeneck" },
};

export const SECTIONS = [
  {
    id: "auditorium",
    title: "The auditorium",
    color: "oldgold",
    spreads: [
      {
        h: "A hall built for looking",
        body: "Alexis Donnet, an architect who recorded the Paris theatres in his survey, counted 41 boxes on each tier of the Salle Le Peletier, with the top tier opening into an amphitheatre for about 200 spectators at the back. In the parterre, the first two rows by the stage were numbered stalls, and women were not admitted to them. The Opéra’s own history calls the house a centre of upper-class Parisian social life. In a ring of boxes, every box faces the stage and every other box across the hall.",
        sources: [S.donnet, S.operaFocus],
      },
      {
        h: "The foyer behind the stage",
        body: "Subscribers, the abonnés who paid for a season in advance, mingled with the dancers in the Foyer de la Danse before performances. The foyer stood backstage in the former Hôtel de Choiseul, whose garden the theatre was built on. Louis-Désiré Véron, who ran the Opéra for his own profit from 1831 to 1835, belonged to the world that made this custom normal. Eugène Lami, a painter of Paris society, drew the room in 1841, the year of Giselle.",
        sources: [S.opera, S.donnet, S.veron, S.lami],
      },
      {
        h: "28 June 1841",
        body: "Giselle opened at the Salle Le Peletier with Carlotta Grisi in the title role, Lucien Petipa as Albrecht and Adèle Dumilâtre as Myrtha. Grisi had made her Opéra debut only in February of that year, and the management wanted a ballet for her fast. The Royal Ballet and Opera records that the ballet premiered to great critical acclaim. Le Constitutionnel praised the poetic effects of Act II, and Théophile Gautier, the poet who conceived the story, called that act “a real poem”. Takings from June to September 1841 reached 6,500 francs, twice the figure for the same months in 1839. The reviews come through Wikipedia’s summary of Marian Smith’s study, so check the originals before quoting them.",
        sources: [S.wikiGis, S.petipa, S.rbo, S.playbill, S.smith],
      },
      {
        h: "Bayreuth turns the hall around",
        body: "Richard Wagner, the composer who built his own theatre for his Ring cycle, opened the Bayreuth Festspielhaus on 13 August 1876. Its auditorium is fan-shaped, modelled on the ancient amphitheatre, with steeply rising seats. The traditional side boxes were removed to avoid a hierarchy among the audience, and Wagner was reportedly the first to keep the hall dark during the performance. The orchestra pit sinks in steps and runs under the stage, out of sight.",
        sources: [S.bayreuth],
      },
    ],
  },
  {
    id: "street",
    title: "Rue Le Peletier",
    color: "gasgreen",
    spreads: [
      {
        h: "A temporary house",
        body: "On 13 February 1820 the Duc de Berry, heir to the French throne through his father, was stabbed to death outside the Opéra’s hall on rue de Richelieu. King Louis XVIII had that building demolished for a commemorative chapel. The Opéra’s history says the new hall was designed and built as a temporary theatre. The company stayed there for fifty-two years, long past the plan.",
        sources: [S.wikiPel, S.opera],
      },
      {
        h: "François Debret’s theatre",
        body: "François Debret, an architect who had also restored the Basilica of Saint-Denis, received 900,000 francs under a royal edict of 9 August 1820. He converted the Hôtel de Choiseul, state property since 1793, and reused sets, stage machinery and woodwork from the rue de Richelieu theatre. The hall opened on 16 August 1821, seven months behind schedule, with room for 1,800 spectators. Its facade, according to Donnet, measured 180 feet across, with two storeys of nine arches each.",
        sources: [S.opera, S.donnet],
      },
      {
        h: "The first gas on a French stage",
        body: "Gas lamps lit the scenery of Isouard’s Aladin ou La Lampe merveilleuse on 6 February 1822, and the Opéra dates its gas lighting to that year. Barry Daniels, a theatre historian who studied the Opéra’s archives, found that installation problems dragged on until late January 1822 and delayed the opening. A review of February 1822 noted that the darkness after Aladin’s lamp went out was not fully opaque, so the audience could still see figures moving. Donnet’s survey lists gas for the foyer, the vestibule and the hall chandelier as well. Whether gas reached the stage before or after the front of house is not settled, so this room says only that gas arrived in 1821 and 1822.",
        sources: [S.opera, S.daniels, S.donnet, S.wikiPel],
      },
      {
        h: "What premiered here",
        body: "La Sylphide, with Marie Taglioni as the first great ballerina of the Romantic style, opened here on 12 March 1832. Giselle followed on 28 June 1841. Among the operas, Guillaume Tell, Robert le Diable and La Juive were first heard in this hall, and Verdi’s Don Carlos in 1867. Wagner’s Tannhäuser, by contrast, was a box-office failure.",
        sources: [S.sylphide, S.wikiPel, S.opera, S.veron],
      },
      {
        h: "The fire",
        body: "The hall burned on the night of 28 to 29 October 1873. The Opéra’s history says nearly everything was destroyed, including sets, costumes and scores. The prompter and Charles Nuitter, the Opéra’s archivist and librettist, saved some historic documents. The cause is not established, and gas lighting is only the old suspicion. By 1853 Gautier had already noted that Giselle’s scenery was worn.",
        sources: [S.opera, S.operaFocus, S.wikiPel, S.wikiGis],
      },
      {
        h: "After the ashes",
        body: "Charles Garnier was an unknown architect of 35 when he won the competition for a new Opéra in 1860, chosen from 171 projects. His building took fifteen years, was interrupted by the Franco-Prussian War, and opened on 5 January 1875. The ruins of rue Le Peletier were demolished in March 1875, as a print by Léon Leymonnerye records.",
        sources: [S.opera19, S.opera],
      },
    ],
  },
  {
    id: "backstage",
    title: "Backstage, 1841",
    color: "backstage",
    spreads: [
      {
        h: "The stage cage",
        body: "Donnet gives the stage cage at 86 feet deep, 98 feet wide and 112 feet high, about 36 metres from the trap cellar to the ridge of the roof. The cellar below the floor was 31 feet deep, about 10 metres, and the depth allowed 13 planes of scenery against 9 in the old hall. During the first production of Giselle, the chief machinist’s shouted orders could be heard by the audience.",
        sources: [S.donnet, S.wikiGis],
      },
      {
        h: "Light from gas",
        body: "The Opéra’s history says the Salle Le Peletier’s gas lighting, deep stage and large stage housing gave designers new conditions that shaped the repertoire. The dance historian Jane Pritchard links the supernatural mood of Act II to that lighting, which made moonlight and ghostly effects stronger. The same flame was a risk. Water tanks above the proscenium, pumps and two lightning rods are listed by Donnet among the fire precautions.",
        sources: [S.opera19, S.skeaping, S.donnet],
      },
      {
        h: "Ciceri, the painter of moonlight",
        body: "Pierre-Luc-Charles Cicéri, a landscape painter hired by the Opéra in 1805, became its chief designer in 1816, when he replaced his father-in-law Jean-Baptiste Isabey. From 1820 to 1822 he shared the post with Louis Daguerre, who later invented the daguerreotype. Daniels reports that Cicéri’s sets for Aladin took about six months to build in the Menus-Plaisirs workshops, from drops, free-standing pieces and flats. He had started his career as a painter of landscapes.",
        sources: [S.princeton, S.daniels, S.wikiGis],
      },
      {
        h: "Giselle’s sets",
        body: "Cicéri designed the first production’s sets and concentrated on Act II. Act I reused sets from Adam’s ballet La Fille du Danube of 1838. Gautier and Jules-Henri Vernoy de Saint-Georges, his co-librettist, wanted a mirror pool in Act II, and the director Léon Pillet refused it because of the cost. Adam found the Act I backdrop weak and called the Act II forest “a delight”.",
        sources: [S.wikiGis, S.smith],
      },
      {
        h: "How the Wilis vanished",
        body: "The Royal Ballet and Opera says the Wilis materialise at midnight in Act II, and no more. For La Sylphide in 1832, a published account says the Sylph vanishes and appears suddenly and is finally lifted by her sisters and “borne aloft”. Marian Smith’s study draws on stage-direction manuscripts thought to date from 1841, the best place to look for how it was done.",
        sources: [S.rbo, S.sylphide, S.smith],
      },
      {
        h: "The wire that never flew",
        body: "Jules Perrot, the dancer and choreographer who made Carlotta Grisi’s dances in Giselle, planned quick flights on wires for her in Act II. Carlotta Grisi, the first Giselle, was afraid of the device. A stagehand was sent up to try it first. The stagehand crashed face first into the scenery. The flights were dropped. The dance historian Ivor Guest tells the story in his history of the Romantic ballet in Paris. Serge Lifar, the Paris Opéra ballet master who wrote a book on Giselle in 1942, adds that the authors feared the ballet would never reach a second night if Grisi were killed.",
        sources: [S.wikiGis, S.guest, S.lifarBook],
        wire: true,
      },
      {
        h: "The cost of gaslight",
        body: "On 15 November 1862, during a rehearsal of Auber’s La Muette de Portici, the dancer Emma Livry shook out her skirt before her entrance and it caught fire on a gaslight. Fireproofing existed, and an imperial decree of 27 November 1859 reportedly required it, but Livry and many dancers disliked it because it stiffened and discoloured the gauze. She died on 26 July 1863, aged 20, of septicaemia after her burns reopened. Scraps of her costume are kept at the Musée de l’Opéra.",
        sources: [S.livry, S.livryRev],
      },
      {
        h: "A second dancer lost to a lamp",
        body: "Clara Webster, a British dancer, was burned on stage at the Theatre Royal, Drury Lane, in London in December 1844, while dancing in the ballet The Revolt of the Harem. Her light costume caught fire from a stage lamp in front of the audience, and she died within days, on 17 December 1844. The Spectator reported it on 21 December as a cruel fate that happened in the midst of a gay ballet. Emma Livry’s fire eighteen years later in Paris repeated it.",
        sources: [S.webster, S.websterSpec],
      },
      {
        h: "Pointe shoes, 1841 and now",
        body: "In 1841 a pointe shoe was an ordinary soft ballet slipper with extra darning at the toe. Marie Taglioni is credited with the first use of pointe in performance, in La Sylphide in 1832, to give an image of weightlessness, and dancers of her time could not stay on pointe for long. The Wilis in Giselle belong to that image.\n\nA modern pointe shoe has a tapered toe box into which the toes must fit and flex inward. Pointe shoes are symmetrical, with no left or right shoe, and dancers use gel toe spacers, toe pads and tape against friction and injury. Enrico Cecchetti, an Italian teacher, introduced the sauté way of rising onto pointe, which is more common in Russian ballet.",
        sources: [S.rballet, S.pointe],
      },
    ],
  },
  {
    id: "pit",
    title: "The orchestra pit",
    color: "brass",
    spreads: [
      {
        h: "Adolphe Adam",
        body: "Adolphe Adam was born in Paris on 24 July 1803 and died on 3 May 1856. His father Louis, a pianist and professor at the Conservatoire, did not want him to become a musician. Adam studied with Adrien Boieldieu, a leading composer of opéra comique, and scored an international hit with Le Postillon de Lonjumeau in 1836. In 1847 he took over a theatre as director of the Opéra-National, which closed after four months and left him financially ruined.",
        sources: [S.adam],
      },
      {
        h: "How fast he wrote",
        body: "Gautier wrote that within a week of the scenario’s acceptance Adam had sketched the music. Adam’s own memoirs claim three weeks, which the Petipa Society calls an exaggeration. The documents show Act I finished by April 1841, the pas de deux of Act II on 30 May, and the overture, the rest of the act and the finale in early June. The whole ballet took about two months to create.",
        sources: [S.pnb, S.petipa, S.wikiGis],
      },
      {
        h: "Giselle’s tune",
        motif: "giselle",
        body: "Giselle’s own theme runs in a skipping 6/8 rhythm. Queensland Ballet’s account of the score says it evokes childhood and shows a girl who is innocent and trusting. Adam gave each leading character a recurring melody, so the audience hears her before she speaks in movement. This is the motif the page plays for her.",
        sources: [S.qb, S.wikiGis],
      },
      {
        h: "The love theme",
        motif: "love",
        body: "The love theme is a gentle three-note question and answer, first sounding high and then replying low. It carries Giselle’s yearning for love and returns at pivotal moments in both acts. The “he loves me, he loves me not” flower test uses a related motif that comes back in the mad scene and in Act II.",
        sources: [S.qb, S.wikiGis],
      },
      {
        h: "The Wilis’ music",
        motif: "wilis",
        body: "Queensland Ballet describes the Wilis’ music as threatening storm and moonlit stillness. Their motif sounds in the overture, in the story told by Giselle’s mother Berthe, in the mad scene, and at the Wilis’ entrance in Act II. Because the audience has already heard it in Act I, the Wilis arrive as something announced and without surprise.",
        sources: [S.qb, S.wikiGis],
      },
      {
        h: "Hilarion and the hunting horn",
        body: "The gamekeeper Hilarion has a motif that marks each of his entrances, and one analysis compares it to the fate theme of Beethoven’s Fifth Symphony. A hunting-horn motif signals sudden shocks, such as the moment Albrecht is exposed as a nobleman. A critic of the time found that Adam borrowed eight bars from a romance by a Miss Puget and three bars from Weber’s Euryanthe, and otherwise judged the score original.",
        sources: [S.wikiGis],
      },
      {
        h: "Who led the pit",
        body: "François Habeneck, a violinist who conducted the premieres of Rossini’s Le Siège de Corinthe in 1826 and Meyerbeer’s Robert le Diable in 1831, was the Opéra’s sole first conductor from 1831 until he retired in 1846, so he was in charge of the pit in 1841. Sources differ by a year on his dates. The size of the Opéra orchestra in 1841 is not given in the sources read here, so this room does not state one. Bayreuth, 35 years later, hid its orchestra under the stage.",
        sources: [S.habeneck, S.bayreuth],
      },
    ],
  },
];
