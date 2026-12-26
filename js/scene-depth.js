// Scene prints have two registered maps. Read the Marigold relief first and
// keep the compact map as a fallback for both network and decoding failures.
// The worker receives absolute URLs. The page can use its own Image loader.
async function bitmap(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url} (${response.status})`);
  return createImageBitmap(await response.blob());
}

export function loadScenePair(src, fallbackDepth, load = bitmap) {
  const depth = src.replace(/\.webp$/, '-depth-hq.webp');
  return Promise.all([load(src), load(depth).catch(() => load(fallbackDepth))]);
}

const image = src => new Promise((resolve, reject) => {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});
export const loadPrint = ({ src, depth }) => loadScenePair(src, depth, image);
