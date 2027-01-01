/* Sound lab: arrangements of Adam's three themes and room atmospheres, to audition before they go into js/sound.js.
 * Self-contained Web Audio engine. Theme data (notes and chords) comes from js/sound.js (Sound.MOTIFS, Sound.THEMES),
 * so every arrangement plays Adam's notes and harmony as transcribed; only the sound around them changes.
 * Everything is synthesised; no audio files. */
const Lab = (() => {
  let ctx = null, master = null, noise = null, an = null, user = null, userLevel = 1;   // user: the visitor's volume line
  let spDirect = null, spWet = null, spPan = null, spActive = false;
  const live = new Set();                      // running plays: { stop() }
  const liveChains = new Set();
  const COND = {
    clean:  { lp: 11000, drive: 1.0, crush: 0,    wowMul: 0.15, needleMul: 0.3,  clickMul: 0.35 },
    worn:   { lp: 6500,  drive: 1.2, crush: 0.06, wowMul: 1.0,  needleMul: 1.0,  clickMul: 1.0 },
    ruined: { lp: 2600,  drive: 2.2, crush: 0.55, wowMul: 2.6,  needleMul: 1.75, clickMul: 1.85 },
  };
  let cond = 'worn', needleAmt = 0.55, clicksAmt = 0.35;
  const driveCurves = {};
  function getDriveCurve(k) {
    const key = String(k);
    if (driveCurves[key]) return driveCurves[key];
    const c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = i / 511.5 - 1;
      c[i] = k <= 1.001 ? x : Math.tanh(k * x) / Math.tanh(k);
    }
    return (driveCurves[key] = c);
  }
  let crushCurveBuf = null;
  function getCrushCurve(steps = 64) {
    if (crushCurveBuf) return crushCurveBuf;
    const c = new Float32Array(1024), half = steps / 2;
    for (let i = 0; i < 1024; i++) {
      const x = i / 511.5 - 1;
      c[i] = Math.round(x * half) / half;
    }
    return (crushCurveBuf = c);
  }

  function audioHost() {
    try {
      if (window.parent && window.parent !== window && window.parent.location.origin === location.origin) {
        return window.parent;
      }
    } catch (e) { /* cross-origin parent */ }
    return window;
  }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    const host = audioHost();
    const shared = host.__wvAudioCtx && host.__wvAudioCtx.state !== 'closed' ? host.__wvAudioCtx : null;
    ctx = shared || new (window.AudioContext || window.webkitAudioContext)();
    if (!shared) host.__wvAudioCtx = ctx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = 0.004; lim.release.value = 0.2;
    master = ctx.createGain(); master.gain.value = 0.9;
    user = ctx.createGain(); user.gain.value = userLevel;
    // 3D binaural stage bus (HRTF PannerNode): inactive (transparent stereo) until a 3D scene calls setSpatial().
    spDirect = ctx.createGain(); spDirect.gain.value = 1;
    spWet = ctx.createGain(); spWet.gain.value = 0;
    spPan = ctx.createPanner();
    spPan.panningModel = 'HRTF'; spPan.distanceModel = 'inverse';
    spPan.refDistance = 2.0; spPan.maxDistance = 20; spPan.rolloffFactor = 0.7;
    spPan.positionX.value = 0; spPan.positionY.value = 0; spPan.positionZ.value = -3.2;
    master.connect(spDirect).connect(user);
    master.connect(spWet).connect(spPan).connect(user);
    user.connect(lim).connect(host !== window && host.__wvPageOut ? host.__wvPageOut(ctx, window) : ctx.destination);   // see wayOut in js/sound.js
    an = ctx.createAnalyser(); an.fftSize = 2048; lim.connect(an);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const f435 = (m) => 435 * Math.pow(2, (m - 69) / 12);   // period pitch, as in the pit
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // ---- building blocks ----
  function tone(dest, f, at, o = {}) {
    const { type = 'sine', a = 0.005, hold = 0, dec = 1, v = 0.1, det = 0, glide = null } = o;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(glide ? glide[0] : f, at); osc.detune.value = det;
    if (glide) osc.frequency.exponentialRampToValueAtTime(f, at + glide[1]);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + a);
    g.gain.setTargetAtTime(0, at + a + hold, dec / 4);
    osc.connect(g).connect(dest); osc.start(at); osc.stop(at + a + hold + dec * 1.6 + 0.05);
    return osc;
  }
  function burst(dest, at, o = {}) {           // filtered noise with an envelope
    const { type = 'bandpass', f = 1000, Q = 1, v = 0.1, a = 0.002, hold = 0, dec = 0.05, sweep = null, pan = 0 } = o;
    const s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; flt.type = type; flt.frequency.setValueAtTime(f, at); flt.Q.value = Q;
    if (sweep) flt.frequency.exponentialRampToValueAtTime(sweep, at + a + hold + dec);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.setTargetAtTime(0, at + a + hold, dec / 4);
    let out = g;
    if (pan) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); out = p; }
    s.connect(flt).connect(g); out.connect(dest);
    s.start(at, Math.random() * 1.5); s.stop(at + a + hold + dec * 1.6 + 0.05);
  }
  function grains(dest, at, dur, o = {}) {      // friction: many tiny noise grains (paper, rosin, a pencil, a rope)
    const { f = 2000, Q = 2, v = 0.05, rate = 60, jitter = 0.6, pan = 0, shape = true } = o;
    for (let t = 0; t < dur; t += 1 / rate * rnd(0.6, 1.4)) {
      if (Math.random() < 0.15) continue;
      const k = shape ? Math.sin(Math.PI * t / dur) : 1;
      burst(dest, at + t, { f: f * rnd(1 - jitter / 2, 1 + jitter / 2), Q, v: v * k * rnd(0.4, 1), a: 0.001, dec: 0.012, pan });
    }
  }
  function verb(seconds, stereo = true) {      // a generated hall: decaying noise, darker as it fades
    const len = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lp = 0;
      for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.9 - 0.75 * k); d[i] = lp * Math.pow(1 - k, 2.4); }
    }
    const cv = ctx.createConvolver(); cv.buffer = b; return cv;
  }
  function pan(dest, p) { const n = ctx.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, p)); n.connect(dest); return n; }
  function lowpass(dest, f, Q = 0.7) { const n = ctx.createBiquadFilter(); n.type = 'lowpass'; n.frequency.value = f; n.Q.value = Q; n.connect(dest); return n; }

  // ---- voices ----
  const VOICE = {
    box(d, f, at, dur, v, det = 0) {         // a comb tine: the tone, its cantilever partial, the pin's tick
      tone(d, f, at, { a: 0.002, dec: 2.2, v, det });
      tone(d, f * 2, at, { a: 0.002, dec: 0.7, v: v * 0.12, det });
      tone(d, f * 6.27, at, { a: 0.001, dec: 0.12, v: v * 0.035, det });
      burst(d, at, { f: 3200, Q: 2, v: v * 0.12, dec: 0.006 });
    },
    celesta(d, f, at, dur, v) {              // steel plate over a wooden resonator, struck by a felt hammer
      tone(d, f, at, { a: 0.003, hold: 0.02, dec: 2.4, v });
      tone(d, f, at, { a: 0.003, dec: 2.4, v: v * 0.35, det: 6 });
      tone(d, f * 2, at, { a: 0.002, dec: 0.6, v: v * 0.1 });
      tone(d, f * 2.76, at, { a: 0.001, dec: 0.12, v: v * 0.04 });
      burst(d, at, { type: 'lowpass', f: 1400, v: v * 0.12, dec: 0.02 });
    },
    felt(d, f, at, dur, v) {                 // a felt-hammer piano, soft and close
      tone(d, f, at, { type: 'triangle', a: 0.012, hold: Math.min(dur, 0.25), dec: 1.8, v });
      tone(d, f * 2, at, { a: 0.012, dec: 0.5, v: v * 0.12 });
      burst(d, at, { type: 'lowpass', f: 600, v: v * 0.2, dec: 0.03 });
    },
    rhodes(d, f, at, dur, v) {               // an electric piano: a sine carrier, its brightness decaying (FM)
      const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain(), end = at + Math.max(dur, 0.4) + 2.2;
      car.frequency.value = f; mod.frequency.value = f;
      mg.gain.setValueAtTime(f * 2.2, at); mg.gain.setTargetAtTime(f * 0.25, at, 0.25);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.004); g.gain.setTargetAtTime(v * 0.5, at + 0.01, 0.4);
      g.gain.setTargetAtTime(0, at + Math.max(dur, 0.4), 0.45);
      mod.connect(mg).connect(car.frequency); car.connect(g).connect(d);
      car.start(at); mod.start(at); car.stop(end); mod.stop(end);
      tone(d, f * 4.01, at, { a: 0.002, dec: 0.18, v: v * 0.06 });   // the tine's ping
    },
    harp(d, f, at, dur, v) {
      tone(d, f, at, { type: 'triangle', a: 0.003, dec: 1.9, v: v * 0.8 });
      tone(d, f * 2, at, { a: 0.003, dec: 0.4, v: v * 0.18 });
    },
    strings(d, f, at, dur, v) {              // a soft section, muted, slow bow
      const flt = lowpass(d, Math.min(4000, f * 2.4), 0.5);
      const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5; vg.gain.setValueAtTime(0, at); vg.gain.linearRampToValueAtTime(6, at + 0.6);
      vib.connect(vg); vib.start(at); vib.stop(at + dur + 2.5);
      [-7, 0, 7].forEach((c) => { const o = tone(flt, f, at, { type: 'sawtooth', a: 0.35, hold: dur * 0.9, dec: 1.4, v: v * 0.22, det: c }); vg.connect(o.detune); });
    },
    pad(d, f, at, dur, v) {                  // warm analogue pad: detuned saws, the filter opening slowly
      const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.Q.value = 0.8; flt.connect(d);
      const a = Math.min(1.6, Math.max(0.3, dur * 0.4));
      flt.frequency.setValueAtTime(260, at); flt.frequency.linearRampToValueAtTime(Math.min(1500, f * 4), at + a); flt.frequency.setTargetAtTime(500, at + dur, 0.8);
      [-11, -4, 4, 11].forEach((c) => tone(flt, f, at, { type: 'sawtooth', a, hold: dur, dec: 2, v: v * 0.16, det: c }));
    },
    pluck(d, f, at, dur, v) {                // a synth pluck: a saw through a closing filter
      const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.Q.value = 2; flt.connect(d);
      flt.frequency.setValueAtTime(Math.min(5000, f * 8), at); flt.frequency.setTargetAtTime(f * 1.2, at, 0.08);
      tone(flt, f, at, { type: 'sawtooth', a: 0.003, dec: 0.5, v: v * 0.5 });
      tone(flt, f, at, { type: 'sawtooth', a: 0.003, dec: 0.5, v: v * 0.5, det: 9 });
    },
    lead(d, f, at, dur, v) {                 // a soft synth lead: square and saw, rounded off, late vibrato
      const flt = lowpass(d, Math.min(3200, f * 3), 0.6);
      const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5.4; vg.gain.setValueAtTime(0, at); vg.gain.linearRampToValueAtTime(10, at + Math.min(0.8, dur));
      vib.connect(vg); vib.start(at); vib.stop(at + dur + 1.2);
      [['square', 0, 0.5], ['sawtooth', 7, 0.35]].forEach(([type, c, k]) => { const o = tone(flt, f, at, { type, a: 0.05, hold: dur * 0.85, dec: 0.6, v: v * k, det: c }); vg.connect(o.detune); });
    },
    breath(d, f, at, dur, v) {               // a breathy sustained tone: two sines and air around the pitch
      tone(d, f, at, { a: Math.min(0.8, dur * 0.4), hold: dur, dec: 1.6, v });
      tone(d, f * 2, at, { a: Math.min(0.8, dur * 0.4), hold: dur * 0.8, dec: 1, v: v * 0.12 });
      burst(d, at, { f: f * 2, Q: 12, v: v * 0.9, a: Math.min(0.8, dur * 0.4), hold: dur, dec: 1.2 });
    },
    sub(d, f, at, dur, v) { tone(d, f, at, { a: 0.3, hold: dur, dec: 1, v }); },
    horn(d, f, at, dur, v) {                 // a muted horn holding an inner voice: round, slow to speak
      const flt = lowpass(d, Math.min(1400, f * 3), 0.5);
      tone(flt, f, at, { type: 'sawtooth', a: 0.5, hold: dur * 0.9, dec: 1.2, v: v * 0.6 });
      tone(flt, f, at, { type: 'triangle', a: 0.4, hold: dur * 0.9, dec: 1.2, v, det: 4 });
    },
    pizz(d, f, at, dur, v) {                 // plucked strings
      tone(lowpass(d, Math.min(3000, f * 5)), f, at, { type: 'triangle', a: 0.003, dec: 0.45, v });
      tone(d, f * 2, at, { a: 0.003, dec: 0.12, v: v * 0.15 });
    },
    reed(d, f, at, dur, v, kind = 'oboe') {   // woodwinds: oboe (nasal, a formant near 1.1 kHz), clarinet (hollow, odd partials), bassoon (dark)
      const k = { oboe: ['sawtooth', 1100, 4, 0.06], clarinet: ['square', 1600, 0.7, 0.09], bassoon: ['sawtooth', 650, 1.5, 0.05] }[kind];
      const flt = ctx.createBiquadFilter(); flt.type = kind === 'oboe' ? 'bandpass' : 'lowpass'; flt.frequency.value = Math.max(k[1], f * 1.5); flt.Q.value = k[2]; flt.connect(d);
      const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5.2; vg.gain.setValueAtTime(0, at); vg.gain.linearRampToValueAtTime(kind === 'clarinet' ? 0 : 8, at + 0.5);
      vib.connect(vg); vib.start(at); vib.stop(at + dur + 1);
      vg.connect(tone(flt, f, at, { type: k[0], a: k[3], hold: dur * 0.85, dec: 0.35, v }).detune);
      burst(d, at, { f: f * 3, Q: 3, v: v * 0.15, a: 0.02, dec: 0.05 });   // the reed's breath on the attack
    },
    timp(d, f, at, v, roll = 0) {            // timpani: a tuned skin, the pitch settling after the stroke; roll = seconds of tremolo
      while (f > 190) f /= 2; while (f < 85) f *= 2;
      const hit = (t, w) => { tone(d, f, t, { a: 0.004, dec: 1.8, v: v * w, glide: [f * 1.04, 0.08] }); tone(d, f * 1.5, t, { a: 0.004, dec: 0.6, v: v * w * 0.3 }); burst(d, t, { type: 'lowpass', f: 300, v: v * w * 0.6, dec: 0.05 }); };
      if (!roll) hit(at, 1); else for (let x = 0; x < roll; x += 0.07) hit(at + x, 0.15 + 0.5 * Math.sin(Math.PI * x / roll));
    },
    flute(d, f, at, dur, v) { tone(d, f, at, { a: 0.08, hold: dur * 0.8, dec: 0.4, v }); burst(d, at, { f: f * 2, Q: 6, v: v * 0.4, a: 0.08, hold: dur * 0.7, dec: 0.3 }); },
  };

  // The theremin: one voice for the whole phrase, gliding from note to note, its vibrato deepening as a note is held.
  function theremin(d, at0, v) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), mix = ctx.createGain(), flt = lowpass(d, 2600, 0.5);
    o.type = 'sine'; o2.type = 'triangle'; const g2 = ctx.createGain(); g2.gain.value = 0.25;
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5.8; vg.gain.value = 0;
    vib.connect(vg); vg.connect(o.detune); vg.connect(o2.detune);
    o.connect(mix); o2.connect(g2).connect(mix); mix.connect(g).connect(flt); g.gain.value = 0;
    [o, o2, vib].forEach((x) => x.start(at0));
    return {
      note(f, t, dur) {
        [o, o2].forEach((x) => x.frequency.setTargetAtTime(f, t, 0.045));
        g.gain.setTargetAtTime(v * 0.82, t, 0.03); g.gain.setTargetAtTime(v, t + 0.06, 0.12);
        vg.gain.setTargetAtTime(4, t, 0.05); vg.gain.setTargetAtTime(dur > 0.6 ? 22 : 10, t + 0.25, 0.3);
      },
      rest(t) { g.gain.setTargetAtTime(0, t, 0.09); },
      end(t) { g.gain.setTargetAtTime(0, t, 0.6); [o, o2, vib].forEach((x) => x.stop(t + 4)); },
      srcs: [o, o2, vib],
    };
  }

  // ---- an event scheduler: notes are created just ahead of time, so a stop leaves nothing queued ----
  function play(events, chain) {
    events.sort((x, y) => x[0] - y[0]);
    const t0 = chain.t0 || ctx.currentTime + 0.15; let i = 0, dead = false;
    const tick = () => {
      const now = ctx.currentTime;
      while (i < events.length && t0 + events[i][0] < now + 0.5) { const [t, fn] = events[i++]; fn(Math.max(now + 0.01, t0 + t)); }
      if (i >= events.length) clearInterval(h);
    };
    const h = setInterval(tick, 90); tick();
    const end = events.length ? events[events.length - 1][0] : 0;
    const P = { stop(fade = 0.6) {
      if (dead) return; dead = true; clearInterval(h); live.delete(P);
      chain.out.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
      setTimeout(() => chain.kill(), fade * 1000 + 300);
    }, end };
    live.add(P);
    return P;
  }

  // ---- effect chains: the room and the medium the music reaches us through ----
  function chain(fx) {
    const input = ctx.createGain(), out = ctx.createGain(), nodes = [input, out], srcs = [], timers = [], state = { dead: false };
    const hasVinylCtl = !!(fx.vinyl || fx.vinylCtl), cfg = COND[cond];
    const vCtl = hasVinylCtl ? { lp: null, driveWs: null, crushDry: null, crushWet: null, wowNodes: [], needleGain: null } : null;
    out.gain.value = fx.level || 1; out.connect(master);
    let node = input;
    const add = (n) => { node.connect(n); node = n; nodes.push(n); return n; };
    const lfo = (hz, depth, param) => { const l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = hz; g.gain.value = depth; l.connect(g).connect(param); l.start(); srcs.push(l); nodes.push(g); return g; };
    if (fx.body) fx.body.forEach(([f, gain, Q]) => { const p = ctx.createBiquadFilter(); p.type = 'peaking'; p.frequency.value = f; p.gain.value = gain; p.Q.value = Q; add(p); });   // a wooden case
    if (hasVinylCtl) {
      const ws = ctx.createWaveShaper(); ws.curve = getDriveCurve(cfg.drive); add(ws); vCtl.driveWs = ws;
    } else if (fx.drive) {
      const ws = ctx.createWaveShaper(); ws.curve = getDriveCurve(fx.drive); add(ws);
    }
    { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = fx.hp || 60; add(f); }
    { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hasVinylCtl ? cfg.lp : (fx.lp || 8000); f.Q.value = 0.5; add(f); if (hasVinylCtl) vCtl.lp = f; }   // nothing harsh up top
    if (hasVinylCtl) {
      const cDry = ctx.createGain(), cWet = ctx.createGain(), cWs = ctx.createWaveShaper(), cSum = ctx.createGain();
      cWs.curve = getCrushCurve(64); cDry.gain.value = 1 - cfg.crush; cWet.gain.value = cfg.crush;
      node.connect(cDry).connect(cSum); node.connect(cWs).connect(cWet).connect(cSum);
      nodes.push(cDry, cWet, cWs, cSum); node = cSum;
      vCtl.crushDry = cDry; vCtl.crushWet = cWet;
    }
    if (fx.wow || fx.flutter) {               // tape and turntable: the pitch drifts and wobbles
      const dl = add(ctx.createDelay(0.1)); dl.delayTime.value = 0.02;
      [fx.wow, fx.flutter].filter(Boolean).forEach(([hz, depth]) => {
        const g = lfo(hz, hasVinylCtl ? depth * cfg.wowMul : depth, dl.delayTime);
        if (hasVinylCtl) vCtl.wowNodes.push({ g, base: depth });
      });
    }
    if (fx.chorus) {                           // two slowly moving copies, left and right: width and shimmer
      const sum = ctx.createGain(); node.connect(sum); nodes.push(sum);
      [[0.013, 0.23, -0.8], [0.019, 0.31, 0.8]].forEach(([t, hz, p]) => { const dl = ctx.createDelay(0.05), g = ctx.createGain(); dl.delayTime.value = t; g.gain.value = fx.chorus; lfo(hz, 0.004, dl.delayTime); node.connect(dl).connect(g).connect(pan(sum, p)); nodes.push(dl, g); });
      node = sum;
    }
    if (fx.echo) {                             // a ping-pong echo: [time s, feedback, level]
      const [tt, fbk, lvl] = fx.echo, sum = ctx.createGain(), a = ctx.createDelay(2), b = ctx.createDelay(2), fa = ctx.createGain(), fb = ctx.createGain(), ga = ctx.createGain(), lp = ctx.createBiquadFilter();
      a.delayTime.value = tt; b.delayTime.value = tt; fa.gain.value = fbk; fb.gain.value = fbk; ga.gain.value = lvl; lp.type = 'lowpass'; lp.frequency.value = 3000;
      node.connect(sum); node.connect(ga).connect(lp).connect(a); a.connect(pan(sum, -0.7)); a.connect(fa).connect(b); b.connect(pan(sum, 0.7)); b.connect(fb).connect(a);
      nodes.push(sum, a, b, fa, fb, ga, lp); node = sum;
    }
    if (fx.trem) { const g = add(ctx.createGain()); g.gain.value = 1 - fx.trem[1]; lfo(fx.trem[0], fx.trem[1], g.gain); }
    const dry = ctx.createGain(), wet = ctx.createGain(), rv = verb(fx.room || 2);
    dry.gain.value = 1 - (fx.wet || 0.3) * 0.5; wet.gain.value = fx.wet || 0.3;
    node.connect(dry).connect(out); node.connect(rv).connect(wet).connect(out); nodes.push(dry, wet, rv);
    if (fx.hiss) {                             // cassette hiss, soft
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true;
      f.type = 'bandpass'; f.frequency.value = 5000; f.Q.value = 0.4; g.gain.value = 0.006 * fx.hiss; s.connect(f).connect(g).connect(out); s.start(); srcs.push(s); nodes.push(f, g);
    }
    if (fx.rain) rain({ srcs, nodes, timers }, out, fx.rain);
    if (fx.vinyl) vinyl({ srcs, nodes, timers, state }, out, fx.vinyl, vCtl);
    if (fx.air) air({ srcs, nodes }, out, fx.air);
    const C = { input, out, srcs, timers, vCtl, kill() {
      state.dead = true; liveChains.delete(C);
      timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
      srcs.forEach((s) => { try { s.stop(); } catch (e) { /* stopped */ } });
      nodes.forEach((n) => { try { n.disconnect(); } catch (e) { /* gone */ } });
    } };
    if (vCtl) liveChains.add(C);
    return C;
  }
  // Rain at a window: a soft wash, drops on the glass and the sill, gusts now and then.
  function rain(S, d, v) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true;
    f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.35; g.gain.value = v * 0.16;
    const gust = ctx.createOscillator(), gg = ctx.createGain(); gust.frequency.value = 0.06; gg.gain.value = v * 0.07; gust.connect(gg).connect(g.gain);
    s.connect(f).connect(g).connect(d); s.start(); gust.start(); S.srcs.push(s, gust); S.nodes.push(f, g, gg);
    S.timers.push(setInterval(() => {
      const t = ctx.currentTime + 0.05;
      for (let k = 0; k < 6; k++) if (Math.random() < 0.55) {
        const tt = t + Math.random() * 0.1, p = rnd(-0.9, 0.9);
        if (Math.random() < 0.7) burst(d, tt, { type: 'highpass', f: rnd(3000, 6000), v: v * rnd(0.05, 0.25), dec: 0.006, pan: p });
        else tone(pan(d, p), rnd(1800, 4200), tt, { a: 0.001, dec: 0.03, v: v * rnd(0.02, 0.06), glide: [rnd(2500, 5000), 0.02] });
      }
    }, 100));
  }

  // A record's surface: hiss, a dense fine crackle, low rumble, a swish once per turn (33 1/3 rpm), and discrete dust pops.
  function vinyl(S, d, v, vCtl) {
    const sr = ctx.sampleRate, len = sr * 9, b = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const x = b.getChannelData(c);
      for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * 0.01;
      for (let k = 0; k < 9 * 140; k++) { const p = Math.floor(Math.random() * len), a = Math.pow(Math.random(), 3) * 0.4, n = Math.floor(rnd(6, 24)); for (let j = 0; j < n && p + j < len; j++) x[p + j] += a * Math.exp(-j / (n / 3)) * (j % 2 ? -1 : 1); }
    }
    const needleGain = ctx.createGain();
    needleGain.gain.value = needleAmt * COND[cond].needleMul;
    needleGain.connect(d);
    if (vCtl) vCtl.needleGain = needleGain;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 6500; hp.type = 'highpass'; hp.frequency.value = 400; g.gain.value = v * 0.35;
    s.connect(hp).connect(f).connect(g).connect(needleGain);
    const r = ctx.createBufferSource(), rf = ctx.createBiquadFilter(), rg = ctx.createGain(); r.buffer = noise; r.loop = true;
    rf.type = 'lowpass'; rf.frequency.value = 70; rg.gain.value = v * 0.25; r.connect(rf).connect(rg).connect(needleGain);
    const turn = ctx.createOscillator(), tg = ctx.createGain(); turn.frequency.value = 0.555; tg.gain.value = v * 0.12; turn.connect(tg).connect(g.gain);
    [s, r, turn].forEach((x) => { x.start(); S.srcs.push(x); }); S.nodes.push(needleGain, f, hp, g, rf, rg, tg);
    S.timers.push(setInterval(() => {
      if ((S.state && S.state.dead) || !ctx || ctx.state !== 'running') return;
      const eff = clicksAmt * COND[cond].clickMul;
      if (eff <= 0.001) return;
      const prob = Math.min(0.92, eff * 0.48);
      const count = Math.random() < prob ? (eff > 0.85 && Math.random() < 0.35 ? 2 : 1) : 0;
      for (let i = 0; i < count; i++) {
        const t = ctx.currentTime + 0.02 + Math.random() * 0.09;
        const amp = v * (0.14 + 0.55 * Math.min(1.6, eff)) * rnd(0.45, 1.0);
        burst(d, t, { type: 'bandpass', f: rnd(1500, 4800), Q: rnd(0.8, 2.0), v: amp, a: 0.001, dec: rnd(0.006, 0.018), pan: rnd(-0.6, 0.6) });
        if (eff > 0.5 && Math.random() < 0.35) burst(d, t, { type: 'lowpass', f: 300, v: amp * 0.35, a: 0.001, dec: 0.025 });
      }
    }, 120));
  }
  // Air moving through the room: soft noise whose colour drifts slowly, like a breath of wind in the trees.
  function air(S, d, v) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true;
    f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 2.5; g.gain.value = v * 0.05;
    const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 0.045; lg.gain.value = 900; l.connect(lg).connect(f.frequency);
    const l2 = ctx.createOscillator(), lg2 = ctx.createGain(); l2.frequency.value = 0.11; lg2.gain.value = v * 0.03; l2.connect(lg2).connect(g.gain);
    s.connect(f).connect(g).connect(d);
    [s, l, l2].forEach((x) => { x.start(); S.srcs.push(x); }); S.nodes.push(f, g, lg, lg2);
  }

  // ---- arrangements ----
  // Every arrangement plays the phrase as transcribed (notes, rhythm, chords); only tempo, register, colour and room move.
  const ARR = {
    box: { name: 'Music box', note: 'A wound music box in a wooden case: the comb, the cylinder turning, the spring running down at the end.',
      slow: 1.15, up: 12, lead: 'box', v: 0.11, acc: 'box', wind: 5, mech: true,
      fx: { level: 1.1, wet: 0.22, room: 1.4, lp: 6500, body: [[520, 5, 1.2], [1350, 3, 1.5]], wow: [0.7, 0.0005] } },
    celesta: { name: 'Celesta dream', note: 'Celesta over harp and soft strings, a dust of high notes around the tune, warm tape.',
      slow: 1.1, up: 0, lead: 'celesta', v: 0.12, acc: 'harp', strings: true, dust: true,
      fx: { level: 1.25, wet: 0.5, room: 4.5, lp: 7000, chorus: 0.35, wow: [0.3, 0.0008], hiss: 0.6 } },
    lofi: { name: 'Rain tape', note: 'Rhodes chords and a celesta tune on a worn cassette, rain at the window. No beat.',
      slow: 1.2, up: 0, lead: 'celesta', v: 0.11, dbl: ['felt', -12, 0.5], acc: 'rhodes',
      fx: { level: 0.62, wet: 0.35, room: 2.6, drive: 1.6, lp: 5200, hp: 80, wow: [0.45, 0.0019], flutter: [6, 0.00018], trem: [4.2, 0.08], hiss: 1.2, rain: 0.35 } },
    synth: { name: 'Synthwave haze', note: 'Warm analogue pads, a plucked arpeggio in the echo, a soft lead with a celesta glint.',
      slow: 1.1, up: 0, lead: 'lead', v: 0.1, dbl: ['celesta', 12, 0.25], acc: 'synth',
      fx: { level: 0.9, wet: 0.45, room: 3.5, lp: 7500, chorus: 0.5, echo: [0.36, 0.35, 0.3], wow: [0.25, 0.0007] } },
    theremin: { name: 'Theremin', note: 'The tune sung by a theremin, gliding from note to note, over pads and a slow celesta.',
      slow: 1.2, up: -12, lead: 'theremin', v: 0.11, acc: 'thereminBed',
      fx: { level: 0.8, wet: 0.55, room: 5, lp: 6000, chorus: 0.25, echo: [0.5, 0.25, 0.15] } },
    stretch: { name: 'Stretched time', note: 'Each note held into the next at half tempo: a celesta strike and a breath of tone over warm pads.',
      slow: 2.0, up: 0, lead: 'celesta', v: 0.1, under: 'breath', acc: 'drone',
      fx: { level: 1.2, wet: 0.65, room: 7, lp: 6500, chorus: 0.4, wow: [0.16, 0.0012] } },
  };
  // Stretched time, variations (her pick, 2026-11-25): the same arrangement on a record, with stardust, and with both.
  const STRETCH = ARR.stretch;
  const VARI = {
    stretch: STRETCH,
    vinyl: Object.assign({}, STRETCH, { name: 'On vinyl', note: 'The needle drops, the surface crackles and pops, the record warps once per turn; at the end the needle circles in the run-out groove.',
      vinyl: true, fx: Object.assign({}, STRETCH.fx, { level: 0.85, lp: 5200, hp: 90, drive: 1.3, wow: [0.555, 0.0016], flutter: [7, 0.00012], vinyl: 1 }) }),
    dust: Object.assign({}, STRETCH, { name: 'Stardust', note: 'Glints of celesta from the harmony, a ghost of the tune echoing an octave up on a music box, air moving, swells into each chord.',
      magic: true, fx: Object.assign({}, STRETCH.fx, { level: 1.0, air: 1 }) }),
    both: Object.assign({}, STRETCH, { name: 'Vinyl and stardust', note: 'Both: the record and the magic around it.',
      vinyl: true, magic: true, fx: Object.assign({}, STRETCH.fx, { level: 0.8, lp: 5600, hp: 90, drive: 1.2, wow: [0.555, 0.0014], flutter: [7, 0.0001], vinyl: 0.8, air: 0.8 }) }),
  };
  // Her pick, round 2: vinyl and stardust, a little faster, a full orchestra. Adam's harmony is spread over the sections
  // (strings on the inner voices, muted horns, cellos and basses, pizzicato) and each theme keeps its own figure from the
  // score: repeated chords under the love theme, the 6/8 bass and chord under the entrance, harp arpeggios under the Wilis.
  VARI.orch = Object.assign({}, VARI.both, { name: 'Vinyl and stardust, orchestra', note: 'A little faster, and the whole orchestra on Adam’s harmony: strings, horns, bassoon, clarinet, pizzicato, harp and timpani, each theme with its own figure from the score; the tune passes from the oboe to the violins and flute.',
    slow: 1.6, acc: 'orch', orchMel: true, reps: 45, fx: Object.assign({}, VARI.both.fx, { level: 0.7, lp: 6500, vinylCtl: true }) });
  VARI.piano = Object.assign({}, VARI.both, { name: 'Vinyl and stardust, piano', note: 'Felt-hammer piano on a worn record, playing Adam’s 1841 piano reduction.',
    slow: 1.6, lead: 'felt', v: 0.14, acc: 'piano', reps: 45, fx: Object.assign({}, VARI.both.fx, { level: 0.78, lp: 6500, vinylCtl: true }) });
  const BASE = { love: 79, giselle: 79, wilis: 75 };   // the Wilis an octave below the written 8va, in the same range as the others

  function arrange(key, id, o = {}) {
    init(); if (!o.keep) stopAll();                 // o.keep: play over what is already sounding
    const A = ARR[id] || VARI[id], T0 = Sound.THEMES[key], one = Sound.MOTIFS[key].phrase || Sound.MOTIFS[key].notes;
    const rate = o.rpm === 45 ? 1.35 : o.rpm === 78 ? 2.34 : 1;
    // o.minSec or A.reps (seconds): play the passage again, as a ballet number repeats its tune, until it lasts about that long.
    const targetSec = o.minSec || A.reps || 0;
    const L1 = one.reduce((a, n) => a + n[1], 0), reps = targetSec ? Math.max(1, Math.min(8, Math.ceil(targetSec / (L1 * T0.q * A.slow / rate)))) : 1;
    const notes = Array.from({ length: reps }, () => one).flat();
    const T = Object.assign({}, T0, { chords: Array.from({ length: reps }, (_, r) => T0.chords.map(([c, t, b]) => [c + r * L1, t, b])).flat() });
    const C = chain(A.fx), bus = C.input, base = BASE[key] ?? T.tonic;   // themes added later fall back to their tonic
    C.t0 = ctx.currentTime + 0.2;
    const q = (T.q * A.slow) / rate, L = notes.reduce((a, n) => a + n[1], 0);
    const wind = A.wind || 0, W0 = L - wind;
    const tm = (b) => { const x = Math.max(0, b - W0); return q * (b + (wind ? 0.9 * x * x / wind : 0)); };   // winding down
    const sag = (b) => (wind && b > W0 ? -45 * Math.pow((b - W0) / wind, 2) : 0);
    const P = (s) => f435(base + s + A.up) * rate, H = (s) => f435(base - 24 + s) * rate;
    const ev = [];
    const th = A.lead === 'theremin' ? theremin(bus, C.t0, A.v) : null;
    if (th) C.srcs.push(...th.srcs);
    let beat = 0;
    notes.forEach(([s, b], i) => {
      const at = beat; beat += b;
      if (s === null) { if (th) ev.push([tm(at), (t) => th.rest(t)]); return; }
      const dur = tm(at + b) - tm(at), last = !notes.slice(i + 1).some((n) => n[0] !== null);
      ev.push([tm(at), (t) => {
        if (th) th.note(P(s), t, dur); else VOICE[A.lead](bus, P(s), t, dur, A.v, sag(at));
        if (A.dbl) VOICE[A.dbl[0]](bus, P(s + A.dbl[1]), t, dur, A.v * A.dbl[2]);
        if (A.under) VOICE[A.under](bus, P(s), t, dur * 1.7, 0.035);
        if (A.orchMel) {                        // the tune passes between sections: oboe first, then the violins with a flute above
          VOICE.strings(pan(bus, 0.2), P(s - 12), t, dur, 0.03);                                         // violas under the tune throughout
          if (i < notes.length / 2) VOICE.reed(pan(bus, 0.25), P(s), t, dur, 0.022, 'oboe');
          else { VOICE.strings(pan(bus, -0.35), P(s), t, dur, 0.05); if (b >= 1) VOICE.flute(pan(bus, 0.3), P(s + 12), t, dur, 0.006); }
        }
        if (A.magic && b >= 1) VOICE.box(pan(bus, (i % 2 ? 0.7 : -0.7)), P(s + 12), t + q, dur, 0.022);          // the ghost: the tune again, a beat late, an octave up
        if (A.magic && b >= 1.5) VOICE.breath(bus, P(s + 12), t + 0.3, dur, 0.01);                                 // a halo over the long notes
        if (A.dust && b >= 1 && Math.random() < 0.5) VOICE.celesta(pan(bus, rnd(-0.8, 0.8)), P(s + pick([12, 19, 24])), t + rnd(0.15, 0.4), 1, A.v * 0.18);
        if (last && th) th.end(t + dur + 1.5);
        if (last && !th) VOICE.celesta(bus, P(s + 12), t + dur + 0.5, 2, A.v * 0.3);
      }]);
    });
    if (A.mech) {                               // the box: winding the key, the cylinder's soft clicking
      ev.push([0, (t) => { for (let k = 0; k < 9; k++) burst(bus, t - 0.15 + k * 0.03, { f: 2400, Q: 3, v: 0.05, dec: 0.008 }); }]);
      for (let b = 0; b < L; b += 0.5) ev.push([tm(b) + 0.11, (t) => burst(bus, t, { f: 1800, Q: 4, v: 0.008, dec: 0.006 })]);
    }
    T.chords.forEach(([c0, tones, bass], i) => {
      const c1 = Math.min(i + 1 < T.chords.length ? T.chords[i + 1][0] : L, L), span = tm(c1 === L ? L + 1 : c1) - tm(c0);
      if (c0 >= L) return;
      const arp = [bass, tones[0], tones[1], tones[2], tones[0] + 12, tones[1] + 12];
      if (A.acc === 'box') {
        const seq = [bass + 12, ...tones.map((x) => x + 12), tones[1] + 12];
        for (let e = c0, k = 0; e < c1; e += 0.5, k++) ev.push([tm(e), (t) => VOICE.box(bus, H(seq[k % seq.length]), t, 0.3, 0.03, sag(e))]);
      } else if (A.acc === 'harp') {
        for (let e = c0, k = 0; e < c1; e += 0.5, k++) ev.push([tm(e), (t) => VOICE.harp(pan(bus, (k % 6) / 3 - 0.8), H(arp[k % 6]), t, 0.4, 0.045)]);
        ev.push([tm(c0), (t) => { VOICE.pad(bus, H(bass) / 2, t, span, 0.05); if (A.strings) tones.forEach((x) => VOICE.strings(bus, H(x + 12), t, span, 0.018)); }]);
      } else if (A.acc === 'rhodes') {          // chords on the beat and pushed before the next: the lo-fi lilt
        for (let e = c0; e < c1; e += 2) {
          [0, 1.5].forEach((o) => { if (e + o < c1) ev.push([tm(e + o) + rnd(0, 0.025), (t) => { tones.forEach((x, j) => VOICE.rhodes(bus, H(x), t + j * 0.012, q * (o ? 0.4 : 1.2), o ? 0.035 : 0.05)); }]); });
          ev.push([tm(e), (t) => VOICE.sub(bus, H(bass) / 2, t, q * 1.8, 0.07)]);
        }
      } else if (A.acc === 'synth') {
        ev.push([tm(c0), (t) => { tones.forEach((x) => VOICE.pad(bus, H(x), t, span, 0.05)); VOICE.sub(bus, H(bass) / 2, t, span, 0.08); }]);
        for (let e = c0, k = 0; e < c1; e += 0.5, k++) ev.push([tm(e), (t) => VOICE.pluck(bus, H(arp[k % 6] + 12), t, 0.3, 0.035)]);
      } else if (A.acc === 'thereminBed') {
        ev.push([tm(c0), (t) => { tones.forEach((x) => VOICE.pad(bus, H(x), t, span, 0.04)); VOICE.sub(bus, H(bass) / 2, t, span, 0.06); }]);
        for (let e = c0, k = 0; e < c1; e += 1, k++) ev.push([tm(e), (t) => VOICE.celesta(pan(bus, k % 2 ? 0.5 : -0.5), H(arp[(k * 2) % 6] + 12), t, 1, 0.03)]);
      } else if (A.acc === 'piano') {
        ev.push([tm(c0), (t) => {
          VOICE.felt(pan(bus, -0.25), H(bass), t, Math.min(span, q * 2), 0.08);
          tones.forEach((x, j) => VOICE.felt(pan(bus, 0.15 + j * 0.08), H(x + 12), t + 0.012 * j, Math.min(span, q * 1.4), 0.045));
        }]);
        for (let e = c0 + 1, k = 1; e < c1; e += 1, k++) {
          ev.push([tm(e), (t) => VOICE.felt(pan(bus, (k % 2 ? 0.2 : -0.15)), H(arp[k % arp.length] + 12), t, q * 0.85, 0.036)]);
        }
      } else if (A.acc === 'orch') {
        const lo = ctx.createStereoPanner(), hi = ctx.createStereoPanner(); lo.pan.value = 0.35; hi.pan.value = -0.35; lo.connect(bus); hi.connect(bus);
        ev.push([tm(c0), (t) => {
          tones.forEach((x, j) => VOICE.strings(j % 2 ? lo : hi, H(x + 12), t, span, 0.02));              // violas and second violins
          VOICE.strings(lo, H(bass) / 2, t, span, 0.035); VOICE.sub(bus, H(bass) / 4, t, span, 0.03);     // cellos and basses
          [tones[0], tones[2]].forEach((x) => VOICE.horn(pan(bus, -0.5), H(x), t + 0.2, span, 0.032));     // horns
          VOICE.reed(pan(bus, 0.45), H(bass), t, span, 0.02, 'bassoon');                                    // bassoon on the bass
          VOICE.timp(pan(bus, -0.2), H(bass), t, i === T.chords.length - 1 || c1 === L ? 0.05 : 0.035, c1 === L ? 2.5 : 0);   // a stroke on each change, a roll on the last
        }]);
        const line = [tones[2] + 12, tones[1] + 12, tones[0] + 12, tones[1] + 12];                         // clarinet: a slow line through the chord, one beat a note
        for (let e = c0 + 1, k = 0; e < c1; e += 1, k++) ev.push([tm(e), (t) => VOICE.reed(pan(bus, -0.15), H(line[k % 4]), t, q * 0.95, 0.014, 'clarinet')]);
        if (c0 > 0 && i % 2 === 0) ev.push([tm(c0) - 0.45, (t) => arp.concat(arp.map((x) => x + 12)).forEach((x, j) => VOICE.harp(pan(bus, -0.8 + j * 0.13), H(x + 12), t + j * 0.035, 0.3, 0.018))]);   // a harp glissando into the chord
        if (c1 === L) ev.push([tm(c0), (t) => burst(bus, t, { type: 'highpass', f: 5000, v: 0.01, a: span * 0.8, dec: 1.5 })]);   // a soft cymbal swell into the last chord
        const fig = T.acc;
        for (let e = c0, k = 0; e < c1; e += 0.5, k++) {
          if (fig === 'pulse') ev.push([tm(e), (t) => tones.forEach((x) => VOICE.pizz(pan(bus, 0.5), H(x + 12), t, 0.3, k % 2 ? 0.012 : 0.018))]);
          else if (fig === 'six8') ev.push([tm(e), (t) => { if (k % 3 === 0) VOICE.pizz(pan(bus, 0.4), H(bass), t, 0.3, 0.035); else tones.forEach((x) => VOICE.pizz(pan(bus, -0.3), H(x + 12), t, 0.3, 0.011)); }]);
          else ev.push([tm(e), (t) => VOICE.harp(pan(bus, (k % 6) / 3 - 0.8), H(arp[k % 6]), t, 0.4, 0.04)]);
        }
        if (fig !== 'arp') for (let e = c0; e < c1; e += 2) ev.push([tm(e), (t) => VOICE.harp(pan(bus, -0.7), H(arp[0]), t, 1, 0.03)]);
      } else if (A.acc === 'drone') {
        ev.push([tm(c0) - 0.6, (t) => { VOICE.pad(bus, H(bass) / 2, t, span + 0.6, 0.07); tones.forEach((x) => VOICE.pad(bus, H(x), t, span + 0.6, 0.04)); }]);
        for (let e = c0; e < c1; e += 2) ev.push([tm(e), (t) => VOICE.harp(bus, H(tones[2] + 12), t, 1, 0.025)]);
      }
    });
    if (A.magic) T.chords.forEach(([c0, tones], i) => {
      if (c0 >= L) return;
      const c1 = Math.min(i + 1 < T.chords.length ? T.chords[i + 1][0] : L, L);
      for (let k = 0; k < Math.max(1, Math.round((c1 - c0) / 1.5)); k++) ev.push([tm(rnd(c0, c1)), (t) => VOICE.celesta(pan(bus, rnd(-0.9, 0.9)), H(pick(tones) + 24), t, 1, rnd(0.012, 0.024))]);   // glints
      if (c0 > 0) ev.push([tm(c0) - 1.4, (t) => burst(bus, t, { f: 1800, sweep: 5000, Q: 0.7, v: 0.012, a: 1.35, dec: 0.06 })]);   // a swell drawn into the chord
    });
    const tail = A.vinyl ? 12 : 6;
    if (A.vinyl) {
      ev.push([0, (t) => {
        const nMul = needleAmt * COND[cond].needleMul, cMul = clicksAmt * COND[cond].clickMul;
        const thumpV = 0.08 * (nMul / 0.55);
        const scratchV = 0.05 * ((0.6 * nMul + 0.4 * cMul) / 0.47);
        if (thumpV > 0.001) tone(bus, 55, t - 0.1, { a: 0.002, dec: 0.12, v: thumpV, glide: [90, 0.03] });
        if (scratchV > 0.001) grains(bus, t - 0.1, 0.25, { f: 3000, Q: 0.8, v: scratchV, rate: 120, shape: false });
      }]);   // the needle drops
      for (let k = 0; k < 5; k++) ev.push([tm(L) + 3 + k * 1.8, (t) => {
        const cMul = clicksAmt * COND[cond].clickMul, nMul = needleAmt * COND[cond].needleMul;
        if (cMul > 0.001) burst(bus, t, { f: 2000, Q: 0.8, v: 0.06 * (cMul / 0.35), dec: 0.012 });
        if (nMul > 0.001) burst(bus, t, { type: 'lowpass', f: 300, v: 0.04 * (nMul / 0.55), a: 0.05, dec: 0.4 });
      }]);   // the run-out groove
    }
    ev.push([tm(L) + tail, () => {}]);             // the tail rings out before the play ends
    const p = play(ev.map(([t, fn]) => [Math.max(0, t), fn]), C);
    setTimeout(() => { if (live.has(p)) p.stop(1.5); }, (tm(L) + tail) * 1000);
    return p;
  }

  // ---- people, close and far ----
  const VOW = [[730, 1090], [530, 1840], [270, 2290], [570, 840], [300, 870], [660, 1720], [490, 1350]];
  // A voice too far to understand: a buzz through two vowel formants, syllable by syllable, in turns of talk and silence.
  function talker(S, d, o) {
    const { f0 = 150, v = 0.03, p = 0, near = false } = o;
    const src = ctx.createOscillator(), n = ctx.createBufferSource(), ng = ctx.createGain(), pre = ctx.createGain();
    src.type = 'sawtooth'; src.frequency.value = f0; n.buffer = noise; n.loop = true; ng.gain.value = 0.25;
    const f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g2 = ctx.createGain(), g = ctx.createGain();
    f1.type = f2.type = 'bandpass'; f1.Q.value = 6; f2.Q.value = 9; g2.gain.value = 0.7; g.gain.value = 0;
    src.connect(pre); n.connect(ng).connect(pre); pre.connect(f1).connect(g); pre.connect(f2).connect(g2).connect(g);
    g.connect(lowpass(pan(d, p), near ? 3800 : 1500));
    src.start(); n.start(); S.srcs.push(src, n); S.nodes.push(ng, pre, f1, f2, g2, g);
    const fs = f0 > 180 ? 1.15 : 1;
    let tN = ctx.currentTime + rnd(0, 1.5), talking = Math.random() < 0.6, turn = tN + rnd(1, 4);
    const sched = () => {
      const hz = ctx.currentTime + 0.7;
      while (tN < hz) {
        if (tN > turn) { talking = !talking; turn = tN + (talking ? rnd(1.5, 6) : rnd(0.6, 3.5)); }
        if (!talking) { tN += 0.2; continue; }
        const len = rnd(0.08, 0.22), [a, b] = pick(VOW);
        f1.frequency.setTargetAtTime(a * fs, tN, 0.02); f2.frequency.setTargetAtTime(b * fs, tN, 0.02);
        src.frequency.setTargetAtTime(f0 * rnd(0.85, 1.3), tN, 0.05);
        g.gain.setTargetAtTime(v * rnd(0.5, 1), tN, 0.015); g.gain.setTargetAtTime(0, tN + len * 0.75, 0.025);
        tN += len + (Math.random() < 0.15 ? rnd(0.15, 0.4) : rnd(0.01, 0.06));
      }
    };
    S.timers.push(setInterval(sched, 220)); sched();
  }
  function laugh(d, t, v = 0.03, f0 = rnd(170, 260)) {     // a short laugh: breathy "ha"s falling in pitch
    const p = pan(d, rnd(-0.8, 0.8)), n = Math.floor(rnd(4, 8));
    for (let k = 0; k < n; k++) {
      const tt = t + k * rnd(0.13, 0.17), f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 800; f1.Q.value = 4; f1.connect(lowpass(p, 3000));
      tone(f1, f0 * (1.25 - k * 0.04), tt, { type: 'sawtooth', a: 0.015, hold: 0.05, dec: 0.08, v: v * (1 - k / n * 0.5) * 2.5 });
      burst(p, tt, { f: 1200, Q: 1, v: v * 0.5, a: 0.01, hold: 0.04, dec: 0.08 });
    }
  }
  function babble(S, d, v, n = 4) {            // far crowd: noise through formants, opening and closing
    for (let k = 0; k < n; k++) {
      const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
      const g = ctx.createGain(); g.gain.value = 0; const [f1, f2] = pick(VOW);
      [f1, f2].forEach((f, j) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f * rnd(0.85, 1.2); b.Q.value = 5; const bg = ctx.createGain(); bg.gain.value = j ? 0.5 : 1; s.connect(b).connect(bg).connect(g); S.nodes.push(b, bg); });
      const syl = ctx.createOscillator(), sg = ctx.createGain(); syl.frequency.value = rnd(3.2, 5.5); sg.gain.value = v * 0.5;
      const off = ctx.createConstantSource(); off.offset.value = v * 0.5;
      syl.connect(sg).connect(g.gain); off.connect(g.gain); g.connect(lowpass(pan(d, rnd(-0.8, 0.8)), 1200));
      [s, syl, off].forEach((x) => { x.start(); S.srcs.push(x); }); S.nodes.push(g, sg);
    }
  }

  // ---- foley ----
  const FOLEY = {
    page(d, t, v = 0.05, p = rnd(-0.6, 0.6)) {           // a page lifted, turned, laid down
      burst(d, t, { f: 2400, sweep: 5200, Q: 0.8, v: v * 0.5, a: 0.12, dec: 0.15, pan: p });
      grains(d, t + 0.16, 0.18, { f: 4200, Q: 1.2, v: v * 0.9, rate: 90, pan: p });
      burst(d, t + 0.36, { type: 'lowpass', f: 900, v: v * 0.7, a: 0.004, dec: 0.08, pan: p });
    },
    riffle(d, t, v = 0.04) {                             // a thumb run along the edge of a stack of pages
      const p = rnd(-0.7, 0.7), n = Math.floor(rnd(12, 26));
      for (let k = 0; k < n; k++) burst(d, t + k * rnd(0.025, 0.04), { f: rnd(2500, 5000), Q: 1.5, v: v * rnd(0.5, 1), dec: 0.02, pan: p + k * 0.01 });
    },
    smooth(d, t, v = 0.03) { grains(d, t, rnd(0.6, 1.2), { f: 1100, Q: 0.9, v, rate: 120, pan: rnd(-0.5, 0.5) }); },   // a palm smoothing paper flat
    taps(d, t, v = 0.03) { const p = rnd(-0.5, 0.5); for (let k = 0; k < Math.floor(rnd(2, 5)); k++) { tone(pan(d, p), 180, t + k * rnd(0.12, 0.25), { a: 0.001, dec: 0.04, v, glide: [320, 0.01] }); } },   // fingertips on the desk
    book(d, t, v = 0.06) {                               // a book drawn from the shelf, set on the desk
      const p = rnd(-0.7, 0.7);
      grains(d, t, rnd(0.4, 0.7), { f: 900, Q: 2, v: v * 0.6, rate: 70, pan: p });
      tone(pan(d, p * 0.4), 85, t + 0.95, { a: 0.002, dec: 0.18, v: v * 0.7, glide: [120, 0.05] });
      burst(d, t + 0.95, { type: 'lowpass', f: 500, v: v * 0.8, dec: 0.06, pan: p * 0.4 });
    },
    drawer(d, t, v = 0.05) {                             // a card-catalogue drawer slides out; the cards are flicked through
      const p = rnd(-0.8, 0.8);
      grains(d, t, 0.6, { f: 500, Q: 1.5, v: v * 0.7, rate: 80, pan: p });
      tone(pan(d, p), 110, t + 0.62, { a: 0.002, dec: 0.1, v: v * 0.6, glide: [170, 0.02] });
      const n = Math.floor(rnd(8, 16)); for (let k = 0; k < n; k++) burst(d, t + 1 + k * rnd(0.06, 0.09), { f: rnd(2000, 3200), Q: 3, v: v * 0.6, dec: 0.015, pan: p });
    },
    ribbon(d, t, v = 0.03) { grains(d, t, rnd(0.7, 1.2), { f: 3200, Q: 2, v, rate: 160, pan: rnd(-0.6, 0.6) }); },   // a silk ribbon untied
    lid(d, t, v = 0.04) {                                // an archive box opened
      const p = rnd(-0.6, 0.6); grains(d, t, 0.5, { f: 700, Q: 1.2, v: v * 0.8, rate: 70, pan: p });
      burst(d, t + 0.55, { type: 'lowpass', f: 700, v: v * 0.8, dec: 0.07, pan: p });
    },
    pencil(d, t, v = 0.03) {                             // writing a note: short strokes with gaps
      let x = 0; const p = rnd(-0.3, 0.3), n = Math.floor(rnd(5, 11));
      for (let k = 0; k < n; k++) { const len = rnd(0.07, 0.26); grains(d, t + x, len, { f: rnd(4000, 6500), Q: 2.5, v, rate: 140, pan: p }); x += len + rnd(0.05, 0.22); }
    },
    pen(d, t, v = 0.025) {                               // a steel nib: finer, slower, with little catches
      let x = 0; const p = rnd(-0.3, 0.3);
      for (let k = 0; k < Math.floor(rnd(4, 8)); k++) { const len = rnd(0.15, 0.4); grains(d, t + x, len, { f: rnd(6000, 7500), Q: 4, v, rate: 70, pan: p }); burst(d, t + x + len, { f: 3000, Q: 3, v: v * 0.6, dec: 0.006, pan: p }); x += len + rnd(0.1, 0.3); }
    },
    lens(d, t, v = 0.03) {                               // a magnifying glass set down
      burst(d, t, { type: 'highpass', f: 3000, v: v * 1.5, dec: 0.008 });
      tone(d, 3150, t, { dec: 0.35, v: v * 0.25 }); tone(d, 5230, t, { dec: 0.2, v: v * 0.12 });
    },
    step(d, t, v = 0.06, p = 0, bright = 0) {            // a heel on a wooden floor (or stone, brighter)
      tone(pan(d, p), 75 + bright * 40, t, { a: 0.002, dec: 0.09, v, glide: [130, 0.03] });
      burst(d, t, { type: 'bandpass', f: 600 + bright * 1400, Q: 1.2, v: v * 0.5, dec: 0.04, pan: p });
    },
    creak(d, t, v = 0.03, len = rnd(0.4, 1), f = rnd(110, 170)) {   // stick-slip: floorboard, chair, rope in a pulley
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 700; flt.Q.value = 3; flt.connect(d);
      for (let x = 0; x < len; x += rnd(0.018, 0.04)) tone(flt, f * (1 + 0.3 * x / len), t + x, { type: 'sawtooth', a: 0.002, dec: 0.025, v: v * Math.sin(Math.PI * x / len) });
    },
    walk(d, t, n, v = 0.05, bright = 0, gap = 0.55) {
      const p0 = rnd(-0.9, 0.9), p1 = -p0;
      for (let k = 0; k < n; k++) { const tt = t + k * gap * rnd(0.93, 1.07); FOLEY.step(d, tt, v * (0.6 + 0.4 * Math.sin(Math.PI * (k + 0.5) / n)), p0 + (p1 - p0) * k / n, bright); if (!bright && Math.random() < 0.12) FOLEY.creak(d, tt + 0.05, v * 0.4, 0.3); }
    },
    tick(d, t, hi, v = 0.025) { burst(d, t, { f: hi ? 2600 : 1700, Q: 4, v, dec: 0.012 }); tone(d, hi ? 1850 : 1400, t, { dec: 0.05, v: v * 0.3 }); },
    clink(d, t, v = 0.03) { const p = pan(d, rnd(-0.8, 0.8)); [2620, 4110, 6230].forEach((f, k) => tone(p, f * rnd(0.97, 1.03), t, { dec: 0.7 - k * 0.2, v: v / (k + 1) })); },
    fizz(d, t, v = 0.02) { const p = rnd(-0.6, 0.6); for (let k = 0; k < 40; k++) tone(pan(d, p), rnd(1500, 4500), t + Math.random() * 1.8, { a: 0.001, dec: 0.015, v: v * rnd(0.3, 1) }); },   // champagne poured
    fan(d, t, v = 0.02) { const p = rnd(-0.8, 0.8); for (let k = 0; k < 14; k++) burst(d, t + k * 0.03, { f: 1800, Q: 1, v: v * (k === 13 ? 2 : 0.6), dec: 0.015, pan: p }); },   // a fan snapped open
    token(d, t, v = 0.03) {                              // a brass cloakroom tag on its hook, a knock on the counter
      const p = pan(d, rnd(-0.6, 0.6)); [2130, 3420, 5870].forEach((f, k) => tone(p, f, t, { dec: 0.3, v: v / (k + 1) }));
      tone(p, 140, t + rnd(0.2, 0.5), { dec: 0.07, v: v * 1.4, glide: [220, 0.02] });
    },
    rustle(d, t, v = 0.02) { burst(d, t, { type: 'highpass', f: 2800, v, a: rnd(0.1, 0.3), hold: rnd(0.1, 0.4), dec: 0.4, pan: rnd(-0.9, 0.9) }); },
    bell(d, t, v = 0.04) { for (let k = 0; k < 10; k++) [1, 2.41, 3.93].forEach((r, j) => tone(d, 1180 * r, t + k * 0.17, { a: 0.002, dec: 1.4 - j * 0.4, v: v / (j + 1) * (k % 2 ? 0.8 : 1) })); },
    pointe(d, t, v = 0.05, p = 0) { burst(d, t, { f: 1500, Q: 1.3, v, dec: 0.012, pan: p }); tone(pan(d, p), 170, t, { dec: 0.05, v: v * 0.6, glide: [260, 0.01] }); },
    tulle(d, t, v = 0.015) { grains(d, t, rnd(0.8, 1.8), { f: 6000, Q: 0.8, v, rate: 200, pan: rnd(-0.9, 0.9) }); },
    snip(d, t, v = 0.03) { const p = rnd(-0.6, 0.6); grains(d, t, 0.12, { f: 4500, Q: 2, v: v * 0.6, rate: 200, pan: p }); burst(d, t + 0.13, { f: 5200, Q: 6, v, dec: 0.01, pan: p }); tone(pan(d, p), 4300, t + 0.13, { dec: 0.08, v: v * 0.2 }); },
    pins(d, t, v = 0.02) { const p = rnd(-0.7, 0.7); let x = 0, e = 1; for (let k = 0; k < 5; k++) { tone(pan(d, p), rnd(5200, 7000), t + x, { a: 0.001, dec: 0.05, v: v * e }); x += 0.12 * e; e *= 0.6; } },   // hairpins dropped, bouncing
    claps(d, t, v = 0.03, n = 4, gap = 0.42) { for (let k = 0; k < n; k++) burst(d, t + k * gap, { f: 1300, Q: 1.2, v: v * (k === 0 ? 1.2 : 1), dec: 0.03 }); },   // a soft count: five, six, seven, eight
    whisper(d, t, v = 0.02) {
      const p = rnd(-0.9, 0.9), n = Math.floor(rnd(4, 9)); let x = 0;
      for (let k = 0; k < n; k++) { const len = rnd(0.08, 0.22), f = pick([1600, 2300, 2900, 3600]); burst(d, t + x, { f, Q: 3, v: v * rnd(0.5, 1), a: len * 0.3, dec: len, pan: p }); x += len + rnd(0.03, 0.12); }
    },
    baton(d, t, v = 0.05) { for (let k = 0; k < 3; k++) { burst(d, t + k * 0.28, { f: 1900, Q: 3, v, dec: 0.01 }); tone(d, 920, t + k * 0.28, { dec: 0.04, v: v * 0.4 }); } },
    hoof(d, t, v = 0.04, p = 0) { burst(d, t, { f: rnd(800, 1100), Q: 2, v, dec: 0.02, pan: p }); burst(d, t + 0.01, { f: 2300, Q: 3, v: v * 0.5, dec: 0.01, pan: p }); tone(pan(d, p), 110, t, { dec: 0.05, v: v * 0.6, glide: [180, 0.01] }); },
    carriage(d, t, v = 0.04) {                           // a cab passing: trotting hooves, iron tyres on cobbles, the body creaking
      const dir = Math.random() < 0.5 ? 1 : -1, dur = rnd(6, 9), wheels = ctx.createBufferSource(), wf = ctx.createBiquadFilter(), wg = ctx.createGain(), wp = ctx.createStereoPanner();
      wheels.buffer = noise; wheels.loop = true; wf.type = 'bandpass'; wf.frequency.value = 260; wf.Q.value = 0.8;
      wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(v * 1.2, t + dur / 2); wg.gain.linearRampToValueAtTime(0, t + dur);
      wp.pan.setValueAtTime(-dir * 0.9, t); wp.pan.linearRampToValueAtTime(dir * 0.9, t + dur);
      wheels.connect(wf).connect(wg).connect(wp).connect(d); wheels.start(t); wheels.stop(t + dur + 0.1);
      for (let x = 0; x < dur; x += 0.55) [0, 0.11, 0.27, 0.38].forEach((o) => { const k = Math.sin(Math.PI * (x + o) / dur); FOLEY.hoof(d, t + x + o, v * k, -dir * 0.9 + dir * 1.8 * (x + o) / dur); });
      for (let x = 0; x < dur; x += rnd(0.08, 0.2)) burst(d, t + x, { f: rnd(300, 700), Q: 2, v: v * 0.4 * Math.sin(Math.PI * x / dur), dec: 0.02, pan: -dir * 0.9 + dir * 1.8 * x / dur });   // cobbles
      FOLEY.creak(d, t + dur * 0.45, v * 0.5, 0.6, 140);
    },
    churchBell(d, t, n = 3, v = 0.03, f = 196) {         // a church bell striking, minor third and hum
      for (let k = 0; k < n; k++) [[0.5, 1, 6], [1, 1, 4], [1.19, 0.6, 3], [1.5, 0.4, 2.5], [2, 0.3, 2]].forEach(([r, a, dec]) => tone(d, f * r, t + k * 2.4, { a: 0.003, dec, v: v * a }));
    },
    ink(d, t, v = 0.02) { tone(d, 2900, t, { dec: 0.15, v }); tone(d, 420, t + 0.1, { a: 0.002, dec: 0.04, v: v * 0.8, glide: [260, 0.03] }); },   // the nib dipped in the inkwell
    latch(d, t, v = 0.03) { const p = rnd(-0.8, 0.8); [0, rnd(0.25, 0.5)].forEach((o) => { burst(d, t + o, { f: 3500, Q: 4, v, dec: 0.008, pan: p }); tone(pan(d, p), 2200, t + o, { dec: 0.05, v: v * 0.3 }); }); },   // an instrument case opened
    cough(d, t, v = 0.02) { const p = rnd(-0.9, 0.9); [0, 0.22].forEach((o, k) => { burst(d, t + o, { f: 600, Q: 1, v: v * (1 - k * 0.4), a: 0.01, dec: 0.12, pan: p }); burst(d, t + o, { f: 1800, Q: 1.5, v: v * 0.5, a: 0.01, dec: 0.08, pan: p }); }); },
    seat(d, t, v = 0.025) { const p = rnd(-0.9, 0.9); FOLEY.creak(pan(d, p), t, v * 0.6, 0.25, 180); tone(pan(d, p), 95, t + 0.28, { dec: 0.08, v, glide: [150, 0.02] }); },   // a seat let down
    crystal(d, t, v = 0.008) { for (let k = 0; k < Math.floor(rnd(3, 7)); k++) tone(pan(d, rnd(-0.6, 0.6)), rnd(3200, 6200), t + k * rnd(0.05, 0.15), { a: 0.001, dec: 0.4, v }); },   // the chandelier's prisms touched by a draught
    lorgnette(d, t, v = 0.02) { burst(d, t, { f: 4200, Q: 5, v, dec: 0.006, pan: rnd(-0.8, 0.8) }); },
    applause(d, t, v = 0.03, dur = 5) { for (let x = 0; x < dur; x += 0.012) { const k = Math.sin(Math.PI * x / dur); if (Math.random() < 0.7) burst(d, t + x, { f: rnd(900, 2200), Q: 1.2, v: v * k * rnd(0.3, 1), dec: 0.02, pan: rnd(-0.9, 0.9) }); } },
    chirp(d, t, v = 0.015) { const p = rnd(-0.9, 0.9), f = rnd(2400, 3800); for (let k = 0; k < Math.floor(rnd(2, 6)); k++) tone(pan(d, p), f * rnd(0.9, 1.2), t + k * rnd(0.07, 0.12), { a: 0.005, dec: 0.05, v, glide: [f * 0.7, 0.04] }); },
    blackbird(d, t, v = 0.02) { const p = rnd(-0.8, 0.8); let x = 0; for (let k = 0; k < Math.floor(rnd(5, 9)); k++) { const f = rnd(1400, 2800), len = rnd(0.06, 0.22); tone(pan(d, p), f, t + x, { a: 0.01, hold: len * 0.6, dec: 0.08, v, glide: [f * rnd(0.8, 1.25), len] }); x += len + rnd(0.02, 0.08); } },
    cowbell(d, t, v = 0.012) { const p = pan(d, rnd(-0.9, 0.9)), f = rnd(560, 760); [1, 1.48, 2.32, 3.1].forEach((r, k) => tone(p, f * r, t, { a: 0.002, dec: 0.6, v: v / (k + 1) })); },
    cricket(d, t, v = 0.006, p = 0) { for (let k = 0; k < 3; k++) tone(pan(d, p), 4400, t + k * 0.035, { a: 0.003, dec: 0.02, v }); },
    frog(d, t, v = 0.02) { const p = rnd(-0.9, 0.9), flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 700; flt.Q.value = 3; flt.connect(pan(d, p));
      for (let x = 0; x < 0.25; x += 0.025) tone(flt, rnd(110, 130), t + x, { type: 'sawtooth', a: 0.002, dec: 0.02, v }); },
    owl(d, t, v = 0.02) { const p = pan(d, rnd(-0.8, 0.8)); [[0, 0.35], [0.9, 0.15], [1.2, 0.2], [1.6, 0.9]].forEach(([o, len]) => tone(p, 400, t + o, { a: 0.06, hold: len, dec: 0.25, v, glide: [360, len] })); },
    chair(d, t, v = 0.03) { grains(d, t, rnd(0.2, 0.5), { f: 400, Q: 1.5, v, rate: 90, pan: rnd(-0.9, 0.9) }); },   // a chair pushed back
    stand(d, t, v = 0.02) { const p = pan(d, rnd(-0.9, 0.9)); [1730, 2810, 4460].forEach((f, k) => tone(p, f, t, { dec: 0.25, v: v / (k + 1) })); },   // a metal music stand knocked
  };
  // Orchestra voices for the tuning: reeds, bowed strings, a flute, a horn, the timpani.
  const INST = {
    oboe(d, f, t, dur, v) { const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 1300; flt.Q.value = 1.4; flt.connect(d);
      tone(flt, f, t, { type: 'sawtooth', a: 0.12, hold: dur, dec: 0.4, v }); tone(flt, f, t, { type: 'square', a: 0.12, hold: dur, dec: 0.4, v: v * 0.4, det: 4 }); },
    bow(d, f, t, dur, v, off = 0) { const flt = lowpass(d, Math.min(6000, f * 4));   // tuning a string: starts off pitch, settles
      tone(flt, f, t, { type: 'sawtooth', a: 0.25, hold: dur, dec: 0.5, v, glide: [f * Math.pow(2, off / 1200), dur * 0.6] }); },
    violin(d, f, t, dur, v) { const flt = lowpass(d, 3500); tone(flt, f, t, { type: 'sawtooth', a: 0.04, hold: dur * 0.7, dec: 0.15, v }); },
    pizz(d, f, t, dur, v) { tone(d, f, t, { type: 'triangle', a: 0.002, dec: 0.35, v }); },
    flute(d, f, t, dur, v) { tone(d, f, t, { a: 0.03, hold: dur * 0.7, dec: 0.15, v }); burst(d, t, { f: f * 2, Q: 2, v: v * 0.12, a: 0.03, hold: dur * 0.6, dec: 0.1 }); },
    clar(d, f, t, dur, v) { tone(lowpass(d, 1800), f, t, { type: 'square', a: 0.03, hold: dur * 0.7, dec: 0.12, v }); },
    bassoon(d, f, t, dur, v) { tone(lowpass(d, 900), f, t, { type: 'sawtooth', a: 0.02, hold: dur * 0.5, dec: 0.1, v }); },
    horn(d, f, t, dur, v) { tone(lowpass(d, 900), f, t, { type: 'sawtooth', a: 0.08, hold: dur * 0.8, dec: 0.3, v }); },
    timp(d, f, t, v) { tone(d, f, t, { a: 0.003, dec: 1.4, v, glide: [f * 1.06, 0.15] }); burst(d, t, { type: 'lowpass', f: 300, v: v * 0.5, dec: 0.05 }); },
  };
  const FIG = (key, n) => Sound.MOTIFS[key].notes.slice(0, n);
  function runFig(d, inst, notes, root, t, beat, v) { let x = 0; notes.forEach(([s, b]) => { if (s !== null) INST[inst](d, f435(root + s), t + x, b * beat, v); x += b * beat; }); }
  const SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
  function noodle(d, t) {                      // one player warming up: a scrap of scale, a trill, a long note, a bar of the score
    const p = rnd(-0.9, 0.9), dd = pan(d, p), r = pick([0, 2, 5, 7]);
    switch (Math.floor(Math.random() * 9)) {
      case 0: { const s = Math.floor(rnd(0, 4)); runFig(dd, 'violin', SCALE.slice(s, s + 6).map((x) => [x, 1]), 74 + r, t, 0.09, 0.012); break; }
      case 1: for (let k = 0; k < 10; k++) INST.flute(dd, f435(86 + r + (k % 2) * 2), t + k * 0.07, 0.07, 0.012); break;
      case 2: INST.bow(dd, f435(43 + r), t, rnd(1.5, 3), 0.014, rnd(-25, 25)); break;
      case 3: runFig(dd, 'clar', [[0, 1], [4, 1], [7, 1], [12, 1], [16, 1], [12, 1], [7, 1]], 62 + r, t, 0.11, 0.011); break;
      case 4: for (let k = 0; k < 4; k++) INST.pizz(dd, f435(pick([55, 62, 69, 76])), t + k * 0.35, 0.3, 0.03); break;
      case 5: runFig(dd, 'bassoon', [[0, 1], [null, 1], [7, 1], [null, 1], [12, 1]], 43 + r, t, 0.12, 0.02); break;
      case 6: runFig(dd, pick(['flute', 'violin']), FIG(pick(['love', 'giselle', 'wilis']), 7), pick([79, 74]), t, 0.3, 0.012); break;
      case 7: INST.horn(dd, f435(pick([55, 60, 62])), t, rnd(1, 2), 0.02); break;
      default: grains(d, t, 0.35, { f: 2200, Q: 2, v: 0.02, rate: 120, pan: p });   // rosin on a bow
    }
  }

  const ATMOS = {
    pit: { level: 2.4, name: 'Orchestra pit: tuning', note: 'Players warming up all around, the oboe’s A, the strings settling their fifths, pages, stands and chairs; three taps of the baton and a hush. A 50-second cycle.',
      start(S) {
        const d = S.bus; babble(S, d, 0.03, 3);
        [[120, -0.7], [210, 0.6], [160, 0.2], [240, -0.3]].forEach(([f0, p]) => talker(S, d, { f0, v: 0.012, p }));
        S.busy = true;
        every(S, 0.6, 2.2, (t) => { if (S.busy) noodle(d, t); }, 0.3);
        every(S, 3, 7, (t) => { if (S.busy) pick([FOLEY.page, FOLEY.chair, FOLEY.stand, FOLEY.latch])(d, t, 0.025); }, 2);
        gas(S, 0.004);
        const cycle = () => {
          if (S.dead) return;
          S.busy = true; S.unmute();
          at(S, 1, (t) => INST.oboe(pan(d, -0.1), 435, t, 4.5, 0.03));
          [[435, 1.6, -0.6, 25], [435, 2.1, 0.5, -30], [652.5, 2.6, -0.3, 18], [290, 3.2, 0.2, -22], [193.3, 3.8, 0.6, 15], [130.5, 4.6, 0.7, -20], [65.25, 5.4, 0.8, 12]].forEach(([f, s, p, off]) =>
            at(S, 1 + s, (t) => { INST.bow(pan(d, p), f, t, 3.5, 0.012, off); if (f > 200) INST.bow(pan(d, p), f * 1.5, t + 0.8, 2.5, 0.009, -off); }));
          at(S, 9, (t) => { INST.timp(pan(d, 0.4), 108.75, t, 0.06); INST.timp(pan(d, 0.4), 108.75, t + 0.8, 0.05); });
          at(S, 20, (t) => { const seq = [55, 59, 62, 67, 71, 74, 79, 83, 86, 91]; seq.forEach((m, k) => VOICE.harp(pan(d, -0.7), f435(m), t + k * 0.05, 0.3, 0.025)); });
          at(S, 30, (t) => INST.oboe(pan(d, -0.1), 435, t, 2.5, 0.025));
          at(S, 40, (t) => { S.busy = false; FOLEY.baton(d, t, 0.05); S.mute(t + 0.6); });
          S.timers.push(setTimeout(cycle, 50000));
        };
        cycle();
      } },
    quiet: { level: 1, fade: 0.3, name: 'Almost silence: steps and a little wind', note: 'Nothing tuned and no room tone: a faint wind with slow gusts, dark and with no hiss, and with a gust now and then a loose sheet of paper lifts and scatters; once in a long while a pair of soft steps on a wooden floor, 20 to 40 seconds apart.',
      start(S) {
        const d = S.bus;
        // The wind: noise through a band-pass and a low-pass at 1.8 kHz (no hiss), almost nothing between the gusts.
        const w = ctx.createBufferSource(), wb = ctx.createBiquadFilter(), wl = ctx.createBiquadFilter(), wg = ctx.createGain(), wp = ctx.createStereoPanner();
        w.buffer = noise; w.loop = true; wb.type = 'bandpass'; wb.frequency.value = 380; wb.Q.value = 0.6; wl.type = 'lowpass'; wl.frequency.value = 1800; wl.Q.value = 0.5;
        const calm = 0.003; wg.gain.value = calm;
        w.connect(wb).connect(wl).connect(wg).connect(wp).connect(d); w.start(); S.srcs.push(w); S.nodes.push(wb, wl, wg, wp);
        const gust = (t) => {
          const dur = rnd(2.5, 5), peak = rnd(0.016, 0.03), p = rnd(-0.6, 0.6);
          wp.pan.setTargetAtTime(p, t, 1);
          wg.gain.setTargetAtTime(peak, t, dur * 0.25); wg.gain.setTargetAtTime(calm, t + dur * 0.55, dur * 0.3);
          wb.frequency.setTargetAtTime(rnd(520, 800), t, dur * 0.25); wb.frequency.setTargetAtTime(380, t + dur * 0.55, dur * 0.3);
          // paper lifted by the gust: a few short flutters of filtered noise, one sheet turning over, on the side the wind blows from
          for (let k = 0, n = Math.floor(rnd(2, 5)); k < n; k++) {
            const o = rnd(0.3, dur * 0.8);
            at(S, o, (tt) => grains(d, tt, rnd(0.12, 0.35), { f: rnd(1700, 2800), Q: 1, v: rnd(0.008, 0.016), rate: rnd(60, 100), pan: p + rnd(-0.3, 0.3) }));
          }
          if (Math.random() < 0.6) at(S, rnd(0.6, dur * 0.7), (tt) => FOLEY.page(d, tt, 0.014, p));
        };
        every(S, 9, 20, gust, 0.8);                                                   // the first gust is heard at once
        every(S, 20, 40, (t) => FOLEY.walk(d, t, 2, 0.02, 0, 0.62), rnd(6, 12));       // one soft step pair, rarely
      } },
    archive: { level: 2.7, name: 'Archive: reading room', note: 'Close at the desk: pages turned, riffled and smoothed, a card drawer, a ribbon, a box, pencil and pen, a lens; steps on parquet, the clock, rain at the window; now and then a theme far off.',
      start(S) {
        const d = S.bus; bed(S, 240, 0.015); rain(S, d, 0.12);
        // The clock is heard in short runs, then the room forgets it: 8-16 s of ticking, 30-60 s without.
        let hi = true; const clock = () => { if (S.dead) return; const n = Math.floor(rnd(8, 16)), t = ctx.currentTime + 0.1;
          for (let k = 0; k < n; k++) FOLEY.tick(d, t + k, hi = !hi, 0.006);
          S.timers.push(setTimeout(clock, (n + rnd(30, 60)) * 1000)); };
        S.timers.push(setTimeout(clock, 500));
        every(S, 5, 12, (t) => pick([FOLEY.page, FOLEY.page, FOLEY.riffle, FOLEY.smooth, FOLEY.taps])(d, t), 0.8);
        every(S, 16, 30, (t) => pick([FOLEY.book, FOLEY.drawer, FOLEY.lid, FOLEY.ribbon])(d, t), 6);
        every(S, 14, 26, (t) => pick([FOLEY.pencil, FOLEY.pen])(d, t), 9);
        every(S, 30, 50, (t) => FOLEY.lens(d, t), 18);
        every(S, 20, 35, (t) => FOLEY.ink(d, t), 12);
        gas(S, 0.003);
        every(S, 16, 30, (t) => FOLEY.walk(d, t, Math.floor(rnd(5, 9)), 0.04), 3);
        every(S, 14, 26, (t) => FOLEY.creak(d, t, 0.018, rnd(0.5, 1.1), rnd(90, 140)), 10);
        every(S, 35, 60, (t) => {                          // a theme through the wall, very far
          const k = pick(['love', 'giselle', 'wilis']), lp = lowpass(d, 520), g = lp;
          let x = 0; Sound.MOTIFS[k].notes.forEach(([s, b]) => { if (s !== null) VOICE.celesta(g, f435(BASE[k] - 12 + s), t + x, b, 0.03); x += b * 0.8; });
        }, 20);
      } },
    foyer: { level: 5, name: 'Foyer and cloakroom', note: 'Voices near and far, laughter, glasses and champagne, a fan snapped open, silk, brass tags at the cloakroom, steps on the stairs; the bell calls everyone in.',
      start(S) {
        const d = S.bus; babble(S, d, 0.04, 5); bed(S, 400, 0.01);
        [[110, -0.8, 0.03, true], [140, 0.7, 0.03, true], [210, -0.4, 0.025, true], [230, 0.4, 0.02, false], [125, 0.1, 0.02, false], [190, -0.9, 0.02, false]].forEach(([f0, p, v, near]) => talker(S, d, { f0, p, v, near }));
        every(S, 5, 12, (t) => laugh(d, t, rnd(0.012, 0.025)), 3);
        every(S, 2, 5, (t) => FOLEY.rustle(d, t, 0.012), 1);
        every(S, 2, 6, (t) => FOLEY.clink(d, t, rnd(0.012, 0.03)), 1.5);
        every(S, 12, 24, (t) => FOLEY.fizz(d, t, 0.02), 6);
        every(S, 14, 28, (t) => FOLEY.fan(d, t, 0.02), 9);
        every(S, 4, 9, (t) => FOLEY.token(d, t, 0.022), 2);
        every(S, 10, 20, (t) => FOLEY.walk(d, t, Math.floor(rnd(6, 12)), 0.03, 1, 0.42), 5);
        every(S, 40, 60, (t) => FOLEY.bell(pan(d, 0.5), t, 0.03), 16);
        every(S, 6, 14, (t) => FOLEY.crystal(d, t), 4);
        gas(S, 0.003);
      } },
    backstage: { level: 11, name: 'Backstage', note: 'In the wings: tulle brushing past, pointe shoes on the boards, the rosin box, scissors and hairpins, whispers, a soft count of claps, a rope in its pulley; the orchestra through the curtain.',
      start(S) {
        const d = S.bus; bed(S, 180, 0.015);
        every(S, 2, 5, (t) => FOLEY.tulle(d, t), 0.5);
        every(S, 3, 8, (t) => { const p = rnd(-0.9, 0.9), n = Math.floor(rnd(4, 22)); for (let k = 0; k < n; k++) FOLEY.pointe(d, t + k * rnd(0.07, 0.1), 0.03, p); }, 1);
        every(S, 7, 14, (t) => { const p = rnd(-0.5, 0.5); for (let k = 0; k < 2; k++) grains(d, t + k * 0.35, 0.22, { f: 1700, Q: 1.5, v: 0.03, rate: 110, pan: p }); }, 3);
        every(S, 5, 11, (t) => FOLEY.whisper(d, t, 0.016), 2);
        every(S, 12, 22, (t) => pick([FOLEY.snip, FOLEY.pins, FOLEY.ribbon])(d, t), 5);
        every(S, 18, 30, (t) => FOLEY.claps(d, t, 0.02), 8);
        every(S, 15, 28, (t) => FOLEY.creak(d, t, 0.028, rnd(1.2, 2.4), rnd(80, 110)), 7);
        every(S, 30, 50, (t) => { for (let k = 0; k < 14; k++) burst(d, t + k * 0.09, { f: 2200, Q: 3, v: 0.015, dec: 0.008 }); }, 18);   // a winch ratcheting a flat up
        gas(S, 0.005);   // the footlights
        every(S, 25, 45, (t) => {                          // the stage through the curtain
          const lp = lowpass(d, 650);
          let x = 0; Sound.MOTIFS.wilis.notes.forEach(([s, b]) => { if (s !== null) VOICE.strings(lp, f435(BASE.wilis + s), t + x, b * 0.8, 0.06); x += b * 0.8; });
        }, 10);
      } },
  };
  Object.assign(ATMOS, {
    rue: { level: 0.55, name: 'Rue Le Peletier, evening', note: 'Rain on the cobbles, cabs passing with trotting horses, gas lamps hissing, passers-by, a church bell; the theatre’s doors open and close on its noise.',
      start(S) {
        const d = S.bus; rain(S, d, 0.6); gas(S, 0.004); babble(S, d, 0.015, 2);
        every(S, 8, 18, (t) => FOLEY.carriage(d, t, 0.035), 2);
        every(S, 6, 12, (t) => FOLEY.walk(d, t, Math.floor(rnd(6, 12)), 0.025, 1, 0.5), 4);
        [[120, -0.6], [205, 0.7]].forEach(([f0, p]) => talker(S, d, { f0, v: 0.018, p, near: true }));
        every(S, 45, 70, (t) => FOLEY.churchBell(lowpass(d, 1500), t, 3, 0.025), 20);
        every(S, 25, 45, (t) => { FOLEY.creak(d, t, 0.02, 0.5, 120); [700, 1300].forEach((f) => burst(d, t + 0.3, { f, Q: 1.5, v: 0.02, a: 0.4, hold: 2.5, dec: 0.8, pan: 0.6 })); }, 14);   // the doors open on the house
      } },
    auditorium: { level: 5.8, name: 'Auditorium before the curtain', note: 'The house filling: seats let down, programmes, fans and lorgnettes, coughs, the chandelier’s prisms, gas jets; a wave of applause as the conductor walks in.',
      start(S) {
        const d = S.bus; babble(S, d, 0.035, 5); gas(S, 0.004);
        [[130, -0.7], [200, 0.6], [170, 0.1]].forEach(([f0, p]) => talker(S, d, { f0, v: 0.015, p, near: true }));
        every(S, 3, 7, (t) => FOLEY.seat(d, t), 1);
        every(S, 2, 5, (t) => FOLEY.rustle(d, t, 0.01), 0.5);
        every(S, 8, 16, (t) => FOLEY.fan(d, t, 0.015), 4);
        every(S, 6, 14, (t) => FOLEY.cough(d, t), 5);
        every(S, 5, 10, (t) => FOLEY.crystal(d, t), 3);
        every(S, 10, 20, (t) => FOLEY.lorgnette(d, t), 8);
        every(S, 40, 55, (t) => FOLEY.applause(d, t, 0.02, 6), 25);
      } },
    hush: { level: 2.2, name: 'The mad scene: hush', note: 'Only the wind in the vines, far and slow. The village has stopped.',
      start(S) { air(S, lowpass(S.bus, 1800), 0.7); bed(S, 160, 0.008); } },
    calm: { level: 2.1, name: 'Quiet studio', note: 'An empty rehearsal studio after class, on a worn tape: soft rain at the window, warm hiss, and only small soft sounds: steps on the boards, a rustle, a page turned, a ribbon, rosin under a shoe. No voices, no tones.',
      start(S) {
        const d = lowpass(S.bus, 4200);
        bed(S, 900, 0.006); rain(S, lowpass(d, 3000), 0.15);                       // tape hiss, rain at the window
        every(S, 9, 18, (t) => pick([FOLEY.page, FOLEY.page, FOLEY.smooth, FOLEY.riffle])(d, t, 0.02), 4);   // paper, turned and smoothed
        every(S, 14, 28, (t) => FOLEY.walk(d, t, Math.floor(rnd(4, 8)), 0.025, 0, 0.7), 8);              // slow steps across the floor
        every(S, 10, 20, (t) => FOLEY.rustle(d, t, 0.008), 6);
        every(S, 18, 32, (t) => FOLEY.ribbon(d, t, 0.015), 12);
        every(S, 22, 40, (t) => grains(d, t, rnd(0.3, 0.6), { f: 1500, Q: 1.2, v: 0.012, rate: 90, pan: rnd(-0.6, 0.6) }), 17);   // rosin under a shoe
        every(S, 25, 45, (t) => FOLEY.tulle(d, t, 0.007), 24);
        every(S, 30, 55, (t) => FOLEY.creak(d, t, 0.01, rnd(0.8, 1.6), rnd(80, 110)), 30);
      } },
    act1: { level: 3, name: 'Act I: the village', note: 'A morning in the Rhineland hills: blackbirds and sparrows, a brook, cowbells on the slope, the harvesters’ voices far off, a cart, the wind in the vines.',
      start(S) {
        const d = S.bus; air(S, d, 0.8);
        const brook = bed(S, 1500, 0.006, 'bandpass'); const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 9; lg.gain.value = 0.004; l.connect(lg).connect(brook.gain); l.start(); S.srcs.push(l); S.nodes.push(lg);
        every(S, 1, 2.2, (t) => { if (Math.random() < 0.6) tone(pan(d, rnd(0.3, 0.9)), rnd(400, 1200), t, { a: 0.002, dec: 0.03, v: 0.004, glide: [rnd(250, 500), 0.02] }); }, 0.2);   // the brook's bubbles
        every(S, 4, 9, (t) => FOLEY.chirp(d, t), 0.5);
        every(S, 8, 16, (t) => FOLEY.blackbird(d, t), 2);
        every(S, 9, 16, (t) => FOLEY.cowbell(lowpass(d, 2500), t), 3);
        [[130, -0.9], [220, 0.8]].forEach(([f0, p]) => talker(S, lowpass(d, 900), { f0, v: 0.01, p }));
        every(S, 30, 50, (t) => FOLEY.creak(d, t, 0.02, 2, 120), 15);
      } },
    act2: { level: 2.4, name: 'Act II: the forest at midnight', note: 'Crickets and frogs at the lake, an owl, wind in the reeds; the village bell strikes twelve far away; glints in the dark where the Wilis gather.',
      start(S) {
        const d = S.bus; air(S, d, 1.2);
        const cr = [-0.8, -0.3, 0.4, 0.9].map((p) => ({ p, ph: Math.random() }));
        every(S, 0.35, 0.5, (t) => cr.forEach((c) => { if (Math.random() < 0.7) FOLEY.cricket(d, t + c.ph * 0.3, 0.005, c.p); }), 0.2);
        every(S, 2, 6, (t) => FOLEY.frog(d, t), 1);
        every(S, 14, 28, (t) => FOLEY.owl(d, t), 5);
        every(S, 50, 80, (t) => FOLEY.churchBell(lowpass(d, 900), t, 12, 0.015, 175), 10);
        every(S, 6, 14, (t) => VOICE.celesta(pan(d, rnd(-0.9, 0.9)), f435(pick([87, 91, 94, 99])), t, 1, 0.01), 3);   // glints: E-flat major, the Wilis' key
        every(S, 40, 70, (t) => { let x = 0; Sound.MOTIFS.wilis.notes.forEach(([sm, b]) => { if (sm !== null) VOICE.breath(lowpass(d, 1200), f435(BASE.wilis + sm), t + x, b * 1.2, 0.012); x += b * 1.2; }); }, 30);
      } },
  });
  function every(S, min, max, fn, first) {
    const go = () => { if (S.dead) return; fn(ctx.currentTime + 0.05); S.timers.push(setTimeout(go, rnd(min, max) * 1000)); };
    S.timers.push(setTimeout(go, (first != null ? first : rnd(min, max) * 0.4) * 1000));
  }
  function at(S, sec, fn) { S.timers.push(setTimeout(() => { if (!S.dead) fn(ctx.currentTime + 0.05); }, sec * 1000)); }
  function bed(S, f, v, type = 'lowpass') {
    const s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; flt.type = type; flt.frequency.value = f; g.gain.value = v;
    s.connect(flt).connect(g).connect(S.bus); s.start(); S.srcs.push(s); S.nodes.push(flt, g); return g;
  }
  function gas(S, v) {                         // gas jets: a fine hiss, flickering
    const g = bed(S, 3500, v, 'highpass'), l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = rnd(5, 8); lg.gain.value = v * 0.3; l.connect(lg).connect(g.gain); l.start(); S.srcs.push(l); S.nodes.push(lg);
  }
  function atmos(id, o = {}) {
    init(); if (!o.keep) stopAll();
    const A = ATMOS[id], out = ctx.createGain(), bus = ctx.createGain(), rv = verb(id === 'archive' ? 1.2 : id === 'pit' ? 3 : 2), wet = ctx.createGain();
    out.gain.value = 0; out.gain.setTargetAtTime(A.level, ctx.currentTime, A.fade || 0.6); out.connect(master);
    bus.connect(out); bus.connect(rv).connect(wet).connect(out); wet.gain.value = id === 'archive' || id === 'backstage' ? 0.12 : 0.3;
    const S = { bus, srcs: [], nodes: [bus, rv, wet], timers: [], dead: false,
      mute(t) { bus.gain.setTargetAtTime(0.12, t, 0.4); }, unmute() { bus.gain.setTargetAtTime(1, ctx.currentTime, 1.2); } };
    A.start(S);
    const P = { stop(fade = 0.8) {
      if (S.dead) return; S.dead = true; S.timers.forEach(clearTimeout); live.delete(P);
      out.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
      setTimeout(() => { S.srcs.forEach((s) => { try { s.stop(); } catch (e) { /* stopped */ } }); [...S.nodes, out].forEach((n) => { try { n.disconnect(); } catch (e) { /* gone */ } }); }, fade * 1000 + 400);
    } };
    live.add(P);
    return P;
  }
  function stopAll() { [...live].forEach((p) => p.stop()); }
  function level() {                         // RMS of the output in dBFS, for balancing the variants
    if (!an) return -Infinity; const d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d);
    let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i]; return 10 * Math.log10(s / d.length + 1e-12);
  }
  // The whole output level, eased (the ambient pages keep it low).
  function volume(v, t = 0.8) { init(); master.gain.setTargetAtTime(v, ctx.currentTime, t / 3); }
  // The visitor's volume (the line in the top bar, 0..1): kept until the sound starts, so it never opens audio by itself.
  function setUser(v) { userLevel = Math.min(1, Math.max(0, +v || 0)); if (user) user.gain.setTargetAtTime(userLevel, ctx.currentTime, 0.05); }
  function applyVinylLive() {
    if (!ctx) return;
    const t = ctx.currentTime, tc = 0.06, cfg = COND[cond];
    liveChains.forEach((C) => {
      const v = C.vCtl;
      if (!v) return;
      if (v.lp) v.lp.frequency.setTargetAtTime(cfg.lp, t, tc);
      if (v.driveWs) v.driveWs.curve = getDriveCurve(cfg.drive);
      if (v.crushDry) v.crushDry.gain.setTargetAtTime(1 - cfg.crush, t, tc);
      if (v.crushWet) v.crushWet.gain.setTargetAtTime(cfg.crush, t, tc);
      v.wowNodes.forEach(({ g, base }) => g.gain.setTargetAtTime(base * cfg.wowMul, t, tc));
      if (v.needleGain) v.needleGain.gain.setTargetAtTime(needleAmt * cfg.needleMul, t, tc);
    });
  }
  function setCondition(mode) {
    if (!COND[mode]) return cond;
    cond = mode;
    applyVinylLive();
    return cond;
  }
  function setNeedle(v) {
    needleAmt = Math.min(1, Math.max(0, +v || 0));
    applyVinylLive();
    return needleAmt;
  }
  function setClicks(v) {
    clicksAmt = Math.min(1, Math.max(0, +v || 0));
    return clicksAmt;
  }
  function getVinylState() { return { condition: cond, needle: needleAmt, clicks: clicksAmt }; }
  function setSpatial({ yaw = 0, pitch = 0, depth = 0 } = {}) {
    if (!ctx || !spPan) return;
    const t = ctx.currentTime, tc = 0.06;
    if (!spActive) {
      spActive = true;
      spDirect.gain.setTargetAtTime(0.28, t, 0.25);
      spWet.gain.setTargetAtTime(0.88, t, 0.25);
    }
    const r = Math.max(1.2, 3.2 - depth * 1.75);
    const az = -yaw * 2.1;
    spPan.positionX.setTargetAtTime(Math.sin(az) * r, t, tc);
    spPan.positionY.setTargetAtTime(Math.sin(pitch * 1.6) * r * 0.65, t, tc);
    spPan.positionZ.setTargetAtTime(-Math.cos(az) * r, t, tc);
  }
  function suspend(on) {
    if (!ctx) return;
    if (on) { if (audioHost().document.hidden) ctx.suspend().catch(() => {}); }
    else ctx.resume().catch(() => {});
  }
  return { ARR, VARI, ATMOS, arrange, atmos, stopAll, init, level, volume, setUser, setSpatial, suspend, setCondition, setNeedle, setClicks, getVinylState };
})();

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
