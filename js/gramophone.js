// The gramophone: a page in the menu, also reached from the clef in the orchestra pit. Every theme transcribed from the 1841 score, played
// by the orchestra on a worn record (the "Vinyl and stardust, orchestra" arrangement of js/sound-lab.js).
// When opened inside the site shell, playback runs on parent WVShellAudio.player so navigating keeps the record spinning;
// when opened directly, a local Lab player handles playback.
// Each ring of the record carries the notes of its theme (js/gramophone-score.js); they light as they sound.
// Reduced motion: the record stays still and the arm jumps.

import { armReady, drawTonearm } from './tonearm.js';
import { LABEL, CUT, dice, ring, printVinyl, reflectVinyl, metal } from './vinyl.js';
import { mountAir } from './air.js';
import { soundControl, readVolume } from './sound-ui.js';
import { GRAMOPHONE_TRACKS, getLab, loadSound } from './sound-load.js';
import { phrase, beatAt, miniScore, fullScore } from './gramophone-score.js';

const cv = document.getElementById('disc'), list = document.getElementById('tracks'), btn = document.getElementById('needle'), now = document.getElementById('now');
const prevBtn = document.getElementById('gr-prev'), nextBtn = document.getElementById('gr-next');
const timeEl = document.getElementById('gr-time'), barEl = document.getElementById('gr-bar');
const recVolEl = document.getElementById('rec-vol'), recVolVal = document.getElementById('rec-vol-val');
const condBtns = [...document.querySelectorAll('[data-cond]')];
const rpmBtns = [...document.querySelectorAll('[data-rpm]')];
const arrBtns = [...document.querySelectorAll('[data-arr]')];
const actBtns = [...document.querySelectorAll('[data-act]')];
const loopBtn = document.getElementById('gr-loop');
const deckModeEl = document.getElementById('gr-deck-mode');
const needleTxt = document.getElementById('needle-t');
const needleEl = document.getElementById('gr-needle'), needleVal = document.getElementById('gr-needle-val');
const clicksEl = document.getElementById('gr-clicks'), clicksVal = document.getElementById('gr-clicks-val');

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const calm = () => reducedMotion.matches;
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
if (shellAudio?.player) document.querySelector('.gr-dock-note').hidden = false;

const ACT = { act1: 'Act\u00a0I', act2: 'Act\u00a0II' };
list.innerHTML = tracks.map((t, i) => `<li data-in="${t.act}">${i && tracks[i - 1].act === t.act ? '' : `<span class="gr-act" aria-hidden="true">${ACT[t.act]}</span>`}<button type="button" id="theme-${t.k}" data-i="${i}" aria-pressed="false"><span class="gr-no" aria-hidden="true"></span><span class="gr-t">${t.title}</span><span class="gr-sub">${t.sub}</span>${miniScore(t.k)}</button></li>`).join('');

// ---- the record ----
// Every band is a theme. Point to one to see the phrase around its groove.
// The still parts are drawn once per size; a frame only turns them, moves the arm and lights the ring in play.

const css = getComputedStyle(document.documentElement);
const token = (name, or) => css.getPropertyValue(name).trim() || or;
const RED = token('--tint-auditorium', '#859cb4'), TINT = { act1: token('--tint-act1', '#c9a46c'), act2: token('--tint-act2', '#8fa5c2') };
const PAPER = token('--paper', '#e3edf7'), TAU = Math.PI * 2, TOP = -Math.PI / 2;
const paper = (a) => `rgba(227, 237, 247,${a})`;

const PLATTER = 1.028, SIDE_GAP = 0.007; // Smooth ring between Act I and Act II.
const act2 = tracks.findIndex((t) => t.act === 'act2'), RING = (CUT[1] - CUT[0] - SIDE_GAP) / tracks.length;
const band = (i) => { const o = CUT[1] - i * RING - (act2 > 0 && i >= act2 ? SIDE_GAP : 0); return [o, o - RING]; };
const chosenIndex = () => Math.max(0, player.getState().index);
const groove = (i) => band(i)[0] - RING * 0.15;
mountAir(document.querySelector('.gr-rec .air'), 'vinyl');
let W = 0, R = 0, cx = 0, cy = 0, px = 0, py = 0, armL = 0, u = 1;   // u: one line of the drawing, in canvas pixels
let face = null, disc = null, sheen = null, worn = '';
let ang = 0, spinVel = 0, armR = 0, lift = 1, lamp = 0, lampTo = 0, last = 0, raf = 0;
let arm = null;                                     // tail, elbow and stylus in canvas pixels
let shown = true, stripShown = true, hover = -1;
const strip = document.getElementById('gr-score');   // the notes of the theme on the needle, as drawn under its name
function kick() { if (!raf && !document.hidden && (shown || stripShown) && disc) raf = requestAnimationFrame(frame); }

const sheet = (size) => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
// The notes of theme i along its ring, in the record's own coordinates (its centre at 0, 0).
function notesOf(g, i, each) {
  const p = phrase(tracks[i].k); if (!p) return;
  const [ro, ri] = band(i), inner = ri + (ro - ri) * 0.2, room = (ro - ri) * 0.6;
  p.notes.forEach((n) => {
    if (each && each(n) === false) return;
    const r = (inner + room * n.h) * R, a = TOP + n.at / p.len * TAU;
    g.beginPath(); g.arc(0, 0, r, a, a + Math.max(0.008, n.d / p.len * TAU - 0.012)); g.stroke();
  });
}

const print = document.querySelector('#gr-print img');
armReady.then(kick);


function engrave() {
  const size = Math.ceil(R * PLATTER * 2 + 4);
  face = sheet(size);
  const g = face.getContext('2d');
  g.translate(size / 2, size / 2);
  printVinyl(g, R, tracks, band, dice(7), print);
}

// What the condition and the dust controls say, on the surface: scratches along the grooves, dust and hairs over them.
const wearKey = (st) => `${st.condition}:${Math.round((st.clicks || 0) * 25)}`;
function wear(st) {
  worn = wearKey(st);
  const D = face.width; if (!disc || disc.width !== D) disc = sheet(D);
  const g = disc.getContext('2d'), rnd = dice(41);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, D, D); g.drawImage(face, 0, 0); g.translate(D / 2, D / 2); g.lineCap = 'round';
  const at = (a, r) => [Math.cos(a) * r * R, Math.sin(a) * r * R], reach = () => CUT[0] + rnd() * (CUT[1] - CUT[0]);
  const marks = st.condition === 'ruined' ? 130 : st.condition === 'worn' ? 34 : 0;
  for (let k = 0; k < marks; k++) {
    const a = rnd() * TAU, r = reach(), l = 0.03 + rnd() * 0.16, d = (rnd() - 0.5) * 0.02;
    g.strokeStyle = paper(0.1 + rnd() * 0.22); g.lineWidth = (0.5 + rnd() * 0.6) * u;
    g.beginPath(); g.moveTo(...at(a, r)); g.quadraticCurveTo(...at(a + l / 2, (r + d / 2) / Math.cos(l / 2)), ...at(a + l, r + d)); g.stroke();
  }
  if (st.condition === 'ruined') for (let k = 0; k < 6; k++) {   // the gouges go across the grooves
    const a = rnd() * TAU, r1 = 0.42 + rnd() * 0.2, r2 = Math.min(0.96, r1 + 0.2 + rnd() * 0.3), b = a + 0.1 + rnd() * 0.25;
    g.strokeStyle = paper(0.38); g.lineWidth = (0.8 + rnd() * 0.8) * u;
    g.beginPath(); g.moveTo(...at(a, r1)); g.quadraticCurveTo(...at(a + 0.02, (r1 + r2) / 2), ...at(b, r2)); g.stroke();
  }
  const dust = Math.round((st.clicks || 0) * 300);
  for (let k = 0; k < dust; k++) {
    const [x, y] = at(rnd() * TAU, 0.39 + rnd() * 0.585), a = 0.1 + rnd() * 0.35, s = (0.35 + rnd() * rnd() * 1.08) * u, t = rnd() * TAU;
    if (k % 24 === 23) { g.strokeStyle = paper(a); g.lineWidth = 0.7 * u; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(t) * 9 * u, y + Math.sin(t) * 9 * u, x + Math.cos(t + 1) * 13 * u, y + Math.sin(t + 1) * 13 * u); g.stroke(); }
    else { g.fillStyle = paper(a); circle(g, x, y, s); g.fill(); }
  }
}

function polish() {                                 // the light on the grooves: it stays where the lamp is while the record turns
  sheen = null; const D = face.width, c = sheet(D), g = c.getContext('2d'), o = D / 2;
  if (!g.createConicGradient) return;
  g.translate(o, o);
  reflectVinyl(g, R, PLATTER, band, tracks.length);
  sheen = c;
}

const density = box => Math.min(2.5, Math.max(2, devicePixelRatio || 1), 1720 / box);
function render() {
  const box = cv.clientWidth; if (!box) return;
  const dpr = density(box);
  W = Math.round(box * dpr); cv.width = cv.height = W;
  R = W * 0.416; cx = W * 0.445; cy = W * 0.508; px = W * 0.917; py = W * 0.164; armL = Math.hypot(px - cx, py - cy) * 0.98; u = Math.max(0.7 * dpr, W / 760);
  engrave(); wear(player.getState()); polish();
  armR = armR ? armR : 1.14;
  cancelAnimationFrame(raf); last = 0; frame(performance.now());   // draw at once; the loop picks up from there
}

// The needle at radius r (a fraction of the record's): where the arm's circle crosses the groove's, on the arm's side.
function needleAt(r) {
  const q = r * R, d = Math.hypot(px - cx, py - cy), a = (q * q - armL * armL + d * d) / (2 * d), h = Math.sqrt(Math.max(0, q * q - a * a));
  const ux = (px - cx) / d, uy = (py - cy) / d;
  return [cx + ux * a - uy * h, cy + uy * a + ux * h];
}

// The ring in play, and the one pointed at in the list: drawn over the record and turning with it.
function lightRing(c, i, beat, playing) {         // beat: -1 in the lead-in and the run-out, when no note is due
  const [ro, ri] = band(i), w = Math.max(1.4, RING * R * 0.13);
  c.beginPath(); c.arc(0, 0, ro * R, 0, TAU); c.arc(0, 0, ri * R, 0, TAU, true); c.fillStyle = 'rgba(0, 0, 0, 0.55)'; c.fill();
  c.strokeStyle = TINT[tracks[i].act]; c.lineWidth = Math.max(1, 0.9 * u); circle(c, 0, 0, ro * R); c.stroke(); circle(c, 0, 0, ri * R); c.stroke();
  c.strokeStyle = PAPER; c.lineWidth = w; c.globalAlpha = playing ? 0.45 : 1; notesOf(c, i); c.globalAlpha = 1;
  if (!playing || beat < 0) return;
  notesOf(c, i, (n) => n.at + n.d <= beat);
  const due = (n) => n.at <= beat && beat < n.at + n.d;
  c.strokeStyle = RED; c.lineWidth = w * 4.5; notesOf(c, i, due); c.strokeStyle = '#fff'; c.lineWidth = w * 1.8; notesOf(c, i, due);
}

// The same notes in a line under the name: the ones already heard stay lit, the one sounding is white.
function lightStrip(beat, p) {
  if (!strip || !p) return;
  strip.style.setProperty('--x', beat < 0 ? '0' : (beat / p.len).toFixed(4));
  const n = beat < 0 ? -1 : p.notes.findLastIndex ? p.notes.findLastIndex((x) => x.at <= beat) : p.notes.filter((x) => x.at <= beat).length - 1;
  const on = n >= 0 && beat < p.notes[n].at + p.notes[n].d, key = `${n}:${on}`;
  if (strip.dataset.on === key) return;
  strip.dataset.on = key;
  strip.querySelectorAll('.gr-nt').forEach((el, i) => { el.classList.toggle('on', i === n && on); el.classList.toggle('past', i < n || (i === n && !on)); });
}

function frame(t) {
  raf = 0;
  if (document.hidden || (!shown && !stripShown)) { last = 0; return; }
  const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
  const st = player.getState(), playing = st.playing, hasTrack = st.index >= 0, still = calm();
  const p = phrase(tracks[Math.max(0, st.index)].k), beat = beatAt(p, st);
  if (stripShown) lightStrip(beat, p);
  if (!shown) {
    if (playing && !still) kick();
    return;
  }
  const targetRpm = st.rpm === 45 ? 45 : st.rpm === 78 ? 78 : 100 / 3;
  const targetVel = playing && !still ? TAU * (targetRpm / 60) : 0;
  if (still) spinVel = 0;
  else {
    spinVel += (targetVel - spinVel) * Math.min(1, dt * (playing ? 5 : 2.2));
    if (playing && Math.abs(targetVel - spinVel) < 0.002) spinVel = targetVel;
    if (!playing && Math.abs(spinVel) < 0.02) spinVel = 0;
    ang = (ang + dt * spinVel) % TAU;
  }
  const [ro, ri] = hasTrack ? band(st.index) : [1.14, 1.14];
  const want = hasTrack ? ro + (ri - ro) * st.progress : 1.14;
  armR = still ? want : armR + (want - armR) * Math.min(1, dt * 3);
  const down = playing && Math.abs(armR - want) < 0.03 ? 0 : 1;
  lift = still ? down : lift + (down - lift) * Math.min(1, dt * 6);
  lamp = still ? 0 : lamp + (lampTo - lamp) * Math.min(1, dt * 2.6);
  if (worn !== wearKey(st)) wear(st);
  const c = cv.getContext('2d'), o = disc.width / 2; c.clearRect(0, 0, W, W);
  c.save(); c.translate(cx, cy); c.rotate(ang); c.drawImage(disc, -o, -o);
  if (hasTrack) lightRing(c, st.index, beat, playing);
  if (hover >= 0 && hover !== st.index) lightRing(c, hover, -1, false);
  c.restore();
  if (sheen) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(cx, cy); c.rotate(lamp); c.drawImage(sheen, -o, -o); c.restore(); }
  c.save(); c.translate(cx, cy); metal(c, R, PLATTER);
  const chosen = Math.max(0, st.index), gr = groove(chosen);
  c.shadowColor = '#e6ecff';
  c.shadowBlur = W * 0.012;
  ring(c, R * gr, 'rgba(239,231,220,.25)', W * 0.007);
  ring(c, R * gr, 'rgba(246,249,255,.9)', Math.max(1.6, W * 0.0014));
  if (!playing) {
    const [gx, gy] = needleAt(gr);
    const a = Math.atan2(gy - cy, gx - cx);
    c.beginPath();
    c.arc(0, 0, R * gr, a - 0.12, a + 0.12);
    c.lineWidth = W * 0.005;
    c.strokeStyle = '#fff6e8';
    c.stroke();
  }
  c.restore();
  const [nx, ny] = needleAt(armR);
  arm = drawTonearm(c, { W, R, px, py, nx, ny, lift, lit: playing && lift < .2 });
  const moving = (playing && !still) || spinVel > 0.02 || Math.abs(armR - want) > 0.0015 || Math.abs(lift - down) > 0.02 || Math.abs(lamp - lampTo) > 0.01;
  if (moving && !still) kick();
}

let settle = 0, ready = false;
new ResizeObserver(() => {                          // while a pane is dragged the drawing only stretches; it is cut again once it rests
  if (!ready || !cv.clientWidth || W === Math.round(cv.clientWidth * density(cv.clientWidth))) return;
  clearTimeout(settle); settle = setTimeout(render, 140);
}).observe(cv);
if ('IntersectionObserver' in window) {
  const visible = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.target === cv) shown = e.isIntersecting;
      else stripShown = e.isIntersecting;
    }
    kick();
  });
  visible.observe(cv);
  visible.observe(strip);
}
reducedMotion.addEventListener('change', kick);

// A tap or click on the tone arm drops the needle on the record, or lifts it.
function onArm(x, y, reach) {
  if (!arm) return false;
  for (let i = 1; i < arm.length; i++) {
    const [x1, y1] = arm[i - 1], dx = arm[i][0] - x1, dy = arm[i][1] - y1;
    const s = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
    if (Math.hypot(x - x1 - s * dx, y - y1 - s * dy) < reach) return true;
  }
  return false;
}
// A groove is an index into the theme list. Exploring it never starts playback.
const printView = document.getElementById('gr-print');
const reveal = () => printView.showModal();
document.querySelector('.gr-show-print').addEventListener('click', reveal);
printView.querySelector('button').addEventListener('click', () => printView.close());
printView.addEventListener('click', (e) => { if (e.target === printView) printView.close(); });
const readout = document.querySelector('.gr-readout');
function pick(e) {
  const box = cv.getBoundingClientRect();
  const x = (e.clientX - box.left) * W / box.width;
  const y = (e.clientY - box.top) * W / box.height;
  const r = Math.hypot(x - cx, y - cy) / R;
  if (r <= LABEL) return 'print';
  if (onArm(x, y, (e.pointerType === 'touch' ? 22 : 14) * W / box.width)) return 'arm';
  const chosen = chosenIndex();
  const [co, ci] = band(chosen);
  const nearGroove = Math.abs(r - groove(chosen)) * R <= 22 * W / box.width;
  if ((ci <= r && r <= co) || (e.pointerType === 'touch' && nearGroove)) return 'groove';
  if (r >= CUT[0] && r <= CUT[1]) {
    const i = tracks.findIndex((_, idx) => {
      const [outer, inner] = band(idx);
      return inner <= r && r <= outer;
    });
    if (i !== -1) return i;
  }
  if (nearGroove) return 'groove';
  return -1;
}
function preview(hit) {
  const i = typeof hit === 'number' ? hit : -1;
  let text = '';
  if (hit === 'print') text = 'Grisi in flight · View the print ↗';
  else if (hit === 'groove') {
    const st = player.getState(), idx = Math.max(0, st.index);
    text = `${String(idx + 1).padStart(2, '0')} · ${tracks[idx].title} · ${st.playing ? 'Lift the needle' : 'Drop the needle'}`;
  } else if (i >= 0) text = String(i + 1).padStart(2, '0') + ' · ' + tracks[i].title;
  if (text !== readout.textContent) readout.textContent = text;
  if (i !== hover) { hover = i; kick(); }
}
cv.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const hit = pick(e);
  cv.style.cursor = hit === 'print' ? 'zoom-in' : hit !== -1 ? 'pointer' : '';
  preview(hit);
  if (readout.textContent) {
    const right = e.offsetX > cv.clientWidth / 2;
    const below = e.clientY < 120;
    readout.classList.toggle('right', right);
    readout.classList.toggle('below', below);
    readout.style.setProperty('--hint-x', (e.offsetX + cv.offsetLeft + (right ? -12 : 12)) + 'px');
    readout.style.setProperty('--hint-y', (e.offsetY + (below ? 22 : -16)) + 'px');
  }
  if (!calm()) {
    lampTo = (e.offsetX / cv.clientWidth - .445) * .68;
    kick();
  }
});
cv.addEventListener('pointerleave', () => {
  preview(-1);
  if (lampTo) { lampTo = 0; kick(); }
});
cv.addEventListener('click', (e) => {
  const hit = pick(e);
  if (hit === 'arm' || hit === 'groove') player.toggle();
  else if (hit === 'print') reveal();
  else if (hit !== -1) focusTheme(list.querySelector('[data-i="' + hit + '"]'));
});
function focusTheme(theme) {
  theme.focus({ preventScroll: true });
  theme.scrollIntoView({ block: 'center', behavior: 'instant' });
}

// The shell forwards the fragment to the frame. Let native anchor scrolling finish first.
function followTheme() {
  const theme = document.getElementById(location.hash.slice(1));
  if (theme && list.contains(theme) && theme.matches('button[data-i]')) focusTheme(theme);
}
addEventListener('load', () => requestAnimationFrame(followTheme), { once: true });
addEventListener('hashchange', followTheme);

// Pointing at a theme in the list, by hand or by keyboard, shows its ring on the record.
const point = (e) => { const b = e.target.closest && e.target.closest('[data-i]'), i = b ? +b.dataset.i : -1; if (i !== hover) { hover = i; kick(); } };
const unpoint = () => { if (hover >= 0) { hover = -1; kick(); } };
list.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') point(e); });
list.addEventListener('pointerleave', unpoint);
list.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) point(e); });
list.addEventListener('focusout', unpoint);

// The title fills the line exactly: its width in ems, measured once the font is in.
function fitTitle() {
  const h = document.querySelector('.gr-h1'), parts = h ? [...h.querySelectorAll('span')] : []; if (parts.length < 2) return;
  const em = parseFloat(getComputedStyle(h).fontSize), [a, b] = parts.map((s) => s.getBoundingClientRect().width / em);
  if (!(em > 0 && b > 1)) return;
  h.style.setProperty('--r1', (b - 0.03).toFixed(3)); h.style.setProperty('--r2', (a + b + 0.14).toFixed(3));   // 0.14: the word space, less the side bearings
}
const font = document.fonts?.load('900 40px Inter');
Promise.allSettled([font, print.decode()]).then(() => { ready = true; fitTitle(); render(); });

// ---- the controls ----

let curState;

function syncRange(el, valPct) {
  if (!el) return;
  if (document.activeElement !== el) el.value = String(Math.round(valPct));
  el.style.setProperty('--v', `${valPct}%`);
}

// The name on the needle and its notes. Before the first record it is the theme the needle would drop on. The line is read
// out when it changes, so it is written only then.
let themeKey = '';
function showTheme(st) {
  const i = Math.max(0, st.index), said = st.index < 0 ? 'Ready' : st.playing ? 'Now playing' : 'Stopped', key = `${said}:${i}`;
  if (key === themeKey) return;
  themeKey = key;
  now.innerHTML = `<span class="gr-now-s">${said}: </span><span class="gr-now-t">${tracks[i].title}</span>`;
  if (strip.dataset.i !== String(i)) { strip.dataset.i = String(i); strip.dataset.on = ''; strip.innerHTML = `${fullScore(tracks[i].k)}<span class="gr-head"></span>`; }
}

// Most notifications are progress ticks. Keep the controls and accessible labels untouched on those ticks.
const controls = ['playing', 'index', 'rpm', 'arr', 'recVol', 'condition', 'needle', 'clicks', 'actMode', 'loop'];
function renderState(st) {
  if (timeEl) {
    const time = st.duration ? `${fmtTime(st.elapsed)} / ${fmtTime(st.duration)}`
      : `${ACT[tracks[Math.max(0, st.index)].act]} · Theme ${Math.max(0, st.index) + 1} of ${tracks.length}`;
    if (timeEl.textContent !== time) timeEl.textContent = time;
  }
  if (barEl) barEl.style.setProperty('--p', `${(st.progress * 100).toFixed(2)}%`);
  kick();
  if (curState && controls.every((key) => st[key] === curState[key])) return;
  curState = st;
  list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === st.index && st.playing)));
  needleTxt.textContent = st.playing ? 'Lift the needle' : st.index >= 0 ? 'Restart theme' : 'Drop the needle';
  btn.setAttribute('aria-pressed', String(st.playing));
  if (deckModeEl) deckModeEl.textContent = `${st.rpm || 33} rpm · ${st.arr === 'piano' ? 'Piano' : 'Orchestra'}`;
  showTheme(st);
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
}

let unsub = player.subscribe(renderState);
addEventListener('pagehide', () => unsub());
addEventListener('pageshow', (e) => { if (e.persisted) unsub = player.subscribe(renderState); });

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
if (needleEl) needleEl.addEventListener('input', () => player.setNeedle(needleEl.value / 100));
if (clicksEl) clicksEl.addEventListener('input', () => player.setClicks(clicksEl.value / 100));

// Keep native Space and Enter activation. Arrows browse without starting audio or changing the site mute setting.
function browse(e) {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  const group = e.currentTarget, inList = group === list;
  if (!inList && e.key === 'm' && !e.repeat) { player.toggle(); return; }
  const keys = inList ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
  if (!keys.includes(e.key)) return;
  const buttons = [...group.querySelectorAll('button')], i = buttons.indexOf(e.target);
  if (i < 0) return;
  e.preventDefault();
  buttons[i + (e.key === keys[0] ? -1 : 1)]?.focus();
}
list.addEventListener('keydown', browse);
btn.closest('.gr-transport').addEventListener('keydown', browse);
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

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
