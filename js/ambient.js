// Ambient sound for the pages around the walk. Each page names its room in <meta name="wv-ambient">:
//   a room of the theatre ('archive', 'foyer', 'act2' …) plays that room's atmosphere from js/sound-lab.js;
//   'acts' (Through the veil) plays the village or the forest with Adam's themes for the act being read;
//   'eras' (Versions) changes with the years on screen: the music reaches us through the medium of its time,
//   a music box in the nineteenth century, a gramophone record, a cassette, then digital stretched time.
// Everything is synthesised (js/sound.js, js/sound-lab.js). The choice is shared with the walk ('wv-sound') and is on
// unless turned off; browsers let sound start only after the visitor's first tap or key, so it waits for that.
// The speaker in the top bar turns it off and on; the volume line beside it sets the level.

import { soundControl, readVolume } from './sound-ui.js';

const room = document.querySelector('meta[name="wv-ambient"]')?.content;
// Lab and Sound are declared (const) by the classic scripts js/sound-lab.js and js/sound.js: global, not window properties.
const L = typeof Lab !== 'undefined' ? Lab : null, Snd = typeof Sound !== 'undefined' ? Sound : null;
const LEVEL = 0.5;                                    // quiet: a room heard while reading

if (room && L && Snd) {
  let want = false, started = false, music = null, air = null, timer = 0, mode = '';
  try { want = localStorage.getItem('wv-sound') === 'on'; } catch (e) { /* storage unavailable */ }
  // Silent until the entry screen is passed: its own clicks choose the mode and must never start the sound.
  const entered = () => { try { return sessionStorage.getItem('wv-entered') === '1'; } catch (e) { return true; } };

  // The themes as the gramophone lists them, split by the act they belong to.
  const themes = Object.keys(Snd.MOTIFS).filter((k) => (Snd.MOTIFS[k].phrase || Snd.MOTIFS[k].notes) && Snd.THEMES[k]);
  const ofAct = (a) => { const t = themes.filter((k) => (Snd.MOTIFS[k].act === 'act2') === (a === 'act2')); return t.length ? t : themes; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // One state = an atmosphere and, if any, an arrangement playing themes in turn with a breath between them.
  function play(atmos, arr, pool) {
    const key = `${atmos}|${arr}`;
    if (key === mode) return;
    mode = key; clearTimeout(timer);
    if (music) music.stop(2.5); if (air) air.stop(2.5);
    music = air = null;
    if (atmos) air = L.atmos(atmos, { keep: true });
    if (!arr) return;
    const next = () => {
      music = L.arrange(pick(pool), arr, { keep: true });
      timer = setTimeout(next, ((music.end || 40) + 6 + Math.random() * 6) * 1000);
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
  // Through the veil: which act the scene on stage belongs to (#scene-8 to #scene-11 are Act II).
  const actNow = () => (+((location.hash.match(/^#scene-(\d+)$/) || [])[1] || 1) >= 8 ? 'act2' : 'act1');

  function update() {
    if (!started || !want) return;
    if (room === 'eras') {
      year = yearNow();
      const [, arr, atmos] = ERAS.filter(([y]) => year >= y).pop();
      play(atmos, arr, themes);
    } else if (room === 'acts') {
      const a = actNow(); play(a, 'celesta', ofAct(a));
    } else play(room, null, null);
  }

  function start() {
    if (started || !want) return;
    started = true; L.init(); L.volume(LEVEL, 3); update();
  }
  function stop() {
    clearTimeout(timer); if (music) music.stop(1); if (air) air.stop(1);
    music = air = null; mode = ''; started = false;
  }

  // The sound control, before Search in the top bar: a speaker and a volume line, as on every page (js/sound-ui.js).
  const bar = document.querySelector('.wv-r, .shell-r');
  L.setUser(readVolume());
  const ctl = soundControl({
    on: want,
    onToggle: () => {
      want = !want; ctl.show(want);
      try { localStorage.setItem('wv-sound', want ? 'on' : 'off'); } catch (e) { /* storage unavailable */ }
      want ? start() : stop();
    },
    onVolume: (v) => {
      L.setUser(v);
      if (v > 0 && !want) { want = true; try { localStorage.setItem('wv-sound', 'on'); } catch (e) { /* storage unavailable */ } start(); }
      ctl.show(want);
    },
  });
  const btn = ctl.el;
  if (bar) bar.prepend(ctl.el);

  addEventListener('wv-enter', (e) => { want = e.detail.sound === 'on'; ctl.show(want); want ? start() : stop(); });   // the entry screen (js/gate.js)
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, (e) => { if (!btn.contains(e.target) && entered()) start(); }, { passive: true });
  addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  addEventListener('hashchange', update);
  setInterval(update, 1500);
  document.addEventListener('visibilitychange', () => L.suspend(document.hidden));
}
// Je suis le spectre d'une rose que tu portais hier au bal.
