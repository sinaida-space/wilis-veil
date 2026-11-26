// Veils of light (comment 91): every version of Giselle as a hanging veil, raymarched in one full-screen pass on a
// canvas that stays on screen while the page scrolls over it. The 1841 veil hangs still and whole; the more a
// version changes (js/deviation.js), the more its veil twists, flutters, frays at the hem and tears. The page says
// where each veil hangs (a box in CSS pixels) and how far its version has moved; the shader only draws.

const VS = 'attribute vec2 aQ; varying vec2 vQ; void main() { vQ = aQ; gl_Position = vec4(aQ, 0.0, 1.0); }';

const FS = `
precision highp float;
varying vec2 vQ;
uniform vec2 uRes;                 // canvas size, device px
uniform float uTime, uDpr, uN;
uniform vec4 uBox[8];              // per veil: centre x, centre y (CSS px, y down), half width, half height
uniform vec4 uVal[8];              // per veil: change (0 = 1841 .. 1 = every element), brightness, seed, lit
const vec3 MOON = vec3(0.561, 0.647, 0.761);
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }

// The cloth, in the veil's own units (x across -0.5..0.5, y from the top 1 to the hem -1): how far a point is from the
// cloth's surface, and how much cloth there is at that place (0 outside, in a tear or past a frayed hem).
vec2 veil(vec3 q, float dev, float seed, float t) {
  float down = clamp((1.0 - q.y) * 0.5, 0.0, 1.0);                  // 0 at the top, 1 at the hem
  // A version that changes more twists round its own axis, more toward the hem, and sways.
  float tw = dev * (1.9 * down + 0.25 * sin(t * 0.35 + seed * 6.0));
  float c = cos(tw), s = sin(tw);
  vec2 xz = vec2(c * q.x - s * q.z, s * q.x + c * q.z);
  // Folds: a calm drape, and a flutter that grows with the change and toward the hem.
  float amp = (0.07 + 0.12 * dev) * (0.45 + 0.55 * down);
  float h = amp * (sin(xz.x * 9.0 + t * 0.7 + seed * 11.0) + 0.6 * sin(xz.x * 17.0 - t * (0.9 + dev) + q.y * 3.0 + seed * 5.0))
          + dev * 0.12 * down * sin(q.y * 4.0 + t * 1.3 + seed * 3.0);
  float d = (xz.y - h) * 0.7;
  // The outline: a little wider toward the hem, the hem waving; frayed into long threads as the change grows.
  float w = 0.36 + 0.1 * down;
  float m = smoothstep(w, w - 0.06, abs(xz.x)) * smoothstep(0.98, 0.9, q.y);
  float fray = dev * 0.55 * noise(vec2(xz.x * 22.0 + seed * 7.0, 1.0));
  m *= smoothstep(-0.95 + fray, -0.86 + fray, q.y + 0.04 * sin(xz.x * 12.0 + t * 0.8));
  // Tears: holes open where a slow noise rises above a threshold that falls as the change grows.
  float n = noise(vec2(xz.x * 5.0 + seed * 13.0, q.y * 3.2 + seed * 3.0)) * 0.65 + noise(vec2(xz.x * 12.0, q.y * 8.0 - seed)) * 0.35;
  m *= 1.0 - smoothstep(0.8 - dev * 0.32, 0.84 - dev * 0.32, n) * step(0.04, dev);
  return vec2(d, m);
}

void main() {
  vec2 px = vec2((vQ.x * 0.5 + 0.5) * uRes.x, (0.5 - vQ.y * 0.5) * uRes.y) / uDpr;   // CSS px, y down
  vec3 col = vec3(0.012, 0.015, 0.024) + vec3(0.02, 0.025, 0.04) * (1.0 - vQ.y) * 0.5;
  float f = noise(px / 160.0 + vec2(0.0, -uTime * 0.04)) * 0.6 + noise(px / 60.0 + vec2(uTime * 0.03, 0.0)) * 0.4;
  col += MOON * 0.03 * f * f;
  for (int i = 0; i < 8; i++) {
    if (float(i) >= uN) break;
    vec4 B = uBox[i], V = uVal[i];
    if (V.y <= 0.001) continue;
    vec2 p = (px - B.xy) / B.zw;                                       // -1..1 across the veil's box
    p.y = -p.y;
    if (abs(p.x) > 1.25 || abs(p.y) > 1.2) {
      // Outside the box: only its halo in the fog.
      col += MOON * V.y * 0.05 * exp(-dot(p * vec2(0.6, 0.45), p * vec2(0.6, 0.45))) * (0.6 + 0.4 * f);
      continue;
    }
    // An oblique ray, so it crosses the folds at a slant and the cloth shines where it turns away from the eye.
    vec3 rd = normalize(vec3(0.55, 0.06, 1.0)), ro = vec3(p.x * 0.5, p.y, 0.0) - rd * 1.1;
    float glow = 0.0, t = 0.0;
    for (int k = 0; k < 40; k++) {
      vec3 q = ro + rd * t;
      vec2 vm = veil(q, V.x, V.z, uTime);
      glow += exp(-abs(vm.x) * 60.0) * vm.y * 0.075;
      t += clamp(abs(vm.x) * 0.5, 0.006, 0.08);
      if (t > 2.2) break;
    }
    float top = 0.75 + 0.35 * clamp(p.y, 0.0, 1.0);                     // the moon lights it from above
    vec3 c = mix(MOON, vec3(0.96, 0.98, 1.0), clamp(glow * 0.7 + V.w * 0.4, 0.0, 1.0));
    col += c * glow * top * V.y * (1.0 + 0.6 * V.w);
    col += MOON * V.y * 0.05 * exp(-dot(p * vec2(0.6, 0.45), p * vec2(0.6, 0.45))) * (0.6 + 0.4 * f);
  }
  float dither = (hash(px + uTime) - 0.5) / 255.0;
  gl_FragColor = vec4(col / (1.0 + col * 0.3) + dither, 1.0);
}`;

export function veilGL(canvas, opt = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let P;
  try { P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); } catch (e) { console.warn(e); return null; }
  const u = Object.fromEntries(['uRes', 'uTime', 'uDpr', 'uN', 'uBox', 'uVal'].map((k) => [k, gl.getUniformLocation(P, k)]));
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aQ = gl.getAttribLocation(P, 'aQ');
  const maxDpr = opt.maxDpr || 1.5;
  let scale = 1, dpr = 1;
  const box = new Float32Array(32), val = new Float32Array(32);
  function fit() {
    dpr = Math.min(devicePixelRatio || 1, maxDpr) * scale;
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  return {
    fit,
    get scale() { return scale; },
    setScale(s) { scale = s; fit(); },
    // veils: [{ x, y, w, h (half sizes, CSS px), dev, bright, seed, lit }], at most eight
    draw(time, veils) {
      fit();
      const n = Math.min(8, veils.length);
      for (let i = 0; i < n; i++) { const v = veils[i]; box.set([v.x, v.y, v.w, v.h], i * 4); val.set([v.dev, v.bright, v.seed, v.lit || 0], i * 4); }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(P);
      gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uN, n);
      gl.uniform4fv(u.uBox, box); gl.uniform4fv(u.uVal, val);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aQ); gl.vertexAttribPointer(aQ, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
