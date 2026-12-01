// Room, claim and archive figures: MEDIA[room] = [{ factId | index, src, alt, caption, credit, ref }].
// Every picture is public domain or CC0 on its holder's record, or a faithful scan of a work published before 1900
// whose author died more than 70 years ago (listed on sources.html, "Pictures in the rooms").
const M = (n) => `assets/media/${n}.webp`;
const TORONTO = 'University of Toronto copy, Internet Archive. Public domain (author died 70+ years ago; faithful scan)';
const POLONA = 'Jean-Pierre Moynet, L’envers du théâtre, Paris, Hachette, 1888. National Library of Poland (Polona), item MTI1NzkxMjM5. Public domain (author died 70+ years ago; faithful scan)';
const NYPL = (id, y) => `New York Public Library Digital Collections, ${id}. Public domain (published ${y}; faithful scan)`;
export const MEDIA = {
  auditorium: [
    { index: 1, src: 'archive/peletier/1845-lami-staines-foyer-des-acteurs-nypl.webp', alt: 'Dancers and gentlemen in evening dress in a chandeliered foyer.', caption: 'The Foyer des acteurs of the Paris Opéra, print by Robert Staines after Eugène Lami, 1845', credit: NYPL('b19561826', '1845') },
    { index: 2, src: M('aud-grisi'), alt: 'A coloured print of Carlotta Grisi as Giselle floating above a lake at dusk, a wooden cross with Giselle’s name in the foreground.', caption: 'Carlotta Grisi in Giselle, Album de l’Opéra, 1845', credit: NYPL('b12158838', '1845') },
    { index: 3, src: M('aud-bayreuth'), alt: 'A photograph of the Festspielhaus in Bayreuth from the west: a long brick and timber building with a tall stage house.', caption: 'The Festspielhaus in Bayreuth, photographed by E. Mertens & Cie, 1894', credit: 'Rijksmuseum, Amsterdam. Public domain' },
  ],
  rue: [
    { index: 0, src: M('rue-1821'), alt: 'A coloured print of the new opera house seen from the rue de Provence, with carriages in the street.', caption: 'The new Opéra seen from the rue de Provence, after Henri Courvoisier-Voisin, about 1821', credit: 'Musée Carnavalet, Paris Musées, no. 120. CC0' },
    { index: 2, src: M('rue-aladin'), alt: 'A coloured print of a dancer in an oriental costume and a feathered turban, from the first ballet of La Lampe merveilleuse.', caption: 'Mme Anatole in the first ballet of La Lampe merveilleuse (Aladin), Opéra, 1822', credit: NYPL('b12147494', '1822') },
    { index: 3, src: M('ver-grisi'), alt: 'A print of Carlotta Grisi as Giselle, seated, with a wreath of leaves and berries and a leafy staff.', caption: 'Carlotta Grisi as Giselle, print, 1844–45', credit: NYPL('b12149132', '1840s') },
    { index: 5, src: M('rue-facade-model'), alt: 'A model of the Salle Le Peletier façade: a long arcade of round arches under rows of tall windows.', caption: 'The façade of the Salle Le Peletier, a model by Duclaux, between 1820 and 1873', credit: 'Musée Carnavalet, Histoire de Paris, PM43. CC0' },
  ],
  backstage: [
    { index: 0, src: M('bs-section'), alt: 'An engraved cross-section of a stage: the flies and their drums above, the stage floor, and the cellars with their machinery below.', caption: 'A cross-section of a stage: a frame and a ceiling rigged, from Moynet’s L’envers du théâtre, 1888', credit: POLONA },
    { index: 1, src: M('bs-flies'), alt: 'An engraving of the first fly gallery above a stage during a performance: ropes, drums and a stagehand on the walkway.', caption: 'The first fly gallery during a performance, from Moynet’s L’envers du théâtre, 1888', credit: POLONA },
    { index: 2, src: M('bs-ciceri'), alt: 'A photographic portrait of the painter Pierre-Luc-Charles Cicéri, an old man with white hair in a dark coat.', caption: 'Pierre-Luc-Charles Cicéri, photographed by Nadar, 1855 to 1860', credit: 'The Metropolitan Museum of Art. CC0' },
    { index: 3, src: 'assets/acts/act-village-1845.webp', alt: 'Giselle’s village: cottages under tall trees and a castle on a hill.', caption: 'Giselle’s village, a vignette in Les Beautés de l’Opéra, 1845', credit: TORONTO },
    { index: 4, src: M('bs-trap'), alt: 'An engraving of a stagehand under the stage working a trap, a dark opening in the floor above him.', caption: 'A trap under the stage, from Moynet’s L’envers du théâtre, 1888', credit: POLONA },
  ],
  pit: [
    { index: 0, src: M('pit-adam'), alt: 'A lithograph portrait of Adolphe Adam in spectacles and a dark coat.', caption: 'Adolphe Adam, lithograph by Gebroeders van Lier, Den Haag, between 1834 and 1850', credit: 'Rijksmuseum, Amsterdam, RP-P-OB-76.156. Public domain' },
    { index: 1, src: M('pit-giselle'), alt: 'A printed piano score page: six systems of music for Giselle’s entrance.', caption: 'Giselle’s entrance in Cornette’s piano score, 1841', credit: 'Adam, Giselle, piano reduction by Cornette, Paris, 1841. Sibley Music Library, Eastman School of Music. Public domain (published 1841; faithful scan)' },
    { index: 2, src: 'assets/acts/act-waltz-1844.webp', alt: 'A music cover: dancers in a moonlit glade, for the waltzes from The Night Dancers.', caption: 'The Night Dancers Waltzes, London sheet music after Giselle, 1844', credit: NYPL('b12169173', '1844') },
    { index: 3, src: M('pit-sources'), alt: 'A printed piano score page of Act I, six systems of music.', caption: 'A page of Act I in Cornette’s piano score, 1841', credit: 'Adam, Giselle, piano reduction by Cornette, Paris, 1841. Sibley Music Library, Eastman School of Music. Public domain (published 1841; faithful scan)' },
    { index: 5, src: M('pit-love'), alt: 'A printed piano score page: the love scene of Act I, marked Andante.', caption: 'The love scene, Andante, in Cornette’s piano score, 1841', credit: 'Adam, Giselle, piano reduction by Cornette, Paris, 1841. Sibley Music Library, Eastman School of Music. Public domain (published 1841; faithful scan)' },
    { index: 6, src: M('pit-wilis'), alt: 'A printed piano score page from Act II: the apparition of Myrtha.', caption: 'The apparition of Myrtha in Cornette’s piano score, 1841', credit: 'Adam, Giselle, piano reduction by Cornette, Paris, 1841. Sibley Music Library, Eastman School of Music. Public domain (published 1841; faithful scan)' },
    { index: 7, src: 'assets/acts/act-hunt-1845.webp', alt: 'Riders and hounds of a hunting party arrive at the edge of a village.', caption: 'The hunting party arrives, a vignette in Les Beautés de l’Opéra, 1845', credit: TORONTO },
    { index: 4, src: M('pit-vendanges'), alt: 'A music cover: Carlotta Grisi and Lucien Petipa dance the harvest pas, each balanced on the left foot.', caption: 'Pas des vendanges from Giselle, danced by Carlotta Grisi and Lucien Petipa', credit: NYPL('b12149133', '1840s') },
  ],
  lifar: [
    { factId: 'perrot', src: M('lif-grisi-darmstadt'), alt: 'An engraving of Carlotta Grisi as Giselle, seated, in a dark bodice and a wreath of flowers, holding a garland.', caption: 'Carlotta Grisi as Giselle, by A.\u00a0E. Chalon and H.\u00a0Robinson, 1841', credit: 'University and State Library Darmstadt, his-Port-G-0111-01. Public domain (published 1841; faithful scan)' },
    { factId: 'story', src: M('lif-stgeorges'), alt: 'A studio photograph of Jules-Henri Vernoy de Saint-Georges, standing, in a long dark coat.', caption: 'Jules-Henri Vernoy de Saint-Georges, photographed by the Carjat studio, 1860s to 1880s', credit: 'Musée Carnavalet, Paris Musées, PH56150. CC0' },
    { factId: 'vila', src: M('lif-heine'), alt: 'A painted portrait of the young Heinrich Heine, arms folded on the back of a chair.', caption: 'Heinrich Heine, painted by Moritz Daniel Oppenheim, 1831', credit: 'Hamburger Kunsthalle, inv. 1162. Public domain (author died 70+ years ago; faithful scan)' },
    { factId: 'pointe', src: M('lif-sylphide'), alt: 'A lithograph of Marie Taglioni as the Sylphide, winged, balanced on the tip of one foot.', caption: 'Marie Taglioni as the Sylphide, lithograph after Faustin Herr, 1832', credit: 'Austrian National Library, Vienna (original lithograph). Public domain (published 1832; faithful photograph)' },
    { factId: 'motifs', src: M('pit-adam'), alt: 'A lithograph portrait of Adolphe Adam in spectacles and a dark coat.', caption: 'Adolphe Adam, lithograph by Gebroeders van Lier, Den Haag, between 1834 and 1850', credit: 'Rijksmuseum, Amsterdam, RP-P-OB-76.156. Public domain' },
    { factId: 'act2', src: M('lif-1946'), alt: 'Dancers holding flowers on stage around a male dancer in white.', caption: 'A first performance by Serge Lifar’s company in the Netherlands, 26 November 1946', credit: 'Nationaal Archief, Anefo. CC0' },
  ],
  versions: [
    { factId: 'coralli', src: M('pit-vendanges'), alt: 'A music cover: Carlotta Grisi and Lucien Petipa dance the harvest pas, each balanced on the left foot.', caption: 'The first Giselle and Albert: Carlotta Grisi and Lucien Petipa in the Pas des vendanges, 1840–49', credit: NYPL('b12149133', '1840s') },
    { factId: 'lifar', src: M('lif-1946'), alt: 'Dancers holding flowers on stage around a male dancer in white.', caption: 'A first performance by Serge Lifar’s company in the Netherlands, 26 November 1946', credit: 'Nationaal Archief, Anefo. CC0' },
  ],
  archive: [
    { factId: 'book', src: M('ver-grisi'), alt: 'A print of Carlotta Grisi as Giselle, seated, with a wreath of leaves and berries and a leafy staff.', caption: 'Carlotta Grisi as Giselle, print, 1844–45', credit: NYPL('b12149132', '1840s') },
  ],
};
