import { developer, stirrer } from './film.js';
// A field of ink particles. The vertex shader reads ink and distance at the
// very same position on the plate. Moving the eye changes the projection,
// never the source image. A single draw, no per-particle buffer or CPU loop.
const vertex = `#version 300 es
uniform sampler2D paper, relief;
uniform vec2 grid, eye, levels, rangeZ, scale, isolate;
uniform vec4 crop;
uniform float stepSize, edge, lod, time, stir;
out float ink;
float jitter(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  float i = float(gl_VertexID);
  vec2 cell = vec2(mod(i, grid.x), floor(i / grid.x));
  vec2 p = (cell + .5 + .77 * (vec2(jitter(cell), jitter(cell+71.)) - .5)) / grid;
  vec2 uv = crop.xy + (p-.5)*crop.zw;
  float tone = 1. - dot(textureLod(paper, uv, lod).rgb, vec3(.299,.587,.114));
  float soft = 1. - dot(textureLod(paper, uv, lod + 2.2).rgb, vec3(.299,.587,.114));
  float d = textureLod(relief, uv, 0.).r;
  float z = clamp((d-rangeZ.x)/(rangeZ.y-rangeZ.x), 0., 1.) - .5;
  float amount = clamp((tone - levels.x + (tone - soft)*.64) / (levels.y-levels.x), 0., 1.);
  vec2 q = vec2(2.,-2.)*(p-.5);
  float mask = edge > 0. ? 1.-smoothstep(edge, 1., length(q)) : 1.;
  // The border and mounting board can be nearer than the ink on a scan.
  // Feather the sheet away and let the projected subject catch the light.
  if (isolate.y > 0.) mask *= mix(.025,1.,smoothstep(isolate.x, isolate.y, d));
  ink = pow(amount,.99) * mask * (.86 + z*.16);
  // Orthographic yaw then pitch. Depth is in units of the shorter side.
  vec3 point = vec3(q * scale, z * .68);
  // One breath in seven seconds, the near parts first; after a scroll the loose grains swim and return.
  float own = jitter(cell + 19.);
  point *= 1. + .012 * sin(time * .8976 + z * 1.6);
  point.xy += stir * own * own * .05 * vec2(sin(point.y * 5.1 + time * .9 + z * 3.), cos(point.x * 4.3 - time * .7 + z * 2.));
  ink *= 1. + .16 * sin(time * .5712 - length(q) * 2.2);
  float side = point.x * cos(eye.x) + point.z * sin(eye.x);
  float forward = point.z * cos(eye.x) - point.x * sin(eye.x);
  vec2 pos = vec2(side, point.y * cos(eye.y) + forward * sin(eye.y));
  gl_Position = vec4(pos/scale, 0., 1.);
  gl_PointSize = stepSize * (.95 + amount*.99);
  if (ink < .018) gl_Position.x = 2.;
}`;
const fragment = `#version 300 es
precision highp float;
in float ink;
uniform vec3 tint;
out vec4 colour;
void main(){
  float a = (1.-smoothstep(.19,.51,length(gl_PointCoord-.5)))*ink;
  colour = vec4(tint*a,a);
}`;

function makePass(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const u = {};
  for (const key of 'paper relief grid eye levels rangeZ scale isolate crop stepSize edge lod tint time stir'.split(' ')) {
    u[key] = gl.getUniformLocation(program, key);
  }
  const film = developer(gl);
  const textures = [gl.createTexture(), gl.createTexture()];
  gl.uniform1i(u.relief, 1);
  function upload(image, i) {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, textures[i]);
    gl.texImage2D(gl.TEXTURE_2D, 0, i ? gl.R8 : gl.RGBA, i ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (!i) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
  }
  return {
    upload,
    render(w, h, light, sheet, options, x, y, time, stir, dpr) {
      const [iw, ih] = sheet;
      const aspect = iw/ih;
      const [cx, cy, width] = options.detail || [.5, .5, 1];
      const ratio = options.detail ? options.ratio : aspect;
      // Preserve the print's aspect ratio when fitting the entire sheet.
      const rw = Math.min(w, h * ratio), rh = rw / ratio;
      gl.viewport(Math.round((w-rw)/2),Math.round((h-rh)/2),Math.round(rw),Math.round(rh));
      const step = Math.max(light ? 1.7 : 1.18, Math.sqrt(rw*rh / (light ? 65000 : 232000)));
      const cols = Math.max(1,Math.round(rw/step)), rows = Math.max(1,Math.round(rh/step));
      gl.uniform2f(u.grid, cols, rows);
      gl.uniform4f(u.crop, cx, cy, width, options.detail ? width * aspect / options.ratio : 1);
      gl.uniform2f(u.eye, x, y);
      gl.uniform2fv(u.levels, options.levels || [.08, .83]);
      gl.uniform2fv(u.rangeZ, options.range || [0,1]);
      gl.uniform2fv(u.isolate, options.isolate || [0,0]);
      gl.uniform2f(u.scale, rw/Math.min(rw,rh), rh/Math.min(rw,rh));
      gl.uniform1f(u.edge, options.detail ? options.edge ?? .65 : 0);
      gl.uniform1f(u.lod, Math.max(0, Math.log2(iw * width / cols) - .42));
      gl.uniform1f(u.stepSize, step * 1.12);
      gl.uniform3fv(u.tint, options.tint || [1,.966,.9]);
      gl.uniform1f(u.time, time); gl.uniform1f(u.stir, stir);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, cols * rows);
      film?.apply({ gas: options.gas ?? .7, time, dpr, glow: .8, edge: 1, smear: light ? 0 : 1 });
    },
  };
}

async function decode(url) {
  const im = new Image();
  im.src = url;
  await im.decode();
  return im;
}

// One texture pair per viewer. Idle views stop after the eye settles.
// The source stays in the document (including its alt text) under the canvas.
export function relief(host, { passive = false, change = () => {} } = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'wv-relief';
  host.append(canvas);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let gl, pass, options, sheet, ticket = 0, key = '', live = false, visible = false, frame = 0;
  let x = 0, y = 0, aimX = 0, aimY = 0, dragging = false, start = 0, origin = 0;
  const light = () => window.WV_SYS?.getTier() === 'light';
  function ready(ok) {
    if (ok === live) return;
    live = ok;
    host.classList.toggle('has-relief', ok);
    change(ok);
  }
  const stir = stirrer();
  let odd = false;
  function draw(now) {
    frame = 0;
    if (!visible || !sheet || !pass || !options || document.hidden) return;
    const dpr = Math.min(devicePixelRatio, light() ? 1 : 2);
    const w = Math.round(host.clientWidth * dpr), h = Math.round(host.clientHeight * dpr);
    if (!w || !h) return;
    // The breath is slow: every other frame is enough at rest.
    const s = stir(now);
    odd = !odd;
    if (live && odd && !s && !motion.matches && !dragging && Math.abs(x-aimX) + Math.abs(y-aimY) < .001 && canvas.width === w && canvas.height === h) return kick();
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ease = motion.matches || dragging ? 1 : .16;
    x += (aimX-x)*ease;
    y += (aimY-y)*ease;
    pass.render(w, h, light(), sheet, options, x, y, motion.matches ? 0 : now / 1000 % 3600, motion.matches ? 0 : s, dpr);
    ready(true);
    if (!motion.matches || Math.abs(x-aimX) + Math.abs(y-aimY) > .001) kick();
  }
  function kick() { if (!frame && visible && options && !document.hidden) frame = requestAnimationFrame(draw); }
  function look(yaw, pitch = 0) { aimX = yaw; aimY = pitch; kick(); }
  async function load() {
    if (!visible || !options) return;
    if (key === options.src && sheet) return kick();
    const id = ++ticket;
    const { src, depth } = options;
    try {
      const images = await Promise.all([decode(src), decode(depth)]);
      if (id !== ticket || !options) return;
      const [im, dm] = images;
      if (im.naturalWidth !== dm.naturalWidth || im.naturalHeight !== dm.naturalHeight) return;
      gl ||= canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
      if (!gl || gl.isContextLost()) return;
      pass ||= makePass(gl);
      if (!pass) return;
      if (options.outline) {
        const cut = document.createElement('canvas');
        cut.width = im.naturalWidth; cut.height = im.naturalHeight;
        const ctx = cut.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, cut.width, cut.height);
          ctx.scale(cut.width / 1025, cut.height / 1400);
          ctx.clip(options.outline, 'evenodd');
          ctx.drawImage(im, 0, 0, 1025, 1400);
          images[0] = cut;
        }
      }
      images.forEach(pass.upload);
      if (gl.getError() !== gl.NO_ERROR) return;
      sheet = [im.naturalWidth, im.naturalHeight];
      key = src;
      x = motion.matches ? aimX : -.22;
      y = motion.matches ? aimY : .06;
      kick();
    } catch { if (id === ticket) ready(false); }
  }
  function show(next) {
    ++ticket;
    if (!next || next.src !== key) { ready(false); sheet = null; aimX = aimY = 0; }
    options = next;
    if (!options) return;
    load();
  }
  const observer = new IntersectionObserver((entries) => {
    visible = entries.at(-1).isIntersecting;   // a batch can hold several states; the last one is current
    if (visible) load();
  });
  observer.observe(host);
  new ResizeObserver(kick).observe(host);
  addEventListener('wv:tier-change', kick);
  document.addEventListener('visibilitychange', kick);
  motion.addEventListener('change', () => look(0));
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); ++ticket; pass = sheet = null; ready(false);
  });
  canvas.addEventListener('webglcontextrestored', load);
  if (!passive) {
    host.addEventListener('pointermove', e => {
      if (!live || motion.matches || (e.pointerType !== 'mouse' && !dragging)) return;
      if (dragging) return look(Math.max(-.62, Math.min(.62, origin + (e.clientX-start)/host.clientWidth)));
      const r = host.getBoundingClientRect();
      look(((e.clientX-r.left)/r.width-.5)*.74, ((e.clientY-r.top)/r.height-.5)*.36);
    });
    host.addEventListener('pointerdown', e => {
      if (!live || motion.matches || !e.isPrimary || e.button !== 0) return;
      dragging = true; start = e.clientX; origin = x;
      host.setPointerCapture(e.pointerId);
    });
    host.addEventListener('lostpointercapture', () => { dragging = false; look(0); });
    host.addEventListener('pointerleave', () => { if (!dragging) look(0); });
  }
  return { show, look };
}
