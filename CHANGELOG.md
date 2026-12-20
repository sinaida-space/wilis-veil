# Changelog

All notable changes to *Wili’s Veil* are documented here. Release versions follow `YY.MM.DD.NN` (see `version.json`).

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
