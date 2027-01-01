// Orchestra pit page: renders Adolphe Adam's score essays from js/sections.js into guided scroll steps
// under the 3D Salle Le Peletier point cloud (js/b101.js), with live inline motif playback.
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

const shortSource = (so) => {
  if (/Urista/i.test(so.t)) return 'Urista, 2011';
  if (/Macaulay/i.test(so.t)) return 'Macaulay et\u00a0al.';
  if (/Petipa Society/i.test(so.t)) return 'Petipa Society';
  if (/Smith, M\. \(2000\)/i.test(so.t)) return 'Smith, 2000';
  if (/Hibberd/i.test(so.t)) return 'Hibberd, 2002';
  if (/Fullington.*Smith.*2024/i.test(so.t)) return 'Fullington & Smith, 2024';
  if (/Pacific Northwest Ballet/i.test(so.t)) return 'Pacific Northwest Ballet';
  if (/Queensland Ballet/i.test(so.t)) return 'Queensland Ballet, 2022';
  return so.t;
};

function compactSources(items) {
  const seen = new Set();
  const out = [];
  for (const [sp] of items) {
    for (const so of sp?.sources || []) {
      if (seen.has(so.u)) continue;
      seen.add(so.u);
      out.push(`<a href="${esc(so.u)}" target="_blank" rel="noopener">${esc(shortSource(so))}</a>`);
    }
  }
  return out.length ? `<p class="b101-src">${out.join(' ')}</p>` : '';
}

function cueButton(key) {
  return `<button type="button" class="pit-cue" data-motif="${esc(key)}" aria-pressed="false">${esc(nb(MOTIF_LABELS[key] || 'Listen to motif'))}</button>`;
}

function card(sp, tag) {
  const paras = Array.isArray(sp.body) ? sp.body : String(sp.body || '').split(/\n\s*\n/);
  const srcs = (sp.sources || []).map((so) => `<p class="b101-src">Source: <a href="${esc(so.u)}" target="_blank" rel="noopener">${esc(so.t)}\u00a0↗</a></p>`).join('');
  return `<div class="b101-i">
    ${tag ? `<p class="pit-k">${esc(tag)}</p>` : ''}
    ${sp.h ? `<h3>${esc(nb(sp.h))}</h3>` : ''}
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
      id: 'pit-adam', cam: 'auditorium', sec: 'pit',
      title: 'Adolphe Adam & the 1841 score',
      lead: 'Composed in Paris in spring 1841, signed and dated section by section as the choreography took shape.',
      summary: 'Adolphe Adam and how fast he wrote',
      items: [
        [byTitle('Adolphe Adam'), 'Composer'],
        [byTitle('How fast he wrote'), 'April–June 1841'],
      ],
    },
    {
      id: 'pit-speech', cam: 'pit', sec: 'pit',
      title: 'Music as speech',
      lead: 'In musicologist Marian Smith’s reading, the 1841 orchestra pit spoke for the dancers: mime scenes answered like opera, splitting bright major Act I from flat-key Act II.',
      summary: 'Familiar tunes and the 1841 sources',
      items: [
        [byTitle('Familiar tunes'), 'Dramaturgy'],
        [byTitle('The 1841 sources'), 'Autograph & Titus score'],
      ],
    },
    {
      id: 'pit-motifs', cam: 'pit', sec: 'pit', gramLink: true,
      title: 'The recurring motifs',
      lead: 'Tap any cue to hear Adam’s transcribed melody live from the 1841 piano reduction, or open the full Gramophone.',
      summary: 'Notes on the three themes',
      cues: ['giselle', 'love', 'wilis'],
      items: [
        [byTitle('Giselle’s tune'), 'Act I · 6/8'],
        [byTitle('The love theme'), 'Act I & II'],
        [byTitle('The Wilis’ music'), 'Act II · Midnight'],
      ],
    },
    {
      id: 'pit-borrowings', cam: 'pit', sec: 'pit',
      title: 'Borrowings & sources',
      lead: 'Hilarion, the hunting party, eleven borrowed bars, and every theme playable in full on the Gramophone.',
      summary: 'Hilarion, the hunt and the Gramophone',
      cues: ['chasse'],
      gramLink: true,
      items: [
        [byTitle('Hilarion, the hunt and eleven borrowed bars'), 'Hunt & borrowings'],
        [{ h: 'All fifteen themes on the Gramophone', body: 'Open the Gramophone to hear every transcribed motif from Act I and Act II at 33, 45 or 78 rpm, in orchestra or piano scoring, and keep the record playing while you explore the rest of Wili’s Veil.', sources: [] }, 'Full player'],
      ],
    },
  ];

  list.innerHTML = clusters.map((c) => {
    const valid = c.items.filter(([x]) => x);
    const cueGrid = c.cues?.length
      ? `<div class="pit-cues" role="group" aria-label="Listen to motifs">${c.cues.map(cueButton).join('')}${c.gramLink ? '<a class="pit-go" href="gramophone.html">Open the&nbsp;Gramophone</a>' : ''}</div>`
      : '';
    return `<li class="ev-step" id="${c.id}" data-cam="${c.cam}" data-sec="${c.sec}"><div class="ev-pin">
      <div class="ev-head">
        <h2>${esc(nb(c.title))}</h2>
        <p class="ev-lead">${esc(nb(c.lead))}</p>
        ${compactSources(valid)}
      </div>
      ${cueGrid}
      <details class="more-in b101-more">
        <summary>${esc(nb(c.summary))}</summary>
        <div class="b101-original">${valid.map(([x, tag]) => card(x, tag)).join('')}</div>
      </details>
    </div></li>`;
  }).join('');

  const lastCard = list.querySelector('#pit-borrowings .b101-original .b101-i:last-child');
  if (lastCard) {
    lastCard.insertAdjacentHTML('beforeend', '<p><a class="pit-go" href="gramophone.html">Open the&nbsp;Gramophone</a></p>');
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

await import('./b101.js');

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
