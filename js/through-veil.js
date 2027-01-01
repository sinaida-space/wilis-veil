// Through the Veil: each character on two axes, one square per character, every version placed only where a source
// says where it stands. A version with one side sourced sits on that axis line; one with no source stays off the square.
// The picker keeps every version tied for the last place shown.
import { PRODUCTIONS as VERSIONS } from './productions.js';
import { CHARACTERS } from './through-veil-data.js';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ver = (id) => VERSIONS.find((v) => v.id === id);
const short = (id) => { const v = ver(id); return v ? `${v.name.replace(/^(Marius|Serge|Alicia|Peter|Mats|David|Akram|Dada|Alexei|Boris|Mary|Johan) /, '')}, ${v.year.replace(/ to .*| and .*/, '')}` : id; };
const href = (id) => `versions.html#v-${id}`;
const srcLine = (src) => src.map((s) => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}&nbsp;↗</a>`).join('; ');

// Four cells, read like a map: top left, top right, bottom left, bottom right. y = 1 is the top pole.
const CELLS = [[-1, 1], [1, 1], [-1, -1], [1, -1]];
const cellName = (c, x, y) => {
  const across = x > 0 ? c.x.hi : c.x.lo;
  return `${y > 0 ? c.y.hi : c.y.lo} and ${across[0].toLowerCase()}${across.slice(1)}`;
};

function chip(p, i, cid) {
  return `<li><a class="tv-chip${p.x === null || p.y === null ? ' tv-chip-h' : ''}" href="${href(p.v)}" data-note="${cid}-${i}">${esc(short(p.v))}${p.tag ? ` <span class="tv-tag">(${esc(p.tag)})</span>` : ''}</a></li>`;
}

function square(c) {
  const placed = c.places.map((p, i) => ({ ...p, i }));
  const at = (x, y) => placed.filter((p) => p.x === x && p.y === y);
  // A 3 by 3 grid: the four quarters in the corners, the axis lines through the middle. A version sourced on one axis
  // only sits on the other axis's line, on its sourced side.
  const slot = (x, y, r, k, cls) => { const list = at(x, y);
    // Narrow panes stack the groups, so each needs a label even on a single axis.
    const label = x === null ? (y > 0 ? c.y.hi : c.y.lo) : y === null ? (x > 0 ? c.x.hi : c.x.lo) : cellName(c, x, y);
    const name = `<span class="tv-cn">${esc(label)}</span>`;
    return (cls === 'tv-cell' || list.length) ? `<div class="${cls}" style="grid-area:${r}/${k}">${name}<ul>${list.map((p) => chip(p, p.i, c.id)).join('')}</ul></div>` : ''; };
  const cells = [slot(-1, 1, 1, 1, 'tv-cell'), slot(1, 1, 1, 3, 'tv-cell'), slot(-1, -1, 3, 1, 'tv-cell'), slot(1, -1, 3, 3, 'tv-cell'),
    slot(null, 1, 1, 2, 'tv-on tv-on-v'), slot(null, -1, 3, 2, 'tv-on tv-on-v'), slot(-1, null, 2, 1, 'tv-on tv-on-h'), slot(1, null, 2, 3, 'tv-on tv-on-h')].join('');
  const notes = placed.map((p) => `<li id="tv-n-${c.id}-${p.i}"><a href="${href(p.v)}"><b>${esc(short(p.v))}</b></a>${p.tag ? ` (${esc(p.tag)})` : ''} ${esc(p.why)} <span class="tv-src">${srcLine(p.src)}</span></li>`).join('');
  const off = VERSIONS.filter((v) => !c.places.some((p) => p.v === v.id) && !v.status);
  return `<section class="tv-char" id="${c.id}" aria-labelledby="tv-h-${c.id}">
    <header class="tv-ch"><h2 class="print" id="tv-h-${c.id}">${esc(c.name)}</h2><p>${esc(c.note)}</p></header>
    <div class="tv-plot" role="group" aria-label="${esc(c.name)}: versions placed by&nbsp;the&nbsp;sources">
      <span class="tv-ax tv-ax-yh">${esc(c.y.hi)}</span>
      <div class="tv-grid"><i class="tv-vl" aria-hidden="true"></i><i class="tv-hl" aria-hidden="true"></i>${cells}</div>
      <div class="tv-axb"><span>← ${esc(c.x.lo)}</span><span>↓ ${esc(c.y.lo)}</span><span>${esc(c.x.hi)} →</span></div>
    </div>
    <p class="tv-key">A solid outline means the sources cover both axes. A dashed outline means they cover only one.</p>
    <details class="tv-why"><summary>Why each version stands where it&nbsp;does</summary><ol>${notes}</ol>
    <p class="tv-off">No&nbsp;source places: ${off.map((v) => esc(short(v.id))).join(' · ')}. Silence in&nbsp;our sources is&nbsp;no&nbsp;proof either way.</p></details>
  </section>`;
}

// Each reading selects two axes. "Any" leaves both out of the comparison.
function picker() {
  const rows = CHARACTERS.map((c) => `<fieldset class="tv-pick"><legend>${esc(c.name)}</legend>
    <label><input type="radio" name="tv-${c.id}" value="" checked> Any</label>
    ${CELLS.map(([x, y]) => `<label><input type="radio" name="tv-${c.id}" value="${x},${y}"> ${esc(cellName(c, x, y))}</label>`).join('')}
  </fieldset>`).join('');
  return rows;
}

function compare(v, picks) {
  const matches = [], conflicts = [], missing = [];
  for (const pick of picks) {
    const { c } = pick;
    const place = c.places.find((p) => p.v === v.id);
    for (const axis of ['x', 'y']) {
      const side = place?.[axis];
      const label = (side ?? pick[axis]) > 0 ? c[axis].hi : c[axis].lo;
      const group = side == null ? missing : side === pick[axis] ? matches : conflicts;
      group.push(`${c.name} – ${label}`);
    }
  }
  return { v, matches, conflicts, missing, points: matches.length - conflicts.length };
}

function result({ v, matches, conflicts, missing }) {
  const covered = matches.length + conflicts.length;
  const line = (label, items) => items.length ? `<p><strong>${label}</strong> ${esc(items.join(' · '))}</p>` : '';
  return `<li><a href="${href(v.id)}"><span class="tv-ry">${esc(v.year.replace(/ to .*| and .*/, ''))}</span> <b>${esc(v.name)}</b></a>
    <p>${esc(v.place)}</p>
    <details><summary>${covered} of ${covered + missing.length} axes covered · ${matches.length} ${matches.length === 1 ? 'match' : 'matches'} · ${conflicts.length} ${conflicts.length === 1 ? 'conflict' : 'conflicts'}${missing.length ? ` · ${missing.length} unknown` : ''}</summary>
    ${line('Matches', matches)}${line('Conflicting readings', conflicts)}${line('No evidence here', missing)}</details></li>`;
}

function score() {
  const picks = CHARACTERS.map((c) => {
    const v = document.querySelector(`input[name="tv-${c.id}"]:checked`)?.value;
    return v ? { c, x: +v.split(',')[0], y: +v.split(',')[1] } : null;
  }).filter(Boolean);
  const out = document.getElementById('tv-out');
  if (!picks.length) { out.innerHTML = `<p class="tv-empty">Pick a&nbsp;reading for at&nbsp;least one character.</p>`; return; }
  const rank = VERSIONS.map((v) => compare(v, picks)).filter((r) => r.points > 0).sort((a, b) => b.points - a.points);
  const cutoff = rank[2]?.points ?? 1;
  const scores = new Set(rank.filter((r) => r.points >= cutoff).map((r) => r.points));
  out.innerHTML = [...scores].map((points) => {
    const tied = rank.filter((r) => r.points === points);
    const title = `${tied.length > 1 ? `${tied.length} versions tied at ` : ''}${points} ${points === 1 ? 'point' : 'points'}`;
    return `<h4>${title}</h4><ul class="tv-res">${tied.map(result).join('')}</ul>`;
  }).join('') || '<p class="tv-empty">No version has more matches than conflicts in the sources gathered here.</p>';
}

export function veilDiagrams() {
  return CHARACTERS.map(square).join('\n');
}

if (typeof document !== 'undefined') {
  document.getElementById('tv-pickers').innerHTML = picker();
  document.getElementById('tv-form').addEventListener('change', score);
  score();
  // Hovering or focusing a version lights it in every square, so one production can be followed across the cast.
  const main = document.getElementById('main');
  const mark = (e) => { const a = e.target.closest('.tv-chip'); const id = a?.getAttribute('href').slice(16);
    main.querySelectorAll('.tv-chip').forEach((c) => c.classList.toggle('tv-lit', !!id && c.getAttribute('href').slice(16) === id)); };
  main.addEventListener('pointerover', mark); main.addEventListener('focusin', mark);
}
// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
