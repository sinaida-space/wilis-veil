# Research and navigation review

24 December 2026 · Wili’s Veil

## Routes through the guide

- On the home page, **First ballet?** leads to [the five-minute spoiler-free visit](../data/exhibitions/evening.html#before). The last scene offers the [Atlas of endings](../walk.html#essay-atlas) and [character comparisons](../through-the-veil.html).
- [Versions](../js/studies.js) holds the studies of [Akram Khan](../js/khan-study.js), [Johan Inger](../js/inger-study.js), [Ek, Dance Theatre of Harlem and Masilo](../js/contemporary-study.js) and [seven other retellings](../js/rare-stages.js). Production cards lead into related passages. Follow [Hilarion](../js/khan-study.js) from Khan’s recollection back to the [2016 production](../js/versions.js).
- [The Giselles](../js/rehearsal.js) brings published interviews into the dancers’ history. The [text edition](../js/text-build.js) shares each section’s title, text and fragment identifier. Old illustrated bookmarks go to the corresponding passage.
- The [Gramophone](../gramophone.html) pairs the grooves with the list of themes. Selecting a groove focuses its title. The illustrated centre label opens a [public-domain print of Grisi](../data/templates/sources.html#img-aud-grisi). A separate button makes the same action available by keyboard.
- The [reading guide](../data/templates/sources.html#reading-by-topic) combines language, topic, surname, year, title and DOI searches. A permalink reveals **Copy citation**. A selectable text field provides a fallback when clipboard access is unavailable.

## Research and evidence

The guide grew from 70 readings at `0fccf2b` to 101 at `a56aaba` and then to 122 across 22 languages. Those last 21 include research articles, books and chapters, a dissertation, primary records, a critical edition, interviews and criticism. This is a count of reading entries. Some give access to a catalogue, abstract or excerpt. The entry cues describe what the record offers.

The revised production studies add nine entries, bringing the guide to 131 records across 23 languages. The [Khan study](../js/khan-study.js) distinguishes an interview, reviews, reporting in Bangladesh and a Dhaka research report. The Bangla text records a wage decision. The separate estimate from the Centre for Policy Dialogue describes living costs. The [correction](../data/templates/sources.html#changes) documents Khan’s account of Rana Plaza.

[How do we know what changed?](../data/templates/sources.html#evidence) pairs four questions with evidence. Examples include comparing the waltz in two records of the choreography, distinguishing a rehearsal score from a printed scenario and testing whose choices change the story. The notes credit interpretations to their authors. A prompt asking visitors to watch the movement is an invitation to test an idea.

Inger’s Paris production is [announced for June 2027](https://www.operadeparis.fr/en/season-26-27/ballet/giselle). The guide separates what the Opéra has announced from questions a future performance might answer. A later update should retain this dated account of the plan.

## What the external checks establish

The [link audit](link-audit.csv) lists 524 addresses across root HTML, script literals and the rights register. They represent 516 destinations after removing fragments and trailing slashes. The exhibitions added ten addresses to the existing inventory. Nine of those ten returned HTTP 200. The UFJF thesis timed out from the test host. The indexed university PDF and its catalogue record support the citation, with direct access still unconfirmed.

The Khan revision added eight addresses. Seven returned 200 directly. The Dhaka Tribune article was readable through the web index, while a direct request received a browser challenge. Its account of the survivors’ press conference was checked against the text of the report. An older short link was also replaced with the full address of [Dina M. Siddiqi’s analysis](https://www.economicsobservatory.com/whats-happening-in-bangladeshs-garment-industry). Both addresses presented a browser challenge on this run. The indexed article confirms that Siddiqi disputes the figure she quotes for women’s share of garment work.

- **442** distinct requests have a recorded HTTP 200. A 200 may be a catalogue or a verification screen.
- **58** returned 403, **4** returned 429, **2** returned 503, **2** returned 202 and **8** did not connect. These were checked against additional records where possible. Access still varies by network, region, account and publisher.
- The evidence column distinguishes direct responses, DOI registration, indexed publications, catalogue records and archived copies. A separate [publication check](checking-links.md) verified all **68 DOI registrations** on 24 December, 66 through Crossref and two through DataCite. Video and channel checks use published metadata.
- All six previously unresolved references were investigated. Three NYPL items now use item records, the Milan citation leads to Bologna’s [Gaspari catalogue](https://www.bibliotecamusica.it/cmbm/scripts/gaspari/scheda.asp?id=13961), the *Creole Giselle* entry leads to the [company’s programme](https://www.dancetheatreofharlem.org/dthondemand-creolegiselle/) and the portfolio’s contact target is generated by its footer. The company’s original stream has expired.

An empty manual queue means each address has some recorded evidence. It does not guarantee access, an intact fragment on an external site, peer review or support for every inference. The Chinese article by Lin and Gao is an example of a title verified against indexed text whose PDF host did not resolve during the direct check.

## Corrections and maintenance

The [Olomouc cast list](https://moravskedivadlo.cz/cs/balet/inscenace/giselle) retains the title of duke even though its dramaturg describes an ordinary young man. The essay preserves that disagreement. The Khan study distinguishes what a [reviewer in Manchester](https://bachtrack.com/review-akram-khan-giselle-english-national-ballet-september-2016) saw Bathilde do with the glove from [Kravchenko’s account](https://spbgik.ru/upload/iblock/de2/dgllic5kj1retjv0ndgqs9nym7udcm7y/1-_19_-2023.pdf#page=45) of Giselle’s response.

The Bolshoi’s imperial crest was reconstructed. The guide now points to the archived theatre history and Moscow’s account of the restoration. Illarionov’s article starts on page 116. The original source for the 2019 Bolshoi première and an article on the Paris claque survive in archived copies. The archived Vaganova record for Mainiece contains only an abstract and references. The citation explicitly identifies the reader transcription used to check detailed staging claims.

The NYPL’s [published metadata](https://github.com/NYPL-publicdomain/data-and-utilities/blob/master/items/pd_items_2.csv) confirms the date of the print *Die Willy*, five years before the ballet. The guide now treats the artist’s name as an attribution.

The local link check now validates named scenes, production cards, comparison views, backstage dates and archive essays against their data as well as static HTML fragments. It caught an obsolete Cicéri link and references to a retired Versions section in Ballet 101 and the generated text. Run `node tools/build-text.mjs` after editing essays or source captions, then `node tools/check.mjs`.

## Correctness, interaction and performance

- The hall now provides a room list independent of which projected labels are visible. Choosing another archive essay changes its address. Back returns to the archive and then the hall. Repeated notes have scene-specific anchors, so opening the same reference again keeps the reader in that scene.
- The character tool shows ties at the cutoff and identifies agreement, conflict and missing evidence separately. A direction with no source earns zero points.
- The studies are present in HTML before scripting. Wide windows can pan through passages with ordinary scrolling when the longest passage fits. Small or short windows keep the reading column vertical. The optional passage list works without scripts. On narrow screens the native selector says “Passages” and shows full titles when opened. Reduced motion keeps the passages vertical. The study script and CSS together cost about 5 KB gzipped. The scroll handler skips offscreen studies. The current passage stays in view when the pane changes between 296 and 1280 pixels.
- The Gramophone’s six page-specific HTML, CSS and JavaScript files total approximately 26 KB gzipped, compared with about 14 KB for the previous page and script. Shared files are excluded. The 98 KB print is reused for the centre label. The 33 KB arm texture stores three layers. The page no longer models and lights the metal on the visitor’s device. The tonearm’s hit area follows its bend. The animation loop sleeps at rest, in background tabs and when both visualisations are offscreen.
- The local Chromium checks covered deep links, keyboard use, responsive layouts, selected WCAG checks with axe, motion preferences, reading without scripts and a mobile route under CPU throttling. Additional Gramophone checks included 240 px and 280 px panes, a 480 × 440 pane and the boundaries around the column changes. Sound playback and synchronisation were outside this test run. Mobile measurements used emulation.

## Following an interpretation

1. Start with [the dress](../data/exhibitions/gestures.html#dress). The three depths lead from an observation to a comparison and a source.
2. Follow the [Khan study](../js/khan-study.js) and [the family tree](../data/exhibitions/lineage.html#khan-2016). A link to an earlier production may indicate a reinterpretation, a coaching relationship or a written record. The labels distinguish them.
3. At the [manuscript table](../data/exhibitions/table.html#evidence), check a claim against the original language, a translation and competing readings. The [corrections register](../data/templates/sources.html#changes) includes the revisions to Khan’s interview and Siddiqi’s account of the workforce.
4. Save the passage in My guide or cite it. The [reading guide](../data/templates/sources.html#reading-by-topic) can export an individual work, the current selection or the full collection. Use the original publication in a scholarly citation when that is the work consulted.

## Performance and remaining editorial work

Search and quiet reading share an index fetched on demand. The home plan and opening veil share geometry. In a seeded comparison of 24,000 particle destinations, the positions matched the earlier calculation. In an isolated Node benchmark with a simulated DOM, the median time to create and sample 2,600 points fell from 9.47 ms to 4.30 ms over 51 runs. Browser startup also includes rendering, transfers and device-specific costs.

The site adapts detail after two windows of slow animation frames. This choice lasts for the tab. Selecting a graphics level in the menu takes precedence. The [browser tests](../tools/qa/edition.spec.mjs) cover this behaviour and the principal new reading paths.

The announced Paris production still needs a dated cast sheet and independent reviews after its opening. Retain the announcement and record where performance evidence changes the account.
