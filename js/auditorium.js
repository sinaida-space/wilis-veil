// Auditorium page: builds the 1841 Salle Le Peletier essays and the Theatre Atlas into the shared poster-scroll
// layout (css/poster.css + js/b101.js), then activates scroll/drag 3D orchestration and Bayer-dither hover images.
import { SECTIONS } from './sections.js';
import { THEATRES, GROUPS } from './atlas.js';

const IMG = 'archive/theatres/';
const GLYPH = {
  'boxes and amphitheatre': '<path d="M10 6h40" /><path d="M8 12c0 20 8 28 22 28s22-8 22-28" /><path d="M14 14c0 14 6 20 16 20s16-6 16-20" /><path d="M20 16c0 8 4 12 10 12s10-4 10-12" />',
  boxes: '<path d="M10 6h40" /><path d="M8 12c0 20 8 28 22 28s22-8 22-28" /><path d="M14 14c0 14 6 20 16 20s16-6 16-20" />',
  'two balconies': '<path d="M10 6h40" /><path d="M18 14c0 8 5 12 12 12s12-4 12-12" /><path d="M10 22c0 12 8 18 20 18s20-6 20-18" />',
};

const nb = (s) => String(s).replace(/(^|\s)([A-Za-z]{1,2}|[0-9]{1,2})\s(?=\S)/g, '$1$2\u00a0').replace(/\s(\S+)$/, '\u00a0$1');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const split = (name) => { const i = name.lastIndexOf(', '); return i < 0 ? [name, ''] : [name.slice(0, i), name.slice(i + 2)]; };

function figure(src, w, h, alt, cap, credit, link) {
  const a = link ? ` <a href="${esc(link)}" rel="noopener" target="_blank">Source&nbsp;↗</a>` : '';
  return `<figure class="ev-fig"><img src="${IMG + esc(src)}"${w ? ` width="${w}" height="${h}"` : ''} alt="${esc(alt)}" loading="lazy" decoding="async"><figcaption>${cap ? `${esc(nb(cap))} ` : ''}${esc(credit)}${a}</figcaption></figure>`;
}

function theatreItem(T) {
  const [name, city] = split(T.name);
  const pics = T.img ? figure(T.img, T.w, T.h, T.alt, '', T.credit, T.link) + (T.archive || []).map((p) => figure(p.src, 0, 0, p.alt, p.caption, p.credit)).join('') : '';
  const notes = (T.spots || []).map((s) => `<li><b>${esc(s.t)}.</b> ${esc(nb(s.d))}</li>`).join('');
  return `<div class="ev-r b101-i dot-in" id="atl-${T.id}">
    <p class="ev-y">${esc(T.year)}</p>
    <h3>${esc(name)}${city ? ` · ${esc(city)}` : ''}</h3>
    ${T.plan && GLYPH[T.plan] ? `<p class="aud-plan"><svg viewBox="0 0 60 44" width="28" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">${GLYPH[T.plan]}</svg><span>Seating: ${esc(T.plan)}</span></p>` : ''}
    ${pics}
    <p>${esc(nb(T.why))}</p>
    ${T.today ? `<p class="b101-src">Giselle here today: ${T.today.map((l) => `<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(nb(l.t))}\u00a0↗</a>`).join(' · ')}</p>` : ''}
    ${notes ? `<ul class="aud-notes">${notes}</ul>` : ''}
  </div>`;
}

function spreadItem(sp) {
  const paras = Array.isArray(sp.body) ? sp.body : String(sp.body || '').split(/\n\s*\n/);
  const srcs = (sp.sources || []).map((so) => `<p class="b101-src">Source: <a href="${esc(so.u)}" target="_blank" rel="noopener">${esc(so.t)}\u00a0↗</a></p>`).join('');
  return `<div class="b101-i dot-in">
    ${sp.h ? `<h3>${esc(sp.h)}</h3>` : ''}
    ${paras.filter((t) => t.trim()).map((t) => `<p>${esc(nb(t.trim()))}</p>`).join('')}
    ${srcs}
  </div>`;
}

const list = document.getElementById('aud-steps');
if (list) {
  const aud = SECTIONS.find((s) => s.id === 'auditorium');
  const spreads = aud ? aud.spreads : [];
  const byYear = THEATRES.map((t, i) => [t, i]).sort((a, b) => (+a[0].year - +b[0].year) || (a[1] - b[1])).map((x) => x[0]);
  const CAMS = { premieres: 'seat', revivals: 'watch', travels: 'applause', halls: 'bows' };
  const SECS = { premieres: 'auditorium', revivals: 'auditorium', travels: 'foyer', halls: 'rue' };

  const hallStep = `<li class="ev-step" id="aud-hall" data-cam="seat" data-sec="auditorium"><div class="ev-pin">
    <div class="ev-head dot-in"><h2>1841 · The Salle Le&nbsp;Peletier</h2><p class="ev-lead">Boxes built for&nbsp;looking, the&nbsp;foyer behind the&nbsp;stage, premiere night, and&nbsp;the&nbsp;hall that turned the&nbsp;audience around.</p></div>
    <div class="ev-track"><div class="ev-row">${spreads.map(spreadItem).join('')}</div></div>
  </div></li>`;

  const eraSteps = GROUPS.map((g) => {
    const items = byYear.filter((t) => t.g === g.id);
    return `<li class="ev-step" id="aud-${g.id}" data-cam="${CAMS[g.id] || 'seat'}" data-sec="${SECS[g.id] || 'auditorium'}"><div class="ev-pin">
      <div class="ev-head dot-in"><h2>${esc(g.span)} · ${esc(g.name)}</h2><p class="ev-lead">${esc(nb(g.blurb))}</p></div>
      <div class="ev-track"><div class="ev-row">${items.map(theatreItem).join('')}</div></div>
    </div></li>`;
  }).join('');

  list.innerHTML = hallStep + eraSteps;
}

await import('./b101.js');
await import('./dither.js');

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
