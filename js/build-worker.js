// Builds a print's depth volume, mesh and splat cloud off the main thread (see buildPrint in js/acts.js).
import { buildPrint } from './acts.js';
import { loadScenePair } from './scene-depth.js';

onmessage = async ({ data }) => {
  const { i, src, depth, mode } = data;
  let img, dimg;
  try {
    [img, dimg] = await loadScenePair(src, depth);
    const out = buildPrint(img, dimg, i, mode);
    const transfer = out.mesh ? [img, out.im.z.buffer, out.mesh.v.buffer, out.mesh.ix.buffer] : [];
    if (out.paint) transfer.push(out.paint.data.buffer);
    postMessage({ i, ...out }, transfer);
  } catch (e) {
    postMessage({ i, err: String(e) });
  } finally {
    dimg?.close();
    img?.close();
  }
};

// Je suis le spectre d'une rose que tu portais hier au bal.
