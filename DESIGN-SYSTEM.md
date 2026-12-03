# Wili’s Veil design system

Wili’s Veil follows Armin Hofmann’s poster for Giselle (Basel, 1959): a black ground, a light grotesque set large, the title as the main event, small details beside it and one soft image glowing to the right. The pages that hold text follow the Swiss magazine page of the same school: paper and ink on a 12-column grid with thin rules.

The poster is an icon of graphic design then and now: its title is set in Akzidenz-Grotesk, and Poster House calls it perhaps Hofmann’s most enduring poster. MoMA holds a copy ([moma.org/collection/works/6775](https://www.moma.org/collection/works/6775)); sources are listed under Design on the sources page (`sources.html`).

Every value below lives in `css/tokens.css`. `css/main.css` imports that file and uses only its variables. A new colour, size or font starts as a token there, with a line in this document.

## Two grounds

| Ground | Use | Tokens |
|---|---|---|
| Night | the walk, the theatre, the rooms of the theatre in points | `--ink` #000, `--paper` #cfccc5, `--silver` #a29f99, `--grey` #7d7a75 |
| Magazine page | the gate, the plan, Versions, Sources, Privacy | `--pp` #f2f0ec paper, `--pi` #0b0b0b ink, `--pg` #57554f grey |

Light stays light on the night ground: prints are set in negative, their lines in cream on black, so the engravings read like the blurred dancer of the poster.

## Type

- One family: Inter (variable, self-hosted in `fonts/`, SIL Open Font License), switched via the `--font` token.
- The title runs up the left edge, rotated, weight 900, letter-spacing −0.05em, line-height 0.8. Its size `--T` fills the height that is free; pages with a long title fit `--T` to the text.
- Details beside the title: 20/28 px, weight 500 (`.lede`).
- Furniture (header, footer, credits): `--small` 13/18 px, weight 500, set in the `--silver` tone.
- Large figures in tables and scores (years, acts): weight 800, letter-spacing −0.055em, line-height 0.85.
- Sentence case everywhere. Curly quotes, non-breaking spaces after short words, no widows (the project’s typography rules).

## Grid and spacing

- Baseline unit `--bl` 8 px; every vertical gap is a multiple of it.
- Night pages: `--gutter` clamp(16 px, 2.2 vw, 36 px) round the edges; the title column is `--col` wide (0.8 × `--T`), and `--cols` columns of it stand on the left (2 on desktop, one per word).
- Magazine pages: `--grid-cols` 12 columns, `--grid-gap` 24 px, page margin `--g` 40 px. Text blocks start and end on column lines; rules are 1 px at 55% paper.

## Gaslight tints

One muted tint per place, used only as a thin rule or a 3 px edge, never behind text:

| Place | Token | Colour |
|---|---|---|
| Act I | `--tint-act1` | #c9a46c warm amber |
| Act II | `--tint-act2` | #8fa5c2 moon blue |
| Foyer | `--tint-foyer` | #c3a0a4 rose |
| Archive | `--tint-archive` | #a68e70 sepia |
| Auditorium | `--tint-auditorium` | #b5736a red velvet |
| Rue Le Peletier | `--tint-rue` | #93a98b gas green |
| Backstage | `--tint-backstage` | #a39dbb lavender |
| Orchestra pit | `--tint-pit` | #a99a58 brass |

## Images

- Only public-domain or CC0 images, credited with the holding institution on the sources page (`sources.html`).
- On the night ground images are made of points of light from the image itself, with its depth map; never a flat photo on black.
- No generated images.

## Motion

- Motion follows the stage: sets slide into the wings and fly up, light changes slowly, dust drifts.
- While a set moves it leaves a short blur, like the dancer on the poster.
- `prefers-reduced-motion` stops wind, drift and blur; scene changes become cuts.
- One curve for sets, sheets and fades: `--ease-stage` cubic-bezier(0.2, 0.7, 0.2, 1). Loops (stars, breathing) keep ease-in-out.
- 60 fps on a 2022 laptop is the target; weaker devices step down resolution first, then the number of points.

## Pages and chrome

- `index.html` is the contents: the 1841 theatre plan, six rooms as six chapters. `walk.html` is the walk; its rooms open from links (`walk.html#pit`, `#act2`, `#yours`).
- Every page carries the same top bar: the lily (it opens the Pairs game) and the wordmark home on the left; Search and Menu on the right as two quiet pills. The stage pages (the walk, Scenes) keep their scene controls in the same bar. The Menu sheet is the same everywhere: chapters, the walk, readings, then the reading links. Behaviour lives inside `js/wings.js` and `js/site-search.js`, styles inside `css/chrome.css` rules.
- Search by meaning is on every page: the Search pill or the `/` key.
- Poster pages (contents, Ballet 101, Versions, the gramophone, the struck set) set the title up the left edge, one column per line (`.v-title`). Long reading pages (From the other side, Sources, Read as text, Privacy) set it across the top in the printed dot texture (`.print`). Phones set every title across the top.
- Lists carry no numbers such as 01, 02, 03. The current item carries a small square.
- Every reading page ends on the same three-column footer: about, pages, contact, then the legal line.

## Components

| Component | Class | Ground |
|---|---|---|
| Shell: wordmark home, sound, menu | `.shell`, `.shell-mark`, `.shell-r` | night |
| Vertical title | `.title` | night |
| Details beside the title | `.details`, `.lede` | night |
| Header and footer furniture | `.bar`, `.bar-top`, `.bar-bottom` | night |
| Entry page | `.gate` | magazine |
| Theatre plan and rooms | `.pel-*` | magazine |
| Light score | `.lt-*` | night |
| Versions and prisms | `.vs-*`, `.pr-*` | magazine |
