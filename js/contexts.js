// Versions in their own time: what surrounded each staging (the choreographer's road, the audience, the society
// around it).
// Every sentence is stated by the source in brackets. Each version is told by its own context, with no comparison
// and no judgement. Shown in the Versions panel under "In its time"; the sources join the panel's list.
const W = (t, u) => ({ t, u });
// In-text citations become links: "(Homans, 2019)" or "(Khan in Berkeley News, 2019)" points at the source whose title
// starts with that name. Runs on HTML that is already escaped.
const SP = '(?:\\s|&nbsp;|\u00a0)';
export function linkCites(html, sources) {
  const done = new Set();
  for (const w of sources) {
    const key = w.t.split(/ \(|, /)[0];
    if (key.length < 3 || done.has(key)) continue;
    done.add(key);
    const k = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, SP);
    const re = new RegExp(`(?<![\\w>;])(${k}(?:${SP}et${SP}al\\.)?,${SP}(?:\\d{4}[a-z]?|n\\.d\\.))`, 'g');
    const href = w.u.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    html = html.replace(re, `<a href="${href}" rel="noopener">$1</a>`);
  }
  return html;
}
const S = {
  lockspeiser: W('Lockspeiser, E., and the Editors of Encyclopaedia Britannica, Serge Diaghilev, Encyclopaedia Britannica', 'https://www.britannica.com/biography/Serge-Pavlovich-Diaghilev'),
  britBR: W('Britannica, Ballets Russes, Encyclopaedia Britannica', 'https://www.britannica.com/topic/Ballets-Russes-ballet-company'),
  nycbBalanchine: W('New York City Ballet, George Balanchine', 'https://www.nycballet.com/discover/our-history/george-balanchine'),
  rboDeValois: W('Royal Ballet and Opera, Ninette de Valois', 'https://www.rbo.org.uk/people/ninette-de-valois'),
  illarionov: W('Illarionov, B. A. (2017), 1910: Petipa and Diaghilev, Vestnik of the Vaganova Ballet Academy 3 (50), pp. 116–122 (archived PDF)', 'https://web.archive.org/web/20210814065800/https://vaganov.elpub.ru/jour/article/download/428/420'),
  vamDiaghilev: W('Victoria and Albert Museum, Diaghilev and the Ballets Russes: an introduction', 'https://www.vam.ac.uk/articles/diaghilev-and-the-ballets-russes'),
  locDiaghilev: W('Library of Congress, Serge Diaghilev and His World, exhibition overview', 'https://www.loc.gov/exhibits/ballets-russes/overview.html'),
  harvardDiaghilev: W('Wilson, F. W., Diaghilev’s Ballets Russes, 1909–1929: Twenty Years That Changed the World of Art, Houghton Library, Harvard (archived)', 'https://wayback.archive-it.org/5456/20250308094023/https://library.harvard.edu/sites/default/files/static/onlineexhibits/diaghilev/introduction.html'),
  akc: W('Akram Khan Company, Giselle synopsis', 'https://www.akramkhancompany.net/article/giselle-synopsis/'),
  akcProd: W('Akram Khan Company, Akram Khan’s Giselle', 'https://www.akramkhancompany.net/productions/giselle-english-national-ballet/'),
  allen: W('Allen, Z. (n.d.), Arthur Mitchell’s Dance Theatre of Harlem: The early years, Columbia University Libraries', 'https://exhibitions.library.columbia.edu/exhibits/show/mitchell/dance-theatre-of-harlem--compa/zita-allen'),
  berkeley: W('Berkeley News (2019, March 5), Berkeley Talks transcript: Akram Khan in conversation with Rob Bailis', 'https://news.berkeley.edu/2019/03/05/berkeley-talks-transcript-akram-kahn'),
  britannica: W('Britannica, Kathak', 'https://www.britannica.com/art/kathak'),
  cmajor: W('C Major Entertainment, Giselle (Mats Ek, Cullberg Ballet)', 'https://www.cmajor-entertainment.com/programs/giselle-r0353/'),
  ccc: W('Clean Clothes Campaign, Rana Plaza', 'https://cleanclothes.org/campaigns/past/ua/2013/cases/ranaplaza'),
  columbia: W('Columbia University Libraries, Dancing on Balanchine’s stage', 'https://exhibitions.library.columbia.edu/exhibits/show/mitchell/arthur-mitchell-artist/-dancing-on-balanchine-s-stage'),
  cullbergA: W('Cullberg, Giselle (archived performance)', 'https://cms.cullberg.com/archived_performance/giselle/'),
  cullbergB: W('Cullberg, Om Cullberg', 'https://cms.cullberg.com/om/'),
  dth: W('Dance Theatre of Harlem, Our history', 'https://www.dancetheatreofharlem.org/our-history/'),
  enbScore: W('English National Ballet (2024), Discover the score of Akram Khan’s Giselle', 'https://www.ballet.org.uk/?p=6236'),
  crimson: W('Fastenberg, A. (1984, November 7), Challenging the norms, The Harvard Crimson', 'https://thecrimson.com/article/1984/11/7/challenging-the-norms-pbtbhe-dance-theatre'),
  goldner: W('Goldner, N. (1982, November 18), Messing up a classic, The Christian Science Monitor', 'https://www.csmonitor.com/1982/1118/111803.html'),
  govuk: W('GOV.UK, Population of England and Wales (Census 2021)', 'https://www.ethnicity-facts-figures.service.gov.uk/uk-population-by-ethnicity/national-and-regional-populations/population-of-england-and-wales/latest/'),
  harss: W('Harss, M. (2019), Bolshoi Ballet, Giselle, DanceTabs', 'https://dancetabs.com/2019/11/bolshoi-ballet-giselle-ratmansky-premiere-moscow/'),
  homans: W('Homans, J. (2019), Akram Khan remakes “Giselle”, The New Yorker (NYU Ballet Center)', 'https://balletcenter.nyu.edu/?p=16612'),
  hrw: W('Human Rights Watch (2013, April 25), Bangladesh: Tragedy shows urgency of worker protections', 'https://www.hrw.org/news/2013/04/25/bangladesh-tragedy-shows-urgency-worker-protections'),
  inaA: W('INA, Giselle de Mats Ek à l’Opéra de Paris', 'https://fresques.ina.fr/en-scenes/fiche-media/Scenes00704/giselle-de-mats-ek-a-l-opera-de-paris.html'),
  inaB: W('INA, Giselle et Le Sacre du printemps de Mats Ek au Théâtre de la Ville', 'https://fresques.ina.fr/en-scenes/fiche-media/Scenes00722/giselle-et-le-sacre-du-printemps-de-mats-ek-au-theatre-de-la-ville.html'),
  ilo: W('International Labour Organization (2014), Rana Plaza anniversary', 'https://www.ilo.org/dhaka/Informationresources/Publicinformation/Pressreleases/WCMS_241591/lang--en/index.htm'),
  iloChron: W('International Labour Organization, Chronology of recent events in the Bangladesh RMG sector', 'https://www.ilo.org/resource/chronology-recent-events-bangladesh-ready-made-garment-rmg-sector'),
  jones: W('Jones, S. (2023, February 16), Thoughts on Mats Ek and metatheatre, The Massachusetts Review', 'https://massreview.org/2023/02/16/thoughts-on-mats-ek-and-metatheatre/'),
  liber: W('Liber, V. (2016), Akram Khan’s Giselle, British Theatre Guide', 'https://www.britishtheatreguide.info/reviews/akram-khan-s-gi-sadlers-well-13728'),
  macaulay: W('Macaulay, A., Smith, M., Fullington, D., et al., Giselle: Ninety-seven questions, with hundreds of answers', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'),
  mead: W('Mead, D. (2020, June 8), Dance Theatre of Harlem’s Creole Giselle, SeeingDance', 'https://www.seeingdance.com/dance-theatre-of-harlem-creole-giselle-08062020/'),
  npr: W('NPR (2018, September 20), Arthur Mitchell', 'https://www.npr.org/transcripts/649779345'),
  petipa: W('Petipa Society, Giselle', 'https://petipasociety.com/giselle'),
  playbill: W('Playbill (2018), Arthur Mitchell, founder of Dance Theatre of Harlem, dies at 84', 'https://playbill.com/article/arthur-mitchell-revolutionary-dancer-and-founder-of-dance-theatre-of-harlem-dies-at-84'),
  pointe: W('Pointe, Dance Theatre of Harlem Creole Giselle', 'https://pointemagazine.com/dance-theatre-of-harlem-creole-giselle/'),
  donat: W('Donat, B. (2019), Poderosa Giselle, interview with Akram Khan, SusyQ (Spanish)', 'https://susyq.es/actualidad/868-akram-khan-teatro-real'),
  preetha: W('Preetha, S. S. (2017), The myth of the 8-hour work day, The Daily Star', 'https://www.thedailystar.net/star-weekend/the-myth-the-8-hour-work-day-1400650'),
  siddiqi: W('Siddiqi, D. M. (2025, March 26), What’s happening in Bangladesh’s garment industry?, Economics Observatory', 'https://www.economicsobservatory.com/whats-happening-in-bangladeshs-garment-industry'),
  sorenson: W('Sörenson, M. (2016), Mats Ek: On criticism, Critical Stages 10', 'https://www.critical-stages.org/10/mats-ek-on-criticism-%e2%94%81-interview-with-choreographer-and-director-mats-ek/'),
  takte: W('Fullington, D., & Smith, M. (2024), Meticulous revision: “Giselle” on a firm footing at last, [t]akte', 'https://www.takte-online.de/en/orchestra/detail/artikel/akribische-revision-giselle-endlich-auf-sicherem-boden/index.htm'),
  tower: W('Tower Hamlets Council, The Tower Hamlets context', 'https://www.towerhamlets.gov.uk/FAQs/Integrated-Commissioning/Marketing-Position-Statement/The-Tower-Hamlets-context.aspx'),
  unnews: W('UN News (2025, March), Fast fashion', 'https://news.un.org/en/story/2025/03/1161636'),
  westphal: W('Westphal, M. (2016, September 30), Why Akram Khan made Giselle into a ballet about migrant workers, ArtsJournal', 'https://www.artsjournal.org/?p=103174'),
  benois: W('Benois de la Danse (n.d.), Mats Ek', 'https://benois.theatre.ru/english/participants/laureates/ek/'),
  dconsort: W('Dance Consortium (n.d.), Mats Ek', 'https://danceconsortium.com/?p=652'),
  sanders: W('Sanders, L. (2003), Akram Khan, Akram Khan Company', 'https://www.akramkhancompany.net/?p=9589'),
  wos: W('WhatsOnStage (2018, April 17), Akram Khan interview', 'https://www.whatsonstage.com/london-theatre/news/akram-khan-giselle-strong-woman-interview-xenos_46261.html'),
  csm84: W('Willis, M. E. (1984, August 9), Dance Theater of Harlem in London, The Christian Science Monitor', 'https://csmonitor.com/1984/0809/080907.html'),
  wnyc: W('WNYC Studios, The New Yorker Radio Hour, Giselle: rebuilding ballet', 'https://wnycstudios.org/podcasts/tnyradiohour/segments/giselle-rebuilding-ballet'),
  gautier: W('Gautier, T. (1882), Giselle ou les Wilis, in Théâtre, pp. 245–266, Wikisource', 'sources.html#src-gautier-1882'),
};

export const CONTEXTS = {
  coralli: { parts: [
    { h: 'The libretto', p: [
      'The scenario is by Théophile Gautier and Jules-Henri Vernoy de Saint-Georges: Gautier took the Wilis from Heine’s De l’Allemagne and passed the idea to Saint-Georges, who produced the two-act scenario after three days (Macaulay et al., 2020). The full text survives in Gautier’s Théâtre (Charpentier, 1882, pp. 245–266, edited by Maurice Dreyfous), headed “en collaboration avec MM. de Saint-Georges et Coralli”, with the cast of the premiere on 28 June 1841. In that edition Act I has twelve scènes and Act II thirteen (Gautier, 1882).'] },
    { h: 'What was lost and what survives', p: [
      'The choreography was officially by Jean Coralli, though “the ballet’s makers know that Giselle’s dances are by Perrot” (Macaulay et al., 2020). Giselle was performed for the last time at the Paris Opéra in 1868, and it was in Russia that it found a permanent home (Petipa Society, n.d.). Macaulay: “The Russian Giselle is the one that survived with an unbroken performance tradition” (Macaulay et al., 2020).',
      'The 1842 répétiteur is a rehearsal score for violin and cello with many French notes on the action, possibly compiled in Paris by Antoine Titus for his 1842 St Petersburg staging, now at the Theatre Museum in St Petersburg (Macaulay et al., 2020). Titus’s choreographic notebook is lost (Fullington and Smith, 2024).',
      'Henri Justamant wrote a prose description of the whole ballet with stick-figure drawings and the text of the mimed conversations; it may document the Paris production, but its date is uncertain (Macaulay et al., 2020). Harss dates it to the 1860s: “no-one is certain of the year” (Harss, 2019). The Deutsches Tanzarchiv published it in facsimile in 2008 (Macaulay et al., 2020).',
      'Petipa’s final revival was notated by Nikolai Sergeyev in the Stepanov system, Act II in 1899 and Act I in 1903 during rehearsals with Anna Pavlova, and is part of the Sergeyev Collection (Petipa Society, n.d.; Macaulay et al., 2020). A new Bärenreiter edition of Adam’s score prints, above the staff, the annotations of the Titus score and of Adam’s autograph (Fullington and Smith, 2024).'] },
  ], sources: [S.gautier, S.macaulay, S.petipa, S.harss, S.takte] },

  fokine: { parts: [
    { h: 'Who Diaghilev was', p: [
      'Serge Diaghilev (1872–1929) was an impresario, a promoter of the arts who revitalised ballet by uniting it with the other arts (Lockspeiser, n.d.). He studied law in St Petersburg, where his circle of friends included the painters Alexandre Benois and Léon Bakst, and the composer Rimsky-Korsakov talked him out of composing. From 1899 to 1904 he edited the review Mir iskusstva (World of Art), and in 1905 he organised a historic exhibition of Russian portraits at the Tauride Palace (Lockspeiser, n.d.).',
      'In 1906 he left for Paris and brought Russian art there one form at a time: an exhibition of Russian art, concerts of Russian composers in 1907, and Mussorgsky’s Boris Godunov at the Paris Opéra in 1908, with Feodor Chaliapin as the Tsar. In 1909 he opened his first ballet season at the Théâtre du Châtelet, with Michel Fokine as choreographer and Anna Pavlova and Vaslav Nijinsky among the dancers (Lockspeiser, n.d.).',
    ] },
    { h: 'Whom he worked with', p: [
      'Seasons of the Diaghilev ballet ran every year from 1909 to 1929. He produced Stravinsky’s The Firebird (1910), Petrushka (1911) and The Rite of Spring (1913), whose first performance caused an uproar in the theatre, and his repertory took in Debussy, Ravel, Richard Strauss and Prokofiev. He also worked with the poet Jean Cocteau (Lockspeiser, n.d.). Picasso, Matisse, Derain and Rouault designed for the company (Britannica, n.d.).',
    ] },
    { h: 'Why he still matters', p: [
      'The Victoria and Albert Museum names his greatest achievement as “the close integration of story, music, choreography and design” (Victoria and Albert Museum, 2024). The Library of Congress credits the company with “pioneering innovations in choreography and scene and costume design” and with “changing the concept of ballet music” (Library of Congress, 2009). Harvard’s Houghton Library writes that under Diaghilev “management and administration were elevated to a creative art” (Wilson, n.d.).',
      'George Balanchine joined the Ballets Russes in 1924, and Diaghilev made him the company’s ballet master; he stayed until the company dissolved after Diaghilev’s death (New York City Ballet, n.d.). Ninette de Valois, who founded The Royal Ballet, danced with the Ballets Russes from 1923 to 1926 (Royal Ballet and Opera, n.d.). Diaghilev died in Venice on 19 August 1929 and lies in the island cemetery of San Michele (Lockspeiser, n.d.).',
    ] },
    { h: 'Why it nearly didn’t happen', p: [
      'Diaghilev’s second ballet season in Paris, in 1910, brought Schéhérazade, Carnaval, Giselle, The Firebird and two divertissements (Illarionov, 2017). The idea of taking Giselle came from Alexandre Benois. Diaghilev was against it and agreed under pressure from his colleagues, for practical reasons, Illarionov writes after Sergei Grigoriev, the company’s régisseur (Illarionov, 2017). Benois had admired Giselle since the 1880s in St Petersburg (Macaulay et al., 2020).',
      'Illarionov calls 1910 the year of the second season’s unconditional success. Of Giselle, Grigoriev recalled that Parisians found it old-fashioned and not very inspiring (Illarionov, 2017). Harvard holds two annotated piano scores of the production, and in them the whole ballet is heavily cut (Fullington in Macaulay et al., 2020).',
      'Paris was not Karsavina’s first Giselle. Coached by Evgenia Sokolova, she first danced the role in Prague, and in May and June 1910 she danced it twice nightly at the London Coliseum, 24 performances in all. Her first Giselle at the Mariinsky came after Paris, on 9 October 1910 (Macaulay et al., 2020).',
    ] },
    { h: 'What happened next', p: [
      'Marius Petipa, who had kept Giselle alive in St Petersburg, died in Gurzuf on 14 July 1910. A month earlier, a person close to him reported, he called the Paris success of Russian ballet a triumph of twentieth-century advertising (Illarionov, 2017).',
      'On 5 February 1911 Nijinsky danced Albrecht at the Mariinsky for the first time, in Benois’s Act I costume, and was dismissed from the theatre’s staff. The dismissal freed him to sign permanently with Diaghilev’s company (Macaulay et al., 2020).',
      'The Ballets Russes danced its Benois Giselle until 1914: in Monte Carlo every year from 1911, in London in the Coronation season of 1911 with Karsavina and Anna Pavlova as the two Giselles and Enrico Cecchetti as Giselle’s mother, and in Buenos Aires and Rio de Janeiro in 1913. The Paris Opéra took Giselle back into its own repertory in 1924, in Nikolai Sergeyev’s staging for Olga Spessivtseva (Macaulay et al., 2020).',
    ] },
  ], sources: [S.lockspeiser, S.britBR, S.vamDiaghilev, S.locDiaghilev, S.harvardDiaghilev, S.nycbBalanchine, S.rboDeValois, S.illarionov, S.macaulay] },

  ek: { parts: [
    { h: 'Ek and the Cullberg Ballet', p: [
      'The Cullberg Ballet was founded in 1967 by the choreographer Birgit Cullberg as part of Riksteatern, the Swedish national touring theatre, with an ensemble that could tour all of Sweden and abroad; under her it became known for dramatic, often politically coloured works in which dance mirrored society and inner conflict (Cullberg, n.d.-b). Her son Mats Ek, born in 1945 in Malmö, was the son of the actor Anders Ek (Jones, 2023). He began in theatre and experimental animation theatre before joining his mother’s company, which Sörenson calls the first contemporary touring company in Sweden (Sörenson, 2016).',
      'The company dates his appointment as artistic director to 1981 (Cullberg, n.d.-b); other accounts have him share the direction with Birgit Cullberg from 1978 (Benois de la Danse, n.d.) or 1980 (Dance Consortium, n.d.) and lead alone from 1985 until 1993. He reinterpreted classical ballets “with contemporary social perspectives”; the company writes that in his Giselle princes could become care staff, heroines mentally ill and the court a hospital, which brought ballet closer to everyday reality (Cullberg, n.d.-b; translated from Swedish).'] },
    { h: 'In Ek’s own words', p: [
      'Before the 1982 premiere Ek wrote that Giselle is one of the oldest surviving ballets, and its music, libretto and much of its choreography have stayed intact, so it still tells a great deal about its time. What had held him since he first saw it were its strong oppositions: the realism of Act I in a peasant village against the dreamlike romanticism of Act II in a night forest among menacing spirits; castle and cottage; the individual and the group. Giselle, set apart by her oversensitivity, takes no part in the village work, and among the Wilis she alone is still tormented by love for the man whose betrayal drove her to madness and death; she becomes the point where high and low, life and death meet in a union that “tears her apart, but creates a human being”. “My version is an attempt to shape the story anew” (Cullberg, n.d.-a; translated from Swedish).',
      'In Paris in 1984 Ek explained what drew him to an old fairy tale. Its psychology and its social conflicts still felt modern to him. His Giselle showed where he wanted to take his choreography (INA, n.d.-b, in French). For the film release he added that Giselle is about love, which in the old version conquers death: “That differs in mine. But love remains the main thing” (C Major, n.d.).'] },
    { h: 'How it was received', p: [
      'Swedish critics accused Ek of destroying the beauty of the classic with flexed feet, movement close to the floor and physical love between the lovers (Sörenson, 2016). Ek: “Some of the critics in Sweden understood my Giselle, some not”; his most encouraging reviews came on tour, in Germany, France and Italy (Sörenson, 2016). In Paris, at the Théâtre de la Ville in 1984, it struck “like a bomb”, with cries of scandal and of genius (INA, n.d.-a). It entered the repertoire of the Paris Opéra in June 1993 (INA, n.d.-a). The Cullberg counts Giselle among its most iconic works, the longest in its repertoire and the most performed (Cullberg, n.d.-a).'] },
  ], sources: [S.cullbergA, S.cullbergB, S.benois, S.dconsort, S.jones, S.sorenson, S.inaA, S.inaB, S.cmajor] },

  dth: { parts: [
    { h: 'Arthur Mitchell', p: [
      'Arthur Mitchell was born in New York City on 27 March 1934 (Columbia University Libraries, n.d.). A guidance counsellor sent him to audition for the High School of Performing Arts, and after graduating he took a scholarship at the School of American Ballet (Playbill, 2018; Dance Theatre of Harlem, n.d.). On 24 August 1955, on tour in the Netherlands with John Butler’s company, he received a telegram from Lincoln Kirstein offering him a place in the corps de ballet of New York City Ballet; on the first night of the season, 8 November 1955, he made an unexpected debut in a principal role, replacing Jacques d’Amboise in Western Symphony opposite Tanaquil Le Clercq (Columbia University Libraries, n.d.).',
      'In September 1962 his name was listed on the company roster as principal dancer, “the first African American to achieve that rank in NYCB” (Columbia University Libraries, n.d.). He recalled that when he joined, “there was a myth at that time that blacks could not do classical ballet” (NPR, 2018). Balanchine made on him the pas de deux of Agon (1957), danced with Diana Adams, and Puck in A Midsummer Night’s Dream (1962) (Columbia University Libraries, n.d.).'] },
    { h: 'Why Dance Theatre of Harlem', p: [
      'Among his last works at City Ballet was the premiere of Balanchine’s Requiem Canticles on 2 May 1968, a tribute to Martin Luther King Jr., assassinated a month earlier (Playbill, 2018). The company’s history says his impulse to start it “is said to have been spurred” by the assassination; he was in Brazil, on a commission from the American government to help found the National Ballet of Brazil, and decided to come back to teach ballet in Harlem (Dance Theatre of Harlem, n.d.). With Karel Shook he founded Dance Theatre of Harlem in 1969, beginning in a converted garage with the doors left open so passers-by could watch (Dance Theatre of Harlem, n.d.; Playbill, 2018).',
      'For Virginia Johnson, a founding member and later artistic director, the company raised a question about who gets to dance ballet. Her answer was that the art form “belongs to and can be done by anyone” (Dance Theatre of Harlem, n.d.). The company officially debuted at the Guggenheim Museum in 1971 (Dance Theatre of Harlem, n.d.).'] },
    { h: 'The production', p: [
      'Giselle was the company’s first full-length classic (Allen, n.d.). In an interview with Valerie Gladstone, Johnson paired Mitchell’s commissions of a Creole Giselle and an African Firebird. Both made room for Black experience in the classical repertory (quoted in Zita Allen, n.d.). Mitchell moved Gautier’s 1841 scenario to the bayous of Louisiana, made the characters “a historically credible antebellum village of freed Blacks”, renamed Albrecht as Albert and gave dancers and audience detailed biographies of the characters (Allen, n.d.). Mitchell called it “making it ours” (interview in Crisis, quoted in Allen, n.d.).',
      'Mitchell had found in southern Louisiana a local legend of unrequited love and Creole customs that fitted the story: a daughter of a recently freed slave could not marry the son of a family freed a century earlier (Fastenberg, 1984; Willis, 1984). Frederic Franklin staged it, largely keeping the choreography handed down from Coralli and Perrot (Mead, 2020; Allen, n.d.). In Act II the grave is an above-ground mausoleum in the swamps, Albert arrives in a flatboat, and Carl Michel dressed the Wilis in pale mauve-grey silk that reads as old wedding gowns or shrouds, with Giselle in white (Mead, 2020).'] },
    { h: 'Premiere and reception', p: [
      'The world premiere was at the London Coliseum on 18 July 1984 and the American premiere at New York’s City Center on 26 September (Allen, n.d.). “The transition to Louisiana has been achieved,” wrote Mary Clarke in The Guardian, “and there is no question that DTH has a hit” (quoted in Allen, n.d.). In New York Anna Kisselgoff found it “tastefully and imaginatively staged, visually beautiful” (quoted in Allen, n.d.). In June 1985 Giselle opened the company’s two-week season at the Metropolitan Opera House (Allen, n.d.). The production was filmed for television in 1987 with Virginia Johnson as Giselle (Pointe, 2020).'] },
  ], sources: [S.columbia, S.allen, S.dth, S.playbill, S.npr, S.mead, S.crimson, S.csm84, S.pointe] },

  khan: { parts: [
    { h: 'Khan and kathak', p: [
      'Kathak is one of the main forms of classical dance in India, indigenous to northern India and shaped by both Hindu and Muslim cultures; it is known for intricate footwork and rhythmic patterns that the dancer articulates by controlling about a hundred ankle bells, and it takes its movements from life and stylises them (Britannica, 2026). Khan trained in kathak from the age of eight with Sri Pratap Pawar and became his disciple (WhatsOnStage, 2018); Lorna Sanders, in a profile on his company’s site, writes that his mother took him to Pawar when he was seven (Sanders, 2003).',
      'Tamara Rojo became director of English National Ballet in 2012 and three years later commissioned him to make a new Giselle; it was first performed in Manchester in 2016 (Homans, 2019). Khan chose to keep the classical vocabulary and change it so it becomes “contemporary and relevant to me”, and wanted Giselle to be “a strong leader”, having grown up “with a very feminist mother” (WhatsOnStage, 2018).'] },
    { h: 'Why him', p: [
      'In one month three artistic directors approached Khan about Giselle. Tamara Rojo was the fourth. Only when critics pressed him on why he in particular should stage it did he begin to see the question itself as a reason to take on the ballet (Khan in Berkeley News, 2019).',
      'At the first rehearsal he told English National Ballet, “Everyone is a Giselle.” One dancer would have the title role. Khan wanted the rest of the room to understand how much he needed each of them (Berkeley News, 2019).'] },
    { h: 'Migrants and factories', p: [
      'Khan recalls watching mass migration as he made the ballet and thinking about factories in China and in Bangladesh, where his parents come from (WhatsOnStage, 2018). A wall separates the Outcasts, migrant workers who have lost their jobs, from the prospect of work. Albrecht belongs to the Landlords. Giselle recognises her own work in Bathilde’s dress (Akram Khan Company, n.d.).',
      'Act II is a wrecked, abandoned “ghost” factory where many workers died, and the Wilis are “ghosts of factory workers who seek revenge for the wrongs done to them in life” (Akram Khan Company, n.d.). Working with the dramaturg Ruth Little, Khan found the most fruitful theme in power, “the gulf of money and class” that separates aristocrats and peasants (Westphal, 2016).'] },
    { h: 'British Bangladeshis', p: [
      'The 2021 census counted 644,900 people of Bangladeshi ethnicity in England and Wales, 1.1 per cent of the population (GOV.UK, n.d.). At 34.6 per cent, Tower Hamlets in East London has the largest Bangladeshi population in England and Wales (Tower Hamlets Council, n.d.).'] },
    { h: 'Bangladesh’s garment industry', p: [
      'Clothing accounted for less than 4 per cent of Bangladesh’s exports in 1983–84, 60 per cent a decade later and 84 per cent in 2022–23. At its largest the industry employed around four million people. Drawing on decades of research, Dina M. Siddiqi disputes the widely repeated claim that women ever made up 80 per cent of that workforce (Siddiqi, 2025).',
      'In 2012 the Labour Ministry had 18 inspectors for an estimated 100,000 factories in Dhaka district (Human Rights Watch, 2013).'] },
    { h: 'Rana Plaza, 24 April 2013', p: [
      'The eight-storey Rana Plaza building in Savar, outside Dhaka, contained five garment factories; it had been evacuated the day before when large cracks appeared, and it collapsed just before 9 a.m. on 24 April 2013 (Human Rights Watch, 2013). The ILO gives 1,135 lives lost, most of them workers in the garment factories in the building (ILO, 2014); the Clean Clothes Campaign gives 1,138 dead and nearly 2,600 injured (Clean Clothes Campaign, n.d.). It followed earlier disasters: 73 garment workers killed in a factory collapse in Savar in 2005, and the Tazreen Fashions fire in Dhaka in November 2012, in which the ILO counts 112 deaths (Human Rights Watch, 2013; ILO, n.d.). Vera Liber connected the ruined factory with Rana Plaza in her review (Liber, 2016). Asked about the textile factories in his ballet, Khan recalled the images of the collapse and questioned how much shoppers know about the pay and treatment of the people who make inexpensive clothes (Donat, 2019).',
      'In Bangladesh, garment worker Banu Begum described a target of 80 to 100 shirts folded an hour. She stood folding from eight in the morning until the lunch break at one (Preetha, 2017).',
      'In March 2025 the UN Secretary-General warned that the equivalent of one garbage truck of clothing is burned or sent to landfill every second, and that the fashion industry is responsible for up to 8 per cent of global greenhouse gas emissions (UN News, 2025).'] },
    { h: 'The score', p: [
      'Vincenzo Lamagna, Khan’s long-term collaborator, adapted the score from Adolphe Adam’s; sets and costumes are by Tim Yip and lighting by Mark Henderson (Akram Khan Company, n.d.). Lamagna: “Akram Khan found certain parts that he connected with and my job was to create a whole new score around these parts” (English National Ballet, 2024). For the mad scene he built the music on four chords, repeated “in a very mantra way”; the first sound is a taiko drum, which for Lamagna evokes something industrial (English National Ballet, 2024; WNYC, n.d.). Khan’s rule was that Lamagna “had to use 80 per cent of the original music. It had to be there like a ghost” (WhatsOnStage, 2018).'] },
  ], sources: [S.akc, S.akcProd, S.berkeley, S.britannica, S.sanders, S.wos, S.homans, S.westphal, S.govuk, S.tower, S.donat, S.preetha, S.siddiqi, S.hrw, S.ilo, S.iloChron, S.ccc, S.liber, S.unnews, S.enbScore, S.wnyc] },

  ratmansky: { parts: [
    { h: 'Ratmansky’s productions', p: [
      'Alexei Ratmansky staged Giselle for the Bolshoi Ballet, premiered on 21 November 2019, based primarily on the Sergeyev notation scores with details from Justamant (Petipa Society, n.d.). In his words: “I’m using the Stepanov notation as my main source […] But my big discovery has been Henri Justamant’s records” (Macaulay et al., 2020). With a few exceptions he used Stepanov for the steps and Justamant for the mime and stage action, and he restored a fugue cut early in the ballet’s history (Harss, 2019).',
      'He then staged a new production for the United Ukrainian Ballet, premiered in the Netherlands in August 2022 and shown at the London Coliseum in September (Macaulay et al., 2020). Doug Fullington calls Pacific Northwest Ballet’s 2011 staging “a hybrid production” that “can’t be considered a reconstruction” (Macaulay et al., 2020).'] },
  ], sources: [S.petipa, S.macaulay, S.harss] },
};

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
