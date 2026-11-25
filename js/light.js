// The light of Giselle (comment 57): a score in the middle of the Backstage room. Rows are productions, columns are the
// two acts. Every line is stated by the text it links to; designers and critics speak in their own words. DRAFT copy.
// Tapping an act relights the points of the stage in that act's gaslight tint (an event peletier.js listens to).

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

// act: 1 or 2 puts a line in that act's column; 0 spans both.
export const LIGHT = {
  title: 'The light of Giselle',
  lede: 'Gautier wrote light into the libretto itself: Act I opens when it is barely day, and Act II under the blue glow of a very bright moon. Below, what the sources say about the light of Giselle, from the gas of 1841 to Paris in 2027.',
  acts: ['Act I, day', 'Act II, moonlight'],
  rows: [
    { year: '1720 to 1822', name: 'Paris Opéra', who: 'Candles, oil lamps, then gas',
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
    { year: '1841', name: 'Paris Opéra', who: 'Sets by Cicéri, gas lighting',
      lines: [
        { act: 1, t: 'Gautier opens Act I on a grape harvest: “il fait à peine jour”, it is barely day.', s: [SRC.gautier] },
        { act: 2, t: '“La lueur bleue d’une lune très-vive”, the blue glow of a very bright moon, lights a scene “d’un aspect froid et vaporeux”, cold and misty.', s: [SRC.gautier] },
        { act: 2, t: 'The dance historian Jane Pritchard links the supernatural mood of Act II to the gas lighting of the Salle Le Peletier, which made moonlight and ghostly effects stronger.', s: [SRC.enb, SRC.opera19] },
        { act: 2, t: 'Serge Lifar called Cicéri “a great specialist of lighting effects, sunrises, moonlight and evocations from beyond the grave”, as the Opéra quotes him.', s: [SRC.opera] },
        { act: 2, t: 'In the synopsis of the Paris Opéra, the first light of day forces the ghosts to flee.', s: [SRC.opera] },
      ],
      watch: { u: YT('rqm-JMVe1Pc'), t: 'Paris Opéra trailer' } },
    { year: 'From 1846', name: 'Paris Opéra', who: 'From the arc lamp to electric light',
      lines: [
        { act: 0, t: 'Britannica credits the Opéra with the earliest electric arc effect, a beam of sunlight, as early as 1846, and with the earliest spotlight. Within one year of Edison’s practical electric lamp of 1879, the Opéra took up the new system.', s: [SRC.brit] },
        { act: 0, t: 'Moynet calls the electric sun of Le Prophète at the Opéra the most dazzling sun effect of all: it blinds the audience.', s: [SRC.moynet] },
        { act: 0, t: 'At the Opéra, Moynet writes, electric light was all but permanent: a room under the roof held batteries of forty to fifty cells, and wires ran to a cupboard on every level. Special staff ran the service.', s: [SRC.moynet] },
        { act: 0, t: 'In 1886 Edison built a dynamo for the Opéra strong enough to feed a thousand incandescent lamps. Louis Figuier writes that it weighed about ten tonnes and stood in the cellars.', s: [SRC.figuier] },
      ],
      figs: [
        { src: 'assets/light/soleil.webp', glow: true, w: 700, h: 1124, alt: 'Engraving of a stagehand beside a cone of metal plates on a tripod, throwing out rays of light, with costumed extras behind him.', cap: 'A sun apparatus: a reflector and a cone of metal plates on a stand, lit by intense oxyhydrogen light. Moynet, 1888, fig. 53.' },
        { src: 'assets/light/dynamo.webp', w: 760, h: 899, alt: 'Engraving of a heavy dynamo: two tall iron electromagnets over a horizontal armature on a cast-iron bed.', cap: 'Edison’s dynamo for the Opéra, 1886. Figuier, Les merveilles de la science, supplement, fig. 375.' },
      ] },
    { year: '1985', name: 'Peter Wright, The Royal Ballet', who: 'Original lighting by Jennifer Tipton, re-created by David Finn',
      lines: [
        { act: 0, t: 'Naming Tipton a Fellow in 2008, the MacArthur Foundation praised her “painterly lighting that evokes mood and sculpts movement” and said she pioneered white light in theatre and dance.', s: [SRC.rbo, SRC.mac] },
      ],
      watch: { u: YT('ynbDOO6qoeo'), t: 'Royal Ballet and Opera trailer' } },
    { year: '1997', name: 'Boris Eifman, Red Giselle', who: 'Production design by Slava Okunev',
      lines: [
        { act: 0, t: 'Misha Berson saw a shifting environment of moving mirrors, splashes of bright colour and “imaginative, eerie lighting effects”.', s: [SRC.seattle] },
      ],
      watch: { u: YT('K7-eMk3WkF8'), t: 'Eifman Ballet video' } },
    { year: '2008', name: 'David Dawson, Semperoper Ballett', who: 'Lighting by Bert Dalhuysen',
      lines: [], watch: { u: YT('gaY-2sUUcqA'), t: 'Semperoper excerpt' }, s: [SRC.semper] },
    { year: '2011', name: 'Pacific Northwest Ballet', who: 'Lighting by Randall G. Chiarelli',
      lines: [
        { act: 0, t: 'In Marian Smith’s notes for the company, every element of the ballet, the lighting among them, helps communicate the contrast between the real world and the unreal one.', s: [SRC.pnb] },
      ],
      watch: { u: YT('2F2ULPppCGE'), t: 'Pacific Northwest Ballet video' } },
    { year: '2016', name: 'Akram Khan, English National Ballet', who: 'Lighting by Mark Henderson',
      lines: [
        { act: 0, t: 'The NYU Ballet Center reviewer writes that the lighting “bathes the dancers in ruby reds, heavy chiaroscuro, and strong conelike spots of thick, misty air”.', s: [SRC.nyu] },
        { act: 0, t: 'Vera Liber calls it “dark, murky and disturbing”.', s: [SRC.btg] },
      ],
      watch: { u: YT('EHPT8IglL0s'), t: 'English National Ballet trailer' } },
    { year: '2019', name: 'Alexei Ratmansky, Bolshoi Theatre', who: 'Staged from the sources of the period',
      lines: [
        { act: 0, t: 'When the clock strikes midnight, Marina Harss writes, lights begin to flicker in the trees, though their slightly neon tinge mars the effect.', s: [SRC.harss] },
      ],
      watch: { u: YT('xFFuKfyhVuE'), t: 'Bolshoi Theatre video' } },
    { year: 'Boston', name: 'Boston Ballet', who: 'Brandon Stirling Baker, lighting director, in his own words',
      lines: [
        { act: 1, t: 'An aesthetic “filled with hope, sunlight, and humanity”, inspired by a storybook romance.', s: [SRC.baker] },
        { act: 2, t: '“A cold afterlife lacking any sense of natural color.” The contrast, he says, “directly matched the choreography”.', s: [SRC.baker] },
      ] },
    { year: '2027', name: 'Johan Inger, Paris Opéra', who: 'Lighting by Tom Visser',
      lines: [
        { act: 0, t: 'The Opéra’s biography says Visser began in musical theatre at 18, moved into contemporary dance at 24, and has lit work by Crystal Pite, Alexander Ekman and Inger.', s: [SRC.inger, SRC.visser] },
      ],
      watch: { u: YT('ozQCj7DoQBA'), t: 'Johan Inger on his Giselle' } },
  ],
};

const TINT = { 1: '#c9a46c', 2: '#8fa5c2' };   // the --tint-act1 and --tint-act2 tokens

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const links = (s) => (s || []).map((x) => `<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}&nbsp;↗</a>`).join(' ');
const line = (l) => `<p class="lt-line" data-act="${l.act}">${esc(l.t)} <span class="lt-src">${links(l.s)}</span></p>`;

function build() {
  const el = document.createElement('section');
  el.className = 'lt'; el.hidden = true; el.setAttribute('aria-label', LIGHT.title);
  el.innerHTML = `<header class="lt-head"><h4 class="lt-title">${esc(LIGHT.title)}</h4><p class="lt-lede">${esc(LIGHT.lede)}</p>
    <div class="lt-acts" role="group" aria-label="Relight the stage">${LIGHT.acts.map((a, i) => `<button type="button" data-act="${i + 1}" aria-pressed="false">${esc(a)}</button>`).join('')}</div></header>`
    + LIGHT.rows.map((r) => {
      const col = (a) => r.lines.filter((l) => l.act === a).map(line).join('');
      const span = col(0), one = col(1), two = col(2);
      return `<article class="lt-row"><div class="lt-y">${esc(r.year)}</div><div class="lt-who"><h5>${esc(r.name)}</h5><p>${esc(r.who)}</p>`
        + `<p class="lt-src">${links(r.s)}${r.watch ? ` <a class="lt-watch" href="${esc(r.watch.u)}" target="_blank" rel="noopener">Watch: ${esc(r.watch.t)}&nbsp;↗</a>` : ''}</p></div>`
        + (one || two ? `<div class="lt-c" data-act="1">${one}</div><div class="lt-c" data-act="2">${two}</div>` : '')
        + (span ? `<div class="lt-c lt-span" data-act="0">${span}</div>` : '')
        + (r.figs ? `<div class="lt-figs">${r.figs.map((f) => `<figure class="lt-fig${f.glow ? ' glow' : ''}"><img src="${esc(f.src)}" width="${f.w}" height="${f.h}" alt="${esc(f.alt)}" loading="lazy" decoding="async"><figcaption>${esc(f.cap)}</figcaption></figure>`).join('')}</div>` : '') + '</article>';
    }).join('');
  return el;
}

function init() {
  const panel = document.getElementById('pel-backstage');
  if (!panel) return;
  const el = build(), wide = matchMedia('(min-width: 721px) and (orientation: landscape), (min-width: 901px)');
  let act = 0;
  const place = () => { if (wide.matches) panel.parentNode.insertBefore(el, panel); else panel.querySelector('.pel-sp').after(el); el.classList.toggle('in', !wide.matches); };   // on a phone after the pages, so Previous and Next keep their meaning
  const relight = (a) => {
    act = act === a ? 0 : a;
    el.dataset.act = act;
    el.querySelectorAll('.lt-acts button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.act === act)));
    dispatchEvent(new CustomEvent('wv:light', { detail: { room: 'backstage', tint: act ? TINT[act] : null } }));
  };
  el.addEventListener('click', (e) => {
    if (e.target.closest('a')) return;
    const b = e.target.closest('[data-act]');
    const a = b && +b.dataset.act;
    if (a === 1 || a === 2) relight(a);
  });
  const sync = () => { el.hidden = panel.hidden; if (panel.hidden && act) relight(act); };
  place(); sync();
  wide.addEventListener('change', place);
  new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

// Je suis le spectre d'une rose que tu portais hier au bal.
