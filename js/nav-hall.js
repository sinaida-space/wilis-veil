// The hall before the curtain, under the orchestra tuning up (js/sound.js, scene 'plan'): people find their seats.
// Footsteps on a wooden floor, a seat folded down, a programme turned, now and then a door at the back. Everything is
// synthesised with the Web Audio API, quiet and far off, in a generated hall reverb. No audio files.

let ctx = null, out = null, verb = null, timers = [], on = false, vol = 1;
const rnd = (a, b) => a + Math.random() * (b - a);

function noise(sec) {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
// A burst of filtered noise with a quick attack and a decay: the material of every sound here.
function burst(t, { type = 'bandpass', f = 600, q = 1, dur = 0.08, lv = 0.1, pan = 0 }) {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
  s.buffer = noise(dur + 0.05); fl.type = type; fl.frequency.value = f; fl.Q.value = q; p.pan.value = pan;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(p); p.connect(out); p.connect(verb); s.start(t); s.stop(t + dur + 0.05);
}
function thump(t, f, lv, dur, pan) {
  const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
  o.frequency.setValueAtTime(f * 1.4, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); p.pan.value = pan;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(p); p.connect(out); p.connect(verb); o.start(t); o.stop(t + dur + 0.02);
}
// Someone walks down the aisle: heel and toe on boards, a few steps, from one side to the other.
function steps() {
  const n = 3 + ((Math.random() * 5) | 0), gap = rnd(0.48, 0.62), from = rnd(-0.8, 0.8), to = rnd(-0.8, 0.8), lv = rnd(0.5, 1);
  let t = ctx.currentTime + 0.05;
  for (let i = 0; i < n; i++) {
    const pan = from + (to - from) * (i / n), v = lv * rnd(0.8, 1.1);
    thump(t, rnd(85, 110), 0.05 * v, 0.09, pan);
    burst(t, { f: rnd(500, 800), q: 1.2, dur: 0.06, lv: 0.035 * v, pan });
    burst(t + rnd(0.03, 0.05), { f: rnd(900, 1400), q: 1.5, dur: 0.04, lv: 0.018 * v, pan });
    t += gap * rnd(0.92, 1.08);
  }
}
// A seat folded down: a short wooden creak, then the clack of the seat.
function seat() {
  const t = ctx.currentTime + 0.05, pan = rnd(-0.9, 0.9);
  const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(rnd(150, 190), t); o.frequency.linearRampToValueAtTime(rnd(210, 260), t + 0.22);
  lp.type = 'bandpass'; lp.frequency.value = 700; lp.Q.value = 3; p.pan.value = pan;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.05); g.gain.linearRampToValueAtTime(0, t + 0.24);
  o.connect(lp).connect(g).connect(p); p.connect(out); p.connect(verb); o.start(t); o.stop(t + 0.26);
  burst(t + 0.26, { f: 420, q: 6, dur: 0.14, lv: 0.06, pan });
  burst(t + 0.26, { type: 'highpass', f: 1800, q: 0.7, dur: 0.02, lv: 0.03, pan });
}
// A programme turned over: a soft rustle of paper.
function rustle() {
  const t = ctx.currentTime + 0.05, pan = rnd(-0.7, 0.7);
  for (let i = 0; i < 3 + ((Math.random() * 3) | 0); i++) burst(t + i * rnd(0.07, 0.16), { f: rnd(3000, 5500), q: 0.8, dur: rnd(0.08, 0.18), lv: rnd(0.008, 0.016), pan });
}
// The door at the back of the stalls closes.
function door() { const t = ctx.currentTime + 0.05; thump(t, 62, 0.07, 0.35, rnd(-0.3, 0.3)); burst(t, { f: 240, q: 2, dur: 0.25, lv: 0.03 }); }

function every(fn, a, b) { const go = () => { if (on) fn(); timers.push(setTimeout(go, rnd(a, b) * 1000)); }; timers.push(setTimeout(go, rnd(a, b) * 500)); }

export function startHall() {
  if (on) return;
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    // A hall: a generated impulse response, about two seconds, mostly late and dark.
    verb = ctx.createConvolver(); const len = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) * 0.5; }
    verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = 0.5; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2500;
    verb.connect(lp).connect(vg).connect(out);
  }
  ctx.resume(); on = true;
  out.gain.setTargetAtTime(0.6 * vol, ctx.currentTime, 0.4);
  every(steps, 4, 9); every(seat, 6, 14); every(rustle, 5, 11); every(door, 25, 45);
}
export function hallVolume(v) { vol = v; if (ctx && on) out.gain.setTargetAtTime(0.6 * vol, ctx.currentTime, 0.15); }
export function stopHall() {
  on = false; timers.forEach(clearTimeout); timers = [];
  if (ctx) out.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
}
// Je suis le spectre d'une rose que tu portais hier au bal.
