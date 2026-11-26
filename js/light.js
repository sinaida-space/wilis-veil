// The light of Giselle (comment 57): a timeline set as a Swiss poster over the Backstage stage, after Hofmann's 1959
// Giselle for Basel. One huge year per moment, the facts in a narrow column beside it, the years down the edge. Moving
// on, only the figures that change roll over, like a counter, and the column sets itself line by line. The room's
// column steps aside while the poster is up. Every line is stated by the text it links to. DRAFT copy.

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

// act: 1 or 2 labels a line with its act; 0 for both. level: how strongly the moment relights the stage.
export const LIGHT = {
  title: 'The light of Giselle',
  lede: 'Gautier wrote light into the libretto itself: Act I opens when it is barely day, and Act II under the blue glow of a very bright moon. Each year on the timeline is a moment in the light of Giselle, from the candles of the old Opéra to Paris in 2027.',
  hint: 'Scroll, swipe or use the arrow keys to move through time.',
  rows: [
    { year: '1720 to 1822', level: 0.2, name: 'Paris Opéra', who: 'Candles, oil lamps, then gas',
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
    { year: '1841', level: 0.45, name: 'Paris Opéra', who: 'Sets by Cicéri, gas lighting',
      lines: [
        { act: 1, t: 'Gautier opens Act I on a grape harvest: “il fait à peine jour”, it is barely day.', s: [SRC.gautier] },
        { act: 2, t: '“La lueur bleue d’une lune très-vive”, the blue glow of a very bright moon, lights a scene “d’un aspect froid et vaporeux”, cold and misty.', s: [SRC.gautier] },
        { act: 2, t: 'The dance historian Jane Pritchard links the supernatural mood of Act II to the gas lighting of the Salle Le Peletier, which made moonlight and ghostly effects stronger.', s: [SRC.enb, SRC.opera19] },
        { act: 2, t: 'Serge Lifar called Cicéri “a great specialist of lighting effects, sunrises, moonlight and evocations from beyond the grave”, as the Opéra quotes him.', s: [SRC.opera] },
        { act: 2, t: 'In the synopsis of the Paris Opéra, the first light of day forces the ghosts to flee.', s: [SRC.opera] },
      ],
      watch: { u: YT('rqm-JMVe1Pc'), t: 'Paris Opéra trailer' } },
    { year: '1846', name: 'Paris Opéra', who: 'The electric arc', level: 0.7,
      lines: [
        { act: 0, t: 'Britannica credits the Opéra with the earliest electric arc effect, a beam of sunlight, as early as 1846, and with the earliest spotlight.', s: [SRC.brit] },
        { act: 0, t: 'Moynet calls the electric sun of Le Prophète at the Opéra the most dazzling sun effect of all: it blinds the audience.', s: [SRC.moynet] },
        { act: 0, t: 'At the Opéra, Moynet writes, electric light was all but permanent: a room under the roof held batteries of forty to fifty cells, and wires ran to a cupboard on every level. Special staff ran the service.', s: [SRC.moynet] },
      ],
      figs: [
        { src: 'assets/light/soleil.webp', glow: true, w: 700, h: 1124, alt: 'Engraving of a stagehand beside a cone of metal plates on a tripod, throwing out rays of light, with costumed extras behind him.', cap: 'A sun apparatus: a reflector and a cone of metal plates on a stand, lit by intense oxyhydrogen light. Moynet, 1888, fig. 53.' },
      ] },
    { year: '1879 to 1886', name: 'Paris Opéra', who: 'The incandescent lamp', level: 0.85,
      lines: [
        { act: 0, t: 'Within one year of Edison’s practical electric lamp of 1879, Britannica writes, the Opéra took up the new system.', s: [SRC.brit] },
        { act: 0, t: 'In 1886 Edison built a dynamo for the Opéra strong enough to feed a thousand incandescent lamps. Louis Figuier writes that it weighed about ten tonnes and stood in the cellars.', s: [SRC.figuier] },
      ],
      figs: [
        { src: 'assets/light/dynamo.webp', w: 760, h: 899, alt: 'Engraving of a heavy dynamo: two tall iron electromagnets over a horizontal armature on a cast-iron bed.', cap: 'Edison’s dynamo for the Opéra, 1886. Figuier, Les merveilles de la science, supplement, fig. 375.' },
      ] },
    { year: '1985', level: 1, name: 'Peter Wright, The Royal Ballet', who: 'Original lighting by Jennifer Tipton, re-created by David Finn',
      lines: [
        { act: 0, t: 'Naming Tipton a Fellow in 2008, the MacArthur Foundation praised her “painterly lighting that evokes mood and sculpts movement” and said she pioneered white light in theatre and dance.', s: [SRC.rbo, SRC.mac] },
      ],
      watch: { u: YT('ynbDOO6qoeo'), t: 'Royal Ballet and Opera trailer' } },
    { year: '1997', level: 1, name: 'Boris Eifman, Red Giselle', who: 'Production design by Slava Okunev',
      lines: [
        { act: 0, t: 'Misha Berson saw a shifting environment of moving mirrors, splashes of bright colour and “imaginative, eerie lighting effects”.', s: [SRC.seattle] },
      ],
      watch: { u: YT('K7-eMk3WkF8'), t: 'Eifman Ballet video' } },
    { year: '2008', level: 1, name: 'David Dawson, Semperoper Ballett', who: 'Lighting by Bert Dalhuysen',
      lines: [], watch: { u: YT('gaY-2sUUcqA'), t: 'Semperoper excerpt' }, s: [SRC.semper] },
    { year: '2011', level: 1, name: 'Pacific Northwest Ballet', who: 'Lighting by Randall G. Chiarelli',
      lines: [
        { act: 0, t: 'In Marian Smith’s notes for the company, every element of the ballet, the lighting among them, helps communicate the contrast between the real world and the unreal one.', s: [SRC.pnb] },
      ],
      watch: { u: YT('2F2ULPppCGE'), t: 'Pacific Northwest Ballet video' } },
    { year: '2016', level: 1, name: 'Akram Khan, English National Ballet', who: 'Lighting by Mark Henderson',
      lines: [
        { act: 0, t: 'The NYU Ballet Center reviewer writes that the lighting “bathes the dancers in ruby reds, heavy chiaroscuro, and strong conelike spots of thick, misty air”.', s: [SRC.nyu] },
        { act: 0, t: 'Vera Liber calls it “dark, murky and disturbing”.', s: [SRC.btg] },
      ],
      watch: { u: YT('EHPT8IglL0s'), t: 'English National Ballet trailer' } },
    { year: '2019', level: 1, name: 'Alexei Ratmansky, Bolshoi Theatre', who: 'Staged from the sources of the period',
      lines: [
        { act: 0, t: 'When the clock strikes midnight, Marina Harss writes, lights begin to flicker in the trees, though their slightly neon tinge mars the effect.', s: [SRC.harss] },
      ],
      watch: { u: YT('xFFuKfyhVuE'), t: 'Bolshoi Theatre video' } },
    { year: 'Boston', level: 1, name: 'Boston Ballet', who: 'Brandon Stirling Baker, lighting director, in his own words',
      lines: [
        { act: 1, t: 'An aesthetic “filled with hope, sunlight, and humanity”, inspired by a storybook romance.', s: [SRC.baker] },
        { act: 2, t: '“A cold afterlife lacking any sense of natural color.” The contrast, he says, “directly matched the choreography”.', s: [SRC.baker] },
      ] },
    { year: '2027', level: 1, name: 'Johan Inger, Paris Opéra', who: 'Lighting by Tom Visser',
      lines: [
        { act: 0, t: 'The Opéra’s biography says Visser began in musical theatre at 18, moved into contemporary dance at 24, and has lit work by Crystal Pite, Alexander Ekman and Inger.', s: [SRC.inger, SRC.visser] },
      ],
      watch: { u: YT('ozQCj7DoQBA'), t: 'Johan Inger on his Giselle' } },
  ],
};


const GAS = [0.93, 0.86, 0.68], DIM = [0.42, 0.40, 0.37];   // one accent, a pale gas flame; the stage relights toward it
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const links = (s) => (s || []).map((x) => `<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}&nbsp;↗</a>`).join(' ');
const ACT = { 1: 'Act I', 2: 'Act II' };
const lerp = (a, b, t) => a + (b - a) * t;
const toHex = (c) => '#' + c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
const reduced = () => document.documentElement.classList.contains('reduce') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const yearLines = (y) => y.split(' to ');                  // a span stacks: 1720 over 1822

function column(r) {
  const srcs = [...new Set([...(r.s || []), ...r.lines.flatMap((l) => l.s || [])])];
  return `<p class="ltp-name">${esc(r.name)}</p><p class="ltp-who">${esc(r.who)}</p>`
    + r.lines.map((l) => `<p class="ltp-line">${l.act ? `<span class="ltp-act">${ACT[l.act]}</span> ` : ''}${esc(l.t)}</p>`).join('')
    + (r.figs || []).map((f) => `<figure class="ltp-fig${f.glow ? ' glow' : ''}"><img src="${esc(f.src)}" width="${f.w}" height="${f.h}" alt="${esc(f.alt)}" loading="lazy" decoding="async"><figcaption>${esc(f.cap)}</figcaption></figure>`).join('')
    + `<p class="ltp-src">${links(srcs)}${r.watch ? `<br><a href="${esc(r.watch.u)}" target="_blank" rel="noopener">Watch: ${esc(r.watch.t)}&nbsp;↗</a>` : ''}</p>`;
}

function init() {
  const panel = document.getElementById('pel-backstage');
  if (!panel) return;
  const rows = LIGHT.rows, n = rows.length;
  // the way in, at the end of the room's column
  const intro = document.createElement('section');
  intro.className = 'lt-intro'; intro.setAttribute('aria-label', LIGHT.title);
  intro.innerHTML = `<h4 class="lt-title">${esc(LIGHT.title)}</h4><p class="lt-lede">${esc(LIGHT.lede)}</p><button type="button" class="lt-start">Open the timeline</button>`;
  panel.querySelector('.pel-sp').after(intro);
  // the poster
  const P = document.createElement('section');
  P.className = 'ltp'; P.hidden = true; P.tabIndex = -1; P.setAttribute('aria-label', LIGHT.title);
  P.innerHTML = `<header class="ltp-head"><button type="button" class="ltp-back">Back to Backstage</button><p class="ltp-title">${esc(LIGHT.title)}</p><p class="ltp-count" aria-hidden="true"></p></header>`
    + `<nav class="ltp-index" aria-label="Years">${rows.map((r, i) => `<button type="button" data-i="${i}">${esc(r.year)}</button>`).join('')}</nav>`
    + `<div class="ltp-year" aria-hidden="true"></div><h4 class="ltp-sr"></h4><div class="ltp-col" aria-live="polite"></div><p class="ltp-hint">${esc(LIGHT.hint)}</p>`;
  panel.parentNode.insertBefore(P, panel);
  const yearEl = P.querySelector('.ltp-year'), col = P.querySelector('.ltp-col'), count = P.querySelector('.ltp-count'), sr = P.querySelector('.ltp-sr');
  const idx = [...P.querySelectorAll('.ltp-index button')];
  let cur = -1, busy = 0;

  // the year as rows of character slots; a slot whose figure changes rolls the old one up and the new one in from below
  function setYear(y, still) {
    const want = yearLines(y);
    while (yearEl.children.length > want.length) yearEl.lastChild.remove();
    want.forEach((txt, li) => {
      let row = yearEl.children[li];
      if (!row) { row = document.createElement('div'); row.className = 'ltp-row'; yearEl.appendChild(row); }
      const chars = [...txt];
      while (row.children.length > chars.length) row.lastChild.remove();
      chars.forEach((ch, ci) => {
        let slot = row.children[ci];
        if (!slot) { slot = document.createElement('span'); slot.className = 'ltp-slot'; row.appendChild(slot); }
        const old = slot.lastElementChild;
        if (old && old.textContent === ch && !old.classList.contains('out')) return;
        const g = document.createElement('span'); g.className = 'ltp-g'; g.textContent = ch;
        if (still || !old) { slot.replaceChildren(g); return; }
        const delay = (li * 4 + ci) * 55;
        g.style.animationDelay = old.style.animationDelay = `${delay}ms`;
        old.classList.add('out'); g.classList.add('in'); slot.appendChild(g);
        setTimeout(() => old.remove(), 700 + delay);
      });
    });
  }
  function show(i) {
    if (i === cur || i < 0 || i >= n) return;
    const still = reduced() || cur < 0, r = rows[i];
    cur = i;
    setYear(r.year, still);
    sr.textContent = r.year;
    count.textContent = `${i + 1} / ${n}`;
    idx.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
    col.innerHTML = column(r);
    if (!still) [...col.children].forEach((el, k) => { el.style.animationDelay = `${120 + k * 70}ms`; el.classList.add('set'); });
    col.scrollTop = 0;
    dispatchEvent(new CustomEvent('wv:light', { detail: { room: 'backstage', tint: toHex(DIM.map((d, k) => lerp(d, GAS[k], r.level))) } }));
    busy = performance.now() + (still ? 0 : 420);
  }
  const step = (d) => { if (performance.now() >= busy) show(Math.max(0, Math.min(n - 1, cur + d))); };
  function open(i = 0) { P.hidden = false; panel.classList.add('lt-away'); cur = -1; show(i); P.focus({ preventScroll: true }); }
  function close() {
    P.hidden = true; panel.classList.remove('lt-away'); cur = -1;
    dispatchEvent(new CustomEvent('wv:light', { detail: { room: 'backstage', tint: null } }));
  }
  intro.querySelector('.lt-start').addEventListener('click', () => open(0));
  P.querySelector('.ltp-back').addEventListener('click', () => { close(); intro.querySelector('.lt-start').focus(); });
  idx.forEach((b, i) => b.addEventListener('click', () => show(i)));
  P.addEventListener('keydown', (e) => {
    const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (d && !e.target.closest('.ltp-col')) { e.preventDefault(); step(d); }
    if (e.key === 'Home') show(0); if (e.key === 'End') show(n - 1);
    if (e.key === 'Escape') { close(); intro.querySelector('.lt-start').focus(); }
  });
  let acc = 0;
  P.addEventListener('wheel', (e) => {
    if (e.target.closest('.ltp-col') && col.scrollHeight > col.clientHeight + 2) return;   // the column scrolls itself when it is long
    e.preventDefault(); acc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(acc) > 60) { step(Math.sign(acc)); acc = 0; }
  }, { passive: false });
  let sw = null;
  P.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !e.target.closest('a, button, .ltp-col')) sw = [e.clientX, e.clientY]; });
  P.addEventListener('pointerup', (e) => {
    if (!sw) return; const dx = e.clientX - sw[0], dy = e.clientY - sw[1]; sw = null;
    const d = Math.abs(dx) > Math.abs(dy) ? dx : dy; if (Math.abs(d) > 40) step(d < 0 ? 1 : -1);
  });
  const sync = () => { if (panel.hidden && !P.hidden) close(); };
  new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
// Je suis le spectre d'une rose que tu portais hier au bal.
