// Lifar's claims: the sequence opened from the book on the Archive table.
// Only his ideas, set as claims in our own words, weighed against independent sources. None of his text and
// no page of the book is used. Facts follow research 09 (versions pack); single-source facts are attributed.
// Every visible string here is DRAFT (see the pass 17 handoff).
const W = (t, u) => ({ t, u });

export const CONTEXT = {
  kicker: 'Lifar’s claims',
  title: 'Serge Lifar and Giselle',
  lede: 'Paris, 1942. Serge Lifar, star of the Opéra, writes a book on Giselle and makes his case: who really made it, where the Wilis come from, what Russia did to it. Who gets to say what a ballet really is?',
  facts: [
    ['1929 to 1930', 'After Diaghilev died in 1929, Jacques Rouché, director of the Paris Opéra, invited Lifar to lead its ballet. He became ballet master in 1930.'],
    ['Why Giselle', 'Giselle had left the Opéra’s repertoire in 1868. The Ballets Russes brought it back to Paris in 1910, and Olga Spessivtseva danced it at the Opéra in 1924. The Opéra reports that Lifar called it the most perfect ballet he knew.'],
    ['1932', 'The Fondation Serge Lifar dates his own staging to February 1932, with Spessivtseva as Giselle. No independent source confirms the cast.'],
    ['13 July 1941', 'Paris had been under German occupation since June 1940. According to Lifar’s book, the Opéra marked the ballet’s centenary on 13 July 1941, with Lycette Darsonval as Giselle and Lifar as Albrecht.'],
    ['1945 and 1947', 'After the Liberation a purification committee sanctioned Lifar in 1945 and suspended him from the Opéra. He returned in 1947 and stayed as ballet master until 1958. The historian Mark Franko argues that he collaborated with the occupiers.'],
  ],
  sources: [
    W('Opéra national de Paris, Serge Lifar', 'https://www.operadeparis.fr/en/artists/serge-lifar'),
    W('Opéra national de Paris, Giselle', 'https://www.operadeparis.fr/saison-25-26/ballet/giselle'),
    W('Fondation Serge Lifar', 'https://www.sergelifar.org/en/biography/the-french-period/'),
    W('Wikipedia, Serge Lifar', 'https://en.wikipedia.org/wiki/Serge_Lifar'),
    W('The Brooklyn Rail on Franko', 'https://brooklynrail.org/2021/12/dance/The-Fascist-Turn-and-Dance/'),
  ],
};

export const BY = 'Serge Lifar, 1942';
export const VERDICTS = [['yes', 'Convincing'], ['no', 'Not convinced'], ['open', 'Open']];

// short: the label on the Your Giselle card.
export const CLAIMS = [
  {
    id: 'perrot', short: 'Perrot made Giselle',
    claim: 'The man on the poster didn’t make the dances.',
    for: 'Gautier indicates that Jules Perrot devised Carlotta Grisi’s dances and mime, as the critic Alastair Macaulay notes. The Petipa Society confirms that Perrot went uncredited.',
    against: 'Jean Coralli was the credited choreographer and ran the production. Wikipedia calls Giselle a joint creation; a share as small as Lifar suggests has no second source.',
    sources: [W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Petipa Society', 'https://petipasociety.com/giselle'), W('Wikipedia, Jean Coralli', 'https://en.wikipedia.org/wiki/Jean_Coralli')],
  },
  {
    id: 'story', short: 'The story is Saint-Georges’s',
    claim: 'Gautier had the idea. Saint-Georges built the story.',
    for: 'Macaulay and Wikipedia both report that Vernoy de Saint-Georges wrote the scenario in about three days. Gautier said as much himself in his open letter to Heine.',
    against: 'Gautier found the idea in Heine and set the theme of the Wilis. Macaulay credits Saint-Georges with adding that Giselle already loves dancing to excess. The credit is shared.',
    sources: [W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Wikipedia, Giselle', 'https://en.wikipedia.org/wiki/Giselle'), W('Heine, Elementargeister', 'https://de.wikisource.org/wiki/Elementargeister')],
  },
  {
    id: 'vila', short: 'The Wilis are Slavic',
    claim: 'Heine took the Wilis from Slavic legend and made them German.',
    for: 'In Serbian lore the vila is often a kindly spirit who punishes wrongdoers, and Czech and Slovak tales tell of dead girls in deadly round dances. Heine himself calls the legend Slavic.',
    against: 'Heine’s own text is the printed source of the 1841 libretto. No folklorist we found traces the plot of Giselle back to Slavic myth.',
    sources: [W('Wikipedia, Vila', 'https://en.wikipedia.org/wiki/Vila_(fairy)'), W('Heine, Elementargeister', 'https://de.wikisource.org/wiki/Elementargeister'), W('Wikipedia, Giselle', 'https://en.wikipedia.org/wiki/Giselle')],
  },
  {
    id: 'paris', short: 'Russia changed Giselle',
    claim: 'Russia rewrote Giselle. Paris remembered it whole.',
    for: 'The Opéra says the ballet left Paris in the 1860s and came back from Russia more romantic, with its everyday scenes cut. The scholar Doug Fullington finds many changes in the ensemble dances.',
    against: 'Fullington suggests Perrot may have begun some changes himself. The Justamant manuscript is undated, so what counts as the original is uncertain.',
    sources: [W('Opéra national de Paris, Giselle', 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Petipa Society', 'https://petipasociety.com/giselle')],
  },
  {
    id: 'pointe', short: 'Grisi came first on pointe',
    claim: 'Grisi stayed on pointe the whole evening. Nobody had done it before.',
    for: 'Lifar is the only source we found for this claim. He points to Gautier’s remarks on her flesh-coloured shoes.',
    against: 'Pointe work came before Grisi, and Marie Taglioni’s roles of the 1830s made it famous. No historian we found names Grisi as the first.',
    sources: [W('Wikipedia, Pointe technique', 'https://en.wikipedia.org/wiki/Pointe_technique'), W('Wikipedia, Marie Taglioni', 'https://en.wikipedia.org/wiki/Marie_Taglioni'), W('Wikipedia, Carlotta Grisi', 'https://en.wikipedia.org/wiki/Carlotta_Grisi')],
  },
  {
    id: 'motifs', short: 'Adam wrote in leitmotifs',
    claim: 'Adam gave each character a tune of its own, the way Weber did.',
    for: 'Wikipedia lists recurring motifs for Giselle, Albrecht, Hilarion, the flower test, the Wilis and the hunting horn. The musicologist Marian Smith adds that Wagner may have noticed them.',
    against: 'Smith also notes that recurring melodies were common in ballet scores of the time, and that their stage effect matters more than the label.',
    sources: [W('Wikipedia, Giselle', 'https://en.wikipedia.org/wiki/Giselle'), W('Marian Smith, Columbia', 'https://academiccommons.columbia.edu/doi/10.7916/bq0h-v806/download'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers')],
  },
  {
    id: 'act2', short: 'His Act II is Gautier’s',
    claim: 'Lose the court at dawn. Leave Act II to the moon, as Gautier would have.',
    for: 'The Opéra reports Lifar’s view that the Russian changes brought the ballet closer to Gautier. Gautier first imagined Act I as a ghostly ballroom, so a more spectral tone has support.',
    against: 'The 1841 libretto ends with Bathilde and the court coming back at dawn. Fullington finds no lilies in the early sources. Lifar argued this in occupied Paris, the period Franko studies as collaboration.',
    sources: [W('Opéra national de Paris, Giselle', 'https://www.operadeparis.fr/saison-25-26/ballet/giselle'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('The Brooklyn Rail on Franko', 'https://brooklynrail.org/2021/12/dance/The-Fascist-Turn-and-Dance/')],
  },
];

export const UI = { open: 'Open the claims', prev: 'Previous', next: 'Next', close: 'Close', for: 'For', against: 'Against', verdict: 'Your verdict', sources: 'Sources', claim: 'Claim', of: 'of', saved: 'Kept for your card.', keys: '← → or swipe' };

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
