// The light of Giselle (comment 57): a wire of lamps hung over the Backstage stage, one lamp per moment in the light of
// Giselle, from the candles of the old Opéra to Paris in 2027. Drag the wire to travel along it and turn it; pick a lamp
// and current runs down the wire, the stage takes that lamp's light, and one card opens in the room's column.
// Light graphics or no WebGL2: the same cards in a sideways strip. Every line is stated by the text it links to. DRAFT copy.

const L = (t, u) => ({ t, u });
const SRC = {
  gautier: L('Gautier, libretto, 1882', 'https://fr.wikisource.org/wiki/Giselle'),
  opera: L('Paris Opéra, Giselle', 'https://www.operadeparis.fr/en/season-25-26/ballet/giselle'),
  opera19: L('Paris Opéra, the 19th century', 'https://www.operadeparis.fr/en/about/history/the-paris-opera-in-the-19th-century'),
  enb: L('English National Ballet, Skeaping', 'https://www.ballet.org.uk/blog/mary-skeapings-research-into-recreating-giselle/'),
  moynet: L('Moynet, L’envers du théâtre, 1888', 'https://archive.org/details/lenversdutht00moynuoft'),
  figuier: L('Figuier, Les merveilles de la science, supplement', 'https://archive.org/details/b21496626_0005'),
  brit: L('Britannica, Stagecraft: Electrification', 'https://www.britannica.com/art/stagecraft/Electrification'),
  rbo: L('Royal Ballet and Opera, Giselle', 'https://www.rbo.org.uk/tickets-and-events/giselle-marius-petipa-details'),
  mac: L('MacArthur Foundation, Tipton', 'https://www.macfound.org/fellows/class-of-2008/jennifer-tipton'),
  seattle: L('The Seattle Times, 2003', 'https://archive.seattletimes.com/archive/20030503/giselle03/ballerina-breakdown-gives-grist-to-giselle'),
  semper: L('Semperoper Dresden', 'https://www.semperoper.de/en/whats-on/schedule/stid/giselle/60810.html'),
  pnb: L('Pacific Northwest Ballet', 'https://www.pnb.org/repertory/giselle/'),
  nyu: L('NYU Ballet Center', 'https://balletcenter.nyu.edu/?p=16612'),
  btg: L('British Theatre Guide', 'https://www.britishtheatreguide.info/reviews/akram-khan-s-gi-sadlers-well-13728'),
  harss: L('DanceTabs, 2019', 'https://dancetabs.com/2019/11/bolshoi-ballet-giselle-ratmansky-premiere-moscow/'),
  baker: L('Boston Ballet, Baker interview', 'https://www.bostonballet.org/stories/brandon-stirling-baker-lighting-design/'),
  inger: L('Paris Opéra, Giselle 2027', 'https://www.operadeparis.fr/en/season-26-27/ballet/giselle'),
  visser: L('Paris Opéra, Tom Visser', 'https://www.operadeparis.fr/en/artists/tom-visser'),
};
const YT = (id) => `https://www.youtube.com/watch?v=${id}`;

// act: 1 or 2 labels a line with its act; 0 for both. lamp: the shape hung on the wire; level: how strongly it relights the stage.
export const LIGHT = {
  title: 'The light of Giselle',
  lede: 'Gautier wrote light into the libretto itself: Act I opens when it is barely day, and Act II under the blue glow of a very bright moon. Each lamp on the wire is a moment in the light of Giselle, from the candles of the old Opéra to Paris in 2027.',
  hint: 'Drag the wire to turn it, then pick a lamp.',
  hintLight: 'Scroll sideways from one moment to the next.',
  rows: [
    { year: '1720 to 1822', lamp: 'candle', level: 0.2, name: 'Paris Opéra', who: 'Candles, oil lamps, then gas',
      lines: [
        { act: 0, t: 'Until 1720, J. Moynet writes, tallow candles lit the theatre. The Opéra kept men to snuff them, and the public sometimes applauded their skill.', s: [SRC.moynet] },
        { act: 0, t: 'Wax candles came next at the Opéra, then the Argand lamp, called the quinquet. In 1822 gas arrived on the stage.', s: [SRC.moynet] },
        { act: 0, t: 'Gas needed a lampiste in a small booth at the proscenium. By turning taps he could darken the stage step by step, starting with the footlights, then the first batten.', s: [SRC.moynet] },
        { act: 0, t: 'The great danger of the footlights, Moynet writes, is fire, above all for the light costumes of the ballet.', s: [SRC.moynet] },
      ],
      figs: [
        { src: 'assets/light/herse.webp', w: 900, h: 565, alt: 'Engraving of a gas batten: a long metal hood with a row of gas jets, hung on chains.', cap: 'A herse: a sheet-iron hood over a row of gas jets, hung on chains above the stage. Moynet, 1888, fig. 23.' },
        { src: 'assets/light/gazier.webp', w: 900, h: 754, alt: 'Engraving of a wall of gas taps under painted labels, with a chair at the left.', cap: 'The gasman’s post: taps for the footlights, the side lights, the house and the battens. Moynet, 1888, fig. 24.' },
      ] },
    { year: '1841', lamp: 'gas', level: 0.45, name: 'Paris Opéra', who: 'Sets by Cicéri, gas lighting',
      lines: [
        { act: 1, t: 'Gautier opens Act I on a grape harvest: “il fait à peine jour”, it is barely day.', s: [SRC.gautier] },
        { act: 2, t: '“La lueur bleue d’une lune très-vive”, the blue glow of a very bright moon, lights a scene “d’un aspect froid et vaporeux”, cold and misty.', s: [SRC.gautier] },
        { act: 2, t: 'The dance historian Jane Pritchard links the supernatural mood of Act II to the gas lighting of the Salle Le Peletier, which made moonlight and ghostly effects stronger.', s: [SRC.enb, SRC.opera19] },
        { act: 2, t: 'Serge Lifar called Cicéri “a great specialist of lighting effects, sunrises, moonlight and evocations from beyond the grave”, as the Opéra quotes him.', s: [SRC.opera] },
        { act: 2, t: 'In the synopsis of the Paris Opéra, the first light of day forces the ghosts to flee.', s: [SRC.opera] },
      ],
      watch: { u: YT('rqm-JMVe1Pc'), t: 'Paris Opéra trailer' } },
    { year: '1846', name: 'Paris Opéra', who: 'The electric arc', lamp: 'arc', level: 0.7,
      lines: [
        { act: 0, t: 'Britannica credits the Opéra with the earliest electric arc effect, a beam of sunlight, as early as 1846, and with the earliest spotlight.', s: [SRC.brit] },
        { act: 0, t: 'Moynet calls the electric sun of Le Prophète at the Opéra the most dazzling sun effect of all: it blinds the audience.', s: [SRC.moynet] },
        { act: 0, t: 'At the Opéra, Moynet writes, electric light was all but permanent: a room under the roof held batteries of forty to fifty cells, and wires ran to a cupboard on every level. Special staff ran the service.', s: [SRC.moynet] },
      ],
      figs: [
        { src: 'assets/light/soleil.webp', glow: true, w: 700, h: 1124, alt: 'Engraving of a stagehand beside a cone of metal plates on a tripod, throwing out rays of light, with costumed extras behind him.', cap: 'A sun apparatus: a reflector and a cone of metal plates on a stand, lit by intense oxyhydrogen light. Moynet, 1888, fig. 53.' },
      ] },
    { year: '1879 to 1886', name: 'Paris Opéra', who: 'The incandescent lamp', lamp: 'bulb', level: 0.85,
      lines: [
        { act: 0, t: 'Within one year of Edison’s practical electric lamp of 1879, Britannica writes, the Opéra took up the new system.', s: [SRC.brit] },
        { act: 0, t: 'In 1886 Edison built a dynamo for the Opéra strong enough to feed a thousand incandescent lamps. Louis Figuier writes that it weighed about ten tonnes and stood in the cellars.', s: [SRC.figuier] },
      ],
      figs: [
        { src: 'assets/light/dynamo.webp', w: 760, h: 899, alt: 'Engraving of a heavy dynamo: two tall iron electromagnets over a horizontal armature on a cast-iron bed.', cap: 'Edison’s dynamo for the Opéra, 1886. Figuier, Les merveilles de la science, supplement, fig. 375.' },
      ] },
    { year: '1985', lamp: 'spot', level: 1, name: 'Peter Wright, The Royal Ballet', who: 'Original lighting by Jennifer Tipton, re-created by David Finn',
      lines: [
        { act: 0, t: 'Naming Tipton a Fellow in 2008, the MacArthur Foundation praised her “painterly lighting that evokes mood and sculpts movement” and said she pioneered white light in theatre and dance.', s: [SRC.rbo, SRC.mac] },
      ],
      watch: { u: YT('ynbDOO6qoeo'), t: 'Royal Ballet and Opera trailer' } },
    { year: '1997', lamp: 'spot', level: 1, name: 'Boris Eifman, Red Giselle', who: 'Production design by Slava Okunev',
      lines: [
        { act: 0, t: 'Misha Berson saw a shifting environment of moving mirrors, splashes of bright colour and “imaginative, eerie lighting effects”.', s: [SRC.seattle] },
      ],
      watch: { u: YT('K7-eMk3WkF8'), t: 'Eifman Ballet video' } },
    { year: '2008', lamp: 'spot', level: 1, name: 'David Dawson, Semperoper Ballett', who: 'Lighting by Bert Dalhuysen',
      lines: [], watch: { u: YT('gaY-2sUUcqA'), t: 'Semperoper excerpt' }, s: [SRC.semper] },
    { year: '2011', lamp: 'spot', level: 1, name: 'Pacific Northwest Ballet', who: 'Lighting by Randall G. Chiarelli',
      lines: [
        { act: 0, t: 'In Marian Smith’s notes for the company, every element of the ballet, the lighting among them, helps communicate the contrast between the real world and the unreal one.', s: [SRC.pnb] },
      ],
      watch: { u: YT('2F2ULPppCGE'), t: 'Pacific Northwest Ballet video' } },
    { year: '2016', lamp: 'spot', level: 1, name: 'Akram Khan, English National Ballet', who: 'Lighting by Mark Henderson',
      lines: [
        { act: 0, t: 'The NYU Ballet Center reviewer writes that the lighting “bathes the dancers in ruby reds, heavy chiaroscuro, and strong conelike spots of thick, misty air”.', s: [SRC.nyu] },
        { act: 0, t: 'Vera Liber calls it “dark, murky and disturbing”.', s: [SRC.btg] },
      ],
      watch: { u: YT('EHPT8IglL0s'), t: 'English National Ballet trailer' } },
    { year: '2019', lamp: 'spot', level: 1, name: 'Alexei Ratmansky, Bolshoi Theatre', who: 'Staged from the sources of the period',
      lines: [
        { act: 0, t: 'When the clock strikes midnight, Marina Harss writes, lights begin to flicker in the trees, though their slightly neon tinge mars the effect.', s: [SRC.harss] },
      ],
      watch: { u: YT('xFFuKfyhVuE'), t: 'Bolshoi Theatre video' } },
    { year: 'Boston', lamp: 'spot', level: 1, name: 'Boston Ballet', who: 'Brandon Stirling Baker, lighting director, in his own words',
      lines: [
        { act: 1, t: 'An aesthetic “filled with hope, sunlight, and humanity”, inspired by a storybook romance.', s: [SRC.baker] },
        { act: 2, t: '“A cold afterlife lacking any sense of natural color.” The contrast, he says, “directly matched the choreography”.', s: [SRC.baker] },
      ] },
    { year: '2027', lamp: 'spot', level: 1, name: 'Johan Inger, Paris Opéra', who: 'Lighting by Tom Visser',
      lines: [
        { act: 0, t: 'The Opéra’s biography says Visser began in musical theatre at 18, moved into contemporary dance at 24, and has lit work by Crystal Pite, Alexander Ekman and Inger.', s: [SRC.inger, SRC.visser] },
      ],
      watch: { u: YT('ozQCj7DoQBA'), t: 'Johan Inger on his Giselle' } },
  ],
};


const GAS = [0.93, 0.86, 0.68];                 // the one accent: a pale gas flame
const DIM = [0.42, 0.40, 0.37];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const links = (s) => (s || []).map((x) => `<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}&nbsp;↗</a>`).join(' ');
const ACT = { 1: 'Act I', 2: 'Act II' };
const toHex = (c) => '#' + c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
const reduced = () => document.documentElement.classList.contains('reduce') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const lightGfx = () => document.documentElement.classList.contains('gfx-light');

function card(r, i, n) {
  const srcs = [...new Set([...(r.s || []), ...r.lines.flatMap((l) => l.s || [])])];
  return `<p class="lt-k">${i + 1} of ${n}</p><h4 class="lt-y">${esc(r.year)}</h4><p class="lt-who"><b>${esc(r.name)}</b><br>${esc(r.who)}</p>`
    + r.lines.map((l) => `<p class="lt-line">${l.act ? `<span class="lt-act">${ACT[l.act]}</span> ` : ''}${esc(l.t)}</p>`).join('')
    + (r.figs || []).map((f) => `<figure class="lt-fig"><img src="${esc(f.src)}" width="${f.w}" height="${f.h}" alt="${esc(f.alt)}" loading="lazy" decoding="async"><figcaption>${esc(f.cap)}</figcaption></figure>`).join('')
    + `<p class="lt-src">${links(srcs)}${r.watch ? ` <a class="lt-watch" href="${esc(r.watch.u)}" target="_blank" rel="noopener">Watch: ${esc(r.watch.t)}&nbsp;↗</a>` : ''}</p>`;
}

// ---- the wire: points in 3D, one small WebGL2 layer of its own over the stage ----
const S = 3.4, DROP = 1.1;                     // spacing of the lamps along the wire, length of each cord
function lampPoints(kind, cx, cy, out, li, rnd) {
  const P = (x, y, z, k) => out.push(cx + x * 1.45, cy + y * 1.45, z * 1.45, k, li, 0);   // drawn at a unit scale, hung a little larger
  if (kind === 'candle') {                      // a stick of tallow and its flame
    for (let i = 0; i < 40; i++) P((rnd() - 0.5) * 0.22, -0.2 - rnd() * 1.1, (rnd() - 0.5) * 0.22, 2);
    for (let i = 0; i < 70; i++) { const t = rnd(), a = rnd() * 6.283, r = 0.13 * Math.sin(Math.PI * t) * (1.2 - t); P(Math.cos(a) * r, 0.05 + t * 0.55, Math.sin(a) * r, 3); }
  } else if (kind === 'gas') {                  // a herse: a hood over a row of jets
    for (let i = 0; i < 90; i++) { const x = (rnd() - 0.5) * 2.6, a = rnd() * 3.1416; P(x, -0.1 + Math.sin(a) * 0.32, Math.cos(a) * 0.32, 2); }
    for (let j = 0; j < 7; j++) for (let i = 0; i < 14; i++) { const t = rnd(); P(-1.1 + j * 0.366 + (rnd() - 0.5) * 0.06, -0.45 + t * 0.22, (rnd() - 0.5) * 0.06, 3); }
  } else if (kind === 'arc') {                  // the electric sun: rays from one blinding point
    for (let i = 0; i < 160; i++) { const a = rnd() * 6.283, b = Math.acos(rnd() * 2 - 1), r = Math.pow(rnd(), 2.2) * 1.5; P(Math.sin(b) * Math.cos(a) * r, -0.7 + Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r, 3); }
    for (let i = 0; i < 40; i++) { const t = rnd(), a = rnd() * 6.283; P(Math.cos(a) * 0.25 * t, -t * 0.55, Math.sin(a) * 0.25 * t, 2); }
  } else if (kind === 'bulb') {                 // a glass bulb, a loop of filament
    for (let i = 0; i < 110; i++) { const a = rnd() * 6.283, b = Math.acos(rnd() * 2 - 1); P(Math.sin(b) * Math.cos(a) * 0.42, -0.7 + Math.cos(b) * 0.48, Math.sin(b) * Math.sin(a) * 0.42, 2); }
    for (let i = 0; i < 40; i++) { const a = rnd() * 3.1416; P(Math.cos(a) * 0.14, -0.62 - Math.sin(a) * 0.16, 0, 3); }
    for (let i = 0; i < 24; i++) P((rnd() - 0.5) * 0.24, -0.08 - rnd() * 0.18, (rnd() - 0.5) * 0.24, 2);
  } else {                                      // a modern spot: a drum, a lens, a cone of light below
    for (let i = 0; i < 110; i++) { const a = rnd() * 6.283, y = -rnd() * 0.9; P(Math.cos(a) * 0.38, y, Math.sin(a) * 0.38, 2); }
    for (let i = 0; i < 40; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.34; P(Math.cos(a) * r, -0.95, Math.sin(a) * r, 3); }
    for (let i = 0; i < 90; i++) { const t = rnd(), a = rnd() * 6.283, r = 0.34 + t * 1.1; P(Math.cos(a) * r * rnd(), -0.95 - t * 3, Math.sin(a) * r * rnd(), 4); }
  }
}
function buildWire(rows) {
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const out = [], n = rows.length, W = (n - 1) * S, x0 = -W / 2 - S * 0.6, x1 = W / 2 + S * 0.6;
  for (let i = 0; i < 1400; i++) {              // the cable sags between its hanging points
    const u = i / 1399, x = lerp(x0, x1, u), f = ((x - x0) / S + 0.4) % 1;
    out.push(x, -0.55 * Math.sin(Math.PI * f) + (rnd() - 0.5) * 0.03, (rnd() - 0.5) * 0.03, 0, -1, u);
  }
  rows.forEach((r, i) => {
    const x = -W / 2 + i * S, u = (x - x0) / (x1 - x0);
    for (let k = 0; k < 18; k++) out.push(x, -k / 17 * DROP, 0, 1, i, u);
    lampPoints(r.lamp, x, -DROP, out, i, rnd);
  });
  return { data: new Float32Array(out), count: out.length / 6, x: rows.map((_, i) => -W / 2 + i * S), x0, x1 };
}
const lerp = (a, b, t) => a + (b - a) * t;
const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aK;   // kind, lamp, u along the wire
uniform mat4 uVP; uniform float uRoll, uTime, uSel, uHot, uPulse, uMove, uPx;
out vec4 vC;
void main() {
  float c = cos(uRoll), s = sin(uRoll);
  vec3 p = vec3(aP.x, aP.y * c - aP.z * s, aP.y * s + aP.z * c);   // the wire turns round its own length
  gl_Position = uVP * vec4(p, 1.0);
  float k = aK.x, li = aK.y, own = step(-0.5, li), sel = own * step(abs(li - uSel), 0.1), hot = own * step(abs(li - uHot), 0.1);
  float flick = 1.0 + uMove * 0.12 * sin(uTime * 9.0 + aP.x * 13.0 + aP.y * 7.0);
  vec3 paper = vec3(0.95, 0.94, 0.92), gas = vec3(${GAS.join(', ')});
  float a = k < 0.5 ? 0.75 : k < 1.5 ? 0.55 : k < 2.5 ? 0.8 : k < 3.5 ? 1.0 * flick : 0.16;
  vec3 col = paper;
  if (k > 2.5) col = mix(paper, gas, 0.35 + 0.65 * max(sel, hot));
  if (k > 2.5 && li > -0.5) a *= 0.6 + 0.4 * max(sel, hot);
  if (k > 3.5) a *= sel;                         // a spot's cone shows only when that lamp is on
  float run = k < 0.5 ? exp(-pow((aK.z - uPulse) * 60.0, 2.0)) : 0.0;   // current running down the wire
  col = mix(col, gas, run); a += run * 0.9;
  vC = vec4(col * a, a);
  gl_PointSize = uPx * (k > 2.5 ? 1.6 : 1.0) * (1.0 + run) * (9.0 / gl_Position.w) + 1.0;
}`;
const FS = `#version 300 es
precision mediump float; in vec4 vC; out vec4 o;
void main() { vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; o = vC * (1.0 - r); }`;

function mat(e, t, aspect) {                    // perspective * lookAt, column-major
  const f = 1 / Math.tan((50 * Math.PI) / 360), n = 0.5, fr = 120;
  const zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2], zl = Math.hypot(zx, zy, zz), z = [zx / zl, zy / zl, zz / zl];
  let x = [z[2], 0, -z[0]]; const xl = Math.hypot(...x); x = x.map((v) => v / xl);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
    -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
  const P = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, (2 * fr * n) / (n - fr), 0];
  const M = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let v = 0; for (let k = 0; k < 4; k++) v += P[k * 4 + r] * V[c * 4 + k]; M[c * 4 + r] = v; }
  return M;
}

function init() {
  const panel = document.getElementById('pel-backstage');
  if (!panel) return;
  const rows = LIGHT.rows, n = rows.length;
  // the intro in the room's column, after its pages
  const intro = document.createElement('section');
  intro.className = 'lt-intro'; intro.setAttribute('aria-label', LIGHT.title);
  intro.innerHTML = `<h4 class="lt-title">${esc(LIGHT.title)}</h4><p class="lt-lede">${esc(LIGHT.lede)}</p><p class="lt-hint"></p>`
    + `<button type="button" class="lt-start">Begin with ${esc(rows[0].year)}</button>`
    + `<div class="lt-strip" role="list">${rows.map((r, i) => `<article class="lt-card" role="listitem">${card(r, i, n)}</article>`).join('')}</div>`;
  panel.querySelector('.pel-sp').after(intro);
  // the open card takes the place of the room's pages
  const one = document.createElement('article');
  one.className = 'lt-one'; one.hidden = true; one.setAttribute('aria-live', 'polite');
  panel.appendChild(one);
  // the wire layer and its year buttons
  const layer = document.createElement('div');
  layer.className = 'lt-wire'; layer.hidden = true;
  layer.innerHTML = `<canvas aria-hidden="true"></canvas><div class="lt-years" role="group" aria-label="${esc(LIGHT.title)}">${rows.map((r, i) => `<button type="button" data-i="${i}">${esc(r.year)}</button>`).join('')}</div>`;
  panel.parentNode.insertBefore(layer, panel);
  const cv = layer.querySelector('canvas'), yrs = [...layer.querySelectorAll('.lt-years button')];
  let gl = null, prog, U = {}, wire, vao, raf = 0, sel = -1, hot = -1, pulse = -1, pulseTo = -1;
  let cx = 0, vx = 0, roll = 0.18, vroll = 0, goal = null, last = 0;

  const relight = () => dispatchEvent(new CustomEvent('wv:light', { detail: { room: 'backstage', tint: sel < 0 ? null : toHex(DIM.map((d, k) => lerp(d, GAS[k], rows[sel].level))) } }));
  const show = (i, fromWire) => {
    sel = i;
    yrs.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    if (i < 0) { one.hidden = true; panel.classList.remove('lt-on'); relight(); return; }
    one.innerHTML = `<nav class="lt-nav"><button type="button" data-go="back">Back to Backstage</button><span><button type="button" data-go="-1" ${i ? '' : 'disabled'}>Earlier</button> <button type="button" data-go="1" ${i < n - 1 ? '' : 'disabled'}>Later</button></span></nav>` + card(rows[i], i, n);
    one.hidden = false; panel.classList.add('lt-on'); panel.scrollTop = 0;
    goal = wire ? wire.x[i] : null; pulse = reduced() ? -1 : 0; pulseTo = wire ? (wire.x[i] - wire.x0) / (wire.x1 - wire.x0) : 0;
    relight(); kick();
    if (!fromWire) one.querySelector('.lt-y').focus?.();
  };
  one.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    const g = b.dataset.go;
    if (g === 'back') { show(-1); intro.querySelector('.lt-start').focus(); } else show(Math.max(0, Math.min(n - 1, sel + +g)));
  });
  intro.querySelector('.lt-start').addEventListener('click', () => show(0));
  yrs.forEach((b, i) => {
    b.addEventListener('click', () => show(i, true));
    b.addEventListener('pointerenter', () => { hot = i; kick(); });
    b.addEventListener('pointerleave', () => { hot = -1; kick(); });
    b.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && yrs[i + d]) { e.preventDefault(); yrs[i + d].focus(); show(i + d, true); } });
  });

  function glInit() {
    gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return false;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return false; }
    for (const k of ['uVP', 'uRoll', 'uTime', 'uSel', 'uHot', 'uPulse', 'uMove', 'uPx']) U[k] = gl.getUniformLocation(prog, k);
    wire = buildWire(rows);
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, wire.data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindVertexArray(null);
    cx = wire.x[0];
    return true;
  }
  function kick() { if (!raf && !layer.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const rm = reduced(), w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    let moving = false;
    if (goal !== null && !drag) { const k = rm ? 1 : 1 - Math.exp(-dt * 5); cx += (goal - cx) * k; if (Math.abs(goal - cx) < 0.01) { cx = goal; goal = null; } else moving = true; }
    if (!drag && (Math.abs(vx) > 0.01 || Math.abs(vroll) > 0.001)) { cx += vx * dt; roll += vroll * dt; vx *= Math.exp(-dt * 4); vroll *= Math.exp(-dt * 4); moving = true; }
    cx = Math.max(wire.x[0], Math.min(wire.x[n - 1], cx)); roll = Math.max(-1.1, Math.min(1.1, roll));
    if (pulse >= 0) { pulse += dt * 0.9; if (pulse >= pulseTo) pulse = -1; else moving = true; }
    const aspect = w / Math.max(h, 1), D = aspect < 1.2 ? 9 : 7.5;
    const e = [cx + D * 0.3, 0.6, D], t = [cx, -1.4, 0], VP = mat(e, t, aspect);
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(prog); gl.uniformMatrix4fv(U.uVP, false, VP);
    gl.uniform1f(U.uRoll, roll); gl.uniform1f(U.uTime, now / 1000); gl.uniform1f(U.uSel, sel); gl.uniform1f(U.uHot, hot);
    gl.uniform1f(U.uPulse, pulse); gl.uniform1f(U.uMove, rm ? 0 : 1); gl.uniform1f(U.uPx, 2.6 * dpr);
    gl.bindVertexArray(vao); gl.drawArrays(gl.POINTS, 0, wire.count); gl.bindVertexArray(null);
    // the year buttons ride under their lamps
    const c = Math.cos(roll), s = Math.sin(roll);
    wire.x.forEach((x, i) => {
      const y0 = -DROP - 1.8, p = [x, y0 * c, y0 * s];
      const X = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], Y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], W = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
      const sx = (X / W * 0.5 + 0.5) * w, sy = (0.5 - Y / W * 0.5) * h, off = sx < -60 || sx > w + 60 || W <= 0;
      yrs[i].style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, 0)`;
      yrs[i].style.visibility = off ? 'hidden' : '';
    });
    if (!rm && sel >= 0) moving = true;          // a lit lamp flickers
    if (moving || drag) raf = requestAnimationFrame(frame);
  }
  // drag: sideways travels along the wire, up and down turns it
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, t: performance.now() }; goal = null; cv.setPointerCapture(e.pointerId); kick(); });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const now = performance.now(), dt = Math.max(0.008, (now - drag.t) / 1000), k = 7 / Math.max(cv.clientWidth, 1);   // about one to one: the wire stays under the finger
    const dx = (e.clientX - drag.x) * k, dr = (e.clientY - drag.y) * 0.006;
    cx -= dx; roll += dr; vx = -dx / dt; vroll = dr / dt;
    drag = { x: e.clientX, y: e.clientY, t: now }; kick();
  });
  const end = () => {                           // let go: glide on to the nearest lamp
    if (!drag) return; drag = null;
    const aim = cx + (reduced() ? 0 : Math.max(-S * 1.5, Math.min(S * 1.5, vx * 0.25)));   // a flick moves one lamp or two, no more
    goal = wire.x.reduce((b, x) => (Math.abs(x - aim) < Math.abs(b - aim) ? x : b), wire.x[0]);
    vx = 0; if (reduced()) vroll = 0; kick();
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) < Math.abs(e.deltaY) && !e.shiftKey) return; e.preventDefault(); goal = null; cx += (e.deltaX || e.deltaY) * 0.02; kick(); }, { passive: false });

  const sync = () => {
    const open = !panel.hidden, full = !lightGfx() && (gl || (!lightGfx() && glInit()));
    intro.classList.toggle('strip', !full);
    intro.querySelector('.lt-hint').textContent = full ? LIGHT.hint : LIGHT.hintLight;
    layer.hidden = !(open && full);
    if (!open && sel >= 0) show(-1);
    if (!layer.hidden) kick();
  };
  sync();
  new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', kick);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
// Je suis le spectre d'une rose que tu portais hier au bal.
