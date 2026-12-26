// The Theatre Atlas, shared by the Auditorium and the reading editions.
// Facts and sources: sources.html, group "Theatres".

const BOX = 'boxes', AMPH = 'boxes and amphitheatre', BALC = 'two balconies';

export const THEATRES = [
  {
    id: 'peletier', g: 'lost', w: 1600, h: 1352, name: 'Salle Le Peletier, Paris', year: '1841', plan: AMPH,
    img: '1820-le-peletier-facade-maquette.webp', pos: '50% 50%',
    alt: 'A pale model of the Salle Le Peletier façade standing on an oval gilded base, with arched windows in two storeys and a pitched roof.',
    credit: 'Model of the façade, maker Duclaux, between 1820 and 1873, Musée Carnavalet, Paris Musées, CC0.',
    link: 'https://www.parismuseescollections.paris.fr/fr/musee-carnavalet/oeuvres/facade-de-l-ancien-opera-de-paris',
    why: 'Giselle was born in this house: Carlotta Grisi danced the first Giselle at the Salle Le Peletier on 28 June 1841. The hall burned in October 1873 and was demolished in 1875.',
    spots: [
      { x: 38, y: 36, t: 'The façade', d: 'Alexis Donnet, who recorded the Paris theatres, measured the façade at 180 feet across, with two storeys of nine arches each. The Opéra’s own history says the hall was designed and built as a temporary theatre, and the company stayed fifty-two years, until it moved to the Palais Garnier in 1875.' },
      { off: 1, t: '41 boxes a tier', d: 'Donnet counted 41 boxes on each tier of the hall.' },
      { off: 1, t: 'The amphitheatre', d: 'The fourth tier opened at the back into an amphitheatre for about 200 spectators, with a fifth row of boxes above it, according to Donnet’s survey.' },
      { off: 1, t: 'The Foyer de la Danse', d: 'Subscribers mingled with the dancers in the Foyer de la Danse before performances. The foyer stood backstage in the former Hôtel de Choiseul.' },
    ],
  },
  {
    id: 'majesty', g: 'lost', name: 'Her Majesty’s Theatre, London', year: '1842', plan: '',
    w: 1600, h: 1184, img: '1850s-her-majestys-theatre-plan-nypl.webp',
    alt: 'A coloured seating plan of Her Majesty’s Theatre: a horseshoe of numbered boxes in tiers around the pit, with the orchestra and the stage at the bottom and gallery stalls at the top.',
    credit: 'A Plan of Her Majesty’s Theatre, chromolithograph by M. & N. Hanhart, London, 1850s. NYPL believes it is in the public domain (record checked 1 December 2026).',
    link: 'https://digitalcollections.nypl.org/items/79a73ff0-2a5e-0133-4988-58d385a7b928',
    why: 'London first saw Giselle here on 12 March 1842, with Carlotta Grisi in the title role and Jules Perrot, the ballet’s co-choreographer, as Albrecht. Fire destroyed this house in 1867.',
    spots: [
      { x: 27, y: 62, t: 'The arcade', d: 'The arcade at street level is the colonnade of the theatre front, which John Nash and George Repton added in 1816 to 1818; the covered Royal Opera Arcade on the west side belongs to the same scheme.' },
      { x: 62, y: 40, t: 'A new name', d: 'The house was called the King’s Theatre until Queen Victoria’s accession in 1837 and Her Majesty’s Theatre from 1837 to 1901. John Nash and George Repton gave it new façades in 1816 to 1818.' },
      { x: 50, y: 16, t: 'The fire', d: 'Fire destroyed the house in 1867, and Charles Lee rebuilt it in 1868 to 1869.' },
    ],
  },
  {
    id: 'kamenny', g: 'lost', name: 'Bolshoi Kamenny Theatre, St Petersburg', year: '1842', plan: '',
    why: 'Russia first saw Giselle here on 30 December 1842 (18 December in the Russian calendar of the day), with Yelena Andreyanova in the title role, staged by Antoine Titus. The building was later rebuilt into the St Petersburg Conservatory.',
    spots: [
      { x: 55, y: 20, t: 'A benefit night', d: 'The Russian premiere of Giselle was a benefit night for Antoine Titus, the ballet master who staged it. Doug Fullington notes in Alastair Macaulay’s Q&A that in St Petersburg in 1842 the ballet appears to have been given on its own, while in Paris it shared the bill with an act of an opera.' },
    ],
  },
  {
    id: 'garnier', today: [{ t: 'Paris Opera Ballet, season 2025/26', u: 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle' }, { t: 'season 2026/27', u: 'https://www.operadeparis.fr/en/season-26-27/ballet/giselle' }], g: 'standing', w: 1216, h: 1600, name: 'Palais Garnier, Paris', year: '1875', plan: BOX,
    img: '1890-palais-garnier-grand-escalier-neurdein.webp', pos: '50% 40%',
    alt: 'A sepia photograph of the Grand Staircase of the Palais Garnier: a wide white flight of marble steps divides under arches and columns, with bronze lamp-bearing figures at the balustrade.',
    credit: 'Neurdein Frères, “Le Grand Escalier de l’Opéra”, between 1880 and 1900, Musée Carnavalet, Paris Musées, CC0.',
    link: 'https://www.parismuseescollections.paris.fr/fr/musee-carnavalet/oeuvres/le-grand-escalier-de-l-opera-9eme-arrondissement-paris',
    why: 'The Ballets Russes brought Giselle back to the Paris Opéra in June 1910 with Tamara Karsavina and Vaslav Nijinsky, and Olga Spessivtseva danced it there in the 1924 revival.',
    spots: [
      { x: 41, y: 73, t: 'The Grand Staircase', d: 'The staircase is white Carrara marble set with marbles of other colours, and each step has its own curve, from concave to convex, to sharpen the perspective. The Opéra’s guide calls it a stage of its own, where the audience paraded and watched from the balconies. The house opened on 5 January 1875.' },
      { x: 71, y: 46, t: 'Lamps', d: 'Bronze figures bearing lamps stand at the foot of the balustrade, as this photograph from the 1880s or 1890s shows.' },
    ],
  },
  {
    id: 'roh', today: [{ t: 'The Royal Ballet', u: 'https://www.rbo.org.uk/tickets-and-events/giselle-marius-petipa-details' }], w: 900, h: 1600, g: 'standing', name: 'Royal Opera House, London', year: '1858', plan: AMPH,
    img: 'photo-royal-opera-house.webp',
    alt: 'The auditorium of the Royal Opera House in low light: a pale ribbed dome with a round opening at its centre, and three curving tiers of balconies lined with small lamps, with red-curtained boxes on the lowest tier.',
    credit: 'Photo: Sinaida Krivchenko.',
    why: 'The Royal Ballet first danced Giselle on this stage on 12 June 1946, under its old name, the Sadler’s Wells Ballet. Peter Wright made The Royal Ballet’s own staging of Giselle here in 1985.',
    spots: [
      { x: 42, y: 26, t: 'Above the stage', d: 'Edward Middleton Barry rebuilt the house in 1858, and his proscenium carried a medallion portrait of Queen Victoria.' },
      { x: 50, y: 8, t: 'The ceiling', d: 'A great gas chandelier hung in the 1858 hall and was lowered through the opening in the domed ceiling.' },
      { x: 9, y: 66, t: 'Boxes by the stage', d: 'The royal box sat on the north side of the grand tier next to the proscenium, and the royal boxes were entered from Floral Street.' },
      { off: 1, t: 'A smoking-room', d: 'The royal suite had an ante-room with a mirror, so that attendants could see the stage, and a basement foyer that the Survey of London calls a “foyer or smoking-room”.' },
    ],
  },
  {
    id: 'dno', today: [{ t: 'Dutch National Ballet', u: 'https://www.operaballet.nl/en/dutch-national-ballet/2023-2024/giselle' }], g: 'modern', w: 1600, h: 1057, name: 'Dutch National Opera & Ballet, Amsterdam', year: '1986', plan: BALC,
    img: '1986-muziektheater-opening-demonstrators-anefo.webp', pos: '50% 50%',
    alt: 'Opening night of the Muziektheater in Amsterdam on 23 September 1986: demonstrators outside the building.',
    credit: 'Opening night, 23 September 1986, photograph by Rob Croes / Anefo, Nationaal Archief, 933-7681. CC0.',
    link: 'https://commons.wikimedia.org/wiki/File:Opening_Muziektheater_in_Amsterdam_in_aanwezigheid_van_Koningin_Beatrix_en_Prins_Claus,_23_september_1986,_Bestanddeelnr_933-7681.jpg',
    why: 'Rachel Beaujean and Ricardo Bustamante made Dutch National Ballet’s own Giselle in 2009, after Petipa, Coralli and Perrot, with designs by Toer van Schayk. It returned to the main stage from 12 October to 19 November 2023.',
    spots: [
      { off: 1, t: 'The balconies', d: 'The hall is a proscenium theatre with two semi-circular balconies, which keep the balcony seats comparatively close to the stage.' },
      { off: 1, t: 'The stage', d: 'The house opened on 23 September 1986 and seats about 1,600 people.' },
      { off: 1, t: 'A bowl', d: 'Where Le Peletier arranged the audience as a ring to be seen, this hall arranges it as a bowl pointed at the stage.' },
      { off: 1, t: 'Opening night, 1986', d: 'On 23 September 1986, the evening the house opened, demonstrators gathered outside. Riot police pushed them back over the Blaauwbrug, and Queen Beatrix and Prince Claus came in through the artists’ entrance because of the disturbances, according to the captions of the Nationaal Archief photographs.' },
      { off: 1, t: 'Royal evenings', d: 'The house is also where the company that dances Giselle here marks its royal occasions. On 13 September 2011 Dutch National Ballet opened its fiftieth anniversary season with a gala attended by Queen Beatrix, Crown Prince Willem-Alexander and Princess Máxima.' },
      { off: 1, t: 'Het', d: 'In Dutch the company is Het Nationale Ballet, and het is the Dutch article, like the English the. Hans van Manen’s Three Pieces for HET, first danced in Amsterdam on 14 June 1997, carries that short form in its title.' },
    ],
    archive: [
      { src: '1986-muziektheater-opening-artists-entrance-anefo.webp', alt: 'Queen Beatrix and Prince Claus arriving at the Muziektheater on 23 September 1986.', caption: 'The Queen and the Prince arrive by the artists’ entrance because of the disturbances.', credit: 'Rob Croes / Anefo, Nationaal Archief, 933-7684. CC0.' },
    ],
  },
  {
    id: 'bolshoi', w: 1200, h: 1600, g: 'standing', name: 'Bolshoi Theatre, Moscow', year: '1856', plan: BOX,
    img: 'photo-bolshoi.webp',
    alt: 'Looking up in the Bolshoi Theatre: the painted ceiling with figures in its panels and a round gilded chandelier, curving tiers of gilded balconies, and the royal box under a red canopy with gold tassels.',
    credit: 'Photo: Sinaida Krivchenko.',
    why: 'Alexei Ratmansky’s Giselle premiered at the Bolshoi on 21 November 2019, built from the notations of 1899 and 1903 and Justamant’s manuscript.',
    spots: [
      { x: 64, y: 38, t: 'The central box', d: 'The central box once belonged to the tsar. Restorers recreated the gilded imperial coat of arms above it from archival drawings of the 1856 design.' },
      { x: 38, y: 44, t: 'Tiers of boxes', d: 'The hall rises in tiers of gilded boxes around the stalls. Mihály Zichy, a court painter, showed it full for the coronation of Alexander II in 1856.' },
      { off: 1, t: 'After the fire', d: 'A fire in 1853 caused extensive damage, and the architect Alberto Cavos led the rebuilding.' },
    ],
  },
  {
    id: 'mariinsky', today: [{ t: 'Mariinsky Theatre', u: 'https://www.mariinsky.ru/playbill/repertoire/ballet/giselle/' }], w: 1600, h: 582, g: 'standing', name: 'Mariinsky Theatre, St Petersburg', year: '1860', plan: BOX,
    img: 'photo-mariinsky.webp',
    alt: 'A panorama of the Mariinsky Theatre auditorium from the stalls: the painted curtain closed on the stage, tiers of gilded boxes lit by small lamps on both sides, and the audience in the stalls.',
    credit: 'Photo: Sinaida Krivchenko.',
    why: 'Marius Petipa’s first revival of Giselle opened here on 17 February 1884, and he revived it again in 1887, 1889, 1899, and 1903.',
    spots: [
      { off: 1, t: 'The house', d: 'The Mariinsky opened on 2 October 1860 with Glinka’s A Life for the Tsar, in a building by the architect Alberto Cavos.' },
      { x: 82, y: 30, t: 'The last revival', d: 'Petipa’s final revival of Giselle, on 13 May 1903, was made for the ballerina Anna Pavlova.' },
    ],
  },
  {
    id: 'met', today: [{ t: 'American Ballet Theatre', u: 'https://www.abt.org/events/giselle/' }], w: 1200, h: 1600, g: 'modern', name: 'Metropolitan Opera House, New York', year: '1966', plan: '',
    img: 'photo-metropolitan-opera.webp',
    alt: 'Starburst chandeliers of glass rods and small lights hanging one below another in front of tall arched windows, under a gold ceiling, at the Metropolitan Opera House.',
    credit: 'Photo: Sinaida Krivchenko.',
    why: 'Ballet Theatre, now American Ballet Theatre, first staged Giselle on 12 January 1940 in New York, a day after the company’s debut at the Center Theatre. The Metropolitan Opera House at Lincoln Center dates from 1966.',
    spots: [
      { x: 45, y: 62, t: 'Chandeliers', d: 'The chandeliers were a gift of the Republic of Austria to the United States. Hans Harald Rath of the Viennese glassmakers Lobmeyr designed them in close work with Wallace K. Harrison, the architect of the house, according to Lobmeyr.' },
      { off: 1, t: 'The 1940 staging', d: 'Google Arts & Culture credits the dancer Anton Dolin with the 1940 staging, after Jean Coralli.' },
    ],
  },
  {
    id: 'coliseum', today: [{ t: 'English National Ballet', u: 'https://www.ballet.org.uk/production/akram-khan-giselle/' }], g: 'standing', name: 'London Coliseum', year: '1904', plan: '',
    why: 'Dance Theatre of Harlem first danced Creole Giselle at the London Coliseum in July 1984, in a staging by Frederic Franklin of an idea by the company’s founder, Arthur Mitchell.',
    spots: [
      { x: 50, y: 68, t: 'The premiere', d: 'Jann Parry dates the premiere of Creole Giselle to 18 July 1984 at the London Coliseum.' },
      { off: 1, t: 'Louisiana', d: 'Creole Giselle moves the story from the German village of the 1841 libretto to pre-Civil War Louisiana, among free people of colour, with sets and costumes by Carl Michel.' },
      { off: 1, t: 'Class, not nobility', d: 'Rank in the story follows how many generations a family stands from slavery, an idea Mitchell took from a New Orleans tour, where he heard of wealthy free Black plantation owners.' },
      { off: 1, t: 'Why Mitchell did it', d: 'Jann Parry reports that Arthur Mitchell, who founded Dance Theatre of Harlem in 1969, saw no point in his dancers pretending to be Rhineland peasants.' },
    ],
  },
  {
    id: 'ncpa', g: 'modern', name: 'National Centre for the Performing Arts, Beijing', year: '2007', plan: '',
    why: 'The National Ballet of China danced Giselle in the Opera House of this centre on 4 December 2015, in a production credited to Coralli, Perrot and Petipa and directed by Ying Feng.',
    spots: [
      { x: 46, y: 46, t: 'Four halls', d: 'The centre lists four major auditoriums: the Opera House, the Concert Hall, the Theatre and a multi-functional theatre.' },
      { off: 1, t: 'The Opera House', d: 'The centre says its Opera House holds 2,081 seats and serves mainly opera, dance drama and large-scale performances.' },
    ],
  },
  {
    id: 'guangzhou', g: 'modern', name: 'Guangzhou Opera House', year: '2010', plan: '',
    why: 'The National Ballet of China brought La Bayadère to this house on 8 and 9 March 2025, its first staging of that ballet in Guangzhou.',
    spots: [
      { x: 70, y: 60, t: 'Two boulders', d: 'Zaha Hadid Architects, who worked on the project from 2004 to 2010, describe a twin boulder design and a building overlooking the Pearl River.' },
    ],
  },
  {
    id: 'harbin', g: 'modern', name: 'Harbin Opera House', year: '2015', plan: '',
    why: 'MAD, the studio of Ma Yansong, completed this house in December 2015 among the wetlands of the Songhua River.',
    spots: [
      { x: 46, y: 52, t: 'The shell', d: 'Dezeen describes an exterior of smooth white aluminium panels and glass.' },
      { off: 1, t: 'Two theatres', d: 'The grand theatre holds up to 1,600 people, and a smaller, more intimate hall 400.' },
    ],
  },
  {
    id: 'basel', g: 'openair', name: 'Rosenfeldpark, Basel', year: '1959', plan: '',
    why: 'Basler Freilichtspiele staged Giselle under the open sky in Rosenfeldpark from 19 to 31 August 1959. Armin Hofmann’s celebrated 1959 poster for this exact open-air production (a blurred ballerina photographed by Paul Merkle beside vertical white type on black) is the graphic model behind Wili’s Veil.',
    today: [
      { t: 'See the 1959 poster at MoMA', u: 'https://www.moma.org/collection/works/6775' },
      { t: 'Cooper Hewitt record (1997-19-142)', u: 'https://www.si.edu/object/chndm_1997-19-142' },
    ],
    spots: [
      { off: 1, t: 'The poster', d: 'Printed as an offset lithograph by Wassermann A.G., Basel (127.6 × 90.2 cm), held by MoMA, SFMOMA and Cooper Hewitt. Because Armin Hofmann died in 2020, the poster remains in copyright and is linked directly in museum collections rather than reproduced here.' },
      { off: 1, t: 'Park as stage', d: 'Without a fly tower, traps or gaslight wings, open-air Giselle depends on a temporary sprung floor, side lighting towers and the real night sky for Act II.' },
    ],
  },
  {
    id: 'caracalla', g: 'openair', name: 'Terme di Caracalla, Rome', year: 'Open air', plan: '',
    why: 'Teatro dell’Opera di Roma uses the ancient Roman Baths of Caracalla as its summer open-air stage; its historical archive records Giselle staged among the ruins in 1988, 2008 and 2012.',
    today: [{ t: 'Teatro dell’Opera di Roma Historical Archive', u: 'https://archiviostorico.operaroma.it/' }],
    spots: [
      { off: 1, t: 'Three summer stagings', d: 'The Rome Opera archive documents stagings after Coralli and Perrot by Mario Pistoni (July–August 1988), Carla Fracci (August 2008) and Patrice Bart (June–July 2012).' },
    ],
  },
  {
    id: 'herodes', g: 'openair', w: 902, h: 642, name: 'Odeon of Herodes Atticus, Athens', year: 'Open air', plan: '',
    img: '1869-odeon-herodes-atticus-des-granges.webp',
    alt: 'The stone arches and tiered facade of the ancient Odeon of Herodes Atticus below the Acropolis in Athens, photographed in 1869.',
    credit: 'Paul des Granges (1825–1911), L’Odéon d’Hérode Atticus, negative 1869, print 1881. Numistral, Bibliothèque nationale et universitaire de Strasbourg (Fonds Adolf Michaelis, Gl.I.A.b.33). Public domain.',
    link: 'https://commons.wikimedia.org/wiki/File:L%27Od%C3%A9on_d%27H%C3%A9rode_Atticus._-_(Gl.I.A.b.33).jpg',
    why: 'Built on the southwest slope of the Acropolis in the second century AD, this stone amphitheatre hosts summer classical ballet galas and excerpts from Giselle.',
    spots: [
      { off: 1, t: 'Return to the amphitheatre', d: 'Wagner looked to the ancient amphitheatre when he swept away side boxes at Bayreuth in 1876; open-air stagings in Athens place the Romantic ballet back inside an actual ancient stone semi-circle.' },
    ],
  },
];

export const GROUPS = [
  { id: 'lost', name: 'Lost houses', blurb: 'All three theatres of Giselle’s 1841–1842 premieres (Paris, London and St Petersburg) burned or were rebuilt beyond recognition.' },
  { id: 'standing', name: 'Historic houses still standing', blurb: 'Nineteenth- and early twentieth-century horseshoe halls with gilded tiers where Giselle is still danced today.' },
  { id: 'modern', name: 'Modern halls', blurb: 'Acoustic bowls, open sightlines and civic foyers built after the tiered box hierarchy gave way.' },
  { id: 'openair', name: 'Under the open sky', blurb: 'Parks, Roman ruins and ancient stone amphitheatres where Giselle leaves the fly tower behind, including the 1959 Basel open-air staging that inspired this site’s poster.' },
];

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
