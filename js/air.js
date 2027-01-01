// Atmospheric dust, chandelier light and particle prints painted onto two static canvas layers
// (far and near) once per size, then drifted slowly by CSS animation (css/air.css).
// No per-frame repaint; animation pauses off screen, in hidden tabs and under reduced motion.

const COOL = '157,181,217';
const WARM = '251,223,201';
const WHITE = '238,245,255';
const VILLAGE_SRC = new URL('../assets/acts/act-village-1845.webp', import.meta.url).href;

function makeRandom(seed = 1841) {
  let s = seed;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const normal = () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(6.283 * rand());
  return { rand, normal };
}

function drawGlow(c, x, y, rx, ry, color, alpha) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [t, f] of [[0, 1], [0.22, 0.55], [0.55, 0.14], [1, 0]]) {
    g.addColorStop(t, `rgba(${color},${alpha * f})`);
  }
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

function drawDust(c, x, y, sx, sy, count, alpha, color, near, rng) {
  c.fillStyle = `rgb(${color})`;
  for (let i = 0; i < count; i++) {
    const X = x + rng.normal() * sx;
    const Y = y + rng.normal() * sy;
    const size = (near ? 0.52 : 0.32) + Math.pow(rng.rand(), 5) * (near ? 1.45 : 0.8);
    c.globalAlpha = alpha * (0.1 + 0.9 * rng.rand());
    c.fillRect(X, Y, size, size);
    if (rng.rand() < 0.0012) drawGlow(c, X, Y, 6 * size, 6 * size, WHITE, 0.6);
  }
  c.globalAlpha = 1;
}

// Multiply a field of pale grains by the inverted 1845 village engraving without reading local pixels.
function paintVillage(layer, c, w, h, d, near, print, rng) {
  const width = Math.max(w, (h * print.naturalWidth) / print.naturalHeight * 1.01);
  const height = (width * print.naturalHeight) / print.naturalWidth;
  const x = (w - width) * 0.33;
  const y = (h - height) * 0.46;

  c.fillStyle = '#000';
  c.fillRect(0, 0, w, h);

  const tile = document.createElement('canvas');
  tile.width = tile.height = Math.round(229 * d);
  const grain = tile.getContext('2d');
  grain.scale(d, d);
  grain.fillStyle = '#fff';
  grain.globalCompositeOperation = 'lighter';
  const count = 229 * 229 * (near ? 0.26 : 1.15);
  for (let i = 0; i < count; i++) {
    const s = 0.4 + rng.rand() ** 3 * (near ? 1.6 : 1);
    grain.globalAlpha = rng.rand() * (near ? 1 : 0.94);
    grain.fillRect(rng.rand() * 229, rng.rand() * 229, s, s);
  }

  c.save();
  c.scale(1 / d, 1 / d);
  c.fillStyle = c.createPattern(tile, 'repeat');
  c.fillRect(0, 0, layer.width, layer.height);
  c.restore();

  const gradient = c.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, '#93abc9');
  gradient.addColorStop(0.58, '#ecf3ff');
  gradient.addColorStop(1, '#e6c6ad');
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);

  const ink = document.createElement('canvas');
  ink.width = layer.width;
  ink.height = layer.height;
  const g = ink.getContext('2d');
  g.scale(d, d);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.drawImage(print, x, y, width, height);
  g.globalCompositeOperation = 'difference';
  g.fillRect(0, 0, w, h);

  c.drawImage(ink, 0, 0, w, h);
  c.globalCompositeOperation = 'lighter';
  c.drawImage(layer, 0, 0, w, h);
}

// Dust and chandelier light for the Salle Le Peletier auditorium hero.
function paintHall(c, w, h, near, rng) {
  const density = Math.min(2, (w * h) / 440000);
  const center = w * 0.5;
  if (!near) {
    drawGlow(c, center, h * 0.6, w * 0.63, h * 0.68, COOL, 0.25);
    drawGlow(c, center, h * 0.69, w * 0.31, h * 0.32, WARM, 0.36);
    drawGlow(c, center, h * 0.7, w * 0.19, h * 0.16, WHITE, 0.24);
    drawGlow(c, center, h * 0.28, w * 0.145, h * 0.34, WARM, 0.25);
  }
  drawDust(c, center, h * 0.62, 0.31 * w, 0.19 * h, 52000 * density, 0.18, COOL, near, rng);
  drawDust(c, center, h * 0.69, 0.112 * w, 0.073 * h, 14500 * density, 0.21, WARM, near, rng);
  drawDust(c, center, h * 0.29, 0.034 * w, 0.069 * h, 3800 * density, 0.35, WHITE, near, rng);
  for (let i = 0; i < 42; i++) {
    const x = center + rng.normal() * w * 0.024;
    const y = h * (0.28 + rng.normal() * 0.042);
    const r = 2 + rng.rand() ** 3 * 13;
    drawGlow(c, x, y, r, r, WARM, 0.45);
  }
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      for (let t = 0; t < 1; t += 0.045 + rng.rand() * 0.07) {
        if (rng.rand() < 0.24) continue;
        const x = center + side * w * (0.15 + 0.37 * t);
        const y = h * (0.61 + row * 0.055 - (0.37 - row * 0.11) * t * t + rng.normal() * 0.012);
        const r = (0.55 + t) * (0.6 + rng.rand()) * Math.min(1.6, h / 350);
        const color = rng.rand() < 0.43 ? WARM : WHITE;
        drawGlow(c, x, y, 15 * r, 11 * r, color, 0.19);
        drawGlow(c, x, y, 3 * r, 3 * r, color, 0.68);
        drawDust(c, x, y, 12 * r, 6 * r, 110, 0.37, color, near, rng);
      }
    }
  }
}

// Faint floating dust in the lamp reflection over the vinyl disc.
function paintVinyl(c, w, h, near, rng) {
  drawGlow(c, w * 0.32, h * 0.22, w * 0.38, h * 0.22, COOL, 0.074);
  drawDust(c, w * 0.36, h * 0.2, w * 0.19, h * 0.085, w * 3, 0.32, near ? WARM : WHITE, near, rng);
}

export function mountAir(canvas, kind) {
  if (!canvas || canvas.dataset.airMounted) return;
  canvas.dataset.airMounted = '1';
  canvas.classList.add('air');
  canvas.dataset.air = kind;
  canvas.setAttribute('aria-hidden', 'true');

  const far = canvas.cloneNode(false);
  far.removeAttribute('id');
  far.classList.add('air-far');
  canvas.before(far);

  let print = null;
  if (kind === 'village') {
    print = new Image();
    print.decoding = 'async';
    print.src = VILLAGE_SRC;
  }

  let lastW = 0;
  let lastH = 0;
  function paint(force = false) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    if (kind === 'village' && (!print || !print.naturalWidth)) return;
    if (!force && w === lastW && h === lastH) return;
    lastW = w;
    lastH = h;

    const d = Math.min(devicePixelRatio || 1, 2, 3000 / Math.max(w, h));
    const rng = makeRandom(1841);

    for (const layer of [far, canvas]) {
      const near = layer === canvas;
      layer.width = Math.round(w * d);
      layer.height = Math.round(h * d);
      const c = layer.getContext('2d');
      c.scale(d, d);
      c.globalCompositeOperation = 'lighter';

      if (kind === 'village') paintVillage(layer, c, w, h, d, near, print, rng);
      else if (kind === 'vinyl') paintVinyl(c, w, h, near, rng);
      else if (kind === 'hall') paintHall(c, w, h, near, rng);
    }
  }

  new ResizeObserver(() => paint()).observe(canvas);
  if (print) {
    if (print.complete && print.naturalWidth) paint(true);
    else print.addEventListener('load', () => paint(true), { once: true });
  } else {
    paint();
  }

  let visible = true;
  const syncMotion = () => {
    const paused = !visible || document.hidden;
    far.classList.toggle('air-paused', paused);
    canvas.classList.toggle('air-paused', paused);
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      syncMotion();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', syncMotion);
  syncMotion();
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
