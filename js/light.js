// The light of Giselle: a timeline set as a Swiss poster over the Backstage stage, after Hofmann's 1959
// Giselle for Basel. One huge year per moment, the facts in a narrow column beside it, the years down the edge. Moving
// on, only the figures that change roll over, like a counter, and the column sets itself line by line. The room's
// column steps aside while the poster is up. Every line is stated by the text it links to.
import { createBeams } from './beams.js';

const L = (t, u) => ({ t, u });
const SRC = {
  gautier: L('Gautier, libretto, 1882', 'https://fr.wikisource.org/wiki/Giselle'),
  opera: L('Paris Opéra, Giselle', 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle'),
  peletierFocus: L('Paris Opéra, The Le Peletier Opera, the home of grand opera', 'https://www.operadeparis.fr/en/visits/exhibitions/grand-opera-1828-1867-history-made-spectacular/focus-the-le-peletier-opera-the-home-of-grand-opera'),
  peletier: L('Paris Opéra, Salle Le Peletier', 'https://www.operadeparis.fr/en/about/history/salle-le-peletier'),
  kaufmann: L('Architectonographie des théâtres, 2nd series, 1840', 'https://archive.org/details/architectonograp01donn'),
  moynet75: L('Moynet, L’envers du théâtre, 1875', 'https://archive.org/details/lenversdutheatre0000mjmo'),
  opera19: L('Paris Opéra, the 19th century', 'https://www.operadeparis.fr/en/about/history/the-paris-opera-in-the-19th-century'),
  enb: L('English National Ballet, Skeaping', 'https://www.ballet.org.uk/blog/mary-skeapings-research-into-recreating-giselle/'),
  moynet: L('Moynet, L’envers du théâtre, 1888', 'https://archive.org/details/lenversdutht00moynuoft'),
  figuier: L('Figuier, Les merveilles de la science, supplement', 'https://archive.org/details/b21496626_0005'),
  brit: L('Britannica, Stagecraft: Electrification', 'https://www.britannica.com/art/stagecraft/Electrification'),
  rbo: L('Royal Ballet and Opera, Giselle', 'https://www.rbo.org.uk/tickets-and-events/giselle-marius-petipa-details'),
  mac: L('MacArthur Foundation, Tipton', 'https://www.macfound.org/fellows/class-of-2008/jennifer-tipton'),
  eifman: L('Eifman Ballet, Red Giselle', 'https://eifmanballet.com/performances/5'),
  seattle: L('The Seattle Times, 2003', 'https://archive.seattletimes.com/archive/20030503/giselle03/ballerina-breakdown-gives-grist-to-giselle'),
  semper: L('Semperoper Dresden', 'https://www.semperoper.de/en/whats-on/schedule/stid/giselle/60810.html'),
  pnb: L('Pacific Northwest Ballet', 'https://www.pnb.org/repertory/giselle/'),
  nyu: L('Jennifer Homans, The New Yorker, 2019', 'https://www.newyorker.com/magazine/2019/04/22/akram-khan-remakes-giselle'),
  btg: L('British Theatre Guide', 'https://www.britishtheatreguide.info/reviews/akram-khan-s-gi-sadlers-well-13728'),
  harss: L('DanceTabs, 2019', 'https://dancetabs.com/2019/11/bolshoi-ballet-giselle-ratmansky-premiere-moscow/'),
  baker: L('Boston Ballet, Baker interview', 'https://www.bostonballet.org/stories/brandon-stirling-baker-lighting-design/'),
  siegel: L('The Arts Fuse, 2019', 'https://artsfuse.org/189152/dance-review-giselle-now-at-the-boston-ballet/'),
  serie: L('Sérié, Robert le diable, Bru Zane', 'https://bruzanemediabase.com/sites/default/files/2024-01/robert_le_diable_serie_en.pdf'),
  penzel: L('Penzel, Theatre Lighting Before Electricity, 1978', 'https://doi.org/10.1353/book.77792'),
  palmer: L('Palmer, Appia and the first scenographic turn, 2015', 'https://eprints.whiterose.ac.uk/id/eprint/86263/'),
  appia: L('Appia, Die Musik und die Inscenierung, 1899', 'https://archive.org/details/diemusikunddiein00appi'),
  mccandless: L('McCandless, A Method of Lighting the Stage', 'https://archive.org/details/methodoflighting00mcca'),
  skelton: L('Skelton, Handbook of Dance Stagecraft, 1955', 'https://www.d.umn.edu/~mharvey/handbook5511.html'),
  halogen: L('Edison Tech Center, Halogen lamps', 'https://edisontechcenter.org/halogen.html'),
  vl: L('ETC, A casual history of moving lights, 2020', 'https://blog.etcconnect.com/2020/09/history-of-moving-lights'),
  led: L('American Theatre, Charge of the LED Brigade, 2018', 'https://americantheatre.org/2018/06/19/charge-of-the-led-brigade/'),
  dno: L('LSI, Dutch National Opera & Ballet invests in LED, 2021', 'https://www.lsionline.com/news/dutch-national-opera-ballet-invests-in-led'),
  opEnv: L('Paris Opéra, environmental policy', 'https://www.operadeparis.fr/en/about/institution/the-paris-operas-environmental-policy'),
  robe: L('LSI, Robe profiles join Opéra national de Paris, 2023', 'https://lsionline.com/news/robe-profiles-join-opera-national-de-paris'),
  mead: L('SeeingDance, 2022', 'https://www.seeingdance.com/badisches-staatsballett-giselle-221214/'),
  herald: L('Ballet Herald, 2023', 'https://www.balletherald.com/pacific-northwest-ballet-giselle-review-2023/'),
  sweeney: L('CriticalDance, 2016', 'https://criticaldance.org/betroffenheit-crystal-pite-jonathan-young-kidd-pivot-electric-company-theatre/'),
  inger: L('Paris Opéra, Giselle 2027', 'https://www.operadeparis.fr/en/season-26-27/ballet/giselle'),
  visser: L('Paris Opéra, Tom Visser', 'https://www.operadeparis.fr/en/artists/tom-visser'),
};
const YT = (id) => `https://www.youtube.com/watch?v=${id}`;

// act: 1 or 2 labels a line with its act; 0 for both. level: how strongly the moment relights the stage.
export const LIGHT = {
  title: 'The stage, its machines and its\u00a0light',
  lede: 'Gautier wrote light into the libretto itself: Act I opens when it is barely day, and Act II under the blue glow of a very bright moon. The timeline follows the stage that made such light possible, from the candles of the old Opéra to Paris in 2027.',
  hint: 'Scroll, swipe or use the arrow keys. The browser’s back button steps back in time.',
  rows: [
    { year: '1720 to 1822', level: 0.2, name: 'Paris Opéra', who: 'Candles, oil lamps, then gas',
      lines: [
        { act: 0, t: 'Until 1720, Moynet writes, tallow candles lit the theatre. The Opéra kept men to snuff them, and the public often applauded their skill.', s: [SRC.moynet] },
        { act: 0, t: 'Wax candles came next at the Opéra, then the Argand lamp, called the quinquet. In 1822 gas arrived on the stage.', s: [SRC.moynet] },
        { act: 0, t: 'Gas needed a lampiste in a small booth at the proscenium. By turning taps he could darken the stage step by step, starting with the footlights, then the first batten.', s: [SRC.moynet] },
        { act: 0, t: 'The great danger of the footlights, Moynet writes, is fire, above all for the light costumes of the ballet.', s: [SRC.moynet] },
      ],
      figs: [
        { src: 'assets/light/herse.webp', w: 900, h: 565, alt: 'Engraving of a gas batten: a long metal hood with a row of gas jets, hung on chains.', cap: 'A herse: a sheet-iron hood over a row of gas jets, hung on chains above the stage. Moynet, 1888, fig. 23.' },
        { src: 'assets/light/gazier.webp', w: 900, h: 754, alt: 'Engraving of a wall of gas taps under painted labels, with a chair at the left.', cap: 'The gasman’s post: taps for the footlights, the side lights, the house and the battens. Moynet, 1888, fig. 24.' },
      ] },
    { quote: { t: '“La lueur bleue d’une lune très-vive”', by: 'Gautier, libretto of Giselle, Act II' }, year: '1841', level: 0.45, name: 'Paris Opéra', who: 'Gas light and a blue moon',
      lines: [
        { act: 1, t: 'Gautier opens Act I on a grape harvest: “il fait à peine jour”, it is barely day.', s: [SRC.gautier] },
        { act: 2, t: '“La lueur bleue d’une lune très-vive”, the blue glow of a very bright moon, lights a scene “d’un aspect froid et vaporeux”, cold and misty.', s: [SRC.gautier] },
        { act: 2, t: 'In the synopsis of the Paris Opéra, the first light of day forces the ghosts to flee.', s: [SRC.opera] },
      ],
      watch: { u: YT('rqm-JMVe1Pc'), t: 'Paris Opéra trailer' } },
    { year: '1846', name: 'Paris Opéra', who: 'The electric arc', level: 0.7,
      lines: [
        { act: 0, t: 'Britannica credits the Opéra with the earliest electric arc effect, a beam of sunlight, as early as 1846, and with the earliest spotlight.', s: [SRC.brit] },
        { act: 0, t: 'Moynet calls the electric sun of Le Prophète at the Opéra the most dazzling sun effect of all: it blinds the audience.', s: [SRC.moynet] },
        { act: 0, t: 'At the Opéra, Moynet writes, electric light was all but permanent: a room under the roof held batteries of forty to fifty cells, and wires ran to a cupboard on every level. Special staff ran the service.', s: [SRC.moynet] },
        { act: 0, t: 'Penzel adds that the Opéra used arcs again in 1860 for spots and floods in Rossini’s Mosè in Egitto. The arc never rivalled gas: it was noisy and as hard to run as the limelight.', s: [SRC.penzel] },
      ],
      figs: [
        { src: 'assets/light/soleil.webp', glow: true, w: 700, h: 1124, alt: 'Engraving of a stagehand beside a cone of metal plates on a tripod, throwing out rays of light, with costumed extras behind him.', cap: 'A sun apparatus: a reflector and a cone of metal plates on a stand, lit by intense oxyhydrogen light. Moynet, 1888, fig. 53.' },
      ] },
    { year: '1879 to 1886', name: 'Paris Opéra', who: 'The incandescent lamp', level: 0.85,
      lines: [
        { act: 0, t: 'Within one year of Edison’s practical electric lamp of 1879, Britannica writes, the Opéra took up the new system.', s: [SRC.brit] },
        { act: 0, t: 'In 1886 Edison built a dynamo for the Opéra strong enough to feed a thousand incandescent lamps. Louis Figuier writes that it weighed about ten tonnes and stood in the cellars.', s: [SRC.figuier] },
      ],
      figs: [
        { src: 'assets/light/dynamo.webp', w: 760, h: 899, alt: 'Engraving of a heavy dynamo: two tall iron electromagnets over a horizontal armature on a cast-iron bed.', cap: 'Edison’s dynamo for the Opéra, 1886. Figuier, Les merveilles de la science, supplement, fig. 375.' },
      ] },
    { quote: { t: '“Painterly lighting that evokes mood and sculpts movement”', by: 'The MacArthur Foundation on Jennifer Tipton' }, year: '1985', level: 1, name: 'Peter Wright, The Royal Ballet', who: 'Original lighting by Jennifer Tipton, re-created by David Finn',
      lines: [
        { act: 0, t: 'Naming Tipton a Fellow in 2008, the MacArthur Foundation praised her “painterly lighting that evokes mood and sculpts movement” and said she pioneered white light in theatre and dance.', s: [SRC.rbo, SRC.mac] },
      ],
      watch: { u: YT('ynbDOO6qoeo'), t: 'Royal Ballet and Opera trailer' } },
    { quote: { t: '“Imaginative, eerie lighting effects”', by: 'Misha Berson, The Seattle Times' }, year: '1997', level: 1, name: 'Boris Eifman, Red Giselle', who: 'Production design by Slava Okunev',
      lines: [
        { act: 0, t: 'Misha Berson saw a shifting environment of moving mirrors, splashes of bright colour and “imaginative, eerie lighting effects”.', s: [SRC.seattle] },
        { act: 0, t: 'Eifman Ballet gives the premiere of Red Giselle as 28 January 1997.', s: [SRC.eifman] },
      ],
      watch: { u: YT('K7-eMk3WkF8'), t: 'Eifman Ballet video' } },
    { quote: { t: '“The most magnificent, mist-covered moon”', by: 'David Mead, SeeingDance' }, year: '2008', level: 1, name: 'David Dawson, Semperoper Ballett', who: 'Lighting by Bert Dalhuysen',
      lines: [
        { act: 2, t: 'Seeing the same Giselle in Karlsruhe in 2022, David Mead found Act II “backed by the most magnificent, mist-covered moon, beautifully lit by Bert Dalhuysen”.', s: [SRC.mead] },
      ], watch: { u: YT('gaY-2sUUcqA'), t: 'Semperoper excerpt' }, s: [SRC.semper] },
    { quote: { t: '“Earthly lighting places us at just before dawn”', by: 'Nadia Vostrikov, Ballet Herald' }, year: '2011', level: 1, name: 'Pacific Northwest Ballet', who: 'Lighting by Randall G. Chiarelli',
      lines: [
        { act: 1, t: 'Reviewing the 2023 revival, Nadia Vostrikov wrote that “Randall G. Chiarelli’s earthly lighting places us at just before dawn in the quaint farming town”.', s: [SRC.herald] },
        { act: 0, t: 'In Marian Smith’s notes for the company, every element of the ballet, the lighting among them, helps communicate the contrast between the real world and the unreal one.', s: [SRC.pnb] },
      ],
      watch: { u: YT('2F2ULPppCGE'), t: 'Pacific Northwest Ballet video' } },
    { quote: { t: '“Strong conelike spots of thick, misty air”', by: 'Jennifer Homans, The New\u00a0Yorker' }, year: '2016', level: 1, name: 'Akram Khan, English National Ballet', who: 'Lighting by Mark Henderson',
      lines: [
        { act: 0, t: 'Jennifer Homans, who saw the production in Chicago in 2019, writes that the lighting “bathes the dancers in ruby reds, heavy chiaroscuro, and strong conelike spots of thick, misty air”.', s: [SRC.nyu] },
        { act: 0, t: 'Vera Liber calls it “dark, murky and disturbing”.', s: [SRC.btg] },
      ],
      watch: { u: YT('EHPT8IglL0s'), t: 'English National Ballet trailer' } },
    { quote: { t: '“When the clock strikes midnight, lights begin to flicker in the trees”', by: 'Marina Harss, DanceTabs' }, year: '2019', level: 1, name: 'Alexei Ratmansky, Bolshoi Theatre', who: 'Choreography by Alexei Ratmansky',
      lines: [
        { act: 1, t: 'The grassy knoll, Harss adds, “is poorly lit and difficult to make out”.', s: [SRC.harss] },
        { act: 0, t: 'When the clock strikes midnight, Marina Harss writes, lights begin to flicker in the trees, though their slightly neon tinge mars the effect.', s: [SRC.harss] },
      ],
      watch: { u: YT('xFFuKfyhVuE'), t: 'Bolshoi Theatre video' } },
    { quote: { t: '“Icy shafts from the sides, twinkling projections, and blue-lit fogs”', by: 'Marcia B. Siegel, The Arts Fuse' }, year: '2019', level: 1, name: 'Boston Ballet', who: 'Directed by Larissa Ponomarenko, lighting by Brandon Stirling Baker',
      lines: [
        { act: 1, t: 'An aesthetic “filled with hope, sunlight, and humanity”, inspired by a storybook romance.', s: [SRC.baker] },
        { act: 2, t: '“A cold afterlife lacking any sense of natural color.” The contrast, he says, “directly matched the choreography”.', s: [SRC.baker] },
        { act: 0, t: 'After the “dawn-to-noon effects” of the first act, Marcia B. Siegel writes, the forest scene was “a spectacle in itself”.', s: [SRC.siegel] },
      ] },
    { quote: { t: '“Before there was any choreography”', by: 'Crystal Pite on bringing in Tom Visser, as reported by Stuart Sweeney' }, year: '2027', level: 1, name: 'Johan Inger, Paris Opéra', who: 'Lighting by Tom Visser',
      lines: [
        { act: 0, t: 'For Betroffenheit, Stuart Sweeney reports, Crystal Pite explained that the set designer Jay Gower Taylor and the lighting designer Tom Visser were involved “before there was any choreography”.', s: [SRC.sweeney] },
        { act: 0, t: 'The Opéra’s biography says Visser began in musical theatre at 18, moved into contemporary dance at 24, and has lit work by Crystal Pite, Alexander Ekman and Inger.', s: [SRC.inger, SRC.visser] },
      ],
      watch: { u: YT('ozQCj7DoQBA'), t: 'Johan Inger on his Giselle' } },
  ],
};


// what each moment is about: the light, the machines of the stage, or the life behind it
const KIND = { light: 'Light', machine: 'Machinery', life: 'Backstage life' };

// The whole Backstage room as one timeline: the light rows above, merged with the room's own pages (js/sections.js,
// matched by heading) and their figures (js/media.js, by page index). Every moment keeps a year stated by its text.
const MOMENTS = [
  { row: '1720 to 1822', era: 'Before Giselle' },
  { year: '1805', page: 2, level: 0.3, name: 'Paris Opéra', who: 'Pierre-Luc-Charles Cicéri, painter', quote: { t: '“A great specialist of lighting effects, sunrises, moonlight and evocations from beyond the grave”', by: 'Serge Lifar on Cicéri, quoted by the Paris Opéra' } },
  { year: '1821', page: 0, level: 0.35, name: 'Salle Le Peletier', who: 'The stage cage, measured by Donnet', media: [0, 1], opened: true, kind: 'machine' },
  { year: '1821', level: 0.35, kind: 'machine', name: 'From the Rue de Richelieu', who: 'The old machines move house',
    quote: { t: '“Sets, stage machinery, but also woodwork and carpentry”', by: 'The Paris Opéra on what Debret reused' },
    lines: [
      { act: 0, t: 'Building the Salle Le Peletier, the architect Debret reused many parts of the theatre in the Rue de Richelieu, the Opéra writes: sets, stage machinery, woodwork and carpentry.', s: [SRC.peletier] },
      { act: 0, t: 'The house opened on 16 August 1821, seven months late, with room for 1,800 spectators.', s: [SRC.peletier] },
    ] },
  { year: '1822', level: 0.4, name: 'Paris Opéra', who: 'Gas comes to the Opéra',
    quote: { t: '“No modern stage could afford to be without it.”', by: 'Frederick Penzel on gas, 1978' },
    lines: [
      { act: 0, t: 'Louis XVIII had the Opéra in mind for gas, Frederick Penzel writes, and sent his household minister to London in 1819 (some sources say 1818) to study theatre lighting.', s: [SRC.penzel] },
      { act: 0, t: 'The engineers Darcet and Cagniard de la Tour built a gas works in Montmartre. Inside the theatre the work took eight days, and in August 1821 the Opéra reopened with a ballet, Filets du Vulcain.', s: [SRC.penzel] },
      { act: 0, t: 'The first production lit entirely by gas followed on 6 February 1822.', s: [SRC.penzel] },
    ] },
  { year: '1831', level: 0.4, name: 'Robert le diable, Paris Opéra', who: 'Sets by Cicéri, gas from the flies',
    quote: { t: '“The shimmering, silvery light of the moon”', by: 'Le Globe, 3 December 1831, quoted by Pierre Sérié' },
    lines: [
      { act: 0, t: 'Ten years before Giselle, Pierre Sérié writes, drawing on the memoirs of the director Véron, the cloister scene was played on a nearly dark stage, with the footlights and the chandelier put out.', s: [SRC.serie] },
      { act: 0, t: 'Gas lit the moon “for the first time from the flies, which illuminated the stage according to the laws of nature, from above”.', s: [SRC.serie] },
    ] },
  { year: '1837', level: 0.5, name: 'Limelight', who: 'Drury Lane, London',
    quote: { t: '“The operator strives to pursue and overtake her with this lamp”', by: 'An observer on the dancer, quoted by Penzel' },
    lines: [
      { act: 0, t: 'Limelight was probably first used in the theatre on 30 November 1837 at Drury Lane, Scott Palmer writes, in the premiere of Balfe’s Joan of Arc.', s: [SRC.palmer] },
      { act: 0, t: 'At first, Penzel writes, limelights seem to have been used mostly for moonlight, probably because of their greenish colour.', s: [SRC.penzel] },
      { act: 0, t: 'Crossing the rays of lamps of different tints, a writer he quotes explains, could produce “strange twilight and soft moonlight effects”.', s: [SRC.penzel] },
      { act: 0, t: 'With lenses came the first spotlights, and the follow spot that chased the dancer across the stage.', s: [SRC.penzel] },
    ] },
  { year: '1840', level: 0.4, kind: 'machine', name: 'The flies of the Salle Le Peletier', who: 'A builder’s critique, one year before Giselle',
    quote: { t: '“Des accidents très graves”', by: 'Architectonographie des théâtres, 2nd series, 1840, p. 121. Very serious accidents (our translation)' },
    lines: [
      { act: 0, t: 'Nine roof trusses span the stage of the Opéra in the Rue Le Peletier, the volume of 1840 records.', s: [SRC.kaufmann] },
      { act: 0, t: 'Its author regrets that the gridiron does not reach over the service galleries. The lines must then turn through indirect pulleys, hidden from view and often unreliable, which can cause delays, breakages and even very serious accidents.', s: [SRC.kaufmann] },
    ] },
  { era: 'Giselle, 1841', year: '1841', page: 3, level: 0.45, name: 'Giselle', who: 'Decoration by Cicéri', media: [3] },
  { row: '1841', page: 1 },
  { year: '1841', page: 4, level: 0.3, name: 'Giselle, Act II', who: 'How the Wilis appeared, in the Justamant and Stepanov notations', media: [4], kind: 'machine' },
  { row: '1846', era: 'Arc light and flame' },
  { year: '1861', level: 0.6, name: 'The old Paris Opéra', who: 'A safer footlight',
    quote: { t: '“Stories of actors set afire by them are innumerable.”', by: 'Frederick Penzel on gas footlights' },
    lines: [
      { act: 0, t: 'Gas footlights were larger and hotter than oil ones, Penzel writes, and a danger to anyone who came too close. Costumes were fireproofed and wire screens set before the flames.', s: [SRC.penzel] },
      { act: 0, t: 'In July 1861 the firm of Melon and Lecoq rebuilt the Opéra’s footlights: the burners sat eighty centimetres below the stage, enclosed, their light thrown up by curved reflectors through ground glass.', s: [SRC.penzel] },
      { act: 0, t: '“The eyes of the actors are not dazzled,” The Builder reported.', s: [SRC.penzel] },
    ] },
  { year: '1862', page: 5, level: 0.6, name: 'Paris Opéra', who: 'Emma Livry', media: [5], kind: 'life' },
  { year: '1873', level: 0.7, kind: 'life', name: 'Salle Le Peletier', who: 'The fire',
    quote: { t: '“Nearly everything was destroyed in the blaze”', by: 'The Paris Opéra' },
    lines: [
      { act: 0, t: 'The Opéra’s history dates the great fire to 28 October 1873, its exhibition on the Salle Le Peletier to the night of 28 to 29 October. Sets, costumes and scores were lost.', s: [SRC.peletier, SRC.peletierFocus] },
      { act: 0, t: 'The Opéra’s prompter and Charles Nuitter saved some of the house’s historic documents.', s: [SRC.peletier] },
      { act: 0, t: 'The Palais Garnier was not yet finished, so the company moved to the Salle Ventadour in the meantime.', s: [SRC.peletier] },
    ] },
  { year: '1875', level: 0.8, name: 'The new Paris Opéra', who: 'Charles Garnier’s building, gas at its largest', credit: '960', role: 'Gas jets on 88 stopcocks',
    lines: [
      { act: 0, t: 'Garnier’s Opéra opened on 5 January 1875. Its lighting ran through more than twenty-eight miles of gas piping, Penzel writes, and its gas table had eighty-eight stopcocks controlling 960 jets.', s: [SRC.penzel] },
      { act: 0, t: 'The French called the gas table the jeu d’orgue. At the Opéra it was over ten metres long and sat in front of and below the apron, where the lighting man could see the effect of each cue.', s: [SRC.penzel] },
    ] },
  { year: '1875', level: 0.8, kind: 'life', name: 'Eight in the morning', who: 'A Paris stage wakes up, after Moynet',
    figs: [{ src: 'assets/light/moynet-morning.webp', glow: true, w: 700, h: 1116, alt: 'Engraving of an empty stage in half-light: a ragged border of painted cloths overhead, flats against the wall, a stool and a table before a tall iron net that closes off the house.', cap: 'The theatre at eight in the morning, the iron net down. Moynet, 1888, fig. 1.' }], s: [SRC.moynet],
    quote: { t: '“Il est huit heures du matin, le théâtre s’éveille”', by: 'Moynet. It is eight in the morning, the theatre wakes (our translation)' },
    lines: [
      { act: 0, t: 'Moynet walks his reader through a Paris theatre of his own day. In place of the front curtain stands an iron net on an iron frame, a precaution against fire.', s: [SRC.moynet75] },
      { act: 0, t: 'By the fireman on duty lie buckets, a dozen axes, as many hooks on long poles, sponges on poles and a dozen leather hoses.', s: [SRC.moynet75] },
      { act: 0, t: 'Two machinists wind up the iron curtain. In theatre speech one “appuie” a cloth when raising it and “charge” it when lowering it.', s: [SRC.moynet75] },
      { act: 0, t: 'Two or three shadows with lanterns sweep the house and look for things the audience forgot or lost the night before.', s: [SRC.moynet75] },
    ] },
  { year: '1875', level: 0.8, kind: 'machine', name: 'Under the stage', who: 'The floor, the traps and the cellars, after Moynet',
    figs: [{ src: 'assets/light/moynet-plan.webp', w: 900, h: 748, alt: 'Plan of a large stage: on the left the floor divided into planes, on the right the timber frame of the cellar below.', cap: 'Plan of a large theatre: the floor on the left, the cellar on the right. Moynet, 1888, fig. 5.' }], s: [SRC.moynet],
    quote: { t: '“Pour la sûreté des danseurs, chaussés très légèrement”', by: 'Moynet, p. 43. For the safety of the dancers, whose shoes are very light (our translation)' },
    lines: [
      { act: 0, t: 'The stage floor is mobile, Moynet writes: it can vanish in a few minutes and be put back as fast.', s: [SRC.moynet75] },
      { act: 0, t: 'It is cut into planes, and the planes into traps and costières, the slots through which the masts that carry the scenery run.', s: [SRC.moynet75] },
      { act: 0, t: 'The slots usually stay open for the scene changes. Above all before a ballet, they are closed with wooden rods shod with iron, for the safety of the dancers.', s: [SRC.moynet75] },
      { act: 0, t: 'Below there are usually three cellar levels, and in a well-organised theatre a fourth and a fifth. They are counted from the stage down.', s: [SRC.moynet75] },
    ] },
  { year: '1875', level: 0.8, kind: 'machine', name: 'In the flies', who: 'How a flight worked, after Moynet',
    quote: { t: '“L’effet est gracieux et saisissant”', by: 'Moynet on the flight, p. 83. The effect is graceful and striking (our translation)' },
    lines: [
      { act: 0, t: 'In a flight, Moynet explains, a chariot hangs from wires. As the wires shorten while the rig travels across the stage, the two movements combine into a slanting, rising course.', s: [SRC.moynet75] },
      { act: 0, t: 'Such flights made up most theatre machines of the previous century, he writes. With the pagan gods gone they had become almost curiosities, though one still saw them.', s: [SRC.moynet75] },
      { act: 0, t: 'The effect works best when no very bright sky hangs behind the wires.', s: [SRC.moynet75] },
    ] },
  { year: '1875', level: 0.8, kind: 'machine', name: 'Weather by hand', who: 'Thunder, snow and wind, after Moynet',
    figs: [{ src: 'assets/light/moynet-wind.webp', w: 800, h: 524, alt: 'Engraving of a wind machine: a slatted wooden drum on a timber frame, with a toothed wheel and a crank at one end.', cap: 'A machine for making wind. Moynet, 1888, fig. 54.' }], s: [SRC.moynet],
    quote: { t: '“Imitant, à s’y méprendre, le sifflement du vent”', by: 'Moynet on the wind machine. Mimicking the whistle of the wind to perfection (our translation)' },
    lines: [
      { act: 0, t: 'Distant thunder comes from a sheet of iron shaken faster and faster. Once, Moynet writes, a barrow with polygonal wheels, loaded with stones, was rolled along the corridors of the flies.', s: [SRC.moynet75] },
      { act: 0, t: 'Snow is mostly small pieces of paper, scattered by the handful by stagehands on the flying bridges. White wool clippings were tried and given up as too costly.', s: [SRC.moynet75] },
      { act: 0, t: 'For wind, a cylinder turned by a crank rubs against a stretched silk cloth, and the silk makes a continuous grinding.', s: [SRC.moynet75] },
    ] },
  { row: '1879 to 1886' },
  { era: 'Light as a craft', year: '1899', level: 0.75, name: 'Adolphe Appia', who: 'Die Musik und die Inscenierung, Munich, 1899',
    quote: { t: '“Wahres Licht ist der Sohn der Nacht”', by: 'H. S. Chamberlain, quoted by Appia, p. 49. True light is the son of night (our translation)' },
    lines: [
      { act: 0, t: 'By light, Appia writes in a footnote, he means “aktives, gestaltendes Licht”, active, shaping light, more than the mere fact of seeing.', s: [SRC.appia] },
      { act: 0, t: 'He lists four ways of lighting the stage at once and calls the footlight, which lights scenery and singers from the front and from below, “diese merkwürdige Mißgeburt unserer Theater”, this strange freak of our theatres.', s: [SRC.appia] },
    ] },
  { year: '1932', level: 0.9, name: 'Stanley McCandless', who: 'A Method of Lighting the Stage, first published 1932, quoted from the edition of 1947',
    quote: { t: '“Something more than a medium to promote visibility”', by: 'Stanley McCandless, p. 13' },
    lines: [
      { act: 0, t: 'Light, McCandless writes, “becomes a determining element in the composition of a stage picture”, and it creates “that intangible dramatic essence called mood”.', s: [SRC.mccandless] },
      { act: 0, t: 'For form he sets the light at 45° in plan and in elevation, “along a diagonal drawn between the extreme corners of a cube”.', s: [SRC.mccandless] },
    ] },
  { year: '1955', level: 0.9, name: 'Tom Skelton, Dance Magazine', who: 'Handbook of Dance Stagecraft, November 1955',
    quote: { t: '“To give maximum plasticity to the body, the light source should be 45 degrees to the side.”', by: 'Tom Skelton' },
    lines: [
      { act: 0, t: 'Skelton’s handbook appeared in Dance Magazine in November 1955, in the part on lighting.', s: [SRC.skelton] },
    ] },
  { year: '1955', level: 1, name: 'General Electric, Nela Park', who: 'The tungsten-halogen lamp',
    quote: { t: '“Extremely hot”', by: 'Edison Tech Center on the halogen lamp' },
    lines: [
      { act: 0, t: 'Elmer Fridrich and Emmet Wiley developed the halogen lamp at General Electric in 1955, the Edison Tech Center writes.', s: [SRC.halogen] },
      { act: 0, t: 'The lamp is “extremely hot (easily capable of causing severe burns if the lamp is touched)”.', s: [SRC.halogen] },
    ] },
  { year: '1981', level: 1, name: 'Vari-Lite VL1', who: 'The moving light', credit: 'VL1', role: 'Moving light',
    lines: [
      { act: 0, t: 'The first Genesis tour with the VL1 started in Barcelona in 1981, Rachel Frederick writes for ETC.', s: [SRC.vl] },
    ] },
  { row: '1985', era: 'Productions' },
  { row: '1997' },
  { year: '2007 to 2008', level: 1, name: 'LED on stage', who: 'Michael Lincoln, lighting designer, in American Theatre',
    quote: { t: '“We’ve never had a source before that instantly changes color”', by: 'Michael Lincoln' },
    lines: [
      { act: 0, t: 'Around 2007 and 2008, Jerald Raymond Pierce writes, LED lights were just starting to hit stages around the world.', s: [SRC.led] },
      { act: 0, t: 'Michael Lincoln says they “use about 10 percent of the power that an old fixture uses”.', s: [SRC.led] },
    ] },
  ...['2008', '2011', '2016'].map((row) => ({ row })),
  { row: '2019', n: 0 }, { row: '2019', n: 1 },
  { year: '2021', level: 1, name: 'Dutch National Opera & Ballet', who: 'LED in place of halogen', credit: '162', role: 'LED spotlights',
    lines: [
      { act: 0, t: 'In March 2021 the company ordered 162 LED spotlights from JB-Lighting to replace, in the words of the deputy technical director Pieter Huijgen, its “current halogen spotlights and spotlights with a discharge lamp”.', s: [SRC.dno] },
    ] },
  { year: '2023', level: 1, name: 'Paris Opéra', who: 'LED at Bastille and the Palais Garnier', credit: '85%', role: 'LED stage light, Palais Garnier',
    lines: [
      { act: 0, t: 'In 2023, the Opéra writes, LEDs were used in 70% of stage lighting at Bastille and 85% at the Palais Garnier.', s: [SRC.opEnv] },
      { act: 0, t: 'For the side booms at Bastille, the head of lighting Nicolas Beaud said, “We chose to replace the existing fixtures (halogen profiles and PCs)”.', s: [SRC.robe] },
    ] },
  { row: '2027' },
];

const GAS = [0.93, 0.86, 0.68], DIM = [0.42, 0.40, 0.37];   // one accent, a pale gas flame; the stage relights toward it
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ACT = { 1: 'Act I', 2: 'Act II' };
const lerp = (a, b, t) => a + (b - a) * t;
const toHex = (c) => '#' + c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
const reduced = () => document.documentElement.classList.contains('reduce') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const first = (y) => +y.slice(0, 4);
const kebab = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const slug = (m) => `${m.year.replace(/ to /, '-')}-${kebab(m.name)}`;   // stable: the sources page links to these
const Y0 = 1720, Y1 = 2027;

function build(spreads, media, opening) {
  return MOMENTS.map((d) => {
    let m;
    if (d.row) { const rs = LIGHT.rows.filter((r) => r.year === d.row); m = { ...rs[d.n || 0], lines: [...(rs[d.n || 0].lines || [])] }; }
    else m = { ...d, lines: [...(d.lines || [])] };
    if (d.era) m.era = d.era;
    const sp = d.page != null ? spreads[d.page] : null;
    if (sp) m.lines.push({ act: 0, t: sp.body, s: sp.sources, h: sp.h });
    if (d.opened && opening) m.lines.unshift({ act: 0, t: 'The hall in rue Le Peletier opened on 16 August 1821.', s: opening.sources });
    if (d.media) m.figs = d.media.map((k) => media.find((x) => x.index === k)).filter(Boolean)
      .map((x) => ({ src: x.src, alt: x.alt, glow: true, cap: `${x.caption}. ${x.credit}.` }));   // the room's scans and photographs keep their own tones
    return m;
  });
}

function middle(m) {
  if (m.figs && m.figs.length) return `<div class="ltp-figs n${Math.min(m.figs.length, 2)}">` + m.figs.slice(0, 2).map((f) => `<figure class="ltp-fig${f.glow ? ' glow' : ''}"><img src="${esc(f.src)}" alt="${esc(f.alt)}" decoding="async"><figcaption>${esc(f.cap)}</figcaption></figure>`).join('') + '</div>';
  if (m.quote) return `<blockquote class="ltp-quote"><p>${esc(m.quote.t)}</p><footer>${esc(m.quote.by)}</footer></blockquote>`;
  if (m.credit) return `<p class="ltp-credit"><span>${esc(m.role || 'Lighting')}</span>${esc(m.credit)}</p>`;
  return '';
}

function text(m) {
  const srcs = [...new Map([...(m.s || []), ...m.lines.flatMap((l) => l.s || [])].map((x) => [x.u, x])).values()];
  const pull = m.quote && m.figs && m.figs.length   // the figures hold the middle, so the quote heads the column
    ? `<blockquote class="ltp-pull"><p>${esc(m.quote.t)}</p><footer>${esc(m.quote.by)}</footer></blockquote>` : '';
  return pull + m.lines.map((l) => `${l.h ? `<h5 class="ltp-h">${esc(l.h)}</h5>` : ''}<p class="ltp-line">${l.act ? `<span class="ltp-act">${ACT[l.act]}</span> ` : ''}${esc(l.t)}</p>`).join('')
    + `<ul class="ltp-src">${srcs.map((x) => `<li><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}&nbsp;↗</a></li>`).join('')}`
    + `${m.watch ? `<li><a href="${esc(m.watch.u)}" target="_blank" rel="noopener">Watch: ${esc(m.watch.t)}&nbsp;↗</a></li>` : ''}</ul>`;
}

let started = false;
async function init() {
  const panel = document.getElementById('pel-backstage'), root = panel && panel.closest('.pel');
  if (!panel) {   // other modules read LIGHT before the theatre is built: wait for the room to exist
    const mo = new MutationObserver(() => { if (document.getElementById('pel-backstage')) { mo.disconnect(); init(); } });
    mo.observe(document.body, { childList: true, subtree: true });
    return;
  }
  if (started) return;
  started = true;
  let spreads = [], media = [], opening = null;
  try {
    const [sec, med] = await Promise.all([import('./sections.js'), import('./media.js')]);
    const all = sec.SECTIONS || [];
    spreads = (all.find((x) => x.id === 'backstage') || {}).spreads || [];
    opening = all.flatMap((x) => x.spreads || []).find((x) => /opened on 16\sAugust 1821/.test(x.body || '')) || null;
    media = (med.MEDIA && med.MEDIA.backstage) || [];
  } catch (e) { /* the light rows stand alone */ }
  const M = build(spreads, media, opening).filter((m) => m && m.year), n = M.length;

  const P = document.createElement('section');
  P.className = 'ltp'; P.hidden = true; P.tabIndex = -1; P.setAttribute('aria-label', 'Backstage');
  P.innerHTML = `<header class="ltp-head"><button type="button" class="ltp-back">Back to&nbsp;the&nbsp;hall</button><p class="ltp-title">Backstage. ${esc(LIGHT.title)} <a class="ltp-srcs" href="sources.html#stage-lighting">Sources and&nbsp;licences</a></p><p class="ltp-count"><button type="button" class="ltp-prev" aria-label="Previous moment">←</button><span aria-hidden="true"></span><button type="button" class="ltp-next" aria-label="Next moment">→</button></p></header>`
    + `<div class="ltp-lead"><div class="ltp-year" aria-hidden="true"></div><h4 class="ltp-sr"></h4><p class="ltp-kind"></p><p class="ltp-name"></p><p class="ltp-who"></p></div>`
    + `<div class="ltp-mid"></div><div class="ltp-col" aria-live="polite"></div>`
    + `<nav class="ltp-ruler" aria-label="Timeline"><p class="ltp-lede">${esc(LIGHT.lede)}</p><div class="ltp-eras">${M.map((m, i) => m.era ? `<button type="button" data-era="${i}" style="--x:${((first(m.year) - Y0) / (Y1 - Y0)).toFixed(4)}">${esc(m.era)}</button>` : '').join('')}<span class="ltp-keys">${Object.entries(KIND).map(([k, t]) => `<span data-kind="${k}">${t}</span>`).join('')}</span></div><div class="ltp-track"><span class="ltp-end">${Y0}</span><span class="ltp-end r">${Y1}</span><i class="ltp-mark"></i>`
    + M.map((m, i) => { const same = M.slice(0, i).filter((o) => o.year === m.year).length; return `<button type="button" data-i="${i}" data-kind="${m.kind || 'light'}" style="--x:${((first(m.year) - Y0) / (Y1 - Y0)).toFixed(4)};--o:${same}" aria-label="${esc(m.year)}, ${esc(m.name)}"><span>${esc(m.year.replace(' to ', '–'))}</span></button>`; }).join('')
    + `</div><p class="ltp-hint">${esc(LIGHT.hint)}</p></nav>`;
  panel.parentNode.insertBefore(P, panel);
  const $ = (q) => P.querySelector(q);
  const beams = createBeams(P, reduced);
  const yearEl = $('.ltp-year'), mid = $('.ltp-mid'), col = $('.ltp-col'), mark = $('.ltp-mark');
  const ticks = [...P.querySelectorAll('.ltp-track button')];
  const eras = [...P.querySelectorAll('.ltp-eras button')];
  for (const m of M) for (const f of m.figs || []) { const im = new Image(); im.decoding = 'async'; im.src = f.src; }   // every figure ready before it is needed
  let cur = -1, busy = 0, depth = 0, quiet = false;

  // the year as an odometer: every changed figure rolls through the digits between the old year and the new one,
  // all at once, the way a counter turns
  function setYear(y, still) {
    const want = y.split(' to ');
    while (yearEl.children.length > want.length) yearEl.lastChild.remove();
    want.forEach((txt, li) => {
      let row = yearEl.children[li];
      if (!row) { row = document.createElement('div'); row.className = 'ltp-row'; yearEl.appendChild(row); }
      const chars = [...txt];
      while (row.children.length > chars.length) row.lastChild.remove();
      chars.forEach((ch, ci) => {
        let slot = row.children[ci];
        if (!slot) { slot = document.createElement('span'); slot.className = 'ltp-slot'; row.appendChild(slot); }
        const was = slot.dataset.c;
        slot.dataset.c = ch;
        if (was === ch) return;
        if (still || was == null || !/\d/.test(was + ch)) { slot.textContent = ch; return; }
        const a = +was, b = +ch, up = b > a, seq = [];
        for (let d = a; d !== b; d = up ? d + 1 : d - 1) seq.push(d);
        seq.push(b);
        const strip = document.createElement('span'); strip.className = 'ltp-strip';
        (up ? seq : [...seq].reverse()).forEach((d) => { const g = document.createElement('span'); g.textContent = d; strip.appendChild(g); });
        const k = seq.length - 1, end = `translateY(${(-100 * k) / (k + 1)}%)`;
        slot.replaceChildren(strip);
        const run = strip.animate([{ transform: up ? 'none' : end }, { transform: up ? end : 'none' }], { duration: 260 + k * 30, easing: 'cubic-bezier(0.25, 0.8, 0.25, 1)', fill: 'forwards' });
        run.onfinish = () => { if (slot.dataset.c === ch) slot.textContent = ch; };
      });
    });
  }
  function show(i, push) {
    if (i < 0 || i >= n || i === cur) return;
    const still = reduced() || cur < 0, m = M[i];
    cur = i;
    setYear(m.year, still);
    $('.ltp-sr').textContent = `${m.year}, ${m.name}`; $('.ltp-name').textContent = m.name;
    const kd = $('.ltp-kind'); kd.textContent = KIND[m.kind || 'light']; kd.dataset.kind = m.kind || 'light'; $('.ltp-who').textContent = m.who;
    $('.ltp-count span').textContent = `${i + 1} / ${n}`;
    $('.ltp-prev').disabled = i === 0; const nx = $('.ltp-next'); nx.textContent = i === n - 1 ? 'Start over' : '→'; nx.setAttribute('aria-label', i === n - 1 ? 'Start over' : 'Next moment');
    let e = i; while (e > 0 && !M[e].era) e--;
    eras.forEach((b) => b.setAttribute('aria-current', String(+b.dataset.era === e)));
    ticks.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
    mark.style.setProperty('--x', ticks[i].style.getPropertyValue('--x')); mark.style.setProperty('--o', ticks[i].style.getPropertyValue('--o'));
    mid.innerHTML = middle(m); col.innerHTML = text(m);
    if (!still) [mid, ...col.children].forEach((el, k) => { el.classList.remove('set'); void el.offsetWidth; el.style.animationDelay = `${k * 30}ms`; el.classList.add('set'); });
    col.scrollTop = 0;
    dispatchEvent(new CustomEvent('wv:light', { detail: { room: 'backstage', tint: toHex(DIM.map((d, k) => lerp(d, GAS[k], m.level))) } }));
    beams.set(m.year, m.level);
    busy = performance.now() + (still ? 0 : 160);
    if (push) { depth++; history.pushState({ wv: 'bs', i, d: depth }, '', `#backstage/${slug(m)}`); }
  }
  const step = (d) => { if (performance.now() >= busy) show(Math.max(0, Math.min(n - 1, cur + d)), true); };
  const fromHash = () => { const k = M.findIndex((m) => `#backstage/${slug(m)}` === decodeURIComponent(location.hash)); return k < 0 ? 0 : k; };
  // the room opens straight into the timeline; its own column steps aside
  function open() {
    P.hidden = false; panel.classList.add('lt-away'); cur = -1; beams.start();
    const st = history.state;
    if (st && st.wv === 'bs') { depth = st.d; show(st.i); }
    else { const i = fromHash(); depth = 0; show(i); depth = 1; history.pushState({ wv: 'bs', i, d: 1 }, '', `#backstage/${slug(M[i])}`); }
    P.focus({ preventScroll: true });
  }
  function close() {
    P.hidden = true; panel.classList.remove('lt-away'); cur = -1; beams.stop();
    dispatchEvent(new CustomEvent('wv:light', { detail: { room: 'backstage', tint: null } }));
    const st = history.state;
    if (st && st.wv === 'bs' && !quiet) { quiet = true; history.go(-st.d); }   // leaving by the site's own button unwinds the moments
    depth = 0;
  }
  const leave = () => root && root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  addEventListener('popstate', (e) => {
    if (quiet) { quiet = false; return; }
    const st = e.state;
    if (st && st.wv === 'bs') {
      if (P.hidden) { const b = document.querySelector('button[data-room="backstage"]:not(.pel-tag)'); if (b) b.click(); return; }
      depth = st.d; show(st.i);
    } else if (!P.hidden) { quiet = true; leave(); quiet = false; }
  });
  $('.ltp-back').addEventListener('click', leave);
  ticks.forEach((b, i) => b.addEventListener('click', () => show(i, true)));
  eras.forEach((b) => b.addEventListener('click', () => show(+b.dataset.era, true)));
  $('.ltp-prev').addEventListener('click', () => show(cur - 1, true));
  $('.ltp-next').addEventListener('click', () => show(cur === n - 1 ? 0 : cur + 1, true));   // the last moment's button starts over
  P.addEventListener('keydown', (e) => {
    const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (d && !e.target.closest('.ltp-col')) { e.preventDefault(); step(d); }
    if (e.key === 'Home') show(0, true); if (e.key === 'End') show(n - 1, true);
  });
  let acc = 0, accT = 0;
  P.addEventListener('wheel', (e) => {
    if (e.target.closest('.ltp-col') && col.scrollHeight > col.clientHeight + 2) return;   // a long column scrolls itself
    e.preventDefault();
    if (performance.now() - accT > 300) acc = 0; accT = performance.now();
    acc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(acc) > 50) { step(Math.sign(acc)); acc = 0; }
  }, { passive: false });
  let sw = null;
  P.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !e.target.closest('a, button')) sw = [e.clientX, e.clientY]; });
  P.addEventListener('pointerup', (e) => {
    if (!sw) return; const dx = e.clientX - sw[0], dy = e.clientY - sw[1]; sw = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);   // sideways only: up and down scroll the text
  });
  // a link from the sources page: once the theatre is open, walk straight into Backstage
  if (/^#backstage\//.test(location.hash) && root) {
    const go = () => { const b = document.querySelector('button[data-room="backstage"]:not(.pel-tag)'); if (b && !root.hidden && panel.hidden) { b.click(); return true; } return false; };
    const mo = new MutationObserver(() => { if (go()) mo.disconnect(); });
    if (!go()) { mo.observe(root, { attributes: true, attributeFilter: ['hidden', 'data-phase'] }); setTimeout(() => mo.disconnect(), 600000); }
  }
  const sync = () => { if (panel.hidden && !P.hidden) close(); else if (!panel.hidden && P.hidden) open(); };
  new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  sync();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
// Je suis le spectre d'une rose que tu portais hier au bal.
