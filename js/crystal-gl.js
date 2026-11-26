// The breathing crystal and the roots of its versions (comment 90), in two WebGL passes on one canvas.
// Pass 1, one full-screen fragment pass: the lunar octahedron of comment 84 (exact ray clip of eight planes,
// refraction in, total internal reflection, six wavelengths for the fire), now lit from inside. A veil of fog in Act II
// moonlight (#8fa5c2) swirls in its heart; on the in-breath it thickens and reaches the faces, on the out-breath it
// thins back to the core. The same light pools on the floor of the glade under it and glows in the fog around it.
// Pass 2, points: the roots of the versions and the glade of light points they grow into (geometry from js/tree.js),
// drawn with the same camera, added on top. No models, no textures: everything is computed here.
// Technique after Maxime Heckel, "Refraction, dispersion, and other shader light effects" (per-wavelength IOR), and
// the classic convex-polyhedron ray clip (entry = latest entering plane, exit = earliest leaving plane).

const VS = 'attribute vec2 aQ; varying vec2 vQ; void main() { vQ = aQ; gl_Position = vec4(aQ, 0.0, 1.0); }';
const FS = `
precision highp float;
varying vec2 vQ;
uniform vec2 uRes, uCenter;  // uCenter: where the crystal sits on the canvas, in height units from the centre
uniform mat3 uRot;           // crystal orientation (turn about its axis, then tilt)
uniform vec3 uCam, uR, uU, uF;   // the observer: position and basis
uniform float uFocal, uTime, uBreath;

const float EL = 1.32;       // vertical stretch: a crystal, not a die
const float G = -1.75;       // the floor of the glade
const vec3 MOON = vec3(0.561, 0.647, 0.761);   // Act II light, #8fa5c2
const vec3 VEIL = vec3(0.70, 0.79, 0.92);      // the same light, brighter, for what glows

vec3 faceN(int i) {
  float sx = (i == 0 || i == 1 || i == 2 || i == 3) ? 1.0 : -1.0;
  float sy = (i == 0 || i == 1 || i == 4 || i == 5) ? 1.0 : -1.0;
  float sz = (i == 0 || i == 2 || i == 4 || i == 6) ? 1.0 : -1.0;
  return normalize(vec3(sx, sy / EL, sz));
}
float faceH() { return 1.0 / length(vec3(1.0, 1.0 / EL, 1.0)); }

// The night the crystal sees: a moon, soft strips of stage light, a few stars. Kept low, so the light inside leads.
vec3 env(vec3 d) {
  vec3 moon = normalize(vec3(-0.2, 0.9, 0.38));
  float m = dot(d, moon);
  vec3 col = mix(vec3(0.03, 0.04, 0.07), vec3(0.16, 0.2, 0.32), smoothstep(-0.4, 1.0, d.y));
  col += MOON * exp(-abs(d.y + 0.05) * 9.0) * 0.35;                                // mist on the horizon
  col += vec3(1.0, 0.98, 0.95) * smoothstep(0.9965, 0.9985, m) * 8.0;             // the moon's disc
  col += MOON * pow(max(m, 0.0), 24.0) * 1.1;                                     // its halo
  col += vec3(0.9, 0.94, 1.0) * smoothstep(0.07, 0.0, abs(d.y - 0.34)) * smoothstep(0.1, 0.9, d.z) * 2.2;
  col += vec3(0.75, 0.8, 1.0) * smoothstep(0.06, 0.0, abs(d.x + 0.15 * d.y - 0.62)) * smoothstep(-0.3, 0.6, -d.z) * 1.6;
  col += vec3(0.8, 0.85, 1.0) * smoothstep(0.06, 0.0, abs(d.x - 0.2 * d.y + 0.7)) * smoothstep(-0.2, 0.7, d.z) * 1.4;
  col += MOON * smoothstep(0.3, -0.6, d.y) * (0.15 + 0.5 * uBreath);              // the lit floor, seen from inside
  vec3 q = floor(d * 90.0);
  float h = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  col += vec3(0.8, 0.85, 1.0) * step(0.9985, h) * 1.2;
  return col;
}

float hitIn(vec3 o, vec3 d, out vec3 n) {
  float tin = -1e9, tout = 1e9; float H = faceH(); n = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    vec3 N = faceN(i); float dn = dot(d, N), dist = H - dot(o, N);
    if (abs(dn) < 1e-6) { if (dist < 0.0) return -1.0; continue; }
    float t = dist / dn;
    if (dn < 0.0) { if (t > tin) { tin = t; n = N; } } else { tout = min(tout, t); }
  }
  return (tin < tout && tin > 0.0) ? tin : -1.0;
}
float hitOut(vec3 p, vec3 d, out vec3 n) {
  float best = 1e9; float H = faceH(); n = vec3(0.0, 1.0, 0.0);
  for (int i = 0; i < 8; i++) {
    vec3 N = faceN(i); float dn = dot(d, N);
    if (dn > 1e-6) { float t = (H - dot(p, N)) / dn; if (t < best) { best = t; n = N; } }
  }
  return best;
}
float edgeDist(vec3 p) {
  float H = faceH(), a = 1e9, b = 1e9;
  for (int i = 0; i < 8; i++) { float g = H - dot(p, faceN(i)); if (g < a) { b = a; a = g; } else if (g < b) b = g; }
  return b;
}
float fresnel(float c, float n1, float n2) { float r = (n1 - n2) / (n1 + n2); r *= r; return r + (1.0 - r) * pow(1.0 - c, 5.0); }
vec3 wl(float t) { return clamp(abs(fract(t + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }

float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// The veil inside: noise turned in a slow vortex (faster near the axis), drifting upward.
float veil(vec3 q) {
  vec3 r = q;
  r.xz = rot2(uTime * 0.21 + 1.6 / (0.35 + length(q.xz)) + q.y * 0.7) * r.xz;
  return vnoise(r * 2.4 + vec3(0.0, -uTime * 0.11, 0.0)) * 0.62 + vnoise(r * 5.3 + vec3(uTime * 0.06, 0.0, 0.0)) * 0.38;
}

// Fog in the glade: a moon shaft from above, and the crystal's own light breathing in the fog around it.
vec3 fog(vec3 ro, vec3 rd, float tmax) {
  vec3 L = vec3(0.0, 7.0, -0.6), A = normalize(-L);
  float dc = length(ro);
  float t0 = max(0.4, dc - 4.5), t1 = min(tmax, dc + 4.0), dt = (t1 - t0) / float(FSTEPS);
  if (dt <= 0.0) return vec3(0.0);
  float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);   // dither the steps: no banding
  vec3 acc = vec3(0.0);
  for (int i = 0; i < FSTEPS; i++) {
    vec3 p = ro + rd * (t0 + (float(i) + j) * dt);
    vec3 lp = p - L; float along = dot(lp, A); float d = length(lp - A * along);
    float r = 0.12 + along * 0.1;
    float cone = (1.0 - smoothstep(r * 0.15, r, d)) * smoothstep(0.0, 3.0, along) * smoothstep(G - 0.2, G + 1.2, p.y);
    float n = vnoise(p * 1.3 + vec3(0.0, -uTime * 0.09, uTime * 0.03)) * 0.65 + vnoise(p * 3.2 - vec3(uTime * 0.05, 0.0, 0.0)) * 0.35;
    float dens = 0.2 + n * n * n * 2.4;
    float near = exp(-dot(p, p) * 0.55) * (0.25 + 1.1 * uBreath);                   // the crystal's light in the fog
    float low = exp(-max(p.y - G, 0.0) * 2.2) * exp(-dot(p.xz, p.xz) * 0.12) * (0.2 + 0.6 * uBreath);  // mist on the floor
    acc += VEIL * cone * dens * dt * 0.45 + MOON * (near + low) * dens * dt * 0.32;
    acc += vec3(0.02, 0.025, 0.045) * dens * dt * 0.15;
  }
  return acc;
}

void main() {
  vec2 uv = vQ * vec2(uRes.x / uRes.y, 1.0) - uCenter;
  vec3 wro = uCam, wrd = normalize(uR * uv.x + uU * uv.y + uF * uFocal);
  mat3 inv = mat3(uRot[0][0], uRot[1][0], uRot[2][0], uRot[0][1], uRot[1][1], uRot[2][1], uRot[0][2], uRot[1][2], uRot[2][2]);
  vec3 ro = inv * wro, rd = inv * wrd;
  float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(41.3, 289.1))) * 9137.7) - 0.5) / 255.0;

  // Light that spills out of the stone: a soft bloom around it, stronger on the in-breath.
  float dm = length(cross(wrd, -wro));
  vec3 bloom = VEIL * exp(-dm * dm * 1.4) * (0.03 + 0.1 * uBreath) * step(0.0, dot(-wro, wrd));

  vec3 n; float t = hitIn(ro, rd, n);
  if (t < 0.0) {
    vec3 c = bloom;
    float tf = 40.0;
    if (wrd.y < -1e-4) {                                     // the floor of the glade
      tf = (G - wro.y) / wrd.y;
      vec3 hp = wro + wrd * tf; float r2 = dot(hp.xz, hp.xz);
      c += MOON * (exp(-r2 * 0.9) * (0.05 + 0.32 * uBreath) + exp(-sqrt(r2) * 0.45) * 0.018);
    }
    c += fog(wro, wrd, tf);
    gl_FragColor = vec4(c / (1.0 + c * 0.3) + dither, 1.0);
    return;
  }
  vec3 p = ro + rd * t;
  float c = clamp(dot(-rd, n), 0.0, 1.0);
  float F = fresnel(c, 1.0, 1.55);
  vec3 col = env(reflect(rd, n)) * F;                         // the surface mirror

  // The veil: march the middle wavelength through the glass from face to face.
  vec3 d0 = refract(rd, n, 1.0 / 1.565), m0;
  float s0 = hitOut(p + d0 * 1e-3, d0, m0), ds = s0 / float(VSTEPS);
  float jj = fract(sin(dot(gl_FragCoord.xy, vec2(7.13, 157.7))) * 24634.6);
  vec3 glow = vec3(0.0); float T = 1.0;
  float reach = mix(0.38, 1.04, uBreath);                     // in: the veil comes up to the faces; out: back to the core
  for (int i = 0; i < VSTEPS; i++) {
    vec3 q = p + d0 * ((float(i) + jj) * ds);
    float l1 = abs(q.x) + abs(q.y) / EL + abs(q.z);           // 0 at the heart, 1 on the faces
    float mask = 1.0 - smoothstep(reach * 0.25, reach, l1);
    float w = smoothstep(0.36 - 0.16 * uBreath, 0.78, veil(q)) * mask;
    float core = exp(-l1 * l1 * 9.0) * (0.25 + 1.1 * uBreath);
    glow += VEIL * (w * (1.3 + 3.4 * uBreath) + core * 2.6) * ds * T;
    T *= exp(-w * ds * (1.6 + 3.0 * uBreath));
  }

  // Six wavelengths through the glass, each bending its own amount: the fire, dimmed behind the veil.
  vec3 fire = vec3(0.0), wsum = vec3(0.0);
  for (int k = 0; k < WL; k++) {
    float f = (float(k) + 0.5) / float(WL);
    float ior = 1.50 + f * 0.13;
    vec3 w = wl(f * 0.78);
    wsum += w;
    vec3 d = refract(rd, n, 1.0 / ior), q = p + d * 1e-3;
    float through = 1.0 - F;
    vec3 acc = vec3(0.0);
    for (int b = 0; b < BOUNCES; b++) {
      vec3 m; float s = hitOut(q, d, m);
      q += d * s;
      through *= exp(-s * 0.08);
      vec3 o = refract(d, -m, ior);
      float ci = clamp(dot(d, m), 0.0, 1.0);
      if (dot(o, o) < 1e-4) { d = reflect(d, -m); q += d * 1e-3; continue; }
      float Fi = fresnel(ci, ior, 1.0);
      acc += env(o) * through * (1.0 - Fi);
      through *= Fi; d = reflect(d, -m); q += d * 1e-3;
    }
    fire += acc * w;
  }
  col += fire / max(wsum, vec3(1e-3)) * (0.25 + 0.75 * T) * 0.5;
  col += glow;
  col *= vec3(0.9, 0.95, 1.05);
  float e = edgeDist(p);
  col += VEIL * (1.0 - smoothstep(0.0, 0.012, e)) * (0.22 + 0.25 * uBreath);   // the edges catch the light inside
  col += bloom;
  col += fog(wro, wrd, t);                                    // a rotation keeps distances: t is the world distance too
  gl_FragColor = vec4(col / (1.0 + col * 0.3) + dither, 1.0);
}`;

// Points: roots, nodes, rings and the glade. aP = local position + growth time; aQ = slot in uLit, type, seed, along.
// Types: 0 glade, 1 staged, 2 rebuilt, 3 retold, 4 shared, 5 rootlet, 6 node, 7 year ring, 8 trunk.
const PVS = `
precision highp float;
attribute vec4 aP, aQ;
uniform vec3 uCam, uR, uU, uF;
uniform vec2 uCenter;
uniform float uFocal, uAspect, uYaw, uGrow, uTime, uBreath, uWave, uAny, uPx, uVis;
uniform float uLit[48];
varying vec3 vC; varying float vA, vS;
void main() {
  float type = aQ.y, seed = aQ.z, along = aQ.w;
  vec3 p = aP.xyz;
  if (type < 0.5 && seed > 0.7) p.y += (0.5 + 0.5 * sin(uTime * 0.3 + seed * 60.0)) * (seed - 0.7) * 3.0;   // motes rise and settle
  float c = cos(uYaw), s = sin(uYaw);
  vec3 w = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
  vec3 v = w - uCam;
  float zc = dot(v, uF);
  float g = clamp((uGrow - aP.w) * 9.0, 0.0, 1.0) * uVis;
  if (zc < 0.3 || g <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; vC = vec3(0.0); vS = 0.0; return; }
  vec2 sc = uFocal * vec2(dot(v, uR), dot(v, uU)) / zc + uCenter;
  gl_Position = vec4(sc.x / uAspect, sc.y, 0.0, 1.0);
  float lit = uLit[int(aQ.x + 0.5)];
  bool root = type > 0.5 && type < 5.5 || type > 7.5;
  float size = 0.022, a = 0.3;
  vec3 col = mix(vec3(0.56, 0.65, 0.76), vec3(0.85, 0.9, 1.0), seed);
  if (type > 7.5) { size = 0.05; a = 0.7; }
  else if (type > 6.5) { size = 0.016; a = 0.12; col = vec3(0.6, 0.66, 0.74); }
  else if (type > 5.5) { size = 0.1 + 0.05 * lit; a = 0.85; col = vec3(0.86, 0.91, 1.0); }
  else if (type > 4.5) { size = 0.018; a = 0.2 * (1.0 - along); }
  else if (type > 3.5) { size = 0.022; a = 0.05; }
  else if (type > 2.5) { size = 0.026; a = 0.42; }
  else if (type > 1.5) { size = 0.038; a = 0.55; }
  else if (type > 0.5) { size = 0.042; a = 0.62; }
  else { float tw = 0.55 + 0.45 * sin(uTime * (0.6 + seed * 1.7) + seed * 91.0); a = 0.3 * tw; a *= 1.0 - smoothstep(5.0, 8.5, length(p.xz)); }
  float r = length(p.xz);
  float wave = exp(-pow((r - uWave) * 1.3, 2.0));
  if (root || type > 4.5 && type < 5.5) {
    if (uAny > 0.5 && lit < 0.5) a *= 0.4;
    if (lit > 0.5) {
      float flow = pow(0.5 + 0.5 * sin(along * 22.0 + uTime * 3.2), 6.0);   // light runs back toward the crystal
      a = type > 4.5 && type < 5.5 ? a * 2.2 : 0.75 + 0.7 * flow;
      col = mix(vec3(0.78, 0.86, 1.0), vec3(1.0), flow * 0.6);
      size *= 1.25;
    }
    a += exp(-max(uGrow - aP.w, 0.0) * 28.0) * 0.9 * step(aP.w, uGrow);    // the growing tip
    a *= 1.0 + wave * 0.9;
  } else if (type < 0.5) a *= 1.0 + wave * 0.7;
  if (type > 5.5 && type < 6.5) { if (uAny > 0.5 && lit < 0.5) a *= 0.55; if (lit > 1.5) a = 1.0; }
  float px = size * uFocal / zc * uPx;
  if (px < 1.6) { a *= px / 1.6; px = 1.6; }
  gl_PointSize = min(px * 2.6, 64.0);
  vS = px * 2.6;
  vA = a * g; vC = col;
}`;
const PFS = `
precision mediump float;
varying vec3 vC; varying float vA, vS;
void main() {
  vec2 d = gl_PointCoord * 2.0 - 1.0; float r2 = dot(d, d);
  if (r2 > 1.0) discard;
  float k = clamp(vS / 6.0, 0.6, 3.0);
  float a = (exp(-r2 * 7.0) * 0.55 + exp(-r2 * 7.0 * k * k) * 0.8) * vA;
  gl_FragColor = vec4(vC * a, a);
}`;

export function crystalGL(canvas, opt = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true, alpha: false, powerPreference: 'default' });
  if (!gl) return null;
  const lite = !!opt.lite;
  const defs = lite ? '#define WL 3\n#define BOUNCES 3\n#define VSTEPS 7\n#define FSTEPS 10\n' : '#define WL 6\n#define BOUNCES 4\n#define VSTEPS 12\n#define FSTEPS 18\n';
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, v)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); return P; };
  let P1, P2;
  try { P1 = prog(VS, defs + FS); P2 = prog(PVS, PFS); } catch (e) { console.warn(e); return null; }
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const uni = (P, names) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(P, n)]));
  const u1 = uni(P1, ['uRes', 'uCenter', 'uRot', 'uCam', 'uR', 'uU', 'uF', 'uFocal', 'uTime', 'uBreath']);
  const u2 = uni(P2, ['uCam', 'uR', 'uU', 'uF', 'uCenter', 'uFocal', 'uAspect', 'uYaw', 'uGrow', 'uTime', 'uBreath', 'uWave', 'uAny', 'uPx', 'uVis', 'uLit']);
  const aQ1 = gl.getAttribLocation(P1, 'aQ'), aP2 = gl.getAttribLocation(P2, 'aP'), aQ2 = gl.getAttribLocation(P2, 'aQ');
  const pts = gl.createBuffer(); let count = 0;
  let w = 1, h = 1, scale = 1;
  const maxDpr = opt.maxDpr || 1.25;
  function fit() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, maxDpr) * scale;
    w = Math.max(1, Math.round(r.width * d)); h = Math.max(1, Math.round(r.height * d));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  fit();
  return {
    fit,
    get scale() { return scale; },
    setScale(s) { if (Math.abs(s - scale) > 0.01) { scale = s; fit(); } },
    points(data) { gl.bindBuffer(gl.ARRAY_BUFFER, pts); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); count = data.length / 8; },
    // s: { rot, tilt, cam: { pos, r, u, f }, focal, center, time, breath, grow, wave, lit (Float32Array 48), any, vis }
    draw(s) {
      gl.viewport(0, 0, w, h);
      gl.disable(gl.BLEND);
      gl.useProgram(P1);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(aQ1); gl.vertexAttribPointer(aQ1, 2, gl.FLOAT, false, 0, 0);
      const cy = Math.cos(s.rot), sy = Math.sin(s.rot), cx = Math.cos(s.tilt), sx = Math.sin(s.tilt);
      gl.uniformMatrix3fv(u1.uRot, false, new Float32Array([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]));
      gl.uniform2f(u1.uRes, w, h); gl.uniform2f(u1.uCenter, s.center[0], s.center[1]);
      gl.uniform3fv(u1.uCam, s.cam.pos); gl.uniform3fv(u1.uR, s.cam.r); gl.uniform3fv(u1.uU, s.cam.u); gl.uniform3fv(u1.uF, s.cam.f);
      gl.uniform1f(u1.uFocal, s.focal); gl.uniform1f(u1.uTime, s.time); gl.uniform1f(u1.uBreath, s.breath);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disableVertexAttribArray(aQ1);
      if (!count || s.vis <= 0) return;
      gl.useProgram(P2);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindBuffer(gl.ARRAY_BUFFER, pts);
      gl.enableVertexAttribArray(aP2); gl.vertexAttribPointer(aP2, 4, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(aQ2); gl.vertexAttribPointer(aQ2, 4, gl.FLOAT, false, 32, 16);
      gl.uniform3fv(u2.uCam, s.cam.pos); gl.uniform3fv(u2.uR, s.cam.r); gl.uniform3fv(u2.uU, s.cam.u); gl.uniform3fv(u2.uF, s.cam.f);
      gl.uniform2f(u2.uCenter, s.center[0], s.center[1]);
      gl.uniform1f(u2.uFocal, s.focal); gl.uniform1f(u2.uAspect, w / h); gl.uniform1f(u2.uYaw, s.rot);
      gl.uniform1f(u2.uGrow, s.grow); gl.uniform1f(u2.uTime, s.time); gl.uniform1f(u2.uBreath, s.breath);
      gl.uniform1f(u2.uWave, s.wave); gl.uniform1f(u2.uAny, s.any ? 1 : 0); gl.uniform1f(u2.uPx, h / 2); gl.uniform1f(u2.uVis, s.vis);
      gl.uniform1fv(u2.uLit, s.lit);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.disableVertexAttribArray(aP2); gl.disableVertexAttribArray(aQ2);
    },
  };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
