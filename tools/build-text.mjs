// Writes the Read as text page ahead of time: js/text-build.js turns the site's own modules into HTML, and the
// result goes into text.html between the build markers, so the page reads in full without scripts.
// The modules expect a browser, so a minimal stand-in for one is set up first; nothing in it renders.
// Run: node tools/build-text.mjs   (tools/check.mjs fails when text.html is out of date)
import { read, publish } from './site.mjs';
import { template } from './page.mjs';
import { runInNewContext } from 'node:vm';
import { GRAMOPHONE_TRACKS } from '../js/sound-load.js';
import { LAYERS } from '../js/layers.js';
import { studies } from '../js/studies.js';

const noop = () => {};
const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : any), apply: () => any, construct: () => any });
Object.assign(globalThis, {
  window: globalThis,
  document: { readyState: 'loading', addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => any, documentElement: any, body: any },
  location: { hash: '', pathname: '/text.html', search: '' },
  matchMedia: () => ({ matches: false, addEventListener: noop }),
  localStorage: { getItem: () => null, setItem: noop },
  addEventListener: noop, requestAnimationFrame: noop,
});

const { buildText } = await import('../js/text-build.js');
export const START = '<!-- built by tools/build-text.mjs -->', END = '<!-- end of built text -->';

const cleanText = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

function extractSources(block) {
  const seen = new Set(), out = [];
  for (const m of block.matchAll(/<p class="b101-src">([\s\S]*?)<\/p>/g)) {
    for (const a of m[1].matchAll(/<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
      const u = a[1].replace(/&amp;/g, '&');
      const t = cleanText(a[2]).replace(/\s*↗\s*$/, '').trim();
      if (!seen.has(u)) { seen.add(u); out.push({ t, u }); }
    }
  }
  return out;
}

function extractBodyParagraphs(block) {
  const withoutSrc = block.replace(/<p class="b101-src">[\s\S]*?<\/p>/g, '');
  return [...withoutSrc.matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/g)].map((m) => m[1].trim()).filter(Boolean);
}

function parseBallet101() {
  const raw = read('ballet-101.html');
  // Keep the text edition independent of the short stage cues. Use the full
  // heading where the index shortens it, and only the original citations.
  const original = (match) => {
    const [, id, content] = match;
    const block = content.split('<div class="b101-original">')[1];
    if (!block) throw new Error('Ballet 101: missing original for ' + id);
    const heading = /<h2[^>]*>([\s\S]*?)<\/h2>/;
    const title = cleanText(block.match(heading)?.[1] || content.match(heading)?.[1] || id);
    return { id, title, block };
  };
  const steps = [];
  for (const m of raw.matchAll(/<li class="ev-step" id="([^"]+)"[^>]*>([\s\S]*?)<\/li>/g)) {
    const { id, title, block } = original(m);
    const lead = block.match(/<p class="b101-original-lead">([\s\S]*?)<\/p>/)?.[1]?.trim() || '';
    const cards = [...block.matchAll(/<div class="b101-i[^"]*">([\s\S]*?)<\/div>/g)].flatMap((c) => extractBodyParagraphs(c[1]));
    steps.push({ id, title, lead, paragraphs: cards, sources: extractSources(block) });
  }
  for (const m of raw.matchAll(/<section class="ev-coda" id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)) {
    const { id, title, block } = original(m);
    const lead = block.match(/<p class="ev-sub">([\s\S]*?)<\/p>/)?.[1]?.trim() || '';
    const entries = [...block.matchAll(/<li class="ev-r[^"]*">([\s\S]*?)<\/li>/g)].map((e) => {
      const b = e[1];
      const y = cleanText(b.match(/<p class="ev-y">([\s\S]*?)<\/p>/)?.[1] || '');
      const h = cleanText(b.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1] || '');
      const card = b.match(/<div class="b101-i[^"]*">([\s\S]*?)<\/div>/)?.[1] || '';
      return { y, h, paragraphs: extractBodyParagraphs(card) };
    });
    steps.push({ id, title, lead, entries, sources: extractSources(block) });
  }
  // The last step is the floor plan. Its room panels already group the
  // preceding steps by place, so the same links work as a text-only tour.
  const house = raw.match(/<section class="ev-house" id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/);
  if (house) {
    const { id, title, block } = original(house);
    const rooms = block.split('<div class="hz-p"').slice(1).map((part) => {
      const name = cleanText(part.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1] || '');
      const links = [...part.matchAll(/<a href="([^"]+)">([\s\S]*?)<\/a>/g)].map(([, u, label]) => ({ u, t: cleanText(label) }));
      if (!name || !links.length) throw new Error('Ballet 101: missing room name or step links');
      return { name, links };
    });
    if (!rooms.length) throw new Error('Ballet 101: missing floor plan rooms');
    steps.push({ id, title, rooms });
  }
  const contents = raw.match(/<nav class="b101-toc[^"]*"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
  const ids = [...contents.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  if (ids.length !== steps.length || ids.some((id, i) => id !== steps[i].id)) throw new Error('Ballet 101: text steps disagree with the contents');
  return steps;
}

export function render(page) {
  const a = page.indexOf(START), b = page.indexOf(END);
  if (a < 0 || b < a) throw new Error('text.html: build markers not found');
  return page.slice(0, a + START.length) + buildText({ ballet101: parseBallet101(), citations: citationLabels() }) + page.slice(b);
}

// Each study has one owner on the illustrated site. Both editions work without scripts.
export function renderStudies(page, owner) {
  const start = '<!-- studies -->', end = '<!-- end studies -->';
  const a = page.indexOf(start), b = page.indexOf(end);
  if (a < 0 || b < a) throw new Error(owner + '.html: missing study markers');
  const list = studies.filter((s) => s.owner === owner);
  const chapters = list.map(s =>
    `<a href="#${s.id}"><strong>${s.label}</strong><small>${s.question}</small></a>`).join('\n');
  const intro = owner === 'versions' ? `<header class="study-front" id="studies">
  <div>
    <h2>What changes?</h2>
    <nav class="study-index" aria-label="Studies of individual stagings">${chapters}</nav>
    <a class="evidence-link" href="sources.html#evidence">How do we know what changed? →</a>
  </div>
  <figure>
    <div class="duet"><img width="941" height="1200" loading="lazy" src="archive/clean/1841-grisi-petipa-pas-des-vendanges-nypl-5243494.webp" alt="Grisi leans sideways, supported on one foot and Petipa’s folded arm."></div>
    <figcaption>Grisi and Petipa · <a href="sources.html#src-nypl-giselles-vendanges"><i>Pas des vendanges</i>, NYPL</a>. <span class="print-state">Detail.</span>
      <button type="button" class="print-toggle" hidden>Show whole print</button>
    </figcaption>
  </figure>
</header>` : '';
  const sections = list.map(({ id, title, heading, intro, kids, next, destination }, i) => {
    // Keep testimony after the argument in reading order. Give it the left margin on wide screens.
    const [opening, voice = ''] = intro.split(/(?=<figure class="study-voice">)/);
    const links = kids.map(k => `<a href="#${k.id}">${k.title}</a>`).join('\n');
    const passages = kids.map(k => `<section class="study-page" aria-labelledby="${k.id}">
      ${k.html}
    </section>`).join('\n');
    const back = owner === 'versions' ? '<a href="#studies">↑ All studies</a>' : '<a href="versions.html#studies">Explore stagings →</a>';
    return `<article class="study" aria-labelledby="${id}">
  <header class="study-lead">
    <div>
      <h2 id="${id}">${heading}</h2>
      <div class="study-tools">
        <a href="text.html#${id}">Read as text</a>
        <details class="study-jumps">
          <summary>Find a passage</summary>
          <nav aria-label="Passages in ${title}">${links}</nav>
        </details>
      </div>
    </div>
    <div class="study-opening">${opening.trim()}</div>${voice.trim() ? '\n    ' + voice.trim() : ''}
  </header>
  <div class="study-track">
    <div class="study-pin">
      <div class="study-controls" hidden>
        <select aria-label="Passages in ${title}"></select>
        <span class="study-picker" aria-hidden="true">Passages <span>▾</span></span>
        <button type="button" aria-label="Previous section in ${title}">←</button>
        <button type="button" aria-label="Next section in ${title}">→</button>
      </div>
      <div class="study-window"><div class="study-row">${passages}</div></div>
    </div>
  </div>
  <nav class="study-next" aria-label="After ${title}"><a href="${destination}">${next} →</a>${back}${list[i + 1] ? `<a href="#${list[i + 1].id}">Next · ${list[i + 1].label} →</a>` : ''}</nav>
</article>`;
  }).join('\n');
  return page.slice(0, a + start.length) + '\n' + intro + '\n' + sections + '\n' + page.slice(b);
}

// The theatre and walk share short labels for the references they actually use.
// Keep their startup independent of the length of the bibliography.
function citationLabels() {
  const page = read('data/templates/sources.html');
  const refs = new Set(LAYERS.flatMap((layer) => layer.refs || []));
  const labels = {};
  for (const [, id, body] of page.matchAll(/<li id="(src-[^"]+)"[^>]*>([\s\S]*?)<\/li>/g)) {
    if (!refs.has(id)) continue;
    if (id in labels) throw new Error(`Duplicate citation #${id}`);
    const text = cleanText(body.replace(/<span class="src-tag[^"]*">[^<]*<\/span>/g, ''))
      .split(/ (?:Supports:|Secondary conduit |Retrieved \d)/)[0];
    labels[id] = text.length > 90 ? text.slice(0, 88).replace(/\s\S*$/, '') + '…' : text;
  }
  for (const ref of refs) if (!labels[ref]) throw new Error(`Missing citation #${ref}`);
  return labels;
}

export function renderCitations() {
  const labels = citationLabels();
  return `// Generated from sources.html by tools/build-text.mjs.\nexport const CITATIONS = ${JSON.stringify(labels, null, 2)};\n`;
}

// Read the existing transcriptions in a context without Web Audio. The visual index is small enough to display
// the Gramophone immediately, while sound.js stays unloaded in the browser until a listener opts in.
export function renderGramophone(source) {
  const script = read('js/sound.js');
  const { MOTIFS, THEMES } = runInNewContext(script + '\nSound', {}, { filename: 'js/sound.js' });
  const rows = GRAMOPHONE_TRACKS.map(({ k }) => {
    const line = MOTIFS[k].phrase || MOTIFS[k].notes;
    const marks = line.map(([pitch, duration]) => `${pitch ?? 'r'}:${duration}`).join(' ');
    return `  ${k}: [${THEMES[k].q}, '${marks}'],`;
  });
  const block = /\/\/ Generated by tools\/build-text\.mjs\n[\s\S]*?\/\/ End generated data/;
  if (!block.test(source)) throw new Error('Missing Gramophone visual data markers');
  return source.replace(block, `// Generated by tools/build-text.mjs\nconst NOTES = {\n${rows.join('\n')}\n};\n// End generated data`);
}

const { TIMELINE, studyLinks } = await import('../js/versions.js');
const { changesOf } = await import('../js/deviation.js');

function renderTimeline() {
  const NB = '\u00a0';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const nb = (s) => esc(s).replace(/(^|[\s(“])([A-Za-z’]{1,3}) /g, `$1$2${NB}`).replace(/ (\S+)$/, `${NB}$1`);
  const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
  // No note when the sources record no change: silence is never a claim that nothing changed.
  const note = (v, i, ch) => (i === 0 ? 'The original' : v.status || (ch.length ? 'Changes on record' : ''));
  return TIMELINE.map((v, i) => {
    const ch = changesOf(v.id), span = String(yearOf(v)) !== v.year ? ` · ${v.year}` : '';
    return `<li class="tl-col${v.status ? ' tl-soon' : ''}" data-i="${i}">
      <p class="tl-y">${yearOf(v)}</p>
      <div class="tl-card"><h3><a href="text.html#v-${v.id}">${esc(v.name)}</a></h3><p class="tl-p">${nb(v.place + span)}</p>
      ${v.key ? `<p class="tl-k">${nb(v.key)}</p>` : ''}
      ${studyLinks[v.id] ? `<p class="tl-study"><a href="#${studyLinks[v.id][0]}">${studyLinks[v.id][1]}</a></p>` : ''}
      ${note(v, i, ch) ? `<p class="tl-n">${nb(note(v, i, ch))}</p>` : ''}
      ${ch.length ? `<ul>${ch.map((c) => `<li><b>${esc(c.name)}.</b> ${c.restored ? '<i>Restored.</i> ' : ''}${nb(c.text)}</li>`).join('')}</ul>` : ''}</div>
    </li>`;
  }).join('');
}

export function publishText() {
  for (const owner of new Set(studies.map((s) => s.owner))) {
    const path = owner + '.html';
    const page = renderStudies(template(path), owner);
    publish(path, owner === 'versions' ? page.replace('<!-- timeline -->', renderTimeline) : page);
  }
  publish('text.html', render(template('text.html')));
  publish('js/scene-citations.js', renderCitations());
  publish('js/gramophone-score.js', renderGramophone(read('js/gramophone-score.js')));
}

if (import.meta.url === `file://${process.argv[1]}`) publishText();

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
