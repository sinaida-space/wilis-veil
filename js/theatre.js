// The theatre (comment 67e): the prints of Giselle cut into layers by their depth maps and set up on a stage as
// flats, the way a toy theatre of the 1840s stands its wings, borders and backcloth one behind the other. Every flat
// is made of points of the print itself. A change of set works like the stage machinery: the wings slide off into
// the side, the borders fly up, and the next set comes in the same way, shedding a little dust as it moves.
import { PAINTINGS, SCENES } from './acts.js';
import { TITLES } from './programme.js';
import { LAYERS } from './layers.js';
import { STAGE_UV } from './stage-uv.js';
import { clipHTML, playClip } from './clip.js';
import { getLab } from './sound-load.js';
import { openDance } from './deadance.js';

const K = 5;            // flats per set, front (0) to backcloth (K - 1)
const GAP = 1.7;        // metres between flats
const W = 10;           // width of the proscenium opening
const D = 15;           // the seat: distance of the eye from the front flat
const GX = matchMedia('(pointer: coarse)').matches ? 560 : 960;   // points across one print: dense enough to read the engraving's lines
const CHANGE = 1.1;     // seconds for a set to leave
const BUILD = 2.2;      // seconds for a set to gather out of its points while the text is read
const TOP = 7.4;        // height of the opening under the valance
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const cv = document.getElementById('c');
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
const $ = (id) => document.getElementById(id);

// ---------- Shaders ----------
const FV = `#version 300 es
layout(location=0) in vec4 aA;   // u, v, depth, flat
layout(location=1) in float aS;  // seed
uniform mat4 uVP; uniform sampler2D uTex;
uniform float uH, uMove, uWind, uShadow, uPx, uSp, uDust, uSc, uWalk, uTouch, uBuild, uSetAct, uActMix, uFocusZ, uDofStrength, uGaslight;
uniform vec3 uEye, uRay;
uniform vec3 uTint;
uniform vec2 uLv;   // the print's own black and white points (2nd and 98th percentile of its luminance)
out vec4 vC; out float vR, vOut, vDof;
float ease(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
void main() {
  float u = aA.x, v = aA.y, k = aA.w;
  float z = -k * ${GAP.toFixed(2)}, s = (${D.toFixed(1)} - z) / ${D.toFixed(1)};
  float rel = (aA.z - (1.0 - (k + 0.5) / ${K.toFixed(1)})) * ${K.toFixed(1)};   // where the point sits inside its flat's slice of depth
  float zr = z + rel * ${(GAP * 0.75).toFixed(2)};   // a flat has relief of its own, so walking past it shows volume   // a flat further back is cut larger, so from the seat the print lines up
  // uH: the print's height on stage; the ground line stands on the floor, scaled round the seat's eye height.
  vec3 p = vec3((u - 0.5) * ${W.toFixed(1)} * uSc * s, ${(TOP/2).toFixed(2)} + ((1.0 - v) * uH - ${(TOP/2).toFixed(2)}) * s, zr);
  vec3 col = textureLod(uTex, vec2(u, v), 0.0).rgb;
  float lum = clamp((dot(col, vec3(0.3, 0.59, 0.11)) - uLv.x) / max(uLv.y - uLv.x, 0.05), 0.0, 1.0);   // levels per print, so a grey photograph reads like a crisp engraving
  // Wind in the leaves: dark masses high on the flats sway a little.
  // A gust travels across the print from the left, so the foliage stirs in waves; the ground and the figures stay still.
  float leaf = smoothstep(0.6, 0.2, lum) * smoothstep(0.85, 0.1, v) * (0.6 + 0.4 * fract(aS * 17.0));
  float gust = 0.55 + 0.45 * sin(uWind * 0.45 - p.x * 0.35);
  p.x += leaf * gust * (sin(uWind * 1.3 + p.x * 0.4 + p.y * 0.5) * 0.6 + sin(uWind * 3.1 + aS * 40.0) * 0.4) * 0.13;
  p.y += leaf * gust * sin(uWind * 2.3 + aS * 23.0) * 0.05;
  // Act II: the white of the tutus and veils breathes, a fine flutter in the brightest lines, as tulle stirs in the air.
  float tulle = uActMix * smoothstep(0.6, 0.95, pow(clamp((0.96 - lum) / 0.84, 0.0, 1.0), 1.25));
  p += tulle * vec3(sin(uWind * 4.1 + aS * 60.0 + p.y * 3.0) * 0.022, sin(uWind * 3.3 + aS * 41.0 + p.x * 2.0) * 0.018, sin(uWind * 2.7 + aS * 17.0) * 0.03);
  // Assembly while the visitor reads: the far flats first, the front wings last. Act I: the points come in on the wind
  // from the left, across the village, lifting and settling. Act II: they rise out of the ground, as the Wilis rise from
  // their graves at midnight, the lowest first.
  float bd = (1.0 - k / float(${K - 1})) * 0.32 + fract(aS * 7.13) * 0.22 + uSetAct * (1.0 - v) * 0.18;
  float b = ease((uBuild * 1.2 - bd) / 0.42);
  vec3 wind = p + vec3(-${W.toFixed(1)} * 1.3 - fract(aS * 3.7) * 5.0, 0.8 + sin(aS * 50.0) * 1.6, fract(aS * 11.0) * 2.0 - 1.0);
  vec3 rise = vec3(p.x + (fract(aS * 9.1) - 0.5) * 0.5, -1.2 - fract(aS * 4.3) * 2.0, p.z);
  vec3 from = mix(wind, rise, uSetAct);
  vec3 curl = vec3(0.0, sin(b * 3.14159) * (fract(aS * 5.3) - 0.3) * 0.9, 0.0) * (1.0 - uSetAct)
            + vec3(sin(b * 6.2832 + aS * 9.0) * 0.18, 0.0, 0.0) * uSetAct;   // a gust's lift; a slow sway as they rise
  p = mix(from, p, b) + curl * (1.0 - b);
  // The machinery: the front wings slide off sideways, everything else flies up; the front flats move first.
  float tk = ease((uMove - k * 0.07) / 0.72);
  float wing = smoothstep(0.18, 0.3, abs(u - 0.5)) * step(k, 1.5);
  p += mix(vec3(0.0, uH * 1.35 + 4.0, 0.0), vec3(sign(u - 0.5) * ${W.toFixed(1)} * 0.8, 0.0, 0.0), wing) * tk;
  // Dust: while a flat moves some of its points come loose and drift down in the light.
  float loose = step(aS, 0.18) * sin(3.14159 * tk);
  vec3 n = vec3(fract(aS * 131.1) - 0.5, -0.4 - fract(aS * 71.7), fract(aS * 33.3) - 0.5);
  p += n * loose * 1.6 * uDust;
  // Touch: the points round the pointer's ray give way and glow, then settle back.
  vec3 rp = p - uEye, perp = rp - uRay * dot(rp, uRay);
  float near = uTouch * smoothstep(1.1, 0.0, length(perp)) * step(0.0, dot(rp, uRay));
  p += normalize(perp + vec3(1e-4)) * near * 0.18;   // a soft give under the finger, no glow
  // Walking in: a flat the eye comes close to breaks into dust and lets it pass.
  float gapz = uEye.z - p.z;
  float pass = 1.0 - smoothstep(0.4, 2.2, gapz);
  p += n * pass * 2.5 * uWalk;
  // Dreamy cloud dispersion along all four edges: organic scalloped boundary so no flat ever ends on a straight line.
  float borderNoise =
    sin(u * 17.0 + k * 2.1) * 0.024 +
    cos(v * 15.0 - k * 1.7) * 0.024 +
    sin((u - v) * 29.0 + k * 3.3) * 0.014 +
    (fract(aS * 19.37) - 0.5) * 0.075;
  float dEdge = min(min(u, 1.0 - u), min(v, 1.0 - v)) + borderNoise;
  float fray = 1.0 - smoothstep(0.015, 0.175, dEdge);
  float fraySq = fray * fray;
  vec2 outDir = normalize(vec2(u - 0.5, 0.5 - v) + vec2(1e-4));
  vec3 cloudDir = vec3(
    outDir.x * (0.45 + 1.25 * fract(aS * 41.3)) + (fract(aS * 97.1) - 0.5) * 1.15,
    outDir.y * (0.4 + 1.15 * fract(aS * 53.7)) + (fract(aS * 61.9) - 0.4) * 0.95,
    (fract(aS * 29.3) - 0.5) * 1.45
  );
  p += cloudDir * fraySq * 1.25;
  p += vec3(sin(uWind * 0.42 + aS * 31.0), cos(uWind * 0.35 + aS * 19.0), sin(uWind * 0.29 + aS * 43.0)) * fraySq * 0.2 * uDust;
  // The proscenium masks the set: relaxed margin so dispersed cloud particles drift freely past the edge.
  vec2 f = vec2(p.x / s, ${(TOP/2).toFixed(2)} + (p.y - ${(TOP/2).toFixed(2)}) / s);
  vOut = max(abs(f.x) - ${(W/2+1.2).toFixed(2)}, max(f.y - ${(TOP+1.2).toFixed(2)}, -1.2 - f.y)) - uWalk * 50.0;   // inside the stage nothing is masked
  if (uShadow > 0.0) p += vec3(0.04, -0.03, -0.3);   // the flat's shadow on the one behind
  gl_Position = uVP * vec4(p, 1.0);
  // Camera-plane DoF: focal flat stays razor-crisp; foreground/background flats bloom into soft optical bokeh.
  float coc = uDofStrength * smoothstep(0.55, 3.0, abs(gl_Position.w - uFocusZ));
  float baseSz = clamp(uPx * uSp * uSc * s * 1.75 / gl_Position.w, 1.0, 6.0);
  // Act II moonlit ground mist slightly expands the lowest vapor grains.
  float mistY = 1.0 - smoothstep(-0.3, 3.0, p.y);
  float mistWave = 0.55 + 0.45 * sin(uWind * 0.55 + p.x * 0.42 - p.z * 0.3);
  float mist = uActMix * mistY * mistWave * uDofStrength;
  float edgeSize = 1.0 + fray * (0.45 * fract(aS * 83.1) - 0.15);
  gl_PointSize = clamp(baseSz * (1.0 + coc * 1.9 + mist * 0.55) * edgeSize, 1.0, 12.0) * (1.0 + loose);   // focal plane stays fine grains, depth planes breathe softly
  float shade = 1.0 - k * 0.07;
  float keepEdge = smoothstep(fray * 0.88, fray * 0.88 + 0.16, fract(aS * 113.7));
  float edgeAlpha = mix(1.0, keepEdge * (1.0 - fray * 0.55), smoothstep(0.0, 0.25, fray));
  float a = (1.0 - smoothstep(0.75, 1.0, tk)) * (1.0 - pass * uWalk) * step(0.05, gapz) * smoothstep(0.0, 0.35, b) * edgeAlpha;
  // After Hofmann's 1959 Giselle poster: light on black. The engraving is printed in negative, its lines in cream.
  float ink = pow(clamp((0.96 - lum) / 0.84, 0.0, 1.0), 1.25);
  // Colour as context: Act I in full daylight, warm and bright; Act II in the white of the Wilis' tutus under blue
  // moonlight, the brightest lines white, the rest sinking into blue.
  vec3 day = mix(vec3(0.95, 0.6, 0.3), vec3(1.0, 0.94, 0.8), smoothstep(0.25, 0.85, ink)) * 1.12;
  vec3 night = mix(vec3(0.4, 0.55, 1.0), vec3(0.96, 0.98, 1.0), smoothstep(0.3, 0.85, ink)) * 1.25;   // moonlight bright enough to read the photograph
  // Act I rampe a gaz: warm amber gaslight breathing up from the footlights near stage floor y.
  float footY = 1.0 - smoothstep(-0.4, 3.8, p.y);
  float footZ = 1.0 - smoothstep(0.0, 4.0, k) * 0.38;
  float rail = 0.68 + 0.32 * sin(uWind * 2.1 + p.x * 0.72) * cos(uWind * 1.3 - p.x * 0.28);
  float gas = uGaslight * (1.0 - uActMix) * footY * footZ * rail;
  vec3 gasGlow = vec3(1.0, 0.56, 0.18) * gas * (0.65 * ink + 0.08 * footY) * shade;
  // Act II: drifting lunar ground mist rising across the lower forest flats.
  vec3 moonMist = vec3(0.46, 0.64, 0.96) * mist * (0.28 * ink + 0.12 * mistY);
  vec3 cream = mix(day, night, uActMix) * ink * shade + gasGlow + moonMist + loose * vec3(0.35);
  vC = uShadow > 0.0 ? vec4(0.0, 0.0, 0.0, 0.55 * a * (1.0 - uWalk)) : vec4(cream, a);
  vR = loose;
  vDof = clamp(coc + mist * 0.35 + fray * 0.72, 0.0, 1.0);
}`;
const FF = `#version 300 es
precision mediump float;
uniform vec4 uTxt;   // the text field in device pixels (x0, y0, x1, y1): points that drift over it sink to a trace
in vec4 vC; in float vR, vOut, vDof; out vec4 o;
void main() {
  float edge = 1.0 - smoothstep(0.0, 1.4, vOut);   // the proscenium fades out, so no hard border shows on the open screen
  if (edge <= 0.0) discard;
  vec2 q = gl_PointCoord - 0.5; float r = dot(q, q) * 4.0;
  if (r > 1.0) discard;
  vec2 fc = gl_FragCoord.xy;
  float txt = smoothstep(0.0, 56.0, min(min(fc.x - uTxt.x, uTxt.z - fc.x), min(fc.y - uTxt.y, uTxt.w - fc.y)));   // a soft edge, no seam
  float sharp = 1.0 - r * r * 0.5;
  float soft = pow(max(0.0, 1.0 - r), 2.1);
  float disc = mix(mix(sharp, soft, vDof), 1.0 - r, vR);
  float dofAtten = 1.0 - vDof * 0.42;
  o = vec4(vC.rgb, vC.a * edge * mix(1.0, 0.12, txt) * disc * dofAtten);
}`;
// The theatre around the set: curtains, valance, footlights and motes in the gaslight.
const DV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; layout(location=2) in vec2 aZ;   // size, kind
uniform mat4 uVP; uniform float uPx, uT, uAct;
out vec4 vC; flat out float vK;
void main() {
  vec3 p = aP; vec4 c = aC; float sz = aZ.x;
  if (aZ.y > 1.5) {   // Act I: a leaf drifting down and swaying; Act II: a mote rising slowly through the moonlight
    float dir = mix(-0.8, 1.0, uAct);
    p.y = mod(p.y + dir * uT * (0.08 + fract(aP.x * 7.3) * 0.12), 8.0) - 0.5;
    p.x += sin(uT * mix(0.9, 0.3, uAct) + aP.z * 2.0 + aP.x) * mix(0.55, 0.3, uAct);
    p.z += sin(uT * 0.7 + aP.x * 3.0) * 0.2 * (1.0 - uAct);
    c.rgb = mix(vec3(0.95, 0.62, 0.3), vec3(0.8, 0.88, 1.0), uAct);
    sz *= mix(1.5, 1.0, uAct);
    c.a *= smoothstep(-0.5, 1.5, p.y) * (1.0 - smoothstep(6.0, 8.5, p.y));
  } else if (aZ.y > 0.5) {   // a footlight: a gas flame, flickering
    float f = 0.82 + 0.18 * sin(uT * (9.0 + fract(aP.x * 3.1) * 7.0) + aP.x * 13.0);
    sz *= f; c.rgb = mix(c.rgb, vec3(0.75, 0.8, 0.9), uAct) * f * 0.8;
  }
  gl_Position = uVP * vec4(p, 1.0);
  gl_PointSize = clamp(uPx * sz / gl_Position.w, 1.0, 64.0);
  vC = c; vK = aZ.y;
}`;
const DF = `#version 300 es
precision mediump float;
in vec4 vC; flat in float vK; out vec4 o;
void main() {
  vec2 q = gl_PointCoord - 0.5; float r = dot(q, q) * 4.0;
  if (r > 1.0) discard;
  float a = vK > 0.5 ? exp(-r * 3.5) : 1.0 - r * r * 0.4;   // flames and motes glow, cloth is solid
  o = vec4(vC.rgb * (vK > 0.5 ? a : 1.0), vC.a * a);
}`;

function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name; U[nm] = gl.getUniformLocation(p, nm); }
  return { p, U };
}
// A full-screen veil of black: while a set moves the last frames stay a moment, so it leaves a blur like the dancer's.
const QV = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`;
const QF = `#version 300 es
precision mediump float; uniform float uA; out vec4 o; void main() { o = vec4(0.0, 0.0, 0.0, uA); }`;
const PF = prog(FV, FF), PD = prog(DV, DF), PQ = prog(QV, QF);

// ---------- Matrices ----------
function persp(fy, a, n, f) { const t = 1 / Math.tan(fy / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
function look(e, c) {
  const z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
}
function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// ---------- A set: one print cut into flats ----------
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
const sets = new Map();
function getSet(pic) {
  if (!sets.has(pic)) sets.set(pic, buildSet(pic));
  return sets.get(pic);
}
async function buildSet(pic) {
  const P = PAINTINGS[pic];
  // The full-size Marigold map where it exists, the small one otherwise.
  const hq = P.src.replace(/\.webp$/, '-depth-hq.webp');
  const [im, dm] = await Promise.all([img(P.src), img(hq).catch(() => img(P.depth))]);
  const GY = Math.round(GX / P.aspect);
  // The depth map read on a small canvas at the grid size.
  const c = document.createElement('canvas'); c.width = GX; c.height = GY;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(dm, 0, 0, GX, GY);
  const dpx = x.getImageData(0, 0, GX, GY).data;
  const dv = new Float32Array(GX * GY); for (let i = 0; i < dv.length; i++) dv[i] = dpx[i * 4] / 255;
  const sorted = Float32Array.from(dv).sort(), lo = sorted[Math.floor(sorted.length * 0.02)], hi = sorted[Math.floor(sorted.length * 0.98)];
  // Each point goes to the flat its depth falls in; points are grouped by flat, backcloth first.
  const by = Array.from({ length: K }, () => []);
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
    const d = Math.min(1, Math.max(0, (dv[j * GX + i] - lo) / (hi - lo || 1)));
    const k = Math.min(K - 1, Math.floor((1 - d) * K));
    by[k].push((i + 0.5) / GX, (j + 0.5) / GY, d, k);
  }
  const ranges = [], data = [], seed = [];
  let n = 0;
  for (let k = K - 1; k >= 0; k--) {
    const a = by[k]; ranges[k] = [n, a.length / 4]; n += a.length / 4;
    for (let q = 0; q < a.length; q++) data.push(a[q]);
  }
  for (let q = 0; q < n; q++) seed.push(Math.random());
  const va = gl.createVertexArray(); gl.bindVertexArray(va);
  const b0 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b0); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  const b1 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(seed), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // The print's levels: black and white points from a small copy, so every print uses the full range of the ink.
  const lc = document.createElement('canvas'); lc.width = 256; lc.height = Math.max(1, Math.round(256 / P.aspect));
  const lx = lc.getContext('2d', { willReadFrequently: true }); lx.drawImage(im, 0, 0, lc.width, lc.height);
  const lp = lx.getImageData(0, 0, lc.width, lc.height).data, lu = new Float32Array(lp.length / 4);
  for (let i = 0; i < lu.length; i++) lu[i] = (lp[i * 4] * 0.3 + lp[i * 4 + 1] * 0.59 + lp[i * 4 + 2] * 0.11) / 255;
  lu.sort();
  const lv = [lu[Math.floor(lu.length * 0.02)], lu[Math.floor(lu.length * 0.98)]];
  const sc = Math.max(1, TOP / (W / P.aspect));   // a wide print is set larger to fill the opening; its sides go into the wings
  return { va, ranges, tex, sc, H: (W / P.aspect) * sc, act: P.act ?? (pic === 1 ? 1 : 0), dv, GY, lo, hi, lv };
}

// ---------- The theatre round the set ----------
function buildDecor() {
  const P = [], C = [], Z = [];
  const put = (x, y, z, c, sz, kind) => { P.push(x, y, z); C.push(...c); Z.push(sz, kind); };
  const half = W / 2, top = TOP + 0.4;
  // Motes in the light.
  for (let i = 0; i < 380; i++) put((Math.random() - 0.5) * W * 0.95, Math.random() * 9, -Math.random() * 6 + 0.6, [0.9, 0.88, 0.82, 0.45], 0.04, 2);
  const va = gl.createVertexArray(); gl.bindVertexArray(va);
  [[P, 3], [C, 4], [Z, 2]].forEach(([d, s], loc) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, s, gl.FLOAT, false, 0, 0); });
  gl.bindVertexArray(null);
  return { va, n: P.length / 3 };
}
const decor = buildDecor();

// ---------- State ----------
let si = 0, cur = null, out = null, curPic = -1, changeT = 0, actMix = 0, t0 = performance.now();
// The walk: 0 = in the seat, 1 = deep in the set, behind the last wing. Wheel, arrow keys, or a vertical drag on touch.
// The orbit: drag sideways to turn round the print, so the flats part like the wings of a stage (mouse: up and
// down tilts it). Points stir only under a pressed finger or button, so no ring follows the cursor.
const walk = { v: 0, t: 0 }, touch = { a: 0, on: false, nx: 0, ny: 0 }, orbit = { y: 0, p: 0, ty: 0, tp: 0 };
const hover = { x: 0, y: 0, on: false };
let lastInteract = 0;
// Three-stage cascaded filter: bell-shaped (Gaussian) impulse response with C2 slow-in/slow-out and zero overshoot.
const gaussLag = (rate) => {
  let a = 0, b = 0, c = 0;
  return (target, dt, snap = false) => {
    if (snap) { a = b = c = target; return c; }
    const k = damp(rate, dt);
    a += (target - a) * k; b += (a - b) * k; c += (b - c) * k;
    return c;
  };
};
const lagIdle = gaussLag(1.5), lagY = gaussLag(3.0), lagP = gaussLag(2.3), lagW = gaussLag(1.9);
const lagGazeY = gaussLag(1.8), lagGazeP = gaussLag(1.6);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Walking in further than KEEP brings the eye so close that only loose points show: past it the set resists, and once the
// hand lets go it springs back to KEEP, where the print still reads.
const KEEP = 0.4;
let pushed = 0;
const resist = (t) => (t > KEEP ? KEEP + (t - KEEP) * 0.45 : t);
cv.addEventListener('wheel', (e) => { lastInteract = pushed = performance.now(); walk.t = clamp(walk.t + e.deltaY * 0.0012 * (walk.t > KEEP && e.deltaY > 0 ? 0.4 : 1), 0, 1); }, { passive: true });
let drag = null;
cv.addEventListener('pointerdown', (e) => { lastInteract = performance.now(); drag = { x: e.clientX, y: e.clientY, w: walk.t, oy: orbit.ty, op: orbit.tp }; cv.setPointerCapture(e.pointerId); });
addEventListener('pointerup', () => { drag = null; touch.on = false; });
addEventListener('pointercancel', () => { drag = null; touch.on = false; });
cv.addEventListener('pointerleave', () => { hover.on = false; });
addEventListener('pointermove', (e) => {
  const nx = ((e.clientX - box.x) / box.w) * 2 - 1, ny = 1 - ((e.clientY - box.y) / box.h) * 2;
  touch.nx = nx; touch.ny = ny;
  if (e.pointerType === 'mouse') {
    const inside = e.clientX >= box.x && e.clientX <= box.x + box.w && e.clientY >= box.y && e.clientY <= box.y + box.h;
    hover.on = inside;
    if (inside) { hover.x = clamp(nx, -1, 1); hover.y = clamp(ny, -1, 1); }
  }
  if (!drag) return;
  lastInteract = performance.now();
  touch.on = true;
  orbit.ty = clamp(drag.oy - (e.clientX - drag.x) / box.w * 1.1, -0.6, 0.6);   // the print follows the hand, as it does up and down
  if (e.pointerType === 'mouse') orbit.tp = clamp(drag.op + (e.clientY - drag.y) / box.h * 0.6, -0.12, 0.3);
  else walk.t = clamp(resist(drag.w + (drag.y - e.clientY) / (innerHeight * 0.8)), 0, 1);
});
const TIN = [[0.95, 0.92, 0.84], [0.74, 0.8, 0.9]];   // cream by day, silver by night

// The text column: the scène of Gautier's libretto, the scene's title, and its notes from the main walk (js/layers.js),
// the libretto's own note first. The scène number is read from that note, so it is always the one the text cites.
const ROMAN = /\bscenes? ([IVXL]+)\b/;
function notesOf(i) {
  const L = LAYERS.filter((l) => l.scenes.includes(i));
  const rank = (l) => (l.type === 'Libretto' ? 0 : 2) + (l.scenes.length > 1 ? 1 : 0) + (ROMAN.test(l.body) || /first scene/.test(l.body) ? 0 : 4);
  return L.map((l, k) => [rank(l), k, l]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map((x) => x[2]);
}
function sceneOf(L) {
  if (!L) return '';
  const m = L.body.match(ROMAN);
  return m ? `Gautier’s libretto, scène${NB}${m[1]}` : /first scene/.test(L.body) ? `Gautier’s libretto, scène${NB}I` : '';
}
const NB = '\u00a0';
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const KIND = { Libretto: 'The libretto', History: 'History', Productions: 'On stage', Smith: 'Marian Smith', Interpretation: 'Interpretation', Another: 'From the other side' };
let cites = null;
function loadCites() {
  if (cites) return Promise.resolve(cites);
  return fetch('sources.html').then((x) => x.text()).then((html) => {
    cites = {};
    new DOMParser().parseFromString(html, 'text/html').querySelectorAll('[id]').forEach((el) => {
      const tx = el.textContent.replace(/\s+/g, ' ').trim(); cites[el.id] = tx.length > 90 ? `${tx.slice(0, 88).replace(/\s\S*$/, '')}…` : tx;
    });
    return cites;
  }).catch(() => (cites = {}));
}
// The hidden game: a click on "Act II" opens it (js/deadance.js).
$('act').addEventListener('click', () => { if ($('act').classList.contains('dd-door')) openDance(); });
$('note').addEventListener('click', (e) => { if (e.target.closest('.cl-play')) playClip(e.target.closest('.cl-video')); });
function showNote(L) {
  $('note').dataset.id = L ? L.id : '';
  $('note').innerHTML = L ? `<h2>${esc(L.title)}<small>${KIND[L.type] || ''}</small></h2><p>${esc(L.body)}</p>${clipHTML(L.video)}${L.more ? `<p class="tc-also"><a href="${esc(L.more)}">More from the&nbsp;other side&nbsp;→</a></p>` : ''}
    <ul class="tc-refs">${(L.refs || []).map((r) => `<li><a href="sources.html#${encodeURIComponent(r)}" data-ref="${esc(r)}">Source</a></li>`).join('')}</ul>` : '';
  $('more').querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === L?.id)));
  syncMarks();
  loadCites().then((c) => $('note').querySelectorAll('[data-ref]').forEach((a) => { if (c[a.dataset.ref]) a.textContent = c[a.dataset.ref]; }));
}
// Marks: each note that has a place on this print (the same anchors as the main walk, js/stage-uv.js) stands on the
// stage as a small ring at that point, at its own depth, so it turns and moves with the set. A mark opens its note.
// A fact counts as found once the visitor opens it (its star or its line in the list, here or on the walk); found
// facts stay on this device only, localStorage 'wv-found' = note ids. Nothing is sent anywhere.
let marks = [];
const FKEY = 'wv-found';   // shared with the walk (js/spots.js): a fact found there is found here too
let found = new Set();
try { found = new Set(JSON.parse(localStorage.getItem(FKEY) || '[]')); } catch (e) { /* storage unavailable */ }
function discover(L) {
  if (!L || found.has(L.id)) return;
  found.add(L.id);
  try {
    if (localStorage.getItem('wv-no-remember') !== '1') {
      JSON.parse(localStorage.getItem(FKEY) || '[]').forEach((x) => found.add(x));
      localStorage.setItem(FKEY, JSON.stringify([...found]));
    }
  } catch (e) { /* storage unavailable */ }
  for (const m of marks) if (m.id === L.id) m.el.classList.add('seen');
}
function placeMarks(set) {
  for (const m of marks) m.el.remove();
  marks = [];
  const S = SCENES[si];
  for (const L of notesOf(si)) {
    const a = STAGE_UV[L.id] || L;
    if (a.act !== S.act + 1) continue;
    const [u, v] = (a.at && a.at[si]) || a.uv;
    const gx = Math.min(GX - 1, Math.floor(u * GX)), gy = Math.min(set.GY - 1, Math.floor(v * set.GY));
    const d = Math.min(1, Math.max(0, (set.dv[gy * GX + gx] - set.lo) / (set.hi - set.lo || 1)));
    const k = Math.min(K - 1, Math.floor((1 - d) * K)), z = -k * GAP, sk = (D - z) / D;
    const rel = (d - (1 - (k + 0.5) / K)) * K;
    const p = [(u - 0.5) * W * set.sc * sk, TOP / 2 + ((1 - v) * set.H - TOP / 2) * sk, z + rel * GAP * 0.75];
    const el = document.createElement('button');
    el.type = 'button'; el.className = found.has(L.id) ? 'mk seen' : 'mk'; el.innerHTML = '<i aria-hidden="true"></i>'; el.style.setProperty('--tw', `${(-Math.random() * 3.4).toFixed(2)}s`); el.dataset.id = L.id; el.setAttribute('aria-label', `Note: ${L.title}`); el.title = L.title; if (L.id === 'marble-cross') el.dataset.cross = '';
    el.onclick = () => { showNote(L); discover(L); };
    $('marks').append(el);
    marks.push({ el, p, id: L.id });
  }
  syncMarks();
}
function syncMarks() {
  const on = $('note').dataset.id;
  for (const m of marks) m.el.setAttribute('aria-current', String(m.id === on));
}
function moveMarks(VP, show) {
  for (const m of marks) {
    const [x, y, z] = m.p, cx = VP[0] * x + VP[4] * y + VP[8] * z + VP[12], cy = VP[1] * x + VP[5] * y + VP[9] * z + VP[13], cw = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
    const sx = (cx / cw + 1) / 2 * innerWidth, sy = (1 - cy / cw) / 2 * innerHeight;
    const vis = show && cw > 0.5 && sx > box.x + 8 && sx < box.x + box.w - 8 && sy > box.y + 8 && sy < box.y + box.h - 8;
    m.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
    m.el.classList.toggle('on', vis);
    m.el.tabIndex = vis ? 0 : -1;
  }
}
function fillText() {
  const N = notesOf(si);
  $('scene').textContent = sceneOf(N[0]);
  $('more').innerHTML = N.length > 1 ? N.map((l) => `<li><button type="button" data-id="${esc(l.id)}">${esc(l.title)}</button></li>`).join('') : '';
  $('more').querySelectorAll('button').forEach((b) => {
    b.onpointerenter = b.onfocus = () => marks.forEach((m) => m.el.classList.toggle('hl', m.id === b.dataset.id));
    b.onpointerleave = b.onblur = () => marks.forEach((m) => m.el.classList.remove('hl'));
  });
  $('more').querySelectorAll('button').forEach((b) => { b.onclick = () => { const L = N.find((l) => l.id === b.dataset.id); showNote(L); discover(L); $('details').scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); }; });
  showNote(N[0]);
  $('details').scrollTop = 0;
}
$('open').onclick = () => { const o = $('details').classList.toggle('open'); $('open').setAttribute('aria-expanded', String(o)); $('open').textContent = o ? 'Close' : 'Read on'; layout(); };
async function go(n, push = false) {
  si = (n + SCENES.length) % SCENES.length;
  orbit.ty = 0; orbit.tp = 0; walk.t = 0;   // every scene opens square on, from the seat
  const S = SCENES[si];
  $('title').textContent = TITLES[si];
  $('act').textContent = S.act ? 'Act II' : 'Act I';
  $('act').classList.toggle('dd-door', !!S.act);
  document.body.classList.toggle('night', !!S.act);   // the stars' colour: warm by day, cool by night
  $('count').textContent = `${si + 1} of${NB}${SCENES.length}`;
  const last = si === SCENES.length - 1; $('next').textContent = last ? 'Start over' : 'Next →'; $('next').setAttribute('aria-label', last ? 'Start over from scene 1' : 'Next scene');
  const h = `#scene-${si + 1}`;   // a scene can be linked from the walk and kept on reload
  if (push && location.hash !== h) history.pushState(null, '', h); else history.replaceState(null, '', h);   // a step the visitor takes is a step the browser's Back can undo
  dispatchEvent(new HashChangeEvent('hashchange'));   // the site frame follows the scene (its breadcrumb and address); the own handler sees the same scene and stays
  fillText();
  requestAnimationFrame(layout);
  $('credit').textContent = `${PAINTINGS[S.pic].credit} Drawn in\u00a0points by\u00a0code, with depth estimated from the\u00a0print.`;
  if (S.pic === curPic) { if (cur) placeMarks(cur); return; }   // same print, new scene: its own marks
  curPic = S.pic;
  const next = await getSet(S.pic);
  if (curPic !== S.pic) return;
  out = cur; cur = next; placeMarks(next); changeT = calm ? CHANGE * 3 : 0; cur.build = calm ? 1 : 0; cur.act = S.act ? 1 : 0;
  $('load').hidden = true; document.documentElement.classList.add('ready');
  getSet(SCENES[(si + 1) % SCENES.length].pic); getSet(SCENES[(si - 1 + SCENES.length) % SCENES.length].pic);   // the next and previous sets wait in the flies
}
$('next').onclick = () => go(si + 1, true);
$('prev').onclick = () => go(si - 1, true);
addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(si + 1, true); if (e.key === 'ArrowLeft') go(si - 1, true); if (e.key === 'ArrowUp') { pushed = performance.now(); walk.t = Math.min(1, walk.t + 0.1); } if (e.key === 'ArrowDown') walk.t = Math.max(0, walk.t - 0.1); });

// The stage box: the eight right-hand columns in landscape, the screen under the text in portrait. The canvas itself
// covers the whole screen; the projection is shifted so the stage stands centred in the box (see frame).
const box = { x: 0, y: 0, w: 1, h: 1 }, txt = [0, 0, 0, 0];
let dpr = 1;
function layout() {
  const cs = getComputedStyle(document.documentElement);
  const g = parseFloat(cs.getPropertyValue('--gutter')) || 24, gap = parseFloat(cs.getPropertyValue('--grid-gap')) || 24;
  const d = $('details').getBoundingClientRect(), top = 64, NAV = 56;   // NAV: the row of Previous and Next under the print
  dpr = Math.min(devicePixelRatio || 1, 2);
  if (getComputedStyle($('open')).display === 'none') {   // the grid: text left, print right
    box.x = d.right + gap; box.y = top; box.w = innerWidth - box.x - g; box.h = innerHeight - top - g - NAV;
    txt.splice(0, 4, -1e5, -1e5, (d.right + gap / 2) * dpr, 1e5);
  } else if (!$('details').classList.contains('open')) {   // portrait: the print under the compact text
    box.x = 0; box.y = d.bottom + g * 0.5; box.w = innerWidth; box.h = innerHeight - box.y - NAV;
    txt.splice(0, 4, -1e5, (innerHeight - d.bottom) * dpr, 1e5, 1e5);
  } else txt.splice(0, 4, -1e5, -1e5, 1e5, 1e5);   // the note open over the print: the print sinks to a trace behind it
  box.w = Math.max(1, box.w); box.h = Math.max(1, box.h);
  Object.assign($('th-nav').style, { left: `${box.x}px`, width: `${box.w}px`, top: `${box.y + box.h}px`, height: `${NAV}px` });
}
addEventListener('resize', layout);
function size() {
  const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
}

// A full-screen overlay (the hidden game) pauses the set: no frames are drawn under it.
let paused = false;
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const isLightOptics = () => calm || window.WV_SYS?.getTier?.() === 'light' || document.documentElement.classList.contains('gfx-light');
addEventListener('wv:overlay', (e) => { const was = paused; paused = !!e.detail; if (was && !paused) { frame.last = 0; requestAnimationFrame(frame); } });
function frame(now) {
  if (paused) return;
  const t = (now - t0) / 1000;
  const dt = frame.last ? Math.min(Math.max(0, (now - frame.last) / 1000), 0.05) : 0;
  frame.last = now;
  size(); gl.viewport(0, 0, cv.width, cv.height);
  const moving = out && !calm && changeT < CHANGE * 1.4;
  if (moving) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(PQ.p); gl.uniform1f(PQ.U.uA, dt > 0 ? damp(15, dt) : 0.22); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  else { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  if (cur) {
    changeT += dt;
    actMix += ((SCENES[si].act ? 1 : 0) - actMix) * damp(0.8, dt);
    const od = damp(3, dt);
    orbit.y += (orbit.ty - orbit.y) * od; orbit.p += (orbit.tp - orbit.p) * od;
    const H = TOP, asp = box.w / box.h;
    // The seat: far enough back that the whole proscenium fits; a phone sits further back.
    const fov = 0.62, fw = (W + 0.6) / (2 * Math.tan(fov / 2) * asp * D) * 1.02, fh = (TOP + 0.8) / (2 * Math.tan(fov / 2) * D);
    // A tall box (a phone held upright) lets the print fill its height, the sides going into the wings: drag to see them.
    const fit = Math.max(1, fh, asp < 1 ? fw * 0.62 : fw), dist = D * fit;
    if (!drag && walk.t > KEEP && performance.now() - pushed > 350) walk.t += (KEEP - walk.t) * damp(calm ? 12 : 4, dt);   // the bounce back
    walk.v += (walk.t - walk.v) * damp(calm ? 12 : 2.2, dt);
    touch.a += ((touch.on && !calm ? 1 : 0) - touch.a) * damp(4, dt);
    // Slow breathing with Gaussian lag and overlapping action: yaw leads, pitch and depth follow on softer curves,
    // and the gaze target settles softly behind. Yields while the visitor drags or scrolls; off in reduced motion.
    const idleW = lagIdle(calm || drag || now - lastInteract < 2500 ? 0 : 1, dt, calm);
    const hx = !calm && hover.on && !drag ? -hover.x * 0.065 : 0;
    const hy = !calm && hover.on && !drag ? hover.y * 0.022 : 0;
    const rawY = (Math.sin(t * 0.31) * 0.145 + Math.sin(t * 0.19 + 1.2) * 0.024) * idleW + hx;
    const rawP = Math.sin(t * 0.62 - 0.85) * 0.028 * idleW + hy;
    const rawW = (0.5 - 0.5 * Math.cos(t * 0.31 - 0.55)) * 0.095 * idleW;
    const brY = lagY(calm ? 0 : rawY, dt, calm);
    const brP = lagP(calm ? 0 : rawP, dt, calm);
    const brW = lagW(calm ? 0 : rawW, dt, calm);
    const gazeY = lagGazeY(calm ? 0 : brY, dt, calm);
    const gazeP = lagGazeP(calm ? 0 : brP, dt, calm);
    const wv = ease(clamp(walk.v + brW, 0, 1));
    // Orbit round the middle of the set; walking in brings the eye towards it and past the front flats.
    const piv = [0, H * 0.5, -(K - 1) * GAP * 0.5], R = (dist - piv[2]) * (1 - wv) + 1.2 * wv;
    const yw = clamp(orbit.y + brY, -0.65, 0.65), pt = clamp(orbit.p + brP, -0.15, 0.34);
    const L = getLab(); if (L && L.setSpatial) L.setSpatial({ yaw: yw, pitch: pt, depth: wv });
    const eye = [piv[0] + Math.sin(yw) * Math.cos(pt) * R, piv[1] + Math.sin(pt) * R + 0.4 * (1 - wv), piv[2] + Math.cos(yw) * Math.cos(pt) * R];
    const at = [piv[0] - Math.sin(yw) * 6 * wv + (gazeY - brY) * 1.4, piv[1] - wv * 0.6 + (gazeP - brP) * 1.1, piv[2] - Math.cos(yw) * 6 * wv];
    // The shift: clip space scaled and moved so the frustum's window lands on the stage box, not the whole canvas.
    const SH = [box.w / innerWidth, 0, 0, 0, 0, box.h / innerHeight, 0, 0, 0, 0, 1, 0, (box.x + box.w / 2) / innerWidth * 2 - 1, 1 - (box.y + box.h / 2) / innerHeight * 2, 0, 1];
    const VP = mul(SH, mul(persp(fov, asp, 0.05, 80), look(eye, at))), px = box.h * dpr / (2 * Math.tan(fov / 2));
    // The pointer's ray, for touch.
    const fz = norm([at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]]), rx = norm(cross(fz, [0, 1, 0])), ry = cross(rx, fz), th = Math.tan(fov / 2);
    const ray = norm([0, 1, 2].map((i) => fz[i] + rx[i] * touch.nx * th * asp + ry[i] * touch.ny * th));
    const tint = TIN[0].map((a, i) => a + (TIN[1][i] - a) * actMix);
    const lightOptics = isLightOptics();
    const focusWorldZ = -GAP - wv * (GAP * 2.2) + orbit.p * 2.5;
    const focusZ = Math.max(1, dot([0 - eye[0], piv[1] - eye[1], focusWorldZ - eye[2]], fz));
    const dofStrength = lightOptics ? 0 : 1.0;
    const gasRaw = 0.62 + 0.22 * Math.sin(t * 1.35) + 0.14 * Math.sin(t * 2.91 + 1.1) + 0.10 * Math.sin(t * 4.7 + 2.6);
    const gaslight = lightOptics ? 0 : Math.max(0, gasRaw);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    // The sets: the incoming one behind, the outgoing one in front while it leaves.
    gl.useProgram(PF.p);
    gl.uniformMatrix4fv(PF.U.uVP, false, VP); gl.uniform1f(PF.U.uPx, px); gl.uniform1f(PF.U.uSp, W / GX);
    gl.uniform1f(PF.U.uWind, calm ? 0 : t); gl.uniform3fv(PF.U.uTint, tint); gl.uniform1f(PF.U.uActMix, actMix); gl.uniform1f(PF.U.uDust, calm ? 0 : 1); gl.uniform1f(PF.U.uWalk, wv); gl.uniform1f(PF.U.uTouch, touch.a); gl.uniform3fv(PF.U.uEye, eye); gl.uniform3fv(PF.U.uRay, ray); gl.uniform4fv(PF.U.uTxt, txt);
    gl.uniform1f(PF.U.uFocusZ, focusZ); gl.uniform1f(PF.U.uDofStrength, dofStrength); gl.uniform1f(PF.U.uGaslight, gaslight);
    const draw = (s, move) => {
      if (move >= 1) return;
      gl.uniform1f(PF.U.uBuild, s.build ?? 1); gl.uniform1f(PF.U.uSetAct, s.act ?? 0);
      gl.uniform2fv(PF.U.uLv, s.lv); gl.uniform1f(PF.U.uH, s.H); gl.uniform1f(PF.U.uSc, s.sc); gl.uniform1f(PF.U.uMove, move);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.uniform1i(PF.U.uTex, 0);
      gl.bindVertexArray(s.va);
      for (let k = K - 1; k >= 0; k--) {
        const [o, n] = s.ranges[k]; if (!n) continue;
        if (k < K - 1) { gl.uniform1f(PF.U.uShadow, 1); gl.drawArrays(gl.POINTS, o, n); }
        gl.uniform1f(PF.U.uShadow, 0); gl.drawArrays(gl.POINTS, o, n);
      }
    };
    const outMove = out ? ease(changeT / CHANGE) * 1.0001 : 1;
    if (changeT > CHANGE * 0.15) cur.build = Math.min(1, (cur.build ?? 1) + dt / BUILD);   // the old set clears first
    draw(cur, 0);
    if (out && !calm) { const ob = out.build; out.build = 1; draw(out, outMove); out.build = ob; }
    if (out && changeT > CHANGE * 1.6) out = null;
    moveMarks(VP, cur.build > 0.95 && wv < 0.2 && !$('details').classList.contains('open'));
    // The house: curtains, frame, footlights, motes.
    gl.useProgram(PD.p);
    gl.uniformMatrix4fv(PD.U.uVP, false, VP); gl.uniform1f(PD.U.uPx, px); gl.uniform1f(PD.U.uT, calm ? 0 : t); gl.uniform1f(PD.U.uAct, actMix);
    gl.bindVertexArray(decor.va); gl.drawArrays(gl.POINTS, 0, decor.n);
    gl.bindVertexArray(null);
  }
  requestAnimationFrame(frame);
}
if (matchMedia('(pointer: coarse)').matches) $('hint').textContent = 'Drag sideways on the print to turn round it, up to walk into it.';
layout();
// A scene link while the page is already open (Act II from the index after Act I): go there, as on load.
const follow = () => { const m = location.hash.match(/^#scene-(\d+)$/); if (m && +m[1] - 1 !== si) go(+m[1] - 1); };
addEventListener('hashchange', follow); addEventListener('popstate', follow);
go(Math.max(0, (+(location.hash.match(/^#scene-(\d+)$/) || [])[1] || 1) - 1)).catch((e) => { document.documentElement.classList.add('ready'); $('load').textContent = 'The stage could not be set: ' + e.message; });
requestAnimationFrame(frame);

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
