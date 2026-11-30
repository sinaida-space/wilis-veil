// Figures for the three hypothesis essays in the Archive.
//   atlas      points of light: each version is a cloud of points, regrouped by the axis the reader picks
//   labour     a flat timeline: Giselle's work above the line, the work around the stage below it
//   diagnosis  four flat columns, one per diagnosis, each with the date of its reading
// Every position on these figures repeats a sourced sentence of its essay; nothing here adds a claim.

// Short words and the last word are glued with a no-break space, as in the essays.
const nb = (s) => String(s).replace(/(?<=^|[\s( “])([A-Za-z’]{1,3}) /g, '$1\u00a0').replace(/ (\S+)$/, '\u00a0$1');
const plain = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const esc = (s) => nb(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------- Atlas of endings ----------
// class: kept | removed | unsourced. end: forgives | revenge | neither | unsourced.
const VERSIONS = [
  { id: 'paris', name: 'Paris', year: '1841', cls: 'kept', end: 'forgives', note: 'Peasant girl and disguised duke; in Act II she protects him until dawn.' },
  { id: 'ek', name: 'Mats Ek', year: '1982', cls: 'kept', end: 'neither', note: 'Ek names the contrast of common people and court; Giselle does not die, she is committed to an asylum.' },
  { id: 'dth', name: 'Creole Giselle', year: '1984', cls: 'kept', end: 'unsourced', note: 'A field hand and the son of a wealthy aristocrat. How she chooses at the end: not yet sourced.' },
  { id: 'khan', name: 'Akram Khan', year: '2016', cls: 'kept', end: 'unsourced', note: 'Migrant workers and the rich landowners. How she chooses at the end: not yet sourced.' },
  { id: 'masilo', name: 'Dada Masilo', year: '2017', cls: 'unsourced', end: 'revenge', note: '“Giselle does not forgive.” How her staging treats class: not yet sourced.' },
  { id: 'amarante', name: 'Jorge Amarante', year: '2021', cls: 'kept', end: 'unsourced', note: 'Nobility removed, class difference kept. How she chooses at the end: not yet sourced.' },
  { id: 'villi', name: 'Karr and Puccini', year: '1857, 1884', cls: 'unsourced', end: 'revenge', note: 'The same legend outside ballet: the dead girl and the Willis dance the faithless man to death.' },
];
const AXES = {
  cls: { label: 'Class gap', q: 'Does the staging keep the gap between rich and poor?', cols: [['kept', 'Kept'], ['removed', 'Removed'], ['unsourced', 'Not yet sourced', 'No source yet']] },
  end: { label: 'Giselle at the end', q: 'What does Giselle do to the man who betrayed her?', cols: [['forgives', 'Forgives'], ['revenge', 'Takes revenge', 'Revenge'], ['neither', 'Neither'], ['unsourced', 'Not yet sourced', 'No source yet']] },
};
const PER = 90; // points per version: enough to read as a cloud, cheap on any phone

function atlas(box) {
  box.innerHTML = `<div class="hy-axes" role="group" aria-label="Group the versions by">${Object.entries(AXES).map(([k, a], i) =>
    `<button type="button" data-axis="${k}" aria-pressed="${i === 0}">${esc(a.label)}</button>`).join('')}</div>
    <p class="hy-ask"></p>
    <p class="hy-how">Each cloud of points is one staging. Its column is the answer the sources give; “Not yet sourced” marks what is still missing.</p>
    <p class="hy-note" aria-live="polite"></p>
    <div class="hy-stage"><canvas aria-hidden="true"></canvas><div class="hy-heads"></div><div class="hy-labels"></div></div>`;
  const stage = box.querySelector('.hy-stage'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
  const ask = box.querySelector('.hy-ask'), heads = box.querySelector('.hy-heads'), labels = box.querySelector('.hy-labels'), note = box.querySelector('.hy-note');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let axis = 'cls', W = 0, H = 0, hot = null, picked = null, raf = 0, t0 = 0;
  // Each point keeps a fixed offset inside its cloud, so a regroup moves whole clouds.
  const pts = VERSIONS.flatMap((v, vi) => Array.from({ length: PER }, (_, i) => {
    const a = (i * 2.399) % (Math.PI * 2), r = Math.sqrt((i + 0.5) / PER);
    return { v: vi, ox: Math.cos(a) * r, oy: Math.sin(a) * r, x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, s: 0.6 + ((i * 37) % 10) / 12 };
  }));
  let centres = [];
  function layout() {
    const cols = AXES[axis].cols, cw = W / cols.length;
    const rowsIn = cols.map(([key]) => VERSIONS.filter((v) => v[axis] === key));
    centres = VERSIONS.map((v) => {
      const c = cols.findIndex(([key]) => key === v[axis]), list = rowsIn[c], j = list.indexOf(v);
      // A row holds one cloud and its label below it, with air before the next cloud.
      const top = 64, rowH = (H - top - 12) / Math.max(1, list.length);
      const r = Math.min(30, cw * 0.22, (rowH - 40) / 2);   // one size for every cloud
      return { x: cw * (c + 0.5), y: top + (rowH - 28) / 2 + rowH * j, r };
    });
    heads.innerHTML = cols.map(([key, name, short], c) => `<span style="left:${(c / cols.length) * 100}%;width:${100 / cols.length}%">${esc(cw < 120 && short ? short : name)}${rowsIn[c].length ? '' : `<em>None found</em>`}</span>`).join('');
    ask.textContent = nb(AXES[axis].q);
    // The button covers the cloud and its label, so a tap anywhere on either opens the sentence.
    labels.innerHTML = VERSIONS.map((v, i) => { const c = centres[i]; return `<button type="button" data-i="${i}" aria-pressed="${picked === i}" style="left:${c.x}px;top:${c.y - c.r - 4}px;width:${cw - 8}px;padding-top:${c.r * 2 + 8}px">${plain(v.name)} <span>${plain(v.year)}</span></button>`; }).join('');
    for (const p of pts) { const c = centres[p.v]; p.fx = p.x; p.fy = p.y; p.tx = c.x + p.ox * c.r; p.ty = c.y + p.oy * c.r; }
    t0 = performance.now(); kick();
  }
  function size() {
    // The stage grows with the fullest column: 104 px per cloud and label, so nothing ever touches.
    const most = Math.max(...Object.values(AXES).flatMap((a) => a.cols.map(([key]) => VERSIONS.filter((v) => v[a === AXES.cls ? 'cls' : 'end'] === key).length)));
    const want = `${64 + most * 104 + 12}px`; if (stage.style.height !== want) stage.style.height = want;
    const r = stage.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const first = !centres.length; layout();
    if (first) for (const p of pts) { p.x = p.fx = p.tx; p.y = p.fy = p.ty; }
  }
  function frame(now) {
    const k = still ? 1 : Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - k, 3);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of pts) {
      p.x = p.fx + (p.tx - p.fx) * e; p.y = p.fy + (p.ty - p.fy) * e;
      const lit = hot === null || hot === p.v;
      ctx.fillStyle = lit ? 'rgba(242,240,236,0.55)' : 'rgba(242,240,236,0.12)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (hot === p.v ? 1.6 : 1.1), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    raf = k < 1 ? requestAnimationFrame(frame) : 0; // stop drawing once the clouds have settled
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const HINT = 'Tap a cloud to read why it stands in its column.';
  function focusOn(i) {
    hot = i; kick(); if (still) frame(performance.now());
    const v = VERSIONS[i];
    note.innerHTML = i === null ? esc(HINT) : `<b>${esc(`${v.name}, ${v.year}`)}</b> ${esc(v.note)}`;
  }
  box.querySelector('.hy-axes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-axis]'); if (!b || b.dataset.axis === axis) return;
    axis = b.dataset.axis; box.querySelectorAll('[data-axis]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); layout();
  });
  // Hover previews a cloud; a tap or click keeps it chosen until another is chosen.
  labels.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-i]'); if (b && e.pointerType === 'mouse') focusOn(+b.dataset.i); });
  labels.addEventListener('focusin', (e) => { const b = e.target.closest('[data-i]'); if (b) focusOn(+b.dataset.i); });
  labels.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    picked = +b.dataset.i; labels.querySelectorAll('[data-i]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); focusOn(picked);
  });
  stage.addEventListener('pointerleave', () => focusOn(picked));
  focusOn(null);
  const ro = new ResizeObserver(() => { if (stage.isConnected) size(); else ro.disconnect(); });
  ro.observe(stage);
}

// ---------- The cheapest work ----------
const LABOUR = [
  { year: '1841', up: 'A peasant girl in a village of vine-growers, crowned queen of the harvest', down: '' },
  { year: '1830s', up: '', down: 'At the Opéra, established dancers pay the chief of the claque a pension; women of the claque are paid to cry' },
  { year: '1984', up: 'A field hand in free Black Louisiana', down: '' },
  { year: '2013', up: '', down: 'Rana Plaza collapses near Dhaka: five garment factories, 1,135 lives lost' },
  { year: '2016', up: 'A migrant worker; Khan names the factories of China and Bangladesh', down: '' },
];
function labour(box) {
  const order = [...LABOUR].sort((a, b) => parseInt(a.year, 10) - parseInt(b.year, 10));
  box.innerHTML = `<div class="hy-time"><p class="hy-row-h">Giselle works as</p><p class="hy-row-h hy-row-h2">Around the stage</p>
    <ol>${order.map((x) => `<li><p class="hy-up">${esc(x.up)}</p><b>${esc(x.year)}</b><p class="hy-down">${esc(x.down)}</p></li>`).join('')}</ol></div>`;
}

// ---------- Diagnosing the Wilis ----------
const DIAG = [
  { name: 'Dancing plague', when: 'Event 1518, link suggested by Macaulay', text: 'Strasbourg: a woman dances in the street and many follow.' },
  { name: 'Asylum', when: 'Staged 1982', text: 'Mats Ek: Act II becomes a psychiatric asylum, watched by nurses.' },
  { name: 'Hysteria', when: 'Read 2004', text: 'Wainwright and Williams: a narrative of hysteria and suicide.' },
  { name: 'Broken heart', when: 'Read 2017', text: 'Boyle: stress cardiomyopathy, named takotsubo in the 1990s.' },
];
function diagnosis(box) {
  box.innerHTML = `<ol class="hy-cols">${DIAG.map((d) => `<li><b>${esc(d.name)}</b><span>${esc(d.when)}</span><p>${esc(d.text)}</p></li>`).join('')}</ol>`;
}

const FIGS = { atlas, labour, diagnosis };
export function drawFig(box) { const f = FIGS[box.dataset.fig]; if (f && !box.childElementCount) f(box); }

// Je suis le spectre d'une rose que tu portais hier au bal.
