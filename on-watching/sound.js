const FADE = 0.6;
const PENCIL = 0.2;
const MOTION = 0.004;
const BEAT = 60 / 66;
const SCORE = [
  [0.043, 62, 0.72], [0.106, 69, 0.57], [0.174, 64, 0.69],
  [0.228, 66, 0.83], [0.278, 59, 0.62], [0.334, 73, 0.48],
  [0.396, 64, 0.65], [0.457, 68, 0.53], [0.678, 57, 0.65],
  [0.734, 62, 0.83], [0.795, 66, 0.7], [0.848, 76, 0.43],
  [0.9, 61, 0.56], [0.936, 62, 0.49],
];

const clamp = (x) => Math.max(0, Math.min(1, x));
const random = (min, max) => min + (max - min) * Math.random();
const hz = (note) => 440 * 2 ** ((note - 69) / 12);
const crossed = (from, to, point) =>
  (from < point && to >= point) || (from > point && to <= point);

function smooth(from, to, x) {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
}

function gain(ctx, value) {
  const node = ctx.createGain();
  node.gain.value = value;
  return node;
}

function filter(ctx, type, frequency, q = 0.7) {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  return node;
}

function noise(ctx, seconds, dust = false) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const edge = ctx.sampleRate * 0.004;
  for (let i = 0; i < data.length; i++) {
    data[i] = random(-1, 1) * (dust ? 0.35 : 1) *
      Math.min(1, i / edge, (data.length - 1 - i) / edge);
  }
  if (dust) {
    for (let time = 0.2; time < seconds - 0.1; time += random(0.23, 0.83)) {
      const start = Math.floor(time * ctx.sampleRate);
      const length = Math.floor(random(0.003, 0.014) * ctx.sampleRate);
      for (let i = 0; i < length; i++) {
        data[start + i] += random(-0.65, 0.65) * Math.sin(Math.PI * i / length) ** 2;
      }
    }
  }
  return buffer;
}

function roomImpulse(ctx) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(2, Math.ceil(rate * 0.7), rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let smoothed = 0;
    for (let i = Math.floor(rate * 0.014); i < data.length; i++) {
      const time = i / rate - 0.014;
      smoothed += 0.38 * (random(-1, 1) - smoothed);
      data[i] = smoothed * smooth(0, 0.018, time) * Math.exp(-time / 0.115) *
        (1 - smooth(0.5, 0.68, time)) * (0.46 / Math.sqrt(rate * 0.115));
    }
    data[Math.round(rate * (0.021 + channel * 0.006))] += 0.14;
    data[Math.round(rate * (0.046 - channel * 0.009))] -= 0.08;
    data[Math.round(rate * (0.063 + channel * 0.004))] += 0.052;
  }
  return buffer;
}

function makeGraph(ctx) {
  const mix = gain(ctx, 1);
  const ambience = gain(ctx, 1);
  const master = gain(ctx, 0);
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 14;
  compressor.ratio.value = 2;
  compressor.attack.value = 0.012;
  compressor.release.value = 0.24;
  const ceiling = ctx.createWaveShaper();
  ceiling.curve = Float32Array.from({ length: 2049 }, (_, i) =>
    0.69 * Math.tanh(1.48 * (i / 1024 - 1)));
  ambience.connect(mix);
  mix.connect(compressor).connect(ceiling).connect(master).connect(ctx.destination);

  const room = ctx.createConvolver();
  room.normalize = false;
  room.buffer = roomImpulse(ctx);
  room.connect(ambience);

  const pencil = filter(ctx, 'highpass', 85);
  const motion = gain(ctx, 0);
  const hand = gain(ctx, PENCIL);
  motion.connect(pencil).connect(hand).connect(mix);

  const white = noise(ctx, 2.7);
  const clothFilter = filter(ctx, 'bandpass', 850, 0.65);
  const cloth = gain(ctx, 0);
  const tulle = ctx.createBufferSource();
  tulle.buffer = white;
  tulle.loop = true;
  tulle.connect(clothFilter).connect(cloth).connect(ambience);
  tulle.start();

  const tape = ctx.createBufferSource();
  tape.buffer = noise(ctx, 4.8, true);
  tape.loop = true;
  const hiss = gain(ctx, 0);
  tape.connect(filter(ctx, 'highpass', 600)).connect(filter(ctx, 'lowpass', 3800))
    .connect(hiss).connect(ambience);
  tape.start();

  const pitchDrift = gain(ctx, 1);
  for (const [frequency, cents] of [[0.38, 2.8], [5.1, 0.68]]) {
    const oscillator = ctx.createOscillator();
    oscillator.frequency.value = frequency;
    oscillator.connect(gain(ctx, cents)).connect(pitchDrift);
    oscillator.start();
  }

  const air = gain(ctx, 0);
  const airFilter = filter(ctx, 'lowpass', 560);
  const airVoices = [
    [50, 50, 0.34, -0.32, 'sine'], [57, 57, 0.26, 0.36, 'triangle'],
    [62, 64, 0.22, -0.43, 'sine'], [66, 66, 0.18, 0.48, 'sine'],
  ].map(([skirt, open, level, pan, type]) => {
    const oscillator = ctx.createOscillator();
    const panner = ctx.createStereoPanner();
    oscillator.type = type;
    oscillator.frequency.value = hz(skirt);
    oscillator.detune.value = random(-3, 3);
    panner.pan.value = pan * 0.48;
    oscillator.connect(gain(ctx, level)).connect(panner).connect(airFilter);
    oscillator.start();
    return { oscillator, panner, skirt, open, pan };
  });
  airFilter.connect(air).connect(ambience);

  return {
    master, ambience, room, pencil, motion, white, clothFilter, cloth, hiss,
    pitchDrift, air, airFilter, airVoices,
  };
}

export function createSound() {
  let ctx;
  let graph;
  let enabled = false;
  let level = 0.6;
  let previous = null;
  let revision = 0;
  let endFade;
  let recording;
  let strokes;
  let intro;
  let lastPaper = -Infinity;
  let moving = false;
  let nextStroke = 0;
  let nextControl = 0;
  let skirtStart = null;
  let wideAir = false;
  let lastNote = -Infinity;
  let pianoVoices = 0;
  const noteTimes = new Float64Array(SCORE.length).fill(-Infinity);
  const voices = new Set();
  const motionVoices = new Set();
  const introVoices = new Set();

  function remember(sources, nodes, group, onEnd) {
    const voice = {
      stop(time) {
        for (const source of sources) source.stop(time);
      },
      dispose() {
        sources[0].onended = null;
        voices.delete(voice);
        group?.delete(voice);
        onEnd?.();
        for (const node of nodes) node.disconnect();
      },
    };
    voices.add(voice);
    group?.add(voice);
    sources[0].onended = voice.dispose;
    return voice;
  }

  function stroke(at, weight, preferLong, limit, destination, group) {
    if (!recording) return false;
    const pool = preferLong ? (strokes.long.length ? strokes.long : strokes.short)
      : (strokes.short.length ? strokes.short : strokes.long);
    const [offset, duration] = pool[Math.floor(Math.random() * pool.length)];
    const speed = random(0.94, 1.07);
    const length = Math.min(duration / speed, limit);
    if (length < 0.022) return false;
    const source = ctx.createBufferSource();
    const envelope = gain(ctx, 0);
    source.buffer = recording;
    source.playbackRate.value = speed;
    source.connect(envelope).connect(destination);
    envelope.gain.setTargetAtTime(weight, at, 0.005);
    envelope.gain.setTargetAtTime(0, at + length - 0.021, 0.004);
    const voice = remember([source], [source, envelope], group);
    voice.release = (now) => {
      const param = envelope.gain;
      if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
      else param.cancelScheduledValues(now);
      param.setTargetAtTime(0, now, 0.009);
      source.stop(now + 0.058);
    };
    source.start(at, offset, length * speed);
    return true;
  }

  function playIntro() {
    if (!intro || !recording || !active()) return;
    const { start, seconds } = intro;
    intro = undefined;
    const now = ctx.currentTime;
    const end = start + seconds;
    const count = Math.min(5, Math.max(1, Math.round(seconds * 1.35)));
    for (let i = 0; i < count; i++) {
      const at = start + seconds * ((i + 0.16 + random(0, 0.12)) / count);
      if (at + 0.055 < now) continue;
      const onset = Math.max(at, now + 0.006);
      stroke(onset, random(0.15, 0.29), i % 2 === 0, end - onset, graph.pencil, introVoices);
    }
  }

  async function loadPencil() {
    try {
      const [audio, table] = await Promise.all([
        fetch(new URL('./pencil.m4a', import.meta.url)),
        fetch(new URL('./strokes.json', import.meta.url)),
      ]);
      if (!audio.ok || !table.ok) return;
      const [buffer, index] = await Promise.all([
        audio.arrayBuffer().then((bytes) => ctx.decodeAudioData(bytes)), table.json(),
      ]);
      const valid = (list) => Array.isArray(list) ? list.filter((entry) =>
        Array.isArray(entry) && Number.isFinite(entry[0]) && Number.isFinite(entry[1]) &&
        entry[0] >= 0 && entry[1] >= 0.025 && entry[0] + entry[1] <= buffer.duration) : [];
      strokes = { long: valid(index?.long), short: valid(index?.short) };
      if (!strokes.long.length && !strokes.short.length) return;
      recording = buffer;
      playIntro();
    } catch {
      // The synthesized layers also work without the recording.
    }
  }

  function piano(note, weight, at) {
    const level = gain(ctx, 0);
    const tone = filter(ctx, 'lowpass', 1450 + 625 * weight);
    const pan = ctx.createStereoPanner();
    const send = gain(ctx, 0.23);
    pan.pan.value = (note - 65) * 0.025 + random(-0.08, 0.08);
    tone.connect(level).connect(pan).connect(graph.ambience);
    pan.connect(send).connect(graph.room);
    tone.frequency.setTargetAtTime(780 + 240 * weight, at + 0.045, 0.32);
    level.gain.setTargetAtTime(0.19 * weight, at, 0.015);
    level.gain.setTargetAtTime(0, at + 0.4, 0.37);

    const sources = [];
    const nodes = [level, tone, pan, send];
    const pitches = [];
    const fundamental = hz(note);
    const end = at + 3.1;
    for (const [ratio, volume, decay] of [
      [1, 0.63, 1.3], [1.0017, 0.24, 0.94], [2.003, 0.23, 0.27],
      [3.012, 0.086, 0.13], [4.027, 0.04, 0.072],
    ]) {
      const oscillator = ctx.createOscillator();
      const partial = gain(ctx, 0);
      oscillator.frequency.value = fundamental * ratio;
      graph.pitchDrift.connect(oscillator.detune);
      oscillator.connect(partial).connect(tone);
      partial.gain.setTargetAtTime(volume, at, 0.005);
      partial.gain.setTargetAtTime(0, at + 0.019, decay);
      oscillator.start(at);
      oscillator.stop(end);
      sources.push(oscillator);
      pitches.push(oscillator.detune);
      nodes.push(oscillator, partial);
    }

    const hammer = ctx.createBufferSource();
    const felt = filter(ctx, 'bandpass', 930, 0.52);
    const tap = gain(ctx, 0);
    hammer.buffer = graph.white;
    hammer.connect(felt).connect(tap).connect(tone);
    tap.gain.setTargetAtTime(0.21, at, 0.0025);
    tap.gain.setTargetAtTime(0, at + 0.008, 0.012);
    hammer.start(at, random(0.08, 2.4), 0.08);
    sources.push(hammer);
    nodes.push(hammer, felt, tap);
    pianoVoices++;
    remember(sources, nodes, null, () => {
      pianoVoices--;
      for (const pitch of pitches) graph.pitchDrift.disconnect(pitch);
    });
  }

  function paper(at, longer) {
    const duration = longer ? 0.79 : 0.43;
    const plane = ctx.createStereoPanner();
    const send = gain(ctx, 0.28);
    const surface = filter(ctx, 'bandpass', longer ? 930 : 1190, 0.65);
    const sheet = ctx.createBufferSource();
    const fold = gain(ctx, 0);
    const side = longer ? 1 : -1;
    plane.pan.value = 0.46 * side;
    plane.pan.setTargetAtTime(-0.53 * side, at + duration * 0.16, duration * 0.23);
    surface.frequency.setTargetAtTime(670, at + duration * 0.4, duration * 0.24);
    surface.connect(plane).connect(graph.ambience);
    plane.connect(send).connect(graph.room);
    sheet.buffer = graph.white;
    sheet.connect(fold).connect(surface);
    fold.gain.setTargetAtTime(0.085, at, duration * 0.12);
    fold.gain.setTargetAtTime(0.15, at + duration * 0.19, duration * 0.065);
    fold.gain.setTargetAtTime(0.046, at + duration * 0.39, duration * 0.067);
    fold.gain.setTargetAtTime(0.087, at + duration * 0.54, duration * 0.041);
    fold.gain.setTargetAtTime(0, at + duration * 0.67, duration * 0.045);
    sheet.start(at, random(0.04, 1.8), duration);

    const sources = [sheet];
    const nodes = [plane, send, surface, sheet, fold];
    const count = longer ? 7 : 4;
    for (let i = 0; i < count; i++) {
      const crackle = ctx.createBufferSource();
      const grain = gain(ctx, 0);
      const onset = at + duration * (0.12 + (i + random(0, 0.7)) / count * 0.67);
      const length = random(0.013, 0.038);
      crackle.buffer = graph.white;
      crackle.connect(grain).connect(surface);
      grain.gain.setTargetAtTime(random(0.034, 0.1), onset, 0.0016);
      grain.gain.setTargetAtTime(0, onset + length * 0.23, length * 0.13);
      crackle.start(onset, random(0.06, 2.5), length);
      sources.push(crackle);
      nodes.push(crackle, grain);
    }
    remember(sources, nodes);
  }

  function active() {
    return enabled && !document.hidden && ctx?.state === 'running';
  }

  function stopMotion(now) {
    if (!moving) return;
    moving = false;
    graph.motion.gain.setTargetAtTime(0, now, 0.014);
    for (const voice of motionVoices) voice.release(now);
    motionVoices.clear();
  }

  function updateBed(skirt, open, pressure, now) {
    // Schedule the release here too. A sleeping page needn't send a final frame.
    const gate = graph.ambience.gain;
    gate.cancelScheduledValues(now);
    gate.setTargetAtTime(pressure ? 1 : 0, now, pressure ? 0.025 : 0.055);
    if (pressure) gate.setTargetAtTime(0, now + 0.10, 0.06);
    let pulse = 1;
    if (skirt > 0) {
      skirtStart ??= now;
      const beat = ((now - skirtStart) / BEAT) % 3;
      const accent = beat < 1 ? 1 : beat < 2 ? 0.48 : 0.36;
      pulse = 0.8 + 0.2 * accent * Math.sin(Math.PI * (beat % 1)) ** 2;
    } else {
      skirtStart = null;
    }

    graph.cloth.gain.setTargetAtTime(skirt * pressure * 0.115, now, 0.027);
    graph.clothFilter.frequency.setTargetAtTime(770 + pressure * 490, now, 0.09);
    graph.hiss.gain.setTargetAtTime(0.013 * pressure, now, 0.11);
    graph.air.gain.setTargetAtTime(pressure * (0.055 * skirt * pulse + 0.094 * open), now, 0.15);
    graph.airFilter.frequency.setTargetAtTime(490 + 120 * skirt + 610 * open, now, 0.3);
    const wide = open > 0.5;
    if (wide !== wideAir) {
      wideAir = wide;
      for (const { oscillator, panner, skirt: note, open: openNote, pan } of graph.airVoices) {
        if (note !== openNote) oscillator.frequency.setTargetAtTime(hz(wide ? openNote : note), now, 0.22);
        panner.pan.setTargetAtTime(pan * (wide ? 1.52 : 0.48), now, 0.33);
      }
    }
  }

  function frame({ from, to, u, push = 0, dt = 1 / 60 }) {
    if (!Number.isFinite(u)) return;
    u = clamp(u);
    const same = previous?.from === from && previous.to === to;
    const before = same ? previous.u : u;
    previous = { from, to, u };
    if (!active()) return;

    const now = ctx.currentTime;
    const speed = Math.max(Math.abs(push), Math.abs(u - before) / Math.max(dt, 1 / 240));
    const pressure = Math.sqrt(clamp((speed - MOTION) / 1.15));
    const has = (name) => from === name || to === name;
    const fabric = has('curtain') || has('skirt');
    const outside = has('forest') || has('air') || has('cover');
    const pencilLevel = has('score') ? 0.72 : has('grisi') ? 0.50 : has('cover') ? 0.28 : 0;

    if (pressure && pencilLevel) {
      if (!moving) {
        moving = true;
        nextStroke = now;
        graph.motion.gain.setTargetAtTime(1, now, 0.012);
      }
      if (now >= nextStroke && recording) {
        const long = Math.random() > 0.29 + pressure * 0.44;
        stroke(now + 0.006, pencilLevel * (0.29 + 0.46 * pressure), long,
          long ? 0.54 : 0.2, graph.motion, motionVoices);
        nextStroke = now + (0.49 - 0.37 * pressure) * random(0.8, 1.2);
      }
    } else {
      stopMotion(now);
    }

    const turn = has('score') || has('village');
    if (turn && from !== to && crossed(before, u, 0.47) && now - lastPaper > 0.8) {
      lastPaper = now;
      paper(now + 0.012, has('village'));
    }

    if (has('score') && from !== to && before !== u && now - lastNote >= 0.18 && pianoVoices < 8) {
      // On a large scroll jump, sound the crossing nearest the arrival point.
      const forward = u > before;
      const step = forward ? -1 : 1;
      for (let i = forward ? SCORE.length - 1 : 0; i >= 0 && i < SCORE.length; i += step) {
        const [position, note, weight] = SCORE[i];
        if (crossed(before, u, position) && now - noteTimes[i] >= 1.2) {
          const onset = now + random(0.012, 0.047);
          lastNote = now;
          noteTimes[i] = onset;
          piano(note, weight * random(0.91, 1.06), onset);
          break;
        }
      }
    }

    if (now >= nextControl) {
      nextControl = now + 0.03;
      updateBed(+fabric, +outside, pressure, now);
    }
  }

  async function syncPlayback() {
    const ticket = ++revision;
    endFade?.();
    if (enabled && !document.hidden) {
      try {
        await ctx.resume();
        if (ticket === revision && ctx.state === 'running') {
          const now = ctx.currentTime;
          graph.master.gain.cancelScheduledValues(now);
          graph.master.gain.setTargetAtTime(level, now, FADE / 7);
        } else if (ticket !== revision && (!enabled || document.hidden) && ctx.state === 'running' && !endFade) {
          void syncPlayback();
        }
      } catch {
        if (ticket === revision) enabled = false;
      }
      return;
    }

    const now = ctx.currentTime;
    stopMotion(now);
    intro = undefined;
    skirtStart = null;
    if (document.hidden) previous = null;
    graph.master.gain.cancelScheduledValues(now);
    graph.master.gain.setTargetAtTime(0, now, FADE / 7);
    for (const node of [graph.air, graph.cloth, graph.hiss]) {
      node.gain.setTargetAtTime(0, now, FADE / 7);
    }
    if (!document.hidden && ctx.state === 'running') {
      await new Promise((resolve) => {
        const timer = setTimeout(() => endFade?.(), FADE * 1000);
        endFade = () => {
          clearTimeout(timer);
          endFade = undefined;
          resolve();
        };
      });
    }
    if (ticket !== revision) return;
    try {
      await ctx.suspend();
      if (ticket !== revision) {
        if (enabled && !document.hidden && ctx.state !== 'running') void syncPlayback();
        return;
      }
      const stoppedAt = ctx.currentTime;
      // Reset the fade while the context is silent so visibility resumes from zero.
      graph.master.gain.cancelScheduledValues(stoppedAt);
      graph.master.gain.setValueAtTime(0, stoppedAt);
      for (const voice of voices) {
        voice.stop(stoppedAt);
        voice.dispose();
      }
    } catch {
      // The context may already be unavailable.
    }
  }

  async function set(on) {
    const next = !!on;
    if (next === enabled) {
      if (next && ctx && !document.hidden && ctx.state !== 'running') await syncPlayback();
      return;
    }
    if (next && !ctx) {
      const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AudioContext) return;
      try {
        ctx = new AudioContext();
        graph = makeGraph(ctx);
      } catch {
        ctx?.close().catch(() => {});
        ctx = undefined;
        return;
      }
      document.addEventListener('visibilitychange', syncPlayback);
      void loadPencil();
    }
    enabled = next;
    if (ctx) await syncPlayback();
  }

  return {
    get on() { return enabled; },
    set,
    async toggle() {
      return set(!enabled);
    },
    frame,
    // 0..1 from the volume line
    volume(x) {
      level = Math.min(1, x * 1.7);
      if (active()) graph.master.gain.setTargetAtTime(level, ctx.currentTime, 0.05);
    },
    draw(seconds) {
      if (!active() || !Number.isFinite(seconds) || seconds <= 0) return;
      const now = ctx.currentTime;
      for (const voice of introVoices) voice.release(now);
      introVoices.clear();
      intro = { start: now + 0.01, seconds };
      playIntro();
    },
  };
}
