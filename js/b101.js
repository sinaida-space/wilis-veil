// The scroll theatre of Ballet 101, the orchestra pit and the auditorium: the Salle Le Peletier in points
// (js/peletier.js) keeps its own field while the steps pass below it one at a time and the camera walks the building.
// No WebGL or reduced motion: everything still reads.
const steps = [...document.querySelectorAll('.ev-step')];
const codas = [...document.querySelectorAll('.ev-coda')];
const blocks0 = [...steps, ...codas];
const ev = document.querySelector('.ev');
const house = document.querySelector('.ev-house');
const pelRoot = document.querySelector('.ev-pel');
const title = document.querySelector('.b101-title');
const toc = document.querySelector('.b101-toc');
const top = document.querySelector('.wv-top');
const foot = document.querySelector('.study-reader, .wv-foot');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px), (orientation: portrait)');
const light = () => { try { return localStorage.getItem('wv-graphics') === 'light'; } catch (e) { return false; } };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => v * v * (3 - 2 * v);

const ballet = document.body.classList.contains('ballet-tour');
let pel = null;
if (pelRoot) {
  try { const { initPeletier } = await import('./peletier.js'); pel = initPeletier({ isLight: light, isReduced: () => reduce.matches, tour: true, ballet }); } catch (e) { pel = null; }
}

startGuide();

// Absolute poses. Positive warmth is gaslight, zero is white, negative is silver.
function startGuide() {
  const pose = (cam, yaw, tilt = 0, warmth = 1, zoom = 1, rise = 1, room = cam, sight = 0) =>
    ({ cam, yaw, tilt: tilt - 0.1 * rise * (1 - sight), warmth, zoom, rise, room, sight });
  const street = pose('rue', -0.55);
  const village = pose('act1', -0.34);
  const wings = pose('backstage', -0.12);
  const moon = pose('act2', 0.18, 0, -1);
  const bows = pose('bows', 0.24, 0, 0.65, 1, 1, 'auditorium');
  const whole = pose('house', 0.7, 0, 0, 1, 1, null);
  const page = document.body.dataset.tour || (document.body.classList.contains('pauditorium') ? 'auditorium' : document.getElementById('pit-steps') ? 'pit' : 'ballet');
  const CUES = {
    ballet: {
      what: [street],
      french: [pose('rue', -0.65)],
      seat: [pose('auditorium', -0.69, 0.36, 0.8, 1.15), pose('auditorium', -0.69, -0.16, 0.8, 1.15, 1, 'auditorium', 1)],
      watch: [pose('auditorium', -0.63, -0.16, 0.8, 1.18, 1, 'auditorium', 1)],
      overture: [pose('pit', -0.51, -0.24, 0.75, 1.12, 1, 'pit', 0.85)],
      stage: [village, pose('act2', village.yaw, 0, -1)],
      divertissement: [village, pose('act1', -0.28)],
      makers: [wings],
      notation: [pose('backstage', -0.06, 0.42, 0.1, 1, 0.45)],
      body: [wings, pose('backstage', wings.yaw + 0.18)],
      schools: [pose('act2', 0.12, 0, -0.6)],
      pointe: [pose('act2', 0.18, -0.20, -0.35, 1.1), pose('act2', 0.18, 0, 0, 1.1)],
      act2: [pose('act2', 0.18, 0, 0), moon],
      versions: [bows],
      feel: [{ ...bows, room: 'act1' }],
      after: [0.30, 0.36, 0.42].map(yaw => pose('act1', yaw, 0, 0.65)),
      readings: [{ ...village, room: 'act2', warmth: -1 }],
      history: [pose('act1', -Math.atan2(50,60))],
      theatres: [pose('auditorium', 0.42)],
      house: [whole],
    },
    pit: {
      adam: [pose('auditorium', -0.58, 0.12, 0.85, 1.1, 1, 'pit')],
      speech: [pose('pit', -0.51, -0.24, 0.75, 1.15, 1, 'pit', 0.9), pose('act1', -0.44, -0.18, 0.8, 1.12, 1, 'act1', 0.85)],
      motifs: [pose('pit', -0.48, -0.14, 1, 1.22, 1, 'pit', 0.75)],
      borrowings: [pose('pit', -0.44, -0.12, 0.85, 1.14, 1, 'pit', 0.5), pose('act1', -0.34, 0, 0.6, 1.04, 1, 'act1')],
    },
    auditorium: {
      hall: [pose('auditorium', -0.66, 0.3, 0.9, 1.12, 1, 'auditorium'), pose('auditorium', -0.58, -0.12, 0.85, 1.15, 1, 'auditorium', 0.85)],
      lost: [pose('rue', -0.55, 0.08, 0.85, 1.05, 1, 'rue')],
      standing: [pose('auditorium', 0.36, 0.14, 0.8, 1.1, 1, 'auditorium')],
      modern: [pose('bows', 0.18, 0.1, 0, 1, 1, 'auditorium')],
      openair: [pose('house', 0.55, 0.18, -0.75, 1, 1, null)],
    },
  };
  const cues = CUES[page] || CUES.ballet;
  // Ballet 101 is a flight. The reader only scrolls down; each step comes and goes along its own axis, stands in its
  // own field of the grid, and the camera flies into a room and out again between them.
  // at: the field of the text. go: x, y in screens, z as depth (1 comes from far and passes us, -1 the other way).
  // dive: how close the eye is to the room. The house takes the side the text leaves free.
  const FLIGHT = {
    what: ['low', [0, 0, 1], 0], french: ['high', [-1, 0, 0], 0.12], seat: ['right', [0, 0, 1], 0.8], watch: ['low', [0, -1, 0], 0.55],
    overture: ['high', [0, 1, 0], 0.85], stage: ['right', [-1, 0, 0], 0.7], divertissement: ['low', [1, 0, 0], 0.15],
    makers: ['left', [0, 0, 1], 0.8], notation: ['low', [0, -1, 0], 0], body: ['right', [-1, 0, 0], 0.75],
    schools: ['high', [0, 0, -1], 0], pointe: ['left', [1, 0, 0], 0.7], act2: ['right', [0, 0, 1], 0.95],
    versions: ['high', [0, -1, 0], 0.1], feel: ['left', [0, 0, 1], 0.75], after: ['low', [-1, 0, 0], 0.2],
    readings: ['right', [0, 1, 0], 0.8], history: ['high', [1, 0, 0], 0], theatres: ['left', [0, 0, 1], 0.7], house: ['low', [0, 0, -1], 0, 0.62],
  };
  const flies = () => page === 'ballet' && !!pel && !reduce.matches && innerHeight >= 640;
  const ARRIVE = () => flying ? 0.5 : 0.35;   // the share of a step in which the camera arrives
  let flying = false;
  const stops = [...blocks0, house].filter(Boolean).map(el => {
    const key = el.id.replace(/^[a-z0-9]+-/, '');
    const folds = [...el.querySelectorAll('details')];
    return {
      el, move: page === 'ballet' ? FLIGHT[key] || FLIGHT.what : null,
      poses: cues[el.id] || cues[key] || [whole], pin: el.querySelector('.ev-pin'),
      folds, fold: folds[0] || null, summary: folds[0]?.querySelector('summary') || null,
    };
  });
  if (!stops.length) return;
  const isOpen = (s) => s.folds.some(d => d.open);
  const openFold = (s) => s.folds.find(d => d.open) || null;
  if (toc && !toc.id) toc.id = 'tour-contents';
  const rail = toc.querySelector('ol');
  const links = [...rail.querySelectorAll('a')];
  const rows = [...rail.children];
  const main = toc.closest('main');
  document.body.classList.add('guided');
  rail.style.setProperty('--count', rows.length);
  links.forEach(link => {
    const label = link.querySelector('.toc-t');
    label.dataset.label = label.textContent;
  });

  // Measure both layouts of the same list. Its margin reserves the opening
  // spread while fixed, including the space before the separate onward link.
  let origins, destination, duration, foldAt, lastTravel, align;
  function dock(on) {
    if (rail.classList.contains('docked') === on) return;
    rail.classList.toggle('docked', on);
    toc.style.paddingBottom = on && !rail.nextElementSibling ? origins.height + 'px' : '';
    if (rail.nextElementSibling) rail.nextElementSibling.style.paddingTop = on ? origins.height + 'px' : '';
    align = true;
  }
  function measureRail() {
    dock(false);
    const rect = rail.getBoundingClientRect();
    origins = { height: rect.height, scroll: scrollY, rows: rows.map(row => row.getBoundingClientRect()) };
    const bar = top?.offsetHeight || 0;
    foldAt = rect.bottom + scrollY - bar;
    duration = Math.max(1, main.getBoundingClientRect().bottom + scrollY - bar);
    dock(true);
    rows.forEach(row => row.removeAttribute('style'));
    destination = rows.map(row => row.getBoundingClientRect());
    origins.scale = rect.height && parseFloat(getComputedStyle(toc).fontSize) / 14;
    lastTravel = -1;
    align = true;
  }
  function alignLink(link) {
    if (!link || !rail.classList.contains('docked')) return;
    if (narrow.matches) rail.scrollLeft = link.parentElement.offsetLeft;
    else if (rail.scrollHeight > rail.clientHeight) rail.scrollTop = link.parentElement.offsetTop - rail.clientHeight / 2;
  }
  rail.addEventListener('focusin', e => {
    if (e.target.matches(':focus-visible')) alignLink(e.target);
  });
  function placeRail(i, end) {
    const strip = narrow.matches;
    const t = strip || reduce.matches ? Number(scrollY >= Math.min(foldAt, duration)) :
      smooth(clamp(scrollY / duration));
    if (t !== lastTravel) {
      dock(t > 0);
      rail.classList.toggle('folding', t > 0 && t < 1);
      if (!strip && t > 0) rows.forEach((row, j) => {
        const a = origins.rows[j], b = destination[j];
        // The second column first drops below the first and only then crosses under it, so no two names ever meet.
        const down = smooth(clamp(t / 0.5)), over = a.left > origins.rows[0].left + 24 ? smooth(clamp((t - 0.5) / 0.5)) : down;
        const dx = (a.left - b.left) * (1-over);
        const dy = (a.top + a.height/2 + origins.scroll - b.top - b.height/2) * (1-down);
        row.style.setProperty('--dx', dx + 'px');
        row.style.setProperty('--dy', dy + 'px');
        row.style.setProperty('--scale', 1 + (origins.scale - 1) * (1-t));
      });
      lastTravel = t;
    }
    rail.classList.toggle('departed', !!end);
    if (align || active !== i) {
      const current = stops[i]?.el.id;
      const link = links.find(a => a.hash === '#' + current);
      for (const a of links) {
        if (a === link) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      }
      alignLink(link || links[0]);
      align = false;
    }
  }
  const houseStop = house ? stops.find(s => s.el === house) : null;
  const entry = { ...stops[0].poses[0], rise: 0.26 };
  let picked = null, drag = null, yaw = 0, spin = 0, previous = 0;
  let active = -2, line = 0, queued = 0, anchor = null;
  const panels = house ? [...house.querySelectorAll('.hz-p')] : [];
  let list = null;
  function choose(panel) {
    if (!houseStop || !list) return;
    if (!houseStop.fold.open) {
      holdPosition(houseStop);
      houseStop.fold.open = true;
    }
    picked = panel?.id.slice(3) || null;
    panels.forEach((p,i) => {
      p.hidden = p !== panel;
      list.children[i].setAttribute('aria-expanded', String(p === panel));
    });
    schedule();
  }
  if (houseStop && panels.length) {
    list = document.createElement('div');
    list.className = 'room-list';
    list.setAttribute('role','group');
    list.setAttribute('aria-label','Rooms of the theatre');
    houseStop.fold.before(list);
    panels.forEach(panel => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'room-choice';
      button.textContent = panel.querySelector('h3').textContent;
      button.setAttribute('aria-controls',panel.id);
      button.setAttribute('aria-expanded','false');
      panel.hidden = true;
      list.append(button);
      const sec = panel.id.slice(3);
      for (const type of ['focus','pointerenter']) button.addEventListener(type, () => pel?.tourHot(sec));
      for (const type of ['blur','pointerleave']) button.addEventListener(type, () => pel?.tourHot(null));
      button.onclick = () => {
        choose(panel.hidden ? panel : null);
        if (!panel.hidden) panel.scrollIntoView({ block: 'start' });
      };
    });
  }

  try {
    pel?.tourTo('house', null);
    if (pelRoot.classList.contains('nogl')) pel = null;
  } catch {
    pelRoot.hidden = true;
    pel = null;
  }
  function measure() {
    document.body.style.setProperty('--bar', (top?.offsetHeight || 0) + 'px');
    flying = flies();
    document.body.classList.toggle('flight', flying);
    measureRail();
    line = parseFloat(getComputedStyle(stops[0].el).scrollMarginTop);
    for (const s of stops) {
      const room = innerHeight - line;
      if (flying) s.el.dataset.at = s.move[0];
      const height = flying ? [...s.pin.children].reduce((h, c) => h + c.offsetHeight + parseFloat(getComputedStyle(c).marginTop), 0) : s.pin.offsetHeight;
      s.pin.classList.toggle('unpin', height > room - 24 || innerHeight < 640);
      // Release a short pin before another heading can enter the reading band.
      s.el.style.setProperty('--release', Math.max(0, room - height + 1) + 'px');
    }
    for (const s of stops) {
      const rect = s.el.getBoundingClientRect();
      s.y = rect.top + scrollY;
      // Start the handover while the incoming heading is already in sight.
      s.start = s.y - (flying ? 0.75 * (innerHeight - line) : Math.min(0.15 * rect.height, innerHeight * 0.12));
    }
    // A reflow can move the trigger even when the document scroll did not
    // change. Preserve it only while visible, never pull a reader back to it.
    if (anchor && anchor.fold.open && Math.abs(scrollY-anchor.y) < 1) {
      const after = anchor.sum.getBoundingClientRect().top;
      const wanted = clamp(anchor.top, line, Math.max(line,innerHeight-48));
      if (Math.abs(after-wanted)>1) scrollBy(0,after-wanted);
    }
    placeRail(active, false);
    schedule();
  }
  function schedule() {
    if (!queued) queued = requestAnimationFrame(frame);
  }
  const mix = (a,b,t) => a + (b-a)*t;
  function view(a,b,t,hold,rotation = 0) {
    const n = key => mix(a[key], b[key], t);
    const place = (m) => {   // the house opposite the text, in clip space
      const [at, , dive, up = 0.42] = m, tall = narrow.matches;
      if (tall) return { dive: dive * 0.8, x: 0, y: at === 'high' || at === 'right' ? -0.46 : up };
      return { dive, x: at === 'right' ? -0.3 : at === 'left' ? 0.34 : 0, y: at === 'low' ? up : at === 'high' ? -0.42 : 0 };
    };
    let flight = null;
    if (flying) {
      const s = stops[active], A = s ? place((stops[active - 1] || s).move) : { dive: 0, x: 0, y: 0 }, B = s ? place(s.move) : A;
      if (s && !active) Object.assign(A, { dive: 0, x: 0, y: 0 });
      const u = s ? smooth(clamp((s.held ?? progress(s, active)) / ARRIVE())) : 0, f = (k) => mix(A[k], B[k], u);
      // Between two rooms the eye first backs out of one, then enters the next.
      flight = { dive: f('dive') - Math.min(A.dive, B.dive) * 0.7 * Math.sin(Math.PI * u), x: f('x'), y: f('y') };
    }
    pel.tourCue({ flight, from: a.cam, to: b.cam, mix: t, other: b.room, blend: t,
      warmth: n('warmth'), zoom: n('zoom'), sight: n('sight'), hold });
    pel.tourLight(a.room);
    pel.tourView({ sx: 0, sy: 0, k: 1, gather: 1, yaw: n('yaw') + rotation, tilt: n('tilt'), rise: n('rise') });
  }
  // The text of a step. While it comes and goes its place on the screen is held against the scroll, and it moves
  // along its own axis; the lines under the heading move a little further than the heading.
  let flown = false;
  function land() {
    flown = false;
    for (const s of stops) { s.pin.removeAttribute('data-fly'); for (const k of ['transform', 'opacity', '--lx', '--ly']) s.pin.style.removeProperty(k); }
  }
  function travel(i) {
    flown = true;
    const room = innerHeight - line, W = innerWidth;
    pelRoot.classList.toggle('dim', !!stops[i] && isOpen(stops[i]));
    stops.forEach((s, j) => {
      const before = stops[j - 1];
      if (Math.abs(j - i) > 1 || isOpen(s) || s.pin.classList.contains('unpin') || (before && isOpen(before))) {
        s.pin.style.transform = 'none'; s.pin.style.opacity = ''; s.pin.dataset.fly = 'on';
        s.pin.style.setProperty('--lx', '0px'); s.pin.style.setProperty('--ly', '0px');
        return;
      }
      const r = s.el.getBoundingClientRect(), last = j === stops.length - 1;
      const enter = clamp(1 - (r.top - line) / room), leave = last ? 0 : clamp(1 - (r.bottom - line) / room);
      const e = 1 - smooth(clamp((enter - (narrow.matches ? 0.3 : 0.5)) / 0.5)), l = smooth(clamp(leave / (narrow.matches ? 0.6 : 0.42)));
      const [x, y, z] = s.move[1], along = e - l, phone = narrow.matches, reach = phone ? 0.2 : 0.45;
      const depth = Math.exp(-along * z * (phone ? 0.25 : 1.1)), dx = -x * along * W * reach, dy = -y * along * innerHeight * 0.5;
      const hold = enter < 1 ? -(r.top - line) : leave * room;
      s.pin.style.transform = `translate3d(${dx.toFixed(1)}px, ${(dy + hold).toFixed(1)}px, 0) scale(${depth.toFixed(4)})`;
      s.pin.style.setProperty('--lx', (dx * 0.35).toFixed(1) + 'px');
      s.pin.style.setProperty('--ly', (dy * 0.35).toFixed(1) + 'px');
      // a narrow screen has no room beside the text, so it is gone before it can touch the edge
      const seen = phone ? clamp(1 - Math.abs(along) * 3) : (1 - e) * (1 - l);
      s.pin.style.opacity = seen.toFixed(3);
      s.pin.dataset.fly = seen > 0.6 ? 'on' : 'off';
    });
  }
  // The keyboard brings its own step on stage.
  ev.addEventListener('focusin', e => {
    if (!flying || !e.target.matches(':focus-visible')) return;
    const s = stops.find(s => s.el.contains(e.target));
    if (!s || isOpen(s) || s.pin.dataset.fly === 'on' && stops[active] === s) return;
    scrollTo(0, s.y - line + 2);
  });
  function frame(now) {
    queued = 0;
    const field = pelRoot.getBoundingClientRect();
    const visible = !document.hidden && !document.documentElement.hasAttribute('data-wv-covered')
      && field.bottom > 0 && field.top < innerHeight;
    const reading = scrollY + line;
    const i = stops.findLastIndex(s => s.start <= reading + 1);
    const end = foot && foot.getBoundingClientRect().top < innerHeight + 24;   // gone before the footer arrives
    placeRail(i, end);
    if (flying) travel(i); else if (flown) land();
    if (title) title.classList.toggle('off', !!end);
    if (active !== i) {
      active = i;
      previous = 0;
      pel?.tourHot(null);
      dispatchEvent(new CustomEvent('wv:tour-step', { detail: { id: stops[i]?.el.id || null, index: i } }));
    }
    anchor = null;
    const open = stops[i] ? openFold(stops[i]) : null;
    if (open) {
      const sum = open.querySelector('summary');
      const top = sum ? sum.getBoundingClientRect().top : -1;
      if (top >= line-1 && top <= innerHeight-44) anchor = { s: stops[i], fold: open, sum, top, y: scrollY };
    }
    if (!pel) return;
    if (!visible) { pel.tourOn(false); previous = 0; return; }
    const s = stops[i];
    const held = s ? isOpen(s) : false;
    const p = s ? s.held ?? progress(s,i) : 0;
    const selected = held && s === houseStop ? picked : null;
    const final = { ...whole, room: selected, warmth: selected ? 1 : 0 };
    if (reduce.matches) {
      const room = s === houseStop ? selected : s?.poses.at(-1).room || null;
      const still = { ...whole, room, warmth: room === 'act2' ? -1 : 1 };
      view(still, still, 1, true);
      return;
    }
    // Only the two free views have a clock. The guided path is reversible.
    if (!s || s === houseStop) {
      if (!held && !drag && previous) spin = (spin + Math.min(50, now-previous) * (s ? 0.00006 : 0.00013)) % (Math.PI*2);
      previous = now;
      if (!held && !drag) schedule();
    }
    if (!s) {
      const enter = smooth(clamp(scrollY / Math.max(1, stops[0].start-line)));
      view(whole, entry, enter, false, spin*(1-enter)+yaw);
      return;
    }
    const poses = s.poses;
    let a = i ? stops[i-1].poses.at(-1) : entry;
    let b = s === houseStop ? final : poses[0];
    const arrive = ARRIVE();
    let t = smooth(clamp(p/arrive));
    if (poses.length === 3) {
      const j = Math.min(2, Math.floor(p*3));
      if (j) a = poses[j-1];
      b = poses[j];
      t = smooth(clamp(p*3-j));
    } else if (poses.length === 2 && p >= arrive) {
      [a,b] = poses;
      t = smooth(clamp((p-arrive)/0.45));
    }
    if (selected) {
      a = b = final;
      t = 1;
    }
    view(a,b,t,held,yaw + (s === houseStop ? spin*t : 0));
  }

  let tap = null;
  pelRoot.addEventListener('pointerdown', e => {
    if (!pel || e.button || !e.isPrimary) return;
    if (e.target.closest('a, button')) return;
    if (houseStop && stops[active] === houseStop) tap = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (reduce.matches || (stops[active] && isOpen(stops[active]))) return;
    drag = { id: e.pointerId, x: e.clientX, yaw };
    pelRoot.setPointerCapture(e.pointerId);
  });
  pelRoot.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    yaw = drag.yaw + (e.clientX-drag.x)*0.007;
    schedule();
  });
  pelRoot.addEventListener('pointercancel', () => { tap = null; });
  pelRoot.addEventListener('pointerup', e => {
    const start = tap;
    tap = null;
    if (!houseStop || !list || start?.id !== e.pointerId || stops[active] !== houseStop ||
        Math.hypot(start.x-e.clientX, start.y-e.clientY) > 6) return;
    const sec = pel.tourRoomAt(e.clientX, e.clientY);
    const index = panels.findIndex(panel => panel.id === 'hz-' + sec);
    if (index >= 0) list.children[index].click();
  });
  pelRoot.addEventListener('lostpointercapture', () => { drag = null; previous = 0; schedule(); });

  function progress(s,i) {
    const next = stops[i+1]?.start ?? s.start + s.el.offsetHeight;
    return clamp((scrollY+line-s.start)/(next-s.start));
  }
  function holdPosition(s) {
    const pad = s.pin.getBoundingClientRect().top - s.el.getBoundingClientRect().top;
    s.pin.style.setProperty('--held', Math.max(0,pad)+'px');
    s.held = progress(s,stops.indexOf(s));
  }
  for (const s of stops) {
    for (const fold of s.folds) {
      const summary = fold.querySelector('summary');
      if (!summary) continue;
      summary.addEventListener('click', () => {
        s.offset = summary.getBoundingClientRect().top;
        s.offsetSum = summary;
        if (!isOpen(s)) holdPosition(s);
      });
      fold.addEventListener('toggle', () => {
        if (!isOpen(s)) {
          s.pin.style.removeProperty('--held');
          s.held = null;
          if (s === houseStop && list) {
            picked = null;
            panels.forEach((p,i) => {
              p.hidden = true;
              list.children[i].setAttribute('aria-expanded','false');
            });
          }
          pel?.tourHot(null);
          if (document.activeElement === document.body || fold.contains(document.activeElement)) {
            summary.focus({ preventScroll: true });
          }
        } else if (fold.open) s.held ??= 0.5;
        if (s.offset != null && s.offsetSum === summary) {
          const delta = summary.getBoundingClientRect().top-s.offset;
          if (Math.abs(delta)>1) scrollBy(0,delta);
          s.offset = null;
          s.offsetSum = null;
        }
        measure();
      });
    }
  }
  function follow() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !ev.contains(target)) return;
    for (let el = target; el && el !== ev; el = el.parentElement) {
      if (el.tagName === 'DETAILS') el.open = true;
    }
    const panel = houseStop ? target.closest('.hz-p') : null;
    if (panel) choose(panel);
    measure();
    const stop = stops.find(s => s.el === target);
    if (stop && !isOpen(stop) && !stop.pin.classList.contains('unpin') && !reduce.matches && pel) {
      // A direct link lands on the first pose, including at the two codas.
      const next = stops[stops.indexOf(stop)+1]?.start ?? stop.start + stop.el.offsetHeight;
      scrollTo(0, stop.start-line + (next-stop.start)*ARRIVE());
    } else target.scrollIntoView({ block: 'start' });
  }
  // History restoration owns its scroll offset, even if the URL has an old fragment.
  let restoring = false;
  addEventListener('popstate', () => {
    restoring = true;
    requestAnimationFrame(() => { restoring = false; measure(); });
  });
  addEventListener('hashchange', () => {
    if (!restoring) follow();
  });
  addEventListener('wv:covered',schedule);
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash && !e.defaultPrevented) requestAnimationFrame(follow);
  });
  addEventListener('pageshow',measure);
  addEventListener('scroll',schedule,{ passive:true });
  addEventListener('resize',measure);
  addEventListener('orientationchange',measure);
  document.addEventListener('visibilitychange',schedule);
  reduce.addEventListener('change',measure);
  const observer = new ResizeObserver(measure);
  for (const el of [top, main, toc, pelRoot, ...stops.flatMap(s => [s.el, s.pin])]) {
    if (el) observer.observe(el);
  }
  document.fonts.ready.then(measure);
  measure();
  if (performance.getEntriesByType('navigation')[0]?.type === 'navigate' || !scrollY) follow();
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
