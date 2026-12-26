// Run node tools/qa/render-tonearm.mjs after changing the arm geometry or finish.
// Render the studio lighting offline so the page can animate three ready-made layers.
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const { data, geometry } = await page.evaluate(render);
  const target = new URL('../../js/tonearm.js', import.meta.url);
  const source = readFileSync(target, 'utf8');
  const marker = /const parts = .*;/;
  if (!marker.test(source)) throw new Error('Missing layer metadata');
  writeFileSync(new URL('../../assets/gramophone-arm.webp', import.meta.url), Buffer.from(data, 'base64'));
  writeFileSync(target, source.replace(marker, 'const parts = ' + JSON.stringify(geometry) + ';'));
} finally {
  await browser.close();
}

function render() {
  // Lengths are in thousandths of the canvas width. The arm is measured along its own centre line: s runs from the pivot
  // (0) to the stylus, q across it, so the bend in the tube bends everything that sits on it.
  const TAU = Math.PI * 2, { abs, min, max, sqrt, cos, sin, atan2, exp, floor, round, ceil } = Math;
  const hypot = (x, y, z = 0) => sqrt(x * x + y * y + z * z);   // Math.hypot is many times slower
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const grain = (n) => { const v = sin(n * 127.1) * 43758.5453; return v - floor(v) - 0.5; };   // the same random line every time

  const BEND = 0.47, NECK = 0.29, TURN = 0.105;      // the head's angle to the tube; the elbow's distance from the stylus and its tangent, in arm lengths
  const TAIL = 100;                                  // the counterweight's far end
  const REST = 292;                                  // the arm rest's distance from the pivot
  const SUN = [-0.4, -0.5, 0.768];                   // towards the light; a thing h above the record throws its shadow FALL * h away
  const FALL = [-SUN[0] / SUN[2], -SUN[1] / SUN[2]];

  const SATIN = 1, TURNED = 2, BLACK = 3, RED = 4, VOID = 5, PAINT = 6, BRIGHT = 7, EDGE = 8, LATHED = 9;   // finishes

  // ---- the surface under one sample: the highest solid wins ----
  let hz = 0, hx = 0, hy = 0, hw = 1, hm = 0;         // its height, its normal and its finish
  function put(z, x, y, w, m) { if (z > hz) { hz = z; hx = x; hy = y; hw = w; hm = m; } }

  // A solid turned about the line of the arm at height z: q across, r the radius here, slope its change along s.
  function turned(q, z, r, slope, m) {
    if (abs(q) >= r) return;
    const h = sqrt(r * r - q * q), k = 1 / sqrt(1 + slope * slope);
    put(z + h, -slope * k, q / r * k, h / r * k, m);
  }
  // Tip the surface just found a little: a crown, a knurl, the lines of a brush.
  function lean(x, y) { hx += x; hy += y; const l = 1 / hypot(hx, hy, hw); hx *= l; hy *= l; hw *= l; }
  // A bar from a to b with its ends chamfered by c.
  function bar(s, q, a, b, z, r, c, m) {
    if (s < a || s > b) return;
    const d = min(s - a, b - s), cut = d < c;
    turned(q, z, cut ? r - c + d : r, cut ? (s - a < b - s ? 1 : -1) : 0, m);
  }
  // A flat plate: d the distance in from its edge, (ex, ey) the way out to that edge, c the chamfer.
  function plate(d, ex, ey, z, c, m, edge = m) {
    if (d <= 0) return;
    if (d < c) put(z - (c - d), ex * 0.707, ey * 0.707, 0.707, edge); else put(z, 0, 0, 1, m);
  }
  function ring(x, y, r1, r2, z, c, m, edge) {        // a flat ring from r1 out to r2
    const r = hypot(x, y); if (r <= r1 || r >= r2) return;
    const out = r2 - r < r - r1, k = (out ? 1 : -1) / (r || 1);
    plate(out ? r2 - r : r - r1, x * k, y * k, z, c, m, edge);
  }
  function disc(x, y, r2, z, c, m, edge) { const r = hypot(x, y), k = 1 / (r || 1); plate(r2 - r, x * k, y * k, z, c, m, edge); }
  let bd = 0, bx = 0, by = 0;                         // a rounded box: how far in, and which way is out
  function box(x, y, w, h, r) {
    const ax = abs(x) - w + r, ay = abs(y) - h + r, sx = x < 0 ? -1 : 1, sy = y < 0 ? -1 : 1;
    if (ax > 0 && ay > 0) { const l = hypot(ax, ay) || 1; bd = r - l; bx = ax / l * sx; by = ay / l * sy; }
    else if (ax > ay) { bd = r - ax; bx = sx; by = 0; } else { bd = r - ay; bx = 0; by = sy; }
    return bd;
  }

  // ---- the arm ----
  const AXIS = 34;                                   // the tube's height over the record
  function armAt(s, q, S, fat) {                     // S: the stylus, along the centre line
    hz = 0; hm = 0;
    const e = s - S, a = abs(q);                     // e: back from the stylus, below zero
    if (a > 48 || (s > 45 && e < -120 && a > 13)) return;
    if (s < 60) {
      // The counterweight on its stub, with the dial that sets the tracking force.
      bar(s, q, -TAIL - 3, -20, AXIS, 6, 1.5, SATIN);
      if (s < -56) {
        const g = s + 66, h = s + 91, cut = abs(g) < 1.3 ? 1.3 - abs(g) : abs(h) < 1.3 ? 1.3 - abs(h) : 0;
        if (s > -TAIL) { const d = min(s + TAIL, -57 - s), c = d < 3; turned(q, AXIS, (c ? 21 + d : 24) - cut, c ? (s < -78 ? 1 : -1) : cut ? (g * h < 0 === g < 0 ? -1 : 1) * 0.9 : 0, SATIN); }
      } else if (s < -44) {
        const t = Math.asin(clamp(q / 20.5, -1, 1)) / 0.19, mark = s > -53 && s < (round(t) % 5 ? -49 : -46.5) && abs(t - round(t)) < 0.14;
        bar(s, q, -56, -44, AXIS, 20.5, 1.6, mark ? PAINT : BLACK);
      }
      // The gimbal: a milled ring turning on the pillar, two pins through it, the barrel between them.
      if (s > -42) {
        ring(s, q, 26.5, 35, 47, 1.8, TURNED, BRIGHT);
        const p = abs(s);
        if (a > 12 && a < 27.5 && p < 3.2) { const h = sqrt(10.24 - s * s); put(38 + h, s / 3.2, 0, h / 3.2, BRIGHT); }
        if (a > 24 && a < 37) { const y = a - 30.7, r = hypot(s, y); if (r < 3.7) disc(s, y, 3.7, 48.6, 1, abs(s) < 0.6 ? VOID : TURNED, BRIGHT); }
        bar(s, q, -21, 24, AXIS, 14.5, 2.4, SATIN);
        disc(s, q, 10.5, 51.5, 1.8, TURNED, BRIGHT);
        if (hypot(s, q) < 3) disc(s, q, 3, 51.6, 0.6, VOID, BRIGHT);
      }
    }
    if (s > 10 && e < -92) {                          // the tube, drawn thinner towards the head
      const r = (8.2 - 2.1 * clamp((s - 10) / (S - 110))) * fat; turned(q, AXIS - 8 * step(S * 0.5, S - 90, s), r, 0, SATIN);
      bar(s, q, 24, 33, AXIS, 10.6 * fat, 1.4, BLACK);
    }
    if (e > -118) {
      const w = q / fat;
      if (e < -90) {                                  // the locking collar, knurled
        bar(e, w, -117, -98, 26, 10, 1.6, SATIN);
        if (hm === SATIN && e > -114.5 && e < -100.5 && a < 10 * fat) lean(0, sin(Math.asin(clamp(w / 10, -1, 1)) * 30) * 0.4);
        bar(e, w, -98, -90, 26, 7.4, 1, BLACK);
      }
      if (e > -93) {
        // The head shell: a milled plate, narrow at the collar and barely crowned, with three slots and the cartridge screws.
        const side = w < 0 ? -1 : 1, v = abs(w), half = 8.5 + 10.5 * step(-93, -52, e), d1 = half - v, d2 = min(e + 93, -13 - e), nose = -13 - e;
        let d = d1, ex = 0, ey = side;
        if (d1 < 7 && nose < 7) { const x = 7 - nose, y = 7 - d1, l = hypot(x, y) || 1; d = 7 - l; ex = x / l; ey = y / l * side; }
        else if (d2 < d1) { d = d2; ex = e + 93 < nose ? -1 : 1; ey = 0; }
        const mid = e < -58, slot = mid ? box(e + 69, w, 7, 1.7, 1.7) : box(e + 42, v - 9.4, 12, 1.8, 1.8), sx = bx, sy = mid ? by : by * side;
        if (slot > 0) put(13, 0, 0, 1, VOID);
        else if (slot > -1 && d > 1.6) put(25.4, -sx * 0.6, -sy * 0.6, 0.8, BRIGHT);
        else { plate(d, ex, ey, 26, 1.6, SATIN, BRIGHT); if (hm === SATIN && d > 1.6) lean((e + 46) * 0.0035, w * 0.011 + grain(round(w * 2.6)) * 0.035); }
        const sc = hypot(e + 23, v - 9.4); if (sc < 3.3) disc(e + 23, v - 9.4, 3.3, 28, 0.9, sc < 1.3 ? VOID : TURNED, BRIGHT);
        // The cartridge under it: red lacquer, a white sight line over the stylus, the cantilever.
        if (e > -26 && e < -2) {
          const y1 = 15.5 - v, x1 = -2 - e, z1 = x1 * 0.684 + (7.5 - v) * 0.729, n = min(x1, y1, z1);
          plate(n, n === y1 ? 0 : n === z1 ? 0.684 : 1, n === x1 ? 0 : (n === z1 ? 0.729 : 1) * side, 18, 1.8, v < 0.7 ? PAINT : RED, RED);
        }
        if (e > -4 && e < 1.2) turned(w, 5, e > -0.6 ? 1.5 : 0.9, 0, BRIGHT);
        // The finger lift: a drawn wire standing out from the outer side of the shell, swept back a little.
        if (w < -14) {
          const f = atan2(-w - 16, e + 66), g = min(f, 0.92), t = 2.5 - g, x = e + 66 - 30 * cos(g), y = w + 16 + 30 * sin(g), r = hypot(x, y);
          if (f > -0.1 && f < 1.3 && r < t) { const h = sqrt(t * t - r * r); put(23 + 6 * g + h, x / t, y / t, h / t, SATIN); }
        }
      }
    }
  }

  // ---- the stand: a black plate, the pillar's flange and well, the rest the arm parks on ----
  function standAt(x, y, dx, dy) {                    // (dx, dy): the way the parked arm lies
    hz = 0; hm = 0;
    const u = x * dx + y * dy, v = y * dx - x * dy, side = v < 0 ? -1 : 1;
    const l = hypot(u, v) || 1, d1 = 57 - l, m = v ? hypot(u - clamp(u, 0, REST), v) : 1, d2 = 17 - m;   // a round foot and a tongue, run into each other
    const h = clamp(0.5 + (d2 - d1) / 60), d = d1 + (d2 - d1) * h + 30 * h * (1 - h);
    const eu = u / l * (1 - h) + (u - clamp(u, 0, REST)) / m * h, ev = v / l * (1 - h) + v / m * h;
    if (d <= 0) return;
    const out = (i, p, q, z, k, m, edge) => plate(i, p * dx - q * dy, p * dy + q * dx, z, k, m, edge);
    out(d, eu, ev, 6, 1.6, BLACK, SATIN);
    if (hm === SATIN) hm = EDGE;
    if (u < 52) { ring(x, y, 39, 50, 14, 1.5, LATHED, BRIGHT); if (x * x + y * y < 1521) put(3, 0, 0, 1, VOID); }
    const w = u - REST;                               // the cradle: a post, a bar across it and two prongs
    if (abs(w) < 16 && abs(v) < 26) {
      disc(w, v, 11, 13, 1.6, TURNED, BRIGHT);
      if (box(w, v, 4.6, 17, 2.4) > 0) out(bd, bx, by, 17, 1.4, BLACK, EDGE);
      if (box(w, v * side - 14, 4.6, 3.2, 2.6) > 0) out(bd, bx, by * side, 40, 1.8, SATIN, BRIGHT);
    }
  }

  // ---- the studio ----
  // The light that comes from the direction (x, y, z): the soft box, the strip, a dim ceiling; soft: how matt the metal is.
  function studio(x, y, z, soft) {
    const key = -0.69 * x - 0.44 * y + 0.575 * z, rim = 0.86 * x + 0.3 * y + 0.41 * z;
    return 0.035 + 1.3 * step(0.79 - soft, 0.84 + soft * 0.5, key) + 0.62 * step(0.9 - soft * 0.7, 0.97 + soft * 0.1, rim) + 0.19 * step(-0.05, 1, z);
  }

  // What a surface facing (x, y, z) shows to someone looking straight down on it.
  function look(x, y, z, soft) { const u = 2 * z, X = u * x, Y = u * y, Z = u * z - 1, q = 1 / (sqrt(X * X + Y * Y + Z * Z) || 1); return studio(X * q, Y * q, Z * q, soft); }

  const film = (v) => 255 * (1 - exp(-1.55 * v)) ** 0.4545;   // light to screen, the brightest parts rolled off

  // Model one sheet: w by h pixels, its origin at (ox, oy), k pixels to the unit, turned by th; at(x, y) finds the surface
  // (and returns the angle its own s axis has turned by, if any).
  function model(w, h, ox, oy, k, th, at) {
    const ss = k < 0.55 ? 4 : k < 1.1 ? 3 : 2, W = w * ss, H = h * ss, n = W * H, f = 1 / (k * ss);
    const Z = new Float32Array(n), N = new Float32Array(n * 3), M = new Uint8Array(n), ct = cos(th), st = sin(th);
    for (let j = 0, i = 0; j < H; j++) for (let l = 0; l < W; l++, i++) {
      const turn = at((l + 0.5) * f - ox, (j + 0.5) * f - oy) || 0;
      if (!hm) continue;
      const c = turn ? cos(th + turn) : ct, s = turn ? sin(th + turn) : st;
      Z[i] = hz; M[i] = hm; N[i * 3] = hx * c - hy * s; N[i * 3 + 1] = hx * s + hy * c; N[i * 3 + 2] = hw;
    }
    // Towards the light, in this sheet's own axes, one sample at a time; and a ring of neighbours for the light lost in corners.
    const lx = SUN[0] * ct + SUN[1] * st, ly = -SUN[0] * st + SUN[1] * ct, flat = hypot(lx, ly), rise = SUN[2] / flat;
    const reach = [1.2, 2.4, 4, 6, 8.5, 11.5, 15, 19, 24, 30], near = [0, 1, 2, 3, 4, 5, 6, 7];
    const RX = reach.map((d) => round(lx / flat * d / f)), RY = reach.map((d) => round(ly / flat * d / f)), RZ = reach.map((d) => d * rise), RW = reach.map((d) => 1 / (0.6 + d * 0.3));
    const ND = near.map((a) => (a % 2 ? 6 : 2.8)), NX = near.map((a) => round(cos(a * TAU / 8) * ND[a] / f)), NY = near.map((a) => round(sin(a * TAU / 8) * ND[a] / f));
    const img = new ImageData(w, h), P = img.data;
    for (let j = 0; j < h; j++) for (let l = 0; l < w; l++) {
      let r = 0, g = 0, b = 0, hit = 0, z0 = -9, shade = 1, ao = 1;
      for (let v = 0; v < ss; v++) for (let t = 0; t < ss; t++) {
        const X = l * ss + t, Y = j * ss + v, i = Y * W + X, m = M[i]; if (!m) continue;
        hit++;
        const z = Z[i], x = X * f - ox, y = Y * f - oy;
        if (abs(z - z0) > 0.8) {                        // the samples of one pixel share this unless the surface jumps
          z0 = z; shade = 0; ao = 0;
          for (let a = 0; a < 10; a++) { const p = X + RX[a], q = Y + RY[a]; if (p < 0 || q < 0 || p >= W || q >= H) break; const over = (Z[q * W + p] - z - RZ[a]) * RW[a]; if (over > shade) shade = over; }
          for (let a = 0; a < 8; a++) { const p = X + NX[a], q = Y + NY[a]; if (p >= 0 && q >= 0 && p < W && q < H) ao += clamp((Z[q * W + p] - z) / ND[a] - 0.1); }
          shade = 1 - 0.8 * min(1, shade); ao = 1 - 0.75 * min(1, ao * 0.19);
        }
        const wx = x * ct - y * st, wy = x * st + y * ct;   // where it stands: the soft box is near, so each place sees it a little differently
        const nx = N[i * 3] - wx * 0.0002, ny = N[i * 3 + 1] - wy * 0.0002, nz = N[i * 3 + 2]; let e = 0;
        if (m === TURNED || m === LATHED) {             // fine rings left by the lathe spread each reflection along the radius
          const q = 1 / (hypot(x, y) || 1), ux = wx * q, uy = wy * q, o = grain(round(1.6 / q)) * 0.06;
          for (let a = -2; a <= 2; a++) e += look(nx + ux * (a * 0.17 + o), ny + uy * (a * 0.17 + o), nz, 0.2);
          e *= 0.24;
        } else e = look(nx, ny, nz, m === BRIGHT || m === EDGE ? 0.05 : m === SATIN ? 0.17 : m === RED ? 0.08 : 0.24);
        const lit = max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) * shade, edge = (1 - nz) ** 3;
        e *= (0.35 + 0.65 * shade) * ao;
        if (m === SATIN || m === TURNED || m === BRIGHT) { const d = 0.1 * lit * ao; r += e * 0.86 + d; g += e * 0.88 + d; b += e * 0.915 + d * 1.05; }
        else if (m === RED) { const p = e * (0.03 + 0.35 * edge), d = (lit * 0.85 + 0.1) * ao; r += 0.6 * d + p; g += 0.026 * d + p * 0.8; b += 0.014 * d + p * 0.75; }
        else if (m === PAINT) { const d = (lit * 0.75 + 0.1) * ao; r += d * 0.85; g += d * 0.83; b += d * 0.78; }
        else { const p = m === VOID ? 0.003 + 0.01 * e : m === EDGE ? 0.012 + e * 0.3 : m === LATHED ? e * 0.13 : e * (0.035 + 0.35 * edge) + 0.002; r += p * 0.96; g += p; b += p * 1.07; }
      }
      if (!hit) continue;
      const o = (j * w + l) * 4;
      P[o] = film(r / hit); P[o + 1] = film(g / hit); P[o + 2] = film(b / hit); P[o + 3] = 255 * hit / (ss * ss);
    }
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(img, 0, 0);
    return c;
  }

  // The arm's shadow: its outline, small, blurred three times over.
  function shadowOf(sheet, k) {
    const q = min(1, 0.5 / k), w = ceil(sheet.width * q), h = ceil(sheet.height * q), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(sheet, 0, 0, w, h);
    const img = g.getImageData(0, 0, w, h), P = img.data, rad = max(1, round(1.6 * k * q)); let A = new Float32Array(w * h), T = new Float32Array(w * h);
    for (let i = 0; i < A.length; i++) A[i] = P[i * 4 + 3];
    const pass = (n, m, a, b) => { for (let j = 0; j < m; j++) { let sum = 0; for (let i = -rad; i < n + rad; i++) { if (i + rad < n) sum += A[j * b + (i + rad) * a]; if (i - rad - 1 >= 0) sum -= A[j * b + (i - rad - 1) * a]; if (i >= 0 && i < n) T[j * b + i * a] = sum / (2 * rad + 1); } } [A, T] = [T, A]; };
    for (let i = 0; i < 3; i++) { pass(w, h, 1, w); pass(h, w, w, 1); }
    for (let i = 0; i < A.length; i++) { P[i * 4] = P[i * 4 + 1] = P[i * 4 + 2] = 0; P[i * 4 + 3] = A[i]; }
    g.putImageData(img, 0, 0);
    return c;
  }

  function make(W, L, rest) {                         // rest: the angle of the parked arm, pivot to stylus
    const k = W / 1000, l = L / k, fat = 1 + 0.45 * clamp((560 - W) / 350);   // a small drawing keeps a tube one can see
    const neck = l * NECK, t = l * TURN, r = t / Math.tan(BEND / 2), tilt = Math.asin(neck * sin(BEND) / l), elbow = l * cos(tilt) - neck * cos(BEND);
    const a = elbow - t, S = a + r * BEND + neck - t, cb = cos(BEND), sb = sin(BEND), Ex = a + r * sb, Ey = r - r * cb;
    const x0 = -TAIL - 8, y0 = -46 * max(1, fat * 0.95), w = l * cos(tilt) + 14 - x0, h = l * sin(tilt) + 30 * fat - y0;
    const arm = model(ceil(w * k), ceil(h * k), -x0, -y0, k, rest - tilt + 0.2, (x, y) => {
      if (x <= a) { armAt(x, y, S, fat); return 0; }
      const f = atan2(x - a, r - y);
      if (f <= BEND) { armAt(a + r * f, r - hypot(x - a, y - r), S, fat); return f; }
      const dx = x - Ex, dy = y - Ey; armAt(a + r * BEND + dx * cb + dy * sb, dy * cb - dx * sb, S, fat); return BEND;
    });
    const dx = cos(rest - tilt), dy = sin(rest - tilt), bx0 = min(0, dx * REST) - 66, by0 = -66, bw = abs(dx * REST) + 132, bh = dy * REST + 92;
    const stand = model(ceil(bw * k), ceil(bh * k), -bx0, -by0, k, 0, (x, y) => standAt(x, y, dx, dy));
    return { k, L, tilt, elbow: elbow * k, arm, shadow: shadowOf(arm, k), x0: x0 * k, y0: y0 * k, stand, bx0: bx0 * k, by0: by0 * k };
  }
  const width = 1680;
  const dx = .445 - .917, dy = .508 - .164;
  const distance = hypot(dx, dy), length = distance * .98, radius = .416 * 1.14;
  const rest = atan2(dy, dx) - Math.acos((length * length + distance * distance - radius * radius) / (2 * length * distance));
  const { arm, shadow, stand, x0, y0, bx0, by0, tilt, elbow } = make(width, width * length, rest);
  const atlas = document.createElement('canvas');
  const cut = stand.width + 8;
  atlas.width = cut + arm.width;
  atlas.height = max(stand.height, arm.height + 8 + shadow.height);
  const g = atlas.getContext('2d');
  g.drawImage(stand, 0, 0);
  g.drawImage(arm, cut, 0);
  g.drawImage(shadow, cut, arm.height + 8);
  const geometry = {
    width, length, lean: tilt, elbow, tail: TAIL, fall: FALL, x0, y0, bx0, by0,
    arm: [cut, 0, arm.width, arm.height], stand: [0, 0, stand.width, stand.height],
    shadow: [cut, arm.height + 8, shadow.width, shadow.height]
  };
  return { geometry, data: atlas.toDataURL('image/webp', .99).split(',')[1] };
}
