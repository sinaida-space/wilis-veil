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
    ['Prometheus', 'Jacques Rouché, director of the Paris Opéra and a great friend and admirer of Serge Diaghilev, founder of the Ballets Russes, suggested that Lifar create a ballet to Beethoven’s Creatures of Prometheus. After its triumph Rouché entrusted the Opéra’s ballet company to Lifar, according to the Fondation Serge Lifar.'],
    ['Why Giselle', 'Perrot and Coralli’s version was performed for the last time at the Paris Opéra in 1868. The Ballets Russes brought Giselle back to Paris in 1910, and the Opéra staged it again later for the Russian ballerina Olga Spessivtseva.'],
    ['1932', 'The Fondation Serge Lifar dates the premiere of his Giselle to February 1932, with Olga Spessivtseva in the title role.'],
    ['1945 and 1947', 'The Opéra reports that Lifar, ballet master during the Occupation, was condemned in 1945 by the Purification Committee and suspended from the Opéra for a year. He returned with Les Mirages in 1947 and remained in the position until 1958.'],
  ],
  sources: [
    W('Opéra national de Paris, Serge Lifar', 'https://www.operadeparis.fr/en/artists/serge-lifar'),
    W('Fondation Serge Lifar', 'https://www.sergelifar.org/en/biography/the-french-period/'),
    W('Petipa Society, Giselle', 'https://petipasociety.com/giselle'),
    W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'),
  ],
};

export const BY = 'Serge Lifar, 1942';
export const VERDICTS = [['yes', 'Convincing'], ['no', 'Not convinced'], ['open', 'Open']];

// short: the label on the Your Giselle card.
export const CLAIMS = [
  {
    id: 'perrot', short: 'Perrot made Giselle',
    claim: 'The man on the poster didn’t make the dances.',
    for: 'Théophile Gautier, the critic who conceived Giselle for Carlotta Grisi, indicates that Jules Perrot, her teacher and partner, devised her dances and mime, as the dance critic Alastair Macaulay notes. The Petipa Society, a Petipa research site, confirms that Perrot went uncredited.',
    against: 'Jean Coralli, the Opéra’s ballet master, was the credited choreographer and ran the production. Wikipedia calls Giselle a joint creation; a share as small as Lifar suggests has no second source.',
    sources: [W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Petipa Society', 'https://petipasociety.com/giselle'), W('Wikipedia, Jean Coralli', 'https://en.wikipedia.org/wiki/Jean_Coralli')],
  },
  {
    id: 'story', short: 'The story is Saint-Georges’s',
    claim: 'Gautier had the idea. Saint-Georges built the story.',
    for: 'The critic Alastair Macaulay and Wikipedia both report that Vernoy de Saint-Georges, an experienced librettist, wrote the scenario in about three days. Gautier, the poet and critic with the first idea, said as much himself in his open letter to Heinrich Heine, the German poet whose legend the ballet draws on.',
    against: 'Gautier found the idea in Heine and set the theme of the Wilis. Macaulay, a dance critic who has studied the ballet’s sources, credits Saint-Georges with adding that Giselle already loves dancing to excess. The credit is shared.',
    sources: [W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Wikipedia, Giselle', 'https://en.wikipedia.org/wiki/Giselle'), W('Heine, Elementargeister', 'https://de.wikisource.org/wiki/Elementargeister')],
  },
  {
    id: 'vila', short: 'The Wilis are Slavic',
    claim: 'Heine took the Wilis from Slavic legend and made them German.',
    for: 'In Serbian lore the vila is often a kindly spirit who punishes wrongdoers, and Czech and Slovak tales tell of dead girls in deadly round dances. Heinrich Heine, the German poet who told the legend of the Wilis, himself calls it Slavic.',
    against: 'Heine’s own text, the book from which Gautier took the Wilis, is the printed source of the 1841 libretto. No folklorist we found traces the plot of Giselle back to Slavic myth.',
    sources: [W('Wikipedia, Vila', 'https://en.wikipedia.org/wiki/Vila_(fairy)'), W('Heine, Elementargeister', 'https://de.wikisource.org/wiki/Elementargeister'), W('Wikipedia, Giselle', 'https://en.wikipedia.org/wiki/Giselle')],
  },
  {
    id: 'paris', short: 'Russia changed Giselle',
    claim: 'Russia rewrote Giselle. Paris remembered it whole.',
    for: 'The Opéra says the ballet left Paris in the 1860s and came back from Russia more romantic, with its everyday scenes cut. Doug Fullington, a dance historian at Pacific Northwest Ballet who reads Stepanov notation, finds many changes in the ensemble dances.',
    against: 'Fullington suggests that Jules Perrot, who made Giselle’s dances in Paris, may have begun some changes himself. The Justamant manuscript, a French ballet master’s record of the ballet, is undated, so what counts as the original is uncertain.',
    sources: [W('Opéra national de Paris, Giselle', 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Petipa Society', 'https://petipasociety.com/giselle')],
  },
  {
    id: 'pointe', short: 'Grisi came first on pointe',
    claim: 'Grisi stayed on pointe the whole evening. Nobody had done it before.',
    for: 'Lifar is the only source we found for this claim. Lifar points to remarks by the critic Gautier on her flesh-coloured shoes.',
    against: 'Pointe work came before Grisi, and the ballerina Marie Taglioni’s roles of the 1830s made it famous. No historian we found names Grisi as the first.',
    sources: [W('Wikipedia, Pointe technique', 'https://en.wikipedia.org/wiki/Pointe_technique'), W('Wikipedia, Marie Taglioni', 'https://en.wikipedia.org/wiki/Marie_Taglioni'), W('Wikipedia, Carlotta Grisi', 'https://en.wikipedia.org/wiki/Carlotta_Grisi')],
  },
  {
    id: 'motifs', short: 'Adam wrote in leitmotifs',
    claim: 'Adam gave each character a tune of its own, the way the German opera composer Weber did.',
    for: 'Wikipedia lists recurring motifs for Giselle, Albrecht, Hilarion, the flower test, the Wilis and the hunting horn. The musicologist Marian Smith says in Alastair Macaulay’s Q&A that Wagner, the opera composer famous for leitmotifs, attended Giselle early in its first run and wrote a derisive review, yet was very likely influenced by Adam’s recurring melodies.',
    against: 'Smith adds that ballet composers used recurring melodies fairly commonly, as in La Sylphide of 1832, and that for her the question that counts is how effective the melodies are in the theatre. Macaulay himself separates motifs, a standard device of mid-century opera, from leitmotifs developed symphonically.',
    sources: [W('Wikipedia, Giselle', 'https://en.wikipedia.org/wiki/Giselle'), W('Marian Smith, Ballet and Opera in the Age of Giselle (publisher)', 'https://press.princeton.edu/books/paperback/9780691146492/ballet-and-opera-in-the-age-of-giselle'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers')],
  },
  {
    id: 'act2', short: 'His Act II is Gautier’s',
    claim: 'Lose the court at dawn. Leave Act II to the moon, as Gautier would have.',
    for: 'The Opéra reports Lifar’s view that the Russian changes brought the ballet closer to Gautier, the critic who conceived it. Gautier’s first sketch had the heroine dancing all night in a prince’s ballroom until a ghostly queen stopped her heart, so a more spectral tone has support.',
    against: 'The 1841 libretto ends with Bathilde and the court coming back at dawn. Fullington, the Stepanov-notation historian, finds no lilies in the early sources. Lifar argued this in occupied Paris, the period the historian Mark Franko studies as collaboration.',
    sources: [W('Opéra national de Paris, Giselle', 'https://www.operadeparis.fr/saison-25-26/ballet/giselle'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('The Brooklyn Rail on Franko', 'https://brooklynrail.org/2021/12/dance/The-Fascist-Turn-and-Dance/')],
  },
];

export const UI = { open: 'Open the claims', prev: 'Previous', next: 'Next', close: 'Close', for: 'For', against: 'Against', verdict: 'Your verdict', sources: 'Sources', claim: 'Claim', of: 'of', saved: 'Kept for your card.', keys: '← → or swipe' };

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
