// Ambient sound for the pages around the walk. Each page names its room in <meta name="wv-ambient">:
//   a room of the theatre ('archive', 'foyer', 'act2' …) plays that room's atmosphere from js/sound-lab.js;
//   'acts' (Through the veil) plays the village or the forest with the numbers Adam wrote for the scene on stage,
//   the same ones the walk plays for that scene (CUES in js/sound.js); the mad scene keeps only wind and one slow love theme;
//   'quiet' (Sources) is almost silence: a faint wind with slow gusts that lift a few loose sheets of paper and, very rarely, a pair of steps; it starts as the page shows;
//   'library' (every page for reading) is a reading room round the listener: air, wind at a window, now and then a page or a chair,
//   and far-off steps while the page scrolls (js/library-air.js). No music, and the synthesis engine is never loaded;
//   'silence' shows the speaker and plays nothing (the plain-text version, privacy);
//   'eras' changes with the years on screen: the music reaches us through the medium of its time,
//   a music box in the nineteenth century, a gramophone record, a cassette, then digital stretched time.
// Everything is synthesised (js/sound.js, js/sound-lab.js). The choice is shared with the walk ('wv-sound') and is off
// until the visitor turns it on; browsers let sound start only after the visitor's first tap or key, so it waits for that.
// The speaker in the top bar turns it off and on; the volume line beside it sets the level.

import { soundControl, readVolume } from './sound-ui.js';
import { getSound, getLab, loadSound, unlockAudio, getAudioContext, pageOut } from './sound-load.js';

const room = document.querySelector('meta[name="wv-ambient"]')?.content;
const LEVEL = 0.22;                                    // quiet: a room heard while reading

if (room) {
  const shell = () => {
    try { return window.parent && window.parent !== window && window.parent.WVShellAudio ? window.parent.WVShellAudio : null; }
    catch (e) { return null; }
  };
  const gate = () => {
    try { return window.parent && window.parent !== window && window.parent.WVGate ? window.parent.WVGate : (window.WVGate || null); }
    catch (e) { return window.WVGate || null; }
  };
  let lib = null, libOut = null, libTimer = 0, userVol = 0;
  let want = false, started = false, hadStarted = false, loading = false, music = null, air = null, timer = 0, mode = '';
  const sh0 = shell();
  if (sh0) want = !sh0.getMuted();
  else {
    const g0 = gate();
    const rem = g0 && typeof g0.remembered === 'function' ? g0.remembered().sound : null;
    if (rem) want = rem === 'on';
    else { try { want = localStorage.getItem('wv-sound') === 'on'; } catch (e) { /* storage unavailable */ } }
  }
  // Silent until the visitor has made a choice (or returned with one stored): scrolling or unrelated clicks never start sound.
  const entered = () => {
    const g = gate();
    if (g && typeof g.entered === 'function') return g.entered();
    try {
      const s = localStorage.getItem('wv-sound');
      return localStorage.getItem('wv-entered') === '1' || sessionStorage.getItem('wv-entered') === '1' || s === 'on' || s === 'off';
    } catch (e) { return false; }
  };

  // The themes as the gramophone lists them, split by the act they belong to.
  const getThemes = () => {
    const Snd = getSound();
    return Snd ? Object.keys(Snd.MOTIFS).filter((k) => (Snd.MOTIFS[k].phrase || Snd.MOTIFS[k].notes) && Snd.THEMES[k]) : [];
  };
  const ofAct = (a) => {
    const Snd = getSound(), themes = getThemes();
    const t = Snd ? themes.filter((k) => (Snd.MOTIFS[k].act === 'act2') === (a === 'act2')) : [];
    return t.length ? t : themes;
  };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // One state = an atmosphere and, if any, an arrangement playing themes with a breath between them: picked at random
  // from the pool, or in the pool's order when it is an arc (a scene's numbers), or once when once is set.
  function play(atmos, arr, pool, o = {}) {
    const L = getLab();
    if (!L) return;
    const key = `${atmos}|${arr}|${o.tag || ''}`;
    if (key === mode) return;
    mode = key; clearTimeout(timer);
    if (music) music.stop(2.5); if (air) air.stop(2.5);
    music = air = null;
    if (atmos) air = L.atmos(atmos, { keep: true });
    if (!arr) return;
    let i = 0;
    const next = () => {
      music = L.arrange(o.arc ? pool[i++ % pool.length] : pick(pool), arr, { keep: true, minSec: o.minSec || 0 });
      if (o.once) return;
      const rest = o.minSec ? 3 : (o.arc && i % pool.length === 0 ? 14 : 6);   // shorter breath on scene stages so presence stays continuous
      timer = setTimeout(next, ((music.end || 40) + rest + Math.random() * (o.minSec ? 2 : 6)) * 1000);
    };
    timer = setTimeout(next, 1500);
  }

  // Versions: which years are on screen.
  const ERAS = [[0, 'box', 'rue'], [1900, 'vinyl', 'auditorium'], [1960, 'lofi', null], [2000, 'stretch', null]];
  let year = 1841;
  function yearNow() {
    const track = document.getElementById('tl-track');
    if (!track || track.getBoundingClientRect().top > innerHeight * 0.5) return 1841;   // the hero and the 1841 story
    let best = null, d = Infinity;
    for (const c of track.querySelectorAll('.tl-col')) {
      const r = c.getBoundingClientRect(), x = Math.abs(r.left + r.width / 2 - innerWidth / 2);
      if (x < d) { d = x; best = c; }
    }
    const m = best && best.textContent.match(/\b(1[89]\d\d|20\d\d)\b/);
    return m ? +m[1] : year;
  }
  // Through the veil: the scene on stage (#scene-1 to #scene-11; 8 to 11 are Act II) and the numbers Adam wrote for it,
  // in the order the walk's scene cues play them (CUES in js/sound.js).
  const SCENE_MUSIC = [['vendanges'], ['giselle'], ['love'], ['valse', 'berthe', 'wiliTale'], ['chasse'], ['marche', 'reveal'],
    ['love'], ['halte'], ['wilis', 'wdance'], ['albert', 'adagio'], ['finale']];
  const MAD = 7;                                       // the mad scene: wind, and the love theme once, slow, then silence
  const sceneNow = () => Math.min(11, Math.max(1, +((location.hash.match(/^#scene-(\d+)$/) || [])[1] || 1)));
  let shown = 0, since = 0;                            // a scene must stay 0.6 s before its music starts: quick clicks pass by

  function update() {
    if (!started || !want) return;
    const Snd = getSound();
    if (room === 'eras') {
      year = yearNow();
      const [, arr, atmos] = ERAS.filter(([y]) => year >= y).pop();
      play(atmos, arr, getThemes());
    } else if (room === 'acts') {
      const n = sceneNow(), now = performance.now();
      if (n !== shown) { shown = n; since = now; setTimeout(update, 650); return; }
      if (now - since < 600) return;
      const a = n >= 8 ? 'act2' : 'act1', pool = Snd ? SCENE_MUSIC[n - 1].filter((k) => Snd.THEMES[k] && Snd.MOTIFS[k]) : [];
      if (n === MAD) play('hush', 'stretch', ['love'], { tag: n, arc: true, once: true, minSec: 32 });
      else play(a, 'celesta', pool.length ? pool : ofAct(a), { tag: n, arc: pool.length > 0, minSec: 32 });
    } else if (room !== 'silence' && room !== 'library') play(room, null, null);
  }

  // The reading room has its own gain: the site volume opens it gently, so it can be heard at the quiet start and never fills the room.
  const libLevel = () => (userVol > 0 ? Math.sqrt(userVol) : 0);
  const libSet = (v, tc = 0.2) => { const c = getAudioContext(); if (libOut && c) libOut.gain.setTargetAtTime(v, c.currentTime, tc); };
  function startLibrary() {
    const ctx = unlockAudio();
    if (!ctx || loading) return;
    loading = true;
    import('./library-air.js').then(({ createLibrary }) => {
      loading = false;
      if (!want || started || document.hidden) return;
      started = true; hadStarted = true;
      if (!lib) {
        libOut = ctx.createGain(); libOut.gain.value = libLevel(); libOut.connect(pageOut(ctx));
        lib = createLibrary(ctx, libOut, { seed: 1 + Math.floor(Math.random() * 1e9) });
      }
      libSet(libLevel());
      lib.start(3);
      // Leaving the hall, the shell puts the shared context to sleep: wake it, the room is still open.
      const ahead = () => { if (ctx.state === 'running') lib.advance(ctx.currentTime + 2.5); else ctx.resume().catch(() => {}); };
      ahead(); clearInterval(libTimer); libTimer = setInterval(ahead, 1000);
    }, () => { loading = false; });
  }

  function start() {
    const sh = shell();
    if (started || !want || (sh && sh.isOverlayOpen && sh.isOverlayOpen()) || (sh && sh.player && sh.player.isPlaying())) return;
    if (room === 'library') { startLibrary(); return; }
    if (room === 'silence') { started = true; hadStarted = true; return; }       // nothing to play: no audio context or scripts
    const L = getLab(), Snd = getSound();
    if (!L || !Snd) {
      if (!loading) {
        loading = true;
        loadSound({ lab: true }).then(() => { loading = false; if (want) start(); }, () => { loading = false; });
      }
      return;
    }
    started = true; hadStarted = true;
    L.init(); L.setUser(sh ? sh.getSiteVolume() : readVolume()); L.volume(LEVEL, 3); update();
  }
  function stop() {
    if (lib && started) { clearInterval(libTimer); lib.stop(1); }
    clearTimeout(timer); if (music) music.stop(1); if (air) air.stop(1);
    music = air = null; mode = ''; started = false;
  }

  // The sound control, before Search in the top bar: a speaker and a volume line, as on every page (js/sound-ui.js).
  const bar = document.querySelector('.wv-r, .shell-r');
  const setUserVol = (v) => { userVol = v; libSet(libLevel()); const L = getLab(); if (L) L.setUser(v); };
  setUserVol(want ? (sh0 ? sh0.getSiteVolume() : readVolume()) : 0);
  const ctl = soundControl({
    on: want,
    onToggle: () => {
      want = !want; ctl.show(want);
      const sh = shell();
      if (sh) sh.setMuted(!want);
      else { try { localStorage.setItem('wv-sound', want ? 'on' : 'off'); } catch (e) { /* storage unavailable */ } }
      setUserVol(want ? (sh ? sh.getSiteVolume() : ctl.volume()) : 0);
      want ? start() : stop();
    },
    onVolume: (v) => {
      const sh = shell();
      if (sh) sh.setSiteVolume(v);
      setUserVol(v);
      if (v > 0 && !want) {
        want = true;
        if (sh) sh.setMuted(false);
        else { try { localStorage.setItem('wv-sound', 'on'); } catch (e) { /* storage unavailable */ } }
        start();
      }
      ctl.show(want);
    },
  });
  const btn = ctl.el;
  if (bar) bar.prepend(ctl.el);

  addEventListener('wv-audio-master', (e) => {
    const d = e.detail || {}, sh = shell();
    const prevWant = want;
    if (typeof d.muted === 'boolean') want = !d.muted;
    const ovOpen = typeof d.overlayOpen === 'boolean' ? d.overlayOpen : !!(sh && sh.isOverlayOpen && sh.isOverlayOpen());
    const v = typeof d.vol === 'number' ? d.vol : (sh ? sh.getSiteVolume() : ctl.volume());
    setUserVol(want ? v : 0);
    ctl.show(want);
    if (!want || ovOpen) stop();
    else if (entered() && !(sh && sh.player && sh.player.isPlaying()) && (!prevWant || hadStarted || room === 'quiet')) start();
  });

  if (sh0 && sh0.player && sh0.player.subscribe) {
    const unsub = sh0.player.subscribe((st) => {
      const ovOpen = sh0.isOverlayOpen && sh0.isOverlayOpen();
      if (st.playing) { if (started) stop(); }
      else if (want && !ovOpen && entered() && !started && (hadStarted || room === 'quiet')) start();
    });
    addEventListener('pagehide', unsub, { once: true });
  }

  addEventListener('wv-enter', (e) => { want = e.detail.sound === 'on'; if (typeof e.detail.vol === 'number') ctl.setVolume(e.detail.vol); setUserVol(want ? ctl.volume() : 0); ctl.show(want); want ? start() : stop(); });   // the entry screen or notice (js/gate.js)
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, (e) => { if (!btn.contains(e.target) && want && entered()) { if (!started) unlockAudio(); start(); const L = getLab(); if (started && room === 'quiet' && L) L.init(); } }, { passive: true });   // init() resumes a context the browser held back
  // Sources ('quiet') starts on load; any page also starts at once when the shared AudioContext is already unlocked.
  if (want && entered() && !(sh0 && sh0.isOverlayOpen && sh0.isOverlayOpen()) && !(sh0 && sh0.player && sh0.player.isPlaying()) && (room === 'quiet' || getAudioContext()?.state === 'running')) start();
  addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  // Steps follow the reader: the page itself or a sheet that scrolls over it.
  if (room === 'library') {
    const seen = new WeakMap();
    document.addEventListener('scroll', (e) => {
      const el = e.target === document ? document.scrollingElement : e.target;
      if (!el || el.clientHeight < innerHeight * 0.6) return;
      const now = performance.now(), last = seen.get(el) || { y: el.scrollTop, at: now }, dy = el.scrollTop - last.y, dt = now - last.at;
      if (seen.has(el) && dt < 60) return;
      seen.set(el, { y: el.scrollTop, at: now });
      if (lib && started && dy && dt) lib.scroll(Math.sign(dy), Math.abs(dy) / Math.min(dt, 400) * 1000, el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight));
    }, { passive: true, capture: true });
  }
  addEventListener('hashchange', update);
  setInterval(update, 1500);
  addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (room === 'library') { if (document.hidden) stop(); else if (want && hadStarted) start(); return; } const L = getLab(); if (L) L.suspend(document.hidden); });
}
// Je suis le spectre d'une rose que tu portais hier au bal.
