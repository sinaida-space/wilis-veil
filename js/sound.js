/* Wili's Veil: ambient sound. Everything is synthesised live with the Web Audio API, no audio files.
 *
 * API
 *   Sound.init()            call only after a user gesture; does nothing unless localStorage 'wv-sound' === 'on'
 *   Sound.setScene(name)    'plan' | 'theatre' | 'street' | 'act1' | 'act2', 4-6 s crossfade ('plan' = orchestra tuning up)
 *   Sound.swell()           ~3 s orchestral swell (curtain to dust); returns seconds, 0 if silent
 *   Sound.playMotif(name)   'giselle' | 'love' | 'wilis': a phrase of Adam's theme with its harmony, small orchestra; Promise of seconds
 *   Sound.stopMotif()       fade out a motif in progress
 *   Sound.setProgress(p)    0..1 along the road; Act I fades into Act II around 0.45
 *   Sound.setSceneCue(i)    plot scene 0..10 on the scene bar (0-6 Act I, 7-10 Act II), -1 = none: a slow ambient variation
 *                           on Adam's motifs for that place, 0.6 s settle then a 5 s equal-power crossfade; heard only in act1/act2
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

  const MAX_TRANSIENT = 20;          // plus about 12 persistent sources: stays under ~24 voices
  const MASTER_LEVEL = 0.6;
  let vol = 1;                       // the visitor's volume, 0..1, on top of the master level (Sound.volume)         // overall level, kept low (about -24 LUFS-ish, check with Sound.level())
  const BED_LEVEL = 1;               // the theme bed, against the pit's full theme
  const MIN_ATTACK = 0.08;           // seconds; no envelope is faster than this
  const ACT2_AT = 0.45;
  const DRONE_LEVEL = 0.35;          // comment 66f: less hum, the place itself (birds, leaves, water, night insects) carries the scene              // progress where Act I hands over to Act II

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
    // Source: same edition, PDF p. 25 (printed p. 15), "Valse", All.o con moto, 3/4, key signature D major (2 sharps),
    // right hand, bars 2-5 (bar 1 is a rest). Tonic = D5 as written. Bar 2 rest, G#5-A5 twice; bar 3 D6 F#5 G5 (trill);
    // bar 4 A5, G#5-A5 twice; bar 5 D6 F#5. Certainty: medium (the 16th-plus-8th rhythm of the pairs is read, not sure).
    valse: { name: 'Valse (Act I)', act: 'act1', verified: true, certainty: 'medium',
      notes: [[6, 0.25], [7, 0.5], [null, 0.25], [6, 0.25], [7, 0.5], [null, 0.25],
              [12, 0.5], [null, 0.5], [4, 0.5], [null, 0.5], [5, 1],
              [7, 0.5], [null, 0.5], [6, 0.25], [7, 0.5], [null, 0.25], [6, 0.25], [7, 0.5], [null, 0.25],
              [12, 0.5], [null, 0.5], [4, 1]] },
    // Source: same edition, PDF p. 32 (printed p. 22), No. 5 "La Chasse", Allegro "(Bruit de chasse)", 6/8, D major,
    // left hand, horn call in thirds, top voice, bars 1-3. Tonic = D4 as written. Bar 1 E4 (dotted quarter) F#4, rest, D4;
    // bar 2 the same; bar 3 E4, rest, F#4, A4 (quarter), F#4. Certainty: low-medium (ledger lines read at scan resolution).
    chasse: { name: 'The hunt (La Chasse, Act I)', act: 'act1', verified: true, certainty: 'low',
      notes: [[2, 1.5], [4, 0.5], [null, 0.5], [0, 0.5],
              [2, 1.5], [4, 0.5], [null, 0.5], [0, 0.5],
              [2, 0.5], [null, 0.5], [4, 0.5], [7, 1], [4, 0.5]] },
    // Source: same edition, PDF p. 104 (printed p. 94), No. 15 "Grand pas de deux", Andante, common time, C major,
    // right hand, bars 1-2. Tonic = C5 as written. Bar 1 C4 (tied into a 16th) E4 G4 B4, C5 (tied into a 16th) B4 C5 E5;
    // bar 2 G5 (dotted half), A-flat5. Certainty: low (B4 against C5 and the flat in bar 2 are the least sure).
    pdd: { name: 'Grand pas de deux, Andante (Act II)', act: 'act2', verified: true, certainty: 'low',
      notes: [[-12, 1.25], [-8, 0.25], [-5, 0.25], [-1, 0.25], [0, 1.25], [-1, 0.25], [0, 0.25], [4, 0.25], [7, 3], [8, 1]] },
  };
  // Original ambient figures used by default (D major pentatonic for Act I, D minor-ish for Act II).
  const FIGURES = {
    act1: [[[0, 1], [4, 1], [7, 1], [4, 1], [9, 2]], [[7, 1], [9, 1], [4, 2], [2, 1], [0, 2]], [[4, 1], [2, 1], [0, 1], [7, 3]]],
    act2: [[[12, 1], [10, 1], [7, 2], [3, 3]], [[7, 1], [8, 1], [3, 1], [0, 3]], [[15, 2], [12, 1], [10, 1], [7, 3]]],
  };

  let ctx = null, master, limiter, analyser, dry, wetIn, wet, reverb, noiseBuf;
  let scene = 'theatre', progress = 0, muted = false, hidden = false, useMotifs = true, active = 0, reserve = 0, motifLog = [], ready = false;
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
  const room = () => active < MAX_TRANSIENT + reserve && ctx && ctx.state === 'running';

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
  // Cuckoo or owl: a round sine note with a soft onset and a slight fall (len in seconds).
  function coo(bus, t, f, vel, len = 0.28) {
    if (!room()) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f * 0.97, t + len);
    lp.type = 'lowpass'; lp.frequency.value = f * 3; o.connect(lp); lp.connect(g); g.connect(bus);
    const end = env(g, t, 0.06, vel, len * 0.6, len * 0.6);
    o.start(t); o.stop(end); claim([o, g, lp], end);
  }
  // Cricket: a high tone chopped into a quick burst of pulses.
  function cricket(bus, t, f, vel) {
    if (!room()) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), m = ctx.createGain(), am = ctx.createOscillator(), ad = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f; am.type = 'square'; am.frequency.value = rnd(28, 40); ad.gain.value = 0.5; m.gain.value = 0.5;
    am.connect(ad); ad.connect(m.gain); o.connect(m); m.connect(g); g.connect(bus);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.01); g.gain.setTargetAtTime(0, t + 0.07, 0.02);
    const end = t + 0.2; o.start(t); am.start(t); o.stop(end); am.stop(end); claim([o, g, m, am, ad], end);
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

  // ---- Orchestra voices (period pitch: A4 = 435 Hz, French diapason normal 1859; Paris 1841 varied) ----
  const A4 = 435, p435 = (m) => A4 * Math.pow(2, (m - 69) / 12);
  const TONE = {
    oboe:  { type: 'sawtooth', lp: 7,   peak: 1300, pkg: 9, att: 0.18, vib: 0.004, vr: 5.2, rel: 0.5,  det: 4 },
    clar:  { type: 'square',   lp: 5,   peak: 900,  pkg: 3, att: 0.1,  vib: 0.003, vr: 4.8, rel: 0.25, det: 3 },
    flute: { type: 'triangle', lp: 6,   peak: 2000, pkg: 2, att: 0.09, vib: 0.004, vr: 5,   rel: 0.22, det: 2 },
    horn:  { type: 'sawtooth', lp: 2.6, peak: 500,  pkg: 4, att: 0.5,  vib: 0.002, vr: 4.2, rel: 0.9,  det: 5 },
    bow:   { type: 'sawtooth', lp: 4.5, peak: 2400, pkg: 3, att: 0.35, vib: 0.004, vr: 5.4, rel: 0.7,  det: 7 },
  };
  // One pitched wind or string voice: two detuned oscillators -> peaking formant -> low-pass, late vibrato, optional slide from `from`.
  function toneVoice(bus, f, t, dur, vel, o) {
    if (!room()) return;
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(), pk = ctx.createBiquadFilter(), a = ctx.createOscillator(), b = ctx.createOscillator();
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    a.type = b.type = o.type; a.detune.value = o.det; b.detune.value = -o.det;
    lp.type = 'lowpass'; lp.frequency.value = Math.min(6000, f * o.lp); lp.Q.value = 0.4;
    pk.type = 'peaking'; pk.frequency.value = o.peak; pk.gain.value = o.pkg; pk.Q.value = 1.5;
    if (o.from) [a, b].forEach((x) => { x.frequency.setValueAtTime(o.from, t); x.frequency.exponentialRampToValueAtTime(f, t + (o.glide || 0.8)); });
    else { a.frequency.value = f; b.frequency.value = f; }
    vib.frequency.value = o.vr; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * o.vib, t + Math.max(0.3, dur * 0.6));
    vib.connect(vg); vg.connect(a.frequency); vg.connect(b.frequency);
    a.connect(pk); b.connect(pk); pk.connect(lp); lp.connect(g); g.connect(bus);
    const att = o.att, end = env(g, t, att, vel, Math.max(0, dur - att), o.rel);
    a.start(t); b.start(t); vib.start(t); a.stop(end); b.stop(end); vib.stop(end); claim([a, b, vib, vg, pk, lp, g], end);
  }
  // Soft timpani tap: sine with a short downward pitch settle.
  function timpVoice(bus, f, t, vel) {
    if (!room()) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f * 1.12, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.2);
    o.connect(g); g.connect(bus);
    const end = env(g, t, 0.08, vel, 0.02, 1.3);
    o.start(t); o.stop(end); claim([o, g], end);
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
      if (cueCur) return;                             // a scene cue carries the melody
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
    // Plan: an orchestra tuning up. Oboe gives A, strings slide onto it in open-fifth double stops, woodwinds noodle,
    // a horn note, soft timpani tuning; murmur and room tone underneath. Loose and overlapping, never a melody.
    makeLayer('plan', 0.9, (L) => {
      const rt = L.noise('brown'), rlp = ctx.createBiquadFilter(), rg = ctx.createGain();
      rlp.type = 'lowpass'; rlp.frequency.value = 280; rg.gain.value = 0.14; rt.connect(rlp); rlp.connect(rg); rg.connect(L.bus); L.nodes.push(rlp, rg);
      [[600, 0.9, 0.05, 0.17, 0.02], [1800, 1.5, 0.016, 0.23, 0.01], [380, 4, 0.04, 0.11, 0.015]].forEach(([fq, q, lv, rate, dep]) => {   // murmur
        const n = L.noise('pink'), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        bp.type = 'bandpass'; bp.frequency.value = fq; bp.Q.value = q; g.gain.value = lv;
        n.connect(bp); bp.connect(g); g.connect(L.bus); L.nodes.push(bp, g);
        L.lfo(g.gain, rate, dep); L.lfo(bp.frequency, rate * 1.7, fq * 0.25);
      });
      const tune = () => {
        const t = ctx.currentTime + 0.2, k = 1 + rnd(-0.0014, 0.0014), P = (m) => p435(m) * k;
        toneVoice(L.bus, P(69), t, 3.4, 0.045, TONE.oboe);                    // the A
        toneVoice(L.bus, P(57), t + 1.1, 2, 0.02, TONE.clar);                // clarinet answers an octave down
        let ts = t + 1.9;
        [[55, 62], [62, 69], [69, 76]].forEach((pair) => {                  // G-D, D-A, A-E open fifths, sliding up from flat
          if (Math.random() < 0.2) return;
          ts += rnd(0.5, 1.2);
          pair.forEach((m) => toneVoice(L.bus, P(m), ts + rnd(0, 0.15), rnd(2, 3), 0.02,
            Object.assign({}, TONE.bow, { from: P(m) * Math.pow(2, -rnd(0.3, 0.9) / 12), glide: rnd(0.6, 1) })));
        });
        toneVoice(L.bus, P(45), ts - 1, 3.2, 0.03, Object.assign({}, TONE.bow, { from: P(45) * 0.97, att: 0.5 }));   // cello A
      };
      const noodle = () => {
        const sc = [0, 2, 4, 5, 7, 9, 11], flute = Math.random() < 0.5, base = flute ? pick([69, 76]) : pick([57, 64]);
        let d = (Math.random() * 7) | 0, dir = Math.random() < 0.5 ? 1 : -1, t = ctx.currentTime + 0.1;
        const n = 3 + ((Math.random() * 3) | 0), step = rnd(0.16, 0.34);
        for (let i = 0; i < n; i++) {
          const m = base + 12 * Math.floor(d / 7) + sc[((d % 7) + 7) % 7];
          toneVoice(L.bus, p435(m), t, step * rnd(0.9, 1.3), 0.03, flute ? TONE.flute : TONE.clar);
          t += step; d += dir * (Math.random() < 0.8 ? 1 : 2); if (Math.random() < 0.15) dir = -dir;
        }
      };
      const run = () => {                                                // a violin runs up or down a scale, quick and unmeasured
        const sc = [0, 2, 4, 5, 7, 9, 11], up = Math.random() < 0.6, n = 7 + ((Math.random() * 6) | 0), base = pick([55, 62, 67]);
        let t = ctx.currentTime + 0.1; const step = rnd(0.06, 0.1);
        for (let i = 0; i < n; i++) {
          const d = up ? i : n - 1 - i, m = base + 12 * Math.floor(d / 7) + sc[d % 7];
          toneVoice(L.bus, p435(m), t, step * 1.6, 0.022, Object.assign({}, TONE.bow, { att: 0.05, rel: 0.12, vr: 6 })); t += step;
        }
      };
      const trill = () => {                                              // a flute worries a note against its neighbour
        const m = pick([76, 79, 81]), n = 8 + ((Math.random() * 8) | 0); let t = ctx.currentTime + 0.1;
        for (let i = 0; i < n; i++) { toneVoice(L.bus, p435(m + (i % 2 ? 2 : 0)), t, 0.13, 0.02, TONE.flute); t += 0.085; }
        toneVoice(L.bus, p435(m), t, 0.5, 0.022, TONE.flute);
      };
      const gliss = () => {                                              // the harp runs through its strings
        const sc = [0, 2, 4, 5, 7, 9, 11], base = pick([45, 52, 57]), n = 9 + ((Math.random() * 6) | 0); let t = ctx.currentTime + 0.1;
        for (let i = 0; i < n; i++) { harpPluck(L.bus, p435(base + 12 * Math.floor(i / 7) + sc[i % 7]), t, 0.04); t += rnd(0.05, 0.075); }
      };
      const oboeA = () => {                                              // the oboe calls the A twice, the way a leader does
        const t = ctx.currentTime + 0.1;
        toneVoice(L.bus, p435(69), t, 1.4, 0.034, TONE.oboe); toneVoice(L.bus, p435(69), t + 1.9, 2.2, 0.036, TONE.oboe);
      };
      const horn = () => toneVoice(L.bus, p435(pick([57, 53, 50])), ctx.currentTime + 0.1, rnd(2.5, 4), 0.03, TONE.horn);
      const timp = () => {                                               // taps converge on the pitch, as if tuning
        const f = p435(pick([45, 50])), n = 2 + ((Math.random() * 3) | 0); let t = ctx.currentTime + 0.1;
        for (let i = 0; i < n; i++) { timpVoice(L.bus, f * Math.pow(2, -0.6 * (n - 1 - i) / 12), t, 0.07); t += rnd(0.4, 0.8); }
      };
      L.timers.push(setTimeout(() => { if (L.on && !hidden && !muted) tune(); }, 700));
      L.every(tune, 10, 16); L.every(noodle, 1.3, 3.2); L.every(horn, 6, 12); L.every(timp, 5, 10);
      L.every(run, 4, 9); L.every(trill, 5, 10); L.every(gliss, 7, 14); L.every(oboeA, 8, 14);
    });

    // Theatre: a large dim hall. Room tone, and a faint orchestra-tuning shimmer around A = 430-435 Hz (period nod).
    makeLayer('theatre', 0.85, (L) => {
      const n = L.noise('brown'), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 260; hp.type = 'highpass'; hp.frequency.value = 35; g.gain.value = 0.07;
      n.connect(lp); lp.connect(hp); hp.connect(g); g.connect(L.bus); L.nodes.push(lp, hp, g);
      const air = L.noise('pink'), bp = ctx.createBiquadFilter(), ag = ctx.createGain();
      bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.4; ag.gain.value = 0.006;
      air.connect(bp); bp.connect(ag); ag.connect(L.bus); L.nodes.push(bp, ag);
      [430, 431.8, 433.4, 435, 215.5].forEach((f) => {
        const sg = ctx.createGain(); sg.gain.value = 0.0025; sg.connect(L.bus); L.nodes.push(sg);
        const o = L.osc('sine', f, sg); L.lfo(sg.gain, rnd(0.03, 0.08), 0.0016);
        L.every(() => { const base = f > 300 ? rnd(430, 435) : rnd(215, 217.5); o.frequency.setTargetAtTime(base, ctx.currentTime, 4); }, 7, 13);
      });
    });

    // Rue Le Peletier at night, outside the hall: a light drizzle, gas lamps hissing, a crowd murmuring at the doors,
    // horses on cobbles passing at a walk or a trot, a carriage wheel rumbling by. No music: the music is inside.
    makeLayer('street', 0.6, (L) => {
      const rain = L.noise('pink'), rhp = ctx.createBiquadFilter(), rg = ctx.createGain();
      rhp.type = 'highpass'; rhp.frequency.value = 2400; rg.gain.value = 0.022; rain.connect(rhp); rhp.connect(rg); rg.connect(L.bus); L.nodes.push(rhp, rg);
      L.lfo(rg.gain, 0.05, 0.008);
      const gas = L.noise('pink'), gbp = ctx.createBiquadFilter(), gg = ctx.createGain();
      gbp.type = 'bandpass'; gbp.frequency.value = 5200; gbp.Q.value = 2.5; gg.gain.value = 0.006; gas.connect(gbp); gbp.connect(gg); gg.connect(L.bus); L.nodes.push(gbp, gg);
      const crowd = L.noise('pink'), cbp = ctx.createBiquadFilter(), cg = ctx.createGain();
      cbp.type = 'bandpass'; cbp.frequency.value = 520; cbp.Q.value = 1.2; cg.gain.value = 0.03; crowd.connect(cbp); cbp.connect(cg); cg.connect(L.bus); L.nodes.push(cbp, cg);
      L.lfo(cg.gain, 0.13, 0.014); L.lfo(cbp.frequency, 0.21, 120);
      const city = L.noise('brown'), clp = ctx.createBiquadFilter(), cityg = ctx.createGain();
      clp.type = 'lowpass'; clp.frequency.value = 180; cityg.gain.value = 0.1; city.connect(clp); clp.connect(cityg); cityg.connect(L.bus); L.nodes.push(clp, cityg);
      const hoof = (t, lv, pan) => {                                  // one shoe on stone: a short knock and a bright click
        const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
        s.buffer = noiseBuf.pink; s.loopStart = rnd(0, 2); bp.type = 'bandpass'; bp.frequency.value = rnd(900, 1500); bp.Q.value = 4;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(lv, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        p.pan.value = pan; s.connect(bp); bp.connect(g); g.connect(p); p.connect(L.bus); s.start(t, rnd(0, 2)); s.stop(t + 0.1);
        setTimeout(() => [s, bp, g, p].forEach((x) => { try { x.disconnect(); } catch (e) { /* gone */ } }), (t - ctx.currentTime + 0.5) * 1000);
      };
      L.every(() => {                                                 // a horse passes left to right (or back), louder in the middle
        const trot = Math.random() < 0.5, step = trot ? 0.17 : 0.27, n = trot ? 34 : 22, dir = Math.random() < 0.5 ? 1 : -1, t0 = ctx.currentTime + 0.1;
        for (let i = 0; i < n; i++) {
          const k = i / (n - 1), near = Math.sin(k * Math.PI), pan = dir * (k * 1.6 - 0.8);
          hoof(t0 + i * step + (i % 2 ? step * 0.35 : 0), 0.012 + 0.05 * near, pan);
        }
        if (Math.random() < 0.6) {                                    // with a carriage: wheels on cobbles under the hooves
          const r = L.noise('brown'), lp = ctx.createBiquadFilter(), g = ctx.createGain(), dur = n * step;
          lp.type = 'lowpass'; lp.frequency.value = 320; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.09, t0 + dur / 2); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
          r.connect(lp); lp.connect(g); g.connect(L.bus);
          setTimeout(() => { try { r.stop(); } catch (e) { /* gone */ } [r, lp, g].forEach((x) => { try { x.disconnect(); } catch (e) { /* gone */ } }); }, (dur + 1) * 1000);
        }
      }, 9, 18);
    });

    // Act I: warm, major, airy. Slow D-major drone, distant harvest bells, birds from tiny chirps.
    makeLayer('act1', 0.55, (L) => {
      L.root = 62;                                                   // D4
      [[38, 0.016], [45, 0.012], [50, 0.012], [54, 0.009]].forEach(([m, lv]) => {   // D2 A2 D3 F#3, kept low: the themes carry the scene
        const g = ctx.createGain(), lp = ctx.createBiquadFilter(), f = mtof(m);
        g.gain.value = lv * DRONE_LEVEL; lp.type = 'lowpass'; lp.frequency.value = 650; lp.connect(g); g.connect(L.bus); L.nodes.push(g, lp);
        const a = L.osc('sine', f, lp), b = L.osc('triangle', f, lp); a.detune.value = 4; b.detune.value = -5;
        L.lfo(g.gain, rnd(0.04, 0.09), lv * 0.5 * DRONE_LEVEL);
      });
      // Leaves: high pink noise in slow gusts, the same wind the trees of the print move in.
      { const n = L.noise('pink'), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 0.6; g.gain.value = 0.018;
        n.connect(bp); bp.connect(g); g.connect(L.bus); L.nodes.push(bp, g); L.lfo(g.gain, 0.06, 0.016); L.lfo(bp.frequency, 0.04, 900); }
      // A stream below the village: a low murmur and small drops.
      { const n = L.noise('pink'), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 1.2; g.gain.value = 0.012;
        n.connect(bp); bp.connect(g); g.connect(L.bus); L.nodes.push(bp, g); L.lfo(g.gain, 0.21, 0.004); }
      L.every(() => { const t = ctx.currentTime + 0.05; for (let i = 0; i < 3; i++) { const f = rnd(700, 1300); chirp(L.bus, t + i * rnd(0.05, 0.2), f, f * rnd(1.4, 1.9), 0.008); } }, 0.8, 2.2);
      // A cuckoo far off, a falling minor third, sometimes twice.
      L.every(() => { const t = ctx.currentTime + 0.1, f = rnd(640, 700), k = Math.random() < 0.5 ? 2 : 1;
        for (let i = 0; i < k; i++) { coo(L.out, t + i * 0.9, f, 0.035); coo(L.out, t + i * 0.9 + 0.32, f * 0.84, 0.03); } }, 18, 40);
      const bellBus = ctx.createGain(); bellBus.gain.value = 1; bellBus.connect(L.out); L.nodes.push(bellBus);
      L.every(() => { const m = 62 + pick([0, 2, 4, 7, 9, 12, 14]); bellVoice(bellBus, mtof(m + 12), ctx.currentTime + 0.1, 0.022, 6); }, 9, 20);   // distant harvest bells
      const birdHP = ctx.createBiquadFilter(); birdHP.type = 'highpass'; birdHP.frequency.value = 1500; birdHP.connect(L.out); L.nodes.push(birdHP);
      L.every(() => {                                                // a small flock of chirps
        const k = 2 + ((Math.random() * 3) | 0), base = rnd(2400, 3800);
        for (let i = 0; i < k; i++) { const f0 = base * rnd(0.9, 1.15); chirp(birdHP, ctx.currentTime + 0.1 + i * rnd(0.18, 0.32), f0, f0 * rnd(1.15, 1.5), 0.026); }
      }, 1.5, 5);
      L.every(() => {                                                // a songbird: a rising run, a trill, a call and its answer
        const t0 = ctx.currentTime + 0.1, base = rnd(2200, 3200), seq = pick([[1, 1.12, 1.26, 1.26, 1.5], [1.5, 1.26, 1.5, 1.26, 1, 1], [1, 1.19, 1.5, 1.19, 1.5, 1.78]]);
        let t = t0;
        seq.forEach((r) => { chirp(birdHP, t, base * r, base * r * rnd(1.08, 1.3), 0.032); t += rnd(0.09, 0.15); });
        for (let i = 0; i < 6; i++) { chirp(birdHP, t, base * 1.5, base * 1.62, 0.014); t += 0.06; }   // the trill
        t += 0.5; chirp(birdHP, t, base * 0.8, base * 1.1, 0.016); chirp(birdHP, t + 0.25, base * 0.85, base * 1.2, 0.014);
      }, 4, 10);
      L.every(() => L.phrase(FIGURES.act1, true), 14, 30);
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
      [[26, 0.03], [33, 0.018]].forEach(([m, lv]) => {
        lv *= DRONE_LEVEL;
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
      // Night insects: crickets in short pulsed bursts, a little apart, so they answer each other.
      L.every(() => { const t = ctx.currentTime + 0.05, f = rnd(4000, 4700), k = 3 + ((Math.random() * 4) | 0);
        for (let i = 0; i < k; i++) cricket(L.bus, t + i * 0.13, f, 0.012); }, 0.7, 2.4);
      // An owl: a low hoot, a pause, two more.
      L.every(() => { const t = ctx.currentTime + 0.1, f = rnd(360, 410);
        coo(L.out, t, f, 0.03, 0.5); coo(L.out, t + 0.9, f * 0.96, 0.022, 0.25); coo(L.out, t + 1.25, f * 0.96, 0.026, 0.6); }, 20, 45);
      // The pond: a slow lap and a drop now and then.
      L.every(() => { const f = rnd(500, 900); chirp(L.bus, ctx.currentTime + 0.05, f, f * rnd(1.6, 2.2), 0.01); }, 2, 6);
      L.every(() => ghostSigh(L.bus, ctx.currentTime + 0.2, mtof(pick([62, 65, 69, 74, 77]))), 14, 28);
      L.every(() => L.phrase(FIGURES.act2, false), 14, 28);
    });
  }

  // ---- Mix: scene + progress -> layer weights, with long crossfades ----
  function weights() {
    if (scene === 'plan') return { plan: 1, theatre: 0.4, act1: 0, act2: 0, street: 0 };
    if (scene === 'theatre') return { plan: 0, theatre: 1, act1: 0, act2: 0, street: 0 };
    if (scene === 'street') return { plan: 0, theatre: 0.1, act1: 0, act2: 0, street: 1 };
    const s = scene === 'act2' ? Math.max(smooth(ACT2_AT - 0.06, ACT2_AT + 0.06, progress), 0.999) : smooth(ACT2_AT - 0.06, ACT2_AT + 0.06, progress);
    return { plan: 0, theatre: 0.04 * (1 - s), act1: 1 - s, act2: s, street: 0 };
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

  // ---- Swell and motif playback ----
  function ensBus(dryAmt, wetAmt) {
    const bus = ctx.createGain(), d = ctx.createGain(), w = ctx.createGain();
    d.gain.value = dryAmt; w.gain.value = wetAmt; bus.connect(d); d.connect(dry); bus.connect(w); w.connect(wetIn);
    return { bus, nodes: [bus, d, w] };
  }
  const canPlay = () => ready && !muted && !hidden && ctx.state === 'running';
  // About 3 s: strings on open fifths and a rising band of noise swell, a timpani note at the peak, then it lets go.
  function swell() {
    if (!canPlay()) return 0;
    const D = 3.2, t = ctx.currentTime + 0.05, E = ensBus(0.55, 0.7), bus = E.bus;
    bus.gain.setValueAtTime(0.0001, t); bus.gain.exponentialRampToValueAtTime(1, t + 2.5); bus.gain.setTargetAtTime(0, t + 2.6, 0.3);
    const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = noiseBuf.pink; n.loop = true; n.loopStart = rnd(0, 2);
    bp.type = 'bandpass'; bp.Q.value = 1.1; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(2600, t + 2.5);
    ng.gain.value = 0.35; n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(t); n.stop(t + D + 1);
    reserve += 8;
    [50, 57, 62, 69, 74].forEach((m, i) => toneVoice(bus, p435(m), t + i * 0.05, D + 0.4, 0.028, Object.assign({}, TONE.bow, { att: 0.25, rel: 0.5, lp: 6 })));
    timpVoice(bus, p435(50), t + 2.45, 0.1);
    setTimeout(() => { reserve -= 8; E.nodes.concat([n, bp, ng]).forEach((x) => { try { x.disconnect(); } catch (e) { /* gone */ } }); }, (D + 2.5) * 1000);
    return D;
  }
  // ---- Theme playback (the pit): a small orchestra after Adam's score ----
  // Melody, harmony, metre and tempo read from the 1841 piano reduction (sources at MOTIFS; harmony checked against the
  // left hand on the same pages). Pitches as written, A4 = 435 Hz. chords: [beat, semitones above tonic - 24, bass].
  //   love     Andante, common time, pickup of one beat: violins with a flute an octave up; cellos hold the bass,
  //            soft repeated chords in eighths as in the left hand (D pedal, A7 to D twice, then G to close).
  //   giselle  Allegro moto di danza, 6/8: flute with violins an octave below, light and detached; 6/8 bass and two
  //            chords per half bar (G three bars, D7 in the fourth, a half cadence as written).
  //   wilis    Andante 3/4, melody 8va: high violins with a flute an octave below, harp arpeggios in eighths
  //            (the page marks "Harpes"); E-flat, A-flat, then E-flat 6/4 under the last B-flat, left open.
  const THEMES = {
    love: { q: 0.85, tonic: 79, bar: 4, off: 1, end: 2, leg: 1.02, lead: 'strings', dbl: ['flute', 12, 0.35], acc: 'pulse',
      chords: [[0, [7, 11, 14], -5], [1, [2, 6, 9, 12], -10], [3, [7, 11, 14], -5], [5, [2, 6, 9, 12], -10], [7, [7, 11, 14], -5], [9, [0, 4, 7], -12]] },
    giselle: { q: 0.4, tonic: 79, bar: 3, off: 0, end: 1.5, leg: 0.72, lead: 'flute', dbl: ['strings', -12, 0.5], acc: 'six8',
      chords: [[0, [12, 16, 19], -12], [9, [7, 11, 14, 17], -5]] },
    wilis: { q: 0.8, tonic: 87, bar: 3, off: 0, end: 2, leg: 1.0, lead: 'strings', dbl: ['flute', -12, 0.45], acc: 'arp',
      chords: [[0, [12, 16, 19], 0], [6, [17, 21, 24], 5], [11, [7, 12, 16], -5]] },
  };
  // Section strings: five sawtooths spread a few cents apart, each slightly drifting, through a body resonance and two
  // gentle low-passes (no buzz); the filter opens with the bow, vibrato arrives after the attack.
  function stringVoice(bus, f, t, dur, vel, o = {}) {
    if (!room()) return;
    const att = Math.max(MIN_ATTACK, o.att || 0.16), n = o.n || 5, g = ctx.createGain(), body = ctx.createBiquadFilter(), lp1 = ctx.createBiquadFilter(), lp2 = ctx.createBiquadFilter();
    const cut = Math.min(4200, f * (o.bright || 3.2));
    body.type = 'peaking'; body.frequency.value = 480; body.gain.value = 3; body.Q.value = 1;
    lp1.type = lp2.type = 'lowpass'; lp1.Q.value = lp2.Q.value = 0.5; lp2.frequency.value = Math.min(6000, cut * 1.5);
    lp1.frequency.setValueAtTime(cut * 0.45, t); lp1.frequency.linearRampToValueAtTime(cut, t + att * 1.5);
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    vib.frequency.value = rnd(5.1, 5.7); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(o.vib === 0 ? 0 : f * 0.0032, t + att + Math.min(0.5, dur * 0.4)); vib.connect(vg);
    const oscs = [];
    for (let k = 0; k < n; k++) {
      const x = ctx.createOscillator(); x.type = 'sawtooth'; x.frequency.value = f; x.detune.value = (n > 1 ? (k / (n - 1) - 0.5) * 22 : 0) + rnd(-2, 2);
      vg.connect(x.frequency); x.connect(body); oscs.push(x);
    }
    body.connect(lp1); lp1.connect(lp2); lp2.connect(g); g.connect(bus);
    const end = env(g, t, att, vel / Math.sqrt(n), Math.max(0, dur - att), o.rel || 0.45);
    oscs.concat(vib).forEach((x) => { x.start(t); x.stop(end); }); claim(oscs.concat([vib, vg, body, lp1, lp2, g]), end);
  }
  // Orchestral flute: a sine with a little second harmonic and a breath of noise, late vibrato.
  function fluteLead(bus, f, t, dur, vel) {
    if (!room()) return;
    const a = ctx.createOscillator(), h = ctx.createOscillator(), hg = ctx.createGain(), n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain(), g = ctx.createGain();
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    a.frequency.value = f; h.frequency.value = f * 2; hg.gain.value = 0.16;
    n.buffer = noiseBuf.pink; n.loop = true; n.loopStart = rnd(0, 2); bp.type = 'bandpass'; bp.frequency.value = f * 1.5; bp.Q.value = 6; ng.gain.value = 0.22;
    vib.frequency.value = 5; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.004, t + Math.max(0.3, dur * 0.6));
    vib.connect(vg); vg.connect(a.frequency); vg.connect(h.frequency);
    a.connect(g); h.connect(hg); hg.connect(g); n.connect(bp); bp.connect(ng); ng.connect(g); g.connect(bus);
    const end = env(g, t, 0.08, vel, Math.max(0, dur - 0.08), 0.25);
    [a, h, n, vib].forEach((x) => { x.start(t); x.stop(end); }); claim([a, h, hg, n, bp, ng, vib, vg, g], end);
  }
  // Harp: a pluck (15 ms onset, the one exception to MIN_ATTACK, low-passed so it does not click) whose brightness decays.
  function harpPluck(bus, f, t, vel) {
    if (!room()) return;
    const a = ctx.createOscillator(), b = ctx.createOscillator(), bg = ctx.createGain(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    a.type = 'triangle'; a.frequency.value = f; b.frequency.value = f * 2; bg.gain.value = 0.25;
    lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.setValueAtTime(Math.min(7000, f * 6), t); lp.frequency.setTargetAtTime(f * 1.6, t + 0.02, 0.35);
    a.connect(lp); b.connect(bg); bg.connect(lp); lp.connect(g); g.connect(bus);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.015); g.gain.setTargetAtTime(0, t + 0.03, 0.55);
    const end = t + 3; a.start(t); b.start(t); a.stop(end); b.stop(end); claim([a, b, bg, lp, g], end);
  }
  const LEAD = {
    strings: (bus, f, t, d, v) => stringVoice(bus, f, t, d, v * 1.3),
    flute: (bus, f, t, d, v) => fluteLead(bus, f, t, d, v),
  };
  // A 78 rpm record: narrow band (300 Hz to 3 kHz), a slow wow from a wobbling delay, and surface crackle under the music.
  let crackleBuf = null;
  function gramoBus() {
    if (!crackleBuf) {
      const n = ctx.sampleRate * 3; crackleBuf = ctx.createBuffer(1, n, ctx.sampleRate); const d = crackleBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.012 + (Math.random() < 0.0006 ? (Math.random() * 2 - 1) * 0.6 : 0);
    }
    const bus = ctx.createGain(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), pk = ctx.createBiquadFilter(), dl = ctx.createDelay(0.05);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(), out = ctx.createGain(), cr = ctx.createBufferSource(), cf = ctx.createBiquadFilter(), cg = ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 300; lp.type = 'lowpass'; lp.frequency.value = 3000; lp.Q.value = 0.9;
    pk.type = 'peaking'; pk.frequency.value = 1400; pk.gain.value = 5; dl.delayTime.value = 0.012;
    lfo.frequency.value = 0.55; lg.gain.value = 0.0016; lfo.connect(lg); lg.connect(dl.delayTime);
    cr.buffer = crackleBuf; cr.loop = true; cf.type = 'highpass'; cf.frequency.value = 900; cg.gain.value = 0.5;
    cr.connect(cf); cf.connect(cg); cg.connect(bus);
    bus.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(dl); dl.connect(out); out.gain.value = 1.6; out.connect(dry);
    const t = ctx.currentTime; lfo.start(t); cr.start(t);
    return { bus, nodes: [bus, hp, lp, pk, dl, lg, out, cf, cg, lfo, cr], srcs: [lfo, cr] };
  }
  // Section groups: every voice of a theme goes through one of five group gains, so the visitor can bring a section forward.
  const GROUPS = ['strings', 'winds', 'harp', 'low', 'timp'];
  let focusKey = null;
  const M = { timers: [], E: null }, B = { timers: [], E: null };   // the pit's theme, and the quiet theme bed under the rooms
  function applyFocus(E, quick) {
    if (!E || !E.groups) return;
    GROUPS.forEach((k) => E.groups[k].gain.setTargetAtTime(!focusKey ? 1 : k === focusKey ? 1.7 : 0.16, ctx.currentTime, quick ? 0.02 : 0.25));
  }
  function stopTheme(S) {                                                 // timers cleared, bus faded; the pending promise settles on its own timer
    S.timers.forEach(clearTimeout); S.timers = [];
    if (S.E && ctx) { const b = S.E.bus; b.gain.cancelScheduledValues(ctx.currentTime); b.gain.setTargetAtTime(0, ctx.currentTime, 0.15); }
  }
  // opts: gramo (78 rpm record), bed (the quiet theme under the rooms, never stops the pit's theme), level (bus gain).
  function playMotif(name, opts = {}) {
    const m = MOTIFS[name], T = THEMES[name], S = opts.bed ? B : M;
    if (!m || !m.notes || !T || !canPlay()) return Promise.resolve(0);
    if (opts.bed) { if (M.E) return Promise.resolve(0); stopTheme(B); } else { stopTheme(M); stopTheme(B); }
    const E = opts.gramo ? gramoBus() : ensBus(0.85, 0.3), bus = E.bus; S.E = E; bus.gain.value = opts.level || 1;   // light reverb, or the record
    E.groups = {}; GROUPS.forEach((k) => { const g = ctx.createGain(); g.connect(bus); E.groups[k] = g; E.nodes.push(g); });
    if (!opts.bed) applyFocus(E, true);
    const light = !!opts.bed;                                          // the bed leaves out the pulsing accompaniment and the harp rolls: fewer voices
    const GR = E.groups, grp = (v) => (v === 'strings' ? GR.strings : GR.winds);
    const q = T.q, ev = [], P = (s) => p435(T.tonic + s), A = (s) => p435(T.tonic - 24 + s);
    let beat = 0;
    m.notes.forEach(([semi, beats], k) => {
      const last = k === m.notes.length - 1, at = beat, len = beats + (last ? T.end : 0);
      const down = Math.abs(((at - T.off) % T.bar + T.bar) % T.bar) < 0.01;       // a little weight on the downbeat
      beat += beats;
      if (semi === null) return;
      const d = len * q * (last ? 1 : (beats < 1 ? T.leg : Math.max(T.leg, 0.95))), v = 0.042 * (down ? 1.15 : 1);
      ev.push([at, (t) => { LEAD[T.lead](grp(T.lead), P(semi), t, d, v); LEAD[T.dbl[0]](grp(T.dbl[0]), P(semi + T.dbl[1]), t, d, v * T.dbl[2]); }]);
    });
    const total = beat + T.end;
    T.chords.forEach(([cAt, tones, bass], i) => {
      const cEnd = i + 1 < T.chords.length ? T.chords[i + 1][0] : total, span = cEnd - cAt;
      if (T.acc !== 'six8') ev.push([cAt, (t) => stringVoice(GR.low, A(bass) / 2, t, span * q, 0.03, { n: 3, bright: 2.4, att: 0.25, rel: 0.6 })]);   // cellos and basses hold
      if (T.acc !== 'arp' && !light) tones.forEach((s, j) => ev.push([cAt + j * 0.25, (t) => harpPluck(GR.harp, A(s), t, 0.03)]));      // a light harp roll on each chord
      for (let e = cAt; e < cEnd - 0.01; e += light && T.acc !== 'arp' ? 99 : 0.5) {
        const k = Math.round((e - cAt) * 2);
        if (T.acc === 'pulse') ev.push([e, (t) => tones.forEach((s) => stringVoice(GR.strings, A(s), t, q * 0.42, 0.011, { n: 2, att: 0.08, rel: 0.2, vib: 0 }))]);
        else if (T.acc === 'six8') {
          if (k % 3 === 0) ev.push([e, (t) => stringVoice(GR.low, A(bass) / 2, t, q * 0.4, 0.03, { n: 3, bright: 2.4, att: 0.08, rel: 0.25, vib: 0 })]);
          else ev.push([e, (t) => tones.forEach((s) => stringVoice(GR.strings, A(s) / 2, t, q * 0.35, 0.011, { n: 2, att: 0.08, rel: 0.18, vib: 0 }))]);
        } else {
          const seq = [bass - 12, tones[0] - 12, tones[1] - 12, tones[2] - 12, tones[0], tones[1]];
          ev.push([e, (t) => harpPluck(GR.harp, A(seq[k % 6]), t, 0.05)]);
        }
      }
    });
    ev.push([0, (t) => timpVoice(GR.timp, A(T.chords[0][2]), t, 0.08)]);                                                    // a soft timpani note under the first and the last chord
    ev.push([Math.max(0, total - T.end), (t) => timpVoice(GR.timp, A(T.chords[T.chords.length - 1][2]), t, 0.07)]);
    reserve += 14;
    const t0 = ctx.currentTime + 0.3;
    ev.forEach(([bt, fn]) => S.timers.push(setTimeout(() => {          // created just ahead, so the voice count stays honest
      if (canPlay() && S.E === E) fn(Math.max(ctx.currentTime + 0.02, t0 + bt * q));
    }, Math.max(0, (0.3 + bt * q - 0.12) * 1000))));
    const sec = total * q + 0.3;
    return new Promise((res) => {
      setTimeout(() => {
        reserve -= 14; (E.srcs || []).forEach((x) => { try { x.stop(); } catch (e) { /* stopped */ } }); E.nodes.forEach((x) => { try { x.disconnect(); } catch (e) { /* gone */ } }); if (S.E === E) S.E = null; res(sec);
      }, (sec + 1.8) * 1000);
    });
  }
  const stopMotif = () => stopTheme(M);

  // The theme bed: a theme is always somewhere under the rooms. In the theatre, Adam's three themes in turn, quietly,
  // with a short rest between; in the acts the scene cues carry the melody. It waits for the pit's theme and the record.
  let bedOn = false, bedTimer = 0, bedI = 0;
  function bedStep() {
    clearTimeout(bedTimer);
    if (!bedOn || !ready) return;
    const again = (s) => { bedTimer = setTimeout(bedStep, s * 1000); };
    if (scene !== 'theatre' || cueCur || M.E || recordOn || !canPlay()) { again(2.5); return; }
    playMotif(['love', 'giselle', 'wilis'][bedI++ % 3], { bed: true, level: BED_LEVEL }).then((sec) => again(sec ? rnd(2.5, 6) : 3));
  }
  // The pit's orchestra: the three themes in turn until stopped; the visitor picks the section that comes forward.
  let orchOn = false, orchGen = 0;
  async function orchestra(on) {
    if (on === orchOn) return orchOn;
    if (!on) { orchOn = false; ++orchGen; stopTheme(M); return false; }
    if (!canPlay()) return false;
    orchOn = true; const gen = ++orchGen;
    (async () => {
      for (let k = 0; orchOn && gen === orchGen; k++) {
        const sec = await playMotif(['giselle', 'love', 'wilis'][k % 3]);
        if (!orchOn || gen !== orchGen) break;
        if (!sec) { orchOn = false; break; }
        await new Promise((r) => setTimeout(r, 900));
      }
    })();
    return true;
  }
  function focus(k) { focusKey = GROUPS.includes(k) ? k : null; applyFocus(M.E); return focusKey; }

  // The gramophone in Lifar's claims: Adam's three motifs in turn as old records, a short silence between sides, until stopped.
  let recordOn = false, recordGen = 0;
  async function record(on) {
    if (on === recordOn) return;
    recordOn = on; const gen = ++recordGen;
    if (!on) { stopMotif(); return; }
    const sides = ['giselle', 'love', 'wilis'].filter((k) => MOTIFS[k] && MOTIFS[k].notes);
    for (let k = 0; recordOn && gen === recordGen && sides.length; k++) {
      const sec = await playMotif(sides[k % sides.length], { gramo: true });
      if (!recordOn || gen !== recordGen) break;
      await new Promise((r) => setTimeout(r, sec ? 2500 : 4000));
    }
  }

  // ---- Scene cues: one slow ambient variation per plot scene, laid over the act layers ----
  // Index = position on the scene bar (0-6 Act I, 7-10 Act II), -1 = none. A cue is a slot: a quiet drone (one
  // triangle per note, at most four) and a phrase on a timer that plays one of Adam's motifs above (or an original
  // figure, marked) through the shared transient voice pool, so the voice cap and the limiter still hold.
  // A change waits CUE_SETTLE ms (a fast glide skips the scenes it passes), then crosses over CUE_XF seconds with
  // equal-power curves. At most one slot fades in and one fades out; any older slot is cut within a second.
  // While a cue plays, the act layers keep their drones, birds and wind but leave the melodic phrases to the cue.
  const CUE_XF = 5, CUE_SETTLE = 600, CUE_LEVEL = 1, FLOW_REST = [2.5, 5];   // FLOW_REST: the breath between phrases (s)
  const MINOR = (s) => { const pc = ((s % 12) + 12) % 12; return pc === 4 || pc === 9 || pc === 11 ? s - 1 : s; };   // major 3rd, 6th, 7th down a semitone
  // Original figures, not quotations: a peasant dance tune, dawn bell fragments.
  const HARVEST = [[0, 0.5], [2, 0.5], [4, 0.5], [7, 1], [4, 0.5], [2, 0.5], [0, 1], [null, 0.5], [7, 0.5], [9, 0.5], [7, 0.5], [4, 0.5], [2, 1.5]];
  const DAWN_BELLS = [[[0, 1], [4, 1], [7, 2]], [[7, 1], [4, 1], [2, 1], [0, 3]], [[12, 1.5], [7, 1.5], [4, 3]]];
  const V = {
    flute: (b, f, t, d, v) => fluteVoice(b, f, t, d, v),
    pad: (b, f, t, d, v) => padVoice(b, f, t, d, v),
    bell: (b, f, t, d, v) => bellVoice(b, f, t, v, Math.max(3, d + 2.5)),
    tone: (kind, x) => (b, f, t, d, v) => toneVoice(b, f, t, d, v, Object.assign({}, TONE[kind], x)),
    strings: (b, f, t, d, v) => stringVoice(b, f, t, d, v * 1.2, { att: 0.35 }),
  };
  const N = (k) => MOTIFS[k].notes;
  // Play a figure into a slot. Notes are created just in time on timers, so a slot that is freed leaves nothing queued.
  // o: root (MIDI of the motif's tonic), beat (s per quarter), vel, voice, map (semitone transform), cents (random
  // detune spread), keep (chance a note sounds), delay (s), under: [voice, semitones, vel] doubling notes of a beat or more.
  // Each phrase is answered once (unless o.once): the same theme an octave lower and softer, so a theme runs on for
  // twice its length. Notes overlap their neighbours (legato) so the line moves without gaps.
  function cuePhrase(S, notes, o) {
    const t1 = cuePass(S, notes, o);
    const t = o.once ? t1 : cuePass(S, notes, Object.assign({}, o, { delay: t1 + 0.4, root: o.root - 12, vel: o.vel * 0.75, under: null }));
    S.until = Math.max(S.until || 0, performance.now() / 1000 + t);
    return t;
  }
  function cuePass(S, notes, o) {
    let t = 0.3 + (o.delay || 0);
    notes.forEach(([semi, beats]) => {
      const d = beats * o.beat, start = t; t += d;
      if (semi === null || (o.keep && Math.random() > o.keep)) return;
      const f = mtof(o.root + (o.map ? o.map(semi) : semi)) * Math.pow(2, (o.cents ? rnd(-o.cents, o.cents) : 0) / 1200);
      S.later(() => {
        if (!S.alive || hidden || muted) return;
        const at = ctx.currentTime + 0.12;
        o.voice(S.bus, f, at, d * 1.5, o.vel);
        if (o.under && d >= o.beat * 0.9) o.under[0](S.bus, f * Math.pow(2, o.under[1] / 12), at, d * 1.6, o.under[2]);
      }, start * 1000);
    });
    return t;
  }
  // scene -> drone [[MIDI, level]], phrase interval [min, max] s, wet send, optional start(S) once and phrase(S, n).
  const CUES = [
    { name: 'Dawn on the hill: Giselle\'s entrance, slow, on a flute over a D major drone', wet: 0.6,
      drone: [[50, 0.02], [57, 0.014]], every: [16, 26],
      phrase: (S, n) => cuePhrase(S, n % 2 ? [...N('valse'), [null, 1], ...N('giselle')] : [...N('giselle'), [null, 1.5], ...N('valse')], { root: 74, beat: 0.9, vel: 0.04, voice: V.flute }) },
    { name: 'Two doors: the love theme, tender, flute with a soft pad an octave below', wet: 0.55,
      drone: [[50, 0.018], [54, 0.011], [57, 0.013]], every: [18, 26],
      phrase: (S) => cuePhrase(S, N('love'), { root: 74, beat: 0.95, vel: 0.038, voice: V.flute, under: [V.pad, -12, 0.022] }) },
    { name: 'The petals: love theme fragments in high bells, left open on the dominant', wet: 0.7,
      drone: [[45, 0.016], [52, 0.011]], every: [13, 20],
      phrase: (S, n) => cuePhrase(S, n % 2 ? [...N('love').slice(2), [null, 1], ...N('love').slice(0, 7)] : N('love'), { root: 86, beat: 1.1, vel: 0.028, voice: V.bell }) },
    { name: 'Berthe\'s warning: the Wilis\' theme low and slow on a clarinet, ghost sighs', wet: 0.75,
      drone: [[38, 0.028], [45, 0.016]], every: [18, 28],
      start: (S) => S.every(() => ghostSigh(S.bus, ctx.currentTime + 0.2, mtof(pick([69, 74]))), 22, 34, 9),
      phrase: (S) => cuePhrase(S, N('wilis'), { root: 62, beat: 1.3, vel: 0.03, voice: V.tone('clar', { lp: 3 }) }) },
    { name: 'Horns: Adam\'s hunt call (La Chasse) and its echo', wet: 0.95,
      drone: [[38, 0.02], [50, 0.012]], every: [14, 22],
      phrase: (S) => { const h = V.tone('horn', { lp: 1.8 }), len = cuePhrase(S, N('chasse'), { root: 62, beat: 0.7, vel: 0.034, voice: h, once: true }); cuePhrase(S, N('chasse'), { root: 62, beat: 0.7, vel: 0.015, voice: h, delay: len + 1, once: true }); } },
    { name: 'Harvest and the reveal: a dance tune in bells, then flute, turning minor and out of tune', wet: 0.55,
      drone: [[50, 0.018], [57, 0.012]], every: [12, 18],
      start: (S) => { const g = S.drone(51, 0); g.gain.setTargetAtTime(0.011, ctx.currentTime + 14, 8); },   // E-flat creeps in against D
      phrase: (S, n) => cuePhrase(S, HARVEST, n < 2 ? { root: 74, beat: 0.55, vel: 0.03, voice: n ? V.flute : V.bell, cents: n * 6 }
        : { root: 74, beat: 0.75, vel: 0.028, voice: V.flute, map: MINOR, cents: 22 }) },
    { name: 'The sword and the mad scene: the love theme in pieces, out of tune, slowing to silence', wet: 0.8,
      drone: [[50, 0.02], [57, 0.013]], every: [11, 17],
      start: (S) => S.droneBus.gain.setTargetAtTime(0, ctx.currentTime + 20, 14),
      phrase: (S, n) => { if (n < 4) cuePhrase(S, N('love'), { root: 74, beat: 0.9 * Math.pow(1.3, n), vel: 0.034 * (1 - n * 0.18), voice: n % 2 ? V.pad : V.flute, keep: 0.75 - n * 0.12, cents: 30 + n * 15, once: true }); } },
    { name: 'The grave: the Wilis\' theme high and cold in glass bells, a hollow open fifth', wet: 0.85,
      drone: [[57, 0.011], [64, 0.007]], every: [16, 24],
      phrase: (S) => cuePhrase(S, N('wilis'), { root: 86, beat: 1.2, vel: 0.022, voice: V.bell }) },
    { name: 'Myrtha and the Wilis: the Wilis\' theme in octaves, strings and clarinet, a timpani stroke, bare fifth', wet: 0.7,
      drone: [[38, 0.03], [45, 0.02]], every: [17, 24],
      phrase: (S) => { timpVoice(S.bus, mtof(38), ctx.currentTime + 0.2, 0.06); cuePhrase(S, N('wilis'), { root: 62, beat: 0.9, vel: 0.03, voice: V.strings, under: [V.tone('clar'), 12, 0.018] }); } },
    { name: 'Albrecht\'s entrance: the love theme in minor, low strings in the dark', wet: 0.75,
      drone: [[38, 0.024], [41, 0.011], [45, 0.014]], every: [18, 26],
      phrase: (S, n) => (n % 2 ? cuePhrase(S, [...N('pdd'), [null, 1], ...N('love')], { root: 62, beat: 1.0, vel: 0.03, voice: V.strings, under: [V.pad, -12, 0.012] })
        : cuePhrase(S, [...N('love'), [null, 1.5], ...N('pdd')], { root: 50, beat: 1.1, vel: 0.034, voice: V.strings, map: MINOR, under: [V.pad, 12, 0.014] })) },
    { name: 'Dawn and the ending: a soft A to D cadence, then bells as the light returns', wet: 0.7,
      drone: [[50, 0.016], [57, 0.012], [62, 0.008]], every: [11, 18],
      start: (S) => { const t = ctx.currentTime + 1.5; [57, 61, 64].forEach((m) => padVoice(S.bus, mtof(m), t, 4, 0.02)); [50, 54, 57, 62].forEach((m) => padVoice(S.bus, mtof(m), t + 4.5, 10, 0.018)); },
      phrase: (S) => cuePhrase(S, pick(DAWN_BELLS), { root: 86, beat: 0.8, vel: 0.02, voice: V.bell }) },
  ];
  let cueWant = -1, cueTimer = 0, cueCur = null;
  const cueSlots = [];
  function epFade(p, to, dur) {                                     // equal-power: sine in, cosine out, from wherever it is now
    const t = ctx.currentTime, from = p.value, c = new Float32Array(48);
    for (let k = 0; k < 48; k++) { const x = (k / 47) * Math.PI / 2; c[k] = to > from ? from + (to - from) * Math.sin(x) : to + (from - to) * Math.cos(x); }
    p.cancelScheduledValues(t); p.setValueAtTime(from, t); p.setValueCurveAtTime(c, t + 0.02, dur);
  }
  function cueSlot(i) {
    const C = CUES[i], S = { i, alive: true, dying: false, timers: new Set(), ticks: new Set(), srcs: [], nodes: [], n: 0, end: 0 };
    S.later = (fn, ms) => { const id = setTimeout(() => { S.timers.delete(id); fn(); }, Math.max(0, ms)); S.timers.add(id); };
    S.every = (fn, min, max, first) => {                            // self-rescheduling, stops when the slot is released
      const tick = (id) => { S.ticks.delete(id); if (S.dying || !S.alive) return; if (!hidden && !muted) fn(); const n = setTimeout(() => tick(n), rnd(min, max) * 1000); S.ticks.add(n); };
      const id = setTimeout(() => tick(id), first * 1000); S.ticks.add(id);
    };
    // Phrases follow one another: the next starts a short breath (FLOW_REST s) after the last one ends.
    S.flow = (fn, first) => {
      const go = () => {
        if (S.dying || !S.alive) return;
        if (!hidden && !muted) fn();
        const left = Math.max(0, (S.until || 0) - performance.now() / 1000), id = setTimeout(() => { S.ticks.delete(id); go(); }, (left + rnd(FLOW_REST[0], FLOW_REST[1])) * 1000);
        S.ticks.add(id);
      };
      const id = setTimeout(() => { S.ticks.delete(id); go(); }, first * 1000); S.ticks.add(id);
    };
    S.out = ctx.createGain(); S.out.gain.value = 0;
    const d = ctx.createGain(), w = ctx.createGain(), breath = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    d.gain.value = 1 - C.wet * 0.5; w.gain.value = C.wet;
    S.out.connect(d); d.connect(dry); S.out.connect(w); w.connect(wetIn);
    S.bus = ctx.createGain(); S.bus.connect(S.out);
    S.droneBus = ctx.createGain(); S.droneBus.gain.value = DRONE_LEVEL; S.droneBus.connect(breath); breath.connect(S.bus);
    lfo.frequency.value = rnd(0.04, 0.07); depth.gain.value = 0.18; lfo.connect(depth); depth.connect(breath.gain); lfo.start();   // the drone breathes
    S.srcs.push(lfo); S.nodes.push(S.out, d, w, S.bus, S.droneBus, breath, lfo, depth);
    S.drone = (m, lv) => {
      const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), f = mtof(m);
      o.type = 'triangle'; o.frequency.value = f; o.detune.value = rnd(-4, 4); lp.type = 'lowpass'; lp.frequency.value = Math.min(1800, f * 3); g.gain.value = lv;
      o.connect(lp); lp.connect(g); g.connect(S.droneBus); o.start(); S.srcs.push(o); S.nodes.push(o, lp, g); return g;
    };
    C.drone.forEach(([m, lv]) => S.drone(m, lv));
    if (C.start) C.start(S);
    S.flow(() => { C.phrase(S, S.n); S.n++; }, 1.5);
    cueSlots.push(S); return S;
  }
  function cueFree(S) {
    S.alive = false; S.timers.forEach(clearTimeout); S.ticks.forEach(clearTimeout); S.timers.clear(); S.ticks.clear();
    S.srcs.forEach((s) => { try { s.stop(); } catch (e) { /* not started */ } });
    S.nodes.forEach((n) => { try { n.disconnect(); } catch (e) { /* gone */ } });
    const k = cueSlots.indexOf(S); if (k >= 0) cueSlots.splice(k, 1);
  }
  function cueRelease(S, dur) {
    S.dying = true; S.ticks.forEach(clearTimeout); S.ticks.clear();   // no new phrases; notes already queued play into the fade
    epFade(S.out.gain, 0, dur); clearTimeout(S.end); S.end = setTimeout(() => cueFree(S), (dur + 0.8) * 1000);
  }
  function cueCommit() {
    cueTimer = 0;
    if (!ready) return;
    const want = scene === 'act1' || scene === 'act2' ? cueWant : -1;
    if (cueCur && cueCur.i === want) return;
    const out = cueCur;
    if (out) cueRelease(out, CUE_XF);
    let S = null;
    if (want >= 0) {
      S = cueSlots.find((s) => s.i === want && s.alive && s !== out);
      if (S) {                                                       // moving back onto a cue still fading: bring it back
        clearTimeout(S.end); S.dying = false; S.flow(() => { CUES[S.i].phrase(S, S.n); S.n++; }, 3);
      } else S = cueSlot(want);
      epFade(S.out.gain, CUE_LEVEL, CUE_XF);
    }
    cueCur = S;
    cueSlots.forEach((s) => { if (s !== S && s !== out && !s.quick) { s.quick = true; cueRelease(s, 0.8); } });   // cap: one in, one out
  }
  function cueQueue() { clearTimeout(cueTimer); cueTimer = setTimeout(cueCommit, CUE_SETTLE); }
  function setSceneCue(i) {
    cueWant = Number.isInteger(i) && CUES[i] ? i : -1;
    if (ready) cueQueue();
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
      applyMix(1.5); cueCommit(); bedOn = true; bedStep();
      master.gain.setTargetAtTime(muted ? 0 : MASTER_LEVEL * vol, ctx.currentTime, 1.6);
      document.addEventListener('visibilitychange', onVisibility);
      if (document.hidden) onVisibility();
      return true;
    } catch (e) { console.warn('Sound unavailable', e); ctx = null; ready = false; return false; }
  }
  function resumeIfAllowed() {
    if (!ctx || muted || hidden) return;
    ctx.resume().then(() => master.gain.setTargetAtTime(MASTER_LEVEL * vol, ctx.currentTime, 0.8)).catch(() => {});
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
    if (!{ plan: 1, theatre: 1, act1: 1, act2: 1, street: 1 }[name]) return;
    const was = scene; scene = name; applyMix(was === 'plan' ? 2.2 : 1.6);                                   // time constant 1.6 s: settles in about 5 s
    cueQueue();                                                                                               // cues play only in the acts
  }
  function setProgress(p) {
    const q = Math.min(1, Math.max(0, +p || 0));
    if (Math.abs(q - progress) < 0.004) return;
    progress = q; applyMix(1.6);
  }
  function mute(on) {
    muted = !!on;
    if (!ctx) return;
    if (muted) stopMotif();
    if (muted) suspendSoon(); else resumeIfAllowed();
  }

  return {
    init, setScene, setSceneCue, setProgress, mute, swell, playMotif, stopMotif, record, orchestra, focus, groups: GROUPS, playing: () => !!M.E,
    useMotifs: (b) => { useMotifs = !!b; },
    volume(v) { vol = Math.min(1, Math.max(0, +v || 0)); if (ctx && ready && !muted && !hidden) master.gain.setTargetAtTime(MASTER_LEVEL * vol, ctx.currentTime, 0.15); },
    MOTIFS,
    level() {                                   // RMS of the output in dBFS, for checking the master level
      if (!analyser) return -Infinity;
      const d = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(d);
      let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i];
      return 10 * Math.log10(s / d.length + 1e-12);
    },
    debug: () => ({ state: ctx && ctx.state, scene, bed: { on: bedOn, playing: !!B.E }, orchestra: { on: orchOn, focus: focusKey, playing: !!M.E }, motifs: { on: useMotifs, chance: MOTIF_CHANCE, playable: Object.keys(MOTIFS).filter((k) => MOTIFS[k].notes), recent: motifLog.slice() }, progress, muted, transient: active, cue: { want: cueWant, cur: cueCur ? cueCur.i : -1, slots: cueSlots.map((S) => ({ i: S.i, dying: S.dying, gain: +S.out.gain.value.toFixed(3), sources: S.srcs.length })) }, layers: Object.fromEntries(Object.entries(layers).map(([k, L]) => [k, { on: L.on, sources: L.srcs.length, weight: +L.weight.toFixed(3) }])) }),
  };
})();

/*! Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837 (La Comédie de la mort, 1838). Public domain. */
