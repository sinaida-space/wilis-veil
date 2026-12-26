// Prisms (comment 66b, 66c): Giselle seen through one lens across every version. Each lens is a column of rows,
// one per version, so the changes read side by side. The setting lens has its own data below; the others reuse the
// fields of js/versions.js and the rows of js/light.js. Every sentence is stated by the text it links to.
import { LIGHT } from './light.js';

const L = (t, u) => ({ t, u });
const SRC = {
  gautier: L('Gautier, libretto, 1882', 'https://fr.wikisource.org/wiki/Giselle'),
  urista: L('Urista, 2011, University of Oregon', 'https://hdl.handle.net/1794/11502'),
  rbo: L('Royal Ballet and Opera, Ballet essentials', 'https://www.rbo.org.uk/ballet-essentials-giselle'),
  bb: L('Boston Ballet, the costumes of Giselle', 'https://www.bostonballet.org/stories/giselle-costumes/'),
  mac: L('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'),
  opera: L('Paris Opéra, Giselle', 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle'),
  goldner: L('Goldner, 1982, The Christian Science Monitor', 'https://www.csmonitor.com/1982/1118/111803.html'),
  parry: L('Dance Theatre of Harlem, Inside Creole Giselle', 'https://dancetheatreofharlem.org/inside-creole-giselle/'),
  enb: L('English National Ballet, Akram Khan’s Giselle', 'https://www.ballet.org.uk/production/akram-khan-giselle/'),
  btg: L('Liber, British Theatre Guide', 'https://www.britishtheatreguide.info/reviews/dada-masilo-s-g-dance-consortiu-18243'),
  eifman: L('Eifman Ballet, Red Giselle', 'https://eifmanballet.com/performances/5'),
};

// Where each version sets the story. Only versions whose sources name a setting are listed.
export const SETTING = {
  lede: 'Gautier’s libretto opens in “une riante vallée de l’Allemagne”, a smiling valley in Germany, where vine-growers bring in the harvest. Urista describes the place as an unnamed Rhineland or Thuringian village, and the Royal Ballet and Boston Ballet both call it the Rhineland. Silesia comes from the hero: the Paris Opéra names Albrecht Duke of Silesia. As early as 1843, Macaulay notes, Antonio Cortesi’s four-act version at La Scala moved the action from Silesia to Bosnia.',
  lede_s: [SRC.gautier, SRC.urista, SRC.rbo, SRC.bb, SRC.opera, SRC.mac],
  rows: [
    { id: 'coralli', where: 'A valley in Germany', t: 'A village of vine-growers at harvest time in Act I, a forest by a pond at night in Act II.', s: [SRC.gautier] },
    { id: 'wright', where: 'The Rhineland', t: 'The Royal Ballet’s synopsis heads Act I “A Rhineland village”.', s: [SRC.rbo] },
    { id: 'ek', where: 'A mental institution', t: 'Act II moves from the graveyard of the Wilis to a mental institution, and the Wilis become mental patients.', s: [SRC.goldner] },
    { id: 'dth', where: 'Louisiana', t: 'Arthur Mitchell set the ballet in pre-Civil War Louisiana, among free people of colour who could own property.', s: [SRC.parry] },
    { id: 'eifman', where: 'Revolutionary Russia', t: 'The story follows the dancer Olga Spessivtseva through the revolution and emigration to a sanatorium.', s: [SRC.eifman] },
    { id: 'khan', where: 'By a wall', t: 'A divided world: migrant Outcasts separated by a high wall from their hopes of a livelihood, and the Landlords who exploit them.', s: [SRC.enb] },
    { id: 'masilo', where: 'Rural South Africa', t: 'Masilo set the story in rural South Africa, so the work meets different cultures and traditions.', s: [SRC.btg] },
  ],
};

// The lenses. `field` reads a version field; `rows` gives its own rows.
export const PRISMS = [
  { key: 'where', name: 'Setting', lede: SETTING.lede, lede_s: SETTING.lede_s, rows: SETTING.rows },
  { key: 'maker', name: 'Who made it', lede: 'Who staged each Giselle, and from what.', field: 'maker' },
  { key: 'symbols', name: 'Roles and staging', lede: 'Look for changes in the characters, the steps and the way each production tells the story.', field: 'symbols' },
  { key: 'design', name: 'Design and music', lede: 'Sets, costumes and the score, version by version.', field: 'design' },
  { key: 'light', name: 'Light', lede: LIGHT.lede, light: true },
];

// The first two sentences of a field, so a column stays readable; the full text is one tap away.
export const brief = (s) => { const m = String(s || '').match(/^(.+?[.!?](?:”)?)(\s+.+?[.!?](?:”)?)?(?=\s|$)/); return m ? (m[1] + (m[2] || '')) : String(s || ''); };

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
