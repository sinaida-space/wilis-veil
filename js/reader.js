// The reader: the book from the Archive table, set as a Swiss book page. A running head, the chapter list,
// one generous text column, a margin-note column, previous and next. The text loads from lifar.js on first open.
const NB = ' ';
let root = null, chapters = null, idx = 0, lastFocus = null;

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

function build() {
  root = el('div', 'rd');
  root.id = 'reader';
  root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'rd-h');
  root.innerHTML = `<div class="rd-sheet">
    <header class="rd-head"><span>Archive · The${NB}book</span><span class="rd-run-ch" aria-hidden="true"></span><button type="button" class="rd-close">Close</button></header>
    <nav class="rd-toc" aria-label="Chapters"><ol></ol></nav>
    <article class="rd-text"><h2 id="rd-h" tabindex="-1"></h2><p class="rd-fr" lang="fr"></p><div class="rd-body"></div></article>
    <aside class="rd-margin" aria-label="Margin notes"></aside>
    <footer class="rd-nav"><button type="button" class="rd-prev">Previous</button><span class="rd-pos"></span><button type="button" class="rd-next">Next</button></footer>
  </div>`;
  document.body.append(root);
  const ol = root.querySelector('.rd-toc ol');
  chapters.forEach((c, i) => { const li = el('li'), b = el('button', null, c.title); b.type = 'button'; b.addEventListener('click', () => show(i, true)); li.append(b); ol.append(li); });
  root.querySelector('.rd-close').addEventListener('click', close);
  root.querySelector('.rd-prev').addEventListener('click', () => show(idx - 1, true));
  root.querySelector('.rd-next').addEventListener('click', () => show(idx + 1, true));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') trap(e);
  });
}

function show(i, focus) {
  idx = Math.max(0, Math.min(chapters.length - 1, i));
  const c = chapters[idx] || { title: '', fr: '', body: '', margin: [] };
  root.querySelector('#rd-h').textContent = c.title;
  root.querySelector('.rd-run-ch').textContent = c.title;
  const fr = root.querySelector('.rd-fr'); fr.textContent = c.fr || ''; fr.hidden = !c.fr;
  const body = root.querySelector('.rd-body'); body.replaceChildren(...String(c.body || '').split(/\n\s*\n/).map((p) => el('p', null, p.trim())));
  const notes = Array.isArray(c.margin) ? c.margin : c.margin ? [c.margin] : [];
  root.querySelector('.rd-margin').replaceChildren(...notes.map((n) => el('p', null, n)));
  root.querySelectorAll('.rd-toc button').forEach((b, k) => { if (k === idx) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  root.querySelector('.rd-prev').disabled = idx === 0;
  root.querySelector('.rd-next').disabled = idx >= chapters.length - 1;
  root.querySelector('.rd-pos').textContent = `${idx + 1} of${NB}${chapters.length}`;
  root.scrollTop = 0;
  if (focus) root.querySelector('#rd-h').focus({ preventScroll: true });
}

function trap(e) {
  const f = [...root.querySelectorAll('button:not([disabled]), a[href]')].filter((x) => x.offsetParent);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

export async function openReader(from) {
  lastFocus = from || document.activeElement;
  if (!chapters) { try { chapters = (await import('./lifar.js')).CHAPTERS || []; } catch (e) { chapters = []; } }
  if (!root) build();
  root.hidden = false;
  show(idx, true);
}

function close() {
  root.hidden = true;
  if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
}

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
