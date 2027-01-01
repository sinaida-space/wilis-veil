// The theatre (comment 67e): the prints of Giselle cut into layers by their depth maps and set up on a stage as
// flats, the way a toy theatre of the 1840s stands its wings, borders and backcloth one behind the other. Every flat
// is made of points of the print itself. A change of set works like the stage machinery: the wings slide off into
// the side, the borders fly up, and the next set comes in the same way, shedding a little dust as it moves.
import { nextLight } from './next-light.js';
import { posterTitle } from './title.js';
import { developer, stirrer } from './film.js';
import { glide } from './glide.js';
import { PAINTINGS, STOPS as SCENES } from './stage.js';
import { createSceneEngine } from './scene-engine.js';
import { loadPrint } from './scene-depth.js';
import { camera, clamp, dot, lerp, norm, project } from './math.js';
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
uniform float uH, uMove, uWind, uShadow, uPx, uSp, uDust, uSc, uWalk, uTouch, uBuild, uSetAct, uActMix, uDawn, uFocusZ, uDofStrength, uGaslight;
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
  // Tender palette: Act I soft warm white, Act II cool silver, dawn neutral white, passing through white between temperatures.
  vec3 day = mix(vec3(0.96, 0.84, 0.72), vec3(1.0, 0.97, 0.92), smoothstep(0.25, 0.85, ink)) * 1.08;
  vec3 night = mix(vec3(0.84, 0.88, 0.95), vec3(0.98, 0.985, 1.0), smoothstep(0.3, 0.85, ink)) * 1.15;
  vec3 dawn = mix(night, vec3(0.97, 0.97, 0.99) * 1.12, uDawn);
  float midW = 4.0 * uActMix * (1.0 - uActMix);
  vec3 baseTone = mix(mix(day, dawn, uActMix), vec3(1.0, 0.99, 0.98) * 1.1, midW * 0.65);
  // Act I rampe a gaz: soft warm breathing up from the footlights near stage floor y.
  float footY = 1.0 - smoothstep(-0.4, 3.8, p.y);
  float footZ = 1.0 - smoothstep(0.0, 4.0, k) * 0.38;
  float rail = 0.68 + 0.32 * sin(uWind * 2.1 + p.x * 0.72) * cos(uWind * 1.3 - p.x * 0.28);
  float gas = uGaslight * (1.0 - uActMix) * footY * footZ * rail;
  vec3 gasGlow = vec3(1.0, 0.86, 0.68) * gas * (0.45 * ink + 0.06 * footY) * shade;
  // Act II: drifting lunar ground mist rising across the lower forest flats.
  vec3 moonMist = vec3(0.86, 0.9, 0.96) * mist * (1.0 - uDawn * 0.6) * (0.24 * ink + 0.1 * mistY);
  vec3 cream = baseTone * ink * shade + gasGlow + moonMist + loose * vec3(0.3);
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
  vC.rgb = mix(vec3(0.96, 0.88, 0.78), vec3(0.84, 0.89, 0.96), uAct);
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
let PF, PD, PQ, motes, film;
const stir = stirrer();
if (gl) {
  try {
    [PF, PD, PQ] = engine.programs([FV, FF], [DV, DF], [QV, QF]);
    motes = buildMotes(); film = developer(gl);
  } catch { /* The notes and original print still work without shaders. */ }
}

const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

const yieldMain = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));
const idleWakers = new Set();
const flushIdle = () => { for (const w of [...idleWakers]) w(); };
function idleSlice() {
  if (typeof requestIdleCallback !== 'function') return yieldMain();
  return new Promise((r) => {
    const done = () => { idleWakers.delete(wake); r(); };
    const id = requestIdleCallback(done, { timeout: 120 });
    const wake = () => { cancelIdleCallback(id); done(); };
    idleWakers.add(wake);
  });
}
const afterFrame = () => (document.hidden
  ? yieldMain()
  : new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))));
const pauseFor = (pic) => (pic === SCENES[si].pic ? yieldMain() : idleSlice());

// ---------- A set: one print cut into flats ----------
const sets = engine?.prints(buildSet);
const kept = new Set(), picGen = Object.create(null);
let warmTicket = 0;
function neighbourPics() {
  if (!cur || isLightOptics() || navigator.connection?.saveData) return [];
  const list = [];
  for (const idx of [si + 1, si - 1]) {
    const p = SCENES[idx]?.pic;
    if (p != null && p !== cur.pic && !list.includes(p)) list.push(p);
  }
  return list;
}
function syncRetain(extra = []) {
  const nextKept = new Set();
  for (const p of [cur?.pic, out?.pic, SCENES[si].pic, ...extra]) if (p != null) nextKept.add(p);
  for (const p of kept) if (!nextKept.has(p)) picGen[p] = (picGen[p] || 0) + 1;
  kept.clear();
  for (const p of nextKept) kept.add(p);
  sets?.retain(...kept);
}
function trimSets() {
  // Prepare only the scene on screen at once; warm adjacent prints after the first frame in idle slices.
  const list = neighbourPics();
  syncRetain(list);
  const id = ++warmTicket;
  const todo = list.filter((p) => !sets?.ready[p]);
  if (!todo.length) return;
  scheduleWarm(id, todo);
}
async function scheduleWarm(id, list) {
  await afterFrame();
  for (const pic of list) {
    if (id !== warmTicket || !kept.has(pic) || gl?.isContextLost()) return;
    await idleSlice();
    if (id !== warmTicket || !kept.has(pic) || gl?.isContextLost()) return;
    if (sets?.ready[pic]) continue;
    await sets?.get(pic);
  }
}
async function buildSet(pic) {
  const myGen = picGen[pic] || 0;
  const alive = () => kept.has(pic) && (picGen[pic] || 0) === myGen && !gl?.isContextLost();
  const P = PAINTINGS[pic];
  // The full-size Marigold map where it exists, the small one otherwise.
  const [im, dm] = await loadPrint(P);
  await Promise.all([im.decode?.().catch(() => {}), dm.decode?.().catch(() => {})]);
  await pauseFor(pic);
  if (!alive()) throw new Error('evicted');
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
  const depth16 = Uint16Array.from(depth, (d) => Math.round(d * 65535));
  const invX = 65535 / GX, invY = 65535 / GY;
  const rowsPerSlice = Math.max(16, Math.floor(40000 / GX));
  for (let j0 = 0; j0 < GY; j0 += rowsPerSlice) {
    await pauseFor(pic);
    if (!alive()) throw new Error('evicted');
    const j1 = Math.min(GY, j0 + rowsPerSlice);
    for (let j = j0; j < j1; j++) {
      const v = Math.round((j + 0.5) * invY), row = j * GX;
      for (let i = 0; i < GX; i++) {
        const level = dv[row + i], k = flat[level], p = offsets[k]++ * 4;
        data[p] = Math.round((i + 0.5) * invX);
        data[p + 1] = v;
        data[p + 2] = depth16[level];
        data[p + 3] = Math.random() * 65536;
      }
    }
  }
  await pauseFor(pic);
  if (!alive()) throw new Error('evicted');
  // The print's levels: black and white points from a small copy, so every print uses the full range of the ink.
  const lc = document.createElement('canvas'); lc.width = 256; lc.height = Math.max(1, Math.round(256 / P.aspect));
  const lx = lc.getContext('2d', { willReadFrequently: true }); lx.drawImage(im, 0, 0, lc.width, lc.height);
  const lp = lx.getImageData(0, 0, lc.width, lc.height).data, lu = new Float32Array(lp.length / 4);
  for (let i = 0; i < lu.length; i++) lu[i] = (lp[i * 4] * 0.3 + lp[i * 4 + 1] * 0.59 + lp[i * 4 + 2] * 0.11) / 255;
  lu.sort();
  const lv = [lu[Math.floor(lu.length * 0.02)], lu[Math.floor(lu.length * 0.98)]];
  await pauseFor(pic);
  if (!alive()) throw new Error('evicted');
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
const stageEl = $('stage'), stickyEl = $('stage-sticky'), canvasSlot = $('canvas-slot'), notesDetails = $('notes-disclosure');
let si = 0, cur = null, out = null, request = 0, changeT = 0, actMix = 0, dawnMix = 0, t0 = performance.now();
// Native document scroll drives print depth (walk.t) and scene cues; horizontal drag turns round the print.
const walk = { v: 0, t: 0, yaw: 0, y: 0, d: 0 }, glideIn = glide(4), glideRound = glide(4), glideDawn = glide(4), touch = { a: 0, on: false, nx: 0, ny: 0 }, orbit = { y: 0, p: 0, ty: 0, tp: 0 };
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

// Map native vertical scroll across the sticky stage runway (0..1) to each scene's depth and dawn cue.
function stageProgress() {
  if (!stageEl || calm) return 0;
  const travel = stageEl.offsetHeight - stickyEl.offsetHeight;
  if (travel <= 1) return 0;
  return clamp(-stageEl.getBoundingClientRect().top / travel, 0, 1);
}
function sceneScrollCue(p) {
  if (calm) return { depth: 0, yaw: 0, dawn: si === 10 ? 1 : 0 };
  // The way down is a way in, and it bends: first to one side of the print, then across to the other.
  const bend = Math.sin(p * Math.PI * 1.5) * (si & 1 ? 1 : -1);
  if (si === 7) return { depth: lerp(0.62, 0.06, p), yaw: 0.34 * (1 - p) * Math.cos(p * Math.PI), dawn: 0 };   // Scene 8: start among the trees by the grave
  if (si === 10) return { depth: lerp(0.62, 0, p), yaw: -0.34 * (1 - p) * Math.cos(p * Math.PI), dawn: p };    // Scene 11: withdraw at dawn to reveal the whole print
  return { depth: lerp(0, si === 2 ? 0.46 : 0.4, p), yaw: 0.2 * bend, dawn: 0 };
}
function syncScrollDepth() {
  const cue = sceneScrollCue(stageProgress());
  walk.t = cue.depth; walk.y = cue.yaw; walk.d = cue.dawn;
  const stageBottom = stageEl ? stageEl.getBoundingClientRect().bottom : 0;
  document.documentElement.classList.toggle('th-down', stageBottom < stickyEl.offsetHeight - 24);   // once the stage moves, the bar gets its ground
  if (stageBottom > 0) wake();
}

let drag = null;
cv.addEventListener('pointerdown', (e) => {
  lastInteract = performance.now();
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, oy: orbit.ty, op: orbit.tp, type: e.pointerType, locked: e.pointerType === 'mouse' };
  if (e.pointerType === 'mouse') cv.setPointerCapture(e.pointerId);
});
function endDrag() { if (drag) { drag = null; touch.on = false; wake(); } }
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);
cv.addEventListener('pointerleave', () => { hover.on = false; });
addEventListener('pointermove', (e) => {
  const cr = cv.getBoundingClientRect();
  const lx = e.clientX - cr.left, ly = e.clientY - cr.top;
  const nx = ((lx - box.x) / box.w) * 2 - 1, ny = 1 - ((ly - box.y) / box.h) * 2;
  touch.nx = nx; touch.ny = ny;
  if (e.pointerType === 'mouse') {
    const inside = lx >= box.x && lx <= box.x + box.w && ly >= box.y && ly <= box.y + box.h;
    hover.on = inside;
    if (inside) { hover.x = clamp(nx, -1, 1); hover.y = clamp(ny, -1, 1); }
  }
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.locked) {
    if (Math.hypot(dx, dy) < 8) return;
    // Vertical touch gestures belong to native page scroll; only horizontal drags turn the print.
    if (Math.abs(dy) >= Math.abs(dx)) { drag = null; return; }
    drag.locked = true;
    try { cv.setPointerCapture(e.pointerId); } catch { /* pointer ended */ }
  }
  wake();
  lastInteract = performance.now();
  touch.on = true;
  orbit.ty = clamp(drag.oy - dx / box.w * 1.1, -0.6, 0.6);
  if (e.pointerType === 'mouse') orbit.tp = clamp(drag.op + dy / box.h * 0.6, -0.12, 0.3);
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
// Open any closed ancestor <details> when a link or fragment targets an element inside it.
function openAncestors(el) {
  for (let p = el?.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
}
// The hidden game: a click on "Act II" opens it (js/deadance.js).
$('act').addEventListener('click', () => { if ($('act').classList.contains('dd-door')) openDance(); });
$('note').addEventListener('click', (e) => { if (e.target.closest('.cl-play')) playClip(e.target.closest('.cl-video')); });
function showNote(L) {
  $('note').dataset.id = L ? L.id : '';
  const prefix = L && si !== Math.min(...L.scenes) ? `scene-${si + 1}-` : '';
  $('text-note').href = L ? `text.html#${prefix}layer-${L.id}` : 'text.html#layers-h';
  $('note').innerHTML = L ? `<h2>${esc(L.title)}<small>${KIND[L.type] || ''}</small></h2><p>${esc(L.body)}</p>${clipHTML(L.video)}${L.more ? `<p class="tc-also"><a href="${esc(L.more)}">More from the&nbsp;other side</a></p>` : ''}
    <ul class="tc-refs">${(L.refs || []).map((r) => `<li><a href="sources.html#${encodeURIComponent(r)}" data-ref="${esc(r)}">${esc(CITATIONS[r])}</a></li>`).join('')}</ul>` : '';
  $('more').querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === L?.id)));
  syncMarks();
}
// Marks: each note that has a place on this print (the same anchors as the main walk, js/stage-uv.js) stands on the
// stage as a small star at that point, at its own depth, so it turns and moves with the set. A mark opens its note.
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
    el.type = 'button'; el.className = found.has(L.id) ? 'mk seen' : 'mk'; el.innerHTML = '<i aria-hidden="true"></i><span aria-hidden="true"></span>'; el.lastChild.textContent = L.title; el.style.setProperty('--tw', `${(-Math.random() * 3.4).toFixed(2)}s`); el.dataset.id = L.id; el.setAttribute('aria-label', `Note: ${L.title}`); if (L.id === 'marble-cross') el.dataset.cross = '';
    el.onclick = () => selectNote(L);
    $('marks').append(el);
    marks.push({ el, p, id: L.id });
  }
  syncMarks();
  $('lights').textContent = marks.length ? `Each light on${NB}the${NB}print opens a${NB}fact.` : '';
}
function syncMarks() {
  const on = $('note').dataset.id;
  for (const m of marks) m.el.setAttribute('aria-current', String(m.id === on));
}
let stageW = innerWidth, stageH = innerHeight;
function moveMarks(VP, show) {
  const sx = stageW / Math.max(1, innerWidth), sy = stageH / Math.max(1, innerHeight);
  for (const m of marks) {
    const raw = show && project(VP, m.p, 0.5);
    const point = raw ? [raw[0] * sx, raw[1] * sy] : null;
    const vis = !!point && point[0] > box.x + 8 && point[0] < box.x + box.w - 8 && point[1] > box.y + 8 && point[1] < box.y + box.h - 8;
    if (vis) m.el.style.transform = `translate(${point[0].toFixed(1)}px, ${point[1].toFixed(1)}px)`;
    if (vis) m.el.classList.toggle('left', point[0] > box.x + box.w * 0.6);
    if (m.visible === vis) continue;
    m.visible = vis;
    m.el.classList.toggle('on', vis);
    m.el.tabIndex = vis ? 0 : -1;
  }
}
function selectNote(note, reveal = true) {
  const hash = `#scene-${si + 1}/${note.id}`;
  if (location.hash !== hash) {
    history.pushState(null, '', hash);
    dispatchEvent(new Event('wv-address'));
  }
  showNote(note);
  discover(note);
  if (notesDetails) notesDetails.open = true;
  if (reveal) {
    $('note').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    $('note').focus({ preventScroll: true });
  }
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
  $('notes-jump').textContent = N.length > 1 ? `All ${N.length}${NB}notes` : `Read the${NB}note`;
  $('more').innerHTML = N.length > 1 ? N.map((l) => `<li><button type="button" data-id="${esc(l.id)}">${esc(l.title)}</button></li>`).join('') : '';
  $('more').querySelectorAll('button').forEach((b) => {
    b.onpointerenter = b.onfocus = () => marks.forEach((m) => m.el.classList.toggle('hl', m.id === b.dataset.id));
    b.onpointerleave = b.onblur = () => marks.forEach((m) => m.el.classList.remove('hl'));
  });
  $('more').querySelectorAll('button').forEach((b) => { b.onclick = () => selectNote(N.find((l) => l.id === b.dataset.id), false); });
  const linked = N.find((l) => l.id === noteId);
  showNote(linked || N[0]);
  if (notesDetails) notesDetails.open = !!linked;
  if (linked) {
    requestAnimationFrame(() => {
      $('note').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
      $('note').focus({ preventScroll: true });
    });
  }
}
$('notes-jump')?.addEventListener('click', (e) => {
  if (!notesDetails) return;
  e.preventDefault();
  notesDetails.open = true;
  notesDetails.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  $('open')?.focus({ preventScroll: true });
});
$('back')?.addEventListener('click', () => {
  $('canvas-slot').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  $('details').focus({ preventScroll: true });
});
notesDetails?.addEventListener('toggle', () => wake());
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
  $('hint').textContent = 'The print could not be loaded. The scene notes are still available below.';
};
function setCredit(text) {
  $('credit').textContent = text;
  const mob = $('credit-mobile');
  if (mob) mob.textContent = text;
}
function showStill() {
  const picture = PAINTINGS[SCENES[si].pic];
  cur = out = null;
  warmTicket++;
  flushIdle();
  for (const p of kept) picGen[p] = (picGen[p] || 0) + 1;
  kept.clear();
  sets?.retain();
  clearMarks();
  cv.style.display = 'none';
  still.src = picture.src;
  still.hidden = false;
  setCredit(picture.credit);
  $('hint').innerHTML = 'Showing the original print. <a href="text.html#layers-h">Read all the&nbsp;notes</a>';
  $('load').hidden = true;
  document.documentElement.classList.add('ready');
  layout();
}
cv.addEventListener('webglcontextlost', () => {
  motes = null; request++;
  showStill();
});
const hint = matchMedia('(pointer: coarse)').matches ? `Drag sideways to${NB}turn the${NB}print.` : $('hint').textContent;
let heading = null;
const lamp = nextLight($('next'));   // the light that shows the way on
async function go(n, push = false, noteId) {
  const ticket = ++request;
  if (push) scrollTo({ top: 0, behavior: 'instant' });   // a scene always opens at its beginning
  si = clamp(n, 0, SCENES.length - 1);
  orbit.ty = 0; orbit.tp = 0;
  const initial = sceneScrollCue(push ? 0 : stageProgress());
  walk.t = initial.depth; walk.y = initial.yaw; walk.d = initial.dawn;
  dawnMix = initial.dawn;
  const S = SCENES[si];
  $('choose').value = String(si);
  if (heading) heading.set(TITLES[si], S.act ? 220 : 800);
  else { $('title').textContent = TITLES[si]; heading = posterTitle($('title'), { weight: S.act ? 220 : 800, onfit: () => requestAnimationFrame(layout) }); }
  $('act').textContent = S.act ? 'Act\u00a0II' : 'Act\u00a0I';
  $('act').classList.toggle('dd-door', !!S.act);
  document.body.classList.toggle('night', !!S.act);
  const last = si === SCENES.length - 1, name = (i) => `${SCENES[i].act !== S.act ? `Act${NB}${SCENES[i].act ? 'II' : 'I'}. ` : ''}${TITLES[i]}`;
  const back = si ? name(si - 1) : 'The record sleeve', on = last ? 'One gesture, two centuries' : name(si + 1), whole = (s) => s.replace(/ (\S+)$/, `${NB}$1`);
  $('place').textContent = `Act${NB}${S.act ? 'II' : 'I'}, scene${NB}${si + 1} of${NB}${SCENES.length}`;
  $('prev').setAttribute('aria-label', `Previous: ${back}`); $('prev').title = back;
  $('next').innerHTML = `<span class="nx-w">Next<span class="vh">: </span></span><span class="nx-t">${whole(on)}</span>`;
  $('next').classList.toggle('nx-long', on.length > 21);
  $('next').dataset.light = SCENES[Math.min(si + 1, SCENES.length - 1)].act ? 'veil' : 'light';
  lamp.set($('next').dataset.light);
  $('after-scene').hidden = !last;
  // The large links at the end follow the story too.
  const ends = document.querySelector('.wv-next'), to = (a, href, text) => { if (a) { a.href = href; a.firstElementChild.textContent = text; } };
  to(ends?.querySelector('.wv-prev'), si ? `theatre.html#scene-${si}` : 'scorebook.html', `Previous: ${whole(back)}`);
  to(ends?.querySelector('.wv-on'), last ? 'gestures.html' : `theatre.html#scene-${si + 2}`, `Next: ${whole(on)}`);
  const line = ends?.querySelector('.wv-on span');
  if (line) line.textContent = last ? `Read the${NB}mime` : `Act${NB}${SCENES[si + 1].act ? 'II' : 'I'}, scene${NB}${si + 2} of${NB}${SCENES.length}`;
  for (const [id, at] of [['night-act2', 7], ['night-signal', 8], ['night-dawn', 10]]) for (const el of [$(id), $(id + '-credit')]) if (el) el.hidden = si !== at;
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
  setCredit(`${PAINTINGS[S.pic].credit} Drawn in\u00a0points by\u00a0code, with depth estimated from the\u00a0print.`);
  if (S.pic === cur?.pic) { placeMarks(cur); wake(); trimSets(); return; }
  clearMarks();
  warmTicket++;
  flushIdle();
  syncRetain(neighbourPics());
  const next = await sets.get(S.pic);
  if (ticket !== request) return;
  if (!next) { showStill(); return; }
  cv.style.display = '';
  out = calm ? null : cur; cur = next; placeMarks(next); changeT = calm ? CHANGE * 3 : 0; cur.build = calm ? 1 : 0; cur.act = S.act ? 1 : 0;
  $('load').hidden = true; document.documentElement.classList.add('ready');
  wake();
  trimSets();
}
const step = (d) => {
  const n = si + d;
  if (n < 0) location.href = 'scorebook.html'; else if (n >= SCENES.length) location.href = 'gestures.html'; else go(n, true);
};
$('next').onclick = () => step(1);
$('prev').onclick = () => step(-1);
// The large links at the end turn the page the same way, then hand the keyboard to the new scene.
document.querySelector('.wv-next')?.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !a.hash) return;
  e.preventDefault(); e.stopPropagation(); step(a.classList.contains('wv-prev') ? -1 : 1);
  $('title').tabIndex = -1; $('title').focus({ preventScroll: true });
});
// The bar leaves when those links come into view.
const past = new Set();
const ending = new IntersectionObserver((list) => {
  for (const x of list) past[x.isIntersecting ? 'add' : 'delete'](x.target);
  document.documentElement.classList.toggle('th-past', past.size > 0); lamp.sleep(past.size > 0);
}, { rootMargin: '0px 0px -120px' });
document.querySelectorAll('.wv-next, .wv-foot').forEach((x) => ending.observe(x));
addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('[aria-modal="true"]:not([hidden])')) return;
  if (e.target.closest?.('select, input, textarea, [contenteditable]')) return;
  if (e.key === 'Escape' && notesDetails?.open && notesDetails.contains(document.activeElement)) {
    notesDetails.open = false;
    $('open')?.focus({ preventScroll: true });
    return;
  }
  if (e.target.closest?.('#stage-end, #notes-section')) return;
  if (e.key === 'ArrowRight' && si < SCENES.length - 1) go(si + 1, true);
  if (e.key === 'ArrowLeft' && si > 0) go(si - 1, true);
});

// The stage box is measured directly from .th-canvas-slot inside .th-sticky on the 12-column grid.
const box = { x: 0, y: 0, w: 1, h: 1 }, txt = [0, 0, 0, 0];
let dpr = 1;
function layout() {
  if (!stickyEl || !canvasSlot) return;
  const cs = getComputedStyle(document.documentElement);
  const gap = parseFloat(cs.getPropertyValue('--grid-gap')) || 24;
  const sr = stickyEl.getBoundingClientRect(), br = canvasSlot.getBoundingClientRect(), dr = $('details').getBoundingClientRect();
  stageW = Math.max(1, sr.width);
  stageH = Math.max(1, sr.height);
  dpr = Math.min(devicePixelRatio || 1, isLightOptics() ? 1 : 2);
  box.x = br.left - sr.left;
  box.y = br.top - sr.top;
  box.w = Math.max(1, br.width);
  box.h = Math.max(1, br.height);
  cv.style.setProperty('--title-end', Math.max(0, box.y - 24) + 'px');
  cv.style.setProperty('--print-end', box.y + box.h + 'px');
  // Dim stray particles over the scene copy region so text is never obscured.
  if (dr.left >= br.right - 4) {
    txt.splice(0, 4, (dr.left - sr.left - gap / 2) * dpr, -1e5, 1e5, 1e5);
  } else {
    txt.splice(0, 4, -1e5, -1e5, 1e5, (stageH - (dr.top - sr.top)) * dpr);
  }
  if (!still.hidden) Object.assign(still.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' });
  syncScrollDepth();
  wake();
}
addEventListener('resize', layout);
new ResizeObserver(layout).observe(stickyEl);
if (stickyEl) {
  // Release the pin when a translated or wrapped scene exceeds the stage.
  const grid = stickyEl.querySelector('.th-grid'), copy = $('details');
  const observer = new ResizeObserver(() => {
    const style = getComputedStyle(grid);
    const required = $('title').offsetHeight + 24 + copy.offsetHeight + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    stageEl.classList.toggle('flow', required > document.documentElement.clientHeight);
    layout();
  });
  for (const el of [stickyEl, copy, document.documentElement]) observer.observe(el);
}
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const isLightOptics = () => calm || window.WV_SYS?.getTier?.() === 'light' || document.documentElement.classList.contains('gfx-light');
const wake = engine?.loop(frame, 0.05) ?? (() => {});
addEventListener('wv:tier-change', layout);
motion.addEventListener('change', () => { calm = motion.matches; layout(); });
// The site frame owns the graphics preference. Standalone pages can run without it.
let performanceProbe;
try { performanceProbe = window.parent.WV_SYS; } catch { /* embedded elsewhere */ }
function frame(now, dt) {
  if (!cur) return;
  if (stickyEl && stickyEl.getBoundingClientRect().bottom <= 0) return false;
  const lightOptics = isLightOptics();
  const readingDisclosure = !!notesDetails?.open;
  if (!lightOptics && gl) performanceProbe?.sampleFrame?.(now);
  if (lightOptics) actMix = SCENES[si].act ? 1 : 0;
  if (calm) { cur.build = 1; touch.a = 0; }
  if (out && (calm || changeT > CHANGE * 1.6)) { out = null; trimSets(); }
  const t = (now - t0) / 1000;
  engine.resize(Math.round(stageW * dpr), Math.round(stageH * dpr));
  gl.viewport(0, 0, cv.width, cv.height);
  film?.restore();
  const moving = out && !calm && changeT < CHANGE * 1.4;
  if (moving) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(PQ.p); gl.uniform1f(PQ.U.uA, dt > 0 ? damp(15, dt) : 0.22); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  else { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  if (cur) {
    changeT += dt;
    actMix += ((SCENES[si].act ? 1 : 0) - actMix) * damp(0.8, dt);
    const od = damp(3, dt);
    orbit.y += (orbit.ty - orbit.y) * od; orbit.p += (orbit.tp - orbit.p) * od;
    const H = TOP, asp = box.w / box.h;
    const fov = 0.62, fw = (W + 0.6) / (2 * Math.tan(fov / 2) * asp * D) * 1.02, fh = (TOP + 0.8) / (2 * Math.tan(fov / 2) * D);
    const fit = Math.max(1, fh, asp < 1 ? fw * 0.62 : fw), dist = D * fit;
    walk.v = glideIn(walk.t, dt, calm); walk.yaw = glideRound(walk.y, dt, calm); dawnMix = glideDawn(walk.d, dt, calm);
    touch.a += ((touch.on && !calm ? 1 : 0) - touch.a) * damp(4, dt);
    // Gentle breathing pauses while dragging, scrolling, or reading an open disclosure.
    const idleW = lagIdle(lightOptics || readingDisclosure || drag || now - lastInteract < 2500 ? 0 : 1, dt, lightOptics);
    const hx = !lightOptics && !readingDisclosure && hover.on && !drag ? -hover.x * 0.05 : 0;
    const hy = !lightOptics && !readingDisclosure && hover.on && !drag ? hover.y * 0.018 : 0;
    const rawY = (Math.sin(t * 0.31) * 0.11 + Math.sin(t * 0.19 + 1.2) * 0.02) * idleW + hx;
    const rawP = Math.sin(t * 0.62 - 0.85) * 0.022 * idleW + hy;
    const rawW = (0.5 - 0.5 * Math.cos(t * 0.31 - 0.55)) * 0.06 * idleW;
    const brY = lagY(rawY, dt, lightOptics);
    const brP = lagP(rawP, dt, lightOptics);
    const brW = lagW(rawW, dt, lightOptics);
    const gazeY = lagGazeY(brY, dt, lightOptics);
    const gazeP = lagGazeP(brP, dt, lightOptics);
    const wv = ease(clamp(walk.v + brW, 0, 1));
    const piv = [0, H * 0.5, -(K - 1) * GAP * 0.5], R = (dist - piv[2]) * (1 - wv) + 1.2 * wv;
    const yw = clamp(orbit.y + walk.yaw + brY, -0.65, 0.65), pt = clamp(orbit.p + brP, -0.15, 0.34);
    const L = getLab(); if (L && L.setSpatial) L.setSpatial({ yaw: yw, pitch: pt, depth: wv });
    const eye = [piv[0] + Math.sin(yw) * Math.cos(pt) * R, piv[1] + Math.sin(pt) * R + 0.4 * (1 - wv), piv[2] + Math.cos(yw) * Math.cos(pt) * R];
    const at = [piv[0] - Math.sin(yw) * 6 * wv + (gazeY - brY) * 1.4, piv[1] - wv * 0.6 + (gazeP - brP) * 1.1, piv[2] - Math.cos(yw) * 6 * wv];
    const SH = [box.w / stageW, 0, 0, 0, 0, box.h / stageH, 0, 0, 0, 0, 1, 0, (box.x + box.w / 2) / stageW * 2 - 1, 1 - (box.y + box.h / 2) / stageH * 2, 0, 1];
    const { vp: VP, forward: fz, right: rx, up: ry } = camera(eye, at, fov, asp, 0.05, 80, 0, SH), px = box.h * dpr / (2 * Math.tan(fov / 2));
    const th = Math.tan(fov / 2);
    const ray = norm([0, 1, 2].map((i) => fz[i] + rx[i] * touch.nx * th * asp + ry[i] * touch.ny * th));
    const focusWorldZ = -GAP - wv * (GAP * 2.2) + orbit.p * 2.5;
    const focusZ = Math.max(1, dot([0 - eye[0], piv[1] - eye[1], focusWorldZ - eye[2]], fz));
    const dofStrength = lightOptics ? 0 : 1.0;
    const gasRaw = 0.62 + 0.16 * Math.sin(t * 1.05) + 0.1 * Math.sin(t * 2.2 + 1.1);
    const gaslight = lightOptics || readingDisclosure ? 0 : Math.max(0, gasRaw);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(PF.p);
    gl.uniformMatrix4fv(PF.U.uVP, false, VP); gl.uniform1f(PF.U.uPx, px); gl.uniform1f(PF.U.uSp, W / GX);
    gl.uniform1f(PF.U.uWind, calm || readingDisclosure ? 0 : t); gl.uniform1f(PF.U.uActMix, actMix); gl.uniform1f(PF.U.uDawn, dawnMix);
    gl.uniform1f(PF.U.uDust, calm || readingDisclosure ? 0 : 1 + 4 * stir(now)); gl.uniform1f(PF.U.uWalk, wv); gl.uniform1f(PF.U.uTouch, touch.a); gl.uniform3fv(PF.U.uEye, eye); gl.uniform3fv(PF.U.uRay, ray); gl.uniform4fv(PF.U.uTxt, txt);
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
    if (changeT > CHANGE * 0.15) cur.build = Math.min(1, (cur.build ?? 1) + dt / BUILD);
    draw(cur, 0);
    if (out && !calm) { const ob = out.build; out.build = 1; draw(out, outMove); out.build = ob; }
    moveMarks(VP, cur.build > 0.95 && wv < 0.58);
    gl.useProgram(PD.p);
    gl.uniformMatrix4fv(PD.U.uVP, false, VP); gl.uniform1f(PD.U.uPx, px); gl.uniform1f(PD.U.uT, calm || readingDisclosure ? 0 : t); gl.uniform1f(PD.U.uAct, actMix);
    gl.bindVertexArray(motes.va); gl.drawArrays(gl.POINTS, 0, motes.n);
    gl.bindVertexArray(null);
    film?.apply({ gas: 1 - actMix, time: calm || readingDisclosure ? 0 : t, dpr, glow: 0.45, hold: 1, smear: lightOptics || readingDisclosure ? 0 : 1 });
  }
  return (!lightOptics && !readingDisclosure) || cur.build < 1 || out || touch.a > 0.001 ||
      Math.abs(orbit.y - orbit.ty) + Math.abs(orbit.p - orbit.tp) + Math.abs(walk.v - walk.t) + Math.abs(walk.yaw - walk.y) + Math.abs(dawnMix - walk.d) > 0.0001;
}
layout();
// A scene link while the page is already open (Act II from the index after Act I): go there, as on load.
function follow() {
  const raw = location.hash;
  const match = raw.match(/^#scene-(\d+)(?:\/([\w-]+))?$/);
  if (!match) {
    if (raw.length > 1) {
      const target = document.getElementById(decodeURIComponent(raw.slice(1)));
      if (target) {
        openAncestors(target);
        requestAnimationFrame(() => target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }));
      }
    }
    if ($('note').dataset.id) return;
  }
  const index = clamp(Number(match?.[1] || 1), 1, SCENES.length) - 1;
  const note = match?.[2];
  if (index !== si || !$('note').dataset.id) go(index, false, note);
  else {
    const linked = notesOf(si).find((item) => item.id === note);
    if ($('note').dataset.id !== (linked || notesOf(si)[0]).id) fillText(note);
    else if (linked) selectNote(linked, true);
    else if (notesDetails) notesDetails.open = false;   // back from a note to the scene itself
  }
}
document.querySelector('.skip[href="#details"]')?.addEventListener('click', (e) => {
  e.preventDefault();
  $('details').focus();
});
addEventListener('hashchange', follow);
addEventListener('scroll', syncScrollDepth, { passive: true });
follow();
// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
