// The sound control of the top bar on every page, as on the home page (js/nav-g.js): a speaker that turns the sound
// off and on, and a volume line beside it, as on a phone. The level is shared by every page ('wv-nav-vol').
// The page wires it to its own sound engine through onToggle (the speaker) and onVolume (the line, 0..1).
import { soundChosen } from './sound-load.js';

const SPK = '<path class="spk" d="M3.5 9.5h3.5l5-4v13l-5-4H3.5z"/>';

function getGate() {
  try {
    if (window.parent && window.parent !== window && window.parent.WVGate) return window.parent.WVGate;
  } catch (e) { /* frame access unavailable */ }
  return window.WVGate || null;
}

export function readVolume() {
  try {
    if (window.parent && window.parent !== window && window.parent.WVShellAudio) {
      return window.parent.WVShellAudio.getSiteVolume();
    }
  } catch (e) { /* frame access unavailable */ }
  try { const v = parseFloat(localStorage.getItem('wv-nav-vol')); if (v >= 0 && v <= 1) return v; } catch (e) { /* storage unavailable */ }
  return 0.35;
}

export function soundControl({ on = false, onToggle, onVolume }) {
  const el = document.createElement('div');
  el.className = 'wv-snd';
  el.innerHTML = `<button type="button" class="wv-spk" aria-pressed="false" aria-label="Sound off"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${SPK}<path class="x" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg></button><input class="wv-vol" type="range" min="0" max="100" step="1" aria-label="Volume"><svg class="wv-loud" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${SPK}<path d="M15 10a3 3 0 0 1 0 4M17.5 7.5a6.5 6.5 0 0 1 0 9M20 5a10 10 0 0 1 0 14"/></svg>`;
  const btn = el.querySelector('.wv-spk'), line = el.querySelector('.wv-vol');
  let vol = readVolume(), isOn = on;
  function show(nowOn = isOn) {
    isOn = nowOn;
    const audible = isOn && vol > 0;
    btn.setAttribute('aria-pressed', String(audible)); btn.setAttribute('aria-label', audible ? 'Sound on' : 'Sound off');
    btn.classList.toggle('off', !audible);
    line.value = String(Math.round(vol * 100)); line.style.setProperty('--v', `${vol * 100}%`);
  }
  btn.addEventListener('click', () => {
    const nextOn = !isOn;
    if (nextOn) soundChosen();
    const g = getGate();
    if (g && typeof g.pending === 'function' && g.pending() && typeof g.answer === 'function') {
      g.answer(nextOn ? 'on' : 'off');
    }
    if (onToggle) onToggle();
  });
  line.addEventListener('input', () => {
    vol = line.value / 100;
    if (vol > 0) soundChosen();
    const g = getGate();
    if (g && typeof g.pending === 'function' && g.pending() && typeof g.answer === 'function') {
      g.answer(vol > 0 ? 'on' : 'off');
    }
    try { localStorage.setItem('wv-nav-vol', String(vol)); } catch (e) { /* storage unavailable */ }
    if (onVolume) onVolume(vol);
    show();
  });
  show();
  addEventListener('wv-audio-master', (e) => {
    const d = e.detail || {};
    if (typeof d.vol === 'number') vol = d.vol;
    if (typeof d.muted === 'boolean') isOn = !d.muted;
    show(isOn);
  });
  return { el, btn, show, volume: () => vol,
    setVolume(v) { vol = v; try { localStorage.setItem('wv-nav-vol', String(v)); } catch (e) { /* storage unavailable */ } show(); } };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
