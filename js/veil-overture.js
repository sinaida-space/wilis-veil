// Wili's Veil — Lightweight 3D Rotatable Depth-Map Engraving Cloud -> Seamless Isometric Plan Handoff.
// Uses the 3 KB depth map (act-wilis-glade-1845-depth.webp) for near-instant load even on slow connections.
// Drag or move pointer to rotate the 1845 Wilis glade in true 3D perspective with Hofmann motion-blur trails;
// on Sound/Silence the sculpture shatters into trailing dust that fuses seamlessly (zero blink) into #ov's isometric plan.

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

// ---------- Shaders: True 3D Rotatable Depth Relief Cloud + Morph into Exact Isometric Plan ----------
const PTS_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos3;   // 3D engraving relief coords: x, y, z (from 1845 depth map)
layout(location = 1) in vec2 aEnd;    // 0..1 screen space (exact isometric Debret plan in #ov)
layout(location = 2) in vec4 aMeta;   // x: ink, y: depth, z: rand, w: phase

uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform vec2 uAngles;     // x: yaw (radians), y: pitch (radians)
uniform float uMorph;     // 0 = 3D rotatable engraving, 0..1 = swirling dust -> isometric plan

out float vInk;
out float vDepth;
out float vMorph;
out float vRand;

void main() {
  float ink = aMeta.x;
  float depth = aMeta.y;
  float rand = aMeta.z;
  float ph = aMeta.w;

  // Unwind 3D rotation smoothly as the dust flight begins
  float rotFade = 1.0 - smoothstep(0.0, 0.35, uMorph);
  float yaw = uAngles.x * rotFade;
  float pitch = uAngles.y * rotFade;

  // Subtle living breath in 3D space
  vec3 p = aPos3;
  float breath = sin(uTime * 0.52 + ph * 6.2831 + p.x * 2.2) * 0.012;
  p.y += breath * (0.4 + 0.6 * depth);
  p.z += cos(uTime * 0.41 + ph * 4.7 + p.y * 2.6) * 0.014;

  // True 3D perspective rotation (Y then X)
  float cy = cos(yaw), sy = sin(yaw);
  float cp = cos(pitch), sp = sin(pitch);
  vec3 r = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  r = vec3(r.x, r.y * cp - r.z * sp, r.y * sp + r.z * cp);

  // Perspective camera projection
  float camZ = 2.15;
  float persp = camZ / max(0.5, camZ - r.z);
  float viewAspect = uRes.x / max(uRes.y, 1.0);
  bool portrait = viewAspect < 0.85;

  // Position the iconic 3D Carlotta Grisi ballerina cleanly in the open left-center stage
  vec2 center = portrait ? vec2(0.50, 0.48) : vec2(0.42, 0.50);
  float scale = portrait ? 0.62 : 0.74;
  vec2 proj = vec2(r.x / max(viewAspect, 0.65), r.y) * persp * scale;
  vec2 startScreen = center + vec2(proj.x, -proj.y);

  // Staggered organic dust flight from 3D sculpture -> exact isometric Debret plan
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

  // Perspective-scaled point size in 3D, converging to crisp architectural pinpoint on the plan
  float size3D = mix(1.45, 3.05, pow(ink, 0.72)) * persp * mix(0.85, 1.25, depth);
  float sizePlan = 1.6;
  float sz = mix(size3D, sizePlan, ease) + midArc * 1.1;
  gl_PointSize = clamp(sz * uDpr, 1.1, 6.2);

  vInk = ink;
  vDepth = depth;
  vMorph = ease;
  vRand = rand;
}
`;

const PTS_FS = `#version 300 es
precision highp float;

in float vInk;
in float vDepth;
in float vMorph;
in float vRand;

out vec4 fragColor;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;

  float soft = exp(-r2 * 2.75);

  vec3 moonBlue = vec3(0.561, 0.647, 0.761);
  vec3 paper = vec3(0.85, 0.84, 0.81);

  vec3 gladeCol = mix(moonBlue * 0.85, paper, smoothstep(0.16, 0.85, vInk * 0.72 + vDepth * 0.36));
  vec3 col = mix(gladeCol, paper * 0.90, vMorph);

  float lum = mix(mix(0.66, 1.24, vInk), 0.86, vMorph) * (0.86 + 0.28 * vRand);
  float alpha = soft * mix(mix(0.36, 0.84, vInk), 0.74, vMorph);

  fragColor = vec4(col * lum * alpha, alpha);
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
  fragColor = vec4(max(curr, prev * uPersist), 1.0);
}
`;

const DISPLAY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uFade;
out vec4 fragColor;
void main() {
  vec3 col = texture(uTex, vUv).rgb * uFade;
  fragColor = vec4(col, 1.0);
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

async function loadBitmap(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fetch failed: ${url}`);
  const blob = await res.blob();
  return createImageBitmap(blob);
}

// Fast, ultra-lightweight 3D sculpture builder for Carlotta Grisi flying in Giselle (1845 NYPL public domain, 97 KB).
// Isolates the iconic flying ballerina in her white Romantic tutu + her grave cross in crisp sculpted 3D relief
// (zero noisy background heap) so the silhouette is unmistakably recognizable at first glance.
async function build3DCloud(tier, cssW, cssH) {
  const [imgBmp, planData] = await Promise.all([
    loadBitmap('assets/media/aud-grisi.webp'),
    fetch('js/plan-lines.json').then((r) => r.json()),
  ]);

  // Crop cleanly inside the lithograph plate frame (excluding outer paper margin & printed title)
  const cropX = Math.round(imgBmp.width * 0.13);
  const cropY = Math.round(imgBmp.height * 0.15);
  const cropW = Math.round(imgBmp.width * 0.71);
  const cropH = Math.round(imgBmp.height * 0.66);
  const aspect = cropW / cropH;

  const sw = tier === 'light' ? 240 : 340;
  const sh = Math.round(sw / aspect);

  const imgC = document.createElement('canvas');
  imgC.width = sw; imgC.height = sh;
  const imgCtx = imgC.getContext('2d', { willReadFrequently: true });
  imgCtx.drawImage(imgBmp, cropX, cropY, cropW, cropH, 0, 0, sw, sh);
  const imgData = imgCtx.getImageData(0, 0, sw, sh).data;
  imgBmp.close();

  // Precompute luminance for crisp edge detection + figure/cross isolation
  const lumBuf = new Float32Array(sw * sh);
  for (let i = 0; i < sw * sh; i++) {
    const o = i * 4;
    lumBuf[i] = (0.299 * imgData[o] + 0.587 * imgData[o + 1] + 0.114 * imgData[o + 2]) / 255;
  }

  const maxPts = tier === 'full' ? 28000 : tier === 'balanced' ? 18000 : 10000;
  const rand = mulberry32(18450628);

  // Evaluate figure weight (Carlotta Grisi's luminous white Romantic tutu, wings, arms, head + Giselle's cross)
  const weights = new Float32Array(sw * sh);
  const depths = new Float32Array(sw * sh);
  const brights = new Float32Array(sw * sh);
  let totalWeight = 0;

  for (let y = 1; y < sh - 1; y++) {
    const v = y / sh;
    const row = y * sw;
    for (let x = 1; x < sw - 1; x++) {
      const u = x / sw;
      const idx = row + x;
      const lum = lumBuf[idx];
      const gx = Math.abs(lumBuf[idx + 1] - lumBuf[idx - 1]);
      const gy = Math.abs(lumBuf[idx + sw] - lumBuf[idx - sw]);
      const edge = Math.min(1.0, (gx + gy) * 2.4);

      // Region 1: Flying Carlotta Grisi (diagonal ellipse from upper-left head/arms to right slippers)
      const dxF = (u - 0.48) * 1.15;
      const dyF = (v - 0.43) * 1.45;
      // Rotate ellipse slightly along her diagonal flight line
      const rxF = dxF * 0.86 + dyF * 0.50;
      const ryF = -dxF * 0.50 + dyF * 0.86;
      const figMask = Math.exp(-(rxF * rxF * 5.8 + ryF * ryF * 12.5));

      // Region 2: Giselle's grave cross in lower-left
      const dxC = (u - 0.19) * 3.8;
      const dyC = (v - 0.78) * 3.2;
      const crossMask = Math.exp(-(dxC * dxC + dyC * dyC) * 1.8);

      // Inside Grisi's flying figure: her bright white tutu, face, arms & wings + crisp contour lines shine vividly!
      const tutuGlow = clamp((lum - 0.46) / 0.44, 0, 1);
      const figW = figMask * (tutuGlow * 1.25 + edge * 1.35);

      // On the cross: warm stone highlights + crisp cross outline
      const crossW = crossMask * (clamp((lum - 0.34) / 0.46, 0, 1) * 0.75 + edge * 0.95);

      // Whisper-quiet romantic mist/foliage edges far behind (never a noisy heap)
      const bgW = (1.0 - Math.max(figMask, crossMask)) * edge * 0.14 * Math.exp(-((u - 0.5) * (u - 0.5) * 3.0 + (v - 0.5) * (v - 0.5) * 3.0));

      const w = figW + crossW + bgW;
      if (w < 0.06) continue;

      weights[idx] = w;
      // Sculpted 3D depth: flying Grisi floats clearly forward (+Z), tutu billows forward, cross mid-front, mist far back
      const figDepth = 0.56 + tutuGlow * 0.36;
      const crossDepth = 0.52 + edge * 0.12;
      depths[idx] = clamp(
        figMask > 0.28 ? figDepth : (crossMask > 0.25 ? crossDepth : 0.18 + lum * 0.16),
        0.05, 0.98
      );
      brights[idx] = clamp(figMask * (0.45 + tutuGlow * 0.55 + edge * 0.35) + crossMask * (0.35 + edge * 0.4) + bgW * 1.4, 0.12, 1.0);
      totalWeight += w;
    }
  }

  const acceptScale = totalWeight > 0 ? (maxPts * 0.96) / totalWeight : 0;
  const pos3 = new Float32Array(maxPts * 3);
  const metas = new Float32Array(maxPts * 4);
  let count = 0;

  for (let y = 1; y < sh - 1 && count < maxPts; y++) {
    const row = y * sw;
    for (let x = 1; x < sw - 1 && count < maxPts; x++) {
      const idx = row + x;
      const w = weights[idx];
      if (w <= 0) continue;
      if (rand() > w * acceptScale) continue;

      const u = clamp((x + 0.5 + (rand() - 0.5) * 0.85) / sw, 0, 1);
      const v = clamp((y + 0.5 + (rand() - 0.5) * 0.85) / sh, 0, 1);
      const depth = depths[idx];

      pos3[count * 3] = (u - 0.5) * aspect;
      pos3[count * 3 + 1] = -(v - 0.5);
      pos3[count * 3 + 2] = (depth - 0.45) * 0.74;

      metas[count * 4] = brights[idx];
      metas[count * 4 + 1] = depth;
      metas[count * 4 + 2] = rand();
      metas[count * 4 + 3] = rand();
      count++;
    }
  }

  const ends = sampleIsometricPlanTargets(planData, count, cssW, cssH, rand);

  const interleaved = new Float32Array(count * 9);
  for (let i = 0; i < count; i++) {
    const b = i * 9;
    interleaved[b] = pos3[i * 3];
    interleaved[b + 1] = pos3[i * 3 + 1];
    interleaved[b + 2] = pos3[i * 3 + 2];
    interleaved[b + 3] = ends[i * 2];
    interleaved[b + 4] = ends[i * 2 + 1];
    interleaved[b + 5] = metas[i * 4];
    interleaved[b + 6] = metas[i * 4 + 1];
    interleaved[b + 7] = metas[i * 4 + 2];
    interleaved[b + 8] = metas[i * 4 + 3];
  }

  return { data: interleaved, count };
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
  let bufs = [];
  let vaos = [];
  let progs = [];
  let onDoneCb = null;
  let finishing = false;
  let revealedBg = false;

  // Attach site-wide logo hover motion + #veil-smoke turbulence onto #gate-title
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

  // Interactive 3D orbit state (smooth hover tilt + click-drag orbit)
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
    fadeOut: 1,
  };

  function isInteractive(target) {
    return !!(target && target.closest && target.closest('a, button, label, input, fieldset'));
  }

  function finishNow(fast = false) {
    if (finishing) return;
    finishing = true;
    gate.classList.add('veil-reveal', fast ? 'veil-skip-out' : 'veil-fade');
    setTimeout(() => {
      // Remove #gate from DOM FIRST, then lose GL context to prevent macOS Metal blink!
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
      state.dragYaw = clamp(state.dragYaw + dx * 2.1, -0.78, 0.78);
      state.dragPitch = clamp(state.dragPitch + dy * 1.4, -0.46, 0.46);
      return;
    }
    if (e.pointerType === 'touch') return;
    state.hasPointer = true;
    const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    state.targetYaw = clamp(nx * 0.38, -0.45, 0.45);
    state.targetPitch = clamp(ny * 0.24, -0.28, 0.28);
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
      const cloud = await build3DCloud(tier, window.innerWidth, window.innerHeight);
      if (disposed) return;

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
      gl.bufferData(gl.ARRAY_BUFFER, cloud.data, gl.STATIC_DRAW);
      const stride = 9 * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 3 * 4);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 5 * 4);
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
      };
      resizeHandler = resize;
      resize();
      window.addEventListener('resize', resize);

      const uP = {
        res: gl.getUniformLocation(ptsProg, 'uRes'),
        dpr: gl.getUniformLocation(ptsProg, 'uDpr'),
        time: gl.getUniformLocation(ptsProg, 'uTime'),
        angles: gl.getUniformLocation(ptsProg, 'uAngles'),
        morph: gl.getUniformLocation(ptsProg, 'uMorph'),
      };
      const uT = useTrails ? {
        curr: gl.getUniformLocation(trailProg, 'uCurrTex'),
        prev: gl.getUniformLocation(trailProg, 'uPrevTex'),
        persist: gl.getUniformLocation(trailProg, 'uPersist'),
      } : null;
      const uD = useTrails ? {
        tex: gl.getUniformLocation(displayProg, 'uTex'),
        fade: gl.getUniformLocation(displayProg, 'uFade'),
      } : null;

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

        // Gentle idle 3D sculpture sway when not hovering or dragging
        if (!state.hasPointer && !state.dragging) {
          state.targetYaw = Math.sin(t * 0.36) * 0.28;
          state.targetPitch = Math.cos(t * 0.25) * 0.14;
        }
        // Gently spring drag offset back when released
        if (!state.dragging) {
          const spring = Math.exp(-1.4 * dt);
          state.dragYaw *= spring;
          state.dragPitch *= spring;
        }

        const follow = 1 - Math.exp(-6.5 * dt);
        const goalYaw = clamp(state.targetYaw + state.dragYaw, -0.85, 0.85);
        const goalPitch = clamp(state.targetPitch + state.dragPitch, -0.50, 0.50);
        state.yaw += (goalYaw - state.yaw) * follow;
        state.pitch += (goalPitch - state.pitch) * follow;

        if (state.entering) {
          state.morph = Math.min(1, state.morph + dt * 0.58);
          // Start revealing #ov seamlessly beneath screen-blended landed dust at morph 0.72 -> ZERO BLINK!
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

        if (useTrails) {
          // 1. Render 3D rotatable depth points into sceneFbo
          gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo.fbo);
          gl.clearColor(0, 0, 0, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.useProgram(ptsProg);
          gl.uniform2f(uP.res, w, h);
          gl.uniform1f(uP.dpr, dpr);
          gl.uniform1f(uP.time, t);
          gl.uniform2f(uP.angles, state.yaw, state.pitch);
          gl.uniform1f(uP.morph, state.morph);
          gl.bindVertexArray(ptsVao);
          gl.drawArrays(gl.POINTS, 0, cloud.count);
          gl.disable(gl.BLEND);

          // 2. Hofmann ping-pong motion-blur trail FBO
          const readBuf = pingIdx === 0 ? pingA : pingB;
          const writeBuf = pingIdx === 0 ? pingB : pingA;
          pingIdx = 1 - pingIdx;

          const flightPeak = Math.sin(state.morph * Math.PI);
          const persist = state.entering
            ? clamp(0.80 + flightPeak * 0.12 - state.morph * 0.25, 0.55, 0.92)
            : 0.84;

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

          // 3. Output to screen
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.useProgram(displayProg);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, writeBuf.tex);
          gl.uniform1i(uD.tex, 0);
          gl.uniform1f(uD.fade, state.fadeOut);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        } else {
          // Light tier fast path: direct draw, zero offscreen FBO overhead
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.clearColor(0, 0, 0, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.useProgram(ptsProg);
          gl.uniform2f(uP.res, w, h);
          gl.uniform1f(uP.dpr, dpr);
          gl.uniform1f(uP.time, t);
          gl.uniform2f(uP.angles, state.yaw, state.pitch);
          gl.uniform1f(uP.morph, state.morph);
          gl.bindVertexArray(ptsVao);
          gl.drawArrays(gl.POINTS, 0, cloud.count);
          gl.disable(gl.BLEND);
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
