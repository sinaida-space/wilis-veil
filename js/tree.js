// How the versions branch (comment 86): the family tree of Giselle in 3D, under the crystal on prism.html.
// Time grows upward from the 1841 premiere. Three branches: staged again, rebuilt from records, retold; faint arcs
// join versions that share people, companies or designs. Every link states its reason, taken from the version texts
// in js/versions.js (and through them from the cited sources); no link is drawn that those texts do not name.
// The labels are the buttons of the version list (#cr-list), positioned over a 2D canvas, so keyboard and screen
// readers use the same list. Renders only while on screen and not under the Versions dialog. DRAFT copy.

const NB = '\u00a0';
const KIND = {
  staged: { name: 'Staged again', dash: [], w: 1.6 },
  rebuilt: { name: 'Rebuilt from records', dash: [5, 4], w: 1.3 },
  retold: { name: 'Retold', dash: [], w: 0.7 },
  shared: { name: 'Shared hands', dash: [1, 3], w: 0.8 },
};
const ANGLE = { staged: 0.35, rebuilt: 0.35 + 2.1, retold: 0.35 + 4.2 };

// from → to, the kind of link, and its reason in the words of the version texts.
export const LINKS = [
  ['coralli', 'petipa', 'staged', `Giselle left the Paris repertoire after 1868 and found a${NB}permanent home in${NB}Russia, where Petipa revived it five${NB}times.`],
  ['petipa', 'fokine', 'staged', `Diaghilev brought Petipa’s revival back to${NB}Paris after forty-two${NB}years.`],
  ['coralli', 'lifar', 'staged', `Lifar wanted to${NB}give Albert an${NB}ideal, in${NB}his own${NB}words.`],
  ['coralli', 'skeaping', 'rebuilt', `Skeaping restored almost the whole of${NB}Adam’s music from the original orchestral${NB}score.`],
  ['skeaping', 'alonso', 'staged', `Alonso expanded the abridged Giselle she had learned, learning from Skeaping’s${NB}production.`],
  ['petipa', 'wright', 'staged', `The Royal Ballet traces the choreography it${NB}passes down to${NB}Petipa.`],
  ['coralli', 'pob', 'staged', `The Opéra calls its staging faithful to${NB}Coralli and${NB}Perrot.`],
  ['petipa', 'ratmansky', 'rebuilt', `Ratmansky worked from the Stepanov notations of${NB}1899 and${NB}1903.`],
  ['coralli', 'ratmansky', 'rebuilt', `He also used Henri Justamant’s notation from the${NB}1860s.`],
  ['coralli', 'pnb', 'rebuilt', `Peter Boal staged it${NB}with the historians Marian Smith and Doug Fullington as${NB}advisers.`],
  ['coralli', 'ek', 'retold', `Ek kept Adam’s music and moved Act${NB}II to${NB}a${NB}mental institution.`],
  ['coralli', 'dth', 'retold', `Mitchell moved the story to${NB}pre-Civil War Louisiana, where free people of${NB}colour could own${NB}property.`],
  ['coralli', 'eifman', 'retold', `A${NB}ballet about the ballerina Olga Spessivtseva, with a${NB}title that points to${NB}Giselle.`],
  ['coralli', 'dawson', 'retold', `Dawson retold it${NB}in${NB}his neoclassical vocabulary, to${NB}an${NB}arrangement of${NB}Adam’s${NB}score.`],
  ['coralli', 'khan', 'retold', `The village becomes migrant Outcasts by${NB}a${NB}wall. Four chords of${NB}Adam’s mad scene${NB}remain.`],
  ['coralli', 'masilo', 'retold', `Masilo set Giselle in${NB}rural South Africa, with Myrtha as${NB}a${NB}sangoma.`],
  ['coralli', 'inger', 'retold', `The Opéra describes a${NB}Giselle revisited in${NB}a${NB}more contemporary${NB}dramaturgy.`],
  ['fokine', 'lifar', 'shared', `Diaghilev staged the 1910 revival and arranged Lifar’s journey to${NB}study with${NB}Cecchetti.`],
  ['lifar', 'eifman', 'shared', `Olga Spessivtseva danced Lifar’s Giselle and is${NB}the heroine of${NB}Red${NB}Giselle.`],
  ['fokine', 'pob', 'shared', `Both are dressed in${NB}Alexandre Benois’s${NB}designs.`],
  ['fokine', 'ratmansky', 'shared', `Robert Perdziola’s designs are inspired by${NB}Benois’s of${NB}1910 and${NB}1924.`],
  ['pnb', 'ratmansky', 'shared', `Doug Fullington and Marian Smith worked on${NB}both.`],
  ['ek', 'inger', 'shared', `Inger led the Cullberg Ballet, the company for${NB}which Ek made his${NB}Giselle.`],
  ['skeaping', 'khan', 'shared', `Both were made for London Festival Ballet, today English National${NB}Ballet.`],
].map(([a, b, k, why]) => ({ a, b, k, why }));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function tree(stage, list, LIST, panel) {
  const cv = stage.querySelector('canvas');
  const ctx = cv && cv.getContext('2d');
  if (!ctx) return null;
  const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
  const byId = new Map(LIST.map((v, i) => [v.id, i]));
  const Y0 = 1841, Y1 = Math.max(...LIST.map(yearOf)), H = 3.2;
  // Time is drawn eased: the crowded last decades get more room; the year rings keep the scale readable.
  const warp = (y) => Math.pow(Math.max(0, (y - Y0) / (Y1 - Y0)), 1.7);
  const up = (y) => warp(y) * H;

  // Positions: the premiere at the foot of the trunk, every branch fanning out and upward with time.
  const parent = new Map(), kindOf = new Map();
  for (const L of LINKS) if (L.k !== 'shared' && !parent.has(L.b)) { parent.set(L.b, L.a); kindOf.set(L.b, L.k); }
  const branchOf = (id) => kindOf.get(id) || 'staged';
  const P = LIST.map(() => [0, 0, 0]);
  const groups = { staged: [], rebuilt: [], retold: [] };
  LIST.forEach((v, i) => { if (v.id !== 'coralli') groups[branchOf(v.id)].push(i); });
  for (const [k, ids] of Object.entries(groups)) {
    ids.sort((p, q) => yearOf(LIST[p]) - yearOf(LIST[q]));
    ids.forEach((i, n) => {
      const t = warp(yearOf(LIST[i]));
      const a = ANGLE[k] + ((n % 3) - 1) * 0.6 + (ids.length < 4 ? (n - 1) * 0.3 : 0);
      const r = 0.4 + 1.0 * t + (n % 2) * 0.2;
      P[i] = [Math.cos(a) * r, up(yearOf(LIST[i])), Math.sin(a) * r];
    });
  }
  const root = byId.get('coralli');
  P[root] = [0, 0, 0];

  // Every link as a 3D curve: out of the parent's stem, then bending toward the child.
  const curves = LINKS.filter((L) => byId.has(L.a) && byId.has(L.b)).map((L) => {
    const A = P[byId.get(L.a)], B = P[byId.get(L.b)], pts = [];
    const Q = L.k === 'shared'
      ? [(A[0] + B[0]) * 0.75, (A[1] + B[1]) / 2 + 0.25, (A[2] + B[2]) * 0.75]
      : [A[0], A[1] + (B[1] - A[1]) * 0.7, A[2]];
    for (let s = 0; s <= 20; s++) {
      const t = s / 20, u = 1 - t;
      pts.push([0, 1, 2].map((j) => u * u * A[j] + 2 * u * t * Q[j] + t * t * B[j]));
    }
    return { ...L, pts };
  });

  // ---------- projection ----------
  let W = 0, Hh = 0, dpr = 1, F = 1, yaw = -0.5, pitch = 0.16, cxs = 0, cys = 0;
  const D = 6;
  const fit = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = stage.clientWidth; Hh = stage.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
    F = Math.min((0.7 * Hh * D) / H, (W * D) / (W < 600 ? 3.1 : 3.6));
    cxs = W / 2; cys = Hh * 0.53;
  };
  const proj = (p, out) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const x = p[0] * c + p[2] * s, z = -p[0] * s + p[2] * c, y = p[1] - H / 2;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const y2 = y * cp - z * sp, z2 = y * sp + z * cp;
    const k = F / (D + z2);
    out[0] = cxs + x * k; out[1] = cys - y2 * k; out[2] = z2; out[3] = k;
    return out;
  };
  const near = (z) => Math.max(0, Math.min(1, 1 - (z + 1.4) / 2.8));   // 1 in front, 0 at the back

  // ---------- selection ----------
  let sel = root, hover = -1;
  const lit = { nodes: new Set(), links: new Set() };
  const steps = (i) => {   // the primary road back to 1841, root first
    const road = []; let id = LIST[i].id;
    while (id) { road.unshift(id); id = parent.get(id); }
    return road;
  };
  function light(i) {
    lit.nodes.clear(); lit.links.clear();
    const road = steps(i); road.forEach((id) => lit.nodes.add(id));
    for (const c of curves) {
      const onRoad = c.k !== 'shared' && road.includes(c.a) && road.includes(c.b) && parent.get(c.b) === c.a;
      const extra = c.k !== 'shared' && c.b === LIST[i].id && parent.get(c.b) !== c.a;
      const mine = c.k === 'shared' && (c.a === LIST[i].id || c.b === LIST[i].id);
      if (onRoad || extra || mine) { lit.links.add(c); lit.nodes.add(c.a); lit.nodes.add(c.b); }
    }
    say(i, road);
  }
  function say(i, road) {
    if (!panel) return;
    const v = LIST[i], me = v.id;
    const row = (id) => { const w = LIST[byId.get(id)]; return `<span class="tr-sy">${yearOf(w)}</span> <b>${esc(w.name)}</b>`; };
    let h = `<p class="tr-now">${row(me)}</p>`;
    if (me === 'coralli') h += `<p class="tr-why">The${NB}premiere. Every line on${NB}the${NB}tree begins${NB}here.</p>`;
    else {
      h += '<ol class="tr-steps">';
      road.forEach((id, n) => {
        if (!n) { h += `<li>${row(id)}</li>`; return; }
        const L = LINKS.find((x) => x.a === road[n - 1] && x.b === id && x.k !== 'shared');
        h += `<li data-k="${L.k}"><em>${KIND[L.k].name}</em> ${row(id)}<span class="tr-why">${L.why}</span></li>`;
      });
      h += '</ol>';
    }
    const more = LINKS.filter((x) => (x.k === 'shared' && (x.a === me || x.b === me)) || (x.k !== 'shared' && x.b === me && parent.get(me) !== x.a));
    if (more.length) h += `<ul class="tr-also">${more.map((x) => `<li data-k="${x.k}"><em>${x.k === 'shared' ? KIND.shared.name : `Also ${KIND[x.k].name.toLowerCase()}`}</em> ${row(x.a === me ? x.b : x.a)}<span class="tr-why">${x.why}</span></li>`).join('')}</ul>`;
    panel.innerHTML = h;
  }

  // ---------- drawing ----------
  const items = [...list.children];
  const tmp = [0, 0, 0, 0], tmp2 = [0, 0, 0, 0];
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, Hh);
    // Year rings around the trunk, faint, with the year at the left.
    ctx.font = '600 12px "Libre Franklin", system-ui, sans-serif';
    ringBox.length = 0;
    for (const yr of [1850, 1900, 1950, 2000]) {
      const y = up(yr); ctx.beginPath();
      for (let s = 0; s <= 48; s++) { const a = (s / 48) * 6.283; proj([Math.cos(a) * 1.5, y, Math.sin(a) * 1.5], tmp); s ? ctx.lineTo(tmp[0], tmp[1]) : ctx.moveTo(tmp[0], tmp[1]); }
      ctx.strokeStyle = 'rgba(196,193,187,0.07)'; ctx.lineWidth = 1; ctx.setLineDash([]); ctx.stroke();
      proj([0, y, 0], tmp); const rx = Math.max(4, tmp[0] - 1.5 * tmp[3] - 40);
      ctx.fillStyle = 'rgba(149,146,141,0.7)'; ctx.fillText(String(yr), rx, tmp[1] + 4); ringBox.push([rx - 2, tmp[1] - 8, rx + 32, tmp[1] + 8]);
    }
    // Links: the road of the chosen version bright, everything else quiet.
    const any = lit.links.size > 0;
    for (const c of curves) {
      const on = lit.links.has(c);
      if (c.k === 'shared' && !on) continue;
      ctx.beginPath(); let z = 0;
      c.pts.forEach((p, s) => { proj(p, tmp); z += tmp[2]; s ? ctx.lineTo(tmp[0], tmp[1]) : ctx.moveTo(tmp[0], tmp[1]); });
      const dz = near(z / c.pts.length);
      const a = on ? 0.95 : (any ? 0.16 : 0.4) * (0.45 + 0.55 * dz);
      ctx.setLineDash(KIND[c.k].dash); ctx.lineCap = 'butt';
      ctx.lineWidth = KIND[c.k].w * (on ? 1.4 : 1);
      ctx.strokeStyle = `rgba(242,240,236,${a.toFixed(3)})`;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Nodes: crisp points, larger in front; the chosen one gets a ring.
    const me = hover >= 0 ? hover : sel;
    P.forEach((p, i) => {
      proj(p, tmp2); const dz = near(tmp2[2]), on = lit.nodes.has(LIST[i].id);
      S[i][0] = tmp2[0]; S[i][1] = tmp2[1]; S[i][2] = dz;
      const r = i === me ? 4.5 : on ? 3.5 : 2 + 1.2 * dz;
      ctx.fillStyle = `rgba(242,240,236,${on || i === me ? 1 : (any ? 0.3 : 0.5) + 0.45 * dz})`;
      ctx.beginPath(); ctx.arc(tmp2[0], tmp2[1], r, 0, 6.283); ctx.fill();
      if (i === me) { ctx.strokeStyle = 'rgba(242,240,236,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(tmp2[0], tmp2[1], 10, 0, 6.283); ctx.stroke(); }
    });
    place(me, any);
  }

  // Labels never overlap: the chosen version first, then its road, then front to back. Each label tries the right
  // of its point, then the left, with its name, then the year alone; a label with no room hides until focused.
  const S = LIST.map(() => [0, 0, 0]);
  const ringBox = [];
  const order = LIST.map((_, i) => i);
  let wFull = [], wYear = [];
  const measure = () => {
    items.forEach((li) => li.classList.remove('tr-far', 'tr-hide', 'tr-left'));
    wFull = items.map((li) => li.firstElementChild.offsetWidth);
    items.forEach((li) => li.classList.add('tr-far'));
    wYear = items.map((li) => li.firstElementChild.offsetWidth);
    items.forEach((li) => li.classList.remove('tr-far'));
  };
  const LH = 20;
  function place(me, any) {
    const rank = (i) => (i === me ? 1e3 : lit.nodes.has(LIST[i].id) ? 100 : 0) + S[i][2];
    order.sort((p, q) => rank(q) - rank(p));
    const boxes = S.map(([x, y]) => [x - 5, y - 5, x + 5, y + 5]);   // every point is an obstacle
    const free = (b, self) => b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= Hh && boxes.every((o, k) => k === self || o[2] <= b[0] || o[0] >= b[2] || o[3] <= b[1] || o[1] >= b[3]);
    for (const r of ringBox) boxes.push(r);   // the year rings' labels too
    let k = boxes.length;
    for (const i of order) {
      const [x, y, dz] = S[i], li = items[i]; if (!li) continue;
      let pick = null;
      for (const [w, far] of [[wFull[i], false], [wYear[i], true]]) {
        for (const left of i === root ? [true, false] : [false, true]) {
          const bx = left ? x - 12 - w : x + 12, b = [bx, y - LH / 2, bx + w, y + LH / 2];
          if (free(b, i)) { pick = { b, far, left }; break; }
        }
        if (pick) break;
      }
      if (!pick && i === me) pick = { b: [x + 12, y - LH / 2, x + 12 + wFull[i], y + LH / 2], far: false, left: false };
      if (pick) boxes[k++] = pick.b;
      li.classList.toggle('tr-hide', !pick);
      li.classList.toggle('tr-far', !!pick && pick.far);
      li.classList.toggle('tr-left', !!pick && pick.left);
      li.classList.toggle('tr-me', i === me);
      const bx = pick ? pick.b[0] : x + 12;
      li.style.transform = `translate(${bx.toFixed(1)}px, ${(y - LH / 2).toFixed(1)}px)`;
      li.style.opacity = i === me || lit.nodes.has(LIST[i].id) ? 1 : (any ? 0.4 : 0.55) + 0.45 * dz;
    }
  }

  // Pointing at a point works like pointing at its label (the label may be hidden for room); a click opens it.
  const nearest = (e) => {
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = -1, d = 14 * 14;
    S.forEach(([sx, sy], i) => { const q = (sx - x) ** 2 + (sy - y) ** 2; if (q < d) { d = q; best = i; } });
    return best;
  };

  // ---------- loop and input ----------
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let now = 0, last = 0, raf = 0, seen = false, inside = false, drag = null, vel = 0;
  const covered = () => { const d = document.getElementById('versions'); return !!(d && !d.hidden); };
  const loop = (t) => {
    raf = 0;
    if (covered()) { setTimeout(run, 400); return; }
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t; now = t / 1000;
    if (!drag) { if (Math.abs(vel) > 0.01) { yaw += vel * dt; vel *= Math.pow(0.05, dt); } else if (!calm && !inside) yaw += dt * 0.09; }
    draw();
    if (seen && !document.hidden && !calm) raf = requestAnimationFrame(loop);
  };
  const run = () => { if (seen && !document.hidden && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  const once = () => { if (!raf) raf = requestAnimationFrame(loop); };

  stage.classList.add('tr-on');
  fit(); measure(); light(sel);
  if (document.fonts) document.fonts.ready.then(() => { measure(); once(); });
  new ResizeObserver(() => { fit(); once(); }).observe(stage);
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; run(); }).observe(stage);
  document.addEventListener('visibilitychange', run);

  stage.addEventListener('pointerenter', () => { inside = true; });
  stage.addEventListener('pointerleave', () => { inside = false; });
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = { x: e.clientX, x0: e.clientX }; vel = 0; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => { if (!drag) { if (e.target.closest('button')) return; const i = nearest(e); if (i !== hover && (i >= 0 || hover >= 0)) { hover = i; light(i >= 0 ? i : sel); stage.style.cursor = i >= 0 ? 'pointer' : ''; once(); } return; } const dx = e.clientX - drag.x; drag.x = e.clientX; yaw += dx * 0.008; vel = dx * 0.008 * 60; once(); });
  const end = (e) => { const tap = drag && Math.abs(e.clientX - drag.x0) < 5; drag = null; run(); if (tap && e.type === 'pointerup') { const i = nearest(e); if (i >= 0) items[i].querySelector('button').click(); } };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);

  // Pointing at or focusing a version lights its road; leaving returns to the version the crystal shows.
  const at = (e) => { const b = e.target.closest('[data-i]'); return b ? +b.dataset.i : -1; };
  list.addEventListener('pointerover', (e) => { const i = at(e); if (i >= 0 && i !== hover) { hover = i; light(i); once(); } });
  list.addEventListener('pointerout', (e) => { if (!list.contains(e.relatedTarget)) { hover = -1; light(sel); once(); } });
  list.addEventListener('focusin', (e) => { const i = at(e); if (i >= 0) { hover = i; light(i); once(); } });
  list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) { hover = -1; light(sel); once(); } });

  return { mark(i) { if (i === sel) return; sel = i; if (hover < 0) { light(i); once(); } } };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
