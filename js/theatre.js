// The theatre (comment 67e): the prints of Giselle cut into layers by their depth maps and set up on a stage as
// flats, the way a toy theatre of the 1840s stands its wings, borders and backcloth one behind the other. Every flat
// is made of points of the print itself. A change of set works like the stage machinery: the wings slide off into
// the side, the borders fly up, and the next set comes in the same way, shedding a little dust as it moves.
import { PAINTINGS, STOPS as SCENES } from './stage.js';
import { createSceneEngine } from './scene-engine.js';
import { loadPrint } from './scene-depth.js';
import { camera, clamp, dot, norm, project } from './math.js';
import { TITLES, LINES } from './scenes.js';
import { LAYERS } from './layers.js';
import { CITATIONS } from './scene-citations.js';
import { found, notePosition, remember } from './stage-uv.js';
import { clipHTML, playClip } from './clip.js';
import { getLab } from './sound-load.js';
import { openDance } from './eggs.js';

const K = 5;            // flats per set, front (0) to backcloth (K - 1)
const GAP = 1.7;        // metres between flats
const W = 10;           // width of the proscenium opening
const D = 15;           // the seat: distance of the eye from the front flat
const GX = matchMedia('(pointer: coarse)').matches ? 560 : 960;   // points across one print: dense enough to read the engraving's lines
const CHANGE = 1.1;     // seconds for a set to leave
const BUILD = 2.2;      // seconds for a set to gather out of its points while the text is read
const TOP = 7.4;        // height of the opening under the valance
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let calm = motion.matches;

const cv = document.getElementById('c');
const engine = createSceneEngine(cv, { preserveDrawingBuffer: true });
const gl = engine?.gl;
const $ = (id) => document.getElementById(id);

// ---------- Shaders ----------
const FV = `#version 300 es
layout(location=0) in vec4 aA;   // u, v, depth, seed
uniform float uFlat;
uniform mat4 uVP; uniform sampler2D uTex;
uniform float uH, uMove, uWind, uShadow, uPx, uSp, uDust, uSc, uWalk, uTouch, uBuild, uSetAct, uActMix, uFocusZ, uDofStrength, uGaslight;
uniform vec3 uEye, uRay;
uniform vec2 uLv;   // the print's own black and white points (2nd and 98th percentile of its luminance)
out vec4 vC; out float vR, vOut, vDof;
float ease(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
void main() {
  float u = aA.x, v = aA.y, k = uFlat, aS = aA.w;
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
// Act I leaves fall. In Act II the motes rise through the moonlight.
const DV = `#version 300 es
layout(location=0) in vec3 aP;
uniform mat4 uVP; uniform float uPx, uT, uAct;
out vec4 vC;
void main() {
  vec3 p = aP;
  float dir = mix(-0.8, 1.0, uAct);
  p.y = mod(p.y + dir * uT * (0.08 + fract(aP.x * 7.3) * 0.12), 8.0) - 0.5;
  p.x += sin(uT * mix(0.9, 0.3, uAct) + aP.z * 2.0 + aP.x) * mix(0.55, 0.3, uAct);
  p.z += sin(uT * 0.7 + aP.x * 3.0) * 0.2 * (1.0 - uAct);
  vC.rgb = mix(vec3(0.95, 0.62, 0.3), vec3(0.8, 0.88, 1.0), uAct);
  vC.a = 0.45 * smoothstep(-0.5, 1.5, p.y) * (1.0 - smoothstep(6.0, 8.5, p.y));
  gl_Position = uVP * vec4(p, 1.0);
  gl_PointSize = clamp(uPx * mix(0.06, 0.04, uAct) / gl_Position.w, 1.0, 64.0);
}`;
const DF = `#version 300 es
precision mediump float;
in vec4 vC; out vec4 o;
void main() {
  vec2 q = gl_PointCoord - 0.5; float r = dot(q, q) * 4.0;
  if (r > 1.0) discard;
  o = vC * exp(-r * 3.5);
}`;

// A full-screen veil of black: while a set moves the last frames stay a moment, so it leaves a blur like the dancer's.
const QV = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`;
const QF = `#version 300 es
precision mediump float; uniform float uA; out vec4 o; void main() { o = vec4(0.0, 0.0, 0.0, uA); }`;
let PF, PD, PQ, motes;
if (gl) {
  try {
    [PF, PD, PQ] = engine.programs([FV, FF], [DV, DF], [QV, QF]);
    motes = buildMotes();
  } catch { /* The notes and original print still work without shaders. */ }
}

const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// ---------- A set: one print cut into flats ----------
const sets = engine?.prints(buildSet);
function trimSets() {
  // Warm only the next print, never the end of the ballet on first entry.
  const next = cur && !isLightOptics() && !navigator.connection?.saveData ? SCENES[si + 1]?.pic : null;
  sets?.retain(next, cur?.pic, out?.pic, SCENES[si].pic);
  if (next != null) sets.get(next);
}
async function buildSet(pic) {
  const P = PAINTINGS[pic];
  // The full-size Marigold map where it exists, the small one otherwise.
  const [im, dm] = await loadPrint(P);
  const GY = Math.round(GX / P.aspect);
  // The depth map read on a small canvas at the grid size.
  const c = document.createElement('canvas'); c.width = GX; c.height = GY;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(dm, 0, 0, GX, GY);
  const dpx = x.getImageData(0, 0, GX, GY).data;
  // The map has only 256 depth levels. Count them once for both the percentiles
  // and the size of each flat, then pack the vertex buffers without growing arrays.
  const n = GX * GY, dv = new Uint8Array(n), counts = new Uint32Array(256);
  for (let i = 0; i < n; i++) { dv[i] = dpx[i * 4]; counts[dv[i]]++; }
  function percentile(fraction) {
    let rank = Math.floor(n * fraction), level = 0;
    while (rank >= counts[level]) rank -= counts[level++];
    return level;
  }
  const lo = percentile(0.02), hi = percentile(0.98);
  const depth = Float32Array.from(counts, (_, i) => clamp((i - lo) / (hi - lo || 1), 0, 1));
  const flat = Uint8Array.from(depth, (d) => Math.min(K - 1, Math.floor((1 - d) * K)));
  const sizes = new Uint32Array(K), offsets = new Uint32Array(K), ranges = [];
  counts.forEach((count, i) => { sizes[flat[i]] += count; });
  let offset = 0;
  for (let k = K - 1; k >= 0; k--) {
    offsets[k] = offset; ranges[k] = [offset, sizes[k]]; offset += sizes[k];
  }
  // All four values are in [0,1]. Normalised shorts keep the UV error below
  // 0.02 pixels on these prints. The draw call already knows the flat.
  const data = new Uint16Array(n * 4);
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
    const level = dv[j * GX + i], k = flat[level], p = offsets[k]++ * 4;
    data[p] = Math.round((i + 0.5) * 65535 / GX);
    data[p + 1] = Math.round((j + 0.5) * 65535 / GY);
    data[p + 2] = Math.round(depth[level] * 65535);
    data[p + 3] = Math.random() * 65536;
  }
  // The print's levels: black and white points from a small copy, so every print uses the full range of the ink.
  const lc = document.createElement('canvas'); lc.width = 256; lc.height = Math.max(1, Math.round(256 / P.aspect));
  const lx = lc.getContext('2d', { willReadFrequently: true }); lx.drawImage(im, 0, 0, lc.width, lc.height);
  const lp = lx.getImageData(0, 0, lc.width, lc.height).data, lu = new Float32Array(lp.length / 4);
  for (let i = 0; i < lu.length; i++) lu[i] = (lp[i * 4] * 0.3 + lp[i * 4 + 1] * 0.59 + lp[i * 4 + 2] * 0.11) / 255;
  lu.sort();
  const lv = [lu[Math.floor(lu.length * 0.02)], lu[Math.floor(lu.length * 0.98)]];
  const sc = Math.max(1, TOP / (W / P.aspect));   // a wide print is set larger to fill the opening; its sides go into the wings
  return { img: im, ...engine.geometry(data, [4]), ranges, sc, H: (W / P.aspect) * sc, dv, GY, depth, flat, lv };
}

function buildMotes() {
  const positions = new Float32Array(380 * 3);
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = (Math.random() - 0.5) * W * 0.95;
    positions[i + 1] = Math.random() * 9;
    positions[i + 2] = -Math.random() * 6 + 0.6;
  }
  return engine.geometry(positions, [3]);
}

// ---------- State ----------
let si = 0, cur = null, out = null, request = 0, changeT = 0, actMix = 0, t0 = performance.now();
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
// Walking in further than KEEP brings the eye so close that only loose points show: past it the set resists, and once the
// hand lets go it springs back to KEEP, where the print still reads.
const KEEP = 0.4;
let pushed = 0;
const resist = (t) => (t > KEEP ? KEEP + (t - KEEP) * 0.45 : t);
cv.addEventListener('wheel', (e) => { lastInteract = pushed = performance.now(); walk.t = clamp(walk.t + e.deltaY * 0.0012 * (walk.t > KEEP && e.deltaY > 0 ? 0.4 : 1), 0, 1); wake(); }, { passive: true });
let drag = null;
cv.addEventListener('pointerdown', (e) => { lastInteract = performance.now(); drag = { x: e.clientX, y: e.clientY, w: walk.t, oy: orbit.ty, op: orbit.tp }; cv.setPointerCapture(e.pointerId); });
function endDrag() { if (drag) { drag = null; touch.on = false; wake(); } }
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);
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
  wake();
  lastInteract = performance.now();
  touch.on = true;
  orbit.ty = clamp(drag.oy - (e.clientX - drag.x) / box.w * 1.1, -0.6, 0.6);   // the print follows the hand, as it does up and down
  if (e.pointerType === 'mouse') orbit.tp = clamp(drag.op + (e.clientY - drag.y) / box.h * 0.6, -0.12, 0.3);
  else walk.t = clamp(resist(drag.w + (drag.y - e.clientY) / (innerHeight * 0.8)), 0, 1);
});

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
// The hidden game: a click on "Act II" opens it (js/deadance.js).
$('act').addEventListener('click', () => { if ($('act').classList.contains('dd-door')) openDance(); });
$('note').addEventListener('click', (e) => { if (e.target.closest('.cl-play')) playClip(e.target.closest('.cl-video')); });
function showNote(L) {
  $('note').dataset.id = L ? L.id : '';
  const prefix = L && si !== Math.min(...L.scenes) ? `scene-${si + 1}-` : '';
  $('text-note').href = L ? `text.html#${prefix}layer-${L.id}` : 'text.html#layers-h';
  $('note').innerHTML = L ? `<h2>${esc(L.title)}<small>${KIND[L.type] || ''}</small></h2><p>${esc(L.body)}</p>${clipHTML(L.video)}${L.more ? `<p class="tc-also"><a href="${esc(L.more)}">More from the&nbsp;other side&nbsp;→</a></p>` : ''}
    <ul class="tc-refs">${(L.refs || []).map((r) => `<li><a href="sources.html#${encodeURIComponent(r)}" data-ref="${esc(r)}">${esc(CITATIONS[r])}</a></li>`).join('')}</ul>` : '';
  $('more').querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === L?.id)));
  syncMarks();
}
// Marks: each note that has a place on this print (the same anchors as the main walk, js/stage-uv.js) stands on the
// stage as a small ring at that point, at its own depth, so it turns and moves with the set. A mark opens its note.
// A fact counts as found once the visitor opens it (its star or its line in the list, here or on the walk); found
// facts stay on this device only, localStorage 'wv-found' = note ids. Nothing is sent anywhere.
let marks = [];
function discover(L) {
  if (!L || found.has(L.id)) return;
  remember(L.id);
  for (const m of marks) if (m.id === L.id) m.el.classList.add('seen');
}
function clearMarks() {
  for (const m of marks) m.el.remove();
  marks = [];
}
function placeMarks(set) {
  clearMarks();
  const S = SCENES[si];
  for (const L of notesOf(si)) {
    const uv = notePosition(L, si, S.act);
    if (!uv) continue;
    const [u, v] = uv;
    const gx = Math.min(GX - 1, Math.floor(u * GX)), gy = Math.min(set.GY - 1, Math.floor(v * set.GY));
    const level = set.dv[gy * GX + gx], d = set.depth[level];
    const k = set.flat[level], z = -k * GAP, sk = (D - z) / D;
    const rel = (d - (1 - (k + 0.5) / K)) * K;
    const p = [(u - 0.5) * W * set.sc * sk, TOP / 2 + ((1 - v) * set.H - TOP / 2) * sk, z + rel * GAP * 0.75];
    const el = document.createElement('button');
    el.type = 'button'; el.className = found.has(L.id) ? 'mk seen' : 'mk'; el.innerHTML = '<i aria-hidden="true"></i>'; el.style.setProperty('--tw', `${(-Math.random() * 3.4).toFixed(2)}s`); el.dataset.id = L.id; el.setAttribute('aria-label', `Note: ${L.title}`); el.title = L.title; if (L.id === 'marble-cross') el.dataset.cross = '';
    el.onclick = () => selectNote(L);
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
    const point = show && project(VP, m.p, 0.5);
    const vis = !!point && point[0] > box.x + 8 && point[0] < box.x + box.w - 8 && point[1] > box.y + 8 && point[1] < box.y + box.h - 8;
    if (vis) m.el.style.transform = `translate(${point[0].toFixed(1)}px, ${point[1].toFixed(1)}px)`;
    if (m.visible === vis) continue;
    m.visible = vis;
    m.el.classList.toggle('on', vis);
    m.el.tabIndex = vis ? 0 : -1;
  }
}
const compact = matchMedia('(max-width: 620px), (orientation: portrait) and (max-width: 820px)');
function expandNotes(open) {
  // Back can close the panel while focus is still on the note.
  if (!open && compact.matches && $('details').contains(document.activeElement)) {
    $('open').focus({ preventScroll: true });
  }
  $('marks').inert = open;
  $('details').classList.toggle('open', open);
  $('open').setAttribute('aria-expanded', String(open));
  $('open').textContent = open ? 'Close notes' : `Read notes (${$('more').childElementCount || 1})`;
  $('details').scrollTop = 0;
  layout();
}
function selectNote(note) {
  const hash = `#scene-${si + 1}/${note.id}`;
  if (location.hash !== hash) {
    history.pushState(null, '', hash);
    dispatchEvent(new Event('wv-address'));
  }
  showNote(note);
  discover(note);
  expandNotes(compact.matches);
  $('note').focus({ preventScroll: true });
  $('details').scrollTop = Math.max(0, $('note').offsetTop - $('open').offsetHeight - 8);
}
function fillText(noteId) {
  const N = notesOf(si);
  $('story').textContent = LINES[si];
  const interview = { 6: ['studio-jewel', 'Rehearsing the mad scene'], 8: ['studio-weight', 'Dancing Myrtha'] }[si];
  $('in-studio').hidden = !interview;
  if (interview) {
    $('in-studio').href = 'giselles.html#' + interview[0];
    $('in-studio').textContent = interview[1];
  }
  $('further').href = 'sources.html#reading-' + ['paris', 'readings', 'readings', 'folk', 'readings', 'routes', 'score', 'stage', 'folk', 'watch', 'versions'][si];
  $('scene').textContent = sceneOf(N[0]);
  $('more').innerHTML = N.length > 1 ? N.map((l) => `<li><button type="button" data-id="${esc(l.id)}">${esc(l.title)}</button></li>`).join('') : '';
  $('more').querySelectorAll('button').forEach((b) => {
    b.onpointerenter = b.onfocus = () => marks.forEach((m) => m.el.classList.toggle('hl', m.id === b.dataset.id));
    b.onpointerleave = b.onblur = () => marks.forEach((m) => m.el.classList.remove('hl'));
  });
  $('more').querySelectorAll('button').forEach((b) => { b.onclick = () => selectNote(N.find((l) => l.id === b.dataset.id)); });
  const linked = N.find((l) => l.id === noteId);
  showNote(linked || N[0]);
  expandNotes(!!linked && compact.matches);
}
$('open').onclick = () => expandNotes(!$('details').classList.contains('open'));
compact.addEventListener('change', () => {
  // A shared note stays in view if a desktop pane shrinks to the stacked layout.
  const selected = location.hash === `#scene-${si + 1}/${$('note').dataset.id}`;
  expandNotes(compact.matches && selected);
});
for (const [act, label] of ['Act I · The village', 'Act II · The forest'].entries()) {
  const group = document.createElement('optgroup');
  group.label = label;
  SCENES.forEach((s, i) => { if (s.act === act) group.append(new Option(`${i + 1}. ${TITLES[i]}`, String(i))); });
  $('choose').append(group);
}
$('choose').onchange = () => go(Number($('choose').value), true);
const still = $('still');
still.onerror = () => {
  if (still.hidden) return;
  still.hidden = true;
  $('hint').textContent = 'The print could not be loaded. The scene notes are still available.';
};
function showStill() {
  const picture = PAINTINGS[SCENES[si].pic];
  cur = out = null;
  sets?.retain();
  clearMarks();
  cv.style.display = 'none';
  still.src = picture.src;
  still.hidden = false;
  $('credit').textContent = picture.credit;
  $('hint').innerHTML = 'Showing the original print. <a href="text.html#layers-h">Read all the notes</a>';
  $('load').hidden = true;
  document.documentElement.classList.add('ready');
  layout();
}
cv.addEventListener('webglcontextlost', () => {
  motes = null; request++;
  showStill();
});
const hint = matchMedia('(pointer: coarse)').matches ? 'Drag sideways on the print to turn round it, up to walk into it.' : $('hint').textContent;
async function go(n, push = false, noteId) {
  const ticket = ++request;
  si = (n + SCENES.length) % SCENES.length;
  orbit.ty = 0; orbit.tp = 0; walk.t = 0;   // every scene opens square on, from the seat
  const S = SCENES[si];
  $('choose').value = String(si);
  $('title').textContent = TITLES[si];
  $('act').textContent = S.act ? 'Act II' : 'Act I';
  $('act').classList.toggle('dd-door', !!S.act);
  document.body.classList.toggle('night', !!S.act);   // the stars' colour: warm by day, cool by night
  $('count').textContent = `${si + 1} of${NB}${SCENES.length}`;
  const last = si === SCENES.length - 1; $('next').textContent = last ? 'Start over' : 'Next →'; $('next').setAttribute('aria-label', last ? 'Start over from scene 1' : 'Next scene');
  $('after-scene').hidden = !last;
  fillText(noteId);
  const h = `#scene-${si + 1}` + (noteId && $('note').dataset.id === noteId ? '/' + noteId : '');
  if (location.hash !== h) {
    if (push) history.pushState(null, '', h);
    else history.replaceState(null, '', h);
    dispatchEvent(new Event('wv-address'));
  }
  requestAnimationFrame(layout);
  if (!motes) { showStill(); return; }
  still.hidden = true;
  $('hint').textContent = hint;
  $('credit').textContent = `${PAINTINGS[S.pic].credit} Drawn in\u00a0points by\u00a0code, with depth estimated from the\u00a0print.`;
  if (S.pic === cur?.pic) { placeMarks(cur); wake(); trimSets(); return; }
  clearMarks();   // the new text is already visible while its print loads
  const next = await sets.get(S.pic);
  if (ticket !== request) return;
  if (!next) { showStill(); return; }
  cv.style.display = '';
  out = calm ? null : cur; cur = next; placeMarks(next); changeT = calm ? CHANGE * 3 : 0; cur.build = calm ? 1 : 0; cur.act = S.act ? 1 : 0;
  $('load').hidden = true; document.documentElement.classList.add('ready');
  wake();
  trimSets();
}
$('next').onclick = () => go(si + 1, true);
$('prev').onclick = () => go(si - 1, true);
addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('[aria-modal="true"]:not([hidden])')) return;
  if (e.target.closest?.('select, input, textarea, [contenteditable]')) return;
  if (e.key === 'Escape' && $('details').classList.contains('open')) {
    expandNotes(false);
    $('open').focus();
    return;
  }
  if (e.key === 'ArrowRight') go(si + 1, true);
  if (e.key === 'ArrowLeft') go(si - 1, true);
  if ($('details').contains(e.target)) return;
  if (e.key === 'ArrowUp') { pushed = performance.now(); walk.t = Math.min(1, walk.t + 0.1); wake(); }
  if (e.key === 'ArrowDown') { walk.t = Math.max(0, walk.t - 0.1); wake(); }
});

// The stage box: the eight right-hand columns on wide screens, below the text on smaller screens. The canvas itself
// covers the whole screen; the projection is shifted so the stage stands centred in the box (see frame).
const box = { x: 0, y: 0, w: 1, h: 1 }, txt = [0, 0, 0, 0];
let dpr = 1;
function layout() {
  const cs = getComputedStyle(document.documentElement);
  const g = parseFloat(cs.getPropertyValue('--gutter')) || 24, gap = parseFloat(cs.getPropertyValue('--grid-gap')) || 24;
  const d = $('details').getBoundingClientRect(), top = d.top, NAV = $('th-nav').offsetHeight;
  dpr = Math.min(devicePixelRatio || 1, isLightOptics() ? 1 : 2);
  if (getComputedStyle($('open')).display === 'none') {   // the grid: text left, print right
    box.x = d.right + gap; box.y = top; box.w = innerWidth - box.x - g; box.h = innerHeight - top - g - NAV;
    txt.splice(0, 4, -1e5, -1e5, (d.right + gap / 2) * dpr + 56, 1e5);   // the soft edge (56 device pixels) lies outside the words
  } else if (!$('details').classList.contains('open')) {   // stacked: the print under the compact text
    box.x = 0; box.y = d.bottom + g * 0.5; box.w = innerWidth; box.h = innerHeight - box.y - NAV;
    txt.splice(0, 4, -1e5, (innerHeight - d.bottom) * dpr - 56, 1e5, 1e5);
  } else {
    box.x = 0; box.y = top; box.w = innerWidth; box.h = innerHeight - top - NAV;
    txt.splice(0, 4, -1e5, -1e5, 1e5, 1e5);
  }
  box.w = Math.max(1, box.w); box.h = Math.max(1, box.h);
  if (!still.hidden) Object.assign(still.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' });
  Object.assign($('th-nav').style, { left: `${box.x}px`, width: `${box.w}px`, top: `${box.y + box.h}px` });
  wake();
}
addEventListener('resize', layout);
new ResizeObserver(layout).observe($('details'));
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const isLightOptics = () => calm || window.WV_SYS?.getTier?.() === 'light' || document.documentElement.classList.contains('gfx-light');
const wake = engine?.loop(frame, 0.05) ?? (() => {});
addEventListener('wv:tier-change', layout);
motion.addEventListener('change', () => { calm = motion.matches; layout(); });
// The site frame owns the graphics preference. Standalone pages can run without it.
let performanceProbe;
try { performanceProbe = window.parent.WV_SYS; } catch { /* embedded elsewhere */ }
function frame(now, dt) {
  if (!cur || $('details').classList.contains('open')) return;
  const lightOptics = isLightOptics();
  if (!lightOptics && gl) performanceProbe?.sampleFrame?.(now);
  if (lightOptics) actMix = SCENES[si].act ? 1 : 0;
  if (calm) { cur.build = 1; touch.a = 0; }
  if (out && (calm || changeT > CHANGE * 1.6)) { out = null; trimSets(); }
  const t = (now - t0) / 1000;
  engine.resize(Math.round(innerWidth * dpr), Math.round(innerHeight * dpr));
  gl.viewport(0, 0, cv.width, cv.height);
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
    const idleW = lagIdle(lightOptics || drag || now - lastInteract < 2500 ? 0 : 1, dt, lightOptics);
    const hx = !lightOptics && hover.on && !drag ? -hover.x * 0.065 : 0;
    const hy = !lightOptics && hover.on && !drag ? hover.y * 0.022 : 0;
    const rawY = (Math.sin(t * 0.31) * 0.145 + Math.sin(t * 0.19 + 1.2) * 0.024) * idleW + hx;
    const rawP = Math.sin(t * 0.62 - 0.85) * 0.028 * idleW + hy;
    const rawW = (0.5 - 0.5 * Math.cos(t * 0.31 - 0.55)) * 0.095 * idleW;
    const brY = lagY(rawY, dt, lightOptics);
    const brP = lagP(rawP, dt, lightOptics);
    const brW = lagW(rawW, dt, lightOptics);
    const gazeY = lagGazeY(brY, dt, lightOptics);
    const gazeP = lagGazeP(brP, dt, lightOptics);
    const wv = ease(clamp(walk.v + brW, 0, 1));
    // Orbit round the middle of the set; walking in brings the eye towards it and past the front flats.
    const piv = [0, H * 0.5, -(K - 1) * GAP * 0.5], R = (dist - piv[2]) * (1 - wv) + 1.2 * wv;
    const yw = clamp(orbit.y + brY, -0.65, 0.65), pt = clamp(orbit.p + brP, -0.15, 0.34);
    const L = getLab(); if (L && L.setSpatial) L.setSpatial({ yaw: yw, pitch: pt, depth: wv });
    const eye = [piv[0] + Math.sin(yw) * Math.cos(pt) * R, piv[1] + Math.sin(pt) * R + 0.4 * (1 - wv), piv[2] + Math.cos(yw) * Math.cos(pt) * R];
    const at = [piv[0] - Math.sin(yw) * 6 * wv + (gazeY - brY) * 1.4, piv[1] - wv * 0.6 + (gazeP - brP) * 1.1, piv[2] - Math.cos(yw) * 6 * wv];
    // The shift: clip space scaled and moved so the frustum's window lands on the stage box, not the whole canvas.
    const SH = [box.w / innerWidth, 0, 0, 0, 0, box.h / innerHeight, 0, 0, 0, 0, 1, 0, (box.x + box.w / 2) / innerWidth * 2 - 1, 1 - (box.y + box.h / 2) / innerHeight * 2, 0, 1];
    const { vp: VP, forward: fz, right: rx, up: ry } = camera(eye, at, fov, asp, 0.05, 80, 0, SH), px = box.h * dpr / (2 * Math.tan(fov / 2));
    // The pointer's ray, for touch.
    const th = Math.tan(fov / 2);
    const ray = norm([0, 1, 2].map((i) => fz[i] + rx[i] * touch.nx * th * asp + ry[i] * touch.ny * th));
    const focusWorldZ = -GAP - wv * (GAP * 2.2) + orbit.p * 2.5;
    const focusZ = Math.max(1, dot([0 - eye[0], piv[1] - eye[1], focusWorldZ - eye[2]], fz));
    const dofStrength = lightOptics ? 0 : 1.0;
    const gasRaw = 0.62 + 0.22 * Math.sin(t * 1.35) + 0.14 * Math.sin(t * 2.91 + 1.1) + 0.10 * Math.sin(t * 4.7 + 2.6);
    const gaslight = lightOptics ? 0 : Math.max(0, gasRaw);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    // The sets: the incoming one behind, the outgoing one in front while it leaves.
    gl.useProgram(PF.p);
    gl.uniformMatrix4fv(PF.U.uVP, false, VP); gl.uniform1f(PF.U.uPx, px); gl.uniform1f(PF.U.uSp, W / GX);
    gl.uniform1f(PF.U.uWind, calm ? 0 : t); gl.uniform1f(PF.U.uActMix, actMix); gl.uniform1f(PF.U.uDust, calm ? 0 : 1); gl.uniform1f(PF.U.uWalk, wv); gl.uniform1f(PF.U.uTouch, touch.a); gl.uniform3fv(PF.U.uEye, eye); gl.uniform3fv(PF.U.uRay, ray); gl.uniform4fv(PF.U.uTxt, txt);
    gl.uniform1f(PF.U.uFocusZ, focusZ); gl.uniform1f(PF.U.uDofStrength, dofStrength); gl.uniform1f(PF.U.uGaslight, gaslight);
    const draw = (s, move) => {
      if (move >= 1) return;
      gl.uniform1f(PF.U.uBuild, s.build ?? 1); gl.uniform1f(PF.U.uSetAct, s.act ?? 0);
      gl.uniform2fv(PF.U.uLv, s.lv); gl.uniform1f(PF.U.uH, s.H); gl.uniform1f(PF.U.uSc, s.sc); gl.uniform1f(PF.U.uMove, move);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.uniform1i(PF.U.uTex, 0);
      gl.bindVertexArray(s.va);
      for (let k = K - 1; k >= 0; k--) {
        const [o, n] = s.ranges[k]; if (!n) continue;
        gl.uniform1f(PF.U.uFlat, k);
        if (k < K - 1) { gl.uniform1f(PF.U.uShadow, 1); gl.drawArrays(gl.POINTS, o, n); }
        gl.uniform1f(PF.U.uShadow, 0); gl.drawArrays(gl.POINTS, o, n);
      }
    };
    const outMove = out ? ease(changeT / CHANGE) * 1.0001 : 1;
    if (changeT > CHANGE * 0.15) cur.build = Math.min(1, (cur.build ?? 1) + dt / BUILD);   // the old set clears first
    draw(cur, 0);
    if (out && !calm) { const ob = out.build; out.build = 1; draw(out, outMove); out.build = ob; }
    moveMarks(VP, cur.build > 0.95 && wv < 0.2 && !$('details').classList.contains('open'));
    gl.useProgram(PD.p);
    gl.uniformMatrix4fv(PD.U.uVP, false, VP); gl.uniform1f(PD.U.uPx, px); gl.uniform1f(PD.U.uT, calm ? 0 : t); gl.uniform1f(PD.U.uAct, actMix);
    gl.bindVertexArray(motes.va); gl.drawArrays(gl.POINTS, 0, motes.n);
    gl.bindVertexArray(null);
  }
  // With the idle effects off the preserved canvas needs no further work at rest.
  return !lightOptics || cur.build < 1 || out || touch.a > 0.001 ||
      Math.abs(orbit.y - orbit.ty) + Math.abs(orbit.p - orbit.tp) + Math.abs(walk.v - walk.t) > 0.0001 ||
      (!drag && walk.t > KEEP + 0.0001);
}
layout();
// A scene link while the page is already open (Act II from the index after Act I): go there, as on load.
function follow() {
  const match = location.hash.match(/^#scene-(\d+)(?:\/([\w-]+))?$/);
  if (!match && $('note').dataset.id) return;
  const index = clamp(Number(match?.[1] || 1), 1, SCENES.length) - 1;
  const note = match?.[2];
  if (index !== si || !$('note').dataset.id) go(index, false, note);
  else {
    // The first note and the scene share a default id, but only a note address opens the panel.
    const linked = notesOf(si).find((item) => item.id === note);
    if ($('note').dataset.id !== (linked || notesOf(si)[0]).id) fillText(note);
    else expandNotes(!!linked && compact.matches);
  }
}
// Give the skip link its usual focus behaviour while keeping the scene shareable.
document.querySelector('.skip[href="#details"]').addEventListener('click', (e) => {
  e.preventDefault();
  $('details').focus();
});
addEventListener('hashchange', follow);
follow();

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
