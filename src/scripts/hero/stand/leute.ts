// Personen in runden, einfachen Formen. Jede Person ist ein einziges Netz mit festen Gelenken (SkinnedMesh);
// Arme und Beine finden ihre Haltung selbst: Man sagt nur, wo die Hand sein soll.
import { Bone, Color, Euler, Matrix4, MeshLambertMaterial, Quaternion, Shape, Skeleton, SkinnedMesh, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { box, clamp, dreh, Form, kapsel, kugel, platte, rundRechteck, stab, type V3 } from './form';

export interface Aussehen {
  haut: number;
  haar: number;
  frisur: 'kurz' | 'wellen' | 'fransen' | 'lockenkopf' | 'bob' | 'dutt' | 'locken' | 'lang' | 'kappe' | 'glatze' | 'zopf';
  oben: number;
  unten: number;
  aermel?: 'kurz' | 'lang';
  schuerze?: number;
  /** true = rund, 'eckig' = schwarzer Rahmen mit weichen Ecken */
  brille?: boolean | 'eckig';
  /** Farbe der Querstreifen auf dem T-Shirt */
  streifen?: number;
  bart?: number;
  kappe?: number;
  schal?: number;
  rock?: boolean;
  /** Breite des Körpers, 1 = normal */
  breit?: number;
  /** Grösse, 1 = 1.72 m */
  gross?: number;
  /** Kind: grösserer Kopf */
  kind?: boolean;
  ohneBeine?: boolean;
}

const G = { rumpf: 0, kopf: 1, augen: 2, mund: 3, brauen: 4, oaR: 5, uaR: 6, oaL: 7, uaL: 8, osR: 9, usR: 10, fuR: 11, osL: 12, usL: 13, fuL: 14 };
const ANZAHL = 15;
const OA = 0.285;
const UA = 0.27;
const OS = 0.37;
const US = 0.36;
const HUEFTE = 0.8;
const SCHULTER = 0.5;

const MAT = new MeshLambertMaterial({ vertexColors: true });
const heller = (hex: number, k: number) => {
  const c = new Color(hex);
  return c.lerp(new Color(k > 0 ? 0xd89a5c : 0x1a0f10), Math.abs(k)).getHex();
};

function geometrie(a: Aussehen) {
  const f = new Form();
  const b = a.breit ?? 1;
  const oben = a.oben;

  /* Rumpf: Ursprung an der Hüfte, Schultern auf Höhe SCHULTER */
  f.knochen = G.rumpf;
  const rock = a.rock ? 0.36 : 0;
  f.add(
    dreh(
      [
        [0, -0.05 - rock * 1.15],
        [0.2 + rock * 0.24, -0.05 - rock * 1.15],
        [0.216 + rock * 0.2, -0.03 - rock],
        [0.212, 0.05],
        [0.2, 0.18],
        [0.215, 0.32],
        [0.222, 0.42],
        [0.2, 0.505],
        [0.13, 0.56],
        [0.075, 0.585],
        [0, 0.59],
      ],
      28,
    ),
    oben,
    { s: [1.12 * b, 1, 0.8 * b] },
  );
  // Querstreifen: schmale Ringe, die knapp auf dem Stoff liegen
  if (a.streifen !== undefined) {
    const profil: [number, number][] = [[0.212, 0.05], [0.2, 0.18], [0.215, 0.32], [0.222, 0.42], [0.2, 0.505], [0.13, 0.56]];
    const radius = (y: number) => {
      for (let i = 1; i < profil.length; i++) if (y <= profil[i][1]) return profil[i - 1][0] + ((y - profil[i - 1][1]) / (profil[i][1] - profil[i - 1][1])) * (profil[i][0] - profil[i - 1][0]);
      return 0.13;
    };
    for (let y = 0.07; y < 0.53; y += 0.05) {
      const [r1, r2] = [radius(y), radius(y + 0.021)];
      f.add(dreh([[r1 - 0.01, y], [r1 + 0.003, y], [r2 + 0.003, y + 0.021], [r2 - 0.01, y + 0.021]], 28), a.streifen, { s: [1.12 * b, 1, 0.8 * b] });
    }
    for (const o of [G.oaR, G.oaL]) {
      f.knochen = o;
      const k = b > 1 ? 1.08 : 1;
      for (let y = -0.262; y < 0.03; y += 0.048) {
        const q = y < -0.1 ? 0.094 : 0.0755;
        f.add(dreh([[q - 0.02, y], [q, y], [q, y + 0.021], [q - 0.02, y + 0.021]], 18), a.streifen, { s: [y < -0.1 ? 1 : k, 1, 1] });
      }
    }
    f.knochen = G.rumpf;
    f.add(new TorusGeometry(0.088, 0.014, 8, 24), a.streifen, { p: [0, 0.578, 0.004], r: [Math.PI / 2, 0, 0] });
  }
  // Hosenbund
  if (!a.rock) f.add(dreh([[0, -0.15], [0.15, -0.15], [0.19, -0.11], [0.2, -0.04], [0.19, 0.0], [0, 0.0]], 28), a.unten, { s: [1.12 * b, 1, 0.8 * b] });
  f.add(kapsel(0.072, 0.14), heller(a.haut, -0.1), { p: [0, 0.62, 0] });
  if (a.schuerze !== undefined) {
    const s = new Shape();
    s.moveTo(-0.235, -0.36);
    s.lineTo(0.235, -0.36);
    s.quadraticCurveTo(0.25, 0.06, 0.225, 0.1);
    s.quadraticCurveTo(0.13, 0.16, 0.115, 0.4);
    s.lineTo(-0.115, 0.4);
    s.quadraticCurveTo(-0.13, 0.16, -0.225, 0.1);
    s.quadraticCurveTo(-0.25, 0.06, -0.235, -0.36);
    const g = platte(s, 0.02, 0.006, 10);
    // Schürze um den Bauch legen
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      p.setZ(i, p.getZ(i) + 0.199 * b * Math.sqrt(Math.max(0.05, 1 - (x / (0.262 * b)) ** 2)) + 0.004);
    }
    g.computeVertexNormals();
    f.add(g, a.schuerze);
    for (const s2 of [-1, 1]) f.add(stab([s2 * 0.1, 0.385, 0.182], [s2 * 0.092, 0.535, 0.108], 0.013), a.schuerze);
    f.add(box(0.42 * b, 0.022, 0.02, 0.008, 1), heller(a.schuerze, -0.25), { p: [0, 0.09, 0.19 * b] });
  }
  if (a.schal) f.add(new TorusGeometry(0.105, 0.045, 10, 24), a.schal, { p: [0, 0.6, 0.01], r: [Math.PI / 2, 0, 0], s: [1, 1, 1.1] });

  /* Kopf: Ursprung am Hals, Mitte bei 0.24 */
  f.knochen = G.kopf;
  const K: V3 = [0, 0.235, 0];
  f.add(kugel(1, 26), a.haut, { p: K, s: [0.2, 0.222, 0.195] });
  f.add(kugel(1, 20), a.haut, { p: [0, 0.165, 0.012], s: [0.176, 0.15, 0.176] });
  for (const s of [-1, 1]) {
    f.add(kugel(1, 12), heller(a.haut, -0.06), { p: [s * 0.198, 0.215, 0], s: [0.03, 0.05, 0.036] });
    f.add(kugel(1, 12), new Color(a.haut).lerp(new Color(0xe0553f), 0.34).getHex(), { p: [s * 0.112, 0.168, 0.152], s: [0.038, 0.024, 0.014], r: [0, s * 0.62, 0] });
  }
  f.add(kugel(1, 14), heller(a.haut, -0.09), { p: [0, 0.205, 0.198], s: [0.027, 0.03, 0.028] });

  const h = a.haar;
  const kappeForm = (tiefe: number, k = 1.0) => new SphereGeometry(1, 26, 14, 0, Math.PI * 2, 0, Math.PI * tiefe).scale(k, k, k);
  const haube = (tiefe: number, neigung: number, s: V3 = [0.214, 0.236, 0.212]) => f.add(kappeForm(tiefe), h, { p: [0, 0.243, -0.008], s, r: [neigung, 0, 0] });
  if (a.frisur === 'kurz') {
    haube(0.5, -0.62);
    // Schopf: ein paar Büschel zur Seite gekämmt
    const b2: [number, number, number, number][] = [[-0.13, 0.36, 0.115, 0.5], [-0.07, 0.395, 0.135, 0.35], [0.0, 0.41, 0.14, 0.2], [0.07, 0.4, 0.13, -0.1], [0.13, 0.365, 0.11, -0.5], [-0.04, 0.45, 0.06, 0.2], [0.05, 0.45, 0.05, -0.1]];
    for (const [x, y, z, w] of b2) f.add(kugel(1, 14), h, { p: [x, y, z], s: [0.068, 0.046, 0.066], r: [0.35, 0, w] });
    for (const s of [-1, 1]) f.add(kapsel(0.024, 0.05, 10), h, { p: [s * 0.19, 0.265, 0.045] });
  } else if (a.frisur === 'fransen') {
    // Glatte Haare, die vom Scheitel schräg in die Stirn fallen
    haube(0.52, -0.5, [0.22, 0.244, 0.218]);
    const stirn: [number, number, number, number, number][] = [[-0.135, 0.355, 0.1, 0.95, 0.075], [-0.085, 0.365, 0.14, 0.8, 0.088], [-0.025, 0.368, 0.16, 0.66, 0.094], [0.04, 0.37, 0.158, 0.5, 0.09], [0.1, 0.372, 0.13, 0.25, 0.08], [0.15, 0.35, 0.085, -0.5, 0.07]];
    stirn.forEach(([x, y, z, w, l], i) => f.add(kugel(1, 16), i % 2 ? h : heller(h, 0.07), { p: [x, y, z], s: [l, 0.036, 0.046], r: [0.3, x * 1.6, w] }));
    for (const [x, y, z, w] of [[-0.07, 0.45, 0.05, 0.3], [0.03, 0.465, 0.04, 0.1], [0.1, 0.44, 0.03, -0.35]]) f.add(kugel(1, 16), heller(h, 0.05), { p: [x, y, z], s: [0.1, 0.034, 0.1], r: [0.2, 0, w] });
    for (const s of [-1, 1]) f.add(kapsel(0.028, 0.07, 10), h, { p: [s * 0.192, 0.27, 0.035], s: [0.8, 1, 1.3] });
  } else if (a.frisur === 'lockenkopf') {
    // Dichte Locken: oben viel Volumen, vorne fallen ein paar in die Stirn, an den Seiten kürzer
    haube(0.5, -0.5, [0.216, 0.24, 0.214]);
    for (let i = 0; i < 46; i++) {
      const y = 1 - ((i + 0.5) / 46) * 1.02;
      const q = Math.sqrt(1 - y * y);
      const w = i * 2.39996;
      const x = Math.cos(w) * q;
      const z = Math.sin(w) * q;
      if (z > 0.25 && y < 0.56) continue;
      const k = 0.05 + 0.018 * Math.max(0, y) + 0.006 * Math.sin(i * 1.9);
      f.add(kugel(1, 12), [h, heller(h, 0.4), heller(h, -0.1)][i % 3], { p: [x * 0.21, 0.272 + y * 0.225, z * 0.205 - 0.008], s: k });
    }
    const vorne: V3[] = [[-0.135, 0.36, 0.125], [-0.08, 0.35, 0.168], [-0.02, 0.372, 0.176], [0.045, 0.35, 0.178], [0.105, 0.362, 0.148], [0.155, 0.34, 0.098], [-0.05, 0.41, 0.15], [0.03, 0.415, 0.15], [0.09, 0.41, 0.12]];
    vorne.forEach((p, i) => f.add(kugel(1, 12), [heller(h, 0.4), h, heller(h, -0.1)][i % 3], { p, s: 0.044 + (i % 3) * 0.004 }));
  } else if (a.frisur === 'wellen') {
    haube(0.5, -0.42, [0.218, 0.24, 0.216]);
    const w: V3[] = [[-0.15, 0.36, 0.105], [-0.085, 0.405, 0.14], [-0.005, 0.415, 0.15], [0.075, 0.4, 0.14], [0.145, 0.355, 0.1], [-0.19, 0.3, 0.03], [0.19, 0.3, 0.03], [0, 0.46, 0.03], [-0.09, 0.45, 0.0], [0.09, 0.45, 0.0]];
    w.forEach((p, i) => f.add(kugel(1, 14), i % 2 ? h : heller(h, 0.06), { p, s: [0.068, 0.054, 0.062], r: [0, 0, i % 2 ? 0.5 : -0.4] }));
  } else if (a.frisur === 'bob') {
    haube(0.62, -0.55, [0.226, 0.246, 0.222]);
    for (const s of [-1, 1]) f.add(kapsel(0.062, 0.16), h, { p: [s * 0.185, 0.2, -0.005], s: [0.8, 1, 1.25] });
    f.add(kugel(1, 18), h, { p: [0, 0.18, -0.1], s: [0.2, 0.16, 0.13] });
    f.add(kugel(1, 16), h, { p: [-0.07, 0.385, 0.12], s: [0.13, 0.05, 0.07], r: [0.3, 0, 0.32] });
  } else if (a.frisur === 'lang') {
    haube(0.6, -0.78, [0.224, 0.244, 0.22]);
    for (const s of [-1, 1]) f.add(kapsel(0.066, 0.34), h, { p: [s * 0.178, 0.09, -0.03], s: [0.85, 1, 1.2], r: [0, 0, s * 0.08] });
    f.add(kapsel(0.15, 0.28), h, { p: [0, 0.08, -0.1], s: [1.2, 1, 0.6] });
    for (const s of [-1, 1]) f.add(kugel(1, 16), h, { p: [s * 0.09, 0.4, 0.085], s: [0.115, 0.045, 0.08], r: [0.3, 0, -s * 0.5] });
  } else if (a.frisur === 'dutt') {
    haube(0.54, -0.72, [0.216, 0.236, 0.214]);
    f.add(kugel(0.088, 18), h, { p: [0, 0.505, -0.045] });
  } else if (a.frisur === 'zopf') {
    haube(0.54, -0.72, [0.216, 0.236, 0.214]);
    for (const s of [-1, 1]) f.add(kugel(1, 16), h, { p: [s * 0.08, 0.39, 0.09], s: [0.11, 0.045, 0.085], r: [0.35, 0, -s * 0.45] });
    for (const s of [-1, 1]) {
      f.add(kugel(0.03, 10), 0xcd432c, { p: [s * 0.205, 0.27, -0.06] });
      f.add(kapsel(0.05, 0.1), h, { p: [s * 0.235, 0.19, -0.06], r: [0, 0, s * 0.35] });
    }
  } else if (a.frisur === 'locken') {
    haube(0.5, -0.68);
    for (let i = 0; i < 30; i++) {
      const y = 1 - ((i + 0.5) / 30) * 1.05;
      const q = Math.sqrt(1 - Math.min(1, y * y));
      const w = i * 2.39996;
      const x = Math.cos(w) * q;
      const z = Math.sin(w) * q;
      if (z > 0.35 && y < 0.62) continue;
      f.add(kugel(1, 12), i % 3 ? h : heller(h, 0.07), { p: [x * 0.212, 0.262 + y * 0.215, z * 0.205 - 0.015], s: 0.076 });
    }
  } else if (a.frisur === 'kappe') {
    f.add(kugel(1, 18), h, { p: [0, 0.2, -0.04], s: [0.206, 0.15, 0.185] });
    const k = a.kappe ?? 0xcd432c;
    f.add(kappeForm(0.5), k, { p: [0, 0.275, -0.005], s: [0.222, 0.2, 0.22], r: [-0.12, 0, 0] });
    f.add(kugel(1, 18), heller(k, -0.12), { p: [0, 0.3, 0.2], s: [0.15, 0.016, 0.12], r: [0.16, 0, 0] });
  } else {
    // Glatze mit Haarkranz
    for (let i = 0; i < 9; i++) {
      const w = Math.PI * (1.08 + (i / 8) * 0.84);
      f.add(kugel(1, 12), h, { p: [Math.cos(w) * -0.19, 0.235, Math.sin(w) * 0.18], s: [0.05, 0.075, 0.05] });
    }
  }
  if (a.bart) {
    f.add(kugel(1, 22), a.bart, { p: [0, 0.112, 0.035], s: [0.166, 0.112, 0.16] });
    for (const s of [-1, 1]) {
      f.add(kapsel(0.028, 0.11, 10), a.bart, { p: [s * 0.178, 0.2, 0.05], r: [0, 0, s * 0.1] });
      f.add(kapsel(0.017, 0.055, 10), a.bart, { p: [s * 0.036, 0.166, 0.192], r: [0, 0, s * 1.25] });
    }
  }
  if (a.brille) {
    const rahmen = rundRechteck(0.128, 0.098, 0.038);
    rahmen.holes.push(rundRechteck(0.102, 0.074, 0.028));
    for (const s of [-1, 1]) {
      if (a.brille === 'eckig') f.add(platte(rahmen, 0.014, 0.003, 8), 0x17151a, { p: [s * 0.079, 0.244, 0.188], r: [0, s * 0.28, 0] });
      else f.add(new TorusGeometry(0.054, 0.0095, 8, 26), 0x1d1a1a, { p: [s * 0.078, 0.246, 0.196], r: [0, s * 0.28, 0] });
      f.add(stab([s * 0.13, 0.255, 0.178], [s * 0.203, 0.248, 0.02], 0.007), 0x1d1a1a);
    }
    f.add(kapsel(0.008, 0.03, 6), 0x1d1a1a, { p: [0, 0.252, 0.207], r: [0, 0, Math.PI / 2] });
  }

  // Augen: Ursprung auf Augenhöhe, damit sie beim Blinzeln zusammenfallen
  f.knochen = G.augen;
  for (const s of [-1, 1]) {
    f.add(kugel(1, 14), 0x211a18, { p: [s * 0.077, 0, 0.182], s: [0.021, 0.029, 0.014], r: [0, s * 0.35, 0] });
    f.add(kugel(1, 8), 0xffffff, { p: [s * 0.077 + 0.007, 0.011, 0.195], s: [0.0065, 0.0075, 0.005] });
  }
  f.knochen = G.brauen;
  const braue = heller(h, -0.15);
  for (const s of [-1, 1]) f.add(kapsel(0.0095, 0.052, 8), braue, { p: [s * 0.08, 0, 0.184], r: [0, s * 0.35, Math.PI / 2 - s * 0.16] });

  // Mund: Halbmond, der beim Lachen aufgeht. Ursprung an der Oberlippe.
  f.knochen = G.mund;
  const mund = new Shape();
  mund.moveTo(-0.062, 0);
  mund.quadraticCurveTo(0, -0.012, 0.062, 0);
  mund.bezierCurveTo(0.055, -0.062, 0.028, -0.082, 0, -0.082);
  mund.bezierCurveTo(-0.028, -0.082, -0.055, -0.062, -0.062, 0);
  const wolb = (g: ReturnType<typeof platte>) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - (p.getX(i) ** 2) * 2.6);
    return g;
  };
  f.add(wolb(platte(mund, 0.02, 0.003, 10)), 0x6e1f1c);
  const zahn = new Shape();
  zahn.moveTo(-0.05, -0.006);
  zahn.quadraticCurveTo(0, -0.016, 0.05, -0.006);
  zahn.lineTo(0.046, -0.02);
  zahn.quadraticCurveTo(0, -0.03, -0.046, -0.02);
  f.add(wolb(platte(zahn, 0.006, 0.001, 8)), 0xfffaf0, { p: [0, 0, 0.018] });
  f.add(kugel(1, 12), 0xd9604f, { p: [0, -0.066, 0.012], s: [0.03, 0.014, 0.01] });

  /* Arme und Beine: Ursprung am Gelenk, zeigen nach unten */
  for (const [o, u2] of [[G.oaR, G.uaR], [G.oaL, G.uaL]]) {
    f.knochen = o;
    f.add(kapsel(0.074, OA, 16), oben, { p: [0, -OA / 2, 0], s: [b > 1 ? 1.08 : 1, 1, 1] });
    if (a.aermel === 'lang') {
      f.knochen = u2;
      f.add(kapsel(0.064, UA - 0.06, 16), oben, { p: [0, -(UA - 0.06) / 2, 0] });
      f.add(kugel(0.062, 14), a.haut, { p: [0, -UA, 0], s: [0.92, 1.12, 0.92] });
    } else {
      f.add(dreh([[0.072, 0], [0.088, 0], [0.088, 0.14], [0.07, 0.17]], 18), oben, { p: [0, -OA + 0.02, 0] });
      f.knochen = u2;
      f.add(kapsel(0.055, UA - 0.03, 16), a.haut, { p: [0, -(UA - 0.03) / 2, 0] });
      f.add(kugel(0.062, 14), a.haut, { p: [0, -UA, 0], s: [0.92, 1.12, 0.92] });
    }
  }
  if (!a.ohneBeine) {
    for (const [o, u2, fu] of [[G.osR, G.usR, G.fuR], [G.osL, G.usL, G.fuL]]) {
      const bein = a.rock ? heller(a.haut, -0.04) : a.unten;
      f.knochen = o;
      f.add(kapsel(a.rock ? 0.07 : 0.096, OS, 16), a.rock ? oben : bein, { p: [0, -OS / 2, 0] });
      f.knochen = u2;
      f.add(kapsel(a.rock ? 0.058 : 0.082, US - 0.04, 16), bein, { p: [0, -(US - 0.04) / 2, 0] });
      f.knochen = fu;
      f.add(kugel(1, 18), 0xf4ead8, { p: [0, -0.01, 0.05], s: [0.078, 0.062, 0.135] });
      f.add(kugel(1, 18), 0xcdb994, { p: [0, -0.052, 0.05], s: [0.074, 0.018, 0.13] });
    }
  }
  return f.geometrie(true);
}

/** Haltung für diesen Moment. Hände in Weltkoordinaten; ohne Ziel hängt der Arm locker. */
export interface Haltung {
  /** Verschiebung des Beckens */
  dx: number;
  dy: number;
  dz: number;
  vor: number;
  seit: number;
  dreh: number;
  kopfDreh: number;
  kopfNick: number;
  kopfNeig: number;
  mund: number;
  blinzeln: number;
  brauen: number;
  handR: Vector3 | null;
  handL: Vector3 | null;
  /** Wie stark die Hand am Ziel ist (0 = locker hängend, 1 = am Ziel) */
  kR: number;
  kL: number;
}

const runter = new Vector3(0, -1, 0);
const S = new Vector3();
const D = new Vector3();
const P = new Vector3();
const E = new Vector3();
const H = new Vector3();
const Z = new Vector3();
const hip = new Vector3();
const eul = new Euler();
const qR = new Quaternion();
const qK = new Quaternion();
const qT = new Quaternion();
const v = new Vector3();
const pol = new Vector3();

export class Person {
  mesh: SkinnedMesh;
  h: Haltung = { dx: 0, dy: 0, dz: 0, vor: 0, seit: 0, dreh: 0, kopfDreh: 0, kopfNick: 0, kopfNeig: 0, mund: 0, blinzeln: 0, brauen: 0, handR: null, handL: null, kR: 1, kL: 1 };
  /** Tatsächliche Handpositionen in Weltkoordinaten (für Glas, Pizzastück, Kelle) */
  handR = new Vector3();
  handL = new Vector3();
  mundOrt = new Vector3();
  private knochen: Bone[];
  private welt = new Matrix4();
  private um = new Matrix4();
  private sw: number;
  private kopfK: number;
  readonly gross: number;
  private mitBeinen: boolean;
  fussR = new Vector3(-0.115, 0.07, 0.01);
  fussL = new Vector3(0.115, 0.07, 0.03);

  constructor(
    public a: Aussehen,
    public ort: V3,
    public blick: number,
    public phase = 0,
  ) {
    this.gross = a.gross ?? 1;
    this.kopfK = a.kind ? 1.22 : 1;
    this.sw = 0.225 * (a.breit ?? 1);
    this.mitBeinen = !a.ohneBeine;
    this.mesh = new SkinnedMesh(geometrie(a), MAT);
    this.knochen = Array.from({ length: ANZAHL }, () => new Bone());
    this.mesh.add(...this.knochen);
    this.mesh.bind(new Skeleton(this.knochen, this.knochen.map(() => new Matrix4())), new Matrix4());
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.position.set(...ort);
    this.mesh.rotation.y = blick;
    this.mesh.scale.setScalar(this.gross);
    this.mesh.updateMatrixWorld(true);
    this.welt.copy(this.mesh.matrixWorld);
    this.um.copy(this.welt).invert();
  }

  /** Zweiteiliges Glied (Arm oder Bein) von `von` nach `ziel`; liefert das erreichte Ende in H */
  private glied(o: number, u: number, von: Vector3, ziel: Vector3, l1: number, l2: number, pol: Vector3) {
    D.subVectors(ziel, von);
    const d = clamp(D.length(), 0.08, (l1 + l2) * 0.998);
    D.normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    P.copy(pol).addScaledVector(D, -pol.dot(D)).normalize();
    E.copy(von).addScaledVector(D, x).addScaledVector(P, h);
    H.copy(von).addScaledVector(D, d);
    this.knochen[o].position.copy(von);
    this.knochen[o].quaternion.setFromUnitVectors(runter, v.subVectors(E, von).normalize());
    this.knochen[u].position.copy(E);
    this.knochen[u].quaternion.setFromUnitVectors(runter, v.subVectors(H, E).normalize());
  }

  /** Haltung `h` auf die Gelenke übertragen */
  stelle() {
    const { h, knochen: k } = this;
    hip.set(h.dx, HUEFTE + h.dy, h.dz);
    qR.setFromEuler(eul.set(h.vor, h.dreh, h.seit, 'YXZ'));
    k[G.rumpf].position.copy(hip);
    k[G.rumpf].quaternion.copy(qR);

    // Kopf: folgt dem Rumpf nur halb, damit der Blick ruhig bleibt
    v.set(0, 0.6, 0.01).applyQuaternion(qR).add(hip);
    k[G.kopf].position.copy(v);
    qK.setFromEuler(eul.set(h.vor * 0.35 + h.kopfNick, h.dreh * 0.8 + h.kopfDreh, h.seit * 0.4 + h.kopfNeig, 'YXZ'));
    k[G.kopf].quaternion.copy(qK);
    k[G.kopf].scale.setScalar(this.kopfK);
    const teil = (i: number, x: number, y: number, z: number, sx: number, sy: number) => {
      Z.set(x, y, z).multiplyScalar(this.kopfK).applyQuaternion(qK).add(v);
      k[i].position.copy(Z);
      k[i].quaternion.copy(qK);
      k[i].scale.set(sx * this.kopfK, sy * this.kopfK, this.kopfK);
    };
    teil(G.augen, 0, 0.245, 0, 1, Math.max(0.08, 1 - h.blinzeln));
    teil(G.brauen, 0, 0.306 + 0.014 * h.brauen, -0.011, 1, 1);
    const m = clamp(h.mund);
    teil(G.mund, 0, 0.142 + 0.012 * m, 0.178, 0.72 + 0.34 * m, 0.26 + 0.86 * m);
    this.mundOrt.set(0, 0.125, 0.23).multiplyScalar(this.kopfK).applyQuaternion(qK).add(v).applyMatrix4(this.welt);

    // Arme
    for (const s of [-1, 1]) {
      const ziel = s < 0 ? h.handR : h.handL;
      const kk = ziel ? (s < 0 ? h.kR : h.kL) : 0;
      S.set(s * this.sw, SCHULTER - 0.035, 0).applyQuaternion(qR).add(hip);
      // locker hängende Hand
      Z.set(s * (this.sw + 0.075), -0.03, 0.075).applyQuaternion(qR).add(hip);
      if (ziel && kk > 0) {
        v.copy(ziel).applyMatrix4(this.um);
        Z.lerp(v, kk);
      }
      pol.set(s * 0.75, -0.75, -0.42).applyQuaternion(qR);
      this.glied(s < 0 ? G.oaR : G.oaL, s < 0 ? G.uaR : G.uaL, S, Z, OA, UA, pol);
      (s < 0 ? this.handR : this.handL).copy(H).applyMatrix4(this.welt);
    }

    if (this.mitBeinen) {
      for (const s of [-1, 1]) {
        const fuss = s < 0 ? this.fussR : this.fussL;
        S.set(s * 0.095, -0.06, 0).applyQuaternion(qT.setFromEuler(eul.set(0, h.dreh * 0.5, 0))).add(hip);
        pol.set(s * 0.12, 0, 1);
        this.glied(s < 0 ? G.osR : G.osL, s < 0 ? G.usR : G.usL, S, fuss, OS, US, pol);
        const b = k[s < 0 ? G.fuR : G.fuL];
        b.position.copy(fuss);
        b.quaternion.setFromEuler(eul.set(0, s * 0.22, 0));
      }
    }
  }

  /** Weltpunkt → lokal */
  lokal(p: Vector3) {
    return p.applyMatrix4(this.um);
  }
  /** Lokaler Punkt → Welt */
  punkt(x: number, y: number, z: number, out: Vector3) {
    return out.set(x, y, z).applyMatrix4(this.welt);
  }
}
