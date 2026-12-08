// Wili's Veil — Museum Frontispiece Entry Plate.
// Dynamically imported by js/gate.js only when #gate mounts (returning visitors pay zero).
// Renders the 1845 Wilis glade engraving in crisp negative silver relief with subtle depth-map parallax,
// accompanied by its verified archive citation and index overview.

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

// Restrained museum negative-lithograph shader with subtle depth-map parallax and gentle directional grazing light
const PLATE_FS = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uImgTex;
uniform sampler2D uDepthTex;
uniform vec2 uTilt;       // -1..1 subtle eye parallax
uniform float uLightMode; // 1.0 on light tier

out vec4 fragColor;

void main() {
  float d = texture(uDepthTex, vUv).r;
  // Subtle museum-glass parallax: foreground trees & Wilis glide gently across the moonlit arch
  vec2 pUv = clamp(vUv + uTilt * (d - 0.44) * vec2(0.026, 0.018), 0.002, 0.998);

  vec3 raw = texture(uImgTex, pUv).rgb;
  float lum = dot(raw, vec3(0.299, 0.587, 0.114));
  float ink = clamp((1.0 - lum - 0.05) / 0.85, 0.0, 1.0);
  ink = pow(ink, 0.88);

  float lit = 1.0;
  if (uLightMode < 0.5) {
    vec2 tx = vec2(1.0 / 640.0, 1.0 / 400.0);
    float dL = texture(uDepthTex, pUv - vec2(tx.x, 0.0)).r;
    float dR = texture(uDepthTex, pUv + vec2(tx.x, 0.0)).r;
    float dD = texture(uDepthTex, pUv - vec2(0.0, tx.y)).r;
    float dU = texture(uDepthTex, pUv + vec2(0.0, tx.y)).r;
    vec3 n = normalize(vec3((dL - dR) * 3.8, (dD - dU) * 3.8, 1.0));
    vec3 lDir = normalize(vec3(uTilt.x * 0.55, uTilt.y * 0.45 + 0.25, 0.92));
    lit = 0.72 + 0.36 * clamp(dot(n, lDir), 0.0, 1.0);
  }

  // Night-ground archival negative: --paper (#cfccc5) with a quiet whisper of Act II moon blue (--tint-act2)
  vec3 moonTint = vec3(0.561, 0.647, 0.761);
  vec3 paper = vec3(0.84, 0.83, 0.80);
  vec3 col = mix(moonTint * 0.92, paper, smoothstep(0.12, 0.82, ink * 0.72 + d * 0.36));

  // Soft edge framing so the engraving settles quietly inside its 1 px border
  vec2 e = abs(vUv - 0.5) * 2.0;
  float vig = smoothstep(1.06, 0.80, e.x) * smoothstep(1.06, 0.80, e.y);

  fragColor = vec4(col * ink * lit * mix(0.68, 1.0, vig), 1.0);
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
  bmp.close();
  return tex;
}

export function mountVeil({ gate }) {
  gate.classList.add('gate-veil');

  // Build the scholarly archival frontispiece plate in the right column
  const plate = document.createElement('aside');
  plate.className = 'veil-plate';
  plate.setAttribute('aria-label', 'Archival frontispiece');
  plate.innerHTML = `
    <div class="veil-plate-head">
      <span>Frontispiece · Paris Opéra, 1841</span>
      <span>Public&nbsp;domain</span>
    </div>
    <div class="veil-plate-frame">
      <img class="veil-plate-fallback" src="assets/acts/act-wilis-glade-1845.webp" alt="The Wilis under the trees, engraving from Les Beautés de l’Opéra, 1845." decoding="async">
      <canvas class="veil-plate-cv" aria-hidden="true"></canvas>
    </div>
    <p class="veil-plate-cap"><strong>The&nbsp;Wilis under the&nbsp;trees.</strong> Vignette in&nbsp;<i>Les Beautés de&nbsp;l’Opéra</i>, 1845. University of&nbsp;Toronto copy, Internet Archive.</p>
    <ul class="veil-plate-index">
      <li><b>Salle Le&nbsp;Peletier</b><span>1841 theatre plan &amp;&nbsp;6&nbsp;rooms</span></li>
      <li><b>Primary sources</b><span>Libretto, press &amp;&nbsp;1841&nbsp;score</span></li>
      <li><b>Versions &amp;&nbsp;stage</b><span>From 1841 to&nbsp;modern stagings</span></li>
    </ul>
  `;
  gate.appendChild(plate);

  const canvas = plate.querySelector('canvas.veil-plate-cv');
  const tier = getTier();
  let disposed = false;
  let rafId = 0;
  let gl = null;
  let textures = [];
  let prog = null;
  let quadVao = null;
  let finishing = false;

  const state = {
    hasPointer: false,
    tx: 0,
    ty: 0,
    x: 0,
    y: 0,
  };

  function onPointerMove(e) {
    if (e.pointerType === 'touch') return;
    state.hasPointer = true;
    state.tx = clamp((e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1, -1, 1);
    state.ty = clamp(-((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1), -1, 1);
  }

  let paused = document.hidden;
  let lastNow = performance.now();
  function onVis() {
    paused = document.hidden;
    if (!paused) lastNow = performance.now();
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('visibilitychange', onVis);

  let resizeObs = null;

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('visibilitychange', onVis);
    if (resizeObs) resizeObs.disconnect();
    if (gl) {
      textures.forEach((t) => gl.deleteTexture(t));
      if (quadVao) gl.deleteVertexArray(quadVao);
      if (prog) gl.deleteProgram(prog);
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
      gl = null;
    }
  }

  // Boot quiet depth-parallax plate asynchronously (static <img> fallback is already visible on first paint)
  (async () => {
    if (tier === 'reduced') return;
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return;

    const isLight = tier === 'light';
    const dprCap = tier === 'full' ? 1.5 : 1.0;

    try {
      const [imgTex, depTex] = await Promise.all([
        loadTex(gl, 'assets/acts/act-wilis-glade-1845.webp'),
        loadTex(gl, isLight ? 'assets/acts/act-wilis-glade-1845-depth.webp' : 'assets/acts/act-wilis-glade-1845-depth-hq.webp'),
      ]);
      if (disposed) return;

      prog = createProgram(gl, QUAD_VS, PLATE_FS);
      quadVao = gl.createVertexArray();
      textures = [imgTex, depTex];

      const syncSize = () => {
        if (disposed || !gl) return;
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
        gl.viewport(0, 0, canvas.width, canvas.height);
      };
      syncSize();
      resizeObs = new ResizeObserver(syncSize);
      resizeObs.observe(canvas);

      const uImg = gl.getUniformLocation(prog, 'uImgTex');
      const uDep = gl.getUniformLocation(prog, 'uDepthTex');
      const uTilt = gl.getUniformLocation(prog, 'uTilt');
      const uLight = gl.getUniformLocation(prog, 'uLightMode');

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
          state.tx = Math.sin(t * 0.34) * 0.42;
          state.ty = Math.cos(t * 0.26) * 0.28;
        }

        const follow = 1 - Math.exp(-5.5 * dt);
        state.x += (state.tx - state.x) * follow;
        state.y += (state.ty - state.y) * follow;

        gl.useProgram(prog);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, imgTex);
        gl.uniform1i(uImg, 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, depTex);
        gl.uniform1i(uDep, 1);
        gl.uniform2f(uTilt, state.x, state.y);
        gl.uniform1f(uLight, isLight ? 1.0 : 0.0);

        gl.bindVertexArray(quadVao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        if (!first) {
          first = true;
          plate.classList.add('gl-ready');
        }
      };

      rafId = requestAnimationFrame(frame);
    } catch {
      // Static archival <img> fallback stays visible
    }
  })();

  return {
    enter({ sound, onDone }) {
      if (finishing) return;
      finishing = true;
      if (sound === 'on') {
        loadSound()
          .then((S) => {
            if (S && typeof S.playMotif === 'function') {
              S.playMotif('wilis', { short: true });
            }
          })
          .catch(() => {});
      }

      if (tier === 'reduced') {
        gate.classList.add('veil-skip-out');
        setTimeout(() => { dispose(); if (onDone) onDone(); }, 60);
        return;
      }

      gate.classList.add('entering');
      setTimeout(() => gate.classList.add('veil-fade'), 140);
      setTimeout(() => {
        dispose();
        if (onDone) onDone();
      }, 760);
    },
    dispose,
  };
}
