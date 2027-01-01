// The title under a lamp. A grainy pool of light crosses the word and stays by the hand: the letters near it are pale and
// throw a soft fan of shadow. The scroll puts the lamp out and the letters reach their full contrast. On black pages the
// lamp is what makes them seen. The real heading stays underneath for reading and selecting.
const VS = `#version 300 es
in vec2 p; out vec2 v; void main() { v = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`;
const FS = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D T; uniform vec2 R, D; uniform vec3 ink; uniform float L, K, A, W, foot, night, seed;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21) + seed); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec2 px = v * R; float n = h(floor(px)), n2 = h(floor(px) + 71.), m = texture(T, v).a;
  vec2 away = px - D; float far = length(away) / W; away /= max(length(away), 1.);
  float shadow = 0.;
  for (int i = 0; i < 24; i++) {   // back toward the lamp: whatever stands in the way dims this place, softer with distance
    float s = (float(i) + n) / 24.;
    shadow += textureLod(T, v - away * L * s / R, 1.5 + s * 5.).a * (1. - s) * (1. - s);
  }
  shadow = min(1., shadow / 8.);
  float front = smoothstep(0., .5, A * 1.5 - far);
  float pool = smoothstep(.02, .62, far + (n - .5) * .22);   // a grainy pool of light, wide as half the word
  float k = night > .5 ? mix(1., .46, pool) : mix(.5, 1., pool);
  k = mix(k, 1., K) * front + (1. - front) * .04;
  k = clamp(k + (n2 - .5) * .22 * (1. - K), 0., 1.);
  float air = shadow * front * (night > .5 ? .34 : .20) * (1. - .7 * K) * (.55 + .9 * n2);
  air *= smoothstep(0., foot, px.y);   // the fan of shadow is gone before its sheet ends
  float a = mix(air, k, m);
  o = vec4(ink * a, a);
}`;
const rgb = (s) => (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map((x) => x / 255);

export function lightTitle(el, lines) {
  if (matchMedia('(forced-colors: active)').matches) return null;
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['R', 'D', 'ink', 'L', 'K', 'A', 'W', 'foot', 'night', 'seed'].map((k) => [k, gl.getUniformLocation(pr, k)]));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  cv.className = 'pt-light'; cv.setAttribute('aria-hidden', 'true');
  let size = 0, dpr = 1, left = 0, over = 0, wide = 0, ink = [0, 0, 0], night = 0, born = 0, raf = 0, aim = -0.5, sun = -0.5, high = 0, aimed = false, dead = false;
  cv.addEventListener('webglcontextlost', () => { dead = true; el.classList.remove('pt-lit'); cv.remove(); });

  function press() {   // the letters, taken from where the page has set them
    if (dead) return;
    size = parseFloat(getComputedStyle(el).fontSize);
    const box = el.getBoundingClientRect(), room = document.documentElement.clientWidth;
    if (!box.width || !box.height) return;
    // The sheet is as long as the shadow: wide to both sides, as far as the window goes, and deep below the letters.
    left = Math.round(Math.max(0, Math.min(size * 1.3, box.left))); over = Math.round(size * 0.6);
    const right = Math.max(0, Math.min(size * 1.3, room - box.right)), w = box.width + left + right, h = box.height + over + Math.round(size * 1.35);
    wide = box.width + size * 1.2;
    dpr = Math.min(devicePixelRatio || 1, 2, 2600 / w);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    Object.assign(cv.style, { left: -left + 'px', top: -over + 'px', width: w + 'px', height: h + 'px' });
    const two = document.createElement('canvas'); two.width = cv.width; two.height = cv.height;
    const c = two.getContext('2d'); c.scale(dpr, dpr); c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
    for (const l of lines()) for (const { n } of l.chars) {
      const r = n.getBoundingClientRect(); if (!r.width && !n.textContent.trim()) continue;
      c.font = `${getComputedStyle(n).fontWeight} ${size}px Inter, sans-serif`;
      const f = c.measureText('H'), a = f.fontBoundingBoxAscent, d = f.fontBoundingBoxDescent;
      c.fillText(n.textContent, r.left - box.left + left, r.top - box.top + over + (r.height - a - d) / 2 + a);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, two); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    el.classList.remove('pt-lit'); ink = rgb(getComputedStyle(el).color); night = ink[0] + ink[1] + ink[2] > 1.5 ? 1 : 0; el.classList.add('pt-lit');
    if (cv.parentNode !== el) { if (getComputedStyle(el).position === 'static') Object.assign(el.style, { position: 'relative', inset: 'auto' }); el.append(cv); }
    wake();
  }
  function draw(now) {
    raf = 0; if (dead || !cv.width) return;
    const A = Math.min(1, (now - born) / 1900), to = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.15)));
    high += (to - high) * 0.16; sun += (aim - sun) * 0.07;
    const ease = 1 - (1 - A) ** 2, lx = 0.12 + 0.5 * (ease - 1) + (sun + 0.5) * 0.76 * (aimed ? 1 : 0) + high * 0.3;   // the lamp: from the left wing, then with the hand
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.D, (lx * wide - size * 0.6 + left) * dpr, cv.height + size * dpr * 0.25); gl.uniform1f(U.W, wide * dpr); gl.uniform1f(U.foot, size * dpr * 0.5); gl.uniform3fv(U.ink, ink);
    gl.uniform1f(U.L, size * dpr * (0.9 - 0.6 * high)); gl.uniform1f(U.K, high); gl.uniform1f(U.A, ease);
    gl.uniform1f(U.night, night); gl.uniform1f(U.seed, 0.37);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (A < 1 || Math.abs(to - high) > 0.002 || Math.abs(aim - sun) > 0.004) wake();
  }
  const wake = () => { if (!raf && !dead && !document.hidden) raf = requestAnimationFrame(draw); };
  addEventListener('scroll', () => { if (scrollY < innerHeight * 1.2 || high < 0.99) wake(); }, { passive: true });
  document.addEventListener('visibilitychange', wake);
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { if (scrollY > innerHeight) return; aimed = true; aim = e.clientX / innerWidth - 0.5; wake(); }, { passive: true });
  return { press, rise() { born = performance.now(); press(); } };
}
