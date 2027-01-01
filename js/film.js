// The light of On watching, shared by every engine that draws points: warm gaslight below, moonlight above, living
// film grain, and motion that wakes with a scroll and settles into breathing.
export const FILM = `
const vec3 WARM = vec3(0.69, 0.46, 0.24), COOL = vec3(0.22, 0.48, 0.75);
float filmNoise(vec2 p) {
  vec3 a = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  a += dot(a, a.yzx + 33.33); return 2.0 * fract((a.x + a.y) * a.z) - 1.0;
}
// Two grain fields cross-fade every 1.65 s, so the grain lives without flicker.
float filmLayer(vec2 p, float time) {
  float t = time / 1.65; vec2 q = floor(p), w = normalize(vec2(1.0 - fract(t), fract(t)));
  return dot(w, vec2(filmNoise(q + mod(floor(t), 128.0) * vec2(37.0, 113.0)), filmNoise(q + mod(floor(t) + 1.0, 128.0) * vec2(37.0, 113.0))));
}
float filmTone(float d) {
  float t = min(1.0, log(1.0 + pow(max(d, 0.0), 1.1) * 7.0) / log(64.0));
  return t * t * (1.6 - 0.6 * t) + t * 0.12;
}
// Grain sits in the light and leaves black clean. px: CSS pixels.
vec3 filmGrain(vec3 c, vec2 px, float time) {
  float l = clamp(dot(c, vec3(0.25, 0.60, 0.15)), 0.0, 1.0);
  float g = 0.78 * filmLayer(px * 1.24, time) + 0.68 * filmLayer(px * 0.71 + vec2(131.0, 37.0), time);
  c += g * 0.58 * l * (1.0 - 0.91 * l);
  return pow(clamp(c, 0.0, 1.0), vec3(0.92));
}`;

const soft = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
const SWIM = 3000;
let from = 0, at = -1e9;
const left = (n) => from * (1 - soft((n - at) / SWIM));
function rouse(k) { const n = performance.now(); from = Math.max(Math.min(1, k), left(n)); at = n; }
if (typeof addEventListener === 'function') {
  let y = 0;
  addEventListener('scroll', () => { const d = Math.abs(scrollY - y); y = scrollY; rouse(0.35 + d / 160); }, { passive: true });
  addEventListener('wheel', (e) => rouse(0.35 + Math.abs(e.deltaY) / 160), { passive: true });
  addEventListener('touchmove', () => rouse(0.8), { passive: true });
}
/** Each engine follows the shared gesture with its own easing: 1 just after a scroll, 0 three seconds later. */
export function stirrer() {
  let now = 0, last = 0;
  return (n) => { const dt = last ? Math.min(0.1, (n - last) / 1000) : 0; last = n; now += (left(n) - now) * (1 - Math.exp(-dt / 0.4)); return now < 1e-3 ? 0 : now; };
}

const QUAD = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`;
const RAW = `#version 300 es
precision highp float; uniform sampler2D uRaw; out vec4 o;
void main() { o = texelFetch(uRaw, ivec2(gl_FragCoord.xy), 0); }`;
// The long exposure. A vertical scroll pulls the light of the picture sideways, as Marey's plate kept a moving arm; the
// smear lives in a half-size buffer of its own and dies within a second, so a resting picture is always clean.
const SMEAR = `#version 300 es
precision highp float; uniform sampler2D uRaw, uPrev; uniform vec2 uSize; uniform float uPull, uFade, uFeed, uTime; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float wave = 1.0 + 0.45 * sin(uv.y * 7.0 + uTime * 0.6) + 0.25 * sin(uv.y * 17.0 - uTime * 0.8);
  vec2 from = uv - vec2(uPull * wave, uPull * 0.10 * sin(uv.x * 6.0 + uTime * 0.5));
  vec3 was = from.x < 0.0 || from.x > 1.0 ? vec3(0.0) : texture(uPrev, from).rgb;
  o = vec4(max(was * uFade - 0.0012, 0.0) + textureLod(uRaw, uv, 1.6).rgb * uFeed, 1.0);
}`;
const DEVELOP = `#version 300 es
precision highp float;
uniform sampler2D uRaw, uTrail; uniform vec2 uRes; uniform float uSmear, uGas, uTime, uDpr, uGlow, uNight, uEdge, uHold; out vec4 o;
${FILM}
float around(vec2 uv) {
  float s = 0.0; vec2 e = 13.0 * uDpr / uRes;
  for (int i = 0; i < 4; i++) {
    vec2 q = uv + e * (i == 0 ? vec2(1.0, 0.5) : i == 1 ? vec2(-0.5, 1.0) : i == 2 ? vec2(-1.0, -0.5) : vec2(0.5, -1.0));
    s += dot(textureLod(uRaw, q, 3.7).rgb * 0.8 + textureLod(uRaw, q, 5.6).rgb * 1.7, vec3(0.3, 0.55, 0.15));
  }
  return s * 0.25;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, gap = vec2(4.0, 9.0) * uDpr / uRes;
  vec4 raw = texelFetch(uRaw, ivec2(gl_FragCoord.xy), 0);
  // Where grains crowd, the light is held back, so a full picture keeps its darks and its texture.
  float crowd = uHold * smoothstep(0.25, 0.9, dot(textureLod(uRaw, uv, 4.0).rgb, vec3(0.3, 0.55, 0.15)));
  raw.rgb = mix(raw.rgb, raw.rgb * raw.rgb * (3.0 - 2.0 * raw.rgb), uHold) * (1.0 - 0.2 * crowd);
  if (uSmear > 0.0) {   // the smear saturates early and gives way where the picture itself is bright
    vec3 t = textureLod(uTrail, uv, 0.0).rgb; float tl = max(t.r, max(t.g, t.b)), sl = max(raw.r, max(raw.g, raw.b));
    vec2 r = min(uv, 1.0 - uv);
    raw.rgb += t / max(tl, 1e-4) * 0.42 * log(1.0 + tl * 2.0) * (1.0 - 0.6 * smoothstep(0.12, 0.7, sl)) * uSmear * mix(1.0, smoothstep(0.0, 0.12, min(r.x, r.y)), uEdge);
  }
  float y = dot(raw.rgb, vec3(0.3, 0.55, 0.15)), gas = clamp(uGas + 0.35 * (0.5 - uv.y), 0.0, 1.0);
  vec3 lamp = mix(vec3(0.82, 0.92, 1.08), vec3(1.13, 0.94, 0.74), gas);
  vec3 c = mix(raw.rgb, y * mix(lamp, vec3(1.0), 0.8 * smoothstep(0.35, 0.95, y)), 0.8);
  vec2 z = 1.0 - exp(-vec2(around(uv + gap), around(uv - gap)) * uGlow);
  vec2 rim = min(uv, 1.0 - uv); z *= mix(1.0, smoothstep(0.0, 0.14, min(rim.x, rim.y)), uEdge);   // no straight cut where a small canvas ends
  c += (1.0 - 0.84 * min(y, 1.0)) * 0.55 * (WARM * z.x * (0.3 + 1.2 * gas) + COOL * z.y * (1.4 - 1.0 * gas));
  c = filmGrain(c, gl_FragCoord.xy / uDpr, uTime);
  c = mix(raw.rgb, c, uNight);
  o = vec4(c, max(raw.a, max(c.r, max(c.g, c.b))));
}`;

/** Develops a finished frame of any engine: halo, palette and grain. restore() puts the undeveloped frame back for
 *  engines that build their trails on the previous one. Returns null when the shaders do not link. */
export function developer(gl) {
  const link = (fs) => {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, QUAD], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s); }
    gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  };
  const back = link(RAW), dev = link(DEVELOP), drag = link(SMEAR);
  if (!back || !dev) return null;
  const UNIT = 7, u = {}, format = gl.getContextAttributes().alpha ? gl.RGBA8 : gl.RGB8, vao = gl.createVertexArray();
  for (const n of ['uRaw', 'uRes', 'uGas', 'uTime', 'uDpr', 'uGlow', 'uNight', 'uEdge', 'uHold', 'uTrail', 'uSmear']) u[n] = gl.getUniformLocation(dev, n);
  const rawAt = gl.getUniformLocation(back, 'uRaw');
  let tex = null, w = 0, h = 0, held = false;
  const d = {}, TRAIL = 8, deep = gl.getExtension('EXT_color_buffer_float'); let plates = null, turn = 0, seen = 0, born = 0, pull = 0, lastY = 0, warm = 0;
  if (drag) for (const n of ['uRaw', 'uPrev', 'uSize', 'uPull', 'uFade', 'uFeed', 'uTime']) d[n] = gl.getUniformLocation(drag, n);
  function plate() {
    const t = gl.createTexture(), f = gl.createFramebuffer(), W = Math.max(1, w >> 1), H = Math.max(1, h >> 1);
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, deep ? gl.RGBA16F : gl.RGBA8, W, H);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t, f, W, H };
  }
  // How far the page has pulled since the last frame. A picture also arrives with a short sweep of its own.
  function expose(time) {
    const now = performance.now(), dt = seen ? Math.min(0.05, (now - seen) / 1000) : 0.016; if (!seen || now - seen > 1500) born = now;
    seen = now;
    const dy = scrollY - lastY; lastY = scrollY;
    const age = (now - born) / 1000, sweep = age < 1.1 ? 1.5 * (1 - age / 1.1) : 0;
    const want = Math.max(-1.6, Math.min(1.6, dy / dt / 1100)) || 0;
    pull += (want - pull) * (1 - Math.exp(-dt / (Math.abs(want) > Math.abs(pull) ? 0.05 : 0.28)));
    const v = Math.abs(pull) > sweep ? pull : sweep, feed = Math.min(1, Math.abs(v)) * dt * 7;
    warm = feed > 0.002 ? 1 : warm * Math.exp(-dt / 0.42);
    if (warm < 0.01) return false;
    if (!plates) plates = [plate(), plate()];
    const src = plates[turn], out = plates[turn ^= 1];
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.f); gl.viewport(0, 0, out.W, out.H); gl.useProgram(drag);
    gl.activeTexture(gl.TEXTURE0 + TRAIL); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform1i(d.uPrev, TRAIL);
    gl.activeTexture(gl.TEXTURE0 + UNIT); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(d.uRaw, UNIT);
    gl.uniform2f(d.uSize, out.W, out.H); gl.uniform1f(d.uPull, v * dt * 0.55); gl.uniform1f(d.uFade, Math.exp(-dt / 0.42)); gl.uniform1f(d.uFeed, feed); gl.uniform1f(d.uTime, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0 + TRAIL); gl.bindTexture(gl.TEXTURE_2D, out.t); gl.activeTexture(gl.TEXTURE0 + UNIT);
    return true;
  }
  // Engines keep their own program, array and blending between frames, so leave them as they were.
  function pass(fn) {
    const was = [gl.getParameter(gl.CURRENT_PROGRAM), gl.getParameter(gl.VERTEX_ARRAY_BINDING), gl.getParameter(gl.ACTIVE_TEXTURE), gl.isEnabled(gl.BLEND), gl.getParameter(gl.VIEWPORT)];
    gl.activeTexture(gl.TEXTURE0 + UNIT); gl.bindVertexArray(vao); gl.disable(gl.BLEND); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    fn(); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.useProgram(was[0]); gl.bindVertexArray(was[1]); gl.activeTexture(was[2]); if (was[3]) gl.enable(gl.BLEND); if (was[4]) gl.viewport(...was[4]);
  }
  return {
    restore() {
      if (!held || w !== gl.drawingBufferWidth || h !== gl.drawingBufferHeight) return;
      pass(() => { gl.useProgram(back); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(rawAt, UNIT); });
    },
    apply({ gas = 0.5, time = 0, dpr = 1, glow = 1.5, night = 1, edge = 0, hold = 0, smear = 0 } = {}) {
      const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; if (!W || !H || gl.isContextLost()) { held = false; return; }
      if (night <= 0) { held = false; return; }
      pass(() => {
        if (!tex || w !== W || h !== H) {
          if (tex) gl.deleteTexture(tex);
          if (plates) for (const p of plates) { gl.deleteTexture(p.t); gl.deleteFramebuffer(p.f); }
          plates = null;
          tex = gl.createTexture(); w = W; h = H; gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texStorage2D(gl.TEXTURE_2D, Math.min(8, Math.floor(Math.log2(Math.max(w, h))) + 1), format, w, h);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        } else gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h); gl.generateMipmap(gl.TEXTURE_2D); held = true;
        const lit = smear > 0 && time > 0 && drag && expose(time);
        gl.useProgram(dev); gl.uniform1i(u.uTrail, TRAIL); gl.uniform1f(u.uSmear, lit ? smear : 0); gl.uniform1i(u.uRaw, UNIT); gl.uniform2f(u.uRes, w, h);
        gl.uniform1f(u.uGas, gas); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uGlow, glow); gl.uniform1f(u.uNight, night); gl.uniform1f(u.uEdge, edge); gl.uniform1f(u.uHold, hold);
      });
    },
  };
}
