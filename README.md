# *Wili’s Veil*

![Wili’s Veil, created by Sinaida: a Wili in a white veil among the crosses of a moonlit cemetery](assets/og.jpg)

A site about the ballet Giselle by Sinaida Krivchenko ([sinaida.eu](https://sinaida.eu/) · [@theswansarenotwhattheyseem](https://www.instagram.com/theswansarenotwhattheyseem/)). Walk through a village and a moonlit forest, see how the ballet was first danced in Paris in 1841, and follow the versions that came after.

Wili’s Veil is an independent art project, free for anyone to explore: a curated artistic guide to Giselle drawn from published sources.

Open it here: [wilis-veil.sinaida.eu](https://wilis-veil.sinaida.eu/)

## How it is made

- Plain HTML, CSS and JavaScript modules, with no frameworks.
- `node tools/build-search.mjs` and `node tools/build-text.mjs` write the search index and the Read as text page ahead of time, so the text reads without scripts.
- `node tools/check.mjs` checks the data and the links on every push.
- Browser smoke tests in `tools/qa` (Playwright, for development only) go through every page and its main interactions at desktop and phone sizes.
- WebGL2 turns public-domain prints of Giselle into fields of points of light.
- All sound is synthesised live with the Web Audio API, and its scripts load only when sound is turned on. The site has no audio files.
- Concept, art direction, research, source selection and editing by Sinaida Krivchenko; the site and its code were assembled with agentic coding tools.
- The cover picture was made with Midjourney.
- The music I listened to while making the site, apart from the score of Giselle, obviously: [a playlist on Spotify](https://open.spotify.com/playlist/2B1NO6cTx0St5PVdyPOTEy).
- Typefaces: Inter and Geist Pixel, both under the SIL Open Font License.

## Depth maps

Every point of a print gets its place in space from a depth map. The maps were estimated once, before publishing, so the browser never has to run a model.

The first maps came from Depth Anything V2 Small. It returns maps of 512 px, while the prints are 1600–2000 px wide, so the edges of figures and trees came out ragged. Depth Anything V2 Large is sharper, but it is licensed CC BY-NC 4.0. The full-size maps were made with Marigold depth v1-0 instead, under the Apache License 2.0; the newer Marigold v1-1 uses a different licence, OpenRAIL++. Where a print has no full-size map yet, the small Depth Anything map stands in.

## Sources

The site lists its sources: the 1841 libretto and score, scholarship on the ballet and its history, the pages of companies, theatres and archives, reviews, books on stage lighting, recordings, and public-domain prints and photographs from the New York Public Library, the Library of Congress, the Metropolitan Museum of Art, the Musée Carnavalet and the Internet Archive. Each one is listed on the [Sources](sources.html) page.

## Licences

- Code: Apache License 2.0, see [LICENSE](LICENSE).
- Texts and concept: © 2026 Sinaida Krivchenko, all rights reserved.
- Images and quoted material belong to their holders. Each one is listed with its licence on the [Sources](sources.html) page.
