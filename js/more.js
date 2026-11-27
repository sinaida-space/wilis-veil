// Pass 25 + 26: more about the ballet. Three data sets and one small panel.
//   SCENE_MORE  one "More about this scene" note for each of the 11 plot scenes of the acts (opened from the scene bar).
//   GISELLES    the Giselles through time (a sequence in the Foyer de la danse).
//   BEHIND      "Behind the story" (a reading sequence in the Archive).
// Pass 26: every claim here was checked against a source that was actually read; full references are in sources.html
// and in studio/wilis-veil/handoff-pass26-facts.md. Claims that could not be confirmed were removed.
// Every visible sentence is a DRAFT for the author's approval.
const W = (t, u) => ({ t, u });
const SRC = {
  gautier: W('Gautier, Giselle ou les Wilis, in Théâtre (1882), pp. 245 to 266', 'https://fr.wikisource.org/wiki/Giselle'),
  mac: W('Macaulay, Giselle: Ninety-Seven Questions, with Hundreds of Answers', 'https://www.alastairmacaulay.com/all-essays/giselle-questions-answers'),
  skeaping: W('English National Ballet (2024), Mary Skeaping and her research into recreating Giselle in the original Romantic style', 'https://www.ballet.org.uk/blog/mary-skeapings-research-into-recreating-giselle/'),
  heine: W('Heine, Elementargeister, in Der Salon, vol. 3 (1837)', 'https://de.wikisource.org/wiki/Elementargeister'),
  hugo: W('Hugo, Fantômes, in Les Orientales', 'https://fr.wikisource.org/wiki/Les_Orientales/Fant%C3%B4mes'),
  eifman: W('Eifman Ballet, Red Giselle (official)', 'https://eifmanballet.com/performances/5'),
  rbo: W('Royal Ballet and Opera, Ballet essentials: Giselle', 'https://www.rbo.org.uk/ballet-essentials-giselle'),
  // Pass N6 (Marian Smith). The book itself was not read: its pages are cited as Hibberd (2002) and Urista (2011) cite them.
  smith2000: W('Smith, Ballet and Opera in the Age of Giselle (Princeton University Press, 2000)', 'https://doi.org/10.1515/9781400832477'),
  hibberd: W('Hibberd, review of Smith (2000), Current Musicology 74 (2002), pp. 228 to 236', 'https://doi.org/10.7916/cm.v0i74.4918'),
  clark: W('Clark, review of Smith (2000), Cambridge Opera Journal 13(2) (2001), pp. 191 to 196', 'https://doi.org/10.1017/S0954586701001914'),
  urista: W('Urista, Giselle’s mad scene (MFA thesis, University of Oregon, 2011)', 'https://hdl.handle.net/1794/11502'),
  pnb: W('Pacific Northwest Ballet, Giselle: notes by Marian Smith and an essay by Marian Smith and Doug Fullington', 'https://www.pnb.org/repertory/giselle/'),
  takte: W('Fullington and Smith, Meticulous revision: Giselle on a firm footing at last, [t]akte 2/2024 (Bärenreiter)', 'https://www.takte-online.de/en/orchestra/detail/artikel/akribische-revision-giselle-endlich-auf-sicherem-boden/index.htm'),
};
export { SRC };

export const UI = { theatre: 'See this scene in the paper theatre', more: 'More about this scene', close: 'Close', giselles: 'The Giselles', behind: 'Behind the story', sources: 'Sources', prev: 'Previous', next: 'Next',
  foyerHead: 'Foyer de la danse · The Giselles', archiveHead: 'Archive · Behind the story', credit: 'Picture' };

export const LINES = [
  'The first scene of Gautier’s 1841 libretto. Tap the glowing light for a print of the first Giselle.',
  'Giselle lives in one cottage. Albrecht lives in another, disguised as the peasant Loys.',
  'Giselle plucks daisies to find out whether Loys loves her, and the test turns out well.',
  'Berthe, Giselle’s mother, worries about her delicate daughter. Tap the light for a print.',
  'Bathilde, Albrecht’s fiancée, arrives with her father, the Prince of Courland. Tap the light for a print.',
  'Giselle is crowned queen of the harvest, and the truth about Loys is revealed to everyone.',
  'Giselle loses her mind, seizes the sword, dances until she dies. Tap the light for an 1842 lithograph.',
  'Night in a moonlit forest beside a pond. Giselle’s grave carries a cross of white marble. Tap the light for a print.',
  'Myrtha is Queen of the Wilis, brides who died before their wedding day and must dance at midnight.',
  'Giselle rises from her grave as a Wili. Albrecht comes to the grave in grief, and she protects him.',
  'At dawn Giselle sinks back into her grave. Bathilde and her court arrive. Tap the light for a print.',
]

// ---------- Scene notes, one per plot scene (index = scene index 0..10) ----------
export const SCENE_MORE = [
  { p: [
    'Théophile Gautier’s libretto opens in a village of vine-growers, in what the text calls “une riante vallée de l’Allemagne”, among the hills of Thuringia. The Royal Ballet’s synopsis for Peter Wright’s production calls the place a Rhineland village.',
    'Gautier’s printed version names the lover Albert, Duke of Silesia, and gives the premiere as 28 June 1841 at the Académie royale de musique in Paris, with music by Adolphe Adam.',
    'Marian Smith writes in her notes for Pacific Northwest Ballet that Gautier overstated the speed of the work, and that Giselle took about two months to create. Smith adds that the Opéra’s director Léon Pillet pushed the project on to profit from Carlotta Grisi’s recent success dancing in Donizetti’s opera La Favorite.',
  ], s: ['gautier', 'rbo', 'pnb'] },
  { p: [
    'In Gautier’s libretto the lover is Albert, Duke of Silesia, who lives in the village disguised as the peasant Loys. Hilarion, the gamekeeper, is his rival for Giselle.',
    'The musicologist Marian Smith hears the first quarrel between Albert and his squire Wilfrid as a dialogue in the orchestra: two instruments answer each other while Wilfrid begs Albert to drop the disguise, until Albert sends him away (Smith, 2000, p. 178, as cited in Urista, 2011, p. 20). Smith adds in Alastair Macaulay’s Q&A that the 1842 rehearsal score has Wilfrid question Albert’s costume, and that their argument returns at the grave in Act II.',
  ], s: ['gautier', 'smith2000', 'urista', 'mac'] },
  { p: [
    'Giselle’s love of dancing has a literary source. In Victor Hugo’s poem “Fantômes”, poem XXXIII of Les Orientales, dated April 1828, a Spanish girl of fifteen loves the ball too much, catches a chill when she leaves it in the early morning, and dies.',
    'Alastair Macaulay’s Q&A reports that Gautier was inspired by Hugo’s poem, and that the music historian Marian Smith links it to Giselle’s weak heart.',
  ], s: ['hugo', 'mac'] },
  { p: [
    'In the libretto Berthe describes her daughter as “bien délicate”, a mother’s worry about a fragile heart.',
    'The Wilis come from Heinrich Heine. In his essay Elementargeister, in Der Salon (volume 3, Hamburg, 1837), Heine writes that the Willis are brides who died before their wedding, and that a man they meet on the road must dance with them until he drops dead. Heine places the belief in a part of Austria and calls it Slavic in origin. The French version that Gautier prints at the head of his libretto says the tradition is known in the Slavic lands.',
    'Gautier’s libretto opens with the same legend: the Wilis are brides who died before their wedding day, doomed to dance at midnight.',
    'Marian Smith says in Alastair Macaulay’s Q&A that the 1842 rehearsal score gives Giselle cues of disbelief during Berthe’s tale of the Wilis. For Smith these cues show Giselle’s rebellious streak.',
  ], s: ['gautier', 'heine', 'mac'] },
  { p: [
    'In the libretto Bathilde is the daughter of the Prince of Courland and the fiancée of Albert.',
    'Later stagings changed the court. On 17 January 1843 Fanny Cerrito danced a four-act version at La Scala in Milan, in which the Duke of Courland becomes a “Prince of Serbia” and the action moves to Bosnia.',
    'Marian Smith says in Alastair Macaulay’s Q&A that the 1842 rehearsal score scripts a real conversation between the two young women. Bathilde asks about Giselle’s life, Giselle answers that she works in the morning and dances in the evening, and Bathilde gives her a necklace and invites her to her own wedding.',
  ], s: ['gautier', 'mac'] },
  { p: [
    'In Gautier’s libretto the villagers declare Giselle queen of the grape harvest and crown her with flowers and vine leaves. Hilarion then exposes Loys by showing the village the sword and cloak found in his hut.',
  ], s: ['gautier'] },
  { p: [
    'In Gautier’s libretto Giselle, after learning of Albert’s betrayal, loses her reason and takes up his sword, and is about to fall on its point when her mother Berthe tears it from her. Giselle then dances until she is exhausted, and she dies.',
    'Marian Smith notes in Alastair Macaulay’s Q&A that Gautier’s open letter to Heine, printed in La Presse on 5 July 1841, has the sword’s point pierce Giselle’s heart before it is snatched away. Smith adds that the Titus and Justamant manuscripts show that Giselle did not stab herself in performance, and in her reading Giselle dies because Albert breaks her heart.',
    'English National Ballet’s article on Mary Skeaping states that Fanny Elssler’s dramatic interpretation is the basis of every present-day mad scene. Alastair Macaulay writes that in the 1840s Elssler made the scene more powerful than Carlotta Grisi did.',
    'Marian Smith hears Giselle’s voice in Adam’s score: a high, trembling figure in the violins at the start of the mad scene is her laughter (Smith, 2000, p. 183, as cited in Urista, 2011, p. 21). Dawn Urista notes that Henri Justamant’s notation of the 1860s also has Giselle laugh foolishly at this point.',
  ], s: ['gautier', 'mac', 'skeaping', 'smith2000', 'urista'] },
  { p: [
    'Act II is set in a forest beside a pond, lit by the moon. Gautier’s libretto gives Giselle’s grave a cross of white marble.',
    'A review of Fanny Elssler in the Morning Herald of 1843, quoted by Macaulay, already mentions “the pale glimmer of the moon”.',
    'Some productions say Giselle lies in unconsecrated ground because she took her life. Peter Wright, quoted in Macaulay’s Q&A, said suicide was a mortal sin that denied her a Christian burial in hallowed ground. Marian Smith calls that idea “fan fiction”, according to Macaulay.',
    'Pacific Northwest Ballet’s Giselle has no cross on the grave. Doug Fullington, quoted in Macaulay’s Q&A, says the cross was seen as “too religious”, and the grave is modelled on the one designed for Dutch National Opera & Ballet.',
    'Marian Smith says in Alastair Macaulay’s Q&A that Act II first opened with a comic scene. Gamekeepers camp and drink in the woods, Hilarion warns them, they take off their caps at Giselle’s grave, count the midnight chimes on their fingers and leap away from the will-o’-the-wisps. Smith and Doug Fullington write for Pacific Northwest Ballet that light scenes often leavened serious operas and ballets at the Paris Opéra.',
  ], s: ['gautier', 'mac', 'pnb'] },
  { p: [
    'Myrtha is the queen of the Wilis. Moyna and Zulmé are two of the Wilis in Gautier’s libretto, and Hilarion, driven by the Wilis, falls into the lake and drowns.',
    'Sources differ on Anna Pavlova’s first Zulma. Keith Money’s biography of Pavlova, cited by Alastair Macaulay, casts her with Lubov Egorova as Moyna on 5 September 1899. Doug Fullington answers that the printed programme for that night lists Lubov Petipa as Zulme, and dates Pavlova’s debut in the role to 26 September 1899. In 1901 Pavlova and Egorova danced Zulme and Moyna together.',
    'In Vladimir Vasiliev’s Bolshoi production of 1997, Moyna and Zulma hurl a still-dancing Hilarion into the lake.',
    'Marian Smith says in Alastair Macaulay’s Q&A that Myrtha’s solo follows the sections of an operatic recitative and cabaletta, though Adam never names them, because the Opéra’s audience knew both genres. Smith also places the Wilis’ first ensemble in a popular type of the 1840s, the scene for women alone, such as the bathing scene in Meyerbeer’s Les Huguenots.',
  ], s: ['gautier', 'mac'] },
  { p: [
    'In Gautier’s libretto Albert, pale and in disarray after Giselle’s death, comes with his squire Wilfrid to the cross at her grave. Giselle, now a Wili, throws him a flower and protects him when the other Wilis pursue him to the cross.',
  ], s: ['gautier', 'mac'] },
  { p: [
    'In Gautier’s libretto the Wilis fade at dawn and Giselle sinks into her grave. Bathilde and her court arrive, and Giselle indicates that Albert must love Bathilde.',
    'Other endings exist. At La Scala on 15 February 1844 Fanny Elssler danced a three-act version in which Albert dies and is seen united with Giselle. The Stepanov notation of 1899 records Albrecht collapsing fatally, with the huntsmen finding his body at dawn.',
    'In Moscow in 1850 a critic wrote that Elssler was the first dancer to have made the end of Giselle intelligible to him. Ivor Guest, as Macaulay reports him, notes that the original ending, in which Bathilde finds Albrecht, must have been cut by then. The Royal Ballet reinstated the Bathilde ending in 1960, but only for a few performances.',
  ], s: ['gautier', 'mac'] },
];

// ---------- The Giselles: dancers through time ----------
export const GISELLES = [
  { id: 'grisi', name: 'Carlotta Grisi', sub: '1840s', kicker: 'Paris and London · 1840s', p: [
    'Macaulay, after the scholar John Chapman, notes that French critics praised Grisi for seeming to dance for dance’s sake, while Elssler was the great actress of the day.',
    'At the Opéra, Macaulay notes, Grisi danced the title role through the 1840s. In London, at Her Majesty’s Theatre, Fanny Elssler first danced it on 30 March 1843, coached by Jules Perrot (after Ivor Guest).',
  ], img: { f: '1844-grisi-la-giselle-nypl.webp', alt: 'Print of Carlotta Grisi as Giselle, seated, with a wreath of leaves and berries.', cap: 'Carlotta Grisi as Giselle, print by A. E. Chalon and J. H. Robinson, 1844–45 (questionable). New York Public Library. Public domain by age. NYPL Digital Collections.' }, s: ['mac'] },
  { id: 'elssler', name: 'Fanny Elssler', sub: '1843 to 1850', kicker: 'London, Milan and Moscow', p: [
    'Fanny Elssler danced Giselle in London in 1843, in Milan on 15 February 1844 in a three-act version, and at the Bolshoi in Moscow in 1850.',
    'A Moscow critic wrote in 1850 that Elssler was the first dancer to have made the end of Giselle intelligible to him. English National Ballet’s article on Mary Skeaping states that Elssler’s dramatic interpretation is the basis of every present-day mad scene.',
  ], s: ['mac', 'skeaping'] },
  { id: 'pavlova', name: 'Anna Pavlova', sub: '1899 to 1903', kicker: 'St Petersburg', p: [
    'Anna Pavlova first danced Zulme, one of the two soloist Wilis, in 1899. Doug Fullington dates her debut in the role to 26 September 1899, when she took over from Lubov Petipa, while Keith Money’s biography, cited by Macaulay, places it earlier that month. In 1901 she danced Zulme again, with Lubov Egorova as Moyna.',
    'Doug Fullington notes in Macaulay’s Q&A that the Stepanov notation names Pavlova as Giselle in Act I and as Zulme in Act II. Pavlova first danced Giselle on 30 April 1903 (Old Style; 13 May in the new calendar).',
  ], img: null, s: ['mac'] },
  { id: 'spessivtseva', name: 'Olga Spessivtseva', sub: 'Red Giselle', kicker: 'A Giselle on film and on stage', p: [
    'In London in 1932 Spessivtseva danced Giselle with Anton Dolin in Nicholas Sergueyev’s staging for the Camargo Society; Macaulay notes that a silent film survives of parts of her Act I.',
    'Maina Gielgud says in Macaulay’s Q&A that the mime Anton Dolin used in Act II, which she believes he learned from Spessivtseva, runs “Do you remember, when we plucked the marguerite, and danced”.',
    'Boris Eifman’s ballet Red Giselle, premiered on 28 January 1997, follows Spessivtseva’s life, according to the company’s page: a dancer who lived through the revolution, emigrated from Russia and ended up in a sanatorium.',
  ], img: { f: '1917-spessivtseva-bain-loc.webp', alt: 'Portrait photograph of the ballerina Olga Spessivtseva, 1917.', cap: 'Olga Spessivtseva, 1917. Bain, Library of Congress, via Wikimedia Commons. Public domain by age.' }, s: ['mac', 'eifman'] },
  { id: 'markova', name: 'Alicia Markova', sub: '1934 to 1959', kicker: 'London', p: [
    'Alicia Markova danced Giselle until 1959. Macaulay calls her interpretation legendary and influential, and notes that films of it survive from 1940 into the 1950s.',
  ], img: { f: '1948-markova-van-vechten-loc.webp', alt: 'Portrait photograph of the ballerina Alicia Markova by Carl Van Vechten, 1948.', cap: 'Alicia Markova, photograph by Carl Van Vechten, 1948. Library of Congress (LCCN2004663270), via Wikimedia Commons. Public domain.' }, s: ['mac'] },
  { id: 'fracci', name: 'Carla Fracci', sub: '1969', kicker: 'American Ballet Theatre on film', p: [
    'A 1969 film of American Ballet Theatre’s Giselle shows Erik Bruhn and Carla Fracci. Alastair Macaulay finds it at least fairly clear there that Albrecht makes a choice between the cross and Giselle.',
  ], img: null, s: ['mac'] },
]

// ---------- Behind the story: reading sequence in the Archive ----------
export const BEHIND = [
  { id: 'sources', name: 'Where the story came from', sub: 'Heine, Hugo, Gautier', kicker: 'The literary sources', p: [
    'Giselle has two literary parents. Heinrich Heine described the Willis in his essay Elementargeister, in Der Salon (volume 3, Hamburg, 1837): brides who died before their wedding and who dance a man to death.',
    'Victor Hugo’s poem “Fantômes”, poem XXXIII of Les Orientales, dated April 1828, mourns a fifteen-year-old Spanish girl who loved to dance and died after a ball. Gautier drew inspiration from it, according to Macaulay’s Q&A.',
    'Théophile Gautier’s Giselle ou les Wilis appears in his Théâtre (Charpentier, 1882), where it is credited as written in collaboration with Saint-Georges and Coralli.',
  ], s: ['heine', 'hugo', 'gautier', 'mac'] },
  { id: 'smith', name: 'What Marian Smith showed', sub: 'Ballet and opera in Giselle’s Paris', kicker: 'Musicology · Smith, 2000', p: [
    'The musicologist Marian Smith, whose 2000 book Ballet and Opera in the Age of Giselle won the de la Torre Bueno Prize for dance scholarship, studies ballet and opera at the Paris Opéra side by side. Sarah Hibberd’s review in Current Musicology gives her central argument: in the 1830s and 1840s the long partnership of opera and ballet at the Opéra had not yet ended, and audiences followed the conventions of both (Smith, 2000, pp. xiii–xiv, as cited in Hibberd, 2002, p. 228).',
    'Marian Smith shows that a ballet-pantomime told its story largely through the orchestra. In her first chapter, as Sarah Hibberd summarises it, the music of a mime scene could set a mood, sketch a character, imitate noises, quote national tunes, bring back recurring motifs and borrow well-known passages, and critics of the time found it clearer than the gestures (Smith, 2000, chapter 1, as cited in Hibberd, 2002, p. 229).',
    'Marian Smith describes the air parlant, a “speaking tune”: the orchestra played a few bars of a song or opera air that the audience knew, and its unsung words explained the action on stage (Smith, 2000, chapter 1, as cited in Hibberd, 2002, p. 229).',
    'Marian Smith’s second chapter sets out the family resemblance of the two genres: shared subjects and settings, dance equivalents of aria, recitative, ensemble and chorus, the same taste for tableaux, and many of the same artists and stage staff (Smith, 2000, chapter 2, as cited in Hibberd, 2002, p. 230).',
    'Marian Smith’s fourth chapter traces how words entered a silent genre through signs on stage, the printed libretto, instrumental recitative and the air parlant. By the 1830s, in Smith’s account, words were sinking out of sight in ballet scores, and composers wrote more new music in place of borrowed tunes (Smith, 2000, p. 97, as cited in Hibberd, 2002, pp. 231–232).',
    'Marian Smith’s fifth chapter studies three works in which singers and dancers shared one drama: Auber’s opera La Muette de Portici (1828), whose heroine Fenella is mute and mimes her role, Auber’s Le Dieu et la bayadère (1830), written with Marie Taglioni in mind, and Halévy’s opera-ballet La Tentation (1832) (Smith, 2000, chapter 5, pp. 124–166, as cited in Hibberd, 2002, pp. 232–233).',
    'Marian Smith’s last chapter argues that the first Giselle behaved much more like an opera than most productions today suggest. Sarah Hibberd sums up how, in Smith’s account, later stagings cut mime and action scenes, let the speaking tunes slip by unnoticed and put the dancer’s virtuosity above the plot (Smith, 2000, p. 167, as cited in Hibberd, 2002, p. 234).',
    'Marian Smith’s book prints the 1841 libretto of Gautier and Saint-Georges on pages 227 to 238, which Dawn Urista uses for her synopsis (Urista, 2011, p. 13). Maribeth Clark’s review in the Cambridge Opera Journal lists Smith’s evidence: rehearsal and performance scores, libretti, production books, costume lists and sketches (Clark, 2001, p. 191).',
  ], s: ['smith2000', 'hibberd', 'clark', 'urista'] },
]

// ---------- A small dialog for GISELLES and BEHIND, in the look of the Versions panel ----------
const NB = ' ';
const nb = (s) => String(s).replace(/(?<=^|[\s( “])([A-Za-z’]{1,3}) /g, `$1${NB}`).replace(/ (\S+)$/, `${NB}$1`);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const t = (s) => esc(nb(s));
export const srcList = (keys) => keys.map((k) => SRC[k]).filter(Boolean);
const SETS = { giselles: { list: GISELLES, head: UI.foyerHead, label: UI.giselles }, behind: { list: BEHIND, head: UI.archiveHead, label: UI.behind } };

let root = null, set = 'giselles', idx = 0, lastFocus = null;
function build() {
  root = document.createElement('div');
  root.className = 'vs vs-story'; root.id = 'stories'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'st-h');
  root.innerHTML = `<div class="vs-sheet">
    <header class="vs-head"><span class="st-head"></span><span class="vs-pos" aria-hidden="true"></span><button type="button" class="vs-close">${UI.close}</button></header>
    <nav class="vs-toc"><ol></ol></nav>
    <article class="vs-panel"></article>
    <footer class="vs-nav"><button type="button" class="vs-prev">${UI.prev}</button><button type="button" class="vs-next">${UI.next}</button></footer>
  </div>`;
  document.body.append(root);
  root.querySelector('.vs-close').addEventListener('click', close);
  root.querySelector('.vs-prev').addEventListener('click', () => show(idx - 1, true));
  root.querySelector('.vs-next').addEventListener('click', () => show(idx + 1, true));
  root.addEventListener('click', (e) => { const b = e.target.closest('.vs-toc button'); if (b) show(+b.dataset.i, true); });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') {
      const f = [...root.querySelectorAll('button:not([disabled]), a[href]')].filter((x) => x.offsetParent);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}
function show(i, focus) {
  const L = SETS[set].list;
  idx = (i + L.length) % L.length;
  const d = L[idx], p = root.querySelector('.vs-panel');
  root.querySelector('.st-head').textContent = SETS[set].head.replace(/ /g, ' ');
  root.querySelector('.vs-toc ol').innerHTML = L.map((x, k) => `<li><button type="button" data-i="${k}"${k === idx ? ' aria-current="true"' : ''}>${t(x.name)} <span>${t(x.sub)}</span></button></li>`).join('');
  const img = d.img ? `<figure class="st-fig"><img src="archive/${esc(d.img.f)}" alt="${esc(d.img.alt)}" loading="lazy"><figcaption>${t(d.img.cap)}</figcaption></figure>` : '';
  p.innerHTML = `<p class="vs-k">${t(d.kicker)}</p><h2 id="st-h" tabindex="-1">${t(d.name)}</h2>
    <div class="st-prose">${d.p.map((x) => `<p>${t(x)}</p>`).join('')}</div>${img}
    <div class="vs-foot st-foot"><h3>${UI.sources}</h3><ul class="lc-src">${srcList(d.s).map((w) => `<li><a href="${esc(w.u)}" target="_blank" rel="noopener">${t(w.t)}${NB}↗</a></li>`).join('')}</ul></div>`;
  p.classList.remove('lc-enter'); void p.offsetWidth; p.classList.add('lc-enter');
  root.querySelector('.vs-pos').textContent = `${idx + 1} / ${L.length}`;
  root.scrollTop = 0;
  if (focus) root.querySelector('#st-h').focus({ preventScroll: true });
}
export function openStory(which, id, from) {
  set = which; lastFocus = from || document.activeElement;
  if (!root) build();
  root.hidden = false;
  show(Math.max(0, SETS[set].list.findIndex((x) => x.id === id)), true);
}
function close() { root.hidden = true; root.querySelector('.vs-panel').replaceChildren(); if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); }
export function initStories(giselleList, behindList) {
  const fill = (el, which) => {
    if (!el) return;
    const L = SETS[which].list;
    el.innerHTML = L.map((x) => `<li><button type="button" data-st="${x.id}"><b>${t(x.name)}</b> <span>${t(x.sub)}</span></button></li>`).join('');
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-st]'); if (b) openStory(which, b.dataset.st, b); });
  };
  fill(giselleList, 'giselles'); fill(behindList, 'behind');
}
