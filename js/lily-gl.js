// The lily of light and the story spine (comment 91), two WebGL passes on one canvas that stays on screen while the
// page scrolls over it. Pass 1, full screen: night, a moon shaft, slow fog, and the lily's own light breathing round
// its heart in Act II moonlight (#8fa5c2). Pass 2, points: the lily (six tepals, stamens; it opens as the visitor
// scrolls), the sparks it sends down, the stem that becomes the spine of the 1841 story, its six vertebrae, and the
// side roots where later versions turn the story. The lily is computed in its own space; everything else sits at
// page coordinates (js/prism.js measures the page), so the text and the light never drift apart.

const VS1 = 'attribute vec2 aQ; varying vec2 vQ; void main() { vQ = aQ; gl_Position = vec4(aQ, 0.0, 1.0); }';
const FS1 = `
precision highp float;
varying vec2 vQ;
uniform vec2 uRes, uLily;       // canvas size and the lily's heart, in canvas pixels (y down)
uniform float uScale, uTime, uBreath, uOpen;
const vec3 MOON = vec3(0.561, 0.647, 0.761);
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec2 px = vec2((vQ.x * 0.5 + 0.5) * uRes.x, (0.5 - vQ.y * 0.5) * uRes.y);
  vec2 d = (px - uLily) / uScale;                       // in lily units
  float r2 = dot(d, d);
  vec3 col = vec3(0.012, 0.015, 0.024) + vec3(0.02, 0.025, 0.04) * (1.0 - vQ.y) * 0.5;
  // The moon's shaft, falling onto the lily from above.
  float shaft = exp(-pow(d.x / (0.55 + max(-d.y, 0.0) * 0.12), 2.0)) * smoothstep(0.6, -2.5, d.y);
  float f = noise(px / 140.0 + vec2(0.0, -uTime * 0.05)) * 0.6 + noise(px / 55.0 + vec2(uTime * 0.03, 0.0)) * 0.4;
  col += MOON * shaft * (0.05 + 0.09 * f);
  // The lily's light, swelling with the breath, held in fog.
  float glow = exp(-r2 * 1.4) * (0.10 + 0.30 * uBreath) * (0.6 + 0.4 * uOpen) + exp(-r2 * 0.12) * (0.03 + 0.05 * uBreath);
  col += MOON * glow * (0.75 + 0.5 * f);
  col += MOON * 0.025 * f * f;
  float dither = (hash(px + uTime) - 0.5) / 255.0;
  gl_FragColor = vec4(col / (1.0 + col * 0.3) + dither, 1.0);
}`;

// aA, aB per point. Lily points (type < 4): aA = (u along, v across, k petal or stamen, 0). Page points (type >= 10):
// aA = (x, y in page pixels, reveal at page y, along), aB.z = the version slot that lights it (-1 none).
// Types: 0 tepal, 1 stamen, 2 anther, 3 pistil, 10 spine, 11 vertebra, 12 turn root, 13 mote, 14 spark, 15 root hair.
const VS2 = `
precision highp float;
attribute vec4 aA, aB;
uniform vec2 uRes, uLily;
uniform float uScale, uOpen, uTime, uBreath, uOff, uFront, uSpark, uYaw, uDpr, uAny;
uniform float uLit[24];
varying vec3 vC; varying float vA;
vec3 tepal(float u, float v, float k) {
  float inner = mod(k, 2.0);
  float phi = k * 1.0472 + 0.25;
  float L = inner > 0.5 ? 0.94 : 1.0;
  float th0 = mix(1.42, 0.95, uOpen), curl = mix(0.2, 2.3, uOpen);
  vec2 q = vec2(0.05, 0.0); float ds = u * L / 8.0;
  for (int i = 0; i < 8; i++) { float t = u * (float(i) + 0.5) / 8.0; float th = th0 - curl * pow(t, 1.7); q += vec2(cos(th), sin(th)) * ds; }
  float w = 0.27 * sin(3.14159 * pow(u, 0.72)) * (1.0 - 0.25 * u) * (inner > 0.5 ? 1.12 : 1.0) * mix(0.7, 1.0, uOpen);
  vec3 dir = vec3(cos(phi), 0.0, sin(phi)), side = vec3(-sin(phi), 0.0, cos(phi));
  return dir * (q.x - 0.06 * v * v * w * 4.0) + side * v * w + vec3(0.0, q.y + 0.08 * v * v * w, 0.0);
}
void main() {
  float type = aB.x, seed = aB.y, slot = aB.z;
  vec2 px; float a = 0.0, size = 2.0; vec3 col = vec3(0.86, 0.9, 1.0);
  if (type < 4.0) {
    vec3 p;
    float k = aA.z;
    if (type < 0.5) p = tepal(aA.x, aA.y, k);
    else if (type < 3.5 && type > 2.5) p = vec3(0.0, aA.x * 0.62, 0.0);
    else {
      float phi = k * 1.0472, el = mix(1.35, 1.05, uOpen), u = aA.x;
      p = vec3(cos(phi), 0.0, sin(phi)) * (0.04 + u * 0.62 * cos(el) + u * u * 0.08 * uOpen) + vec3(0.0, u * 0.68 * sin(el), 0.0);
    }
    p *= 1.0 + 0.03 * uBreath;
    float c = cos(uYaw), s = sin(uYaw);
    p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
    float cp = cos(0.62), sp = sin(0.62);                                // tilt the cup toward the viewer
    p = vec3(p.x, p.y * cp - p.z * sp, p.y * sp + p.z * cp);
    float persp = 1.0 / (1.0 - p.z * 0.22);
    px = uLily + vec2(p.x, -p.y) * uScale * persp;
    float front = 0.55 + 0.45 * clamp(p.z + 0.5, 0.0, 1.0);
    if (type < 0.5) { size = 1.7; a = (0.22 + 0.28 * uBreath) * front * (0.55 + 0.45 * abs(aA.y)); col = mix(vec3(0.62, 0.71, 0.84), vec3(0.95, 0.97, 1.0), abs(aA.y) * 0.6 + aA.x * 0.3); }
    else if (type < 1.5) { size = 1.3; a = 0.35 * front; col = vec3(0.75, 0.82, 0.95); }
    else if (type < 2.5) { size = 4.5 + 1.5 * uBreath; a = 0.9 * front; col = vec3(0.92, 0.95, 1.0); }
    else { size = 1.6; a = 0.5; }
    size *= uScale / 160.0;
  } else {
    float y = aA.y - uOff;
    px = vec2(aA.x, y);
    float g = clamp((uFront - aA.z) / 60.0, 0.0, 1.0);
    float lit = slot >= 0.0 ? uLit[int(slot + 0.5)] : 0.0;
    if (type < 10.5) { size = 2.2; a = 0.5 * g * step(uLily.y + uScale * 0.1, y); a += exp(-max(uFront - aA.z, 0.0) / 40.0) * g * 0.9; }
    else if (type < 11.5) { size = 2.4; a = 0.85 * g; col = vec3(0.92, 0.95, 1.0); }
    else if (type < 12.5) { size = 1.8; a = 0.38 * g; a += exp(-max(uFront - aA.z, 0.0) / 40.0) * g * 0.7;
      if (uAny > 0.5) { if (lit > 0.5) { float fl = pow(0.5 + 0.5 * sin(aA.w * 0.09 - uTime * 3.0), 6.0); a = 0.75 + 0.6 * fl; size = 2.4; col = vec3(1.0); } else a *= 0.35; } }
    else if (type < 13.5) { size = 1.4 + seed * 1.6; a = (0.12 + 0.18 * sin(uTime * (0.5 + seed) + seed * 50.0)) * (0.4 + 0.6 * seed); px.y += sin(uTime * 0.2 + seed * 30.0) * 6.0; }
    else if (type < 14.5) {
      float t = clamp((uSpark - seed * 0.45) / 0.55, 0.0, 1.0);
      float e = t * t * (3.0 - 2.0 * t);
      vec2 from = uLily + vec2(0.0, 0.1 * uScale);
      vec2 to = vec2(aA.x, y);
      vec2 mid = vec2(mix(from.x, to.x, 0.5) + (seed - 0.5) * uScale * 2.4, mix(from.y, to.y, 0.35));
      px = mix(mix(from, mid, e), mix(mid, to, e), e);
      a = sin(3.14159 * t) * 0.95; size = 2.6; col = vec3(1.0, 0.98, 0.94);
    }
    else { size = 1.3; a = 0.28 * g * (1.0 - aA.w); }
    a *= 0.85 + 0.25 * uBreath;
  }
  if (a <= 0.003) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; vC = vec3(0.0); return; }
  gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);
  gl_PointSize = max(1.0, size * 2.4 * uDpr);
  vA = a; vC = col;
}`;
const FS2 = `
precision mediump float;
varying vec3 vC; varying float vA;
void main() {
  vec2 d = gl_PointCoord * 2.0 - 1.0; float r2 = dot(d, d);
  if (r2 > 1.0) discard;
  float a = (exp(-r2 * 5.0) * 0.45 + exp(-r2 * 22.0)) * vA;
  gl_FragColor = vec4(vC * a, a);
}`;

export function lilyGL(canvas, opt = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: true });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, v)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); return P; };
  let P1, P2;
  try { P1 = prog(VS1, FS1); P2 = prog(VS2, FS2); } catch (e) { console.warn(e); return null; }
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const uni = (P, n) => Object.fromEntries(n.map((k) => [k, gl.getUniformLocation(P, k)]));
  const u1 = uni(P1, ['uRes', 'uLily', 'uScale', 'uTime', 'uBreath', 'uOpen']);
  const u2 = uni(P2, ['uRes', 'uLily', 'uScale', 'uOpen', 'uTime', 'uBreath', 'uOff', 'uFront', 'uSpark', 'uYaw', 'uDpr', 'uAny', 'uLit']);
  const aQ = gl.getAttribLocation(P1, 'aQ'), aA = gl.getAttribLocation(P2, 'aA'), aB = gl.getAttribLocation(P2, 'aB');
  const lilyBuf = gl.createBuffer(), pageBuf = gl.createBuffer(); let nLily = 0, nPage = 0;
  let w = 1, h = 1, d = 1, scale = 1;
  const maxDpr = opt.maxDpr || 1.5;
  function fit() {
    const r = canvas.getBoundingClientRect(); d = Math.min(devicePixelRatio || 1, maxDpr) * scale;
    w = Math.max(1, Math.round(r.width * d)); h = Math.max(1, Math.round(r.height * d));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  fit();
  const pts = (buf, n) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(aA); gl.vertexAttribPointer(aA, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(aB); gl.vertexAttribPointer(aB, 4, gl.FLOAT, false, 32, 16);
    gl.drawArrays(gl.POINTS, 0, n);
  };
  return {
    fit,
    get scale() { return scale; },
    setScale(s) { if (Math.abs(s - scale) > 0.01) { scale = s; fit(); } },
    lily(data) { gl.bindBuffer(gl.ARRAY_BUFFER, lilyBuf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); nLily = data.length / 8; },
    page(data) { gl.bindBuffer(gl.ARRAY_BUFFER, pageBuf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); nPage = data.length / 8; },
    // s: { lily: [x, y] CSS px in the canvas, scale, open, time, breath, off (page y at the canvas top), front, spark, yaw, lit, any }
    draw(s) {
      gl.viewport(0, 0, w, h);
      gl.disable(gl.BLEND);
      gl.useProgram(P1);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(aQ); gl.vertexAttribPointer(aQ, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(u1.uRes, w, h); gl.uniform2f(u1.uLily, s.lily[0] * d, s.lily[1] * d); gl.uniform1f(u1.uScale, s.scale * d);
      gl.uniform1f(u1.uTime, s.time); gl.uniform1f(u1.uBreath, s.breath); gl.uniform1f(u1.uOpen, s.open);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disableVertexAttribArray(aQ);
      gl.useProgram(P2);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform2f(u2.uRes, w / d, h / d); gl.uniform2f(u2.uLily, s.lily[0], s.lily[1]); gl.uniform1f(u2.uScale, s.scale);
      gl.uniform1f(u2.uOpen, s.open); gl.uniform1f(u2.uTime, s.time); gl.uniform1f(u2.uBreath, s.breath);
      gl.uniform1f(u2.uOff, s.off); gl.uniform1f(u2.uFront, s.front); gl.uniform1f(u2.uSpark, s.spark); gl.uniform1f(u2.uYaw, s.yaw);
      gl.uniform1f(u2.uDpr, d); gl.uniform1f(u2.uAny, s.any ? 1 : 0); gl.uniform1fv(u2.uLit, s.lit);
      if (nPage) pts(pageBuf, nPage);
      if (nLily) pts(lilyBuf, nLily);
      gl.disableVertexAttribArray(aA); gl.disableVertexAttribArray(aB);
    },
  };
}

// The lily's points: six tepals drawn densest along their edges and midribs, six stamens with anthers, the pistil.
export function lilyPoints(lite) {
  const out = [], R = rnd(1841), put = (a, b, c, type, seed) => out.push(a, b, c, 0, type, seed, -1, 0);
  const per = lite ? 380 : 720;
  for (let k = 0; k < 6; k++) for (let n = 0; n < per; n++) {
    const u = Math.pow(R(), 0.8), r = R();
    const v = r < 0.35 ? (R() < 0.5 ? -1 : 1) * (0.92 + R() * 0.08) : r < 0.5 ? (R() - 0.5) * 0.06 : R() * 2 - 1;   // edges, midrib, body
    put(u, v, k, 0, R());
  }
  for (let k = 0; k < 6; k++) { for (let n = 0; n < 28; n++) put(n / 28, 0, k + 0.5, 1, R()); put(1, 0, k + 0.5, 2, R()); }
  for (let n = 0; n < 24; n++) put(n / 24, 0, 0, 3, R());
  return new Float32Array(out);
}

export function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
