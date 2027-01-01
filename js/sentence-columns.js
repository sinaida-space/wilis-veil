// Text set in CSS columns breaks where the column is full, often in the middle of a sentence. This puts each
// column break at the sentence end that keeps the columns closest to even. The text itself is never changed; on every new layout the original returns first.
const ABBR = /(?:\b[A-Za-z]|\bSt|\bMr|\bMrs|\bDr|\bpp?|\bvol|\bno|\beds?|\bcf|\bvs|\bca|\bc)\.$/;
const START = /[A-Z0-9“‘"'(«À-Ý]/;

// character offsets in el.textContent where a new sentence begins
function sentenceStarts(text) {
  const out = [];
  const re = /[.!?…][”’"')\]»]*\s+/g;
  let m;
  while ((m = re.exec(text))) {
    const end = m.index + m[0].length;
    if (end >= text.length || !START.test(text[end])) continue;
    if (ABBR.test(text.slice(Math.max(0, m.index - 4), m.index + 1))) continue;
    out.push(end);
  }
  return out;
}

// a DOM position for a character offset inside el
function pointAt(el, offset) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let n, seen = 0;
  while ((n = w.nextNode())) {
    if (seen + n.length >= offset) return [n, offset - seen];
    seen += n.length;
  }
  return null;
}

// the y of a character offset inside p, relative to the block
function yAt(p, offset, top) {
  const a = pointAt(p, offset); if (!a) return null;
  const r = document.createRange(); r.setStart(...a);
  const b = pointAt(p, Math.min(offset + 1, p.textContent.length)); if (!b) return null; r.setEnd(...b);
  const q = [...r.getClientRects()].find((x) => x.height > 0);
  return q ? q.top - top : null;
}

// Lay the text out as one column of the same width, find the sentence ends nearest to each 1/n of its height,
// and force the column breaks there.
function fix(block) {
  const cs = getComputedStyle(block);
  const n = parseInt(cs.columnCount, 10);
  if (!(n > 1) || !block.offsetParent) return;
  const gap = parseFloat(cs.columnGap) || 0;
  const w = (block.getBoundingClientRect().width - gap * (n - 1)) / n;
  block.style.columns = 'auto'; block.style.width = w + 'px';
  const top = block.getBoundingClientRect().top, H = block.scrollHeight;
  const cands = [];
  for (const p of block.querySelectorAll(':scope > p')) {
    cands.push({ p, at: 0, y: p.getBoundingClientRect().top - top });
    for (const at of sentenceStarts(p.textContent)) { const y = yAt(p, at, top); if (y != null) cands.push({ p, at, y }); }
  }
  block.style.columns = ''; block.style.width = '';
  const picks = [];
  for (let k = 1; k < n; k++) {
    const want = (H * k) / n;
    let best = null;
    for (const c of cands) if (c.y > 0 && !picks.includes(c) && (!best || Math.abs(c.y - want) < Math.abs(best.y - want))) best = c;
    if (best) picks.push(best);
  }
  // split from the end of each paragraph backwards, so earlier offsets stay valid
  picks.sort((x, y) => (x.p === y.p ? y.at - x.at : 0));
  for (const c of picks) {
    if (c.at === 0) { c.p.classList.add('col-next'); continue; }
    const at = pointAt(c.p, c.at); if (!at) continue;
    const rest = document.createRange(); rest.setStart(...at); rest.setEnd(c.p, c.p.childNodes.length);
    const q = document.createElement('p'); q.className = 'col-next col-cont';
    q.appendChild(rest.extractContents()); c.p.after(q);
  }
}

const original = new WeakMap();
export function sentenceColumns(blocks) {
  const run = () => blocks.forEach((b) => {
    if (!original.has(b)) original.set(b, b.innerHTML); else b.innerHTML = original.get(b);
    fix(b);
  });
  let t = 0;
  const later = () => { cancelAnimationFrame(t); t = requestAnimationFrame(run); };
  addEventListener('resize', later);
  document.addEventListener('toggle', later, true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  addEventListener('load', later);
  later();
}

// On From the other side (another.html), balance the two-column spreads in Beyond ballet and open any closed
// disclosure targeted by a URL hash.
if (typeof document !== 'undefined' && document.body && document.body.classList.contains('rd-page')) {
  const blocks = [...document.querySelectorAll('.bbp-text')];
  if (blocks.length) sentenceColumns(blocks);

  const openTarget = () => {
    const id = location.hash ? decodeURIComponent(location.hash.slice(1)) : '';
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    let opened = false;
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (p.tagName === 'DETAILS' && !p.open) { p.open = true; opened = true; }
    }
    if (opened) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
  };
  openTarget();
  addEventListener('hashchange', openTarget);
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
