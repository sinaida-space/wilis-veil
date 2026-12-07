// Zero-dependency glTF 2.0 binary (.glb) loader for WebGL2.
// Parses JSON and BIN chunks, resolves scene node transforms, uploads POSITION,
// NORMAL, TEXCOORD_0, and index buffers into VAOs, and provides clean GPU disposal.

const GLB_MAGIC = 0x46546c67; // 'glTF'
const CHUNK_JSON = 0x4e4f534a; // 'JSON'
const CHUNK_BIN = 0x004e4942; // 'BIN\0'

const COMPONENT_COUNT = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT2: 4,
  MAT3: 9,
  MAT4: 16,
};

const COMPONENT_BYTES = {
  5120: 1, // BYTE
  5121: 1, // UNSIGNED_BYTE
  5122: 2, // SHORT
  5123: 2, // UNSIGNED_SHORT
  5125: 4, // UNSIGNED_INT
  5126: 4, // FLOAT
};

const ATTRIB_LOCATIONS = {
  POSITION: 0,
  NORMAL: 1,
  TEXCOORD_0: 2,
};

function mat4Identity() {
  return new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
}

function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
    out[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

function nodeLocalMatrix(node) {
  if (Array.isArray(node.matrix) && node.matrix.length === 16) {
    return new Float32Array(node.matrix);
  }
  const t = node.translation || [0, 0, 0];
  const r = node.rotation || [0, 0, 0, 1];
  const s = node.scale || [1, 1, 1];
  const x = r[0], y = r[1], z = r[2], w = r[3];
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;

  return new Float32Array([
    (1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0,
    (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0,
    (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0,
    t[0], t[1], t[2], 1,
  ]);
}

function readTypedScalarOrVec(binBytes, view, acc, countLimit) {
  const numComp = COMPONENT_COUNT[acc.type];
  const compBytes = COMPONENT_BYTES[acc.componentType];
  if (!numComp || !compBytes) return null;
  const stride = view.byteStride || numComp * compBytes;
  const base = (view.byteOffset || 0) + (acc.byteOffset || 0);
  const count = Math.min(acc.count, countLimit || acc.count);
  const dv = new DataView(binBytes.buffer, binBytes.byteOffset, binBytes.byteLength);
  const out = new Float32Array(count * numComp);

  for (let i = 0; i < count; i++) {
    const off = base + i * stride;
    for (let k = 0; k < numComp; k++) {
      const p = off + k * compBytes;
      out[i * numComp + k] = acc.componentType === 5126
        ? dv.getFloat32(p, true)
        : (acc.componentType === 5123 ? dv.getUint16(p, true) : dv.getUint8(p));
    }
  }
  return out;
}

/**
 * Parse a glTF 2.0 binary (.glb) buffer into its JSON manifest and BIN slice.
 * @param {ArrayBuffer} buffer
 * @returns {{ gltf: object, bin: Uint8Array }}
 */
export function parseGLB(buffer) {
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < 20) {
    throw new Error('Invalid GLB buffer');
  }
  const view = new DataView(buffer);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const length = view.getUint32(8, true);
  if (magic !== GLB_MAGIC || version !== 2 || length > buffer.byteLength) {
    throw new Error(`Unsupported GLB header: version=${version}`);
  }

  let offset = 12;
  let gltf = null;
  let bin = null;

  while (offset + 8 <= length) {
    const chunkLen = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    const start = offset + 8;
    const end = start + chunkLen;
    if (end > buffer.byteLength) throw new Error('Truncated GLB chunk');

    if (chunkType === CHUNK_JSON && !gltf) {
      const text = new TextDecoder('utf-8').decode(new Uint8Array(buffer, start, chunkLen));
      gltf = JSON.parse(text);
    } else if (chunkType === CHUNK_BIN && !bin) {
      bin = new Uint8Array(buffer, start, chunkLen);
    }
    offset = end;
  }

  if (!gltf) throw new Error('GLB missing JSON chunk');
  if (Array.isArray(gltf.extensionsRequired) && gltf.extensionsRequired.length > 0) {
    throw new Error(`Unsupported glTF extensionsRequired: ${gltf.extensionsRequired.join(', ')}`);
  }
  return { gltf, bin: bin || new Uint8Array(0) };
}

/**
 * Upload a parsed glTF 2.0 scene into WebGL2 VAOs and buffers.
 * @param {WebGL2RenderingContext} gl
 * @param {ArrayBuffer} buffer
 * @param {{ extractAttributes?: boolean }} [options]
 */
export function uploadGLB(gl, buffer, options = {}) {
  const { gltf, bin } = parseGLB(buffer);
  const accessors = gltf.accessors || [];
  const bufferViews = gltf.bufferViews || [];
  const meshes = gltf.meshes || [];
  const nodes = gltf.nodes || [];

  const gpuBuffers = new Map();
  const createdBuffers = [];
  const createdVaos = [];
  const primitives = [];

  function ensureBufferView(bvIndex, defaultTarget) {
    const view = bufferViews[bvIndex];
    if (!view) throw new Error(`Missing bufferView ${bvIndex}`);
    if (gpuBuffers.has(bvIndex)) return gpuBuffers.get(bvIndex);

    const target = view.target || defaultTarget;
    const byteOffset = view.byteOffset || 0;
    const slice = bin.subarray(byteOffset, byteOffset + view.byteLength);
    const vbo = gl.createBuffer();
    gl.bindBuffer(target, vbo);
    gl.bufferData(target, slice, gl.STATIC_DRAW);
    createdBuffers.push(vbo);
    const rec = { buffer: vbo, target, byteStride: view.byteStride || 0 };
    gpuBuffers.set(bvIndex, rec);
    return rec;
  }

  const bboxMin = [Infinity, Infinity, Infinity];
  const bboxMax = [-Infinity, -Infinity, -Infinity];
  let triangleCount = 0;
  let vertexCount = 0;
  const extracted = options.extractAttributes ? [] : null;

  function pushPrimitive(meshIndex, worldMatrix) {
    const mesh = meshes[meshIndex];
    if (!mesh) return;

    for (const prim of mesh.primitives || []) {
      const attrs = prim.attributes || {};
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      createdVaos.push(vao);

      let primVerts = 0;
      let posAcc = null;
      let uvAcc = null;

      for (const [name, loc] of Object.entries(ATTRIB_LOCATIONS)) {
        const accIdx = attrs[name];
        if (accIdx === undefined) continue;
        const acc = accessors[accIdx];
        if (!acc) continue;
        const bvIdx = acc.bufferView;
        if (bvIdx === undefined) continue;

        const bvRec = ensureBufferView(bvIdx, gl.ARRAY_BUFFER);
        const numComp = COMPONENT_COUNT[acc.type];
        gl.bindBuffer(gl.ARRAY_BUFFER, bvRec.buffer);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(
          loc,
          numComp,
          acc.componentType,
          !!acc.normalized,
          bvRec.byteStride,
          acc.byteOffset || 0,
        );

        if (name === 'POSITION') {
          primVerts = acc.count;
          posAcc = acc;
          if (Array.isArray(acc.min) && Array.isArray(acc.max)) {
            for (let k = 0; k < 3; k++) {
              bboxMin[k] = Math.min(bboxMin[k], acc.min[k]);
              bboxMax[k] = Math.max(bboxMax[k], acc.max[k]);
            }
          }
        } else if (name === 'TEXCOORD_0') {
          uvAcc = acc;
        }
      }

      let indexCount = 0;
      let indexType = 0;
      let indexOffset = 0;
      if (prim.indices !== undefined) {
        const idxAcc = accessors[prim.indices];
        const bvRec = ensureBufferView(idxAcc.bufferView, gl.ELEMENT_ARRAY_BUFFER);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bvRec.buffer);
        indexCount = idxAcc.count;
        indexType = idxAcc.componentType;
        indexOffset = idxAcc.byteOffset || 0;
      }

      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);

      const mode = prim.mode !== undefined ? prim.mode : gl.TRIANGLES;
      const count = indexCount || primVerts;
      if (mode === gl.TRIANGLES) triangleCount += Math.floor(count / 3);
      vertexCount += primVerts;

      if (extracted && posAcc) {
        const pos = readTypedScalarOrVec(bin, bufferViews[posAcc.bufferView], posAcc);
        const uv = uvAcc ? readTypedScalarOrVec(bin, bufferViews[uvAcc.bufferView], uvAcc) : null;
        extracted.push({ positions: pos, uvs: uv, count: primVerts, matrix: worldMatrix });
      }

      primitives.push({
        vao,
        mode,
        vertexCount: primVerts,
        indexCount,
        indexType,
        indexOffset,
        matrix: worldMatrix,
      });
    }
  }

  function walkNode(nodeIdx, parentMatrix) {
    const node = nodes[nodeIdx];
    if (!node) return;
    const world = mat4Multiply(parentMatrix, nodeLocalMatrix(node));
    if (node.mesh !== undefined) pushPrimitive(node.mesh, world);
    if (Array.isArray(node.children)) {
      for (const child of node.children) walkNode(child, world);
    }
  }

  const sceneIdx = gltf.scene !== undefined ? gltf.scene : 0;
  const scene = gltf.scenes && gltf.scenes[sceneIdx];
  if (scene && Array.isArray(scene.nodes) && scene.nodes.length) {
    for (const rootIdx of scene.nodes) walkNode(rootIdx, mat4Identity());
  } else {
    for (let i = 0; i < meshes.length; i++) pushPrimitive(i, mat4Identity());
  }

  let disposed = false;
  return {
    gltf,
    primitives,
    extracted,
    bounds: { min: bboxMin, max: bboxMax },
    triangleCount,
    vertexCount,
    draw(onPrimitive) {
      if (disposed) return;
      for (const p of primitives) {
        if (onPrimitive) onPrimitive(p);
        gl.bindVertexArray(p.vao);
        if (p.indexCount > 0) {
          gl.drawElements(p.mode, p.indexCount, p.indexType, p.indexOffset);
        } else if (p.vertexCount > 0) {
          gl.drawArrays(p.mode, 0, p.vertexCount);
        }
      }
      gl.bindVertexArray(null);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const vao of createdVaos) gl.deleteVertexArray(vao);
      for (const buf of createdBuffers) gl.deleteBuffer(buf);
      createdVaos.length = 0;
      createdBuffers.length = 0;
      primitives.length = 0;
      if (extracted) extracted.length = 0;
    },
  };
}

/**
 * Fetch and upload a .glb file into WebGL2.
 * @param {WebGL2RenderingContext} gl
 * @param {string} url
 * @param {{ signal?: AbortSignal, extractAttributes?: boolean }} [options]
 */
export async function loadGLB(gl, url, options = {}) {
  const res = await fetch(url, { signal: options.signal });
  if (!res.ok) throw new Error(`Failed to fetch GLB (${res.status}): ${url}`);
  const buffer = await res.arrayBuffer();
  if (options.signal && options.signal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  return uploadGLB(gl, buffer, options);
}

// Je suis le spectre d'une rose que tu portais hier au bal.
