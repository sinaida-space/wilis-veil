// Persistent shell audio controller and Gramophone mini-player for index.html.
// Holds master site volume, mute state, and the Web Audio Lab player so navigating subpages never interrupts playback.

import { GRAMOPHONE_TRACKS, getLab, loadSound } from './sound-load.js';

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

export function createShellAudio({ el, onMaster, onPlayer, onOpenGramophone } = {}) {
  const mobileMq = matchMedia('(pointer: coarse), (max-width: 720px)');
  const mobileCap = () => (mobileMq.matches ? 0.7 : 1.0);

  let siteVol = 0.35;
  try {
    const v = parseFloat(localStorage.getItem('wv-nav-vol'));
    if (v >= 0 && v <= 1) siteVol = v;
  } catch (e) { /* storage unavailable */ }

  let muted = true;
  try { muted = localStorage.getItem('wv-sound') !== 'on'; } catch (e) { /* storage unavailable */ }

  let recVol = 0.85;
  try {
    const rv = parseFloat(localStorage.getItem('wv-rec-vol'));
    if (rv >= 0 && rv <= 1) recVol = rv;
  } catch (e) { /* storage unavailable */ }

  const tracks = GRAMOPHONE_TRACKS;

  let index = -1, playing = false, handle = null, startedAt = 0, elapsed = 0, duration = 0, overlayOpen = false;
  let rpm = 33, arr = 'orch', loop = false, actMode = null;
  let condition = 'worn', needle = 0.55, clicks = 0.35, dropSeq = 0;
  let endTimer = 0, tickTimer = 0;
  const subs = new Set();

  const getState = () => {
    const L = getLab();
    const v = L && L.getVinylState ? L.getVinylState() : { condition, needle, clicks };
    return {
      playing,
      index,
      track: index >= 0 ? tracks[index] || null : null,
      elapsed: playing ? Math.min(duration, (performance.now() - startedAt) / 1000) : elapsed,
      duration,
      progress: duration > 0 ? Math.min(1, (playing ? (performance.now() - startedAt) / 1000 : elapsed) / duration) : 0,
      recVol,
      rpm,
      arr,
      loop,
      actMode,
      condition: v.condition,
      needle: v.needle,
      clicks: v.clicks,
      active: index >= 0,
    };
  };

  function applyVinyl(L) {
    if (!L) return;
    if (L.setCondition) L.setCondition(condition);
    if (L.setNeedle) L.setNeedle(needle);
    if (L.setClicks) L.setClicks(clicks);
  }

  function syncLab(immediate = false) {
    const L = getLab();
    if (!L) return;
    L.setUser(muted ? 0 : 1);
    if (playing) L.volume(0.65 * siteVol * recVol * mobileCap(), immediate ? 0.02 : 0.08);
  }

  function updateBar(st) {
    if (!el) return;
    el.hidden = !st.active;
    if (el.hidden) {
      document.documentElement.style.setProperty('--nv-player-h', '0px');
      return;
    }
    const titleEl = el.querySelector('[data-pl-title]');
    const timeEl = el.querySelector('[data-pl-time]');
    const barEl = el.querySelector('[data-pl-bar]');
    const toggleBtn = el.querySelector('[data-pl-toggle]');
    const recEl = el.querySelector('[data-pl-vol]');
    if (titleEl) titleEl.textContent = st.track ? st.track.title : 'The gramophone';
    if (timeEl) timeEl.textContent = `${fmtTime(st.elapsed)} / ${fmtTime(st.duration)}`;
    if (barEl) barEl.style.setProperty('--p', `${(st.progress * 100).toFixed(2)}%`);
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(st.playing));
      toggleBtn.setAttribute('aria-label', st.playing ? 'Pause' : 'Play');
      toggleBtn.textContent = st.playing ? '❚❚' : '▶';
    }
    if (recEl) {
      const pct = Math.round(st.recVol * 100);
      if (document.activeElement !== recEl) recEl.value = String(pct);
      recEl.style.setProperty('--v', `${pct}%`);
    }
    requestAnimationFrame(() => {
      document.documentElement.style.setProperty('--nv-player-h', el.hidden ? '0px' : `${Math.ceil(el.getBoundingClientRect().height)}px`);
    });
  }

  function syncMediaSession(st) {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = st.playing ? 'playing' : (st.active ? 'paused' : 'none');
      if (st.track && typeof MediaMetadata === 'function') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: st.track.title,
          artist: 'Adolphe Adam · Wili’s Veil',
          album: `Giselle (1841) · ${st.arr === 'piano' ? 'Piano' : 'Orchestra'} · ${st.rpm} rpm`,
        });
      }
      navigator.mediaSession.setActionHandler('play', () => { if (!playing) toggle(); });
      navigator.mediaSession.setActionHandler('pause', () => { if (playing) pause(); });
      navigator.mediaSession.setActionHandler('previoustrack', prev);
      navigator.mediaSession.setActionHandler('nexttrack', next);
      navigator.mediaSession.setActionHandler('stop', stop);
    } catch (e) { /* mediaSession unsupported */ }
  }

  function notify() {
    const st = getState();
    updateBar(st);
    syncMediaSession(st);
    if (onPlayer) onPlayer(st);
    for (const fn of [...subs]) {
      try { fn(st); } catch (e) { subs.delete(fn); }
    }
  }

  function setSiteVolume(v) {
    siteVol = Math.min(1, Math.max(0, +v || 0));
    try { localStorage.setItem('wv-nav-vol', String(siteVol)); } catch (e) { /* storage unavailable */ }
    syncLab();
    if (onMaster) onMaster({ vol: siteVol, muted });
  }

  function setMuted(m) {
    muted = !!m;
    try {
      localStorage.setItem('wv-sound', muted ? 'off' : 'on');
      localStorage.setItem('wv-nav-sound', muted ? 'off' : 'on');
    } catch (e) { /* storage unavailable */ }
    syncLab();
    if (onMaster) onMaster({ vol: siteVol, muted });
  }

  function drop(i = 0, keepAct = false) {
    if (!tracks.length) return;
    const idx = ((Number(i) || 0) % tracks.length + tracks.length) % tracks.length;
    if (!keepAct && actMode && tracks[idx].act !== actMode) actMode = null;
    const seq = ++dropSeq;
    clearTimeout(endTimer);
    clearInterval(tickTimer);
    const L0 = getLab();
    if (handle && L0) L0.stopAll();
    handle = null;
    playing = true;
    index = idx;
    if (muted) setMuted(false);
    const startWith = (L) => {
      if (!L || seq !== dropSeq || !playing) return;
      applyVinyl(L);
      L.init();
      syncLab(true);
      handle = L.arrange(tracks[idx].k, arr, { rpm });
      duration = handle.end || 60;
      startedAt = performance.now();
      elapsed = 0;
      tickTimer = setInterval(notify, 250);
      endTimer = setTimeout(() => {
        if (loop) {
          drop(index, true);
        } else if (actMode) {
          const nextInAct = tracks.findIndex((t, n) => n > index && t.act === actMode);
          if (nextInAct >= 0) drop(nextInAct, true);
          else { actMode = null; stop(); }
        } else if (index + 1 < tracks.length) {
          drop(index + 1);
        } else {
          stop();
        }
      }, duration * 1000 + 600);
      notify();
    };
    if (L0) {
      startWith(L0);
    } else {
      notify();
      loadSound({ lab: true }).then(({ Lab: L }) => startWith(L), () => { if (seq === dropSeq) stop(); });
    }
  }

  function pause() {
    if (!playing) return;
    dropSeq++;
    clearTimeout(endTimer);
    clearInterval(tickTimer);
    elapsed = 0;
    const L = getLab();
    if (handle && L) L.stopAll();
    handle = null;
    playing = false;
    notify();
  }

  function toggle() {
    if (playing) pause();
    else if (index >= 0) drop(index);
    else drop(0);
  }

  function next() { drop(index >= 0 ? (index + 1) % tracks.length : 0); }
  function prev() { drop(index > 0 ? index - 1 : tracks.length - 1); }

  function stop() {
    dropSeq++;
    clearTimeout(endTimer);
    clearInterval(tickTimer);
    const L = getLab();
    if (handle && L) L.stopAll();
    handle = null;
    playing = false;
    index = -1;
    elapsed = 0;
    duration = 0;
    notify();
  }

  function setRecVol(v) {
    recVol = Math.min(1, Math.max(0, +v || 0));
    try { localStorage.setItem('wv-rec-vol', String(recVol)); } catch (e) { /* storage unavailable */ }
    syncLab();
    notify();
  }

  function setCondition(mode) {
    condition = mode;
    const L = getLab();
    if (L && L.setCondition) L.setCondition(mode);
    notify();
  }

  function setNeedle(v) {
    needle = Math.min(1, Math.max(0, +v || 0));
    const L = getLab();
    if (L && L.setNeedle) L.setNeedle(needle);
    notify();
  }

  function setClicks(v) {
    clicks = Math.min(1, Math.max(0, +v || 0));
    const L = getLab();
    if (L && L.setClicks) L.setClicks(clicks);
    notify();
  }

  function setRpm(r) {
    const v = Number(r);
    if (v !== 33 && v !== 45 && v !== 78) return;
    rpm = v;
    if (playing && index >= 0) drop(index, true);
    else notify();
  }

  function setArr(a) {
    if (a !== 'orch' && a !== 'piano') return;
    arr = a;
    if (playing && index >= 0) drop(index, true);
    else notify();
  }

  function setLoop(on) {
    loop = !!on;
    notify();
  }

  function playAct(act) {
    if (act !== 'act1' && act !== 'act2') { actMode = null; notify(); return; }
    if (actMode === act && playing) { actMode = null; notify(); return; }
    actMode = act;
    const first = tracks.findIndex((t) => t.act === act);
    if (first >= 0) drop(first, true);
    else { actMode = null; notify(); }
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    subs.add(fn);
    try { fn(getState()); } catch (e) { subs.delete(fn); }
    return () => subs.delete(fn);
  }

  mobileMq.addEventListener('change', () => syncLab());

  if (el) {
    el.innerHTML = `<div class="nv-pl-in">
      <div class="nv-pl-tr">
        <button type="button" class="nv-pl-btn" data-pl-prev aria-label="Previous track">‹</button>
        <button type="button" class="nv-pl-btn nv-pl-play" data-pl-toggle aria-pressed="false" aria-label="Play">▶</button>
        <button type="button" class="nv-pl-btn" data-pl-next aria-label="Next track">›</button>
      </div>
      <div class="nv-pl-meta">
        <div class="nv-pl-row"><span class="nv-pl-title" data-pl-title>The gramophone</span><span class="nv-pl-time" data-pl-time>0:00 / 0:00</span></div>
        <div class="nv-pl-track" aria-hidden="true"><span class="nv-pl-bar" data-pl-bar></span></div>
      </div>
      <label class="nv-pl-vol"><span>Record</span><input type="range" min="0" max="100" step="1" value="${Math.round(recVol * 100)}" data-pl-vol aria-label="Record volume"></label>
      <div class="nv-pl-acts">
        <button type="button" class="nv-pl-go" data-pl-go>Gramophone ↗</button>
        <button type="button" class="nv-pl-x" data-pl-stop aria-label="Stop and close player">×</button>
      </div>
    </div>`;

    el.querySelector('[data-pl-prev]').addEventListener('click', prev);
    el.querySelector('[data-pl-toggle]').addEventListener('click', toggle);
    el.querySelector('[data-pl-next]').addEventListener('click', next);
    el.querySelector('[data-pl-vol]').addEventListener('input', (e) => setRecVol(e.target.value / 100));
    el.querySelector('[data-pl-go]').addEventListener('click', () => onOpenGramophone && onOpenGramophone());
    el.querySelector('[data-pl-stop]').addEventListener('click', stop);

    const setPlayerH = () => {
      document.documentElement.style.setProperty('--nv-player-h', el.hidden ? '0px' : `${Math.ceil(el.getBoundingClientRect().height)}px`);
    };
    setPlayerH();
    new ResizeObserver(setPlayerH).observe(el);
  }

  const player = {
    tracks,
    isPlaying: () => playing,
    getState,
    drop,
    toggle,
    pause,
    next,
    prev,
    stop,
    setRecVol,
    setCondition,
    setNeedle,
    setClicks,
    setRpm,
    setArr,
    setLoop,
    playAct,
    subscribe,
  };

  const api = {
    getSiteVolume: () => siteVol,
    getMuted: () => muted,
    isOverlayOpen: () => overlayOpen,
    setOverlayOpen: (open) => { overlayOpen = !!open; },
    setSiteVolume,
    setMuted,
    player,
  };

  window.WVShellAudio = api;
  syncLab(true);
  return api;
}

// Je suis le spectre d'une rose que tu portais hier au bal.
