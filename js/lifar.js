// Lifar's claims: the sequence opened from the book on the Archive table.
// Only his ideas, set as claims in our own words, weighed against independent sources. None of his text and
// no page of the book is used. Single-source facts are attributed.
const W = (t, u) => ({ t, u });

export const CONTEXT = {
  kicker: 'Lifar’s claims',
  title: 'Serge Lifar and Giselle',
  lede: 'Paris, 1942. Serge Lifar, star of the Opéra, writes a book on Giselle and makes his case: who really made it, where the Wilis come from, what Russia did to it. Who gets to say what a ballet really is?',
  facts: [
    ['Prometheus', 'According to the Fondation Serge Lifar, Paris Opéra director Jacques Rouché, an admirer of Serge Diaghilev, invited Lifar to stage Beethoven’s Creatures of Prometheus and, after its success, entrusted the Opéra’s ballet company to him.'],
    ['Why Giselle', 'Perrot and Coralli’s version was performed for the last time at the Paris Opéra in 1868. The Ballets Russes brought Giselle back to Paris in 1910, and the Opéra staged it again later for the Russian ballerina Olga Spessivtseva.'],
    ['1932', 'The Fondation Serge Lifar dates the premiere of his Giselle to February 1932, with Olga Spessivtseva in the title role.'],
    ['1940', 'Lifar’s own foundation, the Fondation Serge Lifar, writes that after German troops occupied Paris in June 1940, the City of Paris asked Lifar to direct the Opéra and to see that the Nazi flag did not fly on it.'],
    ['1942', 'Lifar’s book on Giselle was published by Albin Michel in Paris in 1942, during the German occupation, a period in which, the Opéra notes, he was its ballet master.'],
    ['1945 and 1947', 'The Opéra reports that Lifar, ballet master during the Occupation, was condemned in 1945 by the Purification Committee and suspended from the Opéra for a year. He returned with Les Mirages in 1947 and remained in the position until 1958.'],
    ['Franko, 2020', 'Tanya Jayani Fernando’s review in The Brooklyn Rail (December 2021) reports that Mark Franko, in The Fascist Turn in the Dance of Serge Lifar (Oxford University Press, 2020), reads Lifar’s work at the Opéra under the Occupation as collaboration with the Nazi authorities.'],
  ],
  sources: [
    W('Opéra national de Paris, Serge Lifar', 'https://www.operadeparis.fr/en/artists/serge-lifar'),
    W('Fondation Serge Lifar', 'https://www.sergelifar.org/en/biography/the-french-period/'),
    W('Petipa Society, Giselle', 'https://petipasociety.com/giselle'),
    W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'),
    W('Fernando, review of Franko (2020), The Brooklyn Rail', 'https://brooklynrail.org/2021/12/dance/The-Fascist-Turn-and-Dance/'),
  ],
};

export const BY = 'Serge Lifar, 1942';
export const VERDICTS = [['yes', 'Convincing'], ['no', 'Not convinced'], ['open', 'Open']];

// short: the label on the Your Giselle card.
export const CLAIMS = [
  {
    id: 'perrot', fact: 'Jean Coralli was the credited choreographer in 1841; later historians widely attribute Carlotta Grisi’s dances to Jules Perrot, uncredited, though eyewitness accounts point to collaboration.', short: 'Perrot made Giselle',
    claim: 'Jean Coralli got the credit. Jules Perrot made the dances.',
    for: 'Alastair Macaulay’s chronology, after the historian Ivor Guest, says that Jules Perrot, Carlotta Grisi’s teacher and partner, arranged all her dances, and that the ballet’s makers knew Giselle’s dances were his. The Petipa Society, a Petipa research site, confirms that Perrot went uncredited.',
    against: 'Jean Coralli, the Opéra’s ballet master, was the credited choreographer, and Gautier’s printed libretto names him as a collaborator. August Bournonville, who watched a rehearsal in 1841, saw Gautier and Coralli share the arrangement with Perrot, and later wrote that Coralli mounted the ballet, as Macaulay quotes him.',
    sources: [W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Petipa Society', 'https://petipasociety.com/giselle'), W('Gautier, Giselle ou les Wilis, in Théâtre (1882)', 'https://fr.wikisource.org/wiki/Giselle')],
  },
  {
    id: 'story', fact: 'Gautier brought the Wilis from Heine; according to Ivor Guest (cited in Macaulay’s Q&A), Saint-Georges drafted the two-act scenario in three days.', short: 'The story is Saint-Georges’s',
    claim: 'Gautier had the idea. Saint-Georges built the story.',
    for: 'The critic Alastair Macaulay, after Ivor Guest, reports that Vernoy de Saint-Georges, an experienced librettist, produced the two-act scenario in three days. Macaulay writes that Gautier handed Act I over to Saint-Georges.',
    against: 'Gautier found the Wilis in Heine, shaped the core theme and drafted the opening conception before bringing Saint-Georges in; both men are credited on the published scenario, and the authorship is shared.',
    sources: [W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Heine, Elementargeister', 'https://de.wikisource.org/wiki/Elementargeister')],
  },
  {
    id: 'vila', fact: 'Heine calls the legend Slavic in origin, while Paris met the Wilis through his German essay in French translation; the sources here do not independently verify the pre-literary folklore.', short: 'The Wilis are Slavic',
    claim: 'Heine took the Wilis from Slavic legend and made them German.',
    for: 'Heinrich Heine, the German poet who told the legend of the Wilis, calls it Slavic in origin and places it in a part of Austria. The French text that Gautier prints with his libretto says the tradition is known in the Slavic lands.',
    against: 'The sources gathered here trace only the literary transmission through Heine’s 1837 German essay and its French translation in Gautier’s libretto; they do not independently verify the pre-literary Slavic folklore behind Heine’s account, nor do they show that Heine “made them German” beyond writing in German for a German-language essay.',
    sources: [W('Heine, Elementargeister', 'https://de.wikisource.org/wiki/Elementargeister'), W('Gautier, Giselle ou les Wilis, in Théâtre (1882)', 'https://fr.wikisource.org/wiki/Giselle')],
  },
  {
    id: 'paris', fact: 'The Paris Opéra notes that the 1910 revival differed from 1860s Paris, though historians say the undated French notations make exact 1841 comparisons uncertain.', short: 'Russia changed Giselle',
    claim: 'The Giselle that came back to Paris from Russia in 1910 was not the ballet Paris had seen in 1841.',
    for: 'The Opéra says the ballet left Paris in the 1860s and came back from Russia more romantic, with its everyday scenes cut. Doug Fullington, a dance historian at Pacific Northwest Ballet who reads Stepanov notation, finds many changes in the ensemble dances.',
    against: 'Fullington allows that some changes could have begun with Jules Perrot, who made Giselle’s dances in Paris, but says it is hard to tell. The Justamant manuscript, a French ballet master’s record of the ballet, is undated, so what counts as the original is uncertain.',
    sources: [W('Opéra national de Paris, Giselle', 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Petipa Society', 'https://petipasociety.com/giselle')],
  },
  {
    id: 'pointe', fact: 'Marie Taglioni danced on pointe in La Sylphide in 1832, nine years before Giselle; the Paris Opéra calls it the first ballet danced entirely on pointe.', short: 'Grisi came first on pointe',
    claim: 'Grisi stayed on pointe the whole evening. Nobody had done it before.',
    for: 'The claim rests on Lifar’s 1942 book, which cites remarks by Gautier on Grisi’s flesh-coloured shoes (unverified here against Gautier’s original review).',
    against: 'The Paris Opéra’s own history calls La Sylphide, staged by Philippe Taglioni in 1832, the first ballet entirely danced on pointe, nine years before Giselle.',
    sources: [W('Opéra national de Paris, The Paris Opera in the 19th century', 'https://www.operadeparis.fr/en/about/history/the-paris-opera-in-the-19th-century'), W('Serge Lifar, Giselle, apothéose du ballet romantique (1942)', 'sources.html#src-lifar-1942')],
  },
  {
    id: 'motifs', fact: 'Adam gave the main characters recurring tunes, a common device in ballet scores of his time.', short: 'Adam wrote in leitmotifs',
    claim: 'Adam gave each character a tune of its own, the way the German opera composer Weber did.',
    for: 'Alastair Macaulay hears clear motifs for Giselle, Albert, Hilarion, the Courland hunting party and the Wilis. The musicologist Marian Smith says in Alastair Macaulay’s Q&A that Wagner, the opera composer famous for leitmotifs, attended Giselle early in its first run and wrote a derisive review, yet was very likely influenced by Adam’s recurring melodies.',
    against: 'Smith adds that ballet composers used recurring melodies fairly commonly, as in La Sylphide of 1832, and that for her the question that counts is how effective the melodies are in the theatre. Macaulay himself separates motifs, a standard device of mid-century opera, from leitmotifs developed symphonically.',
    sources: [W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers')],
  },
  {
    id: 'act2', fact: 'The 1841 libretto ends with Bathilde and the court coming back at dawn.', short: 'His Act II is Gautier’s',
    claim: 'Lose the court at dawn. Leave Act II to the moon, as Gautier would have.',
    for: 'The Opéra reports Lifar’s view that the Russian changes brought the ballet closer to Gautier, the critic who conceived it. In Gautier’s 5 July 1841 letter to Heine (also summarised in Macaulay’s Q&A), his first sketch had the heroine dancing all night in a prince’s ballroom until a ghostly queen laid an icy hand on her heart, so a more spectral tone has some precedent.',
    against: 'The 1841 libretto ends with Bathilde and the court coming back at dawn. Fullington, the Stepanov-notation historian, finds no lilies in the early sources. Lifar argued this in occupied Paris, a period that Mark Franko (as reviewed by Tanya Jayani Fernando in The Brooklyn Rail) studies as collaboration.',
    sources: [W('Opéra national de Paris, Giselle', 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle'), W('Macaulay, Giselle Q&A', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'), W('Franko, M. (2020), The Fascist Turn in the Dance of Serge Lifar: Interwar French Ballet and the German Occupation, Oxford University Press (contents)', 'https://libcat.library.tamu.edu/Record/in00005718331/TOC'), W('The Brooklyn Rail on Franko', 'https://brooklynrail.org/2021/12/dance/The-Fascist-Turn-and-Dance/')],
  },
];

export const UI = { open: 'Open the claims', prev: 'Previous', next: 'Next', close: 'Close', for: 'For', against: 'Against', verdict: 'Your verdict', sources: 'Sources', claim: 'Claim', of: 'of', saved: 'Kept for your card.', keys: '← → or swipe' };

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
