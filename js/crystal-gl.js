// A lunar octahedron drawn by tracing light through it (comment 84, second pass). One full-screen fragment pass:
// each pixel's ray meets the eight faces exactly (a convex solid, so no raymarching), refracts in, bounces inside
// with total internal reflection, and leaves. Six wavelengths each take their own index of refraction, so the fire
// (the rainbow) comes from the glass itself, the way it does in a cut stone. The night it sees is procedural: a moon,
// two soft strips of stage light and stars. Shared by prism.html (big) and the paper theatre (small).
// Technique after Maxime Heckel, "Refraction, dispersion, and other shader light effects" (per-wavelength IOR), and
// the classic convex-polyhedron ray clip (entry = latest entering plane, exit = earliest leaving plane).

const VS = 'attribute vec2 aQ; varying vec2 vQ; void main() { vQ = aQ; gl_Position = vec4(aQ, 0.0, 1.0); }';
const FS = `
precision highp float;
varying vec2 vQ;
uniform vec2 uRes;
uniform mat3 uRot;          // crystal orientation (turn about its axis, then tilt)
uniform float uTime, uWarm, uZoom, uGlow;

const float EL = 1.32;      // vertical stretch: a crystal, not a die
const int BOUNCES = 5;

// The eight face normals of |x| + |y|/EL + |z| = 1, already normalised, and their plane offset.
vec3 faceN(int i) {
  float sx = (i == 0 || i == 1 || i == 2 || i == 3) ? 1.0 : -1.0;
  float sy = (i == 0 || i == 1 || i == 4 || i == 5) ? 1.0 : -1.0;
  float sz = (i == 0 || i == 2 || i == 4 || i == 6) ? 1.0 : -1.0;
  return normalize(vec3(sx, sy / EL, sz));
}
float faceH() { return 1.0 / length(vec3(1.0, 1.0 / EL, 1.0)); }

// The night the crystal sees.
vec3 env(vec3 d) {
  vec3 moon = normalize(vec3(-0.55, 0.62, 0.56));
  float m = dot(d, moon);
  vec3 col = mix(vec3(0.04, 0.05, 0.10), vec3(0.22, 0.28, 0.52), smoothstep(-0.4, 1.0, d.y));
  col += vec3(0.25, 0.3, 0.5) * exp(-abs(d.y + 0.05) * 9.0) * 0.6;                // mist on the horizon
  col += vec3(1.0, 0.98, 0.93) * smoothstep(0.9965, 0.9985, m) * 10.0;           // the moon's disc
  col += vec3(0.55, 0.65, 0.95) * pow(max(m, 0.0), 24.0) * 1.2;                   // its halo
  // Long soft lights, like battens and booms around a stage: they draw the bright facets.
  col += vec3(0.95, 0.96, 1.0) * smoothstep(0.07, 0.0, abs(d.y - 0.34)) * smoothstep(0.1, 0.9, d.z) * 3.0;
  col += vec3(0.75, 0.8, 1.0) * smoothstep(0.06, 0.0, abs(d.x + 0.15 * d.y - 0.62)) * smoothstep(-0.3, 0.6, -d.z) * 2.4;
  col += vec3(0.8, 0.85, 1.0) * smoothstep(0.06, 0.0, abs(d.x - 0.2 * d.y + 0.7)) * smoothstep(-0.2, 0.7, d.z) * 2.0;
  col += vec3(0.6, 0.7, 1.0) * smoothstep(0.08, 0.0, abs(d.y + 0.45)) * smoothstep(-0.1, 0.8, -d.z) * 1.4;
  // A few stars, hashed on direction.
  vec3 q = floor(d * 90.0);
  float h = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  col += vec3(0.8, 0.85, 1.0) * step(0.9985, h) * 1.5;
  col *= 1.6;
  return mix(col, col * vec3(1.25, 1.0, 0.72), uWarm);                            // Act I: candle-warm
}

// Ray against the octahedron: entry distance and the entry face, or -1.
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
// From inside, the face where the ray leaves.
float hitOut(vec3 p, vec3 d, out vec3 n) {
  float best = 1e9; float H = faceH(); n = vec3(0.0, 1.0, 0.0);
  for (int i = 0; i < 8; i++) {
    vec3 N = faceN(i); float dn = dot(d, N);
    if (dn > 1e-6) { float t = (H - dot(p, N)) / dn; if (t < best) { best = t; n = N; } }
  }
  return best;
}
// Distance along the surface to the nearest edge at a point on the solid: the second-smallest plane gap.
float edgeDist(vec3 p) {
  float H = faceH(), a = 1e9, b = 1e9;
  for (int i = 0; i < 8; i++) { float g = H - dot(p, faceN(i)); if (g < a) { b = a; a = g; } else if (g < b) b = g; }
  return b;
}
float fresnel(float c, float n1, float n2) { float r = (n1 - n2) / (n1 + n2); r *= r; return r + (1.0 - r) * pow(1.0 - c, 5.0); }
vec3 wl(float t) { return clamp(abs(fract(t + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }

void main() {
  vec2 uv = vQ * vec2(uRes.x / uRes.y, 1.0);
  // Camera on +z looking at the crystal; the crystal turns, so rotate the ray into its frame instead.
  vec3 ro = vec3(0.0, 0.0, 4.2), rd = normalize(vec3(uv * uZoom, -2.6));
  mat3 inv = mat3(uRot[0][0], uRot[1][0], uRot[2][0], uRot[0][1], uRot[1][1], uRot[2][1], uRot[0][2], uRot[1][2], uRot[2][2]);
  ro = inv * ro; rd = inv * rd;

  vec3 n; float t = hitIn(ro, rd, n);
  if (t < 0.0) {
    // Outside the glass: only a faint cold glow close to it, nothing else.
    float r = length(uv);
    vec3 g = mix(vec3(0.35, 0.45, 0.8), vec3(0.9, 0.7, 0.45), uWarm) * exp(-r * r * 3.2) * 0.05 * uGlow;
    gl_FragColor = vec4(g, max(max(g.r, g.g), g.b));
    return;
  }
  vec3 p = ro + rd * t;
  float c = clamp(dot(-rd, n), 0.0, 1.0);
  float F = fresnel(c, 1.0, 1.55);
  vec3 col = env(reflect(rd, n)) * F;                         // the surface mirror

  // Six wavelengths through the glass, each bending its own amount: the fire.
  vec3 fire = vec3(0.0), wsum = vec3(0.0);
  for (int k = 0; k < 6; k++) {
    float f = (float(k) + 0.5) / 6.0;                         // 0 = red end, 1 = violet end
    float ior = 1.50 + f * 0.13;                              // a strong spread, more than real glass, to read on screen
    vec3 w = wl(f * 0.78);
    wsum += w;
    vec3 d = refract(rd, n, 1.0 / ior), q = p + d * 1e-3;
    float through = 1.0 - F;
    vec3 acc = vec3(0.0);
    for (int b = 0; b < BOUNCES; b++) {
      vec3 m; float s = hitOut(q, d, m);
      q += d * s;
      through *= exp(-s * 0.06);                              // the glass is very slightly milky
      vec3 o = refract(d, -m, ior);
      float ci = clamp(dot(d, m), 0.0, 1.0);
      if (dot(o, o) < 1e-4) { d = reflect(d, -m); q += d * 1e-3; continue; }  // total internal reflection
      float Fi = fresnel(ci, ior, 1.0);
      acc += env(o) * through * (1.0 - Fi);
      through *= Fi; d = reflect(d, -m); q += d * 1e-3;
    }
    fire += acc * w;
  }
  col += fire / max(wsum, vec3(1e-3));
  // Lunar tint and fine silver edges.
  col *= mix(vec3(0.86, 0.92, 1.06), vec3(1.08, 0.97, 0.84), uWarm);
  float e = edgeDist(p);
  col += vec3(0.85, 0.9, 1.0) * (1.0 - smoothstep(0.0, 0.012, e)) * 0.35;
  col = col / (1.0 + col * 0.35);                             // soft shoulder for the moon's glints
  float a = 1.0 - smoothstep(0.0, 0.004, -e);                 // edges of the silhouette stay crisp
  gl_FragColor = vec4(col * a, a);
}`;

export function crystalGL(canvas, opt = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true, alpha: true });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const P = gl.createProgram();
  try { gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); } catch (e) { return null; }
  gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null;
  gl.useProgram(P);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(P, 'aQ'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(P, n);
  const u = { res: U('uRes'), rot: U('uRot'), time: U('uTime'), warm: U('uWarm'), zoom: U('uZoom'), glow: U('uGlow') };
  const maxDpr = opt.maxDpr || 1.5;
  let w = 1, h = 1;
  function fit() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, maxDpr);
    w = Math.max(1, Math.round(r.width * d)); h = Math.max(1, Math.round(r.height * d));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  fit();
  return {
    fit,
    draw(rot, tilt, time, warm = 0) {
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const cy = Math.cos(rot), sy = Math.sin(rot), cx = Math.cos(tilt), sx = Math.sin(tilt);
      gl.uniformMatrix3fv(u.rot, false, new Float32Array([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]));
      gl.uniform2f(u.res, w, h); gl.uniform1f(u.time, time); gl.uniform1f(u.warm, warm);
      gl.uniform1f(u.zoom, opt.zoom || 1.25); gl.uniform1f(u.glow, opt.glow == null ? 1 : opt.glow);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
