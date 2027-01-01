// Auditorium page: builds the 1841 Salle Le Peletier essays and the Theatre Atlas into the guided tour
// layout (css/poster.css + js/b101.js), mounts the chandelier-light hero air, and previews venue photographs
// in the theatre field on focus, hover, or tap.
import { SECTIONS } from './sections.js';
import { THEATRES, GROUPS } from './atlas.js';
import { mountAir } from './air.js';

const IMG = 'archive/theatres/';
const nb = (s) => String(s).replace(/(^|\s)([A-Za-z]{1,2}|[0-9]{1,2})\s(?=\S)/g, '$1$2\u00a0').replace(/\s(\S+)$/, '\u00a0$1');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const split = (name) => { const i = name.lastIndexOf(', '); return i < 0 ? [name, ''] : [name.slice(0, i), name.slice(i + 2).replace(/ /g, '\u00a0')]; };

const shortSource = (so) => {
  if (/Donnet/i.test(so.t)) return 'Donnet';
  if (/Opéra national de Paris/i.test(so.t)) return 'Opéra national de\u00a0Paris';
  if (/Bayreuth/i.test(so.t)) return 'Bayreuther Festspiele';
  if (/Royal Ballet/i.test(so.t)) return 'Royal Ballet and\u00a0Opera';
  if (/Petipa/i.test(so.t)) return 'Petipa Society';
  if (/Gautier/i.test(so.t)) return 'Gautier, 1882';
  if (/NYPL/i.test(so.t)) return 'Lami, 1845';
  return so.t;
};

function compactSources(spreads) {
  const seen = new Set();
  const out = [];
  for (const sp of spreads) {
    for (const so of sp.sources || []) {
      const label = shortSource(so);
      if (seen.has(label)) continue;
      seen.add(label);
      out.push(`<a href="${esc(so.u)}" target="_blank" rel="noopener">${esc(label)}</a>`);
      if (out.length >= 3) break;
    }
    if (out.length >= 3) break;
  }
  return out.length ? `<p class="b101-src">${out.join(' ')}</p>` : '';
}

function figure(src, w, h, alt, cap, credit, link, cls = '') {
  const a = link ? ` <a href="${esc(link)}" rel="noopener" target="_blank">Source&nbsp;↗</a>` : '';
  return `<figure class="ev-fig${cls ? ` ${cls}` : ''}"><img src="${IMG + esc(src)}"${w ? ` width="${w}" height="${h}"` : ''} alt="${esc(alt)}" loading="lazy" decoding="async"><figcaption>${cap ? `${esc(nb(cap))} ` : ''}${esc(credit)}${a}</figcaption></figure>`;
}

function venueItem(T) {
  const [name, city] = split(T.name);
  const mainPic = T.img ? figure(T.img, T.w, T.h, T.alt, '', T.credit, T.link, 'aud-main-fig') : '';
  const extraPics = (T.archive || []).map((p) => figure(p.src, 0, 0, p.alt, p.caption, p.credit)).join('');
  const notes = (T.spots || []).map((s) => `<li><b>${esc(s.t)}.</b> ${esc(nb(s.d))}</li>`).join('');
  return `<li class="aud-venue">
    <details class="more-in b101-more aud-v" id="atl-${T.id}" name="aud-venue" data-venue="${T.id}">
      <summary class="aud-v-sum"><span class="aud-v-name">${esc(name)}</span>${city ? `<span class="aud-v-city">, ${esc(city)}</span>` : ''}</summary>
      <div class="b101-original aud-v-body">
        <p class="ev-y">${esc(T.year)}</p>
        ${T.plan ? `<p class="aud-plan">Seating: ${esc(T.plan)}</p>` : ''}
        ${mainPic}${extraPics}
        <p>${esc(nb(T.why))}</p>
        ${T.today ? `<p class="b101-src">${T.g === 'openair' ? 'Archive &amp;&nbsp;poster' : 'Giselle here today'}: ${T.today.map((l) => `<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(nb(l.t))}\u00a0↗</a>`).join(' · ')}</p>` : ''}
        ${notes ? `<ul class="aud-notes">${notes}</ul>` : ''}
      </div>
    </details>
  </li>`;
}

function spreadItem(sp) {
  const paras = Array.isArray(sp.body) ? sp.body : String(sp.body || '').split(/\n\s*\n/);
  const srcs = (sp.sources || []).map((so) => `<p class="b101-src">Source: <a href="${esc(so.u)}" target="_blank" rel="noopener">${esc(so.t)}\u00a0↗</a></p>`).join('');
  return `<div class="b101-i">
    ${sp.h ? `<h3>${esc(nb(sp.h))}</h3>` : ''}
    ${paras.filter((t) => t.trim()).map((t) => `<p>${esc(nb(t.trim()))}</p>`).join('')}
    ${srcs}
  </div>`;
}

const byId = new Map(THEATRES.map((t) => [t.id, t]));
const list = document.getElementById('aud-steps');
if (list) {
  const aud = SECTIONS.find((s) => s.id === 'auditorium');
  const spreads = aud ? aud.spreads : [];
  const CAMS = { lost: 'rue', standing: 'auditorium', modern: 'bows', openair: 'house' };
  const SECS = { lost: 'rue', standing: 'auditorium', modern: 'auditorium', openair: '' };

  const hallStep = `<li class="ev-step" id="aud-hall" data-cam="auditorium" data-sec="auditorium"><div class="ev-pin">
    <div class="ev-head">
      <h2>The 1841&nbsp;hall</h2>
      <p class="ev-lead">Boxes built for&nbsp;looking, the&nbsp;foyer behind the&nbsp;stage, premiere night, and&nbsp;the&nbsp;hall that turned the&nbsp;audience around.</p>
      ${compactSources(spreads)}
    </div>
    <details class="more-in b101-more">
      <summary>Inside the&nbsp;1841 hall</summary>
      <div class="b101-original">${spreads.map(spreadItem).join('')}</div>
    </details>
  </div></li>`;

  const eraSteps = GROUPS.map((g) => {
    const items = THEATRES.filter((t) => t.g === g.id);
    return `<li class="ev-step" id="aud-${g.id}" data-cam="${CAMS[g.id] || 'auditorium'}" data-sec="${SECS[g.id] || ''}"><div class="ev-pin">
      <div class="ev-head">
        <h2>${esc(nb(g.name))}</h2>
        <p class="ev-lead">${esc(nb(g.blurb))}</p>
      </div>
      <ul class="aud-venues">${items.map(venueItem).join('')}</ul>
    </div></li>`;
  }).join('');

  list.innerHTML = hallStep + eraSteps;
}

mountAir(document.querySelector('.aud-mist .air'), 'hall');

await import('./b101.js');
await import('./dither.js');

// Venue picture preview in the theatre field: choosing or focusing a venue fades its photograph and credit
// in over the point cloud, and reverts to the open venue or points when cleared.
const pelRoot = document.getElementById('peletier');
const stage = pelRoot?.querySelector('.aud-stage');
const stageImg = stage?.querySelector('img');
const stageCap = stage?.querySelector('.aud-stage-cap');
const reduceMq = matchMedia('(prefers-reduced-motion: reduce)');
const venueFolds = list ? [...list.querySelectorAll('details.aud-v')] : [];

if (list && pelRoot && stage && stageImg && stageCap) {
  let shownId = null;
  let activeStepId = null;
  let hoveredId = null;
  let focusedId = null;

  const canStage = () => !reduceMq.matches && innerHeight >= 640 && !pelRoot.hidden && !pelRoot.classList.contains('nogl');

  const openVenue = () => {
    const d = venueFolds.find((f) => f.open);
    if (!d) return null;
    if (activeStepId && d.closest('.ev-step')?.id !== activeStepId) return null;
    return d.dataset.venue || null;
  };

  // A group of houses opens on the photograph of its first one; the points belong to the 1841 hall.
  const firstOf = (step) => THEATRES.find((t) => t.img && step === `aud-${t.g}`)?.id || null;

  function fitCaption() {
    stageCap.style.maxWidth = '';
    const beside = innerWidth > 600 && stageImg.naturalHeight > stageImg.naturalWidth;
    stage.classList.toggle('beside', beside);   // a tall photograph takes the full height, its credit stands next to it
    if (beside || !stageImg.naturalHeight || !stageImg.clientWidth) return;
    // Wrapping a credit can reduce the remaining picture height. Recheck each new line.
    let previous = Infinity;
    while (stageImg.clientHeight > 0) {
      const width = Math.max(336, Math.min(stageImg.clientWidth, stageImg.clientHeight * stageImg.naturalWidth / stageImg.naturalHeight));   // a tall photograph still gets a readable line
      if (width >= previous) return;
      stageCap.style.maxWidth = width + 'px';
      previous = width;
    }
    // If no side-aligned fit leaves room for the image, use the full row for its credit.
    stageCap.style.maxWidth = '';
  }
  stageImg.addEventListener('load', fitCaption);

  function renderStage(id) {
    const T = canStage() && id ? byId.get(id) : null;
    if (!T || !T.img) {
      shownId = null;
      pelRoot.classList.remove('aud-showing');
      return;
    }
    stage.hidden = false;
    if (shownId !== T.id) {
      shownId = T.id;
      stageCap.style.maxWidth = '';
      stageImg.src = IMG + T.img;
      stageImg.alt = T.alt || '';
      const link = T.link ? ` <a href="${esc(T.link)}" rel="noopener" target="_blank">Source&nbsp;↗</a>` : '';
      stageCap.innerHTML = `<strong>${esc(T.name)}</strong> (${esc(T.year)}). ${esc(T.credit)}${link}`;
    }
    pelRoot.classList.add('aud-showing');
  }

  function syncStage() {
    renderStage(hoveredId || focusedId || openVenue() || firstOf(activeStepId));
  }

  for (const fold of venueFolds) {
    const id = fold.dataset.venue;
    const sum = fold.querySelector('summary');
    if (!sum) continue;
    sum.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      hoveredId = id;
      syncStage();
    });
    sum.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (hoveredId === id) hoveredId = null;
      syncStage();
    });
    sum.addEventListener('focus', () => {
      focusedId = id;
      syncStage();
    });
    sum.addEventListener('blur', () => {
      if (focusedId === id) focusedId = null;
      syncStage();
    });
    fold.addEventListener('toggle', () => {
      if (fold.open) {
        for (const other of venueFolds) {
          if (other !== fold && other.open) other.open = false;
        }
        activeStepId = fold.closest('.ev-step')?.id || activeStepId;
      }
      syncStage();
    });
  }

  addEventListener('wv:tour-step', (e) => {
    activeStepId = e.detail?.id || null;
    syncStage();
  });
  addEventListener('resize', () => { syncStage(); fitCaption(); });
  reduceMq.addEventListener('change', syncStage);
  syncStage();
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
