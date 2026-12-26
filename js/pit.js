// Orchestra pit page: renders Adolphe Adam's score essays from js/sections.js into scannable horizontal-scroll
// clusters over the 3D Salle Le Peletier orchestra pit point-cloud (js/b101.js), with live inline motif playback.
import { SECTIONS } from './sections.js';
import { getLab, loadSound } from './sound-load.js';

const nb = (s) => String(s).replace(/(^|\s)([A-Za-z]{1,2}|[0-9]{1,2})\s(?=\S)/g, '$1$2\u00a0').replace(/\s(\S+)$/, '\u00a0$1');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const shellAudio = (() => {
  try { return window.parent && window.parent !== window && window.parent.WVShellAudio ? window.parent.WVShellAudio : null; }
  catch (e) { return null; }
})();

const MOTIF_LABELS = {
  giselle: 'Listen: Giselle’s 6/8 theme',
  love: 'Listen: The love theme',
  wilis: 'Listen: The Wilis’ motif',
  chasse: 'Listen: The hunting horns',
};

function card(sp, tag) {
  const paras = Array.isArray(sp.body) ? sp.body : String(sp.body || '').split(/\n\s*\n/);
  const srcs = (sp.sources || []).map((so) => `<p class="b101-src">Source: <a href="${esc(so.u)}" target="_blank" rel="noopener">${esc(so.t)}\u00a0↗</a></p>`).join('');
  const cue = sp.motif ? `<button type="button" class="pit-cue" data-motif="${esc(sp.motif)}" aria-pressed="false"><span class="pit-led" aria-hidden="true"></span><span>${esc(MOTIF_LABELS[sp.motif] || 'Listen to motif')}</span></button>` : '';
  return `<div class="b101-i dot-in">
    ${tag ? `<p class="pit-k">${esc(tag)}</p>` : ''}
    ${sp.h ? `<h3>${esc(sp.h)}</h3>` : ''}
    ${cue}
    ${paras.filter((t) => t.trim()).map((t) => `<p>${esc(nb(t.trim()))}</p>`).join('')}
    ${srcs}
  </div>`;
}

const list = document.getElementById('pit-steps');
if (list) {
  const pit = SECTIONS.find((s) => s.id === 'pit');
  const sp = pit ? pit.spreads : [];
  const byTitle = (t) => sp.find((x) => x.h === t);

  const clusters = [
    {
      id: 'pit-adam', cam: 'overture', sec: 'pit',
      title: 'Adolphe Adam & the 1841 score',
      lead: 'Composed in Paris in spring 1841, signed and dated section by section as the choreography took shape.',
      items: [
        [byTitle('Adolphe Adam'), 'Composer'],
        [byTitle('How fast he wrote'), 'April–June 1841'],
      ],
    },
    {
      id: 'pit-speech', cam: 'pit', sec: 'pit',
      title: 'Music as speech',
      lead: 'In musicologist Marian Smith’s reading, the 1841 orchestra pit spoke for the dancers: mime scenes answered like opera, splitting bright major Act I from flat-key Act II.',
      items: [
        [byTitle('Familiar tunes'), 'Dramaturgy'],
        [byTitle('The 1841 sources'), 'Autograph & Titus score'],
      ],
    },
    {
      id: 'pit-motifs', cam: 'overture', sec: 'pit',
      title: 'The recurring motifs',
      lead: 'Tap any cue to hear Adam’s transcribed melody live from the 1841 piano reduction, or open the full Gramophone.',
      items: [
        [byTitle('Giselle’s tune'), 'Act I · 6/8'],
        [byTitle('The love theme'), 'Act I & II'],
        [byTitle('The Wilis’ music'), 'Act II · Midnight'],
      ],
    },
    {
      id: 'pit-borrowings', cam: 'pit', sec: 'pit',
      title: 'Borrowings & the full score',
      lead: 'Hilarion, the hunting party, eleven borrowed bars, and every theme playable in full on the Gramophone.',
      items: [
        [Object.assign({}, byTitle('Hilarion, the hunt and eleven borrowed bars'), { motif: 'chasse' }), 'Hunt & borrowings'],
        [{ h: 'All fifteen themes on the Gramophone', body: 'Open the Gramophone to hear every transcribed motif from Act I and Act II at 33, 45 or 78 rpm, in orchestra or piano scoring, and keep the record playing while you explore the rest of Wili’s Veil.', sources: [] }, 'Full player'],
      ],
    },
  ];

  list.innerHTML = clusters.map((c) => `
    <li class="ev-step" id="${c.id}" data-cam="${c.cam}" data-sec="${c.sec}"><div class="ev-pin">
      <div class="ev-head dot-in"><h2>${esc(c.title)}</h2><p class="ev-lead">${esc(nb(c.lead))}</p></div>
      <div class="ev-track"><div class="ev-row">${c.items.filter(([x]) => x).map(([x, tag]) => card(x, tag)).join('')}</div></div>
    </div></li>
  `).join('');

  const lastCard = list.querySelector('#pit-borrowings .b101-i:last-child');
  if (lastCard) {
    lastCard.insertAdjacentHTML('beforeend', '<p><a class="pit-go" href="gramophone.html">Open the Gramophone →</a></p>');
  }

  let localHandle = null, localKey = null;
  const cues = [...list.querySelectorAll('.pit-cue')];

  const syncButtons = (activeKey) => {
    cues.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.motif === activeKey)));
  };

  if (shellAudio && shellAudio.player) {
    const unsub = shellAudio.player.subscribe((st) => {
      syncButtons(st.playing && st.track ? st.track.k : null);
    });
    addEventListener('pagehide', unsub, { once: true });
  }

  list.addEventListener('click', (e) => {
    const btn = e.target.closest('.pit-cue');
    if (!btn) return;
    const key = btn.dataset.motif;
    if (shellAudio && shellAudio.player) {
      const p = shellAudio.player;
      const st = p.getState();
      const idx = p.tracks.findIndex((t) => t.k === key);
      if (idx < 0) return;
      if (st.playing && st.index === idx) p.pause();
      else p.drop(idx);
      return;
    }
    const playLocal = (L) => {
      if (!L) return;
      if (localKey === key && localHandle) {
        L.stopAll(); localHandle = null; localKey = null; syncButtons(null);
      } else {
        L.init(); L.setUser(1); L.volume(0.55, 0.08);
        localHandle = L.arrange(key, 'orch'); localKey = key; syncButtons(key);
      }
    };
    const L0 = getLab();
    if (L0) playLocal(L0);
    else loadSound({ lab: true }).then(({ Lab: L }) => playLocal(L), () => {});
  });
}

await import('./house-end.js');
await import('./b101.js');

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
