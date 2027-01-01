// Wili's Veil · reading room
// A small back room with books. No hiss: the air itself glows, a few soft tones that swell and melt round the reader,
// too slow to be a tune. Under it, very rarely, a page, a pencil, far-off steps.
const GLOW = .34;
export function createLibrary(ctx, destination, { seed = 1931 } = {}) {
  const rate = ctx.sampleRate;
  function random(state) {
    return (a = 0, b = 1) => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return a + (b - a) * state / 4294967296;
    };
  }
  const noise = random(seed), room = random(seed ^ 371), gait = random(seed ^ 971);
  const buffer = (channels, seconds) => ctx.createBuffer(channels, Math.ceil(rate * seconds), rate);
  const white = buffer(1, 3.113);
  const samples = white.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = noise(-1, 1);

  // Warm up the filters on the end of the loop, then calibrate each ear.
  function air(seconds) {
    const b = buffer(1, seconds), d = b.getChannelData(0);
    const pole = hz => 1 - Math.exp(-2 * Math.PI * hz / rate);
    const lo = pole(95), hi = pole(670);
    for (let i = 0; i < d.length; i++) d[i] = noise(-1, 1);
    let bass = 0, top = 0, soft = 0, sum = 0;
    for (let i = -Math.ceil(rate * .08); i < d.length; i++) {
      const x = d[i < 0 ? d.length + i : i];
      bass += lo * (x - bass);
      top += hi * (x - top);
      soft += hi * (top - bass - soft);
      if (i >= 0) {
        d[i] = soft + .005 * x;
        sum += d[i] ** 2;
      }
    }
    const scale = .0006 * Math.sqrt(d.length / sum);
    for (let i = 0; i < d.length; i++) d[i] *= scale;
    return b;
  }
  const beds = [air(7.919), air(9.973)], wind = air(11.087);
  const impulse = buffer(2, .62);
  for (let c = 0; c < 2; c++) {
    const d = impulse.getChannelData(c);
    for (const ms of [7, 11, 17, 23, 31]) {
      d[Math.round(rate * noise(ms - 2, ms + 2) / 1000)] = noise(.07, .14);
    }
    for (let i = Math.floor(.02 * rate); i < d.length; i++) {
      d[i] += noise(-1, 1) * Math.sqrt(35 / rate) * Math.exp(-13 * i / rate);
    }
  }
  const ceiling = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = i / 2048 - 1;
    return Math.abs(x) < .15 ? x : Math.sign(x) * (.15 + .09 * Math.tanh((Math.abs(x) - .15) / .09));
  });
  const mist = buffer(2, 5.3);   // a long soft tail for the glow only
  for (let c = 0; c < 2; c++) {
    const d = mist.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = noise(-1, 1) * Math.sqrt(1.4 / rate) * Math.min(1, i / (rate * .25)) * Math.exp(-1.3 * i / rate);
  }
  function filter(type, hz, q = -3) {
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = hz; f.Q.value = q;
    return f;
  }
  function place(p, angle, distance, height, t) {
    const x = distance * Math.sin(angle), z = -distance * Math.cos(angle);
    if (!p.positionX) return p.setPosition(x, height, z);
    p.positionX.setValueAtTime(x, t);
    p.positionY.setValueAtTime(height, t);
    p.positionZ.setValueAtTime(z, t);
  }
  // Overlapping fades share the same output ceiling.
  let active, limit, sessions = 0;
  function start(fade = 3) {
    if (active) return;
    const now = ctx.currentTime, rise = Math.max(.02, fade);
    const master = ctx.createGain(), merge = ctx.createChannelMerger(2);
    const hp = filter('highpass', 38), lp = filter('lowpass', 7000);
    const verb = ctx.createConvolver();
    const dark = filter('lowpass', 1950), window = ctx.createPanner();
    const breeze = ctx.createGain(), shade = filter('lowpass', 380);
    const depth = filter('lowpass', 1100), fog = ctx.createConvolver();
    const graph = [master, merge, hp, lp, verb, dark, window, breeze, shade, depth, fog];
    const sources = new Map(), lanes = [];
    let closing = false;
    if (sessions++ === 0) {
      limit = ctx.createWaveShaper();
      limit.curve = ceiling;
      limit.connect(destination);
    }
    merge.connect(hp).connect(lp).connect(master).connect(limit);
    master.gain.setValueAtTime(0, now).linearRampToValueAtTime(1, now + rise);
    verb.normalize = false; verb.buffer = impulse;
    verb.connect(dark).connect(hp);
    function play(b, t, target, input = 0, duration = Infinity, offset = 0, cleanup) {
      const s = ctx.createBufferSource();
      s.buffer = b; s.loop = duration === Infinity;
      s.connect(target, 0, input);
      sources.set(s, [t, t + duration]);
      s.onended = () => {
        s.disconnect(); sources.delete(s); cleanup?.();
        if (closing && !sources.size) {
          graph.forEach(n => n.disconnect());
          if (--sessions === 0) limit.disconnect();
        }
      };
      s.start(t, offset);
      if (!s.loop) s.stop(t + duration);
    }
    beds.forEach((b, i) => play(b, now, merge, i));
    window.panningModel = 'HRTF';
    place(window, -1.05, 2, 1.2, now);
    breeze.gain.value = 0;
    shade.connect(breeze).connect(window).connect(hp);
    play(wind, now, shade);

    // The glow: noise narrowed until it is almost a tone, each voice at its own place round the head.
    fog.normalize = false; fog.buffer = mist;
    depth.connect(hp); depth.connect(fog).connect(hp);
    const voices = [[110, 2.6], [164.8, -1.9], [220, -.6], [246.9, 1.3], [329.6, .4], [493.9, -2.7]].map(([hz, angle], i) => {
      const f = filter('bandpass', hz, 48), g = ctx.createGain(), p = ctx.createPanner();
      p.panningModel = 'HRTF'; place(p, angle, 2.4, i % 2 ? .9 : -.2, now);
      g.gain.value = 0; f.connect(g).connect(p).connect(depth);
      graph.push(f, g, p);
      play(white, now, f, 0, Infinity, noise(0, 3));
      return { g, peak: GLOW * Math.sqrt(220 / hz) / Math.sqrt(1 + i * .22), next: now + i * 4.5 + room(.2, 2) };
    });
    function breathe(until) {
      for (const v of voices) {
        while (v.next <= until) {
          const a = Math.max(v.next, ctx.currentTime + .01), top = a + room(7, 11), b = top + room(9, 15);
          v.g.gain.setValueAtTime(0, a).linearRampToValueAtTime(v.peak * room(.6, 1), top).linearRampToValueAtTime(0, b);
          v.next = b + room(1, 9);
        }
      }
    }

    // Reuse a position only after the previous gesture has died away.
    function at(t, angle, distance, height, rand) {
      let lane = lanes.find(l => l.free < t && l.p.positionX);
      if (!lane) {
        const p = ctx.createPanner(), send = ctx.createGain();
        p.panningModel = 'HRTF'; p.refDistance = 2; p.rolloffFactor = .46;
        p.connect(hp); p.connect(send).connect(verb);
        lane = { p, send, count: 0 };
        lanes.push(lane);
      }
      const { p, send } = lane;
      place(p, angle, distance, height, t);
      send.gain.setValueAtTime(.17 + .065 * distance, t);
      function release() {
        if (--lane.count) return;
        p.disconnect(); send.disconnect(); lanes.splice(lanes.indexOf(lane), 1);
      }
      return (delay, dur, hz, level, attack = .18, q = .85, end = hz) => {
        const a = t + delay, b = a + dur;
        const f = filter('bandpass', hz, q), g = ctx.createGain();
        f.frequency.setValueAtTime(hz, a).exponentialRampToValueAtTime(end, b);
        // Compensate for the bandwidth of a white-noise bandpass.
        const alpha = Math.sin(2 * Math.PI * hz / rate) / (2 * q);
        const peak = .6 * level * Math.sqrt(3 * (1 + alpha) / alpha);
        g.gain.setValueAtTime(0, a).linearRampToValueAtTime(peak, a + dur * attack)
          .exponentialRampToValueAtTime(peak * .025, b - .004).linearRampToValueAtTime(0, b);
        f.connect(g).connect(p);
        lane.count++;
        lane.free = Math.max(lane.free || 0, b + .12);
        play(white, a, f, 0, dur, rand(0, white.duration - dur), () => {
          f.disconnect(); g.disconnect(); release();
        });
      };
    }
    let previous = -1, next = now + room(12, 24), gust = now + room(10, 30);
    // A page, a few loose sheets, a pencil: what one quiet reader at the next table does.
    function gesture(t) {
      const k = previous < 0 ? 0 : (previous + 1 + Math.floor(room(0, 2))) % 3;
      previous = k;
      const grain = at(t, room(-2.2, 2.2), room(4.5, 7), -.35, room);
      if (k < 2) {
        const sheets = k ? 2 : 1;
        grain(0, .22, 1100, .007, .4, .7, 1900);
        for (let i = 0; i < sheets; i++) {
          const a = .15 + i * .42, span = room(.42, .62);
          grain(a, span, 700, .012, .5, .65, 1600);
          for (let j = 0; j < 6; j++) {
            const u = (j + room()) / 6;
            grain(a + span * u, room(.05, .11), room(1400, 3000), room(.002, .005), .35);
          }
          grain(a + span, .2, 430, .01, .2, .7, 270);
        }
      } else {
        for (let a = 0; a < 1.1; a += room(.12, .24)) {
          grain(a, room(.08, .17), room(1200, 2200), room(.004, .008), .42, 1, room(900, 2400));
        }
      }
    }
    function advance(until) {
      breathe(until);
      const floor = ctx.currentTime + .005;
      if (next < floor) next = floor + room(1, 5);
      if (gust < floor) gust = floor + room(1, 5);
      while (Math.min(next, gust) <= until) {
        if (next <= gust) {
          gesture(next); next += room(45, 90);
        } else {
          const mid = gust + room(3, 5), end = mid + room(4, 8);
          breeze.gain.setValueAtTime(0, gust).linearRampToValueAtTime(room(3, 5), mid)
            .linearRampToValueAtTime(0, end);
          shade.frequency.setValueAtTime(290, gust).linearRampToValueAtTime(room(710, 1230), mid)
            .linearRampToValueAtTime(290, end);
          gust += room(60, 120);
        }
      }
    }
    let turned = now, last = now, rest = now, travel = 0, threshold = gait(1800, 3200);
    function scroll(direction, speed, progress) {
      const t = ctx.currentTime, dt = Math.min(.12, t - last);
      last = t;
      if (t > turned + 1) { turned = t; depth.frequency.setTargetAtTime(1100 - 650 * progress, t, 3); }   // deeper in the page, deeper in the room
      if (t < rest || !speed) return;
      travel += Math.abs(speed) * dt;
      if (t < now + 4 || travel < threshold) return;
      travel = 0; threshold = gait(1800, 3200);
      const n = Math.floor(gait(2, 5)), pace = gait(.62, .8);
      let beat = t + .04;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - .5;
        const angle = .76 + (2 * Math.PI - 1.52) * progress + direction * u * .55;
        const step = at(beat, angle, 9.5 + direction * u * 2.5, -1.45, gait);
        const v = gait(.83, 1.09) * (i % 2 ? .92 : 1);
        step(0, .19, gait(150, 200), .02 * v, .22, .78, 120);
        step(.026, .32, gait(92, 125), .013 * v, .2, 1.35);
        step(gait(.105, .17), .21, gait(300, 460), .01 * v, .26, .72, 210);
        step(.18, .16, gait(700, 1100), .003 * v, .35);
        rest = beat + 24;
        beat += pace * gait(.92, 1.08);
      }
    }
    function stop(seconds) {
      active = null; closing = true;
      const t = ctx.currentTime, end = t + Math.max(.02, seconds);
      const gain = master.gain;
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(t);
      else {
        gain.cancelScheduledValues(t);
        gain.setValueAtTime(Math.min(1, (t - now) / rise), t);
      }
      gain.linearRampToValueAtTime(0, end);
      for (const param of [breeze.gain, shade.frequency]) {
        if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t);
        else param.cancelScheduledValues(end);
      }
      for (const [s, [a, b]] of sources) {
        if (a > t) s.stop(t);
        else if (b > end) s.stop(end);
      }
    }
    active = { advance, scroll, stop };
  }
  return {
    start,
    stop(fade = 1.5) { active?.stop(fade); },
    scroll(direction, speed, progress) { active?.scroll(direction, speed, progress); },
    advance(untilTime) { active?.advance(untilTime); }
  };
}
