// Thin WebGL2 helpers: programs with reflected uniforms, VAOs, render targets.

function shaderLog(gl, s, src) {
  const log = gl.getShaderInfoLog(s);
  const line = +(/0:(\d+)/.exec(log) || [])[1];
  const near = line ? src.split('\n').slice(line - 3, line + 2).join('\n') : '';
  return 'Shader: ' + log + '\n' + near;
}

// Starts compiling and linking without waiting; with KHR_parallel_shader_compile the driver
// works in the background until programDone() says so.
export function startProgram(gl, vs, fs) {
  const p = gl.createProgram();
  const sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
    return { s, src };
  });
  gl.linkProgram(p);
  return { p, sh };
}

export function programDone(gl, ext, pending) {
  return !ext || gl.getProgramParameter(pending.p, ext.COMPLETION_STATUS_KHR);
}

// Checks the result and reflects the uniforms.
export function finishProgram(gl, { p, sh }) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    for (const { s, src } of sh) if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(shaderLog(gl, s, src));
    throw new Error('Link: ' + gl.getProgramInfoLog(p));
  }
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i);
    u[info.name.replace(/\[0\]$/, '')] = { loc: gl.getUniformLocation(p, info.name), type: info.type };
  }
  return { p, u };
}

export const program = (gl, vs, fs) => finishProgram(gl, startProgram(gl, vs, fs));

// Sets uniforms by name; textures are bound to consecutive units.
export function use(gl, prog, vals) {
  gl.useProgram(prog.p);
  let unit = 0;
  for (const k in vals) {
    const e = prog.u[k];
    if (!e) continue;
    const v = vals[k];
    switch (e.type) {
      case gl.FLOAT: gl.uniform1f(e.loc, v); break;
      case gl.FLOAT_VEC2: gl.uniform2fv(e.loc, v); break;
      case gl.FLOAT_VEC3: gl.uniform3fv(e.loc, v); break;
      case gl.FLOAT_VEC4: gl.uniform4fv(e.loc, v); break;
      case gl.FLOAT_MAT4: gl.uniformMatrix4fv(e.loc, false, v); break;
      case gl.INT: gl.uniform1i(e.loc, v); break;
      case gl.SAMPLER_2D:
      case gl.SAMPLER_2D_SHADOW:
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, v);
        gl.uniform1i(e.loc, unit++);
        break;
    }
  }
}

// attrs: { name: { data: Float32Array, size, div } }
export function vao(gl, prog, attrs, index) {
  const v = gl.createVertexArray();
  gl.bindVertexArray(v);
  for (const name in attrs) {
    const a = attrs[name];
    const loc = gl.getAttribLocation(prog.p, name);
    if (loc < 0) continue;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, a.data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, a.size, gl.FLOAT, false, 0, 0);
    if (a.div) gl.vertexAttribDivisor(loc, a.div);
  }
  if (index) {
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  }
  gl.bindVertexArray(null);
  return { v, count: index ? index.length : 0 };
}

export function target(gl, w, h, internal, depth) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, 1, internal, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  if (depth) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { t, f, w, h, ok };
}

export function freeTarget(gl, x) { if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } }
