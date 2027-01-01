// The Salle Le Peletier, the Paris Opéra where Giselle premiered in 1841.
// Walk opens the hall and its rooms. The guided tours also show the model rising
// from its floor plan. The home page draws the same geometry in nav-plan.js.

import { FILM, stirrer } from './film.js';
import './wings.js';
import { getSound, loadSound } from './sound-load.js';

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
// The gramophone's key: a treble clef drawn in light over the conductor's place, turned to face the pit view.
// The engraved clefs in the 1841 piano score (Meissonnier, plate J.M. 1311) are too small in the scan to trace as a
// filled shape, so this is the same form at its standard engraving: the full glyph, thick and thin, sampled as grains,
// a denser line of them on the outline and an even fill inside. PTS packs 635 points, two characters per coordinate
// (value - 2048 = thousandths of the glyph's height): u across from the stem, v up from the foot of the dot.
// A click on it in the pit opens gramophone.html. Where the room's picture hangs in the middle of the view (css/main.css,
// wide landscape screens), the clef stands to its left, clear of the picture; elsewhere it stays over the conductor's place.
const CLEF_ASIDE = typeof matchMedia === 'function' && matchMedia('(min-width: 1100px) and (orientation: landscape)').matches;
const CLEF = { at: CLEF_ASIDE ? [1.4, 0.75, 4.23] : [-0.2, 0.75, 5.4], r: [-0.812, 0, 0.584], size: 1.75,
  pts: 'P4SSL`V2OXV<P^W[NM^7O\\ScMGR7MiShP=Q2NmSdNkQlPO^8MoXXMIYXNeX5OTTLPMWfNPP1NoQaPPVYN<Z@Na^`L_XjP9[DN`PGMYVSNF]bN^Xn'
    + 'OaSYKnW7NFW]O6VeOkRGOIU?NBUKOb\\DQ2TOOmZmNA[XP;_;P@[RNOPVNTT3LlUFNGT7OeRlO1QOKnV>OfPKQPV?N5WLO9VUNIZhO@V9P;SgOY\\7'
    + 'PbT?MZUYNHRGMNX;NbWlOXUmN>\\7M3QOMXTPM;YJO9]hN_R:NJ]nM`Z0N2P7M]V_N;ZJOLU4NgTgOB^2NNU;O^_WN<UjN0RJOIZ>MURAN>XgNRSd'
    + 'QDVgO?SdLFX@NAP4MCT:N\\\\4OGP9OiRZLcVLLBWlOASoLmW8OdZ\\M^UPPN\\>L`UfNEZUN@V=PDQbPL^BN7TnNbPcO3_9O@X7N^[RO`UGMnWELKXJ'
    + 'M?W\\PdV8M6Q\\PP]dM\\P@KnVVOdU0NA]=KnVIOPViNaSdO9[LNCSdOmQiPP\\POdQ2N`VdNlQ3L9WbOoVlP5]BO[VoN=\\CP5S`QOUHP5]fM1Q?NZP0'
    + 'Nh[8N\\[kON[gNXT]P@_0PAQJN6T=OMThLQTgNUU4PMSoM[SnNRPGNoP4OQV^O`UPLEU7L`V?P0^8P5]YM6PkQBTgPG[eL6WULEX6MUVBO4YAM>Tf'
    + 'Oc^FOkTKQQUkO8Y4KnVcP@RHPL\\2P5T<L8UPPT\\fNSV[NITcN=\\gN?UTMTPFOi\\TNE[=OZ^EMoZ:LdVZPDR4OmQTO`SNPT]FN?RGO=VDPATEOQTW'
    + 'MXUmP5_GOcU=O2[EOUTCOgTeNa\\oNT^GQ>W3LgVdMgTEMlU9PVTZO[PdPeUGQMVMMDWeOEUgM0Y@P2PXM>QmNeXEN\\\\SQ;T]O>P7NEVINaXdNLVR'
    + 'NkSoNGUBOnWjQPUXNe]>LiY6QKVWOO_PN>WUM1U9PdWTOUP@O8PKP<RjO6SnP:S7OlQJPT];MRT1L6U]LcU]MMTXO@XDN7X`N\\[bNA[`ORZGLWT^'
    + 'L2UoM;P`OH[_OTVQOO^>PH^SOHWjNA[nP2[7MIPNMET`Oh_UNRRBN=\\MMfZ7P`TnQ7W>PT]QO2YSP9ViO@YiNiPHM_RFO;X`PT\\\\PDQYL3WKMDX1'
    + 'QHU5O]WjLcTRPBVcN_T2OEU^OmQ_MhP:NPWfNE[FP@RXO0QBO5Y]N=\\\\PiUdMYXAPnWKP5]LNZY;ORPZP8PcLQXUNf^hMaXIP_VCOk^ANaXWP@Q<'
    + 'OaSAOGPROXUdNo]XOlTBKnVlPE^_N[^VO_PEOEZ1OT[oOKSdP?WjPhURM_TJN4SdOD_GNB]SOk\\]NGXnM9TAO8XjO[ZOM3WDP7SJPP]mOiQANA[O'
    + 'NIPGP[T8MRYaN`[DOhTYOIUJMhW;P1]0OiRPO;_AORWjN`\\dOWT7M9WQN\\\\@NcP1L=UFNeXNN`TmN<U^O<XVLhUQQPUaPjTGNOY4OEUTNdT\\PeU<'
    + 'P\\TeOmR8NIZ_PLTPNi]KNG[3PT]0PP\\GOeS7MeUBMbW1MUV8LZXbNjVhPAR>P3]9OA[VPD[\\MhXQL1W@QQV5OiZdPS][NA]HP8S@M4Q4PVVQN>Th'
    + 'MAPVN[P]N>]0MYYhLKTnOdVoPiU[OUVFM0TGLjVnOMT2NFPRO4]`M7U0PgUoMYUbNl^oM`VhNYWjO6SdOi\\KO\\U[OgRcOn\\gQKU>O4YJN=V3PVWa'
    + 'P=RaO0QXL6UfOBV0P2]oN\\\\JNfR4PDSkP0_OPDQkMBYQO?XMMdUiOOZYP@^4PKWYOV^`OKPJNMY:O6[:MVXJNI\\dNR\\ONMR9MkX^McYJN6QfL5V7'
    + 'NP]:PC]DLlT[P2^jNaYoNjZZPGW6Oi\\BL7VaNCPoQ5UTOQUSNIVkP4WAP1[UMaQBPkU=NU[6ONWANiP:O^T^OYSmOH_BNnX^O2^QQ0T]N=P8QHV@'
    + 'LPViMaY6QFUhNQQUNT]^P:R7O?V`N5WBMCQCPIT3NdW`LMV:LHWcOcPWN2USOfSKOnRcLmXnLSU;P0WaLPWOQ:VTP7]4NGYRL=U\\On[>P;[fM^Q]'
    + 'MUP^L`W9NaQIN3V@NWPkO\\TDM]T@NNWSM@X=NHZ@NAQFNlX>MMY0NOPAMmPdNU[LQ1UjMiW0NKW?N4SmOL[[MOYSLTVNLMXAO3^;NaY<PWVaLnXI'
    + 'OoSnO7Z<O2YcN8YkPTTPOB^mO0YJLmWPO[_PPC\\>N8Y3McYgN7U6N[SnLeWcNRZ\\O:WcPiVoOQU1OZ_4P2Q0OHVJOcWPM;WeLVU]NK[lNgQcP6QL'
    + 'OY[8M_VLLfU0LDUIN_]MNJPZPF][NB\\BQCU8PG\\dN`]nMNQ1O:W:L:WGMDQ`P1RLN4V]M8TKPlVAN7R=OSV1NZYYMRR2N:PLP6^IO_[gP\\WCNkWM'
    + 'MAXUP5\\XOQ^KO2SjLcUGMaPFOJWUOXWdOl_DM:PoOdW4N]^JL^XUO\\[MM?YEN\\ThL_X8P?Q_L9VLNcW4NE[XNLYhNbZEMLTLNFVSOeZhNG]NMWX^'
    + 'P@^[OFZnMcRAOI[ENHTjP5S7QLUPNo^eO\\UBNHShQ=VhO3]gN1QRN8UgO3Y2O=ZPN3YWPL\\PL2W5' };
const clefAt = (u, v) => [CLEF.at[0] + CLEF.r[0] * u * CLEF.size, CLEF.at[1] + v * CLEF.size, CLEF.at[2] + CLEF.r[2] * u * CLEF.size];
const CLEF_PTS = (() => {                            // the grains in world space
  const s = CLEF.pts, c = (i) => (s.charCodeAt(i) - 48) * 64 + s.charCodeAt(i + 1) - 48 - 2048, out = [];
  for (let i = 0; i + 3 < s.length; i += 4) out.push(clefAt(c(i) / 1000, c(i + 2) / 1000));
  return out;
})();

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
// Each room’s clickable floor in the hall, [x0, x1, z0, z1, height].
const ROOMS = {
  act1: [-ST.x, ST.x, 8.6, 26, ST.floor],
  act2: [-ST.x, ST.x, 26, ST.z1, ST.floor],
  foyer: [-11, 11, ST.z1 + 1, 50.5, ST.floor],
  archive: [-FX, -12, -32.2, -21.6, 8.8],
  auditorium: [-15, 15, -20, 5.4, 0],
  pit: [-7.5, 7.5, 5.4, 8.6, 0],
  backstage: [-ST.x, ST.x, 11.5, ST.z1, 17],
  rue: [-FX - 4, FX + 4, -46, -32.4, 0],
};
// Gaslight tints, one per section (the same values as the --tint-* tokens in css/main.css). Muted, never neon, no red.
const TINT = {
  act1: '#c9a46c', act2: '#8fa5c2', foyer: '#b4b4cc', archive: '#99a9b5',
  auditorium: '#859cb4', rue: '#93a98b', backstage: '#a39dbb', pit: '#90b1b8',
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
// [text, point, room, label position]
const TAGS = [
  ['Story', [-2.5, 1.3, 16], 'act1', [-11.5, 4.2, 10.4]],
  ['Archive', [-20.6, 11, -26.5], 'archive', [-20.6, 15.5, -26.5]],
  ['Auditorium', [9, 6, -8], 'auditorium', [12, 9, -6]], ['Orchestra pit', [0, 0.4, 7], 'pit', [-6, 2.6, 2.5]],
  ['Backstage', [0, 19, 24], 'backstage', [8, 18.5, 11]], ['Rue Le Peletier', [0, 1, -38], 'rue', [0, 3, -36]],
];
// The hall is shown whole, as a model on a table: the eye far off and 28 degrees up, 32 degrees off the long axis, so
// the boxes lie lower left and the stage upper right. The long lens keeps parallel walls almost parallel.
const hubAt = (R, f) => {
  const el = (28 * Math.PI) / 180, az = (32 * Math.PI) / 180, t = [0, 8, 9];
  return { e: [t[0] - R * Math.cos(el) * Math.sin(az), t[1] + R * Math.sin(el), t[2] - R * Math.cos(el) * Math.cos(az)], t, f, fog: 0, cut: 1 };
};
const HUB = hubAt(230, 18);
const HUB_P = hubAt(230, 34);
const PATHS = {
  foyer: [HUB, { e: [0, 5.2, 6], t: [0, 4.2, 30], f: 50, fog: 0.017 }, { e: [0, 3.7, 29], t: [0, 3.4, 45], f: 52, fog: 0.018 }, { e: [0, 3.3, 39.9], t: [0, 3.1, 48], f: 56, fog: 0.02 }, { e: [-6, 3.4, 43.2], t: [6, 2.6, 48.6], f: 60, fog: 0.02, room: 1 }],
  archive: [HUB, { e: [0, 24, -12], t: [-6, 12, -27], f: 52, fog: 0.015 }, { e: [-5, 22, -26.9], t: [-12, 11, -26.9], f: 54, fog: 0.016 }, { e: [-8, 11.4, -26.9], t: [-20, 10.8, -27.5], f: 56, fog: 0.018 },
    { e: [-13.6, 11.8, -26.6], t: [-26, 10.2, -30.5], f: 60, fog: 0.02, room: 1 }],
  // Down to the rail of the orchestra, the conductor's place facing the players.
  pit: [HUB, { e: [0, 5, -3], t: [0, 2, 8], f: 54, fog: 0.012 }, { e: [-2.5, 3.2, 2.2], t: [2, 0.8, 7.6], f: 58, fog: 0.014, room: 1 }],
  // Up through the arch into the fly tower, the grid and the borders hanging over the planes.
  backstage: [HUB, { e: [0, 8, 2], t: [0, 12, 24], f: 54, fog: 0.012 }, { e: [0, 13, 15], t: [0, 21, 30], f: 58, fog: 0.014 }, { e: [-7, 19, 19], t: [6, 23, 33], f: 62, fog: 0.015, room: 1 }],
  // Out through the front block onto the street, looking back at the arcades.
  rue: [HUB, { e: [0, 14, -16], t: [0, 9, -32], f: 54, fog: 0.008 }, { e: [0, 15, -30], t: [0, 7, -42], f: 56, fog: 0.008 }, { e: [6, 5, -52], t: [0, 9, -32], f: 58, fog: 0.008, room: 1 }],
};
// Flights stay under 3 s; any tap, key or wheel skips to the end of one.
// A phone reads a room as a page under a band of the theatre (css .pel-room, top: 40vh). The camera flies up over the
// hall and looks down on the room's own part of the building, framed into that band (BAND, the share of the screen).
const BAND = 0.4;
const TOP = {
  pit: { e: [0, 17, -5], t: [0, 1, 7], f: 46, fog: 0.008, room: 1 },
  backstage: { e: [-24, 42, 0], t: [0, 12, 24], f: 50, fog: 0.005, room: 1 },
  rue: { e: [0, 30, -70], t: [0, 6, -36], f: 50, fog: 0.004, room: 1 },
};
const STACK = matchMedia('(max-width: 720px), (orientation: portrait) and (max-width: 900px)');   // the same query as css/main.css
const DUR = { foyer: 2.6, archive: 2.6, pit: 2.4, backstage: 2.6, rue: 2.8 };

const PAPER = [0.949, 0.941, 0.925], VOID = [0.018, 0.019, 0.022];   // the page, and the hall's dark air at night
// Point budgets: Light or a weak GPU, a phone, a laptop. The points are shuffled, so a lower tier draws a prefix.
const TIERS = [40000, 100000, 220000];

const SEC_NAME = { rue: 'Rue Le Peletier', backstage: 'Backstage', pit: 'Orchestra pit' };
// The way through the house, as an evening goes: in from the street, into the hall, down to the pit, behind the stage, then the archive.
const NEXT_ROOM = { rue: ['auditorium', 'Auditorium'], pit: ['backstage', 'Backstage'], backstage: ['archive', 'Archive'] };
const MOTIFS = [['giselle', 'Giselle’s theme'], ['love', 'The love theme'], ['wilis', 'The Wilis']];
const PHRASE = ['First phrase', 'Second phrase', 'Third phrase'];
const MOTIF_NAME = { giselle: 'Giselle’s own theme', love: 'the love theme', wilis: 'the Wilis’ theme' };
const PIT_UI = {
  listenH: 'Listen to Adam’s themes',
  listenQ: 'Adolphe Adam gave the main characters tunes of their own, a device the musicologist Marian Smith finds common in ballets of the time, such as La Sylphide of 1832. Tap a theme to hear it, synthesised in your browser from Adam’s score.',
  findH: 'Find the Wilis',
  findQ: 'Three short themes play in turn. Tap the one that belongs to the Wilis.',
  start: 'Play the three themes', again: 'Play them again',
  pick: 'Which one was the Wilis’ theme?',
  silent: 'Sound is off.',
  soundOn: 'Turn sound on and play',
  gramQ: 'All of&nbsp;Adam’s themes, on&nbsp;the&nbsp;gramophone.',
  gramGo: 'Listen',
  gramNo: 'Not now',
  right: 'Yes, that slow, sinking phrase is the Wilis’ theme. The dance historian Poesio, as Dawn Urista cites him, points out that it returns in the mad scene, where Giselle hears it as if her name were being called (Urista, 2011).',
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
  return { e: v((k) => k.e), t: v((k) => k.t), f: lerp(a.f, b.f, q), fog: lerp(a.fog, b.fog, q), cut: lerp(a.cut || 0, b.cut || 0, q), sx: lerp(a.sx || 0, b.sx || 0, q), sy: lerp(a.sy || 0, b.sy || 0, q), up: a.up && b.up ? a.up : null, upFrom: a.up || null, upK: q };
}


// ---------- Shaders ----------
// The hall as light: every edge, box front, column, the arch and the chandelier sampled into points, added up in a
// float buffer that keeps a fading trace of the last frames (a long exposure when the camera moves). Fog at reduced
// size, lit by the gas. A composite puts both on the night, or on the page while the plan still lies flat.
const PV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec4 aS;   // seed, rise group, section, kind (0 surface, 1 edge, 2 light)
uniform mat4 uVP; uniform vec3 uEye; uniform vec3 uTint[9];
#ifdef BALLET
uniform vec4 uCue; // second room, mix, warmth, sightline
#endif
uniform float uTime, uRise, uFly, uStream, uMotion, uSize, uFog, uHot, uRoom, uGather, uStir, uCut, uHotAge, uDim;
out vec3 vC;
float h1(float n) { return fract(sin(n * 91.345) * 47453.21); }
bool hot(float s) { return s > 0.5 && abs(s - uHot) < 0.5; }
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
  // After a scroll the grains swim along one slow current, then come back to their lines.
  if (uStir > 0.0) {
    vec3 q = p * 0.16; float own = 0.25 + 0.75 * h1(seed + 5.3) * h1(seed + 6.1);
    p += vec3(sin(q.y * 2.1 + q.z * 1.3 + uTime * 0.9), sin(q.z * 1.7 + q.x * 1.9 - uTime * 0.7), cos(q.x * 1.8 + q.y * 1.5 + uTime * 0.6)) * uStir * own * 0.9;
  }
  // The house breathes once in seven seconds; the swell travels from the stage to the boxes.
  p.xy += (p.xy - vec2(0.0, 8.0)) * 0.012 * sin(uTime * 0.8976 - p.z * 0.05) * uMotion;
  // Between rooms the dust streams: a swirl that grows mid-flight and lets the hall re-form on arrival.
  if (uStream > 0.001) {
    vec3 q = p * 0.11;
    vec3 f = vec3(sin(q.y * 3.1 + q.z * 1.7 + uTime), sin(q.z * 2.3 + q.x * 2.9 - uTime * 0.8), cos(q.x * 2.7 + q.y * 1.9 + uTime * 0.6));
    p += f * uStream * (0.6 + 3.0 * h1(seed + 5.3));
  }
  // The gathering (the end of the evening): every grain starts out in a wide cloud round the house and flies home,
  // each at its own moment, so the building condenses out of the dust as the page scrolls on.
  float gT = 1.0;
  if (uGather < 0.999) {
    float s0 = h1(seed + 2.9) * 0.45;
    gT = smoothstep(s0, s0 + 0.55, uGather);
    vec3 dir = normalize(vec3(h1(seed + 7.1) - 0.5, (h1(seed + 8.3) - 0.35) * 0.7, h1(seed + 9.7) - 0.5) + 1e-3);
    vec3 far = vec3(0.0, 9.0, 4.0) + dir * (28.0 + 48.0 * h1(seed + 11.3));
    far += vec3(sin(uTime * 0.31 + seed * 20.0), cos(uTime * 0.27 + seed * 13.0), sin(uTime * 0.23 + seed * 17.0)) * 2.5;
    p = mix(far, p, gT);
  }
  gl_Position = uVP * vec4(p, 1.0);
  // Light: edges bright, surfaces a fine dust, the lamps brightest; more near the stage gas and the chandelier.
  float L = kind > 1.5 ? 2.4 : (kind > 0.5 ? 1.1 : 0.24);
  vec3 S = p - vec3(0.0, 9.0, 26.0), C = p - vec3(0.0, 12.45, -4.0);
  L *= 0.5 + 1.8 / (1.0 + dot(S, S) / 90.0) + 1.3 / (1.0 + dot(C, C) / 22.0);
  L *= 1.0 + 3.0 * shed * shed;                                       // a spark while it flies
  L *= mix(0.8, 1.0, gT) * (1.0 + 3.0 * gT * (1.0 - gT));            // dim far out, a spark as it lands
  #ifndef BALLET
  L *= 1.0 + 0.18 * sin(uTime * 1.3 + seed * 90.0) * uMotion;
  L *= 1.0 + 0.22 * sin(uTime * 0.5712 - length(p - vec3(0.0, 6.0, 22.0)) * 0.16) * uMotion;   // a wave of light, eleven seconds
  #endif
  L *= exp(-length(p - uEye) * uFog * 0.8) * smoothstep(0.0, 0.08, uRise);
  // Audio focus: pit grains near the group in front brighten and pulse gently; the rest of the pit dims a little.
  float tint = min(1.0, step(abs(sec - uHot), 0.5) + 0.75 * step(abs(sec - uRoom), 0.5)) * step(0.5, sec);
  // Gaslight near the stage and the chandelier, moonlight where it does not reach.
  float gas = clamp(1.25 / (1.0 + dot(S, S) / 620.0) + 1.1 / (1.0 + dot(C, C) / 110.0), 0.0, 1.0);
  vec3 col = mix(mix(vec3(0.60, 0.80, 1.12), vec3(1.16, 0.86, 0.56), gas), uTint[int(sec + 0.5)] * 1.3, tint * 0.9) * (1.0 + 0.5 * tint);
  #ifdef BALLET
  float lit = mix(1.0 - step(0.5, abs(sec-uRoom)), 1.0 - step(0.5, abs(sec-uCue.x)), uCue.y);
  lit = hot(sec) ? 1.0 : lit;
  float warmth = hot(sec) ? 1.0 : uCue.z;
  vec3 light = mix(vec3(1.0), vec3(1.15, 0.97, 0.81), max(0.0, warmth));
  light = mix(light, vec3(0.84, 0.94, 1.1), max(0.0, -warmth));
  // The gas keeps the heart of the house warm unless the moon has the stage.
  vec3 rest = mix(vec3(0.86, 0.93, 1.04), vec3(1.14, 0.98, 0.84), 0.75 * gas * (1.0 - max(0.0, -warmth)));
  col = mix(rest, light, lit);
  L *= (1.15 + 1.25 * lit) * (1.0 + 0.045 * lit * sin(uTime * 1.0472) * uMotion);
  // An additive point cloud has no depth occlusion. Trace the sightline back
  // to the lip of the stage and suppress floor grains hidden below it.
  if (uCue.w > 0.0) {
    float edge = mix(uEye.y, aP.y, clamp((11.5-uEye.z) / max(0.01, aP.z-uEye.z), 0.0, 1.0));
    if (aP.z > 11.5 && aP.z < 39.4 && aP.y <= 1.1)
      L *= mix(1.0, smoothstep(0.96, 1.08, edge), uCue.w);
    if (aP.z < -20.0 || aP.y > 16.5) L *= 1.0 - 0.85 * uCue.w;
  }
  #endif
  // The cutaway: the box fronts and the proscenium keep every grain, the other edges most of them, seats and floors
  // fewer, and the roof, the outer shell and the walls nearest the eye only a trace.
  if (uCut > 0.001) {
    float rr = length(aP.xz - vec2(0.0, -4.0)), keep = kind > 0.5 ? 0.75 : 0.4;
    bool house = aP.z < 10.4 && rr < 15.2;
    bool front = house && rr > 11.0 && rr < 12.9 && aP.y > 1.6 && aP.y < 14.6;
    bool arch = aP.z > 9.8 && aP.z < 11.6 && abs(aP.x) < 7.9 && aP.y < 15.2;
    if (aP.y < 1.2) keep = house && kind > 0.5 ? 0.4 : 0.2;
    if (aP.y > 15.3 || rr > 15.05 && aP.z < 10.4 || aP.z > 10.4 && abs(aP.x) > 15.0 || aP.z < -20.0) keep = 0.08;
    if (aP.x < -7.9 && aP.z > 9.8 && aP.z < 12.0) keep = 0.08;
    if (front || arch) keep = 1.0;
    // The side of the horseshoe towards the eye is cut away, so the seats, the pit and the stage lie open.
    float side = dot((aP.xz - vec2(0.0, -4.0)) / max(rr, 0.01), vec2(-0.53, -0.85));
    if (house && rr > 9.8 && aP.y > 1.2) keep *= 1.0 - 0.96 * smoothstep(0.05, 0.3, side);
    if (aP.z > 39.0) keep *= 0.35;                                    // the dancers' foyer stays behind the stage
    if (aP.z > 12.0 && aP.z < 38.0 && abs(aP.x) < 11.5 && aP.y < 11.6) keep = max(keep, 0.8);   // the wings
    if (abs(seed - 0.37) < 1e-5 && aP.y < 3.0) keep = 0.0;                          // the clef belongs to the pit
    if (kind > 1.5 && keep > 0.1) keep = 1.0;
    if (hot(sec)) keep = max(keep, 0.55);
    float here = step(h1(seed + 13.7), keep);
    L *= mix(1.0, here, uCut);
    // One range of light, as in On watching: warm at the far boxes, white across the arch and the footlights, cool in
    // the depth of the stage. Warm and cool never touch, white always lies between them.
    float far = clamp((aP.z - 10.0) / 28.0, -1.0, 1.0), warm = smoothstep(0.18, 0.75, -far * 1.25), cool = smoothstep(0.2, 0.95, far);
    vec3 skin = mix(mix(vec3(1.0), vec3(1.12, 0.92, 0.74), warm), vec3(0.72, 0.88, 1.12), cool);
    if (keep < 0.1) skin = vec3(0.78);
    col = mix(col, mix(skin, uTint[int(sec + 0.5)] * 1.4, tint * 0.25), uCut);
    L *= mix(1.0, front ? 0.42 : arch ? 1.5 : aP.z > 39.0 ? 0.3 : kind > 1.5 ? 0.3 : 0.55, uCut) * mix(1.0, uDim, uCut);
  }
  // A room is chosen: a front of light crosses it in 0.9 s and dies away by half every 0.26 s.
  if (uHotAge >= 0.0 && hot(sec)) {
    float at = clamp((aP.z + 48.0) / 100.0, 0.0, 1.0) * 0.9;
    L *= 1.0 + 2.4 * step(at, uHotAge) * exp2(-(uHotAge - at) / 0.26);
  }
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
  // The stage shaft stays narrow and soft (2.2, glow 0.35) and only a little amber, so the cloud over the stage at 1440 stays thin.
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
uniform sampler2D uPts, uFogT; uniform vec2 uRes; uniform float uDark, uTime, uDpr, uVig, uCut; uniform vec3 uPaper, uVoid;
out vec4 o;
${FILM}
// Four taps smooth the coarse mips, so a halo has no blocks in it.
vec3 halo(vec2 uv) {
  vec3 s = vec3(0.0); vec2 e = 13.0 * uDpr / uRes;
  for (int i = 0; i < 4; i++) {
    vec2 q = uv + e * (i == 0 ? vec2(1.0, 0.5) : i == 1 ? vec2(-0.5, 1.0) : i == 2 ? vec2(-1.0, -0.5) : vec2(0.5, -1.0));
    s += textureLod(uPts, q, 3.7).rgb * 0.8 + textureLod(uPts, q, 5.6).rgb * 1.8;
  }
  return s * 0.25;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, gap = vec2(4.0, 9.0) * uDpr / uRes;
  vec3 pts = texture(uPts, uv).rgb, fog = vec3(0.0);
  vec2 ft = 1.5 / vec2(textureSize(uFogT, 0));                       // smooths the march's jitter, which the tone curve would show
  for (int i = 0; i < 4; i++) fog += 0.25 * texture(uFogT, uv + ft * vec2(float(i & 1) * 2.0 - 1.0, float(i >> 1) * 2.0 - 1.0)).rgb;
  const vec3 Y = vec3(0.3, 0.55, 0.15);
  float d = dot(pts, Y), t = filmTone(d * 2.6);
  vec3 lit = uVoid + t * mix(vec3(1.0), pts / max(d, 1e-4), 0.75 * (1.0 - 0.6 * t));
  // Light scatters off the grains: warm below, cool above, as on the posters.
  vec3 up = halo(uv + gap), down = halo(uv - gap);
  vec2 z = 1.0 - exp(-1.7 * vec2(dot(up, Y), dot(down, Y)));
  float gas = dot(fog, Y), near = max(smoothstep(0.02, 0.25, gas), smoothstep(-0.35, 0.35, (up.r - up.b) / max(dot(up, Y), 1e-4)));
  z *= vec2(0.25 + 1.45 * near, 1.25 - 1.0 * near);                  // the gas warms what it reaches, the moon keeps the rest
  vec3 air = 0.62 * (WARM * z.x + COOL * z.y) + mix(COOL * 0.5, WARM * 1.5, smoothstep(0.0, 0.35, gas)) * (1.0 - exp(-gas * 1.5));
  // Warm and cool pass through white here too, so no view of the house reads as two colours.
  air = mix(air, vec3(dot(air, Y)), 0.55);
  // Seen whole, the hall glows in the colour of its own grains, faintly.
  vec3 own = up + down; float ow = dot(own, Y);
  vec3 quiet = own / max(ow, 1e-4) * 0.26 * (1.0 - exp(-0.75 * ow));
  #ifdef BALLET
  lit = t * mix(vec3(1.0), pts / max(d, 1e-4), 0.75 * (1.0 - 0.6 * t)) + 0.9 * quiet * (1.0 - min(t, 1.0));
  #else
  lit += (1.0 - 0.84 * min(t, 1.0)) * mix(air, quiet, uCut);
  #endif
  vec3 c = mix(uPaper - min(pts, vec3(1.0)) * 0.85, lit, uDark);
  c *= 1.0 - uVig * uDark * smoothstep(0.4, 1.1, length((uv - 0.5) * vec2(1.0, 0.8)) * 1.6);
  vec3 film = filmGrain(c, gl_FragCoord.xy / uDpr, uTime);
  #ifdef BALLET
  // Grain lives only in the light, and the field runs out into the black of the page on every side.
  film = mix(c, film, smoothstep(0.015, 0.09, dot(c, Y)));
  vec2 rim = smoothstep(vec2(0.0), vec2(0.10, 0.12), uv) * smoothstep(vec2(0.0), vec2(0.10, 0.12), 1.0 - uv);
  film *= rim.x * rim.y;
  #endif
  o = vec4(mix(c, film, uDark), 1.0);
}`;
const GV = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`;



// ---------- Sampling the building into points ----------
function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Each point: x, y, z, seed, group, section, kind. Lines carry most of them (the drawing), surfaces a fine dust,
// the lamps (mirrors, panes, the chandelier, the footlights) the brightest grains. Shuffled, so a prefix is a fair subset.
function samplePoints({ F, L }, N) {
  const R = rng(1841), out = new Float32Array(N * 7);
  let n = 0;
  const put = (x, y, z, g, kind, seed = R()) => { if (n >= N) return; const o = n * 7; out.set([x, y, z, seed, g, secOf(x, y, z), kind], o); n++; };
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
  const nClef = CLEF_PTS.length, nLamp = Math.round(N * 0.03), nLine = Math.round(N * 0.62) - nClef, nTri = N - nLamp - nLine - nClef;
  // the clef keeps all its grains on every tier, so the glyph reads whole; one seed: they breathe together
  for (const p of CLEF_PTS) put(p[0], p[1], p[2], 0.55, 1, 0.37);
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
  for (let i = n - 1; i > nClef; i--) {             // Fisher-Yates over whole points; the clef stays in front, whole in every prefix
    const j = nClef + Math.floor(R() * (i - nClef + 1)), a = i * 7, b = j * 7;
    for (let k = 0; k < 7; k++) { const t = out[a + k]; out[a + k] = out[b + k]; out[b + k] = t; }
  }
  return { data: out, count: n };
}


// The book on the Archive table (D3): the old drawn cover after a 1959 poster is gone. Until the real print arrives in
// js/media.js (MEDIA.archive, factId 'book'), the slot is a plain paper cover with a thin ink rule.
const BOOK_PLAIN = '<span class="bk-plain" aria-hidden="true"></span>';


// Ballet 101 (ballet-101.html) walks the same hall as an evening: no rooms, no picking, the camera flown step by step.
// One direction of view for every step (high over the street corner, the whole building in frame), so a step slides the
// eye along the hall to its room instead of flying through walls.
const TOUR_OFF = [-50, 48, -60];
const TOUR_RISE = 0.45;   // halfway up: the plan's lines still drawn, the points already standing (the legible moment of the rise)
const TOUR = Object.fromEntries(Object.entries({
  rue: [[0, 4, -36], 27], auditorium: [[0, 5, -4], 28], pit: [[0, 2, 7], 29], act1: [[0, 4, 18], 28],
  backstage: [[0, 14, 25], 26], act2: [[0, 4, 32], 28], foyer: [[0, 4, 45], 28], bows: [[0, 6, 4], 23],
  house: [[0, 6, 4], 38],   // the whole house at the end of the evening, every room in view
}).map(([k, [t, f]]) => [k, { e: t.map((v, i) => v + TOUR_OFF[i]), t, f, fog: 0.004 }]));
export function initPeletier({ isLight, isReduced, onVisit, onBook, onNavigate, tour = false, ballet = false }) {
  const guided = tour && ballet;
  let cue = null;
  const root = $('peletier'), cv = $('pel-canvas'), veil = root.querySelector('.pel-veil');
  const tagBox = root.querySelector('.pel-tags'), list = root.querySelector('.pel-rooms');
  let gl = null, PP, UP = {}, PZ, PL, UL = {}, PFg, UF = {}, PC, UC = {}, vaP, vaL, nL = 0, built = 0, nDraw = 0, D = null;
  let tw = 0, th = 0, fbP = null, txP = null, fbF = null, txF = null, fmt = null, fresh = true, points = null;
  let phase = 'hall', rise = 0, fly = 0, stream = 0, cam = null, anim = null, raf = 0, need = true, hot = null, VP = null, basis = null;
  const stir = stirrer();
  let level = 2, time = 0, hotAt = 0, drewAt = 0;
  const stats = { last: 0, drop: 0, dts: [] };
  const calm = () => isLight() || isReduced();
  const portrait = () => innerHeight > innerWidth * 1.05;
  const coarse = matchMedia('(pointer: coarse)');
  const tintArr = new Float32Array(27); SEC.forEach((k, i) => { if (k) tintArr.set(hex(TINT[k]), i * 3); });

  // Only the interactive hall needs labels. The tours have their own captions.
  const SVG = 'http://www.w3.org/2000/svg', leads = document.createElementNS(SVG, 'svg');
  leads.setAttribute('class', 'pel-leads'); tagBox.appendChild(leads);
  const tags = tour ? [] : TAGS.map(([text, p, room, lp]) => {
    const el = document.createElement('button');
    el.className = 'pel-tag room lead'; el.textContent = text;
    el.type = 'button'; el.tabIndex = -1; el.dataset.room = room; el.style.setProperty('--t', `var(--tint-${room})`);
    tagBox.appendChild(el);
    const ln = document.createElementNS(SVG, 'line'), dot = document.createElementNS(SVG, 'circle');
    dot.setAttribute('r', '2'); leads.append(ln, dot);
    return { el, p, room, lp, ln, dot };
  });
  list.querySelectorAll('[data-room]').forEach((b) => b.style.setProperty('--t', `var(--tint-${b.dataset.room})`));
  // The book on the Archive table: a closed cover standing on the table (a slot for the real print, see BOOK_PLAIN).
  const BOOK = [-18.3, 9.75, -26.65], bookTag = document.createElement('button');
  bookTag.type = 'button'; bookTag.tabIndex = -1; bookTag.className = 'pel-tag room pel-booktag'; bookTag.setAttribute('aria-label', 'Open the book');
  bookTag.innerHTML = BOOK_PLAIN;
  bookTag.addEventListener('click', (e) => { e.stopPropagation(); if (onBook) onBook(root.querySelector('.pel-book')); });
  tagBox.appendChild(bookTag);

  // ---------- The three reading rooms, built from SECTIONS (js/sections.js) ----------
  const secPanels = {};
  // D3: room figures from js/media.js (D2): MEDIA[room] = [{ factId | index, src, alt, caption, credit, ref }].
  // A spread shows the entry whose factId matches the spread's id or whose index matches its position; none, no figure.
  let MEDIA = null;
  if (!tour) import('./media.js').then((m) => {
    MEDIA = m.MEDIA || m.default || null; Object.keys(secPanels).forEach((k) => renderSec(k));
    const bk = MEDIA && Array.isArray(MEDIA.archive) && MEDIA.archive.find((x) => x && x.factId === 'book' && x.src);
    if (bk) { const im = new Image(); im.loading = 'lazy'; im.src = bk.src; im.alt = ''; im.decoding = 'async'; bookTag.replaceChildren(im); }
  }).catch(() => {});
  function mediaFor(k, sp, i) {
    const list = MEDIA && Array.isArray(MEDIA[k]) ? MEDIA[k] : [];
    return list.find((x) => x && x.src && ((sp.id != null && x.factId === sp.id) || x.index === i)) || null;
  }
  function paintFig(P, k, sp) {
    let fig = P.el.querySelector('.pel-fig');
    if (!fig) {
      fig = document.createElement('figure'); fig.className = 'pel-fig'; fig.hidden = true;
      fig.innerHTML = '<div class="fr"><img alt=""><img alt=""></div><figcaption></figcaption>';
      P.el.querySelector('.pel-sp').before(fig);
    }
    const m = mediaFor(k, sp, P.i);
    if (!m) { fig.hidden = true; return; }
    const [a, b] = fig.querySelectorAll('img'), cur = a.classList.contains('on') ? a : b, nxt = cur === a ? b : a;
    fig.querySelector('figcaption').textContent = [m.caption, m.credit].filter(Boolean).join('. ');
    if (cur.getAttribute('src') === m.src && cur.classList.contains('on')) { fig.hidden = false; return; }
    nxt.alt = m.alt || ''; cur.alt = '';
    nxt.onload = () => { nxt.classList.add('on'); cur.classList.remove('on'); };
    nxt.src = m.src; fig.hidden = false;
  }
  const getShellAudio = () => {
    try { return window.parent && window.parent !== window && window.parent.WVShellAudio ? window.parent.WVShellAudio : null; }
    catch (e) { return null; }
  };
  const getSiteVol = (sh) => {
    if (sh && typeof sh.getSiteVolume === 'function') return sh.getSiteVolume();
    try { const v = parseFloat(localStorage.getItem('wv-nav-vol')); if (v >= 0 && v <= 1) return v; } catch (e) { /* storage unavailable */ }
    return 0.35;
  };
  const pitScale = () => (matchMedia('(pointer: coarse), (max-width: 720px)').matches ? 0.7 : 1.0);
  const pauseGramophone = (sh) => { if (sh && sh.player && sh.player.isPlaying()) sh.player.pause(); };
  const isPitMuted = (sh) => {
    if (sh) return sh.getMuted();
    const sw = document.getElementById('snd') || document.querySelector('.wv-spk');
    return !sw || sw.getAttribute('aria-pressed') !== 'true';
  };
  for (const k of tour ? [] : Object.keys(SEC_NAME)) {
    const s = document.createElement('section');
    s.id = `pel-${k}`; s.className = 'pel-room pel-sec'; s.hidden = true; s.setAttribute('aria-labelledby', `pel-${k}-h`);
    s.style.setProperty('--t', `var(--tint-${k})`);
    s.innerHTML = `<h3 id="pel-${k}-h" tabindex="-1"></h3>` + '<nav class="pel-sec-nav" aria-label="Pages"><button type="button" data-step="-1">Previous</button><span class="pel-pos"></span><button type="button" data-step="1">Next</button></nav>' + `<p class="pel-word"></p><div class="pel-sp" aria-live="polite"></div>`
      + (k === 'pit' ? `<div class="pel-motifs" hidden><p class="pel-motifs-h">${PIT_UI.listenH}</p><p class="pel-gnote">${PIT_UI.listenQ}</p><div class="pel-themes">${MOTIFS.map(([m, t]) => `<button type="button" data-motif="${m}" aria-pressed="false"><span class="pm-ico" aria-hidden="true"><i></i><i></i><i></i></span><span class="pm-t">${t}</span></button>`).join('')}</div>`
        + '</div>' : '')
      + '<button type="button" class="pel-back">Back to&nbsp;the&nbsp;hall</button>'
      + `<a class="pel-nextroom" href="#${NEXT_ROOM[k][0]}">Next room: ${NEXT_ROOM[k][1]}&nbsp;→</a>`;
    root.insertBefore(s, veil);
    secPanels[k] = { el: s, data: null, i: 0 };
    s.querySelector('h3').textContent = SEC_NAME[k];
    s.addEventListener('click', (e) => {
      const st = e.target.closest('[data-step]');
      if (st) { const P = secPanels[k], n = P.data ? P.data.spreads.length : 1; P.i = +st.dataset.step > 0 && P.i === n - 1 ? 0 : Math.max(0, Math.min(n - 1, P.i + +st.dataset.step)); turnT = P.i * TURN * (P.i % 2 ? 1 : -0.6); invalidate(); renderSec(k); P.el.scrollTo({ top: 0, behavior: isReduced() ? 'auto' : 'smooth' }); return; }
      const mo = e.target.closest('[data-motif]');
      if (mo) {
        const sh = getShellAudio();
        pauseGramophone(sh);
        if (isPitMuted(sh)) {
          let out = s.querySelector('.pel-motif-res');
          if (!out) { out = document.createElement('p'); out.className = 'pel-motif-res pel-gnote'; out.setAttribute('aria-live', 'polite'); s.querySelector('.pel-themes').after(out); }
          silentMsg(out, () => mo.click());
          return;
        }
        const runMotif = (Snd) => {
          if (!Snd || typeof Snd.playMotif !== 'function') return;
          Snd.volume(getSiteVol(sh) * pitScale());
          const out = s.querySelector('.pel-motif-res'); if (out) out.textContent = '';
          s.querySelectorAll('[data-motif]').forEach((b) => b.setAttribute('aria-pressed', String(b === mo)));
          Promise.resolve(Snd.playMotif(mo.dataset.motif)).then((sec) => setTimeout(() => mo.setAttribute('aria-pressed', 'false'), (+sec || 0) * 1000));
        };
        const S0 = getSound();
        if (S0) runMotif(S0);
        else loadSound().then(({ Sound: S }) => runMotif(S), () => {});
        return;
      }
      const tc = e.target.closest('[data-toc]');
      if (tc) { const t = s.querySelector(`#pel-${k}-${tc.dataset.toc}`); if (t) t.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' }); return; }
      if (e.target.closest('[data-find]')) { findStart(s); return; }
      const pk = e.target.closest('[data-pick]');
      if (pk && !pk.disabled) findPick(s, +pk.dataset.pick);
    });
  }
  // Sound is off: say so, with a button that turns it on (the same switch as at the top) and tries again.
  function silentMsg(res, retry) {
    res.textContent = `${PIT_UI.silent} `;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pel-snd-on'; b.textContent = PIT_UI.soundOn;
    b.addEventListener('click', () => {
      const sh = getShellAudio();
      if (sh && sh.getMuted()) sh.setMuted(false);
      else {
        const sw = document.getElementById('snd') || document.querySelector('.wv-spk');
        if (sw && sw.getAttribute('aria-pressed') !== 'true') sw.click();
      }
      res.textContent = ''; setTimeout(retry, 150);
    });
    res.append(b);
  }
  // The Wilis theme finder: three phrases in a shuffled order, then one tap. No score; the answer goes on the card.
  let findOrder = null, finding = false;
  async function findStart(s) {
    if (finding) return;
    const sh = getShellAudio();
    pauseGramophone(sh);
    if (isPitMuted(sh)) { silentMsg(s.querySelector('.pel-fres'), () => findStart(s)); return; }
    let Snd = getSound();
    if (!Snd) {
      try { ({ Sound: Snd } = await loadSound()); } catch (e) { return; }
    }
    if (!Snd || !Snd.playMotif) return;
    Snd.volume(getSiteVol(sh) * pitScale());
    finding = true; findOrder = ['giselle', 'love', 'wilis'].sort(() => Math.random() - 0.5);
    const opts = [...s.querySelectorAll('[data-pick]')], res = s.querySelector('.pel-fres'), start = s.querySelector('[data-find]');
    opts.forEach((b) => { b.disabled = true; b.setAttribute('aria-pressed', 'false'); }); res.textContent = ''; start.disabled = true;
    let silent = false;
    for (let i = 0; i < 3; i++) {
      if (s.hidden) break;
      opts[i].setAttribute('aria-pressed', 'true');
      const sec = await Promise.resolve(Snd.playMotif(findOrder[i], { short: true }));
      opts[i].setAttribute('aria-pressed', 'false');
      if (!sec) { silent = true; break; }
      await new Promise((r) => setTimeout(r, 400));
    }
    start.disabled = false; finding = false;
    if (silent) { silentMsg(res, () => findStart(s)); return; }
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
  // A phone: the whole room as one page, every spread in turn, a row of its headings to jump along (css .pel-room.stack).
  function renderStack(k) {
    const P = secPanels[k], d = P.data, box = P.el.querySelector('.pel-sp');
    P.el.classList.add('stack');
    P.el.querySelector('.pel-sec-nav').hidden = true;
    const one = P.el.querySelector('.pel-fig'); if (one) one.hidden = true;
    box.textContent = '';
    const heads = d.spreads.map((sp, i) => [sp.h, i]).filter(([h]) => h);
    if (heads.length > 1) {
      const toc = document.createElement('ol'); toc.className = 'pel-toc'; toc.setAttribute('aria-label', 'In this room');
      for (const [h, i] of heads) { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.dataset.toc = i; b.textContent = h; li.appendChild(b); toc.appendChild(li); }
      box.appendChild(toc);
    }
    d.spreads.forEach((sp, i) => {
      const sec = document.createElement('section'); sec.className = 'pel-st'; sec.id = `pel-${k}-${i}`;
      if (sp.h) { const h = document.createElement('h4'); h.textContent = sp.h; sec.appendChild(h); }
      const m = mediaFor(k, sp, i);
      if (m) {
        const f = document.createElement('figure'), im = new Image(), cap = document.createElement('figcaption');
        f.className = 'pel-stfig'; im.loading = 'lazy'; im.decoding = 'async'; im.alt = m.alt || ''; im.src = m.src;
        cap.textContent = [m.caption, m.credit].filter(Boolean).join('. '); f.append(im, cap); sec.appendChild(f);
      }
      const paras = Array.isArray(sp.body) ? sp.body : String(sp.body || '').split(/\n\s*\n/);
      for (const t of paras) if (t.trim()) { const p = document.createElement('p'); p.textContent = t.trim(); sec.appendChild(p); }
      if (sp.sources && sp.sources.length) {
        const ul = document.createElement('ul'); ul.className = 'pel-srcs';
        for (const so of sp.sources) { const li = document.createElement('li'), a = document.createElement('a'); a.href = so.u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = `${so.t} ↗`; li.appendChild(a); ul.appendChild(li); }
        sec.appendChild(ul);
      }
      box.appendChild(sec);
    });
    if (!P.spy) {   // the heading of the spread in view is the one marked in the row
      P.spy = () => {
        const row = P.el.querySelector('.pel-toc'); if (!row) return;
        const edge = row.getBoundingClientRect().bottom + 8; let cur = null;
        for (const b of row.querySelectorAll('[data-toc]')) { const t = P.el.querySelector(`#pel-${k}-${b.dataset.toc}`); if (t && t.getBoundingClientRect().top <= edge) cur = b; }
        if (!cur) cur = row.querySelector('[data-toc]');
        for (const b of row.querySelectorAll('[data-toc]')) b.setAttribute('aria-current', String(b === cur));
        if (cur && cur.dataset.on !== '1') { row.querySelectorAll('[data-on]').forEach((b) => delete b.dataset.on); cur.dataset.on = '1'; row.scrollTo({ left: cur.offsetLeft - 16, behavior: isReduced() ? 'auto' : 'smooth' }); }
      };
      P.el.addEventListener('scroll', P.spy, { passive: true });
    }
    P.spy();
  }
  STACK.addEventListener('change', () => Object.keys(secPanels).forEach((k) => renderSec(k)));
  function renderSec(k) {
    const P = secPanels[k], d = P.data; if (P.el.hidden || !d) return;
    if (STACK.matches) { renderStack(k); return; }
    P.el.classList.remove('stack');
    const sp = d.spreads[P.i] || {}, box = P.el.querySelector('.pel-sp'), n = d.spreads.length;
    box.textContent = '';
    if (sp.h) { const h = document.createElement('h4'); h.textContent = sp.h; box.appendChild(h); }
    const paras = Array.isArray(sp.body) ? sp.body : String(sp.body || '').split(/\n\s*\n/);
    for (const t of paras) if (t.trim()) { const p = document.createElement('p'); p.textContent = t.trim(); box.appendChild(p); }
    paintFig(P, k, sp);
    if (sp.sources && sp.sources.length) {
      const ul = document.createElement('ul'); ul.className = 'pel-srcs';
      for (const s of sp.sources) { const li = document.createElement('li'), a = document.createElement('a'); a.href = s.u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = `${s.t} ↗`; li.appendChild(a); ul.appendChild(li); }
      box.appendChild(ul);
    }
    const nav = P.el.querySelector('.pel-sec-nav'); nav.hidden = n < 2;
    nav.querySelector('.pel-pos').textContent = `${P.i + 1} of ${n}`;
    nav.querySelector('[data-step="-1"]').disabled = P.i === 0; nav.querySelector('[data-step="1"]').textContent = P.i === n - 1 ? 'Start over' : 'Next';
  }
  let sections, lighting;
  function showSection(k, panel) {
    // The Auditorium has its own page. Only fetch the other rooms' text on entry.
    if (!sections) {
      sections = import('./sections.js').then(({ SECTIONS }) => {
        for (const [key, section] of Object.entries(secPanels)) {
          section.data = SECTIONS.find(s => s.id === (key === 'rue' ? 'street' : key));
          const title = section.data?.title || SEC_NAME[key];
          const subtitle = section.el.querySelector('p.pel-word');
          // The room label uses a nonbreaking space where the data uses a space.
          if (title.replace(/\s/g, ' ') === SEC_NAME[key].replace(/\s/g, ' ')) {
            const heading = section.el.querySelector('h3');
            heading.classList.add('pel-word');
            heading.textContent = title;
            subtitle.remove();
          } else {
            subtitle.textContent = title;
          }
          renderSec(key);
        }
      }).catch(() => {
        sections = null;
        panel.querySelector('.pel-sp').textContent = 'Could not load this room. Reopen it to try again.';
      });
    }
    renderSec(k);
    if (k === 'backstage') {
      lighting ??= import('./light.js').then(m => m.initLighting(panel)).catch(() => { lighting = null; });
    }
  }
  // Relight: light.js asks for an act's tint on the Backstage points; it eases over 0.9 s, at once under reduced motion.
  const BASE_BK = TINT.backstage, toHex = (c) => '#' + c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  let relit = null;
  addEventListener('wv:light', (e) => {
    const to = hex((e.detail && e.detail.tint) || BASE_BK), from = hex(TINT.backstage);
    relit = { from, to, t0: performance.now(), dur: isReduced() ? 0 : 900 }; invalidate();
  });

  function initGL() {
    gl = cv.getContext('webgl2', { antialias: true, alpha: false, depth: false });
    if (!gl) { root.classList.add('nogl'); return; }
    const prog = (vs, fs, names) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, guided ? src.replace('#version 300 es', '#version 300 es\n#define BALLET') : src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; names.forEach((n) => { u[n] = gl.getUniformLocation(p, n); });
      return [p, u];
    };
    [PP, UP] = prog(PV, PF, ['uVP', 'uEye', 'uTint', 'uTime', 'uRise', 'uFly', 'uStream', 'uMotion', 'uSize', 'uFog', 'uHot', 'uRoom', 'uGather', 'uStir', 'uCut', 'uHotAge', 'uDim', 'uCue']);
    [PZ] = prog(GV, ZF, []);
    [PL, UL] = prog(LV, LF, ['uVP', 'uRise', 'uInk']);
    [PFg, UF] = prog(GV, FG, ['uRes', 'uK', 'uS', 'uEye', 'uFw', 'uR', 'uU', 'uGlowP', 'uGlowC', 'uRoomP', 'uRoomC', 'uTime', 'uSteps', 'uRise', 'uGlowR', 'uRoomR']);
    [PC, UC] = prog(GV, CF, ['uPts', 'uFogT', 'uRes', 'uDark', 'uTime', 'uDpr', 'uVig', 'uCut', 'uPaper', 'uVoid']);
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
    level = tierFor();
    const want = TIERS[level];
    if (want > built) {
      const { data, count } = samplePoints(D, want);
      gl.bindVertexArray(vaP);
      points ??= gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, points); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
      built = count;
    }
    gl.bindVertexArray(null);
    nDraw = Math.min(built, want);
  }

  // The hall view sits beside the rooms list: right of its column on a wide screen, above the sheet on a phone.
  function hubKey() {
    const r = list.parentElement.getBoundingClientRect();
    if (portrait()) return { ...HUB_P, sy: r.height ? Math.min(0.5, (innerHeight - r.top) / innerHeight) : 0 };
    return { ...HUB, sx: r.width ? Math.min(0.5, r.right / innerWidth) : 0 };
  }
  // In a room the view moves aside for the panel: between the list and the panel on a wide screen, above it on a phone.
  function roomShift(name) {
    if (STACK.matches) return { sx: 0, sy: 1 - BAND };   // the room's part of the hall in the band over the page
    if (portrait()) return { sx: 0, sy: 0.4 };
    const W = innerWidth, g = parseFloat(getComputedStyle(root).getPropertyValue('--g')) || 40, L = list.parentElement.getBoundingClientRect().right;
    const col = (W - 2 * g - 11 * 24) / 12, P = W - g - (3 * col + 48);   // the panel takes grid columns 10 to 12 (css .pel-room)
    return { sx: (L + P) / W - 1, sy: 0 };
  }
  const keysFor = (name) => {
    const k = STACK.matches && TOP[name] ? [hubKey(), TOP[name]] : PATHS[name].map((key) => (key === HUB ? hubKey() : key));
    const last = k[k.length - 1];
    if (last.room) k[k.length - 1] = { ...last, ...roomShift(name) };
    return k;
  };

  const TURN = 0;   // a page turn leaves the camera still (the swing read as motion for its own sake)
  let turnT = 0, turnV = 0, tiltT = 0, tiltV = 0, hand = false, frameT = null, frameV = null, riseT = null, gather = 1;
  // Tilt: the eye climbs or sinks round the target, from almost level to almost straight above.
  function tilt(c, a) {
    if (!a) return c;
    const d = sub(c.e, c.t), hl = Math.hypot(d[0], d[2]) || 1e-6, R = Math.hypot(hl, d[1]);
    const el = Math.min(1.45, Math.max(0.06, Math.atan2(d[1], hl) + a)), k = (R * Math.cos(el)) / hl;
    return { ...c, e: [c.t[0] + d[0] * k, c.t[1] + R * Math.sin(el), c.t[2] + d[2] * k] };
  }
  function orbit(c, a) {
    if (!a) return c;
    const d = sub(c.e, c.t), cs = Math.cos(a), sn = Math.sin(a);
    return { ...c, e: [c.t[0] + d[0] * cs + d[2] * sn, c.e[1] + Math.sin(a * 2.3) * 0.4, c.t[2] - d[0] * sn + d[2] * cs] };
  }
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
    txP = tex(w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); fbP = fbo(txP);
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
    // A page turn moves the room a little: the camera swings round its target by TURN per page and eases there.
    const tq = guided || isReduced() ? 1 : hand ? 0.25 : 0.05;   // in the hand the house follows the fingers closely
    turnV += (turnT - turnV) * tq; if (Math.abs(turnT - turnV) > 1e-4) invalidate();
    tiltV += (tiltT - tiltV) * tq; if (Math.abs(tiltT - tiltV) > 1e-4) invalidate();
    let c = tilt(orbit(cam, turnV), tiltV);
    if (tour && frameT) {   // the evening: the hall framed in its own field of the page, clear of the text
      const q = guided || isReduced() ? 1 : 0.06;
      for (const k of ['sx', 'sy', 'k']) { frameV[k] += (frameT[k] - frameV[k]) * q; if (Math.abs(frameT[k] - frameV[k]) > 1e-4) invalidate(); }
      if (riseT != null) { rise += (riseT - rise) * q; if (Math.abs(riseT - rise) > 1e-4) invalidate(); }
      c = { ...c, sx: frameV.sx, sy: frameV.sy, f: (Math.atan(Math.tan((c.f * Math.PI) / 360) / frameV.k) * 360) / Math.PI };
    }
    if (guided && cue) {
      // The room offsets are relative to a high external camera. Lower the
      // eye to just below the floor at the end of the seating descent.
      if (cue.sight) {
        const e = [...c.e];
        e[1] = lerp(e[1], 0.55, cue.sight);
        c = { ...c, e };
      }
      c = cue.flight ? flight(w / h) : fitTour(c, w / h);
    }
    const m = matrices(c, w / h); VP = m.M; basis = m;
    const dark = guided || (tour && !isLight()) ? 1 : sm(0.04, 0.4, rise), still = isReduced() || isLight() || !fmt.hdr;
    // 1. Points: the last frames fade (a long exposure while the camera moves), the new ones are added on top.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbP); gl.viewport(0, 0, w, h);
    const at = performance.now(), decay = still || fresh ? 0 : guided ? 0.66 : anim ? 0.86 : cam.cut ? Math.exp(-(at - drewAt) / 90) : 0.5;   // turned by hand, the hall trails for 90 ms
    drewAt = at;
    gl.bindVertexArray(null);
    if (decay > 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA); gl.blendColor(0, 0, 0, decay); gl.useProgram(PZ); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    fresh = false;
    if (rise > 0.001) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(PP);
      gl.uniformMatrix4fv(UP.uVP, false, VP); gl.uniform3fv(UP.uEye, guided ? c.e : cam.e); gl.uniform3fv(UP.uTint, tintArr);
      if (guided && cue) gl.uniform4f(UP.uCue, SEC.indexOf(cue.other), cue.blend, cue.warmth, cue.sight);
      gl.uniform1f(UP.uTime, time); gl.uniform1f(UP.uGather, gather); gl.uniform1f(UP.uRise, rise); gl.uniform1f(UP.uFly, fly); gl.uniform1f(UP.uStream, stream);
      gl.uniform1f(UP.uMotion, isReduced() ? 0 : 1); gl.uniform1f(UP.uFog, cam.fog); gl.uniform1f(UP.uCut, cam.cut || 0); gl.uniform1f(UP.uDim, portrait() ? 0.5 : 1);   // a small hall packs its grains closer
      gl.uniform1f(UP.uHotAge, hot && !guided && !isReduced() ? (performance.now() - hotAt) / 1000 : -1); gl.uniform1f(UP.uStir, guided || isReduced() ? 0 : stir(performance.now()));
      // Size in pixels at one unit away, scaled to the screen; fewer points get a little more size each.
      gl.uniform1f(UP.uSize, (guided ? Math.sqrt(h * w) / (still ? 420 : 600) : h / 900) * 26 * Math.sqrt(TIERS[2] / Math.max(nDraw, 1)) * 0.55 * lerp(1, Math.hypot(...sub(cam.e, cam.t)) / 34, cam.cut || 0));
      gl.uniform1f(UP.uHot, hot ? SEC.indexOf(hot) : -1); gl.uniform1f(UP.uRoom, phase === 'room' && room ? SEC.indexOf(room) : -1);
      gl.bindVertexArray(vaP); gl.drawArrays(gl.POINTS, 0, nDraw);
      gl.bindVertexArray(null);
    }
    gl.disable(gl.BLEND);
    // 2. Fog, at reduced size.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbF); gl.viewport(0, 0, fw, fh);
    if (!guided && rise > 0.01) {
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
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, txP); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, txF);
    gl.uniform1i(UC.uPts, 0); gl.uniform1i(UC.uFogT, 1); gl.uniform2f(UC.uRes, w, h);
    gl.uniform1f(UC.uDark, dark); gl.uniform1f(UC.uCut, cam.cut || 0); gl.uniform1f(UC.uTime, isReduced() ? 0 : time); gl.uniform1f(UC.uDpr, w / Math.max(1, cv.clientWidth)); gl.uniform1f(UC.uVig, portrait() ? 0.3 : 0.5);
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
  // The labels step aside from earlier ones and leave the room list clear.
  function placeTags() {
    if (tour) return;
    const W = innerWidth, H = innerHeight, show = anim ? null : phase, M = VP, placed = [];
    const proj = (p) => { const x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [((x / w) * 0.5 + 0.5) * W, (0.5 - (y / w) * 0.5) * H, w]; };
    const col = list.parentElement.getBoundingClientRect(), pt = portrait();
    let x0 = 8, x1 = W - 8, y0 = 8, y1 = H - 8;
    if (!col.height) { const link = root.querySelector('.pel-contents'); if (link?.offsetHeight) y1 = link.getBoundingClientRect().top - 8; }
    else if (pt) y1 = Math.min(y1, col.top - 8); else x0 = Math.max(x0, col.right + 12);
    // The hall's own title and text stay clear: a name that would land on them steps past them, on its own row.
    const keep = [];
    const title = $('pel-title');
    for (const e of [title, title?.nextElementSibling]) {
      if (!e?.offsetParent || +getComputedStyle(e).opacity < 0.05) continue;
      const r = e.getBoundingClientRect();
      if (r.width) keep.push(r);
    }
    for (const t of tags) {
      let vis = show === 'hall' && M && t.el.offsetWidth > 0;
      if (vis) {
        const a = proj(t.p), l = proj(t.lp), hw = t.el.offsetWidth / 2, hh = t.el.offsetHeight / 2;
        let sx = Math.min(Math.max(l[0], x0 + hw), x1 - hw), sy = Math.min(Math.max(l[1], y0 + hh), y1 - hh);
        for (const r of keep) if (sx + hw > r.left - 12 && sx - hw < r.right + 12 && sy + hh > r.top - 8 && sy - hh < r.bottom + 8) { if (pt) sy = r.bottom + hh + 12; else sx = r.right + hw + 12; }
        for (let pass = 0; pass < 3; pass++) for (const q of placed) {
          if (Math.abs(sx - q.x) < hw + q.hw + 6 && Math.abs(sy - q.y) < hh + q.hh + 4) {
            sy = sy >= q.y ? q.y + q.hh + hh + 4 : q.y - q.hh - hh - 4;
          }
        }
        vis = a[2] > 0.5 && l[2] > 0.5 && sx - hw >= x0 - 1 && sx + hw <= x1 + 1 && sy - hh >= y0 - 1 && sy + hh <= y1 + 1 && sx > 8 && sx < W - 8;
        if (vis) { t.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`; placed.push({ x: sx, y: sy, hw, hh }); }
        if (vis) {
          // The leader stops just short of the name, so it never runs through the letters.
          const dx = a[0] - sx, dy = a[1] - sy, k = Math.min(dx ? (hw + 5) / Math.abs(dx) : Infinity, dy ? (hh + 4) / Math.abs(dy) : Infinity), ex = k < 1 ? sx + dx * k : a[0], ey = k < 1 ? sy + dy * k : a[1];
          t.ln.setAttribute('x1', a[0].toFixed(1)); t.ln.setAttribute('y1', a[1].toFixed(1)); t.ln.setAttribute('x2', ex.toFixed(1)); t.ln.setAttribute('y2', ey.toFixed(1));
          t.dot.setAttribute('cx', a[0].toFixed(1)); t.dot.setAttribute('cy', a[1].toFixed(1));
        }
      }
      t.el.classList.toggle('on', !!vis);
      t.el.tabIndex = vis ? 0 : -1;
      t.el.classList.toggle('hot', t.room === hot);
      t.ln.classList.toggle('on', !!vis); t.dot.classList.toggle('on', !!vis);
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
    const avg = s.dts.reduce((a, b) => a + b, 0) / s.dts.length;
    if (avg > (safari ? 19 : 24) && level > 0 && now - s.drop > 2500 && !document.hidden) {
      s.drop = now; level--; nDraw = Math.min(built, TIERS[level]); s.dts.length = 0; invalidate();
    }
  }
  let odd = false;
  // The static hall sleeps between layout changes. The tour can also pause off screen.
  let active = false;
  function invalidate() {
    need = true;
    if (!raf && active && !root.hidden) raf = requestAnimationFrame(loop);
  }
  addEventListener('wv:covered', invalidate);
  function refreshTier() {
    if (gl) upload();
    root.classList.toggle('calm', calm());
    invalidate();
  }
  if (tour) addEventListener('wv:tier-change', refreshTier);
  function loop(now) {
    raf = 0;
    if (document.documentElement.hasAttribute('data-wv-covered')) { stats.last = 0; return; }
    let moved = false;
    if (anim) {
      const a = anim, k = Math.min(1, (now - a.t0) / (a.dur * 1000)), u = ease(k), uu = a.rev ? 1 - u : u;
      cam = sample(a.keys, uu); a.onU && a.onU(uu); need = true; moved = true;
      if (k >= 1) { anim = null; a.done && a.done(); }
      if (!anim && queued) { const q = queued; queued = null; go(q); }   // a room tapped mid-flight
    }
    if (relit) {
      const k = relit.dur ? Math.min(1, (now - relit.t0) / relit.dur) : 1, u = ease(k), c = relit.from.map((v, i) => lerp(v, relit.to[i], u));
      TINT.backstage = toHex(c); tintArr.set(c, SEC.indexOf('backstage') * 3); need = true;
      if (k >= 1) relit = null;
    }
    const timeline = !tour && room === 'backstage' && secPanels.backstage.el.classList.contains('lt-away');
    const live = !!gl && !cue?.hold && !timeline && !isReduced() && rise > 0.001;            // the dust breathes: draw every frame (every other on Light)
    odd = !odd;
    if (need || (live && (level > 0 || odd))) { const tagged = need; need = false; if (!cue?.hold) time = now / 1000; draw(); if (tagged || moved) placeTags(); }
    if (live) adapt(now);
    else stats.last = 0;
    if (!raf && active && (live || need || anim || relit)) raf = requestAnimationFrame(loop);
  }
  function play(name, { rev = false, onU, done } = {}) {
    anim = { keys: keysFor(name), dur: DUR[name], t0: performance.now(), rev, onU, done };
    setPhase('fly');
  }
  // Light and reduced motion: a short crossfade through the paper instead of a flight.
  function dissolve(fn) {
    veil.classList.add('on');
    setTimeout(() => { fn(); invalidate(); fresh = true; requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.remove('on'))); }, 360);
  }
  function setPhase(p) {
    phase = p; root.dataset.phase = p; invalidate();
    if (p === 'hall' || p === 'room') root.classList.add('risen');
  }
  function current(k) { list.querySelectorAll('[data-room]').forEach((b) => { if (b.dataset.room === k) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); }); }

  function atHall() { rise = 1; fly = 0; stream = 0; setPhase('hall'); root.classList.add('up'); cam = hubKey(); current(null); if (onVisit) onVisit('hall'); }
  // Focus moves here by itself on arrival: no ring until the visitor uses the keyboard.
  const focusList = () => {
    root.classList.add('quiet-focus');
    addEventListener('keydown', () => root.classList.remove('quiet-focus'), { once: true });
    (root.querySelector('.pel-contents') || list.querySelector('button')).focus({ preventScroll: true });
  };

  function showPanel(k, on) {
    const panel = $(`pel-${k}`);
    if (!panel) return;
    panel.hidden = !on; turnT = 0; tiltT = 0; hand = false;
    if (on && secPanels[k]) showSection(k, panel);
    if (on) {
      panel.querySelectorAll('img[data-src]').forEach((img) => { img.src = img.dataset.src; img.removeAttribute('data-src'); });   // lazy: plates load on the first visit
      const mo = panel.querySelector('.pel-motifs'); if (mo) mo.hidden = false;
    } else if (k === 'pit' && typeof Sound !== 'undefined' && Sound.stopMotif) {
      Sound.stopMotif();
      Sound.volume(getSiteVol(getShellAudio()));
    }
    if (on) {
      const h = panel.querySelector('h3');
      if (h) h.focus({ preventScroll: true });
    }
  }
  let room = null, queued = null;
  function go(k) {
    if (k === 'act1' || k === 'act2') { location.href = `theatre.html#scene-${k === 'act1' ? 1 : 8}`; return; }   // the acts live in the black theatre now
    if (k === 'auditorium') { location.href = 'auditorium.html'; return; }
    if (anim) { queued = k; skip(); return; }   // never swallow a tap made mid-flight: finish the flight, then go
    if (phase === 'room') { if (room === k) return; back(() => go(k)); return; }
    room = k; current(k);
    const arrive = () => { stream = 0; setPhase('room'); showPanel(k, true); onNavigate?.(k); if (onVisit) onVisit(k); };
    const end = keysFor(k).pop();
    if (calm() || !gl) { dissolve(() => { cam = sample([end, end], 1); fly = k === 'foyer' ? 1 : 0; arrive(); }); return; }
    play(k, { onU: (u) => { stream = Math.sin(Math.PI * u) * 0.9; if (k === 'foyer') fly = sm(0.05, 0.5, u); }, done: arrive });
  }
  function back(then) {
    if (phase !== 'room') return;
    const k = room; room = null; showPanel(k, false); current(null);
    const done = () => {
      atHall();
      if (then) { then(); return; }
      onNavigate?.('hall');
      focusList();
      // Reprojection can hide a label after a resize. Keep the contents link as a fallback.
      requestAnimationFrame(() => {
        if (phase === 'hall' && document.activeElement === root.querySelector('.pel-contents')) {
          tagBox.querySelector(`.on[data-room="${k}"]`)?.focus({ preventScroll: true });
        }
      });
    };
    if (calm() || !gl) { dissolve(done); return; }
    play(k, { rev: true, onU: (u) => { stream = Math.sin(Math.PI * u) * 0.9; if (k === 'foyer') fly = sm(0.05, 0.5, u); }, done });
  }

  // Intersect the ray from the eye with each room’s floor.
  function pick(ev) {
    if (!basis || anim || phase !== 'hall') return null;
    const rect = cv.getBoundingClientRect(), px = ((ev.clientX - rect.left) / rect.width) * 2 - 1, py = 1 - ((ev.clientY - rect.top) / rect.height) * 2;
    const b = basis, dx = ((px - b.sx) * b.aspect) / b.f, dy = (py - b.sy) / b.f;
    const d = [0, 1, 2].map((i) => b.fw[i] + b.r[i] * dx + b.u[i] * dy);
    let best = null, bt = Infinity;
    for (const [k, [x0, x1, z0, z1, y]] of Object.entries(ROOMS)) {
      const t = (y - b.e[1]) / d[1];
      if (!(t > 0) || t >= bt) continue;
      const x = b.e[0] + d[0] * t, z = b.e[2] + d[2] * t;
      if (x >= x0 && x <= x1 && z >= z0 && z <= z1) { best = k; bt = t; }
    }
    return best;
  }
  const setHot = (k) => { if (k !== hot) { hot = k; hotAt = performance.now(); invalidate(); if (VP) placeTags(); } };
  // The clef asks first: the gramophone opens in a new tab, or the reader stays in the pit as before.
  let gramAsk = null;
  function askGramophone() {
    if (!gramAsk) {
      gramAsk = document.createElement('dialog'); gramAsk.className = 'pel-ask'; gramAsk.setAttribute('aria-labelledby', 'pel-ask-t');
      gramAsk.innerHTML = `<p id="pel-ask-t">${PIT_UI.gramQ}</p><div class="pel-ask-b"><a class="pel-ask-go" href="gramophone.html">${PIT_UI.gramGo}</a><button type="button" class="pel-ask-no">${PIT_UI.gramNo}</button></div>`;
      gramAsk.querySelector('.pel-ask-go').addEventListener('click', () => gramAsk.close());
      gramAsk.querySelector('.pel-ask-no').addEventListener('click', () => gramAsk.close());
      gramAsk.addEventListener('click', (ev) => { if (ev.target === gramAsk) gramAsk.close(); });   // a click outside the box cancels
      root.appendChild(gramAsk);
    }
    gramAsk.showModal(); gramAsk.querySelector('.pel-ask-go').focus();
  }
  // The clef in the pit: its box on screen, from the projected top and foot of the stroke.
  function onClef(ev) {
    if (phase !== 'room' || room !== 'pit' || anim || !VP) return false;
    const M = VP, rect = cv.getBoundingClientRect();
    const proj = (p) => { const x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [rect.left + ((x / w) * 0.5 + 0.5) * rect.width, rect.top + (0.5 - (y / w) * 0.5) * rect.height, w]; };
    const top = proj(clefAt(0, 1)), foot = proj(clefAt(0, 0)); if (top[2] <= 0 || foot[2] <= 0) return false;
    const h = Math.hypot(top[0] - foot[0], top[1] - foot[1]), mx = (top[0] + foot[0]) / 2, my = (top[1] + foot[1]) / 2;
    return Math.abs(ev.clientX - mx) < Math.max(22, h * 0.4) && Math.abs(ev.clientY - my) < Math.max(30, h * 0.6);
  }
  cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || grip && turned) return; if (onClef(e)) { cv.style.cursor = 'pointer'; return; } const k = pick(e); cv.style.cursor = k ? 'pointer' : ''; setHot(k); });
  cv.addEventListener('pointerleave', () => setHot(null));
  // The hall turns in the hand. A drag is never a tap on a room.
  let grip = null, turned = false;
  if (!tour) {
    cv.addEventListener('pointerdown', (e) => { turned = false; if (phase === 'hall' && !anim) grip = { x: e.clientX, y: e.clientY, a: turnT, b: tiltT }; });
    addEventListener('pointermove', (e) => {
      if (!grip) return;
      const dx = e.clientX - grip.x, dy = e.clientY - grip.y;
      if (!turned && Math.hypot(dx, dy) < 6) return;
      if (!turned) { turned = true; hand = true; cv.setPointerCapture(e.pointerId); setHot(null); }
      turnT = Math.max(-0.7, Math.min(0.7, grip.a - (dx / innerWidth) * 2.2));
      if (e.pointerType === 'mouse') tiltT = Math.max(-0.3, Math.min(0.6, grip.b + (dy / innerHeight) * 1.2));
      invalidate();
    });
    for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { grip = null; hand = false; });
  }
  // Touch has no hover: the first tap on a room lights it in its tint, a second tap on the same room opens it.
  cv.addEventListener('click', (e) => {
    if (turned) { turned = false; return; }
    if (onClef(e)) { askGramophone(); return; }   // the easter egg: the clef offers the gramophone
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
    if (e.target.closest('#pel-enter')) { location.href = 'theatre.html#scene-1'; return; }   // the way in: Act I in the black theatre
  });
  // Skip a flight: a tap, a key or the wheel lands it at once.
  function skip() {
    if (anim) anim.t0 = -1e9;
  }
  root.addEventListener('pointerdown', () => { skip(); });
  root.addEventListener('wheel', () => { skip(); }, { passive: true });
  root.addEventListener('keydown', (e) => {
    if (anim && e.key !== 'Tab') { skip(); if (e.key === 'Escape') return; }
    if (e.key !== 'Escape') return;
    if (phase === 'room') { e.preventDefault(); back(); }
  });
  addEventListener('resize', () => {
    if (!anim && phase === 'hall' && !tour) cam = hubKey();
    invalidate(); fresh = true;
  });

  function open(where = 'plan') {
    // The plan of the house is the contents page (index.html); the walk opens only the hall and its rooms.
    if (where === 'plan') { location.href = 'index.html'; return; }
    if (where === 'auditorium') { location.href = 'auditorium.html'; return; }
    if (!gl && !root.classList.contains('nogl')) initGL();
    upload();
    root.classList.toggle('calm', calm());
    root.hidden = false; queued = null; anim = null; hot = null; stream = 0; fresh = true;
    Object.keys(ROOMS).forEach((k) => showPanel(k, false));
    atHall();
    if (where === 'hall' || !ROOMS[where]) focusList();
    else {
      room = where; current(where);
      const end = keysFor(where).pop();
      cam = sample([end, end], 1); fly = where === 'foyer' ? 1 : 0;
      setPhase('room'); showPanel(where, true); onVisit?.(where);
    }
    tourOn(true);
  }
  function close() {
    if (phase === 'room') showPanel(room, false);
    root.hidden = true; queued = anim = null; tourOn(false);
  }

  // The evening (tour mode): the hall already risen, one room lit at a time, a short flight between steps.
  const tourCam = (k) => { const c = TOUR[k] || TOUR.bows, p = portrait(); return { ...c, sx: p ? 0 : 0.3, sy: p ? 0.28 : 0 }; };
  function tourTo(k, sec) {
    if (!gl && !root.classList.contains('nogl')) { initGL(); upload(); }
    const first = root.hidden; root.hidden = false; root.classList.add('risen', 'up'); root.classList.toggle('calm', calm());
    if (riseT == null) rise = TOUR_RISE; stream = 0; fly = 0; room = sec || null; hot = null; setPhase('room');
    const to = tourCam(k);
    if (first || !cam) { cam = sample([to, to], 1); fresh = true; }
    else if (calm() || !gl) dissolve(() => { cam = sample([to, to], 1); });
    else { anim = { keys: [{ ...cam }, to], dur: 1.6, t0: performance.now(), onU: (u) => { stream = Math.sin(Math.PI * u) * 0.6; } }; }
    tourOn(true);
  }
  function tourOn(on) {
    active = on;
    if (on) invalidate();
    else { cancelAnimationFrame(raf); raf = 0; }
  }
  if (tour && !guided) addEventListener('resize', () => { if (phase === 'room' && !anim) { const sel = root.dataset.k; if (sel) cam = sample([tourCam(sel), tourCam(sel)], 1); } });

  // Project the stepped envelope through the house lens. Fit before applying
  // the three approaches, so changing pitch cannot cancel their magnification.
  const envelope = guided ? [
    [FX, -33, 21], [FX, -21, 21], [17, -19, 19], [17, 10, 19],
    [ST.x, ST.z0, ST.top], [ST.x, ST.z1, ST.top], [12, 51, 10],
  ].flatMap(([x,z,h]) => [[-x,0,z],[x,0,z],[-x,h,z],[x,h,z]]) : [];
  function fitTour(c, aspect, zoom = cue.zoom) {
    const { M } = matrices({ ...c, sx: 0, sy: 0 }, aspect);
    let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity;
    for (const [x,y,z] of envelope) {
      const w = M[3]*x + M[7]*y + M[11]*z + M[15];
      const u = (M[0]*x + M[4]*y + M[8]*z + M[12]) / w;
      const v = (M[1]*x + M[5]*y + M[9]*z + M[13]) / w;
      l = Math.min(l,u); r = Math.max(r,u); b = Math.min(b,v); t = Math.max(t,v);
    }
    const k = 2.05 * zoom / Math.max(r-l,t-b);
    return { ...c, sx: -(l+r)*k/2, sy: -(b+t)*k/2,
      f: Math.atan(Math.tan(c.f*Math.PI/360)/k)*360/Math.PI };
  }
  // Ballet 101 flies: from the fitted view the eye travels to a few steps from the room while the lens opens, so the
  // walls stream past. x and y move the house off the text. Every value follows the scroll with a little weight.
  let air = null, airAt = 0;
  function flight(aspect) {
    const a = TOUR[cue.from].t, b = TOUR[cue.to].t, now = performance.now();
    const goal = [...cam.t, ...a.map((v, i) => lerp(v, b[i], cue.mix)), turnT, tiltT, cue.zoom, cue.flight.dive, cue.flight.x, cue.flight.y, cue.sight];
    const q = air ? 1 - Math.exp(-Math.min(60, now - airAt) / 120) : 1;
    airAt = now;
    air = air ? air.map((v, i) => v + (goal[i] - v) * q) : goal;
    if (air.some((v, i) => Math.abs(v - goal[i]) > 1e-3)) invalidate();
    const [t0, t1, t2, r0, r1, r2, yaw, tl, zoom, dive, x, y, sight] = air, t = [t0, t1, t2];
    let c = tilt(orbit({ ...cam, t, e: t.map((v, i) => v + TOUR_OFF[i]) }, yaw), tl);
    c.e = [c.e[0], lerp(c.e[1], 0.55, sight), c.e[2]];
    c = fitTour(c, aspect, zoom);
    const to = [r0, r1, r2].map((v, i) => lerp(c.t[i], v, sm(0, 0.6, dive))), d = sub(c.e, c.t), far = Math.hypot(...d);
    const near = far * Math.pow(26 / far, dive);
    return { ...c, t: to, e: to.map((v, i) => v + d[i] / far * near), f: lerp(c.f, 58, dive * dive), sx: lerp(c.sx, 0, dive) + x, sy: lerp(c.sy, 0, dive) + y };
  }
  function tourCue(next) {
    if (!guided) return;
    cue = next;
    const a = TOUR[next.from].t, b = TOUR[next.to].t;
    const t = a.map((v,i) => lerp(TOUR.house.t[i], lerp(v,b[i],next.mix), 0.32));
    cam = { ...TOUR.house, t, e: t.map((v,i) => v + TOUR_OFF[i]) };
    invalidate();
  }

  // The page steers the evening: yaw turns the camera round the hall, rise builds it from the plan, sx/sy/k frame it.
  function tourView({ yaw, tilt: tl, hand: hd, rise: r, sx, sy, k, gather: g }) {
    if (yaw != null) turnT = yaw;
    if (tl != null) tiltT = tl;
    if (hd != null) hand = hd;
    if (g != null) gather = isReduced() ? 1 : g;
    if (r != null) riseT = r;
    if (sx != null) { frameT = { sx, sy: sy || 0, k: k || 1 }; if (!frameV) frameV = { ...frameT }; }
    invalidate();
  }
  // The house at the end of the evening: the camera stays, only the light moves from room to room.
  const tourLight = (sec) => { room = sec || null; tourOn(true); };
  const tourHot = (sec) => { hot = sec || null; tourOn(true); };
  // Where a point of the hall stands on the screen right now (CSS px), for the page's own callouts; null behind the eye.
  const tourProject = (p) => { const M = VP; if (!M) return null; const x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return w > 0 ? [((x / w) * 0.5 + 0.5) * innerWidth, (0.5 - (y / w) * 0.5) * innerHeight] : null; };
  function tourRoomAt(x, y) {
    if (!guided || !VP) return null;
    const rect = cv.getBoundingClientRect();
    let nearest = null, distance = Math.min(64, rect.width * 0.1);
    for (const [name, [centre]] of Object.entries(GLOW)) {
      const point = tourProject(centre);
      if (!point) continue;
      const dx = rect.left + point[0] * rect.width / innerWidth - x;
      const dy = rect.top + point[1] * rect.height / innerHeight - y;
      const d = Math.hypot(dx, dy);
      if (d < distance) { nearest = name; distance = d; }
    }
    return nearest;
  }
  return { open, close, invalidate, refreshTier, tourRoomAt, tourTo: (k, sec) => { root.dataset.k = k; tourTo(k, sec); }, tourOn, tourView, tourCue, tourLight, tourHot, tourProject, get phase() { return phase; }, get room() { return phase === 'room' ? room : null; }, get covering() { return !root.hidden; } };
}

/* Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837. */
