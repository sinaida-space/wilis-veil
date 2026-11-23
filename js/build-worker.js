// Builds a print's depth volume, mesh and splat cloud off the main thread (see buildPrint in js/acts.js), and the
// wings cut from each act's prints (see buildFlats).
import { buildPrint, packFlats, readSmall } from './acts.js';

const bitmap = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => createImageBitmap(b));

onmessage = async ({ data }) => {
  if (data.flats !== undefined) {
    try {
      const ims = await Promise.all(data.srcs.map(([u, d]) => Promise.all([bitmap(u), bitmap(d)])));
      const small = ims.map(([im, dm]) => { const s = readSmall(im, dm); im.close(); dm.close(); return s; });
      const pk = packFlats(data.flats, small);
      postMessage({ flats: data.flats, pk }, [pk.data.buffer]);
    } catch (e) { postMessage({ flats: data.flats, err: String(e) }); }
    return;
  }
  const { i, src, depth } = data;
  try {
    const [img, dimg] = await Promise.all([bitmap(src), bitmap(depth)]);
    const out = buildPrint(img, dimg, i);
    dimg.close();
    postMessage({ i, img, ...out }, [img, out.im.z.buffer, out.im.e.buffer, out.mesh.v.buffer, out.mesh.ix.buffer, out.paint.data.buffer]);
  } catch (e) {
    postMessage({ i, err: String(e) });
  }
};

// Je suis le spectre d'une rose que tu portais hier au bal.
