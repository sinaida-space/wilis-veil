// The gramophone: a page in the menu, also reached from the clef in the orchestra pit. Every theme transcribed from the 1841 score, played
// by the page's own orchestra on a worn record (the "Vinyl and stardust, orchestra" arrangement of js/sound-lab.js).
// The record is drawn on a 2D canvas: grooves rendered once, then only rotated; the tone arm follows the music.
// Reduced motion: the record stays still and the arm jumps. A hidden tab lifts the needle (timers throttle there).

import { soundControl, readVolume } from './sound-ui.js';

const Snd = Sound;                                  // classic-script globals (const), not window properties
const cv = document.getElementById('disc'), list = document.getElementById('tracks'), btn = document.getElementById('needle'), now = document.getElementById('now');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ARR = 'orch';

// Tracks: every theme with a full phrase and a harmony, in the order the ballet reaches them; new ones by act.
const ORDER = ['vendanges', 'giselle', 'love', 'marche', 'valse', 'chasse', 'berthe', 'wiliTale', 'reveal', 'halte', 'wilis', 'wdance', 'albert', 'adagio', 'pdd', 'finale'];
const rank = (k) => (ORDER.includes(k) ? ORDER.indexOf(k) : (Snd.MOTIFS[k].act === 'act2' ? 50 : 20));
const tracks = Object.keys(Snd.MOTIFS).filter((k) => (Snd.MOTIFS[k].phrase || Snd.MOTIFS[k].notes) && Snd.THEMES[k])
  .sort((a, b) => rank(a) - rank(b))
  .map((k) => { const n = Snd.MOTIFS[k].name.replace(/'/g, '’').replace(/"([^"]*)"/g, '“$1”'), m = n.match(/^(.*?)\s*\((.*)\)$/); return { k, title: m ? m[1] : n, sub: m ? m[2] : '' }; });

list.innerHTML = tracks.map((t, i) => `<li><button type="button" data-i="${i}" aria-pressed="false"><span class="gr-no" aria-hidden="true"></span><span class="gr-t">${t.title}</span><span class="gr-sub">${t.sub}</span></button></li>`).join('');

// ---- playback ----
let cur = -1, handle = null, t0 = 0, dur = 1, next = 0;
function drop(i) {
  lift(true);
  cur = i; Lab.init(); handle = Lab.arrange(tracks[i].k, ARR); dur = handle.end || 60; t0 = performance.now();
  next = setTimeout(() => (cur + 1 < tracks.length ? drop(cur + 1) : lift()), dur * 1000 + 600);
  ui();
}
function lift(quiet) {
  clearTimeout(next); if (handle) Lab.stopAll(); handle = null;
  if (!quiet) { cur = -1; ui(); }
}
function ui() {
  list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === cur)));
  btn.textContent = cur < 0 ? 'Drop the needle' : 'Lift the needle';
  btn.setAttribute('aria-pressed', String(cur >= 0));
  now.textContent = cur < 0 ? '' : `Now playing: ${tracks[cur].title}`;
  kick();
}
list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; +b.dataset.i === cur ? lift() : drop(+b.dataset.i); });
btn.addEventListener('click', () => (cur < 0 ? drop(0) : lift()));
addEventListener('keydown', (e) => { if ((e.key === 'm' || e.key === 'M') && !e.metaKey && !e.ctrlKey && !e.altKey && !/input|textarea/i.test(e.target.tagName)) btn.click(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (cur >= 0) lift(); } else kick(); });

// ---- the record ----
const RED = getComputedStyle(document.documentElement).getPropertyValue('--tint-auditorium').trim() || '#b5736a';
let W = 0, R = 0, cx = 0, cy = 0, disc = null, ang = 0, armR = 0, last = 0, raf = 0;
let arm = null;                                     // the arm as drawn: [x1, y1, x2, y2] in canvas pixels
const GROOVE = [0.38, 0.96];                        // the grooved band, as fractions of the radius
const band = (i) => { const w = (GROOVE[1] - GROOVE[0]) / tracks.length; return [GROOVE[1] - i * w, GROOVE[1] - (i + 1) * w + 0.012]; };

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
  const playing = cur >= 0, still = calm();
  if (playing && !still) ang += dt * Math.PI * 2 * (100 / 3 / 60);   // 33 1/3 turns a minute
  const [ro, ri] = playing ? band(cur) : [1.14, 1.14];
  const want = playing ? (ro + (ri - ro) * Math.min(1, (performance.now() - t0) / 1000 / dur)) * R : R * 1.14;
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
  if (playing && !still || Math.abs(armR - want) > 0.5) kick();
}
function kick() { if (!raf && !document.hidden && disc) raf = requestAnimationFrame(frame); }

new ResizeObserver(() => render()).observe(cv);

// A tap or click on the tone arm drops the needle on the record, or lifts it. The button beside does the same
// for the keyboard and screen readers, so the canvas stays hidden from them.
function onArm(e) {
  if (!arm) return false;
  const r = cv.getBoundingClientRect(), k = W / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
  const [x1, y1, x2, y2] = arm, dx = x2 - x1, dy = y2 - y1;
  const s = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (x1 + s * dx), y - (y1 + s * dy)) < 22 * k;   // a finger-wide reach round the arm
}
cv.addEventListener('pointermove', (e) => { cv.style.cursor = onArm(e) ? 'pointer' : ''; });
cv.addEventListener('click', (e) => { if (onArm(e)) (cur < 0 ? drop(0) : lift()); });
document.fonts && document.fonts.load('16px "Geist Pixel"').then(render, render);
ui();

// The speaker and the volume line in the top bar, as on every page (js/sound-ui.js). Here the record is the sound:
// the speaker mutes it, the line sets its level. Neither opens audio before the needle is down.
{
  let muted = false;
  const apply = () => Lab.setUser(muted ? 0 : ctl.volume());
  const ctl = soundControl({ on: true, onToggle: () => { muted = !muted; apply(); ctl.show(!muted); }, onVolume: () => { if (muted) { muted = false; } apply(); ctl.show(true); } });
  Lab.setUser(readVolume());
  const bar = document.querySelector('.wv-r'); if (bar) bar.prepend(ctl.el);
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
