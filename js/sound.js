/* Wilis' Veil: ambient sound. Everything is synthesised live with the Web Audio API, no audio files.
 *
 * API
 *   Sound.init()            call only after a user gesture; does nothing unless localStorage 'wv-sound' === 'on'
 *   Sound.setScene(name)    'theatre' | 'act1' | 'act2', 4-6 s crossfade
 *   Sound.setProgress(p)    0..1 along the road; Act I fades into Act II around 0.45
 *   Sound.mute(bool)        fade out / in; the context is suspended while muted or while the tab is hidden
 *
 * Design: one master (quiet) -> soft limiter -> output. One generated-impulse-response reverb shared by all layers.
 * Layers (theatre / act1 / act2) each have a fade gain. A layer only builds its persistent sources while it is audible
 * and tears them down after it has been silent for a while. Transient voices (bells, chirps, phrase notes) are capped.
 * Every envelope attacks over at least 80 ms, so nothing clicks or startles.
 *
 * Themes: transcribed Adam motifs (see MOTIFS and handoff-sound.md) surface rarely inside the phrase layer, on by
 * default; Sound.useMotifs(false) turns them off. All other phrases are original modal figures, not quotations.
 */
const Sound = (() => {
  'use strict';

  const MAX_TRANSIENT = 12;          // plus about 12 persistent sources: stays under ~24 voices
  const MASTER_LEVEL = 0.6;         // overall level, kept low (about -24 LUFS-ish, check with Sound.level())
  const MIN_ATTACK = 0.08;           // seconds; no envelope is faster than this
  const ACT2_AT = 0.45;              // progress where Act I hands over to Act II

  // ---- Motifs from Adam's score. [semitones above the motif's tonic or null for a rest, beats (quarter = 1)] ----
  // Only transcribed motifs (notes !== null) ever play. Each surfaces rarely (MOTIF_CHANCE per phrase), stretched 3-6x.
  const MOTIF_CHANCE = 0.3;
  const MOTIFS = {
    // Source: Adam, Giselle, ou les Wilis, piano reduction by Cornette, Meissonnier, Paris 1841 (plate J.M. 1311),
    // IMSLP #706471, PDF p. 19 (printed p. 9), No. 3 "Entrée de Giselle", section "Andante (Scène d'amour)",
    // bars 1-3 of the Andante (pickup + 2 bars), right hand. Key signature G major (1 sharp), common time.
    // Tonic = G5 as written; plays transposed to the layer root. Certainty: medium (F#5 in bar 3 is the least sure).
    love: { name: "Love theme (Scène d'amour, Act I)", act: 'act1', verified: true, certainty: 'medium',
      notes: [[4, 0.75], [5, 0.25],
              [2, 0.5], [null, 0.5], [-6, 0.75], [-3, 0.25], [-5, 0.5], [null, 0.5], [2, 0.75], [4, 0.25],
              [0, 0.5], [null, 0.5], [-6, 0.75], [-3, 0.25], [-5, 0.5], [null, 0.5], [-1, 0.75], [0, 0.25]] },
    // Source: same edition, PDF p. 18 (printed p. 8), No. 3 "Entrée de Giselle", "All.o moto di danza (Entrée de Giselle)",
    // bars 1-4 of the Allegro, right hand, top voice. Key signature G major (1 sharp), 6/8 (dotted quarter = 1.5 beats).
    // Tonic = G5 as written. Bar 1 D5 tied (5 eighths) + D5; bars 2-3 D5 rest B5 twice; bar 4 B5 G#5 A5 B5(quarter) A5.
    // Certainty: medium-high (G#5 in bar 4 carries a written sharp; bar 5 onward not read).
    giselle: { name: "Giselle's entrance (Act I)", act: 'act1', verified: true, certainty: 'medium',
      notes: [[-5, 2.5], [-5, 0.5],
              [-5, 0.5], [null, 0.5], [4, 0.5], [-5, 0.5], [null, 0.5], [4, 0.5],
              [-5, 0.5], [null, 0.5], [4, 0.5], [-5, 0.5], [null, 0.5], [4, 0.5],
              [4, 0.5], [1, 0.5], [2, 0.5], [4, 1], [2, 0.5]] },
    // Source: same edition, PDF p. 72 (printed p. 62), No. 10 "Apparition et scène de Myrtha", Andante, 3/4,
    // melody 8va (upper voice), system 2 bar 5 to system 3 bar 2 (bars 5-8). Key signature E-flat major (3 flats).
    // Tonic = Eb5 as written (sounds an octave higher). Bar 5 Eb5(half) G5 | G5(tied) F5 Eb5 | Eb5(tied) D5 C5 | C5(half) Bb4.
    // Ties merged. Bb4 is tied on into bar 9 (not read). Certainty: medium (ties at bars 5-6 and 6-7, across the system break).
    wilis: { name: "Myrtha / the Wilis (Act II)", act: 'act2', verified: true, certainty: 'medium',
      notes: [[0, 2], [4, 2], [2, 1], [0, 2], [-1, 1], [-3, 1], [-3, 2], [-5, 1]] },
  };
  // Original ambient figures used by default (D major pentatonic for Act I, D minor-ish for Act II).
  const FIGURES = {
    act1: [[[0, 1], [4, 1], [7, 1], [4, 1], [9, 2]], [[7, 1], [9, 1], [4, 2], [2, 1], [0, 2]], [[4, 1], [2, 1], [0, 1], [7, 3]]],
    act2: [[[12, 1], [10, 1], [7, 2], [3, 3]], [[7, 1], [8, 1], [3, 1], [0, 3]], [[15, 2], [12, 1], [10, 1], [7, 3]]],
  };

  let ctx = null, master, limiter, analyser, dry, wetIn, wet, reverb, noiseBuf;
  let scene = 'theatre', progress = 0, muted = false, hidden = false, useMotifs = true, active = 0, motifLog = [], ready = false;
  const layers = {};

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---- Generated resources ----
  function makeNoise(seconds, kind) {
    const len = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
      else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // brown
    }
    // short crossfade at the loop point so the seam does not tick
    const f = Math.floor(ctx.sampleRate * 0.05);
    for (let i = 0; i < f; i++) { const k = i / f; d[len - f + i] = d[len - f + i] * (1 - k) + d[i] * k; }
    return b;
  }

  // Large dim hall: stereo noise with an exponential decay that darkens over time (one-pole low-pass, cutoff falls).
  function makeImpulse(seconds, decay) {
    const sr = ctx.sampleRate, len = Math.floor(sr * seconds), ir = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len, k = 0.55 * Math.pow(1 - t, 1.6) + 0.04;       // coefficient shrinks as the tail ages
        lp += k * ((Math.random() * 2 - 1) - lp);
        const pre = i < sr * 0.03 ? i / (sr * 0.03) : 1;                   // 30 ms ramp-in: no hard onset
        d[i] = lp * Math.pow(1 - t, decay) * pre * 2.2;
      }
    }
    return ir;
  }

  // ---- Envelope helper: attack >= MIN_ATTACK, long exponential-ish release ----
  function env(g, t, attack, peak, hold, release) {
    attack = Math.max(MIN_ATTACK, attack);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + attack + hold);
    g.gain.setTargetAtTime(0, t + attack + hold, release / 4);
    return t + attack + hold + release;
  }
  function claim(nodes, endTime) {
    active++;
    setTimeout(() => { active--; nodes.forEach((n) => { try { n.disconnect(); } catch (e) { /* gone */ } }); },
      Math.max(0, (endTime - ctx.currentTime) * 1000) + 150);
  }
  const room = () => active < MAX_TRANSIENT && ctx && ctx.state === 'running';

  // ---- Transient voices (each plays into a layer bus) ----
  // Soft pad: detuned sine + triangle through a low-pass, slow swell.
  function padVoice(bus, freq, t, dur, vel) {
    if (!room()) return;
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(), a = ctx.createOscillator(), b = ctx.createOscillator();
    a.type = 'sine'; b.type = 'triangle'; a.frequency.value = freq; b.frequency.value = freq; a.detune.value = 5; b.detune.value = -6;
    lp.type = 'lowpass'; lp.frequency.value = Math.min(4000, freq * 4); lp.Q.value = 0.3;
    a.connect(lp); b.connect(lp); lp.connect(g); g.connect(bus);
    const end = env(g, t, Math.min(1.4, dur * 0.4), vel, dur * 0.4, Math.max(1.5, dur * 0.8));
    a.start(t); b.start(t); a.stop(end); b.stop(end); claim([a, b, lp, g], end);
  }
  // Glass-like FM bell: sine carrier, inharmonic modulator whose index decays.
  function bellVoice(bus, freq, t, vel, ring) {
    if (!room()) return;
    const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    car.frequency.value = freq; mod.frequency.value = freq * 3.5;
    mg.gain.setValueAtTime(freq * 1.4, t); mg.gain.setTargetAtTime(freq * 0.05, t + 0.1, ring / 6);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(bus);
    const end = env(g, t, 0.09, vel, 0.05, ring);
    car.start(t); mod.start(t); car.stop(end); mod.stop(end); claim([car, mod, mg, g], end);
  }
  // Breathy flute: band-passed noise plus a quiet sine, slow attack, light vibrato that arrives late.
  function fluteVoice(bus, freq, t, dur, vel) {
    if (!room()) return;
    const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), o = ctx.createOscillator(), vib = ctx.createOscillator(), vg = ctx.createGain();
    const g = ctx.createGain(), ng = ctx.createGain();
    n.buffer = noiseBuf.pink; n.loop = true; n.loopStart = rnd(0, 2);
    bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 25;
    ng.gain.value = 5; o.type = 'sine'; o.frequency.value = freq;
    vib.frequency.value = 4.6; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(freq * 0.006, t + dur * 0.7);
    vib.connect(vg); vg.connect(o.frequency);
    n.connect(bp); bp.connect(ng); ng.connect(g); o.connect(g); g.connect(bus);
    const end = env(g, t, Math.min(1.2, dur * 0.35), vel, dur * 0.4, Math.max(1.2, dur * 0.6));
    n.start(t); o.start(t); vib.start(t); n.stop(end); o.stop(end); vib.stop(end); claim([n, bp, o, vib, vg, g, ng], end);
  }
  // Bird: a tiny chirp, soft 80 ms onset, quick glide.
  function chirp(bus, t, f0, f1, vel) {
    if (!room()) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 0.28);
    o.connect(g); g.connect(bus);
    const end = env(g, t, 0.08, vel, 0.04, 0.22);
    o.start(t); o.stop(end); claim([o, g], end);
  }
  // Ghost sigh: sine glissando with a long swell, a breath in noise on top.
  function ghostSigh(bus, t, f0) {
    if (!room()) return;
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o2.type = 'sine'; o2.detune.value = 9;
    const f1 = f0 * rnd(0.72, 0.9), len = rnd(6, 9);
    [o, o2].forEach((x) => { x.frequency.setValueAtTime(f0, t); x.frequency.exponentialRampToValueAtTime(f1, t + len); x.connect(g); });
    g.connect(bus);
    const end = env(g, t, 2.2, 0.05, len * 0.3, len * 0.6);
    o.start(t); o2.start(t); o.stop(end); o2.stop(end); claim([o, o2, g], end);
  }

  // ---- Layers ----
  // A layer owns a fade gain `out`, persistent sources (`srcs`), and event timers.
  function makeLayer(name, wetAmount, build) {
    const L = { name, weight: 0, on: false, timers: [], srcs: [], nodes: [], offTimer: 0 };
    L.out = ctx.createGain(); L.out.gain.value = 0;
    const toDry = ctx.createGain(), toWet = ctx.createGain();
    toDry.gain.value = 1 - wetAmount * 0.5; toWet.gain.value = wetAmount;
    L.out.connect(toDry); toDry.connect(dry); L.out.connect(toWet); toWet.connect(wetIn);
    L.bus = ctx.createGain(); L.bus.connect(L.out);
    L.start = () => { if (L.on) return; L.on = true; build(L); };
    L.stop = () => {
      L.on = false; L.timers.forEach(clearTimeout); L.timers = [];
      L.srcs.forEach((s) => { try { s.stop(); } catch (e) { /* not started */ } });
      L.nodes.forEach((n) => { try { n.disconnect(); } catch (e) { /* gone */ } });
      L.srcs = []; L.nodes = [];
    };
    L.every = (fn, min, max) => {                   // self-rescheduling random event, only while the layer is on
      const tick = () => { if (!L.on) return; if (!hidden && !muted) fn(); L.timers.push(setTimeout(tick, rnd(min, max) * 1000)); };
      L.timers.push(setTimeout(tick, rnd(min, max) * 0.4 * 1000));
    };
    L.osc = (type, f, dest) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(dest); o.start(); L.srcs.push(o); L.nodes.push(o); return o; };
    L.noise = (kind) => { const s = ctx.createBufferSource(); s.buffer = noiseBuf[kind]; s.loop = true; s.loopStart = rnd(0, 2); s.start(); L.srcs.push(s); L.nodes.push(s); return s; };
    // slow wobble of any AudioParam: lfo -> depth -> param
    L.lfo = (param, rate, depth) => { const o = ctx.createOscillator(), d = ctx.createGain(); o.frequency.value = rate; d.gain.value = depth; o.connect(d); d.connect(param); o.start(); L.srcs.push(o); L.nodes.push(o, d); };
    L.phrase = (set, bell) => {                       // surface one phrase, stretched 3-6x, out of the drone
      const root = L.root, stretch = rnd(3, 6), beat = 0.5 * stretch;
      const pool = Object.entries(MOTIFS).filter(([, m]) => m.notes && m.act === name);
      let src = pick(set);
      if (useMotifs && pool.length && Math.random() < MOTIF_CHANCE) {
        const [key, m] = pick(pool); src = m.notes;
        motifLog.push({ motif: key, at: +ctx.currentTime.toFixed(1), stretch: +stretch.toFixed(2) }); if (motifLog.length > 8) motifLog.shift();
      }
      let t = ctx.currentTime + 0.5;
      src.forEach(([semi, beats]) => {
        const dur = beats * beat;
        if (semi === null) { t += dur; return; }      // rest
        const f = mtof(root + semi);
        if (bell && Math.random() < 0.55) bellVoice(L.bus, f, t, 0.05, dur + 3);
        else if (Math.random() < 0.5) fluteVoice(L.bus, f, t, dur, 0.05);
        else padVoice(L.bus, f, t, dur, 0.045);
        t += dur;
      });
    };
    layers[name] = L; return L;
  }

  function buildLayers() {
    // Theatre: a large dim hall. Room tone, and a faint orchestra-tuning shimmer around A = 430-435 Hz (period nod).
    makeLayer('theatre', 0.85, (L) => {
      const n = L.noise('brown'), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 260; hp.type = 'highpass'; hp.frequency.value = 35; g.gain.value = 0.16;
      n.connect(lp); lp.connect(hp); hp.connect(g); g.connect(L.bus); L.nodes.push(lp, hp, g);
      const air = L.noise('pink'), bp = ctx.createBiquadFilter(), ag = ctx.createGain();
      bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.4; ag.gain.value = 0.006;
      air.connect(bp); bp.connect(ag); ag.connect(L.bus); L.nodes.push(bp, ag);
      [430, 431.8, 433.4, 435, 215.5].forEach((f) => {
        const sg = ctx.createGain(); sg.gain.value = 0.012; sg.connect(L.bus); L.nodes.push(sg);
        const o = L.osc('sine', f, sg); L.lfo(sg.gain, rnd(0.03, 0.08), 0.008);
        L.every(() => { const base = f > 300 ? rnd(430, 435) : rnd(215, 217.5); o.frequency.setTargetAtTime(base, ctx.currentTime, 4); }, 7, 13);
      });
    });

    // Act I: warm, major, airy. Slow D-major drone, distant harvest bells, birds from tiny chirps.
    makeLayer('act1', 0.55, (L) => {
      L.root = 62;                                                   // D4
      [[38, 0.05], [45, 0.04], [50, 0.04], [54, 0.03]].forEach(([m, lv]) => {   // D2 A2 D3 F#3
        const g = ctx.createGain(), lp = ctx.createBiquadFilter(), f = mtof(m);
        g.gain.value = lv; lp.type = 'lowpass'; lp.frequency.value = 650; lp.connect(g); g.connect(L.bus); L.nodes.push(g, lp);
        const a = L.osc('sine', f, lp), b = L.osc('triangle', f, lp); a.detune.value = 4; b.detune.value = -5;
        L.lfo(g.gain, rnd(0.04, 0.09), lv * 0.5);
      });
      const bellBus = ctx.createGain(); bellBus.gain.value = 1; bellBus.connect(L.out); L.nodes.push(bellBus);
      L.every(() => { const m = 62 + pick([0, 2, 4, 7, 9, 12, 14]); bellVoice(bellBus, mtof(m + 12), ctx.currentTime + 0.1, 0.022, 6); }, 9, 20);   // distant harvest bells
      const birdHP = ctx.createBiquadFilter(); birdHP.type = 'highpass'; birdHP.frequency.value = 1500; birdHP.connect(L.out); L.nodes.push(birdHP);
      L.every(() => {                                                // a small flock of chirps
        const k = 2 + ((Math.random() * 3) | 0), base = rnd(2400, 3800);
        for (let i = 0; i < k; i++) { const f0 = base * rnd(0.9, 1.15); chirp(birdHP, ctx.currentTime + 0.1 + i * rnd(0.18, 0.32), f0, f0 * rnd(1.15, 1.5), 0.01); }
      }, 6, 16);
      L.every(() => L.phrase(FIGURES.act1, true), 38, 75);
    });

    // Act II: forest. Wind with slow gusts, ghost voices, very low drone, the Wilis' phrase in high fragile tones.
    makeLayer('act2', 0.7, (L) => {
      L.root = 74;                                                   // D5, high and fragile
      // wind: two noise bands with slow gusts
      const w1 = L.noise('pink'), b1 = ctx.createBiquadFilter(), g1 = ctx.createGain();
      b1.type = 'bandpass'; b1.frequency.value = 420; b1.Q.value = 0.7; g1.gain.value = 0.1;
      w1.connect(b1); b1.connect(g1); g1.connect(L.bus); L.nodes.push(b1, g1);
      L.lfo(g1.gain, 0.067, 0.07); L.lfo(b1.frequency, 0.045, 180);
      const w2 = L.noise('pink'), b2 = ctx.createBiquadFilter(), g2 = ctx.createGain();
      b2.type = 'bandpass'; b2.frequency.value = 1350; b2.Q.value = 5; g2.gain.value = 0.016;
      w2.connect(b2); b2.connect(g2); g2.connect(L.bus); L.nodes.push(b2, g2);
      L.lfo(g2.gain, 0.031, 0.014); L.lfo(b2.frequency, 0.052, 260);
      // very low drone, D1 and A1
      [[26, 0.07], [33, 0.04]].forEach(([m, lv]) => {
        const g = ctx.createGain(); g.gain.value = lv; g.connect(L.bus); L.nodes.push(g);
        const a = L.osc('sine', mtof(m), g), b = L.osc('triangle', mtof(m), g); a.detune.value = 3; b.detune.value = -4;
        L.lfo(g.gain, 0.05, lv * 0.35);
      });
      // ghost voices: noise through three vowel formants that slowly morph
      const gn = L.noise('pink'), vg = ctx.createGain(); vg.gain.value = 0; vg.connect(L.bus); L.nodes.push(vg);
      const VOW = { ooh: [300, 870, 2240], ah: [700, 1100, 2450], oh: [450, 800, 2830] };
      const forms = [0, 1, 2].map((i) => { const f = ctx.createBiquadFilter(), fg = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 14; f.frequency.value = VOW.ooh[i]; fg.gain.value = [1, 0.5, 0.2][i] * 2.4; gn.connect(f); f.connect(fg); fg.connect(vg); L.nodes.push(f, fg); return f; });
      L.every(() => {
        const v = VOW[pick(Object.keys(VOW))], t = ctx.currentTime;
        forms.forEach((f, i) => f.frequency.setTargetAtTime(v[i] * rnd(0.95, 1.1), t, 2.5));
        vg.gain.setTargetAtTime(rnd(0.05, 0.11), t, 2.4);              // swell in
        vg.gain.setTargetAtTime(0.0, t + rnd(5, 8), 3.2);              // fade back to breath
      }, 11, 22);
      L.every(() => ghostSigh(L.bus, ctx.currentTime + 0.2, mtof(pick([62, 65, 69, 74, 77]))), 14, 28);
      L.every(() => L.phrase(FIGURES.act2, false), 32, 62);
    });
  }

  // ---- Mix: scene + progress -> layer weights, with long crossfades ----
  function weights() {
    if (scene === 'theatre') return { theatre: 1, act1: 0, act2: 0 };
    const s = scene === 'act2' ? Math.max(smooth(ACT2_AT - 0.06, ACT2_AT + 0.06, progress), 0.999) : smooth(ACT2_AT - 0.06, ACT2_AT + 0.06, progress);
    return { theatre: 0.12 * (1 - s), act1: 1 - s, act2: s };
  }
  function applyMix(tc) {
    if (!ready) return;
    const w = weights(), t = ctx.currentTime;
    for (const k in layers) {
      const L = layers[k]; L.weight = w[k];
      if (w[k] > 0.002) { clearTimeout(L.offTimer); L.offTimer = 0; L.start(); }
      else if (L.on && !L.offTimer) L.offTimer = setTimeout(() => { L.offTimer = 0; if (layers[k].weight <= 0.002) L.stop(); }, 12000);
      L.out.gain.setTargetAtTime(w[k], t, tc);
    }
  }

  // ---- Public ----
  function init() {
    if (ctx) { resumeIfAllowed(); return true; }
    let want = null;
    try { want = localStorage.getItem('wv-sound'); } catch (e) { /* storage unavailable */ }
    if (want !== 'on') return false;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC({ latencyHint: 'playback' });
      noiseBuf = { pink: makeNoise(7, 'pink'), brown: makeNoise(7, 'brown') };
      master = ctx.createGain(); master.gain.value = 0;
      limiter = ctx.createDynamicsCompressor(); limiter.threshold.value = -20; limiter.knee.value = 24; limiter.ratio.value = 4; limiter.attack.value = 0.05; limiter.release.value = 0.6;
      analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
      dry = ctx.createGain(); wetIn = ctx.createGain(); wet = ctx.createGain(); wet.gain.value = 0.9;
      reverb = ctx.createConvolver(); reverb.buffer = makeImpulse(6.5, 2.4);
      dry.connect(master); wetIn.connect(reverb); reverb.connect(wet); wet.connect(master);
      master.connect(limiter); limiter.connect(analyser); limiter.connect(ctx.destination);
      buildLayers(); ready = true;
      applyMix(1.5);
      master.gain.setTargetAtTime(muted ? 0 : MASTER_LEVEL, ctx.currentTime, 1.6);
      document.addEventListener('visibilitychange', onVisibility);
      if (document.hidden) onVisibility();
      return true;
    } catch (e) { console.warn('Sound unavailable', e); ctx = null; ready = false; return false; }
  }
  function resumeIfAllowed() {
    if (!ctx || muted || hidden) return;
    ctx.resume().then(() => master.gain.setTargetAtTime(MASTER_LEVEL, ctx.currentTime, 0.8)).catch(() => {});
  }
  function suspendSoon() {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    setTimeout(() => { if ((muted || hidden) && ctx.state === 'running') ctx.suspend(); }, 900);
  }
  function onVisibility() {
    hidden = document.hidden;
    if (!ctx) return;
    if (hidden) suspendSoon(); else resumeIfAllowed();
  }
  function setScene(name) {
    if (!{ theatre: 1, act1: 1, act2: 1 }[name]) return;
    scene = name; applyMix(1.6);                                   // time constant 1.6 s: settles in about 5 s
  }
  function setProgress(p) {
    const q = Math.min(1, Math.max(0, +p || 0));
    if (Math.abs(q - progress) < 0.004) return;
    progress = q; applyMix(1.6);
  }
  function mute(on) {
    muted = !!on;
    if (!ctx) return;
    if (muted) suspendSoon(); else resumeIfAllowed();
  }

  return {
    init, setScene, setProgress, mute,
    useMotifs: (b) => { useMotifs = !!b; },
    MOTIFS,
    level() {                                   // RMS of the output in dBFS, for checking the master level
      if (!analyser) return -Infinity;
      const d = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(d);
      let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i];
      return 10 * Math.log10(s / d.length + 1e-12);
    },
    debug: () => ({ state: ctx && ctx.state, scene, motifs: { on: useMotifs, chance: MOTIF_CHANCE, playable: Object.keys(MOTIFS).filter((k) => MOTIFS[k].notes), recent: motifLog.slice() }, progress, muted, transient: active, layers: Object.fromEntries(Object.entries(layers).map(([k, L]) => [k, { on: L.on, sources: L.srcs.length, weight: +L.weight.toFixed(3) }])) }),
  };
})();

/*! Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837 (La Comédie de la mort, 1838). Public domain. */
