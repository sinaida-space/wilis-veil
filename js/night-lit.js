// An engraving stands in the dark. Four lamps, the hearts of four groups of wisps, light its points and throw its shadows.
import { FILM } from './film.js';
const QV = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0., 1.); }`;
// Light on the relief: the depth map is a ground of hills, and a ray from each place to each lamp asks what stands between.
const LF = `#version 300 es
precision highp float; uniform sampler2D uD; uniform vec2 uRes; uniform float uAsp, uRel, uOpening, uFigure; uniform vec4 uL[4]; out vec4 o;
float H(vec2 uv, float l) { return textureLod(uD, uv, l).r; }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; vec3 p = vec3((uv.x * 2. - 1.) * uAsp, 1. - uv.y * 2., H(uv, 1.)); vec2 e = 3.5 / vec2(textureSize(uD, 0));
  vec3 n = normalize(vec3(-(H(uv + vec2(e.x, 0.), 2.) - H(uv - vec2(e.x, 0.), 2.)) / (e.x * 4. * uAsp) * uRel, (H(uv + vec2(0., e.y), 2.) - H(uv - vec2(0., e.y), 2.)) / (e.y * 4.) * uRel, 1.));
  float j = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))); float own = 0., total = 0.;
  for (int i = 0; i < 4; i++) {
    vec3 d = uL[i].xyz - p; float r2 = dot(d, d), r = sqrt(r2), sh = 1.;
    for (int s = 0; s < 9; s++) {
      float t = (float(s) + .4 + j * .8) / 9.; t *= t * .5 + .5; vec3 q = p + d * t; vec2 u = vec2(q.x / uAsp, -q.y) * .5 + .5;
      sh = min(sh, 1. - smoothstep(.03, .13, H(u, 1.5) - q.z - .02));
    }
    float face = max(0., (dot(n, d / max(r,.0001)) + .22) / 1.22); float a = uL[i].w * face * mix(1., mix(.05, 1., sh), clamp(uRel * 2., 0., 1.)) / (.035 + r2 * 2.9) * (1.-smoothstep(.2, 1.35, r));
    total += a; own += a * float(i & 1);
  }
  // Raking light behind the stone, then along the brambles toward the clearing.
  vec2 stone = (p.xy-vec2(-1.59,.48))*vec2(2.35,1.95);
  vec2 wood = (p.xy-vec2(-.96,.21))*vec2(1.28,1.75);
  vec2 face = (p.xy-vec2(-.32,.52))*vec2(4.3,3.8);
  vec2 men = (p.xy-vec2(.84,-.38))*vec2(2.5,2.1);
  float fill = uOpening*(2.25*exp(-dot(stone,stone))+.92*exp(-dot(wood,wood)));
  fill += abs(uFigure)*exp(-mix(dot(men,men),dot(face,face),step(0.,uFigure)));
  o = vec4(total * .1, own * .1, fill, 1.);
}`;
const PV = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D uP, uD, uM; uniform ivec2 uN; uniform float uAsp, uPx, uShow, uTime, uOpening; uniform vec4 uV, uLv; uniform vec2 uCam; uniform float uDeep, uLift; out vec3 vC;
uint mixed(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; return x ^ (x >> 16); }
void main() {
  ivec2 g = ivec2(gl_VertexID % uN.x, gl_VertexID / uN.x); uint hh = mixed(uint(gl_VertexID) + 7u); float s = float(hh & 65535u) / 65536., s2 = float(hh >> 16) / 65536.;
  vec2 uv = (vec2(g) + .5 + (vec2(s, s2) - .5) * .34) / vec2(uN); float z = textureLod(uD, uv, 0.).r; vec3 c = textureLod(uP, uv, 0.).rgb; vec4 m = textureLod(uM, uv, 0.);
  vec2 p = vec2((uv.x * 2. - 1.) * uAsp, 1. - uv.y * 2.);
  float loose = 1. - uShow; p += vec2(sin(s * 60. + uTime * .4), cos(s2 * 60. + uTime * .3) + .6) * loose * loose * .35 * s;
  p += vec2(sin(uTime * .8 + p.y * 4. + s * 5.), cos(uTime * .6 + p.x * 3. + s2 * 5.)) * .0016;
  float k = 1. / max(.12, 1. - (z - .5) * uDeep); p = (p - uV.xy) * k * uV.z + uCam * (z - .5) * .05; p.y += uLift; gl_Position = vec4(p.x * uV.w, p.y, 0., 1.);
  float l = dot(c, vec3(.3, .55, .15)); l = pow(clamp((l - uLv.x) / uLv.y, 0., 1.), uLv.z) * uLv.w; vec2 e = min(uv, 1. - uv); float edge = smoothstep(.0, mix(.13,.032,uOpening*(1.-smoothstep(.085,.28,abs(uv.y-.27)))), e.x + (s - .5) * mix(.06,.009,uOpening)) * smoothstep(0., .15 + .2 * smoothstep(.2, .8, uDeep), e.y + (s2 - .5) * .06);
  if (uLift > 0.) edge *= smoothstep(-.72, -.05, p.y);   // the words stand below
  float a = m.r * 10., w = m.g / max(m.r, 1e-4), li = (l * .98 + .012) * a / (1. + a * .30);
  li = max(li, l*m.b);
  // embers stay warm, far light turns to moon, and between the two is white
  vec3 tint = mix(vec3(1.05, .98, .89), vec3(.86, .94, 1.07), w); tint = mix(tint, vec3(1.), smoothstep(.5, 2.4, a) * .7);
  vC = tint * li * edge * uShow * (.8 + .4 * s2) * .52; gl_PointSize = clamp(uPx * max(1., k) * (.72 + s * .3), 1., 9.);
  if (li * edge < .002) gl_Position = vec4(2., 2., 0., 1.);
}`;
const PF = `#version 300 es
precision highp float; in vec3 vC; out vec4 o; void main() { vec2 q = gl_PointCoord - .5; o = vec4(vC * (1.-smoothstep(.12, .3, dot(q, q))), 1.); }`;
const WV = `#version 300 es
precision highp float; layout(location=0) in vec4 aP; layout(location=1) in vec2 aB; uniform vec4 uV; uniform vec2 uCam; uniform float uDpr, uDeep, uLift; out vec3 vC;
const float FAR_SIZE=24., NEAR_SIZE=62.;
void main(){
  float z=aP.z, nearFactor=clamp(z,0.,1.);
  vec2 p=(aP.xy-uV.xy)/max(.12,1.-(z-.5)*uDeep)*uV.z+uCam*(z-.5)*.05;
  gl_Position=vec4(p.x*uV.w,p.y+uLift,0.,1.);
  gl_PointSize=uDpr*mix(FAR_SIZE,NEAR_SIZE,nearFactor)*(aB.y > 0. ? .56 : 1.);
  if(aB.x<.0001) gl_Position=vec4(3.,3.,0.,1.);
  vC=mix(vec3(1.05,.97,.86),vec3(.87,.95,1.07),aP.w)
     *aB.x*mix(1.05,.54,nearFactor);
}`;
const WF = `#version 300 es
precision highp float;
in vec3 vC;
out vec4 o;
const float CORE=152., HALO=24., GLOW=.17;
void main(){
  vec2 q=gl_PointCoord-.5;
  float r2=dot(q,q);
  float grain=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  float light=exp(-CORE*r2)+GLOW*exp(-HALO*r2)*(1.+.18*grain);
  o=vec4(vC*light*(1.-smoothstep(.16,.25,r2)),0.);
}`;
const CF = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D uT; uniform vec2 uRes; uniform float uDpr, uTime; uniform vec3 uG[4]; out vec4 o;
${FILM}
vec3 halo(vec2 uv) {
  if (min(uRes.x,uRes.y) < 600.*uDpr)
    return textureLod(uT,uv,3.).rgb*.72+textureLod(uT,uv,5.).rgb* .98;
  vec3 s = vec3(0.); vec2 e = 10. * uDpr / uRes; for (int i = 0; i < 4; i++) { vec2 q = uv + e * vec2(float(i & 1) * 2. - 1., float(i >> 1) * 2. - 1.); s += textureLod(uT, q, 3.4).rgb * .7 + textureLod(uT, q, 5.6).rgb; } return s * .25; }
void main() { vec2 uv = gl_FragCoord.xy / uRes; vec3 c = texture(uT, uv).rgb + halo(uv) * .20;
  for (int i = 0; i < 4; i++) { vec2 d = (uv * 2. - 1. - uG[i].xy) * vec2(uRes.x / uRes.y, 1.); c += vec3(1., .985, .96) * uG[i].z * .012 / (.05 + dot(d, d) * 3.); }   // the little air that a lamp can show
  float d = dot(c, vec3(.3, .55, .15)); o = vec4(filmGrain(filmTone(d * 2.) * mix(vec3(1.), c / max(d, 1e-4), .8), gl_FragCoord.xy / uDpr, uTime), 1.); }`;
function program(gl, v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } return { p, u }; }
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function createLit(cv, prints, flock, { words: lettering = null } = {}) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const small = Math.min(innerWidth, innerHeight) < 600, NX = small ? 720 : 1340, MX = small ? 224 : 420, light = program(gl, QV, LF), pts = program(gl, PV, PF), wisp = program(gl, WV, WF), comp = program(gl, QV, CF), none = gl.createVertexArray();
  const words = lettering?.(gl, program);
  const set = await Promise.all(prints.map(async ({ src, depth, crop, rel = .55, tone = [.30, .62, 1.9, 1.15] }) => { const cut = i => { if (!crop) return i; const [x, y, w, h] = crop, c = document.createElement('canvas'); c.width = Math.round(w * i.width); c.height = Math.round(h * i.height); c.getContext('2d').drawImage(i, x * i.width, y * i.height, c.width, c.height, 0, 0, c.width, c.height); return c; }; const [a, d] = (await Promise.all([image(src), image(depth)])).map(cut); const T = img => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }; const asp = a.width / a.height; return { p: T(a), d: T(d), asp, rel, tone, nx: Math.round(NX * Math.min(1, asp / 1.4)), get ny() { return Math.round(this.nx / asp); } }; }));
  const target = (w, h) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const lm = target(MX, Math.round(MX / 1.75)); let hdr, W = 0, H = 0, dpr = 1;
  const TR = 7, trail = new Float32Array(flock.n * TR * 6), buf = gl.createBuffer(), va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, trail.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); gl.bindVertexArray(null);
  const L = new Float32Array(16), G = new Float32Array(12), V = [0, 0, 1, 1];
  // view: { x, y, zoom } in the picture's space; deep: how close the eye stands (.1 far off and flat, 1 inside the picture); mix: which print stands in the light; show: 0 loose dust, 1 gathered
  function frame(time, dt, view) {
    dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.5); const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr); if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; if (hdr) { gl.deleteTexture(hdr.t); gl.deleteFramebuffer(hdr.f); } hdr = target(W, H); gl.bindTexture(gl.TEXTURE_2D, hdr.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    const s = set[view.print]; V[0] = view.x; V[1] = view.y; V[2] = view.zoom; V[3] = H / W;
    for (let i = 0; i < 4; i++) { const c = flock.centre[i]; L.set([c[0], c[1], c[2], c[3] * view.power], i * 4); const k = 1 / Math.max(.12, 1 - (c[2] - .5) * view.deep); G.set([(c[0] - V[0]) * k * V[2] * V[3], (c[1] - V[1]) * k * V[2] + (view.lift || 0), c[3]], i * 3); }
    gl.disable(gl.BLEND); gl.bindVertexArray(none); gl.bindFramebuffer(gl.FRAMEBUFFER, lm.f); gl.viewport(0, 0, lm.w, lm.h); gl.useProgram(light.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.d); gl.uniform1i(light.u.uD, 0); gl.uniform2f(light.u.uRes, lm.w, lm.h); gl.uniform1f(light.u.uAsp, s.asp); gl.uniform1f(light.u.uRel, s.rel); gl.uniform1f(light.u.uOpening, view.opening); gl.uniform1f(light.u.uFigure, view.figure); gl.uniform4fv(light.u.uL, L); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, hdr.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    let u = pts.u; gl.useProgram(pts.p); gl.bindTexture(gl.TEXTURE_2D, s.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, s.d); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, lm.t); gl.uniform1i(u.uP, 0); gl.uniform1i(u.uD, 1); gl.uniform1i(u.uM, 2); gl.uniform4fv(u.uLv, s.tone); gl.uniform2i(u.uN, s.nx, s.ny); gl.uniform1f(u.uAsp, s.asp); gl.uniform1f(u.uPx, H * V[2] / s.ny * 1.2); gl.uniform1f(u.uOpening, view.opening); gl.uniform1f(u.uShow, view.show); gl.uniform1f(u.uTime, time); gl.uniform4fv(u.uV, V); gl.uniform2f(u.uCam, view.cx || 0, view.cy || 0); gl.uniform1f(u.uDeep, view.deep); gl.uniform1f(u.uLift, view.lift || 0); { const half = 1.12 / V[2], y0 = V[1] + half - (view.lift || 0) / V[2] * 0, y1 = V[1] - half, a = Math.max(0, Math.floor((1 - y0) / 2 * s.ny)), b = Math.min(s.ny, Math.ceil((1 - y1) / 2 * s.ny)); if (b > a) gl.drawArrays(gl.POINTS, a * s.nx, (b - a) * s.nx); }   // only the rows in view
    for(let i=0;i<flock.n;i++){
      const a=i*3, speed=Math.hypot(flock.V[a],flock.V[a+1]);
      const quick=Math.min(1,Math.max(0,(speed-.16)/.43));
      for(let j=0;j<TR;j++){
        const o=(i*TR+j)*6, age=j*.015/(1+speed);
        for(let k=0;k<3;k++)trail[o+k]=flock.P[a+k]-age*flock.V[a+k];
        trail[o+3]=i&1;
        trail[o+4]=flock.B[i]*(j ? .20*quick*quick*(1-j/TR)**2 : 1);
        trail[o+5]=j/TR;
      }
    }
    u = wisp.u; gl.useProgram(wisp.p); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, trail); gl.uniform4fv(u.uV, V); gl.uniform2f(u.uCam, view.cx || 0, view.cy || 0); gl.uniform1f(u.uDeep, view.deep); gl.uniform1f(u.uLift, view.lift || 0); gl.uniform1f(u.uDpr, dpr); if (!view.hide) gl.drawArrays(gl.POINTS, 0, flock.n * TR);
    gl.disable(gl.BLEND); gl.bindVertexArray(none); gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hdr.t); gl.generateMipmap(gl.TEXTURE_2D); u = comp.u; gl.useProgram(comp.p); gl.uniform1i(u.uT, 0); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uTime, time); gl.uniform3fv(u.uG, G); gl.drawArrays(gl.TRIANGLES, 0, 3);
    words?.(time,[.5+.5*G[0],.5+.5*G[1],Math.min(1,1.6*G[2])],view.pointer,hdr.t);
  }
  return { frame, small, free() { gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
