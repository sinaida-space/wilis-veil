// The studio lighting for the tone arm is rendered offline by tools/qa/render-tonearm.mjs.
// Source rectangles and offsets use the same scale, including the soft shadow.
const parts = {"width":1680,"length":0.5723736961112033,"lean":0.1317175651874599,"elbow":704.6351734262049,"tail":100,"fall":[0.5208333333333334,0.6510416666666666],"x0":-181.44,"y0":-77.28,"bx0":-110.88,"by0":-110.88,"arm":[248,0,1159,254],"stand":[0,0,240,645],"shadow":[248,262,345,76]};
const plate = new Image();
plate.src = new URL('../assets/gramophone-arm.webp', import.meta.url).href;
export const armReady = plate.decode().catch(() => {});

export function drawTonearm(c, { W, R, px, py, nx, ny, lift, lit }) {
  if (!plate.naturalWidth) return null;
  const { stand, arm, shadow, x0, y0, lean, fall, width } = parts;
  const scale = W / width, k = W / 1000;
  const th = Math.atan2(ny - py, nx - px) - lean;
  c.drawImage(plate, ...stand, px + parts.bx0 * scale, py + parts.by0 * scale,
    stand[2] * scale, stand[3] * scale);
  if (lit) {
    const cx = .445 * W, cy = .508 * W, radius = Math.hypot(nx - cx, ny - cy);
    const angle = Math.atan2(ny - cy, nx - cx), span = R * .075;
    const light = c.createRadialGradient(nx, ny, 0, nx, ny, span);
    light.addColorStop(0, 'rgba(236,240,248,.85)');
    light.addColorStop(.35, 'rgba(226,232,244,.28)');
    light.addColorStop(1, 'rgba(226,232,244,0)');
    c.save();
    c.strokeStyle = light;
    c.lineWidth = Math.max(.7, .9 * k);
    for (let i = -2; i <= 2; i++) {
      c.globalAlpha = i ? .32 / Math.abs(i) : 1;
      c.beginPath();
      c.arc(cx, cy, radius + i * Math.max(1.4, 2.4 * k), angle - span / radius, angle + span / radius);
      c.stroke();
    }
    c.restore();
  }

  // The head casts a longer shadow when the listener lifts the needle.
  function layer(rect, x1, y1, x2, y2, alpha) {
    const size = Math.hypot(x2 - x1, y2 - y1) / (parts.length * width);
    c.save();
    c.globalAlpha = alpha;
    c.translate(x1, y1);
    c.rotate(Math.atan2(y2 - y1, x2 - x1) - lean);
    c.scale(size, size);
    c.drawImage(plate, ...rect, x0, y0, arm[2], arm[3]);
    c.restore();
  }
  function cast(h1, h2, alpha) {
    layer(shadow, px + fall[0] * h1 * k, py + fall[1] * h1 * k,
      nx + fall[0] * h2 * k, ny + fall[1] * h2 * k, alpha);
  }
  cast(26, 7 + 15 * lift, .62);
  cast(38, 13 + 24 * lift, .34);
  layer(arm, px, py, nx, ny, 1);
  // Approximate the tube with two segments meeting at the elbow.
  const tail = parts.tail * k;
  const elbow = parts.elbow * scale;
  return [
    [px - Math.cos(th) * tail, py - Math.sin(th) * tail],
    [px + Math.cos(th) * elbow, py + Math.sin(th) * elbow],
    [nx, ny]
  ];
}
