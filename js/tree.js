// How the versions are related (comments 86, 90, 91): staged again, rebuilt from records, retold, and shared hands.
// Every link states its reason, taken from the version texts in js/versions.js (and through them from the cited
// sources); no link is listed that those texts do not name. On prism.html the reasons fill the panel beside the
// version list. DRAFT copy.

const NB = '\u00a0';
export const KIND = {
  staged: { name: 'Staged again' },
  rebuilt: { name: 'Rebuilt from records' },
  retold: { name: 'Retold' },
  shared: { name: 'Shared hands' },
};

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
// The line of a version back to 1841: its parents (the first link that is not shared), each step with its reason,
// and the versions it shares hands with. Written into the panel beside the version list on prism.html.
export function lineage(LIST) {
  const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
  const byId = new Map(LIST.map((v, i) => [v.id, i]));
  const parent = new Map();
  for (const L of LINKS) if (L.k !== 'shared' && !parent.has(L.b)) parent.set(L.b, L.a);
  const road = (i) => { const r = []; let id = LIST[i].id; while (id) { r.unshift(id); id = parent.get(id); } return r; };
  function say(i, panels, openLabel) {
    const v = LIST[i], me = v.id, steps = road(i);
    const row = (id) => { const w = LIST[byId.get(id)]; return `<span class="tr-sy">${yearOf(w)}</span> <b>${esc(w.name)}</b>`; };
    let h = `<p class="tr-now">${row(me)}</p>`;
    if (me === 'coralli') h += `<p class="tr-why">The${NB}premiere. Every line begins${NB}here.</p>`;
    else {
      h += '<ol class="tr-steps">';
      steps.forEach((id, n) => {
        if (!n) { h += `<li>${row(id)}</li>`; return; }
        const L = LINKS.find((x) => x.a === steps[n - 1] && x.b === id && x.k !== 'shared');
        h += `<li data-k="${L.k}"><em>${KIND[L.k].name}</em> ${row(id)}<span class="tr-why">${L.why}</span></li>`;
      });
      h += '</ol>';
    }
    const more = LINKS.filter((x) => (x.k === 'shared' && (x.a === me || x.b === me)) || (x.k !== 'shared' && x.b === me && parent.get(me) !== x.a));
    if (more.length) h += `<ul class="tr-also">${more.map((x) => `<li data-k="${x.k}"><em>${x.k === 'shared' ? KIND.shared.name : `Also ${KIND[x.k].name.toLowerCase()}`}</em> ${row(x.a === me ? x.b : x.a)}<span class="tr-why">${x.why}</span></li>`).join('')}</ul>`;
    if (openLabel) h += `<button type="button" class="cr-open" data-open="${i}">${openLabel}</button>`;
    panels.forEach((p) => { if (p) p.innerHTML = h; });
  }
  return { say };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
