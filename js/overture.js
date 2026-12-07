// Festival Overture (#overture): 3-beat WebGL2 prologue on index.html.
// Beat 1: Monumental Inter typography suspended above moonlit Act II water with planar reflection & cursor ripples.
// Beat 2: Debret 1821 floor plan illuminates & rises in cream/gaslit points into Cycles-baked peletier-shell.glb.
// Beat 3: Smooth dissolve into the archive, disposing all WebGL2 resources and releasing GPU memory.

import { loadGLB } from './glb-loader.js';

const DURATION_SEC = 15.0;
const AUTO_ENTER_MS = 1500;
const BEAT_STOPS = [0.0, 0.34, 0.86];
const BEAT_NAMES = [
  'Moonlit stage · 1841',
  'Debret’s plan · Salle Le\u00a0Peletier',
  'Enter the\u00a0archive',
];
const MAX_RIPPLES = 8;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function mat4Perspective(fovDeg, aspect, near, far) {
  const f = 1 / Math.tan((fovDeg * Math.PI) / 360);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / Math.max(0.01, aspect), 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function mat4LookAt(eye, target, up = [0, 1, 0]) {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  let zl = Math.hypot(zx, zy, zz) || 1;
  zx /= zl; zy /= zl; zz /= zl;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  const xl = Math.hypot(xx, xy, xz) || 1;
  xx /= xl; xy /= xl; xz /= xl;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ]);
}

function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
    out[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

function mat4ReflectY() {
  return new Float32Array([
    1, 0, 0, 0,
    0, -1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
}

function mat4Invert(m) {
  const out = new Float32Array(16);
  const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
  const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
  const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
  const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) return null;
  det = 1 / det;
  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return out;
}

function unprojectFloorHit(invVP, ndcX, ndcY) {
  if (!invVP) return null;
  const unproj = (z) => {
    const x = invVP[0] * ndcX + invVP[4] * ndcY + invVP[8] * z + invVP[12];
    const y = invVP[1] * ndcX + invVP[5] * ndcY + invVP[9] * z + invVP[13];
    const zz = invVP[2] * ndcX + invVP[6] * ndcY + invVP[10] * z + invVP[14];
    const w = invVP[3] * ndcX + invVP[7] * ndcY + invVP[11] * z + invVP[15];
    return [x / w, y / w, zz / w];
  };
  const a = unproj(-1);
  const b = unproj(1);
  const dy = b[1] - a[1];
  if (Math.abs(dy) < 1e-5) return null;
  const s = -a[1] / dy;
  if (s < 0 || s > 1) return null;
  return [a[0] + (b[0] - a[0]) * s, a[2] + (b[2] - a[2]) * s];
}

function unprojectTitleHit(invVP, ndcX, ndcY) {
  if (!invVP) return null;
  const unproj = (z) => {
    const x = invVP[0] * ndcX + invVP[4] * ndcY + invVP[8] * z + invVP[12];
    const y = invVP[1] * ndcX + invVP[5] * ndcY + invVP[9] * z + invVP[13];
    const zz = invVP[2] * ndcX + invVP[6] * ndcY + invVP[10] * z + invVP[14];
    const w = invVP[3] * ndcX + invVP[7] * ndcY + invVP[11] * z + invVP[15];
    return [x / w, y / w, zz / w];
  };
  const a = unproj(-1);
  const b = unproj(1);
  const dz = b[2] - a[2];
  if (Math.abs(dz) < 1e-5) return null;
  const s = (1.5 - a[2]) / dz;
  if (s < 0 || s > 1) return null;
  const wx = a[0] + (b[0] - a[0]) * s;
  const wy = a[1] + (b[1] - a[1]) * s;
  // Quad spans x in [-4.6, 4.6] (u: 0 at +4.6, 1 at -4.6) and y in [2.25 - 2.3, 2.25 + 2.3] (v: 0 at top, 1 at bottom)
  const u = (4.6 - wx) / 9.2;
  const v = (2.25 + 2.3 - wy) / 4.6;
  if (u < -0.06 || u > 1.06 || v < -0.06 || v > 1.06) return null;
  return [clamp(u, 0, 1), clamp(v, 0, 1)];
}

// ---------- Shaders ----------
const TITLE_VS = `#version 300 es
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUv;
uniform mat4 uVP;
uniform mat4 uModel;
uniform float uTime;
uniform float uLift;
out vec2 vUv;
out vec3 vWorld;
void main() {
  vec3 local = vec3(aPos.x, aPos.y + uLift + sin(uTime * 0.9) * 0.035, 0.0);
  vec4 w = uModel * vec4(local, 1.0);
  vUv = aUv;
  vWorld = w.xyz;
  gl_Position = uVP * w;
}`;

const TITLE_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform float uAlpha;
uniform float uDissolve;
uniform float uTime;
uniform vec2 uHoverUV;
uniform float uHoverAmt;
in vec2 vUv;
in vec3 vWorld;
out vec4 outCol;
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float fbm(vec2 p) {
  return vnoise(p) * 0.55 + vnoise(p * 2.15 + vec2(1.7, -0.9)) * 0.30 + vnoise(p * 4.4 - vec2(0.6, 2.3)) * 0.15;
}
void main() {
  // Ghostly Act II Wilis smoke dissolve when cursor hovers over Wili's Veil
  vec2 dH = (vUv - uHoverUV) * vec2(1.85, 1.0);
  float smokeMask = uHoverAmt * exp(-dot(dH, dH) * 5.2);
  vec2 drift = vec2(uTime * 0.28, uTime * 0.85);
  float n1 = fbm(vUv * vec2(10.0, 5.5) + drift) - 0.5;
  float n2 = fbm(vUv * vec2(14.0, 8.0) - drift * 1.15 + vec2(4.2, 1.9)) - 0.5;
  vec2 smokeOffset = vec2(n1 * 0.055, n2 * 0.085 + 0.045) * smokeMask;
  vec2 suv = clamp(vUv + smokeOffset, vec2(0.001), vec2(0.999));

  // Soft multi-tap vapor blur where smoke is active
  vec4 tex = texture(uTex, suv);
  if (smokeMask > 0.02) {
    float r = 0.012 * smokeMask;
    vec4 b1 = texture(uTex, clamp(suv + vec2(r, r * 0.7), vec2(0.001), vec2(0.999)));
    vec4 b2 = texture(uTex, clamp(suv + vec2(-r, r * 1.1), vec2(0.001), vec2(0.999)));
    vec4 b3 = texture(uTex, clamp(suv + vec2(0.0, r * 1.6), vec2(0.001), vec2(0.999)));
    vec4 b4 = texture(uTex, clamp(suv + vec2(r * 0.6, -r * 0.5), vec2(0.001), vec2(0.999)));
    vec4 blurred = (tex + b1 + b2 + b3 + b4) * 0.2;
    tex = mix(tex, blurred, clamp(smokeMask * 1.15, 0.0, 1.0));
  }

  float wisp = smoothstep(0.18, 0.78, fbm(vUv * vec2(12.0, 7.0) + vec2(0.0, uTime * 0.95)));
  float smokeAlpha = mix(1.0, 0.28 + 0.72 * wisp, smokeMask * 0.85);

  float n = hash(floor(vUv * vec2(420.0, 210.0)));
  float gate = smoothstep(uDissolve - 0.18, uDissolve + 0.04, n + (1.0 - vUv.y) * 0.25);
  float mist = 1.0 - smoothstep(0.0, 0.85, uDissolve);
  float a = tex.a * uAlpha * smokeAlpha * mix(1.0, gate, smoothstep(0.05, 0.95, uDissolve)) * (0.25 + 0.75 * mist);
  if (a < 0.01) discard;
  vec3 tint = mix(tex.rgb, vec3(0.561, 0.647, 0.761), clamp(uDissolve * 0.45 + smokeMask * 0.72, 0.0, 1.0));
  outCol = vec4(tint, a);
}`;

const WATER_VS = `#version 300 es
layout(location = 0) in vec2 aXZ;
uniform mat4 uVP;
out vec3 vWorld;
out vec4 vClip;
void main() {
  vec4 w = vec4(aXZ.x, 0.0, aXZ.y, 1.0);
  vWorld = w.xyz;
  vClip = uVP * w;
  gl_Position = vClip;
}`;

const WATER_FS = `#version 300 es
precision highp float;
uniform sampler2D uReflectTex;
uniform vec3 uEye;
uniform float uTime;
uniform float uWaterVis;
uniform float uFog;
uniform float uRippleScale;
uniform vec4 uRipples[${MAX_RIPPLES}];
in vec3 vWorld;
in vec4 vClip;
out vec4 outCol;

void main() {
  vec2 p = vWorld.xz;
  float waveA = sin(p.x * 0.85 + uTime * 1.15) * cos(p.y * 0.62 - uTime * 0.85);
  float waveB = sin(p.x * 1.9 - p.y * 1.35 + uTime * 1.7);
  float waveC = cos(p.x * 3.4 + p.y * 2.8 - uTime * 2.1);

  float dHx = 0.014 * cos(p.x * 0.85 + uTime * 1.15) * cos(p.y * 0.62 - uTime * 0.85)
            + 0.008 * cos(p.x * 1.9 - p.y * 1.35 + uTime * 1.7)
            - 0.004 * sin(p.x * 3.4 + p.y * 2.8 - uTime * 2.1);
  float dHz = -0.011 * sin(p.x * 0.85 + uTime * 1.15) * sin(p.y * 0.62 - uTime * 0.85)
            - 0.006 * cos(p.x * 1.9 - p.y * 1.35 + uTime * 1.7)
            - 0.004 * sin(p.x * 3.4 + p.y * 2.8 - uTime * 2.1);

  float rippleGlint = 0.0;
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    vec4 rp = uRipples[i];
    if (rp.w <= 0.001) continue;
    float age = uTime - rp.z;
    if (age <= 0.0 || age > 4.6) continue;
    vec2 d = p - rp.xy;
    float dist = length(d) + 1e-4;
    float env = exp(-dist * 0.24) * exp(-age * 0.85) * smoothstep(0.0, 0.08, age);
    float phase = dist * 4.8 - age * 7.2;
    float slope = cos(phase) * env * rp.w * 0.09;
    dHx += (d.x / dist) * slope;
    dHz += (d.y / dist) * slope;
    rippleGlint += max(0.0, sin(phase)) * env * rp.w;
  }

  float scale = uRippleScale;
  vec3 N = normalize(vec3(-dHx * scale, 1.0, -dHz * scale));
  vec3 V = normalize(uEye - vWorld);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = 0.06 + 0.92 * pow(1.0 - ndv, 3.6);

  vec2 refUv = (vClip.xy / max(0.0001, vClip.w)) * 0.5 + 0.5;
  vec2 distort = N.xz * (0.14 + 0.12 * (1.0 - ndv));
  vec2 uvR = clamp(refUv + distort * 1.03, vec2(0.002), vec2(0.998));
  vec2 uvG = clamp(refUv + distort, vec2(0.002), vec2(0.998));
  vec2 uvB = clamp(refUv + distort * 0.96, vec2(0.002), vec2(0.998));

  vec3 refl = vec3(
    texture(uReflectTex, uvR).r,
    texture(uReflectTex, uvG).g,
    texture(uReflectTex, uvB).b
  );

  float distCam = length(uEye - vWorld);
  float fog = exp(-uFog * distCam);
  float moonPool = exp(-dot(p - vec2(0.0, 3.0), p - vec2(0.0, 3.0)) * 0.006);
  vec3 deepWater = vec3(0.006, 0.009, 0.016) + vec3(0.025, 0.038, 0.058) * moonPool * (0.65 + 0.35 * waveA);
  vec3 glintCol = mix(vec3(0.561, 0.647, 0.761), vec3(0.788, 0.643, 0.424), 0.25) * rippleGlint * 0.26;
  vec3 col = mix(deepWater, refl * (0.9 + 0.1 * waveB), fresnel) + glintCol;
  col *= fog * uWaterVis;
  outCol = vec4(col, 1.0);
}`;

const PLAN_LINES_VS = `#version 300 es
layout(location = 0) in vec3 aPosInk;
uniform mat4 uVP;
uniform float uLift;
out float vInk;
out vec3 vWorld;
void main() {
  vec4 w = vec4(aPosInk.x, 0.045 + uLift, aPosInk.y, 1.0);
  vInk = aPosInk.z;
  vWorld = w.xyz;
  gl_Position = uVP * w;
}`;

const PLAN_LINES_FS = `#version 300 es
precision highp float;
uniform float uAlpha;
uniform vec3 uEye;
uniform float uFog;
in float vInk;
in vec3 vWorld;
out vec4 outCol;
void main() {
  float d = length(uEye - vWorld);
  float fog = exp(-uFog * d);
  float a = vInk * uAlpha * fog;
  if (a < 0.01) discard;
  outCol = vec4(vec3(0.812, 0.800, 0.773), a);
}`;

const ATMO_VS = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID & 1) * 2, (gl_VertexID >> 1) * 2) * 2.0 - 1.0;
  gl_Position = vec4(p, 0.999, 1.0);
}`;

const ATMO_FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uChanUV;
uniform vec2 uStageUV;
uniform float uHallVis;
uniform float uTime;
out vec4 outCol;
void main() {
  vec2 uv = gl_FragCoord.xy / max(uRes, vec2(1.0));
  float asp = uRes.x / max(1.0, uRes.y);
  vec2 m = (uv - vec2(0.5, 0.48)) * vec2(asp, 1.0);
  float moonVeil = exp(-dot(m, m) * 2.4) * 0.055;
  vec2 dc = (uv - uChanUV) * vec2(asp, 1.0);
  float flicker = 0.92 + 0.08 * sin(uTime * 1.9) * cos(uTime * 3.1 + 0.7);
  float chanGlow = exp(-dot(dc, dc) * 5.2) * 0.26 * flicker;
  float chanCore = exp(-dot(dc, dc) * 32.0) * 0.32 * flicker;
  float cone = smoothstep(uChanUV.y + 0.06, 0.12, uv.y) * exp(-pow((uv.x - uChanUV.x) * asp * 2.1, 2.0)) * 0.095;
  vec2 ds = (uv - uStageUV) * vec2(asp, 1.0);
  vec2 df = (uv - vec2(uStageUV.x, uStageUV.y - 0.08)) * vec2(asp * 0.7, 2.2);
  float footWarm = exp(-dot(df, df) * 5.5) * 0.15 * flicker;
  float stageMoon = exp(-dot(ds, ds) * 4.5) * 0.14;
  vec3 warmGas = vec3(0.96, 0.72, 0.38);
  vec3 coolMoon = vec3(0.46, 0.62, 0.88);
  vec3 col = coolMoon * moonVeil * (1.0 - uHallVis * 0.5)
    + (warmGas * (chanGlow + chanCore + cone + footWarm) + coolMoon * stageMoon) * uHallVis;
  outCol = vec4(col, 1.0);
}`;

const CLOUD_VS = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aMeta;
uniform mat4 uVP;
uniform float uRise;
uniform float uTime;
uniform float uPointSize;
uniform float uDpr;
uniform vec3 uEye;
out vec3 vMeta;
out float vRise;
out float vAir;
out vec3 vWorld;
void main() {
  float kind = aMeta.x;
  float seed = aMeta.z;
  float delay = clamp((aPos.z + 24.0) / 64.0 * 0.36 + seed * 0.26 + (kind > 1.5 && kind < 2.5 ? 0.12 : 0.0), 0.0, 0.68);
  float localRise = smoothstep(delay, delay + 0.32, uRise);
  float air = sin(3.14159265 * localRise);
  vec3 drift = vec3(
    sin(seed * 43.0 + uTime * 1.1) * 0.42,
    air * 0.55,
    cos(seed * 37.0 + uTime * 0.9) * 0.42
  ) * air;
  float amp = kind > 2.5 ? 0.28 : (kind > 1.5 ? 0.045 : 0.065);
  vec3 breathe = vec3(
    sin(uTime * 0.53 + seed * 41.0),
    sin(uTime * 0.41 + seed * 73.0),
    cos(uTime * 0.47 + seed * 29.0)
  ) * amp * localRise;
  vec3 p = mix(vec3(aPos.x, 0.06, aPos.z), aPos, localRise) + drift + breathe;
  vec4 w = vec4(p, 1.0);
  vMeta = aMeta;
  vRise = localRise;
  vAir = air;
  vWorld = w.xyz;
  gl_Position = uVP * w;
  float dist = max(1.0, length(uEye - w.xyz));
  float kindSz = kind > 2.5 ? 2.4 : (kind > 1.5 ? 1.55 : (kind > 0.5 ? 1.12 : 0.72));
  float spark = 1.0 + 0.65 * air;
  gl_PointSize = clamp(uPointSize * kindSz * (18.5 / dist) * spark, 1.2, 8.5) * uDpr;
}`;

const CLOUD_FS = `#version 300 es
precision highp float;
uniform float uAlpha;
uniform float uFog;
uniform float uTime;
uniform vec3 uEye;
in vec3 vMeta;
in float vRise;
in float vAir;
in vec3 vWorld;
out vec4 outCol;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = dot(c, c);
  if (r > 0.25) discard;
  float kind = vMeta.x;
  float warm = vMeta.y;
  float seed = vMeta.z;
  float falloff = kind > 2.5 ? 6.5 : (kind > 1.5 ? 9.5 : 12.0);
  float soft = exp(-r * falloff);
  vec3 dChan = vWorld - vec3(0.0, 12.6, -4.0);
  vec3 dFoot = vWorld - vec3(0.0, 1.2, 10.9);
  float chanLight = 1.65 / (1.0 + dot(dChan, dChan) / 36.0);
  float footLight = 1.15 / (1.0 + dot(dFoot, dFoot) / 72.0);
  float shimmer = 0.84 + 0.16 * sin(uTime * 1.7 + seed * 97.0);
  vec3 cream = vec3(0.86, 0.84, 0.79);
  vec3 gas = vec3(1.0, 0.76, 0.42);
  vec3 flame = vec3(1.0, 0.90, 0.68);
  vec3 moon = vec3(0.561, 0.68, 0.86);
  vec3 col = mix(cream, gas, clamp(warm, 0.0, 1.0));
  float energy = 0.34 + chanLight + footLight;
  if (kind > 2.5) {
    col = moon;
    energy = 0.26 * shimmer;
  } else if (kind > 1.5) {
    col = mix(gas, flame, 0.55 + 0.45 * sin(uTime * 2.6 + seed * 53.0));
    energy = 1.45 * shimmer;
  } else if (kind > 0.5) {
    energy = (0.62 + chanLight * 0.9 + footLight * 0.7) * shimmer;
  } else {
    energy = (0.24 + chanLight * 0.5 + footLight * 0.4) * shimmer;
  }
  energy *= 1.0 + 1.1 * vAir;
  float d = length(uEye - vWorld);
  float fog = exp(-uFog * d * 0.75);
  float a = soft * uAlpha * fog * (0.4 + 0.6 * vRise) * (kind > 2.5 ? 0.55 : 0.95);
  outCol = vec4(col * energy * a, a);
}`;

const SHELL_VS = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNorm;
layout(location = 2) in vec2 aUv;
uniform mat4 uVP;
uniform mat4 uModel;
out vec3 vWorld;
out vec3 vNorm;
out vec2 vUv;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  vWorld = w.xyz;
  vNorm = normalize(mat3(uModel) * aNorm);
  vUv = aUv;
  gl_Position = uVP * w;
}`;

const SHELL_FS = `#version 300 es
precision highp float;
uniform sampler2D uLightmap;
uniform vec3 uEye;
uniform float uAlpha;
uniform float uFog;
uniform float uTime;
uniform float uClipY;
in vec3 vWorld;
in vec3 vNorm;
in vec2 vUv;
out vec4 outCol;
void main() {
  if (uClipY > 0.5 && vWorld.y > 0.02) discard;
  vec3 lm = pow(texture(uLightmap, vUv).rgb, vec3(2.2));
  vec3 V = normalize(uEye - vWorld);
  float rim = pow(1.0 - abs(dot(normalize(vNorm), V)), 2.5);
  float dChandelier = length(vWorld - vec3(0.0, 12.45, -4.0));
  float gasPulse = 1.0 + 0.045 * sin(uTime * 1.9 + vWorld.x * 0.15) * exp(-dChandelier * 0.045);
  vec3 lit = lm * gasPulse + vec3(0.018, 0.016, 0.022) * rim;
  float dist = length(uEye - vWorld);
  float fog = 1.0 - exp(-uFog * dist);
  vec3 fogCol = vec3(0.004, 0.005, 0.009);
  vec3 col = mix(lit, fogCol, fog);
  col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));
  outCol = vec4(col, uAlpha);
}`;

const SHELL_DEPTH_FS = `#version 300 es
precision highp float;
out vec4 outCol;
void main() { outCol = vec4(0.0); }`;

const MOTES_VS = `#version 300 es
layout(location = 0) in vec4 aBase;
uniform mat4 uVP;
uniform float uTime;
uniform float uDpr;
uniform vec3 uEye;
out float vPhase;
out float vWarm;
out vec3 vWorld;
void main() {
  float s = aBase.w;
  vec3 p = aBase.xyz;
  p.y += mod(uTime * (0.16 + 0.12 * fract(s * 7.1)), 5.0) - 2.5;
  p.x += sin(uTime * 0.45 + s * 31.0) * 0.65;
  p.z += cos(uTime * 0.38 + s * 23.0) * 0.65;
  vec4 w = vec4(p, 1.0);
  vWorld = w.xyz;
  vPhase = sin(uTime * 1.4 + s * 40.0) * 0.5 + 0.5;
  vWarm = smoothstep(26.0, 10.0, p.z);
  gl_Position = uVP * w;
  float dist = max(1.5, length(uEye - w.xyz));
  gl_PointSize = clamp(24.0 / dist, 1.5, 4.5) * uDpr;
}`;

const MOTES_FS = `#version 300 es
precision highp float;
uniform float uAlpha;
in float vPhase;
in float vWarm;
out vec4 outCol;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = dot(c, c);
  if (r > 0.25) discard;
  float glow = smoothstep(0.25, 0.01, r);
  vec3 amber = vec3(0.788, 0.643, 0.424);
  vec3 moon = vec3(0.561, 0.647, 0.761);
  vec3 col = mix(moon, amber, vWarm);
  float a = glow * (0.28 + 0.52 * vPhase) * uAlpha;
  outCol = vec4(col * a, a);
}`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(`Shader error: ${log}`);
  }
  return s;
}

function buildProgram(gl, vsSrc, fsSrc, uniformNames) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const p = gl.createProgram();
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(p);
    gl.deleteProgram(p);
    throw new Error(`Program link error: ${log}`);
  }
  const u = {};
  for (const name of uniformNames) u[name] = gl.getUniformLocation(p, name);
  return { program: p, u };
}

function makeTitleCanvas() {
  const cv = document.createElement('canvas');
  cv.width = 2048;
  cv.height = 1024;
  drawTitleCanvas(cv);
  return cv;
}

function drawTitleCanvas(cv) {
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Subtle top hairline
  ctx.strokeStyle = 'rgba(207, 204, 197, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.26, H * 0.24);
  ctx.lineTo(W * 0.74, H * 0.24);
  ctx.stroke();

  // Monumental display title
  ctx.fillStyle = '#cfccc5';
  ctx.font = '900 248px "Inter", system-ui, sans-serif';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '-12px';
  ctx.fillText('Wili’s\u200aVeil', W * 0.5, H * 0.57);

  // Subtitle / premiere date
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.fillStyle = 'rgba(162, 159, 153, 0.92)';
  ctx.font = '500 44px "Inter", system-ui, sans-serif';
  ctx.fillText('28\u00a0June\u00a01841 · Salle Le\u00a0Peletier', W * 0.5, H * 0.73);

  // Subtle gaslight accent square
  ctx.fillStyle = '#8fa5c2';
  ctx.fillRect(W * 0.5 - 5, H * 0.81, 10, 10);
}

function buildEtherealHallPoints(tier) {
  const full = tier === 'full';
  const scale = full ? 1.0 : 0.46;
  const pts = [];
  let s = 1337;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const push = (x, y, z, kind, warm) => { pts.push(x, y, z, kind, warm, rnd()); };
  const CZ = -4.0, R_IN = 11.35, R_OUT = 14.8, ALPHA = 0.62;
  const a0 = ALPHA, a1 = Math.PI * 2 - ALPHA;

  const tiers = [2.4, 5.4, 8.4, 11.4];
  const nArc = Math.round(620 * scale);
  for (let ti = 0; ti < tiers.length; ti++) {
    const y = tiers[ti];
    const r = R_IN + ti * 0.14;
    const warm = 0.55 + ti * 0.08;
    for (let i = 0; i <= nArc; i++) {
      const a = lerp(a0, a1, i / nArc);
      const sx = Math.sin(a), cz = Math.cos(a);
      push(sx * r, y + 1.05, CZ + cz * r, 1.0, warm);
      push(sx * r, y, CZ + cz * r, 1.0, warm * 0.8);
      if (i % 2 === 0) push(sx * (r + 0.12), y + 0.52, CZ + cz * (r + 0.12), 0.0, warm);
      if (i % 3 === 0) push(sx * R_OUT, y + 1.4, CZ + cz * R_OUT, 0.0, warm * 0.5);
    }
    const boxes = 18;
    for (let b = 0; b <= boxes; b++) {
      const a = lerp(a0, a1, b / boxes);
      const sx = Math.sin(a), cz = Math.cos(a);
      const nDiv = Math.round(20 * scale);
      for (let j = 0; j < nDiv; j++) {
        const f = j / nDiv;
        push(sx * r, y + f * 2.75, CZ + cz * r, 1.0, warm);
        if (j % 2 === 0) push(sx * lerp(r, R_OUT, f), y + 0.1 + rnd() * 2.2, CZ + cz * lerp(r, R_OUT, f), 0.0, warm * 0.6);
      }
      if (b > 0 && b < boxes) push(sx * (r - 0.15), y + 1.25, CZ + cz * (r - 0.15), 2.0, 0.9);
    }
  }

  for (let k = 0; k < 8; k++) {
    const a = lerp(ALPHA + 0.08, Math.PI * 2 - ALPHA - 0.08, k / 7);
    const cx = Math.sin(a) * (R_IN - 0.35), cz = CZ + Math.cos(a) * (R_IN - 0.35);
    const nCol = Math.round(140 * scale);
    for (let i = 0; i < nCol; i++) {
      const f = i / nCol;
      const flute = (i % 8) / 8 * Math.PI * 2;
      push(cx + Math.cos(flute) * 0.38, 0.1 + f * 13.6, cz + Math.sin(flute) * 0.38, i % 3 === 0 ? 1.0 : 0.0, 0.5);
    }
  }

  const PW = 8.4, PH = 9.2, PC = 5.4;
  const nPillar = Math.round(220 * scale);
  for (const side of [-1, 1]) {
    for (let i = 0; i < nPillar; i++) {
      const f = i / nPillar;
      push(side * PW, f * PH, 11.5, 1.0, 0.72);
      push(side * (PW + 1.15), f * (PH + 1.2), 11.2, 1.0, 0.52);
      if (i % 2 === 0) push(side * lerp(PW, PW + 1.2, rnd()), f * PH, 11.5 - rnd() * 0.8, 0.0, 0.6);
    }
  }
  const nCrown = Math.round(380 * scale);
  for (let i = 0; i <= nCrown; i++) {
    const ang = lerp(0, Math.PI, i / nCrown);
    const x = Math.cos(ang) * PW, y = PH + Math.sin(ang) * PC;
    push(x, y, 11.5, 1.0, 0.75);
    push(Math.cos(ang) * (PW + 0.9), PH + Math.sin(ang) * (PC + 0.9), 11.25, 1.0, 0.55);
    if (i % 2 === 0) push(x * (1.0 + rnd() * 0.08), y + rnd() * 0.7, 11.4, 0.0, 0.65);
  }
  const nFoot = Math.round(160 * scale);
  for (let i = 0; i < nFoot; i++) {
    const fx = lerp(-PW + 0.5, PW - 0.5, i / Math.max(1, nFoot - 1));
    push(fx, 0.48 + (rnd() - 0.5) * 0.14, 10.85 + (rnd() - 0.5) * 0.25, 2.0, 1.0);
  }

  const cRings = [
    { y: 11.1, r: 0.95, n: 120 },
    { y: 12.0, r: 2.15, n: 260 },
    { y: 12.9, r: 2.75, n: 320 },
    { y: 13.7, r: 1.55, n: 180 },
    { y: 14.5, r: 0.55, n: 80 },
  ];
  for (const ring of cRings) {
    const cnt = Math.round(ring.n * scale);
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * Math.PI * 2 + rnd() * 0.05;
      const rr = ring.r + (rnd() - 0.5) * 0.14;
      push(Math.cos(a) * rr, ring.y + (rnd() - 0.5) * 0.18, CZ + Math.sin(a) * rr, 2.0, 1.0);
    }
  }
  const nFest = Math.round(360 * scale);
  for (let i = 0; i < nFest; i++) {
    const a = rnd() * Math.PI * 2;
    const h = rnd();
    const r = Math.sin(h * Math.PI) * 2.55 * (0.45 + 0.55 * rnd());
    push(Math.cos(a) * r, 10.6 + h * 4.2, CZ + Math.sin(a) * r, rnd() > 0.35 ? 2.0 : 1.0, 0.95);
  }

  const ribs = 16;
  const nRib = Math.round(70 * scale);
  for (let k = 0; k < ribs; k++) {
    const a = (k / ribs) * Math.PI * 2;
    const sx = Math.sin(a), cz = Math.cos(a);
    for (let i = 0; i <= nRib; i++) {
      const f = i / nRib;
      const r = lerp(2.2, R_OUT, f);
      const y = 18.2 - f * f * 4.4;
      push(sx * r, y, CZ + cz * r, i % 2 === 0 ? 1.0 : 0.0, 0.45);
    }
  }

  const nMist = Math.round(900 * scale);
  for (let i = 0; i < nMist; i++) {
    push((rnd() - 0.5) * 19.0, 0.4 + rnd() * 9.5, 16.0 + rnd() * 20.0, 3.0, 0.0);
  }

  return new Float32Array(pts);
}

function projectPointUV(vp, x, y, z) {
  const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
  const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
  const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
  if (cw <= 0.001) return [0.5, 0.5];
  return [clamp((cx / cw) * 0.5 + 0.5, -0.5, 1.5), clamp((cy / cw) * 0.5 + 0.5, -0.5, 1.5)];
}

function computeCameraState(t, aspect, ptrX, ptrY) {
  const portrait = aspect < 1.0;
  const p0 = portrait
    ? { eye: [0, 2.35, -12.8], target: [0, 1.45, 2.0], fov: 66, fog: 0.011 }
    : { eye: [0, 2.25, -10.5], target: [0, 1.35, 3.0], fov: 52, fog: 0.011 };
  const p1 = portrait
    ? { eye: [0, 5.8, -14.8], target: [0, 6.2, 11.5], fov: 72, fog: 0.010 }
    : { eye: [0, 4.6, -13.6], target: [0, 5.8, 12.0], fov: 58, fog: 0.010 };
  const p2 = portrait
    ? { eye: [0, 4.4, -7.2], target: [0, 6.0, 18.0], fov: 70, fog: 0.010 }
    : { eye: [0, 3.8, -5.8], target: [0, 5.6, 18.0], fov: 56, fog: 0.010 };
  const p3 = { eye: [0, 3.4, 2.2], target: [0, 4.8, 26.0], fov: portrait ? 68 : 54, fog: 0.011 };

  let a = p0, b = p1, u = 0;
  if (t < 0.24) {
    a = p0; b = p0; u = 0;
  } else if (t < 0.54) {
    a = p0; b = p1; u = smoothstep(0.24, 0.54, t);
  } else if (t < 0.82) {
    a = p1; b = p2; u = smoothstep(0.54, 0.82, t);
  } else {
    a = p2; b = p3; u = smoothstep(0.82, 1.0, t);
  }

  const eye = [
    lerp(a.eye[0], b.eye[0], u) + ptrX * 1.25,
    lerp(a.eye[1], b.eye[1], u) + ptrY * 0.55,
    lerp(a.eye[2], b.eye[2], u),
  ];
  const target = [
    lerp(a.target[0], b.target[0], u) + ptrX * 0.45,
    lerp(a.target[1], b.target[1], u) - ptrY * 0.3,
    lerp(a.target[2], b.target[2], u),
  ];
  return {
    eye,
    target,
    fov: lerp(a.fov, b.fov, u),
    fog: lerp(a.fog, b.fog, u),
  };
}

function createOvertureController() {
  const root = document.documentElement;
  const el = document.getElementById('overture');
  if (!el) return null;

  let cv = el.querySelector('.ovt-cv');
  const beatLabel = el.querySelector('.ovt-beat-label');
  const fillEl = el.querySelector('.ovt-fill');
  const dots = [...el.querySelectorAll('.ovt-dot')];
  const entrySoundBtn = el.querySelector('.ovt-entry-sound');
  const entrySilentBtn = el.querySelector('.ovt-entry-silent');
  const skipBtn = el.querySelector('.ovt-skip');

  let active = false;
  let closing = false;
  let gl = null;
  let rafId = 0;
  let cleanupFns = [];
  let glResources = null;
  let t = 0;
  let targetT = 0;
  let autoPlay = true;
  let autoResumeAt = 0;
  let clockTime = 0;
  let lastFrame = 0;
  let ptrX = 0, ptrY = 0, smPtrX = 0, smPtrY = 0;
  let titleHoverUV = [0.5, 0.5], titleHoverTarget = 0, titleHoverAmt = 0;
  let lastVP = null;
  let lastRippleAt = 0;
  let rippleIdx = 0;
  const ripples = new Float32Array(MAX_RIPPLES * 4);
  let fallbackTimer = 0;
  let closeTimer = 0;
  let autoEnterTimer = 0;
  let runSeq = 0;

  const isReduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const currentTier = () => (window.WV_SYS && window.WV_SYS.getTier ? window.WV_SYS.getTier() : (root.classList.contains('gfx-light') ? 'light' : 'balanced'));

  function isSoundOn() {
    if (window.WVShellAudio && typeof window.WVShellAudio.getMuted === 'function') {
      return !window.WVShellAudio.getMuted();
    }
    try { return localStorage.getItem('wv-sound') === 'on'; } catch (e) { return false; }
  }

  function syncSoundButton() {
    // Centered Beat 1 buttons fade out once entered.
  }

  function beatForProgress(p) {
    if (p < 0.34) return 0;
    if (p < 0.80) return 1;
    return 2;
  }

  function syncTimelineUI() {
    const b = beatForProgress(t);
    el.dataset.beat = String(b);
    if (beatLabel) beatLabel.textContent = BEAT_NAMES[b];
    if (fillEl) fillEl.style.transform = `scaleX(${clamp(t, 0, 1).toFixed(4)})`;
    dots.forEach((dot, i) => {
      dot.classList.toggle('done', i < b);
      if (i === b) dot.setAttribute('aria-current', 'step');
      else dot.removeAttribute('aria-current');
    });
  }

  function spawnRipple(worldX, worldZ, strength = 1.0) {
    const slot = (rippleIdx++ % MAX_RIPPLES) * 4;
    ripples[slot] = worldX;
    ripples[slot + 1] = worldZ;
    ripples[slot + 2] = clockTime;
    ripples[slot + 3] = strength;
  }

  function addPointerRipple(clientX, clientY, strength, force = false) {
    if (!glResources || !lastVP) return;
    const now = performance.now();
    if (!force && now - lastRippleAt < 45) return;
    const rect = cv.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
    const hit = unprojectFloorHit(mat4Invert(lastVP), ndcX, ndcY);
    if (!hit) return;
    lastRippleAt = now;
    spawnRipple(hit[0], hit[1], strength);
  }

  function disposeGLResources() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (!gl && !glResources) return;
    try {
      const r = glResources;
      if (r && gl) {
        if (r.glb) r.glb.dispose();
        for (const v of r.vaos) gl.deleteVertexArray(v);
        for (const b of r.buffers) gl.deleteBuffer(b);
        for (const tx of r.textures) gl.deleteTexture(tx);
        for (const fb of r.fbos) gl.deleteFramebuffer(fb);
        for (const rb of r.rbos) gl.deleteRenderbuffer(rb);
        for (const p of r.programs) gl.deleteProgram(p);
      }
      if (gl) {
        const lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      }
    } catch (e) { /* already lost */ }
    glResources = null;
    gl = null;
    lastVP = null;
    if (cv) {
      cv.width = 0;
      cv.height = 0;
      const fresh = cv.cloneNode(false);
      cv.replaceWith(fresh);
      cv = fresh;
    }
  }

  function finishOverture() {
    if (!active || closing) return;
    closing = true;
    active = false;
    runSeq++;
    clearTimeout(autoEnterTimer);
    autoEnterTimer = 0;
    clearInterval(fallbackTimer);
    fallbackTimer = 0;

    if (window.WVGate && typeof window.WVGate.markOvertureSeen === 'function') {
      window.WVGate.markOvertureSeen();
    } else {
      try { sessionStorage.setItem('wv_overture_seen', '1'); } catch (e) { /* unavailable */ }
    }

    el.classList.add('ovt-leaving');
    disposeGLResources();
    for (const fn of cleanupFns) fn();
    cleanupFns = [];

    const closeSeq = runSeq;
    const waitMs = isReduced() ? 20 : 860;
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      closeTimer = 0;
      if (closeSeq !== runSeq) return;
      el.hidden = true;
      el.classList.remove('ovt-leaving');
      root.classList.remove('wv-overture-open');
      const ov = document.getElementById('ov');
      if (ov) ov.removeAttribute('aria-hidden');
      closing = false;
      window.dispatchEvent(new CustomEvent('wv:overture-done'));
    }, waitMs);
  }

  function start2DFallback() {
    disposeGLResources();
    if (cv) {
      cv.width = 0;
      cv.height = 0;
      const fresh = cv.cloneNode(false);
      cv.replaceWith(fresh);
      cv = fresh;
    }
    el.dataset.mode = '2d';
    clearInterval(fallbackTimer);
    if (!isReduced()) {
      fallbackTimer = setInterval(() => {
        if (!active || closing) return;
        if (performance.now() < autoResumeAt) return;
        targetT = clamp(targetT + 0.055, 0, 1);
        t = targetT;
        syncTimelineUI();
        if (t >= 0.995) finishOverture();
      }, 950);
    }
  }

  function loadImage(url, signal) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      const abort = () => reject(new Error('Aborted'));
      if (signal) {
        if (signal.aborted) { abort(); return; }
        signal.addEventListener('abort', abort, { once: true });
      }
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load ${url}`));
      img.src = url;
    });
  }

  async function startWebGL(seq, tier) {
    el.dataset.mode = 'gl';
    let context = null;
    try {
      context = cv.getContext('webgl2', {
        alpha: false,
        antialias: tier === 'full',
        depth: true,
        powerPreference: 'high-performance',
      });
    } catch (e) { context = null; }
    if (!context || seq !== runSeq) {
      if (seq === runSeq) start2DFallback();
      return;
    }
    gl = context;

    const targetCv = cv;
    const onLost = (e) => {
      e.preventDefault();
      if (seq === runSeq && active) start2DFallback();
    };
    targetCv.addEventListener('webglcontextlost', onLost);
    cleanupFns.push(() => targetCv.removeEventListener('webglcontextlost', onLost));

    const ac = new AbortController();
    cleanupFns.push(() => ac.abort());

    const vaos = [], buffers = [], textures = [], fbos = [], rbos = [], programs = [];

    try {
      const atmoProg = buildProgram(gl, ATMO_VS, ATMO_FS, ['uRes', 'uChanUV', 'uStageUV', 'uHallVis', 'uTime']);
      const titleProg = buildProgram(gl, TITLE_VS, TITLE_FS, ['uVP', 'uModel', 'uTime', 'uLift', 'uTex', 'uAlpha', 'uDissolve', 'uHoverUV', 'uHoverAmt']);
      const waterProg = buildProgram(gl, WATER_VS, WATER_FS, ['uVP', 'uReflectTex', 'uEye', 'uTime', 'uWaterVis', 'uFog', 'uRippleScale', 'uRipples']);
      const linesProg = buildProgram(gl, PLAN_LINES_VS, PLAN_LINES_FS, ['uVP', 'uLift', 'uAlpha', 'uEye', 'uFog']);
      const cloudProg = buildProgram(gl, CLOUD_VS, CLOUD_FS, ['uVP', 'uRise', 'uTime', 'uPointSize', 'uDpr', 'uEye', 'uAlpha', 'uFog']);
      const motesProg = buildProgram(gl, MOTES_VS, MOTES_FS, ['uVP', 'uTime', 'uDpr', 'uEye', 'uAlpha']);
      programs.push(atmoProg.program, titleProg.program, waterProg.program, linesProg.program, cloudProg.program, motesProg.program);
      const atmoVao = gl.createVertexArray();
      vaos.push(atmoVao);

      // Quad for floating title (camera looks toward +Z, so +X is screen-left and -X is screen-right)
      const titleData = new Float32Array([
        4.6, -2.3, 0, 1,
        -4.6, -2.3, 1, 1,
        4.6, 2.3, 0, 0,
        -4.6, 2.3, 1, 0,
      ]);
      const titleVao = gl.createVertexArray();
      const titleVbo = gl.createBuffer();
      gl.bindVertexArray(titleVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, titleVbo);
      gl.bufferData(gl.ARRAY_BUFFER, titleData, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
      vaos.push(titleVao);
      buffers.push(titleVbo);

      // Water plane
      const waterData = new Float32Array([
        -60, -60, 60, -60, -60, 75,
        60, -60, 60, 75, -60, 75,
      ]);
      const waterVao = gl.createVertexArray();
      const waterVbo = gl.createBuffer();
      gl.bindVertexArray(waterVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, waterVbo);
      gl.bufferData(gl.ARRAY_BUFFER, waterData, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      vaos.push(waterVao);
      buffers.push(waterVbo);

      // Title texture
      const titleCanvas = makeTitleCanvas();
      const titleTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, titleTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, titleCanvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      textures.push(titleTex);

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (seq !== runSeq || !gl) return;
          drawTitleCanvas(titleCanvas);
          gl.bindTexture(gl.TEXTURE_2D, titleTex);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, titleCanvas);
          gl.generateMipmap(gl.TEXTURE_2D);
        }).catch(() => {});
      }

      // Floating gaslight motes
      const moteCount = tier === 'full' ? 68 : 38;
      const moteData = new Float32Array(moteCount * 4);
      for (let i = 0; i < moteCount; i++) {
        const s = (i + 0.5) / moteCount;
        const zone = i % 3;
        if (zone === 0) {
          const ang = i * 2.39996;
          const r = 1.2 + (i % 7) * 1.1;
          moteData[i * 4] = Math.cos(ang) * r;
          moteData[i * 4 + 1] = 4.0 + (i % 10) * 1.1;
          moteData[i * 4 + 2] = -4.0 + Math.sin(ang) * r;
        } else if (zone === 1) {
          moteData[i * 4] = ((i * 73) % 100 / 100 - 0.5) * 16.0;
          moteData[i * 4 + 1] = 1.2 + (i % 8) * 0.8;
          moteData[i * 4 + 2] = 9.0 + ((i * 37) % 100 / 100) * 6.0;
        } else {
          moteData[i * 4] = ((i * 53) % 100 / 100 - 0.5) * 20.0;
          moteData[i * 4 + 1] = 1.6 + (i % 9) * 0.9;
          moteData[i * 4 + 2] = 18.0 + ((i * 29) % 100 / 100) * 18.0;
        }
        moteData[i * 4 + 3] = s;
      }
      const motesVao = gl.createVertexArray();
      const motesVbo = gl.createBuffer();
      gl.bindVertexArray(motesVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, motesVbo);
      gl.bufferData(gl.ARRAY_BUFFER, moteData, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      vaos.push(motesVao);
      buffers.push(motesVbo);

      // Reflection FBO
      const reflectFbo = gl.createFramebuffer();
      const reflectTex = gl.createTexture();
      const reflectDepth = gl.createRenderbuffer();
      fbos.push(reflectFbo);
      textures.push(reflectTex);
      rbos.push(reflectDepth);
      let refW = 0, refH = 0;

      // Placeholder 1x1 lightmap until WebP finishes
      const lmTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, lmTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([38, 32, 24, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      textures.push(lmTex);

      glResources = { glb: null, vaos, buffers, textures, fbos, rbos, programs };

      // Sculpted parametric Salle Le Peletier point cloud (instant zero-latency build)
      const hallArr = buildEtherealHallPoints(tier);
      const cloudVao = gl.createVertexArray();
      const cloudVbo = gl.createBuffer();
      gl.bindVertexArray(cloudVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, cloudVbo);
      gl.bufferData(gl.ARRAY_BUFFER, hallArr, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      vaos.push(cloudVao);
      buffers.push(cloudVbo);
      const cloudCount = hallArr.length / 6;

      let linesVao = null, linesCount = 0;

      // Async fetch of Debret floor lines
      fetch('js/plan-lines.json', { signal: ac.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((planData) => {
          if (seq !== runSeq || !gl || !planData || !Array.isArray(planData.segs)) return;
          const segs = planData.segs;
          const arr = new Float32Array(segs.length * 6);
          for (let i = 0; i < segs.length; i++) {
            const [ax, az, bx, bz, ink] = segs[i];
            const o = i * 6;
            arr[o] = ax; arr[o + 1] = az; arr[o + 2] = ink;
            arr[o + 3] = bx; arr[o + 4] = bz; arr[o + 5] = ink;
          }
          linesVao = gl.createVertexArray();
          const linesVbo = gl.createBuffer();
          gl.bindVertexArray(linesVao);
          gl.bindBuffer(gl.ARRAY_BUFFER, linesVbo);
          gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
          gl.enableVertexAttribArray(0);
          gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
          vaos.push(linesVao);
          buffers.push(linesVbo);
          linesCount = segs.length * 2;
        })
        .catch(() => {});

      function ensureSize() {
        const dprCap = tier === 'full' ? 2.0 : 1.5;
        const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
        const w = Math.max(1, Math.round(cv.clientWidth * dpr));
        const h = Math.max(1, Math.round(cv.clientHeight * dpr));
        if (cv.width !== w || cv.height !== h) {
          cv.width = w;
          cv.height = h;
        }
        const scale = tier === 'full' ? 0.5 : 0.4;
        const rw = Math.max(2, Math.round(w * scale));
        const rh = Math.max(2, Math.round(h * scale));
        if (rw !== refW || rh !== refH) {
          refW = rw;
          refH = rh;
          gl.bindTexture(gl.TEXTURE_2D, reflectTex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, rw, rh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

          gl.bindRenderbuffer(gl.RENDERBUFFER, reflectDepth);
          gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, rw, rh);

          gl.bindFramebuffer(gl.FRAMEBUFFER, reflectFbo);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, reflectTex, 0);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, reflectDepth);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        }
        return dpr;
      }

      const reflectM = mat4ReflectY();
      const titleModel = new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 2.25, 1.5, 1,
      ]);

      function drawScenePass(vp, eye, fog, isReflect, titleAlpha, titleDissolve, linesAlpha, cloudAlpha, cloudRise, motesAlpha, dpr) {
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(false);

        // 1. Debret floor lines
        if (linesVao && linesAlpha > 0.01) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.useProgram(linesProg.program);
          const lvp = isReflect ? mat4Multiply(vp, reflectM) : vp;
          gl.uniformMatrix4fv(linesProg.u.uVP, false, lvp);
          gl.uniform1f(linesProg.u.uLift, isReflect ? 0.02 : 0.0);
          gl.uniform1f(linesProg.u.uAlpha, linesAlpha * (isReflect ? 0.45 : 1.0));
          gl.uniform3fv(linesProg.u.uEye, eye);
          gl.uniform1f(linesProg.u.uFog, fog);
          gl.bindVertexArray(linesVao);
          gl.drawArrays(gl.LINES, 0, linesCount);
          gl.bindVertexArray(null);
        }

        // 2. Ethereal Salle Le Peletier light-points cathedral
        if (cloudVao && cloudAlpha > 0.01) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          gl.useProgram(cloudProg.program);
          const cvp = isReflect ? mat4Multiply(vp, reflectM) : vp;
          gl.uniformMatrix4fv(cloudProg.u.uVP, false, cvp);
          gl.uniform1f(cloudProg.u.uRise, cloudRise);
          gl.uniform1f(cloudProg.u.uTime, clockTime);
          gl.uniform1f(cloudProg.u.uPointSize, tier === 'full' ? 2.5 : 2.9);
          gl.uniform1f(cloudProg.u.uDpr, isReflect ? dpr * 0.55 : dpr);
          gl.uniform3fv(cloudProg.u.uEye, eye);
          gl.uniform1f(cloudProg.u.uAlpha, cloudAlpha * (isReflect ? 0.65 : 1.0));
          gl.uniform1f(cloudProg.u.uFog, fog);
          gl.bindVertexArray(cloudVao);
          gl.drawArrays(gl.POINTS, 0, cloudCount);
          gl.bindVertexArray(null);
        }

        // 4. Floating gaslight motes
        if (motesAlpha > 0.01) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          gl.depthMask(false);
          gl.useProgram(motesProg.program);
          const mvp = isReflect ? mat4Multiply(vp, reflectM) : vp;
          gl.uniformMatrix4fv(motesProg.u.uVP, false, mvp);
          gl.uniform1f(motesProg.u.uTime, clockTime);
          gl.uniform1f(motesProg.u.uDpr, isReflect ? dpr * 0.5 : dpr);
          gl.uniform3fv(motesProg.u.uEye, eye);
          gl.uniform1f(motesProg.u.uAlpha, motesAlpha * (isReflect ? 0.5 : 1.0));
          gl.bindVertexArray(motesVao);
          gl.drawArrays(gl.POINTS, 0, moteCount);
          gl.bindVertexArray(null);
        }

        // 5. Floating Beat 1 typography
        if (titleAlpha > 0.01) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
          gl.useProgram(titleProg.program);
          const tm = isReflect ? mat4Multiply(reflectM, titleModel) : titleModel;
          gl.uniformMatrix4fv(titleProg.u.uVP, false, vp);
          gl.uniformMatrix4fv(titleProg.u.uModel, false, tm);
          gl.uniform1f(titleProg.u.uTime, clockTime);
          gl.uniform1f(titleProg.u.uLift, smoothstep(0.24, 0.42, t) * 1.4);
          gl.uniform1f(titleProg.u.uAlpha, titleAlpha);
          gl.uniform1f(titleProg.u.uDissolve, titleDissolve);
          gl.uniform2f(titleProg.u.uHoverUV, titleHoverUV[0], titleHoverUV[1]);
          gl.uniform1f(titleProg.u.uHoverAmt, titleHoverAmt);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, titleTex);
          gl.uniform1i(titleProg.u.uTex, 0);
          gl.bindVertexArray(titleVao);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          gl.bindVertexArray(null);
        }

        gl.depthMask(true);
      }

      lastFrame = performance.now();
      spawnRipple(0.0, 2.5, 0.75);

      function tick(now) {
        if (seq !== runSeq || !gl || !active) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) * 0.001));
        lastFrame = now;
        clockTime += dt;

        if (autoPlay && now >= autoResumeAt) {
          targetT = clamp(targetT + dt / DURATION_SEC, 0, 1);
        }
        const damp = 1 - Math.exp(-8 * dt);
        t = lerp(t, targetT, damp);
        smPtrX = lerp(smPtrX, ptrX, 1 - Math.exp(-6 * dt));
        smPtrY = lerp(smPtrY, ptrY, 1 - Math.exp(-6 * dt));
        titleHoverAmt = lerp(titleHoverAmt, titleHoverTarget, 1 - Math.exp(-5.5 * dt));
        syncTimelineUI();

        if (t >= 0.992 && autoPlay) {
          finishOverture();
          return;
        }

        const dpr = ensureSize();
        const aspect = cv.width / Math.max(1, cv.height);
        const cam = computeCameraState(t, aspect, smPtrX, smPtrY);
        const vp = mat4Multiply(
          mat4Perspective(cam.fov, aspect, 0.25, 240.0),
          mat4LookAt(cam.eye, cam.target),
        );
        lastVP = vp;

        const fadeOut = 1.0 - smoothstep(0.86, 0.985, t);
        const titleAlpha = (0.35 + 0.65 * smoothstep(0.0, 0.035, t)) * (1.0 - smoothstep(0.24, 0.36, t));
        const titleDissolve = smoothstep(0.18, 0.34, t);
        const linesAlpha = smoothstep(0.18, 0.30, t) * (1.0 - smoothstep(0.58, 0.78, t)) * fadeOut;
        const cloudAlpha = smoothstep(0.20, 0.34, t) * fadeOut;
        const cloudRise = smoothstep(0.24, 0.56, t);
        const motesAlpha = smoothstep(0.24, 0.42, t) * fadeOut;
        const waterVis = (1.0 - smoothstep(0.82, 0.96, t)) * fadeOut;
        const rippleScale = lerp(1.0, 0.45, smoothstep(0.28, 0.60, t));

        // Pass 1: Planar reflection FBO
        if (waterVis > 0.01) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, reflectFbo);
          gl.viewport(0, 0, refW, refH);
          gl.clearColor(0, 0, 0, 1);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          drawScenePass(vp, cam.eye, cam.fog, true, titleAlpha, titleDissolve, linesAlpha, cloudAlpha, cloudRise, motesAlpha, dpr);
        }

        // Pass 2: Main viewport
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, cv.width, cv.height);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        const chanUV = projectPointUV(vp, 0.0, 12.6, -4.0);
        const stageUV = projectPointUV(vp, 0.0, 4.5, 16.0);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.useProgram(atmoProg.program);
        gl.uniform2f(atmoProg.u.uRes, cv.width, cv.height);
        gl.uniform2f(atmoProg.u.uChanUV, chanUV[0], chanUV[1]);
        gl.uniform2f(atmoProg.u.uStageUV, stageUV[0], stageUV[1]);
        gl.uniform1f(atmoProg.u.uHallVis, cloudAlpha * cloudRise);
        gl.uniform1f(atmoProg.u.uTime, clockTime);
        gl.bindVertexArray(atmoVao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);

        if (waterVis > 0.01) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          gl.enable(gl.DEPTH_TEST);
          gl.useProgram(waterProg.program);
          gl.uniformMatrix4fv(waterProg.u.uVP, false, vp);
          gl.uniform3fv(waterProg.u.uEye, cam.eye);
          gl.uniform1f(waterProg.u.uTime, clockTime);
          gl.uniform1f(waterProg.u.uWaterVis, waterVis);
          gl.uniform1f(waterProg.u.uFog, cam.fog);
          gl.uniform1f(waterProg.u.uRippleScale, rippleScale);
          gl.uniform4fv(waterProg.u.uRipples, ripples);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, reflectTex);
          gl.uniform1i(waterProg.u.uReflectTex, 0);
          gl.bindVertexArray(waterVao);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
          gl.bindVertexArray(null);
        }

        drawScenePass(vp, cam.eye, cam.fog, false, titleAlpha, titleDissolve, linesAlpha, cloudAlpha, cloudRise, motesAlpha, dpr);
        rafId = requestAnimationFrame(tick);
      }

      rafId = requestAnimationFrame(tick);
    } catch (e) {
      console.warn('[overture] WebGL2 fallback:', e);
      if (seq === runSeq && active) start2DFallback();
    }
  }

  function wireInteractions() {
    let touchY = null;

    const onPointerMove = (e) => {
      ptrX = clamp((e.clientX / Math.max(1, window.innerWidth)) * 2 - 1, -1, 1);
      ptrY = clamp((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1, -1, 1);
      addPointerRipple(e.clientX, e.clientY, 0.55, false);
      if (glResources && lastVP && t < 0.34) {
        const rect = cv.getBoundingClientRect();
        if (rect.width && rect.height) {
          const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ndcY = 1 - ((e.clientY - rect.top) / rect.height) * 2;
          const hit = unprojectTitleHit(mat4Invert(lastVP), ndcX, ndcY);
          if (hit) {
            titleHoverUV[0] = lerp(titleHoverUV[0], hit[0], 0.45);
            titleHoverUV[1] = lerp(titleHoverUV[1], hit[1], 0.45);
            titleHoverTarget = 1.0;
          } else {
            titleHoverTarget = 0.0;
          }
        }
      } else {
        titleHoverTarget = 0.0;
      }
    };
    const onPointerLeave = () => { titleHoverTarget = 0.0; };
    const onPointerDown = (e) => {
      if (e.target.closest('.ovt-actions, .ovt-progress, .ovt-center')) return;
      addPointerRipple(e.clientX, e.clientY, 1.15, true);
      if (el.dataset.entered !== 'true') {
        enterOverture(null);
      }
      if (e.pointerType === 'touch') touchY = e.clientY;
    };
    const onTouchMove = (e) => {
      if (!e.touches.length || touchY === null) return;
      const y = e.touches[0].clientY;
      const dy = touchY - y;
      touchY = y;
      if (Math.abs(dy) > 1.5) {
        autoResumeAt = performance.now() + 2600;
        targetT = clamp(targetT + dy * 0.0014, 0, 1);
        if (el.dataset.mode === '2d') { t = targetT; syncTimelineUI(); }
        if (targetT >= 0.992) finishOverture();
      }
    };
    const onTouchEnd = () => { touchY = null; };
    const onWheel = (e) => {
      if (!active || closing) return;
      e.preventDefault();
      if (el.dataset.entered !== 'true') {
        clearTimeout(autoEnterTimer);
        autoEnterTimer = 0;
        el.dataset.entered = 'true';
        autoPlay = !isReduced();
      }
      autoResumeAt = performance.now() + 2400;
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      targetT = clamp(targetT + delta * 0.00045, 0, 1);
      if (el.dataset.mode === '2d') { t = targetT; syncTimelineUI(); }
      if (targetT >= 0.992) finishOverture();
    };
    const onKeyDown = (e) => {
      if (!active || closing) return;
      const menu = document.getElementById('menu');
      if (menu && !menu.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finishOverture();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        autoResumeAt = performance.now() + 2600;
        targetT = clamp(targetT + 0.08, 0, 1);
        if (el.dataset.mode === '2d') { t = targetT; syncTimelineUI(); }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        autoResumeAt = performance.now() + 2600;
        targetT = clamp(targetT - 0.08, 0, 1);
        if (el.dataset.mode === '2d') { t = targetT; syncTimelineUI(); }
      } else if (e.key === 'Tab') {
        const focusables = [entrySoundBtn, entrySilentBtn, dots[0], dots[1], dots[2], skipBtn].filter((n) => n && !n.disabled);
        if (!focusables.length) return;
        const idx = focusables.indexOf(document.activeElement);
        e.preventDefault();
        if (e.shiftKey) focusables[idx <= 0 ? focusables.length - 1 : idx - 1].focus();
        else focusables[idx < 0 || idx === focusables.length - 1 ? 0 : idx + 1].focus();
      }
    };

    const onDotClick = (e) => {
      const btn = e.target.closest('.ovt-dot');
      if (!btn) return;
      const idx = Number(btn.dataset.beat);
      if (!Number.isFinite(idx) || idx < 0 || idx >= BEAT_STOPS.length) return;
      autoResumeAt = performance.now() + 2600;
      targetT = BEAT_STOPS[idx];
      if (el.dataset.mode === '2d') { t = targetT; syncTimelineUI(); }
      if (idx === 2) finishOverture();
    };

    const enterOverture = (withSound) => {
      clearTimeout(autoEnterTimer);
      autoEnterTimer = 0;
      el.dataset.entered = 'true';
      if (withSound === true) {
        if (window.WVGate && typeof window.WVGate.unlockSound === 'function') window.WVGate.unlockSound();
      } else if (withSound === false) {
        try { localStorage.setItem('wv-sound', 'off'); localStorage.setItem('wv-nav-sound', 'off'); } catch (e) { /* unavailable */ }
        if (window.WVShellAudio && typeof window.WVShellAudio.setMuted === 'function') window.WVShellAudio.setMuted(true);
        window.dispatchEvent(new CustomEvent('wv-sound', { detail: { sound: 'off' } }));
      }
      autoPlay = !isReduced();
      autoResumeAt = 0;
      if (targetT < 0.24) targetT = 0.28;
      if (el.dataset.mode === '2d') {
        t = targetT;
        syncTimelineUI();
        if (isReduced()) finishOverture();
      }
    };
    const onEnterSound = () => enterOverture(true);
    const onEnterSilent = () => enterOverture(false);

    // Auto-enter after 1.5s if no action is taken so every visitor naturally reaches the menu
    clearTimeout(autoEnterTimer);
    autoEnterTimer = setTimeout(() => {
      autoEnterTimer = 0;
      if (active && !closing && el.dataset.entered !== 'true' && targetT < 0.24) {
        enterOverture(null);
      }
    }, AUTO_ENTER_MS);

    const onSkipClick = () => finishOverture();
    const onSoundSync = () => syncSoundButton();
    const onFocusIn = (e) => {
      if (!active || closing) return;
      const menu = document.getElementById('menu');
      if (menu && !menu.hidden) return;
      if (!el.contains(e.target)) el.focus({ preventScroll: true });
    };

    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerleave', onPointerLeave);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('focusin', onFocusIn);
    dots.forEach((d) => d.addEventListener('click', onDotClick));
    if (entrySoundBtn) entrySoundBtn.addEventListener('click', onEnterSound);
    if (entrySilentBtn) entrySilentBtn.addEventListener('click', onEnterSilent);
    if (skipBtn) skipBtn.addEventListener('click', onSkipClick);
    window.addEventListener('wv-sound', onSoundSync);
    window.addEventListener('wv-enter', onSoundSync);

    cleanupFns.push(() => {
      clearTimeout(autoEnterTimer);
      autoEnterTimer = 0;
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('focusin', onFocusIn);
      dots.forEach((d) => d.removeEventListener('click', onDotClick));
      if (entrySoundBtn) entrySoundBtn.removeEventListener('click', onEnterSound);
      if (entrySilentBtn) entrySilentBtn.removeEventListener('click', onEnterSilent);
      if (skipBtn) skipBtn.removeEventListener('click', onSkipClick);
      window.removeEventListener('wv-sound', onSoundSync);
      window.removeEventListener('wv-enter', onSoundSync);
    });
  }

  async function start({ force = false } = {}) {
    if (!force && window.WVGate && window.WVGate.overtureSeen && window.WVGate.overtureSeen()) return;
    const seq = ++runSeq;
    clearTimeout(closeTimer);
    closeTimer = 0;
    active = true;
    closing = false;
    t = 0;
    targetT = 0;
    autoPlay = false;
    autoResumeAt = 0;
    delete el.dataset.entered;
    clockTime = 0;
    ripples.fill(0);
    for (const fn of cleanupFns) fn();
    cleanupFns = [];
    disposeGLResources();

    root.classList.add('wv-overture-open');
    const ov = document.getElementById('ov');
    if (ov) ov.setAttribute('aria-hidden', 'true');
    el.classList.remove('ovt-leaving');
    el.hidden = false;
    syncSoundButton();
    syncTimelineUI();
    wireInteractions();
    el.focus({ preventScroll: true });

    if (isReduced() || currentTier() === 'light') {
      start2DFallback();
      return;
    }

    let tier = currentTier();
    if (window.WV_SYS && typeof window.WV_SYS.detect === 'function') {
      try {
        const res = await window.WV_SYS.detect();
        if (seq !== runSeq || !active) return;
        if (res && res.tier) tier = res.tier;
        if (res && res.reducedMotion) tier = 'light';
      } catch (e) { /* keep heuristic tier */ }
    }

    if (seq !== runSeq || !active) return;
    if (tier === 'light' || isReduced()) {
      start2DFallback();
      return;
    }
    startWebGL(seq, tier);
  }

  window.addEventListener('wv:replay-overture', () => start({ force: true }));
  window.addEventListener('wv:tier-change', (e) => {
    if (!active || closing) return;
    const nextTier = e.detail && e.detail.tier;
    if (nextTier === 'light') {
      start2DFallback();
    } else if ((nextTier === 'full' || nextTier === 'balanced') && el.dataset.mode === '2d' && !isReduced()) {
      startWebGL(runSeq, nextTier);
    }
  });

  const params = new URLSearchParams(location.search);
  const deepLinked = params.has('p');
  const seen = window.WVGate && window.WVGate.overtureSeen && window.WVGate.overtureSeen();
  if (!deepLinked && !seen) {
    start({ force: false });
  }

  return { start, skip: finishOverture };
}

createOvertureController();

// Je suis le spectre d'une rose que tu portais hier au bal.
