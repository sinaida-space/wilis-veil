// Wilis' Veil: Act II, the forest cemetery at night.
import { program, use, vao, target, freeTarget } from './gl.js';
import * as S from './shaders.js';
import * as W from './world.js';
import { clamp, smoothstep, norm, add, sub, scale, cross, dot, perspective, lookAt, mul, project, spline, pathX, terrainH, GRAVE } from './math.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene'), overlay = $('overlay'), enterBtn = $('enter'), hud = $('hud');
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionQuery.matches;
motionQuery.addEventListener('change', (e) => { reduced = e.matches; });

// ---------- Quality tiers ----------
const TIERS = [
  { name: 'low', dpr: 1.5, scale: 0.5, grass: 9000, ferns: 260, bloom: 4, motes: 30, pixel: true, shadow: 1024, soft: 2.2, ao: 0, ssr: false },
  { name: 'medium', dpr: 1.25, scale: 0.62, grass: 22000, ferns: 520, bloom: 5, motes: 50, pixel: true, shadow: 2048, soft: 1.3, ao: 8, ssr: true },
  { name: 'high', dpr: 2, scale: 0.85, grass: 42000, ferns: 900, bloom: 6, motes: 70, pixel: false, shadow: 2048, soft: 1.0, ao: 12, ssr: true },
];
const coarse = matchMedia('(pointer: coarse)').matches;
let tierIdx = coarse ? 0 : 1, tier = TIERS[tierIdx], resScale = tier.scale, mayUpgrade = !coarse;

// ---------- State ----------
const MOON = norm([-0.22, 0.3, -1]);
const STATIONS = [0, 0.33, 0.66, 1];
const camPts = [];
for (let z = 8; z >= -58; z -= 6) camPts.push([pathX(z), terrainH(pathX(z), z) + 1.55, z]);

let entered = false, veil = 1, time = 0, last = performance.now();
let prog = 0, progTarget = 0;
const look = { hx: 0, hy: 0, dragYaw: 0, dragPitch: 0, keyYaw: 0, yaw: 0, pitch: 0 };
const ptr = { x: 0, y: 0, moved: -10, down: false, id: -1, lx: 0, ly: 0, w: 0.2, world: [0, 0, 0] };
const keys = new Set();
const touches = new Set();
const orbit = { on: false, center: [0, 0, 0], yaw: 0, pitch: 0.2, dist: 6, distT: 6 };
const orbitBtn = $('orbit');

// Restore position after a context-loss reload.
try {
  const saved = JSON.parse(sessionStorage.getItem('wv-state') || 'null');
  sessionStorage.removeItem('wv-state');
  if (saved) { progTarget = prog = saved.p; if (saved.e) queueMicrotask(enter); }
} catch (e) { /* storage unavailable */ }

function setOrbit(on) {
  orbit.on = on && entered;
  orbitBtn.setAttribute('aria-pressed', String(orbit.on));
  document.body.classList.toggle('orbiting', orbit.on);
}
orbitBtn.addEventListener('click', () => setOrbit(!orbit.on));

function enter() {
  if (entered) { progTarget = STATIONS[0]; return; }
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
enterBtn.addEventListener('click', enter);
document.querySelector('[data-nav="act2"]').addEventListener('click', enter);

// ---------- WebGL ----------
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
function fallback() {
  $('nogl').hidden = false;
  enterBtn.hidden = true;
  document.body.classList.add('no-gl');
}
if (!gl) fallback();
else {
  try { init(); } catch (err) { console.error(err); fallback(); }
}

function init() {
  const hdr = gl.getExtension('EXT_color_buffer_float') ? gl.RGBA16F : gl.RGBA8;
  let fmt = hdr;

  const P = {
    sky: program(gl, S.FS_VERT, S.SKY_FRAG),
    terrain: program(gl, S.TERRAIN_VERT, S.TERRAIN_FRAG),
    grass: program(gl, S.GRASS_VERT, S.FLAT_FRAG),
    tree: program(gl, S.TREE_VERT, S.TREE_FRAG),
    stone: program(gl, S.STONE_VERT, S.STONE_FRAG),
    wili: program(gl, S.WILI_VERT, S.WILI_FRAG),
    ssao: program(gl, S.FS_VERT, S.SSAO_FRAG),
    blur: program(gl, S.FS_VERT, S.BLUR_FRAG),
    ssr: program(gl, S.FS_VERT, S.SSR_FRAG),
    mote: program(gl, S.MOTE_VERT, S.MOTE_FRAG),
    trail: program(gl, S.FS_VERT, S.TRAIL_FRAG),
    down: program(gl, S.FS_VERT, S.DOWN_FRAG),
    up: program(gl, S.FS_VERT, S.UP_FRAG),
    shaft: program(gl, S.FS_VERT, S.SHAFT_FRAG),
    comp: program(gl, S.FS_VERT, S.COMPOSITE_FRAG),
  };

  // ---------- Geometry ----------
  const terr = W.buildTerrain();
  const terrain = vao(gl, P.terrain, { aPos: { data: terr.pos, size: 3 }, aNor: { data: terr.nor, size: 3 } }, terr.idx);

  const blade = W.buildBlade(), fern = W.buildFern();
  const gI = W.scatterGrass(TIERS[2].grass, 7), fI = W.scatterFerns(TIERS[2].ferns, 9);
  const grass = vao(gl, P.grass, { aPos: { data: blade.pos, size: 3 }, aT: { data: blade.t, size: 1 }, aInst: { data: gI.a, size: 4, div: 1 }, aInst2: { data: gI.b, size: 2, div: 1 } }, blade.idx);
  const ferns = vao(gl, P.grass, { aPos: { data: fern.pos, size: 3 }, aT: { data: fern.t, size: 1 }, aInst: { data: fI.a, size: 4, div: 1 }, aInst2: { data: fI.b, size: 2, div: 1 } }, fern.idx);

  const treeInst = W.scatterTrees(4, 21);
  const trees = treeInst.map((inst, i) => {
    const t = W.buildTree(101 + i * 17);
    return { ...vao(gl, P.tree, { aPos: { data: t.pos, size: 3 }, aNor: { data: t.nor, size: 3 }, aT: { data: t.t, size: 1 }, aInst: { data: inst.a, size: 4, div: 1 }, aScale: { data: inst.s, size: 1, div: 1 } }, t.idx), n: inst.n };
  });

  const graves = W.scatterGraves(33);
  const stoneVao = (mesh, inst) => ({ ...vao(gl, P.stone, { aPos: { data: mesh.pos, size: 3 }, aNor: { data: mesh.nor, size: 3 }, aInst: { data: inst.a, size: 4, div: 1 }, aInst2: { data: inst.b, size: 4, div: 1 } }, mesh.idx), n: inst.n });
  const stones = [stoneVao(W.buildCross(), graves.cross), stoneVao(W.buildHeadstone(), graves.stone), stoneVao(W.buildGiselle(), graves.giselle)];

  // Depth-only twins of the casters for the moon's shadow map.
  const PS = {
    tree: program(gl, S.TREE_VERT, S.DEPTH_FRAG),
    stone: program(gl, S.STONE_VERT, S.DEPTH_FRAG),
    wili: program(gl, S.WILI_VERT, S.DEPTH_FRAG),
  };
  const wm = W.buildWili();
  const wiliVao = vao(gl, P.wili, { aPos: { data: wm.pos, size: 3 }, aA: { data: wm.a, size: 4 } }, wm.idx);
  const anchors = W.wiliAnchors(5);
  const NW = anchors.length;
  const wiliA = new Float32Array(64), wiliB = new Float32Array(64);

  const empty = gl.createVertexArray();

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
      [T.scene, T.glow, T.trail[0], T.trail[1], T.shaft, T.aoA, T.aoB, T.ssr, ...T.bloom].forEach((x) => freeTarget(gl, x));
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
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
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
      shaft: target(gl, bloom[1].w, bloom[1].h, fmt),
      gbuf, aoA: target(gl, hw, hh, fmt), aoB: target(gl, hw, hh, fmt), ssr: target(gl, hw, hh, fmt),
      cur: 0,
    };
    allocShadow();
  }
  alloc();
  addEventListener('resize', alloc);

  // ---------- Input ----------
  const fwdKeys = ['ArrowUp', 'KeyW'], backKeys = ['ArrowDown', 'KeyS'];
  let stepLock = 0;
  const glide = (amount) => {
    if (!entered) return;
    if (reduced) {
      if (time < stepLock) return;
      stepLock = time + 0.7;
      const i = STATIONS.findIndex((s) => s >= progTarget - 1e-3);
      progTarget = STATIONS[clamp(i + Math.sign(amount), 0, STATIONS.length - 1)];
      return;
    }
    progTarget = clamp(progTarget + amount, 0, 1);
  };
  addEventListener('wheel', (e) => {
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
    if (ptr.type === 'touch' && touches.size > 1) { glide(-dy * 0.0016); return; }
    look.dragYaw = clamp(look.dragYaw + dx * 0.004, -0.9, 0.9);
    look.dragPitch = clamp(look.dragPitch - dy * 0.003, -0.35, 0.35);
  });

  addEventListener('keydown', (e) => {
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
    tier = TIERS[i]; resScale = tier.scale; alloc();
  }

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
    if (!hud.hidden) hud.textContent = `${perf.fps} fps · ${tier.name} · ${T.sw}×${T.sh} of ${T.cw}×${T.ch}`;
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
    const idle = reduced ? 0 : 1;
    look.yaw = look.hx * 0.16 + look.dragYaw + look.keyYaw + Math.sin(time * 0.13) * 0.035 * idle;
    const portrait = T.cw / T.ch < 0.8;
    look.pitch = (portrait ? 0.19 : -0.05) + look.hy * 0.08 + look.dragPitch + Math.sin(time * 0.21) * 0.012 * idle;

    let pos = spline(camPts, prog);
    pos[1] += Math.sin(time * 0.5) * 0.025 * idle;
    let fwd = norm(sub(spline(camPts, Math.min(prog + 0.01, 1)), spline(camPts, Math.max(prog - 0.01, 0))));
    fwd = norm([fwd[0], 0, fwd[2]]);
    const toGrave = norm([GRAVE.x - pos[0], 0, GRAVE.z - pos[2]]);
    fwd = norm(add(scale(fwd, 1 - smoothstep(0.8, 1, prog)), scale(toGrave, smoothstep(0.8, 1, prog))));
    let right = norm(cross(fwd, [0, 1, 0]));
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
    const tanV = asp < 0.8 ? 0.78 : Math.max(0.47, Math.min(0.68 / asp, 0.95));
    const proj = perspective(2 * Math.atan(tanV), asp, 0.1, 260);
    const view = lookAt(pos, add(pos, fwd), [0, 1, 0]);
    Object.assign(cam, { pos, fwd, right, up, vp: mul(proj, view), tan: [tanV * asp, tanV] });

    // The pointer in the world: where its ray meets a plane at dancer height.
    const rd = norm(add(fwd, add(scale(right, ptr.x * tanV * asp), scale(up, ptr.y * tanV))));
    const planeY = terrainH(pos[0], pos[2]) + 0.9;
    let t = rd[1] < -0.02 ? (planeY - pos[1]) / rd[1] : 12;
    t = clamp(t, 2, 22);
    ptr.world = add(pos, scale(rd, t));
    const active = ptr.down || time - ptr.moved < 1.5;
    ptr.w += ((active ? 1 : 0.15) - ptr.w) * (1 - Math.exp(-dt * (active ? 4 : 0.6)));
  }

  function updateWilis() {
    const tt = time * (reduced ? 0.4 : 1);
    anchors.forEach((a, i) => {
      const ang = tt * a.sp + a.ph * Math.PI * 2;
      const x = a.ax + Math.cos(ang) * a.rad, z = a.az + Math.sin(2 * ang) * a.rad * 0.45;
      const vx = -Math.sin(ang) * a.rad * a.sp, vz = Math.cos(2 * ang) * a.rad * 0.9 * a.sp;
      wiliA.set([x, terrainH(x, z) + 0.03, z, Math.atan2(vx, vz)], i * 4);
      wiliB.set([a.ph, a.sc, a.br, Math.min(1, Math.hypot(vx, vz) * 2.2)], i * 4);
    });
  }

  const fsDraw = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const bind = (t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : T.cw, t ? t.h : T.ch); };
  const drawI = (v, n) => { gl.bindVertexArray(v.v); gl.drawElementsInstanced(gl.TRIANGLES, v.count, gl.UNSIGNED_INT, 0, n); };

  function render() {
    lightMatrix();
    const hdrOk = fmt !== gl.RGBA8;
    const useAO = hdrOk && tier.ao > 0, useSSR = hdrOk && tier.ssr;
    const C = {
      uCam: cam.pos, uMoonDir: MOON, uTime: time, uWili: wiliA, uWiliB: wiliB, uWiliN: NW, uPtr: [...ptr.world, ptr.w], uVP: cam.vp,
      uShadow: SM.t, uLVP: SM.lvp, uShadowK: [1 / SM.size, tier.soft], uMirror: useSSR ? 0 : 1,
    };

    // Moon shadow map: stones, trees and the dancers.
    gl.bindFramebuffer(gl.FRAMEBUFFER, SM.f);
    gl.viewport(0, 0, SM.size, SM.size);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 3);
    const LC = { ...C, uVP: SM.lvp };
    use(gl, PS.stone, LC);
    stones.forEach((s) => drawI(s, s.n));
    use(gl, PS.tree, LC);
    trees.forEach((t) => drawI(t, t.n));
    use(gl, PS.wili, LC);
    gl.bindVertexArray(wiliVao.v);
    gl.drawElementsInstanced(gl.TRIANGLES, wiliVao.count, gl.UNSIGNED_INT, 0, NW);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // Scene (colour + G-buffer)
    bind(T.scene);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    const camU = { uRight: cam.right, uUp: cam.up, uFwd: cam.fwd, uTan: cam.tan };
    use(gl, P.sky, { ...C, ...camU });
    fsDraw();
    gl.enable(gl.DEPTH_TEST);
    use(gl, P.terrain, C);
    gl.bindVertexArray(terrain.v);
    gl.drawElements(gl.TRIANGLES, terrain.count, gl.UNSIGNED_INT, 0);
    use(gl, P.stone, C);
    stones.forEach((s) => drawI(s, s.n));
    use(gl, P.tree, C);
    trees.forEach((t) => drawI(t, t.n));
    use(gl, P.grass, { ...C, uFern: 0 });
    drawI(grass, Math.min(tier.grass, gI.n));
    use(gl, P.grass, { uFern: 1 });
    drawI(ferns, Math.min(tier.ferns, fI.n));
    // Dancers: opaque body first, then the sheer tulle blended over it.
    const drawWili = () => { gl.bindVertexArray(wiliVao.v); gl.drawElementsInstanced(gl.TRIANGLES, wiliVao.count, gl.UNSIGNED_INT, 0, NW); };
    use(gl, P.wili, { ...C, uMode: 0 });
    drawWili();
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    use(gl, P.wili, { uMode: 1 });
    drawWili();
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

    // Glow layer: faint edges of the dancers and motes, for the long exposure.
    bind(T.glow);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.ONE, gl.ONE);
    use(gl, P.wili, { uMode: 2 });
    drawWili();
    use(gl, P.mote, { ...C, uPx: T.sh });
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.POINTS, 0, tier.motes);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(true);

    const prev = T.trail[T.cur], next = T.trail[1 - T.cur];
    bind(next);
    const decay = reduced ? 0 : Math.pow(0.9, dtFrame * 60);
    use(gl, P.trail, { uPrev: prev.t, uGlow: T.glow.t, uDecay: decay, uDrift: [Math.sin(time * 0.3) * 0.0004, 0.0012 * dtFrame * 60] });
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

    T.bloom.forEach((b, i) => {
      const src = i === 0 ? T.scene : T.bloom[i - 1];
      bind(b);
      use(gl, P.down, { uSrc: src.t, uSrc2: next.t, uUse2: i === 0 ? 1 : 0, uTexel: [1 / src.w, 1 / src.h] });
      fsDraw();
    });

    const m = project(cam.vp, add(cam.pos, scale(MOON, 100)));
    const mUv = [m[0] * 0.5 + 0.5, m[1] * 0.5 + 0.5];
    const vis = m[2] > 0 ? smoothstep(0.9, 0.3, Math.max(Math.abs(m[0]), Math.abs(m[1])) - 0.6) : 0;
    bind(T.shaft);
    use(gl, P.shaft, { uSrc: T.bloom[0].t, uMoonUv: mUv, uVis: vis });
    fsDraw();

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = T.bloom.length - 1; i > 0; i--) {
      bind(T.bloom[i - 1]);
      use(gl, P.up, { uSrc: T.bloom[i].t, uTexel: [1 / T.bloom[i].w, 1 / T.bloom[i].h] });
      fsDraw();
    }
    gl.disable(gl.BLEND);

    bind(null);
    const dpr = T.cw / innerWidth;
    use(gl, P.comp, {
      uScene: T.scene.t, uTrail: next.t, uBloom: T.bloom[0].t, uShafts: T.shaft.t, uAO: T.aoA.t, uSSR: T.ssr.t,
      uUseAO: useAO ? 1 : 0, uUseSSR: useSSR ? 1 : 0, uBloomNorm: 1 / T.bloom.length, uVeil: veil,
      uExposure: 3.0, uBorder: Math.round(6 * dpr), uTime: time, uAspect: T.cw / T.ch, uRes: [T.cw, T.ch],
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
    time += dt;
    veil += ((entered ? 0 : 1) - veil) * (1 - Math.exp(-dt * (reduced ? 20 : 1.6)));
    updateCamera(dt);
    updateWilis();
    render();
    adapt(dt);
  }
  // Context loss: stop drawing; on restore, reload where the visitor stood.
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); });
  canvas.addEventListener('webglcontextrestored', () => {
    try { sessionStorage.setItem('wv-state', JSON.stringify({ p: progTarget, e: entered })); } catch (err) { /* ignore */ }
    location.reload();
  });
  window.__wv = { perf, get tier() { return tier.name; }, get size() { return [T.sw, T.sh]; } };
  raf = requestAnimationFrame(frame);
}

/*! Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837 (La Comédie de la mort, 1838). Public domain. */
