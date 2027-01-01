// Where the makers of different versions disagree: one question, short answers, a source for each.
// Only statements read in the source itself. A maker without a page of their own is named with company and year.
const QA = { t: 'Macaulay, Giselle: Ninety-Seven Questions, with Hundreds of Answers', u: 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers' };
const LEITNER = { t: 'Leitner, R. (2017), Giselle revisited, Attitude', u: 'https://www.attitude-devant.com/blog/2017/10/10/0d4z43k5pv5vlt0mwkdtge1bwfqrmz' };
const EK = { t: 'English National Ballet (2022), Mats Ek: in his own words', u: 'https://www.ballet.org.uk/blog/mats-ek-words/' };
const PERCIVAL = { t: 'Percival, J. (2001), New blood for an old ballet, The Independent', u: 'https://www.independent.co.uk/arts-entertainment/theatre-dance/features/new-blood-for-an-old-ballet-9196138.html' };
const PARKES = { t: 'Parkes, D. (2019), Interview with Dada Masilo, Quays Life', u: 'https://quayslife.com/people/dada-masilo-interview/' };
const WNYC = { t: 'WNYC, Alicia Markova and Anton Dolin on Giselle', u: 'https://www.wnyc.org/story/alicia-markova-and-anton-dolan-giselle/' };
const FSL = { t: 'Fondation Serge Lifar, the French period', u: 'https://www.sergelifar.org/en/biography/the-french-period/' };

const death = {
  q: 'How does Giselle die?',
  a: [
    { id: 'wright', who: 'Peter Wright', where: 'The Royal Ballet, 1985', t: 'She kills herself with the sword, Wright insists. A suicide was denied hallowed ground, so she lies where the Wilis can reach her.', s: QA },
    { id: 'ratmansky', who: 'Alexei Ratmansky', where: 'Bolshoi Theatre, 2019', t: 'She dies of a broken heart. Ratmansky consulted six rehearsal scores of the 19th century: she throws herself on the sword, but it is taken from her in time.', s: QA },
    { who: 'Marcia Haydée', where: 'Stuttgart Ballet', t: 'She dies by accident. Hilarion’s sword strikes her while he fights Albrecht. The reviewer Ricardo Leitner reports Haydée’s reason: nobody dies of love.', s: LEITNER },
  ],
  end: 'Macaulay, who quotes Wright, disagrees with him: Wright relies on later books, and the early sources point to heartbreak.',
  more: { t: 'The many deaths of Giselle', u: 'gestures.html#deaths' },
};
const heroine = {
  q: 'What troubles them in the old Giselle?',
  a: [
    { id: 'ek', who: 'Mats Ek', where: 'Cullberg Ballet, 1982', t: 'The fragile heroines. “They are basically loved when they are dead,” Ek says, and names Giselle. He looks for the weight and the power of the female dancer.', s: EK },
    { who: 'Sylvie Guillem', where: 'Finnish National Ballet, 1998', t: 'The conventional gestures. Guillem felt that over the years they had buried the story, and she asked every dancer to give their character a past and a future.', s: PERCIVAL },
    { id: 'masilo', who: 'Dada Masilo', where: '2017', t: 'The flat characters. Masilo found them two-dimensional. She began with the Wilis and made them strong and dangerous.', s: PARKES },
  ],
};
const change = {
  q: 'How far may a new version go?',
  a: [
    { id: 'lifar', who: 'Serge Lifar', where: 'Paris Opéra, 1932', t: 'As far as a new Albrecht. Lifar tried to ennoble the role and to give the prince an ideal.', s: FSL },
    { who: 'Anton Dolin', where: 'Ballet Theatre, New York, 1940', t: 'Only as far as the work allows. On the radio Dolin set permissible changes apart from those that harm its character. The archive’s summary says he took examples from Lifar’s production.', s: WNYC },
  ],
};
export const DEBATES = { wright: death, ratmansky: death, ek: heroine, masilo: heroine, lifar: change };
