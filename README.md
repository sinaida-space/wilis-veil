# *Wili’s Veil*

![Wili’s Veil, created by Sinaida: a Wili in a white veil among the crosses of a moonlit cemetery](assets/og.jpg)

A site about the ballet Giselle by Sinaida Krivchenko ([sinaida.eu](https://sinaida.eu/) · [@theswansarenotwhattheyseem](https://www.instagram.com/theswansarenotwhattheyseem/)). Walk through a village and a moonlit forest, see how the ballet was first danced in Paris in 1841, and follow the versions that came after.

Wili’s Veil is an independent art project, free for anyone to explore: a curated artistic guide to Giselle drawn from published sources.

Open it here: [wilis-veil.sinaida.eu](https://wilis-veil.sinaida.eu/)

## Visits and research

Open **My guide** from the plan or a chapter. Press `/` or `Ctrl/⌘ K` to search. Choose 5, 15, 30 or 60 minutes, revisit a saved passage, copy a citation or switch to quiet reading. **First ballet?** opens a [short visit without spoilers](data/exhibitions/evening.html#before). A visitor can take the illustrated edition and their own programme to the theatre offline.

The six chapters lead to eight new exhibitions. The [gestures](data/exhibitions/gestures.html), [Wilis](data/exhibitions/wilis.html), [record sleeve](data/exhibitions/scorebook.html), [first night](data/exhibitions/premiere.html) and [family tree](data/exhibitions/lineage.html) carry the story into [ten essays and a multilingual glossary](data/exhibitions/perspectives.html), a [table of prints and disputed evidence](data/exhibitions/table.html) and [the visitor’s programme](data/exhibitions/evening.html).

## How it is made

- Plain HTML, CSS and JavaScript modules, with no frameworks.
- `node tools/build-text.mjs` generates the text edition, the studies in [Versions](js/studies.js) and [The Giselles](js/rehearsal.js), the Gramophone’s visual theme index and the short citations shared by Scenes and the Walk. [The study registry](js/studies.js) names each source module and its page. Edit those modules and regenerate. Both formats retain their reading order without scripts.
- `node tools/qa/render-tonearm.mjs` rebuilds the Gramophone’s arm texture and its layer coordinates using the existing Playwright setup. This is only needed after changing the lighting or geometry.
- `js/editions.js` assigns each feature to a chapter. Edit its HTML in [data/exhibitions](data/exhibitions/), with links relative to the published page at the site root. The build adds the common page layout. Search and the portable reader read the same source.
- Edit the hand-written parts of Sources, Versions, Giselles and the text edition in [data/templates](data/templates/). The build adds the menu, site map, studies, reading lists and scene citations.
- `data/library.json` supplies the annotated reading guide, the downloadable RIS, BibTeX and CSL JSON files, and the index. The illustrated reader embeds the three exports, images and fonts. The main site fetches the search index on demand.
- `node tools/check.mjs` checks site data, local links and reading-list metadata on every push. The external link audit is documented in [Research and navigation](review/research-and-journeys.md).
- Browser smoke tests in `tools/qa` (Playwright, for development only) go through every page and its main interactions at desktop and phone sizes.
- WebGL2 turns public-domain prints of Giselle into fields of points of light.
- All sound is synthesised live with the Web Audio API, and its scripts load only when sound is turned on. The site has no audio files.
- Concept, art direction, research, source selection and editing by Sinaida Krivchenko; the site and its code were assembled with agentic coding tools.
- The cover picture was made with Midjourney.
- The music I listened to while making the site, apart from the score of Giselle, obviously: [a playlist on Spotify](https://open.spotify.com/playlist/2B1NO6cTx0St5PVdyPOTEy).
- Typefaces include Inter, Geist Pixel and Noto Sans under the SIL Open Font License.

## Depth maps

Compare the [sixteen plates](data/templates/sources.html#depth) in three views. Start with a print or the photograph of Duclaux’s model, look at its estimated depth, then turn the points in space. Bright areas in the map come forward. For a detail, the viewer can stretch the range of greys around the figure. **Whole plate** restores the raw map. Paper edges can register as very close, and gestures can disappear into a costume. These estimates have no evidentiary value for historical staging.

[The plate catalogue](js/plates.js) pairs nine scene images and seven archival images with native-size Marigold depth v1-0 maps. [The rights register](rights-register.json) records the source institution and attribution. The historical scans stay unchanged. Model inference runs offline. The walk resamples each map to at most 896 pixels on its long edge for the neighbourhood filters. Older Depth Anything V2 Small maps provide a fallback for the scenes.

### Regenerating the seven archival maps

Only needed when a source changes. The optional [offline tool](tools/marigold.py) uses a local copy of [Marigold depth v1-0](https://huggingface.co/prs-eth/marigold-depth-v1-0) at revision `f4fc453d7d217cbe30ddcad3eb311d1ad9a11c4c`, with the FP16 safetensors, model index, tokenizer, scheduler and configs. This edition used Node 20 or 22, Python 3.13, Torch 2.8.0 CPU, Diffusers 0.35.2, Transformers 4.56.2 and Accelerate 1.10.1 with NumPy and Pillow. Neither the weights nor these packages ship with the website.

Run one plate at a time on a shared machine. Omitting `--plate` processes the whole set sequentially. The default uses two CPU threads, BF16 weights and overlapping 512-pixel tiles in the autoencoder. The diffusion step sees the entire picture at native resolution.

The script relies on the host for resource limits. On Linux with systemd user scopes, this example uses the façade’s 5 GiB ceiling, disables swap for the job and limits it to 1.8 CPU cores.

```sh
systemd-run --user --scope -p MemoryMax=5G -p MemoryHigh=4352M \
  -p MemorySwapMax=0 -p CPUQuota=180% nice -n 15 \
  python3 tools/marigold.py --weights /path/to/weights --output /path/to/scratch --plate opera
```

The other six maps predate tiling. For those prints, `--legacy-fp32 --plate vendanges` (or another named print) selects the original high-memory path. Both modes use ten denoising steps and seed 1841. The output maps the 0.5 and 99.5 percentiles of inverted depth to black and white and stores eight-bit levels as lossless WebP. Compare the output with its exact source, including the margins. Review the full image and any detail view in the browser and update the register’s source and map SHA-256 values when accepting a replacement.

## Rebuilding the edition

Run `node tools/build.mjs` before serving a fresh checkout with a static server. The build uses Node.js 22 and has no package dependencies. Wrangler runs it automatically for development and deployment. The browser test command also builds before running.

The build creates the eight exhibition pages at the site root, the standalone illustrated reader and three citation exports in `downloads/`, and the search index in `js/search-index.json`. Git ignores these outputs. Include them when copying the static site. Stage new page sources before building the menus and redirects. For a new exhibition, register the source in `js/editions.js` and add its root output to `.gitignore`. The GitHub Pages redirects stay in Git.

To rebuild and check the site, including the offline source audit with Python 3, run

```sh
node tools/build.mjs
node tools/check.mjs
python3 tools/audit-links.py
```

Use `node tools/build.mjs --check` to compare generated files without writing. For external reference changes see [checking links](review/checking-links.md). For new scripts or languages check the font coverage described in [font notices](fonts/NOTICES.txt).

Playwright in `tools/qa` exercises the exhibitions, page transitions, motion preferences, keyboard visits, privacy opt-out and print reader. The Linux screenshot baselines cover a 240 px pane, a short laptop view and a wide desktop. Inspect a visual difference before updating a baseline.

## Sources

The [reading guide by topic](data/templates/sources.html#reading-by-topic) collects further scholarship alongside the references used in the guide.

The [December 2026 review](review/technical-review.md) maps the new readings to possible extensions and documents the navigation and rendering checks.

The site lists its sources: the 1841 libretto and score, scholarship on the ballet and its history, the pages of companies, theatres and archives, reviews, books on stage lighting, recordings, and public-domain prints and photographs from the New York Public Library, the Library of Congress, the Metropolitan Museum of Art, the Musée Carnavalet and the Internet Archive. Each one is listed on the [Sources](data/templates/sources.html) page.

## Licences

- Code: Apache License 2.0, see [LICENSE](LICENSE).
- Texts and concept: © 2026 Sinaida Krivchenko, all rights reserved.
- The [credits](data/templates/sources.html#licences) and [rights review](review/rights.md) explain the sources of images, quotations and fonts and the limits of reuse.
