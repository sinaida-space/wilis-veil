// The Salle Le Peletier, the Paris Opéra where Giselle premiered in 1841 (burned 1873), as the site's contents.
// A plan traced from Debret (1821) and Donnet (pl. 20) lies on a Swiss magazine page. On Enter its lines lift and
// shed points that build the hall upward: the theatre is drawn in light, after the long-exposure dancer of Armin
// Hofmann's 1959 Giselle poster, with gaslit fog. Black and white, a muted gaslight tint per section.

const $ = (id) => document.getElementById(id);
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---------- The building, in metres (Donnet's feet converted at 0.3248 m) ----------
// Auditorium centre at z = -4, facade on rue Le Peletier toward -z, stage and foyer toward +z.
const CZ = -4, R_IN = 11.35, R_OUT = 16, ALPHA = 0.62;     // 22.7 m across at the first tier; the circle opens to the stage
const ST = { x: 15.9, z0: 11.5, z1: 39.4, floor: 1, top: 26.3 };   // stage cage 31.8 wide, 27.9 deep, 36.4 from the cellar
const FX = 29.25;                                           // facade 58.5 m, nine bays on two storeys

// Each vertex: position, normal, tone, group. Tone > 1.5 is emissive (tone - 2). Group sets when it rises (0 first, 1 last);
// group 2 is the backdrop, which can fly out.
function build(lite) {
  const F = [], L = [];
  const tri = (a, b, c, t, g) => { const n = norm(cross(sub(b, a), sub(c, a))); for (const p of [a, b, c]) F.push(p[0], p[1], p[2], n[0], n[1], n[2], t, g); };
  const quad = (a, b, c, d, t, g) => { tri(a, b, c, t, g); tri(a, c, d, t, g); };
  const line = (a, b, ink, g) => { L.push(a[0], a[1], a[2], 0, 0, 0, ink, g, b[0], b[1], b[2], 0, 0, 0, ink, g); };
  function box(x0, x1, y0, y1, z0, z1, t, g, ink = 0.8) {
    const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    quad(c[0], c[1], c[5], c[4], t, g); quad(c[1], c[2], c[6], c[5], t, g); quad(c[2], c[3], c[7], c[6], t, g); quad(c[3], c[0], c[4], c[7], t, g);
    quad(c[4], c[5], c[6], c[7], t, g); if (y0 > 0.01) quad(c[0], c[3], c[2], c[1], t, g);
    if (ink > 0) for (let i = 0; i < 4; i++) { line(c[i], c[(i + 1) % 4], ink, g); line(c[i + 4], c[(i + 1) % 4 + 4], ink, g); line(c[i], c[i + 4], ink * 0.6, g); }
  }
  const at = (r, a, y) => [r * Math.sin(a), y, CZ + r * Math.cos(a)];
  function arc(r0, r1, a0, a1, y0, y1, n, t, g, ink = 0.8, ends = true) {
    for (let i = 0; i < n; i++) {
      const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n);
      quad(at(r0, a, y0), at(r0, b, y0), at(r0, b, y1), at(r0, a, y1), t, g);
      quad(at(r1, a, y0), at(r1, b, y0), at(r1, b, y1), at(r1, a, y1), t, g);
      quad(at(r0, a, y1), at(r0, b, y1), at(r1, b, y1), at(r1, a, y1), t, g);
      if (y0 > 0.01) quad(at(r0, a, y0), at(r0, b, y0), at(r1, b, y0), at(r1, a, y0), t, g);
      if (ink > 0) { line(at(r0, a, y1), at(r0, b, y1), ink, g); line(at(r1, a, y1), at(r1, b, y1), ink * 0.8, g); line(at(r0, a, y0), at(r0, b, y0), ink * 0.5, g); }
    }
    if (ends) for (const a of [a0, a1]) {
      quad(at(r0, a, y0), at(r1, a, y0), at(r1, a, y1), at(r0, a, y1), t, g);
      if (ink > 0) { line(at(r0, a, y0), at(r0, a, y1), ink * 0.6, g); line(at(r0, a, y1), at(r1, a, y1), ink, g); }
    }
  }
  function column(x, z, r, y0, y1, n, t, g) {
    const P = (a, y) => [x + r * Math.cos(a), y, z + r * Math.sin(a)];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
      quad(P(a, y0), P(b, y0), P(b, y1), P(a, y1), t, g); line(P(a, y0), P(b, y0), 0.9, g); line(P(a, y1), P(b, y1), 0.5, g);
    }
  }
  // A wall pierced by a round arch: the faces fill the spandrels between the arch and the line `top`,
  // a soffit lines the opening and an optional pale archivolt rings it on the front face.
  function archWall(xc, half, spring, top, z0, z1, n, t, g, band = 0) {
    const P = (i, r) => { const a = Math.PI * (1 - i / n); return [xc + r * Math.cos(a), spring + r * Math.sin(a)]; };
    for (let i = 0; i < n; i++) {
      const [xa, ya] = P(i, half), [xb, yb] = P(i + 1, half);
      for (const z of [z0, z1]) quad([xa, ya, z], [xb, yb, z], [xb, top, z], [xa, top, z], t, g);
      quad([xa, ya, z0], [xb, yb, z0], [xb, yb, z1], [xa, ya, z1], t * 0.8, g);
      line([xa, ya, z0], [xb, yb, z0], 0.7, g);
      if (band > 0) {
        const [xc2, yc2] = P(i, half + band), [xd, yd] = P(i + 1, half + band), zb = z0 - 0.06;
        quad([xa, ya, zb], [xb, yb, zb], [xd, yd, zb], [xc2, yc2, zb], Math.min(t + 0.16, 0.85), g);
        line([xc2, yc2, zb], [xd, yd, zb], 0.45, g);
      }
    }
  }
  const N = lite ? 28 : 72;

  // Ground and rue Le Peletier in front of the facade.
  quad([-300, -0.02, -300], [300, -0.02, -300], [300, -0.02, 300], [-300, -0.02, 300], 0.3, 0);
  line([-34, 0, -35.5], [34, 0, -35.5], 0.35, 0); line([-34, 0, -46], [34, 0, -46], 0.35, 0);

  // Front block: arcaded vestibule below, public foyer and the archive above.
  const FZ0 = -33, FZ1 = -32.2, bay = (2 * FX) / 9;
  for (let i = 0; i <= 9; i++) {
    const x = -FX + i * bay, w = i === 0 || i === 9 ? 1.4 : 1.05, xa = Math.max(-FX, x - w), xb = Math.min(FX, x + w);
    box(xa, xb, 0, 8.6, FZ0, FZ1, 0.6, 0.05); box(xa, xb, 9.6, 17.2, FZ0, FZ1, 0.6, 0.3);
  }
  for (let i = 0; i < 9; i++) { const h = bay / 2 - 1.05; archWall(-FX + (i + 0.5) * bay, h, 8.6 - h, 8.6, FZ0, FZ1, lite ? 6 : 12, 0.6, 0.05, lite ? 0 : 0.45); }   // the arcade on rue Le Peletier
  box(-FX, FX, 8.6, 9.6, FZ0, FZ1, 0.62, 0.28); box(-FX, FX, 17.2, 20.8, FZ0, FZ1, 0.6, 0.34);
  box(-FX, -FX + 0.8, 0, 20.8, FZ1, -20.8, 0.55, 0.05); box(FX - 0.8, FX, 0, 20.8, FZ1, -20.8, 0.55, 0.05);
  box(-FX, -3, 0, 20.8, -21.6, -20.8, 0.55, 0.05); box(3, FX, 0, 20.8, -21.6, -20.8, 0.55, 0.05); box(-3, 3, 4.6, 20.8, -21.6, -20.8, 0.55, 0.3);
  box(-FX + 0.8, FX - 0.8, 8.4, 8.8, FZ1, -21.6, 0.5, 0.26, 0.4);         // first floor
  // The Archive: a vaulted room on the first floor, a door from the public foyer, shelves on two walls, a reading table.
  box(-12.4, -12, 8.8, 17.2, FZ1, -28.2, 0.55, 0.32); box(-12.4, -12, 8.8, 17.2, -25.6, -21.6, 0.55, 0.32); box(-12.4, -12, 12.6, 17.2, -28.2, -25.6, 0.55, 0.32);
  const VN = lite ? 8 : 16, vz = (i) => -26.9 + 5.3 * Math.cos((Math.PI * i) / VN), vy = (i) => 14.6 + 2.6 * Math.sin((Math.PI * i) / VN);
  for (let i = 0; i < VN; i++) quad([-28.45, vy(i), vz(i)], [-12.4, vy(i), vz(i)], [-12.4, vy(i + 1), vz(i + 1)], [-28.45, vy(i + 1), vz(i + 1)], 0.5, 0.37);   // the barrel vault
  for (let x = -27.2; x < -12.5; x += 2.45) for (let i = 0; i < VN; i++) line([x, vy(i) - 0.02, vz(i)], [x, vy(i + 1) - 0.02, vz(i + 1)], 0.5, 0.37);   // its ribs
  box(-28.45, -28.1, 8.8, 14.4, -31.9, -22, 0.22, 0.36, 0.5); box(-27.9, -13, 8.8, 14.4, -32.2, -31.85, 0.22, 0.36, 0.5);   // shelf backs
  for (let y = 8.85; y < 14.5; y += 0.92) { box(-28.1, -27.55, y, y + 0.05, -31.85, -22, 0.5, 0.36, 0.35); box(-27.9, -13, y, y + 0.05, -31.85, -31.3, 0.5, 0.36, 0.35); }
  if (!lite) for (let y = 8.9; y < 14; y += 0.92) {                      // book spines, a little uneven
    const h = (a, b) => 0.5 + 0.5 * Math.sin(a * 91.7 + b * 13.1);
    for (let z = -31.8; z < -22.3;) { const w = 0.08 + 0.1 * h(z, y), u = 0.55 + 0.25 * h(z * 0.4, y + 3), tn = 0.16 + 0.24 * h(z * 0.7, y + 7);
      quad([-27.6, y + 0.05, z], [-27.6, y + 0.05, z + w], [-27.6, y + 0.05 + u, z + w], [-27.6, y + 0.05 + u, z], tn, 0.36); z += w + 0.012; }
    for (let x = -27.5; x < -13.2;) { const w = 0.08 + 0.1 * h(x, y), u = 0.55 + 0.25 * h(x * 0.4, y + 3), tn = 0.16 + 0.24 * h(x * 0.7, y + 7);
      quad([x, y + 0.05, -31.35], [x + w, y + 0.05, -31.35], [x + w, y + 0.05 + u, -31.35], [x, y + 0.05 + u, -31.35], tn, 0.36); x += w + 0.012; }
  }
  box(-24, -17, 9.62, 9.74, -28, -25.4, 0.5, 0.38, 0.6);                  // the reading table, its legs, a folio and the lamp
  for (const [x, z] of [[-23.8, -27.8], [-17.2, -27.8], [-23.8, -25.6], [-17.2, -25.6]]) box(x - 0.08, x + 0.08, 8.8, 9.62, z - 0.08, z + 0.08, 0.35, 0.38, 0.4);
  quad([-22.6, 9.75, -27.2], [-20.9, 9.75, -27.2], [-20.9, 9.75, -26.1], [-22.6, 9.75, -26.1], 0.6, 0.38);
  box(-20.2, -19.9, 9.74, 10.25, -26.9, -26.6, 2.6, 0.38, 0.3);
  // The book itself is drawn as a flat cover standing on the table (bookTag below), so no box here.

  // Auditorium shell: round at the back, straight sides to the stage wall, a door to the vestibule.
  arc(R_OUT - 0.9, R_OUT, Math.PI / 2, Math.PI - 0.13, 0, 21, N / 2, 0.5, 0.06);
  arc(R_OUT - 0.9, R_OUT, Math.PI + 0.13, 1.5 * Math.PI, 0, 21, N / 2, 0.5, 0.06);
  arc(R_OUT - 0.9, R_OUT, Math.PI - 0.13, Math.PI + 0.13, 4.6, 21, 3, 0.5, 0.3, 0.8, false);
  box(-R_OUT, -R_OUT + 0.9, 0, 21, CZ, ST.z0 - 1, 0.5, 0.06); box(R_OUT - 0.9, R_OUT, 0, 21, CZ, ST.z0 - 1, 0.5, 0.06);

  // Parterre rows, the numbered stalls and the orchestra, as on Debret's seating sheet.
  for (let r = 2.6; r < 10.6; r += 0.9) for (let i = 0; i < 16; i++) line(at(r, Math.PI - 1.15 + (i / 16) * 2.3, 0.02), at(r, Math.PI - 1.15 + ((i + 1) / 16) * 2.3, 0.02), 0.25, 0.1);
  // The stalls: low rows of seat backs in shadow, a centre aisle.
  for (let r = 3.5; r < 10.6; r += 0.9) for (const [a0, a1] of [[Math.PI - 1.12, Math.PI - 0.05], [Math.PI + 0.05, Math.PI + 1.12]]) arc(r, r + 0.12, a0, a1, 0, 0.95, lite ? 4 : 8, 0.16, 0.1, 0.3);
  const pit = [[-7, 5.6], [7, 5.6], [7, 8.4], [-7, 8.4]];
  for (let i = 0; i < 4; i++) line([pit[i][0], 0.02, pit[i][1]], [pit[(i + 1) % 4][0], 0.02, pit[(i + 1) % 4][1]], 0.5, 0.1);

  // Five tiers: three inside the order, the amphitheatre above the entablature, boxes in the lunettes. 41 boxes a tier.
  [[1.7, R_IN], [4.3, R_IN], [6.9, R_IN], [10.2, R_IN + 0.6], [13.3, R_IN + 1.2]].forEach(([y, r0], i) => {
    const g = 0.18 + i * 0.11, a0 = ALPHA + i * 0.02, a1 = Math.PI * 2 - a0;
    arc(r0, 15.1, a0, a1, y - 0.35, y, N, 0.32, g, 0.7);
    arc(r0, r0 + 0.16, a0, a1, y, y + 1, N, 0.68, g, 0.9, false);           // the pale fronts of the boxes
    arc(r0 - 0.12, r0 + 0.2, a0, a1, y + 1, y + 1.12, N, 0.82, g, 0.5, false);   // the rail
    if (!lite) for (let k = 0; k <= 41 * 4; k++) {                           // a balustrade rhythm, four balusters a box
      const a = lerp(a0, a1, k / 164), q = k % 4 === 0;
      line(at(r0 - 0.01, a, y + (q ? 0.02 : 0.14)), at(r0 - 0.01, a, y + (q ? 1 : 0.86)), q ? 0.42 : 0.16, g);
    }
    if (!lite) for (let k = 0; k <= 41; k++) {
      const a = lerp(a0, a1, k / 41);
      quad(at(r0 + 0.16, a, y), at(15.1, a, y), at(15.1, a, y + 2.3), at(r0 + 0.16, a, y + 2.3), 0.1, g);
      line(at(r0 + 0.16, a, y), at(r0 + 0.16, a, y + 2.3), 0.3, g);
    }
    // Box-front drapery: a velvet valance across each opening, and in Full a swag gathered to each side.
    const rd = r0 + 0.3;
    arc(rd, rd + 0.05, a0, a1, y + 1.85, y + 2.3, N, 0.14, g, 0.25, false);
    if (!lite) for (let k = 0; k < 41; k++) {
      const a = lerp(a0, a1, k / 41), b = lerp(a0, a1, (k + 1) / 41), w = (b - a) * 0.3;
      tri(at(rd, a, y + 1.85), at(rd, a + w, y + 1.85), at(rd, a, y + 1.05), 0.12, g);
      tri(at(rd, b - w, y + 1.85), at(rd, b, y + 1.85), at(rd, b, y + 1.05), 0.12, g);
    }
    box(-15, -6.9, y - 0.35, y, 5.6, ST.z0 - 1, 0.48, g, 0.6); box(6.9, 15, y - 0.35, y, 5.6, ST.z0 - 1, 0.48, g, 0.6);
  });
  // Eight columns of the order, the entablature, the dome and the chandelier as drawn lines.
  for (let k = 0; k < 8; k++) { const a = lerp(ALPHA + 0.15, Math.PI * 2 - ALPHA - 0.15, k / 7), p = at(R_IN - 0.35, a, 0); column(p[0], p[2], 0.42, 0, 8.4, lite ? 8 : 14, 0.72, 0.4); }
  arc(R_IN - 0.8, R_IN + 0.2, ALPHA, Math.PI * 2 - ALPHA, 8.4, 9.7, N, 0.62, 0.42, 0.8);
  arc(R_IN - 1, 15.4, ALPHA, Math.PI * 2 - ALPHA, 16.3, 17, N, 0.7, 0.84, 0.7, false);   // the ring at the foot of the dome
  const rings = [[12.5, 17], [11, 18.4], [9, 19.4], [6.5, 20.1], [3.5, 20.5]], M = lite ? 8 : 16;
  rings.forEach(([r, y]) => { for (let i = 0; i < N; i++) line(at(r, (i / N) * Math.PI * 2, y), at(r, ((i + 1) / N) * Math.PI * 2, y), 0.35, 0.85); });
  for (let m = 0; m < M; m++) { const a = (m / M) * Math.PI * 2; for (let j = 0; j < rings.length - 1; j++) line(at(rings[j][0], a, rings[j][1]), at(rings[j + 1][0], a, rings[j + 1][1]), 0.3, 0.85); }
  for (const [r, y] of [[1.7, 12.2], [1.1, 12.7]]) for (let i = 0; i < 24; i++) line(at(r, (i / 24) * Math.PI * 2, y), at(r, ((i + 1) / 24) * Math.PI * 2, y), 0.6, 0.9);
  line(at(0, 0, 12.7), at(0, 0, 20.5), 0.4, 0.9);

  // Stage: forestage, floor, the cage walls (the fly tower rises last), the proscenium frame, the door to the foyer.
  box(-6.9, 6.9, 0, ST.floor, 6.9, ST.z0, 0.42, 0.04, 0.5);
  box(-ST.x, ST.x, 0, ST.floor, ST.z0, ST.z1, 0.42, 0.04, 0.5);
  for (const s of [-1, 1]) { const xa = s < 0 ? -ST.x - 1 : ST.x; box(xa, xa + 1, 0, 14, ST.z0 - 1, ST.z1 + 1, 0.52, 0.06); box(xa, xa + 1, 14, ST.top, ST.z0 - 1, ST.z1 + 1, 0.52, 0.72); }
  box(-ST.x, -2.5, 0, 14, ST.z1, ST.z1 + 1, 0.52, 0.06); box(2.5, ST.x, 0, 14, ST.z1, ST.z1 + 1, 0.52, 0.06); box(-2.5, 2.5, 4.6, 14, ST.z1, ST.z1 + 1, 0.52, 0.06);
  box(-ST.x, ST.x, 14, ST.top, ST.z1, ST.z1 + 1, 0.52, 0.72);
  box(-ST.x, -6.5, 0, 21, ST.z0 - 1, ST.z0, 0.56, 0.08); box(6.5, ST.x, 0, 21, ST.z0 - 1, ST.z0, 0.56, 0.08); box(-6.5, 6.5, 14.6, 21, ST.z0 - 1, ST.z0, 0.56, 0.08);
  archWall(0, 6.5, 8.1, 14.6, ST.z0 - 1, ST.z0, lite ? 10 : 24, 0.56, 0.08, 0.8);                    // the proscenium arch
  for (const s of [-1, 1]) {                                                                          // its pilasters and capitals
    box(Math.min(s * 6.5, s * 7.6), Math.max(s * 6.5, s * 7.6), 0, 8.1, ST.z0 - 1.5, ST.z0 - 1, 0.74, 0.08);
    box(Math.min(s * 6.35, s * 7.75), Math.max(s * 6.35, s * 7.75), 8.1, 8.7, ST.z0 - 1.65, ST.z0 - 1, 0.8, 0.08);
  }
  box(-ST.x, ST.x, 21, ST.top, ST.z0 - 1, ST.z0, 0.52, 0.72);
  for (const z of [ST.z0 - 1, ST.z1 + 1]) { line([-ST.x - 1, ST.top, z], [0, ST.top + 4, z], 0.5, 0.75); line([0, ST.top + 4, z], [ST.x + 1, ST.top, z], 0.5, 0.75); }
  line([0, ST.top + 4, ST.z0 - 1], [0, ST.top + 4, ST.z1 + 1], 0.5, 0.75);
  for (let z = ST.z0 + 2; z < ST.z1; z += 3.5) line([-ST.x, 24.5, z], [ST.x, 24.5, z], 0.22, 0.78);   // the gridiron
  // Thirteen planes of scenery: marks on the floor, a wing each side, a border above.
  for (let k = 0; k < 13; k++) {
    const z = 13 + k * 1.95, g = 0.5 + k * 0.012;
    line([-12.5, ST.floor + 0.02, z], [12.5, ST.floor + 0.02, z], 0.3, 0.04);
    for (const s of [-1, 1]) {
      const x0 = s * 7.6, x1 = s * 11.2;
      quad([x0, 1, z], [x1, 1, z], [x1, 9.4, z], [x0, 9.4, z], 0.62, g);
      line([x0, 1, z], [x1, 1, z], 0.8, g); line([x0, 1, z], [x0, 9.4, z], 0.6, g); line([x0, 9.4, z], [x1, 9.4, z], 0.5, g);
    }
    if (!lite) { quad([-11.2, 9.4, z], [11.2, 9.4, z], [11.2, 11.4, z], [-11.2, 11.4, z], 0.56, g + 0.1); line([-11.2, 9.4, z], [11.2, 9.4, z], 0.4, g + 0.1); }
  }
  // The backdrop: lit from behind, the way out into the world. It flies out for the passage to the foyer.
  const bd = [[-11.6, 1, 38.4], [11.6, 1, 38.4], [11.6, 12.5, 38.4], [-11.6, 12.5, 38.4]];
  quad(bd[0], bd[1], bd[2], bd[3], 2.85, 2);
  for (let i = 0; i < 4; i++) line(bd[i], bd[(i + 1) % 4], 0.5, 2);

  // Foyer de la danse: the grand salon of the old hôtel de Choiseul, behind the stage. Windows on one side, pilasters.
  box(-11, 11, 0, 1, ST.z1 + 1, 50.5, 0.44, 0.05, 0.5);
  box(-11.6, -11, 0, 9.5, ST.z1 + 1, 51.1, 0.6, 0.1); box(-11.6, 11.6, 0, 9.5, 50.5, 51.1, 0.6, 0.1);
  for (let i = 0; i < 5; i++) { const z = ST.z1 + 1 + i * 2.25; box(11, 11.6, 0, 9.5, z, z + 1.1, 0.6, 0.1); box(-11, -10.65, 1, 8.6, z + 0.25, z + 0.85, 0.72, 0.12, 0.5); }
  box(11, 11.6, 0, 2.4, ST.z1 + 1, 50.5, 0.6, 0.1, 0.5); box(11, 11.6, 7.6, 9.5, ST.z1 + 1, 50.5, 0.6, 0.1, 0.5);
  for (let x = -8; x <= 8; x += 4) box(x - 0.3, x + 0.3, 1, 8.6, 50.15, 50.5, 0.72, 0.12, 0.5);
  // After Lami (1841, 1845) and Degas (1872): mirrors between the pilasters, a barre along the walls, tall windows on
  // the court with benches below them, a chandelier. The mirrors and the panes hold a little light (emissive).
  const frame = (a, b, c, d) => { line(a, b, 0.6, 0.12); line(b, c, 0.6, 0.12); line(c, d, 0.6, 0.12); line(d, a, 0.6, 0.12); };
  for (let x = -8; x < 8; x += 4) { const m = [[x + 0.45, 1.5, 50.46], [x + 3.55, 1.5, 50.46], [x + 3.55, 7.9, 50.46], [x + 0.45, 7.9, 50.46]]; quad(...m, 2.3, 0.12); frame(...m); }
  for (let i = 0; i < 4; i++) {
    const z0 = ST.z1 + 1 + i * 2.25 + 1.0, z1 = z0 + 1.35, m = [[-10.98, 1.5, z0], [-10.98, 1.5, z1], [-10.98, 7.9, z1], [-10.98, 7.9, z0]];
    quad(...m, 2.3, 0.12); frame(...m);
    const w0 = ST.z1 + 1 + i * 2.25 + 1.1, w1 = w0 + 1.15, p = [[11.3, 2.4, w0], [11.3, 2.4, w1], [11.3, 7.6, w1], [11.3, 7.6, w0]];   // a window
    quad(...p, 2.36, 0.12); frame(...p); line([11.28, 2.4, (w0 + w1) / 2], [11.28, 7.6, (w0 + w1) / 2], 0.6, 0.12);
    for (const y of [3.7, 5.0, 6.3]) line([11.28, y, w0], [11.28, y, w1], 0.5, 0.12);
  }
  box(-10.6, 10.6, 2.0, 2.08, 49.95, 50.03, 0.78, 0.12, 0.5); box(-10.55, -10.47, 2.0, 2.08, 40.8, 49.95, 0.78, 0.12, 0.5);   // the barre
  for (let x = -10; x <= 10; x += 2.5) box(x - 0.03, x + 0.03, 1.92, 2.08, 50.03, 50.46, 0.5, 0.12, 0);
  for (let z = 41.5; z < 50; z += 2.25) box(-10.98, -10.55, 1.92, 2.08, z - 0.03, z + 0.03, 0.5, 0.12, 0);
  box(10.1, 10.8, 1, 1.46, 41.2, 45.1, 0.42, 0.12, 0.5); box(10.1, 10.8, 1, 1.46, 46, 49.8, 0.42, 0.12, 0.5);   // benches under the windows
  for (const [r, y] of [[1.1, 7.6], [0.6, 8.1]]) for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, b = ((i + 1) / 20) * Math.PI * 2; line([r * Math.sin(a), y, 45.5 + r * Math.cos(a)], [r * Math.sin(b), y, 45.5 + r * Math.cos(b)], 0.6, 0.12); }
  line([0, 8.1, 45.5], [0, 9.5, 45.5], 0.5, 0.12);
  if (!lite) for (let x = -10; x <= 10; x += 1.1) line([x, 1.01, ST.z1 + 1], [x, 1.01, 50.5], 0.16, 0.05);   // floorboards
  return { F: new Float32Array(F), L: new Float32Array(L) };
}

// ---------- Rooms, labels and camera keys ----------
// The front-block room is the site's Archive: no source names a library in the 1821 building (only the foyers, the
// actors' rooms and the administration), so it is kept as a room of this site, not as a claim about the hall.
// Picking areas: on the plan (y 0) and in the hall (a floor at height y). x0, x1, z0, z1[, y]
const ROOMS = {
  act1: { plan: [[-11.5, 11.5, 8.6, 26]], hall: [[-ST.x, ST.x, 8.6, 26, ST.floor]] },
  act2: { plan: [[-11.5, 11.5, 26, ST.z1]], hall: [[-ST.x, ST.x, 26, ST.z1, ST.floor]] },
  foyer: { plan: [[-11, 11, ST.z1 + 1, 50.5]], hall: [[-11, 11, ST.z1 + 1, 50.5, ST.floor]] },
  archive: { plan: [[-FX, -12, -32.2, -21.6]], hall: [[-FX, -12, -32.2, -21.6, 8.8]] },
  auditorium: { plan: [[-15, 15, -20, 5.4]], hall: [[-15, 15, -20, 5.4, 0]] },
  pit: { plan: [[-7.5, 7.5, 5.4, 8.6]], hall: [[-7.5, 7.5, 5.4, 8.6, 0]] },
  backstage: { plan: [[-ST.x, -11.5, 11.5, ST.z1], [11.5, ST.x, 11.5, ST.z1]], hall: [[-ST.x, ST.x, 11.5, ST.z1, 17]] },
  rue: { plan: [[-FX - 4, FX + 4, -46, -32.4]], hall: [[-FX - 4, FX + 4, -46, -32.4, 0]] },
};
// Gaslight tints, one per section (the same values as the --tint-* tokens in css/main.css). Muted, never neon, no red.
const TINT = {
  act1: '#c9a46c', act2: '#8fa5c2', foyer: '#c3a0a4', archive: '#a68e70',
  auditorium: '#bea464', rue: '#93a98b', backstage: '#a39dbb', pit: '#a99a58',
};
const SEC = ['', 'act1', 'act2', 'foyer', 'archive', 'auditorium', 'rue', 'backstage', 'pit'];   // section ids on the points
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// Which section a point of the building belongs to.
function secOf(x, y, z) {
  if (z < -32.3) return 6;
  if (x < -12 && z > -32.3 && z < -21.5 && y > 8) return 4;
  if (z > ST.z1 + 0.5) return 3;
  if (z > ST.z0 - 0.5) return (y > 16.5 || Math.abs(x) > 11.5) ? 7 : (z < 26 ? 1 : 2);
  if (z > 5.2 && y < 2.2 && Math.abs(x) < 7.6) return 8;
  if (Math.hypot(x, z - CZ) < R_OUT + 1 && z < 10.5) return 5;
  return 0;
}
// Where each section's glow sits in the fog: a centre and a radius.
const GLOW = {
  act1: [[0, 5, 18], 9], act2: [[0, 5, 32], 9], foyer: [[0, 5, 45.5], 7], archive: [[-20, 11, -27], 6],
  auditorium: [[0, 8, -4], 12], rue: [[0, 4, -38], 14], backstage: [[0, 20, 25], 11], pit: [[0, 1.5, 7], 5],
};
// Visible labels (DRAFT strings, listed in the handoff). [text, point, phase, room, label point in the hall, wrap]
const TAGS = [
  ['Act I', [0, 0, 18], 'plan', 'act1'], ['Act II', [0, 0, 32.5], 'plan', 'act2'],
  ['Foyer de la danse', [0, 0, 45.6], 'plan', 'foyer', null, 1], ['Archive', [-20.6, 0, -26.8], 'plan', 'archive'],
  ['Auditorium', [0, 0, -9.5], 'plan', 'auditorium'], ['Rue Le Peletier', [0, 0, -40.8], 'plan', 'rue'],
  ['Orchestra', [0, 0, 7], 'plan', 'pit'], ['Backstage', [13.7, 0, 25], 'plan', 'backstage', null, 1],
  ['Act I', [-2.5, 1.3, 16], 'hall', 'act1', [-11.5, 4.2, 10.4]], ['Act II', [3, 3.6, 31], 'hall', 'act2', [11.5, 11.8, 10.4]],
  ['Foyer de la danse', [0, 9.5, 44], 'hall', 'foyer', [0, 15.9, 10.4]], ['Archive', [-20.6, 11, -26.5], 'hall', 'archive', [-20.6, 15.5, -26.5]],
  ['Auditorium', [9, 6, -8], 'hall', 'auditorium', [12, 9, -6]], ['Orchestra pit', [0, 0.4, 7], 'hall', 'pit', [-6, 2.6, 2.5]],
  ['Backstage', [0, 19, 24], 'hall', 'backstage', [8, 18.5, 11]], ['Rue Le Peletier', [0, 1, -38], 'hall', 'rue', [0, 3, -36]],
];
const HUB = { e: [0, 6.4, -12.5], t: [0, 5, 22], f: 56, fog: 0.011 };
const HUB_P = { e: [0, 30, -27], t: [0, 3, 7], f: 82, fog: 0.009 };   // a phone: high over the stalls, the horseshoe of tiers in frame
const PATHS = {
  // The rise: from the plan straight above, an arc round the street corner, onto the axis of the proscenium, over the
  // front block and down into the stalls at eye level.
  rise: [null, { e: [-60, 95, -70], t: [0, 4, 4], f: 30, fog: 0.002 }, { e: [-30, 52, -62], t: [0, 6, 8], f: 36, fog: 0.004 }, { e: [0, 34, -44], t: [0, 7, 12], f: 42, fog: 0.007 },
    { e: [0, 22.5, -15], t: [0, 6, 20], f: 48, fog: 0.01 }, { e: [0, 10.5, -10.5], t: [0, 5.4, 22], f: 54, fog: 0.012 }, HUB],
  act: [HUB, { e: [0, 5.4, 0], t: [0, 6.2, 30], f: 52, fog: 0.014 }, { e: [0, 6.6, 3.2], t: [0, 7.2, 30], f: 50, fog: 0.016 }],
  foyer: [HUB, { e: [0, 5.2, 6], t: [0, 4.2, 30], f: 50, fog: 0.017 }, { e: [0, 3.7, 29], t: [0, 3.4, 45], f: 52, fog: 0.018 }, { e: [0, 3.3, 39.9], t: [0, 3.1, 48], f: 56, fog: 0.02 }, { e: [-6, 3.4, 43.2], t: [6, 2.6, 48.6], f: 60, fog: 0.02, room: 1 }],
  archive: [HUB, { e: [0, 24, -12], t: [-6, 12, -27], f: 52, fog: 0.015 }, { e: [-5, 22, -26.9], t: [-12, 11, -26.9], f: 54, fog: 0.016 }, { e: [-8, 11.4, -26.9], t: [-20, 10.8, -27.5], f: 56, fog: 0.018 },
    { e: [-13.6, 11.8, -26.6], t: [-26, 10.2, -30.5], f: 60, fog: 0.02, room: 1 }],
  // The hall itself turned round: from the stage edge back to the tiers and the chandelier.
  auditorium: [HUB, { e: [0, 8, 0], t: [0, 8.5, -10], f: 58, fog: 0.012 }, { e: [3, 9.5, 8], t: [-2, 10, -12], f: 64, fog: 0.012, room: 1 }],
  // Down to the rail of the orchestra, the conductor's place facing the players.
  pit: [HUB, { e: [0, 5, -3], t: [0, 2, 8], f: 54, fog: 0.012 }, { e: [-2.5, 3.2, 2.2], t: [2, 0.8, 7.6], f: 58, fog: 0.014, room: 1 }],
  // Up through the arch into the fly tower, the grid and the borders hanging over the planes.
  backstage: [HUB, { e: [0, 8, 2], t: [0, 12, 24], f: 54, fog: 0.012 }, { e: [0, 13, 15], t: [0, 21, 30], f: 58, fog: 0.014 }, { e: [-7, 19, 19], t: [6, 23, 33], f: 62, fog: 0.015, room: 1 }],
  // Out through the front block onto the street, looking back at the arcades.
  rue: [HUB, { e: [0, 14, -16], t: [0, 9, -32], f: 54, fog: 0.008 }, { e: [0, 15, -30], t: [0, 7, -42], f: 56, fog: 0.008 }, { e: [6, 5, -52], t: [0, 9, -32], f: 58, fog: 0.008, room: 1 }],
};
const DUR = { rise: 10, act: 1.6, foyer: 5, archive: 5, auditorium: 4.2, pit: 4, backstage: 4.6, rue: 5 };
const RISE = (u) => sm(0.02, 0.8, u);   // the building is up a little before the camera lands
const PAPER = [0.949, 0.941, 0.925], VOID = [0.018, 0.019, 0.022];   // the page, and the hall's dark air at night
// Point budgets: Light or a weak GPU, a phone, a laptop. The points are shuffled, so a lower tier draws a prefix.
const TIERS = [40000, 100000, 220000];

// A stand-in for js/sections.js while it is being written: the same shape.
const STUB = [
  { id: 'auditorium', title: 'Premiere night', color: '', spreads: [{ h: 'Auditorium', body: 'Text in preparation.', sources: [] }] },
  { id: 'rue', title: 'The lost theatre', color: '', spreads: [{ h: 'Rue Le Peletier', body: 'Text in preparation.', sources: [] }] },
  { id: 'backstage', title: 'Stage machinery', color: '', spreads: [{ h: 'Backstage', body: 'Text in preparation.', sources: [] }] },
  { id: 'pit', title: 'Adam’s score', color: '', spreads: [{ h: 'Orchestra pit', body: 'Text in preparation.', sources: [] }] },
];
const SEC_NAME = { auditorium: 'Auditorium', rue: 'Rue Le Peletier', backstage: 'Backstage', pit: 'Orchestra pit' };
const SEC_MATCH = { auditorium: /audit|premi/i, rue: /rue|street|lost|peletier/i, backstage: /back|mach/i, pit: /pit|orch|score|adam/i };
// ---------- Pass 22: the wire that never flew (Backstage) ----------
// A thin line of light hangs a small figure from a rail. A tap sends the stagehand along it into a painted flat;
// then the line fades and the stage stills. Reduced motion: the line simply fades. Strings DRAFT.
const WIRE_UI = { go: 'Send the stagehand up', done: 'The wire flights were dropped.', label: 'A figure hanging from a wire rail above the stage' };
function wireMoment(isReduced) {
  const f = document.createElement('figure'); f.className = 'pel-wire';
  f.innerHTML = `<svg viewBox="0 0 300 120" role="img" aria-label="${WIRE_UI.label}">
    <line class="w-rail" x1="14" y1="14" x2="286" y2="14"/>
    <rect class="w-flat" x="236" y="30" width="34" height="78"/>
    <g class="w-fly"><line class="w-line" x1="60" y1="14" x2="60" y2="62"/><circle class="w-body" cx="60" cy="67" r="5"/><line class="w-body" x1="60" y1="72" x2="60" y2="90"/><line class="w-body" x1="52" y1="78" x2="68" y2="78"/></g>
    <line class="w-floor" x1="0" y1="112" x2="300" y2="112"/></svg>
    <figcaption><button type="button" class="w-go">${WIRE_UI.go}</button><span class="w-cap" aria-live="polite"></span></figcaption>`;
  f.querySelector('.w-go').addEventListener('click', (e) => {
    const b = e.currentTarget; b.disabled = true;
    f.classList.add(isReduced() ? 'still' : 'go');
    setTimeout(() => { f.classList.add('still'); f.querySelector('.w-cap').textContent = WIRE_UI.done; }, isReduced() ? 50 : 2300);
  });
  return f;
}
// ---------- Pass 22: Auditorium floor plans that morph (Le Peletier ring, Bayreuth fan, Amsterdam balconies) ----------
// Plan view, stage at the top. Points ease from one layout to the next; nothing animates while the plan is still.
const PLAN_N = 615;
const PLAN_CAP = {   // captions taken from the auditorium spreads in js/sections.js (DRAFT wording)
  peletier: ['Le Peletier, 1841', 'Alexis Donnet, who surveyed the Paris theatres, counted 41 boxes on each tier. In a ring of boxes, every box faces the stage and every other box across the hall.'],
  bayreuth: ['Bayreuth, 1876', 'A fan of steeply rising seats. The side boxes were removed to avoid a hierarchy among the audience.'],
  amsterdam: ['Amsterdam, 1986', 'A proscenium theatre with two semi-circular balconies, which keep the balcony seats close to the stage.'],
};
function planFor(h) { return /Bayreuth/.test(h || '') ? 'bayreuth' : (/Amsterdam/.test(h || '') ? 'amsterdam' : 'peletier'); }
function planLayout(name) {
  const out = new Float32Array(PLAN_N * 2), h = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < PLAN_N; i++) {
    let x = 0, y = 0;
    if (name === 'peletier') {                       // 5 tiers x 41 boxes, 3 grains each, a horseshoe open to the stage
      const box = (i / 3) | 0, tier = (box / 41) | 0, b = box % 41, th = (-0.8 + 1.6 * (b + 0.15 + 0.7 * h(i)) / 41) * Math.PI;
      const r = 0.46 + tier * 0.075 + 0.03 * h(i + 7);
      x = r * Math.sin(th) * 0.95; y = 0.12 - r * Math.cos(th);
    } else if (name === 'bayreuth') {                // one wedge of rows, focus behind the stage
      const row = i % 14, k = (i / 14 | 0) / (PLAN_N / 14), r = 0.42 + row * 0.062, a = (k - 0.5) * 0.95;   // rows read as arcs
      x = r * Math.sin(a) * 1.25; y = -0.98 + r * Math.cos(a) + 0.006 * h(i);
    } else {                                         // stalls fan plus two curved balconies above them
      const part = i < 300 ? 0 : (i < 458 ? 1 : 2), j = part === 0 ? i : (part === 1 ? i - 300 : i - 458), n = part === 0 ? 300 : 157;
      const row = part === 0 ? j % 8 : j % 4, k = (part === 0 ? (j / 8 | 0) / (300 / 8) : (j / 4 | 0) / (n / 4));
      const r = part === 0 ? 0.3 + row * 0.055 : (part === 1 ? 0.83 : 1.0) + row * 0.025, span = part === 0 ? 1.5 : 2.4;
      const a = (k - 0.5) * span; x = r * Math.sin(a) * 1.05; y = -0.72 + r * Math.cos(a);
    }
    out[i * 2] = x; out[i * 2 + 1] = y;
  }
  return out;
}
function floorPlan(isReduced) {
  const el = document.createElement('figure'); el.className = 'pel-plan';
  el.innerHTML = `<canvas aria-hidden="true"></canvas><div class="pp-tabs" role="group" aria-label="Three halls">${Object.entries(PLAN_CAP).map(([k, [t]]) => `<button type="button" data-plan="${k}" aria-pressed="false">${t}</button>`).join('')}</div><figcaption aria-live="polite"></figcaption>`;
  const cv = el.querySelector('canvas'), c2 = cv.getContext('2d'), L = {};
  for (const k of Object.keys(PLAN_CAP)) L[k] = planLayout(k);
  let cur = L.peletier.slice(), from = cur.slice(), target = 'peletier', t0 = 0, raf = 0, ink = '#0b0b0b', tint = '#bea464';
  function draw(now) {
    const w = cv.clientWidth, hgt = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(hgt * dpr); }
    const D = 1.7, u = isReduced() ? 1 : Math.min(1, (now - t0) / (D * 1000)), to = L[target];
    for (let i = 0; i < PLAN_N; i++) {                  // a stagger by index so the hall re-forms as a wave, never a cut
      const s = Math.min(1, Math.max(0, (u * 1.35 - (i / PLAN_N) * 0.35))), e = s * s * (3 - 2 * s);
      cur[i * 2] = from[i * 2] + (to[i * 2] - from[i * 2]) * e; cur[i * 2 + 1] = from[i * 2 + 1] + (to[i * 2 + 1] - from[i * 2 + 1]) * e;
    }
    c2.setTransform(dpr, 0, 0, dpr, 0, 0); c2.clearRect(0, 0, w, hgt);
    const sc = Math.min(w / 2.5, hgt / 1.75), cx = w / 2, cy = hgt * 0.6;
    c2.fillStyle = tint; c2.fillRect(cx - sc * 0.42, cy - sc * 0.98, sc * 0.84, 2);     // the stage front
    c2.fillStyle = ink; c2.globalAlpha = 0.8;
    for (let i = 0; i < PLAN_N; i++) c2.fillRect(cx + cur[i * 2] * sc - 0.9, cy + cur[i * 2 + 1] * sc - 0.9, 1.8, 1.8);
    c2.globalAlpha = 1;
    if (u < 1) raf = requestAnimationFrame(draw); else raf = 0;
  }
  function to(k) {
    if (!L[k]) return;
    const cs = getComputedStyle(el); ink = cs.color || ink; tint = cs.getPropertyValue('--t-c').trim() || tint;
    el.querySelectorAll('[data-plan]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.plan === k)));
    el.querySelector('figcaption').textContent = PLAN_CAP[k][1];
    from = cur.slice(); target = k; t0 = performance.now();
    if (!raf) raf = requestAnimationFrame(draw);
  }
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-plan]'); if (b) to(b.dataset.plan); });
  // The panel is hidden when the plan is first built: redraw once it has a size (and on every resize).
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (!raf && cv.clientWidth) raf = requestAnimationFrame(draw); }).observe(cv);
  return { el, to };
}
const MOTIFS = [['giselle', 'Giselle’s theme'], ['love', 'The love theme'], ['wilis', 'The Wilis']];
// Orchestra pit, pass 22 (all strings DRAFT). The groups are the page's own small arrangement; x = where they glow in the pit.
const GROUPS = [['winds', 'Flute and clarinet', -4.5], ['strings', 'Violins', -1.5], ['harp', 'Harp', 2], ['basses', 'Cellos and basses', 5]];
const PHRASE = ['First phrase', 'Second phrase', 'Third phrase'];
const MOTIF_NAME = { giselle: 'Giselle’s own theme', love: 'the love theme', wilis: 'the Wilis’ theme' };
const PIT_UI = {
  focus: 'Tap a group while a theme plays to hear it up close. Tap it again to hear the whole ensemble.',
  findH: 'Find the Wilis',
  findQ: 'Three short themes play in turn. Tap the one that belongs to the Wilis.',
  start: 'Play the three themes', again: 'Play them again',
  pick: 'Which one was the Wilis’ theme?',
  silent: 'Sound is off. Turn it on with the sound switch to play the themes.',
  right: 'Yes, that slow, sinking phrase is the Wilis’ theme. Queensland Ballet’s guide to the score hears it in the overture, in the warning from Giselle’s mother Berthe, in the mad scene and at the Wilis’ entrance in Act II.',
  wrong: (n, p) => `That one was ${n}. The Wilis’ theme was the ${p.toLowerCase()}. Queensland Ballet’s guide to the score hears it in the overture, in the warning from Giselle’s mother Berthe, in the mad scene and at the Wilis’ entrance in Act II.`,
};

// Clamped Catmull-Rom: tangents never longer than the shorter neighbouring leg, so the flight does not overshoot.
function hermite(p0, p1, p2, p3, s) {
  const d = (a, b) => Math.hypot(...a.map((v, i) => b[i] - v));
  const tan = (a, b, c) => { const m = b.map((_, i) => (c[i] - a[i]) / 2), lim = Math.min(d(a, b), d(b, c)), l = Math.hypot(...m); return l > lim && l > 0 ? m.map((v) => (v * lim) / l) : m; };
  const m1 = tan(p0, p1, p2), m2 = tan(p1, p2, p3), s2 = s * s, s3 = s2 * s;
  return p1.map((v, i) => (2 * s3 - 3 * s2 + 1) * v + (s3 - 2 * s2 + s) * m1[i] + (-2 * s3 + 3 * s2) * p2[i] + (s3 - s2) * m2[i]);
}
function sample(keys, u) {
  const n = keys.length - 1, x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), s = x - i, K = (j) => keys[Math.max(0, Math.min(n, j))];
  const v = (g) => hermite(g(K(i - 1)), g(K(i)), g(K(i + 1)), g(K(i + 2)), s), q = s * s * (3 - 2 * s), a = K(i), b = K(i + 1);
  return { e: v((k) => k.e), t: v((k) => k.t), f: lerp(a.f, b.f, q), fog: lerp(a.fog, b.fog, q), sx: lerp(a.sx || 0, b.sx || 0, q), sy: lerp(a.sy || 0, b.sy || 0, q), up: a.up && b.up ? a.up : null, upFrom: a.up || null, upK: q };
}


// ---------- Shaders ----------
// The hall as light: every edge, box front, column, the arch and the chandelier sampled into points, added up in a
// float buffer that keeps a fading trace of the last frames (a long exposure when the camera moves). Fog at reduced
// size, lit by the gas. A composite puts both on the night, or on the page while the plan still lies flat.
const PV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec4 aS;   // seed, rise group, section, kind (0 surface, 1 edge, 2 light)
uniform mat4 uVP; uniform vec3 uEye; uniform vec3 uTint[9];
uniform float uTime, uRise, uFly, uStream, uMotion, uSize, uFog, uHot, uRoom;
uniform vec2 uFocus;   // Orchestra pit audio focus: x of the voice group in the pit, strength 0..1
out vec3 vC;
float h1(float n) { return fract(sin(n * 91.345) * 47453.21); }
void main() {
  float seed = aS.x, g = aS.y, sec = aS.z, kind = aS.w;
  float gg = g > 1.5 ? 0.55 : g; if (gg > 0.7 && gg < 0.8) gg = 1.0;   // the fly tower and its roof lift last
  // The rise: each point waits flat on the plan where its line is drawn, then lifts on a small arc to its place.
  float st = 0.03 + gg * 0.55 + seed * 0.13 + clamp(aP.y / 36.0, 0.0, 1.0) * 0.08;
  float k = smoothstep(st, st + 0.2, uRise), shed = sin(3.14159 * k);
  float a = seed * 6.2832 + uTime * 0.7;
  vec3 p = aP;
  p.y = aP.y * k + shed * (0.8 + 3.5 * h1(seed + 1.7));
  p.xz += shed * vec2(cos(a), sin(a)) * (0.5 + 2.5 * h1(seed + 3.1));
  if (g > 1.5) p.y += uFly * 13.0;                                    // the backdrop flies out for the foyer
  // Breathing: every grain drifts a little on its own slow orbit.
  p += vec3(sin(uTime * 0.53 + seed * 41.0), sin(uTime * 0.41 + seed * 73.0), cos(uTime * 0.47 + seed * 29.0)) * 0.05 * uMotion;
  // Between rooms the dust streams: a swirl that grows mid-flight and lets the hall re-form on arrival.
  if (uStream > 0.001) {
    vec3 q = p * 0.11;
    vec3 f = vec3(sin(q.y * 3.1 + q.z * 1.7 + uTime), sin(q.z * 2.3 + q.x * 2.9 - uTime * 0.8), cos(q.x * 2.7 + q.y * 1.9 + uTime * 0.6));
    p += f * uStream * (0.6 + 3.0 * h1(seed + 5.3));
  }
  gl_Position = uVP * vec4(p, 1.0);
  // Light: edges bright, surfaces a fine dust, the lamps brightest; more near the stage gas and the chandelier.
  float L = kind > 1.5 ? 2.4 : (kind > 0.5 ? 1.1 : 0.24);
  vec3 S = p - vec3(0.0, 9.0, 26.0), C = p - vec3(0.0, 12.45, -4.0);
  L *= 0.5 + 1.8 / (1.0 + dot(S, S) / 90.0) + 1.3 / (1.0 + dot(C, C) / 22.0);
  L *= 1.0 + 3.0 * shed * shed;                                       // a spark while it flies
  L *= 1.0 + 0.18 * sin(uTime * 1.3 + seed * 90.0) * uMotion;
  L *= exp(-length(p - uEye) * uFog * 0.8) * smoothstep(0.0, 0.08, uRise);
  // Audio focus: pit grains near the group in front brighten and pulse gently; the rest of the pit dims a little.
  float inPit = step(abs(sec - 8.0), 0.5), near = exp(-(p.x - uFocus.x) * (p.x - uFocus.x) / 6.0);
  L *= 1.0 + uFocus.y * inPit * (3.6 * near * (0.85 + 0.15 * sin(uTime * 2.2 + seed * 6.0)) - 0.35);
  float tint = min(1.0, step(abs(sec - uHot), 0.5) + 0.75 * step(abs(sec - uRoom), 0.5)) * step(0.5, sec);
  vec3 col = mix(vec3(0.86, 0.87, 0.9), uTint[int(sec + 0.5)] * 1.3, tint * 0.9) * (1.0 + 0.5 * tint);
  float ps = uSize * (kind > 0.5 ? 1.25 : 0.9) / max(gl_Position.w, 0.5);
  gl_PointSize = clamp(ps, 1.0, 7.0);
  vC = col * L * min(1.0, ps);                                       // below a pixel a point dims instead of shrinking
}`;
const PF = `#version 300 es
precision mediump float;
in vec3 vC; out vec4 o;
void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; o = vec4(vC * exp(-r * 2.5), 1.0); }`;
const ZF = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(0.0); }`;
// Ink lines of the plan: they lift with the rise and fade as the points take over.
const LV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=2) in float aT; layout(location=3) in float aG;
uniform mat4 uVP; uniform float uRise; out float vA;
void main() {
  float g = aG > 1.5 ? 0.55 : aG; if (g > 0.7 && g < 0.8) g = 1.0;
  float k = smoothstep(g * 0.75 - 0.12, g * 0.75 + 0.08, uRise);
  vec3 p = aP; p.y *= k; vA = aT; gl_Position = uVP * vec4(p, 1.0);
}`;
const LF = `#version 300 es
precision highp float;
in float vA; uniform float uRise; uniform vec3 uInk; out vec4 o;
void main() { o = vec4(uInk, vA * mix(0.95, 0.55, uRise) * (1.0 - smoothstep(0.22, 0.6, uRise))); }`;
// Fog: a short march through the building's volume, value noise for the density, gaslight from the stage battens
// (a shaft down onto the boards), the footlights, the chandelier and the lamps of the two rooms behind the panels.
const FG = `#version 300 es
precision highp float;
uniform vec2 uRes, uK, uS; uniform vec3 uEye, uFw, uR, uU, uGlowP, uGlowC, uRoomP, uRoomC;
uniform float uTime, uSteps, uRise, uGlowR, uRoomR;
out vec4 o;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float inBox(vec3 p, vec3 a, vec3 b, float s) { vec3 d = min(p - a, b - p); return smoothstep(0.0, s, min(min(d.x, d.y), d.z)); }
float dens(vec3 p) {
  float m = max(max(inBox(p, vec3(-16.0, 0.0, -21.0), vec3(16.0, 25.0, 40.0), 3.0), inBox(p, vec3(-11.5, 1.0, 40.0), vec3(11.5, 10.0, 51.0), 1.5)),
                max(inBox(p, vec3(-28.6, 8.8, -32.0), vec3(-12.0, 16.0, -21.6), 1.0), inBox(p, vec3(-34.0, 0.0, -48.0), vec3(34.0, 9.0, -33.0), 4.0) * 0.5));
  if (m <= 0.0) return 0.0;
  vec3 q = p * 0.16 + vec3(uTime * 0.02, -uTime * 0.03, uTime * 0.015);
  float n = vnoise(q) * 0.65 + vnoise(q * 2.3) * 0.35;
  return m * (0.06 + 1.25 * n * n * n) * (0.4 + 0.6 * exp(-p.y / 8.0));   // a low floor: the fog gathers in banks, the air between stays clear
}
float bulb(vec3 p, vec3 c, float r) { vec3 d = p - c; return 1.0 / (1.0 + dot(d, d) / (r * r)); }
vec3 light(vec3 p) {
  vec3 d = p - vec3(0.0, 17.0, 25.0); float l = length(d);
  // Pass 22: the stage shaft is narrower and weaker (4.0 -> 2.2, glow 0.8 -> 0.35) and a little less amber, so the warm cloud over the stage at 1440 thins out.
  float stage = smoothstep(0.86, 0.98, dot(d / l, normalize(vec3(0.0, -1.0, -0.22)))) * 2.2 / (1.0 + l * l / 140.0) + 0.35 * bulb(p, vec3(0.0, 4.0, 24.0), 4.0);
  vec3 c = p - vec3(0.0, 12.45, -4.0); float lc = length(c);
  float chand = 3.2 * bulb(p, vec3(0.0, 12.45, -4.0), 2.4) + smoothstep(0.72, 0.96, -c.y / lc) * 2.2 / (1.0 + lc * lc / 70.0);
  float foot = 1.7 * exp(-pow(p.z - 10.9, 2.0) / 1.2) * exp(-max(p.y - 1.1, 0.0) / 3.2) * step(abs(p.x), 9.5) * step(0.7, p.y);
  float rooms = 1.4 * bulb(p, vec3(0.0, 7.4, 45.5), 2.8) + 1.2 * bulb(p, vec3(-20.05, 10.4, -26.75), 2.0) + 0.5 * bulb(p, vec3(0.0, 6.0, -40.0), 9.0);
  vec3 col = vec3(1.0, 0.95, 0.86) * stage + vec3(1.0, 0.92, 0.78) * (chand + foot + rooms);
  col += uGlowC * 2.4 * bulb(p, uGlowP, uGlowR) + uRoomC * 1.6 * bulb(p, uRoomP, uRoomR);
  return col;
}
void main() {
  vec2 ndc = gl_FragCoord.xy / uRes * 2.0 - 1.0;
  vec3 rd = normalize(uFw + uR * ((ndc.x - uS.x) * uK.x) + uU * ((ndc.y - uS.y) * uK.y));
  // Only the building's box is marched.
  vec3 inv = 1.0 / rd, t0 = (vec3(-35.0, 0.0, -50.0) - uEye) * inv, t1 = (vec3(35.0, 26.0, 52.0) - uEye) * inv;
  vec3 tn = min(t0, t1), tf = max(t0, t1);
  float a = max(max(max(tn.x, tn.y), tn.z), 0.3), b = min(min(min(tf.x, tf.y), tf.z), 110.0);
  vec3 acc = vec3(0.0);
  if (b > a) {
    float dt = (b - a) / uSteps, T = 1.0;
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));   // interleaved jitter
    for (int i = 0; i < 32; i++) {
      if (float(i) >= uSteps) break;
      vec3 p = uEye + rd * (a + (float(i) + j) * dt);
      float de = dens(p);
      if (de > 0.001) { acc += T * de * light(p) * dt * 0.028; T *= exp(-de * dt * 0.02); }
    }
  }
  o = vec4(acc * uRise, 1.0);
}`;
// The print: the night with fog and points, rolled off below white; on the page the points read as graphite.
const CF = `#version 300 es
precision highp float;
uniform sampler2D uPts, uFogT; uniform vec2 uRes; uniform float uDark, uGrain, uVig; uniform vec3 uPaper, uVoid;
out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 pts = texture(uPts, uv).rgb, fog = texture(uFogT, uv).rgb;
  vec3 lit = 1.0 - exp(-(uVoid + fog * 0.85 + pts * 1.3) * 1.3);
  lit = mix(lit, lit * lit * (3.0 - 2.0 * lit), 0.45);               // a little more contrast: the points read as architecture
  vec3 c = mix(uPaper - min(pts, vec3(1.0)) * 0.85, lit, uDark);
  c *= 1.0 - uVig * uDark * smoothstep(0.4, 1.1, length((uv - 0.5) * vec2(1.0, 0.8)) * 1.6);
  float g = hash(floor(gl_FragCoord.xy)) - 0.5;                      // static grain, fixed to the pixel
  o = vec4(clamp(c * (1.0 + 2.0 * g * uGrain) + g * 0.012 * uDark, 0.0, 1.0), 1.0);
}`;
const GV = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`;
// Curtain to dust: a curtain of points in the proscenium falls, then breaks up from the centre and flies at the
// viewer, amber for Act I; for Act II it scatters into blue mist and a few fireflies.
const DV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec2 aS;     // seed, kind (0 dust, 1 mist, 2 firefly)
uniform mat4 uVP; uniform vec3 uEye, uTint; uniform float uT, uAct, uDpr;
out vec3 vC; out float vA;
float h1(float n) { return fract(sin(n * 91.345) * 47453.21); }
void main() {
  float seed = aS.x, kind = uAct > 0.5 ? aS.y : 0.0, h = h1(seed), h2 = h1(seed + 2.3), h3 = h1(seed + 4.9);
  vec3 p = aP;
  float fall = smoothstep(0.0, 0.85, uT - h * 0.15);                 // the curtain comes down
  p.y += (1.0 - fall) * (1.0 - fall) * 15.0;
  float fold = 0.55 + 0.45 * sin(aP.x * 2.4);                         // light on the folds
  float del = length(vec2(aP.x / 6.5, (aP.y - 7.0) / 7.0)) * 0.5 + h2 * 0.3;
  float s = clamp((uT - 1.0 - del) / 1.9, 0.0, 1.0), e = s * s;
  vec3 toEye = uEye - aP;
  vec3 jit = vec3(h - 0.5, h2 - 0.5, h3 - 0.5);
  float size = 2.2, alpha = (1.0 - smoothstep(0.6, 1.0, s)) * 0.55;
  vec3 tc = uAct > 0.5 ? mix(uTint, vec3(0.55, 0.78, 1.0), 0.6) * 1.5 : uTint * 1.4;   // Act II: moonlit blue, not grey
  vec3 col = mix(vec3(0.9, 0.9, 0.92) * fold, tc, smoothstep(0.0, 0.12, s));
  if (kind < 0.5) {                                                   // dust: a rush toward the viewer, a little rising
    p += toEye * e * (0.75 + 0.2 * h) + jit * vec3(9.0, 6.0, 3.0) * s + vec3(0.0, 2.0, 0.0) * e;
  } else if (kind < 1.5) {                                            // mist: drifts apart slowly, large and faint
    p += jit * vec3(14.0, 5.0, 6.0) * s + toEye * 0.3 * s;
    size = mix(2.2, 34.0 + 30.0 * h3, smoothstep(0.1, 0.7, s)); alpha *= mix(0.7, 0.02, smoothstep(0.0, 0.35, s)); col = mix(col, tc * 0.9, smoothstep(0.0, 0.25, s));
  } else {                                                            // fireflies: wander toward the viewer and flicker
    p += toEye * 0.55 * s + vec3(sin(uT * 3.0 + seed * 20.0), cos(uT * 2.3 + seed * 13.0), 0.0) * 1.2 * s + jit * 5.0 * s;
    col = mix(col, vec3(0.86, 0.93, 0.8), smoothstep(0.1, 0.5, s));
    size = 3.0; alpha *= 0.6 + 0.4 * sin(uT * 9.0 + seed * 50.0);
    alpha *= 1.0 + smoothstep(0.1, 0.4, s) * 0.8;
  }
  gl_Position = uVP * vec4(p, 1.0);
  float w = max(gl_Position.w, 0.1);
  gl_PointSize = clamp(size * uDpr * 14.0 / w, 1.0, kind > 0.5 && kind < 1.5 ? 80.0 : 18.0);
  vA = alpha * fall * smoothstep(0.4, 2.5, w) * (1.0 - smoothstep(2.9, 3.4, uT));
  vC = col;
}`;
const DF = `#version 300 es
precision mediump float;
in vec3 vC; in float vA; out vec4 o;
void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float a = vA * exp(-r * 3.0); o = vec4(vC * a, a * 0.3); }`;


// ---------- Sampling the building into points ----------
function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Each point: x, y, z, seed, group, section, kind. Lines carry most of them (the drawing), surfaces a fine dust,
// the lamps (mirrors, panes, the chandelier, the footlights) the brightest grains. Shuffled, so a prefix is a fair subset.
function samplePoints({ F, L }, N) {
  const R = rng(1841), out = new Float32Array(N * 7);
  let n = 0;
  const put = (x, y, z, g, kind) => { if (n >= N) return; const o = n * 7; out.set([x, y, z, R(), g, secOf(x, y, z), kind], o); n++; };
  const spread = (weights, count, emit) => {          // stratified: the i-th pick at (i + r) / count along the cumulative weight
    let tot = 0; for (const w of weights) tot += w;
    let acc = 0, j = 0;
    for (let i = 0; i < weights.length && j < count; i++) {
      acc += weights[i];
      while (j < count && ((j + R()) / count) * tot <= acc) { emit(i); j++; }
    }
  };
  const nl = L.length / 16, wl = new Float32Array(nl);
  for (let i = 0; i < nl; i++) { const o = i * 16; wl[i] = Math.hypot(L[o + 8] - L[o], L[o + 9] - L[o + 1], L[o + 10] - L[o + 2]) * (0.3 + L[o + 6]); }
  const nt = F.length / 24, wt = new Float32Array(nt);
  for (let i = 0; i < nt; i++) {
    const o = i * 24, a = [F[o], F[o + 1], F[o + 2]], b = [F[o + 8], F[o + 9], F[o + 10]], c = [F[o + 16], F[o + 17], F[o + 18]];
    const area = Math.hypot(...cross(sub(b, a), sub(c, a))) / 2, t = F[o + 6];
    wt[i] = area * (t > 1.5 ? 1.5 : 0.08 * (0.3 + t));
  }
  const nLamp = Math.round(N * 0.03), nLine = Math.round(N * 0.62), nTri = N - nLamp - nLine;
  spread(wl, nLine, (i) => { const o = i * 16, s = R(); put(lerp(L[o], L[o + 8], s), lerp(L[o + 1], L[o + 9], s), lerp(L[o + 2], L[o + 10], s), L[o + 7], 1); });
  spread(wt, nTri, (i) => {
    const o = i * 24; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const P = (k) => F[o + k] + (F[o + 8 + k] - F[o + k]) * u + (F[o + 16 + k] - F[o + k]) * v;
    put(P(0), P(1), P(2), F[o + 7], F[o + 6] > 1.5 ? 2 : 0);
  });
  for (let i = 0; i < nLamp; i++) {                 // the chandelier's crystal rings, then the row of footlights
    if (i % 3) { const ring = 1 + Math.floor(R() * 3), r = ring * 0.75 + 0.05 * R(), a = R() * 6.2832, y = 12.45 - 0.5 * (3 - ring) - 0.08 * R(); put(r * Math.sin(a), y, CZ + r * Math.cos(a), 0.55, 1); }
    else put(-9 + 18 * R(), 1.15 + 0.1 * R(), 10.85 + 0.1 * R(), 0.2, 2);
  }
  for (let i = n - 1; i > 0; i--) {                 // Fisher-Yates over whole points
    const j = Math.floor(R() * (i + 1)), a = i * 7, b = j * 7;
    for (let k = 0; k < 7; k++) { const t = out[a + k]; out[a + k] = out[b + k]; out[b + k] = t; }
  }
  return { data: out, count: n };
}
// The curtain in the proscenium: x, y, z, seed, kind.
function curtainPoints(N) {
  const R = rng(1873), out = new Float32Array(N * 5);
  for (let i = 0; i < N; i++) {
    const x = -6.6 + 13.2 * R(), top = 8.1 + Math.sqrt(Math.max(0, 42.25 - x * x)), y = 1 + (top - 1) * Math.pow(R(), 0.85);
    const k = R(), kind = k < 0.03 ? 2 : (k < 0.45 ? 1 : 0);
    out.set([x, y, 11.0 + 0.2 * Math.sin(x * 2.4), R(), kind], i * 5);
  }
  return out;
}

// The overlay that carries the curtain's dust over the world while the theatre fades away.
function makeDust() {
  let cv = null, gl = null, P, U = {}, va, n = 0, raf = 0, t0 = 0, act = 0, view = null, tint = [1, 1, 1];
  function init() {
    cv = document.createElement('canvas'); cv.className = 'pel-dust'; cv.setAttribute('aria-hidden', 'true'); cv.hidden = true;
    document.body.appendChild(cv);
    gl = cv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, depth: false });
    if (!gl) return;
    P = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, DV], [gl.FRAGMENT_SHADER, DF]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(P, s);
    }
    gl.linkProgram(P);
    ['uVP', 'uEye', 'uTint', 'uT', 'uAct', 'uDpr'].forEach((k) => { U[k] = gl.getUniformLocation(P, k); });
    va = gl.createVertexArray();
  }
  function size(count) {
    if (count === n) return;
    n = count; const d = curtainPoints(n);
    gl.bindVertexArray(va); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    gl.bindVertexArray(null);
  }
  function frame(t) {
    const dpr = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const v = view();
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!v.VP) return;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P); gl.uniformMatrix4fv(U.uVP, false, v.VP); gl.uniform3fv(U.uEye, v.e); gl.uniform3fv(U.uTint, tint);
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uAct, act); gl.uniform1f(U.uDpr, dpr * (h / dpr) / 800);
    gl.bindVertexArray(va); gl.drawArrays(gl.POINTS, 0, n);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; if (cv) { cv.hidden = true; gl && gl.clear(gl.COLOR_BUFFER_BIT); } }
  return {
    // k: 'act1' or 'act2'; getView returns the theatre's current { VP, e }; count: how many grains.
    start(k, getView, count) {
      if (!cv) init(); if (!gl) return false;
      act = k === 'act2' ? 1 : 0; tint = hex(TINT[k]); view = getView; size(count);
      cv.hidden = false; t0 = performance.now(); cancelAnimationFrame(raf);
      const tick = (now) => { const t = (now - t0) / 1000; if (t > 3.4) { stop(); return; } frame(t); raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
      return true;
    },
    hold(t) { if (!gl) return; cancelAnimationFrame(raf); raf = 0; cv.hidden = false; frame(t); },   // dev: a still at time t
    stop,
  };
}

// The cover: paper, a dark spine with the title, a dancer twice (motion-blurred, and sharper for the hover),
// grain over everything, and GISELLE set vertically as large as the cover allows. Black and white only.
const BOOK_SVG = `<svg viewBox="0 0 64 92" aria-hidden="true" focusable="false">
  <defs>
    <filter id="bk-blur" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="2.6 0.9"/></filter>
    <filter id="bk-soft" x="-20%" y="-10%" width="140%" height="120%"><feGaussianBlur stdDeviation="0.9 0.5"/></filter>
    <filter id="bk-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="7" stitchTiles="stitch"/>
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 -0.32"/></filter>
    <symbol id="bk-fig" viewBox="0 0 64 92"><g fill="#111" stroke="#111" stroke-linecap="round">
      <circle cx="22" cy="21" r="3.3" stroke="none"/>
      <path d="M20.5 25 L23.5 25 L25 38 L19 38 Z" stroke="none"/>
      <path d="M21 27 Q13 22 9 13 M24 27 Q31 22 33 12" fill="none" stroke-width="1.6"/>
      <path d="M18.5 37 Q9 44 5 54 Q22 58 39 54 Q35 44 25.5 37 Z" stroke="none" opacity="0.85"/>
      <path d="M20 55 L18.5 80 M24 55 L27 79" fill="none" stroke-width="1.8"/>
    </g></symbol>
  </defs>
  <rect width="64" height="92" fill="#e9e7e2"/>
  <use href="#bk-fig" class="bk-blur" filter="url(#bk-blur)" transform="translate(4 2)"/>
  <use href="#bk-fig" class="bk-sharp" filter="url(#bk-soft)" transform="translate(4 2)"/>
  <text class="bk-title" transform="translate(60.5 88) rotate(-90)" font-size="24" font-weight="900" textLength="84" lengthAdjust="spacingAndGlyphs" fill="#0b0b0b">GISELLE</text>
  <rect width="4.5" height="92" fill="#0b0b0b"/>
  <text transform="translate(3.4 60) rotate(-90)" font-size="3.4" font-weight="700" textLength="28" lengthAdjust="spacingAndGlyphs" fill="#e9e7e2">GISELLE</text>
  <rect width="64" height="92" filter="url(#bk-grain)"/>
  <rect x="0.25" y="0.25" width="63.5" height="91.5" fill="none" stroke="#0b0b0b" stroke-width="0.5"/>
</svg>`;


export function initPeletier({ isLight, isReduced, onRoom, onVisit, onBook }) {
  const root = $('peletier'), cv = $('pel-canvas'), veil = root.querySelector('.pel-veil'), planBox = root.querySelector('.pel-plan');
  const tagBox = root.querySelector('.pel-tags'), list = root.querySelector('.pel-rooms');
  let gl = null, PP, UP = {}, PZ, PL, UL = {}, PFg, UF = {}, PC, UC = {}, vaP, vaL, nL = 0, built = 0, nDraw = 0, D = null;
  let tw = 0, th = 0, fbP = null, txP = null, fbF = null, txF = null, fmt = null, fresh = true;
  let phase = 'plan', rise = 0, fly = 0, stream = 0, cam = null, anim = null, raf = 0, need = true, exiting = false, hot = null, VP = null, basis = null, focusX = 0, focusK = 0, focusT = 0;
  let level = 2, locked = false, time = 0, curtain = false;
  const stats = { frames: 0, t0: 0, fps: 0, dts: [] };
  const calm = () => isLight() || isReduced();
  const portrait = () => innerHeight > innerWidth * 1.05;
  const coarse = matchMedia('(pointer: coarse)');
  const dust = makeDust();
  const tintArr = new Float32Array(27); SEC.forEach((k, i) => { if (k) tintArr.set(hex(TINT[k]), i * 3); });

  // Labels on the plan and in the hall.
  const SVG = 'http://www.w3.org/2000/svg', leads = document.createElementNS(SVG, 'svg');
  leads.setAttribute('class', 'pel-leads'); tagBox.appendChild(leads);
  const tags = TAGS.map(([text, p, ph, room, lp, wrap]) => {
    const el = document.createElement(room ? 'button' : 'span');
    el.className = 'pel-tag' + (room ? ' room' : ' cap') + (lp ? ' lead' : '') + (wrap ? ' wrap' : ''); el.textContent = text;
    if (room) { el.type = 'button'; el.tabIndex = -1; el.dataset.room = room; el.style.setProperty('--t', `var(--tint-${room})`); }
    tagBox.appendChild(el);
    let ln = null, dot = null;
    if (lp) { ln = document.createElementNS(SVG, 'line'); dot = document.createElementNS(SVG, 'circle'); dot.setAttribute('r', '2'); leads.append(ln, dot); }
    return { el, p, ph, room, lp, ln, dot };
  });
  list.querySelectorAll('[data-room]').forEach((b) => b.style.setProperty('--t', `var(--tint-${b.dataset.room})`));
  // The book on the Archive table: a closed cover standing on the table, after Hofmann's 1959 Giselle poster
  // (a blurred, grainy figure beside a huge vertical grotesque). Static; on hover the figure slowly comes into focus.
  const BOOK = [-18.3, 9.75, -26.65], bookTag = document.createElement('button');
  bookTag.type = 'button'; bookTag.tabIndex = -1; bookTag.className = 'pel-tag room pel-booktag'; bookTag.setAttribute('aria-label', 'Open the book');
  bookTag.innerHTML = BOOK_SVG;
  bookTag.addEventListener('click', (e) => { e.stopPropagation(); if (onBook) onBook(root.querySelector('.pel-book')); });
  tagBox.appendChild(bookTag);

  // ---------- The four reading rooms, built from SECTIONS (js/sections.js) ----------
  const secPanels = {};
  for (const k of Object.keys(SEC_NAME)) {
    const s = document.createElement('section');
    s.id = `pel-${k}`; s.className = 'pel-room pel-sec'; s.hidden = true; s.setAttribute('aria-labelledby', `pel-${k}-h`);
    s.style.setProperty('--t', `var(--tint-${k})`);
    s.innerHTML = `<h3 id="pel-${k}-h" tabindex="-1"></h3>` + '<nav class="pel-sec-nav" aria-label="Pages"><button type="button" data-step="-1">Previous</button><span class="pel-pos"></span><button type="button" data-step="1">Next</button></nav>' + `<p class="pel-word"></p><div class="pel-sp" aria-live="polite"></div>`
      + (k === 'pit' ? `<div class="pel-motifs" hidden><p class="pel-motifs-h">Listen</p>${MOTIFS.map(([m, t]) => `<button type="button" data-motif="${m}" aria-pressed="false">${t}</button>`).join('')}`
        + `<p class="pel-motifs-h">Bring a group forward</p><p class="pel-gnote">${PIT_UI.focus}</p><div class="pel-groups" role="group" aria-label="Voice groups">${GROUPS.map(([g, t]) => `<button type="button" data-group="${g}" aria-pressed="false">${t}</button>`).join('')}</div>`
        + `<p class="pel-motifs-h">${PIT_UI.findH}</p><p class="pel-gnote">${PIT_UI.findQ}</p><button type="button" class="pel-find" data-find="1">${PIT_UI.start}</button>`
        + `<div class="pel-fopts" role="group" aria-label="${PIT_UI.findH}">${PHRASE.map((t, i) => `<button type="button" data-pick="${i}" disabled aria-pressed="false">${t}</button>`).join('')}</div><p class="pel-fres" aria-live="polite"></p></div>` : '')
      + '<button type="button" class="pel-back">Back to&nbsp;the&nbsp;hall</button>';
    root.insertBefore(s, veil);
    secPanels[k] = { el: s, data: null, i: 0 };
    s.querySelector('h3').textContent = SEC_NAME[k];
    s.addEventListener('click', (e) => {
      const st = e.target.closest('[data-step]');
      if (st) { const P = secPanels[k], n = P.data ? P.data.spreads.length : 1; P.i = Math.max(0, Math.min(n - 1, P.i + +st.dataset.step)); renderSec(k); P.el.scrollTo({ top: 0, behavior: isReduced() ? 'auto' : 'smooth' }); return; }
      const mo = e.target.closest('[data-motif]');
      if (mo && typeof Sound !== 'undefined' && typeof Sound.playMotif === 'function') {
        s.querySelectorAll('[data-motif]').forEach((b) => b.setAttribute('aria-pressed', String(b === mo)));
        Promise.resolve(Sound.playMotif(mo.dataset.motif)).then((sec) => setTimeout(() => mo.setAttribute('aria-pressed', 'false'), (+sec || 0) * 1000));
        return;
      }
      const gb = e.target.closest('[data-group]');
      if (gb && typeof Sound !== 'undefined' && Sound.focus) {
        const on = gb.getAttribute('aria-pressed') !== 'true';
        s.querySelectorAll('[data-group]').forEach((b) => b.setAttribute('aria-pressed', String(on && b === gb)));
        Sound.focus(on ? gb.dataset.group : null);
        focusX = (GROUPS.find((x) => x[0] === gb.dataset.group) || [0, 0, 0])[2]; focusT = on ? 1 : 0;
        if (on && Sound.playing && !Sound.playing()) {                   // nothing playing: start the Wilis' theme so there is something to hear
          const wb = s.querySelector('[data-motif="wilis"]'); wb.setAttribute('aria-pressed', 'true');
          Promise.resolve(Sound.playMotif('wilis')).then((sec) => setTimeout(() => wb.setAttribute('aria-pressed', 'false'), (+sec || 0) * 1000));
        }
        return;
      }
      if (e.target.closest('[data-find]')) { findStart(s); return; }
      const pk = e.target.closest('[data-pick]');
      if (pk && !pk.disabled) findPick(s, +pk.dataset.pick);
    });
  }
  // The Wilis theme finder: three phrases in a shuffled order, then one tap. No score; the answer goes on the card.
  let findOrder = null, finding = false;
  async function findStart(s) {
    if (finding || typeof Sound === 'undefined' || !Sound.playMotif) return;
    finding = true; findOrder = ['giselle', 'love', 'wilis'].sort(() => Math.random() - 0.5);
    const opts = [...s.querySelectorAll('[data-pick]')], res = s.querySelector('.pel-fres'), start = s.querySelector('[data-find]');
    opts.forEach((b) => { b.disabled = true; b.setAttribute('aria-pressed', 'false'); }); res.textContent = ''; start.disabled = true;
    Sound.focus(null); focusT = 0; s.querySelectorAll('[data-group]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    let silent = false;
    for (let i = 0; i < 3; i++) {
      if (s.hidden) break;
      opts[i].setAttribute('aria-pressed', 'true');
      const sec = await Promise.resolve(Sound.playMotif(findOrder[i]));
      opts[i].setAttribute('aria-pressed', 'false');
      if (!sec) { silent = true; break; }
      await new Promise((r) => setTimeout(r, 400));
    }
    start.disabled = false; finding = false;
    if (silent) { res.textContent = PIT_UI.silent; return; }
    if (s.hidden) return;
    opts.forEach((b) => { b.disabled = false; }); start.textContent = PIT_UI.again; res.textContent = PIT_UI.pick;
  }
  function findPick(s, i) {
    if (!findOrder) return;
    const right = findOrder[i] === 'wilis', at = findOrder.indexOf('wilis'), res = s.querySelector('.pel-fres');
    s.querySelectorAll('[data-pick]').forEach((b, j) => { b.setAttribute('aria-pressed', String(j === i)); b.disabled = true; });
    res.textContent = right ? PIT_UI.right : PIT_UI.wrong(MOTIF_NAME[findOrder[i]], PHRASE[at]);
    dispatchEvent(new CustomEvent('wv:theme', { detail: { pick: findOrder[i], right } }));
  }
  function renderSec(k) {
    const P = secPanels[k], d = P.data; if (!d) return;
    const sp = d.spreads[P.i] || {}, box = P.el.querySelector('.pel-sp'), n = d.spreads.length;
    P.el.querySelector('.pel-word').textContent = d.title || SEC_NAME[k];
    box.textContent = '';
    if (sp.h) { const h = document.createElement('h4'); h.textContent = sp.h; box.appendChild(h); }
    const paras = Array.isArray(sp.body) ? sp.body : String(sp.body || '').split(/\n\s*\n/);
    for (const t of paras) if (t.trim()) { const p = document.createElement('p'); p.textContent = t.trim(); box.appendChild(p); }
    if (sp.wire) box.appendChild(wireMoment(isReduced));
    if (k === 'auditorium') { if (!P.plan) { P.plan = floorPlan(isReduced); P.el.querySelector('.pel-sp').before(P.plan.el); } P.plan.to(planFor(sp.h)); }
    if (sp.sources && sp.sources.length) {
      const ul = document.createElement('ul'); ul.className = 'pel-srcs';
      for (const s of sp.sources) { const li = document.createElement('li'), a = document.createElement('a'); a.href = s.u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = `${s.t} ↗`; li.appendChild(a); ul.appendChild(li); }
      box.appendChild(ul);
    }
    const nav = P.el.querySelector('.pel-sec-nav'); nav.hidden = n < 2;
    nav.querySelector('.pel-pos').textContent = `${P.i + 1} of ${n}`;
    nav.querySelector('[data-step="-1"]').disabled = P.i === 0; nav.querySelector('[data-step="1"]').disabled = P.i === n - 1;
  }
  function fillSections(all) {
    const arr = Array.isArray(all) ? all : [], used = new Set();
    for (const k of Object.keys(SEC_NAME)) {
      const d = arr.find((s) => s && s.id === k) || arr.find((s) => s && !used.has(s) && SEC_MATCH[k].test(`${s.id} ${s.title}`)) || STUB.find((s) => s.id === k);
      used.add(d);
      secPanels[k].data = { ...d, spreads: d.spreads && d.spreads.length ? d.spreads : STUB.find((s) => s.id === k).spreads }; secPanels[k].i = 0; renderSec(k);
    }
  }
  fillSections(STUB);
  import('./sections.js').then((m) => fillSections(m.SECTIONS || m.default)).catch(() => {});

  function initGL() {
    gl = cv.getContext('webgl2', { antialias: true, alpha: false, depth: false });
    if (!gl) { root.classList.add('nogl'); return; }
    const prog = (vs, fs, names) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; names.forEach((n) => { u[n] = gl.getUniformLocation(p, n); });
      return [p, u];
    };
    [PP, UP] = prog(PV, PF, ['uVP', 'uEye', 'uTint', 'uTime', 'uRise', 'uFly', 'uStream', 'uMotion', 'uSize', 'uFog', 'uHot', 'uRoom', 'uFocus']);
    [PZ] = prog(GV, ZF, []);
    [PL, UL] = prog(LV, LF, ['uVP', 'uRise', 'uInk']);
    [PFg, UF] = prog(GV, FG, ['uRes', 'uK', 'uS', 'uEye', 'uFw', 'uR', 'uU', 'uGlowP', 'uGlowC', 'uRoomP', 'uRoomC', 'uTime', 'uSteps', 'uRise', 'uGlowR', 'uRoomR']);
    [PC, UC] = prog(GV, CF, ['uPts', 'uFogT', 'uRes', 'uDark', 'uGrain', 'uVig', 'uPaper', 'uVoid']);
    // Float targets keep the long exposure smooth; without EXT_color_buffer_float (older iOS) 8-bit, and no trails.
    fmt = gl.getExtension('EXT_color_buffer_float') ? { i: gl.RGBA16F, f: gl.RGBA, t: gl.HALF_FLOAT, hdr: true } : { i: gl.RGBA8, f: gl.RGBA, t: gl.UNSIGNED_BYTE, hdr: false };
    vaP = gl.createVertexArray(); vaL = gl.createVertexArray();
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('nogl'); });
  }
  // Safari draws large point clouds and float targets more slowly than Chrome on the same Mac: it starts one tier down.
  const safari = /^((?!chrome|chromium|crios|fxios|android|edg).)*safari/i.test(navigator.userAgent);
  const tierFor = () => (isLight() ? 0 : (safari || coarse.matches || Math.min(innerWidth, innerHeight) < 600 ? 1 : 2));
  function upload() {
    if (!gl) return;
    if (!D) {
      D = build(false);
      gl.bindVertexArray(vaL);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, D.L, gl.STATIC_DRAW);
      [[0, 3, 0], [2, 1, 24], [3, 1, 28]].forEach(([loc, n, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 32, off); });
      nL = D.L.length / 8;
    }
    if (!locked) level = tierFor();
    const want = TIERS[level];
    if (want > built) {
      const { data, count } = samplePoints(D, want);
      gl.bindVertexArray(vaP);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
      built = count;
    }
    gl.bindVertexArray(null);
    nDraw = Math.min(built, want);
  }

  // The plan fills its box in the page grid: a near-orthographic camera straight above, shifted onto the box.
  function planKey() {
    const W = innerWidth, H = innerHeight, r = planBox.getBoundingClientRect(), pt = r.height > r.width * 1.05;   // the plan turns with its box, not with the window
    const nx0 = (r.left / W) * 2 - 1, nx1 = (r.right / W) * 2 - 1, ny0 = 1 - (r.bottom / H) * 2, ny1 = 1 - (r.top / H) * 2;
    const ext = pt ? [64, 99] : [99, 64], f = 20, tf = Math.tan((f * Math.PI) / 360);
    const k = Math.max(1e-3, Math.min(((nx1 - nx0) * (W / H)) / ext[0], (ny1 - ny0) / ext[1]));   // a collapsed box must not blow the camera away
    return { e: [0, 1 / (k * tf), 2.5], t: [0, 0, 2.5], f, fog: 0, up: pt ? [0, 0, 1] : [1, 0, 0], sx: (nx0 + nx1) / 2, sy: (ny0 + ny1) / 2 };
  }
  // The hall view sits beside the rooms list: right of its column on a wide screen, above the sheet on a phone.
  function hubKey() {
    const r = list.parentElement.getBoundingClientRect();
    if (portrait()) return { ...HUB_P, sy: r.height ? Math.min(0.5, (innerHeight - r.top) / innerHeight) : 0 };
    return { ...HUB, sx: r.width ? Math.min(0.5, r.right / innerWidth) : 0 };
  }
  // In a room the view moves aside for the panel: between the list and the panel on a wide screen, above it on a phone.
  function roomShift() {
    if (portrait()) return { sx: 0, sy: 0.4 };
    const W = innerWidth, g = parseFloat(getComputedStyle(root).getPropertyValue('--g')) || 40, L = list.parentElement.getBoundingClientRect().right;
    const col = (W - 2 * g - 11 * 24) / 12, P = W - g - (3 * col + 48);   // the panel takes grid columns 10 to 12 (css .pel-room)
    return { sx: (L + P) / W - 1, sy: 0 };
  }
  const keysFor = (name) => {
    const k = PATHS[name].map((key) => (key === HUB ? hubKey() : key));
    if (name === 'rise') { k[0] = planKey(); if (portrait()) k.splice(4, 2); }
    const last = k[k.length - 1];
    if (last.room) k[k.length - 1] = { ...last, ...roomShift() };
    return k;
  };

  function matrices(c, aspect) {
    const f = 1 / Math.tan((c.f * Math.PI) / 360), n = 0.2, fa = Math.max(700, Math.hypot(...sub(c.e, c.t)) * 1.6);   // the plan camera can stand far off on a small box
    let up = [0, 1, 0];
    if (c.upFrom) up = c.up || norm(c.upFrom.map((v, i) => lerp(v, i === 1 ? 1 : 0, sm(0, 1, c.upK))));
    const fw = norm(sub(c.t, c.e)), r = norm(cross(fw, up)), u = cross(r, fw), e = c.e;
    const V = [r[0], u[0], -fw[0], 0, r[1], u[1], -fw[1], 0, r[2], u[2], -fw[2], 0, -dot(r, e), -dot(u, e), dot(fw, e), 1];
    const P = [f / aspect, 0, 0, 0, 0, f, 0, 0, -(c.sx || 0), -(c.sy || 0), (fa + n) / (n - fa), -1, 0, 0, (2 * fa * n) / (n - fa), 0];
    const M = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + j] * V[i * 4 + k]; M[i * 4 + j] = s; }
    return { M, fw, r, u, f, aspect, e, sx: c.sx || 0, sy: c.sy || 0 };
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, [1, 1.5, 2][level]), w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  // Offscreen: the points' exposure at full size, the fog at a half (a third on the Light tier).
  function targets(w, h) {
    const fd = level === 0 ? 3 : 2, key = w * 7 + h * 13 + fd;
    if (key === tw && w === th) return;
    tw = key; th = w; fresh = true;
    [fbP, fbF].forEach((o) => o && gl.deleteFramebuffer(o)); [txP, txF].forEach((o) => o && gl.deleteTexture(o));
    const tex = (W, H) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fmt.i, W, H, 0, fmt.f, fmt.t, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const fbo = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
    txP = tex(w, h); fbP = fbo(txP);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && fmt.hdr) {   // a float target the driver will not render to
      fmt = { i: gl.RGBA8, f: gl.RGBA, t: gl.UNSIGNED_BYTE, hdr: false }; tw = 0; targets(w, h); return;
    }
    txF = tex(Math.max(1, Math.round(w / fd)), Math.max(1, Math.round(h / fd))); fbF = fbo(txF);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  const glowOf = (k) => (k && GLOW[k] ? [GLOW[k][0], hex(TINT[k]), GLOW[k][1]] : [[0, -99, 0], [0, 0, 0], 1]);
  function draw() {
    if (!gl) return;
    resize(); targets(cv.width, cv.height);
    const w = cv.width, h = cv.height, fd = level === 0 ? 3 : 2, fw = Math.max(1, Math.round(w / fd)), fh = Math.max(1, Math.round(h / fd));
    const m = matrices(cam, w / h); VP = m.M; basis = m;
    const dark = sm(0.04, 0.4, rise), still = isReduced() || isLight() || !fmt.hdr;
    // 1. Points: the last frames fade (a long exposure while the camera moves), the new ones are added on top.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbP); gl.viewport(0, 0, w, h);
    const decay = still || fresh ? 0 : (anim ? (phase === 'rising' ? 0.9 : 0.86) : 0.5);
    gl.bindVertexArray(null);
    if (decay > 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA); gl.blendColor(0, 0, 0, decay); gl.useProgram(PZ); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    fresh = false;
    if (rise > 0.001) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(PP);
      gl.uniformMatrix4fv(UP.uVP, false, VP); gl.uniform3fv(UP.uEye, cam.e); gl.uniform3fv(UP.uTint, tintArr);
      gl.uniform1f(UP.uTime, time); gl.uniform1f(UP.uRise, rise); gl.uniform1f(UP.uFly, fly); gl.uniform1f(UP.uStream, stream);
      gl.uniform1f(UP.uMotion, isReduced() ? 0 : 1); gl.uniform1f(UP.uFog, cam.fog);
      // Size in pixels at one unit away, scaled to the screen; fewer points get a little more size each.
      gl.uniform1f(UP.uSize, (h / 900) * 26 * Math.sqrt(TIERS[2] / Math.max(nDraw, 1)) * 0.55);
      gl.uniform1f(UP.uHot, hot ? SEC.indexOf(hot) : -1); gl.uniform1f(UP.uRoom, phase === 'room' && room ? SEC.indexOf(room) : -1);
      gl.uniform2f(UP.uFocus, focusX, focusK);
      gl.bindVertexArray(vaP); gl.drawArrays(gl.POINTS, 0, nDraw);
      gl.bindVertexArray(null);
    }
    gl.disable(gl.BLEND);
    // 2. Fog, at reduced size.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbF); gl.viewport(0, 0, fw, fh);
    if (rise > 0.01) {
      gl.useProgram(PFg);
      const [gp, gc, gr] = glowOf(hot), [rp, rc, rr] = glowOf(phase === 'room' ? room : null);
      gl.uniform2f(UF.uRes, fw, fh); gl.uniform2f(UF.uK, m.aspect / m.f, 1 / m.f); gl.uniform2f(UF.uS, m.sx, m.sy);
      gl.uniform3fv(UF.uEye, cam.e); gl.uniform3fv(UF.uFw, m.fw); gl.uniform3fv(UF.uR, m.r); gl.uniform3fv(UF.uU, m.u);
      gl.uniform3fv(UF.uGlowP, gp); gl.uniform3fv(UF.uGlowC, gc); gl.uniform1f(UF.uGlowR, gr);
      gl.uniform3fv(UF.uRoomP, rp); gl.uniform3fv(UF.uRoomC, rc); gl.uniform1f(UF.uRoomR, rr);
      gl.uniform1f(UF.uTime, isReduced() ? 0 : time); gl.uniform1f(UF.uSteps, [7, 12, 18][level]); gl.uniform1f(UF.uRise, sm(0.3, 1, rise));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    // 3. The print.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.useProgram(PC);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, txP); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, txF);
    gl.uniform1i(UC.uPts, 0); gl.uniform1i(UC.uFogT, 1); gl.uniform2f(UC.uRes, w, h);
    gl.uniform1f(UC.uDark, dark); gl.uniform1f(UC.uGrain, level === 0 ? 0.02 : 0.03); gl.uniform1f(UC.uVig, portrait() ? 0.3 : 0.5);
    gl.uniform3fv(UC.uPaper, PAPER); gl.uniform3fv(UC.uVoid, VOID);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 4. The plan's ink, while it still shows.
    if (rise < 0.6) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(PL); gl.uniformMatrix4fv(UL.uVP, false, VP); gl.uniform1f(UL.uRise, rise);
      const ink = lerp(0.05, 0.78, dark); gl.uniform3f(UL.uInk, ink, ink, ink * 1.02);
      gl.bindVertexArray(vaL); gl.drawArrays(gl.LINES, 0, nL); gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
    }
  }
  // Labels: on the plan at their rooms, inside the plan box; in the hall on the wall around the arch, a fine leader
  // line to the room. Later labels step aside from earlier ones, so none overlap.
  function placeTags() {
    const W = innerWidth, H = innerHeight, show = anim ? null : phase, M = VP, placed = [];
    const proj = (p) => { const x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [((x / w) * 0.5 + 0.5) * W, (0.5 - (y / w) * 0.5) * H, w]; };
    const col = list.parentElement.getBoundingClientRect(), pt = portrait();
    let x0 = 8, x1 = W - 8, y0 = 8, y1 = H - 8;
    if (show === 'plan') { const r = planBox.getBoundingClientRect(); x0 = r.left; x1 = r.right; y0 = r.top; y1 = r.bottom; }
    else if (pt) y1 = Math.min(y1, col.top - 8); else x0 = Math.max(x0, col.right + 12);
    for (const t of tags) {
      let vis = t.ph === show && M, a = null;
      if (vis) {
        a = proj(t.ph === 'plan' ? [t.p[0], 0, t.p[2]] : t.p);
        const l = t.lp ? proj(t.lp) : a, hw = t.el.offsetWidth / 2, hh = t.el.offsetHeight / 2;
        let sx = Math.min(Math.max(l[0], x0 + hw), x1 - hw), sy = Math.min(Math.max(l[1], y0 + hh), y1 - hh);
        for (let pass = 0; pass < 3; pass++) for (const q of placed) {
          if (Math.abs(sx - q.x) < hw + q.hw + 6 && Math.abs(sy - q.y) < hh + q.hh + 4) sy = sy >= q.y ? q.y + q.hh + hh + 4 : q.y - q.hh - hh - 4;
        }
        vis = a[2] > 0.5 && l[2] > 0.5 && sy - hh >= y0 - 1 && sy + hh <= y1 + 1 && sx > 8 && sx < W - 8;
        if (vis) { t.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`; placed.push({ x: sx, y: sy, hw, hh }); }
        if (vis && t.ln) {
          t.ln.setAttribute('x1', a[0].toFixed(1)); t.ln.setAttribute('y1', a[1].toFixed(1)); t.ln.setAttribute('x2', sx.toFixed(1)); t.ln.setAttribute('y2', sy.toFixed(1));
          t.dot.setAttribute('cx', a[0].toFixed(1)); t.dot.setAttribute('cy', a[1].toFixed(1));
        }
      }
      t.el.classList.toggle('on', !!vis);
      t.el.classList.toggle('hot', !!t.room && t.room === hot);
      if (t.ln) { t.ln.classList.toggle('on', !!vis); t.dot.classList.toggle('on', !!vis); }
    }
    const bk = show === 'room' && room === 'archive' && M ? proj(BOOK) : null, bvis = !!bk && bk[2] > 0.5;
    if (bvis) {
      const ap = $('pel-archive').getBoundingClientRect(), bw = bookTag.offsetWidth / 2;
      const bh = bookTag.offsetHeight, bx = Math.min(Math.max(bk[0], bw + 8), (pt ? W : ap.left) - bw - 8), by = Math.max(bh + 8, Math.min(bk[1], (pt ? ap.top : H) - 8));
      bookTag.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px) translate(-50%, -100%)`;   // the cover stands on the table point
    }
    bookTag.classList.toggle('on', bvis);
  }
  // Adaptive tier: if frames run long for a second and a half, draw fewer points and a cheaper fog.
  function adapt(now) {
    const s = stats;
    if (s.last) { const dt = now - s.last; if (dt < 250) { s.dts.push(dt); if (s.dts.length > 60) s.dts.shift(); } }
    s.last = now;
    if (s.dts.length < 60) return;
    const avg = s.dts.reduce((a, b) => a + b, 0) / s.dts.length; s.fps = 1000 / avg;
    if (!locked && avg > (safari ? 19 : 24) && level > 0 && now - (s.drop || 0) > 2500 && !document.hidden) {
      s.drop = now; level--; nDraw = Math.min(built, TIERS[level]); s.dts.length = 0; need = true;
    }
  }
  let odd = false;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    let moved = false;
    if (Math.abs(focusT - focusK) > 0.004) { focusK += (focusT - focusK) * 0.08; need = true; }   // eases in and out, no jump
    if (anim) {
      const a = anim, k = Math.min(1, (now - a.t0) / (a.dur * 1000)), u = ease(k), uu = a.rev ? 1 - u : u;
      cam = sample(a.keys, uu); a.onU && a.onU(uu); need = true; moved = true;
      if (k >= 1) { anim = null; a.done && a.done(); }
    }
    const live = !!gl && !isReduced() && rise > 0.001;            // the dust breathes: draw every frame (every other on Light)
    odd = !odd;
    if (need || (live && (level > 0 || odd))) { const tagged = need; need = false; time = now / 1000; draw(); if (tagged || moved) placeTags(); }
    adapt(now);
  }
  function play(name, { rev = false, onU, done } = {}) {
    anim = { keys: keysFor(name), dur: DUR[name], t0: performance.now(), rev, onU, done };
    setPhase('fly');
  }
  // Light and reduced motion: a short crossfade through the paper instead of a flight.
  function dissolve(fn) {
    veil.classList.add('on');
    setTimeout(() => { fn(); need = true; fresh = true; requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.remove('on'))); }, 360);
  }
  function setPhase(p) {
    phase = p; root.dataset.phase = p; need = true;
    if (p === 'hall' || p === 'room') root.classList.add('risen');
  }
  function current(k) { list.querySelectorAll('[data-room]').forEach((b) => { if (b.dataset.room === k) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); }); }

  function atHall() { rise = 1; fly = 0; stream = 0; setPhase('hall'); root.classList.add('up'); cam = hubKey(); current(null); if (onVisit) onVisit('hall'); }
  function rise3d(then) {
    if (phase !== 'plan') { then && then(); return; }
    if (calm() || !gl) { dissolve(() => { atHall(); then ? then() : focusList(); }); return; }
    root.classList.add('risen'); setPhase('rising'); fresh = true;
    play('rise', { onU: (u) => { rise = RISE(u); }, done: () => { atHall(); then ? then() : focusList(); } });
    anim.keys[0] = planKey(); setPhase('rising');
  }
  const focusList = () => list.querySelector('button').focus({ preventScroll: true });

  function showPanel(k, on) {
    const panel = $(`pel-${k}`);
    if (!panel) return;
    panel.hidden = !on;
    if (on) {
      panel.querySelectorAll('img[data-src]').forEach((img) => { img.src = img.dataset.src; img.removeAttribute('data-src'); });   // lazy: plates load on the first visit
      const mo = panel.querySelector('.pel-motifs'); if (mo) mo.hidden = !(typeof Sound !== 'undefined' && typeof Sound.playMotif === 'function');
      panel.querySelector('h3').focus({ preventScroll: true });
    }
  }
  let room = null;
  // Stage to world: the curtain comes down in points, breaks into dust that flies at the viewer, and the world
  // fades in behind it. Reduced motion: a 600 ms crossfade.
  function toWorld(k) {
    const out = (ms) => { if (exiting) return; exiting = true; onRoom(k); root.classList.add('out'); setTimeout(() => { close(); curtain = false; }, ms); };
    if (isReduced() || !gl) { out(650); return; }
    curtain = true;
    if (typeof Sound !== 'undefined' && typeof Sound.swell === 'function') Sound.swell();
    dust.start(k, () => ({ VP, e: cam.e }), level === 0 ? 6000 : (level === 1 ? 12000 : 18000));
    settle(k);
    if (!isLight()) play('act', {});
    setTimeout(() => { anim = null; out(1300); }, 1050);
  }
  // One continuous move: the world's own dust (Act I) or mist and fireflies (Act II) starts where the curtain's
  // grains land, crowded round the walker, and settles into the ambient drift while the overlay fades.
  function settle(k) {
    const W = window.__world, fn = W && (k === 'act2' ? W.mistSettle : W.dustSettle);
    if (typeof fn !== 'function') return;
    const t0 = performance.now();
    fn(0);
    const tick = (now) => {
      const t = (now - t0) / 1000, u = Math.min(Math.max((t - 1.6) / 4.2, 0), 1);
      fn(u * u * (3 - 2 * u));
      if (u < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function go(k) {
    if (anim || exiting || curtain) return;
    if (phase === 'plan') { rise3d(() => go(k)); return; }
    if (phase === 'room') { if (room === k) return; back(() => go(k)); return; }
    if (k === 'act1' || k === 'act2') { current(k); toWorld(k); return; }
    room = k; current(k);
    const arrive = () => { stream = 0; setPhase('room'); showPanel(k, true); if (onVisit) onVisit(k); };
    const end = keysFor(k).pop();
    if (calm() || !gl) { dissolve(() => { cam = sample([end, end], 1); fly = k === 'foyer' ? 1 : 0; arrive(); }); return; }
    play(k, { onU: (u) => { stream = Math.sin(Math.PI * u) * 0.9; if (k === 'foyer') fly = sm(0.05, 0.5, u); }, done: arrive });
  }
  function back(then) {
    if (phase !== 'room') return;
    const k = room; room = null; showPanel(k, false); current(null);
    const done = () => { atHall(); if (then) then(); else { const b = list.querySelector(`[data-room="${k}"]`); if (b) b.focus({ preventScroll: true }); } };
    if (calm() || !gl) { dissolve(done); return; }
    play(k, { rev: true, onU: (u) => { stream = Math.sin(Math.PI * u) * 0.9; if (k === 'foyer') fly = sm(0.05, 0.5, u); }, done });
  }

  // Picking: a ray from the eye to each room's floor (on the plan, the page).
  function pick(ev) {
    if (!basis || anim || (phase !== 'plan' && phase !== 'hall')) return null;
    const rect = cv.getBoundingClientRect(), px = ((ev.clientX - rect.left) / rect.width) * 2 - 1, py = 1 - ((ev.clientY - rect.top) / rect.height) * 2;
    const b = basis, dx = ((px - b.sx) * b.aspect) / b.f, dy = (py - b.sy) / b.f;
    const d = [0, 1, 2].map((i) => b.fw[i] + b.r[i] * dx + b.u[i] * dy);
    let best = null, bt = Infinity;
    for (const [k, R] of Object.entries(ROOMS)) for (const [x0, x1, z0, z1, fy] of (phase === 'plan' ? R.plan : R.hall)) {
      const y = phase === 'plan' ? 0 : fy, t = (y - b.e[1]) / d[1];
      if (!(t > 0) || t >= bt) continue;
      const x = b.e[0] + d[0] * t, z = b.e[2] + d[2] * t;
      if (x >= x0 && x <= x1 && z >= z0 && z <= z1) { best = k; bt = t; }
    }
    return best;
  }
  const setHot = (k) => { if (k !== hot) { hot = k; need = true; if (VP) placeTags(); } };
  cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const k = pick(e); cv.style.cursor = k ? 'pointer' : ''; setHot(k); });
  cv.addEventListener('pointerleave', () => setHot(null));
  // Touch has no hover: the first tap on a room lights it in its tint, a second tap on the same room opens it.
  cv.addEventListener('click', (e) => {
    const k = pick(e); if (!k) { setHot(null); return; }
    if (e.pointerType && e.pointerType !== 'mouse' && hot !== k) { setHot(k); return; }
    go(k);
  });
  for (const ev of ['pointerover', 'focusin']) tagBox.addEventListener(ev, (e) => { const b = e.target.closest('[data-room]'); if (b) setHot(b.dataset.room); });
  for (const ev of ['pointerover', 'focusin']) list.addEventListener(ev, (e) => { const b = e.target.closest('[data-room]'); if (b) setHot(b.dataset.room); });
  for (const el of [tagBox, list]) { el.addEventListener('pointerout', () => setHot(null)); el.addEventListener('focusout', () => setHot(null)); }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-room]'); if (b) { setHot(b.dataset.room); go(b.dataset.room); return; }
    if (e.target.closest('.pel-back')) back();
    if (e.target.closest('#pel-enter')) rise3d();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (phase === 'room') { e.preventDefault(); back(); }
    else if (anim && phase === 'rising' && anim.dur === DUR.rise) anim.t0 = -1e9;   // skip the rise
  });
  addEventListener('resize', () => { if (!anim) { if (phase === 'plan') cam = sample([planKey(), planKey()], 0); else if (phase === 'hall') cam = hubKey(); } need = true; fresh = true; });

  function open(where = 'plan') {
    if (!gl && !root.classList.contains('nogl')) initGL();
    upload();
    root.classList.toggle('calm', calm());
    dust.stop(); curtain = false;
    root.hidden = false; root.classList.remove('out'); exiting = false; anim = null; hot = null; stream = 0; fresh = true;
    Object.keys(ROOMS).forEach((k) => showPanel(k, false));
    if (where === 'plan') { root.classList.remove('risen', 'up'); rise = 0; fly = 0; setPhase('plan'); cam = sample([planKey(), planKey()], 0); $('pel-enter').focus({ preventScroll: true }); }
    else { atHall(); if (where === 'hall' || !ROOMS[where]) focusList(); else { room = where; current(where); const end = keysFor(where).pop(); cam = sample([end, end], 1); fly = where === 'foyer' ? 1 : 0; setPhase('room'); showPanel(where, true); if (onVisit) onVisit(where); } }
    need = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    // The plan box is measured by layout: once more on the next frame, when the page grid has settled.
    requestAnimationFrame(() => { if (phase === 'plan' && !anim) { cam = sample([planKey(), planKey()], 0); need = true; } });
  }
  function close() { root.hidden = true; root.classList.remove('out'); exiting = false; anim = null; cancelAnimationFrame(raf); }

  // Dev hooks for screenshots and timing (remove before release).
  window.__pel = {
    hold(name, u) { anim = null; const keys = keysFor(name); cam = sample(keys, u); if (name === 'foyer') fly = sm(0.05, 0.5, u);
      if (name === 'rise') { rise = RISE(u); root.classList.add('risen'); setPhase('rising'); } need = true; },
    dustAt(k, t) { dust.start(k, () => ({ VP, e: cam.e }), level === 0 ? 6000 : 18000); dust.hold(t); },
    tier(i) { locked = i != null; if (locked) { level = i; upload(); nDraw = Math.min(built, TIERS[i]); } stats.dts.length = 0; need = true; },
    get stats() { return { fps: Math.round(stats.fps), level, points: nDraw, hdr: fmt && fmt.hdr }; },
    frame(sec = performance.now() / 1000) { time = sec; draw(); placeTags(); },   // draw now, for a throttled pane
    go, open, setHot, get phase() { return phase; }, get room() { return phase === 'room' ? room : null; },
  };
  return { open, close, get phase() { return phase; }, get room() { return phase === 'room' ? room : null; }, get covering() { return !root.hidden && !exiting; } };
}

/* Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837. */
