// Wili's Veil — Structured 3D Depth-Map Engraving Cloud (Structure 1: 45° Swiss Halftone, Structure 2: Copperplate Stipple).
// Sample the chosen engraving and its matching relief into structured 3D points.
// Drag or move pointer to rotate the 1845 Wilis glade in true 3D perspective;
// on Sound/Silence the points dissolve into Hofmann motion-blur dust and fuse seamlessly (zero blink) into #ov's isometric plan.

import { loadSound } from './sound-load.js';
import { loadScenePair } from './scene-depth.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function getTier() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reduced';
  const sys = window.WV_SYS;
  if (sys && typeof sys.getTier === 'function') return sys.getTier();
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return 'light';
  return 'balanced';
}

function getStyle() {
  try {
    const s = new URLSearchParams(window.location.search).get('style');
    if (s === 'halftone' || s === '1') return 'halftone';
  } catch { /* ignore */ }
  return 'stipple';
}

const SCENES = {
  '1': {
    id: 'clearing',
    img: 'assets/acts/act-clearing-1845.webp',
    depth: 'assets/acts/act-clearing-1845-depth.webp',
    credit: '3D&nbsp;depth points from <i>Giselle’s flight in&nbsp;the&nbsp;clearing</i>, <i>Les Beautés de&nbsp;l’Opéra</i>, 1845 (University of&nbsp;Toronto, Internet Archive, public&nbsp;domain).',
  },
  '2': {
    id: 'wilis',
    img: 'assets/acts/act-wilis-glade-1845.webp',
    depth: 'assets/acts/act-wilis-glade-1845-depth.webp',
    credit: '3D&nbsp;depth points from <i>The&nbsp;Wilis under the&nbsp;trees</i>, <i>Les Beautés de&nbsp;l’Opéra</i>, 1845 (University of&nbsp;Toronto, Internet Archive, public&nbsp;domain).',
  },
  '3': {
    id: 'cross',
    img: 'assets/acts/act-cross-1845.webp',
    depth: 'assets/acts/act-cross-1845-depth.webp',
    credit: '3D&nbsp;depth points from <i>Giselle’s cross at&nbsp;night</i>, <i>Les Beautés de&nbsp;l’Opéra</i>, 1845 (University of&nbsp;Toronto, Internet Archive, public&nbsp;domain).',
  },
  '4': {
    id: 'village',
    img: 'assets/acts/act-village-1845.webp',
    depth: 'assets/acts/act-village-1845-depth.webp',
    credit: '3D&nbsp;depth points from <i>Giselle’s village</i>, vignette by&nbsp;Jules Collignon, <i>Les Beautés de&nbsp;l’Opéra</i>, 1845 (University of&nbsp;Toronto, Internet Archive, public&nbsp;domain).',
  },
  '5': {
    id: 'mad',
    img: 'assets/acts/act-mad-1845.webp',
    depth: 'assets/acts/act-mad-1845-depth.webp',
    credit: '3D&nbsp;depth points from <i>Giselle’s fall among the&nbsp;villagers</i>, <i>Les Beautés de&nbsp;l’Opéra</i>, 1845 (University of&nbsp;Toronto, Internet Archive, public&nbsp;domain).',
  },
};

function getScene() {
  try {
    const q = new URLSearchParams(window.location.search).get('scene');
    if (q && SCENES[q]) return SCENES[q];
    if (q) {
      const byId = Object.values(SCENES).find((s) => s.id === q);
      if (byId) return byId;
    }
  } catch { /* ignore */ }
  return SCENES['4'];
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    throw new Error('Shader compile failed');
  }
  return sh;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    throw new Error('Program link failed');
  }
  return prog;
}

// ---------- Structured 3D Point Cloud Vertex Shader (Halftone / Stipple -> Dust -> Isometric Plan) ----------
const PTS_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec4 aPos;    // x: u, y: v, z: depth, w: sizePx
layout(location = 1) in vec4 aCol;    // r, g, b, alpha
layout(location = 2) in vec4 aEnd;    // x: endX, y: endY, z: rand, w: phase

uniform vec2 uRes;
uniform float uImgAspect;
uniform vec4 uPlate;      // centre and extents of the space left by the copy
uniform float uSamples;
uniform float uDpr;
uniform float uTime;
uniform vec2 uAngles;     // x: yaw, y: pitch
uniform float uBreath;    // organic breathing swell & gentle camera approach
uniform float uMorph;     // 0 = 3D structured engraving, 0..1 = swirling dust -> isometric plan

out vec3 vCol;
out float vAlpha;
out float vMorph;

void main() {
  float u = aPos.x;
  float v = aPos.y;
  float depth = aPos.z;
  float baseSize = aPos.w;
  float rand = aEnd.z;
  float ph = aEnd.w;

  // Unwind 3D rotation & breathing smoothly as the dust flight begins
  float rotFade = 1.0 - smoothstep(0.0, 0.35, uMorph);
  float yaw = uAngles.x * rotFade;
  float pitch = uAngles.y * rotFade;
  float swell = 1.0 + uBreath * 0.045 * rotFade;

  // True 3D relief coordinates with living depth-layered breath & micro-drift
  vec3 p = vec3((u - 0.5) * uImgAspect * swell, -(v - 0.5) * swell, (depth - 0.42) * 0.44);
  p.x += sin(uTime * 0.38 + ph * 6.2831 + p.y * 2.4) * 0.001 * (0.3 + 0.7 * depth) * rotFade;
  p.y += sin(uTime * 0.52 + ph * 6.2831 + p.x * 2.2) * 0.001 * (0.3 + 0.7 * depth) * rotFade;
  p.z += cos(uTime * 0.44 + ph * 4.5 + p.x * 2.0 + p.y * 1.8) * 0.012 * rotFade;

  // Perspective 3D rotation (Y then X)
  float cy = cos(yaw), sy = sin(yaw);
  float cp = cos(pitch), sp = sin(pitch);
  vec3 r = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  r = vec3(r.x, r.y * cp - r.z * sp, r.y * sp + r.z * cp);

  // Gentle living dolly-in / dolly-out so foreground & background parallax breathes continuously
  float camZ = 2.08 - (sin(uTime * 0.42) * 0.16 + uBreath * 0.14) * rotFade;
  float persp = camZ / max(0.5, camZ - r.z);
  float viewAspect = uRes.x / max(uRes.y, 1.0);
  float scale = min(uPlate.w, uPlate.z * viewAspect / uImgAspect * 1.24);
  vec2 proj = vec2(r.x / max(viewAspect, 0.25), r.y) * persp * scale;
  vec2 startScreen = uPlate.xy + vec2(proj.x, -proj.y);
  vec2 paperEdge = smoothstep(vec2(0.39), vec2(0.51), abs(proj) / uPlate.zw);
  float vignette = (1.0 - paperEdge.x) * (1.0 - paperEdge.y);

  // Staggered organic dust flight -> exact isometric Debret plan
  float delay = rand * 0.24;
  float localT = clamp((uMorph - delay) / max(0.01, 1.0 - delay), 0.0, 1.0);
  float ease = localT * localT * (3.0 - 2.0 * localT);
  float midArc = sin(localT * 3.14159265);

  float swirlAng = ph * 6.2831 + localT * 4.4;
  vec2 swirl = vec2(cos(swirlAng), sin(swirlAng)) * midArc * (0.04 + 0.09 * rand);
  vec2 upDraft = vec2(0.0, -0.05 * midArc * (0.4 + 0.6 * depth));

  vec2 screenPos = mix(startScreen, aEnd.xy, ease) + swirl + upDraft;
  vec2 clip = vec2(screenPos.x * 2.0 - 1.0, 1.0 - screenPos.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);

  // Match the projected spacing of the ink dots across the print.
  float vpScale = clamp(uRes.y * scale * uImgAspect / (uSamples * uDpr), 0.68, 3.2);
  float size3D = baseSize * persp * vpScale;
  float sizePlan = 1.65;
  float sz = mix(size3D, sizePlan, ease) + midArc * 0.85;
  gl_PointSize = clamp(sz * uDpr, 1.2, 11.0);

  // Subtle living moonlight shimmer across the stipple points
  float twinkle = 0.86 + 0.14 * sin(uTime * 1.15 + ph * 6.2831 + depth * 4.0);
  vCol = aCol.rgb;
  vAlpha = mix(aCol.a * twinkle * vignette, 0.82, ease);
  vMorph = ease;
}
`;

// Crisp circular dots (clean premultiplied alpha: zero harsh white additive blowout!)
const PTS_FS = `#version 300 es
precision highp float;

in vec3 vCol;
in float vAlpha;
in float vMorph;

out vec4 fragColor;

void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  // Crisp Basel print circle at rest, softer glowing dust mote in flight
  float edge = mix(0.32, 0.10, vMorph);
  float circle = 1.0 - smoothstep(edge, 0.5, d);

  vec3 paper = vec3(227.0, 237.0, 247.0) / 255.0;
  vec3 col = mix(vCol, paper * 0.88, vMorph);
  float a = circle * vAlpha;
  fragColor = vec4(col * a, a);
}
`;

const QUAD_VS = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

const TRAIL_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uCurrTex;
uniform sampler2D uPrevTex;
uniform float uPersist;
out vec4 fragColor;

void main() {
  vec3 curr = texture(uCurrTex, vUv).rgb;
  vec3 prev = texture(uPrevTex, vUv).rgb;
  vec3 blended = mix(curr, max(curr, prev * uPersist), 0.88);
  fragColor = vec4(blended, 1.0);
}
`;

const DISPLAY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
out vec4 fragColor;
void main() {
  vec3 c = texture(uTex, vUv).rgb;
  fragColor = vec4(c, 1.0);
}
`;

function createFbo(gl, w, h) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, tex };
}

function sampleIsometricPlanTargets(planData, count, cssW, cssH, rand) {
  const M = 2;
  const [x0, z0, x1, z1] = planData.box;
  const Z0 = z0 - M, Z1 = z1 + M, X0 = x0 - M, X1 = x1 + M;
  const u = (z) => (z - Z0) / (Z1 - Z0);
  const v = (x) => (X1 - x) / (X1 - X0);
  const w = 1600, h = Math.round(w * (X1 - X0) / (Z1 - Z0));
  const C = Math.cos(Math.PI / 6), WALL = 34;
  const iso = (X, Y, Zh = 0) => [(X - Y) * C, (X + Y) * 0.5 - Zh];
  const P = (x, z) => [u(z) * w, v(x) * h];

  const corners = [[0, 0], [w, 0], [0, h], [w, h]].flatMap(([X, Y]) => [iso(X, Y), iso(X, Y, WALL)]);
  const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
  const bx0 = Math.min(...xs) - 24, by0 = Math.min(...ys) - 24;
  const bw = Math.max(...xs) - bx0 + 24, bh = Math.max(...ys) - by0 + 24;

  let rectLeft = cssW * 0.14;
  let rectTop = cssH * 0.56;
  let rectW = cssW * 0.52;
  let rectH = cssH * 0.38;
  const plSvg = document.querySelector('#ov .pl-svg g');
  if (plSvg) {
    const r = plSvg.getBoundingClientRect();
    if (r.width > 80 && r.height > 60) {
      rectLeft = r.left;
      rectTop = r.top;
      rectW = r.width;
      rectH = r.height;
    }
  } else if (cssW < 768) {
    rectLeft = cssW * 0.08;
    rectTop = cssH * 0.52;
    rectW = cssW * 0.84;
    rectH = cssH * 0.34;
  }

  const sc = Math.min(rectW / bw, rectH / bh);
  const ox = rectLeft + (rectW - bw * sc) * 0.5;
  const oy = rectTop + (rectH - bh * sc) * 0.5;

  const isoSegs = [];
  let totalLen = 0;
  for (const [ax, az, bx, bz, ink] of planData.segs) {
    const [Xa, Ya] = P(ax, az), [Xb, Yb] = P(bx, bz);
    const a = iso(Xa, Ya), b = iso(Xb, Yb);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len > 0.5) {
      isoSegs.push([a[0], a[1], b[0], b[1], len]);
      totalLen += len;
    }
    if (ink >= 0.8) {
      const aT = iso(Xa, Ya, WALL), bT = iso(Xb, Yb, WALL);
      isoSegs.push([aT[0], aT[1], bT[0], bT[1], len * 0.9]);
      totalLen += len * 0.9;
    }
  }

  const out = new Float32Array(count * 2);
  const cdf = new Float32Array(isoSegs.length);
  let acc = 0;
  for (let i = 0; i < isoSegs.length; i++) {
    acc += isoSegs[i][4];
    cdf[i] = acc / totalLen;
  }

  for (let i = 0; i < count; i++) {
    const r = rand();
    let lo = 0, hi = cdf.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < r) lo = mid + 1; else hi = mid;
    }
    const seg = isoSegs[lo];
    const t = rand();
    const ix = seg[0] + (seg[2] - seg[0]) * t;
    const iy = seg[1] + (seg[3] - seg[1]) * t;
    const sx = ox + (ix - bx0) * sc + (rand() - 0.5) * 1.1;
    const sy = oy + (iy - by0) * sc + (rand() - 0.5) * 1.1;
    out[i * 2] = clamp(sx / Math.max(cssW, 1), 0.01, 0.99);
    out[i * 2 + 1] = clamp(sy / Math.max(cssH, 1), 0.01, 0.99);
  }
  return out;
}

async function loadImageGrid(colourUrl, depthUrl, sw) {
  const [cBmp, dBmp] = await loadScenePair(colourUrl, depthUrl);
  const aspect = cBmp.width / cBmp.height;
  const sh = Math.round(sw / aspect);

  const c = document.createElement('canvas');
  c.width = sw; c.height = sh;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(cBmp, 0, 0, sw, sh);
  const cData = ctx.getImageData(0, 0, sw, sh).data;
  ctx.clearRect(0, 0, sw, sh);
  ctx.drawImage(dBmp, 0, 0, sw, sh);
  const dData = ctx.getImageData(0, 0, sw, sh).data;
  cBmp.close();
  dBmp.close();

  const n = sw * sh;
  const tone = new Float32Array(n);
  const depthRaw = new Float32Array(n);
  const depth = new Float32Array(n);

  for (let y = 0; y < sh; y++) {
    const vy = Math.abs(y / sh - 0.5) * 2;
    const vigY = smoothstep(1.0, 0.78, vy);
    for (let x = 0; x < sw; x++) {
      const i = y * sw + x;
      const o = i * 4;
      const lum = (0.299 * cData[o] + 0.587 * cData[o + 1] + 0.114 * cData[o + 2]) / 255;
      // Dark engraving ink on light paper -> luminous silver-paper points on #000 (matches js/nav-points.js)
      const vx = Math.abs(x / sw - 0.5) * 2;
      const vig = smoothstep(1.0, 0.78, vx) * vigY;
      const ink = smoothstep(0.84, 0.22, lum);
      tone[i] = ink * vig;
      depthRaw[i] = dData[o] / 255;
    }
  }

  // Smooth 8-bit terraces without pulling the background onto a dancer's outline.
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      let sum = 0, cnt = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= sh) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= sw) continue;
          const sample = depthRaw[ny * sw + nx];
          if (Math.abs(sample - depthRaw[y * sw + x]) > 0.035) continue;
          sum += sample;
          cnt++;
        }
      }
      depth[y * sw + x] = sum / cnt;
    }
  }

  return { sw, sh, aspect, tone, depth };
}

// Archival silver-paper foreground blending to cool moonlight slate in distant trees
function shadeEngraving(t, d) {
  const mixD = clamp(d, 0, 1);
  const r = (0.60 + 0.22 * mixD) * (0.72 + 0.28 * t);
  const g = (0.64 + 0.17 * mixD) * (0.72 + 0.28 * t);
  const b = (0.70 + 0.08 * mixD) * (0.72 + 0.28 * t);
  return [r, g, b];
}

// Structure 1: 45-degree Swiss Halftone Screen (ordered Basel print lattice, dot radius = ink)
function buildHalftone(grid, tier) {
  const { sw, sh, tone, depth } = grid;
  const step = tier === 'full' ? 2.45 : tier === 'balanced' ? 2.75 : 3.15;
  const cos45 = Math.SQRT1_2;
  const sin45 = Math.SQRT1_2;
  const diag = Math.hypot(sw, sh);
  const pts = [];

  for (let gy = -diag; gy <= diag; gy += step) {
    for (let gx = -diag; gx <= diag; gx += step) {
      const fx = sw * 0.5 + gx * cos45 - gy * sin45;
      const fy = sh * 0.5 + gx * sin45 + gy * cos45;
      const x = Math.round(fx);
      const y = Math.round(fy);
      if (x < 1 || x >= sw - 1 || y < 1 || y >= sh - 1) continue;
      const idx = y * sw + x;
      const t = tone[idx];
      if (t < 0.07) continue;

      const d = depth[idx];
      const [r, g, b] = shadeEngraving(t, d);
      const sz = (1.15 + Math.pow(t, 0.85) * 3.15) * (step / 2.6);
      const a = 0.32 + t * 0.58;
      pts.push(fx / sw, fy / sh, d, sz, r, g, b, a);
    }
  }
  return pts;
}

// Structure 2: Floyd-Steinberg Copperplate Stipple (crisp uniform grain, organic error-diffused spacing)
function buildStipple(grid) {
  const { sw, sh, tone, depth } = grid;
  const err = new Float32Array(tone);
  const dotSz = 1.62;
  const pts = [];

  for (let y = 1; y < sh - 1; y++) {
    const row = y * sw;
    for (let x = 1; x < sw - 1; x++) {
      const idx = row + x;
      const oldV = err[idx];
      const newV = oldV > 0.44 ? 1.0 : 0.0;
      const diff = (oldV - newV) * 0.88;
      err[idx + 1] += diff * (7 / 16);
      err[idx + sw - 1] += diff * (3 / 16);
      err[idx + sw] += diff * (5 / 16);
      err[idx + sw + 1] += diff * (1 / 16);
      if (newV > 0.5 && tone[idx] >= 0.06) {
        const t = tone[idx];
        const d = depth[idx];
        const [r, g, b] = shadeEngraving(t, d);
        const a = 0.42 + t * 0.48;
        pts.push((x + 0.5) / sw, (y + 0.5) / sh, d, dotSz, r, g, b, a);
      }
    }
  }
  return pts;
}

export function mountVeil({ gate }) {
  gate.classList.add('gate-veil');

  const bg = document.createElement('div');
  bg.className = 'veil-bg';
  bg.setAttribute('aria-hidden', 'true');
  bg.innerHTML = '<div class="veil-fallback"></div><canvas class="veil-cv"></canvas>';
  gate.prepend(bg);

  const canvas = bg.querySelector('canvas.veil-cv');
  const tier = getTier();
  const still = tier === 'reduced';
  const style = getStyle();
  const scene = getScene();
  const creditEl = gate.querySelector('.gate-credit');
  if (creditEl && scene.credit) creditEl.innerHTML = scene.credit;
  let disposed = false;
  let rafId = 0;
  let smokeRaf = 0;
  let gl = null;
  let fbos = [];
  let bufs = [];
  let vaos = [];
  let progs = [];
  let onDoneCb = null;
  let finishing = false;
  let revealedBg = false;

  // Site-wide logo hover motion + #veil-smoke turbulence onto #gate-title
  const titleEl = gate.querySelector('#gate-title');
  if (titleEl && tier !== 'reduced') {
    const turb = document.getElementById('veil-smoke-turb');
    const disp = document.getElementById('veil-smoke-disp');
    const blur = document.getElementById('veil-smoke-blur');
    let smokeTarget = 0, smokeAmt = 0, smokeLast = 0, smokePhase = 0;
    const stepSmoke = (now) => {
      smokeRaf = 0;
      if (disposed) return;
      const dt = smokeLast ? Math.min(0.05, (now - smokeLast) * 0.001) : 0.016;
      smokeLast = now;
      const rate = smokeTarget > smokeAmt ? 10.5 : 1.65;
      smokeAmt += (smokeTarget - smokeAmt) * (1 - Math.exp(-rate * dt));
      smokePhase += dt;
      if (smokeAmt < 0.003 && smokeTarget === 0) {
        smokeAmt = 0;
        titleEl.classList.remove('smoking');
        if (disp) disp.setAttribute('scale', '0');
        if (blur) blur.setAttribute('stdDeviation', '0');
        return;
      }
      if (turb && disp && blur) {
        titleEl.classList.add('smoking');
        const fx = (0.018 + 0.004 * Math.sin(smokePhase * 0.85)).toFixed(4);
        const fy = (0.044 + 0.010 * Math.cos(smokePhase * 1.1)).toFixed(4);
        turb.setAttribute('baseFrequency', `${fx} ${fy}`);
        disp.setAttribute('scale', (smokeAmt * 12.5).toFixed(1));
        blur.setAttribute('stdDeviation', (smokeAmt * 1.05).toFixed(2));
      }
      smokeRaf = requestAnimationFrame(stepSmoke);
    };
    const wakeSmoke = () => { if (!smokeRaf) { smokeLast = 0; smokeRaf = requestAnimationFrame(stepSmoke); } };
    titleEl.addEventListener('pointerenter', () => { smokeTarget = 1; wakeSmoke(); });
    titleEl.addEventListener('pointermove', (e) => {
      const r = titleEl.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dx = (e.clientX - r.left) / r.width - 0.5;
      const dy = (e.clientY - r.top) / r.height - 0.5;
      titleEl.style.translate = `${(dx * 10).toFixed(1)}px ${(dy * 14).toFixed(1)}px`;
    }, { passive: true });
    titleEl.addEventListener('pointerleave', () => {
      smokeTarget = 0;
      titleEl.style.translate = '';
      wakeSmoke();
    });
  }

  const state = {
    yaw: 0,
    pitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    dragYaw: 0,
    dragPitch: 0,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    hasPointer: false,
    entering: false,
    morph: 0,
  };

  function isInteractive(target) {
    return !!(target && target.closest && target.closest('a, button, label, input, fieldset'));
  }

  function finishNow(fast = false) {
    if (finishing) return;
    finishing = true;
    gate.classList.add('veil-reveal', fast ? 'veil-skip-out' : 'veil-fade');
    setTimeout(() => {
      if (onDoneCb) onDoneCb();
      dispose();
    }, fast ? 240 : 520);
  }

  function onPointerDown(e) {
    if (still || state.entering || isInteractive(e.target)) return;
    state.dragging = true;
    state.dragStartX = e.clientX;
    state.dragStartY = e.clientY;
    gate.classList.add('dragging');
  }

  function onPointerMove(e) {
    if (still || state.entering) return;
    if (state.dragging) {
      const dx = (e.clientX - state.dragStartX) / Math.max(window.innerWidth, 1);
      const dy = (e.clientY - state.dragStartY) / Math.max(window.innerHeight, 1);
      state.dragStartX = e.clientX;
      state.dragStartY = e.clientY;
      state.dragYaw = clamp(state.dragYaw + dx * 0.95, -0.34, 0.34);
      state.dragPitch = clamp(state.dragPitch + dy * 0.65, -0.20, 0.20);
      return;
    }
    if (e.pointerType === 'touch') return;
    state.hasPointer = true;
    const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    state.targetYaw = clamp(nx * 0.18, -0.22, 0.22);
    state.targetPitch = clamp(ny * 0.11, -0.14, 0.14);
  }

  function onPointerUp() {
    if (!state.dragging) return;
    state.dragging = false;
    gate.classList.remove('dragging');
  }

  function onKeyDown(e) {
    if (state.entering && e.key === 'Escape') {
      e.preventDefault();
      finishNow(true);
    }
  }

  let paused = document.hidden;
  let lastNow = performance.now();
  function onVis() {
    paused = document.hidden;
    if (!paused) lastNow = performance.now();
  }

  gate.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });
  window.addEventListener('keydown', onKeyDown);
  document.addEventListener('visibilitychange', onVis);

  let resizeHandler = null, place = null, observer = null;

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    cancelAnimationFrame(smokeRaf);
    gate.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('visibilitychange', onVis);
    if (resizeHandler) window.removeEventListener('resize', resizeHandler);
    observer?.disconnect();
    if (place) gate.removeEventListener('scroll', place);
    if (gl) {
      fbos.forEach((f) => { gl.deleteFramebuffer(f.fbo); gl.deleteTexture(f.tex); });
      bufs.forEach((b) => gl.deleteBuffer(b));
      vaos.forEach((v) => gl.deleteVertexArray(v));
      progs.forEach((p) => gl.deleteProgram(p));
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
      gl = null;
    }
  }

  (async () => {
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return;

    const plate = document.createElement('div');
    plate.className = 'gate-plate';
    plate.setAttribute('aria-hidden', 'true');
    gate.querySelector('.gate-in').append(plate);
    const useTrails = !still && tier !== 'light';
    const dprCap = tier === 'full' ? 1.5 : 1.0;

    try {
      const sampleW = tier === 'full' ? 680 : tier === 'balanced' ? 552 : 444;
      const [grid, planData] = await Promise.all([
        loadImageGrid(scene.img, scene.depth, sampleW),
        still ? null : fetch('js/plan-lines.json').then((r) => r.json()),
      ]);
      if (disposed || finishing) return;

      const rawPts = style === 'stipple' ? buildStipple(grid) : buildHalftone(grid, tier);
      const count = rawPts.length / 8;
      if (count < 10) return;

      const rand = mulberry32(18410628);
      const ends = still ? null : sampleIsometricPlanTargets(planData, count, window.innerWidth, window.innerHeight, rand);

      // Interleave: aPos(4: u, v, depth, size), aCol(4: r, g, b, a), aEnd(4: ex, ey, rand, phase) = 12 floats
      const data = new Float32Array(count * 12);
      for (let i = 0; i < count; i++) {
        const s = i * 8;
        const d = i * 12;
        data[d] = rawPts[s];
        data[d + 1] = rawPts[s + 1];
        data[d + 2] = rawPts[s + 2];
        data[d + 3] = rawPts[s + 3];
        data[d + 4] = rawPts[s + 4];
        data[d + 5] = rawPts[s + 5];
        data[d + 6] = rawPts[s + 6];
        data[d + 7] = rawPts[s + 7];
        if (ends) {
          data[d + 8] = ends[i * 2];
          data[d + 9] = ends[i * 2 + 1];
        }
        data[d + 10] = rand();
        data[d + 11] = rand();
      }

      const ptsProg = createProgram(gl, PTS_VS, PTS_FS);
      progs = [ptsProg];

      let trailProg = null, displayProg = null;
      if (useTrails) {
        trailProg = createProgram(gl, QUAD_VS, TRAIL_FS);
        displayProg = createProgram(gl, QUAD_VS, DISPLAY_FS);
        progs.push(trailProg, displayProg);
      }

      const ptsVao = gl.createVertexArray();
      gl.bindVertexArray(ptsVao);
      const ptsVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, ptsVbo);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const stride = 12 * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, 4 * 4);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 8 * 4);
      gl.bindVertexArray(null);

      const quadVao = gl.createVertexArray();
      vaos = [ptsVao, quadVao];
      bufs = [ptsVbo];

      let sceneFbo, pingA, pingB;
      let pingIdx = 0;
      let dpr = Math.min(window.devicePixelRatio || 1, dprCap);

      const resize = () => {
        if (disposed || !gl) return;
        dpr = Math.min(window.devicePixelRatio || 1, dprCap);
        const w = Math.max(1, Math.round(window.innerWidth * dpr));
        const h = Math.max(1, Math.round(window.innerHeight * dpr));
        canvas.width = w;
        canvas.height = h;
        if (useTrails) {
          fbos.forEach((f) => { gl.deleteFramebuffer(f.fbo); gl.deleteTexture(f.tex); });
          sceneFbo = createFbo(gl, w, h);
          pingA = createFbo(gl, w, h);
          pingB = createFbo(gl, w, h);
          fbos = [sceneFbo, pingA, pingB];
        }
        place?.();
      };
      resizeHandler = resize;
      resize();
      window.addEventListener('resize', resize);

      const uP = {
        res: gl.getUniformLocation(ptsProg, 'uRes'),
        imgAspect: gl.getUniformLocation(ptsProg, 'uImgAspect'),
        plate: gl.getUniformLocation(ptsProg, 'uPlate'),
        samples: gl.getUniformLocation(ptsProg, 'uSamples'),
        dpr: gl.getUniformLocation(ptsProg, 'uDpr'),
        time: gl.getUniformLocation(ptsProg, 'uTime'),
        angles: gl.getUniformLocation(ptsProg, 'uAngles'),
        breath: gl.getUniformLocation(ptsProg, 'uBreath'),
        morph: gl.getUniformLocation(ptsProg, 'uMorph'),
      };
      const uT = useTrails ? {
        curr: gl.getUniformLocation(trailProg, 'uCurrTex'),
        prev: gl.getUniformLocation(trailProg, 'uPrevTex'),
        persist: gl.getUniformLocation(trailProg, 'uPersist'),
      } : null;
      const uD = useTrails ? {
        tex: gl.getUniformLocation(displayProg, 'uTex'),
      } : null;

      let t = 0;
      let first = false;
      const box = new Float32Array(4);
      lastNow = performance.now();

      const frame = (now) => {
        if (disposed || !gl) return;
        rafId = still ? 0 : requestAnimationFrame(frame);
        if (paused && !still) return;

        const dt = still ? 0 : clamp((now - lastNow) / 1000, 0.001, 0.033);
        lastNow = now;
        t += dt;

        // Continuous gentle 3D orbital sway even at rest, plus pointer/drag turn
        const idleYaw = Math.sin(t * 0.34) * 0.19;
        const idlePitch = Math.cos(t * 0.24) * 0.09;
        if (!state.dragging) {
          const spring = Math.exp(-1.6 * dt);
          state.dragYaw *= spring;
          state.dragPitch *= spring;
        }

        const follow = 1 - Math.exp(-6.0 * dt);
        const ptrYaw = state.hasPointer ? state.targetYaw : 0;
        const ptrPitch = state.hasPointer ? state.targetPitch : 0;
        const goalYaw = clamp(idleYaw + ptrYaw * 0.75 + state.dragYaw, -0.42, 0.42);
        const goalPitch = clamp(idlePitch + ptrPitch * 0.75 + state.dragPitch, -0.24, 0.24);
        state.yaw += (goalYaw - state.yaw) * follow;
        state.pitch += (goalPitch - state.pitch) * follow;

        // Organic Gaussian lung breath (~5.2 s cycle, matches js/nav-points.js)
        const bPer = 5.2;
        const bPh = (t % bPer) / bPer;
        const breath = Math.exp(-((bPh - 0.5) ** 2) / (2 * 0.18 * 0.18));

        if (state.entering) {
          state.morph = Math.min(1, state.morph + dt * 0.58);
          if (state.morph >= 0.72 && !revealedBg) {
            revealedBg = true;
            gate.classList.add('veil-reveal');
          }
          if (state.morph >= 0.99 && !finishing) {
            finishNow(false);
          }
        }

        const w = canvas.width;
        const h = canvas.height;
        gl.viewport(0, 0, w, h);

        const drawPoints = () => {
          gl.clearColor(0, 0, 0, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.enable(gl.BLEND);
          // Clean premultiplied alpha so structured halftone/stipple dots never blow out to harsh white
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.useProgram(ptsProg);
          gl.uniform2f(uP.res, w, h);
          gl.uniform1f(uP.imgAspect, grid.aspect);
          gl.uniform4fv(uP.plate, box);
          gl.uniform1f(uP.samples, sampleW);
          gl.uniform1f(uP.dpr, dpr);
          gl.uniform1f(uP.time, t);
          gl.uniform2f(uP.angles, state.yaw, state.pitch);
          gl.uniform1f(uP.breath, breath);
          gl.uniform1f(uP.morph, state.morph);
          gl.bindVertexArray(ptsVao);
          gl.drawArrays(gl.POINTS, 0, count);
          gl.disable(gl.BLEND);
        };

        if (useTrails) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo.fbo);
          drawPoints();

          const readBuf = pingIdx === 0 ? pingA : pingB;
          const writeBuf = pingIdx === 0 ? pingB : pingA;
          pingIdx = 1 - pingIdx;

          // Hofmann motion-blur trails ONLY during Enter dust flight (keeps halftone/stipple razor-clean at rest)
          const flightPeak = Math.sin(state.morph * Math.PI);
          const persist = state.entering
            ? clamp(0.76 + flightPeak * 0.16 - state.morph * 0.24, 0.52, 0.92)
            : 0.0;

          gl.bindFramebuffer(gl.FRAMEBUFFER, writeBuf.fbo);
          gl.useProgram(trailProg);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, sceneFbo.tex);
          gl.uniform1i(uT.curr, 0);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, readBuf.tex);
          gl.uniform1i(uT.prev, 1);
          gl.uniform1f(uT.persist, persist);
          gl.bindVertexArray(quadVao);
          gl.drawArrays(gl.TRIANGLES, 0, 3);

          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.useProgram(displayProg);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, writeBuf.tex);
          gl.uniform1i(uD.tex, 0);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        } else {
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          drawPoints();
        }

        if (!first) {
          first = true;
          if (!still && creditEl) creditEl.append(' Drag to\u00a0turn.');
          gate.classList.add('gl-ready');
        }
      };

      // Measure only when the grid changes. A reduced-motion visit paints
      // one still impression and redraws only when its placement changes.
      place = () => {
        const { left, top, width, height } = plate.getBoundingClientRect();
        box[0] = (left + width / 2) / innerWidth;
        box[1] = (top + height / 2) / innerHeight;
        box[2] = Math.max(width, 1) / innerWidth;
        box[3] = Math.max(height, 1) / innerHeight;
        if (!rafId) rafId = requestAnimationFrame(frame);
      };
      observer = new ResizeObserver(place);
      observer.observe(plate);
      observer.observe(gate);
      gate.addEventListener('scroll', place, { passive: true });
      place();
    } catch {
      plate.remove();
    }
  })();

  return {
    enter({ sound, onDone }) {
      onDoneCb = onDone;
      if (sound === 'on') {
        loadSound()
          .then((S) => {
            if (S && typeof S.playMotif === 'function') {
              S.playMotif('wilis', { short: true });
            }
          })
          .catch(() => {});
      }

      // Enter at once if the print is still loading or failed to initialise.
      if (still || !gl || !gate.classList.contains('gl-ready')) {
        finishNow(true);
        return;
      }

      state.entering = true;
      gate.classList.add('entering');
      setTimeout(() => finishNow(false), 2600);
    },
    dispose,
  };
}
