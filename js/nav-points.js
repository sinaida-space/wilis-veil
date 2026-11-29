// Pictures made of points for the navigation prototypes. One WebGL2 pass draws a cloud of points that samples a
// picture and its depth map in the vertex shader, so changing the picture costs two texture uploads and no rebuild.
//  mode 'depth': points of light on black, set at the depth of the depth map, the view leaning with the pointer.
//                A new picture re-forms through dust: every point flies from its place in the old print to a place
//                in the new one, each at its own moment.
//  mode 'flat':  a Swiss halftone screen in ink on paper; a new picture sweeps in from the left.
// Without WebGL2 createPoints returns null and the caller shows the picture as an <img>.

const VS = `#version 300 es
in vec3 aP;                       // grid u, grid v, a random number per point
uniform sampler2D uTa, uDa, uTb, uDb;
uniform vec2 uFa, uFb;            // half width and half height of each picture in world units
uniform vec4 uCa, uCb;            // the crop of each picture in its texture: u0, v0, u1, v1
uniform vec3 uColA, uColB;        // the colour of each picture's points
uniform vec2 uKa, uKb;            // ink range: brightness where ink starts and where it is full
uniform float uHasDa, uHasDb, uSeedA, uSeedB, uMix, uTime, uDepth, uSize, uDpr, uFlat, uSwirl, uDissolve;
uniform float uGenie, uAOn, uBOn;  // genie mode, and whether each picture has anything in it
uniform vec3 uSrcA, uSrcB;
uniform vec3 uAtA, uAtB;          // where each picture stands: centre x, y in world units, and its scale
uniform float uBreath;             // the figure's breath: its scale, a soft swell of a few per cent
uniform float uM0A, uS0A;         // how far the outgoing figure had risen when the change came (1 = whole), and its split
uniform mat4 uM;
uniform vec4 uWisp;               // the cursor on screen (x, y in clip space), its strength, and the width over the height
out float vInk;
out float vGlow;                  // points in flight shine brighter, so the stream of the genie reads against the trail
out vec3 vCol;
vec2 hash2(float x) { return fract(sin(vec2(x * 127.1, x * 311.7)) * 43758.5453); }
// Ink: how dark the print is here. Engravings are dark lines on light paper, so dark becomes light on the night.
float ink(sampler2D t, vec2 uv, vec4 c, vec2 k) {
  uv = mix(c.xy, c.zw, uv); float l = dot(texture(t, uv).rgb, vec3(0.299, 0.587, 0.114)); return smoothstep(k.x, k.y, l); }
// Depth: the picture's own depth map, or, when it has none, its blurred brightness (a soft relief).
float depth(sampler2D d, sampler2D t, vec2 uv, float has, vec4 c) {
  uv = mix(c.xy, c.zw, uv);
  return has > 0.5 ? texture(d, uv).r : 1.0 - dot(textureLod(t, uv, 5.0).rgb, vec3(0.333));
}
void main() {
  // Each picture scatters the points over itself with its own seed, so a change makes them travel.
  vec2 ua = uFlat > 0.5 ? aP.xy : fract(aP.xy + hash2(aP.z + uSeedA));
  vec2 ub = uFlat > 0.5 ? aP.xy : fract(aP.xy + hash2(aP.z + uSeedB));
  float ia = ink(uTa, ua, uCa, uKa), ib = ink(uTb, ub, uCb, uKb);
  vec3 pa = vec3((ua.x - 0.5) * 2.0 * uFa.x, (0.5 - ua.y) * 2.0 * uFa.y, (depth(uDa, uTa, ua, uHasDa, uCa) - 0.5) * uDepth);
  vec3 pb = vec3((ub.x - 0.5) * 2.0 * uFb.x, (0.5 - ub.y) * 2.0 * uFb.y, (depth(uDb, uTb, ub, uHasDb, uCb) - 0.5) * uDepth);
  pa = vec3(pa.xy * uAtA.z * uBreath + uAtA.xy, pa.z * uAtA.z * uBreath); pb = vec3(pb.xy * uAtB.z * uBreath + uAtB.xy, pb.z * uAtB.z * uBreath);
  // Flat: a sweep from left to right. Depth: every point at its own moment.
  float t = uFlat > 0.5 ? clamp(uMix * 1.6 - aP.x * 0.6, 0.0, 1.0) : clamp(uMix * 1.8 - aP.z * 0.8, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  float air = sin(3.14159 * t) * (1.0 - uFlat);
  vec3 dust = vec3(sin(aP.z * 91.0 + uTime * 0.7), cos(aP.z * 53.0 + uTime * 0.6), sin(aP.z * 17.0 + uTime * 0.5));
  vec3 p = mix(pa, pb, t) + dust * air * 0.45;
  // A vortex on the way: points nearer the centre turn further, and the cloud opens a little as it turns.
  float ang = uSwirl * air * (0.7 + 0.6 * fract(aP.z * 7.13)) * (1.0 + 0.5 / (0.3 + length(p.xy)));
  p.xy = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * p.xy * (1.0 + air * 0.12 * uSwirl);
  p.z += sin(uTime * 0.5 + aP.x * 6.0 + aP.y * 4.0) * 0.012 * (1.0 - uFlat);   // breathing
  float k = mix(ia, ib, t);
  // Dissolve: no point travels across the picture. The old picture's points fade where they are, rising a little like
  // dust in a beam of light; the new picture's points settle into place as they appear.
  if (uDissolve > 0.5) {
    float w = clamp(uMix * 1.5 - aP.z * 0.5, 0.0, 1.0); w = w * w * (3.0 - 2.0 * w);
    vec3 lift = vec3(0.0, 0.05, 0.03);
    p = w < 0.5 ? pa + lift * (w * 2.0) : pb + lift * (2.0 - w * 2.0);
    k = w < 0.5 ? ia * (1.0 - w * 2.0) : ib * (w * 2.0 - 1.0);
    p.z += sin(uTime * 0.5 + aP.x * 6.0 + aP.y * 4.0) * 0.012;
  }
  // The genie: a figure sinks back into its lamp (a room on the plan) and the next rises out of its own, each point at
  // its own moment along a soft curve, turning slowly round the column of smoke and settling into place.
  float side = t, glow = 1.0;
  if (uGenie > 0.5) {
    float split = uAOn < 0.5 ? 0.0 : (uBOn < 0.5 ? 1.0 : 0.45);
    // every point leaves at its own moment, spread evenly over the first half of the change, so the stream is steady
    float w = clamp(uMix * 2.0 - aP.z, 0.0, 1.0), turn = aP.z * 40.0 + uTime * 0.5;
    if (w < split) {
      // it sinks from wherever it was: a figure caught half risen goes back from there, so nothing ever jumps
      float e0 = clamp((uM0A * 2.0 - aP.z - uS0A) / max(1.0 - uS0A, 1e-3), 0.0, 1.0); e0 = e0 * e0 * (3.0 - 2.0 * e0);
      vec3 c0 = mix(uSrcA, pa, 0.5) + vec3(0.0, 0.08, 0.0);
      vec3 pa0 = mix(mix(uSrcA, c0, e0), mix(c0, pa, e0), e0);
      float e = min(w / 0.45, 1.0); e = e * e * (3.0 - 2.0 * e);   // the same pace whatever follows, so a change of plan mid-way stays smooth
      vec3 c = vec3(mix(pa0.x, uSrcA.x, 0.85), mix(pa0.y, uSrcA.y, 0.25), 0.0);
      p = mix(mix(pa0, c, e), mix(c, uSrcA, e), e);
      float r = 0.16 * sin(3.14159 * e); p.x += cos(turn + e * 4.0) * r; p.z += sin(turn + e * 4.0) * r;
      p += dust * sin(3.14159 * e) * 0.05;   // a mist on the way, never a line
      k = ia * smoothstep(0.02, 0.2, e0) * (1.0 - smoothstep(0.7, 1.0, e)); side = 0.0; glow = 1.0 + 5.0 * sin(3.14159 * e);
    } else {
      float e = (w - split) / max(1.0 - split, 1e-3); e = e * e * (3.0 - 2.0 * e);   // eases out of the lamp and settles slowly into place
      vec3 c = mix(uSrcB, pb, 0.5) + vec3(0.0, 0.08, 0.0);
      p = mix(mix(uSrcB, c, e), mix(c, pb, e), e);
      float r = 0.18 * sin(3.14159 * e); p.x += cos(turn - e * 4.0) * r; p.z += sin(turn - e * 4.0) * r;
      p += dust * sin(3.14159 * e) * 0.06;
      k = ib * smoothstep(0.02, 0.25, e); side = 1.0; glow = 1.0 + 5.0 * sin(3.14159 * e);
    }
    p.z += sin(uTime * 0.5 + aP.x * 6.0 + aP.y * 4.0) * 0.012;
  }
  // Dust in the air between pictures: a round cloud that thins toward its edge, never the square of the grid.
  k = max(k, air * 0.2 * (1.0 - max(uDissolve, uGenie)) * step(0.9, aP.z) * (1.0 - smoothstep(0.15, 0.8, length(p.xy) / max(max(uFa.y, uFb.y), 0.01))));
  vInk = k; vGlow = glow;
  vCol = mix(uColA, uColB, side);
  gl_Position = uM * vec4(p, 1.0);
  // The points part round the cursor, like mist round a hand, and shine a little where they are pushed.
  if (uWisp.z > 0.0) {
    vec2 n = gl_Position.xy / gl_Position.w, dv = (n - uWisp.xy) * vec2(uWisp.w, 1.0);
    float d2 = dot(dv, dv), push = uWisp.z * 0.07 * exp(-d2 / 0.01);
    n += dv / (sqrt(d2) + 1e-4) * push / vec2(uWisp.w, 1.0);
    gl_Position.xy = n * gl_Position.w; vGlow += push * 30.0;
  }
  float s = uFlat > 0.5 ? uSize * sqrt(k) : uSize * (0.45 + k) * 2.6 / gl_Position.w;
  gl_PointSize = k < 0.04 ? 0.0 : s * uDpr;
}`;
const FS = `#version 300 es
precision highp float;   // the same precision as the vertex shader, which shares uFlat
in float vInk;
in float vGlow;
in vec3 vCol;
uniform vec3 uColor;
uniform float uFlat, uGain;
out vec4 o;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = uFlat > 0.5 ? smoothstep(0.5, 0.42, d) : smoothstep(0.5, 0.1, d) * vInk * vGlow * uGain;
  o = vec4((uFlat > 0.5 ? uColor : vCol) * a, a);
}`;

const FULL = [0, 0, 1, 1], INK = [0.8, 0.28], LAMP = [0, -0.8, 0];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createPoints(canvas, opts = {}) {
  const mode = opts.mode || 'depth', flat = mode === 'flat';
  // trail: the long exposure of the poster. While points travel, the last frames are dimmed instead of cleared, so
  // every point leaves a short streak of light. It needs the drawing buffer kept between frames.
  const trail = !flat && opts.trail ? opts.trail : 0;
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!trail });
  if (!gl) return null;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const light = !!opts.light || coarse;
  const dprMax = light ? 1 : 1.5;
  const color = opts.color || (flat ? [0.043, 0.043, 0.043] : [0.95, 0.94, 0.9]);

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog);
  const U = {};
  ['uTa', 'uDa', 'uTb', 'uDb', 'uFa', 'uFb', 'uHasDa', 'uHasDb', 'uSeedA', 'uSeedB', 'uMix', 'uTime', 'uDepth', 'uSize', 'uDpr', 'uFlat', 'uM', 'uColor', 'uGain', 'uCa', 'uCb', 'uColA', 'uColB', 'uKa', 'uKb', 'uSwirl', 'uDissolve', 'uGenie', 'uAOn', 'uBOn', 'uSrcA', 'uSrcB', 'uAtA', 'uAtB', 'uM0A', 'uS0A', 'uBreath', 'uWisp']
    .forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
  gl.uniform1i(U.uTa, 0); gl.uniform1i(U.uDa, 1); gl.uniform1i(U.uTb, 2); gl.uniform1i(U.uDb, 3);
  gl.uniform1f(U.uFlat, flat ? 1 : 0); gl.uniform3fv(U.uColor, color);
  gl.uniform1f(U.uDepth, opts.depth ?? 0.9); gl.uniform1f(U.uGain, opts.gain ?? 0.75);

  const vao = gl.createVertexArray(), buf = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  const loc = gl.getAttribLocation(prog, 'aP');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
  let count = 0;
  function build(cols, rows) {
    const a = new Float32Array(cols * rows * 3);
    let i = 0;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      a[i++] = (x + 0.5) / cols; a[i++] = (y + 0.5) / rows; a[i++] = Math.random();
    }
    gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); count = cols * rows;
  }
  if (!flat) { const n = light ? (opts.pointsLight || 150) : (opts.points || 270); build(n, n); }

  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
  // The dimming pass for trails: one quad over the canvas that keeps (1 - fade) of what is there.
  let fadeProg = null, fadeVao = null, uFade = null, uSub = null;
  if (trail) {
    const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
    fadeProg = gl.createProgram();
    gl.attachShader(fadeProg, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 aQ; void main() { gl_Position = vec4(aQ, 0.0, 1.0); }'));
    gl.attachShader(fadeProg, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float; uniform float uFade; uniform float uSub; out vec4 o; void main() { o = vec4(vec3(uSub), uFade); }'));
    gl.linkProgram(fadeProg); uFade = gl.getUniformLocation(fadeProg, 'uFade'); uSub = gl.getUniformLocation(fadeProg, 'uSub');
    fadeVao = gl.createVertexArray(); gl.bindVertexArray(fadeVao);
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const ql = gl.getAttribLocation(fadeProg, 'aQ'); gl.enableVertexAttribArray(ql); gl.vertexAttribPointer(ql, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }
  if (flat) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE);

  // Textures, cached by URL. A blank one stands in until the first picture is in.
  const cache = new Map();
  const blank = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  const mid = gl.createTexture();   // depth 0.5 everywhere: a picture with no relief
  gl.bindTexture(gl.TEXTURE_2D, mid);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
  function upload(source, t = gl.createTexture()) {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function tex(src) {
    if (!src) return Promise.resolve(null);
    if (src instanceof HTMLCanvasElement) {   // drawn on the page (words, a contact sheet): one texture per canvas, refreshed
      src._tex = upload(src, src._tex); return Promise.resolve(src._tex);
    }
    if (cache.has(src)) return cache.get(src);
    const p = new Promise((res, rej) => {
      const im = new Image(); im.decoding = 'async'; im.src = src;
      im.decode().then(() => res(upload(im)), rej);
    });
    cache.set(src, p); return p;
  }
  const A = { t: blank, d: blank, hasD: 0, seed: 0.13, pic: null, m0: 1, s0: 0 }, B = { ...A };
  let settle = 0;   // frames of trail still to fade after the points stop
  let fadeOut = 0, mix = 0, from = 0, dur = 1600, animating = false, raf = 0, t0 = performance.now(), W = 1, H = 1, dpr = 1;
  const view = { yaw: 0, pitch: 0, ty: 0, tp: 0 };
  let calm = 0;   // 1 while a still picture (a plan) is on: no sway, no lean, so it stays square to its drawing

  function fit(pic) {
    const cr = (pic && pic.crop) || [0, 0, 1, 1], ia = (pic ? (pic.w * (cr[2] - cr[0])) / (pic.h * (cr[3] - cr[1])) : 1), ca = W / H, f = opts.fit || (flat ? 'contain' : 'cover'), s = opts.scale ?? 1;
    // World units: half height 1 at the picture plane, half width = canvas aspect.
    let fy = 1, fx = ia;
    if (f === 'cover') { if (ia < ca) { fx = ca; fy = ca / ia; } }
    else if (ia > ca) { fx = ca; fy = ca / ia; }
    return [fx * s, fy * s];
  }
  // pic.at = [x, y, scale]: the picture's centre as a fraction of the canvas (from the top left) and its size.
  function at(pic) { const a = pic && pic.at; return a ? [(a[0] * 2 - 1) * (W / H), 1 - a[1] * 2, a[2]] : [0, 0, 1]; }
  function matrix() {
    const ca = W / H;
    if (flat) return new Float32Array([1 / ca, 0, 0, 0, 0, 1, 0, 0, 0, 0, -0.1, 0, 0, 0, 0, 1]);
    const fov = 35 * Math.PI / 180, f = 1 / Math.tan(fov / 2), dist = f, n = 0.1, fa = 20;
    const yaw = (view.yaw + (opts.sway && !reduced() ? Math.sin(performance.now() / 1000 * 0.35) * opts.sway : 0)) * (1 - calm), pitch = view.pitch * (1 - calm);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    // Model: yaw then pitch; view: move back by dist; projection.
    const R = [cy, sy * sp, -sy * cp, 0, 0, cp, sp, 0, sy, -cy * sp, cy * cp, 0, 0, 0, -dist, 1];
    const P = [f / ca, 0, 0, 0, 0, f, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, (2 * fa * n) / (n - fa), 0];
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + r] * R[c * 4 + k]; o[c * 4 + r] = s; }
    return o;
  }
  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, dprMax);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (flat) {   // a halftone cell of about 7 CSS pixels
      const cell = opts.cell || 7; build(Math.round(W / cell), Math.round(H / cell));
      gl.uniform1f(U.uSize, cell * 1.08);
    } else gl.uniform1f(U.uSize, (light ? 2.6 : 2.1) * Math.sqrt(H / 800) * (opts.size || 1));
    gl.uniform1f(U.uDpr, dpr);
    kick();
  }
  function draw(now) {
    raf = 0;
    const time = (now - t0) / 1000;
    if (animating) {
      mix = Math.min(1, (now - from) / dur);
      if (mix >= 1) { Object.assign(A, B); mix = 0; animating = false; settle = 45; }
    }
    view.yaw += (view.ty - view.yaw) * 0.06; view.pitch += (view.tp - view.pitch) * 0.06;
    const still = B.pic && B.pic.still && !animating ? 1 : 0; calm += (still - calm) * 0.08; if (Math.abs(still - calm) < 1e-3) calm = still;
    gl.uniform1f(U.uSwirl, reduced() ? 0 : opts.swirl || 0); gl.uniform1f(U.uDissolve, opts.dissolve ? 1 : 0); gl.uniform1f(U.uGenie, opts.genie ? 1 : 0);
    gl.uniform1f(U.uAOn, A.pic && !A.pic.blank ? 1 : 0); gl.uniform1f(U.uBOn, B.pic && !B.pic.blank ? 1 : 0);
    gl.uniform3fv(U.uSrcA, A.src || LAMP); gl.uniform3fv(U.uSrcB, B.src || LAMP); gl.uniform3fv(U.uAtA, at(A.pic)); gl.uniform3fv(U.uAtB, at(B.pic)); gl.uniform1f(U.uM0A, A.m0); gl.uniform1f(U.uS0A, A.s0);
    // While the points travel, the last frames are dimmed instead of cleared: each point draws a short streak, a motion
    // blur. A second pass takes 2/255 off everything, so 8-bit rounding leaves no residue.
    // The figure breathes: every few seconds it swells and settles back along a Gaussian, each breath 2.5 to 5 per cent.
    // The points keep their size; only the figure grows.
    if (opts.genie) {
      const per = 4.6, n = Math.floor(time / per), ph = time / per - n, amp = 0.025 + 0.025 * (((Math.sin(n * 12.9898) * 43758.5453) % 1 + 1) % 1);
      gl.uniform1f(U.uBreath, reduced() ? 1 : 1 + amp * Math.exp(-((ph - 0.5) ** 2) / (2 * 0.16 * 0.16)));
    } else gl.uniform1f(U.uBreath, 1);
    // The trail stays on all the time the points are on screen, so a figure keeps one steady brightness: it does not
    // flare while it moves and then drop when it stops.
    const showing = !flat && !document.hidden && (opts.active ? opts.active() : true);
    if (trail && (animating || showing || settle-- > 0) && !reduced()) {
      gl.useProgram(fadeProg); gl.bindVertexArray(fadeVao);
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(uFade, trail); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1f(uFade, 2 / 255); gl.uniform1f(uSub, 2 / 255);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendEquation(gl.FUNC_ADD);
      gl.useProgram(prog); gl.blendFunc(gl.ONE, gl.ONE);
    } else { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A.d);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, B.t);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, B.d);
    gl.uniform2fv(U.uFa, fit(A.pic)); gl.uniform2fv(U.uFb, fit(B.pic));
    gl.uniform1f(U.uHasDa, A.hasD); gl.uniform1f(U.uHasDb, B.hasD);
    gl.uniform4fv(U.uCa, (A.pic && A.pic.crop) || FULL); gl.uniform4fv(U.uCb, (B.pic && B.pic.crop) || FULL);
    gl.uniform2fv(U.uKa, (A.pic && A.pic.ink) || INK); gl.uniform2fv(U.uKb, (B.pic && B.pic.ink) || INK);
    gl.uniform3fv(U.uColA, (A.pic && A.pic.col) || color); gl.uniform3fv(U.uColB, (B.pic && B.pic.col) || color);
    gl.uniform1f(U.uSeedA, A.seed); gl.uniform1f(U.uSeedB, B.seed);
    gl.uniform1f(U.uMix, mix); gl.uniform1f(U.uTime, reduced() ? 0 : time);
    gl.uniformMatrix4fv(U.uM, false, matrix());
    wisp[2] += (wisp[3] - wisp[2]) * 0.1; if (wisp[2] < 0.005) wisp[2] = 0;
    gl.uniform4f(U.uWisp, wisp[0], wisp[1], reduced() ? 0 : wisp[2], W / H);
    gl.bindVertexArray(vao); gl.drawArrays(gl.POINTS, 0, count);
    stats.frames++;
    // Depth keeps breathing while on screen; flat draws only while something changes.
    const live = !flat && !reduced() && !document.hidden && (opts.active ? opts.active() : true);
    if (trail) fadeOut = animating || live ? 40 : fadeOut - 1;   // a few more frames after the last change, until the trail is gone
    if (animating || live || (trail && fadeOut > 0) || calm !== (B.pic && B.pic.still && !animating ? 1 : 0) || Math.abs(wisp[3] - wisp[2]) > 0.005 || Math.abs(view.ty - view.yaw) > 1e-3 || Math.abs(view.tp - view.pitch) > 1e-3) raf = requestAnimationFrame(draw);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(draw); }
  // The cursor over the canvas (px from its top left, or null when it leaves): x, y in clip space, strength, its target.
  const wisp = [0, 0, 0, 0];
  function hand(x, y) {
    if (x === null) { wisp[3] = 0; kick(); return; }
    const r = canvas.getBoundingClientRect();
    wisp[0] = (x / r.width) * 2 - 1; wisp[1] = 1 - (y / r.height) * 2; wisp[3] = 1; kick();
  }
  const stats = { frames: 0 };
  let ticket = 0;
  async function show(pic, how = {}) {
    const my = ++ticket;
    const [t, d] = await Promise.all([tex(pic.canvas || pic.src), tex(pic.depth)]);
    if (my !== ticket) return;
    // A change while another is on its way. If no point of the incoming figure has left its lamp yet, the outgoing one
    // keeps sinking and only the destination changes; otherwise the half-risen figure becomes the outgoing one and sinks
    // back from where its points are.
    const on = (x) => x.pic && !x.pic.blank, split = !on(A) ? 0 : (!on(B) ? 1 : 0.45);
    const retarget = animating && opts.genie && mix * 2 < split;
    if (animating && !retarget) { Object.assign(A, B); A.m0 = opts.genie ? mix : 1; A.s0 = split; mix = 0; }
    // how.from: the lamp, as a fraction of the canvas (0..1 from the top left), turned into world units on the picture plane.
    const src = how.from ? [(how.from[0] * 2 - 1) * (W / H), 1 - how.from[1] * 2, 0] : null;
    Object.assign(B, { t, d: d || (pic.flat ? mid : blank), hasD: d || pic.flat ? 1 : 0, seed: Math.random() * 10, pic, src, m0: 1, s0: 0 });
    if (!A.pic || reduced() || how.instant) { Object.assign(A, B); mix = 0; animating = false; }
    else if (retarget) { /* the change already under way carries on to the new figure */ }
    else if (how.dur) { dur = how.dur; from = performance.now(); animating = true; }
    else { dur = opts.dur || 1600; from = performance.now(); animating = true; }
    kick();
  }
  function pointer(x, y) { if (flat || reduced()) return; view.ty = x * (opts.yaw || 0.16); view.tp = -y * 0.09; kick(); }
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', kick);
  resize();
  return { show, pointer, hand, resize, kick, stats, preload: (pic) => { if (pic.src) tex(pic.src); tex(pic.depth); }, size: () => [W, H], current: () => B.pic };
}
// Je suis le spectre d'une rose que tu portais hier au bal.
