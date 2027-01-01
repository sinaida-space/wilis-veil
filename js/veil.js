// The veil: one sheet of threads folded over a spine, two wings. Corners are led by a score, the sheet follows with its
// own inertia, and light runs across the threads as it turns. 800 to 1100 nodes on the CPU, the threads on the GPU.
import { glide } from './glide.js';
import { FILM } from './film.js';
const NU = 44, NV = 25;
const VS = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uP; uniform mat4 uVP; uniform vec3 uEye, uL0, uL1; uniform vec2 uN; uniform float uSeg, uTime, uGain, uFold, uPx, uCross;
out vec3 vC;
float h(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
vec4 cw(float t) { float a = t * t, b = a * t; return vec4(-b + 2. * a - t, 3. * b - 5. * a + 2., -3. * b + 4. * a + t, b - a) * .5; }
vec4 cd(float t) { float a = t * t; return vec4(-3. * a + 4. * t - 1., 9. * a - 10. * t, -9. * a + 8. * t + 1., 3. * a - 2. * t) * .5; }
void surf(vec2 q, out vec3 p, out vec3 du, out vec3 dv) {
  vec2 g = clamp(q, 0., 1.) * (uN - 1.); ivec2 i = ivec2(min(floor(g), uN - 2.)); vec2 f = g - vec2(i);
  vec4 wx = cw(f.x), wy = cw(f.y), dx = cd(f.x), dy = cd(f.y); p = du = dv = vec3(0.);
  for (int b = 0; b < 4; b++) for (int a = 0; a < 4; a++) {
    vec3 s = texelFetch(uP, clamp(i + ivec2(a - 1, b - 1), ivec2(0), ivec2(uN) - 1), 0).xyz;
    p += s * wx[a] * wy[b]; du += s * dx[a] * wy[b]; dv += s * wx[a] * dy[b];
  }
}
void main() {
  float id = float(gl_InstanceID), t = float(gl_VertexID) / uSeg, own = h(id + 3.7);
  vec2 q = uCross > .5 ? vec2((id + .5 + (own - .5) * .7) / uCross, t) : vec2(t, (id + own * .9) / uGain);
  vec3 p, du, dv; surf(q, p, du, dv);
  vec3 n = normalize(cross(du, dv) + 1e-5), T = normalize((uCross > .5 ? dv : du) + 1e-5);
  // slow ripples travel along the threads and bend the light
  float w1 = q.x * 13. + sin(q.y * 7. + uTime * .2) * 1.3 - uTime * .5, w2 = q.x * 31. - q.y * 9. + uTime * .34, hold = min(1., 4. * q.x * (1. - q.x) + .15);
  p += n * (sin(w1) * .05 + sin(w2) * .014) * hold; T = normalize(T + n * (cos(w1) * .15 + cos(w2) * .07 + (own - .5) * .05) * hold);
  gl_Position = uVP * vec4(p, 1.); gl_PointSize = uPx;
  // light on a thread: it shines where the thread stands across the way from lamp to eye
  vec3 V = normalize(uEye - p), A = uL0 - p, B = uL1 - p; float ra = length(A), rb = length(B);
  float ha = dot(T, normalize(A / ra + V)), hb = dot(T, normalize(B / rb + V));
  float sa = pow(max(0., 1. - ha * ha), 620.), sb = pow(max(0., 1. - hb * hb), 340.);
  float wa = pow(max(0., 1. - ha * ha), 9.);
  float fa = 34. / (8. + ra * ra), fb = 26. / (8. + rb * rb);
  float grain = h(id * 7.13 + floor(t * uSeg) * 3.31), spark = .35 + 1.3 * grain * grain;
  float edge = pow(abs(q.y * 2. - 1.), 24.) + .5 * exp(-pow((q.y - .5) * 34., 2.));
  float grazing = 1. - abs(dot(n, V));
  float base = .010 + .034 * pow(grazing, 4.) + .10 * edge + .020 * wa * fa;
  vec3 warm = vec3(1.05, .97, .88), white = vec3(1.), cool = vec3(.84, .94, 1.08);
  vec3 aim = normalize(vec3(uL0.x * .2, 1.6, 0.) - uL0); float cone = smoothstep(.80, .985, dot(-A / ra, aim)); cone = .10 + .90 * cone;   // one lamp, so the far corner is left to the dark
  vC = (white * base * cone + mix(white, warm, .6) * (sa * 1.25 + wa * wa * wa * .05) * fa * cone * spark + mix(white, cool, .8) * sb * fb * .62 * spark) * (.35 + 1.1 * own);
  if (uCross > .5) vC *= .5;
  vC *= uFold;                                       // folded, the same threads share a tenth of the space

}`;
const FS = `#version 300 es
precision highp float; in vec3 vC; out vec4 o; void main() { o = vec4(vC, 1.); }`;
// The floor: dust that only exists where light reaches it. The veil hangs between the lamp and the ground.
const GV = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec4 aP; uniform mat4 uVP; uniform vec3 uL0; uniform sampler2D uP; uniform vec2 uN; uniform float uTime, uPx, uOpen;
out vec3 vC;
void main() {
  vec3 p = aP.xyz; p.y += .02 * sin(uTime * .6 + aP.w * 40.);
  vec2 c = p.xz - vec2(uL0.x * .35, .2); float pool = exp(-dot(c * vec2(.40, .5), c * vec2(.40, .5)));
  float sh = 0.; vec3 d = uL0 - p;
  for (int i = 0; i < 40; i++) {               // the sheet's own shadow, from forty of its nodes
    vec2 g = fract(vec2(.7548777, .5698403) * float(i + 1)); vec3 s = texelFetch(uP, ivec2(g * (uN - 1.)), 0).xyz;
    float k = clamp((s.y - p.y) / max(d.y, .1), 0., 1.); vec2 e = (p + d * k - s).xz; sh += exp(-dot(e, e) * 3.2);
  }
  float lit = pool * mix(1., .16, min(1., sh * .85));
  gl_Position = uVP * vec4(p, 1.); gl_PointSize = clamp(uPx * 9. / gl_Position.w, 1., 4.);
  vC = vec3(1., .96, .9) * lit * (.16 + .34 * aP.w) * uOpen;
}`;
const QV = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }`;
const CF = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D uT; uniform vec2 uRes; uniform float uDpr, uTime; out vec4 o;
${FILM}
vec3 halo(vec2 uv) {
  if (min(uRes.x,uRes.y) < 600.*uDpr)
    return textureLod(uT,uv,3.).rgb*.72+textureLod(uT,uv,5.).rgb* .48;
  vec3 s = vec3(0.); vec2 e = 9. * uDpr / uRes;
  for (int i = 0; i < 4; i++) { vec2 q = uv + e * vec2(float(i & 1) * 2. - 1., float(i >> 1) * 2. - 1.); s += textureLod(uT, q, 2.4).rgb * .7 + textureLod(uT, q, 4.6).rgb * .5; } return s * .25; }
void main() { vec2 uv = gl_FragCoord.xy / uRes; vec3 c = texture(uT, uv).rgb + halo(uv) * .30; float d = dot(c, vec3(.3, .55, .15));
  vec3 lit = filmTone(d * 2.1) * mix(vec3(1.), c / max(d, 1e-4), .8);
  o = vec4(filmGrain(lit, gl_FragCoord.xy / uDpr, uTime), 1.); }`;
const FF = `#version 300 es
precision highp float; out vec4 o; void main() { o = vec4(0.); }`;

// Six corners per pose: spine left, spine right, front hem left, right, back hem left, right.
export const SCORE = [
  { n: 'closed', a: [[-2.2, 3.5, -.3], [2.4, 3.9, -.2], [-2.0, 3.2, .1], [2.2, 3.55, .15], [-2.1, 3.25, -.6], [2.3, 3.6, -.5]], c: .1, l: [-1, 7, 3], m: [3, 5, -6] },
  { n: 'open', a: [[-5.0, 4.15, -1.4], [2.3, 3.1, .2], [-5.6, 1.9, .8], [5.2, -.1, 1.5], [-3.6, 4.5, -3.0], [3.2, 4.0, -2.2]], c: .62, l: [-2.6, 6.2, 4], m: [4, 5, -5] },
  { n: 'taut', a: [[-2.4, 4.3, .2], [3.0, 2.5, -1.6], [-5.2, .9, .5], [2.2, .5, 1.8], [-1.0, 3.9, -3.4], [5.6, 4.1, -1.0]], c: .85, l: [2.6, 6.4, 3.4], m: [-4, 4, -5] },
  { n: 'wrapped', a: [[-.9, 4.1, -.3], [1.0, 4.0, -.3], [-1.9, .1, .9], [.5, -.25, 1.3], [.1, -.2, -1.3], [2.1, .15, -.7]], c: .5, l: [-.6, 7, 2.6], m: [2.6, 3, -5] },
];
const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
function program(gl, v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; }

// seat: where the veil stands on the screen, [x, y] of its centre in clip space and its size. words: draws letters in the same light.
export function createVeil(cv, { calm = false, words: lettering = null, seat = [0, 0, 1], start = 0 } = {}) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  gl.getExtension('OES_texture_float_linear');
  const small = Math.min(innerWidth, innerHeight) < 600, WARP = small ? 320 : 640, WEFT = small ? 40 : 70, SEG = small ? 180 : 300, GROUND = small ? 16000 : 46000;
  const words = lettering?.(gl, program);
  const thread = program(gl, VS, FS), ground = program(gl, GV, FS), comp = program(gl, QV, CF), fade = program(gl, QV, FF), none = gl.createVertexArray(), vg = gl.createVertexArray();
  const dust = new Float32Array(GROUND * 4); for (let i = 0; i < GROUND; i++) { const r = Math.random; dust.set([(r() - .5) * 17, -1.55 + r() * r() * .12, (r() - .62) * 9, r()], i * 4); }
  gl.bindVertexArray(vg); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, dust, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  const N = NU * NV, X = new Float32Array(N * 4), V = new Float32Array(N * 3), H = new Float32Array(N * 3), tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NU, NV, 0, gl.RGBA, gl.FLOAT, X); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const fb = gl.createFramebuffer(), tx = gl.createTexture(); let W = 0, HH = 0, dpr = 1, time = 0, last = 0, s = start, target = start, first = true, eye = [0, 1.3, 11.5], VP = new Float32Array(16), right, up, foc, asp;
  const hand = { x: 0, y: 0, vx: 0, vy: 0, on: 0, ex: 0, ey: 0 };
  const A = SCORE[0].a.map(p => p.slice()), AV = A.map(() => [0, 0, 0]), LAG = [5.2, 4.4, 3.1, 2.6, 3.6, 2.9], L0 = [0, 7, 3], L1 = [3, 5, -6]; let conc = .1;
  const drift = glide(3.4); drift(start, 0, true);
  const lightV = [0, 0];
  function size() { dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.5); const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr); if (w === W && h === HH) return; W = cv.width = w; HH = cv.height = h; gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, HH, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); first = true; }
  function camera() {
    asp = W / HH; const f = foc = 1 / Math.tan(.29), d = asp < 1 ? 11.5 / Math.max(.52, asp * .92) : 11.5, yaw = hand.ex * .05 + (s - 1.5) * .05; eye = [Math.sin(yaw) * d, 1.35, Math.cos(yaw) * d];
    const z = [Math.sin(yaw), 0, Math.cos(yaw)]; right = [z[2], 0, -z[0]]; up = [0, 1, 0]; const ty = asp < 1 ? .2 : 1.35, n = .1, fr = 80;
    const e = [eye[0], ty, eye[2]]; eye = e; const v = [right[0], 0, z[0], 0, 0, 1, 0, 0, right[2], 0, z[2], 0, -(right[0] * e[0] + right[2] * e[2]), -ty, -(z[0] * e[0] + z[2] * e[2]), 1];
    const P = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0];
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let q = 0; for (let k = 0; k < 4; k++) q += P[k * 4 + r] * v[c * 4 + k]; VP[c * 4 + r] = q; }
    for (let c = 0; c < 4; c++) for (const r of [0, 1]) VP[c * 4 + r] = VP[c * 4 + r] * seat[2] + VP[c * 4 + 3] * seat[r];
  }
  function pose(dt) {
    s = drift(target, dt, calm); const i = Math.min(SCORE.length - 2, Math.floor(s)), t = ease(Math.min(1, Math.max(0, s - i))), a = SCORE[i], b = SCORE[i + 1];
    const br = calm ? 0 : Math.sin(time * .8976);                                   // one breath in seven seconds, two per cent
    conc = lerp(a.c, b.c, t) + br * .02;
    for (let k = 0; k < 6; k++) for (let c = 0; c < 3; c++) {
      const g = lerp(a.a[k][c], b.a[k][c], t) * (c === 0 && asp < 1 ? .74 : 1), mid = c === 1 ? 2.6 : 0, to = mid + (g - mid) * (1 + .02 * br * (k & 1 ? 1 : .6)) + (calm ? 0 : .035 * Math.sin(time * (.31 + k * .07) + k * 2.1 + c));
      if (calm || first) { A[k][c] = to; AV[k][c] = 0; continue; }
      AV[k][c] += ((to - A[k][c]) * LAG[k] * LAG[k] * .7 - AV[k][c] * LAG[k] * 1.15) * dt; A[k][c] += AV[k][c] * dt;
    }
    hand.ex += (hand.x * hand.on - hand.ex) * (1 - Math.exp(-dt / .5)); hand.ey += (hand.y * hand.on - hand.ey) * (1 - Math.exp(-dt / .5));
    for (let c = 0; c < 3; c++) { L0[c] = lerp(a.l[c], b.l[c], t); L1[c] = lerp(a.m[c], b.m[c], t); } L0[0] += hand.ex * 2.6; L0[1] += hand.ey * .8; L1[0] -= hand.ex * 1.6;
  }
  function home() {
    const pw = x => 1 - Math.pow(Math.abs(2 * x - 1), 1.35);
    for (let j = 0; j < NV; j++) { const v = j / (NV - 1), back = v > .5, q = back ? (v - .5) * 2 : 1 - v * 2, L = back ? 4 : 2;   // q: 0 at the spine, 1 at the hem
      for (let i = 0; i < NU; i++) { const u0 = i / (NU - 1), u = .5 + (u0 - .5) * (1 - conc * .22 * pw(q)), w = q * (1 - conc * .42 * pw(u0)), o = (j * NU + i) * 3;
        for (let c = 0; c < 3; c++) { const sp = lerp(A[0][c], A[1][c], u), he = lerp(A[L][c], A[L + 1][c], u); H[o + c] = lerp(sp, he, w); }
        H[o + 1] -= .22 * conc * pw(u0) * (1 - q);                                      // the spine hangs a little between its two ends
      } }
  }
  function step(dt) {
    const T = 520, K = 17, D = 2.5, aspX = foc / asp, reach = .34, on = hand.on;
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const n = j * NU + i, a = n * 4, o = n * 3, l = i ? n - 1 : n, r = i < NU - 1 ? n + 1 : n, d = j ? n - NU : n, e = j < NV - 1 ? n + NU : n;
      let fx = 0, fy = 0, fz = 0;
      if (on > .01) {                                                                 // the hand: near threads lean to it and are carried along
        const dx = X[a] - eye[0], dy = X[a + 1] - eye[1], dz = X[a + 2] - eye[2], z = -(dx * Math.sin(Math.atan2(eye[0], eye[2])) + dz * Math.cos(Math.atan2(eye[0], eye[2])));
        const sx = (dx * right[0] + dz * right[2]) / z * aspX, sy = dy / z * foc, ax = (hand.x - sx) * asp, ay = hand.y - sy, q = Math.exp(-(ax * ax + ay * ay) / (reach * reach)) * on;
        fx = q * (ax * 26 + hand.vx * 15); fy = q * (ay * 26 + hand.vy * 15); fz = q * 9;
      }
      const wind = calm ? 0 : .5 * Math.sin(time * .7 + i * .21 + j * .13);
      for (let c = 0; c < 3; c++) {
        const x = X[a + c], lap = (X[l * 4 + c] + X[r * 4 + c] - 2 * x) + (X[d * 4 + c] + X[e * 4 + c] - 2 * x), hl = (H[l * 3 + c] + H[r * 3 + c] + H[d * 3 + c] + H[e * 3 + c] - 4 * H[o + c]);
        V[o + c] += (T * (lap - hl * .7) + K * (H[o + c] - x) - D * V[o + c] + (c === 0 ? fx : c === 1 ? fy : fz + wind)) * dt;
      }
    }
    for (let n = 0; n < N; n++) { X[n * 4] += V[n * 3] * dt; X[n * 4 + 1] += V[n * 3 + 1] * dt; X[n * 4 + 2] += V[n * 3 + 2] * dt; }
  }
  let cpu = 0;
  function frame(now) {
    size(); const dt = Math.min(.034, last ? (now - last) / 1000 : .016); last = now; time += calm ? 0 : dt; const t0 = performance.now();
    asp = W / HH; pose(dt); camera(); home(); if (first || calm) { for (let n = 0; n < N; n++) { X[n * 4] = H[n * 3]; X[n * 4 + 1] = H[n * 3 + 1]; X[n * 4 + 2] = H[n * 3 + 2]; } V.fill(0); } else { const k = Math.max(1, Math.ceil(dt / .0085)); for (let i = 0; i < k; i++) step(dt / k); }
    hand.vx *= Math.exp(-dt / .12); hand.vy *= Math.exp(-dt / .12); cpu += (performance.now() - t0 - cpu) * .05;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NU, NV, gl.RGBA, gl.FLOAT, X);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, HH);
    if (first || calm) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } else { gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA); gl.blendColor(0, 0, 0, Math.exp(-dt / .055)); gl.useProgram(fade.p); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    const add = first || calm ? 1 : 1 - Math.exp(-dt / .055);
    gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); gl.blendColor(0, 0, 0, add);
    let u = ground.u; gl.useProgram(ground.p); gl.bindVertexArray(vg); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uL0, L0); gl.uniform2f(u.uN, NU, NV); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uPx, dpr); gl.uniform1f(u.uOpen, 1); gl.uniform1i(u.uP, 0); gl.drawArrays(gl.POINTS, 0, GROUND);
    u = thread.u; gl.useProgram(thread.p); gl.bindVertexArray(none); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uEye, eye); gl.uniform3fv(u.uL0, L0); gl.uniform3fv(u.uL1, L1); gl.uniform2f(u.uN, NU, NV); gl.uniform1f(u.uSeg, SEG); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uPx, dpr); gl.uniform1i(u.uP, 0); gl.uniform1f(u.uFold, lerp(.2, 1, ease(Math.min(1, s * 1.6))));
    gl.uniform1f(u.uGain, WARP); gl.uniform1f(u.uCross, 0); gl.drawArraysInstanced(gl.LINE_STRIP, 0, SEG + 1, WARP); gl.uniform1f(u.uCross, WEFT); gl.drawArraysInstanced(gl.LINE_STRIP, 0, SEG + 1, WEFT);
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, tx); gl.generateMipmap(gl.TEXTURE_2D);
    u = comp.u; gl.useProgram(comp.p); gl.uniform1i(u.uT, 0); gl.uniform2f(u.uRes, W, HH); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uTime, time); gl.drawArrays(gl.TRIANGLES, 0, 3); first = false;
    words?.(time, [.5 + L0[0]*.5*foc/asp/Math.hypot(eye[0],eye[2]), .78],
      [.5+.5*(hand.x*seat[2]+seat[0]),.5+.5*(hand.y*seat[2]+seat[1]),hand.on], tx);
  }
  return { frame, sit(...v) { seat = v; }, free() { gl.getExtension('WEBGL_lose_context')?.loseContext(); }, to(v) { target = Math.min(SCORE.length - 1, Math.max(0, v)); }, touch(x, y, on = 1) { x = (x - seat[0]) / seat[2]; y = (y - seat[1]) / seat[2]; if (hand.on) { hand.vx = Math.max(-1, Math.min(1, hand.vx + (x - hand.x) * 6)); hand.vy = Math.max(-1, Math.min(1, hand.vy + (y - hand.y) * 6)); } hand.x = x; hand.y = y; hand.on = on; }, get cpu() { return cpu; }, get lamp() { return [.5 + L0[0] * .5 * foc / asp / Math.hypot(eye[0], eye[2]), .22]; } };
}
