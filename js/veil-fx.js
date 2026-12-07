// Site-wide Veil FX:
// - Hover 01 (tuned Veil Smoke: same ink colour, delicate mist, fast onset, slow lingering settle)
// - 3D HRTF binaural ballet hover sounds (04 1841 Music Box Tine for big titles/logos, 05 Tulle & Silver Bell for smaller headings)
// - #4 Curatorial floating preview cards on scholarly source/citation links
// - #5 Armin Hofmann 1959 scroll-inertia ghost echo on poster headings and large year figures

const NOTES = [587.33, 659.25, 698.46, 880.0, 1046.5, 1174.66]; // D5, E5, F5, A5, C6, D6
const BIG_SEL = 'h1, .title, .v-title, .b101-title, .lw-title, .ev-h1, .gr-h1, .tc-title, .nv-mark, .gx-mark, .gx-word, .gx-t, .mn-title';
const SMALL_SEL = 'h2, h3, .pl-name, .nv-btn, .nv-here, .mn-h, .mn-a, .gx-sub a, .b101-toc a, .ev-y, .lw-year';
const ALL_INTERACTIVE_SEL = `${BIG_SEL}, ${SMALL_SEL}`;
const SKIP_ANCESTOR_SEL = '.rd, .src-list, .wv-legal, table, [data-archive], #overture';

let ctx = null;
let masterGain = null;
let convolver = null;
let lastPlayAt = 0;
let noteCounter = 0;

function isReduced() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function isLight() {
  return document.documentElement.classList.contains('gfx-light') ||
    (window.WV_SYS && window.WV_SYS.getTier && window.WV_SYS.getTier() === 'light');
}

function isSoundAllowed() {
  if (window.WVShellAudio && typeof window.WVShellAudio.getMuted === 'function') {
    return !window.WVShellAudio.getMuted();
  }
  try { return localStorage.getItem('wv-sound') === 'on'; } catch (e) { return false; }
}

function readSiteVolume() {
  try {
    const v = parseFloat(localStorage.getItem('wv-nav-vol'));
    if (v >= 0 && v <= 1) return v;
  } catch (e) { /* storage unavailable */ }
  return 0.35;
}

function makeReverbIR(audioCtx) {
  const rate = audioCtx.sampleRate;
  const len = Math.floor(rate * 1.55);
  const buf = audioCtx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.9);
      data[i] = (Math.random() * 2 - 1) * env * 0.4;
    }
  }
  return buf;
}

function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = readSiteVolume() * 0.24;
    convolver = ctx.createConvolver();
    convolver.buffer = makeReverbIR(ctx);
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.34;
    masterGain.connect(ctx.destination);
    masterGain.connect(convolver);
    convolver.connect(wetGain);
    wetGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  if (masterGain) {
    masterGain.gain.setTargetAtTime(readSiteVolume() * 0.24, ctx.currentTime, 0.04);
  }
  return ctx;
}

function playSpatialBallet(size, xNorm, yNorm, seedIdx = 0) {
  if (!isSoundAllowed()) return;
  const nowMs = performance.now();
  if (nowMs - lastPlayAt < 135) return;
  lastPlayAt = nowMs;

  const audio = ensureAudio();
  if (!audio || audio.state !== 'running') return;

  const now = audio.currentTime;
  const panner = audio.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = 1.0;
  panner.maxDistance = 12.0;
  panner.rolloffFactor = 1.1;

  // Map viewport [-1..1] to 3D listener space so left/right & up/down are unmistakable in headphones
  const px = Math.max(-1, Math.min(1, xNorm)) * 3.2;
  const py = Math.max(-1, Math.min(1, yNorm)) * 1.8;
  const pz = -1.35 - (1.0 - Math.min(1, Math.abs(xNorm))) * 0.35;
  panner.positionX.setValueAtTime(px, now);
  panner.positionY.setValueAtTime(py, now);
  panner.positionZ.setValueAtTime(pz, now);
  panner.connect(masterGain);

  const f0 = NOTES[Math.abs(seedIdx) % NOTES.length];

  if (size === 'big') {
    // Sound 04: 1841 Music Box Tine (for logos, display titles, h1)
    const o1 = audio.createOscillator();
    const o2 = audio.createOscillator();
    const g1 = audio.createGain();
    const g2 = audio.createGain();
    o1.type = 'sine';
    o1.frequency.setValueAtTime(f0 * 2.0, now);
    o2.type = 'sine';
    o2.frequency.setValueAtTime(f0 * 5.42, now);
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(0.14, now + 0.003);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(0.038, now + 0.002);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    o1.connect(g1).connect(panner);
    o2.connect(g2).connect(panner);
    o1.start(now);
    o2.start(now);
    o1.stop(now + 1.65);
    o2.stop(now + 0.4);
  } else {
    // Sound 05: Tulle & Silver Bell (for smaller headings & navigation items)
    const len = Math.floor(audio.sampleRate * 0.24);
    const nbuf = audio.createBuffer(1, len, audio.sampleRate);
    const d = nbuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    const ns = audio.createBufferSource();
    ns.buffer = nbuf;
    const bp = audio.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400, now);
    bp.Q.setValueAtTime(2.5, now);
    const ng = audio.createGain();
    ng.gain.setValueAtTime(0.048, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    ns.connect(bp).connect(ng).connect(panner);
    ns.start(now);

    const bell = audio.createOscillator();
    const bg = audio.createGain();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(f0 * 2.0, now + 0.018);
    bg.gain.setValueAtTime(0.0001, now + 0.018);
    bg.gain.linearRampToValueAtTime(0.105, now + 0.028);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
    bell.connect(bg).connect(panner);
    bell.start(now + 0.018);
    bell.stop(now + 1.35);
  }
}

function elementViewportNorm(el, doc) {
  const r = el.getBoundingClientRect();
  let ox = 0, oy = 0;
  if (doc !== document) {
    const frame = document.querySelector('iframe.nv-page');
    if (frame) {
      const fr = frame.getBoundingClientRect();
      ox = fr.left;
      oy = fr.top;
    }
  }
  const cx = ox + r.left + r.width * 0.5;
  const cy = oy + r.top + r.height * 0.5;
  const xNorm = (cx / Math.max(1, window.innerWidth)) * 2 - 1;
  const yNorm = 1 - (cy / Math.max(1, window.innerHeight)) * 2;
  return [xNorm, yNorm];
}

function attachDocument(doc, win = window) {
  if (!doc || !doc.documentElement || doc.documentElement.dataset.wvVeilFx === '1') return;
  const path = (win.location && win.location.pathname) ? win.location.pathname.split('/').pop() : '';
  // Keep plain-text and privacy pages completely unadorned for screen readers & calm reading
  if (/^(text|privacy|404)\.html$/i.test(path)) return;
  doc.documentElement.dataset.wvVeilFx = '1';

  // 1. Inject local SVG #wv-smoke-fx filter + minimal CSS (cursor + hover-01 + curatorial tooltip + Hofmann scroll echo)
  const NS = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.style.pointerEvents = 'none';
  svg.innerHTML = `<filter id="wv-smoke-fx" x="-22%" y="-22%" width="144%" height="144%" color-interpolation-filters="sRGB"><feTurbulence id="wv-smoke-turb" type="fractalNoise" baseFrequency="0.018 0.044" numOctaves="3" seed="11" result="s"/><feDisplacementMap id="wv-smoke-disp" in="SourceGraphic" in2="s" scale="0" xChannelSelector="R" yChannelSelector="G" result="w"/><feGaussianBlur id="wv-smoke-blur" in="w" stdDeviation="0"/></filter>`;
  doc.body.appendChild(svg);

  const st = doc.createElement('style');
  st.textContent = `
html, body { cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cdefs%3E%3Cfilter id='b' x='-40%25' y='-40%25' width='180%25' height='180%25'%3E%3CfeDropShadow dx='0' dy='0' stdDeviation='2.4' flood-color='%237cc8ff' flood-opacity='0.9'/%3E%3C/filter%3E%3C/defs%3E%3Cpath filter='url(%23b)' d='M6 4 L6 21.5 L10.6 17.2 L13.6 23.4 L16 22.2 L13 16 L18.8 16 Z' fill='%230b0d12' stroke='%23e8f4ff' stroke-width='1.35' stroke-linejoin='round'/%3E%3C/svg%3E") 6 4, auto; }
a, button, [role="button"], label, summary { cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cdefs%3E%3Cfilter id='b' x='-40%25' y='-40%25' width='180%25' height='180%25'%3E%3CfeDropShadow dx='0' dy='0' stdDeviation='3.2' flood-color='%238fd4ff' flood-opacity='1'/%3E%3C/filter%3E%3C/defs%3E%3Cpath filter='url(%23b)' d='M6 4 L6 21.5 L10.6 17.2 L13.6 23.4 L16 22.2 L13 16 L18.8 16 Z' fill='%23e8f4ff' stroke='%237cc8ff' stroke-width='1.2' stroke-linejoin='round'/%3E%3C/svg%3E") 6 4, pointer; }
.title, .v-title, .b101-title, .lw-title, .ev-h1, .gr-h1, .tc-title, .lw-year, h1.print { pointer-events: auto !important; }
.wv-smoking { filter: url(#wv-smoke-fx) !important; text-shadow: 0 0 14px rgba(143, 165, 194, 0.22); }
@media (prefers-reduced-motion: reduce) { .wv-smoking { filter: none !important; } }
.wv-cur-card { position: fixed; z-index: 950; max-width: 300px; padding: 12px 14px; background: rgba(7, 8, 11, 0.96); color: #cfccc5; border: 1px solid rgba(207, 204, 197, 0.32); border-top: 3px solid #a68e70; font: 500 12px/17px var(--font, Inter, system-ui, sans-serif); pointer-events: none; opacity: 0; transform: translateY(4px); transition: opacity 0.2s ease, transform 0.2s ease; box-shadow: 0 14px 36px rgba(0, 0, 0, 0.72); }
.wv-cur-card.on { opacity: 1; transform: translateY(0); }
.wv-cur-card .wv-cur-k { display: block; font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: #a68e70; margin-bottom: 4px; }
.wv-cur-card b { display: block; font-weight: 700; font-size: 13px; line-height: 18px; color: #f2f0ec; margin-bottom: 4px; }
.wv-cur-card span { display: block; color: #a29f99; font-size: 11px; line-height: 15px; word-break: break-word; }
.wv-echo { will-change: text-shadow; }
`;
  doc.head.appendChild(st);

  // 2. Hover 01 (Veil Smoke) + 3D HRTF Ballet Sound (04 big / 05 small)
  const turb = doc.getElementById('wv-smoke-turb');
  const disp = doc.getElementById('wv-smoke-disp');
  const blur = doc.getElementById('wv-smoke-blur');
  let smokeTarget = 0, smokeAmt = 0, smokeRaf = 0, smokeLast = 0, smokePhase = 0, smokeEl = null;

  function stepSmoke(now) {
    smokeRaf = 0;
    const dt = smokeLast ? Math.min(0.05, (now - smokeLast) * 0.001) : 0.016;
    smokeLast = now;
    const rate = smokeTarget > smokeAmt ? 10.5 : 1.65;
    smokeAmt += (smokeTarget - smokeAmt) * (1 - Math.exp(-rate * dt));
    smokePhase += dt;
    if (smokeAmt < 0.003 && smokeTarget === 0) {
      smokeAmt = 0;
      if (smokeEl) smokeEl.classList.remove('wv-smoking');
      disp.setAttribute('scale', '0');
      blur.setAttribute('stdDeviation', '0');
      return;
    }
    const fx = (0.018 + 0.004 * Math.sin(smokePhase * 0.85)).toFixed(4);
    const fy = (0.044 + 0.010 * Math.cos(smokePhase * 1.1)).toFixed(4);
    turb.setAttribute('baseFrequency', `${fx} ${fy}`);
    disp.setAttribute('scale', (smokeAmt * 11.5).toFixed(1));
    blur.setAttribute('stdDeviation', (smokeAmt * 0.95).toFixed(2));
    smokeRaf = win.requestAnimationFrame(stepSmoke);
  }

  let activeHoverEl = null;

  doc.addEventListener('pointerover', (e) => {
    const el = e.target && e.target.closest ? e.target.closest(ALL_INTERACTIVE_SEL) : null;
    if (!el || el === activeHoverEl) return;
    if (el.closest(SKIP_ANCESTOR_SEL)) return;
    activeHoverEl = el;

    const isBig = el.matches(BIG_SEL);
    const [xNorm, yNorm] = elementViewportNorm(el, doc);
    playSpatialBallet(isBig ? 'big' : 'small', xNorm, yNorm, noteCounter++);

    // Apply Hover 01 smoke to logos/headings (skip .gx-word which has its own dedicated #veil-smoke in nav-g.js)
    if (!isReduced() && !isLight() && !el.classList.contains('gx-word')) {
      if (smokeEl && smokeEl !== el) smokeEl.classList.remove('wv-smoking');
      smokeEl = el;
      smokeEl.classList.add('wv-smoking');
      smokeTarget = 1;
      if (!smokeRaf) { smokeLast = 0; smokeRaf = win.requestAnimationFrame(stepSmoke); }
    }
  }, { passive: true });

  doc.addEventListener('pointerout', (e) => {
    if (!activeHoverEl) return;
    if (e.relatedTarget && activeHoverEl.contains(e.relatedTarget)) return;
    const leaving = activeHoverEl;
    activeHoverEl = null;
    if (smokeEl === leaving) {
      smokeTarget = 0;
      if (!smokeRaf) { smokeLast = 0; smokeRaf = win.requestAnimationFrame(stepSmoke); }
    }
  }, { passive: true });

  // 3. #4 Curatorial hover previews on scholarly source & citation links
  const curCard = doc.createElement('div');
  curCard.className = 'wv-cur-card';
  curCard.setAttribute('aria-hidden', 'true');
  doc.body.appendChild(curCard);
  let curLink = null;

  function placeCurCard(x, y) {
    const vw = win.innerWidth, vh = win.innerHeight;
    const cw = 280, ch = curCard.offsetHeight || 84;
    const lx = Math.min(vw - cw - 16, Math.max(16, x + 16));
    const ty = y + 18 + ch > vh ? Math.max(16, y - ch - 14) : y + 18;
    curCard.style.left = `${lx}px`;
    curCard.style.top = `${ty}px`;
  }

  doc.addEventListener('pointerover', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a === curLink || a.closest('#overture, header.nv-bar, #menu, footer.wv-foot')) return;
    const href = a.getAttribute('href') || '';
    const parentText = (a.parentElement && a.parentElement.textContent) || '';
    const inSourceEl = !!a.closest('.b101-src, .src, .ev-src, .lt-src, .vs-src, .cite, cite, figcaption') || /^\s*Source:/i.test(parentText);
    const isExtCitation = /^https?:\/\//i.test(href) && !/sinaida\.eu/i.test(href);
    const isSource = inSourceEl || /sources\.html/i.test(href) || isExtCitation;
    if (!isSource) return;
    curLink = a;
    const label = (a.textContent || '').trim().replace(/\s+/g, ' ').replace(/\s*↗\s*$/, '').slice(0, 110);
    let host = 'Wili’s Veil bibliography';
    let kind = 'Published source';
    if (/^https?:\/\//i.test(href)) {
      try {
        const u = new URL(href);
        host = u.hostname.replace(/^www\./, '');
        kind = /doi\.org|cambridge\.org|routledge\.com|pressbooks|jstor/i.test(host) ? 'Academic publication' : 'Archival / institutional record';
      } catch (err) { /* keep default */ }
    }
    const meta = a.getAttribute('title') || `${host} · Opens external source`;
    curCard.innerHTML = '';
    const k = doc.createElement('span');
    k.className = 'wv-cur-k';
    k.textContent = kind;
    const b = doc.createElement('b');
    b.textContent = label || 'Archival source';
    const sp = doc.createElement('span');
    sp.textContent = meta;
    curCard.append(k, b, sp);
    placeCurCard(e.clientX, e.clientY);
    curCard.classList.add('on');
  }, { passive: true });

  doc.addEventListener('pointermove', (e) => {
    if (curLink) placeCurCard(e.clientX, e.clientY);
  }, { passive: true });

  doc.addEventListener('pointerout', (e) => {
    if (!curLink) return;
    if (e.relatedTarget && curLink.contains(e.relatedTarget)) return;
    curLink = null;
    curCard.classList.remove('on');
  }, { passive: true });

  // 4. #5 Armin Hofmann 1959 scroll-inertia ghost echo on poster headings and large figures (refreshes for dynamic DOM)
  if (!isReduced() && !isLight()) {
    const ECHO_SEL = '.title, .v-title, .b101-title, .lw-title, .ev-h1, .gr-h1, .tc-title, .print, h1, .lw-year, .vs-yr, .b1-num, .lt-yr, .ev-y';
    let echoEls = [];
    let lastScan = 0;
    const scanEcho = () => {
      const now = performance.now();
      if (now - lastScan < 600 && echoEls.length) return echoEls;
      lastScan = now;
      echoEls = [...doc.querySelectorAll(ECHO_SEL)].filter((el) => !el.closest('#overture, .rd'));
      echoEls.forEach((el) => el.classList.add('wv-echo'));
      return echoEls;
    };
    scanEcho();
    let lastY = win.scrollY || 0;
    let vel = 0;
    let echoRaf = 0;
    const tickEcho = () => {
      echoRaf = 0;
      vel *= 0.84;
      const list = scanEcho();
      if (Math.abs(vel) < 0.25) {
        vel = 0;
        list.forEach((el) => { el.style.textShadow = ''; });
        return;
      }
      const dy = Math.max(-14, Math.min(14, vel * 0.42));
      const alpha = Math.min(0.36, Math.abs(vel) * 0.014);
      const blurPx = Math.min(12, Math.abs(vel) * 0.35);
      const shadow = `0 ${dy.toFixed(1)}px ${blurPx.toFixed(1)}px rgba(207, 204, 197, ${alpha.toFixed(3)}), 0 ${(dy * 1.8).toFixed(1)}px ${(blurPx * 1.6).toFixed(1)}px rgba(143, 165, 194, ${(alpha * 0.65).toFixed(3)})`;
      list.forEach((el) => { el.style.textShadow = shadow; });
      echoRaf = win.requestAnimationFrame(tickEcho);
    };
    win.addEventListener('scroll', () => {
      const y = win.scrollY || 0;
      const dy = y - lastY;
      lastY = y;
      vel = Math.max(-36, Math.min(36, vel * 0.45 + dy * 0.85));
      if (!echoRaf && Math.abs(vel) > 0.6) echoRaf = win.requestAnimationFrame(tickEcho);
    }, { passive: true });
  }
}

function bootAll() {
  attachDocument(document, window);
  const frame = document.querySelector('iframe.nv-page');
  if (frame) {
    const tryFrame = () => {
      try {
        if (frame.contentDocument && frame.contentDocument.readyState !== 'loading') {
          attachDocument(frame.contentDocument, frame.contentWindow);
        }
      } catch (e) { /* cross-origin */ }
    };
    tryFrame();
    frame.addEventListener('load', tryFrame);
  }
}

window.WVVeilFX = { attachDocument, playSpatialBallet };
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootAll);
} else {
  bootAll();
}

// Je suis le spectre d'une rose que tu portais hier au bal.
