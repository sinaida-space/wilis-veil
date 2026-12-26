# Wili’s Veil research and technical review

24 December 2026 · `a129b755` through `bd881c8` · [Follow-up on content, access and rendering](reading-and-stage.md)

## Assessment

The bibliography can now grow independently of the files needed to open a scene. The most consequential failures were loss of access to the stage notes on machines without WebGL2 and loss of the visitor’s place across the shell and its iframe. Both reproduced in Chromium. The changes here address those failures and reduce the work required to prepare each stage picture. Continuous animation in the default setting remains the largest performance concern.

## Research extension

[Reading by topic](../data/templates/sources.html#reading-by-topic) adds **70 works in nine groups**. Each record links to a DOI (44) or to a journal, university, publisher or catalogue record (26). I checked links and titles against 126 HTML, JavaScript, Markdown, JSON and text files at the baseline commit after normalizing case, accents, punctuation and HTML markup. The counts describe distinct works in this addition. They exclude the 70 scene notes already in the project.

I compared DOI metadata with the bibliography and checked differences against publication records. The year follows the journal issue where the online posting date differs. For example, [Danza e ricerca](https://danzaericerca.unibo.it/article/view/23614) assigns Butkas Ertz to its December 2025 issue and lists a January 2026 posting date. The [University of North Texas](https://digital.library.unt.edu/ark:/67531/metadc33148/) supplies the thesis date for Escue.

The entries include articles, books, chapters and theses. They range from direct studies of *Giselle* to comparative folklore, performance studies and research on how spectators perceive movement. Publication records, abstracts and some passages were available for checking. Some sites limit automated access or require a subscription. Editorial prompts are suggestions for reading. A new claim in the guide still needs a specific passage, page or archival location and the appropriate source label.

### Where to use the research first

| Part of the guide | Editorial question | Starting points |
| --- | --- | --- |
| Act I and the versions timeline | Which changes to Hilarion’s mime or the duet can be assigned to a particular staging? Keep libretto evidence separate from later movement notation. | [Cervellati on Bologna in 1843](https://amsacta.unibo.it/id/eprint/2356/) and [Zanta on the 1903 production](https://danzaericerca.unibo.it/article/view/27229) |
| The Wilis | What do singers in individual traditions say about the vila? Distinguish those accounts from Heine’s description and the librettists’ story. | [Ajdačić on ballads](https://doi.org/10.3986/sms.v4i0.1818) and [Jurić on oral traditions](https://hdl.handle.net/11375/24438) |
| The stage pictures | Which apparent supernatural effects could a Paris stage achieve, and what evidence exists for each production? | [Join-Diéterle on scenery](https://doi.org/10.3406/roman.1982.4576) and [Christout on theatre machinery](https://doi.org/10.3406/roman.1982.4577) |
| The score and the mad scene | Which musical gestures might a Paris audience have recognized, and what did parodies make of them? | [Venuso on musical theatre](https://www.leonardolibri.com/libro-7565-giselle-e-il-teatro-musicale.html) and [Margetts on performance](https://pure.royalholloway.ac.uk/en/publications/pathology-and-performance-the-hysterical-dancing-body-on-the-ball/) |
| Screen versions | What does the camera direct us to see that a spectator in the theatre might miss? | [Escue on BBC ballet](https://doi.org/10.12794/metadc33148) and [the screen reading list](../data/templates/sources.html#reading-screen) |

## Correctness findings

| Priority | Observed behavior at the baseline | Change and verification |
| --- | --- | --- |
| High | When WebGL2 initialization failed, the theatre stayed transparent. A failed print could leave the previous scene’s hotspots active and prevent a later retry. | [Theatre](../js/theatre.js) keeps the text and navigation available, falls back to the original print and retries a failed set on a later visit. With WebGL2 disabled, scene 8 showed the Act II notes and a decodable image. Delaying the hunt image produced six marks on scene 4, zero while scene 5 loaded, then eight. Blocking the image and revisiting after recovery also restored all eight. |
| High | Back during a page transition could be undone by a late frame load. Escape on the original index after Back could leave the site. Home links could nest the shell. | [Frame navigation](../js/nav-frame.js) cancels pending swaps, tracks the requested document during load and distinguishes an index opened over a page from the initial entry. With the Versions response delayed, Back and Forward returned to the expected destinations in both motion settings. Index → page → Back → Escape kept the visitor on the page. |
| Medium | Menu labels disagreed with the active scene or essay. Some nested views lost their fragment on sharing or reload. The Lifar link could address a reader that was absent from the current page. | [Menu routing](../js/menu-history.js) now supplies the breadcrumb and active item. All 11 scenes resolve to the right act. The [poster fields](../js/b101.js) honor a fragment when the house module finishes after load. Reloading the folklore field opened it, and the Lifar link opened its reader. |
| Medium | The text edition had an independently maintained appendix covering 61 of 70 notes. Wording could disagree with the stage. | [The text builder](../js/text-build.js) generates the index and keeps stable links to all 70 notes. The vila note now attributes the origin claim to Heine. The text edition was checked with JavaScript off. |
| Medium | A menu consistency check could pass without matching any menus. Citation labels were extracted at runtime by parsing the full Sources page. | [Static checks](../tools/check.mjs) compare labels and links against the chapter data. [The build](../tools/build-text.mjs) validates the 37 cited reference IDs and writes [their labels](../js/scene-citations.js). The checks reject stale generated output. |

## Performance

### Stage preparation and rendering

The earlier [stage renderer](../js/theatre.js) sorted one floating-point value per point and grew temporary arrays before copying them into GPU buffers. Each sampled depth comes from an 8-bit image channel. Counting the 256 possible values gives both percentile cutoffs and the exact size of each depth plane. Two passes then fill typed arrays in the original order. Work for this step scales linearly with point count. Image decoding, canvas readback, lighting calculations and GPU uploads still cost time.

| Measurement | Baseline | Revised |
| --- | ---: | ---: |
| Median preparation time on the first build of each of eight print sets | 56.4 ms | 19.6 ms |
| Range of those eight samples | 44.4–75.4 ms | 13.3–24.9 ms |
| WebGL draw calls in a 1.2 s idle window with reduced motion | 190 | 0 |
| Peak observed live print textures across 11 scene samples | 8 | 3 |
| Sets built during that traversal, including prefetches | 8 | 10 |

**Method.** Headless Chromium, 1280 × 720, fine pointer and reduced motion. A Playwright response override served either `git show a129b755:js/theatre.js` or the revised module on the same local site. Timers started after the source and depth images loaded, just before calculating the grid height, and ended before the first vertex array allocation. This interval includes canvas readback and CPU packing. GPU upload, drawing and network time fall outside it. One paired run provides a local comparison. Timing varies substantially with host load.

After scene 1 placed its marks, I allowed 1.4 seconds to settle and counted calls to `drawArrays` for 1.2 seconds. I then stepped through scenes 1–11 and sampled `createTexture` calls minus `deleteTexture` calls 450 ms after each scene placed its marks.

| Scene | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline | 2 | 2 | 2 | 2 | 4 | 5 | 6 | 7 | 8 | 8 | 8 |
| Revised | 2 | 1 | 1 | 2 | 3 | 3 | 3 | 3 | 3 | 3 | 3 |

The cache keeps the current print and its neighbors. An outgoing print can remain during animated transitions. Other sets can take time to finish loading or be disposed of. The sample counts measure WebGL objects. They cannot establish exact GPU memory usage. The revised run rebuilt two sets that had been evicted.

**Numerical check.** I also compared the old floating-point normalization and new lookup for every occupied depth level, weighted by its frequency in each of the eight sets. All 4,403,520 points retained their depth plane on the fine grid. The maximum absolute normalized depth difference was below 0.00000006. Randomized effects and device-specific rendering were outside this check.

### Page weight

Each row sums response `Content-Length` values including the shell and frame, through three seconds after the load event. A local Python HTTP server supplied uncompressed files. Each run used a fresh Chromium context with the entry choice recorded and normal motion. Three runs per route produced the same revised counts. These totals can include repeated responses for assets such as fonts. They describe resource demand, and do not predict CDN transfer size or field load times.

| Route | Responses before → after | Bytes before | Bytes after | Change |
| --- | ---: | ---: | ---: | ---: |
| Index | 35 → 32 | 1,396,846 | 1,375,259 | −1.5% |
| Sources | 40 → 37 | 1,171,721 | 1,180,789 | +0.8% |
| Theatre, scene 1 | 63 → 60 | 2,841,528 | 2,656,504 | −6.5% |
| Walk, Rue Le Peletier | 89 → 77 | 4,126,107 | 2,692,503 | −34.7% |
| Versions | 62 → 59 | 1,603,533 | 1,582,729 | −1.3% |
| Text edition | 13 → 13 | 769,364 | 733,625 | −4.6% |

The bibliography itself grew from 170,784 to 201,005 bytes. The two scene consumers now import 4,076 bytes of labels, about 1,942 bytes with local gzip level 9. [Backstage](../js/light.js) starts preloading its figures on first entry to the room, which accounts for much of the saving at Rue Le Peletier. A visitor opening Backstage will still fetch those figures. The shell also avoids loading unused experimental search code.

## Verification and limits

- All 17 current static checks passed. The baseline had 18. Two weak menu checks were consolidated into the parity check, and a generated citation freshness check was added.
- Browser coverage includes desktop Chromium and Pixel 7 emulation, no-script reading, accessibility scans, menu focus, reload and history behavior, layout checks and a simulated WebGL2 failure. A passing automated accessibility scan covers only the rules and states tested.
- I delayed the Versions response, pressed Back before releasing it, then checked Forward and Back again. The frame and outer address agreed on all 24 checks across four origins (scene 1, archive, folklore and Ballet 101) and two motion settings. Returning to a fragment requires the frame to stop its outstanding navigation before restoring the address.
- The final Chromium run on Node 22 passed **123 tests** in 4.1 minutes. The suite skipped 17 by project or configuration. Four cases that intentionally start playback were excluded. One earlier parallel run failed the desktop map hover test when a name did not grow within the fixed wait. All three isolated reruns and the final suite passed. Timing sensitivity remains possible.
- The host temporary volume was full. Tests used a workspace-local scratch directory and local Chromium libraries. The application gained no runtime dependencies.

To reproduce the automated checks, use Node 22, Python 3 and the Playwright Chromium runtime with its host libraries. Run from the repository root.

```sh
node tools/build.mjs
node tools/check.mjs
git diff --check
cd tools/qa
npm ci
npx playwright install chromium
npm test -- --workers=3 --fully-parallel --retries=1 \
  --grep-invert 'gramophone playback|through-the-veil, giselles and gramophone'
```

After source or scene note edits, run `node tools/build-text.mjs` from the root and keep both generated files with the changes. The [README](../README.md) describes the build.

## Remaining priorities

1. **Profile default motion on a physical phone.** During a separate normal-motion Chromium run, the theatre frame registered 33–46 long tasks in the initial observation window, with the largest lasting 124–160 ms. Frame and shell observations can overlap. Use a performance trace to separate rendering, JavaScript and image work before tuning the effect. The reduced-motion idle result applies only to that mode.
2. **Check Safari and Firefox history behavior.** Exercise delayed requests, hash changes and a page left before its own assets finish loading. Include direct URLs inside the iframe and the back-forward cache. Current evidence comes from Chromium.
3. **Keep the static reading path reliable.** Check actual devices with screen readers, examine the order of scene notes after deep links and preserve the generated label check. For broader performance coverage, measure input latency and frame pacing. The current 6× CPU smoke test checks navigation and errors only.

## Council review

All three reviewers signed off in the fourth round. Their scores express review judgment and are separate from test results. Some reviewers used code inspection and the shared browser evidence.

| Reviewer at xhigh | Round 1 | Round 2 | Round 3 | Round 4 |
| --- | ---: | ---: | ---: | ---: |
| Astra | 7/10 | 9/10 | 9/10 | 9/10 |
| Sol | 6.5/10 | 8/10 | 9/10 | 9/10 |
| Opus 5.6 | 6.5/10 | 8/10 | 8/10 | 9/10 |
