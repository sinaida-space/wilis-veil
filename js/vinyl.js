// The record is printed once per size. The light is a separate, stationary layer.
// All coordinates in this file are relative to the centre of the spindle.
export const LABEL = 0.372, CUT = [0.417, 0.967];  // Fractions of the record radius.
export const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const TAU = Math.PI * 2;
export const ring = (g, r, color, w = 1) => {
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  if (w) {
    g.lineWidth = w;
    g.strokeStyle = color;
    g.stroke();
  } else {
    g.fillStyle = color;
    g.fill();
  }
};
function gradient(paint, stops) {
  stops.forEach(([at, value]) => paint.addColorStop(at, value));
  return paint;
}

// A curved masthead, set a character at a time so it follows the paper edge.
function arcType(g, text, radius, arc, lower = false) {
  const sign = lower ? -1 : 1;
  g.save();
  g.rotate((lower ? Math.PI : 0) - sign * arc / 2);
  for (const letter of text) {
    g.save();
    if (lower) g.rotate(Math.PI);
    g.fillText(letter, 0, lower ? radius : -radius);
    g.restore();
    g.rotate(sign * arc / (text.length - 1));
  }
  g.restore();
}

function label(g, r, art) {
  g.save();
  // Draw on a fixed grid so that the type and the portrait have one scale.
  g.scale(r / 300, r / 300);
  const ink = '#f1f7fd';
  ring(g, 303, '#080708', 0);
  ring(g, 300, gradient(g.createLinearGradient(-230, -245, 180, 240), [
    [0, '#425d78'], [.35, '#344f6d'], [.76, '#243e5c'], [1, '#172d45']
  ]), 0);
  ring(g, 291, '#bad1e6', 1.7);
  ring(g, 285, 'rgba(217,232,247,.75)', 1);
  ring(g, 238, ink, 1.6);
  ring(g, 234, 'rgba(216,229,244,.78)', 1);
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '650 22px Inter, sans-serif';
  arcType(g, 'A D O L P H E   A D A M', 260, 2.01);
  g.font = '680 18px Inter, sans-serif';
  arcType(g, 'W I L I ’ S   V E I L', 261, 1.53, true);

  // The flying Grisi in the Album de l’Opéra plate, c.1845, NYPL b12158838.
  if (art?.naturalWidth) {
    g.save();
    g.beginPath();
    g.arc(0, -118, 94, 0, TAU);
    g.clip();
    const w = art.naturalWidth, h = art.naturalHeight;
    g.drawImage(art, w * .182, h * .203, w * .587, w * .587, -94, -212, 188, 188);
    g.restore();
    g.save();
    g.translate(0, -118);
    ring(g, 95, ink, 3);
    ring(g, 102, ink, 1.5);
    g.restore();
  }
  g.fillStyle = ink;
  g.font = '600 23px Inter, sans-serif';
  g.fillText('PARIS', -155, 0);
  g.fillText('1841', 155, 0);
  g.font = 'italic 700 104px Georgia, "Times New Roman", serif';
  g.fillText('Giselle', -5, 92, 370);
  g.font = '650 20px Inter, sans-serif';
  arcType(g, 'O U   L E S   W I L I S', 187, 1.39, true);
  // A pair of engraved leaves on either side of the medallion.
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.translate(168, -85);
    g.rotate(.22);
    g.strokeStyle = ink;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(5, 45);
    g.quadraticCurveTo(10, -8, -24, -61);
    g.stroke();
    for (let i = 0; i < 5; i++) {
      const t = i / 5;
      for (const dir of [-1, 1]) {
        g.save();
        g.translate(6 - 20 * t * t, 28 - 82 * t);
        g.rotate(.68 * dir - .5 * t);
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(-11, -16, 0, -35);
        g.quadraticCurveTo(8, -16, 0, 0);
        g.fill();
        g.restore();
      }
    }
    g.restore();
  }
  for (const sign of [-1, 1]) {
    g.save();
    g.translate(262 * sign, 0);
    ring(g, 7, ink, 0);
    g.restore();
  }
  ring(g, 59, 'rgba(14,26,46,.28)', 3);
  ring(g, 62, 'rgba(192,212,232,.36)', 2);
  ring(g, 21, '#0b1521', 0);
  g.restore();
}

export function printVinyl(g, R, tracks, band, random, art) {
  ring(g, R, '#030305', 0);
  ring(g, R * .994, '#55565a', R * .003);
  ring(g, R * .986, '#191a1c', R * .009);
  ring(g, R * .977, '#050508', R * .009);
  ring(g, R * .972, '#414346', R * .002);
  const step = Math.max(1.42, R / 238);
  tracks.forEach((_, i) => {
    const [outer, inner] = band(i);
    const base = 13 + Math.floor(6 * random());
    const from = outer * R - .65;
    const to = inner * R + .5;
    ring(g, (from + to) / 2, `rgb(${base} ${base+1} ${base+4})`, from - to);
    // Fine, continuous cuts with a quiet land separating each theme.
    for (let r = from; r > to; r -= step) {
      ring(g, r, `rgba(147,154,166,${.05 + random() * .15})`, step * .41);
      ring(g, r - step * .46, 'rgba(0,0,0,.54)', step * .3);
    }
    ring(g, inner * R, '#070709', Math.max(1, R * .003));
    ring(g, outer * R, '#393a3c', .8);
  });
  const start = band(tracks.length - 1)[1];
  g.strokeStyle = '#36363a';
  g.lineWidth = .85;
  g.beginPath();
  for (let t = 0; t < 1; t += .002) {
    const r = R * (start * (1 - t) + (LABEL + .02) * t);
    g.lineTo(Math.cos(t * TAU * 3) * r, Math.sin(t * TAU * 3) * r);
  }
  g.stroke();
  ring(g, R * (LABEL + .014), '#4a4847', 1);
  label(g, R * LABEL, art);
}

// Long, opposed highlights across the cut surface and a sharp glint along
// the metal platter. No per-pixel drawing or blur filters in the frame loop.
export function reflectVinyl(g, R, platter, band, count) {
  const rainbow = g.createConicGradient(.13, 0, 0);
  // Each pair of highlights is a reflection of a long light source.
  const stops = [
    [0,'#000000'],[.043,'#050506'],[.089,'#121518'],[.107,'#2b2c2e'],
    [.112,'#383534'],[.117,'#171618'],[.131,'#191718'],[.158,'#080708'],
    [.181,'#000000'],[.255,'#000000'],[.303,'#0c0d0f'],[.326,'#191b1f'],
    [.354,'#474e59'],[.365,'#707a88'],[.376,'#494c50'],[.382,'#393b41'],
    [.389,'#535964'],[.396,'#343b47'],[.407,'#232830'],[.427,'#0e1114'],
    [.456,'#030304'],[.5,'#000000']
  ];
  for (const side of [0,.5]) {
    for (const [t, c] of stops) rainbow.addColorStop(side + t, c);
  }
  function shine(r, width, opacity) {
    g.globalAlpha = opacity;
    ring(g, r * R, rainbow, width * R);
  }
  shine((1 + LABEL) / 2, 1 - LABEL, .19);
  for (let i = 0; i < count; i++) {
    const [a, b] = band(i);
    shine((a+b)/2, a-b-.003, .62 + .065 * (i % 3));
    for (let r = a - .002; r > b + .002; r -= Math.max(1.8 / R, .0031)) {
      shine(r, .00115, .55);
    }
  }
  shine(.985, .003, .94);
  shine(.998, .003, 1);
  shine(platter - .004, .005, 1);
  g.globalAlpha = 1;
}

// A stationary bearing and the rolled metal lip under the record.
export function metal(g, R, platter) {
  const surface = g.createConicGradient ? gradient(g.createConicGradient(.25, 0, 0), [
    [0, '#282a2d'], [.116, '#717e8b'], [.131, '#eaf3fb'], [.182, '#68717a'],
    [.24, '#393939'], [.29, '#141619'], [.4, '#a3a5a9'], [.431, '#f0f3f5'],
    [.47, '#656a70'], [.53, '#15171a'], [.63, '#78838f'], [.724, '#191c20'],
    [.78, '#626970'], [.83, '#dae1eb'], [.85, '#edf4fb'], [.93, '#464a4e'], [1, '#282a2d']
  ]) : '#65686c';
  ring(g, R * (platter - .005), surface, R * .01);
  ring(g, R * (platter - .011), '#070809', R * .004);
  ring(g, R * (platter - .016), surface, R * .004);
  ring(g, R * 1.003, '#222325', R * .004);
  const s = .021 * R;
  ring(g, s, surface, 0);
  ring(g, s * .8, gradient(g.createLinearGradient(-s, -s, s, s), [
    [0, '#535258'], [.29, '#f6faff'], [.69, '#a09f9e'], [1, '#111113']
  ]), 0);
}
