// Room, claim and archive figures: MEDIA[room] = [{ factId | index, src, alt, caption, credit, ref }].
// Every picture is public domain or CC0, checked on its Wikimedia Commons record page (listed on sources.html,
// "Pictures in the rooms"). Captions and alt texts are DRAFT.
const M = (n) => `assets/media/${n}.webp`;
const PD = 'Public domain, via Wikimedia Commons';
export const MEDIA = {
  auditorium: [
    { index: 0, src: M('aud-hall'), alt: 'An engraving of the Salle Le Peletier during a performance: tiers of boxes full of spectators around a lit stage.', caption: 'The hall of the Salle Le Peletier, engraved by Gustave Janet, 1858', credit: PD },
    { index: 1, src: M('aud-foyer'), alt: 'A lithograph of the Foyer de la Danse: dancers in full skirts among gentlemen in dark coats under a chandelier, with a key of named portraits below.', caption: 'The Foyer de la Danse of the Paris Opéra, lithograph after Eugène Lami, 1841', credit: PD },
    { index: 2, src: M('aud-valse'), alt: 'A music cover: Carlotta Grisi and Lucien Petipa dancing a waltz in their Act I costumes.', caption: 'Valse favorite de Giselle, danced by Carlotta Grisi and Lucien Petipa, 1841', credit: 'Bibliothèque nationale de France. ' + PD },
  ],
  rue: [
    { index: 0, src: M('rue-1821'), alt: 'A coloured print of the new opera house seen from the rue de Provence, with carriages in the street.', caption: 'The new Opéra seen from the rue de Provence, after Henri Courvoisier-Voisin, about 1821', credit: 'Paris Musées. CC0' },
    { index: 1, src: M('rue-section'), alt: 'An architectural drawing: the facade of the Salle Le Peletier above a long section through the hall and stage.', caption: 'Elevation and long section of the Salle Le Peletier, after Alexis Donnet', credit: PD },
    { index: 2, src: M('rue-bayaderes'), alt: 'A print of the opening night: a full house of boxes facing a brightly lit stage set.', caption: 'The opening of the Salle Le Peletier with Catel’s Les Bayadères, 16 August 1821, print by B. Drouot', credit: 'Bibliothèque nationale de France. ' + PD },
    { index: 3, src: M('ver-grisi'), alt: 'A portrait print of Carlotta Grisi as Giselle, holding flowers, in a dress with a dark bodice.', caption: 'Carlotta Grisi in the title role of Giselle, engraved by John Henry Robinson, 1842', credit: PD },
    { index: 4, src: M('rue-fire'), alt: 'An engraving of the Salle Le Peletier burning at night: firemen spray water over the arched facade while a crowd watches from the street.', caption: 'The fire at the Salle Le Peletier, October 1873', credit: PD },
    { index: 5, src: M('rue-facade'), alt: 'A photograph of the corner of the Salle Le Peletier: a tall arched door, gas lamps and the covered arcade along a cobbled street.', caption: 'The Salle Le Peletier from the street, photographed about 1870', credit: PD },
  ],
  backstage: [
    { index: 0, src: M('bs-section'), alt: 'An engraved cross-section of a stage: the flies and their drums above, the stage floor, and the cellars with their machinery below.', caption: 'A cross-section of a stage: a frame and a ceiling rigged, from Moynet’s L’envers du théâtre, 1888', credit: 'M. J. Moynet, L’envers du théâtre, Paris, Hachette, 1888. ' + PD },
    { index: 1, src: M('bs-flies'), alt: 'An engraving of the first fly gallery above a stage during a performance: ropes, drums and a stagehand on the walkway.', caption: 'The first fly gallery during a performance, from Moynet’s L’envers du théâtre, 1888', credit: 'M. J. Moynet, L’envers du théâtre, Paris, Hachette, 1888. ' + PD },
    { index: 2, src: M('bs-ciceri'), alt: 'A brown ink sketch of a stage set: tall trees around a clearing.', caption: 'Set sketch by Pierre-Luc-Charles Ciceri', credit: 'Bibliothèque nationale de France. ' + PD },
    { index: 3, src: 'assets/acts/giselle-1841-act1.webp', alt: 'The Act I set of Giselle in 1841: cottages under tall trees and a castle on a hill.', caption: 'The Act I set of 1841, engraved by Collignon and Timms', credit: 'Bibliothèque nationale de France. Public domain' },
    { index: 5, src: M('bs-livry'), alt: 'A photograph of the dancer Emma Livry in a white romantic tutu.', caption: 'Emma Livry, photographed by Nadar (Gaspard-Félix Tournachon), about 1859', credit: PD },
    { index: 4, src: M('bs-trap'), alt: 'An engraving of a stagehand under the stage working a trap, a dark opening in the floor above him.', caption: 'A trap under the stage, from Moynet’s L’envers du théâtre, 1888', credit: 'M. J. Moynet, L’envers du théâtre, Paris, Hachette, 1888. ' + PD },
  ],
  pit: [
    { index: 0, src: M('pit-adam'), alt: 'A lithograph portrait of Adolphe Adam in a dark coat.', caption: 'Adolphe Adam, lithograph by Nicolas-Eustache Maurin, 1840', credit: PD },
    { index: 1, src: M('pit-giselle'), alt: 'A printed piano score page: six systems of music for Giselle’s entrance.', caption: 'Giselle’s entrance in the first printed piano score, 1841', credit: 'Adam, Giselle, piano reduction by Cornette, Paris, 1841. Bibliothèque nationale de France, Gallica. Public domain' },
    { index: 2, src: M('aud-valse'), alt: 'A music cover: Carlotta Grisi and Lucien Petipa dancing a waltz in their Act I costumes.', caption: 'Valse favorite de Giselle, a tune sold as sheet music in 1841', credit: 'Bibliothèque nationale de France. ' + PD },
    { index: 3, src: M('pit-sources'), alt: 'A printed piano score page of Act I, six systems of music.', caption: 'A page of Act I in the first printed piano score, 1841', credit: 'Adam, Giselle, piano reduction by Cornette, Paris, 1841. Bibliothèque nationale de France, Gallica. Public domain' },
    { index: 5, src: M('pit-love'), alt: 'A printed piano score page: the love scene of Act I, marked Andante.', caption: 'The love scene, Andante, in the first printed piano score, 1841', credit: 'Adam, Giselle, piano reduction by Cornette, Paris, 1841. Bibliothèque nationale de France, Gallica. Public domain' },
    { index: 6, src: M('pit-wilis'), alt: 'A printed piano score page from Act II: the apparition of Myrtha.', caption: 'The apparition of Myrtha in the first printed piano score, 1841', credit: 'Adam, Giselle, piano reduction by Cornette, Paris, 1841. Bibliothèque nationale de France, Gallica. Public domain' },
    { index: 7, src: 'assets/acts/giselle-1841-act1.webp', alt: 'The Act I set of Giselle in 1841: cottages under tall trees and a castle on a hill.', caption: 'The Act I set of 1841, with the road the hunting party comes down, engraved by Collignon and Timms', credit: 'Bibliothèque nationale de France. Public domain' },
    { index: 4, src: M('pit-vendanges'), alt: 'A music cover: Carlotta Grisi and Lucien Petipa dance the harvest pas, each balanced on the left foot.', caption: 'Pas des vendanges from Giselle, danced by Carlotta Grisi and Lucien Petipa', credit: 'New York Public Library. ' + PD },
  ],
  lifar: [
    { factId: 'perrot', src: M('lif-perrot'), alt: 'A coloured lithograph: Carlotta Grisi and Jules Perrot dance a polka in folk costume before onion domes.', caption: 'Carlotta Grisi and Jules Perrot dance La Polka at Her Majesty’s Theatre, lithograph by Joseph Bouvier, 1844', credit: 'British Museum. ' + PD },
    { factId: 'story', src: M('lif-stgeorges'), alt: 'A studio photograph of Jules-Henri Vernoy de Saint-Georges, standing, in a long dark coat.', caption: 'Jules-Henri Vernoy de Saint-Georges, photographed by the Carjat studio, 1860s to 1880s', credit: 'Paris Musées. CC0' },
    { factId: 'vila', src: M('lif-heine'), alt: 'A painted portrait of the young Heinrich Heine, arms folded on the back of a chair.', caption: 'Heinrich Heine, painted by Moritz Daniel Oppenheim, 1831', credit: PD },
    { factId: 'paris', src: M('ver-1910'), alt: 'Tamara Karsavina and Vaslav Nijinsky in costume as Giselle and Albrecht.', caption: 'Tamara Karsavina and Vaslav Nijinsky in the Ballets Russes Giselle, Paris, 1910', credit: PD },
    { factId: 'pointe', src: M('lif-sylphide'), alt: 'A lithograph of Marie Taglioni as the Sylphide, winged, balanced on the tip of one foot.', caption: 'Marie Taglioni as the Sylphide, lithograph after Faustin Herr, 1832', credit: PD },
    { factId: 'motifs', src: M('pit-adam'), alt: 'A lithograph portrait of Adolphe Adam in a dark coat.', caption: 'Adolphe Adam, lithograph by Nicolas-Eustache Maurin, 1840', credit: PD },
    { factId: 'act2', src: M('lif-1946'), alt: 'Dancers holding flowers on stage around a male dancer in white.', caption: 'A first performance by Serge Lifar’s company in the Netherlands, 28 November 1946', credit: 'Nationaal Archief, Anefo. CC0' },
  ],
  versions: [
    { factId: 'coralli', src: M('aud-valse'), alt: 'A music cover: Carlotta Grisi and Lucien Petipa dancing a waltz in their Act I costumes.', caption: 'Valse favorite de Giselle, danced by Carlotta Grisi and Lucien Petipa, 1841', credit: 'Bibliothèque nationale de France. ' + PD },
    { factId: 'fokine', src: M('ver-1910'), alt: 'Tamara Karsavina and Vaslav Nijinsky in costume as Giselle and Albrecht.', caption: 'Tamara Karsavina and Vaslav Nijinsky in the Ballets Russes Giselle, Paris, 1910', credit: PD },
    { factId: 'lifar', src: M('lif-1946'), alt: 'Dancers holding flowers on stage around a male dancer in white.', caption: 'A first performance by Serge Lifar’s company in the Netherlands, 28 November 1946', credit: 'Nationaal Archief, Anefo. CC0' },
  ],
  archive: [
    { factId: 'book', src: M('arc-costume'), alt: 'A coloured costume plate of Carlotta Grisi as Giselle in a yellow skirt and laced bodice.', caption: 'Carlotta Grisi’s costume for Giselle, Martinet, 1841', credit: 'Bibliothèque nationale de France. ' + PD },
  ],
};
