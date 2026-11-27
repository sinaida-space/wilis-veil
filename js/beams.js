// Backstage: the light that falls on the timeline. One full-screen pass of soft beams, laid over the panel
// with screen blending, so the text and the pictures catch it. The rig follows the year on show:
// candles at the footlights, then gas, the arc's single hard beam, the crossed beams of the craft,
// moving lights, and at last coloured LED. Each frame is laid over a fading copy of the last, so a beam
// that moves leaves a faint trail. Fades are ordered dither (8 steps), the way the Statement light fades.

const MAXB = 24;
const SLOW = 3.5;      // every movement of the rig is slowed by this factor: the light drifts, it never darts
const TRAIL = 0.92;    // how much of the last frame stays: the motion blur

const VERT = `attribute vec2 p; varying vec2 vUv; void main() { vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}`;

// the light itself, unquantised, drawn into the trail buffer
const BEAM_FRAG = `precision mediump float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform int uN;
uniform vec4 uA[${MAXB}];   // origin.xy (uv), angle, half-spread
uniform vec4 uB[${MAXB}];   // colour * strength, reach
${NOISE}
void main() {
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(vUv.x * asp, vUv.y);
  // the air of the stage: dust in two sizes that thickens and thins as it drifts
  float haze = 0.4 + 0.4 * noise(p * 3.2 + vec2(uTime * 0.012, uTime * 0.008)) + 0.25 * noise(p * 11.0 - vec2(uTime * 0.02, 0.0));
  vec3 col = vec3(0.0);
  for (int i = 0; i < ${MAXB}; i++) {
    if (i >= uN) break;
    vec4 a = uA[i], b = uB[i];
    vec2 v = p - vec2(a.x * asp, a.y);
    float d = length(v);
    float ang = atan(v.y, v.x) - a.z;
    ang = mod(ang + 3.14159265, 6.2831853) - 3.14159265;   // signed, across the beam
    float across = ang / max(a.w, 0.001);                    // -1 .. 1 inside the cone
    float cone = 1.0 - smoothstep(0.45, 1.0, abs(across));
    // the texture of a real beam: streaks that run along it (the lens and the dust it catches),
    // and a slow breakup, like light through a gobo of leaves
    float streak = 0.55 + 0.45 * noise(vec2(across * 7.0 + float(i) * 3.1, d * 1.5 - uTime * 0.03));
    float fine = 0.75 + 0.25 * noise(vec2(across * 28.0 + float(i) * 7.7, d * 6.0));
    float gobo = 0.7 + 0.3 * noise(v * 6.0 + vec2(float(i) * 5.3, uTime * 0.02));
    // the beam fades with the distance it travels
    float fall = exp(-d / max(b.w, 0.01));
    float near = smoothstep(0.0, 0.06, d);
    float beam = cone * fall * near * streak * fine * gobo * 2.2;   // the texture takes light away; give it back
    // motes of dust that turn bright as they drift through the beam
    vec2 g = floor((p + vec2(0.0, uTime * 0.004)) * uRes.y * 0.5);
    float mote = step(0.996, hash(g + float(i))) * cone * fall;
    col += b.rgb * (beam + mote * 1.5);
    // the source itself: a small soft point
    col += b.rgb * 1.6 * exp(-d * d * 4000.0);
  }
  gl_FragColor = vec4(col * haze, 1.0);
}`;

// the trail buffer shown on the page, quantised into 8 steps of ordered dither
const SHOW_FRAG = `precision mediump float;
varying vec2 vUv;
uniform sampler2D tAcc;
float bayer(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  float i = q.x + q.y * 4.0;
  float m = i < 1.0 ? 0.0 : i < 2.0 ? 8.0 : i < 3.0 ? 2.0 : i < 4.0 ? 10.0 :
            i < 5.0 ? 12.0 : i < 6.0 ? 4.0 : i < 7.0 ? 14.0 : i < 8.0 ? 6.0 :
            i < 9.0 ? 3.0 : i < 10.0 ? 11.0 : i < 11.0 ? 1.0 : i < 12.0 ? 9.0 :
            i < 13.0 ? 15.0 : i < 14.0 ? 7.0 : i < 15.0 ? 13.0 : 5.0;
  return (m + 0.5) / 16.0;
}
void main() {
  vec3 col = texture2D(tAcc, vUv).rgb;
  float m = max(col.r, max(col.g, col.b));
  float q = floor(min(m, 1.0) * 8.0 + bayer(gl_FragCoord.xy)) / 8.0;
  vec3 c = m > 0.0 ? col / m * q : vec3(0.0);
  gl_FragColor = vec4(c, q);
}`;

// the rigs: each is a list of beams { x, y (uv, 0 at the bottom), a (angle, radians, 0 points right), s (half spread), c [r,g,b], k (strength), r (reach), f (flicker), w (sweep) }
const up = Math.PI / 2, down = -Math.PI / 2;
const WARM = [1, 0.62, 0.28], GAS = [1, 0.74, 0.42], ARC = [0.86, 0.92, 1], COOL = [0.62, 0.78, 1], AMBER = [1, 0.7, 0.4];

function row(n, y, a, s, c, k, r, f) {
  return Array.from({ length: n }, (_, i) => ({ x: (i + 0.5) / n, y, a, s, c, k, r, f, ph: i * 1.7 }));
}

const RIGS = {
  // candles and oil lamps along the front of the stage: faint, warm, never still
  candle: () => row(11, 0.012, up, 1.05, WARM, 0.3, 0.2, 0.4),
  // gas: a steadier, brighter footlight row and the border lights hung above
  gas: () => [...row(14, 0.012, up, 0.85, GAS, 0.26, 0.3, 0.06), ...row(5, 1.0, down, 0.7, GAS, 0.14, 0.32, 0.04)],
  // the arc: one hard white beam from high in the wings, over the gas that still lights the house
  arc: () => [...row(12, 0.012, up, 0.85, GAS, 0.14, 0.24, 0.06), { x: 0.94, y: 1.06, a: -2.25, s: 0.07, c: ARC, k: 0.5, r: 1.1, f: 0.03, ph: 0 }],
  // the craft: two beams crossing at forty-five degrees, warm from one side, cool from the other, and a soft fill
  craft: () => [
    { x: 0.06, y: 1.06, a: -0.8, s: 0.16, c: AMBER, k: 0.36, r: 0.9, f: 0, ph: 0 },
    { x: 0.94, y: 1.06, a: -2.34, s: 0.16, c: COOL, k: 0.32, r: 0.9, f: 0, ph: 1 },
    ...row(3, 1.04, down, 0.9, [0.9, 0.85, 0.8], 0.06, 0.35, 0),
  ],
  // moving lights: white heads that pan slowly across the stage
  moving: () => row(5, 1.05, down, 0.09, [0.95, 0.93, 0.88], 0.3, 0.95, 0).map((b, i) => ({ ...b, w: 0.38, ph: i * 1.3 })),
  // LED: a rig of colour, each head its own hue, mixing where the beams cross
  led: () => {
    const hues = [[1, 0.18, 0.5], [0.2, 0.75, 1], [0.6, 0.3, 1], [1, 0.55, 0.15], [0.15, 1, 0.7], [1, 0.2, 0.25], [0.35, 0.45, 1]];
    return hues.map((c, i) => ({ x: (i + 0.5) / hues.length, y: 1.05, a: down, s: 0.1, c, k: 0.27, r: 0.95, f: 0, w: 0.45, ph: i * 0.9 }));
  },
};

export function rigFor(year) {
  const y = +String(year).slice(0, 4);
  return y < 1822 ? 'candle' : y < 1846 ? 'gas' : y < 1899 ? 'arc' : y < 1981 ? 'craft' : y < 2007 ? 'moving' : 'led';
}

const NONE = { set() {}, start() {}, stop() {} };

export function createBeams(host, reduced) {
  const cv = document.createElement('canvas');
  cv.className = 'ltp-beams'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
  if (!gl) return NONE;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const prog = (f) => {
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(pr);
    return gl.getProgramParameter(pr, gl.LINK_STATUS) ? pr : null;
  };
  const beamP = prog(BEAM_FRAG), showP = prog(SHOW_FRAG);
  if (!beamP || !showP) return NONE;
  host.appendChild(cv);

  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  for (const pr of [beamP, showP]) { const l = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); }
  const U = (pr, n) => gl.getUniformLocation(pr, n);
  const uRes = U(beamP, 'uRes'), uTime = U(beamP, 'uTime'), uN = U(beamP, 'uN'), uA = U(beamP, 'uA'), uB = U(beamP, 'uB');
  const A = new Float32Array(MAXB * 4), B = new Float32Array(MAXB * 4);

  // the trail buffer: half-float where the browser has it, so the faint end of a trail fades out cleanly
  const hf = gl.getExtension('OES_texture_half_float'); gl.getExtension('EXT_color_buffer_half_float');
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  let type = hf ? hf.HALF_FLOAT_OES : gl.UNSIGNED_BYTE, tw = 0, th = 0;
  function alloc(w, h) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (type !== gl.UNSIGNED_BYTE && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { type = gl.UNSIGNED_BYTE; alloc(w, h); return; }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    tw = w; th = h;
  }

  let from = [], to = [], mixT = 1, mixStart = 0, level = 1, raf = 0, on = false, t0 = performance.now(), fresh = true;
  const FADE = 1200 * SLOW / 2;

  function size() {
    const w = Math.max(1, Math.round(cv.clientWidth * 0.5)), h = Math.max(1, Math.round(cv.clientHeight * 0.5));   // half size: the dither reads as the grain of the light
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (tw !== w || th !== h) { alloc(w, h); fresh = true; }
  }
  function pack(list, weight, t, k0) {
    let k = k0;
    for (const b of list) {
      if (k >= MAXB) break;
      const flick = b.f ? 1 - b.f + b.f * (0.6 + 0.4 * Math.sin(t * 9.1 / SLOW + b.ph * 3.1) * Math.sin(t * 5.3 / SLOW + b.ph)) : 1;
      const ang = b.a + (b.w ? b.w * Math.sin(t * 0.35 / SLOW + b.ph) : 0);
      const s = b.k * flick * weight * (0.55 + 0.45 * level);
      A.set([b.x, b.y, ang, b.s], k * 4); B.set([b.c[0] * s, b.c[1] * s, b.c[2] * s, b.r], k * 4);
      k++;
    }
    return k;
  }
  function draw(now) {
    size();
    const still = reduced();
    const t = still ? 0 : (now - t0) / 1000;
    if (!still && mixT < 1) mixT = Math.min(1, (now - mixStart) / FADE);
    const e = mixT * mixT * (3 - 2 * mixT);
    let k = pack(to, still ? 1 : e, t, 0);
    if (!still && e < 1) k = pack(from, 1 - e, t, k);
    // into the trail: keep TRAIL of the last frame, add the rest from this one (a still page keeps no trail)
    const keep = still || fresh ? 0 : TRAIL;
    fresh = false;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, tw, th);
    gl.useProgram(beamP);
    gl.uniform2f(uRes, tw, th); gl.uniform1f(uTime, t); gl.uniform1i(uN, k);
    gl.uniform4fv(uA, A); gl.uniform4fv(uB, B);
    gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, keep); gl.blendFunc(gl.ONE_MINUS_CONSTANT_ALPHA, gl.CONSTANT_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    // onto the page
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
    gl.useProgram(showP);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U(showP, 'tAcc'), 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    if (!on) return;
    draw(now);
    if (reduced() || document.hidden) { raf = 0; return; }
    raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (on && !raf) raf = requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', kick);
  addEventListener('resize', () => { if (on && !raf) requestAnimationFrame(draw); });

  return {
    set(year, lv) {
      const name = rigFor(year);
      level = lv == null ? 1 : lv;
      if (to.name === name) { kick(); if (reduced()) requestAnimationFrame(draw); return; }
      from = to; to = RIGS[name](); to.name = name;
      mixT = from.length ? 0 : 1; mixStart = performance.now();
      if (reduced()) requestAnimationFrame(draw); else kick();
    },
    start() { on = true; fresh = true; t0 = performance.now(); kick(); if (reduced()) requestAnimationFrame(draw); },
    stop() { on = false; if (raf) cancelAnimationFrame(raf); raf = 0; from = []; to = []; },
  };
}

// Je suis le spectre d'une rose que tu portais hier au bal.
