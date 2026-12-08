// Wili's Veil — Motion-Blur Dust Entrance -> Exact Isometric Theatre Plan Handoff.
// Continues the exact visual language of #ov (js/nav-points.js + js/nav-plan.js):
// luminous points of light with real ping-pong Hofmann motion-blur trails that drift in the 1845 glade,
// swirl under the cursor, and on Sound/Silence scatter into trailing dust that gathers directly onto
// the isometric Debret 1841 theatre plan of #ov underneath.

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

// ---------- Shaders: Motion-Blur Dust Points + Ping-Pong Hofmann Trail ----------
const PTS_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aStart;  // 0..1 screen space (1845 Wilis glade)
layout(location = 1) in vec2 aEnd;    // 0..1 screen space (exact isometric Debret plan in #ov)
layout(location = 2) in vec4 aMeta;   // x: ink, y: depth, z: rand, w: phase

uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform vec2 uPointer;       // 0..1 screen space
uniform vec2 uPointerVel;    // screen velocity
uniform float uPointerOn;    // 0..1
uniform float uMorph;        // 0 = glade, 0..1 = swirling dust -> isometric plan

out float vInk;
out float vDepth;
out float vMorph;
out float vRand;

void main() {
  float ink = aMeta.x;
  float depth = aMeta.y;
  float rand = aMeta.z;
  float ph = aMeta.w;

  // Idle meditative drift: points flow gently in slow theatrical air currents (creating subtle motion blur)
  float t = uTime;
  float driftX = sin(t * 0.55 + ph * 6.2831 + aStart.y * 5.0) * 0.0085 + cos(t * 0.34 - aStart.x * 4.2 + ph) * 0.0055;
  float driftY = cos(t * 0.48 + ph * 4.1 + aStart.x * 4.6) * 0.0075 + sin(t * 0.29 + aStart.y * 3.8) * 0.0045;
  vec2 startPos = aStart + vec2(driftX, driftY) * mix(0.6, 1.4, depth);

  // Subtle depth parallax from pointer
  vec2 para = (uPointer - 0.5) * (depth - 0.45) * vec2(0.045, 0.032) * (1.0 - uMorph);
  startPos += para;

  // Pointer gust: nearby points swirl with motion-blur trails like a dancer passing through dust
  vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
  vec2 dPtr = (startPos - uPointer) * aspect;
  float dist = length(dPtr);
  float gust = uPointerOn * (1.0 - uMorph) * exp(-dist * dist * 24.0);
  vec2 perp = vec2(-dPtr.y, dPtr.x) / max(dist, 0.001);
  float velMag = clamp(length(uPointerVel) * 18.0, 0.0, 1.8);
  startPos += (uPointerVel * 0.9 + perp * (0.018 + velMag * 0.025)) * gust;

  // Staggered organic dust flight from glade -> exact isometric Debret plan
  float delay = rand * 0.26;
  float localT = clamp((uMorph - delay) / max(0.01, 1.0 - delay), 0.0, 1.0);
  // Stage ease-in-out curve
  float ease = localT * localT * (3.0 - 2.0 * localT);
  float midArc = sin(localT * 3.14159265);

  // Swirling dust curl during flight so points visibly become trailing dust before landing on the plan
  float swirlAng = ph * 6.2831 + localT * 4.2;
  vec2 swirl = vec2(cos(swirlAng), sin(swirlAng)) * midArc * (0.045 + 0.095 * rand);
  vec2 upDraft = vec2(0.0, -0.055 * midArc * (0.4 + 0.6 * depth));

  vec2 pos = mix(startPos, aEnd, ease) + swirl + upDraft;

  // Top-down 0..1 -> GL clip space
  vec2 clip = vec2(pos.x * 2.0 - 1.0, 1.0 - pos.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);

  // Crisp fine points on the glade, delicate dust sparks in flight, architectural pinpoint when landed on plan
  float sizeIdle = mix(1.5, 3.1, pow(ink, 0.75)) * mix(0.85, 1.25, depth);
  float sizePlan = 1.65;
  float sz = mix(sizeIdle, sizePlan, ease) + midArc * 1.15;
  gl_PointSize = clamp(sz * uDpr, 1.1, 6.5);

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

  float soft = exp(-r2 * 2.8);

  // Night palette: --tint-act2 (#8fa5c2) moonlit depth -> --paper (#cfccc5) silver highlights & landed plan
  vec3 moonBlue = vec3(0.561, 0.647, 0.761);
  vec3 paper = vec3(0.83, 0.82, 0.79);

  vec3 gladeCol = mix(moonBlue * 0.82, paper, smoothstep(0.18, 0.86, vInk * 0.72 + vDepth * 0.34));
  vec3 col = mix(gladeCol, paper * 0.88, vMorph);

  float lum = mix(mix(0.62, 1.18, vInk), 0.85, vMorph) * (0.86 + 0.28 * vRand);
  float alpha = soft * mix(mix(0.32, 0.78, vInk), 0.72, vMorph);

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

// Real Hofmann motion-blur trail FBO accumulation
const TRAIL_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uCurrTex;
uniform sampler2D uPrevTex;
uniform float uPersist; // 0.82 idle .. 0.91 dust flight -> 0.55 settled on plan
out vec4 fragColor;

void main() {
  vec3 curr = texture(uCurrTex, vUv).rgb;
  vec3 prev = texture(uPrevTex, vUv).rgb;
  vec3 col = max(curr, prev * uPersist);
  fragColor = vec4(col, 1.0);
}
`;

const DISPLAY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
out vec4 fragColor;
void main() {
  fragColor = vec4(texture(uTex, vUv).rgb, 1.0);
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

// Compute exact on-screen isometric Debret plan points matching js/nav-plan.js!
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

  // Read live bounding box of #ov .pl-svg (exact pixels of the real plan!) or fallback to #ov's lower-center zone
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

  // Build weighted list of isometric segments (floor + raised walls)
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

  // Cumulative length sampling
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
    const sx = ox + (ix - bx0) * sc + (rand() - 0.5) * 1.2;
    const sy = oy + (iy - by0) * sc + (rand() - 0.5) * 1.2;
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

async function buildMorphCloud(tier, cssW, cssH) {
  const isLight = tier === 'light';
  const [imgBmp, depBmp, planData] = await Promise.all([
    loadBitmap('assets/acts/act-wilis-glade-1845.webp'),
    loadBitmap(isLight ? 'assets/acts/act-wilis-glade-1845-depth.webp' : 'assets/acts/act-wilis-glade-1845-depth-hq.webp'),
    fetch('js/plan-lines.json').then((r) => r.json()),
  ]);

  const imgAspect = imgBmp.width / imgBmp.height;
  const sw = isLight ? 420 : 720;
  const sh = Math.round(sw / imgAspect);

  const imgC = document.createElement('canvas');
  imgC.width = sw; imgC.height = sh;
  const imgCtx = imgC.getContext('2d', { willReadFrequently: true });
  imgCtx.drawImage(imgBmp, 0, 0, sw, sh);
  const imgData = imgCtx.getImageData(0, 0, sw, sh).data;

  const depC = document.createElement('canvas');
  depC.width = sw; depC.height = sh;
  const depCtx = depC.getContext('2d', { willReadFrequently: true });
  depCtx.drawImage(depBmp, 0, 0, sw, sh);
  const depData = depCtx.getImageData(0, 0, sw, sh).data;

  imgBmp.close();
  depBmp.close();

  const maxPts = tier === 'full' ? 38000 : tier === 'balanced' ? 24000 : 14000;
  const rand = mulberry32(18410628);
  const stride = isLight ? 2 : 1;

  let totalWeight = 0;
  for (let y = 0; y < sh; y += stride) {
    for (let x = 0; x < sw; x += stride) {
      const o = (y * sw + x) * 4;
      const lum = (0.299 * imgData[o] + 0.587 * imgData[o + 1] + 0.114 * imgData[o + 2]) / 255;
      const ink = 1.0 - lum;
      if (ink > 0.12) totalWeight += Math.pow(ink, 0.85);
    }
  }
  const acceptScale = totalWeight > 0 ? (maxPts * 0.96) / totalWeight : 0;

  // Layout start positions (framing the 1845 glade gracefully across the stage, slightly left/center so right copy breathes)
  const viewAspect = cssW / Math.max(cssH, 1);
  const portrait = viewAspect < 0.85;
  const starts = new Float32Array(maxPts * 2);
  const metas = new Float32Array(maxPts * 4);
  let count = 0;

  for (let y = 0; y < sh && count < maxPts; y += stride) {
    for (let x = 0; x < sw && count < maxPts; x += stride) {
      const o = (y * sw + x) * 4;
      const lum = (0.299 * imgData[o] + 0.587 * imgData[o + 1] + 0.114 * imgData[o + 2]) / 255;
      const ink = 1.0 - lum;
      if (ink <= 0.12) continue;
      if (rand() > Math.pow(ink, 0.85) * acceptScale) continue;

      const u = clamp((x + 0.5 + (rand() - 0.5) * stride) / sw, 0, 1);
      const v = clamp((y + 0.5 + (rand() - 0.5) * stride) / sh, 0, 1);

      let sx, sy;
      if (portrait) {
        sx = 0.04 + u * 0.92;
        sy = 0.20 + v * 0.54;
      } else {
        // Cover-fit across columns 2..11 with generous dark margin for typography
        const boxW = 0.78;
        const boxH = Math.min(0.86, boxW * (viewAspect / imgAspect));
        sx = 0.14 + u * boxW;
        sy = 0.50 + (v - 0.5) * boxH;
      }

      starts[count * 2] = sx;
      starts[count * 2 + 1] = sy;
      metas[count * 4] = clamp((ink - 0.08) / 0.82, 0.08, 1.0);
      metas[count * 4 + 1] = depData[o] / 255;
      metas[count * 4 + 2] = rand();
      metas[count * 4 + 3] = rand();
      count++;
    }
  }

  const ends = sampleIsometricPlanTargets(planData, count, cssW, cssH, rand);

  // Interleave: aStart(2), aEnd(2), aMeta(4) = 8 floats per point
  const interleaved = new Float32Array(count * 8);
  for (let i = 0; i < count; i++) {
    const b = i * 8;
    interleaved[b] = starts[i * 2];
    interleaved[b + 1] = starts[i * 2 + 1];
    interleaved[b + 2] = ends[i * 2];
    interleaved[b + 3] = ends[i * 2 + 1];
    interleaved[b + 4] = metas[i * 4];
    interleaved[b + 5] = metas[i * 4 + 1];
    interleaved[b + 6] = metas[i * 4 + 2];
    interleaved[b + 7] = metas[i * 4 + 3];
  }

  return { data: interleaved, count, planData, rand };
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

  // Attach site-wide logo hover motion + #veil-smoke turbulence onto #gate-title (matches .gx-word in nav-g.js)
  const titleEl = gate.querySelector('#gate-title');
  let smokeRaf = 0;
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
  let disposed = false;
  let rafId = 0;
  let gl = null;
  let fbos = [];
  let bufs = [];
  let vaos = [];
  let progs = [];
  let onDoneCb = null;
  let finishing = false;

  const state = {
    ptrX: 0.48,
    ptrY: 0.48,
    prevX: 0.48,
    prevY: 0.48,
    targetX: 0.48,
    targetY: 0.48,
    ptrOn: 0,
    hasPointer: false,
    entering: false,
    morph: 0,
  };

  function finishNow(fast = false) {
    if (finishing) return;
    finishing = true;
    gate.classList.add(fast ? 'veil-skip-out' : 'veil-fade');
    setTimeout(() => {
      dispose();
      if (onDoneCb) onDoneCb();
    }, fast ? 260 : 620);
  }

  function onPointerMove(e) {
    if (state.entering || e.pointerType === 'touch') return;
    state.hasPointer = true;
    state.targetX = clamp(e.clientX / Math.max(window.innerWidth, 1), 0, 1);
    state.targetY = clamp(e.clientY / Math.max(window.innerHeight, 1), 0, 1);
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

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('keydown', onKeyDown);
  document.addEventListener('visibilitychange', onVis);

  let resizeHandler = null;

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    cancelAnimationFrame(smokeRaf);
    window.removeEventListener('pointermove', onPointerMove);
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
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) return;

    const dprCap = tier === 'full' ? 1.5 : 1.0;

    try {
      const cloud = await buildMorphCloud(tier, window.innerWidth, window.innerHeight);
      if (disposed) return;

      const ptsProg = createProgram(gl, PTS_VS, PTS_FS);
      const trailProg = createProgram(gl, QUAD_VS, TRAIL_FS);
      const displayProg = createProgram(gl, QUAD_VS, DISPLAY_FS);
      progs = [ptsProg, trailProg, displayProg];

      const ptsVao = gl.createVertexArray();
      gl.bindVertexArray(ptsVao);
      const ptsVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, ptsVbo);
      gl.bufferData(gl.ARRAY_BUFFER, cloud.data, gl.STATIC_DRAW);
      const stride = 8 * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 2 * 4);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 4 * 4);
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
        fbos.forEach((f) => { gl.deleteFramebuffer(f.fbo); gl.deleteTexture(f.tex); });
        sceneFbo = createFbo(gl, w, h);
        pingA = createFbo(gl, w, h);
        pingB = createFbo(gl, w, h);
        fbos = [sceneFbo, pingA, pingB];
      };
      resizeHandler = resize;
      resize();
      window.addEventListener('resize', resize);

      const uP = {
        res: gl.getUniformLocation(ptsProg, 'uRes'),
        dpr: gl.getUniformLocation(ptsProg, 'uDpr'),
        time: gl.getUniformLocation(ptsProg, 'uTime'),
        pointer: gl.getUniformLocation(ptsProg, 'uPointer'),
        pointerVel: gl.getUniformLocation(ptsProg, 'uPointerVel'),
        pointerOn: gl.getUniformLocation(ptsProg, 'uPointerOn'),
        morph: gl.getUniformLocation(ptsProg, 'uMorph'),
      };
      const uT = {
        curr: gl.getUniformLocation(trailProg, 'uCurrTex'),
        prev: gl.getUniformLocation(trailProg, 'uPrevTex'),
        persist: gl.getUniformLocation(trailProg, 'uPersist'),
      };
      const uD = {
        tex: gl.getUniformLocation(displayProg, 'uTex'),
      };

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

        if (!state.hasPointer) {
          state.targetX = 0.46 + Math.sin(t * 0.45) * 0.16;
          state.targetY = 0.48 + Math.cos(t * 0.33) * 0.14;
        }

        const follow = 1 - Math.exp(-8.5 * dt);
        state.prevX = state.ptrX;
        state.prevY = state.ptrY;
        state.ptrX += (state.targetX - state.ptrX) * follow;
        state.ptrY += (state.targetY - state.ptrY) * follow;
        state.ptrOn += ((state.hasPointer ? 1.0 : 0.45) - state.ptrOn) * (1 - Math.exp(-4.0 * dt));

        const vx = state.ptrX - state.prevX;
        const vy = state.ptrY - state.prevY;

        if (state.entering) {
          state.morph = Math.min(1, state.morph + dt * 0.56); // ~1.8 s meditative dust flight onto the isometric plan
          if (state.morph >= 0.99 && !finishing) {
            finishNow(false);
          }
        }

        const w = canvas.width;
        const h = canvas.height;
        gl.viewport(0, 0, w, h);

        // 1. Render glowing dust points into sceneFbo
        gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo.fbo);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(ptsProg);
        gl.uniform2f(uP.res, w, h);
        gl.uniform1f(uP.dpr, dpr);
        gl.uniform1f(uP.time, t);
        gl.uniform2f(uP.pointer, state.ptrX, state.ptrY);
        gl.uniform2f(uP.pointerVel, vx, vy);
        gl.uniform1f(uP.pointerOn, state.ptrOn);
        gl.uniform1f(uP.morph, state.morph);
        gl.bindVertexArray(ptsVao);
        gl.drawArrays(gl.POINTS, 0, cloud.count);
        gl.disable(gl.BLEND);

        // 2. Hofmann ping-pong motion-blur trail FBO (strong dreamy trails while dust flies, crisp settle as it lands on plan)
        const readBuf = pingIdx === 0 ? pingA : pingB;
        const writeBuf = pingIdx === 0 ? pingB : pingA;
        pingIdx = 1 - pingIdx;

        const flightPeak = Math.sin(state.morph * Math.PI);
        const persist = state.entering
          ? clamp(0.82 + flightPeak * 0.11 - state.morph * 0.24, 0.58, 0.93)
          : 0.85;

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
        gl.drawArrays(gl.TRIANGLES, 0, 3);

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
