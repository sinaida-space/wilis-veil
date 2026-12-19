// The gramophone: a page in the menu, also reached from the clef in the orchestra pit. Every theme transcribed from the 1841 score, played
// by the orchestra on a worn record (the "Vinyl and stardust, orchestra" arrangement of js/sound-lab.js).
// When opened inside the site shell, playback runs on parent WVShellAudio.player so navigating keeps the record spinning;
// when opened directly, a local Lab player handles playback.
// Reduced motion: the record stays still and the arm jumps.

import { soundControl, readVolume } from './sound-ui.js';
import { GRAMOPHONE_TRACKS, getLab, loadSound } from './sound-load.js';

const cv = document.getElementById('disc'), list = document.getElementById('tracks'), btn = document.getElementById('needle'), now = document.getElementById('now');
const prevBtn = document.getElementById('gr-prev'), nextBtn = document.getElementById('gr-next');
const timeEl = document.getElementById('gr-time'), barEl = document.getElementById('gr-bar');
const recVolEl = document.getElementById('rec-vol'), recVolVal = document.getElementById('rec-vol-val');
const condBtns = [...document.querySelectorAll('[data-cond]')];
const rpmBtns = [...document.querySelectorAll('[data-rpm]')];
const arrBtns = [...document.querySelectorAll('[data-arr]')];
const actBtns = [...document.querySelectorAll('[data-act]')];
const loopBtn = document.getElementById('gr-loop');
const dockBtn = document.getElementById('gr-dock');
const deckModeEl = document.getElementById('gr-deck-mode');
const needleTxt = document.getElementById('needle-t');
const needleEl = document.getElementById('gr-needle'), needleVal = document.getElementById('gr-needle-val');
const clicksEl = document.getElementById('gr-clicks'), clicksVal = document.getElementById('gr-clicks-val');

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ARR = 'orch';
const fmtTime = (sec) => { const s = Math.max(0, Math.floor(sec || 0)), m = Math.floor(s / 60), r = s % 60; return `${m}:${r < 10 ? '0' : ''}${r}`; };

const shellAudio = (() => {
  try { return window.parent && window.parent !== window && window.parent.WVShellAudio ? window.parent.WVShellAudio : null; }
  catch (e) { return null; }
})();

function createLocalPlayer() {
  const tracks = GRAMOPHONE_TRACKS;

  const mobileMq = matchMedia('(pointer: coarse), (max-width: 720px)');
  const mobileCap = () => (mobileMq.matches ? 0.7 : 1.0);
  let siteVol = readVolume(), recVol = 0.85, muted = false;
  try { const rv = parseFloat(localStorage.getItem('wv-rec-vol')); if (rv >= 0 && rv <= 1) recVol = rv; } catch (e) { /* storage unavailable */ }
  let index = -1, playing = false, handle = null, startedAt = 0, elapsed = 0, duration = 0, nextTimer = 0, tickTimer = 0;
  let rpm = 33, arr = ARR, loop = false, actMode = null;
  let condition = 'worn', needle = 0.55, clicks = 0.35, dropSeq = 0;
  const subs = new Set();

  const getState = () => {
    const L = getLab();
    const v = L && L.getVinylState ? L.getVinylState() : { condition, needle, clicks };
    const elap = playing ? Math.min(duration, (performance.now() - startedAt) / 1000) : elapsed;
    return { playing, index, track: index >= 0 ? tracks[index] || null : null, elapsed: elap, duration, progress: duration > 0 ? Math.min(1, elap / duration) : 0, recVol, rpm, arr, loop, actMode, ...v, active: index >= 0 };
  };
  const applyVinyl = (L) => {
    if (!L) return;
    if (L.setCondition) L.setCondition(condition);
    if (L.setNeedle) L.setNeedle(needle);
    if (L.setClicks) L.setClicks(clicks);
  };
  const syncLab = () => {
    const L = getLab();
    if (!L) return;
    L.setUser(muted ? 0 : 1);
    if (playing) L.volume(0.65 * siteVol * recVol * mobileCap(), 0.08);
  };
  const notify = () => {
    const st = getState();
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = st.playing ? 'playing' : (st.active ? 'paused' : 'none');
        if (st.track && typeof MediaMetadata === 'function') {
          navigator.mediaSession.metadata = new MediaMetadata({ title: st.track.title, artist: 'Adolphe Adam · Wili’s Veil', album: `Giselle (1841) · ${st.arr === 'piano' ? 'Piano' : 'Orchestra'} · ${st.rpm} rpm` });
        }
        navigator.mediaSession.setActionHandler('play', () => { if (!playing) toggle(); });
        navigator.mediaSession.setActionHandler('pause', () => { if (playing) pause(); });
        navigator.mediaSession.setActionHandler('previoustrack', prev);
        navigator.mediaSession.setActionHandler('nexttrack', next);
        navigator.mediaSession.setActionHandler('stop', stop);
      } catch (e) { /* mediaSession unsupported */ }
    }
    subs.forEach((fn) => fn(st));
  };

  function drop(i = 0, keepAct = false) {
    const idx = ((Number(i) || 0) % tracks.length + tracks.length) % tracks.length;
    if (!keepAct && actMode && tracks[idx].act !== actMode) actMode = null;
    const seq = ++dropSeq;
    clearTimeout(nextTimer); clearInterval(tickTimer);
    const L0 = getLab();
    if (handle && L0) L0.stopAll();
    handle = null;
    playing = true; index = idx; muted = false;
    const startWith = (L) => {
      if (!L || seq !== dropSeq || !playing) return;
      applyVinyl(L);
      L.init(); syncLab();
      handle = L.arrange(tracks[idx].k, arr, { rpm });
      duration = handle.end || 60; startedAt = performance.now(); elapsed = 0;
      tickTimer = setInterval(notify, 250);
      nextTimer = setTimeout(() => {
        if (loop) drop(index, true);
        else if (actMode) {
          const nextInAct = tracks.findIndex((t, n) => n > index && t.act === actMode);
          if (nextInAct >= 0) drop(nextInAct, true);
          else { actMode = null; stop(); }
        } else if (index + 1 < tracks.length) drop(index + 1);
        else stop();
      }, duration * 1000 + 600);
      notify();
    };
    if (L0) startWith(L0);
    else { notify(); loadSound({ lab: true }).then(({ Lab: L }) => startWith(L), () => { if (seq === dropSeq) stop(); }); }
  }
  function pause() {
    if (!playing) return;
    dropSeq++;
    clearTimeout(nextTimer); clearInterval(tickTimer);
    elapsed = 0;
    const L = getLab();
    if (handle && L) L.stopAll(); handle = null; playing = false;
    notify();
  }
  function stop() {
    dropSeq++;
    clearTimeout(nextTimer); clearInterval(tickTimer);
    const L = getLab();
    if (handle && L) L.stopAll(); handle = null; playing = false; index = -1; elapsed = 0; duration = 0;
    notify();
  }
  function toggle() { if (playing) pause(); else if (index >= 0) drop(index); else drop(0); }
  function next() { drop(index >= 0 ? (index + 1) % tracks.length : 0); }
  function prev() { drop(index > 0 ? index - 1 : tracks.length - 1); }
  function setRecVol(v) { recVol = Math.min(1, Math.max(0, +v || 0)); try { localStorage.setItem('wv-rec-vol', String(recVol)); } catch (e) { /* storage unavailable */ } syncLab(); notify(); }
  function setCondition(m) { condition = m; const L = getLab(); if (L && L.setCondition) L.setCondition(m); notify(); }
  function setNeedle(v) { needle = Math.min(1, Math.max(0, +v || 0)); const L = getLab(); if (L && L.setNeedle) L.setNeedle(needle); notify(); }
  function setClicks(v) { clicks = Math.min(1, Math.max(0, +v || 0)); const L = getLab(); if (L && L.setClicks) L.setClicks(clicks); notify(); }
  function setRpm(r) { const v = Number(r); if (v !== 33 && v !== 45 && v !== 78) return; rpm = v; if (playing && index >= 0) drop(index, true); else notify(); }
  function setArr(a) { if (a !== 'orch' && a !== 'piano') return; arr = a; if (playing && index >= 0) drop(index, true); else notify(); }
  function setLoop(on) { loop = !!on; notify(); }
  function playAct(act) {
    if (act !== 'act1' && act !== 'act2') { actMode = null; notify(); return; }
    if (actMode === act && playing) { actMode = null; notify(); return; }
    actMode = act;
    const first = tracks.findIndex((t) => t.act === act);
    if (first >= 0) drop(first, true);
    else { actMode = null; notify(); }
  }
  function setSite(v, m) { if (typeof v === 'number') siteVol = v; if (typeof m === 'boolean') muted = m; syncLab(); }
  function subscribe(fn) { subs.add(fn); fn(getState()); return () => subs.delete(fn); }
  mobileMq.addEventListener('change', syncLab);

  return { tracks, isPlaying: () => playing, getState, drop, toggle, pause, next, prev, stop, setRecVol, setCondition, setNeedle, setClicks, setRpm, setArr, setLoop, playAct, subscribe, _setSite: setSite };
}

const player = (shellAudio && shellAudio.player) ? shellAudio.player : createLocalPlayer();
const tracks = player.tracks;

list.innerHTML = tracks.map((t, i) => `<li><button type="button" data-i="${i}" aria-pressed="false"><span class="gr-no" aria-hidden="true"></span><span class="gr-t">${t.title}</span><span class="gr-sub">${t.sub}</span></button></li>`).join('');

const RED = getComputedStyle(document.documentElement).getPropertyValue('--tint-auditorium').trim() || '#b5736a';
let W = 0, R = 0, cx = 0, cy = 0, disc = null, ang = 0, spinVel = 0, armR = 0, last = 0, raf = 0;
let arm = null;                                     // the arm as drawn: [x1, y1, x2, y2] in canvas pixels
const GROOVE = [0.38, 0.96];                        // the grooved band, as fractions of the radius
const band = (i) => { const w = (GROOVE[1] - GROOVE[0]) / tracks.length; return [GROOVE[1] - i * w, GROOVE[1] - (i + 1) * w + 0.012]; };
function kick() { if (!raf && !document.hidden && disc) raf = requestAnimationFrame(frame); }

let curState = player.getState();

function syncRange(el, valPct) {
  if (!el) return;
  if (document.activeElement !== el) el.value = String(Math.round(valPct));
  el.style.setProperty('--v', `${valPct}%`);
}

function renderState(st) {
  curState = st;
  const activeIdx = st.playing ? st.index : -1;
  list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === st.index && st.playing)));
  if (needleTxt) needleTxt.textContent = st.playing ? 'Pause' : 'Drop the needle';
  else btn.textContent = st.playing ? 'Pause' : 'Drop the needle';
  btn.setAttribute('aria-pressed', String(st.playing));
  if (dockBtn) dockBtn.setAttribute('aria-pressed', String(!!st.active));
  if (deckModeEl) deckModeEl.textContent = `${st.rpm || 33} rpm · ${st.arr === 'piano' ? 'Piano' : 'Orchestra'}`;
  now.textContent = st.index < 0 ? '' : `${st.playing ? 'Now playing' : 'Paused'}: ${tracks[st.index].title}`;
  if (timeEl) timeEl.textContent = `${fmtTime(st.elapsed)} / ${fmtTime(st.duration)}`;
  if (barEl) barEl.style.setProperty('--p', `${(st.progress * 100).toFixed(2)}%`);
  const rvPct = st.recVol * 100;
  syncRange(recVolEl, rvPct);
  if (recVolVal) recVolVal.textContent = `${Math.round(rvPct)}%`;
  condBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cond === st.condition)));
  rpmBtns.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.rpm) === (st.rpm || 33))));
  arrBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.arr === (st.arr || 'orch'))));
  actBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.act === st.actMode)));
  if (loopBtn) loopBtn.setAttribute('aria-pressed', String(!!st.loop));
  const nPct = st.needle * 100, cPct = st.clicks * 100;
  syncRange(needleEl, nPct);
  if (needleVal) needleVal.textContent = String(Math.round(nPct));
  syncRange(clicksEl, cPct);
  if (clicksVal) clicksVal.textContent = String(Math.round(cPct));
  if (activeIdx >= 0 || st.index >= 0) kick();
  kick();
}

const unsub = player.subscribe(renderState);
addEventListener('pagehide', unsub, { once: true });

list.addEventListener('click', (e) => {
  const b = e.target.closest('[data-i]');
  if (!b) return;
  const i = +b.dataset.i;
  if (i === curState.index && curState.playing) player.pause();
  else player.drop(i);
});
btn.addEventListener('click', () => player.toggle());
if (prevBtn) prevBtn.addEventListener('click', () => player.prev());
if (nextBtn) nextBtn.addEventListener('click', () => player.next());
if (recVolEl) recVolEl.addEventListener('input', () => player.setRecVol(recVolEl.value / 100));
condBtns.forEach((b) => b.addEventListener('click', () => player.setCondition(b.dataset.cond)));
rpmBtns.forEach((b) => b.addEventListener('click', () => player.setRpm && player.setRpm(Number(b.dataset.rpm))));
arrBtns.forEach((b) => b.addEventListener('click', () => player.setArr && player.setArr(b.dataset.arr)));
actBtns.forEach((b) => b.addEventListener('click', () => player.playAct && player.playAct(b.dataset.act)));
if (loopBtn) loopBtn.addEventListener('click', () => player.setLoop && player.setLoop(!curState.loop));
if (dockBtn) dockBtn.addEventListener('click', () => {
  if (!curState.playing) player.toggle();
});
if (needleEl) needleEl.addEventListener('input', () => player.setNeedle(needleEl.value / 100));
if (clicksEl) clicksEl.addEventListener('input', () => player.setClicks(clicksEl.value / 100));

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest && e.target.closest('input, textarea, select')) return;
  if (e.code === 'Space') {
    if (e.target.closest && e.target.closest('button, a[href]')) return;
    e.preventDefault(); player.toggle();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault(); player.prev();
  } else if (e.key === 'ArrowRight') {
    e.preventDefault(); player.next();
  } else if (e.key === 'm' || e.key === 'M') {
    player.toggle();
  }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

// ---- the record ----

function render() {                                 // the grooves and the label, once per size
  const dpr = Math.min(2, devicePixelRatio || 1), css = cv.clientWidth;
  W = Math.round(css * dpr); cv.width = cv.height = W; R = W * 0.4; cx = W * 0.44; cy = W * 0.5;
  disc = document.createElement('canvas'); disc.width = disc.height = Math.ceil(R * 2 + 4);
  const g = disc.getContext('2d'), o = disc.width / 2;
  g.fillStyle = '#0c0c0d'; g.beginPath(); g.arc(o, o, R, 0, Math.PI * 2); g.fill();
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const gaps = tracks.map((_, i) => band(i)[1]);
  for (let r = GROOVE[0] * R; r < GROOVE[1] * R; r += 1.3 * dpr) {
    const gap = gaps.some((x) => Math.abs(r / R - x + 0.006) < 0.006);   // the smooth lead-in between tracks
    g.strokeStyle = `rgba(207, 204, 197,${gap ? 0.015 : 0.03 + rnd() * 0.06})`; g.lineWidth = 0.6 * dpr;
    g.beginPath(); g.arc(o, o, r, 0, Math.PI * 2); g.stroke();
  }
  for (let k = 0; k < 40; k++) {                    // dust and wear: short scratches that turn with the record
    const a = rnd() * Math.PI * 2, r = (GROOVE[0] + rnd() * (GROOVE[1] - GROOVE[0])) * R, l = 0.02 + rnd() * 0.12;
    g.strokeStyle = `rgba(207, 204, 197,${0.05 + rnd() * 0.08})`; g.beginPath(); g.arc(o, o, r, a, a + l); g.stroke();
  }
  g.fillStyle = RED; g.beginPath(); g.arc(o, o, R * 0.33, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(R * 0.062)}px "Geist Pixel", monospace`; g.fillText('WILI’S VEIL', o, o - R * 0.15);
  g.font = `${Math.round(R * 0.04)}px "Geist Pixel", monospace`; g.fillText('ADAM · GISELLE · 1841', o, o + R * 0.15);
  g.beginPath(); g.arc(o, o, R * 0.022, 0, Math.PI * 2); g.fill();   // the spindle hole
  armR = armR || R * 1.14;
  cancelAnimationFrame(raf); last = 0; frame(performance.now());   // draw at once; the loop picks up from there
}

function frame(t) {
  raf = 0; const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
  const st = player.getState();
  const playing = st.playing, hasTrack = st.index >= 0, still = calm();
  const targetRpm = st.rpm === 45 ? 45 : st.rpm === 78 ? 78 : 100 / 3;
  const targetVel = playing && !still ? Math.PI * 2 * (targetRpm / 60) : 0;
  if (still) spinVel = 0;
  else {
    spinVel += (targetVel - spinVel) * Math.min(1, dt * (playing ? 5 : 2.2));
    if (!playing && Math.abs(spinVel) < 0.02) spinVel = 0;
    ang += dt * spinVel;
  }
  const [ro, ri] = hasTrack ? band(st.index) : [1.14, 1.14];
  const want = hasTrack ? (ro + (ri - ro) * st.progress) * R : R * 1.14;
  armR = still ? want : armR + (want - armR) * Math.min(1, dt * 3);
  const c = cv.getContext('2d'); c.clearRect(0, 0, W, W);
  c.save(); c.translate(cx, cy); c.rotate(ang); c.drawImage(disc, -disc.width / 2, -disc.height / 2); c.restore();
  if (c.createConicGradient) {                      // the sheen stays where the light is while the record turns
    const s = c.createConicGradient(-0.6, cx, cy);
    s.addColorStop(0, 'rgba(207, 204, 197,0)'); s.addColorStop(0.06, 'rgba(207, 204, 197,0.07)'); s.addColorStop(0.13, 'rgba(207, 204, 197,0)');
    s.addColorStop(0.5, 'rgba(207, 204, 197,0)'); s.addColorStop(0.56, 'rgba(207, 204, 197,0.05)'); s.addColorStop(0.63, 'rgba(207, 204, 197,0)'); s.addColorStop(1, 'rgba(207, 204, 197,0)');
    c.fillStyle = s; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.arc(cx, cy, R * 0.33, 0, Math.PI * 2, true); c.fill();
  }
  // The tone arm: a fixed pivot; the needle sits where the arm's circle crosses the groove's circle.
  const px = W * 0.93, py = W * 0.14, L = Math.hypot(px - cx, py - cy) * 0.98;
  const d = Math.hypot(px - cx, py - cy), a = (armR * armR - L * L + d * d) / (2 * d), h = Math.sqrt(Math.max(0, armR * armR - a * a));
  const ux = (px - cx) / d, uy = (py - cy) / d, nx = cx + ux * a - uy * h, ny = cy + uy * a + ux * h;   // the crossing on the pivot's side, over the right of the record
  const dpr = W / cv.clientWidth;
  c.strokeStyle = '#cfccc5'; c.lineWidth = 2 * dpr; c.lineCap = 'round';
  const bx = px - (nx - px) * 0.18, by = py - (ny - py) * 0.18;
  arm = [bx, by, nx, ny];
  c.beginPath(); c.moveTo(bx, by); c.lineTo(nx, ny); c.stroke();
  c.fillStyle = '#cfccc5'; c.beginPath(); c.arc(bx, by, 7 * dpr, 0, Math.PI * 2); c.fill();   // the counterweight
  c.beginPath(); c.arc(px, py, 4 * dpr, 0, Math.PI * 2); c.fill();
  c.save(); c.translate(nx, ny); c.rotate(Math.atan2(ny - py, nx - px) + 0.4); c.fillRect(-3 * dpr, -6 * dpr, 16 * dpr, 12 * dpr); c.restore();   // the head shell
  if ((playing && !still) || spinVel > 0.02 || Math.abs(armR - want) > 0.5) kick();
}

new ResizeObserver(() => render()).observe(cv);

// A tap or click on the tone arm drops the needle on the record, or lifts it.
function onArm(e) {
  if (!arm) return false;
  const r = cv.getBoundingClientRect(), k = W / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
  const [x1, y1, x2, y2] = arm, dx = x2 - x1, dy = y2 - y1;
  const s = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (x1 + s * dx), y - (y1 + s * dy)) < 22 * k;   // a finger-wide reach round the arm
}
cv.addEventListener('pointermove', (e) => { cv.style.cursor = onArm(e) ? 'pointer' : ''; });
cv.addEventListener('click', (e) => { if (onArm(e)) player.toggle(); });
document.fonts && document.fonts.load('16px "Geist Pixel"').then(render, render);

// The speaker and the volume line in the top bar, wired to shell master audio when framed or local fallback when standalone.
{
  let muted = shellAudio ? shellAudio.getMuted() : false;
  const ctl = soundControl({
    on: !muted,
    onToggle: () => {
      muted = !muted;
      if (shellAudio) shellAudio.setMuted(muted);
      else if (player._setSite) player._setSite(undefined, muted);
      ctl.show(!muted);
    },
    onVolume: (v) => {
      if (muted) muted = false;
      if (shellAudio) { shellAudio.setSiteVolume(v); if (v > 0 && shellAudio.getMuted()) shellAudio.setMuted(false); }
      else if (player._setSite) player._setSite(v, muted);
      ctl.show(true);
    },
  });
  const bar = document.querySelector('.wv-r'); if (bar) bar.prepend(ctl.el);
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
