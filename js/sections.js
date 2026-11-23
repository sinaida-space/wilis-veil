// Room texts for the Salle Le Peletier theatre (pass 20C).
// Every claim carries its sources: primary texts, scholarship, company and archive pages (pass 32).

const S = {
  opera: { t: "Opéra national de Paris, “Salle Le Peletier”", u: "https://www.operadeparis.fr/en/about/history/salle-le-peletier" },
  opera19: { t: "Opéra national de Paris, “The Paris Opera in the 19th century”", u: "https://www.operadeparis.fr/en/about/history/the-paris-opera-in-the-19th-century" },
  operaFocus: { t: "Opéra national de Paris, “The Le Peletier Opera, the home of grand opera”", u: "https://www.operadeparis.fr/en/visits/exhibitions/grand-opera-1828-1867-history-made-spectacular/focus-the-le-peletier-opera-the-home-of-grand-opera" },
  veron: { t: "Opéra national de Paris, “Louis-Désiré Véron”", u: "https://www.operadeparis.fr/en/about/history/louis-desire-veron-1798-1867" },
  donnet: { t: "Alexis Donnet, Architectonographie des théâtres de Paris, entry “Théâtre de l’Opéra” (Internet Archive)", u: "https://archive.org/details/architectonograp02donn" },
  gautier: { t: "Gautier, T. (1882), Giselle ou les Wilis, in Théâtre, pp. 245–266", u: "https://fr.wikisource.org/wiki/Giselle" },
  mac: { t: "Macaulay, A., Giselle: Ninety-seven questions, with hundreds of answers", u: "https://www.alastairmacaulay.com/all-essays/giselle-questions-answers" },
  urista: { t: "Urista, D. (2011), Giselle’s mad scene [MFA thesis, University of Oregon]", u: "https://scholarsbank.uoregon.edu/xmlui/handle/1794/11502" },
  rbo: { t: "Royal Ballet and Opera, “Ballet essentials: Giselle”", u: "https://www.rbo.org.uk/ballet-essentials-giselle" },
  petipa: { t: "Petipa Society, Giselle", u: "https://petipasociety.com/giselle" },
  lami: { t: "NYPL, Foyer des acteurs à l’Opéra, after Eugène Lami, 1845", u: "https://digitalcollections.nypl.org/items/8e0671f0-07c6-0133-5ebb-58d385a7b928" },
  survey: { t: "Survey of London vol. 35, “Covent Garden Theatre and the Royal Opera House: Buildings”, pp. 86 to 108", u: "https://www.british-history.ac.uk/survey-london/vol35/pp86-108" },
  bayreuth: { t: "Bayreuther Festspiele, history", u: "https://www.bayreuther-festspiele.de/en/about/history/" },
  timeout: { t: "Time Out Amsterdam, Nationale Opera & Ballet", u: "https://www.timeout.com/amsterdam/music/nationale-opera-ballet" },
  gaAms: { t: "Google Arts & Culture, “The auditorium”, Dutch National Opera & Ballet", u: "https://artsandculture.google.com/asset/the-auditorium/1AFXCdHFX3JtPg" },
  eArch: { t: "e-architect, Waterlooplein Amsterdam, the opera and city hall building (secondary)", u: "https://www.e-architect.com/amsterdam/waterlooplein" },
  bolshoi: { t: "Bolshoi Theatre, “The building”", u: "https://bolshoi.ru/en/about/building" },
  garnierPdf: { t: "Opéra national de Paris, Palais Garnier visitor document", u: "https://res.cloudinary.com/opera-national-de-paris/image/upload/v1648137447/Palais_Garnier_BAT_HD_yzex20.pdf" },
  leroux: { t: "Gaston Leroux, Le Fantôme de l’Opéra, Project Gutenberg", u: "https://www.gutenberg.org/ebooks/62215" },
  daniels: { t: "Daniels, B. V. (1981), Cicéri and Daguerre: Set designers for the Paris Opera, 1820–1822, Theatre Survey, 22(1), 69–90", u: "https://cambridge.org/core/journals/theatre-survey/article/ciceri-and-daguerre-set-designers-for-the-paris-opera-18201822/312D806663F3193B59867C2C02768835" },
  princeton: { t: "Princeton University Library, Graphic Arts, “Pierre-Luc-Charles Cicéri”", u: "https://graphicarts.princeton.edu/2013/10/08/pierre-luc-charles-ciceri-1782-1868" },
  skeaping: { t: "English National Ballet (2024), Mary Skeaping and her research into recreating Giselle in the original Romantic style", u: "https://www.ballet.org.uk/blog/mary-skeapings-research-into-recreating-giselle/" },
  livryRev: { t: "d’Arcy, C. (2021), Emma Livry brûlée à l’Opéra, un événement médiatique et judiciaire (1862–1875), Romantisme, 193, 61–71", u: "https://revues.armand-colin.com/lettres-langues/romantisme/romantisme-ndeg193-32021/emma-livry-brulee-lopera-evenement-mediatique-judiciaire-1862-1875" },
  qb: { t: "Queensland Ballet (2022), The music of Giselle", u: "https://www.queenslandballet.com.au/news/the-music-of-giselle" },
  smith2000: { t: "Smith, M. (2000), Ballet and opera in the age of Giselle, Princeton University Press", u: "https://doi.org/10.1515/9781400832477" },
  hibberd: { t: "Hibberd, S. (2002), review of Smith (2000), Current Musicology, 74, 228–236", u: "https://doi.org/10.7916/cm.v0i74.4918" },
  takte: { t: "Fullington, D., & Smith, M. (2024), Meticulous revision: Giselle on a firm footing at last, [t]akte 2/2024", u: "https://www.takte-online.de/en/orchestra/detail/artikel/akribische-revision-giselle-endlich-auf-sicherem-boden/index.htm" },
  pnb: { t: "Pacific Northwest Ballet, Giselle: notes by Marian Smith", u: "https://www.pnb.org/repertory/giselle/" },
  // Stage lighting (comment 57). Each claim below is stated by the text it cites; practitioners are quoted as their own words.
  penzel: { t: "Penzel, F. (1978), Theatre lighting before electricity, Wesleyan University Press, publisher’s summary (Project MUSE, open access)", u: "https://doi.org/10.1353/book.77792" },
  aps: { t: "Poffenberger, L. (2018), November 9, 1825: Public demonstration of the limelight, APS News", u: "https://www.aps.org/apsnews/2018/11/1825-public-demonstration-the-limelight" },
  brit: { t: "Cruse, W., & Britannica editors, “Stagecraft: Electrification”, Encyclopaedia Britannica", u: "https://www.britannica.com/art/stagecraft/Electrification" },
  led: { t: "Pierce, J. R. (2018), Charge of the LED brigade, American Theatre", u: "https://www.americantheatre.org/2018/06/19/charge-of-the-led-brigade/" },
  opGiselle: { t: "Opéra national de Paris, Giselle, production page, season 2025–2026", u: "https://www.operadeparis.fr/en/season-25-26/ballet/giselle" },
  baker: { t: "Boston Ballet, “Get to know Brandon Stirling Baker, Lighting Director”", u: "https://www.bostonballet.org/stories/brandon-stirling-baker-lighting-design/" },
  fuller: { t: "JSTOR Daily (2023), The serpentine career of Loïe Fuller", u: "https://daily.jstor.org/the-serpentine-career-of-loie-fuller/" },
  jwa: { t: "Fippin, C., “Jean Rosenthal”, Shalvi/Hyman Encyclopedia of Jewish Women, Jewish Women’s Archive", u: "https://jwa.org/encyclopedia/article/rosenthal-jean" },
  wcftr: { t: "Wisconsin Center for Film and Theater Research (2013), Jean Rosenthal, first lady of lighting", u: "https://wcftr.commarts.wisc.edu/?p=115" },
  tipton: { t: "MacArthur Foundation (2008), Jennifer Tipton, Class of 2008", u: "https://www.macfound.org/fellows/class-of-2008/jennifer-tipton" },
  rboWright: { t: "Royal Ballet and Opera, Giselle, cast and creatives", u: "https://www.rbo.org.uk/tickets-and-events/giselle-marius-petipa-details" },
  opInger: { t: "Opéra national de Paris, Giselle 2027, production page", u: "https://www.operadeparis.fr/en/season-26-27/ballet/giselle" },
  visser: { t: "Opéra national de Paris, Tom Visser, biography", u: "https://www.operadeparis.fr/en/artists/tom-visser" },
  khanCo: { t: "Akram Khan Company, Giselle, English National Ballet", u: "https://www.akramkhancompany.net/productions/giselle-english-national-ballet/" },
  henderson: { t: "Royal Ballet and Opera, Mark Henderson, biography", u: "https://www.rbo.org.uk/people/mark-henderson" },
  semper: { t: "Semperoper Dresden, Giselle by David Dawson", u: "https://www.semperoper.de/en/whats-on/schedule/stid/giselle/60810.html" },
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
        body: "Giselle opened at the Salle Le Peletier with Carlotta Grisi in the title role. The Royal Ballet and Opera records that the ballet premiered to great critical acclaim.",
        sources: [S.gautier, S.petipa, S.rbo],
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
        body: "The Opéra’s history says the hall in rue Le Peletier was designed and built as a temporary theatre after the assassination of the Duc de Berry. The company stayed there for fifty-two years, long past the plan.",
        sources: [S.opera],
      },
      {
        h: "François Debret’s theatre",
        body: "François Debret, an architect who had also restored the Basilica of Saint-Denis, took on the conversion of the Hôtel de Choiseul, state property since 1793, and reused sets, stage machinery and woodwork from the rue de Richelieu theatre. The hall opened on 16 August 1821, seven months behind schedule, with room for 1,800 spectators. Its facade, according to Donnet, measured 180 feet across, with two storeys of nine arches each.",
        sources: [S.opera, S.donnet],
      },
      {
        h: "The first gas on a French stage",
        body: "Gas lamps lit the scenery of Aladin ou La Lampe merveilleuse, with music by Nicolo and Benincori, in 1822, according to the Opéra’s history. Barry Daniels, a theatre historian who studied the Opéra’s archives, found that the gas was not ready until the end of January 1822. The Miroir des Spectacles of 17 February 1822, which Daniels quotes, found that the darkness extending into the house did not yet seem fully opaque. Donnet’s survey lists gas for the foyer, the vestibule and the hall chandelier as well.",
        sources: [S.opera, S.daniels, S.donnet],
      },
      {
        h: "What premiered here",
        body: "Philippe Taglioni staged La Sylphide here, which the Opéra’s history calls the first ballet entirely danced on pointe. Giselle followed on 28 June 1841. Among the operas, Rossini’s Guillaume Tell, Meyerbeer’s Robert le Diable and Halévy’s La Juive were first heard in this hall, and Verdi’s Don Carlos in 1867. The Opéra counts the French version of Wagner’s Tannhäuser, given here in 1861, among its box-office failures.",
        sources: [S.opera19, S.opera],
      },
      {
        h: "The fire",
        body: "The hall burned in the great fire of 28 October 1873. The Opéra’s history says nearly everything was destroyed, including sets, costumes and scores. The Opéra’s prompter and Charles Nuitter saved some of the house’s historic documents.",
        sources: [S.opera, S.operaFocus],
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
    // Lighting spreads (comment 57) are DRAFT until the author approves every sentence.
    title: "Backstage, 1841",
    color: "backstage",
    spreads: [
      {
        h: "The stage cage",
        body: "Donnet gives the stage cage at 86 feet deep, 98 feet wide and 112 feet high, about 36 metres from the trap cellar to the ridge of the roof. The cellar below the floor was 31 feet deep, about 10 metres, and the depth allowed 13 planes of scenery against 9 in the old hall.",
        sources: [S.donnet],
      },
      {
        h: "Before gas",
        body: "The publisher’s summary of Frederick Penzel’s history of theatre lighting before electricity says that Italian theatres had coloured lighting displays as early as the sixteenth century, and that lighting was adjusted to create moods and reinforce the action. Gaslight, the summary adds, was first generally used in theatres in 1817.",
        sources: [S.penzel],
      },
      {
        h: "Light from gas",
        body: "The Opéra’s history says the Salle Le Peletier’s gas lighting, deep stage and large stage housing gave designers new conditions that shaped the repertoire. The dance historian Jane Pritchard links the supernatural mood of Act II to that lighting, which made moonlight and ghostly effects stronger. The same flame was a risk. Water tanks above the proscenium, pumps and two lightning rods are listed by Donnet among the fire precautions.",
        sources: [S.opera19, S.skeaping, S.donnet],
      },
      {
        h: "Limelight",
        body: "Goldsworthy Gurney’s limelight played a flame of oxygen and hydrogen on a piece of lime and gave a brilliant white light. The American Physical Society dates its public demonstration to 9 November 1825. The earliest known use at a public performance lit a magician’s show in Kent on 3 October 1836, and Covent Garden Theatre lit its stage with it the following year. By the 1860s and 1870s limelight was common in theatres around the world, and it brought the spotlight to the stage.",
        sources: [S.aps],
      },
      {
        h: "Ciceri, the painter of moonlight",
        body: "Pierre-Luc-Charles Cicéri, hired by the Opéra in 1805 as a staff painter of landscapes, became its head painter in 1816, when he replaced his father-in-law Jean-Baptiste Isabey. From 1820 to 1822 he shared the post of chief designer with Louis Daguerre. Barry Daniels quotes a paper of April 1821 reporting that for six months the Menus-Plaisirs workshops had been full of drops, free-standing pieces and flats for Aladin.",
        sources: [S.princeton, S.daniels],
      },
      {
        h: "Giselle’s sets",
        body: "Gautier’s printed libretto credits the decoration to Cicéri. Its stage direction for Act II sets a forest on the edge of a pond, with birches, aspens and weeping willows bending to the ground, and a white marble cross under a cypress, lit by a bright blue moon. Doug Fullington notes in Alastair Macaulay’s Q&A that the Justamant notation puts Giselle’s cottage stage right and Albert’s stage left.",
        sources: [S.gautier, S.mac],
      },
      {
        h: "Dawn and moon",
        body: "Gautier’s libretto opens Act I on a grape harvest at first light: “il fait à peine jour”, it is barely day. In Act II, “la lueur bleue d’une lune très-vive”, the blue glow of a very bright moon, lights a scene “d’un aspect froid et vaporeux”, cold and misty. The Paris Opéra describes the two acts as a tangible daytime world and a nocturnal, dreamlike one, and says that the machinery and the lighting, with the gauze curtains, created an impression of illusion and mystery. Serge Lifar, as the Opéra quotes him, called Cicéri, who designed the sets of the first production, “a great specialist of lighting effects, sunrises, moonlight and evocations from beyond the grave”.",
        sources: [S.gautier, S.opGiselle],
      },
      {
        h: "Hope, then a cold afterlife",
        body: "Brandon Stirling Baker, lighting director at Boston Ballet, describes the two acts of Giselle in an interview on the company’s site. Act I, in his words, needed an aesthetic “filled with hope, sunlight, and humanity”, inspired by a storybook romance. Act II “transforms this storybook aesthetic into a cold afterlife lacking any sense of natural color”. He calls the contrast of colour “a very important detail” that “directly matched the choreography” of the ballet.",
        sources: [S.baker],
      },
      {
        h: "How the Wilis appeared",
        body: "The Royal Ballet and Opera says the Wilis materialise at midnight. Doug Fullington lists in Alastair Macaulay’s Q&A the stage business that the Justamant and Stepanov notations share: Myrtha enters through a trap in the stage floor and crosses the stage on a mechanism that Justamant calls a chariot, and Giselle rises out of a trap. Marian Smith adds that in Justamant, Myrtha’s veil disappears below the stage as soon as she reaches stage level.",
        sources: [S.rbo, S.mac],
      },
      {
        h: "The cost of the flame",
        body: "In 1862 the costume of the young dancer Emma Livry caught fire on the stage of the Opéra, and she died after a long agony. The historian Chloé d’Arcy follows how the press turned her death into a myth, and how little legal responsibility fell on the theatre’s management, at a time when fire was a constant risk in theatres.",
        sources: [S.livryRev],
      },
      {
        h: "Electric light at the Opéra",
        body: "Britannica’s history of stage lighting credits the Paris Opéra with the earliest electric arc effect, a beam of sunlight, as early as 1846, and with the earliest spotlight: an arc lamp and reflector in a hood, with a lens and a shutter. After Edison’s practical incandescent lamp of 1879, gas was quickly discarded, and within one year the Opéra introduced the new system. Adolphe Appia and Edward Gordon Craig then imagined the stage as a volume of space bathed in a continuous play of light.",
        sources: [S.brit],
      },
      {
        h: "Colour at a click",
        body: "Nick Holonyak Jr. invented the light-emitting diode in 1962 while he was working for General Electric, and LEDs began to reach stages around 2007 and 2008, Jerald Raymond Pierce reports in American Theatre. An incandescent lamp changes colour through a gel placed in front of it, and an LED changes colour digitally. “We’ve never had a source before that instantly changes color,” the lighting designer Michael Lincoln told him.",
        sources: [S.led],
      },
      {
        h: "Loïe Fuller paints with light",
        body: "JSTOR Daily tells how the American dancer Loïe Fuller worked constantly on the light devices and slides that projected colour over her huge gowns, with glass, gelatines and chemical tints. She received a United States patent for a gown with curved hand-held rods, and the French Astronomical Society made her a member “for her contributions to investigations about light”.",
        sources: [S.fuller],
      },
      {
        h: "Jean Rosenthal",
        body: "Jean Rosenthal began working with Martha Graham in 1929, as a student, and their collaboration lasted until her death in 1969, records the Wisconsin Center for Film and Theater Research, which holds her papers. She also lit for the New York City Ballet, Jerome Robbins and the Metropolitan Opera. Carol Fippin calls her a pioneer of theatre lighting design and quotes her: “Light is quite tactile to me. It has shape and dimension.” Brandon Stirling Baker of Boston Ballet names her as the lighting designer of Serenade in 1948.",
        sources: [S.wcftr, S.jwa, S.baker],
      },
      {
        h: "Jennifer Tipton",
        body: "The MacArthur Foundation, naming Jennifer Tipton a Fellow in 2008, praised her “painterly lighting that evokes mood and sculpts movement” and said she pioneered the use of white light in theatre and dance. In Twyla Tharp’s In the Upper Room (1986), her white lights and fog let dancers enter from upstage and seem to materialise out of nowhere. The Royal Ballet credits her with the original lighting of Peter Wright’s Giselle, re-created by David Finn.",
        sources: [S.tipton, S.rboWright],
      },
      {
        h: "Who lights the Giselles on this site",
        body: "Mark Henderson lit Akram Khan’s Giselle for English National Ballet, and Royal Ballet and Opera lists his Laurence Olivier Awards for lighting in 1992, 1994, 2000, 2002, 2010 and 2016, and a Tony Award in 2006. Bert Dalhuysen designed the lighting for David Dawson’s Giselle in Dresden. For Johan Inger’s Giselle at the Paris Opéra in 2027, the light is by Tom Visser.",
        sources: [S.khanCo, S.henderson, S.semper, S.opInger],
      },
      {
        h: "Tom Visser",
        body: "The Paris Opéra’s biography says Tom Visser was born into a theatrical family and grew up in the Irish countryside. He began working on musical theatre at 18 and moved into contemporary dance at 24. He has created original lighting for Alexander Ekman, Johan Inger, Crystal Pite, Stijn Celis and Medhi Walerski among others, and has worked with Nederlands Dans Theater, the Royal Ballet, the Paris Opéra and the Royal Swedish Ballet. Since 2016 he has also made his own art installations and interactive media.",
        sources: [S.visser],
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
        body: "Adolphe Adam (1803–1856) trained at the Paris Conservatoire, where his father was a professor. He wrote some forty operas and fourteen ballets, besides masses and songs, according to Cyril Beaumont as cited by Dawn Urista in her thesis on the mad scene. Urista, citing Marian Smith, counts him among the most successful Parisian composers of the Romantic era. Alastair Macaulay notes that Adam reused some music from his London ballet Faust of 1833 in Giselle.",
        sources: [S.urista, S.mac],
      },
      {
        h: "How fast he wrote",
        body: "Gautier said that Adam finished the score in less than a week, and Adam’s unpublished memoirs speak once of eight days and once of three weeks, according to Cyril Beaumont as cited by Dawn Urista. The Petipa Society calls the three weeks quite an exaggeration and dates Act I to April 1841, the pas de deux of Act II to 30 May and the rest of the act and the finale to early June. Marian Smith, a musicologist who has studied Adam’s composing score, reports that he signed and dated each section as he finished it, with three sections signed by 11 April 1841 and the last on 3 June 1841, as Urista cites her.",
        sources: [S.petipa, S.urista],
      },
      {
        h: "Familiar tunes",
        body: "The musicologist Marian Smith argues that the first Giselle behaved much more like an opera than most productions today suggest, with mime scenes whose music imitated speech (Smith, 2000, p. 167, as cited in Hibberd, 2002, p. 234). In Smith’s reading of Adam’s score, two instruments argue for Albert and his squire Wilfrid, and a high, trembling violin figure is Giselle’s laughter at the start of the mad scene (Smith, 2000, pp. 178, 183, as cited in Urista, 2011, pp. 20–21). Smith also hears two sound worlds in her notes for Pacific Northwest Ballet: a bright Act I, mostly in major keys, and an Act II of flat keys, unstable harmony, muted strings, tremolo, harmonics and low brass.",
        sources: [S.smith2000, S.hibberd, S.urista, S.pnb],
      },
      {
        h: "The 1841 sources",
        body: "Doug Fullington and Marian Smith, who edited Adam’s score for Bärenreiter, describe its sources in the publisher’s magazine [t]akte in 2024. Adam’s autograph in the Bibliothèque nationale de France carries his own notes on the action, and the Opéra used the original orchestral parts from 1841 to 1868. A rehearsal score of 1841 or 1842, now in the Theatre Museum in St Petersburg and probably annotated by the ballet master Antoine Titus, shows how the music fitted the mime and action scenes. Fullington and Smith print those annotations above the music and give in appendices the music cut from the ballet, some of it probably before the premiere, and the peasant pas de deux by Friedrich Burgmüller added shortly before the first night.",
        sources: [S.takte],
      },
      {
        h: "Giselle’s tune",
        motif: "giselle",
        body: "Giselle’s own theme runs in a carefree, skipping 6/8 rhythm. Nigel Gaynor, music director of Queensland Ballet, says its innocence marks Giselle as a trusting young woman barely out of childhood. Alastair Macaulay hears clear motifs in Adam’s score for Giselle, Albert, Hilarion, the Courland hunting party and the Wilis.",
        sources: [S.qb, S.mac],
      },
      {
        h: "The love theme",
        motif: "love",
        body: "The love theme is a gentle three-note question and answer, first heard high and then answered low. Nigel Gaynor of Queensland Ballet hears in it Giselle’s yearning for love and says it returns at the most pivotal moments in both acts. Alastair Macaulay hears the “he loves me, he loves me not” music of Act I quoted in Act II. Doug Fullington answers that this quotation is not by Adam and opens a variation added probably in 1866 for the ballerina Adèle Grantzow.",
        sources: [S.qb, S.mac],
      },
      {
        h: "The Wilis’ music",
        motif: "wilis",
        body: "Nigel Gaynor of Queensland Ballet says the second act conjures forest night scenes and moments of moonlit stillness that portray the timeless nature of the Wilis. Alastair Macaulay counts the Wilis among the characters with a motif of their own. In the Stepanov notation, as Doug Fullington translates it, Myrtha rises out of the hatch “quiet with motif”.",
        sources: [S.qb, S.mac],
      },
      {
        h: "Hilarion, the hunt and eleven borrowed bars",
        body: "Alastair Macaulay counts the gamekeeper Hilarion and the Courland hunting party among the characters with motifs of their own. The critic Escudier, writing in La France musicale in 1841, called Adam’s score a real tour de force. Ivor Guest, as cited by Macaulay, notes that its only recognised borrowings are eight bars from a song by Loïse Puget and three from the Huntsmen’s Chorus in Weber’s Euryanthe.",
        sources: [S.mac],
      },
    ],
  },
];
