// Wili's Veil — Optical Premiere Lens Entry Overture.
// Dynamically imported by js/gate.js only when #gate mounts (zero cost for returning visitors).
// Adapts automatically to WV_SYS.getTier() ('full' | 'balanced' | 'light') and prefers-reduced-motion.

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

const QUAD_VS = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

const LENS_FS = `#version 300 es
precision highp float;

in vec2 vUv;

uniform vec2 uRes;
uniform float uMinDim;
uniform vec2 uLens;
uniform float uRadius;
uniform float uLayer;
uniform float uExpand;
uniform float uLightMode;  // 1.0 on light tier (single-tap fast path)
uniform vec3 uAspects;

uniform sampler2D uPlanTex;
uniform sampler2D uGladeTex;
uniform sampler2D uGladeDepth;
uniform sampler2D uMachTex;
uniform sampler2D uVillTex;
uniform sampler2D uVillDepth;

out vec4 fragColor;

vec2 coverUv(vec2 uv, float viewAspect, float imgAspect) {
  vec2 outUv = uv;
  if (viewAspect > imgAspect) {
    float s = imgAspect / viewAspect;
    outUv.y = (uv.y - 0.5) * s + 0.5;
  } else {
    float s = viewAspect / imgAspect;
    outUv.x = (uv.x - 0.5) * s + 0.5;
  }
  return clamp(outUv, 0.002, 0.998);
}

vec2 containUv(vec2 uv, float viewAspect, float imgAspect) {
  vec2 outUv = uv;
  if (viewAspect > imgAspect) {
    float s = viewAspect / imgAspect;
    outUv.x = (uv.x - 0.5) * s + 0.5;
  } else {
    float s = imgAspect / viewAspect;
    outUv.y = (uv.y - 0.5) * s + 0.5;
  }
  return outUv;
}

vec3 sampleDepthEngraving(sampler2D imgTex, sampler2D depTex, vec2 uv, vec2 offset, vec3 tint, float warm) {
  float d = texture(depTex, uv).r;
  vec2 pUv = clamp(uv + offset * (d - 0.44) * 0.06, 0.002, 0.998);
  vec3 raw = texture(imgTex, pUv).rgb;
  float lum = dot(raw, vec3(0.299, 0.587, 0.114));
  float ink = clamp((1.0 - lum - 0.05) / 0.84, 0.0, 1.0);
  ink = pow(ink, 0.85);

  float lit = 1.0;
  if (uLightMode < 0.5) {
    vec2 tx = vec2(1.0 / 640.0, 1.0 / 400.0);
    float dL = texture(depTex, pUv - vec2(tx.x, 0.0)).r;
    float dR = texture(depTex, pUv + vec2(tx.x, 0.0)).r;
    float dD = texture(depTex, pUv - vec2(0.0, tx.y)).r;
    float dU = texture(depTex, pUv + vec2(0.0, tx.y)).r;
    vec3 n = normalize(vec3((dL - dR) * 4.4, (dD - dU) * 4.4, 1.0));
    lit = 0.66 + 0.52 * clamp(dot(n, normalize(vec3(-offset.x, -offset.y, 0.85))), 0.0, 1.0);
  }

  vec3 paper = vec3(0.87, 0.86, 0.83);
  vec3 col = mix(tint, paper, smoothstep(0.18, 0.86, ink * 0.72 + d * 0.34));
  return col * ink * lit * mix(1.04, 1.12, warm);
}

vec3 sampleMachinery(vec2 uv) {
  vec2 crop = uv * vec2(0.76, 0.78) + vec2(0.06, 0.14);
  if (crop.x < 0.05 || crop.x > 0.84 || crop.y < 0.13 || crop.y > 0.93) return vec3(0.0);
  vec3 raw = texture(uMachTex, crop).rgb;
  float lum = dot(raw, vec3(0.299, 0.587, 0.114));
  float ink = clamp((0.68 - lum) / 0.44, 0.0, 1.0);
  ink = pow(ink, 0.88);
  vec3 brass = vec3(0.76, 0.71, 0.58);
  vec3 paper = vec3(0.86, 0.85, 0.82);
  return mix(brass, paper, ink) * ink * 1.16;
}

void main() {
  float viewAspect = uRes.x / max(uRes.y, 1.0);
  float planLine = texture(uPlanTex, vUv).a;

  vec3 paperCol = vec3(0.812, 0.800, 0.773);
  vec3 moonTint = vec3(0.561, 0.647, 0.761);
  vec3 amberTint = vec3(0.788, 0.643, 0.424);

  // Subtle architectural Debret 1841 plan lines on deep night ground (#000)
  vec3 bg = paperCol * planLine * 0.42;

  vec2 deltaPx = (vUv - uLens) * uRes;
  float distVmin = length(deltaPx) / max(uMinDim, 1.0);
  float rad = mix(uRadius, 1.75, uExpand * uExpand);
  float rn = distVmin / max(rad, 0.001);

  float aa = 1.6 / max(uMinDim * rad, 1.0);
  float inGlass = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, rn);

  vec3 col = bg;

  if (inGlass > 0.001) {
    vec2 dir = deltaPx / max(uMinDim * rad, 1.0);
    float r2 = dot(dir, dir);
    float refractAmt = mix(0.86, 1.0, uExpand);
    vec2 lensDelta = (dir * (refractAmt + 0.14 * r2 * (1.0 - uExpand))) * (uMinDim * rad) / uRes;
    vec2 refrUv = uLens + lensDelta;
    vec2 paraOff = (uLens - 0.5) * 2.0;

    float w0 = clamp(1.0 - abs(uLayer - 0.0), 0.0, 1.0);
    float w1 = clamp(1.0 - abs(uLayer - 1.0), 0.0, 1.0);
    float w2 = clamp(1.0 - abs(uLayer - 2.0), 0.0, 1.0);

    vec3 inside = vec3(0.0);
    if (uLightMode > 0.5) {
      if (w0 > 0.001) inside += sampleDepthEngraving(uGladeTex, uGladeDepth, coverUv(refrUv, viewAspect, uAspects.x), paraOff, moonTint, 0.0) * w0;
      if (w1 > 0.001) inside += sampleMachinery(containUv(refrUv, viewAspect, uAspects.y)) * w1;
      if (w2 > 0.001) inside += sampleDepthEngraving(uVillTex, uVillDepth, coverUv(refrUv, viewAspect, uAspects.z), paraOff, amberTint, 1.0) * w2;
    } else {
      float disp = 0.0022 * r2 * (1.0 - uExpand);
      vec2 dispVec = normalize(dir + vec2(1e-5)) * disp;
      if (w0 > 0.001) {
        float cR = sampleDepthEngraving(uGladeTex, uGladeDepth, coverUv(refrUv + dispVec, viewAspect, uAspects.x), paraOff, moonTint, 0.0).r;
        float cG = sampleDepthEngraving(uGladeTex, uGladeDepth, coverUv(refrUv, viewAspect, uAspects.x), paraOff, moonTint, 0.0).g;
        float cB = sampleDepthEngraving(uGladeTex, uGladeDepth, coverUv(refrUv - dispVec, viewAspect, uAspects.x), paraOff, moonTint, 0.0).b;
        inside += vec3(cR, cG, cB) * w0;
      }
      if (w1 > 0.001) {
        inside += sampleMachinery(containUv(refrUv, viewAspect, uAspects.y)) * w1;
      }
      if (w2 > 0.001) {
        float cR = sampleDepthEngraving(uVillTex, uVillDepth, coverUv(refrUv + dispVec, viewAspect, uAspects.z), paraOff, amberTint, 1.0).r;
        float cG = sampleDepthEngraving(uVillTex, uVillDepth, coverUv(refrUv, viewAspect, uAspects.z), paraOff, amberTint, 1.0).g;
        float cB = sampleDepthEngraving(uVillTex, uVillDepth, coverUv(refrUv - dispVec, viewAspect, uAspects.z), paraOff, amberTint, 1.0).b;
        inside += vec3(cR, cG, cB) * w2;
      }
    }

    // Echo of architectural plan lines across the glass
    float magPlan = texture(uPlanTex, refrUv).a;
    inside += mix(paperCol, moonTint, 0.35) * magPlan * 0.16 * (1.0 - uExpand);

    // Subtle glass rim highlight
    float rimSpec = smoothstep(0.84, 1.0, rn) * (0.45 + 0.55 * clamp(dot(normalize(dir + vec2(1e-5)), normalize(vec2(-0.6, 0.8))), 0.0, 1.0));
    inside += mix(paperCol, moonTint, 0.35) * rimSpec * 0.22 * (1.0 - uExpand);

    // On Enter expansion: resolve cleanly into the night-ground architectural plan of #ov underneath
    vec3 handoffTarget = paperCol * planLine * 0.55;
    inside = mix(inside, handoffTarget, smoothstep(0.28, 0.96, uExpand));

    col = mix(col, inside, inGlass);
  }

  // Precision Swiss reticle around the glass rim
  if (uExpand < 0.92) {
    float reticleVis = 1.0 - smoothstep(0.0, 0.45, uExpand);
    float ringPx = abs(distVmin - rad) * uMinDim;
    float ring = (1.0 - smoothstep(0.4, 1.35, ringPx)) * 0.56;
    vec2 a = abs(deltaPx);
    float inTick = step(rad * uMinDim + 3.0, distVmin * uMinDim) * step(distVmin * uMinDim, rad * uMinDim + 12.0);
    float tickH = (1.0 - smoothstep(0.4, 1.1, a.y)) * inTick;
    float tickV = (1.0 - smoothstep(0.4, 1.1, a.x)) * inTick;
    float reticle = clamp(ring + (tickH + tickV) * 0.45, 0.0, 1.0) * reticleVis;
    col = mix(col, paperCol, reticle);
  }

  // Dim the background gently behind the text column (left on desktop, whole screen on portrait mobile)
  float portrait = step(uRes.x, uRes.y * 1.05);
  float desktopDim = mix(1.0, 0.35, smoothstep(0.56, 0.20, vUv.x));
  float mobileDim = 0.42;
  float uiDim = mix(mix(desktopDim, mobileDim, portrait), 1.0, uExpand);
  fragColor = vec4(col * uiDim, 1.0);
}
`;

function renderPlanBox(offscreen, planData, cssW, cssH, dpr) {
  offscreen.width = Math.max(1, Math.round(cssW * dpr));
  offscreen.height = Math.max(1, Math.round(cssH * dpr));
  const ctx = offscreen.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssW, cssH);

  // Place the Debret plan cleanly in the unobstructed right stage area on desktop (or aligned to #ov .fg-cv)
  let boxX = cssW >= 721 ? cssW * 0.50 : cssW * 0.06;
  let boxY = cssH * 0.08;
  let boxW = cssW >= 721 ? cssW * 0.46 : cssW * 0.88;
  let boxH = cssH * 0.84;

  const [minX, minY, maxX, maxY] = planData.box;
  const bw = maxX - minX;
  const bh = maxY - minY;
  const pad = Math.min(boxW, boxH) * 0.06;
  const sc = Math.min((boxW - pad * 2) / bw, (boxH - pad * 2) / bh);
  const ox = boxX + (boxW - bw * sc) * 0.5 - minX * sc;
  const oy = boxY + (boxH - bh * sc) * 0.5 - minY * sc;

  ctx.strokeStyle = '#cfccc5';
  ctx.lineCap = 'round';
  for (const [x1, y1, x2, y2, w] of planData.segs) {
    ctx.lineWidth = Math.max(0.55, w * 1.15);
    ctx.beginPath();
    ctx.moveTo(ox + x1 * sc, oy + y1 * sc);
    ctx.lineTo(ox + x2 * sc, oy + y2 * sc);
    ctx.stroke();
  }
}

async function loadTex(gl, url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Asset fetch failed: ${url}`);
  const blob = await res.blob();
  const bmp = await createImageBitmap(blob, { imageOrientation: 'flipY' });
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
  gl.generateMipmap(gl.TEXTURE_2D);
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

  const skipBtn = document.createElement('button');
  skipBtn.type = 'button';
  skipBtn.className = 'veil-skip';
  skipBtn.textContent = 'Skip';
  gate.appendChild(skipBtn);

  const dialWrap = document.createElement('div');
  dialWrap.className = 'veil-dial-wrap';
  dialWrap.innerHTML =
    '<span class="veil-dial-label">Optical lens · scroll or pick a layer of\u00a0the\u00a01841\u00a0premiere</span>' +
    '<div class="veil-dial" role="group" aria-label="Optical focal layer">' +
    '<button type="button" data-layer="0" aria-pressed="true">Act\u00a0II · Glade</button>' +
    '<button type="button" data-layer="1" aria-pressed="false">1888 · Machinery</button>' +
    '<button type="button" data-layer="2" aria-pressed="false">Act\u00a0I · Village</button>' +
    '</div>';
  gate.appendChild(dialWrap);
  const dial = dialWrap.querySelector('.veil-dial');

  const canvas = bg.querySelector('canvas.veil-cv');
  const tier = getTier();
  let disposed = false;
  let rafId = 0;
  let gl = null;
  let textures = [];
  let prog = null;
  let quadVao = null;
  let onDoneCb = null;
  let finishing = false;

  const state = {
    hasPointer: false,
    targetX: 0.62,
    targetY: 0.50,
    x: 0.62,
    y: 0.50,
    targetLayer: 0,
    layer: 0,
    entering: false,
    expand: 0,
  };

  function setLayer(n) {
    state.targetLayer = clamp(n, 0, 2);
    dial.querySelectorAll('button').forEach((b) =>
      b.setAttribute('aria-pressed', String(Number(b.dataset.layer) === state.targetLayer)));
  }

  dial.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-layer]');
    if (btn) setLayer(Number(btn.dataset.layer));
  });

  function finishNow(fast = false) {
    if (finishing) return;
    finishing = true;
    gate.classList.add(fast ? 'veil-skip-out' : 'veil-fade');
    setTimeout(() => {
      dispose();
      if (onDoneCb) onDoneCb();
    }, fast ? 260 : 520);
  }

  function onPointerMove(e) {
    if (state.entering) return;
    if (e.pointerType === 'touch') return;
    state.hasPointer = true;
    state.targetX = clamp(e.clientX / Math.max(window.innerWidth, 1), 0, 1);
    state.targetY = clamp(1.0 - e.clientY / Math.max(window.innerHeight, 1), 0, 1);
  }

  function onKeyDown(e) {
    if (state.entering && e.key === 'Escape') {
      e.preventDefault();
      finishNow(true);
    }
  }

  function onSkipClick() {
    if (state.entering) finishNow(true);
  }

  let wheelLock = 0;
  function onWheel(e) {
    if (state.entering) return;
    const now = performance.now();
    if (now - wheelLock < 280 || Math.abs(e.deltaY) < 16) return;
    wheelLock = now;
    setLayer((state.targetLayer + (e.deltaY > 0 ? 1 : 2)) % 3);
  }

  let paused = document.hidden;
  let lastNow = performance.now();
  function onVis() {
    paused = document.hidden;
    if (!paused) lastNow = performance.now();
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('wheel', onWheel, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  skipBtn.addEventListener('click', onSkipClick);

  let resizeHandler = null;

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('wheel', onWheel);
    document.removeEventListener('visibilitychange', onVis);
    skipBtn.removeEventListener('click', onSkipClick);
    if (resizeHandler) window.removeEventListener('resize', resizeHandler);
    if (gl) {
      textures.forEach((t) => gl.deleteTexture(t));
      if (quadVao) gl.deleteVertexArray(quadVao);
      if (prog) gl.deleteProgram(prog);
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
      gl = null;
    }
  }

  // Boot WebGL2 asynchronously (never blocks gate controls)
  (async () => {
    if (tier === 'reduced') return;
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) return;

    const isLight = tier === 'light';
    let dprCap = tier === 'full' ? 1.5 : tier === 'balanced' ? 1.25 : 1.0;

    try {
      const [planData, gladeImg, gladeDep, machImg, villImg, villDep] = await Promise.all([
        fetch('js/plan-lines.json').then((r) => r.json()),
        loadTex(gl, 'assets/acts/act-wilis-glade-1845.webp'),
        loadTex(gl, isLight ? 'assets/acts/act-wilis-glade-1845-depth.webp' : 'assets/acts/act-wilis-glade-1845-depth-hq.webp'),
        loadTex(gl, 'assets/media/bs-section.webp'),
        loadTex(gl, 'assets/acts/act-village-1845.webp'),
        loadTex(gl, isLight ? 'assets/acts/act-village-1845-depth.webp' : 'assets/acts/act-village-1845-depth-hq.webp'),
      ]);
      if (disposed) return;

      prog = createProgram(gl, QUAD_VS, LENS_FS);
      quadVao = gl.createVertexArray();

      const planTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, planTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      textures = [planTex, gladeImg.tex, gladeDep.tex, machImg.tex, villImg.tex, villDep.tex];
      const planOff = document.createElement('canvas');

      const resize = () => {
        if (disposed || !gl) return;
        const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
        const cssW = Math.max(1, window.innerWidth);
        const cssH = Math.max(1, window.innerHeight);
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        renderPlanBox(planOff, planData, cssW, cssH, dpr);
        gl.bindTexture(gl.TEXTURE_2D, planTex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, planOff);
      };
      resizeHandler = resize;
      resize();
      window.addEventListener('resize', resize);

      const u = {
        res: gl.getUniformLocation(prog, 'uRes'),
        minDim: gl.getUniformLocation(prog, 'uMinDim'),
        lens: gl.getUniformLocation(prog, 'uLens'),
        radius: gl.getUniformLocation(prog, 'uRadius'),
        layer: gl.getUniformLocation(prog, 'uLayer'),
        expand: gl.getUniformLocation(prog, 'uExpand'),
        lightMode: gl.getUniformLocation(prog, 'uLightMode'),
        aspects: gl.getUniformLocation(prog, 'uAspects'),
        planTex: gl.getUniformLocation(prog, 'uPlanTex'),
        gladeTex: gl.getUniformLocation(prog, 'uGladeTex'),
        gladeDepth: gl.getUniformLocation(prog, 'uGladeDepth'),
        machTex: gl.getUniformLocation(prog, 'uMachTex'),
        villTex: gl.getUniformLocation(prog, 'uVillTex'),
        villDepth: gl.getUniformLocation(prog, 'uVillDepth'),
      };

      let t = 0;
      let first = false;
      let wdFrames = 0;
      let wdSum = 0;
      let lightModeVal = isLight ? 1.0 : 0.0;
      lastNow = performance.now();

      const frame = (now) => {
        if (disposed || !gl) return;
        rafId = requestAnimationFrame(frame);
        if (paused) return;

        const rawMs = now - lastNow;
        lastNow = now;
        const dt = clamp(rawMs / 1000, 0.001, 0.033);
        t += dt;

        // 60-frame watchdog: step down DPR first, then enable lightMode single-tap shader
        if (first && wdFrames < 60) {
          wdFrames++;
          wdSum += rawMs;
          if (wdFrames === 60 && wdSum / 60 > 24) {
            if (dprCap > 1.0) {
              dprCap = 1.0;
              resize();
              wdFrames = 0;
              wdSum = 0;
            } else {
              lightModeVal = 1.0;
            }
          }
        }

        if (!state.hasPointer) {
          state.targetX = 0.73 + Math.sin(t * 0.42) * 0.10;
          state.targetY = 0.50 + Math.cos(t * 0.56) * 0.12;
        }

        const follow = 1 - Math.exp(-10.0 * dt);
        state.x += (state.targetX - state.x) * follow;
        state.y += (state.targetY - state.y) * follow;
        state.layer += (state.targetLayer - state.layer) * (1 - Math.exp(-8.5 * dt));

        if (state.entering) {
          state.expand = Math.min(1, state.expand + dt * 0.78);
          if (state.expand >= 0.96 && !finishing) {
            finishNow(false);
          }
        }

        const w = canvas.width;
        const h = canvas.height;
        const minDim = Math.min(w, h);
        const radiusVmin = w < h ? 0.28 : 0.22;

        gl.useProgram(prog);
        gl.uniform2f(u.res, w, h);
        gl.uniform1f(u.minDim, minDim);
        gl.uniform2f(u.lens, state.x, state.y);
        gl.uniform1f(u.radius, radiusVmin);
        gl.uniform1f(u.layer, state.layer);
        gl.uniform1f(u.expand, state.expand);
        gl.uniform1f(u.lightMode, lightModeVal);
        gl.uniform3f(u.aspects, gladeImg.aspect, machImg.aspect, villImg.aspect);

        const bind = (unit, tex, loc) => {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.uniform1i(loc, unit);
        };
        bind(0, planTex, u.planTex);
        bind(1, gladeImg.tex, u.gladeTex);
        bind(2, gladeDep.tex, u.gladeDepth);
        bind(3, machImg.tex, u.machTex);
        bind(4, villImg.tex, u.villTex);
        bind(5, villDep.tex, u.villDepth);

        gl.bindVertexArray(quadVao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        if (!first) {
          first = true;
          gate.classList.add('gl-ready');
        }
      };

      rafId = requestAnimationFrame(frame);
    } catch {
      // Static fallback stays visible; gate always works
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
      // Click anywhere during handoff skips cleanly within 260 ms
      gate.addEventListener('click', () => finishNow(true), { once: true });
      // Safety ceiling so entry never stalls even if rAF is throttled
      setTimeout(() => finishNow(false), 2100);
    },
    dispose,
  };
}
