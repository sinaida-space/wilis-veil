// The roots of the versions (comment 90): the family tree of Giselle as roots of light growing out of the crystal
// into an Act II glade of light points (drawn in js/crystal-gl.js, steered by js/prism.js). Further out is later:
// each version is a node at a distance set by its year; the roots branch by kind (staged again, rebuilt from records,
// retold) and faint arcs join versions that share people, companies or designs. Every link states its reason, taken
// from the version texts in js/versions.js (and through them from the cited sources); no link is drawn that those
// texts do not name. The labels are the buttons of the version list (#cr-list), so keyboard and screen readers use
// the same list. DRAFT copy.

const NB = '\u00a0';
export const KIND = {
  staged: { name: 'Staged again' },
  rebuilt: { name: 'Rebuilt from records' },
  retold: { name: 'Retold' },
  shared: { name: 'Shared hands' },
};
const TYPE = { staged: 1, rebuilt: 2, retold: 3, shared: 4 };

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
export const FLOOR = -1.75, APEX = -1.32;          // the glade floor and the crystal's lower point (see js/crystal-gl.js)
export const SLOT = { trunk: 25, node: 26 };        // uLit slots: 1..24 links, 25 the trunk, 26.. the versions

// A small seeded random, so the glade is the same on every visit.
function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function roots(LIST, opt = {}) {
  const lite = !!opt.lite, R = rnd(1841);
  const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
  const byId = new Map(LIST.map((v, i) => [v.id, i]));
  const Y0 = 1841, Y1 = Math.max(...LIST.map(yearOf));
  const warp = (y) => Math.pow(Math.max(0, Math.min(1, (y - Y0) / (Y1 - Y0))), 1.35);
  const radius = (y) => 1.2 + 5.0 * warp(y);
  const grown = (y) => 0.04 + 0.9 * warp(y);          // when, in the growth from 0 to 1, a year is reached

  // The first link that is not shared is a version's parent; its kind is the version's branch.
  const parent = new Map(), kindOf = new Map();
  for (const L of LINKS) if (L.k !== 'shared' && !parent.has(L.b)) { parent.set(L.b, L.a); kindOf.set(L.b, L.k); }
  const root = byId.get('coralli');

  // Each branch owns a sector of the glade, wide in proportion to its versions; inside it, versions follow their year.
  const ORDER = ['staged', 'rebuilt', 'retold'], GAP = 0.3;
  const groups = { staged: [], rebuilt: [], retold: [] };
  LIST.forEach((v, i) => { if (i !== root) groups[kindOf.get(v.id) || 'staged'].push(i); });
  const weight = ORDER.map((k) => groups[k].length + 0.8), sum = weight.reduce((a, b) => a + b, 0);
  const span = ORDER.map((_, n) => (Math.PI * 2 - GAP * 3) * weight[n] / sum);
  const phi = LIST.map(() => 0), pos = LIST.map(() => [0, FLOOR + 0.03, 0]);
  let a0 = -span[0] / 2;
  ORDER.forEach((k, n) => {
    const ids = groups[k].sort((p, q) => yearOf(LIST[p]) - yearOf(LIST[q]));
    ids.forEach((i, m) => {
      const f = phi[i] = a0 + span[n] * (m + 0.5) / ids.length, r = radius(yearOf(LIST[i]));
      pos[i] = [r * Math.sin(f), FLOOR + 0.03, r * Math.cos(f)];
    });
    a0 += span[n] + GAP;
  });
  phi[root] = -span[0] / 2 - GAP / 2;                  // the premiere sits under the crystal; it faces you from the gap
  const S = LIST.map((v) => grown(yearOf(v)));
  S[root] = 0.02;

  // ---------- points ----------
  const out = [];
  const put = (p, s, slot, type, seed, along) => out.push(p[0], p[1], p[2], s, slot, type, seed, along);
  const dens = lite ? 17 : 30;
  // Sample a curve evenly by length: f(t) gives a point, cb(point, t, distance) places it.
  const walk = (f, step, cb) => {
    const seg = []; let L = 0, prev = f(0);
    for (let k = 1; k <= 64; k++) { const q = f(k / 64); L += Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]); seg.push(L); prev = q; }
    const n = Math.max(2, Math.round(L / step));
    for (let j = 0; j <= n; j++) {
      const d = (j / n) * L; let k = 0; while (k < 63 && seg[k] < d) k++;
      const lo = k ? seg[k - 1] : 0, t = (k + (seg[k] - lo > 0 ? (d - lo) / (seg[k] - lo) : 0)) / 64;
      cb(f(Math.min(1, t)), Math.min(1, t), d);
    }
    return L;
  };
  const far = LIST.map(() => 0);                       // distance along the roots from the crystal, for the flow of light
  // The trunk: from the crystal's lower point down into the floor, where the premiere stands.
  walk((t) => [0, APEX + (FLOOR + 0.02 - APEX) * t, 0], 1 / dens, (p, t, d) => put(p, 0.0 + 0.02 * t, SLOT.trunk, 8, R(), d * 0.25));
  far[root] = APEX - FLOOR;

  // Links in the order of their child's year, so a parent's distance is known before its children are drawn.
  const tree = LINKS.map((L, n) => ({ ...L, n })).filter((L) => byId.has(L.a) && byId.has(L.b));
  const ordered = tree.filter((L) => L.k !== 'shared').sort((p, q) => S[byId.get(p.b)] - S[byId.get(q.b)]);
  ordered.forEach((L, idx) => {
    const ia = byId.get(L.a), ib = byId.get(L.b), A = pos[ia], B = pos[ib], seed = R() * 6.28;
    const rA = Math.hypot(A[0], A[2]), rB = Math.hypot(B[0], B[2]);
    let dphi = phi[ib] - phi[ia]; while (dphi > Math.PI) dphi -= Math.PI * 2; while (dphi < -Math.PI) dphi += Math.PI * 2;
    const curl = (idx % 2 ? 1 : -1) * 0.75;
    const base = (t) => {
      let r, f;
      if (ia === root) { r = 0.12 + (rB - 0.12) * t; f = phi[ib] + curl * Math.pow(1 - t, 1.6); }
      else { r = rA + (rB - rA) * t; f = phi[ia] + dphi * (t * t * (3 - 2 * t)); }
      const env = Math.sin(Math.PI * t);                // roots meander, never in a straight line
      r += (0.1 * Math.sin(t * 9.4 + seed) + 0.05 * Math.sin(t * 23 + seed * 2.3)) * env;
      f += (0.13 * Math.sin(t * 4.7 + seed * 1.7) + 0.04 * Math.sin(t * 15 + seed)) * env;
      return [r * Math.sin(f), FLOOR + 0.015 + 0.02 * Math.sin(t * 11 + seed), r * Math.cos(f)];
    };
    const type = TYPE[L.k], step = 1 / (dens * (L.k === 'retold' ? 0.7 : 1));
    const sA = S[ia], sB = S[ib], d0 = far[ia];
    const len = walk(base, step, (p, t, d) => {
      if (L.k === 'rebuilt' && ((d * 2.4) % 1) > 0.62) return;     // rebuilt from records: a dashed root
      put(p, sA + (sB - sA) * t, L.n + 1, type, R(), (d0 + d) * 0.25);
    });
    if (!far[ib]) far[ib] = d0 + len;
    // Rootlets: fine side roots that never light, so the main roots read as living things.
    const every = lite ? 0.85 : 0.5;
    for (let d = 0.35; d < len - 0.2; d += every * (0.7 + R() * 0.6)) {
      const t = d / len, p0 = base(t), p1 = base(Math.min(1, t + 0.01));
      let tx = p1[0] - p0[0], tz = p1[2] - p0[2]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const side = R() < 0.5 ? -1 : 1, turn = side * (0.5 + R() * 0.6), bend = side * (R() * 1.2);
      const ln = (0.2 + R() * 0.45) * (0.6 + 0.4 * t), s0 = sA + (sB - sA) * t;
      walk((u) => {
        const ang = turn + bend * u, c = Math.cos(ang), s = Math.sin(ang);
        const dx = tx * c - tz * s, dz = tx * s + tz * c;
        return [p0[0] + dx * ln * u, FLOOR + 0.01, p0[2] + dz * ln * u];
      }, lite ? 1 / 14 : 1 / 24, (p, u) => put(p, s0 + 0.04 * u, L.n + 1, 5, R(), u));
    }
  });
  // Shared hands: arcs of sparse light over the glade, from one version to the other.
  tree.filter((L) => L.k === 'shared').forEach((L) => {
    const ia = byId.get(L.a), ib = byId.get(L.b), A = pos[ia], B = pos[ib];
    const h = 0.35 + 0.1 * Math.hypot(A[0] - B[0], A[2] - B[2]);
    walk((t) => [A[0] + (B[0] - A[0]) * t, FLOOR + 0.03 + h * Math.sin(Math.PI * t), A[2] + (B[2] - A[2]) * t], lite ? 0.16 : 0.1,
      (p, t) => put(p, Math.max(S[ia], S[ib]) + 0.02 + 0.03 * t, L.n + 1, 4, R(), t));
  });
  // The versions themselves.
  LIST.forEach((v, i) => put(pos[i], S[i], SLOT.node + i, 6, 0.9, 0));
  // Faint year rings: 1900, 1950, 2000.
  const rings = [1900, 1950, 2000].map((y) => {
    const r = radius(y), n = Math.round((Math.PI * 2 * r) / (lite ? 0.14 : 0.09));
    for (let k = 0; k < n; k++) { const f = (k / n) * Math.PI * 2; put([r * Math.sin(f), FLOOR + 0.005, r * Math.cos(f)], grown(y), 0, 7, R(), 0); }
    return { y, r, s: grown(y) };
  });
  // The glade: light points on the floor and motes over it, thicker in tufts around the versions.
  const N = lite ? 1300 : 3000;
  for (let k = 0; k < N; k++) {
    let x, z, s;
    if (R() < 0.3) {
      const i = Math.floor(R() * LIST.length), g = Math.sqrt(-2 * Math.log(R() + 1e-6)) * 0.45, f = R() * 6.283;
      x = pos[i][0] + Math.cos(f) * g; z = pos[i][2] + Math.sin(f) * g; s = S[i] + 0.02 + R() * 0.05;
    } else {
      const r = 0.6 + 7.8 * Math.sqrt(R()), f = R() * 6.283;
      x = r * Math.sin(f); z = r * Math.cos(f); s = 0.06 + 0.85 * Math.min(1, r / 7.5) + R() * 0.06;
    }
    put([x, FLOOR + 0.01 + R() * 0.05, z], s, 0, 0, R(), 0);
  }

  // ---------- the road of a version, and what it lights ----------
  const steps = (i) => { const road = []; let id = LIST[i].id; while (id) { road.unshift(id); id = parent.get(id); } return road; };
  const lit = new Float32Array(48);
  function light(i) {
    lit.fill(0);
    const road = steps(i), nodes = new Set(road), me = LIST[i].id;
    tree.forEach((c) => {
      const onRoad = c.k !== 'shared' && road.includes(c.b) && parent.get(c.b) === c.a;
      const extra = c.k !== 'shared' && c.b === me && parent.get(c.b) !== c.a;
      const mine = c.k === 'shared' && (c.a === me || c.b === me);
      if (onRoad || extra || mine) { lit[c.n + 1] = 1; nodes.add(c.a); nodes.add(c.b); }
    });
    lit[SLOT.trunk] = 1;
    nodes.forEach((id) => { lit[SLOT.node + byId.get(id)] = 1; });
    lit[SLOT.node + i] = 2;
    return { lit, any: i !== root, road, nodes };
  }
  function say(i, road, panels, openLabel) {
    const v = LIST[i], me = v.id;
    const row = (id) => { const w = LIST[byId.get(id)]; return `<span class="tr-sy">${yearOf(w)}</span> <b>${esc(w.name)}</b>`; };
    let h = `<p class="tr-now">${row(me)}</p>`;
    if (me === 'coralli') h += `<p class="tr-why">The${NB}premiere. Every root begins${NB}here.</p>`;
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
    if (openLabel) h += `<button type="button" class="cr-open" data-open="${i}">${openLabel}</button>`;
    panels.forEach((p) => { if (p) p.innerHTML = h; });
  }
  return { phi, pos, rings, root, points: new Float32Array(out), light, say, steps };
}

// Labels: the version list's buttons, placed beside their nodes so that none overlap. The chosen version first, then
// its road, then front to back. Each tries the right of its point, then the left, with its name, then the year alone;
// a label with no room hides until focused.
export function labels(list, box) {
  const items = [...list.children], LH = 20;
  let wFull = [], wYear = [];
  const measure = () => {
    items.forEach((li) => li.classList.remove('tr-far', 'tr-hide'));
    wFull = items.map((li) => li.firstElementChild.offsetWidth);
    items.forEach((li) => li.classList.add('tr-far'));
    wYear = items.map((li) => li.firstElementChild.offsetWidth);
    items.forEach((li) => li.classList.remove('tr-far'));
  };
  const order = items.map((_, i) => i);
  // S[i] = [x, y, nearness 0..1, on screen], in CSS pixels of the box; keep = boxes no label may cover.
  function place(S, me, nodes, keep, W, H) {
    const rank = (i) => (i === me ? 1e3 : nodes.has(i) ? 100 : 0) + S[i][2];
    order.sort((p, q) => rank(q) - rank(p));
    const boxes = S.map(([x, y]) => [x - 5, y - 5, x + 5, y + 5]).concat(keep);
    const free = (b, self) => b[0] >= 4 && b[2] <= W - 4 && b[1] >= 0 && b[3] <= H && boxes.every((o, k) => k === self || o[2] <= b[0] || o[0] >= b[2] || o[3] <= b[1] || o[1] >= b[3]);
    for (const i of order) {
      const [x, y, dz, on] = S[i], li = items[i]; if (!li) continue;
      let pick = null;
      if (on) for (const [w, far] of [[wFull[i], false], [wYear[i], true]]) {
        for (const left of [false, true]) {
          const bx = left ? x - 12 - w : x + 12, b = [bx, y - LH / 2, bx + w, y + LH / 2];
          if (free(b, i)) { pick = { b, far }; break; }
        }
        if (pick) break;
      }
      if (!pick && i === me && on) pick = { b: [Math.min(x + 12, W - wFull[i] - 4), y - LH / 2, 0, 0], far: false };
      if (pick) boxes.push(pick.b);
      li.classList.toggle('tr-hide', !pick);
      li.classList.toggle('tr-far', !!pick && pick.far);
      li.classList.toggle('tr-me', i === me);
      const bx = pick ? pick.b[0] : Math.max(4, Math.min(x + 12, W - 140));
      li.style.transform = `translate(${bx.toFixed(1)}px, ${(y - LH / 2).toFixed(1)}px)`;
      li.style.opacity = i === me || nodes.has(i) ? 1 : 0.5 + 0.45 * dz;
    }
  }
  return { measure, place };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
