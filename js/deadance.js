/* Wili's Veil: "Do the dead dance", a hidden 8-bit game. DRAFT strings.
 * Act II at night: the Wilis make Albert dance. Tap, click or press Space and he leaps; let him sink and the
 * gravestones and crosses below, or the tree crowns above, end the dance. Endless; the count is kept for this
 * visit only (nothing is stored).
 * Opened by: dance() in the console, a click on "Act II" in the paper theatre, three clicks on a cross
 * (the marble cross note in the theatre and on the walk), or openDance() from any module.
 * Music: Adam, Giselle (1841), No. 16, the animato after Myrtha refuses Giselle's plea for Albert, read by eye
 * from the 1841 piano score (printed p. 101) and arranged as a chip loop: pulse lead, triangle bass, noise.
 * The fourth phrase, which turns the sequence back to A minor so it can loop, is an arrangement, not Adam.
 * Plain canvas and Web Audio, no libraries, nothing loads until the game opens.
 */
const T = {
  title: 'Do the dead dance',
  how: 'Tap, click or press Space to leap. The Wilis want Albert to dance until he falls.',
  ready: 'Tap or press Space to dance',
  over: 'The Wilis win tonight.',
  again: 'Tap or press Space to dance again',
  passes: (n) => `Passes ${n}`,
  best: (n) => `Best tonight ${n}`,
  credit: 'Music: Adolphe Adam, Giselle (1841), No. 16, where Giselle begs the Queen of the Wilis to spare Albert and Myrtha refuses. Read from the 1841 piano score and arranged for 8‑bit.',
  soundOn: 'Sound on', soundOff: 'Sound off', close: 'Close ×',
};

// ---- Palette: Act II blue, a handful of colours like an old home computer ----
const C = {
  sky0: '#060a1c', sky1: '#0b1433', sky2: '#13204d', star: '#9fb4ff', moon: '#e4ecff', moonS: '#a9bbef',
  far: '#050916', near: '#03060f', crown0: '#0c2233', crown1: '#163a4c', crown2: '#24566a', crownE: '#061019',
  stone0: '#55689c', stone1: '#8698c8', stone2: '#b9c6ea', cross: '#c9d5f7', crossS: '#7f92c6',
  grass0: '#0d2a33', grass1: '#1a4450', mist: '#9fb4ff', wili: '#dfe7ff',
  h: '#2a3360', s: '#e9d9c8', w: '#eef2ff', t: '#3d5fc0', b: '#c9a84a', l: '#dfe6ff', d: '#1b2246',
};
// Albert, 11 by 16: feet together, and the entrechat with arms raised while rising.
const ALB = [[
  '....hhh....', '...hhhhh...', '...hsssh...', '....sss....', '.....s.....', '...wwwww...', '..wwtttww..', '..w.ttt.w..',
  '..s.ttt.s..', '....ttt....', '....bbb....', '....l.l....', '....l.l....', '....l.l....', '....l.l....', '...dd.dd...'],
[ '.s.......s.', '.w..hhh..w.', '.w.hhhhh.w.', '..whsssh w.', '...wsssw...', '....wsw....', '....ttt....', '....ttt....',
  '....ttt....', '....ttt....', '....bbb....', '...l...l...', '..l.....l..', '.l.......l.', 'd.........d', '...........']];
const WILI = ['..w..', '.www.', '.www.', 'wwwww', '.www.', '.www.', 'wwwww', 'w.w.w', '.....'];

const css = `
.dd { position: fixed; inset: 0; z-index: 45; background: #04060f; color: #dfe7ff; display: grid; grid-template-rows: auto minmax(0, 1fr) auto;
  font-family: "PgPixel", "Geist Pixel", monospace; padding: max(10px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left)); gap: 8px; }
.dd * { box-sizing: border-box; }
.dd-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; }
.dd h2 { margin: 0; font-size: 20px; font-weight: 400; letter-spacing: .03em; color: #eef2ff; }
.dd-btns { display: flex; gap: 8px; }
.dd button { font: inherit; font-size: 14px; color: #dfe7ff; background: #04060f; border: 1px solid #55689c; min-height: 44px; padding: 0 14px; cursor: pointer; touch-action: manipulation; }
.dd button:hover { background: #dfe7ff; color: #04060f; }
.dd button:focus-visible { outline: 2px solid #dfe7ff; outline-offset: 2px; }
.dd-stage:focus { outline: none; } .dd-stage:focus-visible canvas { outline: 1px solid #55689c; }
.dd-stage { position: relative; display: grid; place-items: center; min-height: 0; touch-action: none; user-select: none; -webkit-user-select: none; cursor: pointer; }
.dd canvas { display: block; image-rendering: pixelated; image-rendering: crisp-edges; max-width: 100%; max-height: 100%; }
.dd-hud { position: absolute; left: 0; right: 0; top: 10px; text-align: center; font-size: 18px; color: #eef2ff; text-shadow: 2px 2px 0 #04060f; pointer-events: none; }
.dd-msg { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); text-align: center; pointer-events: none;
  font-size: 15px; line-height: 1.6; color: #eef2ff; text-shadow: 2px 2px 0 #04060f; }
.dd-msg b { display: block; font-size: 22px; font-weight: 400; margin-bottom: 6px; }
.dd-foot { margin: 0; font-family: var(--font, system-ui, sans-serif); font-size: 12px; line-height: 17px; color: #8f9cc4; max-width: 70em; }
.dd .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (max-width: 520px) { .dd h2 { font-size: 16px; } .dd button { padding: 0 10px; font-size: 13px; } }
@font-face { font-family: "PgPixel"; src: url("fonts/GeistPixel-Regular.woff2") format("woff2"); font-display: swap; }
`;

// ---- The chip loop: No. 16, animato ----
// 16 sixteenths a bar. A rising sequence of dominants: E pedal over a chromatic bass climb to E7 (A minor),
// then A in the bass under a climbing treble to A7 (D minor), then D pedal over the climb to D7 (G).
const MIDI = (n) => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return 12 * (+m[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
function phrase(kind, a, b, climb, arp, c, d) {
  const lead = [], bass = [];                        // [step, midi, length in steps]
  for (let bar = 0; bar < 4; bar++) {
    const o = bar * 16;
    const trem = (hi, lo, into) => { for (let s = 0; s < 16; s++) into.push([o + s, MIDI(s % 2 ? lo : hi), 1]); };
    const line = (notes, into) => {                  // a half-bar each: a quarter, rest, a sixteenth pickup slurred on
      for (let k = 0; k < 2; k++) { const n = notes[bar * 2 + k]; into.push([o + k * 8, MIDI(n), 3]); into.push([o + k * 8 + 7, MIDI(n), 1]); }
    };
    if (bar < 3) {
      if (kind === 'pedal') { trem(a, b, lead); line(climb, bass); } else { trem(a, b, bass); line(climb, lead); }
    } else {
      const into = kind === 'pedal' ? bass : lead;
      arp.forEach((n, k) => into.push([o + k * 4, MIDI(n), 2]));
      trem(c, d, kind === 'pedal' ? lead : bass);
    }
  }
  return { lead, bass };
}
const LOOP = [
  phrase('pedal', 'E5', 'C5', ['E3', 'F3', 'F#3', 'G3', 'G#3', 'A3'], ['G#3', 'B3', 'D4', 'B3'], 'E5', 'D5'),
  phrase('climb', 'A2', 'E3', ['A4', 'Bb4', 'B4', 'C5', 'C#5', 'D5'], ['C#5', 'E5', 'G5', 'E5'], 'A2', 'E3'),
  phrase('pedal', 'D5', 'F4', ['D3', 'Eb3', 'E3', 'F3', 'F#3', 'G3'], ['F#3', 'A3', 'C4', 'A3'], 'D5', 'C5'),
  phrase('climb', 'G2', 'D3', ['G4', 'Ab4', 'A4', 'Bb4', 'B4', 'C5'], ['G#4', 'B4', 'D5', 'E5'], 'E2', 'B2'),   // arranged turn back
];
const STEPS = LOOP.length * 64, STEP = 0.082;        // animato: about 92 half notes a minute

function chip() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC(), out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
  { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const pulse = (() => {                               // a 25% pulse wave, the old sound-chip lead
    const n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
    return ctx.createPeriodicWave(re, im);
  })();
  const tone = (type, m, t, dur, vol) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    if (type === 'pulse') o.setPeriodicWave(pulse); else o.type = type;
    o.frequency.value = hz(m); g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  };
  const hit = (t, dur, vol, hp) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.02);
  };
  const byStep = Array.from({ length: STEPS }, () => []);
  LOOP.forEach((p, i) => { p.lead.forEach(([s, m, l]) => byStep[i * 64 + s].push(['pulse', m, l, 0.16])); p.bass.forEach(([s, m, l]) => byStep[i * 64 + s].push(['triangle', m, l, 0.34])); });
  let step = 0, next = 0, timer = 0, on = false;
  const pump = () => {
    while (next < ctx.currentTime + 0.12) {
      for (const [ty, m, l, v] of byStep[step]) tone(ty, m, next, l * STEP, v);
      const b = step % 16; if (b === 0 || b === 8) hit(next, 0.09, 0.32, 900); else if (b === 4 || b === 12) hit(next, 0.03, 0.12, 6000);
      next += STEP; step = (step + 1) % STEPS;
    }
    timer = setTimeout(pump, 25);
  };
  return {
    start() { if (on) return; on = true; ctx.resume(); next = ctx.currentTime + 0.06; step = 0; out.gain.setTargetAtTime(0.11, ctx.currentTime, 0.05); pump(); },
    stop() { on = false; clearTimeout(timer); out.gain.setTargetAtTime(0, ctx.currentTime, 0.03); },
    leap() { const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.setPeriodicWave(pulse); o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(1040, t + 0.08);
      g.gain.setValueAtTime(0.07, t); g.gain.linearRampToValueAtTime(0, t + 0.09); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.1); },
    fall() { const t = ctx.currentTime; hit(t, 0.35, 0.5, 200); const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.6);
      g.gain.setValueAtTime(0.08, t); g.gain.linearRampToValueAtTime(0, t + 0.6); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.62); },
    close() { this.stop(); setTimeout(() => ctx.close(), 200); },
  };
}

// ---- The game ----
let open = false;
export function openDance(returnFocus) {
  if (open) return;
  open = true;
  const prevFocus = returnFocus && returnFocus.focus ? returnFocus : document.activeElement;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  let soundWas = null;
  try { if (typeof Sound !== 'undefined' && Sound.debug) { soundWas = Sound.debug().muted; Sound.mute(true); } } catch (e) { /* no site sound */ }
  let wantSound = false;
  try { wantSound = localStorage.getItem('wv-sound') === 'on'; } catch (e) { /* storage unavailable */ }

  const root = document.createElement('div');
  root.className = 'dd'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'dd-t');
  root.innerHTML = `<div class="dd-bar"><h2 id="dd-t">${T.title}</h2><div class="dd-btns"><button type="button" class="dd-snd" aria-pressed="${wantSound}">${wantSound ? T.soundOn : T.soundOff}</button><button type="button" class="dd-x" aria-label="Close the game, back to the guide">${T.close}</button></div></div>
    <div class="dd-stage" tabindex="0" aria-label="${T.how}"><canvas width="10" height="10" aria-hidden="true"></canvas><p class="dd-hud" aria-hidden="true"></p><p class="dd-msg"></p></div>
    <p class="dd-foot">${T.credit}</p><div class="sr" role="status" aria-live="polite"></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const stage = $('.dd-stage'), cv = $('canvas'), g = cv.getContext('2d'), hud = $('.dd-hud'), msg = $('.dd-msg'), live = $('.sr'), sndBtn = $('.dd-snd');
  const music = chip();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Size: integer pixel scale, internal height fixed, width follows the stage.
  let H = 192, Wd = 240, scale = 2, sky = null, grass = null;
  const fit = () => {
    const r = stage.getBoundingClientRect();
    // A tall 9:16 field on every screen, as in the classic tap games: Albert and the graves stay big.
    H = 192; Wd = 108; scale = Math.max(1, Math.min(r.height / H, r.width / Wd));
    cv.width = Wd; cv.height = H; cv.style.width = Wd * scale + 'px'; cv.style.height = H * scale + 'px';
    msg.style.width = Math.round(Wd * scale * 0.9) + 'px'; hud.style.top = Math.round((r.height - H * scale) / 2 + 10) + 'px';
    g.imageSmoothingEnabled = false; sky = paintSky();
  };
  const rnd = (a) => { a = (a ^ 61) ^ (a >>> 16); a += a << 3; a ^= a >>> 4; a = Math.imul(a, 0x27d4eb2d); return ((a ^ (a >>> 15)) >>> 0) / 4294967296; };
  function paintSky() {                       // night sky, moon and the far tree line, drawn once per size
    const c = document.createElement('canvas'); c.width = Wd; c.height = H; const x = c.getContext('2d');
    x.fillStyle = C.sky0; x.fillRect(0, 0, Wd, H);
    for (let y = 0; y < H; y++) { const band = y / H; if (band > 0.35) { x.fillStyle = (y % 2 || band > 0.6) ? C.sky1 : C.sky0; x.fillRect(0, y, Wd, 1); } if (band > 0.62) { x.fillStyle = (y % 2) ? C.sky2 : C.sky1; x.fillRect(0, y, Wd, 1); } }
    for (let i = 0; i < Wd * 0.5; i++) { x.fillStyle = C.star; x.fillRect(Math.floor(rnd(i * 7 + 1) * Wd), Math.floor(rnd(i * 13 + 5) * H * 0.55), 1, 1); }
    const mx = Math.floor(Wd * 0.72), my = 30, R = 9;
    for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) { const d = xx * xx + yy * yy; if (d <= R * R) { x.fillStyle = (d > (R - 3) * (R - 3) && (xx + yy) % 2) ? C.moonS : C.moon; x.fillRect(mx + xx, my + yy, 1, 1); } }
    x.fillStyle = C.far;                     // two rows of forest, the far one taller and ragged
    for (let X = 0; X < Wd; X++) { const top = H - 70 - Math.floor(14 * Math.abs(Math.sin(X * 0.07)) + 10 * rnd(X)); x.fillRect(X, top, 1, H - top); }
    x.fillStyle = C.near;
    for (let X = 0; X < Wd; X++) { const top = H - 44 - Math.floor(9 * Math.abs(Math.sin(X * 0.13 + 2)) + 6 * rnd(X + 999)); x.fillRect(X, top, 1, H - top); }
    grass = document.createElement('canvas'); grass.width = Wd + 3; grass.height = 14; const gx = grass.getContext('2d');
    for (let X = 0; X < Wd + 3; X++) for (let Y = 0; Y < 14; Y++) { gx.fillStyle = (X + Y) % 3 ? C.grass0 : C.grass1; gx.fillRect(X, Y, 1, 1); }
    return c;
  }
  const sprite = (rows, px, py, flip) => {
    for (let r = 0; r < rows.length; r++) for (let k = 0; k < rows[r].length; k++) {
      const ch = rows[r][flip ? rows[r].length - 1 - k : k]; if (ch === '.' || ch === ' ') continue;
      g.fillStyle = C[ch] || C.wili; g.fillRect(px + k, py + r, 1, 1);
    }
  };

  // State
  const GROUND = () => H - 14;
  let st = 'ready', y = 0, vy = 0, t = 0, speed = 0, cols = [], passes = 0, best = 0, gap = 56, flash = 0, wilis = [];
  const reset = () => {
    y = H * 0.42; vy = 0; speed = 46; cols = []; passes = 0; gap = 52; t = 0;
    for (let x = Wd + 24; x < Wd + 170; x += 72) addCol(x);
    wilis = Array.from({ length: 5 }, (_, i) => ({ x: rnd(i * 31) * Wd, y: H - 46 - rnd(i * 17) * 30, s: 6 + rnd(i * 5) * 6 }));
  };
  function addCol(x) {
    const top = 18 + Math.floor(rnd(Math.floor(x * 13 + passes * 7 + performance.now())) * (GROUND() - gap - 36));
    const c = { x, top, bot: top + gap, kind: rnd(Math.floor(x + top)) < 0.5 ? 'cross' : 'stone', seen: false };
    c.crown = document.createElement('canvas'); c.crown.width = 28; c.crown.height = Math.max(1, top); const k = c.crown.getContext('2d');
    // A hanging tree crown built from round clumps of leaves: lit on the upper left, dark rim, scalloped foot.
    const clumps = [];
    for (let cy = top - 5, row = 0; cy > -8; cy -= 9, row++) for (let cx = 5 + (row % 2) * 4; cx < 28; cx += 9) clumps.push({ x: cx + (rnd(cx * 7 + cy + top) - 0.5) * 3, y: cy + (rnd(cx + cy * 3 + top) - 0.5) * 3, r: 5.5 + rnd(cx * 3 + cy * 5 + top) * 1.8 });
    for (let yy = 0; yy < top; yy++) for (let xx = 0; xx < 28; xx++) {
      let best = null, bd = 1e9;
      for (const q of clumps) { const d = Math.hypot(xx - q.x, yy - q.y) / q.r; if (d < bd) { bd = d; best = q; } }
      if (bd > 1) continue;
      const lit = (xx - best.x) + (yy - best.y) < -best.r * 0.45;
      k.fillStyle = bd > 0.82 ? C.crownE : lit ? ((xx + yy) % 2 ? C.crown2 : C.crown1) : bd < 0.5 && (xx + yy) % 2 ? C.crown1 : C.crown0;
      k.fillRect(xx, yy, 1, 1);
    }
    cols.push(c);
  }
  const AX = () => Math.floor(Wd * 0.28);
  const hits = (c) => {                      // Albert's box against the crown above and the stone or cross below
    const ax = AX() + 2, ay = y + 1, aw = 7, ah = 14;
    const over = (x0, y0, w, h) => ax < x0 + w && ax + aw > x0 && ay < y0 + h && ay + ah > y0;
    if (over(c.x, 0, 24, c.top)) return true;
    if (c.kind === 'stone') return over(c.x + 3, c.bot, 18, GROUND() - c.bot);
    return over(c.x + 9, c.bot, 6, GROUND() - c.bot) || over(c.x + 3, c.bot + 5, 18, 5);
  };
  const say = (s) => { live.textContent = ''; setTimeout(() => { live.textContent = s; }, 30); };
  const show = () => {
    hud.textContent = st === 'play' || st === 'over' ? T.passes(passes) : '';
    msg.innerHTML = st === 'ready' ? `<b>${T.title}</b>${T.ready}` : st === 'over' ? `<b>${T.over}</b>${T.passes(passes)} · ${T.best(best)}<br>${T.again}` : '';
  };
  const leap = () => {
    if (st === 'ready') { st = 'play'; reset(); if (wantSound && music) music.start(); }
    else if (st === 'over') { if (t < 0.5) return; st = 'play'; reset(); if (wantSound && music) music.start(); }
    vy = -142; if (wantSound && music) music.leap(); show();
  };
  const fall = () => { st = 'over'; t = 0; flash = calm ? 0 : 0.25; best = Math.max(best, passes); if (music) { music.stop(); if (wantSound) music.fall(); } show(); say(`${T.over} ${T.passes(passes)}.`); };

  // Drawing
  function drawCol(c) {
    const x = Math.round(c.x);
    if (c.top > 0) g.drawImage(c.crown, x - 2, 0);
    const gy = GROUND();
    if (c.kind === 'stone') {
      g.fillStyle = C.stone0; g.fillRect(x + 3, c.bot + 2, 18, gy - c.bot - 2); g.fillRect(x + 5, c.bot, 14, 2);
      g.fillStyle = C.stone1; g.fillRect(x + 5, c.bot + 2, 13, gy - c.bot - 2); g.fillRect(x + 7, c.bot + 1, 10, 1);
      g.fillStyle = C.stone0; g.fillRect(x + 11, c.bot + 5, 2, 9); g.fillRect(x + 8, c.bot + 8, 8, 2);          // a cross cut in the stone
      g.fillStyle = C.stone2; g.fillRect(x + 6, c.bot + 2, 1, gy - c.bot - 4);
    } else {
      g.fillStyle = C.crossS; g.fillRect(x + 10, c.bot + 1, 6, gy - c.bot - 1); g.fillRect(x + 4, c.bot + 6, 18, 5);
      g.fillStyle = C.cross; g.fillRect(x + 9, c.bot, 5, gy - c.bot); g.fillRect(x + 3, c.bot + 5, 17, 4);
    }
  }
  function draw() {
    g.drawImage(sky, 0, 0);
    for (const w of wilis) { g.globalAlpha = 0.28; sprite(WILI, Math.round(w.x), Math.round(w.y + Math.sin(t * 1.3 + w.s) * 2), false); }
    g.globalAlpha = 1;
    for (const c of cols) drawCol(c);
    const gy = GROUND();
    g.drawImage(grass, -(Math.floor(t * speed) % 3), gy);
    g.globalAlpha = 0.18; g.fillStyle = C.mist; g.fillRect(0, gy - 3, Wd, 3); g.globalAlpha = 1;
    sprite(ALB[st === 'play' && vy < 0 ? 1 : 0], AX(), Math.round(y), false);
    if (flash > 0) { g.globalAlpha = Math.min(1, flash * 3); g.fillStyle = C.wili; g.fillRect(0, 0, Wd, H); g.globalAlpha = 1; }
  }

  let last = performance.now(), raf = 0, alive = true;
  const frame = (now) => {
    if (!alive) return;
    const dt = Math.min(1 / 30, (now - last) / 1000); last = now; t += dt;
    if (flash > 0) flash -= dt;
    if (st === 'ready') { y = H * 0.45 + Math.sin(t * 3) * 4; }
    if (st === 'play') {
      vy += 430 * dt; y += vy * dt;
      for (const c of cols) { c.x -= speed * dt; if (!c.seen && c.x + 24 < AX()) { c.seen = true; passes++; speed = Math.min(78, speed + 1); gap = Math.max(42, gap - 0.4); show(); } }
      if (cols.length && cols[0].x < -30) { cols.shift(); addCol(cols[cols.length - 1].x + 72); }
      for (const w of wilis) { w.x -= speed * 0.25 * dt; if (w.x < -6) w.x = Wd + 4; }
      if (y < -4) { y = -4; vy = 0; }
      if (y + 16 >= GROUND() || cols.some(hits)) fall();
    }
    draw();
    raf = requestAnimationFrame(frame);
  };

  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if ((e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') && !(e.target instanceof Element && e.target.closest('button'))) { e.preventDefault(); leap(); }
    if (e.key === 'Tab') {                    // keep focus inside the dialog
      const f = [...root.querySelectorAll('button, [tabindex="0"]')]; const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  };
  const onVis = () => { if (document.hidden && st === 'play') { st = 'over'; t = 1; best = Math.max(best, passes); if (music) music.stop(); show(); } };
  stage.addEventListener('pointerdown', (e) => { e.preventDefault(); stage.focus({ preventScroll: true }); leap(); });
  sndBtn.addEventListener('click', () => {
    wantSound = !wantSound; sndBtn.setAttribute('aria-pressed', String(wantSound)); sndBtn.textContent = wantSound ? T.soundOn : T.soundOff;
    if (music) { if (wantSound && st === 'play') music.start(); else music.stop(); }
  });
  $('.dd-x').addEventListener('click', () => close());
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(() => fit()); ro.observe(stage);

  function close() {
    alive = false; cancelAnimationFrame(raf); ro.disconnect();
    document.removeEventListener('keydown', onKey, true); document.removeEventListener('visibilitychange', onVis);
    if (music) music.close();
    try { if (soundWas === false) Sound.mute(false); } catch (e) { /* no site sound */ }
    dispatchEvent(new CustomEvent('wv:overlay', { detail: false }));
    root.remove(); style.remove(); open = false;
    if (prevFocus && prevFocus.focus) prevFocus.focus();
  }

  dispatchEvent(new CustomEvent('wv:overlay', { detail: true }));
  fit(); reset(); show(); stage.focus({ preventScroll: true });
  raf = requestAnimationFrame(frame);
}

// Console: dance()
window.dance = function dance() { openDance(); return '♪ ♪ ♪'; };
window.openDance = openDance;

// Crosses open it too: three clicks on any element marked [data-cross] (the marble cross notes).
let crossClicks = 0, crossTimer = 0;
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('[data-cross]');
  if (!el) return;
  crossClicks++; clearTimeout(crossTimer); crossTimer = setTimeout(() => { crossClicks = 0; }, 900);
  if (crossClicks >= 3) { crossClicks = 0; openDance(el); }
}, true);

/* Je suis le spectre d'une rose que tu portais hier au bal. (Théophile Gautier, "Le Spectre de la rose", 1837) */
