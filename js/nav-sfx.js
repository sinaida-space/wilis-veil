// Small sounds for the index, synthesised here like the rest of the site's sound (no recordings): a pizzicato when a
// room's name is touched, a different string for every room, and the rustle of tulle when a figure rises or the veil
// gathers. Silent until the reader has turned the sound on in the top line, and as loud as its volume line says.

// A pentatonic on A, low to high: any two of its notes sound well together.
const NOTES = [220, 246.94, 277.18, 329.63, 369.99, 440, 493.88];

export function createSfx({ level }) {
  let ac = null, noise = null, last = 0;
  function ctx() {
    const v = level(); if (!(v > 0)) return null;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ac = new AC();
      // two seconds of white noise, the stuff the tulle is made of
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  // A plucked string: a bright attack that darkens as it dies away.
  function pluck(i, soft = 1) {
    const a = ctx(); if (!a) return;
    const now = a.currentTime; if (now - last < 0.06) return; last = now;
    const f = NOTES[((i % NOTES.length) + NOTES.length) % NOTES.length], out = a.createGain(), lp = a.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 8, now); lp.frequency.exponentialRampToValueAtTime(f * 1.5, now + 0.3);
    out.gain.setValueAtTime(0.0001, now); out.gain.exponentialRampToValueAtTime(0.22 * soft * level(), now + 0.004); out.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    for (const [mul, g] of [[1, 1], [2, 0.35], [3, 0.12]]) {
      const o = a.createOscillator(), og = a.createGain(); o.type = 'triangle'; o.frequency.value = f * mul; og.gain.value = g;
      o.connect(og).connect(lp); o.start(now); o.stop(now + 0.5);
    }
    lp.connect(out).connect(a.destination);
  }
  // Tulle: high noise that swells and falls away, as a skirt passes.
  function rustle(dur = 0.7, amount = 1) {
    const a = ctx(); if (!a) return;
    const now = a.currentTime, src = a.createBufferSource(), bp = a.createBiquadFilter(), out = a.createGain();
    src.buffer = noise; src.playbackRate.value = 0.8 + Math.random() * 0.4;
    bp.type = 'bandpass'; bp.Q.value = 0.7; bp.frequency.setValueAtTime(2600, now); bp.frequency.linearRampToValueAtTime(5200, now + dur * 0.6);
    out.gain.setValueAtTime(0.0001, now); out.gain.linearRampToValueAtTime(0.05 * amount * level(), now + dur * 0.4); out.gain.linearRampToValueAtTime(0.0001, now + dur);
    src.connect(bp).connect(out).connect(a.destination);
    src.start(now, Math.random()); src.stop(now + dur + 0.05);
  }
  return { pluck, rustle };
}
// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
