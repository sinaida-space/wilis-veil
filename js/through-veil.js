// Through the Veil: each character on two axes, one square per character, every version placed only where a source
// says where it stands. A version with one side sourced sits on that axis line; one with no source stays off the square.
// Below the squares, the visitor picks a reading for each character and gets the three versions that match best.
import { VERSIONS } from './versions.js';
import { CHARACTERS } from './through-veil-data.js';

const NB = ' ';
const nb = (s) => s.replace(/(?<=^|[\s( “])([A-Za-z’]{1,3}) /g, `$1${NB}`).replace(/ (\S+)$/, `${NB}$1`);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ver = (id) => VERSIONS.find((v) => v.id === id);
const short = (id) => { const v = ver(id); return v ? `${v.name.replace(/^(Marius|Serge|Alicia|Peter|Mats|David|Akram|Dada|Alexei|Boris|Mary|Johan) /, '')}, ${v.year.replace(/ to .*| and .*/, '')}` : id; };
const href = (id) => `versions.html#v-${id}`;
const srcLine = (src) => src.map((s) => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}&nbsp;↗</a>`).join('; ');

// Four cells, read like a map: top left, top right, bottom left, bottom right. y = 1 is the top pole.
const CELLS = [[-1, 1], [1, 1], [-1, -1], [1, -1]];
const cellName = (c, x, y) => `${y > 0 ? c.y.hi : c.y.lo} and ${x > 0 ? c.x.hi : c.x.lo}`.toLowerCase();

function chip(p, i, cid) {
  return `<li><a class="tv-chip${p.x === null || p.y === null ? ' tv-chip-h' : ''}" href="${href(p.v)}" data-note="${cid}-${i}">${esc(short(p.v))}${p.tag ? ` <span class="tv-tag">(${esc(p.tag)})</span>` : ''}</a></li>`;
}

function square(c) {
  const placed = c.places.map((p, i) => ({ ...p, i }));
  const at = (x, y) => placed.filter((p) => p.x === x && p.y === y);
  // A 3 by 3 grid: the four quarters in the corners, the axis lines through the middle. A version sourced on one axis
  // only sits on the other axis's line, on its sourced side.
  const slot = (x, y, r, k, cls) => { const list = at(x, y);
    const name = cls === 'tv-cell' ? `<span class="tv-cn">${esc(nb(cellName(c, x, y)))}</span>` : '';
    return (cls === 'tv-cell' || list.length) ? `<div class="${cls}" style="grid-area:${r}/${k}">${name}<ul>${list.map((p) => chip(p, p.i, c.id)).join('')}</ul></div>` : ''; };
  const cells = [slot(-1, 1, 1, 1, 'tv-cell'), slot(1, 1, 1, 3, 'tv-cell'), slot(-1, -1, 3, 1, 'tv-cell'), slot(1, -1, 3, 3, 'tv-cell'),
    slot(null, 1, 1, 2, 'tv-on tv-on-v'), slot(null, -1, 3, 2, 'tv-on tv-on-v'), slot(-1, null, 2, 1, 'tv-on tv-on-h'), slot(1, null, 2, 3, 'tv-on tv-on-h')].join('');
  const halfList = '';
  const notes = placed.map((p) => `<li id="tv-n-${c.id}-${p.i}"><a href="${href(p.v)}"><b>${esc(short(p.v))}</b></a>${p.tag ? ` (${esc(p.tag)})` : ''} ${esc(nb(p.why))} <span class="tv-src">${srcLine(p.src)}</span></li>`).join('');
  const off = VERSIONS.filter((v) => !c.places.some((p) => p.v === v.id) && v.id !== 'inger');
  return `<section class="tv-char" id="${c.id}" aria-labelledby="tv-h-${c.id}">
    <header class="tv-ch"><h2 class="print" id="tv-h-${c.id}">${esc(c.name)}</h2><p>${esc(nb(c.note))}</p></header>
    <div class="tv-plot" role="group" aria-label="${esc(c.name)}: versions placed by&nbsp;the&nbsp;sources">
      <span class="tv-ax tv-ax-yh">${esc(c.y.hi)}</span>
      <div class="tv-grid"><i class="tv-vl" aria-hidden="true"></i><i class="tv-hl" aria-hidden="true"></i>${cells}</div>
      <div class="tv-axb"><span>← ${esc(c.x.lo)}</span><span>↓ ${esc(c.y.lo)}</span><span>${esc(c.x.hi)} →</span></div>
    </div>
    <p class="tv-key">Solid: placed on&nbsp;both axes. Dashed, on&nbsp;a&nbsp;line: a&nbsp;source speaks to&nbsp;one axis&nbsp;only.</p>
    <details class="tv-why"><summary>Why each version stands where it&nbsp;does</summary><ol>${notes}</ol>
    <p class="tv-off">No&nbsp;source places: ${off.map((v) => esc(short(v.id))).join(' · ')}. Silence in&nbsp;our sources is&nbsp;no&nbsp;proof either way.</p></details>
  </section>`;
}

// The picker: one choice per character, four readings plus "any". A version scores 2 for a full match, 1 for a match on
// the one axis a source gives, and loses 1 for each axis where a source places it on the other side.
function picker() {
  const rows = CHARACTERS.map((c) => `<fieldset class="tv-pick"><legend>${esc(c.name)}</legend>
    <label><input type="radio" name="tv-${c.id}" value="" checked> Any</label>
    ${CELLS.map(([x, y]) => `<label><input type="radio" name="tv-${c.id}" value="${x},${y}"> ${esc(nb(cellName(c, x, y)))}</label>`).join('')}
  </fieldset>`).join('');
  return rows;
}

function score() {
  const picks = CHARACTERS.map((c) => {
    const v = document.querySelector(`input[name="tv-${c.id}"]:checked`)?.value;
    return v ? { c, x: +v.split(',')[0], y: +v.split(',')[1] } : null;
  }).filter(Boolean);
  const out = document.getElementById('tv-out');
  if (!picks.length) { out.innerHTML = `<p class="tv-empty">Pick a&nbsp;reading for at&nbsp;least one character.</p>`; return; }
  const rank = VERSIONS.map((v) => {
    let s = 0; const why = [];
    for (const k of picks) {
      const p = k.c.places.find((q) => q.v === v.id); if (!p) continue;
      for (const ax of ['x', 'y']) {
        if (p[ax] === null) continue;
        if (p[ax] === k[ax]) { s += 1; why.push(`${k.c.name}: ${p[ax] > 0 ? k.c[ax].hi : k.c[ax].lo}`); } else s -= 1;
      }
    }
    return { v, s, why };
  }).filter((r) => r.s > 0).sort((a, b) => b.s - a.s).slice(0, 3);
  out.innerHTML = rank.length
    ? `<ol class="tv-res">${rank.map((r) => `<li><a href="${href(r.v.id)}"><span class="tv-ry">${esc(r.v.year.replace(/ to .*| and .*/, ''))}</span> <b>${esc(r.v.name)}</b></a><p>${esc(r.v.place)}</p><p class="tv-match">Matches: ${esc(r.why.join(' · '))}</p></li>`).join('')}</ol>${rank.length < 3 ? `<p class="tv-empty">Only ${rank.length === 1 ? 'one version matches' : 'two versions match'} on&nbsp;what the&nbsp;sources record.</p>` : ''}`
    : `<p class="tv-empty">No&nbsp;version on&nbsp;record matches this cast. Perhaps it&nbsp;is a&nbsp;Giselle nobody has staged&nbsp;yet.</p>`;
}

document.getElementById('tv-chars').innerHTML = CHARACTERS.map(square).join('');
document.getElementById('tv-pickers').innerHTML = picker();
document.getElementById('tv-form').addEventListener('change', score);
score();
// Hovering or focusing a version lights it in every square, so one production can be followed across the cast.
const main = document.getElementById('main');
const mark = (e) => { const a = e.target.closest('.tv-chip'); const id = a?.getAttribute('href').slice(16);
  main.querySelectorAll('.tv-chip').forEach((c) => c.classList.toggle('tv-lit', !!id && c.getAttribute('href').slice(16) === id)); };
main.addEventListener('pointerover', mark); main.addEventListener('focusin', mark);
// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
