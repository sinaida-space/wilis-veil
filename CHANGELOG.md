# Changelog

All notable changes to *Wili’s Veil* are documented here. Release versions follow `YY.MM.DD.NN` (see `version.json`).

## 26.12.31.01 — 2026-12-31

- Removed *Your evening with Giselle* with its printable cards, the five-minute visit and the spoiler-free mode of My guide.
- **First ballet?** on the home page now opens Ballet 101.
- Corrected the layout of the links under the contents of Orchestra pit and Auditorium.
- Kept the theatre drawing clear of the text in Ballet 101, Orchestra pit, Auditorium, The Giselles and From the other side. Added space in the acts, Versions and the gramophone.

## 26.12.26.02 — 2026-12-26

- Replaced the programme in *Your evening with Giselle* with twelve cards to print and fill in by hand, one for each moment of an evening at the ballet.
- Changed the cream text and paper to a pale moonlight blue and redrew the opening sound screen. Widened the margins on phones.
- Added a black-on-white print layout for the chapters and a short address for every page.
- Updated the texts and source notes in the Backstage timeline and improved keyboard access in the theatre walk.

## 26.12.24.02 — 2026-12-24

- Replaced numbered study panels with optional passage lists and kept the current passage in view when a pane changes width. Added Bangladeshi labour reporting, Asian criticism and nine catalogue entries. Corrected the account of Khan’s comments on Rana Plaza and restored Dina M. Siddiqi’s objection to a widely cited workforce estimate.
- Restored full-size Marigold maps to the entrance, Walk, Versions and the struck set. Added seven archival maps with matching sources and provenance, including Duclaux’s model of the Salle Le Peletier for the 1841 Premiere.
- Added a comparison of sixteen originals, maps and point projections to Sources. Illustrated covers lead directly to their plates.
- Improved the Wilis’ stage lighting, silhouettes and choreography controls. Resized the theatre plan and reading guide for narrow and short windows.
- Added direct access to exhibitions and tests for depth, source alignment and graphics fallbacks.

## 26.12.24.01 — 2026-12-24

- Added eight exhibitions to the six existing chapters, including a production family tree, first-night stage machinery, a silent conductor’s desk and a programme to print or keep offline.
- Added ten critical essays, an eleven-language glossary, translated excerpts, profiles of scholars and a public register of corrections and disputed readings.
- Built the reading guide and three citation formats from 122 records. Added a self-contained, illustrated print edition.
- Added guided visits, spoiler protection, local search, a quiet reading view, passage citations and saved places that respect the privacy controls.
- Reused the floor plan’s projected geometry for the curtain, adapted graphics to sustained frame loss and extended the browser, visual and citation checks.

## 26.12.20.05 — 2026-12-20

### Text Edition, Editorial Precision & Privacy Notice
- Included all 19 content steps of **Ballet 101** in `text.html` via `tools/build-text.mjs` and `js/text-build.js`, updated the text-edition scope note to list standalone interactive companions, and added a required-sections coverage check in `tools/check.mjs`.
- Reworked Claim 3 (`The Wilis are Slavic`) and tightened Claim 2 in `js/lifar.js` so every "Against" entry directly limits or challenges its claim, separating folklore origin from literary transmission.
- Corrected the Académie Royale de Danse chronology in `ballet-101.html` (1661 founding with thirteen dancing masters, separate 1669 Académie Royale de Musique, and Pierre Beauchamp’s directorship from 1680) with an Encyclopædia Britannica citation.
- Added an explicit `(libretto & 1860s notation)` provenance tag to the `Coralli and Perrot, 1841` placement in `js/through-veil-data.js` and `js/through-veil.js`, and clarified uncertain NYPL issue dates (`issued c. … (date uncertain)`) across `js/archive.js`, `js/more.js`, and `sources.html`.
- Rewrote `privacy.html` with a good-faith scope statement separating first-party code, Cloudflare infrastructure, user-initiated YouTube embeds, browser behaviour, and direct email/GitHub enquiries; aligned cookie wording across `js/gate.js`, `walk.html`, and page footers, and added an inline local-storage notice to the opening walk question in `js/dialogue.js`.
- Expanded `tools/qa/a11y.spec.mjs` with first-visit entry gate and mobile (`phone`) axe checks plus `through-the-veil.html`, and folded top-of-page scroll verification into the per-page smoke tests in `tools/qa/smoke.spec.mjs`.

## 26.12.20.04 — 2026-12-20

### Attribution, Epistemic Framing & Bibliography
- Added inline source attribution and clearer distinction between primary 1841 documents, late accounts (such as Serge Lifar’s 1942 book), scholarly readings, and contemporary interpretations across `another.html`, `ballet-101.html`, `giselles.html`, and the data modules (`js/sections.js`, `js/layers.js`, `js/lifar.js`, `js/pit.js`, `js/versions.js`, `js/through-veil-data.js`, `js/spine.js`, `js/deviation.js`).
- Marked secondary citation chains and partial/abstract-only consultations inline where claims rely on summaries, reviews, abstracts, or publisher descriptions.
- Upgraded `sources.html`: added individual source-tier tags, `Supports:` summaries, and secondary-citation notes across `#another`, `#hypotheses`, Lifar, Franko, and Further reading, plus verified page ranges (`Fisher, 2007`, `Takahashi, 2012`, `Coffman, 2024`, `Heine, 1855`, `Demerson, 2022`).
- Rebuilt `text.html` to reflect all updated copy.

## 26.12.20.03 — 2026-12-20

### Privacy, Runtime Hardening & Audit Fixes
- Excluded `wilis-veil.sinaida.eu` from Cloudflare Web Analytics / RUM automatic script injection at the edge, eliminating CSP console violations while keeping `script-src 'self'`.
- Documented Cloudflare-managed infrastructure HTTP headers (`Report-To`/`NEL` and `Speculation-Rules`) in the **Hosting and server logs** section of `privacy.html`.
- Added defensive `null` guards after `getContext('2d')` across `js/dither.js`, `js/nav-veil.js`, `js/nav-word.js`, `js/giselle-figure.js`, `js/nav-g.js`, and `js/nav-plan.js` to prevent transient `fillStyle` errors during rapid navigation.
- Neutralised the one-line Giselle death summary in `js/eggs.js` so it matches the version-dependent framing across the rest of the site.

## 26.12.20.02 — 2026-12-20

### Rights Clearance & Legal Register
- Upgraded `rights-register.json` to schema `1.1`: verified biographical death dates (BnF, British Museum, museum authority records) for all 12 nineteenth- and early twentieth-century printmakers/photographers previously listed under US-only archive assumptions, eliminating all `archive-assumed-pd-us` ambiguities (`66` `confirmed-pd-eu-us`, `14` `confirmed-cc0`, `4` `original-author`, `3` `original-ai-generated`).
- Added explicit `euLegalBasis` (EU Directive 2006/116/EC Art. 1(1), 1(3), 7(1); EU DSM Directive 2019/790 Art. 14) and `usLegalBasis` (17 U.S.C. §§ 302–304; CC0 1.0) fields to every entry in `rights-register.json`, enforced by `tools/check.mjs`.
- Rewrote the **Licences & rights clearance** section on `sources.html` with clear legal basis for public-domain 2D scans, derived depth maps, isolated AI-generated assets, brief third-party quotations, and a direct takedown/correction contact.

## 26.12.20.01 — 2026-12-20

### Infrastructure & SEO
- Retired the duplicate GitHub Pages deployment (`sinaida-space.github.io/wilis-veil/`); `https://wilis-veil.sinaida.eu/` is now the sole production host.
- Simplified `robots.txt` so it no longer duplicates Cloudflare Managed Content’s `User-agent: *` and `Content-Signal` directives.
- Automated `sitemap.xml` `lastmod` generation in `tools/stamp-version.mjs` from `version.json`.

### Accessibility & Progressive Enhancement
- Added `<main>`, an accessible `<h1>` (removed `aria-hidden="true"`), a visible **Read the text version** link, a `<noscript>` fallback, and a dynamic `title` attribute on `iframe.nv-page` on `index.html`.
- Added a visible **Skip the experience: read the text version** link directly on the entry gate.
- Fixed WCAG 2.1 AA colour-contrast issues on footer sitemap headings (`.wv-map-h`) and dark-page quote footers (`.doc .st-q footer`), fixed `label-content-name-mismatch` on `#gr-prev` (`gramophone.html`), and fixed 320px horizontal overflow on `privacy.html`.
- Added automated Playwright + axe-core accessibility, keyboard, `reduced-motion`, `forced-colors`, and `noscript` checks (`tools/qa/a11y.spec.mjs`).

### Privacy & Local Storage
- Documented the local hardware/WebGL2 graphics probe (`js/syscheck.js`) and `wv_tier` session key on `privacy.html`.
- Separated session-scoped technical state, explicitly requested interface settings, and optional personalisation/progress keys, noting indefinite retention and shared-computer considerations.
- Added interactive **Do not remember my answers and progress** (`wv-no-remember`) and **Clear all local data** controls on `privacy.html`, honoured by all optional-storage modules.

### Bibliography, Rights & QA Hygiene
- Framed the project explicitly as a **curated artistic guide**, added source-tier badges (`Primary`, `Scholarly`, `Institutional`, `Review`, `Interpretation`, `Partial / Abstract`), fixed missing `rel="noopener"`, and added the 5 missing official trailers to `sources.html`.
- Expanded cultural context and attributed framing for the Alicia Alonso (Cuba), Akram Khan, and Dada Masilo (South Africa) entries in `js/versions.js`.
- Added a machine-readable rights and provenance register (`rights-register.json`) covering all 87 tracked image assets and depth maps, validated in `tools/check.mjs`.
- Removed the hardcoded macOS `git` binary path in `tools/qa/smoke.spec.mjs` and added `SECURITY.md`.

## 26.12.19.03 — 2026-12-19
- Stamped release version dynamically from `version.json` across all pages.

## 26.12.19.02 — 2026-12-19
- Fixed white gate flash on initial load and added GitHub issues link to contact.

## 26.12.19.01 — 2026-12-19
- Scenes: Gaussian-lagged breathing, cloudy particle edges, 32s+ music with 3D HRTF audio.
