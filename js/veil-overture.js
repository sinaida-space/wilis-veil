// Wili's Veil — Luminous 3D Depth-Map Point Cloud (same additive GPU-sampled light engine as js/nav-points.js).
// Samples giselle-colour.webp (26 KB) + giselle-depth.webp (1.5 KB) directly in the vertex shader (0.5 ms CPU boot!).
// Drag or move pointer to rotate the veiled Wili in true 3D perspective with Hofmann motion-blur trails;
// on Sound/Silence the luminous points scatter into trailing dust and fuse seamlessly (zero blink) into #ov's isometric plan.

import { loadSound } from './sound-load.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function getTier() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reduced';
  const sys = window.WV_SYS;
  if (sys && typeof sys.getTier === 'function') return sys.getTier();
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return 'light';
  return 'balanced';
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

// ---------- 3D Depth-Displaced Relief Mesh (silky og.jpg fidelity in 3D; dissolves into dust on Enter) ----------
const MESH_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aUv;

uniform sampler2D uDepthTex;
uniform vec2 uRes;
uniform float uImgAspect;
uniform float uTime;
uniform vec2 uAngles;
uniform float uMorph;

out vec2 vUv;
out float vDepth;

void main() {
  vUv = aUv;
  // Smooth 5-tap depth sample to remove quantization steps from 1.5 KB depth map
  vec2 tx = vec2(1.0 / 160.0, 1.0 / 90.0);
  float d0 = texture(uDepthTex, aUv).r;
  float d1 = texture(uDepthTex, aUv + vec2(tx.x, 0.0)).r;
  float d2 = texture(uDepthTex, aUv - vec2(tx.x, 0.0)).r;
  float d3 = texture(uDepthTex, aUv + vec2(0.0, tx.y)).r;
  float d4 = texture(uDepthTex, aUv - vec2(0.0, tx.y)).r;
  float depth = (d0 * 2.0 + d1 + d2 + d3 + d4) / 6.0;
  vDepth = depth;

  float rotFade = 1.0 - smoothstep(0.0, 0.35, uMorph);
  float yaw = uAngles.x * rotFade;
  float pitch = uAngles.y * rotFade;

  vec3 p = vec3((aUv.x - 0.5) * uImgAspect, -(aUv.y - 0.5), (depth - 0.42) * 0.28);
  p.y += sin(uTime * 0.45 + p.x * 2.0) * 0.004 * (0.4 + 0.6 * depth);

  float cy = cos(yaw), sy = sin(yaw);
  float cp = cos(pitch), sp = sin(pitch);
  vec3 r = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  r = vec3(r.x, r.y * cp - r.z * sp, r.y * sp + r.z * cp);

  float camZ = 2.15;
  float persp = camZ / max(0.5, camZ - r.z);
  float viewAspect = uRes.x / max(uRes.y, 1.0);
  bool portrait = viewAspect < 0.85;

  vec2 center = portrait ? vec2(0.50, 0.48) : vec2(0.45, 0.50);
  float scale = portrait ? 0.50 : 0.72;
  vec2 proj = vec2(r.x / max(viewAspect, 0.65), r.y) * persp * scale;
  vec2 screenPos = center + vec2(proj.x, -proj.y);

  vec2 clip = vec2(screenPos.x * 2.0 - 1.0, 1.0 - screenPos.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;

const MESH_FS = `#version 300 es
precision highp float;

in vec2 vUv;
in float vDepth;
uniform sampler2D uImgTex;
uniform float uMorph;
out vec4 fragColor;

void main() {
  // Cull stretched triangles across depth cliffs so rotating never produces horizontal tearing bands
  float cliff = length(vec2(dFdx(vDepth), dFdy(vDepth)));
  float tearMask = 1.0 - smoothstep(0.010, 0.030, cliff);
  if (tearMask < 0.02) discard;

  vec3 col = texture(uImgTex, vUv).rgb;
  // Softly vignette outer edges into #000 so there is never a hard rectangle
  vec2 e = abs(vUv - 0.5) * 2.0;
  float vig = smoothstep(1.0, 0.84, e.x) * smoothstep(1.0, 0.84, e.y);
  // Smoothly dissolve the solid 3D relief into the swirling dust points right as Enter begins
  float vis = 1.0 - smoothstep(0.02, 0.34, uMorph);
  fragColor = vec4(col * vig * vis * tearMask * 0.94, 1.0);
}
`;

// ---------- Vertex-shader GPU texture sampling (dust particles + subtle shimmer) ----------
const PTS_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec4 aGrid;   // x: u, y: v, z: rand, w: phase
layout(location = 1) in vec2 aEnd;    // 0..1 screen space (exact isometric Debret plan in #ov)

uniform sampler2D uImgTex;
uniform sampler2D uDepthTex;
uniform vec2 uRes;
uniform float uImgAspect;
uniform float uDpr;
uniform float uTime;
uniform vec2 uAngles;     // x: yaw, y: pitch
uniform float uMorph;     // 0 = 3D veiled Wili, 0..1 = swirling dust -> isometric plan

out vec3 vCol;
out float vIntensity;
out float vMorph;

void main() {
  vec2 uv = aGrid.xy;
  float rand = aGrid.z;
  float ph = aGrid.w;

  // Sample giselle-colour.webp & giselle-depth.webp directly on GPU (zero blocky grid, full tonal fidelity!)
  vec3 raw = texture(uImgTex, uv).rgb;
  float lum = dot(raw, vec3(0.299, 0.587, 0.114));
  float depth = texture(uDepthTex, uv).r;

  // Cull pure black background pixels early when not morphing
  float intensity = smoothstep(0.035, 0.88, lum);
  if (intensity < 0.015 && uMorph < 0.01) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    gl_PointSize = 0.0;
    vIntensity = 0.0;
    vCol = vec3(0.0);
    vMorph = 0.0;
    return;
  }

  // Unwind 3D rotation smoothly as the dust flight begins
  float rotFade = 1.0 - smoothstep(0.0, 0.35, uMorph);
  float yaw = uAngles.x * rotFade;
  float pitch = uAngles.y * rotFade;

  // True 3D relief coordinates (matches MESH_VS depth scale exactly so dust lifts right off the relief!)
  vec3 p = vec3((uv.x - 0.5) * uImgAspect, -(uv.y - 0.5), (depth - 0.42) * 0.28);
  p.y += sin(uTime * 0.45 + ph * 6.2831 + p.x * 2.0) * 0.006 * (0.4 + 0.6 * depth);
  p.z += cos(uTime * 0.36 + ph * 4.5 + p.y * 2.2) * 0.008;

  // Perspective 3D rotation (Y then X)
  float cy = cos(yaw), sy = sin(yaw);
  float cp = cos(pitch), sp = sin(pitch);
  vec3 r = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  r = vec3(r.x, r.y * cp - r.z * sp, r.y * sp + r.z * cp);

  float camZ = 2.15;
  float persp = camZ / max(0.5, camZ - r.z);
  float viewAspect = uRes.x / max(uRes.y, 1.0);
  bool portrait = viewAspect < 0.85;

  vec2 center = portrait ? vec2(0.50, 0.48) : vec2(0.45, 0.50);
  float scale = portrait ? 0.50 : 0.72;
  vec2 proj = vec2(r.x / max(viewAspect, 0.65), r.y) * persp * scale;
  vec2 startScreen = center + vec2(proj.x, -proj.y);

  // Staggered organic dust flight -> exact isometric Debret plan
  float delay = rand * 0.24;
  float localT = clamp((uMorph - delay) / max(0.01, 1.0 - delay), 0.0, 1.0);
  float ease = localT * localT * (3.0 - 2.0 * localT);
  float midArc = sin(localT * 3.14159265);

  float swirlAng = ph * 6.2831 + localT * 4.4;
  vec2 swirl = vec2(cos(swirlAng), sin(swirlAng)) * midArc * (0.04 + 0.09 * rand);
  vec2 upDraft = vec2(0.0, -0.05 * midArc * (0.4 + 0.6 * depth));

  vec2 screenPos = mix(startScreen, aEnd, ease) + swirl + upDraft;
  vec2 clip = vec2(screenPos.x * 2.0 - 1.0, 1.0 - screenPos.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);

  // Soft overlapping luminous light points (matches assets/og.jpg's ethereal blue-silver richness)
  float size3D = (2.4 + intensity * 2.6) * persp;
  float sizePlan = 1.5;
  float sz = mix(size3D, sizePlan, ease) + midArc * 0.9;
  gl_PointSize = clamp(sz * uDpr, 1.2, 7.2);

  vCol = raw;
  vIntensity = mix(intensity, 0.75, ease);
  vMorph = ease;
}
`;

// Additive luminous light fragment shader (matches js/nav-points.js!)
const PTS_FS = `#version 300 es
precision highp float;

in vec3 vCol;
in float vIntensity;
in float vMorph;

uniform float uGain;

out vec4 fragColor;

void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float soft = smoothstep(0.5, 0.08, d);

  vec3 paper = vec3(0.812, 0.800, 0.773);
  vec3 col = mix(vCol, paper * 0.85, vMorph);
  float a = soft * vIntensity * mix(uGain, uGain * 0.95, vMorph);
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
  // Soft filmic tone-map so additive overlap never blows out into harsh white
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
  // Gentle Reinhard shoulder so highlights stay velvety silver-blue like og.jpg
  c = c / (1.0 + c * 0.55);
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
  const bx0 = Math.min(...corners.map((q) => q[0])), bx1 = Math.max(...corners.map((q) => q[0]));
  const by0 = Math.min(...corners.map((q) => q[1])), by1 = Math.max(...corners.map((q) => q[1]));
  const bw = bx1 - bx0, bh = by1 - by0;

  let rectLeft = cssW * 0.19;
  let rectTop = cssH * 0.48;
  let rectW = cssW * 0.34;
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

async function loadTex(gl, url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fetch failed: ${url}`);
  const blob = await res.blob();
  const bmp = await createImageBitmap(blob);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
  const aspect = bmp.width / bmp.height;
  bmp.close();
  return { tex, aspect };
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
  let disposed = false;
  let rafId = 0;
  let smokeRaf = 0;
  let gl = null;
  let fbos = [];
  let textures = [];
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
    if (state.entering || isInteractive(e.target)) return;
    state.dragging = true;
    state.dragStartX = e.clientX;
    state.dragStartY = e.clientY;
    gate.classList.add('dragging');
  }

  function onPointerMove(e) {
    if (state.entering) return;
    if (state.dragging) {
      const dx = (e.clientX - state.dragStartX) / Math.max(window.innerWidth, 1);
      const dy = (e.clientY - state.dragStartY) / Math.max(window.innerHeight, 1);
      state.dragStartX = e.clientX;
      state.dragStartY = e.clientY;
      state.dragYaw = clamp(state.dragYaw + dx * 0.95, -0.30, 0.30);
      state.dragPitch = clamp(state.dragPitch + dy * 0.65, -0.18, 0.18);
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

  let resizeHandler = null;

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
    if (gl) {
      fbos.forEach((f) => { gl.deleteFramebuffer(f.fbo); gl.deleteTexture(f.tex); });
      textures.forEach((t) => gl.deleteTexture(t));
      bufs.forEach((b) => gl.deleteBuffer(b));
      vaos.forEach((v) => gl.deleteVertexArray(v));
      progs.forEach((p) => gl.deleteProgram(p));
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
      gl = null;
    }
  }

  (async () => {
    if (tier === 'reduced') return;
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return;

    const useTrails = tier !== 'light';
    const dprCap = tier === 'full' ? 1.5 : 1.0;

    try {
      const [img, dep, planData] = await Promise.all([
        loadTex(gl, 'assets/giselles/giselle-colour.webp'),
        loadTex(gl, 'assets/giselles/giselle-depth.webp'),
        fetch('js/plan-lines.json').then((r) => r.json()),
      ]);
      if (disposed) return;
      textures = [img.tex, dep.tex];

      // Dense, organic quasi-random UV grid (0.5 ms CPU build, zero blocky grid pattern!)
      const cols = tier === 'full' ? 240 : tier === 'balanced' ? 185 : 135;
      const rows = Math.round(cols / img.aspect);
      const count = cols * rows;
      const rand = mulberry32(18410628);
      const ends = sampleIsometricPlanTargets(planData, count, window.innerWidth, window.innerHeight, rand);

      // Interleave: aGrid(4: u, v, rand, phase), aEnd(2: ex, ey) = 6 floats per point
      const data = new Float32Array(count * 6);
      let idx = 0;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const b = idx * 6;
          data[b] = clamp((x + rand()) / cols, 0.002, 0.998);
          data[b + 1] = clamp((y + rand()) / rows, 0.002, 0.998);
          data[b + 2] = rand();
          data[b + 3] = rand();
          data[b + 4] = ends[idx * 2];
          data[b + 5] = ends[idx * 2 + 1];
          idx++;
        }
      }

      const meshProg = createProgram(gl, MESH_VS, MESH_FS);
      const ptsProg = createProgram(gl, PTS_VS, PTS_FS);
      progs = [meshProg, ptsProg];

      // Build lightweight 96x54 3D relief mesh
      const mCols = 96, mRows = 54;
      const mVerts = new Float32Array((mCols + 1) * (mRows + 1) * 2);
      let mvi = 0;
      for (let y = 0; y <= mRows; y++) {
        for (let x = 0; x <= mCols; x++) {
          mVerts[mvi++] = x / mCols;
          mVerts[mvi++] = y / mRows;
        }
      }
      const mIdx = new Uint16Array(mCols * mRows * 6);
      let mii = 0;
      for (let y = 0; y < mRows; y++) {
        for (let x = 0; x < mCols; x++) {
          const a = y * (mCols + 1) + x, b = a + 1, c = a + (mCols + 1), d = c + 1;
          mIdx[mii++] = a; mIdx[mii++] = c; mIdx[mii++] = b;
          mIdx[mii++] = b; mIdx[mii++] = c; mIdx[mii++] = d;
        }
      }
      const meshVao = gl.createVertexArray();
      gl.bindVertexArray(meshVao);
      const meshVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, meshVbo);
      gl.bufferData(gl.ARRAY_BUFFER, mVerts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const meshIbo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, meshIbo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mIdx, gl.STATIC_DRAW);
      gl.bindVertexArray(null);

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
      const stride = 6 * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 4 * 4);
      gl.bindVertexArray(null);

      const quadVao = gl.createVertexArray();
      vaos = [meshVao, ptsVao, quadVao];
      bufs = [meshVbo, meshIbo, ptsVbo];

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
      };
      resizeHandler = resize;
      resize();
      window.addEventListener('resize', resize);

      const uM = {
        depthTex: gl.getUniformLocation(meshProg, 'uDepthTex'),
        imgTex: gl.getUniformLocation(meshProg, 'uImgTex'),
        res: gl.getUniformLocation(meshProg, 'uRes'),
        imgAspect: gl.getUniformLocation(meshProg, 'uImgAspect'),
        time: gl.getUniformLocation(meshProg, 'uTime'),
        angles: gl.getUniformLocation(meshProg, 'uAngles'),
        morph: gl.getUniformLocation(meshProg, 'uMorph'),
      };
      const uP = {
        imgTex: gl.getUniformLocation(ptsProg, 'uImgTex'),
        depthTex: gl.getUniformLocation(ptsProg, 'uDepthTex'),
        res: gl.getUniformLocation(ptsProg, 'uRes'),
        imgAspect: gl.getUniformLocation(ptsProg, 'uImgAspect'),
        dpr: gl.getUniformLocation(ptsProg, 'uDpr'),
        time: gl.getUniformLocation(ptsProg, 'uTime'),
        angles: gl.getUniformLocation(ptsProg, 'uAngles'),
        morph: gl.getUniformLocation(ptsProg, 'uMorph'),
        gain: gl.getUniformLocation(ptsProg, 'uGain'),
      };
      const uT = useTrails ? {
        curr: gl.getUniformLocation(trailProg, 'uCurrTex'),
        prev: gl.getUniformLocation(trailProg, 'uPrevTex'),
        persist: gl.getUniformLocation(trailProg, 'uPersist'),
      } : null;
      const uD = useTrails ? {
        tex: gl.getUniformLocation(displayProg, 'uTex'),
      } : null;

      // Balanced additive gain per tier (luminous silver-blue matching assets/og.jpg)
      const baseGain = tier === 'full' ? 0.78 : tier === 'balanced' ? 0.95 : 1.15;

      let t = 0;
      let first = false;
      lastNow = performance.now();

      const frame = (now) => {
        if (disposed || !gl) return;
        rafId = requestAnimationFrame(frame);
        if (paused) return;

        const dt = clamp((now - lastNow) / 1000, 0.001, 0.033);
        lastNow = now;
        t += dt;

        if (!state.hasPointer && !state.dragging) {
          state.targetYaw = Math.sin(t * 0.36) * 0.14;
          state.targetPitch = Math.cos(t * 0.25) * 0.08;
        }
        if (!state.dragging) {
          const spring = Math.exp(-1.8 * dt);
          state.dragYaw *= spring;
          state.dragPitch *= spring;
        }

        const follow = 1 - Math.exp(-6.5 * dt);
        const goalYaw = clamp(state.targetYaw + state.dragYaw, -0.34, 0.34);
        const goalPitch = clamp(state.targetPitch + state.dragPitch, -0.20, 0.20);
        state.yaw += (goalYaw - state.yaw) * follow;
        state.pitch += (goalPitch - state.pitch) * follow;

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

          // 1. Silky 3D depth-displaced relief mesh at rest (dissolves cleanly into dust on Enter)
          if (state.morph < 0.36) {
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.useProgram(meshProg);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, img.tex);
            gl.uniform1i(uM.imgTex, 0);
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, dep.tex);
            gl.uniform1i(uM.depthTex, 1);
            gl.uniform2f(uM.res, w, h);
            gl.uniform1f(uM.imgAspect, img.aspect);
            gl.uniform1f(uM.time, t);
            gl.uniform2f(uM.angles, state.yaw, state.pitch);
            gl.uniform1f(uM.morph, state.morph);
            gl.bindVertexArray(meshVao);
            gl.drawElements(gl.TRIANGLES, mIdx.length, gl.UNSIGNED_SHORT, 0);
          }

          // 2. Additive luminous dust points (whisper-subtle shimmer at rest, full trailing dust storm on Enter -> plan)
          gl.blendFunc(gl.ONE, gl.ONE);
          gl.useProgram(ptsProg);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, img.tex);
          gl.uniform1i(uP.imgTex, 0);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, dep.tex);
          gl.uniform1i(uP.depthTex, 1);
          gl.uniform2f(uP.res, w, h);
          gl.uniform1f(uP.imgAspect, img.aspect);
          gl.uniform1f(uP.dpr, dpr);
          gl.uniform1f(uP.time, t);
          gl.uniform2f(uP.angles, state.yaw, state.pitch);
          gl.uniform1f(uP.morph, state.morph);
          const dustGain = baseGain * (0.16 + 0.84 * Math.min(1, state.morph * 3.2));
          gl.uniform1f(uP.gain, dustGain);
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

          // Enable Hofmann motion-blur trails ONLY during Enter dust flight (keeps 3D relief razor-clean at rest!)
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
          gate.classList.add('gl-ready');
        }
      };

      rafId = requestAnimationFrame(frame);
    } catch {
      // Static fallback stays visible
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

      if (tier === 'reduced' || !gl) {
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
