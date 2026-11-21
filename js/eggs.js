/* Wilis' Veil: hidden things. DRAFT strings.
 *   1. midnight flag (document.documentElement.dataset.midnight = '1' between 00:00 and 03:59)
 *   2. console greeting and a hidden giselle() command
 *   3. "Until dawn": click the wordmark in the frame to open a small rhythm game (canvas 2D, built only when opened)
 * Hints: the console greeting names giselle(); humans.txt names the wordmark game.
 */

// ---- 1. Midnight flag: synchronous, before anything else ----
const hourNow = new Date().getHours();
if (hourNow >= 0 && hourNow < 4) document.documentElement.dataset.midnight = '1';

// ---- 2. Console ----
const LINES = [
  'Giselle, a village girl, dies of a broken heart when she learns that Albrecht is a duke, promised to another.',
  'In the forest the Wilis, brides who died before their wedding, dance every traveller to death at midnight.',
  'Giselle’s love holds Albrecht up through the night. When the sun rises, the Wilis lose their power.',
  'Music by Adolphe Adam. Libretto by Théophile Gautier and Jules-Henri Vernoy de Saint-Georges. Paris Opéra, 28 June 1841.',
  'Choreography by Jean Coralli and Jules Perrot, 1841.',
];
let lineAt = 0;
window.giselle = function giselle() {
  const line = LINES[lineAt++ % LINES.length];
  console.log('%c' + line, 'font: 14px/1.6 Georgia, serif; color: #c4c1bb; background: #000; padding: 6px 10px;');
  return '♪';
};
console.log('%cWilis’ Veil', 'font: 700 28px/1.4 Georgia, serif; color: #f2f0ec; background: #000; padding: 8px 14px;');
console.log(
  '%cAn interactive guide to the ballet Giselle, made by Sinaida Krivchenko, a new media artist based in Prague.\n' +
  'https://sinaida.eu\n' +
  'Type giselle() for a line from the libretto. The wordmark in the frame has a secret that lasts until dawn.',
  'font: 13px/1.7 Georgia, serif; color: #c4c1bb; background: #000; padding: 8px 14px;');

// ---- 3. Until dawn ----
// A full-screen window. Same language as the acts: the Friedrich painting sampled into dim points, veiled columns of
// glowing mist for Myrtha and the Wilis, Albrecht as a soft silhouette of particles, a moon glow, and a real dawn.
// The beat target is a ring of mist closing on Albrecht's feet. Canvas 2D, no libraries, nothing loads until opened.
const css = `
.ud { position: fixed; inset: 0; z-index: 40; background: #050505; color: #f6f6f6; font-family: var(--font, system-ui, sans-serif);
  display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto; overflow: hidden;
  padding: max(12px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); }
.ud * { box-sizing: border-box; }
.ud-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; }
.ud h2, .ud h3, .ud-pix { font-family: "UdPixel", "Geist Pixel", monospace; font-weight: 400; letter-spacing: .02em; }
.ud h2 { font-size: 20px; margin: 0; }
.ud button { font: inherit; font-size: 15px; color: #f6f6f6; background: #050505; border: 1px solid #737373; min-height: 44px; padding: 0 18px;
  cursor: pointer; text-align: center; touch-action: manipulation; }
.ud button:hover { background: #f6f6f6; color: #050505; }
.ud button:focus-visible, 
.ud-x { padding: 0 14px !important; font-family: "UdPixel", "Geist Pixel", monospace !important; }
.ud-hud { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 36px; visibility: hidden; }
.ud-hud.on { visibility: visible; }
.ud-clock { font-size: 22px; font-variant-numeric: tabular-nums; min-width: 6ch; }
.ud-str { display: flex; align-items: center; gap: 10px; flex: 1 1 auto; max-width: 260px; font-size: 14px; color: #999; }
.ud-bar-t { flex: 1 1 auto; height: 8px; border: 1px solid #737373; position: relative; }
.ud-bar-f { position: absolute; inset: 0 auto 0 0; background: #f6f6f6; width: 100%; }
.ud-stage { position: relative; min-height: 0; border: 1px solid #262626; background: #000; touch-action: manipulation; outline: none; }
.ud-stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.ud-panel { position: absolute; left: 12px; right: 12px; bottom: 12px; max-height: calc(100% - 24px); overflow: auto; background: #050505; border: 1px solid #737373; padding: 16px; }
.ud-panel[hidden] { display: none; }
.ud-panel h3 { font-size: 20px; margin: 0 0 8px; }
.ud-panel p { margin: 0 0 12px; font-size: 15px; line-height: 1.5; }
.ud-panel ul { margin: 0 0 14px; padding: 0; list-style: none; font-size: 14px; line-height: 1.5; color: #c9c9c9; }
.ud-panel li { padding-left: 14px; position: relative; margin-bottom: 4px; }
.ud-panel li::before { content: ""; position: absolute; left: 0; top: .6em; width: 5px; height: 5px; background: #999; }
.ud-row { display: flex; gap: 10px; flex-wrap: wrap; }
.ud-row button { flex: 1 1 140px; }
.ud-primary { background: #f6f6f6 !important; color: #050505 !important; }
.ud-primary:hover { background: #c9c9c9 !important; }
.ud-foot { min-height: 40px; display: flex; align-items: center; justify-content: center; font-size: 14px; color: #999; text-align: center; padding-top: 8px; }
.ud .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (max-height: 660px) { .ud-panel { padding: 12px; } .ud-panel h3 { font-size: 18px; margin-bottom: 6px; } .ud-panel p { font-size: 14px; margin-bottom: 8px; line-height: 1.4; } .ud-panel ul { font-size: 13px; margin-bottom: 10px; line-height: 1.4; } .ud-panel li { margin-bottom: 2px; } }
@font-face { font-family: "UdPixel"; src: url("fonts/GeistPixel-Regular.ttf") format("truetype"); font-display: swap; }
`;

const DURATION = 75;           // seconds of play, midnight to sunrise
const Q = 0.8;                 // one beat of the Wilis theme in sound.js (q = 0.8 s); the phrase is 14 beats
const LEAD = 0.3;              // sound.js starts a phrase 0.3 s after the call
const FIRST = 2;               // first scored beat index
const WIN = 0.18;              // seconds either side of a beat
const PHRASE = 14 * Q;
const WIN_LINE = 'The sun rises, the Wilis fade into the morning, and Albrecht lives.';
const LOSE_LINE = 'His strength is gone, and the forest lets him rest. Dawn is still out there; try again.';
const TAU = Math.PI * 2;

let open = false;

function openGame(returnFocus) {
  if (open) return;
  open = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  const root = document.createElement('div');
  root.className = 'ud'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'ud-t');
  root.innerHTML = `
    <div class="ud-bar"><h2 id="ud-t">Until dawn</h2><button type="button" class="ud-x" aria-label="Close the game, back to the guide">Close ×</button></div>
    <div class="ud-hud" aria-hidden="true"><span class="ud-clock ud-pix">00:00</span><span class="ud-str"><span>Strength</span><span class="ud-bar-t"><span class="ud-bar-f"></span></span></span></div>
    <div class="ud-stage" tabindex="-1" role="button" aria-label="Dance. Tap or press Space on each beat.">
      <canvas></canvas>
      <section class="ud-panel ud-intro" aria-labelledby="ud-i">
        <h3 id="ud-i">Act II, midnight</h3>
        <p>Myrtha, Queen of the Wilis, commands Albrecht to&nbsp;dance until he&nbsp;dies. Keep him dancing in&nbsp;time with the music until the sun rises.</p>
        <ul><li>Tap, or press Space, as the ring of mist closes on Albrecht’s feet.</li><li>Each missed beat drains his strength. At zero he falls.</li><li>With sound on, the Wilis theme keeps the time. Without it, follow the ring.</li></ul>
        <div class="ud-row"><button type="button" class="ud-primary ud-start">Start</button></div>
      </section>
      <section class="ud-panel ud-end" aria-labelledby="ud-e" hidden>
        <h3 id="ud-e"></h3><p class="ud-endmsg"></p>
        <div class="ud-row"><button type="button" class="ud-primary ud-again">Play again</button><button type="button" class="ud-back">Back to the guide</button></div>
      </section>
    </div>
    <div class="ud-foot"><span class="ud-cap">Esc closes the game.</span></div>
    <div class="sr" aria-live="polite" id="ud-live"></div>`;
  document.body.appendChild(root);

  const $ = (q) => root.querySelector(q);
  const stage = $('.ud-stage'), canvas = $('canvas'), g = canvas.getContext('2d');
  const hud = $('.ud-hud'), clockEl = $('.ud-clock'), barF = $('.ud-bar-f'), live = $('#ud-live'), cap = $('.ud-cap');
  const intro = $('.ud-intro'), end = $('.ud-end'), startBtn = $('.ud-start'), againBtn = $('.ud-again'), backBtn = $('.ud-back'), closeBtn = $('.ud-x');
  const soundOn = () => typeof Sound !== 'undefined' && document.getElementById('snd')?.getAttribute('aria-pressed') === 'true';

  // ---- seeded randomness so the scene is the same every time ----
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---- sprites: soft glows, made once ----
  const sprite = (r, gg, b) => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${r},${gg},${b},1)`); gr.addColorStop(0.35, `rgba(${r},${gg},${b},.4)`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return c;
  };
  const S = { ice: sprite(170, 196, 238), paper: sprite(248, 240, 224), gold: sprite(255, 214, 140), moon: sprite(214, 226, 250), dark: sprite(0, 0, 0) };

  // ---- the painting (Friedrich, The Abbey in the Oakwood, 1809-1810, public domain), loaded only now ----
  const img = new Image(); let imgOk = false;
  img.onload = () => { imgOk = true; layout(); }; img.onerror = () => {};
  img.src = 'assets/acts/friedrich-abbey-oakwood.webp';

  // ---- figures as particle sets in local coordinates: u across (-1..1), v up (0..1) ----
  function column(n, veilN) {
    const a = [];
    for (let i = 0; i < n; i++) { const v = Math.pow(rnd(), 0.8); a.push({ u: gauss() * (0.16 + 0.5 * (1 - v)), v, s: rnd(), z: 0, a: 0.5 + 0.5 * rnd(), size: 0.7 + rnd() * 0.9, veil: 0 }); }
    for (let i = 0; i < 18; i++) a.push({ u: gauss() * 0.1, v: 0.9 + rnd() * 0.1, s: rnd(), a: 1, size: 0.7, veil: 0 });            // crown
    for (let i = 0; i < veilN; i++) { const v = 0.92 - rnd() * 0.55; a.push({ u: 0.15 + (0.92 - v) * 0.9 + gauss() * 0.1, v, s: rnd(), a: 0.6 + 0.4 * rnd(), size: 0.7 + rnd() * 0.6, veil: 1 }); }   // the long veil
    return a;
  }
  const myrtha = column(300, 110);
  const wilisCols = [[0.08, 0.3, 0.7], [0.84, 0.34, 0.74], [0.68, 0.26, 0.69], [0.93, 0.27, 0.7]].map(([x, hh, at], i) => ({ x, h: hh, ph: i * 1.7, p: column(120, 40), at }));
  // Albrecht: a dancer built from joints. Poses are hand-set: x across (+ right), y up, in units of his height.
  // Order: head neck shL shR elL elR hL hR pelvis kneeL kneeR footL footR
  const POSES = {
    A: [[0, .93], [0, .86], [-.07, .84], [.07, .84], [-.13, .7], [.13, .7], [-.1, .56], [.1, .56], [0, .52], [-.03, .28], [.03, .28], [-.03, 0], [.04, 0]],           // rest, arms low and rounded
    B: [[.12, .9], [.08, .83], [.03, .81], [.13, .8], [-.1, .8], [.25, .86], [-.27, .78], [.42, .93], [0, .5], [0, .26], [-.22, .5], [0, 0], [-.46, .58]],               // arabesque
    C: [[0, .93], [0, .86], [-.07, .84], [.07, .84], [-.19, .83], [.13, .98], [-.35, .79], [.05, 1.07], [0, .52], [0, .27], [-.2, .5], [0, 0], [-.1, .72]],             // attitude, one arm over the head
    D: [[0, .95], [0, .88], [-.07, .86], [.07, .86], [-.17, .88], [.17, .88], [-.31, .97], [.31, .97], [0, .56], [-.18, .47], [.18, .52], [-.4, .4], [.4, .6]],          // grand jeté, legs split
    E: [[.07, .79], [.04, .73], [-.04, .72], [.12, .71], [-.08, .56], [.14, .54], [-.1, .4], [.15, .38], [0, .45], [-.06, .25], [.08, .25], [-.06, 0], [.1, 0]],           // spent: head down, arms hanging
  };
  const SEQ = ['B', 'C', 'D', 'B', 'C', 'A'];
  const J = { head: 0, neck: 1, shL: 2, shR: 3, elL: 4, elR: 5, hL: 6, hR: 7, pel: 8, knL: 9, knR: 10, ftL: 11, ftR: 12 };
  // segments: from, to, width at each end, kind (0 tunic, 1 arm, 2 tights, 3 head), particle count
  const SEGS = [
    ['pel', 'knL', .075, .05, 2, 60], ['knL', 'ftL', .05, .03, 2, 60], ['pel', 'knR', .075, .05, 2, 60], ['knR', 'ftR', .05, .03, 2, 60],
    ['neck', 'pel', .12, .09, 0, 110], ['pel', 'sk', .13, .17, 0, 70],
    ['shL', 'elL', .04, .035, 1, 26], ['elL', 'hL', .035, .025, 1, 26], ['shR', 'elR', .04, .035, 1, 26], ['elR', 'hR', .035, .025, 1, 26],
    ['head', 'head', .1, .1, 3, 50],
  ];
  const dancer = [];
  for (const sg of SEGS) for (let i = 0; i < sg[5]; i++) dancer.push({ sg, t: rnd(), s: (rnd() * 2 - 1) * 0.95, a: 0.6 + 0.4 * rnd(), size: 0.7 + rnd() * 0.7 });
  let cur = POSES.A.map((q) => q.slice()), poseTo = 'A', seqAt = 0;
  const stars = Array.from({ length: 60 }, () => ({ x: rnd(), y: rnd() * 0.5, a: 0.3 + 0.7 * rnd(), p: rnd() * 6 }));
  const mists = Array.from({ length: 16 }, () => ({ x: rnd(), y: 0.7 + rnd() * 0.18, s: 0.35 + rnd() * 0.5, v: (rnd() - 0.5) * 0.02, a: 0.05 + rnd() * 0.06 }));
  const dust = Array.from({ length: 36 }, () => ({ x: rnd(), y: rnd(), v: 0.01 + rnd() * 0.03, p: rnd() * 6 }));

  // ---- layout: canvas size, painting layers (night and dawn tints, built once per size) ----
  let w = 0, h = 0, dpr = 1, layers = null, quality = 1;
  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const r = stage.getBoundingClientRect(); w = Math.max(1, Math.round(r.width * dpr)); h = Math.max(1, Math.round(r.height * dpr));
    canvas.width = w; canvas.height = h; layers = null;
    if (!imgOk) return;
    try {
      // The painting as jittered soft splats: random positions (no grid), varied sizes, colour taken from under each one.
      const cell = Math.max(3, Math.round(5 * dpr)), pw = Math.ceil(w / 2), ph = Math.ceil(h / 2);
      const sc = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / sc, sh = h / sc;
      const tmp = document.createElement('canvas'); tmp.width = pw; tmp.height = ph; const tx = tmp.getContext('2d', { willReadFrequently: true });
      tx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) * 0.7, sw, sh, 0, 0, pw, ph);
      const px = tx.getImageData(0, 0, pw, ph).data;
      const mkC = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
      const [nc, nx] = mkC(), [dc, dx] = mkC();
      let sum = 0; for (let q = 0; q < px.length; q += 16) sum += (0.3 * px[q] + 0.59 * px[q + 1] + 0.11 * px[q + 2]) / 255; const mean = sum / (px.length / 16);
      const N = Math.round(w * h / (cell * cell) * 2), T0 = [80, 118, 200, 2, 4, 12], T1 = [290, 245, 175, 18, 12, 6];
      const splat = (x, X, Y, r, t, l) => {
        const gr = x.createRadialGradient(X, Y, 0, X, Y, r), col = `${Math.min(255, t[0] * l + t[3]) | 0},${Math.min(255, t[1] * l + t[4]) | 0},${Math.min(255, t[2] * l + t[5]) | 0}`;
        gr.addColorStop(0, `rgba(${col},.8)`); gr.addColorStop(0.5, `rgba(${col},.35)`); gr.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = gr; x.fillRect(X - r, Y - r, r * 2, r * 2);
      };
      for (let n = 0; n < N; n++) {
        const X = rnd() * w, Y = rnd() * h, o = ((Y / 2 | 0) * pw + (X / 2 | 0)) * 4;
        const lum = (0.3 * px[o] + 0.59 * px[o + 1] + 0.11 * px[o + 2]) / 255, l = Math.max(0, Math.min(1, 0.42 + (lum - mean) * 2.6)) * 0.85;
        const r = cell * (0.4 + rnd() * rnd() * 0.9);
        splat(nx, X, Y, r, T0, l); splat(dx, X, Y, r, T1, l);
      }
      for (const [c, x] of [[nc, nx], [dc, dx]]) {
        x.globalCompositeOperation = 'destination-in';                                    // the sky thins out toward the top
        const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.3)'); gr.addColorStop(0.45, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
        x.fillStyle = gr; x.fillRect(0, 0, w, h);
      }
      layers = { night: nc, dawn: dc };
    } catch (e) { layers = null; }
  }
  const ro = new ResizeObserver(() => layout()); ro.observe(stage);
  layout();

  // ---- game state ----
  let state = 'intro', t0 = 0, last = 0, raf = 0, strength = 1, judged = FIRST, hits = new Set(), jump = 0, bloom = 0, shade = 0, streak = 0;
  let phraseAt = 0, endAt = 0, lastLive = 0, lastClock = '', lastStr = -1, frames = 0, slow = 0, soundRun = false;
  let dawnK = 0, wilisK = 1;                       // dawn light 0..1, the Wilis' presence 1..0
  const beatT = (k) => LEAD + Q * k;
  const say = (t) => { live.textContent = t; };

  function showPanel(p) { intro.hidden = p !== intro; end.hidden = p !== end; }

  function begin() {
    state = 'play'; strength = 1; judged = FIRST; hits = new Set(); streak = 0; jump = 0; bloom = 0; shade = 0; dawnK = 0; wilisK = 1; poseTo = 'A'; seqAt = 0;
    t0 = performance.now() / 1000; lastLive = 0; phraseAt = 0; soundRun = soundOn();
    showPanel(null); hud.classList.add('on'); hud.setAttribute('aria-hidden', 'false');
    cap.textContent = soundRun ? 'Tap or press Space on the beat. The Wilis theme keeps the time.' : 'Tap or press Space as the ring closes on his feet.';
    say('Dance. Tap or press Space on each beat.'); stage.focus({ preventScroll: true });
  }
  function finish(won) {
    state = won ? 'won' : 'lost'; endAt = performance.now() / 1000;
    if (typeof Sound !== 'undefined' && soundRun) { try { Sound.stopMotif(); } catch (e) { /* ignore */ } }
    say(won ? WIN_LINE : LOSE_LINE);
  }
  function showEnd() {
    const won = state === 'won'; state = won ? 'wonend' : 'lostend';
    $('#ud-e').textContent = won ? 'Dawn' : 'Rest now'; $('.ud-endmsg').textContent = won ? WIN_LINE : LOSE_LINE;
    againBtn.textContent = 'Play again'; showPanel(end); hud.classList.remove('on'); hud.setAttribute('aria-hidden', 'true');
    cap.textContent = 'Esc closes the game.'; againBtn.focus();
  }

  function tap() {
    if (state !== 'play') return;
    const el = performance.now() / 1000 - t0, k = Math.round((el - LEAD) / Q);
    if (k >= FIRST && !hits.has(k) && Math.abs(el - beatT(k)) <= WIN) { hits.add(k); streak++; strength = Math.min(1, strength + 0.03); jump = 1; bloom = 1; poseTo = SEQ[seqAt++ % SEQ.length]; }
    else { strength -= 0.04; streak = 0; shade = 1; }
  }

  function frame(ts) {
    raf = requestAnimationFrame(frame);
    const now = ts / 1000, dt = Math.min(0.05, now - last); last = now;
    // quality guard: if the first seconds run slow, thin the particle sets
    if (++frames > 30 && frames < 150 && dt > 0.034) slow++; if (frames === 150 && slow > 50) quality = 0.55;
    const el = state === 'play' ? performance.now() / 1000 - t0 : 0;
    if (state === 'play') {
      if (soundRun && el >= phraseAt - LEAD) { phraseAt += PHRASE; try { Sound.playMotif('wilis'); } catch (e) { /* silent */ } }
      while (el > beatT(judged) + WIN) { if (!hits.has(judged)) { strength -= 0.1; streak = 0; shade = 1; } judged++; }
      if (strength <= 0) { strength = 0; finish(false); }
      else if (el >= DURATION) finish(true);
      dawnK = smooth(0.74, 0.98, el / DURATION); wilisK = 1 - smooth(0.82, 0.99, el / DURATION);
      const hh = Math.floor(el / DURATION * 4), mm = Math.floor((el / DURATION * 4 - hh) * 60 / 5) * 5, cl = '0' + hh + ':' + (mm < 10 ? '0' : '') + mm;
      if (cl !== lastClock) { lastClock = cl; clockEl.textContent = cl; }
      const sp = Math.round(strength * 100); if (sp !== lastStr) { lastStr = sp; barF.style.width = sp + '%'; }
      if (el - lastLive > 15) { lastLive = el; say('Strength ' + sp + ' percent. ' + cl); }
    } else if (state === 'won') {
      dawnK = Math.min(1, dawnK + dt * 0.5); wilisK = Math.max(0, wilisK - dt * 0.6); if (performance.now() / 1000 - endAt > 3) showEnd();
    } else if (state === 'lost') {
      dawnK = Math.max(0, dawnK - dt * 0.4); strength = 0; barF.style.width = '0%'; if (performance.now() / 1000 - endAt > 2.2) showEnd();
    } else if (state === 'intro' || state === 'lostend') { dawnK = Math.max(0, dawnK - dt * 0.3); }
    draw(el, dt, now);
  }

  const spr = (im, x, y, s, a) => { g.globalAlpha = a; g.drawImage(im, x - s / 2, y - s / 2, s, s); };
  const mix = (a, b, k) => Math.round(a + (b - a) * k);

  function draw(el, dt, now) {
    const k = dawnK, calm = reduce ? 0 : 1, T = now;
    // sky: deep blue-black to a pale, warm morning
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, `rgb(${mix(2, 70, k)},${mix(4, 82, k)},${mix(10, 120, k)})`);
    sky.addColorStop(0.7, `rgb(${mix(6, 232, k)},${mix(10, 190, k)},${mix(22, 130, k)})`);
    sky.addColorStop(1, `rgb(${mix(2, 70, k)},${mix(3, 52, k)},${mix(6, 46, k)})`);
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    // stars
    g.fillStyle = '#dfe8ff';
    for (const st of stars) { g.globalAlpha = st.a * (1 - k) * (calm ? 0.7 + 0.3 * Math.sin(T * 1.3 + st.p) : 0.8); g.fillRect(st.x * w, st.y * h, dpr * 1.2, dpr * 1.2); }
    // moon glow, no hard edge
    g.globalCompositeOperation = 'lighter';
    spr(S.moon, w * 0.76, h * 0.13, w * 0.9, 0.34 * (1 - k)); spr(S.moon, w * 0.76, h * 0.13, w * 0.2, 0.7 * (1 - k));
    // dawn: a wide warm light on the horizon that lifts the whole scene
    if (k > 0.001) { spr(S.gold, w * 0.5, h * 0.72, w * 2.4, 0.75 * k); spr(S.gold, w * 0.5, h * 0.5, w * 1.6, 0.25 * k); }
    // the painting, as points
    g.globalCompositeOperation = 'source-over';
    if (layers) { g.globalAlpha = 1 - k; g.drawImage(layers.night, 0, 0); g.globalAlpha = 0.9 * k; g.drawImage(layers.dawn, 0, 0); }
    g.globalCompositeOperation = 'lighter';
    // ground mist
    for (const m of mists) {
      m.x += (calm ? m.v * dt : 0); if (m.x > 1.3) m.x = -0.3; if (m.x < -0.3) m.x = 1.3;
      spr(S.ice, m.x * w, m.y * h, m.s * w, m.a * (1 - k)); spr(S.gold, m.x * w, m.y * h, m.s * w, m.a * k * 1.4);
    }
    // the Wilis and Myrtha: veiled columns of mist
    const unit = Math.min(w, h * 0.62), step = quality < 1 ? 2 : 1;
    const drawCol = (p, cx, foot, H, ph, a0, wide) => {
      for (let i = 0; i < p.length; i += step) {
        const q = p[i], sway = calm * Math.sin(T * 0.7 + q.s * 6 + ph + q.v * 3) * 0.05 * q.v;
        const x = cx + (q.u * wide + sway * wide + (q.veil ? calm * Math.sin(T * 0.9 + ph + q.v * 4) * 0.05 * wide : 0)) * H * 0.22;
        const y = foot - q.v * H + calm * Math.sin(T * 0.8 + q.s * 9) * 2 * dpr;
        spr(S.ice, x, y, (7 + q.size * 11) * dpr * (H / (h * 0.5)) * 1.3, q.a * a0 * 0.34);
      }
    };
    const ax = w * 0.5, ay = h * 0.8;
    drawCol(myrtha, w * 0.22, h * 0.72, h * 0.5, 0.3, 0.8 * wilisK * (state === 'lost' ? 0.7 : 1), 1.9);
    for (const c of wilisCols) drawCol(c.p, c.x * w, h * c.at, h * c.h, c.ph, 0.5 * wilisK, 1.8);
    // the beat: a ring of mist closing on Albrecht's feet
    const R = Math.min(w * 0.3, h * 0.2), ry = 0.26;
    let near = 0;
    if (state === 'play' || state === 'intro') {
      let until = 0.9 * Q + 0;
      if (state === 'play') { let kk = Math.max(FIRST, Math.ceil((el - LEAD) / Q - 0.2)); until = beatT(kk) - el; if (until > Q) until = Q; near = hits.has(kk) ? 0 : Math.max(0, 1 - Math.abs(until) / WIN); }
      else until = ((Q - (now % Q)) % Q);
      const p = Math.max(0, Math.min(1, until / Q)), rr = R * (1 + 1.5 * p);
      g.lineWidth = (1.5 + near * 2.5) * dpr;
      g.strokeStyle = `rgba(230,236,250,${0.15 + 0.5 * (1 - p)})`; g.beginPath(); g.ellipse(ax, ay, rr, rr * ry, 0, 0, TAU); g.stroke();
      g.strokeStyle = `rgba(250,244,230,${0.3 + 0.6 * near})`; g.lineWidth = (1 + near * 2) * dpr; g.beginPath(); g.ellipse(ax, ay, R, R * ry, 0, 0, TAU); g.stroke();
      spr(S.ice, ax, ay, R * 2.4 * (1 + 0.1 * p), 0.16 + 0.3 * near);
    }
    bloom = Math.max(0, bloom - dt * 2.4); shade = Math.max(0, shade - dt * 3);
    if (bloom > 0) { g.lineWidth = 2 * dpr; g.strokeStyle = `rgba(250,244,230,${bloom * 0.8})`; g.beginPath(); g.ellipse(ax, ay, R * (1 + 0.8 * (1 - bloom)), R * ry * (1 + 0.8 * (1 - bloom)), 0, 0, TAU); g.stroke(); spr(S.gold, ax, ay - h * 0.05, R * 2.6, bloom * 0.45); }
    // Albrecht: a dancer in particles. White tunic, dark tights, a new pose on each good beat; he sags below half strength.
    jump = Math.max(0, jump - dt * 3);
    const H = h * 0.38, hop = reduce ? 0 : Math.sin(jump * Math.PI) * H * 0.12, tired = 1 - strength;
    const tgt = POSES[poseTo], ease = reduce ? 1 : 1 - Math.exp(-dt * 9), sag = 1 - smooth(0.08, 0.5, strength);
    for (let i = 0; i < 13; i++) { cur[i][0] += (tgt[i][0] - cur[i][0]) * ease; cur[i][1] += (tgt[i][1] - cur[i][1]) * ease; }
    const P = cur.map((q, i) => [q[0] + (POSES.E[i][0] - q[0]) * sag, q[1] + (POSES.E[i][1] - q[1]) * sag + (reduce ? 0 : Math.sin(T * 2 + i) * 0.004)]);
    P[13] = [P[8][0], P[8][1] - 0.1];                                                  // 'sk': the hem of the tunic
    const pt = (n) => P[n === 'sk' ? 13 : J[n]];
    g.globalCompositeOperation = 'source-over'; spr(S.dark, ax, ay - H * 0.5 - hop, H * 1.6, 0.65 * (1 - k * 0.5)); g.globalCompositeOperation = 'lighter';
    const dim = (1 - shade * 0.4) * (1 - 0.25 * tired);
    // a soft body under the particles so the pose reads: overlapping low-alpha glows along each limb, no hard edges
    for (const sg of SEGS) {
      const A = pt(sg[0]), B = pt(sg[1]), ax0 = ax + A[0] * H * 1.1, ay0 = ay - hop - A[1] * H, bx = ax + B[0] * H * 1.1, by = ay - hop - B[1] * H;
      if (sg[4] === 3) { spr(S.paper, ax0, ay0, 0.17 * H * 1.1, 0.55 * dim); continue; }
      const len = Math.hypot(bx - ax0, by - ay0), wpx = (sg[2] + sg[3]) * H * 1.1, n = Math.max(2, Math.ceil(len / (wpx * 0.45)));
      const im = sg[4] === 2 ? S.ice : S.paper, al = (sg[4] === 0 ? 0.2 : sg[4] === 1 ? 0.2 : 0.17) * dim;
      for (let i = 0; i <= n; i++) { const t = i / n, ww = (sg[2] + (sg[3] - sg[2]) * t) * H * 1.1; spr(im, ax0 + (bx - ax0) * t, ay0 + (by - ay0) * t, ww * 3, al); }
    }
    for (const d of dancer) {
      const sg = d.sg, A = pt(sg[0]), B = pt(sg[1]), dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy) || 1, wd = sg[2] + (sg[3] - sg[2]) * d.t;
      const gx = sg[4] === 3 ? gauss() * 0.5 : 0;                                      // the head is a rounder cloud
      const X = A[0] + dx * d.t + (-dy / len) * d.s * wd + (sg[4] === 3 ? d.s * 0.05 : 0), Y = A[1] + dy * d.t + (dx / len) * d.s * wd + (sg[4] === 3 ? gx * 0.05 : 0);
      const x = ax + X * H * 1.1, y = ay - hop - Y * H, sz = (3 + d.size * 3.2) * dpr * (H / (h * 0.3)) * 0.75;
      if (sg[4] === 2) spr(S.ice, x, y, sz * 1.15, 0.5 * d.a * dim);             // tights: dim, cool
      else if (sg[4] === 0) spr(S.paper, x, y, sz * 1.2, Math.min(1, d.a) * dim);   // tunic: white
      else spr(S.paper, x, y, sz, 0.7 * d.a * dim);
    }
    // the Wilis' dust and a floor of light
    for (const d of dust) { d.y -= calm * d.v * dt; if (d.y < -0.05) d.y = 1.05; spr(S.ice, (d.x + calm * Math.sin(T * 0.4 + d.p) * 0.02) * w, d.y * h, 5 * dpr, 0.5 * wilisK * (1 - k)); }
    // a misstep dims the whole scene for a moment (no flash)
    g.globalCompositeOperation = 'source-over';
    if (shade > 0) { g.globalAlpha = shade * 0.22; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
    if (state === 'lost' || state === 'lostend') { g.globalAlpha = Math.min(0.45, (state === 'lost' ? (performance.now() / 1000 - endAt) / 2.2 : 1) * 0.45); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
    g.globalAlpha = 1;
  }

  // ---- input ----
  const primary = () => (state === 'intro' ? startBtn : againBtn);
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') {
      const f = [...root.querySelectorAll('button')].filter((b) => !b.closest('[hidden]'));
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      return;
    }
    const onBtn = e.target.closest && e.target.closest('button');
    if (state !== 'play' && onBtn) { e.stopPropagation(); return; }                 // Space / Enter on a focused button: native click
    if (e.key === ' ' || e.code === 'Space' || e.key === 'Enter') {
      e.preventDefault(); e.stopPropagation();
      if (e.repeat) return;
      if (state === 'play') tap(); else if (state === 'intro') begin(); else if (state === 'wonend' || state === 'lostend') restart();
      return;
    }
    e.stopPropagation();
  };
  const restart = () => { showPanel(null); begin(); };
  window.addEventListener('keydown', onKey, true);
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('.ud-panel')) return; e.preventDefault(); if (state === 'play') tap(); });
  startBtn.addEventListener('click', begin);
  againBtn.addEventListener('click', restart);
  backBtn.addEventListener('click', () => close());
  closeBtn.addEventListener('click', () => close());

  function close() {
    cancelAnimationFrame(raf); ro.disconnect();
    if (typeof Sound !== 'undefined' && soundRun) { try { Sound.stopMotif(); } catch (e) { /* ignore */ } }
    window.removeEventListener('keydown', onKey, true);
    root.remove(); style.remove(); open = false;
    if (returnFocus && returnFocus.focus) returnFocus.focus();
  }
  last = performance.now() / 1000; raf = requestAnimationFrame(frame);
  startBtn.focus();
}

// Capture phase: the wordmark normally goes home (main.js); here it opens the game first.
function wire() {
  const mark = document.querySelector('.shell-mark');
  if (!mark) return;
  mark.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); openGame(mark); }, true);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();

/* Je suis le spectre d'une rose que tu portais hier au bal. (Théophile Gautier, "Le Spectre de la rose", 1837) */
