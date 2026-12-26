// Read as text, the builder: the whole experience as one semantic page, as an HTML string. It touches no DOM, so
// tools/build-text.mjs writes its result into text.html ahead of time and the page reads without scripts; js/text.js
// falls back to it at runtime only when the page holds no prebuilt text.
// Nothing is written out here. Every string is read at runtime from the same modules the walk uses
// (versions.js, lifar.js, sections.js, programme.js, archive.js, dialogue.js), so the text cannot drift
// from the site.
import { TIMELINE, UI as VUI } from './versions.js';
import { CONTEXTS, linkCites } from './contexts.js';
import { CONTEXT, CLAIMS, BY, UI as LUI } from './lifar.js';
import { SECTIONS } from './sections.js';
import { TITLES, LINES } from './scenes.js';
import { ARCHIVE } from './archive.js';
import { THEATRES, GROUPS } from './atlas.js';
import { SCENE_MORE, GISELLES, BEHIND, PRIMARY, srcList, UI as MUI } from './more.js';
import { FIRST, LAST, ASK, DIRECT, UI as DUI, nb } from './dialogue.js';
import { LAYERS } from './layers.js';
import { LIGHT } from './light.js';
import { studies } from './studies.js';

const NB = ' ';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const t = (s) => esc(nb(String(s)));
const paras = (s) => String(s).split(/\n\s*\n/).map((p) => `<p>${t(p)}</p>`).join('');
const links = (list) => (list && list.length ? `<ul class="src">${list.map((x) => `<li><a href="${esc(x.u)}" rel="noopener">${t(x.t)}${NB}↗</a></li>`).join('')}</ul>` : '');

let toc = [];   // [{id, title, kids: [{id, title}]}]
let html = '';
function section(id, title, kids, body) {
  toc.push({ id, title, kids });
  html += `<section aria-labelledby="${id}"><h2 class="sec" id="${id}" tabindex="-1">${t(title)}</h2>${body}</section>`;
}

// ---------- The walk: Act I and Act II, station by station ----------
// Short labels let readers distinguish adjacent references without leaving the
// paragraph. Use the date of the edition in the bibliography, not the ID.
function reference(label) {
  const authors = label.split(' (')[0].replace(/\.$/, '');
  const year = label.match(/\((\d{4})/)?.[1];
  const first = authors.split(',')[0];
  const other = authors.match(/, & ([^,]+),/);
  const by = other ? `${first} & ${other[1]}` : authors.split(',').length > 2 ? `${first} et al.` : first;
  return year ? `${by}, ${year}` : by;
}
function walk(citations) {
  const acts = [['act1', 'Act I', 'The village', 'a', 0, 7], ['act2', 'Act II', 'The forest', 'b', 7, 4]];
  const intro = `<p>Follow the story through seven stops in the village and <a href="#act2">four in the forest</a>. Some stops cover several scenes. Roman numerals in the notes refer to scenes in the printed libretto. To find a particular detail, use the <a href="#layers-h">index of notes</a>.</p>`;
  acts.forEach(([id, act, place, pre, from, n], k) => {
    let body = k === 0 ? intro : '';
    const kids = [];
    for (let i = 0; i < n; i++) {
      const idx = from + i, sid = `${id}-s${i + 1}`;
      const plates = ARCHIVE[`${pre}${i + 1}`] || [];
      kids.push({ id: sid, title: `${idx + 1}. ${TITLES[idx]}` });
      body += `<h3 id="${sid}">${t(`${act}, stop ${idx + 1}`)} · ${t(TITLES[idx])}</h3><p>${t(LINES[idx])}</p>`;
      const next = i + 1 < n ? `${id}-s${i + 2}` : k === 0 ? 'act2' : 'choices';
      const label = i + 1 < n ? 'Next scene' : k === 0 ? 'Act II' : 'Questions';
      body += `<p class="txt-jumps"><a href="theatre.html#scene-${idx + 1}" aria-label="View on stage, ${t(TITLES[idx])}">View on stage</a><a href="#${next}">${t(label)} →</a></p>`;
      body += plates.map((p) => `<figure><img src="${esc(p.src)}" width="${p.w}" height="${p.h}" loading="lazy" alt=""><figcaption>${t(p.caption)}</figcaption></figure>`).join('');
      if (SCENE_MORE[idx]) body += `<h4>${t(MUI.more)}</h4>${SCENE_MORE[idx].p.map((x) => `<p>${t(x)}</p>`).join('')}${links(srcList(SCENE_MORE[idx].s))}`;
      const notes = LAYERS.filter((L) => L.scenes.includes(idx));
      if (notes.length) body += `<h4>Notes in&nbsp;this scene</h4>` + notes.map((L) => {
        // Preserve old links to the appendix on the first occurrence of each note.
        const anchor = idx === Math.min(...L.scenes) ? ` id="layer-${esc(L.id)}"` : ` id="scene-${idx + 1}-layer-${esc(L.id)}"`;
        const refs = (L.refs || []).map((r) => ` <a class="txt-ref" href="sources.html#${esc(r)}">[${esc(reference(citations[r]))}]</a>`).join('');
        return `<p${anchor}><strong>${t(L.title)}${/[.?!…][”’]?$/.test(L.title) ? '' : '.'}</strong> ${t(L.body)}${refs}</p>`;
      }).join('');
      const a = ASK[idx];
      if (a) body += `<h4>${t(DUI.kicker)}</h4><p>${t(a.q)}</p><ul>${a.options.map((o) => `<li>${t(o[1])}</li>`).join('')}</ul>`;
    }
    section(id, `${act}: ${place}`, kids, body);
  });
}

// ---------- The questions that frame the walk ----------
function choices() {
  const opts = (q) => `<p>${t(q.q)}</p><ul>${q.options.map((o) => `<li>${t(o[1])}</li>`).join('')}</ul>`;
  const kids = [{ id: 'q-frame', title: `${FIRST.kicker} and ${LAST.kicker.toLowerCase()}` }, { id: 'q-ask', title: 'At the stations' }, { id: 'q-direct', title: 'Where the story forks' }];
  let body = `<h3 id="q-frame">${t(FIRST.kicker)} and ${t(LAST.kicker.toLowerCase())}</h3><h4>${t(FIRST.kicker)}</h4>${opts(FIRST)}<h4>${t(LAST.kicker)}</h4>${opts(LAST)}`;
  body += `<h3 id="q-ask">${t('At the stations')}</h3>` + Object.entries(ASK).map(([i, a]) => `<h4>${t(TITLES[i])}</h4>${opts(a)}`).join('');
  body += `<h3 id="q-direct">${t('Where the story forks')}</h3>`;
  for (const d of Object.values(DIRECT)) {   // branches: one prompt each, then the productions that took each path
    body += `<h4>${t(d.label)}</h4><p>${t(d.q)}</p><dl>${d.options.map((o) => `<dt>${t(o[1])}</dt><dd>${t(o[2])} <span class="quiet">${t(o[3])}</span></dd>`).join('')}</dl>`;
  }
  section('choices', 'Questions on the walk', kids, `<p>What would you have done in Giselle’s place? Take these questions to the ballet with you. Compare your answers afterwards with a friend’s, or with the choices made in <a href="#versions">different productions</a>.</p>${body}`);
}

// ---------- The theatre: the Salle Le Peletier rooms ----------
function theatre() {
  const kids = SECTIONS.map((r) => ({ id: `room-${r.id}`, title: r.title }));
  const body = SECTIONS.map((r) => `<h3 id="room-${r.id}">${t(r.title)}</h3>` + r.spreads.map((sp) =>
    `<h4>${t(sp.h)}</h4>${paras(sp.body)}${sp.sources && sp.sources.length ? `<ul class="src">${sp.sources.map((x) => `<li><a href="${esc(x.u)}" rel="noopener">${t(x.t)}${NB}↗</a></li>`).join('')}</ul>` : ''}`).join('')).join('');
  section('theatre', 'The theatre: Le Peletier', kids, body);
}

// ---------- The productions ----------
function versions() {
  const kids = TIMELINE.map((v) => ({ id: `v-${v.id}`, title: `${v.name}, ${v.year}` }));
  const keys = ['maker', 'why', 'symbols', 'design'];
  const body = TIMELINE.map((v) => {
    let h = `<h3 id="v-${v.id}">${t(v.name)} · ${t(v.place)}, ${t(v.year)}</h3>${v.status ? '<p>' + t(v.status) + '</p>' : ''}`;
    keys.forEach((k, i) => { if (v[k]) h += `<h4>${t(VUI.heads[i])}</h4>${paras(v[k])}`; });
    if (v.trailer && v.trailer.id) h += `<h4>${t(VUI.official)}</h4><p>${t(v.trailer.note || '')} <a href="https://www.youtube.com/watch?v=${esc(v.trailer.id)}" rel="noopener">${t(VUI.official)}, ${t(v.trailer.channel || 'YouTube')}${NB}↗</a></p>`;
    const c = CONTEXTS[v.id];
    if (c) h += `<h4>${t(VUI.ctx)}</h4>` + c.parts.map((q) => `<h5>${t(q.h)}</h5>${q.p.map((x) => linkCites(paras(x), c.sources)).join('')}`).join('');
    h += `<h4>${t(VUI.heads[4])}</h4>${links(c ? [...v.sources, ...c.sources].filter((w, k, a) => a.findIndex((x) => x.u === w.u) === k) : v.sources)}`;
    return h;
  }).join('');
  section('versions', 'Versions', kids, `<p>Follow the changes from production to production, or choose a staging on the <a href="versions.html">interactive timeline</a>.</p>${body}`);
}

// ---------- Lifar's claims ----------
function lifar() {
  const kids = [{ id: 'l-context', title: CONTEXT.title }, ...CLAIMS.map((c, i) => ({ id: `claim-${c.id}`, title: `${LUI.claim} ${i + 1}: ${c.short}` }))];
  let body = `<h3 id="l-context">${t(CONTEXT.title)}</h3><p class="kicker">${t(CONTEXT.kicker)} · ${t(BY)}</p><p class="lede-t">${t(CONTEXT.lede)}</p>`;
  body += `<dl>${CONTEXT.facts.map(([k, v]) => `<dt>${t(k)}</dt><dd>${t(v)}</dd>`).join('')}</dl>${links(CONTEXT.sources)}`;
  body += CLAIMS.map((c, i) => `<h3 id="claim-${c.id}">${t(LUI.claim)} ${i + 1} ${t(LUI.of)} ${CLAIMS.length}: ${t(c.short)}</h3><blockquote><p>${t(c.claim)}</p></blockquote>`
    + `<h4>${t(LUI.for)}</h4>${paras(c.for)}<h4>${t(LUI.against)}</h4>${paras(c.against)}<h4>${t(LUI.sources)}</h4>${links(c.sources)}`).join('');
  section('lifar', `${CONTEXT.kicker}`, kids, body);
}


// ---------- The theatre atlas: theatres in four groups ----------
// ---------- The light of Giselle, the score in Backstage ----------
function lightScore() {
  const actName = (a) => (['Both acts', 'Act I', 'Act II'][a] || 'Both acts');
  const body = LIGHT.rows.map((r) => `<h3>${t(r.year)} · ${t(r.name)}</h3><p>${t(r.who)}</p>`
    + r.lines.map((l) => `<p><strong>${t(actName(l.act))}.</strong> ${t(l.t)}</p>`).join('')
    + links([...r.lines.flatMap((l) => l.s || []), ...(r.s || [])].filter((x, i, a) => a.indexOf(x) === i))
    + (r.watch ? `<p><a href="${esc(r.watch.u)}" rel="noopener">${t(r.watch.t)}${NB}↗</a></p>` : '')).join('');
  section('light', LIGHT.title, [], `<p>${t(LIGHT.lede)}</p>${body}`);
}
function atlas() {
  const kids = GROUPS.map((g) => ({ id: `atlas-${g.id}`, title: g.name }));
  const body = GROUPS.map((g) => `<h3 id="atlas-${g.id}">${t(g.name)}</h3><p>${t(g.blurb)}</p>` + THEATRES.filter((x) => x.g === g.id).map((x) =>
    `<h4>${t(x.name)}, ${t(x.year)}</h4><p>${t(x.why)}</p>` + (x.spots || []).map((s) => `<p><strong>${t(s.t)}.</strong> ${t(s.d)}</p>`).join('')
    + (x.credit ? `<p class="credit">${t(x.credit)}${x.link ? ` <a href="${esc(x.link)}" rel="noopener">Picture${NB}↗</a>` : ''}</p>` : '')).join('')).join('');
  const N = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen'][THEATRES.length] || String(THEATRES.length);
  section('atlas', `The theatre atlas: ${N} theatres`, kids, `<p>Where Giselle was made, revived and taken, and a new hall where it is danced today.</p>${body}`);
}

// ---------- Sequences: the Giselles and the Essays ----------
// A block's quotation, q: { lang, text, tr, cite }, as on the Essays dialog.
const qlines = (s) => String(s).split('\n').map(t).join('<br>');
const quote = (q) => q ? `<blockquote class="st-q"><p${q.lang ? ` lang="${esc(q.lang)}"` : ''}>${qlines(q.text)}</p>${q.tr ? `<p>${qlines(q.tr)}</p>` : ''}${q.cite ? `<footer>${t(q.cite)}</footer>` : ''}</blockquote>` : '';
function sequence(id, title, lead, list) {
  const kids = list.map((d) => ({ id: `${id}-${d.id}`, title: `${d.name} (${d.sub})` }));
  const body = list.map((d) => `<h3 id="${id}-${d.id}">${t(d.name)} · ${t(d.kicker)}</h3>${d.lede ? `<p><strong>${t(d.lede)}</strong></p>` : ''}${d.p.map((x) => (typeof x === 'string' ? `<p>${t(x)}</p>` : `<p><strong>${t(x.k)}</strong> ${t(x.d || '')}</p>${quote(x.q)}`)).join('')}`
    + (d.img ? `<figure><img src="archive/${esc(d.img.f)}" width="${d.img.w}" height="${d.img.h}" alt="${esc(d.img.alt)}" loading="lazy"><figcaption>${t(d.img.cap)}</figcaption></figure>` : '') + links(srcList(d.s))).join('');
  section(id, title, kids, `<p>${t(lead)}</p>${body}`);
}
function ballet101(steps) {
  if (!steps || !steps.length) {
    section('ballet-101', 'Ballet 101', [], `<p>The twenty-step primer on how a classical ballet is put together is available on <a href="ballet-101.html">Ballet&nbsp;101</a>.</p>`);
    return;
  }
  const kids = steps.map((s) => ({ id: s.id, title: s.title }));
  const body = `<p>Twenty steps through an evening at the ballet, with <i>Giselle</i> as your guide. Read on, or start with <a href="#b101-house">a room in the theatre</a>.</p>`
    + steps.map((s) => {
      let h = `<h3 id="${esc(s.id)}">${t(s.title)}</h3>`;
      if (s.lead) h += `<p class="lede-t">${s.lead}</p>`;
      if (s.paragraphs && s.paragraphs.length) h += s.paragraphs.map((p) => `<p>${p}</p>`).join('');
      if (s.entries && s.entries.length) {
        h += s.entries.map((e) => `<h4>${e.y ? `${t(e.y)} · ` : ''}${t(e.h)}</h4>${e.paragraphs.map((p) => `<p>${p}</p>`).join('')}`).join('');
      }
      if (s.rooms) {
        h += `<p>Choose a room to revisit the steps that belong there, or explore the <a href="ballet-101.html#b101-house">interactive floor plan</a>.</p>`;
        h += `<dl>${s.rooms.map((room) => `<dt>${t(room.name)}</dt><dd>${room.links.map((link) => `<a href="${esc(link.u)}">${t(link.t)}</a>`).join(' · ')}</dd>`).join('')}</dl>`;
      }
      if (s.sources && s.sources.length) h += links(s.sources);
      return h;
    }).join('');
  section('ballet-101', 'Ballet 101', kids, body);
}
function sources() {
  section('sources', 'Sources and picture credits', [], `<p>Look up a reference, licence or picture credit on the <a href="sources.html">sources page</a>. For further reading, <a href="sources.html#reading-by-topic">choose a topic</a> from stage machinery to the Wilis.</p>
    <p id="state">Elsewhere in the guide, <a href="through-the-veil.html">Through the&nbsp;Veil</a> follows six characters across productions, <a href="another.html">From the other side</a> asks who tells the story and <a href="gramophone.html">The gramophone</a> explores the score.</p>`);
}

export function buildText(opts = {}) {
  toc = []; html = '';
  ballet101(opts.ballet101);
  walk(opts.citations); choices(); theatre(); lightScore(); atlas(); versions();
  for (const s of studies.filter((item) => item.owner === 'versions')) section(s.id, s.title, s.kids, s.body);
  sequence('giselles', 'The Giselles', 'Dancers through time, as in the Foyer de la danse.', GISELLES);
  for (const s of studies.filter((item) => item.owner === 'giselles')) section(s.id, s.title, s.kids, s.body);
  sequence('primary', 'Primary sources', 'Documents of the time, each summarised from a scan: Gautier’s letters, Adam’s memoirs, the first-night cast, Gautier on Carlotta Grisi and the London Giselle of 1841.', PRIMARY);
  sequence('behind', 'Essays', 'The literary sources, ballet mime, the claque, the dancing plagues and Giselle around the world, as in the Archive.', BEHIND.filter((d) => d.id !== 'smith'));
  sequence('smith', 'Marian Smith', 'Marian Smith’s work and her arguments on ballet and opera at the Paris Opéra in Giselle’s time, with the pages of her 2000 book.', BEHIND.filter((d) => d.id === 'smith'));
  lifar();
  section('layers-h', 'Index of scene notes', [], `<p>Each link leads to the first scene where the note appears.</p>
    <ul>${LAYERS.map((l) => `<li><a href="#layer-${esc(l.id)}">${t(l.title)}</a> · ${t(TITLES[Math.min(...l.scenes)])}</li>`).join('')}</ul>`);
  sources();

  const nav = `<nav class="toc" id="toc" tabindex="-1" aria-labelledby="toc-h"><h2 id="toc-h">Contents</h2><ol>${toc.map((s) => {
    const sub = s.kids.length ? `<details><summary aria-label="Sections in ${t(s.title)}"></summary><ol>${s.kids.map((k) =>
      `<li><a href="#${k.id}">${t(k.title)}</a></li>`).join('')}</ol></details>` : '';
    return `<li><a href="#${s.id}">${t(s.title)}</a>${sub}</li>`;
  }).join('')}</ol></nav>`;
  return nav + `<div class="txt-chapters"><div class="txt-return"><a href="#toc">↑ Contents</a><span aria-hidden="true"></span></div>${html}</div>`;
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
