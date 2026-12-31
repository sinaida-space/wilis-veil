// Ballet 101 as an evening (comment 89): the Salle Le Peletier in points (js/peletier.js, tour mode) stays behind the
// page while the steps scroll over it. The page is a poster in four fields: the title up the left edge, the contents
// beside it, the hall in its own field to their right, and the text of each step in the band below. The drawing never
// enters the text: the canvas is masked to its field and the camera frames the hall inside it.
// As the evening goes on, the camera walks round the building, and the hall rises from its drawn plan to a theatre
// standing in points of light. Each step lights its room. Each block's row of notes turns sideways with the scroll,
// in the direction of reading, and ends at the block's own left edge. Text gathers out of points as it comes in and
// goes back into points as it leaves. No WebGL or reduced motion: everything still reads.
const steps = [...document.querySelectorAll('.ev-step')];
const codas = [...document.querySelectorAll('.ev-coda')];
const blocks0 = [...steps, ...codas];
const ev = document.querySelector('.ev');
const stepsOl = document.querySelector('.ev-steps');
const house = document.querySelector('.ev-house');
const houseIn = house && house.querySelector('.ev-house-in');
const pelRoot = document.querySelector('.ev-pel');
const title = document.querySelector('.b101-title');
const toc = document.querySelector('.b101-toc');
const tocItems = toc ? [...toc.querySelectorAll('li')] : [];
const top = document.querySelector('.wv-top');
const foot = document.querySelector('.study-reader, .wv-foot');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px), (orientation: portrait)');
const light = () => { try { return localStorage.getItem('wv-graphics') === 'light'; } catch (e) { return false; } };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => v * v * (3 - 2 * v);

// The hall loads only on a page that has one (From the other side shares this script without it).
let pel = null;
if (pelRoot) {
  try { const { initPeletier } = await import('./peletier.js'); pel = initPeletier({ isLight: light, isReduced: () => reduce.matches, tour: true }); } catch (e) { pel = null; }
}

// The step nearest the band is the one on stage: its room is lit.
let cur = null;
const show = (li) => {
  if (!pel || li === cur) return; cur = li;
  pel.tourTo(li.dataset.cam, li.dataset.sec);
};
if (pel && steps.length) {
  show(steps[0]);
  new IntersectionObserver((es) => { evSeen = es[0].isIntersecting; run(); }).observe(ev);
  document.addEventListener('visibilitychange', () => {
    run();
    if (!document.hidden && inHouse && !reduce.matches && !spinRaf) { idleAt = performance.now(); spinRaf = requestAnimationFrame(spin); }
  });
}

// The hall draws only while some of it shows: not off screen, and not while a river on black covers it whole.
let evSeen = true, covered = false, running = null;
function run() {
  if (!pel) return;
  const on = evSeen && !covered && !document.hidden;
  if (on !== running) { running = on; pel.tourOn(on); }
}

// The slight checkerboard: every other step one step to the right.
steps.forEach((li, i) => li.style.setProperty('--x', i % 2));

// Each block: its pin, its row, how far the row travels (until the last note stands at the block's left edge).
const blocks = blocks0.map((el, i) => ({
  el, i, coda: el.classList.contains('ev-coda'), flat: el.classList.contains('ev-flat'), pin: el.querySelector('.ev-pin'),
  track: el.querySelector('.ev-track, .ev-ctrack'), row: el.querySelector('.ev-row, .ev-river'),
  items: [...el.querySelectorAll('.dot-in')], dist: 0, stick: 0, dwell: 0,
}));
const probe = document.createElement('div');
probe.style.cssText = 'position:absolute;top:0;left:0;visibility:hidden;width:var(--L);height:var(--rail);pointer-events:none';
document.body.append(probe);

const AIR = 24;   // the clear space between the hall and the text under it
let vw = innerWidth, vh = innerHeight, fy = 0, fx = 0, headH = 0, stripH = 0, frameBox = null, fyT = null, fyRaf = 0;
// The hall's field follows the step on stage: its lower edge eases to the top of that step's text, and the camera
// reframes the hall inside it.
function field(target) {
  fyT = target;
  if (!fy || reduce.matches) fy = target;
  const tick = () => {
    fyRaf = 0;
    fy += (fyT - fy) * 0.12; if (Math.abs(fyT - fy) < 0.5) fy = fyT;
    if (pelRoot) pelRoot.style.setProperty('--fy', `${fy.toFixed(1)}px`);
    if (pel && pel.tourView && frameBox) {
      const { x0, x1, y0 } = frameBox;
      pel.tourView({ sx: (x0 + x1) / vw - 1, sy: 1 - (y0 + fy) / vh - 0.25 * Math.max(1, fy - y0) / vh, k: Math.min((x1 - x0) / vw, Math.max(1, fy - y0) / vh) * 0.9 });
    }
    if (fy !== fyT) fyRaf = requestAnimationFrame(tick);
  };
  if (!fyRaf) tick();
}
function measure() {
  vw = innerWidth; vh = innerHeight;
  headH = top && getComputedStyle(top).position === 'sticky' ? top.getBoundingClientRect().height : 0;
  const L = probe.getBoundingClientRect().width, rail = probe.getBoundingClientRect().height;
  const h1 = document.querySelector('.ev-h1');
  const evMain = document.querySelector('.ev-main');
  if (evMain) evMain.style.minHeight = '';
  if (h1 && toc && !narrow.matches) toc.style.setProperty('--top0', `${Math.round(h1.getBoundingClientRect().bottom + scrollY + 24)}px`);
  if (toc && evMain) {
    if (narrow.matches) {
      const prevRail = toc.classList.contains('rail');
      toc.classList.remove('rail');
      evMain.style.minHeight = `${Math.ceil(evMain.offsetHeight)}px`;
      toc.classList.toggle('rail', prevRail);
    } else if (!pelRoot) {
      const prevRail = toc.classList.contains('rail');
      const prevT = toc.style.getPropertyValue('--t');
      toc.classList.remove('rail');
      toc.style.setProperty('--t', '0');
      evMain.style.minHeight = `${Math.ceil(toc.getBoundingClientRect().bottom + scrollY + 24)}px`;
      toc.classList.toggle('rail', prevRail);
      if (prevT) toc.style.setProperty('--t', prevT); else toc.style.removeProperty('--t');
    }
  }
  const gutter = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gutter')) || 24;
  for (const b of blocks) {
    b.el.style.height = 'auto'; if (!b.flat) b.pin.style.position = 'static';
    if (b.row) b.row.style.transform = 'none';
  }
  stripH = narrow.matches ? 48 : 0;
  fx = narrow.matches ? 0 : Math.round(L + rail + gutter * 2);
  frameBox = { x0: narrow.matches ? L : fx, x1: vw - gutter, y0: headH + stripH + 8 };
  if (pelRoot) pelRoot.style.setProperty('--fx', `${fx}px`);
  const dwell = Math.round(vh * (reduce.matches ? 0.05 : 0.12));
  for (const b of blocks) {
    if (b.flat) { b.fy = b.stick = Math.round(headH + stripH + vh * 0.12); b.dist = 0; b.el.style.marginBottom = `${Math.round(vh * 0.06)}px`; continue; }   // a still block scrolls as it is
    const h = b.pin.offsetHeight;
    const last = b.row && b.row.lastElementChild;
    b.dist = last ? last.offsetLeft : 0;
    b.dwell = dwell;
    // Each step gives the hall the field its text leaves free above it; the rivers, with no hall, sit in the middle.
    // Without the hall the band starts under the page head, so the text sits high with air above it.
    b.fy = pelRoot ? Math.round(clamp(vh - h - AIR, Math.max(headH + stripH + 120, vh * 0.2), vh * 0.55)) : Math.round(Math.max(headH + stripH + 120, Math.min(vh * 0.2, vh - h - 8)));
    b.stick = b.coda ? Math.round(Math.max(headH + stripH + 16, Math.min((vh - h) / 2, vh - h))) : Math.round(Math.max(headH + stripH, Math.min(b.fy + (pelRoot ? AIR : 8), vh - h)));
    if (pelRoot && !b.coda) b.fy = Math.min(b.fy, b.stick - AIR);   // a tall text takes its room from the hall
    b.pin.style.position = ''; b.pin.style.top = `${b.stick}px`;
    b.el.style.height = `${h + dwell * 2 + b.dist}px`;
    b.el.style.marginBottom = `${Math.round(vh * 0.06)}px`;
  }
  // The first text waits below the hall's field, where it will stand once the hall reaches the top of the screen.
  if (pelRoot && stepsOl && blocks[0] && !blocks[0].coda) stepsOl.style.paddingTop = `${blocks[0].stick}px`;
  onStage = -2; fyT = null;   // the next frame sets the field, even before the first step is on stage
  frame();
}

// --a runs 0 to 1 as an element comes in from the right or from below, and back to 0 as it leaves on the left, under
// the block's edge, or up into the hall's field.
const setA = (el, a) => {
  a = reduce.matches ? 1 : clamp(a);
  const r = Math.round(a * 50) / 50;
  if (el._a === r) return; el._a = r;
  el.style.setProperty('--a', r);
  el.classList.toggle('whole', r >= 1);
};

let ticking = false, onStage = -1;
function frame() {
  ticking = false;
  for (const b of blocks) {
    const r = b.el.getBoundingClientRect();
    if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) continue;
    const p = b.dist > 0 ? clamp((b.stick - r.top - b.dwell) / b.dist) : 0;
    if (b.row) b.row.style.transform = `translate3d(${(-p * b.dist).toFixed(1)}px, 0, 0)`;
    const edge = b.track ? b.track.getBoundingClientRect().left : 0;
    for (const el of b.items) {
      const e = el.getBoundingClientRect();
      const inRow = el.parentElement === b.row;
      const fromRight = (vw - e.left) / (vw * 0.2);
      const fromLeft = inRow ? 1 - (edge - e.left) / (e.width * 0.35) : 9;   // a note dissolves as it slides under the edge
      const fromBelow = (vh - e.top) / (vh * 0.18);
      const fromAbove = b.coda ? (e.bottom - headH) / (vh * 0.15) : pelRoot && !b.flat ? (e.top - (b.fy - 16)) / (16 + AIR) : (e.top - (b.fy - 120)) / 100;
      setA(el, Math.min(fromRight, fromLeft, fromBelow, fromAbove));
    }
  }
  // The block on stage: the one whose band holds the line just under the hall.
  let k = -1;
  for (const b of blocks) if (b.el.getBoundingClientRect().top <= b.stick + 40) k = b.i;
  if (k !== onStage && !inHouse) {
    onStage = k;
    const id = k >= 0 ? `#${blocks[k].el.id}` : '';
    tocItems.forEach((li) => { const on = !!id && li.querySelector('a').getAttribute('href') === id; li.classList.toggle('on', on); const a = li.querySelector('a'); if (on) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    const b = blocks[k];
    if (b && !b.coda) show(b.el);
    const f = b && !b.coda ? b : blocks[0];
    if (f && f.fy !== fyT) field(f.fy);
  }
  // The next text pushes the hall's lower edge up as it comes in, so the two never meet.
  const next = pelRoot && !inHouse && blocks[k + 1];
  if (next && !next.coda && frameBox) {
    const room = Math.max(frameBox.y0, Math.round(next.pin.getBoundingClientRect().top - pelRoot.getBoundingClientRect().top - AIR));
    if (room < fy) { fy = room; field(room); } else if (fyT < blocks[Math.max(k, 0)].fy) field(Math.min(room, blocks[Math.max(k, 0)].fy));
  }
  // The contents slide from the poster column into the rail as the evening starts.
  if (toc && ev) {
    const evRect = ev.getBoundingClientRect();
    const evTop = evRect.top + scrollY;
    const t = narrow.matches
      ? (reduce.matches ? (evRect.top <= vh * 0.25 ? 1 : 0) : smooth(clamp(1 - evRect.top / Math.max(1, vh * 0.35))))
      : (reduce.matches ? (scrollY > 8 ? 1 : 0) : smooth(clamp(scrollY / Math.max(1, evTop * 0.85))));
    toc.style.setProperty('--t', t.toFixed(3));
    toc.classList.toggle('rail', t > 0.6);
    // The hall shows under the opening contents while it stands clear of them, goes dark as they slide across it and
    // comes up again once they have stepped aside.
    // With too little height left for it the hall goes dark.
    const seen = inHouse || !frameBox ? 1 : clamp((fyT - frameBox.y0 - 48) / 48);
    if (pelRoot) pelRoot.style.opacity = (seen * Math.max(clamp((t - 0.5) * 2), t < 0.5 && toc.getBoundingClientRect().bottom + AIR <= evRect.top ? 1 : 0)).toFixed(3);
  }
  // The camera walks round the hall through the evening, and the hall rises from its plan.
  if (pel && pel.tourView && stepsOl) {
    const r = stepsOl.getBoundingClientRect(), q = clamp(-r.top / Math.max(1, r.height - vh));
    pel.tourView(reduce.matches ? { yaw: userYaw, tilt: userTilt, rise: 1 } : { yaw: -0.55 + 1.25 * q + userYaw, tilt: userTilt, rise: 0.3 + 0.7 * smooth(clamp(q * 1.4)) });
  }
  covered = codas.some((c) => { const r = c.getBoundingClientRect(); return r.top <= 0 && r.bottom >= vh; });
  run();
  houseFrame();
  // The title and the contents leave before the footer arrives.
  const off = foot && foot.getBoundingClientRect().top < vh * 1.1;
  // On a phone the rail is one line over the page; a still block (a poster grid) scrolls under it, so it steps away.
  const under = narrow.matches && blocks.some((b) => b.flat && b.el.getBoundingClientRect().top < vh * 0.4 && b.el.getBoundingClientRect().bottom > 0);
  if (title) title.classList.toggle('off', off || inHouse);
  if (toc) toc.classList.toggle('off', off || under || inHouse);
  if (pelRoot && !house) pelRoot.classList.toggle('off', !!off);
}

// Drag directly in the upper 3D hall field to turn the building with mouse or touch (zero idle movement).
if (pelRoot && ev) {
  let hallDrag = null;
  ev.addEventListener('pointerdown', (e) => {
    if (inHouse || e.button > 0 || e.target.closest('a, button, summary, details, input')) return;
    const lim = fy || vh * 0.45;
    if (e.clientY > lim || e.clientX < fx) return;
    hallDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: userYaw, tilt: userTilt };
    ev.classList.add('turning');
  });
  addEventListener('pointermove', (e) => {
    if (!hallDrag || e.pointerId !== hallDrag.id) return;
    userYaw = hallDrag.yaw + (e.clientX - hallDrag.x) * 0.008;
    userTilt = clamp(hallDrag.tilt + (e.clientY - hallDrag.y) * 0.004, -0.35, 0.5);
    if (pel && pel.tourView && stepsOl) {
      const r = stepsOl.getBoundingClientRect(), q = clamp(-r.top / Math.max(1, r.height - vh));
      pel.tourView({ yaw: (reduce.matches ? 0 : -0.55 + 1.25 * q) + userYaw, tilt: userTilt, hand: true });
    }
  });
  const endHallDrag = (e) => {
    if (!hallDrag || e.pointerId !== hallDrag.id) return;
    hallDrag = null;
    ev.classList.remove('turning');
    if (pel && pel.tourView) pel.tourView({ hand: false });
  };
  addEventListener('pointerup', endHallDrag);
  addEventListener('pointercancel', endHallDrag);
}

// The house at the end of the evening: past the rivers the hall stands whole across the page, the camera far off,
// and the rooms are named below it. A name lights its room on hover or focus; a click keeps the light on and opens
// what the guide said about the room and where the site goes deeper.
let inHouse = false, picked = null, userYaw = 0, userTilt = 0;
const veil = house && house.querySelector('.hz-veil');
function houseFrame() {
  if (!pel || !house || !pel.tourLight) return;
  const r = house.getBoundingClientRect();
  const on = r.top < vh && r.bottom > vh * 0.3;
  if (on !== inHouse) {
    inHouse = on;
    pelRoot.classList.toggle('house', on);
    tocItems.forEach((li) => { const a = li.querySelector('a'), me = a.getAttribute('href') === '#b101-house'; if (on) { li.classList.toggle('on', me); if (me) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); } });
    house.classList.toggle('live', on);
    if (on) { cur = null; pel.tourTo('house', picked); if (!tagRaf) tagRaf = requestAnimationFrame(placeTags); if (!reduce.matches && !spinRaf) { idleAt = performance.now(); spinRaf = requestAnimationFrame(spin); } }
    else { pel.tourHot(null); userTilt = 0; pel.tourView({ tilt: 0, hand: false }); pelRoot.style.setProperty('--fx', `${fx}px`); onStage = -1; fyT = null; requestAnimationFrame(frame); }
  }
  if (!inHouse) { if (pel.tourView) pel.tourView({ gather: 1 }); return; }
  // The cloud gathers as the house comes up the screen: scattered when its top enters, whole when it reaches the top.
  const g = smooth(clamp((vh - r.top) / (vh * 0.85)));
  pel.tourView({ gather: g });
  if (veil) veil.style.opacity = clamp(r.top / (vh * 0.25)).toFixed(3);   // a soft edge under the last river, gone once the house is up
  if (tagBox) { tagBox.style.opacity = clamp((g - 0.85) / 0.15).toFixed(3); tagBox.style.visibility = g > 0.85 ? '' : 'hidden'; tagBox.classList.toggle('in', g > 0.97); }
  const y0 = headH + stripH + 8;
  const top = Math.round(clamp(houseIn.getBoundingClientRect().top, y0 + 120, vh - 8));
  fy = fyT = top;
  pelRoot.style.setProperty('--fx', '0px');
  pelRoot.style.setProperty('--fy', `${top}px`);
  const gutter = frameBox ? vw - frameBox.x1 : 24;
  pel.tourView({ sx: 0, sy: 1 - top / vh - 0.25 * (top - y0) / vh, k: Math.min(0.9 * vw / ((narrow.matches ? 1.8 : 2.5) * vh), (top - y0) / vh * 0.8) });   // the house is about 2.5 times as wide as k * the height: it fits the width, or the field's height
}
// The rooms on callouts, as on the contents page: a dot on the room, a leader up to its name. Each name is a button;
// the building itself answers too, the nearest room to the pointer lighting up.
const ROOMS = [
  ['rue', 'Rue Le Peletier', [0, 4, -38], 34], ['archive', 'Archive', [-20, 12, -27], 52], ['auditorium', 'Auditorium', [0, 10, -4], 70],
  ['pit', 'Orchestra pit', [0, 1.5, 7], 30], ['act1', 'Act I', [0, 5, 18], 54], ['backstage', 'Backstage', [0, 22, 25], 40],
  ['act2', 'Act II', [0, 5, 32], 84], ['foyer', 'Foyer de la danse', [0, 5, 45.5], 46],
];
const tagBox = house && house.querySelector('.hz-tags');
const SVGNS = 'http://www.w3.org/2000/svg';
const leads = tagBox ? document.createElementNS(SVGNS, 'svg') : null;
const tags = !tagBox ? [] : ROOMS.map(([sec, name, p, lift]) => {
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'hz-t'; el.textContent = name; el.dataset.sec = sec;
  el.setAttribute('aria-expanded', 'false'); el.setAttribute('aria-controls', `hz-${sec}`);
  const ln = document.createElementNS(SVGNS, 'line'), dot = document.createElementNS(SVGNS, 'circle');
  dot.setAttribute('r', '2.5'); leads.append(ln, dot); tagBox.append(el);
  const i = ROOMS.findIndex((r) => r[0] === sec); [el, ln, dot].forEach((n) => n.style.setProperty('--i', i));
  return { sec, p, lift, el, ln, dot, at: null };
});
if (leads) tagBox.prepend(leads);
let tagRaf = 0;
// Each name hangs over its own room on a short upright leader, like the annotations of an architect's drawing. The
// leaders differ in length, so neighbouring names stand at different heights; the name turns with its room and eases
// after it, and only flips below the room when the room comes too close to the top of the page.
function placeTags() {
  tagRaf = 0;
  if (!inHouse || !pel || !pel.tourProject) return;
  const off = pelRoot.getBoundingClientRect().top;   // the hall leaves the screen with the end of the page
  const hr = house.getBoundingClientRect(), y0 = headH + stripH + 12, gutter = 12, gap = 4;
  const limit = (houseIn ? houseIn.getBoundingClientRect().top : vh) - 8, scale = narrow.matches ? 0.6 : 1;
  const ease = reduce.matches ? 1 : 0.22;
  for (const t of tags) {
    const a = pel.tourProject(t.p);
    t.at = a ? [a[0], a[1] + off] : null;
    const vis = !!t.at && t.at[1] > y0 && t.at[1] < vh - 8 && t.at[0] > 0 && t.at[0] < vw;   // on screen, even low over the caption
    t.el.hidden = !vis; t.ln.style.display = t.dot.style.display = vis ? '' : 'none';
    if (!vis) { t.cur = null; continue; }
    t.w = t.el.offsetWidth; t.h = t.el.offsetHeight;
    const len = t.lift * scale;
    // Up unless the name would meet the header; back up only once there is clear room again (no flicker at the edge).
    const upRoom = t.at[1] - len - t.h - gap - y0;
    if (t.down == null) t.down = upRoom < 0;
    else if (t.down && upRoom > 12) t.down = false;
    else if (!t.down && upRoom < 0) t.down = true;
    t.tx = Math.min(Math.max(t.at[0] - t.w / 2, gutter), vw - gutter - t.w);
    t.ty = t.down ? t.at[1] + len + gap : t.at[1] - len - gap - t.h;
  }
  // Two names that would touch: the later one steps further out along its own leader, so neither covers the other.
  const shown = tags.filter((t) => t.at && !t.el.hidden), placed = [], m = 6;
  const hit = (t) => placed.find((a) => t.tx < a.tx + a.w + m && a.tx < t.tx + t.w + m && t.ty < a.ty + a.h + m && a.ty < t.ty + t.h + m);
  for (const t of shown) {
    for (let n = 0, a; n < placed.length && (a = hit(t)); n++) t.ty = t.down ? a.ty + a.h + m : a.ty - t.h - m;
    placed.push(t);
  }
  for (const t of shown) {
    const tx = t.tx, ty = t.ty;
    if (!t.cur) t.cur = [tx, ty];
    t.cur[0] += (tx - t.cur[0]) * ease; t.cur[1] += (ty - t.cur[1]) * ease;
    const [x, y] = t.cur;
    t.el.style.transform = `translate(${x.toFixed(1)}px, ${(y - hr.top).toFixed(1)}px)`;
    const lx = Math.min(Math.max(t.at[0], x + 6), x + t.w - 6), ly = t.down ? y - gap : y + t.h + gap;
    t.ln.setAttribute('x1', t.at[0]); t.ln.setAttribute('y1', t.at[1] - hr.top); t.ln.setAttribute('x2', lx); t.ln.setAttribute('y2', ly - hr.top);
    t.dot.setAttribute('cx', t.at[0]); t.dot.setAttribute('cy', t.at[1] - hr.top);
  }
  tagRaf = requestAnimationFrame(placeTags);   // the camera eases and turns: the names follow it while the house is on screen
}
const hotTag = (sec) => { tags.forEach((t) => t.el.classList.toggle('hot', t.sec === sec)); if (pel && pel.tourHot) pel.tourHot(sec); };
function pick(sec) {
  const open = !!sec && picked !== sec;
  picked = open ? sec : null;
  for (const t of tags) { const on = t.sec === picked; t.el.setAttribute('aria-expanded', String(on)); const pn = document.getElementById(`hz-${t.sec}`); if (pn) pn.hidden = !on; }
  if (pel && pel.tourLight) pel.tourLight(picked);
  requestAnimationFrame(frame);
  if (picked) { const pn = document.getElementById(`hz-${picked}`); requestAnimationFrame(() => pn.scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' })); }
}
tags.forEach((t) => {
  t.el.addEventListener('pointerenter', () => hotTag(t.sec)); t.el.addEventListener('pointerleave', () => hotTag(null));
  t.el.addEventListener('focus', () => hotTag(t.sec)); t.el.addEventListener('blur', () => hotTag(null));
  t.el.addEventListener('click', () => pick(t.sec));
});
// The building itself: the room whose point lies nearest the pointer, within reach, above the text.
const nearest = (x, y) => {
  let best = null, d0 = narrow.matches ? 56 : 80;
  for (const t of tags) { if (!t.at || t.el.hidden) continue; const d = Math.hypot(t.at[0] - x, t.at[1] - y); if (d < d0) { d0 = d; best = t.sec; } }
  return best;
};
const onBuilding = (e) => inHouse && !e.target.closest('.ev-house-in, .hz-t') && e.clientY < (houseIn ? houseIn.getBoundingClientRect().top : vh);
// Turn the house by hand: a drag turns it round and tilts it (a finger only turns it, so the page still scrolls),
// a flick keeps it turning a while, and left alone it turns slowly by itself. A tap that did not move is still a tap.
let drag = null, dragged = false, vYaw = 0, vTilt = 0, idleAt = 0, spinRaf = 0, spinT = 0;
const steer = () => pel && pel.tourView && pel.tourView({ yaw: 0.7 + userYaw, tilt: userTilt, hand: true });
function spin(t) {
  spinRaf = 0;
  if (!inHouse || document.hidden) { spinT = 0; return; }
  const dt = spinT ? Math.min(0.05, (t - spinT) / 1000) : 0; spinT = t;
  if (!drag) {
    userYaw += vYaw; userTilt = Math.min(0.9, Math.max(-0.5, userTilt + vTilt));
    vYaw *= 0.94; vTilt *= 0.9;
    steer();
    if (Math.abs(vYaw) < 1e-4 && Math.abs(vTilt) < 1e-4) { spinT = 0; return; }
  }
  spinRaf = requestAnimationFrame(spin);
}
if (house) {
  house.addEventListener('pointerdown', (e) => { if (!onBuilding(e) || e.button > 0) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: 0, touch: e.pointerType === 'touch' }; dragged = false; vYaw = vTilt = 0; idleAt = performance.now(); });
  house.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = drag.touch ? 0 : e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved > 6) {
      if (!dragged) { dragged = true; try { house.setPointerCapture(drag.id); } catch (err) { /* already released */ } house.classList.add('turning'); }
      vYaw = dx * 0.006; vTilt = dy * 0.004; userYaw += vYaw; userTilt = Math.min(0.9, Math.max(-0.5, userTilt + vTilt));
      idleAt = performance.now(); steer();
    }
  });
  const end = () => { if (drag) { try { house.releasePointerCapture(drag.id); } catch (err) { /* not captured */ } } drag = null; idleAt = performance.now(); house.classList.remove('turning'); };
  house.addEventListener('pointerup', end); house.addEventListener('pointercancel', end);
}
if (house) {
  house.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const s = onBuilding(e) ? nearest(e.clientX, e.clientY) : null; house.classList.toggle('near', !!s); if (!e.target.closest('.hz-t')) hotTag(s); });
  house.addEventListener('pointerleave', () => { house.classList.remove('near'); hotTag(null); });
  house.addEventListener('click', (e) => { if (dragged) { dragged = false; return; } if (!onBuilding(e)) return; const s = nearest(e.clientX, e.clientY); if (s) pick(s); });
}

// The contents (and the house's own links back into the guide) jump to the start of a step, where its row has not
// turned yet.
const jump = (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const b = blocks.find((x) => `#${x.el.id}` === a.getAttribute('href')); if (!b) return;
  e.preventDefault();
  const y = b.el.getBoundingClientRect().top + scrollY - b.stick + 2;
  scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' });
  history.replaceState(null, '', a.getAttribute('href'));
  dispatchEvent(new Event('wv-address'));
  const h = b.el.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
};
if (toc) toc.addEventListener('click', jump);
if (house) house.addEventListener('click', (e) => { if (e.target.closest('.hz-p')) jump(e); });


addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
addEventListener('resize', () => requestAnimationFrame(measure));
narrow.addEventListener('change', measure);
// A poster field opened or closed: the blocks below move. The field stays where the reader clicked it.
document.addEventListener('toggle', (e) => {
  const el = e.target; if (!(el instanceof Element)) return;
  const y0 = el.getBoundingClientRect().top;
  requestAnimationFrame(() => { measure(); const dy = el.getBoundingClientRect().top - y0; if (Math.abs(dy) > 1) scrollBy(0, dy); });
}, true);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
addEventListener('load', measure);
measure();

// A poster field is a step in the browser history: opening one adds #its-id, Back closes it,
// Forward opens it again, and a link to #its-id opens it. A field the reader opens is brought into view.
const fields = [...document.querySelectorAll('.bbp > li[id] > details')];
let quiet = 0;
const bring = (li, smooth) => requestAnimationFrame(() => requestAnimationFrame(() => li.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' })));
const follow = () => {
  const li = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const d = li && fields.includes(li.firstElementChild) ? li.firstElementChild : null;
  if (!d && !(location.hash && li)) fields.forEach((f) => { if (f.open) { quiet++; f.open = false; } });
  if (d && !d.open) { quiet++; d.open = true; }
  if (d) { bring(li, false); setTimeout(() => bring(li, false), 600); }   // again once the pictures above have their size
};
fields.forEach((d) => d.addEventListener('toggle', () => {
  // a closed field folds back into the grid; keep it on screen
  if (!d.open && !fields.some((f) => f.open)) setTimeout(() => { const r = d.parentElement.getBoundingClientRect(); if (r.top < 80 || r.top > innerHeight - 120) d.parentElement.scrollIntoView({ block: 'center' }); }, 120);
  if (quiet) { quiet--; return; }
  const h = '#' + d.parentElement.id;
  if (d.open) {
    if (location.hash !== h) { history.pushState({ field: 1 }, '', h); dispatchEvent(new Event('wv-address')); }
    bring(d.parentElement, true);
  }
  else if (location.hash === h && !fields.some((f) => f.open)) {
    if (history.state && history.state.field) history.back();
    else { history.replaceState(null, '', location.pathname + location.search); dispatchEvent(new Event('wv-address')); }
  }
}));
addEventListener('popstate', follow);
if (fields.length) {
  history.scrollRestoration = 'manual';
  // The asynchronous house import can finish after the load event.
  if (location.hash) {
    if (document.readyState === 'complete') follow();
    else addEventListener('load', follow, { once: true });
  }
}

// A sentence never runs from one column of a field's text into the next.
import('./dither.js').catch(() => {});
import('./sentence-columns.js').then((m) => m.sentenceColumns([...document.querySelectorAll('.bbp-text')])).catch(() => {});

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
