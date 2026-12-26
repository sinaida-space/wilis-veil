// The ground plan of the Salle Le Peletier for the chapter index (variant G): the drawing the site's plan page shows,
// in a true isometric view with its main walls standing as a low model, the rooms named above and below it on vertical
// leaders. The rooms are the lamps the chapters' figures rise out of (anchor()). Lines come from
// js/plan-lines.json (tools/build-plan.mjs).

// The rooms that stand for the chapters, one room to a chapter: the names on the plan are the
// index itself. [name, [x, z] of the room, row, link, chapter].
const ROOMS = [
  ['Versions', [0, -39], 'top', 'versions.html', 'versions'],   // the street front: the way out to every version
  ['Auditorium', [0, -9.5], 'top', 'auditorium.html', 'premiere'],
  ['Archive', [-20.6, -26.8], 'bottom', 'walk.html#archive', 'readings'],   // the archive room: the book, the essays, the sources
  ['Orchestra', [0, 7], 'bottom', 'pit.html', 'music'],
  ['Scenes', [0, 25], 'top', 'theatre.html#scene-1', 'scenes'],   // the stage: both acts in the black theatre of points
  ['Ballet 101', [0, 46], 'top', 'ballet-101.html', 'basics'],
];
// The rooms as areas on the plan (from js/peletier.js): [x0, x1, z0, z1] rectangles, or [x, z, r] for the round hall.
const AREAS = {
  act1: [[-11.5, 11.5, 11.5, 26]], act2: [[-11.5, 11.5, 26, 39.4]], foyer: [[-11, 11, 40.4, 50.5]],
  archive: [[-29.25, -12, -32.2, -21.6]], auditorium: [[0, -4, 16]], pit: [[-9, 9, 2.5, 11.5]],
  backstage: [[-15.9, -11.5, 11.5, 39.4], [11.5, 15.9, 11.5, 39.4]], rue: [[-33.25, 33.25, -46, -32.4]],
};
// Where each chapter lives in the theatre.
const LIVES = { scenes: ['act1', 'act2'], premiere: ['auditorium', 'backstage', 'rue'], music: ['pit'], basics: ['foyer'], versions: ['rue'], readings: ['archive'] };
const M = 2;   // margin round the drawing, in metres; the names stand in a row above it and a row below, as on the plan page

// The veil samples the same rounded coordinates as the SVG. Keep them only until the gathering ends.
export const planStrokes = new WeakMap();

export async function createPlan(root, { onRoom, subs = {} } = {}) {
  const data = await (await fetch('js/plan-lines.json')).json();
  const [x0, z0, x1, z1] = data.box, Z0 = z0 - M, Z1 = z1 + M, X0 = x0 - M, X1 = x1 + M;
  // Seen as the plan page shows it: the street on the left, the stage and the foyer to the right.
  const u = (z) => (z - Z0) / (Z1 - Z0), v = (x) => (X1 - x) / (X1 - X0);
  const w = 1600, h = Math.round(w * (X1 - X0) / (Z1 - Z0));

  // At rest the points are away (a blank picture): the plan is the drawing alone, so nothing doubles it.
  const c = document.createElement('canvas'); c.width = c.height = 4;
  const g = c.getContext('2d'); if (g) { g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); }
  const pic = { canvas: c, w: 4, h: 4, flat: true, blank: true };
  // A true isometric view: the length of the building runs 30 degrees down to the right, its width 30 degrees down to
  // the left, heights straight up. The heavy walls stand up as a low model; the rest stays on the floor.
  const C = Math.cos(Math.PI / 6), WALL = 34;
  const iso = (X, Y, Zh = 0) => [(X - Y) * C, (X + Y) * 0.5 - Zh];
  const P = (x, z) => [u(z) * w, v(x) * h];
  const f1 = (n) => n.toFixed(1);
  const strokes = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : { floor: [], up: [], top: [] };
  let floor = '', top = '', up = ''; const seen = new Set();
  for (const [ax, az, bx, bz, ink] of data.segs) {
    const [Xa, Ya] = P(ax, az), [Xb, Yb] = P(bx, bz), a = iso(Xa, Ya), b = iso(Xb, Yb);
    const startX = f1(a[0]), startY = f1(a[1]), endX = f1(b[0]), endY = f1(b[1]);
    floor += `M${startX} ${startY}L${endX} ${endY}`;
    strokes?.floor.push(+startX, +startY, +endX, +endY);
    if (ink < 0.8) continue;
    const topStart = f1(a[1] - WALL), topEnd = f1(b[1] - WALL);
    top += `M${startX} ${topStart}L${endX} ${topEnd}`;
    strokes?.top.push(+startX, +topStart, +endX, +topEnd);
    for (const q of [a, b]) {
      const k = `${Math.round(q[0] / 6)},${Math.round(q[1] / 6)}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const px = q === a ? startX : endX, py = q === a ? startY : endY;
      up += `M${px} ${py}v${-WALL}`;
      strokes?.up.push(+px, +py, +px, +py - WALL);
    }
  }
  const corners = [[0, 0], [w, 0], [0, h], [w, h]].flatMap(([X, Y]) => [iso(X, Y), iso(X, Y, WALL)]);
  const bx0 = Math.min(...corners.map((q) => q[0])), bx1 = Math.max(...corners.map((q) => q[0]));
  const by0 = Math.min(...corners.map((q) => q[1])), by1 = Math.max(...corners.map((q) => q[1]));
  let S = 1, OX = 0, OY = 0;   // scale and offset of the view on screen, set by layout()
  const screen = (X, Y) => { const [a, b] = iso(X, Y); return [OX + (a - bx0) * S, OY + (b - by0) * S]; };

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'pl-svg'); svg.setAttribute('aria-hidden', 'true');
  const grp = document.createElementNS(NS, 'g'), leads = document.createElementNS(NS, 'g'); leads.setAttribute('class', 'pl-leads');
  const mk = (d, cls) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('class', cls); e.setAttribute('vector-effect', 'non-scaling-stroke'); return e; };
  // The rooms as floor areas, in plan units under the same isometric map.
  const areas = document.createElementNS(NS, 'g'); areas.setAttribute('class', 'pl-areas'); areas.setAttribute('transform', `matrix(${C} 0.5 ${-C} 0.5 0 0)`);
  areas.innerHTML = Object.entries(AREAS).map(([room, list]) => list.map((a) => (a.length === 3
    ? `<circle data-room="${room}" cx="${f1(u(a[1]) * w)}" cy="${f1(v(a[0]) * h)}" r="${f1(a[2] / (Z1 - Z0) * w)}"/>`
    : `<rect data-room="${room}" x="${f1(u(a[2]) * w)}" y="${f1(v(a[1]) * h)}" width="${f1((a[3] - a[2]) / (Z1 - Z0) * w)}" height="${f1((a[1] - a[0]) / (X1 - X0) * h)}"/>`)).join('')).join('');
  grp.append(areas, mk(floor, 'pl-floor'), mk(up, 'pl-up'), mk(top, 'pl-top-w')); svg.append(grp, leads);
  if (strokes) planStrokes.set(root, { group: grp, paths: [strokes.floor, strokes.up, strokes.top] });
  const names = document.createElement('ul'); names.className = 'pl-names';
  // Each name is a menu entry: its chapter's pages unfold under it and push the names below it down (open()).
  const nb = (x) => x.replace(/ (\S+)$/, '&nbsp;$1');
  names.innerHTML = ROOMS.map(([t, , , href, ch]) => `<li data-ch="${ch}"><a class="pl-name" href="${href}" data-ch="${ch}">${nb(t)}</a>`
    + ((subs[ch] || []).length ? `<div class="pl-sub"><div><div class="pl-pages">${subs[ch].map((it) => `<a href="${it.href}">${it.t}<span>${it.s}</span></a>`).join('')}</div></div></div>` : '') + '</li>').join('');
  root.append(svg, names);
  const links = [...names.querySelectorAll('.pl-name')];
  // Magnetic lean: the name under the hand leans a few pixels towards it and springs back when the hand leaves
  // (css: translate on .pl-name). Only the one name is touched, so it costs nothing on a weak laptop.
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    names.addEventListener('pointermove', (e) => {
      const a = e.target.closest('.pl-name'); if (!a) return;
      const r = a.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
      a.style.translate = `${(dx * 2 * LEAN).toFixed(1)}px ${(dy * 2 * LEAN * 0.6).toFixed(1)}px`;
    });
    names.addEventListener('pointerout', (e) => { const a = e.target.closest('.pl-name'); if (a && !(e.relatedTarget && a.contains(e.relatedTarget))) a.style.translate = ''; });
  }
  // Direct hover & click on the isometric SVG rooms themselves, plus subtle living pointer lean on the plan.
  const ROOM_TO_CH = {};
  for (const [ch, rlist] of Object.entries(LIVES)) for (const r of rlist) if (!ROOM_TO_CH[r]) ROOM_TO_CH[r] = ch;
  areas.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-room]');
    if (!t) return;
    const ch = ROOM_TO_CH[t.dataset.room];
    if (ch) {
      svg.classList.add('pl-alive');
      if (onRoom) onRoom(ch);
      if (!e.pointerType || e.pointerType === 'mouse') open(ch);
    }
  });
  areas.addEventListener('click', (e) => {
    const t = e.target.closest('[data-room]');
    if (!t) return;
    const ch = ROOM_TO_CH[t.dataset.room];
    const r = ROOMS.find((x) => x[4] === ch);
    if (r) { const a = links.find((l) => l.dataset.ch === ch); if (a) a.click(); }
  });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.addEventListener('pointermove', (e) => {
      const r = root.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      svg.style.transform = `perspective(1100px) rotateY(${(nx * 2.4).toFixed(2)}deg) rotateX(${(-ny * 1.8).toFixed(2)}deg) translate3d(${(nx * 4).toFixed(1)}px, ${(ny * 3).toFixed(1)}px, 0)`;
    });
    root.addEventListener('pointerleave', () => { svg.style.transform = ''; svg.classList.remove('pl-alive'); });
  }
  const room = (e) => e.target.closest('li[data-ch]');
  names.addEventListener('pointerover', (e) => { const li = room(e); if (li && onRoom) onRoom(li.dataset.ch); });
  names.addEventListener('focusin', (e) => { const li = room(e); if (li && onRoom) onRoom(li.dataset.ch); });
  // On a touch screen the first tap on a name opens its pages; the next one follows the link.
  names.addEventListener('click', (e) => {
    const a = e.target.closest('.pl-name'); if (!a || matchMedia('(hover: hover)').matches) return;
    const li = a.parentElement;
    if (!li.classList.contains('open')) { e.preventDefault(); if (onRoom) onRoom(a.dataset.ch); open(li); }
  });
  // With a mouse the pages pop out on hover: a short wait, so a hand crossing other names on its way to the pages
  // does not switch them; leaving the names (and their pages) closes them.
  let hoverT = 0;
  names.addEventListener('pointerover', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const li = e.target.closest('li[data-ch]'); if (!li) return;
    clearTimeout(hoverT); hoverT = setTimeout(() => open(li), li === openEl ? 0 : 140);
  });
  names.addEventListener('pointerleave', (e) => { if (e.pointerType && e.pointerType !== 'mouse') return; clearTimeout(hoverT); hoverT = setTimeout(() => open(null), 350); });
  names.addEventListener('focusin', (e) => { const li = e.target.closest('li[data-ch]'); if (li) open(li); });

  // Fit the model to the box, then the names on its right, in the order the rooms come from top to bottom, each
  // leader going straight down or up from its room, then level. The names never touch each other or anything outside
  // the box: every name keeps its own height plus AIR to the next, and the column keeps room for the tallest list of
  // pages to unfold under any name. When one column cannot hold that, the names take two columns (then three), and the
  // model gives up the width.
  // a name's height (24 px line, 2 px padding each side), the air round it, and how much it grows under the hand (css)
  const LH = 28, AIR = 16, GROW = 1.42, LEAN = 6;   // LEAN: px a name leans towards the hand
  let placed = [], openEl = null, cols = 1, rows = 1, gap = 0;
  function layout(RW, RH, minY = 0) {   // minY: the names start no higher than this (air under the introduction)
    const items = links.map((a) => a.parentElement), n = items.length;
    const wid = items.map((li) => Math.ceil(li.firstElementChild.offsetWidth * GROW + LEAN));   // room for a name grown under the hand
    // The pages pop out to the right of all the names (place()): their widest list is kept free there, once.
    const PW = Math.max(0, ...items.map((li) => { const u = li.querySelector('.pl-pages'); return u ? u.scrollWidth : 0; })), sub = 0;
    const top = Math.max(minY, AIR), bottom = RH - AIR;
    let S0 = 0, colW = [];
    for (cols = 1; cols <= 3; cols++) {
      rows = Math.ceil(n / cols);
      colW = Array.from({ length: cols }, (_, k) => Math.max(...wid.slice(k * rows, (k + 1) * rows)));
      const COL = colW.reduce((m, w) => m + w + 32, 0) + (PW ? PW + 24 : 0);   // the pages: 24 px of air, then the list
      S0 = Math.min((RW - COL) / (bx1 - bx0), (RH - 24) / (by1 - by0));
      if ((rows - 1 + (cols - 1) / 2) * (LH + AIR) + LH + sub <= bottom - top || cols === 3) break;
    }
    // Narrow panes already list the six chapters above the drawing. When their
    // second set of labels is hidden, centre the model across the full plate.
    const bare = !names.getClientRects().length;
    if (bare) S0 = Math.min((RW - 24) / (bx1 - bx0), (RH - 24) / (by1 - by0));
    else S0 = Math.min(S0, (RH - top + 24) / (by1 - by0));  // clear the introduction on wide, shallow screens
    S = Math.max(S0, 0.01);
    OX = bare ? (RW - (bx1 - bx0) * S) / 2 : 0;
    const spare = RH - (by1 - by0) * S;
    OY = bare ? spare / 2 : spare - 32;
    grp.setAttribute('transform', `matrix(${S} 0 0 ${S} ${OX - bx0 * S} ${OY - by0 * S})`);
    const list = ROOMS.map(([, [x, z]], i) => { const [ax, ay] = screen(...P(x, z)); return { el: items[i], ax, ay }; }).sort((p, q) => p.ay - q.ay);
    // Spread each column evenly down the model's height, then pull it inside the box with room for the pages to open.
    // A second column stands half a step lower, so its leaders pass between the names of the first.
    const H = (by1 - by0) * S, span = rows - 1 + (cols - 1) / 2, last = bottom - LH - sub;
    gap = Math.max(LH + AIR, Math.min(H / rows, (last - top) / Math.max(span, 1)));
    let y0 = OY + H / 2 - gap * span / 2 - LH / 2;
    if (y0 + gap * span > last) gap = Math.max(LH + AIR, (last - Math.max(top, y0)) / Math.max(span, 1));
    y0 = Math.min(Math.max(y0, top), last - gap * span);
    const x = (bx1 - bx0) * S + 20;
    placed = list.map((o, i) => {
      const k = Math.floor(i / rows), cx = x + colW.slice(0, k).reduce((m, w) => m + w + 32, 0);
      o.el.className = 'pl-right'; o.el.style.left = `${cx}px`;
      return { ...o, k, row: i % rows, cx, y: y0 + ((i % rows) + k / 2) * gap };
    });
    right = x + colW.reduce((m, w) => m + w + 32, 0); boxH = RH; boxTop = top;
    place(true);
  }
  let right = 0, boxH = 0, boxTop = 0;
  // The names stay where they are; the open one's pages pop out to the right of all the names, level with it and kept
  // inside the box, so nothing moves under the hand.
  function place(layoutChanged = false) {
    const at = placed.find((o) => o.el === openEl);
    placed.forEach((o) => {
      o.el.classList.toggle('open', o === at);
      o.el.style.top = `${o.y}px`;
      const sub = o.el.querySelector('.pl-sub');
      if (sub && o === at) { const h = sub.scrollHeight; sub.style.left = `${right - o.cx}px`; sub.style.top = `${Math.max(boxTop - o.y, Math.min(0, boxH - AIR - o.y - h))}px`; }
    });
    // Opening a submenu leaves the names in place. flash() already updates their highlights.
    if (!layoutChanged) return;
    // The leaders follow the names while they slide (css: top 0.35 s), drawn from where each name stands this frame.
    // A leader that would pass through the open pages steps back while they are open.
    const draw = () => { leads.innerHTML = placed.map((o) => {
      const y = o.el.offsetTop + LH / 2;
      const ch = o.el.dataset.ch || '';
      const lit = activeCh && activeCh === ch ? ' class="lit"' : '';
      return `<g data-ch="${ch}"${lit}><path d="M${f1(o.ax)} ${f1(o.ay)}V${f1(y)}H${f1(o.cx - 4)}"/><circle cx="${f1(o.ax)}" cy="${f1(o.ay)}" r="${lit ? '3.4' : '2.5'}"/></g>`;
    }).join(''); };
    const end = performance.now() + (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450);
    cancelAnimationFrame(sliding);
    const step = () => { draw(); if (performance.now() < end) sliding = requestAnimationFrame(step); };
    step();
  }
  let sliding = 0, activeCh = null;
  // Opens one room's pages under its name (null closes them).
  function open(el) {
    const next = typeof el === 'string' ? placed.find((o) => o.el.dataset.ch === el)?.el || null : el || null;
    if (next === openEl) return;
    openEl = next; place();
  }
  // A chapter's rooms light up in its colour, breathing gently, and their names & leaders glow with them.
  function flash(ch, tint) {
    activeCh = ch;
    const rooms = LIVES[ch] || [];
    root.style.setProperty('--pl-tint', `var(--tint-${tint})`);
    svg.classList.add('pl-alive');
    areas.querySelectorAll('[data-room]').forEach((n) => { n.classList.remove('lit'); if (rooms.includes(n.dataset.room)) { void n.getBBox(); n.classList.add('lit'); } });
    links.forEach((a, i) => a.classList.toggle('lit', ROOMS[i][4] === ch));
    leads.querySelectorAll('g[data-ch]').forEach((g) => {
      const on = g.dataset.ch === ch;
      g.classList.toggle('lit', on);
      const c = g.querySelector('circle'); if (c) c.setAttribute('r', on ? '3.4' : '2.5');
    });
  }
  // Where a chapter's figure rises from: the middle of its rooms on screen, as a fraction of the drawing's box.
  function anchor(ch) {
    const rooms = LIVES[ch] || [], pts = [];
    rooms.forEach((r) => AREAS[r].forEach((a) => pts.push(a.length === 3 ? [a[0], a[1]] : [(a[0] + a[1]) / 2, (a[2] + a[3]) / 2])));
    if (!pts.length) return [0.5, 0.7];
    const [x, z] = pts.reduce((m, q) => [m[0] + q[0] / pts.length, m[1] + q[1] / pts.length], [0, 0]);
    const [sx, sy] = screen(...P(x, z));
    return [sx / root.clientWidth, sy / root.clientHeight];
  }
  const unflash = () => {
    activeCh = null;
    svg.classList.remove('pl-alive');
    areas.querySelectorAll('.lit').forEach((n) => n.classList.remove('lit'));
    links.forEach((a) => a.classList.remove('lit'));
    leads.querySelectorAll('g.lit').forEach((g) => { g.classList.remove('lit'); const c = g.querySelector('circle'); if (c) c.setAttribute('r', '2.5'); });
  };
  return { pic, layout, links, flash, unflash, anchor, open };
}
// Je suis le spectre d'une rose que tu portais hier au bal.
