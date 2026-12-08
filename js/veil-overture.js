// Wili's Veil — Meditative Full-Bleed Moonlight Entrance.
// Dynamically imported by js/gate.js only when #gate mounts (returning visitors pay zero).
// Renders the 1845 Wilis glade slowly breathing in moonlight depth across a velvety #000 theatre void,
// then gently inhales and dissolves into the live #ov index on Sound / Silence choice.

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

// Meditative full-bleed 1845 moonlight glade: slow 3D depth parallax, soft silver-blue moonlight wash,
// gentle zoom-in breath on Enter. Zero widgets, zero circles, pure atmospheric theatre.
const GLADE_FS = `#version 300 es
precision highp float;

in vec2 vUv;
uniform vec2 uRes;
uniform float uImgAspect;
uniform float uTime;
uniform vec2 uTilt;       // -1..1 gentle eye drift
uniform float uEnter;     // 0..1 slow dolly-in + fade into #ov
uniform float uLightMode; // 1.0 on light tier

uniform sampler2D uImgTex;
uniform sampler2D uDepthTex;

out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  float viewAspect = uRes.x / max(uRes.y, 1.0);
  bool portrait = viewAspect < 0.85;

  // Frame the engraving full-bleed with zero clamped edge streaks
  vec2 uv = vUv;
  float zoom = 1.08 + 0.03 * sin(uTime * 0.24) + uEnter * 0.14;
  vec2 center = portrait ? vec2(0.50, 0.44) : vec2(0.54, 0.50);
  uv = (uv - center) / zoom + center;

  vec2 imgUv = uv;
  if (viewAspect > uImgAspect) {
    float s = uImgAspect / viewAspect;
    imgUv.y = (uv.y - 0.5) * s + 0.5;
  } else {
    float s = viewAspect / uImgAspect;
    imgUv.x = (uv.x - 0.5) * s + 0.5;
  }

  float d = texture(uDepthTex, clamp(imgUv, 0.002, 0.998)).r;

  // Slow meditative 3D depth parallax
  vec2 para = uTilt * (d - 0.42) * vec2(0.032, 0.022);
  vec2 pUv = imgUv + para;
  float inBounds = smoothstep(0.0, 0.04, pUv.x) * smoothstep(1.0, 0.96, pUv.x) *
                   smoothstep(0.0, 0.04, pUv.y) * smoothstep(1.0, 0.96, pUv.y);
  pUv = clamp(pUv, 0.002, 0.998);

  vec3 raw = texture(uImgTex, pUv).rgb;
  float lum = dot(raw, vec3(0.299, 0.587, 0.114));
  float ink = clamp((1.0 - lum - 0.06) / 0.84, 0.0, 1.0);
  ink = pow(ink, 0.92);

  // Subtle depth-normal moonlight grazing
  float lit = 0.85;
  if (uLightMode < 0.5) {
    vec2 tx = vec2(1.0 / 640.0, 1.0 / 400.0);
    float dL = texture(uDepthTex, pUv - vec2(tx.x, 0.0)).r;
    float dR = texture(uDepthTex, pUv + vec2(tx.x, 0.0)).r;
    float dD = texture(uDepthTex, pUv - vec2(0.0, tx.y)).r;
    float dU = texture(uDepthTex, pUv + vec2(0.0, tx.y)).r;
    vec3 n = normalize(vec3((dL - dR) * 3.6, (dD - dU) * 3.6, 1.0));
    vec3 lDir = normalize(vec3(0.25 + uTilt.x * 0.4, 0.35 + uTilt.y * 0.3, 0.90));
    lit = 0.62 + 0.46 * clamp(dot(n, lDir), 0.0, 1.0);
  }

  // Slow breathing moonlight wave crossing the forest canopy (period ~11 s)
  float breath = 0.88 + 0.12 * sin(uTime * 0.56 + vUv.x * 1.4 - vUv.y * 0.9);

  // Palette: deep velvety #000, --tint-act2 (#8fa5c2) moon mist, --paper (#cfccc5) silver highlights
  vec3 moonBlue = vec3(0.561, 0.647, 0.761);
  vec3 paper = vec3(0.82, 0.81, 0.78);
  vec3 col = mix(moonBlue * 0.78, paper, smoothstep(0.18, 0.88, ink * 0.70 + d * 0.34));

  // Generous theatrical vignette into pure #000: bright in the upper-right glade, dark velvet behind left title & bottom prompt
  vec2 glowPos = portrait ? vec2(0.52, 0.58) : vec2(0.64, 0.54);
  vec2 dv = (vUv - glowPos) * vec2(portrait ? 1.35 : 1.05, portrait ? 1.15 : 1.28);
  float stagePool = exp(-dot(dv, dv) * 1.95);

  // Soft darkening along bottom-left so Sound / Silence & sentence read effortlessly without any box
  float textClear = mix(1.0, 0.42, smoothstep(0.56, 0.06, vUv.y) * smoothstep(0.62, 0.16, vUv.x));

  vec3 outCol = col * ink * lit * breath * stagePool * textClear * inBounds * (1.0 - smoothstep(0.15, 1.0, uEnter));

  // Whisper-fine silver print grain
  float g = (hash(floor(gl_FragCoord.xy)) - 0.5) * 0.018;
  outCol = max(outCol + g * stagePool * (1.0 - uEnter), vec3(0.0));

  fragColor = vec4(outCol, 1.0);
}
`;

async function loadTex(gl, url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fetch failed: ${url}`);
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
    tx: 0,
    ty: 0,
    x: 0,
    y: 0,
    entering: false,
    enter: 0,
  };

  function finishNow(fast = false) {
    if (finishing) return;
    finishing = true;
    gate.classList.add(fast ? 'veil-skip-out' : 'veil-fade');
    setTimeout(() => {
      dispose();
      if (onDoneCb) onDoneCb();
    }, fast ? 260 : 950);
  }

  function onPointerMove(e) {
    if (state.entering || e.pointerType === 'touch') return;
    state.hasPointer = true;
    state.tx = clamp((e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1, -1, 1);
    state.ty = clamp(-((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1), -1, 1);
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
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('visibilitychange', onVis);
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

  (async () => {
    if (tier === 'reduced') return;
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return;

    const isLight = tier === 'light';
    let dprCap = tier === 'full' ? 1.5 : 1.0;

    try {
      const [img, dep] = await Promise.all([
        loadTex(gl, 'assets/acts/act-wilis-glade-1845.webp'),
        loadTex(gl, isLight ? 'assets/acts/act-wilis-glade-1845-depth.webp' : 'assets/acts/act-wilis-glade-1845-depth-hq.webp'),
      ]);
      if (disposed) return;

      prog = createProgram(gl, QUAD_VS, GLADE_FS);
      quadVao = gl.createVertexArray();
      textures = [img.tex, dep.tex];

      const resize = () => {
        if (disposed || !gl) return;
        const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
        canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
        canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
        gl.viewport(0, 0, canvas.width, canvas.height);
      };
      resizeHandler = resize;
      resize();
      window.addEventListener('resize', resize);

      const uRes = gl.getUniformLocation(prog, 'uRes');
      const uAspect = gl.getUniformLocation(prog, 'uImgAspect');
      const uTime = gl.getUniformLocation(prog, 'uTime');
      const uTilt = gl.getUniformLocation(prog, 'uTilt');
      const uEnter = gl.getUniformLocation(prog, 'uEnter');
      const uLight = gl.getUniformLocation(prog, 'uLightMode');
      const uImg = gl.getUniformLocation(prog, 'uImgTex');
      const uDep = gl.getUniformLocation(prog, 'uDepthTex');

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
          state.tx = Math.sin(t * 0.28) * 0.45;
          state.ty = Math.cos(t * 0.21) * 0.30;
        }

        const follow = 1 - Math.exp(-3.8 * dt);
        state.x += (state.tx - state.x) * follow;
        state.y += (state.ty - state.y) * follow;

        if (state.entering) {
          state.enter = Math.min(1, state.enter + dt * 0.72);
          if (state.enter >= 0.78 && !finishing) {
            finishNow(false);
          }
        }

        gl.useProgram(prog);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uAspect, img.aspect);
        gl.uniform1f(uTime, t);
        gl.uniform2f(uTilt, state.x, state.y);
        gl.uniform1f(uEnter, state.enter);
        gl.uniform1f(uLight, isLight ? 1.0 : 0.0);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, img.tex);
        gl.uniform1i(uImg, 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, dep.tex);
        gl.uniform1i(uDep, 1);

        gl.bindVertexArray(quadVao);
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
      setTimeout(() => finishNow(false), 1800);
    },
    dispose,
  };
}
