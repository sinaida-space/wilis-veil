// The Salle Le Peletier, the Paris Opéra where Giselle premiered in 1841 (burned 1873), as the site's contents.
// A plan traced from Debret (1821) and Donnet (pl. 20) lies on a Swiss magazine page. On Enter its lines rise
// into the building and the camera flies in. The rooms are the navigation. Silver-print light and haze, no colour.
// Own small WebGL2 context: it draws only while open and only when something changed.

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
  box(-12.4, -12, 8.8, 17.2, FZ1, -21.6, 0.55, 0.32);                     // archive wall
  box(-28.45, -27.7, 8.8, 15, -31.4, -22.4, 0.3, 0.36, 0.6);               // shelves
  box(-27.6, -13, 8.8, 15, -32.2, -31.5, 0.3, 0.36, 0.6);
  for (let y = 9.7; y < 15; y += 0.9) { line([-27.68, y, -31.4], [-27.68, y, -22.4], 0.45, 0.36); line([-27.6, y, -31.48], [-13, y, -31.48], 0.45, 0.36); }
  box(-24, -17, 8.8, 9.7, -28, -25.4, 0.46, 0.38, 0.6);                   // reading table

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
    const g = 0.14 + i * 0.075, a0 = ALPHA + i * 0.02, a1 = Math.PI * 2 - a0;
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
  return { F: new Float32Array(F), L: new Float32Array(L) };
}

// ---------- Rooms, labels and camera keys ----------
// The front-block room is the site's Archive: no source names a library in the 1821 building (only the foyers, the
// actors' rooms and the administration), so it is kept as a room of this site, not as a claim about the hall.
const ROOMS = {   // floor rectangles for picking: x0, x1, z0, z1 and the floor height
  act1: [-ST.x, ST.x, 6.9, 26, ST.floor], act2: [-ST.x, ST.x, 26, ST.z1, ST.floor],
  foyer: [-11, 11, ST.z1 + 1, 50.5, ST.floor], archive: [-FX, -12, -32.2, -21.6, 8.8],
};
// Visible labels (DRAFT strings, listed in the handoff). [text, point, phase, room]
const TAGS = [
  ['Act I', [0, 0, 18], 'plan', 'act1'], ['Act II', [0, 0, 32.5], 'plan', 'act2'],
  ['Foyer de\u00a0la\u00a0danse', [0, 0, 45.6], 'plan', 'foyer', null, 1], ['Archive', [-20.6, 0, -26.8], 'plan', 'archive'],
  ['Auditorium', [0, 0, -9.5], 'plan', null], ['Rue Le Peletier', [0, 0, -40.8], 'plan', null],
  // In the hall: [text, anchor in the room, 'hall', room, label point on the wall around the arch]
  ['Act I', [-2.5, 1.3, 16], 'hall', 'act1', [-11.5, 4.2, 10.4]], ['Act II', [3, 3.6, 31], 'hall', 'act2', [11.5, 11.8, 10.4]],
  ['Foyer de la danse', [0, 9.5, 44], 'hall', 'foyer', [0, 15.9, 10.4]], ['Archive', [-20.6, 11, -26.5], 'hall', 'archive', [-20.6, 15.5, -26.5]],
];
const HUB = { e: [0, 6.4, -12.5], t: [0, 5, 22], f: 56, fog: 0.011 };
const HUB_P = { e: [0, 30, -27], t: [0, 3, 7], f: 82, fog: 0.009 };   // a phone: high over the stalls, the horseshoe of tiers in frame
const PATHS = {
  rise: [null, { e: [-90, 82, -105], t: [0, 6, 8], f: 34, fog: 0.003 }, { e: [-6, 34, -30], t: [0, 6, 10], f: 44, fog: 0.008 }, { e: [0, 15, -10], t: [0, 6, 22], f: 50, fog: 0.015 }, HUB],
  act: [HUB, { e: [0, 5.4, 4], t: [0, 4.8, 30], f: 50, fog: 0.017 }, { e: [0, 4.6, 22], t: [0, 4.6, 40], f: 46, fog: 0.02 }, { e: [0, 4.6, 35.6], t: [0, 4.6, 46], f: 40, fog: 0.026 }],
  foyer: [HUB, { e: [0, 5.2, 6], t: [0, 4.2, 30], f: 50, fog: 0.017 }, { e: [0, 3.7, 29], t: [0, 3.4, 45], f: 52, fog: 0.018 }, { e: [0, 3.3, 39.9], t: [0, 3.1, 48], f: 56, fog: 0.02 }, { e: [-6, 3.4, 43.2], t: [6, 2.6, 48.6], f: 60, fog: 0.02, room: 1 }],
  archive: [HUB, { e: [0, 16, -10], t: [-10, 10, -26], f: 52, fog: 0.017 }, { e: [-12, 26, -23], t: [-22, 9, -28], f: 54, fog: 0.018 }, { e: [-15, 13.5, -23], t: [-26, 10.4, -29.5], f: 58, fog: 0.02, room: 1 }],
};
const DUR = { rise: 8, act: 4.2, foyer: 5, archive: 5 };
const PAPER = [0.949, 0.941, 0.925], HAZE = [0.085, 0.087, 0.092];   // the page, and the hall's dark air at night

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

const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in float aT; layout(location=3) in float aG;
uniform mat4 uVP; uniform float uRise, uFly, uLine;
out vec3 vW; out vec3 vN; out float vT; out float vK;
void main() {
  float g = aG > 1.5 ? 0.55 : aG;
  float k = smoothstep(g * 0.62, g * 0.62 + 0.38, uRise);   // each group rises in its turn: walls, tiers, fly tower
  vec3 p = aP; p.y *= k;
  if (aG > 1.5) p.y += uFly * 13.0;                          // the backdrop flies out
  vW = p; vN = aN; vT = aT; vK = k;
  gl_Position = uVP * vec4(p, 1.0);
  gl_Position.z -= uLine * 0.00004 * gl_Position.w;          // ink sits on its surface
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in float vT; in float vK;
uniform vec3 uEye, uBg, uHaze; uniform float uFog, uLine, uRise;
out vec4 o;
float pt(vec3 p, vec3 c, float r) { vec3 d = p - c; return 1.0 / (1.0 + dot(d, d) / (r * r)); }
float scat(vec3 c, float r, vec3 V, float dist) {            // closest approach of the ray eye -> fragment to a light
  float t = clamp(dot(c - uEye, -V), 0.0, dist); vec3 d = uEye - V * t - c; return r * r / (dot(d, d) + r * r);
}
void main() {
  vec3 V = uEye - vW; float dist = length(V); V /= dist;
  float fog = 1.0 - exp(-dist * uFog);
  if (uLine > 0.5) {                                          // engraved line: ink on the page, fading into the haze
    o = vec4(vec3(0.05), vT * mix(0.95, 0.5, uRise) * (1.0 - 0.85 * fog));
    return;
  }
  vec3 n = normalize(vN); if (dot(n, V) < 0.0) n = -n;
  float t = vT, emit = 0.0; if (t > 1.5) { emit = t - 2.0; t = 0.0; }
  float hemi = 0.5 + 0.5 * n.y;                               // open sky: the building has no roof, a ghost
  float key = clamp((dot(n, normalize(vec3(-0.35, 0.85, -0.4))) + 0.45) / 1.45, 0.0, 1.0);   // a soft, wrapped key
  vec3 S = vec3(0.0, 9.0, 26.0), C = vec3(0.0, 12.45, -4.0);   // the stage gas (the brightest place) and the chandelier
  float stage = pow(pt(vW, S, 8.0), 2.0) * 5.0 * (0.4 + 0.6 * max(dot(n, normalize(S - vW)), 0.0));
  float chand = pow(pt(vW, C, 7.0), 2.0) * 1.6 * (0.3 + 0.7 * max(dot(n, normalize(C - vW)), 0.0));
  float foot = pow(pt(vW, vec3(0.0, 1.5, 10.8), 4.0), 2.0) * 1.5;             // the footlights along the forestage
  float night = mix(1.0, 0.16, uRise);                        // daylight on the page, night once the hall stands
  float L = night * (0.2 * hemi + 0.3 * key) + stage + chand + foot
          + 1.3 * pt(vW, vec3(2.0, 6.0, 45.5), 6.5) + 1.2 * pt(vW, vec3(-20.0, 14.0, -27.0), 6.0);
  L *= mix(0.45, 1.0, smoothstep(0.0, 5.0, vW.y));            // floors and plinths sit in shadow
  // Ambient occlusion by hand: deep inside the boxes under each tier, and where the walls meet the floors.
  vec2 q = vW.xz - vec2(0.0, -4.0); float r = length(q);
  float boxes = smoothstep(11.6, 15.0, r) * smoothstep(16.2, 15.4, r) * smoothstep(0.55, 0.75, abs(atan(q.x, q.y))) * smoothstep(1.2, 1.6, vW.y) * smoothstep(16.5, 15.5, vW.y);
  float wall = vW.z < 10.5 ? 15.1 - r : (vW.z < 40.4 ? 15.9 - abs(vW.x) : 11.0 - abs(vW.x));
  float corner = (1.0 - smoothstep(0.0, 2.2, wall)) * (1.0 - smoothstep(0.0, 2.6, vW.y - (vW.z > 6.9 ? 1.0 : 0.0)));
  L *= (1.0 - 0.85 * boxes) * (1.0 - 0.4 * corner);
  float v = t * L * 1.6 + emit;
  v = 0.9 * (1.0 - exp(-v * 1.7));                            // exposure with a shoulder: the stage never reaches white
  v = mix(v, v * v * (3.0 - 2.0 * v), 0.4);
  // The dark air takes a little of the stage light where it lies between the eye and the stage.
  vec3 haze = uHaze + vec3(0.14) * pow(max(dot(-V, normalize(S - uEye)), 0.0), 5.0) * uRise;
  vec3 col = mix(vec3(v), haze, fog);
  // Light caught in the haze along the view ray: the chandelier as a soft silver glow, a wider bloom over the stage.
  float glow = scat(C, 1.1, V, dist) * 0.38 + scat(S, 6.0, V, dist) * 0.12;
  col += vec3(glow * uRise * vK);
  col = mix(col, uBg, smoothstep(45.0, 140.0, length(vW.xz - vec2(0.0, 8.0))));   // the ground dissolves into the page
  o = vec4(mix(uBg, col, smoothstep(0.1, 0.85, vK)), min(dist / 90.0, 1.0));   // alpha keeps the distance for the shafts
}`;
// The print, after the main COMPOSITE_FRAG: the scene comes in as a texture, then halation, the tonal curve,
// static grain and the vignette. On the plan page (uRise 0) only the grain stays, so the paper is untouched.
const GS = `#version 300 es
precision highp float;
uniform sampler2D uScene, uHalf; uniform vec2 uRes, uShift; uniform float uGrain, uVig, uRise, uSteps, uF, uAsp;
uniform vec3 uEye, uFw, uRt, uUp;
out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float bright(vec2 uv) { return max(lum(texture(uHalf, uv).rgb) - 0.6, 0.0) / 0.4; }
// A cone of gaslight in the haze: apex c, axis d, soft edge between the two cosines, fading with distance.
float cone(vec3 p, vec3 c, vec3 d, float ci, float co, float range) { vec3 q = p - c; float l = length(q); return smoothstep(co, ci, dot(q / max(l, 1e-3), d)) * exp(-l / range); }
void main() {
  vec2 fc = gl_FragCoord.xy, uv = fc / uRes;
  vec4 s = texture(uScene, uv); vec3 c = s.rgb;
  float l = lum(c);
  // Halation: light spreading in the emulsion around the bright places, from the half-size copy.
  float h = 0.0; vec2 px = vec2(uRes.y / uRes.x, 1.0) * 0.011;
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854 + 0.3; vec2 d = vec2(cos(a), sin(a)) * px; h += bright(uv + d) * 0.6 + bright(uv + d * 2.7) * 0.4; }
  h /= 8.0;
  // The tonal curve: a full S, deep blacks in the boxes; on the page (uRise 0) the paper stays as it is.
  float t = smoothstep(0.0, 1.0, smoothstep(0.02, 0.98, l));
  float lt = mix(l, mix(l, t, 0.6), uRise);
  c = c * (lt / max(l, 1e-3)) + vec3(h * 0.2 * uRise);
  // Shafts: the view ray rebuilt from the camera basis, marched up to the stored distance through three cones of gas.
  float sh = 0.0;
  if (uRise > 0.01 && uSteps > 0.5) {
    vec2 nd = uv * 2.0 - 1.0;
    vec3 d = normalize(uFw + uRt * ((nd.x - uShift.x) * uAsp / uF) + uUp * ((nd.y - uShift.y) / uF));
    float dist = min(s.a * 90.0, 60.0), j = hash(fc + 3.7);
    for (float i = 0.0; i < 12.0; i++) {
      if (i >= uSteps) break;
      vec3 p = uEye + d * ((i + j) / uSteps * dist);
      sh += cone(p, vec3(-10.0, 16.0, 14.0), vec3(0.51, -0.76, 0.41), 0.985, 0.95, 16.0)
          + cone(p, vec3(10.0, 16.0, 19.0), vec3(-0.53, -0.8, 0.27), 0.985, 0.95, 16.0)
          + 0.45 * cone(p, vec3(0.0, 12.2, -4.0), vec3(0.0, -1.0, 0.0), 0.96, 0.86, 8.0);
    }
    sh *= dist / uSteps;
  }
  float dust = step(0.998, hash(floor(fc / 1.5) + 11.3)) * smoothstep(0.3, 1.5, sh);   // motes in the beams, fixed in place
  c += vec3(sh * 0.1 + dust * 0.22) * uRise;
  // The shoulder: highlights roll off below white, the stage is never clipped.
  float l2 = lum(c), k = l2 < 0.68 ? l2 : 0.68 + 0.25 * (1.0 - exp(-(l2 - 0.68) / 0.25));
  c *= mix(1.0, k / max(l2, 1e-3), uRise);
  float vig = 1.0 - uVig * smoothstep(0.4, 1.1, length((uv - 0.5) * vec2(1.0, 0.8)) * 1.6);
  float g = hash(floor(fc)) - 0.5;                            // static grain: fixed to the pixel, it never moves
  c = c * vig * (1.0 + 2.0 * g * uGrain) + vec3(g * 0.018 * uRise);
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
const GV = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`;

export function initPeletier({ isLight, isReduced, onRoom }) {
  const root = $('peletier'), cv = $('pel-canvas'), veil = root.querySelector('.pel-veil'), planBox = root.querySelector('.pel-plan');
  const tagBox = root.querySelector('.pel-tags'), list = root.querySelector('.pel-rooms');
  let gl = null, P1, P2, U1 = {}, U2 = {}, vF, vL, nF = 0, nL = 0, builtLite = null;
  let samples = 0, tw = 0, th = 0, fbMS = null, rbC = null, rbD = null, fbS = null, txS = null, fbH = null, txH = null;
  let phase = 'plan', rise = 0, fly = 0, cam = null, anim = null, raf = 0, need = true, exiting = false, hot = null, VP = null, basis = null;
  const calm = () => isLight() || isReduced();
  const portrait = () => innerHeight > innerWidth * 1.05;

  // Labels on the plan and in the hall.
  const SVG = 'http://www.w3.org/2000/svg', leads = document.createElementNS(SVG, 'svg');
  leads.setAttribute('class', 'pel-leads'); tagBox.appendChild(leads);
  const tags = TAGS.map(([text, p, ph, room, lp, wrap]) => {
    const el = document.createElement(room ? 'button' : 'span');
    el.className = 'pel-tag' + (room ? ' room' : ' cap') + (lp ? ' lead' : '') + (wrap ? ' wrap' : ''); el.textContent = text;
    if (room) { el.type = 'button'; el.tabIndex = -1; el.dataset.room = room; }
    tagBox.appendChild(el);
    let ln = null, dot = null;
    if (lp) { ln = document.createElementNS(SVG, 'line'); dot = document.createElementNS(SVG, 'circle'); dot.setAttribute('r', '2'); leads.append(ln, dot); }
    return { el, p, ph, room, lp, ln, dot };
  });

  function initGL() {
    gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false });
    if (!gl) { root.classList.add('nogl'); return; }
    const prog = (vs, fs, names) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      const u = {}; names.forEach((n) => { u[n] = gl.getUniformLocation(p, n); });
      return [p, u];
    };
    [P1, U1] = prog(VS, FS, ['uVP', 'uRise', 'uFly', 'uLine', 'uEye', 'uBg', 'uHaze', 'uFog']);
    [P2, U2] = prog(GV, GS, ['uScene', 'uHalf', 'uRes', 'uGrain', 'uVig', 'uRise', 'uSteps', 'uF', 'uAsp', 'uShift', 'uEye', 'uFw', 'uRt', 'uUp']);
    samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
    vF = gl.createVertexArray(); vL = gl.createVertexArray();
  }
  function upload(lite) {
    if (!gl || builtLite === lite) return;
    builtLite = lite;
    const { F, L } = build(lite);
    for (const [va, data] of [[vF, F], [vL, L]]) {
      gl.bindVertexArray(va);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 1, 24], [3, 1, 28]].forEach(([loc, n, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 32, off); });
    }
    gl.bindVertexArray(null);
    nF = F.length / 8; nL = L.length / 8;
  }

  // The plan fills its box in the page grid: a near-orthographic camera straight above, shifted onto the box.
  function planKey() {
    const W = innerWidth, H = innerHeight, r = planBox.getBoundingClientRect(), pt = portrait();
    const nx0 = (r.left / W) * 2 - 1, nx1 = (r.right / W) * 2 - 1, ny0 = 1 - (r.bottom / H) * 2, ny1 = 1 - (r.top / H) * 2;
    const ext = pt ? [64, 99] : [99, 64], f = 20, tf = Math.tan((f * Math.PI) / 360);
    const k = Math.min(((nx1 - nx0) * (W / H)) / ext[0], (ny1 - ny0) / ext[1]);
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
    if (portrait()) return { sx: 0, sy: 0.32 };
    const W = innerWidth, g = parseFloat(getComputedStyle(root).getPropertyValue('--g')) || 40, L = list.parentElement.getBoundingClientRect().right;
    return { sx: (L + (W - g - Math.min(0.3 * W, 440))) / W - 1, sy: 0 };
  }
  const keysFor = (name) => {
    const k = PATHS[name].map((key) => (key === HUB ? hubKey() : key));
    if (name === 'rise') k[0] = planKey();
    const last = k[k.length - 1];
    if (last.room) k[k.length - 1] = { ...last, ...roomShift() };
    return k;
  };

  function matrices(c, aspect) {
    const f = 1 / Math.tan((c.f * Math.PI) / 360), n = 0.2, fa = 700;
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
    const dpr = Math.min(devicePixelRatio || 1, builtLite ? 1 : 1.75), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  // Offscreen: a multisampled scene, resolved into a texture, and a half-size copy for the halation.
  function targets(w, h) {
    if (w === tw && h === th) return;
    tw = w; th = h;
    [fbMS, fbS, fbH].forEach((o) => o && gl.deleteFramebuffer(o)); [rbC, rbD].forEach((o) => o && gl.deleteRenderbuffer(o)); [txS, txH].forEach((o) => o && gl.deleteTexture(o));
    const tex = (W, H) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const fbo = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
    const rb = (fmt, att) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, att, gl.RENDERBUFFER, r); return r; };
    fbMS = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbMS);
    rbC = rb(gl.RGBA8, gl.COLOR_ATTACHMENT0); rbD = rb(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT);
    txS = tex(w, h); fbS = fbo(txS); txH = tex(Math.max(1, w >> 1), Math.max(1, h >> 1)); fbH = fbo(txH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function draw() {
    if (!gl) return;
    resize(); targets(cv.width, cv.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbMS);
    const m = matrices(cam, cv.width / cv.height); VP = m.M; basis = m;
    const bg = PAPER.map((v, i) => lerp(v, HAZE[i], rise));
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P1);
    gl.uniformMatrix4fv(U1.uVP, false, VP); gl.uniform1f(U1.uRise, rise); gl.uniform1f(U1.uFly, fly);
    gl.uniform3fv(U1.uEye, cam.e); gl.uniform3fv(U1.uBg, bg); gl.uniform3fv(U1.uHaze, HAZE); gl.uniform1f(U1.uFog, cam.fog);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    gl.uniform1f(U1.uLine, 0); gl.bindVertexArray(vF); gl.drawArrays(gl.TRIANGLES, 0, nF);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);   // ink keeps the stored distance gl.depthMask(false);
    gl.uniform1f(U1.uLine, 1); gl.bindVertexArray(vL); gl.drawArrays(gl.LINES, 0, nL);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    const w = cv.width, h = cv.height;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbMS); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbS);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbS); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbH);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, Math.max(1, w >> 1), Math.max(1, h >> 1), gl.COLOR_BUFFER_BIT, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.useProgram(P2);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, txS); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, txH);
    gl.uniform1i(U2.uScene, 0); gl.uniform1i(U2.uHalf, 1); gl.uniform2f(U2.uRes, w, h);
    gl.uniform1f(U2.uGrain, builtLite ? 0.02 : 0.035); gl.uniform1f(U2.uVig, 0.55 * rise); gl.uniform1f(U2.uRise, rise);
    gl.uniform1f(U2.uSteps, builtLite ? 0 : 12); gl.uniform1f(U2.uF, m.f); gl.uniform1f(U2.uAsp, m.aspect); gl.uniform2f(U2.uShift, m.sx, m.sy);
    gl.uniform3fv(U2.uEye, m.e); gl.uniform3fv(U2.uFw, m.fw); gl.uniform3fv(U2.uRt, m.r); gl.uniform3fv(U2.uUp, m.u);
    gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3);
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
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (anim) {
      const a = anim, k = Math.min(1, (now - a.t0) / (a.dur * 1000)), u = ease(k), uu = a.rev ? 1 - u : u;
      cam = sample(a.keys, uu); a.onU && a.onU(uu); need = true;
      if (k >= 1) { anim = null; a.done && a.done(); }
    }
    if (need) { need = false; draw(); placeTags(); }
  }
  function play(name, { rev = false, onU, done } = {}) {
    anim = { keys: keysFor(name), dur: DUR[name], t0: performance.now(), rev, onU, done };
    setPhase('fly');
  }
  // Light and reduced motion: a short crossfade through the paper instead of a flight.
  function dissolve(fn) {
    veil.classList.add('on');
    setTimeout(() => { fn(); need = true; requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.remove('on'))); }, 360);
  }
  function setPhase(p) {
    phase = p; root.dataset.phase = p; need = true;
    if (p === 'hall' || p === 'room') root.classList.add('risen');
  }
  function current(k) { list.querySelectorAll('[data-room]').forEach((b) => { if (b.dataset.room === k) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); }); }

  function atHall() { rise = 1; fly = 0; setPhase('hall'); root.classList.add('up'); cam = hubKey(); current(null); }
  function rise3d(then) {
    if (phase !== 'plan') { then && then(); return; }
    if (calm() || !gl) { dissolve(() => { atHall(); then ? then() : focusList(); }); return; }
    root.classList.add('risen'); setPhase('rising');
    play('rise', { onU: (u) => { rise = sm(0.03, 0.5, u); }, done: () => { atHall(); then ? then() : focusList(); } });
    anim.keys[0] = planKey();
  }
  const focusList = () => list.querySelector('button').focus({ preventScroll: true });

  function showPanel(k, on) {
    const panel = $(`pel-${k}`);
    if (!panel) return;
    panel.hidden = !on;
    if (on) {
      panel.querySelectorAll('img[data-src]').forEach((img) => { img.src = img.dataset.src; img.removeAttribute('data-src'); });   // lazy: plates load on the first visit
      panel.querySelector('h3').focus({ preventScroll: true });
    }
  }
  let room = null;
  function go(k) {
    if (anim || exiting) return;
    if (phase === 'plan') { rise3d(() => go(k)); return; }
    if (phase === 'room') { back(() => go(k)); return; }
    if (k === 'act1' || k === 'act2') {
      current(k);
      const out = () => { if (exiting) return; exiting = true; onRoom(k); root.classList.add('out'); setTimeout(close, calm() ? 650 : 1300); };
      if (calm() || !gl) { out(); return; }
      play('act', { onU: (u) => { if (u > 0.5) out(); } });
      return;
    }
    room = k; current(k);
    const arrive = () => { setPhase('room'); showPanel(k, true); };
    const end = keysFor(k).pop();
    if (calm() || !gl) { dissolve(() => { cam = sample([end, end], 1); fly = k === 'foyer' ? 1 : 0; arrive(); }); return; }
    play(k, { onU: (u) => { if (k === 'foyer') fly = sm(0.05, 0.5, u); }, done: arrive });
  }
  function back(then) {
    if (phase !== 'room') return;
    const k = room; room = null; showPanel(k, false); current(null);
    const done = () => { atHall(); if (then) then(); else list.querySelector(`[data-room="${k}"]`).focus({ preventScroll: true }); };
    if (calm() || !gl) { dissolve(done); return; }
    play(k, { rev: true, onU: (u) => { if (k === 'foyer') fly = sm(0.05, 0.5, u); }, done });
  }

  // Picking: a ray from the eye to each room's floor.
  function pick(ev) {
    if (!basis || anim || (phase !== 'plan' && phase !== 'hall')) return null;
    const rect = cv.getBoundingClientRect(), px = ((ev.clientX - rect.left) / rect.width) * 2 - 1, py = 1 - ((ev.clientY - rect.top) / rect.height) * 2;
    const b = basis, dx = ((px - b.sx) * b.aspect) / b.f, dy = (py - b.sy) / b.f;
    const d = [0, 1, 2].map((i) => b.fw[i] + b.r[i] * dx + b.u[i] * dy);
    let best = null, bt = Infinity;
    for (const [k, [x0, x1, z0, z1, fy]] of Object.entries(ROOMS)) {
      const y = phase === 'plan' ? 0 : fy, t = (y - b.e[1]) / d[1];
      if (!(t > 0) || t >= bt) continue;
      const x = b.e[0] + d[0] * t, z = b.e[2] + d[2] * t;
      if (x >= x0 && x <= x1 && z >= z0 && z <= z1) { best = k; bt = t; }
    }
    return best;
  }
  cv.addEventListener('pointermove', (e) => { const k = pick(e); if (k !== hot) { hot = k; cv.style.cursor = k ? 'pointer' : ''; placeTags(); } });
  cv.addEventListener('click', (e) => { const k = pick(e); if (k) go(k); });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-room]'); if (b) { go(b.dataset.room); return; }
    if (e.target.closest('.pel-back')) back();
    if (e.target.closest('#pel-enter')) rise3d();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (phase === 'room') { e.preventDefault(); back(); }
    else if (anim && phase === 'fly' && rise < 1 && anim.dur === DUR.rise) anim.t0 = -1e9;   // skip the rise
  });
  addEventListener('resize', () => { if (!anim) { if (phase === 'plan') cam = sample([planKey(), planKey()], 0); else if (phase === 'hall') cam = hubKey(); } need = true; });

  function open(where = 'plan') {
    if (!gl && !root.classList.contains('nogl')) initGL();
    upload(!!isLight());
    root.classList.toggle('calm', calm());
    root.hidden = false; root.classList.remove('out'); exiting = false; anim = null; hot = null;
    Object.keys(ROOMS).forEach((k) => showPanel(k, false));
    if (where === 'plan') { root.classList.remove('risen', 'up'); rise = 0; fly = 0; setPhase('plan'); cam = sample([planKey(), planKey()], 0); $('pel-enter').focus({ preventScroll: true }); }
    else { atHall(); if (where === 'hall') focusList(); else { room = where; current(where); const end = keysFor(where).pop(); cam = sample([end, end], 1); fly = where === 'foyer' ? 1 : 0; setPhase('room'); showPanel(where, true); } }
    need = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function close() { root.hidden = true; root.classList.remove('out'); exiting = false; anim = null; cancelAnimationFrame(raf); }

  // Dev hook for screenshots: hold a flight at a fraction (remove before release).
  window.__pel = {
    hold(name, u) { anim = null; const keys = keysFor(name); cam = sample(keys, u); if (name === 'foyer') fly = sm(0.05, 0.5, u);
      if (name === 'rise') { rise = sm(0.03, 0.5, u); root.classList.add('risen'); setPhase('rising'); } need = true; },
    go, open, get phase() { return phase; },
  };
  return { open, close, get covering() { return !root.hidden && !exiting; } };
}

/* Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837. */
