// One WebGL stage per page. The two views supply their own geometry, shaders and
// camera paths. Only the sliding sets need the previous frame for motion blur.

export function createSceneEngine(canvas, { preserveDrawingBuffer = false } = {}) {
  // Both views use colour blending for occlusion. Neither tests fragment depth.
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer });
  if (!gl) return null;

  // Submit every link before querying any result, so the driver can compile in parallel.
  function programs(...pairs) {
    return pairs.map(([vs, fs]) => {
      const p = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s);
      }
      gl.linkProgram(p);
      return p;
    }).map(p => {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const log = gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n');
        throw new Error(gl.getProgramInfoLog(p) + log);
      }
      const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i).name;
        U[name] = gl.getUniformLocation(p, name);
      }
      return { p, U };
    });
  }

  // Interleaved attributes in location order. The flat sets use normalised
  // shorts. Only the birds and veils change their vertices during a frame.
  function geometry(data, sizes, indices, usage = gl.STATIC_DRAW) {
    const va = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, usage === gl.DYNAMIC_DRAW ? data.byteLength : data, usage);
    const stride = sizes.reduce((a, b) => a + b), bytes = data.BYTES_PER_ELEMENT;
    let offset = 0;
    sizes.forEach((size, index) => {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, bytes === 2 ? gl.UNSIGNED_SHORT : gl.FLOAT, bytes === 2, stride * bytes, offset * bytes);
      offset += size;
    });
    const elements = indices && gl.createBuffer();
    if (indices) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    }
    gl.bindVertexArray(null);
    function dispose() {
      gl.deleteVertexArray(va); gl.deleteBuffer(buffer);
      if (elements) gl.deleteBuffer(elements);
    }
    return { va, buffer, n: indices ? indices.length : data.length / stride, dispose };
  }

  // A print can be visible, warming for a transition, or requested again
  // before its depth map arrives. Share the work and allow a failed load to retry.
  function prints(build, { mirrored = false } = {}) {
    const cache = new Map(), ready = [];
    const ext = mirrored && gl.getExtension('EXT_texture_filter_anisotropic');
    const aniso = ext && Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
    const wrap = mirrored ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
    function get(pic) {
      const cached = cache.get(pic);
      if (cached) return cached;
      const job = build(pic).then(({ img, ...set }) => {
        try {
          if (cache.get(pic) !== job) { set.dispose(); return null; }
          // Two stops can use the same engraving with different projections.
          const src = set.src || img.src;
          const shared = src && ready.find(a => a?.src === src);
          if (shared) {
            ready[pic] = { pic, src, tex: shared.tex, texW: shared.texW, ...set };
            return ready[pic];
          }
          const tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mirrored ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
          if (mirrored) gl.generateMipmap(gl.TEXTURE_2D);
          if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, aniso);
          ready[pic] = { pic, src, tex, texW: img.naturalWidth || img.width, ...set };
          return ready[pic];
        } finally { img.close?.(); }
      }).catch(() => {
        if (cache.get(pic) === job) cache.delete(pic);
        return null;
      });
      cache.set(pic, job);
      return job;
    }
    function retain(...pics) {
      for (const pic of cache.keys()) {
        if (pics.includes(pic)) continue;
        cache.delete(pic);
        const set = ready[pic];
        if (!set) continue;
        delete ready[pic];
        set.dispose();
        if (!ready.some(a => a.tex === set.tex)) gl.deleteTexture(set.tex);
      }
    }
    canvas.addEventListener('webglcontextlost', () => retain());
    return { get, retain, ready };
  }

  function resize(w, h) {
    if (canvas.width === w && canvas.height === h) return false;
    canvas.width = w; canvas.height = h;
    return true;
  }

  // A frame requests another by returning true. Input and newly loaded prints
  // can wake a resting canvas. Never accumulate time behind another page.
  function loop(draw, maxStep = 0.1) {
    let raf = 0, last = 0, overlay = false;
    const covered = () => overlay || document.hidden || document.documentElement.hasAttribute('data-wv-covered');
    function pause() {
      cancelAnimationFrame(raf);
      raf = last = 0;
    }
    function wake() {
      if (!raf && !covered() && !gl.isContextLost()) raf = requestAnimationFrame(frame);
    }
    function frame(now) {
      raf = 0;
      const dt = last ? Math.min(maxStep, Math.max(0, (now - last) / 1000)) : 0;
      last = 0;
      if (!covered() && draw(now, dt)) { last = now; wake(); }
    }
    function sync() { if (covered()) pause(); else wake(); }
    canvas.addEventListener('webglcontextlost', pause);
    addEventListener('wv:covered', sync);
    addEventListener('wv:overlay', e => { overlay = !!e.detail; sync(); });
    document.addEventListener('visibilitychange', sync);
    return wake;
  }
  return { gl, programs, geometry, prints, resize, loop };
}
