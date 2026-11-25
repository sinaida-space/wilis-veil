// How the versions branch (comment 86): the family tree of Giselle in 3D, under the crystal on prism.html.
// Time grows upward from the 1841 premiere. Three branches: staged again, rebuilt from records, retold; faint arcs
// join versions that share people, companies or designs. Every link states its reason, taken from the version texts
// in js/versions.js (and through them from the cited sources); no link is drawn that those texts do not name.
// The labels are the buttons of the version list (#cr-list), positioned over a 2D canvas, so keyboard and screen
// readers use the same list. Renders only while on screen and not under the Versions dialog. DRAFT copy.

const NB = '\u00a0';
const KIND = {
  staged: { name: 'Staged again', dash: [], w: 1.6 },
  rebuilt: { name: 'Rebuilt from records', dash: [7, 5], w: 1.4 },
  retold: { name: 'Retold', dash: [1, 5], w: 2 },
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

  // Motes of light in the volume around the tree: a depth cue that turns with it.
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const motes = Array.from({ length: 70 }, () => { const a = rnd() * 6.283, r = 0.3 + rnd() * 1.5; return [Math.cos(a) * r, rnd() * (H + 0.4) - 0.2, Math.sin(a) * r, rnd()]; });

  // ---------- projection ----------
  let W = 0, Hh = 0, dpr = 1, F = 1, yaw = -0.5, pitch = 0.16, cxs = 0, cys = 0;
  const D = 6;
  const fit = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = stage.clientWidth; Hh = stage.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
    F = Math.min((0.8 * Hh * D) / H, (W * D) / (W < 600 ? 3.1 : 3.6));
    cxs = W / 2; cys = Hh * 0.5;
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
    for (const yr of [1850, 1900, 1950, 2000]) {
      const y = up(yr); ctx.beginPath();
      for (let s = 0; s <= 48; s++) { const a = (s / 48) * 6.283; proj([Math.cos(a) * 1.5, y, Math.sin(a) * 1.5], tmp); s ? ctx.lineTo(tmp[0], tmp[1]) : ctx.moveTo(tmp[0], tmp[1]); }
      ctx.strokeStyle = 'rgba(196,193,187,0.09)'; ctx.lineWidth = 1; ctx.setLineDash([]); ctx.stroke();
      proj([0, y, 0], tmp); ctx.fillStyle = 'rgba(149,146,141,0.7)'; ctx.fillText(String(yr), Math.max(4, tmp[0] - 1.5 * tmp[3] - 40), tmp[1] + 4);
    }
    // Motes.
    for (const m of motes) {
      proj(m, tmp); const a = 0.08 + 0.3 * near(tmp[2]);
      ctx.fillStyle = `rgba(242,240,236,${(a * (0.5 + 0.5 * Math.sin(m[3] * 40 + now * 0.6))).toFixed(3)})`;
      ctx.fillRect(tmp[0], tmp[1], 1.4, 1.4);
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
      ctx.setLineDash(KIND[c.k].dash); ctx.lineCap = 'round';
      ctx.lineWidth = KIND[c.k].w * (on ? 1.5 : 1) * (0.7 + 0.5 * dz);
      ctx.strokeStyle = `rgba(242,240,236,${a.toFixed(3)})`;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Nodes, and the labels (the list buttons) moved onto them.
    P.forEach((p, i) => {
      proj(p, tmp2); const dz = near(tmp2[2]), on = lit.nodes.has(LIST[i].id), me = i === (hover >= 0 ? hover : sel);
      const r = (me ? 7 : on ? 5 : 3.5) * (0.7 + 0.5 * dz);
      const g = ctx.createRadialGradient(tmp2[0], tmp2[1], 0, tmp2[0], tmp2[1], r * 3);
      const a = on || me ? 1 : 0.35 + 0.55 * dz;
      g.addColorStop(0, `rgba(242,240,236,${a})`); g.addColorStop(0.3, `rgba(242,240,236,${a * 0.5})`); g.addColorStop(1, 'rgba(242,240,236,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tmp2[0], tmp2[1], r * 3, 0, 6.283); ctx.fill();
      const li = items[i]; if (!li) return;
      li.style.transform = `translate(${(tmp2[0] + 10).toFixed(1)}px, ${(tmp2[1] - 11).toFixed(1)}px)`;
      li.style.opacity = me || on ? 1 : (any ? 0.3 : 0.45) + 0.5 * dz;
      li.style.zIndex = me ? 30 : on ? 20 : Math.round(dz * 10);
      li.classList.toggle('tr-me', me);
      li.classList.toggle('tr-far', !me && !on && dz < 0.42);   // far side: the year only, the name on focus
      li.classList.toggle('tr-left', i === root || tmp2[0] > W - 70);   // the root, and labels at the right edge, sit left of the dot
    });
  }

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
  fit(); light(sel);
  new ResizeObserver(() => { fit(); once(); }).observe(stage);
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; run(); }).observe(stage);
  document.addEventListener('visibilitychange', run);

  stage.addEventListener('pointerenter', () => { inside = true; });
  stage.addEventListener('pointerleave', () => { inside = false; });
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = { x: e.clientX }; vel = 0; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; drag.x = e.clientX; yaw += dx * 0.008; vel = dx * 0.008 * 60; once(); });
  const end = () => { drag = null; run(); };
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
