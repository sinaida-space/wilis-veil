// Anatomy of a Wili. The Wilis of this page are the pencil strokes of a real score: the Stepanov notation of Giselle, Act II,
// Houghton Library, Harvard University, MS Thr 245 (2), seq. 75-77 and 81 (sources.html#src-harvard-giselle).
// Each grain belongs to a stroke on a sheet. Nothing is drawn, moved or completed by us. The sheets hang one behind another
// in the dark and the page flies through them: scrolling carries the eye into a plan, between its grains and on to the next.
//
// The grains have mass. A spring pulls each to its stroke, so it comes home softly; the flight and the pointer push it;
// what moves leaves light in a feedback buffer (previous frame, slightly displaced and dimmed, plus the new one).
import { developer, stirrer } from './film.js';
import { clamp, lerp, rng } from './math.js';
import { glide } from './glide.js';

const DEG = Math.PI / 180;
const ease = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const ART = 'assets/wilis/notation/';
// The night: a ground plan and the bars written under it. Then one picture for each chapter of the anatomy.
const NIGHT = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => [`plan-${k}`, `step-${k}`]);
const PLATE = [['step-5'], ['arms'], ['plan-3'], ['step-9'], ['plan-6']];
const SCENES = [...NIGHT, ...PLATE], COLS = 1024;
// The stops of the flight: the title, eight plans, dawn, five chapters. AT: which sheet hangs before the eye at each stop.
const DAWN = NIGHT.length + 1, AT = [-.66, 0, 1, 2, 3, 4, 5, 6, 7, 7.1, 8, 9, 10, 11, 12];
const PITCH = 1.15, DEPTH = 2;   // screens of scroll from stop to stop; the distance between two sheets
// Where a sheet and its bars stand, in fields of a 12 by 8 grid: [left, top, right, bottom]. The words take the other fields (css/wilis.css).
const FIELDS = [
  [[0, .9, 8, 4.3], [0, 4.7, 6, 6.5]], [[5, .9, 12, 4.4], [5, 4.9, 11.5, 6.6]], [[0, 2.5, 8, 6.7], [0, .9, 5.5, 2.2]], [[4.6, .9, 12, 4.5], [6, 4.9, 12, 6.6]],
  [[0, .9, 7.6, 4.7], [0, 5, 6.6, 6.6]], [[4.6, .9, 12, 4.8], [6, 5, 12, 6.6]], [[0, .8, 11.4, 4.2], [0, 4.8, 6.4, 6.6]], [[4.6, .9, 12, 4.7], [5.5, 5, 12, 6.6]],
  [[4.8, 2.4, 10.2, 7.5]], [[0, .9, 6.4, 7.3]], [[1, .8, 11, 4.7]], [[0, 3, 6.6, 7.5]], [[4.4, .8, 12, 4.9]]];

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
float rnd(float n) { return fract(sin(n * 12.9898 + 4.1414) * 43758.5453); }
vec3 flow(vec3 p, float t) {
  return .5 * vec3(sin(p.y * 5.1 + t) + sin(p.z * 9. + p.y * 12.7 - t * .7), sin(p.x * 4.7 - t * .9) + sin(p.z * 8. + p.x * 13.1 + t * .6), sin(p.x * 6.3 + t * .8) + sin(p.y * 11.9 - t));
}`;
const STEP = `${HEAD}
layout(location=0) in vec4 aP; layout(location=1) in vec4 aV; out vec4 vP, vV;
uniform sampler2D uTar; uniform int uA, uB, uRows; uniform vec4 uBox[4]; uniform vec4 uPtr;
uniform float uDt, uT, uStir, uFloor; uniform vec2 uFresh, uFall;
vec4 goal(int scene) { return texelFetch(uTar, ivec2(gl_VertexID % ${COLS}, gl_VertexID / ${COLS} + scene * uRows), 0); }
vec3 place(vec4 g, int k) { vec4 b = uBox[k + (g.w > .5 ? 1 : 0)]; return vec3(b.xy + g.xy * b.z, 0.); }
void main() {
  float id = float(gl_VertexID), s = rnd(id), m = rnd(id + 71.3), q = rnd(id + 13.7);
  // Two sheets are in the air at once: every other grain belongs to each.
  int hand = gl_VertexID & 1; vec4 g = goal(hand == 0 ? uA : uB); vec3 p = aP.xyz, v = aV.xyz, to = place(g, hand * 2);
  to.z = (q - .5) * .06;
  vec3 n = flow(to * 1.7 + s * .5, uT * .9);
  to += n * (.0016 + .03 * uStir * (.3 + m));
  if (uFresh[hand] > .5) { p = to; v = vec3(0.); }
  float far = distance(to, p), k = mix(20., 58., m * m), c = 2. * sqrt(k) * .92;
  vec3 f = (to - p) * k - v * c + flow(p * 2.6, uT * 1.3 + s) * min(far, .5) * 5.;
  vec2 d = p.xy - uPtr.xy; float near = exp(-dot(d, d) * 90.);
  f.xy += near * (uPtr.zw * 9. + d / max(length(d), 1e-4) * length(uPtr.zw) * 3.); f.z += near * length(uPtr.zw) * 4. * (q - .5);
  // At dawn they let go one after another and sink.
  float go = smoothstep(s * .8, s * .8 + .1, uFall[hand]), low = uFloor + q * q * .06;
  f = mix(f, vec3(n.x * .25, -.62 - .3 * m, 0.) - v * 1.5, go);
  v += f * uDt; p += v * uDt;
  if (go > .5 && p.y < low) { p.y = low; v *= .2; }
  vP = vec4(p, mix(aP.w, g.z * (1. - .8 * go), 1. - exp(-uDt * 3.)));
  vV = vec4(v, mix(aV.w, length(v), 1. - exp(-uDt * 9.))); gl_Position = vec4(0.);
}`;
const NONE = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(0.); }`;
const SEEN = `${HEAD}
layout(location=0) in vec4 aP; layout(location=1) in vec4 aV; out vec4 vC;
uniform vec2 uTurn, uZ, uVis; uniform float uAspect, uPx, uT, uGain, uTrail, uSize, uLamp;
void main() {
  float id = float(gl_VertexID), s = rnd(id + 5.), q = rnd(id + 13.7); vec3 p = aP.xyz;
  float cy = cos(uTurn.x), sy = sin(uTurn.x), cx = cos(uTurn.y), sx = sin(uTurn.y);
  p = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy); p = vec3(p.x, p.y * cx - p.z * sx, p.z * cx + p.y * sx);
  int hand = gl_VertexID & 1; p.z += uZ[hand];   // the sheet comes towards the eye, and its grains pass on both sides
  float w = max(.02, 1. - p.z * .55), run = smoothstep(.03, .75, aV.w), near = smoothstep(.1, .5, w); gl_Position = vec4(p.x * 2. / uAspect, p.y * 2., 0., w);
  gl_PointSize = min(uPx * uSize * (.72 + .75 * s * s + .5 * run) / w, uPx * 9.);
  if (near * uVis[hand] < .004) gl_Position = vec4(3., 3., 0., 1.);
  float br = near * uVis[hand] * 1.6 * aP.w * (.42 + .75 * q) * (1. + .22 * sin(uT * .9 + s * 6.283) + .3 * exp(-pow(fract(uT / 11.) * 3.4 - 1.2 - aP.x, 2.) * 16.));
  if (uLamp > .5) br *= uLamp > 1.5 ? mix(1.5, .3, smoothstep(-.3, .3, aP.y)) : mix(.4, 1.4, smoothstep(-.3, .3, aP.y));
  vec3 col = mix(vec3(.74, .85, 1.), vec3(.97, .98, 1.), q); if (uLamp > 1.5) col = vec3(1., .74, .44);
  vC = vec4(col * br * uGain * mix(1., run, uTrail), 0.);
}`;
const GROUND = `
uniform vec4 uDay;
vec3 ground() {
  float d = distance(gl_FragCoord.xy, uDay.xy) / max(uDay.z, 1.); vec3 c = mix(vec3(.965, .98, 1.), vec3(.816, .875, .937), smoothstep(0., .07, d));
  c = mix(c, vec3(.569, .655, .737), smoothstep(.07, .19, d)); c = mix(c, vec3(.345, .416, .522), smoothstep(.19, .35, d)); c = mix(c, vec3(.208, .251, .337), smoothstep(.35, .55, d)); c = mix(c, vec3(.106, .11, .157), smoothstep(.55, .78, d));
  return c * (1. - smoothstep(.78, 1., d)) * uDay.w;
}
// At night light adds up. By day ink covers ink: alpha 1 replaces what is there, alpha 0 adds to it.
vec4 onto(vec3 c, float a) {
  vec3 g = ground(); float cover = min(1., dot(c, vec3(.3, .4, .3)) * 1.25) * a, day = smoothstep(.1, .34, dot(g, vec3(.3, .5, .2)));
  return vec4(mix(c * a, g * cover, day), day * cover);
}`;
const GRAIN = `#version 300 es
precision highp float; in vec4 vC; out vec4 o;${GROUND}
void main() { float d = length(gl_PointCoord - .5) * 2.; o = onto(vC.rgb, 1. - smoothstep(.4, 1.05, d)); }`;
const GLOW = `#version 300 es
precision highp float; in vec4 vC; out vec4 o;
void main() { float d = length(gl_PointCoord - .5) * 2.; o = vec4(vC.rgb * (1. - smoothstep(.2, 1.05, d)), 1.); }`;
const QUAD = `#version 300 es
out vec2 vU; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vU = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
// The feedback loop: the last frame comes back a little larger, bent by slow noise, and darker.
const LOOP = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uLast; uniform float uKeep, uT, uDt, uRush;
void main() {
  vec2 u = vU, w = vec2(sin(u.y * 11. + uT * .7) + sin(u.y * 23. - uT), cos(u.x * 13. - uT * .6) + sin(u.x * 27. + uT * .8));
  u = .5 + (u - .5) * (1. - (.05 + uRush) * uDt) + w * .011 * uDt + vec2(0., -.012 * uDt);
  o = vec4(max(texture(uLast, u).rgb * uKeep - .0012, 0.), 1.);
}`;
const SHOW = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uLast; uniform float uGain;${GROUND}
void main() { vec3 c = texture(uLast, vU).rgb * uGain; o = onto(1. - exp(-c), 1.); o.rgb += ground() * .72 * (1. - o.a); }`;

const yieldMain = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));

const stage = document.querySelector('.ed-wilis .wl');
if (stage) {
  const bar = document.querySelector('.wv-top');
  function sizeStage() {
    const pinned = bar && !document.documentElement.classList.contains('in-shell')
      && ['sticky', 'fixed'].includes(getComputedStyle(bar).position);
    stage.style.setProperty('--wv-top-h', pinned ? bar.getBoundingClientRect().height + 'px' : '0px');
  }
  sizeStage();
  if (bar) new ResizeObserver(sizeStage).observe(bar);
  addEventListener('resize', sizeStage);
  night(stage);
}
plates();

async function loadSheet(name) {
  const img = new Image(); img.src = ART + name + '.webp'; await img.decode();
  return img;
}
/** The strokes of one cutting as n places [x, y, darkness], x from -.5 to .5, y in the same unit; sorted along x, so that
 *  a grain that leaves one sheet lands near the same side of the next. */
function readStrokes(img) {
  const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, w, h).data;
  const sum = new Float32Array(w * h); let all = 0; for (let i = 0; i < sum.length; i++) { const a = d[i * 4 + 3]; all += a > 26 ? a / 255 : 0; sum[i] = all; }
  return { ratio: h / w, take(n, r) {
    const out = []; let i = 0;
    for (let k = 0; k < n; k++) { const t = (k + r()) / n * all; while (i < sum.length - 1 && sum[i] < t) i++; const px = i % w, py = (i - px) / w; out.push([(px + r()) / w - .5, (h / 2 - py - r()) / w, .45 + .55 * d[i * 4 + 3] / 255]); }
    return out.map((p) => [p[0] + (r() - .5) * .16, p]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  } };
}

function night(root) {
  const $ = (s, from = root) => from.querySelector(s), $$ = (s, from = root) => [...from.querySelectorAll(s)];
  const cv = $('.wl-canvas'), sun = $('.wl-sun');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return;                                   // the page keeps the eight plans and all of its text

  const LEVELS = [{ dpr: 2, n: 1 }, { dpr: 1.5, n: .8 }, { dpr: 1.1, n: .6 }, { dpr: .9, n: .4 }];
  const N = innerWidth < 700 ? 34000 : 76000, ROWS = Math.ceil(N / COLS);
  let G = null, W = 0, H = 0, dpr = 1, level = 0, readyCount = 0, failed = false, urgent = -1;
  const art = Object.create(null), imgs = Object.create(null), packed = new Array(SCENES.length);
  // Scenes 4 and 5 share the taller of plan-5 and plan-6 in boxes(), so both sheets are required for either.
  const sceneNames = (s) => (s === 4 ? [...SCENES[s], 'plan-6'] : s === 5 ? [...SCENES[s], 'plan-5'] : SCENES[s]);

  function uploadScene(s) {
    if (!G || !G.tex || !packed[s] || gl.isContextLost()) return;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, s * ROWS, COLS, ROWS, gl.RGBA, gl.FLOAT, packed[s]);
  }
  function build() {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = (vs, fs, out) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); if (out) gl.transformFeedbackVaryings(p, out, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; k >= 0; k--) { const n = gl.getActiveUniform(p, k).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u }; };
    const start = new Float32Array(N * 8), r = rng(3); for (let i = 0; i < N; i++) { start[i * 8] = (r() - .5) * 1.7; start[i * 8 + 1] = (r() - .5) * .9; start[i * 8 + 2] = (r() - .5) * .5; }
    const side = () => { const v = gl.createVertexArray(), b = gl.createBuffer(), t = gl.createTransformFeedback(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, start, gl.DYNAMIC_COPY); for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, k * 16); }
      gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, t); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, b); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null); return { v, t }; };
    const deep = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    G = { step: prog(STEP, NONE, ['vP', 'vV']), grain: prog(SEEN, GRAIN), glow: prog(SEEN, GLOW), loop: prog(QUAD, LOOP), show: prog(QUAD, SHOW), sides: [side(), side()], none: gl.createVertexArray(), deep, echo: null, tex: null, film: developer(gl) };
    gl.enable(gl.BLEND); gl.clearColor(0, 0, 0, 1);
    G.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, COLS, ROWS * SCENES.length, 0, gl.RGBA, gl.FLOAT, null);
    for (let s = 0; s < SCENES.length; s++) if (packed[s]) uploadScene(s);
    if (readyCount) wake(4000);
  }
  function echoes() {
    const w = Math.max(2, cv.width >> 1), h = Math.max(2, cv.height >> 1); if (G.echo && G.echo.w === w && G.echo.h === h) return;
    G.echo?.sides.forEach((s) => { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); });
    G.echo = { w, h, sides: [0, 1].map(() => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, G.deep ? gl.RGBA16F : gl.RGBA8, w, h);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f }; }) };
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // ——— Time
  let clock = 0, S = 0, light = 'moon', q = 0, c = AT[0], rush = 0, on = false, stop = -1;
  let queue = []; const turn = [0, 0], slide = [0, 0], ptr = [9, 9, 0, 0], stir = stirrer(), follow = glide(4.6), slots = [0, 1], alpha = [0, 0];
  const stops = $$('.wl-stop'), sceneBox = $('.wl-scene');
  const sheetAt = () => clamp(Math.round(c), 0, SCENES.length - 1), wantedScene = sheetAt;
  const preempted = (s) => urgent >= 0 && urgent !== s && !packed[urgent];
  const nextFrame = () => (document.hidden ? yieldMain() : new Promise((r) => requestAnimationFrame(() => r())));
  function prioritize(s) {
    if (s < 0 || s >= SCENES.length || packed[s]) return;
    urgent = s;
    const i = queue.indexOf(s);
    if (i > 0) { queue.splice(i, 1); queue.unshift(s); }
  }
  async function ensureSheet(name, s) {
    if (art[name]) return true;
    const img = await (imgs[name] ||= loadSheet(name));
    if (art[name]) return true;
    await yieldMain();
    if (preempted(s)) return false;
    if (art[name]) return true;
    art[name] = readStrokes(img);
    delete imgs[name];
    return true;
  }
  // Prepare one scene across yielded slices so no two sheets read pixels or sort in the same task.
  async function prepareScene(s) {
    if (packed[s]) return true;
    const need = sceneNames(s);
    for (const n of need) if (!art[n] && !imgs[n]) { imgs[n] = loadSheet(n); imgs[n].catch(() => {}); }
    for (const n of need) {
      if (preempted(s)) return false;
      if (!(await ensureSheet(n, s))) return false;
    }
    if (preempted(s)) return false;
    const names = SCENES[s], r = rng(s + 11), two = names.length > 1, share = two ? .4 : 0;
    await yieldMain();
    if (preempted(s)) return false;
    const a = art[names[0]].take(Math.ceil(N * (1 - share)) + 8, r);
    let b = null;
    if (two) {
      await yieldMain();
      if (preempted(s)) return false;
      b = art[names[1]].take(Math.ceil(N * share) + 8, r);
    }
    await yieldMain();
    const buf = new Float32Array(ROWS * COLS * 4);
    let i = 0, j = 0;
    for (let k = 0; k < N; k++) {
      const low = two && k % 5 < 2, p = low ? b[j++] : a[i++];
      buf[k * 4] = p[0]; buf[k * 4 + 1] = p[1]; buf[k * 4 + 2] = p[2] * (low ? .8 : 1); buf[k * 4 + 3] = low ? 1 : 0;
    }
    packed[s] = buf;
    readyCount++;
    uploadScene(s);
    if (s === wantedScene() || readyCount === 1) wake(4000);
    return true;
  }
  async function pump() {
    try {
      while (queue.length) {
        const s = queue.shift();
        if (packed[s]) continue;
        if (urgent === s) urgent = -1;
        if (!(await prepareScene(s))) {
          queue.splice(urgent >= 0 && queue[0] === urgent ? 1 : 0, 0, s);
          continue;
        }
        if (readyCount === 1) await nextFrame();
        await yieldMain();
      }
      for (const n in art) art[n] = { ratio: art[n].ratio };
    } catch (e) {
      failed = true;
      root.classList.remove('wl-on');
    }
  }

  // ——— Where the sheet lies
  const roomy = matchMedia('(min-height: 540px)');
  let edge = 24, free = [];
  function measure() {
    on = !!G && !failed && roomy.matches && !calm.matches; root.classList.toggle('wl-on', on);
    root.style.setProperty('--wl-length', (stops.length - 1) * PITCH + 1);
    const r = cv.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); if (!on) return;
    edge = parseFloat(getComputedStyle(stops[0]).paddingLeft) || 24;
    // On a narrow screen the words stand at the foot and the sheet takes what they leave.
    free = stops.map((s) => { let y = H; for (const el of s.children) if (el.offsetParent && el.tagName !== 'IMG') y = Math.min(y, el.offsetTop); return y; });
    dpr = Math.min(devicePixelRatio || 1, LEVELS[level].dpr, 4096 / Math.max(W, H));
    const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H * dpr)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  function fit(l, t, r, b, ratio, lean = .5) {       // px box → centre and width in units of the window's height
    const w = Math.max(40, Math.min(r - l, (b - t) / ratio)), x = l + (r - l - w) * lean + w / 2; return [(x - W / 2) / H, (H / 2 - (t + b) / 2) / H, w / H, 0];
  }
  const field = ([l, t, r, b]) => { const cw = (W - 2 * edge) / 12, rh = H / 8; return [edge + l * cw, t * rh, edge + r * cw, b * rh]; };
  function boxes(s) {
    const [a, b] = SCENES[s].map((n) => art[n]?.ratio || .4);
    if (W > 860) { const [x, y] = FIELDS[s]; return [fit(...field(x), a), y ? fit(...field(y), b, x[0] ? 1 : 0) : fit(...field(x), a)]; }
    const top = 72, end = Math.max(top + 90, (free[s < NIGHT.length ? s + 1 : s + 2] || H * .5) - 24);
    if (s >= NIGHT.length) { const z = fit(24, top, W - 24, end, a); return [z, z]; }
    const mid = top + (end - top) * .62; return [fit(24, top, W - 24, mid, a), fit(24, mid + 16, W - 24, end, b)];
  }

  // ——— Drawing
  function draw(dt, now) {
    if (!G.tex || gl.isContextLost()) return;
    const L = LEVELS[level], n = Math.floor(N * L.n), wake01 = Math.min(1, stir(now) * .2 + Math.abs(rush) * .3);
    // The sheet before the eye and the one behind it. Whoever has passed hands its grains to the next one in line.
    const near = clamp(Math.floor(c), 0, SCENES.length - 2), fresh = [0, 0], z = [0, 0], vis = [0, 0];
    for (const s of [near, near + 1]) {
      const k = s & 1; if (slots[k] !== s) { slots[k] = s; fresh[k] = 1; alpha[k] = 0; }
      if (!packed[s]) { prioritize(s); alpha[k] = 0; fresh[k] = 1; } else alpha[k] += (1 - alpha[k]) * (1 - Math.exp(-dt * 5));
      const d = c - s; z[k] = d * DEPTH; vis[k] = alpha[k] * (d > 0 ? 1 : ease(1 + d) ** 1.4);
    }
    const sx = W * (W > 860 ? .3 : .5), sy = H * (W > 860 ? .46 : .2);
    sun.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) scale(${S.toFixed(3)})`; sun.style.opacity = clamp(S * 1.6, 0, 1).toFixed(3);
    const day = [sx * dpr, cv.height - sy * dpr, Math.max(innerWidth, innerHeight) * .9 * dpr * S, clamp(S * 1.6, 0, 1)];
    const behind = (u) => { gl.uniform4fv(u.uDay, day); };

    // 1. The grains move
    const u = G.step.u, B = [...boxes(slots[0]), ...boxes(slots[1])].flat(); gl.useProgram(G.step.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.tex);
    gl.uniform1i(u.uTar, 0); gl.uniform1i(u.uA, slots[0]); gl.uniform1i(u.uB, slots[1]); gl.uniform1i(u.uRows, ROWS); gl.uniform4fv(u.uBox, new Float32Array(B)); gl.uniform1f(u.uT, clock); gl.uniform1f(u.uStir, wake01);
    const last = NIGHT.length - 1, fall = clamp((q - DAWN + .55) / .75, 0, 1); gl.uniform2f(u.uFall, slots[0] === last ? fall : 0, slots[1] === last ? fall : 0); gl.uniform1f(u.uFloor, -.49);
    gl.enable(gl.RASTERIZER_DISCARD); const steps = dt > .02 ? 2 : 1;
    for (let k = 0; k < steps; k++) {
      const [from, to] = G.sides; gl.uniform2fv(u.uFresh, k ? [0, 0] : fresh); gl.uniform1f(u.uDt, dt / steps); gl.uniform4fv(u.uPtr, ptr);
      gl.bindVertexArray(from.v); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, to.t); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, n); gl.endTransformFeedback(); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); G.sides.reverse();
    }
    gl.disable(gl.RASTERIZER_DISCARD); const fade = Math.exp(-dt * 7); ptr[2] *= fade; ptr[3] *= fade;

    const sway = [Math.sin(clock * .21) * .05 + slide[0] + clamp(rush * .16, -.3, .3) * (near & 1 ? -1 : 1), Math.sin(clock * .16 + 1) * .035 + slide[1]], a = 1 - Math.exp(-dt * 3); turn[0] = lerp(turn[0], sway[0], a); turn[1] = lerp(turn[1], sway[1], a);
    const grains = ({ p, u: g }, px, gain, trail, size) => { gl.useProgram(p); gl.uniform2fv(g.uTurn, turn); gl.uniform2fv(g.uZ, z); gl.uniform2fv(g.uVis, vis); gl.uniform1f(g.uAspect, W / H); gl.uniform1f(g.uPx, px); gl.uniform1f(g.uT, clock); gl.uniform1f(g.uGain, gain); gl.uniform1f(g.uTrail, trail); gl.uniform1f(g.uSize, size); gl.uniform1f(g.uLamp, light === 'gas' ? 2 : 1); gl.bindVertexArray(G.sides[0].v); gl.drawArrays(gl.POINTS, 0, n); };

    // 2. What moves is written into the loop
    {
      echoes(); const { w, h, sides } = G.echo; gl.bindFramebuffer(gl.FRAMEBUFFER, sides[1].f); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND);
      gl.useProgram(G.loop.p); gl.bindVertexArray(G.none); gl.bindTexture(gl.TEXTURE_2D, sides[0].t); gl.uniform1i(G.loop.u.uLast, 0); gl.uniform1f(G.loop.u.uKeep, Math.exp(-dt / .42)); gl.uniform1f(G.loop.u.uT, clock); gl.uniform1f(G.loop.u.uDt, dt); gl.uniform1f(G.loop.u.uRush, clamp(rush, -1.5, 1.5) * .5); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); grains(G.glow, dpr / 2, 5.5 * dt / Math.sqrt(L.n), 1, 2.4); sides.reverse(); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    // 3. The frame
    gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    { gl.useProgram(G.show.p); gl.bindVertexArray(G.none); gl.bindTexture(gl.TEXTURE_2D, G.echo.sides[0].t); gl.uniform1i(G.show.u.uLast, 0); gl.uniform1f(G.show.u.uGain, 1); behind(G.show.u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.useProgram(G.grain.p); behind(G.grain.u); grains(G.grain, dpr, .62 / Math.sqrt(L.n), 0, W < 700 ? 1.15 : 1.4);
    G.film?.apply({ gas: light === 'gas' ? .9 : .05, time: clock, dpr, glow: 1, night: 1 - clamp(S * 1.6, 0, 1) });
    callouts();
  }

  // ——— Leader lines from the signs to their labels. The same words stand in the chapter's list.
  const notes = $('.wl-notes'), lines = $('path', notes), tags = $$('.wl-chapter').map((c) => $$('.wl-marks li[data-at]', c).map((li) => {
    const s = document.createElement('span'); s.innerHTML = li.innerHTML; notes.append(s); return { s, at: li.dataset.at.split(',').map(Number) }; }));
  function callouts() {
    const s = Math.round(c), k = s - NIGHT.length, show = k >= 0 && W > 860 && Math.abs(c - s) < .035 && Math.abs(rush) < .12 && !!packed[s];
    notes.classList.toggle('on', show); if (!show) return;
    const z = boxes(s)[0], ratio = art[PLATE[k][0]].ratio; let d = '';
    tags.forEach((set, i) => set.forEach((m) => {
      m.s.classList.toggle('on', i === k); if (i !== k) return;
      const x = (z[0] + (m.at[0] - .5) * z[2]) * H + W / 2, y = H / 2 - (z[1] + (.5 - m.at[1]) * ratio * z[2]) * H, tx = field(FIELDS[s][0])[2] + 16, ty = field(FIELDS[s][0])[1] + m.at[2] * (field(FIELDS[s][0])[3] - field(FIELDS[s][0])[1]);
      m.s.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`; d += `M${x.toFixed(1)} ${y.toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}`;
    }));
    lines.setAttribute('d', d);
  }

  // ——— Where the page stands
  const raw = () => clamp(-(sceneBox.parentNode.getBoundingClientRect().top - (parseFloat(getComputedStyle(root).getPropertyValue('--wv-top-h')) || 0)) / (H * PITCH), 0, stops.length - 1);
  const seat = (k, soft = true) => scrollTo({ top: scrollY + root.getBoundingClientRect().top - (parseFloat(getComputedStyle(root).getPropertyValue('--wv-top-h')) || 0) + k * PITCH * H, behavior: soft ? 'smooth' : 'instant' });
  function fly(dt, now) {
    // At every stop the flight almost rests, so there is time to look and to read.
    const y = follow(raw(), dt, now), k = Math.min(stops.length - 2, Math.floor(y)), f = y - k, t = ease((f - .2) / .6);
    q = k + clamp(t * .94 + f * .06, 0, 1);
    const c0 = c; c = lerp(AT[k], AT[k + 1], q - k); rush = lerp(rush, clamp((c - c0) / dt, -3, 3), 1 - Math.exp(-dt * 8));
    S = clamp(1 - Math.abs(q - DAWN) / .8, 0, 1); S = ease(S) * .8;
    stops.forEach((s, i) => {
      const d = q - i, seen = 1 - ease(Math.abs(d) / .3), was = s.dataset.seen; s.style.opacity = seen.toFixed(3);
      if (seen > 0) s.style.transform = `translate3d(${(d * (i & 1 ? 34 : -34)).toFixed(2)}vw,${(-d * 12).toFixed(2)}vh,0) scale(${(1 + d * .5).toFixed(4)})`;
      const next = seen > .5 ? '1' : '0'; if (was !== next) s.dataset.seen = next;
    });
    const at = Math.round(q); if (at !== stop) { stop = at; panel(); }
    desk.style.opacity = (1 - ease(Math.max(.55 - q, q - NIGHT.length - .35, 0) / .3)).toFixed(3); desk.inert = q < .5 || q > NIGHT.length + .5;
  }

  // ——— The loop: it sleeps offscreen, behind the menu, in a hidden tab, and when nothing moves
  let raf = 0, last = 0, seen = false, slow = [], until = 0;
  const covered = () => document.hidden || document.documentElement.hasAttribute('data-wv-covered');
  function tick(now) {
    raf = 0; if (!seen || covered() || !G) { last = 0; return; }
    const gap = last ? Math.max(0, now - last) : 16, dt = Math.min(.05, gap / 1000); last = now; if (!on) { last = 0; return; }
    clock += dt; fly(dt, gap > 400); draw(dt, now);
    if (!calm.matches && gap < 250) { slow.push(gap); if (slow.length > 50) { slow.sort((a, b) => a - b); if (slow[25] > 27 && level < LEVELS.length - 1) { level++; measure(); } slow = []; } }
    if (!calm.matches || now < until) raf = requestAnimationFrame(tick); else last = 0;
  }
  function wake(ms = 1600) { until = Math.max(until, performance.now() + (calm.matches ? 60 : ms)); if (!raf && on && seen && !covered()) raf = requestAnimationFrame(tick); }

  // ——— The score: eight plans and one line of time. Both lead to a place on the page.
  const forms = $$('.wl-form'), desk = $('.wl-desk'), range = $('.wl-range'), say = $('.wl-say'), planRow = $('.wl-plans');
  const planButtons = forms.map((f, k) => {
    const b = document.createElement('button'), h = $('h2', f), pic = $('.wl-plan', f).cloneNode(true); pic.removeAttribute('loading'); b.type = 'button'; b.append(pic); b.insertAdjacentHTML('beforeend', `<span>${h.innerHTML}</span>`);
    b.title = h.textContent; b.addEventListener('click', () => { mark(k); seat(k + 1); say.textContent = h.textContent; }); planRow.append(b); return b;
  });
  function mark(k) {
    range.value = k; range.style.setProperty('--at', (k / (forms.length - 1) * 100).toFixed(2) + '%'); range.setAttribute('aria-valuetext', $('h2', forms[k]).textContent);
    planButtons.forEach((b, i) => { if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  }
  function panel() { mark(clamp(stop - 1, 0, forms.length - 1)); }
  range.addEventListener('input', () => { const k = +range.value; mark(k); seat(k + 1); });
  // The Tab key and links inside the page fly to the stop that holds their target.
  const stopOf = (el) => stops.findIndex((s) => s === el || s.contains(el) || el.contains(s));
  root.addEventListener('focusin', (e) => { const k = stopOf(e.target); if (on && k >= 0 && !e.target.matches('.wl-chapter summary') && stops[k].dataset.seen !== '1') seat(k, false); });
  function byHash(hash) {
    if (!on || !hash || hash.length < 2) return false; let el = null; try { el = document.getElementById(decodeURIComponent(hash.slice(1))); } catch { return false; }
    if (!el || !root.contains(el)) return false; const k = stopOf(el); if (k < 0) return false; if (el.tagName === 'DETAILS') el.open = true; seat(k, false); return true;
  }
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; if (byHash(a.getAttribute('href'))) { e.preventDefault(); e.stopImmediatePropagation(); if (location.hash !== a.getAttribute('href')) history.pushState(null, '', a.getAttribute('href')); } }, true);
  addEventListener('hashchange', () => byHash(location.hash));
  const lamps = $$('.wl-lamps button'); lamps.forEach((b) => b.addEventListener('click', () => { light = b.dataset.light; lamps.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); wake(900); }));

  // The hand goes through the grains; holding the button tilts the sheet. Touch keeps vertical movement for the page.
  let held = null, was = null;
  root.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - W / 2) / H, y = (H / 2 - e.clientY + r.top) / H, t = e.timeStamp;
    if (was && t > was[2] && t - was[2] < 120) { const k = 1000 / (t - was[2]); ptr[2] = clamp(lerp(ptr[2], (x - was[0]) * k, .5), -2.5, 2.5); ptr[3] = clamp(lerp(ptr[3], (y - was[1]) * k, .5), -2.5, 2.5); } ptr[0] = x; ptr[1] = y; was = [x, y, t];
    if (held && e.pointerId === held.id) { slide[0] = clamp(held.s[0] + (e.clientX - held.x) / W * 1.8, -.7, .7); if (e.pointerType !== 'touch') slide[1] = clamp(held.s[1] + (e.clientY - held.y) / H * 1.4, -.5, .5); } wake(900);
  }, { passive: true });
  root.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('a, button, input, summary, p, h2, h3')) return; held = { id: e.pointerId, x: e.clientX, y: e.clientY, s: [...slide] }; root.classList.add('held'); });
  const drop = () => { held = null; slide.fill(0); root.classList.remove('held'); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

  try { build(); } catch (e) { console.warn('Anatomy of a Wili: the sheets stay still.', e); return; }
  measure(); if (on) fly(1 / 60, true); panel(); if (location.hash) requestAnimationFrame(() => byHash(location.hash));
  const first = wantedScene();
  queue = [first, ...SCENES.map((_, i) => i).filter((i) => i !== first)];
  pump();
  addEventListener('scroll', () => wake(700), { passive: true });
  document.addEventListener('visibilitychange', () => wake()); addEventListener('wv:covered', () => wake());
  calm.addEventListener('change', () => { measure(); wake(); });
  new ResizeObserver(() => { measure(); wake(); }).observe(cv); addEventListener('resize', () => { measure(); wake(); }); document.fonts?.ready.then(() => { measure(); wake(); });
  new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; wake(); }).observe(root);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G = null; root.classList.remove('wl-on'); });
  cv.addEventListener('webglcontextrestored', () => { if (gl.isContextLost()) return; try { build(); measure(); wake(); } catch (e) { G = null; root.classList.remove('wl-on'); /* the plans stay */ } });
}

// ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
// The costume room: move closer to a detail of a plate, or drag it. Without scripts the plates and all comments stand open.
// ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
function plates() {
  for (const fig of document.querySelectorAll('.ed-wilis .wl-plate')) {
    const pane = fig.querySelector('.wl-pane'), img = pane.querySelector('img'), items = [...fig.querySelectorAll('.wl-details li')];
    const num = (s) => s.split(',').map(Number), home = num(pane.dataset.home || '.5,.5,1,0'); let now = home;
    const lay = (v) => {
      const w = pane.clientWidth, h = pane.clientHeight, ih = w * img.height / img.width; if (!w) return;
      let [cx, cy, z, rot = 0] = v; if (!rot) { const hx = .5 / z, hy = h / (2 * z * ih); cx = hx >= .5 ? .5 : clamp(cx, hx, 1 - hx); cy = hy >= .5 ? .5 : clamp(cy, hy, 1 - hy); }
      now = [cx, cy, z, rot]; img.style.transform = `translate(${(w / 2).toFixed(1)}px,${(h / 2).toFixed(1)}px) rotate(${rot}deg) scale(${z}) translate(${(-cx * w).toFixed(1)}px,${(-cy * ih).toFixed(1)}px)`;
    };
    const near = () => now[2] > home[2] + .01;
    const go = (v, on) => { lay(v); fig.classList.toggle('near', near()); buttons.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === on)); items[i].classList.toggle('on', i === on); }); whole.hidden = !near(); };
    const buttons = items.map((li, i) => { const dt = li.querySelector('b'), b = document.createElement('button'); b.type = 'button'; b.innerHTML = dt.innerHTML; dt.replaceWith(b); b.addEventListener('click', () => (b.getAttribute('aria-pressed') === 'true' ? go(home, -1) : go(num(li.dataset.at), i))); return b; });
    const back = document.createElement('li'), whole = document.createElement('button'); whole.type = 'button'; whole.className = 'wl-whole'; whole.textContent = 'Whole plate'; back.append(whole); fig.querySelector('.wl-details').append(back);
    whole.addEventListener('click', () => { const i = Math.max(0, items.findIndex((li) => li.classList.contains('on'))); go(home, -1); buttons[i].focus({ preventScroll: true }); });
    let held = null;
    pane.addEventListener('pointerdown', (e) => { if (e.button || !near()) return; held = { x: e.clientX, y: e.clientY, v: now }; pane.setPointerCapture(e.pointerId); pane.classList.add('held'); });
    pane.addEventListener('pointermove', (e) => {
      if (!held) return; const w = pane.clientWidth, ih = w * img.height / img.width, [cx, cy, z, rot] = held.v, a = -rot * DEG, dx = e.clientX - held.x, dy = e.clientY - held.y;
      lay([clamp(cx - (dx * Math.cos(a) - dy * Math.sin(a)) / w / z, 0, 1), clamp(cy - (dx * Math.sin(a) + dy * Math.cos(a)) / ih / z, 0, 1), z, rot]);
    });
    const drop = () => { held = null; pane.classList.remove('held'); }; pane.addEventListener('pointerup', drop); pane.addEventListener('pointercancel', drop);
    fig.classList.add('live'); go(home, -1); new ResizeObserver(() => lay(now)).observe(pane);
  }
}

// Open any closed ancestor <details> when a hash or in-page link targets an id inside it.
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const openForHash = (hash) => {
    if (!hash || hash.length < 2) return;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch (e) { return; }
    const target = document.getElementById(id);
    if (!target) return;
    let opened = false;
    for (let el = target; el; el = el.parentElement) {
      if (el.tagName === 'DETAILS' && !el.open) { el.open = true; opened = true; }
    }
    if (opened) requestAnimationFrame(() => target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' }));
  };
  addEventListener('hashchange', () => openForHash(location.hash));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    openForHash(a.getAttribute('href'));
  });
  if (location.hash) openForHash(location.hash);
}
// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
