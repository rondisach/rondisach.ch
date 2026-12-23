// Der Stand: Holzhütte mit Markise und Schild, Theke, Gasofen auf dem Chromstahltisch, Buffet und ein wenig Garten.
import { BackSide, BufferGeometry, Color, CylinderGeometry, Group, InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, Shape, ShapePath, SphereGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector2, Vector3, ExtrudeGeometry } from 'three';
import wortmarke from '../../../assets/brand/logo-wordmark.svg?raw';
import { box, dreh, Form, kugel, kapsel, LICHT, MATT, platte, rng, rundRechteck, zyl, type V3 } from './form';

/** Farben der Illustration */
export const F = {
  boden: 0x9cba6c,
  bodenKante: 0x7d9a55,
  baum: 0x6f9a5c,
  baum2: 0x88b06a,
  holz: 0xc07c42,
  holz2: 0xb36f38,
  holzHell: 0xdba567,
  holzDunkel: 0x8d532c,
  innen: 0x8a5232,
  innen2: 0x7c482b,
  gelb: 0xecb84a,
  gelbDunkel: 0xd39a30,
  creme: 0xf8e8c9,
  cremeDunkel: 0xe6cfa3,
  tomate: 0xcd432c,
  tomateDunkel: 0xa93422,
  ofen: 0x2b2c2f,
  ofenHell: 0x3b3d41,
  stahl: 0xc3c6c2,
  stahlDunkel: 0x8f9492,
  gruen: 0x55853f,
  gruenDunkel: 0x3f6b35,
  tinte: 0x231d1a,
};

/** Masse und Orte, an die sich auch die Bewegungen halten */
export const L = {
  theke: 1.05,
  dielen: 0.17,
  /** Teigbrett: leicht zum Betrachter geneigt */
  brett: { p: [-1.18, 1.14, 0.06] as V3, neigung: 0.42 },
  ofen: { x: 1.7, y: 1.26, z: -0.42, richtung: -0.55 },
  buffet: { x: -0.32, y: 0.6, z: 1.32, b: 2.75, t: 1.12 },
  /** Hier landet die neue Pizza */
  platz: { p: [-0.32, 0.8, 1.52] as V3, neigung: 0.56 },
  dach: 3.26,
  /** Schild: vorne an der Dachkante, genau in der Mitte des Stands */
  schild: [0, 3.62, 0.98] as V3,
  /** Riesenpizza: steht mittig dahinter auf dem Dach und schaut über das Schild hinaus */
  riese: { p: [0, 4.5, -0.25] as V3, r: 0.9 },
  R: 0.33,
};

/** Das handgezeichnete Logo als Formen (Pfad kennt nur M, L, C, Z) */
function logoFormen() {
  const d = wortmarke.match(/ d="([^"]+)"/)![1];
  const sp = new ShapePath();
  for (const teil of d.match(/[MLCZ][^MLCZ]*/g)!) {
    const n = (teil.slice(1).match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (teil[0] === 'M') sp.moveTo(n[0], -n[1]);
    else if (teil[0] === 'L') for (let i = 0; i < n.length; i += 2) sp.lineTo(n[i], -n[i + 1]);
    else if (teil[0] === 'C') for (let i = 0; i < n.length; i += 6) sp.bezierCurveTo(n[i], -n[i + 1], n[i + 2], -n[i + 3], n[i + 4], -n[i + 5]);
  }
  return sp.toShapes(true);
}

/** Logo als flache Geometrie, mittig, mit gegebener Breite */
export function logo(breite: number, tiefe: number) {
  const g = new ExtrudeGeometry(logoFormen(), { depth: tiefe * (432 / breite), bevelEnabled: false, curveSegments: 1 });
  const k = breite / 432;
  g.translate(-216, 78.5, 0);
  g.scale(k, k, k);
  return g;
}

export function baueStand(kompakt: boolean) {
  const g = new Group();
  const f = new Form();
  const r = rng(7);
  const breite = kompakt ? 2.95 : 3.98;

  /* ---------- Boden und Garten ---------- */
  const boden = platte(rundRechteck(breite * 2, 4.7, 1.1), 0.16, 0.05, 20);
  boden.rotateX(-Math.PI / 2);
  f.add(boden, (p, c) => c.setHex(p.y > 0.1 ? F.boden : F.bodenKante), { p: [0, -0.16, 0.25] });
  for (let i = 0; i < (kompakt ? 16 : 26); i++) {
    const x = (r() - 0.5) * 2 * (breite - 0.5);
    const z = 1.0 + r() * 1.35;
    f.add(kugel(1, 12), 0xaac67c, { p: [x, 0, z], s: [0.16 + r() * 0.12, 0.012, 0.09 + r() * 0.05] });
  }
  // Bäume, Tannen und Büsche Ton in Ton, damit der Stand im Mittelpunkt bleibt
  const baeume: [number, number, number][] = kompakt
    ? [
        [-2.9, 1.15, 0.92],
        [2.9, 1.3, 1.02],
      ]
    : [
        [-3.4, 1.4, 1.0],
        [3.55, 1.5, 0.95],
      ];
  const hinten = new Form();
  // Auf dem Handy stehen die Bäume nah an der Hütte: weit genug nach hinten, sonst ragt die Krone durch die Wand
  const baumZ = kompakt ? -3.0 : -1.6;
  for (const [x, h, s] of baeume) {
    hinten.add(zyl(0.06, 0.1, h + 0.5), 0x8a6646, { p: [x, h / 2, baumZ] });
    hinten.add(zyl(0.03, 0.04, 0.6), 0x8a6646, { p: [x + 0.16, h + 0.05, baumZ + 0.02], r: [0, 0, -0.7] });
    // Krone aus mehreren Ballen: unten dunkel, oben links vom Licht getroffen
    for (const [dx, dy, dz, k, c] of [
      [0, 0.72, 0, 0.62, F.baum], [-0.42, 0.52, 0, 0.44, F.baum], [0.44, 0.56, 0, 0.46, F.baum], [0.2, 1.15, 0, 0.46, F.baum],
      [-0.2, 1.05, 0.5, 0.42, F.baum2], [-0.48, 0.66, 0.5, 0.27, F.baum2], [0.3, 0.74, 0.5, 0.3, F.baum2], [-0.27, 1.2, 0.95, 0.22, 0xa6c980],
    ]) hinten.add(kugel(1, 34), c, { p: [x + dx * s, h + dy * s, baumZ + dz], s: k * s });
  }
  const tannen: [number, number][] = kompakt ? [] : [[-2.72, 2.15], [2.86, 1.95]];
  for (const [x, h] of tannen) {
    hinten.add(zyl(0.05, 0.07, 0.5, 10), 0x8a6646, { p: [x, 0.2, -2.05] });
    for (let i = 0; i < 4; i++) hinten.add(dreh([[0.46 - i * 0.085, 0], [0.43 - i * 0.085, -0.03], [0.2 - i * 0.045, 0.26], [0, 0.62]].map(([q, y]) => [q, (y * h) / 2] as [number, number]), 20), i % 2 ? F.baum2 : F.baum, { p: [x, 0.3 + (i * h) / 4.6, -2.05 + i * 0.12] });
  }
  for (const [x, k] of kompakt ? [[-2.75, 0.3], [2.75, 0.3]] : [[-3.72, 0.34], [-3.2, 0.42], [-2.75, 0.3], [2.8, 0.34], [3.25, 0.42], [3.74, 0.32]]) {
    hinten.add(kugel(1, 28), F.baum, { p: [x, k * 0.55, -1.2], s: [k * 1.15, k, k] });
    hinten.add(kugel(1, 14), F.baum2, { p: [x - k * 0.2, k * 0.75, -0.95], s: [k * 0.7, k * 0.62, k * 0.6] });
  }

  // Eigenes Material, damit die Bäume bei Nacht und Regen dunkler werden können
  const baumFarbe = LICHT.clone();
  g.add(new Mesh(hinten.geometrie(), baumFarbe));

  /* ---------- Hütte ---------- */
  f.add(box(5.1, 0.24, 2.0, 0.04), F.holzDunkel, { p: [0, 0.12, -0.62] });
  // Rückwand aus Brettern
  for (let i = 0; i < 12; i++) f.add(box(0.415, 2.85, 0.08, 0.018, 2), i % 2 ? F.innen : F.innen2, { p: [-2.29 + i * 0.4165, 1.6, -1.42] });
  // Dunkle Platte dahinter, damit zwischen den Brettern kein Himmel durchblitzt
  f.add(box(4.95, 2.8, 0.03, 0.005, 1), F.innen2, { p: [0, 1.6, -1.475] });
  // Seitenwände
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) f.add(box(0.1, 2.8, 0.42, 0.02, 2), i % 2 ? F.holz2 : F.holzDunkel, { p: [s * 2.46, 1.6, -1.26 + i * 0.42] });
  // Regal mit Tomatendosen und Mehl: links an der Rückwand, wo es unter der Markise sichtbar bleibt
  const ry = 1.6;
  f.add(box(0.82, 0.06, 0.3, 0.02), F.holzHell, { p: [-1.95, ry, -1.2] });
  for (const x of [-2.24, -1.66]) f.add(box(0.05, 0.14, 0.2, 0.015), F.holz, { p: [x, ry - 0.09, -1.25] });
  for (const x of [-2.24, -2.04]) {
    f.add(zyl(0.09, 0.09, 0.22), F.tomate, { p: [x, ry + 0.14, -1.18] });
    f.add(zyl(0.092, 0.092, 0.08), F.creme, { p: [x, ry + 0.135, -1.18] });
    f.add(zyl(0.085, 0.085, 0.02), F.stahl, { p: [x, ry + 0.257, -1.18] });
  }
  for (const x of [-1.84, -1.65]) {
    f.add(box(0.17, 0.29, 0.14, 0.04), F.creme, { p: [x, ry + 0.17, -1.18] });
    f.add(box(0.175, 0.08, 0.145, 0.02), F.gelb, { p: [x, ry + 0.15, -1.18] });
  }
  // Pfosten vorne
  for (const s of [-1, 1]) f.add(box(0.17, 3.0, 0.17, 0.035), F.holzHell, { p: [s * 2.44, 1.52, 0.36] });
  // Front: senkrechte Bretter bis zum Ofentisch
  const front = [-2.36, 0.92];
  const nB = 9;
  const bB = (front[1] - front[0]) / nB;
  for (let i = 0; i < nB; i++) f.add(box(bB - 0.012, 0.98, 0.07, 0.018, 2), i % 2 ? F.holz : F.holz2, { p: [front[0] + (i + 0.5) * bB, 0.5, 0.36] });
  f.add(box(front[1] - front[0] + 0.1, 0.09, 0.82, 0.035), F.holzHell, { p: [(front[0] + front[1]) / 2, L.theke - 0.045, 0.06] });

  // Dach: gelbe Blende mit Holzleiste, oben ein breiterer Abschluss
  f.add(box(5.2, 0.16, 2.3, 0.04), F.holzHell, { p: [0, 2.96, -0.4] });
  f.add(box(5.5, 0.3, 2.55, 0.05), F.gelb, { p: [0, L.dach - 0.15, -0.38] });
  f.add(box(5.36, 0.07, 2.45, 0.02), F.gelbDunkel, { p: [0, L.dach - 0.33, -0.38] });

  // Markise: Streifen mit runden Zacken
  const nS = 15;
  const bS = 4.95 / nS;
  for (let i = 0; i < nS; i++) {
    const x = -4.95 / 2 + (i + 0.5) * bS;
    const c = i % 2 ? F.creme : F.tomate;
    f.add(box(bS + 0.004, 0.035, 0.52, 0.012, 1), c, { p: [x, 2.79, 0.84], r: [0.42, 0, 0] });
    const z = new Shape();
    z.moveTo(-bS / 2, 0.06);
    z.lineTo(-bS / 2, -0.07);
    z.absellipse(0, -0.07, bS / 2, 0.085, Math.PI, Math.PI * 2, false, 0);
    z.lineTo(bS / 2, 0.06);
    z.closePath();
    f.add(platte(z, 0.035, 0.008, 8), c, { p: [x, 2.65, 1.055] });
  }

  /* ---------- Schild ---------- */
  const [sx, sy, sz] = L.schild;
  const oval = (a: number, b: number) => {
    const s = new Shape();
    s.absellipse(0, 0, a, b, 0, Math.PI * 2, false, 0);
    return s;
  };
  f.add(platte(oval(1.42, 0.64), 0.2, 0.05, 48), F.holzDunkel, { p: [sx, sy, sz] });
  f.add(platte(oval(1.31, 0.54), 0.1, 0.03, 48), F.creme, { p: [sx, sy, sz + 0.14] });
  // Der Schriftzug steht nicht nach seinem Rahmen in der Mitte, sondern so, dass er rundum gleich viel Abstand zum Rand des Ovals hat:
  // Er ist unten breit («r» und «h» reichen weit hinunter) und oben schmal, nach dem Rahmen gesetzt sässe er sichtbar zu tief.
  f.add(logo(1.85, 0.035), F.tinte, { p: [sx - 0.015, sy + 0.07, sz + 0.24] });

  // Sockel und Halterung der Riesenpizza (von vorne hinter dem Schild)
  const [rx, ry0, rz] = L.riese.p;
  const fuss = ry0 - L.riese.r - 0.1;
  f.add(box(0.7, fuss - L.dach, 0.34, 0.04), F.holzDunkel, { p: [rx, (fuss + L.dach) / 2, rz] });
  f.add(box(0.92, 0.13, 0.4, 0.05), F.holzDunkel, { p: [rx, fuss + 0.02, rz] });
  for (const s of [-1, 1]) f.add(box(0.13, 0.3, 0.34, 0.05), F.holz, { p: [rx + s * 0.4, fuss + 0.14, rz], r: [0, 0, -s * 0.42] });

  /* ---------- Theke: Teigbrett, Teiglinge, Zutaten ---------- */
  const [bx, by, bz] = L.brett.p;
  f.add(box(0.92, 0.05, 0.78, 0.02), 0xd59a5c, { p: [bx, by - 0.035, bz], r: [L.brett.neigung, 0, 0] });
  // Mehl auf dem Brett
  const cosB = Math.cos(L.brett.neigung);
  const sinB = Math.sin(L.brett.neigung);
  for (const [x, z, a, b] of [[0, 0.02, 0.39, 0.33], [-0.3, 0.2, 0.12, 0.1], [0.32, -0.19, 0.11, 0.1], [0.33, 0.24, 0.07, 0.05], [-0.35, -0.22, 0.07, 0.06]]) {
    f.add(kugel(1, 26), 0xf6e8cd, { p: [bx + x, by - 0.035 + 0.025 * cosB - z * sinB, bz + 0.025 * sinB + z * cosB], s: [a, 0.004, b], r: [L.brett.neigung, 0, 0] });
  }
  f.add(box(0.8, 0.14, 0.2, 0.03), F.holzDunkel, { p: [bx, by - 0.05, bz - 0.24] });
  // Kiste mit Teiglingen
  f.add(box(0.5, 0.07, 0.5, 0.02), 0x5f7d8a, { p: [-2.02, L.theke + 0.075, 0.06], r: [0.25, 0, 0] });
  for (let i = 0; i < 5; i++) f.add(kugel(0.085, 14), 0xf7e8cc, { p: [-2.15 + (i % 3) * 0.14 - (i > 2 ? -0.07 : 0), L.theke + 0.15 + (i > 2 ? 0.03 : -0.02), i > 2 ? -0.06 : 0.12], s: [1, 0.72, 1] });
  // Schalen: Sauce, Käse, Basilikum
  const schale = (x: number, z: number, inhalt: number, rad = 0.15) => {
    f.add(dreh([[0, 0], [rad * 0.7, 0], [rad, 0.13], [rad * 1.06, 0.135], [rad * 0.96, 0.11], [0, 0.1]]), F.stahl, { p: [x, L.theke, z], r: [0.12, 0, 0] });
    f.add(kugel(1, 16), inhalt, { p: [x, L.theke + 0.115, z], s: [rad * 0.92, 0.045, rad * 0.92] });
  };
  schale(-0.5, 0.2, F.tomate);
  schale(-0.14, 0.2, 0xfff6e2);
  f.add(dreh([[0, 0], [0.09, 0], [0.12, 0.17], [0.105, 0.17], [0, 0.15]]), 0xc9693f, { p: [0.62, L.theke, 0.24] });
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4;
    const q = 0.03 + (i / 13) * 0.1;
    f.add(kugel(1, 10), i % 3 ? F.gruen : F.gruenDunkel, { p: [0.62 + Math.cos(a) * q, L.theke + 0.3 - q * 0.7, 0.24 + Math.sin(a) * q], s: [0.06, 0.035, 0.05], r: [a, a, 0.4] });
  }

  // Olivenöl und Pfeffermühle
  f.add(dreh([[0, 0], [0.048, 0], [0.052, 0.02], [0.052, 0.13], [0.02, 0.18], [0.017, 0.24], [0, 0.24]], 18), 0x71803a, { p: [0.2, L.theke, 0.3] });
  f.add(zyl(0.054, 0.054, 0.06, 18), F.creme, { p: [0.2, L.theke + 0.075, 0.3] });
  f.add(zyl(0.02, 0.02, 0.03, 12), F.tomate, { p: [0.2, L.theke + 0.25, 0.3] });
  f.add(dreh([[0, 0], [0.036, 0], [0.038, 0.03], [0.024, 0.08], [0.034, 0.12], [0.02, 0.16], [0.012, 0.175], [0, 0.18]], 16), F.holzDunkel, { p: [0.345, L.theke, 0.28] });

  /* ---------- Gasofen auf Chromstahltisch ---------- */
  const { x: ox, z: oz, richtung } = L.ofen;
  f.add(box(1.44, 0.06, 1.35, 0.02), F.stahl, { p: [1.68, L.theke - 0.03, -0.32] });
  for (const x of [1.04, 2.3]) for (const z of [-0.85, 0.28]) f.add(zyl(0.032, 0.032, 1.0, 12), F.stahlDunkel, { p: [x, 0.5, z] });
  const u = L.theke;
  const mx = 0.72;
  const mz = 0.6;
  // Sockel, Boden, Rückwand, Deckel
  f.add(dreh([[0, 0], [0.9, 0], [0.98, 0.05], [1.0, 0.13], [0.97, 0.19], [0, 0.195]], 44), F.ofen, { p: [ox, u, oz], s: [mx, 1, mz] });
  f.add(dreh([[0.985, 0], [1.03, 0.012], [0.985, 0.026]], 44), F.stahlDunkel, { p: [ox, u + 0.165, oz], s: [mx, 1, mz] });
  const offen = 2.9;
  const wand0 = richtung + offen / 2;
  const wand = new CylinderGeometry(0.97, 0.97, 0.42, 40, 1, true, wand0, Math.PI * 2 - offen);
  f.add(wand, F.ofen, { p: [ox, u + 0.38, oz], s: [mx, 1, mz] });
  for (const a of [wand0, wand0 - offen]) f.add(box(0.07, 0.44, 0.09, 0.03), F.ofenHell, { p: [ox + Math.sin(a) * 0.95 * mx, u + 0.38, oz + Math.cos(a) * 0.95 * mz], r: [0, a, 0] });
  f.add(dreh([[0, 0], [0.98, 0], [1.05, 0.03], [1.05, 0.075], [0.99, 0.12], [0.86, 0.2], [0.62, 0.265], [0.3, 0.3], [0, 0.31]], 44), F.ofen, { p: [ox, u + 0.57, oz], s: [mx, 1, mz] });
  f.add(dreh([[0.83, 0.214], [0.63, 0.268], [0.6, 0.262], [0.8, 0.206]], 44), F.ofenHell, { p: [ox, u + 0.576, oz], s: [mx, 1.02, mz] });
  // Drehknopf und Anzeige
  f.add(zyl(0.05, 0.05, 0.05), F.stahl, { p: [ox + 0.36, u + 0.09, oz + mz * 0.86], r: [Math.PI / 2, 0, 0.3] });
  // Grosse Gasflasche mit rotem Schlauch: steht auf dem Hüttenboden, gut sichtbar unter dem Tisch
  const gx = 1.96;
  const gy = 0.24;
  const gz = 0.02;
  const lack = 0xf0dfae;
  f.add(dreh([[0, 0], [0.24, 0], [0.25, 0.05], [0.235, 0.06], [0.28, 0.1], [0.285, 0.14], [0.285, 0.4], [0.262, 0.47], [0.19, 0.525], [0.09, 0.55], [0, 0.55]], 36), lack, { p: [gx, gy, gz] });
  f.add(dreh([[0.27, 0], [0.292, 0.008], [0.292, 0.07], [0.27, 0.078]], 36), F.tomate, { p: [gx, gy + 0.115, gz] });
  // Kragen mit Griffloch und Ventil
  f.add(new TorusGeometry(0.15, 0.02, 10, 30), lack, { p: [gx, gy + 0.68, gz], r: [Math.PI / 2, 0, 0] });
  for (const a of [0.45, 1.57, 2.7, 4.71]) f.add(box(0.07, 0.17, 0.022, 0.008, 1), lack, { p: [gx + Math.cos(a) * 0.148, gy + 0.6, gz + Math.sin(a) * 0.148], r: [0, Math.PI / 2 - a, 0] });
  f.add(zyl(0.04, 0.05, 0.12, 14), F.gelbDunkel, { p: [gx, gy + 0.6, gz] });
  f.add(zyl(0.062, 0.062, 0.03, 16), F.tomateDunkel, { p: [gx, gy + 0.675, gz] });
  // Flammenzeichen vorne drauf
  const flamme = new Shape();
  flamme.moveTo(0, -0.085);
  flamme.bezierCurveTo(0.085, -0.08, 0.085, 0.01, 0.035, 0.05);
  flamme.bezierCurveTo(0.035, 0.02, 0.02, 0.015, 0.012, 0.01);
  flamme.bezierCurveTo(0.02, 0.06, 0, 0.09, -0.03, 0.11);
  flamme.bezierCurveTo(-0.02, 0.05, -0.075, 0.02, -0.07, -0.03);
  flamme.bezierCurveTo(-0.066, -0.065, -0.035, -0.085, 0, -0.085);
  const kern = new Shape();
  kern.absellipse(-0.002, -0.045, 0.028, 0.036, 0, Math.PI * 2, false, 0);
  f.add(platte(flamme, 0.02, 0.004, 8), 0xe8662c, { p: [gx - 0.04, gy + 0.305, gz + 0.276], r: [0, -0.14, 0] });
  f.add(platte(kern, 0.012, 0.003, 10), 0xffd36b, { p: [gx - 0.043, gy + 0.305, gz + 0.292], r: [0, -0.14, 0] });
  const schlauch = new CatmullRomCurve3([new Vector3(gx - 0.03, gy + 0.62, gz + 0.03), new Vector3(gx - 0.24, gy + 0.68, gz + 0.16), new Vector3(gx - 0.46, gy + 0.46, gz + 0.2), new Vector3(gx - 0.64, gy + 0.56, gz + 0.14), new Vector3(gx - 0.6, 1.06, gz - 0.05)]);
  f.add(new TubeGeometry(schlauch, 34, 0.023, 8), F.tomate);
  // Kiste mit frischen Tomaten daneben
  const kx = 1.31;
  for (const [y, h] of [[0.07, 0.09], [0.185, 0.09]]) {
    f.add(box(0.48, h, 0.03, 0.01, 1), F.holzHell, { p: [kx, gy + y, 0.2] });
    for (const q of [-1, 1]) f.add(box(0.03, h, 0.36, 0.01, 1), F.holz, { p: [kx + q * 0.23, gy + y, 0.03] });
  }
  for (const q of [-1, 1]) f.add(box(0.05, 0.25, 0.035, 0.01, 1), F.holz, { p: [kx + q * 0.215, gy + 0.125, 0.212] });
  f.add(box(0.44, 0.04, 0.34, 0.01, 1), F.holzDunkel, { p: [kx, gy + 0.12, 0.03] });
  for (let i = 0; i < 11; i++) {
    const x = kx - 0.16 + (i % 4) * 0.107 + (i > 3 && i < 8 ? 0.02 : 0);
    const z = 0.12 - Math.floor(i / 4) * 0.11;
    const y = gy + 0.235 + Math.floor(i / 4) * 0.02;
    f.add(kugel(0.062, 16), i % 5 === 2 ? 0xdf5a35 : F.tomate, { p: [x, y, z], s: [1, 0.88, 1] });
    f.add(kugel(1, 8), F.gruen, { p: [x, y + 0.052, z + 0.012], s: [0.026, 0.01, 0.026] });
  }

  /* ---------- Buffet ---------- */
  const B = L.buffet;
  f.add(box(B.b, 0.07, B.t, 0.03), F.creme, { p: [B.x, B.y - 0.035, B.z] });
  const tuch = new Shape();
  tuch.moveTo(-B.b / 2, B.y - 0.02);
  tuch.lineTo(-B.b / 2, 0.06);
  const falten = 13;
  for (let i = 0; i < falten; i++) tuch.absellipse(-B.b / 2 + ((i + 0.5) * B.b) / falten, 0.06, B.b / falten / 2, 0.045, Math.PI, Math.PI * 2, false, 0);
  tuch.lineTo(B.b / 2, B.y - 0.02);
  tuch.closePath();
  f.add(platte(tuch, 0.05, 0.015, 6), F.creme, { p: [B.x, 0, B.z + B.t / 2 - 0.045] });
  // Karierter Streifen
  const nK = 27;
  const bK = (B.b - 0.01) / nK;
  for (let i = 0; i < nK; i++) for (let q = 0; q < 3; q++) if ((i + q) % 2 === 0) f.add(new PlaneGeometry(bK, bK), F.tomate, { p: [B.x - (B.b - 0.01) / 2 + (i + 0.5) * bK, 0.15 + (q + 0.5) * bK, B.z + B.t / 2 + 0.0075] });
  for (const s of [-1, 1]) f.add(box(0.05, B.y - 0.08, B.t - 0.05, 0.02), F.cremeDunkel, { p: [B.x + s * (B.b / 2 - 0.03), B.y / 2 + 0.02, B.z] });
  // Stufe hinten und Bretter
  f.add(box(B.b - 0.25, 0.16, 0.3, 0.03), F.holz, { p: [B.x, B.y + 0.07, B.z - 0.36] });
  const [px, py, pz] = L.platz.p;
  for (const dx of [-0.87, 0, 0.87]) {
    f.add(zyl(0.4, 0.4, 0.035, 40), F.holzHell, { p: [px + dx, py - 0.022, pz], r: [L.platz.neigung, 0, 0] });
    f.add(box(0.4, 0.2, 0.12, 0.03), F.holzDunkel, { p: [px + dx, py - 0.09, pz - 0.14] });
  }

  /* ---------- Topfpflanze neben dem Stand ---------- */
  for (const [x, z, s] of kompakt ? ([[2.55, 0.62, 0.85]] as V3[]) : ([[2.86, 0.55, 1.0], [-2.84, 0.5, 0.9]] as V3[])) {
    f.add(dreh([[0, 0], [0.17, 0], [0.23, 0.3], [0.25, 0.3], [0.25, 0.36], [0.2, 0.36], [0, 0.33]]), 0xc2643c, { p: [x, 0, z], s });
    for (let i = 0; i < 15; i++) {
      const a = i * 2.39;
      const q = 0.05 + (i / 15) * 0.22;
      f.add(kugel(1, 12), i % 3 ? F.gruenDunkel : F.gruen, { p: [x + Math.cos(a) * q * s, (0.72 - q * 0.9 + 0.12 * Math.sin(i)) * s, z + Math.sin(a) * q * s], s: [0.15 * s, 0.17 * s, 0.14 * s] });
    }
  }

  /* ---------- Grasbüschel, Blumen und Laternen am Rand der Wiese ---------- */
  const halm = (x: number, z: number, k: number) => {
    for (const [dx, neig] of [[-0.035, 0.42], [0, -0.06], [0.035, -0.45]]) f.add(zyl(0.002, 0.014, 0.17 * k, 6), dx ? 0x5f8c45 : 0x74a052, { p: [x + dx * k, 0.075 * k, z], r: [0, 0, neig] });
  };
  const rand: [number, number][] = kompakt
    ? [[-2.62, 1.55], [-2.05, 2.36], [2.72, 1.75], [2.5, 2.2], [0.75, 2.4], [-0.55, 2.42]]
    : [[-3.72, 1.3], [-3.5, 1.95], [-2.95, 2.36], [-1.75, 2.42], [-0.6, 2.4], [0.85, 2.42], [2.35, 2.38], [3.3, 2.2], [3.72, 1.55], [3.62, -0.3], [-3.66, -0.2]];
  rand.forEach(([x, z], i) => {
    halm(x, z, 1);
    halm(x + 0.13, z - 0.05, 0.75);
    if (i % 3 === 2) return;
    const bx = x - 0.13;
    f.add(zyl(0.007, 0.007, 0.16, 5), 0x5f8c45, { p: [bx, 0.08, z] });
    const blatt = i % 2 ? F.creme : F.tomate;
    for (let q = 0; q < 5; q++) f.add(kugel(0.026, 8), blatt, { p: [bx + Math.cos(q * 1.257) * 0.034, 0.175 + Math.sin(q * 1.257) * 0.034, z + 0.01] });
    f.add(kugel(0.02, 8), F.gelb, { p: [bx, 0.175, z + 0.035] });
  });
  const laternenLicht = new Form();
  for (const [x, z] of kompakt ? [[1.8, 2.34]] : [[-3.32, 2.12], [2.0, 2.3]]) {
    f.add(zyl(0.1, 0.11, 0.035, 18), F.tinte, { p: [x, 0.02, z] });
    f.add(zyl(0.02, 0.105, 0.075, 18), F.tinte, { p: [x, 0.3, z] });
    f.add(new TorusGeometry(0.05, 0.008, 6, 18), F.tinte, { p: [x, 0.37, z] });
    for (let q = 0; q < 4; q++) f.add(zyl(0.008, 0.008, 0.24, 5), F.tinte, { p: [x + Math.cos(q * 1.571 + 0.5) * 0.085, 0.15, z + Math.sin(q * 1.571 + 0.5) * 0.085] });
    laternenLicht.add(zyl(0.068, 0.068, 0.2, 16), (p, c) => c.setHex(0xffe3a0).lerp(new Color(0xf0a63c), Math.abs(p.y) * 6), { p: [x, 0.145, z] });
  }
  g.add(new Mesh(laternenLicht.geometrie(), LICHT));

  /* ---------- Masten für die Lichterkette ---------- */
  const mastX = kompakt ? 2.8 : 3.78;
  for (const s of [-1, 1]) {
    f.add(zyl(0.035, 0.045, 2.75, 14), F.holz, { p: [s * mastX, 1.37, 0.5] });
    f.add(kugel(0.06, 12), F.gelb, { p: [s * mastX, 2.78, 0.5] });
  }

  const statisch = f.netz(MATT);
  g.add(statisch);

  /* ---------- Ofen innen: Glut, von innen gesehen ---------- */
  const innen = new Form();
  innen.add(new CylinderGeometry(0.95, 0.95, 0.39, 40, 4, true, wand0, Math.PI * 2 - offen), (p, c) => c.setHex(0xff7a2a).lerp(new Color(0x8d2310), 0.42 + p.y * 2.2), { p: [ox, u + 0.385, oz], s: [mx, 1, mz] });
  innen.add(new CylinderGeometry(0.95, 0.95, 0.004, 40), 0x7a2a14, { p: [ox, u + 0.572, oz], s: [mx, 1, mz] });
  const glut = new Mesh(innen.geometrie(), new MeshBasicMaterial({ vertexColors: true, side: BackSide }));
  g.add(glut);
  const steinForm = new Form();
  steinForm.add(new CylinderGeometry(0.95, 0.95, 0.012, 44), (p, c) => c.setHex(0xf08a45).lerp(new Color(0xffb866), Math.max(0, 1 - Math.hypot(p.x, p.z) * 1.1)), { p: [ox, u + 0.198, oz], s: [mx, 1, mz] });
  const stein = new Mesh(steinForm.geometrie(), new MeshBasicMaterial({ vertexColors: true }));
  g.add(stein);

  // Gasflamme: blauer Fuss, gelb-orange Zungen an der Rückwand
  const flammen: Object3D[] = [];
  const zunge = () => {
    const z = new Form();
    z.add(dreh([[0, 0], [0.05, 0.02], [0.062, 0.06], [0.045, 0.12], [0.018, 0.18], [0, 0.22]], 14), (p, c) => c.setHex(0xffd25a).lerp(new Color(0xff6a1c), Math.min(1, p.y / 0.2)));
    z.add(dreh([[0, 0], [0.034, 0.02], [0.036, 0.05], [0.014, 0.1], [0, 0.12]], 12), 0xfff3c0, { p: [0, 0.005, 0.035] });
    z.add(dreh([[0, -0.012], [0.058, 0], [0.05, 0.026], [0, 0.03]], 12), 0x5aa7e8);
    return z.geometrie();
  };
  const zg: BufferGeometry = zunge();
  for (let i = 0; i < 8; i++) {
    const a = 1.62 + i * 0.27;
    const m = new Mesh(zg, LICHT);
    m.position.set(ox + Math.sin(a) * 0.82 * mx, u + 0.205, oz + Math.cos(a) * 0.82 * mz);
    flammen.push(m);
    g.add(m);
  }

  /* ---------- Lichterkette ---------- */
  const punkte: Vector3[] = [];
  const kabel = new Form();
  const kette = (a: Vector3, b: Vector3, durch: number, n: number) => {
    const pts: Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const k = i / 14;
      const p = a.clone().lerp(b, k);
      p.y -= Math.sin(k * Math.PI) * durch;
      pts.push(p);
    }
    const kurve = new CatmullRomCurve3(pts);
    kabel.add(new TubeGeometry(kurve, 24, 0.011, 6), 0x5b4a38);
    for (let i = 0; i < n; i++) {
      const p = kurve.getPoint((i + 0.5) / n);
      kabel.add(zyl(0.018, 0.022, 0.05, 8), 0x3a2f27, { p: [p.x, p.y - 0.03, p.z] });
      punkte.push(new Vector3(p.x, p.y - 0.09, p.z));
    }
  };
  kette(new Vector3(-mastX, 2.72, 0.5), new Vector3(-2.62, 2.92, 0.95), 0.24, kompakt ? 1 : 3);
  for (let i = 0; i < 3; i++) kette(new Vector3(-2.46 + i * 1.64, 2.57, 0.98), new Vector3(-2.46 + (i + 1) * 1.64, 2.57, 0.98), 0.14, 4);
  kette(new Vector3(2.62, 2.92, 0.95), new Vector3(mastX, 2.72, 0.5), 0.24, kompakt ? 1 : 3);
  // Lämpchen rund ums Schild
  const ab = punkte.length;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    punkte.push(new Vector3(sx + Math.cos(a) * 1.362, sy + Math.sin(a) * 0.588, sz + 0.215));
  }
  const kabelNetz = kabel.netz(MATT, false);
  g.add(kabelNetz);
  const lampen = new InstancedMesh(new SphereGeometry(0.048, 14, 10), new MeshBasicMaterial({ toneMapped: false }), punkte.length);
  const o = new Object3D();
  punkte.forEach((p, i) => {
    o.position.copy(p);
    if (i < ab) o.scale.set(1, 1.2, 1);
    else o.scale.setScalar(0.66);
    o.updateMatrix();
    lampen.setMatrixAt(i, o.matrix);
    lampen.setColorAt(i, new Color(0xffe2a0));
  });
  g.add(lampen);

  /* ---------- Bei Regen und Schnee: zwei grosse Schirme über den Gästen ---------- */
  const schirmForm = new Form();
  /** x, z, Radius, Höhe */
  const schirmOrte = kompakt ? [[-2.24, 1.75, 0.76, 1.98], [2.34, 1.2, 0.68, 2.1]] : [[-3.02, 1.02, 1.0, 2.44], [3.06, 1.12, 0.98, 2.44]];
  for (const [x, z, rad, h] of schirmOrte) {
    schirmForm.add(zyl(0.028, 0.034, h, 12), F.holz, { p: [x, h / 2, z] });
    schirmForm.add(kugel(0.05, 10), F.gelb, { p: [x, h + 0.36 * rad + 0.03, z] });
    for (let i = 0; i < 8; i++) {
      const teil = new LatheGeometry([[0, 0.36], [0.35, 0.3], [0.72, 0.15], [1, -0.05], [1, -0.15], [0.97, -0.15], [0.97, -0.07], [0.7, 0.11], [0, 0.31]].map(([q, y]) => new Vector2(q * rad, y * rad)), 5, (i * Math.PI) / 4, Math.PI / 4);
      schirmForm.add(teil, i % 2 ? F.creme : F.tomate, { p: [x, h, z] });
    }
  }
  const schirme = schirmForm.netz(MATT);
  schirme.visible = false;
  g.add(schirme);

  /* ---------- Schneedecke auf Wiese, Dach, Schild und Schirmen ---------- */
  const schneeForm = new Form();
  const weiss = 0xf3f6f8;
  const decke = platte(rundRechteck(breite * 2 - 0.08, 4.62, 1.07), 0.03, 0.012, 20);
  decke.rotateX(-Math.PI / 2);
  schneeForm.add(decke, weiss, { p: [0, -0.012, 0.25] });
  schneeForm.add(box(5.46, 0.12, 2.5, 0.06), weiss, { p: [0, L.dach + 0.05, -0.38] });
  const rs = rng(11);
  for (let x = -2.6; x < 2.65; x += 0.26) schneeForm.add(kugel(1, 12), weiss, { p: [x, L.dach + 0.03, 0.86], s: [0.2 + rs() * 0.06, 0.07 + rs() * 0.05, 0.07] });
  for (const [x, z, rad, h] of schirmOrte) {
    schneeForm.add(dreh([[0.78, 0.13], [0.76, 0.2], [0.4, 0.37], [0, 0.45]].map(([q, y]) => [q * rad, y * rad] as [number, number]), 28), weiss, { p: [x, h, z] });
  }
  const schnee = schneeForm.netz(MATT, false);
  schnee.visible = false;
  g.add(schnee);
  const baumSchnee = new Form();
  for (const [x, h, k] of baeume) {
    for (const [dx, dy, q] of [[-0.22, 1.42, 0.34], [0.2, 1.52, 0.36], [-0.52, 0.88, 0.24], [0.52, 0.92, 0.26]]) baumSchnee.add(kugel(1, 14), 0xeef2f4, { p: [x + dx * k, h + dy * k, baumZ + 0.7], s: [q * k, q * 0.42 * k, q * k] });
  }
  const kronenSchnee = new Mesh(baumSchnee.geometrie(), baumFarbe);
  kronenSchnee.visible = false;
  g.add(kronenSchnee);

  return { gruppe: g, flammen, glut, stein, lampen, lampenOrte: punkte, baumFarbe, schirme, schnee: [schnee, kronenSchnee] };
}

/** Pizzaschaufel: Ursprung in der Mitte des Blatts, Stiel nach -z */
export const STIEL = 1.42;
export function baueSchaufel() {
  const f = new Form();
  const blatt = platte(rundRechteck(0.66, 0.68, 0.2), 0.022, 0.008, 10);
  blatt.rotateX(-Math.PI / 2);
  f.add(blatt, 0xd5d8d4, { p: [0, -0.024, 0.02] });
  f.add(zyl(0.022, 0.026, STIEL - 0.1, 12), F.stahlDunkel, { p: [0, 0, -0.3 - (STIEL - 0.1) / 2], r: [Math.PI / 2, 0, 0] });
  f.add(kapsel(0.032, 0.34), F.tinte, { p: [0, 0, -0.3 - STIEL + 0.22], r: [Math.PI / 2, 0, 0] });
  return f.netz();
}

/** Suppenkelle für die Sauce: Ursprung am Griff */
export function baueKelle() {
  const f = new Form();
  f.add(zyl(0.012, 0.012, 0.3, 8), F.stahl, { p: [0, -0.13, 0.04], r: [-0.3, 0, 0] });
  f.add(kugel(0.055, 14), F.stahl, { p: [0, -0.28, 0.085], s: [1, 0.6, 1] });
  f.add(kugel(0.046, 12), F.tomate, { p: [0, -0.268, 0.085], s: [1, 0.5, 1] });
  return f.netz();
}

/** Trinkglas mit Griffpunkt in der Mitte */
export function baueGlas(farbe: number) {
  const f = new Form();
  f.add(dreh([[0, -0.08], [0.042, -0.08], [0.055, 0.08], [0.048, 0.08], [0.04, -0.06], [0, -0.06]], 18), 0xdfe8e4);
  f.add(dreh([[0, -0.066], [0.046, -0.066], [0.056, 0.045], [0, 0.047]], 18), farbe);
  return f.netz();
}

/** Stehtisch mit Tuch und Kerze */
export function baueStehtisch(x: number, z: number) {
  const f = new Form();
  f.add(zyl(0.34, 0.34, 0.045, 36), F.holzHell, { p: [x, 0.98, z] });
  f.add(zyl(0.045, 0.045, 0.95, 14), F.holzDunkel, { p: [x, 0.5, z] });
  f.add(dreh([[0, 0], [0.24, 0], [0.22, 0.04], [0.05, 0.07], [0, 0.07]], 28), F.holzDunkel, { p: [x, 0, z] });
  f.add(zyl(0.05, 0.05, 0.1, 16), F.creme, { p: [x + 0.12, 1.05, z + 0.05] });
  return f.netz();
}
