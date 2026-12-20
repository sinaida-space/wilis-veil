// The guidance layer of the walk: the act cards (before Act I, between the acts), a first-visit orientation in three
// steps, the scene map in the scene bar, and the "What you see" labels on the stage.
// Facts on the act cards come from js/more.js (Gautier's libretto as sourced there).
import { LABELS } from './labels.js';

const NB = ' ';
const nb = (s) => s.replace(/(?<=^|\s)(a|an|the|of|on|to|in|at|by|is|as|up|and|her|his|for|who|she|he|or|its|you|your)\s/gi, `$1${NB}`).replace(/\s(\S+)$/, `${NB}$1`);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { if (k === 'wv-guide' && localStorage.getItem('wv-no-remember') === '1') return; localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } },
  sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } },
};

const ACT_CARDS = [
  { kick: 'Act I', title: 'Daylight, among the living',
    line: 'Giselle, a village girl who loves to dance, is in love with Loys. Loys is Albrecht (Albert in Gautier’s libretto), a nobleman in disguise.' },
  { kick: 'Act II', title: 'Night, among the spirits',
    line: 'Giselle has died. At midnight the Wilis rise around her grave: brides who died before their wedding day.' },
];
const ORIENT = (coarse) => [
  { target: 'map', text: `The ballet in two acts and 11 scenes. ${coarse ? 'Drag up' : 'Scroll down'} to walk into the picture and back. Next and the dots change the scene; the dots show where you are, and ${coarse ? 'a tap' : 'a click'} on one goes there.` },
  { target: 'point', text: 'Glowing points on the stage open stories. Questions in the walk ask what you think.' },
  { target: 'chip', text: 'Menu › How this works shows these notes again.' },
];
const UI = {
  begin: 'Begin', cont: 'Continue', any: (coarse) => (coarse ? 'Tap or swipe up to continue' : 'Scroll, click or press Enter to continue'),
  how: 'How this works', of: (i, n) => `${i} of${NB}${n}`, skip: 'Skip', next: 'Next', start: 'Start walking',
  map: 'Scene map', act: ['Act I', 'Act II'],
  dot: (i, title) => (i < 7 ? `Act I, scene ${i + 1} of 7: ${title}` : `Act II, scene ${i - 6} of 4: ${title}`),
  nextIs: (t) => `Next: ${t}`, end: 'The end of the ballet',
};

// ---------- The scene map: Act I ●●●○○○○ | Act II ○○○○, inside the scene bar ----------
export function initMap({ bar, titles, onJump }) {
  const map = document.createElement('div');
  map.className = 'sc-map'; map.setAttribute('role', 'group'); map.setAttribute('aria-label', UI.map);
  const dots = [];
  [[0, 7], [7, 11]].forEach(([a, b], k) => {
    const g = document.createElement('span'); g.className = 'scm-act';
    g.innerHTML = `<span class="scm-name">${UI.act[k].replace(' ', NB)}</span>`;
    for (let i = a; i < b; i++) {
      const d = document.createElement('button');
      d.type = 'button'; d.className = 'scm-dot'; d.dataset.i = i;
      d.setAttribute('aria-label', UI.dot(i, titles[i])); d.title = titles[i];
      g.append(d); dots.push(d);
    }
    map.append(g);
  });
  map.addEventListener('click', (e) => { const d = e.target.closest('.scm-dot'); if (d) onJump(+d.dataset.i); });
  bar.querySelector('.sc-mid').prepend(map);
  const nextEl = document.createElement('span'); nextEl.className = 'scm-next';
  bar.querySelector('.sc-pos').after(nextEl);
  return {
    set(i) {
      dots.forEach((d, k) => { d.classList.toggle('past', k < i); if (k === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
      nextEl.textContent = i < titles.length - 1 ? UI.nextIs(i === 6 ? `Act${NB}II, ${titles[7]}` : titles[i + 1]) : UI.end;
      bar.querySelector('.sc-next').setAttribute('aria-label', i < titles.length - 1 ? UI.nextIs(titles[i + 1]) : UI.end);
    },
  };
}

// ---------- The story orbs: the things on the stage (js/labels.js) as glowing orbs, no text over the picture ----------
// Each orb opens a small card with the object's story and its sources. Only labels with a story become orbs.
// Found orbs are kept with the scene notes' found list (js/spots.js reads the same key), and each change asks the
// scene counter to recount.
const FOUND = 'wv-found', orbId = (L) => `orb:${L.text}`;
const foundSet = () => { try { return new Set(JSON.parse(localStorage.getItem(FOUND) || '[]')); } catch (e) { return new Set(); } };
function keepOrb(L) {
  const f = foundSet(); f.add(orbId(L));
  try {
    if (localStorage.getItem('wv-no-remember') !== '1') localStorage.setItem(FOUND, JSON.stringify([...f]));
  } catch (e) { /* storage unavailable */ }
  dispatchEvent(new Event('wv-found'));
}
export function initLabels({ acts }) {
  const host = document.createElement('div'); host.className = 'gl-host';
  document.body.append(host);
  const card = document.createElement('section');
  card.className = 'lp-card gl-card'; card.hidden = true; card.tabIndex = -1; card.setAttribute('role', 'dialog'); card.setAttribute('aria-labelledby', 'gl-h');
  document.body.append(card);
  let from = null, items = [], cur = -1;
  const escH = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const closeCard = () => { if (card.hidden) return; card.hidden = true; items.forEach((x) => x.el.setAttribute('aria-expanded', 'false')); if (from && from.isConnected) from.focus({ preventScroll: true }); };
  function openStory(L, btn) {
    const S = L.story; from = btn; btn.classList.add('found'); btn.setAttribute('aria-expanded', 'true'); keepOrb(L);
    const paras = (Array.isArray(S.body) ? S.body : String(S.body || '').split(/\n\s*\n/)).filter((t) => t.trim()).map((t) => `<p class="lp-body">${escH(nb(t.trim()))}</p>`).join('');
    const refs = (S.refs || []).map((r) => (typeof r === 'string' ? `<li>${escH(nb(r))}</li>` : `<li>${r.u ? `<a href="${escH(r.u)}" target="_blank" rel="noopener">${escH(nb(r.t || r.u))} ↗</a>` : escH(nb(r.t || ''))}</li>`)).join('');
    card.innerHTML = `<header><p class="lp-tag">${escH(L.text)}</p><button type="button" class="lp-x">Close</button></header><h2 id="gl-h" tabindex="-1">${escH(nb(S.title || L.text))}</h2>${paras}${refs ? `<h3>Sources</h3><ul class="lp-refs">${refs}</ul>` : ''}`;
    card.hidden = false; card.querySelector('h2').focus({ preventScroll: true });
  }
  card.addEventListener('click', (e) => { if (e.target.closest('.lp-x')) closeCard(); });
  card.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeCard(); } });
  return {
    render(i) {
      closeCard(); host.replaceChildren();
      cur = i;
      const seen = foundSet();
      items = LABELS.filter((L) => L.story && L.scenes.includes(i)).map((L) => {
        const el = document.createElement('button');
        el.type = 'button'; el.className = `lp lp-story${seen.has(orbId(L)) ? ' found' : ''}`; el.hidden = true;
        el.setAttribute('aria-label', nb(L.text)); el.setAttribute('aria-haspopup', 'dialog'); el.setAttribute('aria-expanded', 'false');
        el.addEventListener('click', () => { if (!card.hidden && from === el) closeCard(); else openStory(L, el); });
        host.append(el);
        return { el, L };
      });
      dispatchEvent(new Event('wv-found'));
    },
    frame(here, avoid, floor) {
      for (const { el, L } of items) {
        const uv = (L.at && L.at[cur]) || L.uv;   // scenes with their own print carry their own anchor
        const q = here ? acts.project(acts.anchor(L.act, uv[0], uv[1])) : null;
        const ok = q && q[1] < floor - 8 && q[0] > 12 && q[0] < innerWidth - 12 && !avoid.some((r) => q[0] > r.left - 8 && q[0] < r.right + 8 && q[1] > r.top - 8 && q[1] < r.bottom + 8);
        if (ok) { el.hidden = false; el.style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px)`; } else if (!el.hidden) el.hidden = true;
      }
    },
  };
}

// ---------- The act cards and the orientation ----------
export function initGuide({ coarse, chip, mapEl, onDone }) {
  // Act cards: a calm black field with the act, the place and one sentence of setup.
  const card = document.createElement('section');
  card.className = 'ac'; card.hidden = true; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'ac-h');
  card.innerHTML = `<div class="ac-in"><p class="ac-kick"></p><h2 id="ac-h" class="ac-title"></h2><p class="ac-line"></p>
    <button type="button" class="ac-go"></button><p class="ac-any"></p></div>`;
  document.body.append(card);
  const goBtn = card.querySelector('.ac-go');
  let cardAct = -1, from = null, then = null;
  function act(k, after) {
    const c = ACT_CARDS[k];
    cardAct = k; then = after || null;
    card.querySelector('.ac-kick').textContent = c.kick;
    card.querySelector('.ac-title').textContent = nb(c.title);
    card.querySelector('.ac-line').textContent = nb(c.line);
    goBtn.textContent = k === 0 ? UI.begin : UI.cont;
    card.querySelector('.ac-any').textContent = UI.any(coarse);
    card.classList.toggle('night', k === 1);
    from = document.activeElement;
    card.hidden = false;
    requestAnimationFrame(() => card.classList.add('on'));
    goBtn.focus({ preventScroll: true });
  }
  function closeCard() {
    if (card.hidden) return;
    card.classList.remove('on'); cardAct = -1;
    setTimeout(() => { if (cardAct < 0) card.hidden = true; }, 450);
    const t = then; then = null;
    if (t) t(); else onDone();
  }
  goBtn.addEventListener('click', (e) => { e.stopPropagation(); closeCard(); });
  card.addEventListener('click', () => closeCard());
  let downY = 0;
  card.addEventListener('pointerdown', (e) => { downY = e.clientY; });
  card.addEventListener('pointerup', (e) => { if (downY - e.clientY > 40) closeCard(); });
  card.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); if (e.deltaY > 8 && card.classList.contains('on')) closeCard(); }, { passive: false });   // the hint says Scroll
  card.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') return;
    if (['Escape', 'Enter', ' ', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); closeCard(); }
    else if (e.key === 'Tab') e.preventDefault();   // one button: focus stays on it
    e.stopPropagation();
  });

  // Orientation: three short steps, each pointing at the real control.
  const box = document.createElement('div');
  box.className = 'or'; box.hidden = true;
  box.innerHTML = `<div class="or-ring" aria-hidden="true"></div><div class="or-lead" aria-hidden="true"></div>
    <section class="or-win" role="dialog" aria-modal="true" aria-labelledby="or-h" aria-describedby="or-t">
      <header class="or-head"><h2 id="or-h" tabindex="-1"></h2></header><p id="or-t" class="or-t"></p>
      <div class="or-btns"><button type="button" class="or-skip">${UI.skip}</button><button type="button" class="or-next"></button></div>
    </section>`;
  document.body.append(box);
  const ring = box.querySelector('.or-ring'), lead = box.querySelector('.or-lead'), win = box.querySelector('.or-win');
  const steps = ORIENT(coarse);
  let at = -1, chipWas = null, oFrom = null;
  const targetOf = (k) => {
    if (k === 'map') return mapEl;
    if (k === 'chip') return chip;
    // The glowing point nearest the centre of the screen.
    let best = null, bd = Infinity;
    for (const p of document.querySelectorAll('.lp-host .lp')) {
      if (p.hidden) continue;
      const r = p.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
      const d = Math.hypot(x - innerWidth / 2, y - innerHeight / 2);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  };
  function place() {
    if (at < 0) return;
    const el = targetOf(steps[at].target), r = el && el.getClientRects().length ? el.getBoundingClientRect() : null;
    ring.classList.toggle('round', steps[at].target === 'point');
    const W = innerWidth, H = innerHeight, g = W < 600 ? 16 : 24, ww = Math.min(360, W - 2 * g);
    win.style.width = `${ww}px`;
    const wh = win.offsetHeight;
    if (!r || !r.width) { ring.hidden = lead.hidden = true; win.style.left = `${(W - ww) / 2}px`; win.style.top = `${H * 0.2}px`; return; }
    ring.hidden = lead.hidden = false;
    const pad = 6;
    Object.assign(ring.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + 2 * pad}px`, height: `${r.height + 2 * pad}px` });
    const cx = r.left + r.width / 2, below = r.top + r.height / 2 < H / 2, gap = 34;
    const left = Math.max(g, Math.min(W - g - ww, cx - ww / 2));
    const top = below ? r.bottom + pad + gap : Math.max(g, r.top - pad - gap - wh);
    win.style.left = `${left}px`; win.style.top = `${top}px`;
    const y0 = below ? r.bottom + pad : top + wh, y1 = below ? top : r.top - pad;
    Object.assign(lead.style, { left: `${Math.max(left + 12, Math.min(left + ww - 12, cx))}px`, top: `${Math.min(y0, y1)}px`, height: `${Math.abs(y1 - y0)}px` });
  }
  function show(i) {
    at = i;
    const last = i === steps.length - 1;
    if (steps[i].target === 'chip' && chip.hidden) { chipWas = chip.textContent; chip.hidden = false; chip.textContent = 'Your Giselle'; chip.classList.add('ghost'); }
    box.querySelector('#or-h').textContent = `${UI.how} · ${UI.of(i + 1, steps.length)}`;
    box.querySelector('#or-t').textContent = nb(steps[i].text);
    box.querySelector('.or-next').textContent = last ? UI.start : UI.next;
    place();
    box.querySelector('.or-next').focus({ preventScroll: true });
  }
  function orient() {
    if (at >= 0) return;
    oFrom = document.activeElement;
    box.hidden = false; requestAnimationFrame(() => box.classList.add('on'));
    show(0);
  }
  function endOrient() {
    if (at < 0) return;
    if (chipWas !== null) { chip.classList.remove('ghost'); chip.textContent = chipWas; chip.hidden = true; chipWas = null; }
    at = -1; box.classList.remove('on'); box.hidden = true;
    store.set('wv-guide', 'seen');
    onDone();
  }
  box.querySelector('.or-skip').addEventListener('click', endOrient);
  box.querySelector('.or-next').addEventListener('click', () => { if (at >= steps.length - 1) endOrient(); else show(at + 1); });
  box.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') return;
    if (e.key === 'Escape') { e.preventDefault(); endOrient(); }
    else if (e.key === 'Tab') {
      const f = [...box.querySelectorAll('button')], i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    }
    e.stopPropagation();
  });
  addEventListener('resize', place);

  // Arrival: the Act I card comes from arrive(); the first time the walk rests, the orientation (once, remembered). Menu › How this works asks for the orientation again.
  let want = false, restSince = -1;
  return {
    act,
    // Entering Act I: the act card comes up at once, before the print is revealed (once a session). Closing it
    // shows the print; the orientation follows from tick() once the walk rests, if it has not been seen.
    arrive() {
      if (store.sget('wv-act1')) return;
      store.sset('wv-act1', '1');
      act(0, () => { card.classList.remove('first'); onDone(); });
      card.classList.add('first');
    },
    want() { want = true; },
    get busy() { return !card.hidden || at >= 0; },
    // A step of the walk while a card is up: an act card closes; the orientation keeps the walk still.
    onStep() { if (!card.hidden && cardAct >= 0) { closeCard(); return true; } return at >= 0 || !card.hidden; },
    // settled: the curtain's dust has landed (js/peletier.js through window.__world.dustSettle); 6 s at most.
    tick(here, i, now, calm, settled) {
      // The tour waits while a page lies over the walk (programme, versions, reader, lightbox), so it never covers one.
      if (!here || this.busy || document.querySelector('.pg:not([hidden]), .vs:not([hidden]), .lc:not([hidden]), .rd:not([hidden]), .lightbox:not([hidden])')) { restSince = -1; return; }
      if (restSince < 0) restSince = now;
      const t = now - restSince;
      if (!(t > 6 || (settled && t > (calm ? 0.2 : 0.8)))) return;
      if (want || !store.get('wv-guide')) { want = false; orient(); }
    },
    place,
  };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
