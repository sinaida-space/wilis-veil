// The crystal (comment 84): every version of Giselle is one facet of a lunar crystal, in order of year around the ring.
// Drag or the arrow keys turn it; the facet facing you names its version and a click opens the Versions dialog
// (js/versions.js). Rainbow beams split from the glass behind it. The list under the canvas is the same content for
// readers without WebGL or a pointer. Renders only while on screen. DRAFT copy.
import { VERSIONS, openVersion, openPrism } from './versions.js';
import { PRISMS } from './prisms.js';

const NB = ' ';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const yearOf = (v) => parseInt(String(v.year).match(/\d{4}/), 10) || 9999;
const LIST = VERSIONS.slice().sort((a, b) => yearOf(a) - yearOf(b));
const N = LIST.length, STEP = (Math.PI * 2) / N;
const T = { open: 'Open this version' };

const stage = document.getElementById('cr-stage');
const cv = document.getElementById('cr-gl');
const now = document.getElementById('cr-now');
const live = document.getElementById('cr-live');
const list = document.getElementById('cr-list');
const lenses = document.getElementById('cr-lenses');

// The list: the same order as the facets, always present.
list.innerHTML = LIST.map((v, i) => `<li><button type="button" data-i="${i}"><b>${esc(v.name)}</b> <span>${esc(v.year)}</span></button></li>`).join('');
list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { turnTo(+b.dataset.i); openVersion(LIST[+b.dataset.i].id, b); } });
if (lenses) {
  lenses.innerHTML = PRISMS.map((q) => `<li><button type="button" data-prism="${q.key}"><b>${esc(q.name)}</b></button></li>`).join('');
  lenses.addEventListener('click', (e) => { const b = e.target.closest('[data-prism]'); if (b) openPrism(b.dataset.prism, b); });
}

// Rotation state: rot is the crystal's turn around its axis; facet i faces the viewer when rot = -i * STEP.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let sayCur = false, rot = 0, vel = 0, tilt = 0.22, target = null, dragging = false, moved = 0, lastX = 0, lastY = 0, idle = 0, cur = -1, wake = null;
const facing = () => (((Math.round(-rot / STEP)) % N) + N) % N;
function turnTo(i, say) {
  let t = -i * STEP; while (t - rot > Math.PI) t -= Math.PI * 2; while (rot - t > Math.PI) t += Math.PI * 2;
  if (say) sayCur = true;
  if (!wake) { rot = t; target = null; label(facing()); return; }   // no WebGL: the label alone turns
  target = t; vel = 0; idle = 0; wake();
}
function label(i) {
  if (i === cur) return; cur = i;
  const v = LIST[i];
  now.innerHTML = `<b>${esc(v.name)}</b><span>${esc(v.place)}, ${esc(v.year)}</span><button type="button" class="cr-open">${T.open}</button>`;
  [...list.querySelectorAll('button')].forEach((b, k) => b.toggleAttribute('aria-current', k === i));
  if (sayCur) { live.textContent = `${v.name}, ${v.year}`; sayCur = false; }
}
now.addEventListener('click', (e) => { if (e.target.closest('.cr-open')) openVersion(LIST[cur].id, e.target); });

const start = decodeURIComponent(location.hash.slice(1));
const startI = LIST.findIndex((v) => v.id === start);
if (startI >= 0) rot = -startI * STEP;
label(facing());

// ---------- WebGL ----------
const gl = cv.getContext('webgl', { antialias: true, premultipliedAlpha: true, alpha: true });
if (!gl) { stage.classList.add('cr-flat'); } else init();

function init() {
  // Geometry: a long gem. A band of N side facets (the versions), a pointed cap above and below.
  // A cut stone: the radius alternates so neighbouring facets meet at a ridge, and the top ring is twisted a little.
  const H = 0.5, TIP = 0.55, R = 0.6, TW = STEP * 0.3, pos = [], nor = [], edg = [], fid = [];
  const rad = (k) => R * (k % 2 ? 0.9 : 1.0) * (k % 3 ? 1.0 : 0.95);
  const ring = (k, y, r) => { const a = k * STEP - STEP / 2 + (y > 0 ? TW : 0); return [Math.sin(a) * r * rad(((k % N) + N) % N), y, Math.cos(a) * r * rad(((k % N) + N) % N)]; };
  const flat = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n); return n.map((x) => x / l); };
  const tri = (a, b, c, ea, eb, ec, id) => { const n = flat(a, b, c); for (const [p, e] of [[a, ea], [b, eb], [c, ec]]) { pos.push(...p); nor.push(...n); edg.push(...e); fid.push(id); } };
  for (let k = 0; k < N; k++) {
    const a = ring(k, -H, R), b = ring(k + 1, -H, R), c = ring(k + 1, H, R), d = ring(k, H, R);
    // Quad side facet: edge attribute (u, 1-u, v, 1-v), so the diagonal draws no line.
    tri(a, b, c, [0, 1, 0, 1], [1, 0, 0, 1], [1, 0, 1, 0], k);
    tri(a, c, d, [0, 1, 0, 1], [1, 0, 1, 0], [0, 1, 1, 0], k);
    // Caps: triangles to the tips, slightly turned so the crown looks cut by hand.
    const top = [0.04, H + TIP, -0.03], bot = [-0.03, -H - TIP * 0.85, 0.02];
    tri(d, c, top, [1, 0, 0, 1], [0, 1, 0, 1], [0, 0, 1, 1], -1);
    tri(b, a, bot, [1, 0, 0, 1], [0, 1, 0, 1], [0, 0, 1, 1], -1);
  }
  const vs = `
    attribute vec3 aP; attribute vec3 aN; attribute vec4 aE; attribute float aF;
    uniform mat3 uR; uniform float uAsp, uScale;
    varying vec3 vN; varying vec3 vP; varying vec4 vE; varying float vF;
    void main() {
      vec3 p = uR * aP; vN = uR * aN; vP = p; vE = aE; vF = aF;
      gl_Position = vec4(p.x * uScale / uAsp, p.y * uScale, -p.z * 0.3, 1.0);
    }`;
  const fs = `
    precision mediump float;
    varying vec3 vN; varying vec3 vP; varying vec4 vE; varying float vF;
    uniform float uCur, uTime, uWarm;
    // Hue to RGB, used for the dispersion fringes.
    vec3 spec(float t) { return clamp(abs(fract(t + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
    // The night the crystal sees: deep blue, a moon up and to the left, faint bands of mist.
    float env(vec3 d) {
      vec3 moon = normalize(vec3(-0.45, 0.65, 0.6));
      float m = smoothstep(0.985, 0.995, dot(d, moon)) * 3.0 + pow(max(dot(d, moon), 0.0), 18.0) * 0.6;
      float sky = 0.05 + 0.10 * max(d.y, 0.0) + 0.05 * sin(d.y * 14.0 + d.x * 5.0);
      return sky + m;
    }
    void main() {
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
      vec3 v = vec3(0.0, 0.0, 1.0);
      float ndv = clamp(dot(n, v), 0.0, 1.0);
      float fres = 0.06 + 0.94 * pow(1.0 - ndv, 4.0);
      vec3 rf = reflect(-v, n);
      // Refraction per colour channel with a slightly different index: the rainbow edge of the glass.
      float seed = fract(sin((vF + 3.0) * 12.9898) * 43758.5453);
      vec3 jit = vec3(seed - 0.5, fract(seed * 7.3) - 0.5, 0.0) * 0.9;
      vec3 tr;
      tr.r = env(normalize(refract(-v, n, 1.0 / 1.42) + jit));
      tr.g = env(normalize(refract(-v, n, 1.0 / 1.46) + jit));
      tr.b = env(normalize(refract(-v, n, 1.0 / 1.51) + jit));
      vec3 glass = vec3(0.8, 0.86, 1.0) * tr * 2.0;
      // Thin-film sheen: each facet shifts hue as it turns, like moonstone.
      glass += spec(seed + ndv * 1.6 + uTime * 0.02) * 0.3 * (1.0 - ndv * 0.6);
      vec3 col = mix(glass, vec3(env(rf)) * vec3(0.85, 0.9, 1.0), fres);
      // A cold glint where a facet turns the moon toward the eye, and a soft glow inside the stone.
      vec3 L = normalize(vec3(-0.45, 0.65, 0.6));
      col += pow(max(dot(rf, L), 0.0), 24.0) * vec3(0.9, 0.95, 1.0) * 1.3;
      col += vec3(0.10, 0.12, 0.22) * (0.3 + 1.1 * seed);
      // Facet edges catch the light; the facing version's facet carries a fine rainbow rim.
      float e = min(min(vE.x, vE.y), min(vE.z, vE.w));
      float edge = 1.0 - smoothstep(0.0, 0.02, e);
      bool on = abs(vF - uCur) < 0.5;
      col += edge * mix(vec3(0.75, 0.82, 1.0), spec(vP.y * 0.8 + uTime * 0.05), on ? 0.9 : 0.0) * (on ? 1.1 : 0.35);
      if (on) col += vec3(0.08, 0.1, 0.16) + (1.0 - smoothstep(0.0, 0.12, e)) * 0.08;
      col *= mix(vec3(1.0), vec3(1.15, 0.98, 0.8), uWarm);
      float a = clamp(0.55 + fres * 0.45 + edge * 0.4, 0.0, 1.0);
      gl_FragColor = vec4(col * a, a);
    }`;
  // Beams: a full-screen pass behind the glass, rays split into colour as they leave the crystal.
  const bvs = `attribute vec2 aQ; varying vec2 vQ; void main() { vQ = aQ; gl_Position = vec4(aQ, 0.0, 1.0); }`;
  const bfs = `
    precision mediump float; varying vec2 vQ; uniform float uAsp, uRot, uTime, uWarm;
    vec3 spec(float t) { return clamp(abs(fract(t + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
    float beam(float a, float k) { return pow(abs(sin(a * k)), 60.0); }
    void main() {
      vec2 p = vec2(vQ.x * uAsp, vQ.y);
      float r = length(p), a = atan(p.y, p.x) + uRot * 0.5;
      float fall = smoothstep(0.18, 0.42, r) * exp(-r * 1.7) * (1.0 - smoothstep(0.55, 0.98, r));
      // Three colour channels at slightly shifted angles: each ray fans into a spectrum away from the glass.
      float s = 0.012 + r * 0.02;
      vec3 b = vec3(beam(a + s, 3.5), beam(a, 3.5), beam(a - s, 3.5)) + 0.5 * vec3(beam(a * 1.0 + 1.3 + s, 2.5), beam(a + 1.3, 2.5), beam(a + 1.3 - s, 2.5));
      vec3 col = b * fall * 0.55 + spec(a * 0.159 + r * 0.6) * b * fall * 0.25;
      float halo = exp(-r * r * 9.0) * 0.16;
      col += halo * mix(vec3(0.6, 0.7, 1.0), vec3(1.0, 0.8, 0.55), uWarm);
      gl_FragColor = vec4(col, max(max(col.r, col.g), col.b));
    }`;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.linkProgram(p); return p; };
  let P, B;
  try { P = prog(vs, fs); B = prog(bvs, bfs); } catch (err) { stage.classList.add('cr-flat'); return; }
  const buf = (data, loc, size, p) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return { b, l: gl.getAttribLocation(p, loc), size }; };
  const A = [buf(pos, 'aP', 3, P), buf(nor, 'aN', 3, P), buf(edg, 'aE', 4, P), buf(fid, 'aF', 1, P)];
  const Q = buf([-1, -1, 3, -1, -1, 3], 'aQ', 2, B);
  const U = (p, n) => gl.getUniformLocation(p, n);
  const u = { R: U(P, 'uR'), asp: U(P, 'uAsp'), sc: U(P, 'uScale'), cur: U(P, 'uCur'), time: U(P, 'uTime'), warm: U(P, 'uWarm'), basp: U(B, 'uAsp'), brot: U(B, 'uRot'), btime: U(B, 'uTime'), bwarm: U(B, 'uWarm') };
  const count = pos.length / 3;

  let w = 0, h = 0;
  const fit = () => {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
    w = Math.max(1, Math.round(r.width * d)); h = Math.max(1, Math.round(r.height * d));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    draw(performance.now());
  };
  new ResizeObserver(fit).observe(cv);

  function draw(t) {
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const asp = w / h, time = t / 1000;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(B);
    gl.bindBuffer(gl.ARRAY_BUFFER, Q.b); gl.enableVertexAttribArray(Q.l); gl.vertexAttribPointer(Q.l, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(u.basp, asp); gl.uniform1f(u.brot, rot); gl.uniform1f(u.btime, time); gl.uniform1f(u.bwarm, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(Q.l);
    gl.useProgram(P);
    for (const a of A) { gl.bindBuffer(gl.ARRAY_BUFFER, a.b); gl.enableVertexAttribArray(a.l); gl.vertexAttribPointer(a.l, a.size, gl.FLOAT, false, 0, 0); }
    // Rotation: turn around the axis, then tip toward the viewer so the crown shows.
    const cy = Math.cos(rot), sy = Math.sin(rot), cx = Math.cos(tilt), sx = Math.sin(tilt);
    gl.uniformMatrix3fv(u.R, false, new Float32Array([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]));
    gl.uniform1f(u.asp, asp); gl.uniform1f(u.sc, 0.72); gl.uniform1f(u.cur, facing()); gl.uniform1f(u.time, time); gl.uniform1f(u.warm, 0);
    // Back faces first, then front faces: the far side of the glass shows through the near one.
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT); gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.cullFace(gl.BACK); gl.drawArrays(gl.TRIANGLES, 0, count);
    for (const a of A) gl.disableVertexAttribArray(a.l);
  }

  // Loop: runs while the crystal is on screen and the tab is visible.
  let on = false, raf = 0, last = 0;
  const covered = () => { const d = document.getElementById('versions'); return !!(d && !d.hidden); };
  const loop = (t) => {
    if (covered()) { raf = 0; setTimeout(() => run(seen), 400); return; }   // the Versions dialog is on top: rest
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (!dragging) {
      if (target !== null) { const d = target - rot; rot += d * Math.min(1, dt * 9); if (Math.abs(d) < 0.0005) { rot = target; target = null; } }
      else if (Math.abs(vel) > 0.02) { rot += vel * dt; vel *= Math.pow(0.04, dt); if (Math.abs(vel) <= 0.25) turnTo(facing()); }
      else if (!calm) { idle += dt; if (idle > 4) rot -= dt * 0.12; }
    }
    label(facing());
    draw(t);
    raf = on ? requestAnimationFrame(loop) : 0;
  };
  const run = (yes) => { on = yes && !document.hidden; if (on && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  wake = () => run(true);
  let seen = false;
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; run(seen); }).observe(cv);
  document.addEventListener('visibilitychange', () => run(seen));
  if (calm) turnTo(facing());

  // Pointer: drag turns, a tap without a drag opens the facing version.
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; vel = 0; target = null; idle = 0; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    const k = 3.2 / Math.max(240, cv.clientWidth);
    rot += dx * k; vel = dx * k * 60; tilt = Math.max(-0.1, Math.min(0.55, tilt + dy * k * 0.5));
  });
  const up = (e) => { if (!dragging) return; dragging = false; if (moved < 6 && e.type === 'pointerup') { turnTo(facing()); openVersion(LIST[facing()].id, stage); } else if (Math.abs(vel) <= 0.25) turnTo(facing()); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
}

// Keyboard on the crystal itself.
stage.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); turnTo((facing() + 1) % N, true); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); turnTo((facing() + N - 1) % N, true); }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openVersion(LIST[facing()].id, stage); }
});

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
