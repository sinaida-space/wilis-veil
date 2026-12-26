# Reading and staging Giselle

24 December 2026 · Follow-up to the [research and technical review](technical-review.md) at `bd881c8`

## What readers can do

- Choose Sound or Silence with a single native button on the first visit. Tab and Enter work directly, and on short displays readers can scroll to the credits and privacy link.
- [Choose a scene](../theatre.html#scene-8/lost-comic-scene), open a note, then share its address. Back and Forward retrace the selections. The scene and its notes remain readable without WebGL2.
- [Read the story as a document](../js/text-build.js). The contents and the stage use the same eleven stops. Roman numerals inside the notes identify scenes in the libretto. All twenty Ballet 101 sections are present, including the eight rooms in the house. The text is available before JavaScript runs.
- [Compare productions](../js/versions.js). The timeline and the text edition put seventeen productions in date order and identify advance announcements. Each of the five thematic comparisons has its own address.
- [Find a reading](../data/templates/sources.html#reading-by-topic) by author, year, topic or words in the title. All seventy entries remain visible without JavaScript. The filter works locally and publisher links open outside the guide. The list includes research suggestions based on catalogues, abstracts and selected passages. It does not claim that all seventy works were read in full.

## Decisions about evidence

The [printed libretto](https://fr.wikisource.org/wiki/Giselle#ACTE_SECOND) describes the cross, the dance and the return of Bathilde. The guide now distinguishes this ending from other stagings. The notes also explain which character the printed name Albert identifies on stages that call him Albrecht.

For *Creole Giselle*, the [Columbia film catalogue](https://exhibitions.library.columbia.edu/exhibits/show/mitchell/the-exhibition/moving-image-lists) identifies the lovers. [Parry’s review of the recording](https://dancetabs.com/2020/06/dance-theatre-of-harlem-creole-giselle-streamed-archive-recording-of-1987-performance/) supplies the family history, the swordstick and the ending at the tomb. It describes Giselle sewing while her friends work in the fields. [Brandt’s account](https://pointemagazine.com/dance-theatre-of-harlem-creole-giselle/) calls her a field hand. The labour essay gives each account its own citation.

The reading prompt for [Escue’s thesis](https://digital.library.unt.edu/ark:/67531/metadc33148/m2/1/high_res_d/thesis.pdf#page=59) flags the conflict with [the BBC recording’s cast list](https://icaclassics.com/releases/les-sylphides-giselle). The guide credits the [Akram Khan Company synopsis](https://www.akramkhancompany.net/article/giselle-synopsis/) for the ending of Khan’s production. The [Wainwright and Williams entry](../data/templates/sources.html#src-wainwright-2004) specifies which passages were consulted and labels secondhand quotations.

## Engineering observations

The [scene titles and synopses](../js/scenes.js) are shared by the theatre, the walk and the text generator. Opening the theatre no longer requires the programme, production histories and essays. The build regenerates the text and the short list of citation labels together.

| First scene in the shell | Requests | Body bytes |
| --- | ---: | ---: |
| Reviewed baseline at `bd881c8` | 60 | 2,656,504 |
| Standard at `bb207d8` | 51 | 2,465,004 |
| Poster at `d46c521` | 53 | 2,528,000 |

These are local uncompressed response sizes. The probe opened `index.html?p=theatre.html%23scene-1` in a fresh Chromium context at 1280 × 720, with a returning session and reduced motion. It recorded response Content-Length through three seconds after the frame was ready. The baseline used the same assets and substituted the earlier HTML, JS and CSS. The standard version saved 191,500 bytes. The poster probe substituted the three design files from the experimental branch. Routing disabled the browser cache, so the poster stylesheet counted twice at 31,268 bytes per response. Network latency and compressed transfer size on the live site were not measured.

With normal motion on scene 8, a WebGL2 drawArrays counter in the theatre frame recorded no calls during a 1.2-second idle sample in Light mode. Full mode drew while visible, paused completely under the menu, and resumed when it closed. Both modes drew scene 9 on request. The Versions graphic also stops drawing offscreen. Draw counts measure work requested from WebGL. Battery use and frame pacing on a physical phone remain unmeasured.

## Verification

- All 17 repository checks passed. The desktop and phone Chromium run passed 127 tests, with 17 project skips. Four playback cases were excluded. After the entry and contrast changes, nine targeted checks passed, including the keyboard path, scene sharing, reading filter and the phone scroll sweep. The [commands in the earlier report](technical-review.md#verification-and-limits) still apply.
- Additional Firefox and Linux WebKit checks exercised the shell at desktop and phone widths. They covered opening a scene note, Back, Forward and reload, a filtered bibliography and navigation to Versions and back. WebKit on Linux leaves device Safari testing open.
- A separate six-chapter interaction check in WebKit and Chromium confirmed that opening a chapter leaves the other names legible. The hover effect had lowered their opacity to 38 percent.

## Content council

| Reviewer at xhigh | First reading | Recheck | Final corrections |
| --- | ---: | ---: | ---: |
| Astra 6.3 | 9/10 | 9/10 | 9/10 |
| Sol 6.2 | 8.5/10 | 8.5/10 | 9.5/10 |
| Opus 5.6 | 8/10 | 8.5/10 | 9/10 |

All three reviewers signed off on the final corrections. Rechecks focused on the disputed passages and supporting records. The last copy edit split the two accounts of labour in Louisiana and removed a repeated page reference.

## Website council

Opus 5.6 led the poster design on the separate branch `t3/6ebe9b95`. Astra 6.3 assisted with layout, accessibility and browser checks. The shared reading and navigation work is also on `t3/54fdd5c1`. The two versions differ only in the design notes, entry HTML and two stylesheets.

| Reviewer at xhigh | First reading | Recheck |
| --- | ---: | ---: |
| Astra 6.3 | 8.5/10 | 9/10 |
| Sol 6.2 | 9/10 | 9/10 |
| Opus 5.6 | 8/10 | 9/10 |

The reviewers accepted the poster. Rechecks covered wrapping chapter names, menu contrast, controls at 240 px, keyboard order, opaque navigation above open notes and the state of covered markers. Sol also found that the standard entrance pushed both choices out of view at 568 × 320. The final change moves supporting text below the controls in short landscape windows. The [entry test](../tools/qa/a11y.spec.mjs) now checks both buttons before keyboard navigation. The [scene test](../tools/qa/shell.spec.mjs) checks that Back hides the note and restores the markers in the compact layout.

### Narrow desktop panes

- Each design passed a Chromium resize sweep across fifteen routes at 480, 390, 360, 320, 280 and 240 CSS pixels wide and 820 pixels high. All 90 cases per design stayed within the outer viewport horizontally. Separate checks looked inside the page frame and at clipped chapter names. The widths simulate a split desktop window. The actual T3 pane and the monitor's scaling factor were unavailable.
- At 480 × 560 the header left a landscape frame too narrow to show text beside the print. Frames up to 620 pixels wide now stack the two even in landscape. In a short frame the summary and scene number appear when the reader opens the notes. Very short portrait screens can still require vertical scrolling at entry.
- The full poster Chromium run passed 128 cases, with 18 skips by project or configuration and four playback cases excluded. After the last short-screen changes, all 17 static checks and 12 focused browser cases passed on each branch, with two project skips per branch. The focused run covered the first visit, resizing, scene notes, the walk and the WebGL2 fallback.

### Visual judgment

The standard entry's moving points give the eye a path from the vertical title towards the introduction. With reduced motion that area becomes blank and the sound choices feel detached. The poster gives the figure a silhouette against the dark ground even in a still image. At a narrow width, the useful spaces are the gaps between the dancer, the type and the controls.

In Act II the dark area around the illuminated forest makes the print and its markers easier to see. The [stage](../js/theatre.js) already separates each print into five layers. A model would be most useful for explaining how the scenery works, for example by showing the same set from an audience seat and from the wings.
