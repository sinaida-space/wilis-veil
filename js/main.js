// Wilis' Veil: Act II, the forest cemetery at night.
import { startProgram, finishProgram, programDone, use, vao, target, freeTarget } from './gl.js';
import * as S from './shaders.js';
import * as W from './world.js';
import * as A from './album.js';
import { initPeletier } from './peletier.js';
import * as PG from './programme.js';
import { openReader } from './reader.js';
import { initFoyer } from './versions.js';
import * as D from './dialogue.js';
import { clamp, smoothstep, norm, add, sub, scale, cross, dot, perspective, lookAt, mul, spline, pathX, terrainH, GRAVE } from './math.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene'), overlay = $('overlay'), enterBtn = $('enter'), hud = $('hud');
const gate = $('gate'), gateBar = $('gate-bar');
const furniture = [overlay, document.querySelector('.shell'), document.querySelector('.bar-bottom')];
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
// Reduced motion: the menu toggle overrides the OS setting and is remembered ('wv-motion' = 'reduce' | 'full').
let reduced = motionQuery.matches, motionPref = null;
try { motionPref = localStorage.getItem('wv-motion'); } catch (e) { /* storage unavailable */ }
const motionBtn = $('mn-motion');
function applyMotion() {
  reduced = motionPref ? motionPref === 'reduce' : motionQuery.matches;
  document.documentElement.classList.toggle('reduce', reduced);
  document.documentElement.classList.toggle('full', !reduced);   // undoes the OS reduced-motion CSS (css: html:not(.full))
  motionBtn.setAttribute('aria-pressed', String(reduced));
}
motionQuery.addEventListener('change', applyMotion);
motionBtn.addEventListener('click', () => {
  motionPref = reduced ? 'full' : 'reduce';
  try { localStorage.setItem('wv-motion', motionPref); } catch (e) { /* storage unavailable */ }
  applyMotion();
});
applyMotion();
const TAU = Math.PI * 2;

// ---------- Quality tiers ----------
const TIERS = [
  { name: 'low', dpr: 1.5, scale: 0.5, grass: 17000, bloom: 4, motes: 30, dust: 380, rays: 16, pixel: true, shadow: 1024, soft: 2.2, ao: 0, ssr: false },
  { name: 'medium', dpr: 1.25, scale: 0.62, grass: 40000, bloom: 5, motes: 50, dust: 750, rays: 24, pixel: true, shadow: 2048, soft: 1.3, ao: 8, ssr: true },
  { name: 'high', dpr: 2, scale: 0.85, grass: 72000, bloom: 6, motes: 70, dust: 1300, rays: 32, pixel: false, shadow: 2048, soft: 1.0, ao: 12, ssr: true },
];
const coarse = matchMedia('(pointer: coarse)').matches;
const safariUA = /^((?!chrome|chromium|crios|fxios|android|edg).)*safari/i.test(navigator.userAgent);   // starts low, never upgrades mid-walk
let tierIdx = coarse || safariUA ? 0 : 1, tier = TIERS[tierIdx], resScale = tier.scale, mayUpgrade = !coarse && !safariUA;

// ---------- State ----------
const MOON = norm([-0.22, 0.3, -1]);
// One road from the village (0) to Giselle's grave (1); the forest edge sits at EDGE.
const EDGE = 0.45;
const STATIONS = [EDGE, 0.632, 0.813, 1];                  // keys 1-4: the Act II stations
// Act I, seven stations along the village road (working titles, not shown):
// dawn on the hill, two doors, the petals, Berthe's warning, horns, harvest and the reveal, the sword and the mad scene.
// Each holds a composition: [progress, yaw (+ right), pitch, dolly back (m), dolly side (m, + right)].
// The dolly moves the camera off the road so a close subject sits in its surroundings.
// Each is framed like a 1959 stage photograph: a low horizon, a strong diagonal, open sky as negative space.
const STAGE = [[0, -0.42, 0.1], [0.042, 0.06, 0.07], [0.079, -0.3, -0.12], [0.108, -0.7, 0.06, 4.5, 2.2], [0.208, 0.88, 0.08],
  [0.275, -0.62, 0.03], [0.335, 0.1, 0.02], [EDGE, 0, 0]];
const ACT1 = STAGE.slice(0, 7).map((s) => s[0]);
const ANCHORS = [...ACT1, ...STATIONS];   // every stop on the walk (reduced-motion steps, the station magnet)
// Your walk is the clock: autumn sun in the village, dusk past the last station, moonlight from the forest edge.
const dayAt = (p) => 1 - smoothstep(0.33, EDGE, p);
const floodAt = (p) => smoothstep(0.34, EDGE - 0.004, p);   // the exposure falls between the last village station and the forest edge
function stageAt(p) {
  let i = 0;
  while (i < STAGE.length - 2 && p > STAGE[i + 1][0]) i++;
  const [a, b] = [STAGE[i], STAGE[i + 1]], t = smoothstep(0, 1, clamp((p - a[0]) / (b[0] - a[0]), 0, 1));
  const g = (k) => (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * t;
  return [g(1), g(2), g(3), g(4)];
}
const camPts = [];
for (let z = 62; z >= -58; z -= 6) camPts.push([pathX(z), terrainH(pathX(z), z) + 1.55, z]);

// Act I light and dust. dust.arrive: 1 = the curtain's particles have just landed, 0 = settled.
const sun = { uv: [0.5, 0.5], on: 0 }, dust = { arrive: 0, mist: 0 };   // mist: the same for Act II (mist and fireflies)
let entered = false, veil = 1, time = 0, mtime = 0, last = performance.now();
let prog = 0, progTarget = 0, shift = 0.3, curAct = '', soundScene = '';
let ready = false, gateDone = false, wantIn = false, readyMs = 0, light = false;
const calm = () => reduced || light;   // reduced motion or the Light version: non-essential motion stops
const look = { hx: 0, hy: 0, dragYaw: 0, dragPitch: 0, keyYaw: 0, yaw: 0, pitch: 0 };
const ptr = { x: 0, y: 0, moved: -10, down: false, id: -1, lx: 0, ly: 0, w: 0.2, world: [0, 0, 0] };
const keys = new Set();
const touches = new Set();
const orbit = { on: false, center: [0, 0, 0], yaw: 0, pitch: 0.2, dist: 6, distT: 6 };
const orbitBtn = $('orbit');

// Restore position after a context-loss reload (the gate was already answered).
let restore = null;
try {
  restore = JSON.parse(sessionStorage.getItem('wv-state') || 'null');
  sessionStorage.removeItem('wv-state');
  if (restore) { progTarget = prog = restore.p; light = localStorage.getItem('wv-graphics') === 'light'; }
} catch (e) { /* storage unavailable */ }

// ---------- Entry: one consent step on black, the scene loads behind it ----------
function setProgress(f) { gateBar.style.transform = `scaleX(${clamp(f, 0, 1)})`; }
function openPoster() {
  if (gateDone) return;
  gateDone = true;
  gate.classList.add('gone');
  furniture.forEach((el) => { el.inert = false; });
  overlay.classList.remove('wait');
  if (restore && restore.e) { enter(); return; }
  pel.open('plan');   // after the choices: the Salle Le Peletier, the contents of the site
}
// Two choices, nothing preselected: sound (only remembered, sound is not built yet) and graphics.
// Light = the Low tier without SSAO, SSR or trails, less bloom, calm motion. It doubles as the low-power mode.
const choice = { sound: null, graphics: null };
const goBtn = $('go'), goHint = $('go-hint');
const HINTS = { both: 'Choose sound and graphics to enter.', sound: 'Choose sound to enter.', graphics: 'Choose graphics to enter.' };
const missing = () => (!choice.sound && !choice.graphics ? 'both' : !choice.sound ? 'sound' : !choice.graphics ? 'graphics' : null);
function refreshGate() {
  const m = missing();
  goBtn.setAttribute('aria-disabled', String(!!m));
  goHint.textContent = m ? HINTS[m] : '';
}
gate.addEventListener('change', (e) => {
  if (e.target.name in choice) { choice[e.target.name] = e.target.value; refreshGate(); }
});
refreshGate();
let onLight = null;
goBtn.addEventListener('click', () => {
  const m = missing();
  if (m) { gate.querySelector(`input[name="${m === 'graphics' ? 'graphics' : 'sound'}"]`).focus(); return; }
  try { localStorage.setItem('wv-sound', choice.sound); localStorage.setItem('wv-graphics', choice.graphics); } catch (e) { /* storage unavailable */ }
  if (choice.sound === 'on' && typeof Sound !== 'undefined') Sound.init();   // user gesture: the audio context may start here
  soundOn = choice.sound === 'on'; showSound();
  light = choice.graphics === 'light';
  if (light && onLight) onLight();
  wantIn = true;
  if (ready) openPoster(); else gate.classList.add('waiting');
});
function becomeReady() {
  ready = true;
  readyMs = Math.round(performance.now());
  setProgress(1);
  if (wantIn || restore) openPoster();
}

function setOrbit(on) {
  orbit.on = on && entered;
  orbitBtn.setAttribute('aria-pressed', String(orbit.on));
  document.body.classList.toggle('orbiting', orbit.on);
}
orbitBtn.addEventListener('click', () => setOrbit(!orbit.on));

function enter() {
  if (!gateDone) return;
  if (entered) { progTarget = ANCHORS.find((a) => a > progTarget + 1e-3) ?? 1; return; }   // walk on to the next station
  entered = true;
  document.body.classList.add('in-forest');
  overlay.classList.add('gone');
  overlay.setAttribute('aria-hidden', 'true');
  canvas.focus({ preventScroll: true });
}
function leave() {
  entered = false;
  setOrbit(false);
  document.body.classList.remove('in-forest');
  overlay.classList.remove('gone');
  overlay.removeAttribute('aria-hidden');
  enterBtn.focus();
}
enterBtn.addEventListener('click', () => enter());
// The Salle Le Peletier replaces the contents page. Its stage opens onto the world: Act I lands on the poster
// over the village start, Act II in the forest. The foyer and the archive live inside it.
const pel = initPeletier({
  isLight: () => light, isReduced: () => reduced,
  onVisit: (k) => PG.visit(k), onBook: (el) => openReader(el),
  onRoom: (k) => {
    if (k === 'act1') { if (entered) leave(); prog = progTarget = 0; enterBtn.focus({ preventScroll: true }); }
    else { goTo(EDGE); prog = EDGE; }
  },
});
PG.init(ANCHORS);
document.querySelector('.pel-book').addEventListener('click', (e) => openReader(e.currentTarget));
initFoyer(document.querySelector('#pel-foyer .vs-list'), (from) => openReader(from, 0));
function goTo(p) { if (!gateDone) return; if (!entered) enter(); progTarget = p; }

// ---------- The frame: wordmark, sound toggle, menu ----------
const sndBtn = $('snd'), menu = $('menu'), menuBtn = $('menu-open');
let soundOn = false, menuFrom = null;
try { soundOn = localStorage.getItem('wv-sound') === 'on'; } catch (e) { /* storage unavailable */ }
function showSound() { sndBtn.setAttribute('aria-pressed', String(soundOn)); sndBtn.querySelector('.snd-state').textContent = soundOn ? 'on' : 'off'; }
// Turning sound on is a user gesture: a visitor who entered without sound gets the audio context on this click.
function setSound(on) {
  soundOn = on;
  try { localStorage.setItem('wv-sound', on ? 'on' : 'off'); } catch (e) { /* storage unavailable */ }
  if (typeof Sound !== 'undefined') { Sound.mute(!on); if (on) Sound.init(); }
  showSound();
}
showSound();
sndBtn.addEventListener('click', () => setSound(!soundOn));
addEventListener('keydown', (e) => {
  if (e.code !== 'KeyM' || !gateDone || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (e.target.closest && e.target.closest('input, textarea, select')) return;
  setSound(!soundOn);
});
const menuOpen = () => !menu.hidden;
function openMenu() {
  menuFrom = document.activeElement;
  menu.hidden = false; menuBtn.setAttribute('aria-expanded', 'true');
  menu.querySelector('.mn-title').focus({ preventScroll: true });
}
function closeMenu(back = true) {
  menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false');
  if (back && menuFrom && menuFrom.isConnected) menuFrom.focus({ preventScroll: true });
}
function home() {   // the start: the Salle Le Peletier plan, the walk back at its first step
  if (!gateDone) return;
  if (entered) leave();
  prog = progTarget = 0;
  pel.open('plan');
}
function walkTo(p) {
  if (!gateDone) return;
  if (pel.covering) pel.close();
  enter(); prog = progTarget = p;
}
const ROUTES = {
  hall: () => { if (gateDone) pel.open('hall'); }, versions: () => { if (gateDone) pel.open('foyer'); },
  ...Object.fromEntries(['auditorium', 'pit', 'backstage', 'rue'].map((k) => [k, () => { if (gateDone) pel.open(k); }])),
  act1: () => walkTo(0), act2: () => walkTo(EDGE), programme: () => PG.open(menuBtn), start: home,
};
menuBtn.addEventListener('click', openMenu);
menu.addEventListener('click', (e) => {
  if (e.target.closest('.mn-close')) { closeMenu(); return; }
  const b = e.target.closest('[data-go]');
  if (b) { closeMenu(false); ROUTES[b.dataset.go](); }
});
menu.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.preventDefault(); closeMenu(); }
  else if (e.key === 'Tab') {
    const f = [...menu.querySelectorAll('button, a[href]')].filter((x) => x.offsetParent);
    const first = f[0], lastEl = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || !menu.contains(document.activeElement))) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
  }
  if (e.code !== 'KeyM') e.stopPropagation();   // the walk does not move under the menu
});
document.querySelector('.shell-mark').addEventListener('click', (e) => { e.preventDefault(); home(); });
// The one controls line, in the walk and in the menu.
const HINT = coarse ? 'Swipe to walk · drag to look' : 'Scroll or ↑ ↓ to walk · ← → to look · M for sound';
document.querySelectorAll('[data-hint]').forEach((el) => { el.textContent = HINT; });
D.init({ isBlocked: () => pel.covering || PG.isOpen() || menuOpen() });
const walkline = document.querySelector('.walkline span');
function setAct(act) {
  if (act === curAct) return;
  curAct = act;
  document.querySelectorAll('[data-nav="act1"], [data-nav="act2"]').forEach((b) => {
    if (b.dataset.nav === act) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
}

// ---------- WebGL ----------
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
function fallback() {
  $('nogl').hidden = false;
  enterBtn.hidden = true;
  document.body.classList.add('no-gl');
  becomeReady();
}
if (!gl) fallback();
else init().catch((err) => { console.error(err); fallback(); });

// Yield to the browser between loading steps (rAF while visible, a task when hidden).
function nextFrame() { return new Promise((r) => { requestAnimationFrame(() => r()); setTimeout(r, 34); }); }

async function init() {
  const par = gl.getExtension('KHR_parallel_shader_compile');
  // Float targets: full float where offered, else half float (older iOS Safari), else RGBA8 (the G-buffer
  // distance then clamps at 1 m, so the sky, haze and god-rays degrade; the alloc() check falls back too).
  const hdr = (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) ? gl.RGBA16F : gl.RGBA8;
  let fmt = hdr;

  // Every program starts compiling at once; the geometry is built while the driver works.
  const SRC = {
    sky: [S.FS_VERT, S.SKY_FRAG], terrain: [S.TERRAIN_VERT, S.TERRAIN_FRAG],
    blade: [S.BLADE_VERT, S.GRASS_FRAG],
    tree: [S.TREE_VERT, S.TREE_FRAG], stone: [S.STONE_VERT, S.STONE_FRAG], paint: [S.VILLAGE_VERT, S.VILLAGE_FRAG], paintD: [S.VILLAGE_VERT, S.DEPTH_FRAG],
    dancer: [S.FS_VERT, S.DANCER_FRAG], sheet: [S.SHEET_VERT, S.SHEET_FRAG],
    ssao: [S.FS_VERT, S.SSAO_FRAG], blur: [S.FS_VERT, S.BLUR_FRAG], ssr: [S.FS_VERT, S.SSR_FRAG],
    mote: [S.MOTE_VERT, S.MOTE_FRAG], trail: [S.FS_VERT, S.TRAIL_FRAG],
    down: [S.FS_VERT, S.DOWN_FRAG], up: [S.FS_VERT, S.UP_FRAG], comp: [S.FS_VERT, S.COMPOSITE_FRAG], ray: [S.FS_VERT, S.RAY_FRAG],
    treeD: [S.TREE_VERT, S.DEPTH_FRAG], stoneD: [S.STONE_VERT, S.DEPTH_FRAG],
  };
  const pending = {};
  for (const k in SRC) pending[k] = startProgram(gl, ...SRC[k]);

  const STEPS = 7;
  let step = 0;
  const tick = async (f = 0) => { setProgress((step + f) / STEPS); await nextFrame(); };

  // ---------- Geometry, in chunks across frames ----------
  await tick();
  const terr = W.buildTerrain(); step++; await tick();
  const blade = W.buildBlade();
  const gI = await W.scatterMeadow(TIERS[2].grass, 7, tick); step++;
  const treeInst = W.scatterTrees(4, 21);
  const treeMesh = treeInst.map((_, i) => W.buildTree(101 + i * 17)); step++; await tick();
  const graves = W.scatterGraves(33);
  const stoneMesh = [W.buildCross(), W.buildHeadstone(), W.buildGiselle()];
  const anchors = W.wiliAnchors(5);
  // Act I: the village as an engraved vignette.
  const fl = W.buildVillage();
  const NW = anchors.length;
  step++; await tick();

  // ---------- Programs ----------
  if (par) while (!Object.values(pending).every((p) => programDone(gl, par, p))) await tick();
  const P = {};
  for (const k in pending) P[k] = finishProgram(gl, pending[k]);
  step++; await tick();

  // ---------- Buffers ----------
  const terrain = vao(gl, P.terrain, { aPos: { data: terr.pos, size: 3 }, aNor: { data: terr.nor, size: 3 } }, terr.idx);
  const grass = vao(gl, P.blade, { aPos: { data: blade.pos, size: 3 }, aInst: { data: gI.a, size: 4, div: 1 }, aInst2: { data: gI.b, size: 4, div: 1 } }, blade.idx);
  const trees = treeInst.map((inst, i) => {
    const t = treeMesh[i];
    return { ...vao(gl, P.tree, { aPos: { data: t.pos, size: 3 }, aNor: { data: t.nor, size: 3 }, aT: { data: t.t, size: 1 }, aInst: { data: inst.a, size: 4, div: 1 }, aScale: { data: inst.s, size: 1, div: 1 } }, t.idx), n: inst.n };
  });
  const stoneVao = (mesh, inst) => ({ ...vao(gl, P.stone, { aPos: { data: mesh.pos, size: 3 }, aNor: { data: mesh.nor, size: 3 }, aInst: { data: inst.a, size: 4, div: 1 }, aInst2: { data: inst.b, size: 4, div: 1 } }, mesh.idx), n: inst.n });
  const stones = [stoneVao(stoneMesh[0], graves.cross), stoneVao(stoneMesh[1], graves.stone), stoneVao(stoneMesh[2], graves.giselle)];
  const flats = vao(gl, P.paint, { aPos: { data: fl.pos, size: 3 }, aNor: { data: fl.nor, size: 3 }, aC: { data: fl.c, size: 1 } }, fl.idx);
  const wiliA = new Float32Array(64), wiliB = new Float32Array(64), pose = new Float32Array(64);
  const facing = anchors.map(() => 1);
  const empty = gl.createVertexArray();

  // ---------- Dancer atlas: 4 x 4 lantern slides, mipmapped for the soft focus ----------
  const ATLAS = 640;
  const atlasT = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, atlasT);
  gl.texStorage2D(gl.TEXTURE_2D, 6, gl.RGBA8, ATLAS, ATLAS);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const atlasF = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, atlasF);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, atlasT, 0);

  // ---------- Shadow map (moon, orthographic, follows the camera) ----------
  let SM = null;
  function allocShadow() {
    if (SM && SM.size === tier.shadow) return;
    if (SM) { gl.deleteTexture(SM.t); gl.deleteFramebuffer(SM.f); }
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, tier.shadow, tier.shadow);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    SM = { t, f, size: tier.shadow, lvp: new Float32Array(16) };
  }
  const SH_R = 20;
  const ortho = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
  const LX = norm(cross([0, 1, 0], MOON)), LY = cross(MOON, LX);
  function lightMatrix() {
    const c0 = add(cam.pos, scale(norm([cam.fwd[0], 0, cam.fwd[2]]), SH_R * 0.6));
    // Snap the centre to whole texels so the shadows do not shimmer as we walk.
    const tx = (2 * SH_R) / SM.size;
    const dx = Math.round(dot(c0, LX) / tx) * tx - dot(c0, LX), dy = Math.round(dot(c0, LY) / tx) * tx - dot(c0, LY);
    const c = add(c0, add(scale(LX, dx), scale(LY, dy)));
    SM.lvp = mul(ortho(SH_R, 1, 110), lookAt(add(c, scale(MOON, 60)), c, [0, 1, 0]));
  }

  // ---------- Render targets ----------
  let T = null;
  function alloc() {
    const dpr = Math.min(devicePixelRatio || 1, tier.dpr);
    const cw = Math.max(1, Math.round(innerWidth * dpr)), ch = Math.max(1, Math.round(innerHeight * dpr));
    canvas.width = cw; canvas.height = ch;
    if (T) {
      [T.scene, T.glow, T.trail[0], T.trail[1], T.aoA, T.aoB, T.ssr, ...T.bloom].forEach((x) => freeTarget(gl, x));
      gl.deleteRenderbuffer(T.depth);
      gl.deleteTexture(T.gbuf);
    }
    const sw = Math.max(16, Math.round(cw * resScale)), sh = Math.max(16, Math.round(ch * resScale));
    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, sw, sh);
    const scene = target(gl, sw, sh, fmt, depth);
    if (!scene.ok && fmt !== gl.RGBA8) { freeTarget(gl, scene); fmt = gl.RGBA8; T = null; return alloc(); }
    const filt = tier.pixel ? gl.NEAREST : gl.LINEAR;
    gl.bindTexture(gl.TEXTURE_2D, scene.t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt);
    // G-buffer: world normal + distance, second colour attachment of the scene.
    const gbuf = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, gbuf);
    gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, sw, sh);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);   // linear, so the inked contour is antialiased
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, gbuf, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    const hw = Math.max(8, sw >> 1), hh = Math.max(8, sh >> 1);
    const bloom = [];
    for (let i = 0; i < tier.bloom; i++) bloom.push(target(gl, Math.max(2, sw >> (i + 1)), Math.max(2, sh >> (i + 1)), fmt));
    T = {
      cw, ch, sw, sh, depth, scene, bloom,
      glow: target(gl, sw, sh, fmt, depth),
      trail: [target(gl, sw, sh, fmt), target(gl, sw, sh, fmt)],
      gbuf, aoA: target(gl, hw, hh, fmt), aoB: target(gl, hw, hh, fmt), ssr: target(gl, hw, hh, fmt),
      cur: 0,
    };
    allocShadow();
  }
  alloc();
  addEventListener('resize', alloc);

  // ---------- Input ----------
  const fwdKeys = ['ArrowUp', 'KeyW'], backKeys = ['ArrowDown', 'KeyS'];
  let stepLock = 0, lastGlide = -9;
  const glide = (amount) => {
    if (!entered) return;
    lastGlide = time;
    if (reduced) {
      if (time < stepLock) return;
      stepLock = time + 0.7;
      let i = ANCHORS.findIndex((s) => s >= progTarget - 1e-3);
      if (i < 0) i = ANCHORS.length - 1;
      progTarget = ANCHORS[clamp(i + Math.sign(amount), 0, ANCHORS.length - 1)];
      return;
    }
    progTarget = clamp(progTarget + amount, 0, 1);
  };
  addEventListener('wheel', (e) => {
    if (pel.covering) return;
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    if (orbit.on) { orbit.distT = clamp(orbit.distT * (1 + e.deltaY * k * 0.001), 2.5, 16); return; }
    glide(e.deltaY * k * 0.00032);
  }, { passive: true });

  canvas.addEventListener('pointerdown', (e) => {
    touches.add(e.pointerId);
    if (ptr.down) return;
    ptr.down = true; ptr.id = e.pointerId; ptr.lx = e.clientX; ptr.ly = e.clientY; ptr.type = e.pointerType;
    canvas.setPointerCapture(e.pointerId);
  });
  const release = (e) => { touches.delete(e.pointerId); if (e.pointerId === ptr.id) ptr.down = false; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  addEventListener('pointermove', (e) => {
    ptr.x = e.clientX / innerWidth * 2 - 1;
    ptr.y = 1 - e.clientY / innerHeight * 2;
    ptr.moved = time;
    if (!ptr.down || e.pointerId !== ptr.id) return;
    const dx = e.clientX - ptr.lx, dy = e.clientY - ptr.ly;
    ptr.lx = e.clientX; ptr.ly = e.clientY;
    if (orbit.on) {
      orbit.yaw -= dx * 0.006;
      orbit.pitch = clamp(orbit.pitch + dy * 0.004, 0.04, 1.2);
      return;
    }
    // Touch: one finger looks around, two fingers glide.
    // Touch: swiping up or down walks the road, sideways looks around.
    if (ptr.type === 'touch') { glide(-dy * 0.0014); look.dragYaw = clamp(look.dragYaw + dx * 0.004, -0.9, 0.9); return; }
    look.dragYaw = clamp(look.dragYaw + dx * 0.004, -0.9, 0.9);
    look.dragPitch = clamp(look.dragPitch - dy * 0.003, -0.35, 0.35);
  });

  addEventListener('keydown', (e) => {
    if (pel.covering) return;   // the theatre has its own keys
    if (e.code === 'KeyH') { hud.hidden = !hud.hidden; return; }
    if (e.code === 'KeyT') { tierIdx = (tierIdx + 1) % TIERS.length; setTier(tierIdx); mayUpgrade = false; return; }
    if (!entered) return;
    if (e.code === 'KeyO') { setOrbit(!orbit.on); return; }
    if (e.code === 'Escape') { if (orbit.on) setOrbit(false); else leave(); return; }
    if (orbit.on) return;
    const d = /^Digit([1-4])$/.exec(e.code);
    if (d) { progTarget = STATIONS[+d[1] - 1]; return; }
    if ([...fwdKeys, ...backKeys, 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
      if (reduced && !e.repeat) glide(fwdKeys.includes(e.code) ? 1 : backKeys.includes(e.code) ? -1 : 0);
      keys.add(e.code);
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  function setTier(i) {
    tier = light ? LIGHT : TIERS[i]; resScale = tier.scale; alloc();
  }
  const LIGHT = { ...TIERS[0], name: 'light', bloom: 3, motes: 20, dust: 220, rays: 10 };
  onLight = () => { tierIdx = 0; mayUpgrade = false; setTier(0); };

  // ---------- Performance: dynamic resolution, then tier ----------
  const perf = { acc: 0, frames: 0, fps: 60, slow: 0, fast: 0 };
  function adapt(dt) {
    perf.acc += dt; perf.frames++;
    if (perf.acc < 1) return;
    const avg = perf.acc / perf.frames;
    perf.fps = Math.round(1 / avg);
    perf.acc = 0; perf.frames = 0;
    if (avg > 1 / 50) {
      perf.fast = 0;
      if (resScale > tier.scale * 0.62) { resScale = Math.max(tier.scale * 0.6, resScale - 0.07); alloc(); }
      else if (++perf.slow >= 2 && tierIdx > 0) { mayUpgrade = false; perf.slow = 0; setTier(--tierIdx); }
    } else if (avg < 1 / 57) {
      perf.slow = 0;
      if (resScale < tier.scale - 0.01) { resScale = Math.min(tier.scale, resScale + 0.04); alloc(); }
      else if (mayUpgrade && ++perf.fast >= 4 && tierIdx < TIERS.length - 1) { mayUpgrade = false; setTier(++tierIdx); }
    }
    if (!hud.hidden) hud.textContent = `${perf.fps} fps · ${tier.name} · ${T.sw}×${T.sh} of ${T.cw}×${T.ch} · ready ${readyMs} ms`;
  }

  // ---------- Frame ----------
  const cam = { pos: [0, 0, 0], fwd: [0, 0, -1], right: [1, 0, 0], up: [0, 1, 0], vp: null, tan: [1, 1] };

  function updateCamera(dt) {
    let kf = 0;
    if (!reduced) {
      if (fwdKeys.some((k) => keys.has(k))) kf += 1;
      if (backKeys.some((k) => keys.has(k))) kf -= 1;
      if (kf) glide(kf * dt * 0.07);
    }
    if (entered && !reduced && time - lastGlide > 1.2) {
      const near = ANCHORS.reduce((a, b) => (Math.abs(b - progTarget) < Math.abs(a - progTarget) ? b : a));
      if (Math.abs(near - progTarget) < 0.04) progTarget += (near - progTarget) * (1 - Math.exp(-dt * 2));
    }
    const ease = 1 - Math.exp(-dt * 1.3);
    prog = reduced ? progTarget : prog + (progTarget - prog) * ease;

    // Look: pointer hover nudges, drag and keys add more, all spring back.
    const hoverOn = !ptr.down && ptr.type !== 'touch' && time - ptr.moved < 6;
    look.hx += ((hoverOn ? ptr.x : 0) - look.hx) * (1 - Math.exp(-dt * 2));
    look.hy += ((hoverOn ? ptr.y : 0) - look.hy) * (1 - Math.exp(-dt * 2));
    const kYaw = (keys.has('ArrowRight') ? 0.6 : 0) - (keys.has('ArrowLeft') ? 0.6 : 0);
    look.keyYaw += (kYaw - look.keyYaw) * (1 - Math.exp(-dt * 2.5));
    if (!ptr.down) {
      const spring = 1 - Math.exp(-dt * 1.6);
      look.dragYaw -= look.dragYaw * spring;
      look.dragPitch -= look.dragPitch * spring;
    }
    const idle = calm() ? 0 : 1;
    const portrait = T.cw / T.ch < 0.8;
    // The poster sets the vanishing point in the right two thirds; walking recentres it.
    const shiftT = entered ? 0 : portrait ? 0.3 : 0.36;
    shift += (shiftT - shift) * (calm() ? 1 : 1 - Math.exp(-dt * 1.5));
    const st = orbit.on ? [0, 0, 0, 0] : stageAt(prog);
    look.yaw = (look.debug || 0) + st[0] + look.hx * 0.12 + look.dragYaw + look.keyYaw + Math.sin(time * 0.1) * 0.02 * idle;
    // Portrait: the tall frame already holds the sky, so the walk looks a little down and halves the station tilt.
    look.pitch = (portrait ? 0.02 - 0.13 * (1 - veil) + st[1] * 0.5 : -0.05 + st[1]) + look.hy * 0.06 + look.dragPitch + Math.sin(time * 0.15) * 0.008 * idle;

    let pos = spline(camPts, prog);
    pos[1] += Math.sin(time * 0.4) * 0.015 * idle;
    let fwd = norm(sub(spline(camPts, Math.min(prog + 0.01, 1)), spline(camPts, Math.max(prog - 0.01, 0))));
    fwd = norm([fwd[0], 0, fwd[2]]);
    const toGrave = norm([GRAVE.x - pos[0], 0, GRAVE.z - pos[2]]);
    fwd = norm(add(scale(fwd, 1 - smoothstep(0.8, 1, prog)), scale(toGrave, smoothstep(0.8, 1, prog))));
    let right = norm(cross(fwd, [0, 1, 0]));
    if (st[2] || st[3]) {   // the station's dolly: step back and aside, keeping the eye height over the ground
      const h0 = terrainH(pos[0], pos[2]);
      pos = add(pos, add(scale(fwd, -st[2]), scale(right, st[3])));
      pos[1] += terrainH(pos[0], pos[2]) - h0;
    }
    fwd = norm(add(scale(fwd, Math.cos(look.yaw)), scale(right, Math.sin(look.yaw))));
    right = norm(cross(fwd, [0, 1, 0]));
    fwd = norm(add(scale(fwd, Math.cos(look.pitch)), [0, Math.sin(look.pitch), 0]));
    let up = cross(right, fwd);
    if (orbit.on) {
      if (!orbit.was) {
        // Orbit around a point a few steps ahead on the path.
        const c = add(pos, scale(norm([fwd[0], 0, fwd[2]]), 5));
        c[1] = terrainH(c[0], c[2]) + 0.9;
        orbit.center = c;
        orbit.yaw = Math.atan2(pos[0] - c[0], pos[2] - c[2]);
        orbit.pitch = 0.15; orbit.dist = orbit.distT = 5;
      }
      orbit.dist += (orbit.distT - orbit.dist) * (1 - Math.exp(-dt * 4));
      const c = orbit.center, cp = Math.cos(orbit.pitch);
      pos = add(c, scale([Math.sin(orbit.yaw) * cp, Math.sin(orbit.pitch), Math.cos(orbit.yaw) * cp], orbit.dist));
      pos[1] = Math.max(pos[1], terrainH(pos[0], pos[2]) + 0.4);
      fwd = norm(sub(c, pos));
      right = norm(cross(fwd, [0, 1, 0]));
      up = cross(right, fwd);
    }
    orbit.was = orbit.on;

    const asp = T.cw / T.ch;
    // Portrait phones: a narrower view with the horizon low, so the dancers and the moon fill it.
    // On the phone poster the view narrows so the Wilis read larger beside the title.
    const tanV = asp < 0.8 ? 0.78 * (1 - 0.6 * veil) : Math.max(0.47, Math.min(0.68 / asp, 0.95));
    const proj = perspective(2 * Math.atan(tanV), asp, 0.1, 260);
    proj[8] = -shift;   // off-axis: NDC x moves by +shift
    const view = lookAt(pos, add(pos, fwd), [0, 1, 0]);
    Object.assign(cam, { pos, fwd, right, up, vp: mul(proj, view), tan: [tanV * asp, tanV] });
    { // The sun's place on screen, for the god-rays (it may lie off screen; behind the camera it fades out).
      const m = cam.vp, s = add(pos, scale(MOON, 1000));
      const cx = m[0] * s[0] + m[4] * s[1] + m[8] * s[2] + m[12], cy = m[1] * s[0] + m[5] * s[1] + m[9] * s[2] + m[13], cw = m[3] * s[0] + m[7] * s[1] + m[11] * s[2] + m[15];
      const w = Math.max(cw, 1e-3), nx = cx / w, ny = cy / w;
      sun.uv = [nx * 0.5 + 0.5, ny * 0.5 + 0.5];
      sun.on = cw > 0 ? 1 - smoothstep(1.2, 2.6, Math.max(Math.abs(nx), Math.abs(ny))) : 0;
    }

    // The pointer in the world: where its ray meets a plane at dancer height.
    const rd = norm(add(fwd, add(scale(right, (ptr.x - shift) * tanV * asp), scale(up, ptr.y * tanV))));
    const planeY = terrainH(pos[0], pos[2]) + 0.9;
    let t = rd[1] < -0.02 ? (planeY - pos[1]) / rd[1] : 12;
    t = clamp(t, 2, 22);
    ptr.world = add(pos, scale(rd, t));
    const active = ptr.down || time - ptr.moved < 1.5;
    ptr.w += ((active ? 1 : 0.15) - ptr.w) * (1 - Math.exp(-dt * (active ? 4 : 0.6)));
  }

  // Dancers drift slowly; each holds a pose (port de bras or arabesque) and eases between them.
  function updateWilis(dt) {
    const tt = mtime;
    anchors.forEach((a, i) => {
      const sp = a.sp * 0.6, ang = tt * sp + a.ph * TAU;
      const x = a.ax + Math.cos(ang) * a.rad, z = a.az + Math.sin(2 * ang) * a.rad * 0.45;
      const vx = -Math.sin(ang) * a.rad * sp, vz = Math.cos(2 * ang) * a.rad * 0.9 * sp;
      wiliA.set([x, terrainH(x, z) + 0.03, z, Math.atan2(vx, vz)], i * 4);
      wiliB.set([a.ph, a.sc, a.br, Math.min(1, Math.hypot(vx, vz) * 2.2)], i * 4);
      const side = Math.sign(vx * cam.right[0] + vz * cam.right[2]) || 1;
      facing[i] += (side - facing[i]) * (calm() ? 1 : 1 - Math.exp(-dt * 0.8));
      const arab = smoothstep(0.25, 0.75, 0.5 + 0.5 * Math.sin(tt * 0.09 + a.ph * 9));
      pose.set([arab, tt * 0.5 + a.ph * 10, facing[i], 0], i * 4);
    });
  }

  const fsDraw = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const bind = (t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : T.cw, t ? t.h : T.ch); };
  const drawI = (v, n) => { gl.bindVertexArray(v.v); gl.drawElementsInstanced(gl.TRIANGLES, v.count, gl.UNSIGNED_INT, 0, n); };

  function render() {
    lightMatrix();
    // By day the key light is the overcast overhead; it settles into the moon toward the forest.
    const day = dayAt(prog), lightDir = MOON;   // Act I: a low autumn sun ahead, behind the castle; Act II: the moon
    const hdrOk = fmt !== gl.RGBA8;
    const useAO = hdrOk && tier.ao > 0, useSSR = false;   // SSR off: too costly for what the soft print shows
    const C = {
      uCam: cam.pos, uMoonDir: lightDir, uTime: mtime, uDay: day, uWili: wiliA, uWiliB: wiliB, uWiliN: NW, uPtr: [...ptr.world, ptr.w], uVP: cam.vp,
      uShadow: SM.t, uLVP: SM.lvp, uShadowK: [1 / SM.size, tier.soft], uMirror: useSSR ? 0 : 1,
    };

    // Moon shadow map: stones and trees. The Wilis are light, they cast none.
    gl.bindFramebuffer(gl.FRAMEBUFFER, SM.f);
    gl.viewport(0, 0, SM.size, SM.size);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 3);
    const LC = { ...C, uVP: SM.lvp };
    use(gl, P.stoneD, LC);
    stones.forEach((s) => drawI(s, s.n));
    use(gl, P.treeD, LC);
    trees.forEach((t) => drawI(t, t.n));
    if (prog < 0.52) {
      use(gl, P.paintD, LC);
      gl.bindVertexArray(flats.v);
      gl.drawElements(gl.TRIANGLES, flats.count, gl.UNSIGNED_INT, 0);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // Scene (colour + G-buffer)
    bind(T.scene);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    const camU = { uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan, uShift: shift };
    use(gl, P.sky, { ...C, ...camU });
    fsDraw();
    gl.enable(gl.DEPTH_TEST);
    use(gl, P.terrain, C);
    gl.bindVertexArray(terrain.v);
    gl.drawElements(gl.TRIANGLES, terrain.count, gl.UNSIGNED_INT, 0);
    use(gl, P.stone, C);
    stones.forEach((s) => drawI(s, s.n));
    if (prog < 0.52) {   // the village is behind the walker deep in the forest
      use(gl, P.paint, C);
      gl.bindVertexArray(flats.v);
      gl.drawElements(gl.TRIANGLES, flats.count, gl.UNSIGNED_INT, 0);
    }
    use(gl, P.tree, C);
    trees.forEach((t) => drawI(t, t.n));
    use(gl, P.blade, C);
    drawI(grass, Math.min(tier.grass, gI.n));
    gl.disable(gl.DEPTH_TEST);

    // Lantern slides: one silhouette per dancer into the atlas, then mipmaps for the soft focus.
    gl.bindFramebuffer(gl.FRAMEBUFFER, atlasF);
    gl.viewport(0, 0, ATLAS, ATLAS);
    use(gl, P.dancer, { uPose: pose, uN: NW });
    fsDraw();
    gl.bindTexture(gl.TEXTURE_2D, atlasT);
    gl.generateMipmap(gl.TEXTURE_2D);

    // Glow layer: the dancers projected on fog sheets with their halos, and the motes.
    bind(T.glow);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    use(gl, P.sheet, { ...C, uAtlas: atlasT, uG: T.gbuf });
    gl.bindVertexArray(empty);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, NW * 4);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.bindVertexArray(empty);
    // Night mist; while the curtain's blue mist settles (dust.mist > 0) extra specks and fireflies fade in and out.
    const mist = dust.mist;
    if (day < 1 || mist > 0) { use(gl, P.mote, { ...C, uPx: T.sh, uMode: 0, uSettle: mist, uBase: tier.motes }); gl.drawArrays(gl.POINTS, 0, tier.motes + Math.round(420 * mist)); }
    // Day dust; while the curtain's particles settle (dust.arrive > 0) extra ones fade in and out.
    const arrive = dust.arrive;
    if (day > 0 || arrive > 0) {
      use(gl, P.mote, { ...C, uPx: T.sh, uMode: 1, uSettle: arrive, uBase: tier.dust });
      gl.drawArrays(gl.POINTS, 0, tier.dust + Math.round(900 * arrive));
    }
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(true);

    // Long exposure: the glow persists briefly and softens in place.
    const prev = T.trail[T.cur], next = T.trail[1 - T.cur];
    bind(next);
    const decay = calm() ? 0 : Math.pow(0.9, dtFrame * 60);   // Light and reduced motion: no trails
    use(gl, P.trail, { uPrev: prev.t, uGlow: T.glow.t, uDecay: decay });
    fsDraw();
    T.cur = 1 - T.cur;

    // SSAO at half resolution with a depth-aware blur.
    const R = { uG: T.gbuf, uVP: cam.vp, uCam: cam.pos, ...camU };
    if (useAO) {
      bind(T.aoA);
      use(gl, P.ssao, { ...R, uN: tier.ao });
      fsDraw();
      bind(T.aoB);
      use(gl, P.blur, { uSrc: T.aoA.t, uDir: [1 / T.aoA.w, 0] });
      fsDraw();
      bind(T.aoA);
      use(gl, P.blur, { uSrc: T.aoB.t, uDir: [0, 1 / T.aoA.h] });
      fsDraw();
    }
    // Screen-space reflections in puddles and wet marble.
    if (useSSR) {
      bind(T.ssr);
      use(gl, P.ssr, { ...R, uScene: T.scene.t, uTrail: next.t });
      fsDraw();
    }

    // Act I god-rays at half resolution, into the SSR target (SSR is off; see useSSR).
    const sunOn = day * sun.on;
    if (sunOn > 0.002 && tier.rays > 0) {
      bind(T.ssr);
      use(gl, P.ray, { uG: T.gbuf, uSunUV: sun.uv, uAspect: T.cw / T.ch, uRayN: tier.rays });
      fsDraw();
    }
    T.bloom.forEach((b, i) => {
      const src = i === 0 ? T.scene : T.bloom[i - 1];
      bind(b);
      use(gl, P.down, { uSrc: src.t, uSrc2: next.t, uUse2: i === 0 ? 1 : 0, uTexel: [1 / src.w, 1 / src.h] });
      fsDraw();
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = T.bloom.length - 1; i > 0; i--) {
      bind(T.bloom[i - 1]);
      use(gl, P.up, { uSrc: T.bloom[i].t, uTexel: [1 / T.bloom[i].w, 1 / T.bloom[i].h] });
      fsDraw();
    }
    gl.disable(gl.BLEND);

    bind(null);
    const portrait = T.cw / T.ch < 0.8;
    use(gl, P.comp, {
      uScene: T.scene.t, uTrail: next.t, uBloom: T.bloom[0].t, uAO: T.aoA.t, uSSR: T.ssr.t,
      uUseAO: useAO ? 1 : 0, uUseSSR: useSSR ? 1 : 0, uBloomNorm: 1 / T.bloom.length, uVeil: veil,
      uSunUV: sun.uv, uSunOn: sunOn, uRay: T.ssr.t,
      uExposure: 3.0, uFlood: floodAt(prog), uLite: light ? 1 : 0, uG: T.gbuf, uGTexel: [1 / T.sw, 1 / T.sh], uCam: cam.pos, ...camU, uAspect: T.cw / T.ch, uRes: [T.cw, T.ch], uPosterW: portrait ? 0.4 : 0.42,
    });
    fsDraw();
  }

  let dtFrame = 1 / 60;
  let raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    dtFrame = Math.max(dt, 1 / 240);
    if (typeof Sound !== 'undefined') {   // the mix follows the place: theatre, then the road from village to forest
      const sc = pel.covering ? (pel.phase === 'plan' ? 'plan' : (pel.room === 'rue' ? 'street' : 'theatre')) : (prog < EDGE ? 'act1' : 'act2');
      if (sc !== soundScene) { soundScene = sc; Sound.setScene(sc); }
      Sound.setProgress(prog);
    }
    D.frame(prog, ANCHORS, entered && !orbit.on && !pel.covering, Math.abs(progTarget - prog) < 0.004);
    walkline.style.transform = `scaleX(${prog.toFixed(4)})`;
    if (pel.covering) return;   // the theatre covers the world: it rests
    time += dt;
    if (!calm()) mtime += dt;   // the motion clock: calm freezes fog, grass and dancers
    veil += ((entered ? 0 : 1) - veil) * (1 - Math.exp(-dt * (calm() ? 20 : 1.6)));
    updateCamera(dt);
    setAct(prog < EDGE - 0.02 ? 'act1' : 'act2');
    updateWilis(dt);
    render();
    A.frameWalk({ prog, vp: cam.vp, active: entered && !orbit.on, still: Math.abs(progTarget - prog) > 0.02, night: floodAt(prog) > 0.5 });
    if (entered && !orbit.on) PG.walk(prog);   // the programme stamps the station you stand at
    adapt(dt);
  }
  // Context loss: stop drawing; on restore, reload where the visitor stood.
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); });
  canvas.addEventListener('webglcontextrestored', () => {
    try { sessionStorage.setItem('wv-state', JSON.stringify({ p: progTarget, e: entered })); } catch (err) { /* ignore */ }
    location.reload();
  });
  // The hook for the curtain-to-dust transition: dustSettle(t), t 0 = just arrived .. 1 = settled.
  window.__world = Object.assign(window.__world || {}, {
    dustSettle: (t) => { dust.arrive = 1 - clamp(+t || 0, 0, 1); },
    mistSettle: (t) => { dust.mist = 1 - clamp(+t || 0, 0, 1); },   // Act II: the curtain's mist and fireflies settle
    sunScreen: () => ({ x: sun.uv[0] * innerWidth, y: (1 - sun.uv[1]) * innerHeight, on: sun.on * dayAt(prog) }),
  });
  window.__wv = { perf, get tier() { return tier.name; }, get size() { return [T.sw, T.sh]; }, get readyMs() { return readyMs; }, get prog() { return prog; }, go: (p) => { progTarget = p; }, jump: (p) => { prog = progTarget = p; }, look: (r) => { look.debug = r; }, get light() { return light; }, get bloom() { return T.bloom.length; }, parallel: !!par };

  // ---------- The album: a card pinned in the scene at every station ----------
  A.initWalk({
    list: ANCHORS, go: goTo,
    anchors: ANCHORS.map((p, i) => {
      const pos = spline(camPts, p), ahead = spline(camPts, Math.min(p + 0.01, 1)), back = spline(camPts, Math.max(p - 0.01, 0));
      let f = norm([ahead[0] - back[0], 0, ahead[2] - back[2]]);
      if (p > 0.99) f = norm([GRAVE.x - pos[0], 0, GRAVE.z - pos[2]]);
      // Pinned low and to the right of the view, like a print laid on the corner of the plate.
      const yaw = (i < 7 ? STAGE[i][1] : 0) + 0.5, r = norm(cross(f, [0, 1, 0]));
      const d = add(scale(f, Math.cos(yaw)), scale(r, Math.sin(yaw)));
      return [pos[0] + d[0] * 3.6, pos[1] - 0.55, pos[2] + d[2] * 3.6];
    }),
  });

  // ---------- Warm-up: draw every program once while the gate still covers the canvas ----------
  mtime = 4;
  if (light) onLight();
  updateCamera(1 / 60);
  updateWilis(1 / 60);
  render();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  step++;
  becomeReady();
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

/*! Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837 (La Comédie de la mort, 1838). Public domain. */
