// Wili's Veil — async hardware capability probe (<= 120 ms)
// Ported from aether-currents/js/syscheck.js and refactored to a 6-frame rAF
// micro-probe with a hard 120 ms timeout, GPU/cores/memory/reduced-motion
// heuristics, and sessionStorage caching. Loaded as a classic script in <head>
// so window.WV_SYS is available synchronously to gate.js and nav-g.js.
(function () {
  const STORAGE_KEY = 'wv_tier';
  const LEGACY_GFX_KEY = 'wv-graphics';
  const VALID_TIERS = new Set(['full', 'balanced', 'light']);

  const PROBE_SIZE = 256;
  const PROBE_QUADS = 80;
  const PROBE_FRAMES = 6;
  const HARD_TIMEOUT_MS = 115;
  const FAST_FRAME_MS = 3.5;
  const SLOW_FRAME_MS = 9.0;

  const VERT_SRC = `#version 300 es
layout(location = 0) in vec2 a_pos;
uniform float u_time;
uniform float u_index;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  float angle = u_index * 2.399963 + u_time;
  float radius = 0.05 + mod(u_index * 0.017, 0.4);
  vec2 offset = vec2(cos(angle), sin(angle)) * radius;
  vec2 p = a_pos * 0.05 + offset;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

  const FRAG_SRC = `#version 300 es
precision mediump float;
in vec2 v_uv;
out vec4 outColor;
void main() {
  vec3 accum = vec3(0.0);
  float total = 0.0;
  for (int x = -2; x <= 2; x++) {
    for (int y = -2; y <= 2; y++) {
      vec2 offset = vec2(float(x), float(y)) * 0.02;
      vec2 uv = v_uv + offset;
      float d = length(uv - 0.5);
      float w = 1.0 - smoothstep(0.0, 0.7, d);
      accum += vec3(uv.x, uv.y, 1.0 - d) * w;
      total += w;
    }
  }
  outColor = vec4(accum / max(total, 0.0001), 1.0);
}`;

  const readStore = (s, k) => { try { return window[s].getItem(k); } catch (e) { return null; } };
  const writeStore = (s, k, v) => { try { window[s].setItem(k, v); } catch (e) { /* storage unavailable */ } };
  const isReducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  let currentTier = 'balanced';
  let manualOverride = false;
  let pendingDetect = null;

  function applyTier(tier, { persist = false, emit = false } = {}) {
    if (!VALID_TIERS.has(tier)) return currentTier;
    currentTier = tier;
    if (persist) {
      writeStore('sessionStorage', STORAGE_KEY, tier);
      writeStore('localStorage', LEGACY_GFX_KEY, tier === 'light' ? 'light' : 'full');
    }
    const root = document.documentElement;
    if (root) {
      root.dataset.tier = tier;
      root.classList.toggle('gfx-light', tier === 'light');
    }
    if (emit) {
      window.dispatchEvent(new CustomEvent('wv:tier-change', { detail: { tier } }));
    }
    return tier;
  }

  function initialTier() {
    const cached = readStore('sessionStorage', STORAGE_KEY);
    if (VALID_TIERS.has(cached)) return cached;
    if (isReducedMotion()) return 'light';
    if (readStore('localStorage', LEGACY_GFX_KEY) === 'light') return 'light';
    const cores = navigator.hardwareConcurrency || 4;
    const mem = typeof navigator.deviceMemory === 'number' ? navigator.deviceMemory : null;
    if (cores < 4 || (mem !== null && mem < 4)) return 'light';
    return 'balanced';
  }

  function compileShader(gl, type, src) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function buildProgram(gl) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    return program;
  }

  function getGpuString(gl) {
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || 'unknown';
      return gl.getParameter(gl.RENDERER) || 'unknown';
    } catch (e) {
      return 'unknown';
    }
  }

  function disposeGL(gl, resources) {
    try {
      if (resources.vbo) gl.deleteBuffer(resources.vbo);
      if (resources.vao) gl.deleteVertexArray(resources.vao);
      if (resources.program) gl.deleteProgram(resources.program);
      const loseCtx = gl.getExtension('WEBGL_lose_context');
      if (loseCtx) loseCtx.loseContext();
    } catch (e) { /* already lost */ }
  }

  function microProbe(gl, startTime) {
    const program = buildProgram(gl);
    if (!program) {
      disposeGL(gl, {});
      return Promise.resolve({ avgMs: 999, frames: 0, timedOut: false });
    }

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.useProgram(program);
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uIndex = gl.getUniformLocation(program, 'u_index');
    gl.viewport(0, 0, PROBE_SIZE, PROBE_SIZE);

    const resources = { vbo, vao, program };
    const frameTimes = [];

    return new Promise((resolve) => {
      let done = false;
      let rafId = 0;
      let timerId = 0;

      function finish(timedOut) {
        if (done) return;
        done = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (timerId) clearTimeout(timerId);
        disposeGL(gl, resources);
        const frames = frameTimes.length;
        const avgMs = frames ? frameTimes.reduce((a, b) => a + b, 0) / frames : null;
        resolve({ avgMs, frames, timedOut });
      }

      const remaining = Math.max(8, HARD_TIMEOUT_MS - (performance.now() - startTime));
      timerId = setTimeout(() => finish(true), remaining);

      function step() {
        if (done) return;
        if (performance.now() - startTime >= HARD_TIMEOUT_MS) { finish(true); return; }
        const f = frameTimes.length;
        const t0 = performance.now();
        gl.clear(gl.COLOR_BUFFER_BIT);
        for (let i = 0; i < PROBE_QUADS; i++) {
          gl.uniform1f(uTime, f * 0.05);
          gl.uniform1f(uIndex, i);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        gl.finish();
        const t1 = performance.now();
        frameTimes.push(t1 - t0);

        if (frameTimes.length >= PROBE_FRAMES || performance.now() - startTime >= HARD_TIMEOUT_MS) {
          finish(frameTimes.length < PROBE_FRAMES);
          return;
        }
        rafId = requestAnimationFrame(step);
      }

      rafId = requestAnimationFrame(step);
    });
  }

  async function runProbe() {
    const startTime = performance.now();
    const reducedMotion = isReducedMotion();
    if (reducedMotion) {
      return { tier: 'light', reducedMotion: true, reason: 'reduced-motion' };
    }

    const cores = navigator.hardwareConcurrency || 4;
    const memoryGB = typeof navigator.deviceMemory === 'number' ? navigator.deviceMemory : null;
    if (cores < 4) {
      return { tier: 'light', reducedMotion: false, reason: 'low-cores' };
    }
    if (memoryGB !== null && memoryGB < 4) {
      return { tier: 'light', reducedMotion: false, reason: 'low-memory' };
    }

    let gl = null;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = PROBE_SIZE;
      canvas.height = PROBE_SIZE;
      gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
    } catch (e) {
      gl = null;
    }

    if (!gl) {
      return { tier: 'light', reducedMotion: false, reason: 'no-webgl2' };
    }

    const gpu = getGpuString(gl);
    const softwareGpu = /swiftshader|llvmpipe|software|microsoft basic/i.test(gpu);
    if (softwareGpu) {
      disposeGL(gl, {});
      return { tier: 'light', reducedMotion: false, reason: 'software-gpu' };
    }

    const intelWeak = /intel(?!.*(iris xe|arc))/i.test(gpu);
    const strongGpuHint = /apple|nvidia|radeon|amd|rtx|gtx/i.test(gpu);
    const probe = await microProbe(gl, startTime);

    let tier = 'balanced';
    let reason = 'mid-tier';

    if (probe.avgMs === null) {
      if (cores >= 8 && !intelWeak) { tier = 'full'; reason = 'timeout-heuristic'; }
      else { tier = 'balanced'; reason = 'timeout-heuristic'; }
    } else if (probe.avgMs > SLOW_FRAME_MS) {
      tier = 'light';
      reason = 'slow-gpu';
    } else if (probe.avgMs <= FAST_FRAME_MS && !intelWeak && (cores >= 8 || strongGpuHint)) {
      tier = 'full';
      reason = 'fast-gpu';
    }

    return { tier, reducedMotion: false, reason };
  }

  // Two consecutive slow windows while a drawing is actually moving. No extra animation
  // loop, no timings leave this tab, and an explicit choice always takes precedence.
  let last = 0, frames = 0, slow = 0, badWindows = 0;
  function sampleFrame(now) {
    if (manualOverride || currentTier === 'light' || pendingDetect) return;
    const dt = now - last;
    last = now;
    if (dt < 4 || dt > 200 || document.hidden) { frames = slow = badWindows = 0; return; }
    if (dt > 38) slow++;
    if (++frames < 36) return;
    badWindows = slow >= 24 ? badWindows + 1 : 0;
    frames = slow = 0;
    if (badWindows < 2) return;
    badWindows = 0;
    // Keep an automatic downgrade local to this tab. The next visit can probe afresh.
    writeStore('sessionStorage', STORAGE_KEY, 'light');
    applyTier('light', { emit: true });
  }
  const WV_SYS = {
    sampleFrame,
    detect() {
      const reducedMotion = isReducedMotion();
      if (manualOverride) {
        return Promise.resolve({ tier: currentTier, reducedMotion, reason: 'manual' });
      }
      const cached = readStore('sessionStorage', STORAGE_KEY);
      if (VALID_TIERS.has(cached)) {
        applyTier(cached, { persist: false, emit: false });
        return Promise.resolve({ tier: cached, reducedMotion, reason: 'cached' });
      }
      if (pendingDetect) return pendingDetect;

      pendingDetect = runProbe().then((res) => {
        pendingDetect = null;
        if (manualOverride) {
          return { tier: currentTier, reducedMotion: res.reducedMotion, reason: 'manual' };
        }
        const prev = currentTier;
        applyTier(res.tier, { persist: true, emit: res.tier !== prev });
        return res;
      });
      return pendingDetect;
    },
    getTier() {
      return currentTier;
    },
    setTier(tier) {
      if (!VALID_TIERS.has(tier)) return currentTier;
      manualOverride = true;
      return applyTier(tier, { persist: true, emit: true });
    },
  };

  applyTier(initialTier(), { persist: false, emit: false });
  window.WV_SYS = WV_SYS;
})();

// Je suis le spectre d'une rose que tu portais hier au bal.
