// Finds visible pieces of text that overlap each other on a page: every text line is measured as the browser lays it
// out, and two lines from different elements may not share any pixel. Used by the smoke tests; runs in the page.
export function overlaps(scope = document.body, pad = 2) {
  const styleCache = new Map();
  const styleOf = (e) => {
    let c = styleCache.get(e);
    if (!c) { c = getComputedStyle(e); styleCache.set(e, c); }
    return c;
  };
  const seenCache = new Map();
  // Shown at all: rendered, not inside a closed disclosure, and not (nearly) transparent anywhere up the tree.
  const seen = (el) => {
    if (seenCache.has(el)) return seenCache.get(el);
    let ok = true;
    if (!el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true, opacityProperty: true })) ok = false;
    else if (el.closest('details:not([open])') && !el.closest('summary')) ok = false;
    else for (let e = el; e && e !== document.documentElement; e = e.parentElement) if (+styleOf(e).opacity < 0.05) { ok = false; break; }
    seenCache.set(el, ok);
    return ok;
  };
  const clipRectCache = new Map();
  const clipRect = (e) => {
    if (clipRectCache.has(e)) return clipRectCache.get(e);
    const c = styleOf(e);
    const q = /(hidden|clip|auto|scroll)/.test(c.overflow + c.overflowX + c.overflowY) ? e.getBoundingClientRect() : null;
    clipRectCache.set(e, q);
    return q;
  };
  // A line inside a box that hides its overflow shows only where the two meet (a folded list shows nothing).
  const clip = (el, r) => {
    // Intersect the viewport before testing pinned bars. A display title may bleed past
    // the left edge, but the off-screen part cannot make it visible through the header.
    let L = Math.max(0, r.left), T = Math.max(0, r.top), R = Math.min(innerWidth, r.right), B = Math.min(innerHeight, r.bottom);
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {   // the line's own box clips too (line-clamp)
      const q = clipRect(e);
      if (!q) continue;
      L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom);
      if (R <= L || B <= T) return null;
    }
    return { left: L, top: T, right: R, bottom: B, width: R - L, height: B - T };
  };
  // Bars pinned over the page with a near-opaque ground (the sticky header) cover what scrolls beneath them.
  const covers = [...document.querySelectorAll('body *')].filter((e) => {
    const c = styleOf(e);
    if (!/^(fixed|sticky)$/.test(c.position) && !e.hasAttribute('data-covers')) return false;   // or a closing band that rises over a fixed stage
    const m = c.backgroundColor.match(/rgba?\(([^)]+)\)/), a = m ? (m[1].split(',')[3] === undefined ? 1 : +m[1].split(',')[3]) : 0;
    return a >= 0.85 && seen(e);
  }).map((e) => ({ e, r: e.getBoundingClientRect() }));
  // What of a line shows below such a bar: the part under it is cut away, a line wholly under it is gone.
  const uncover = (el, b) => {
    for (const { e, r } of covers) {
      if (e.contains(el) || b.left >= r.right || b.right <= r.left || b.top >= r.bottom || b.bottom <= r.top) continue;
      if ((b.top >= r.top || r.top <= 0) && b.bottom <= r.bottom) return null;   // a bar at the top edge also hides what is above the screen
      // a line crossing the bar's upper edge shows only above it
      if (b.top < r.top && b.bottom <= r.bottom && b.left >= r.left && b.right <= r.right) b = { ...b, bottom: r.top, height: r.top - b.top };
      else if (b.top < r.bottom && b.bottom > r.bottom && b.left >= r.left && b.right <= r.right) b = { ...b, top: r.bottom, height: b.bottom - r.bottom };
    }
    return b;
  };
  const boxes = [];
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, { acceptNode: (t) => (t.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  for (let t; (t = walker.nextNode());) {
    const el = t.parentElement;
    if (!el || el.closest('[aria-hidden="true"], .vh, .sr, .skip, script, style, noscript')) continue;
    const r = document.createRange(); r.selectNodeContents(t);
    const rects = r.getClientRects();
    let onScreen = false;
    for (const raw of rects) {
      if (raw.width > 1 && raw.height > 1 && raw.bottom > 0 && raw.top < innerHeight) { onScreen = true; break; }
    }
    if (!onScreen || !seen(el)) continue;
    const lh = parseFloat(styleOf(el).lineHeight) || 0;
    const text = t.textContent.trim().slice(0, 40);
    for (const raw of rects) {
      if (raw.width <= 1 || raw.height <= 1 || raw.bottom <= 0 || raw.top >= innerHeight) continue;
      const c = clip(el, raw), b = c && uncover(el, c);   // what of the line shows through clipping boxes and pinned bars
      if (b && b.width > 1 && b.height > 1 && b.bottom > 0 && b.top < innerHeight) boxes.push({ el, b, lh, text, thickness: Math.min(raw.width,raw.height) });
    }
  }
  const out = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const p = boxes[i], q = boxes[j];
    if (p.el === q.el || p.el.contains(q.el) || q.el.contains(p.el)) continue;
    // A line's glyph box can be taller than its line height (display type set tight): half of that extra spills past
    // each side of the line, and only that may meet the next line. A line's thickness is its short side, so turned
    // titles are measured the same way. Use the original dimensions for this calculation:
    // e.g. the last 20 pixels of a vertical line disappearing behind a header still have the same leading.
    // Poster headlines are set by cap height, so their line boxes meet while the letters do not. Between two lines of
    // one such heading, only the band from the ascender to the baseline is compared (Inter: .2 and .24 em trimmed).
    const h = p.el.closest('h1, h2'), poster = h && h === q.el.closest('h1, h2') && p.el.closest('.line') && q.el.closest('.line');
    const ink = (o) => {
      if (!poster || styleOf(o.el).writingMode !== 'horizontal-tb') return o.b;
      const f = parseFloat(styleOf(o.el).fontSize), top = o.b.top + .2 * f, bottom = o.b.bottom - .24 * f;
      return { left: o.b.left, right: o.b.right, top, bottom };
    };
    const a = ink(p), b = ink(q), spill = (o) => Math.max(0, o.thickness - (o.lh || 1e9)) / 2;
    const v = pad + spill(p) + spill(q);
    if (a.left < b.right - v && b.left < a.right - v && a.top < b.bottom - v && b.top < a.bottom - v) out.push(`“${p.text}” × “${q.text}”`);
  }
  return [...new Set(out)];
}
