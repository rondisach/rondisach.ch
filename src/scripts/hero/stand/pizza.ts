// Pizza in runden, flachen Formen. Eine Pizza ist ein einziges Netz aus sechs Stücken; der Shader-Zusatz steuert:
//   sauce  0→1  Sauce breitet sich von der Mitte aus
//   belag  0→1  Beläge fallen nacheinander darauf
//   back   0→1  roh → gebacken, braune Punkte am Rand
//   weg         welche Stücke schon genommen sind (Bitmaske)
//   spalt       wie weit die geschnittenen Stücke auseinanderliegen, zug: das vorderste Stück zusätzlich herausgezogen
//   biss   0→1  von der Spitze her abgebissen (für das Stück in der Hand)
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Matrix4, Mesh, MeshDepthMaterial, MeshLambertMaterial, Quaternion, RGBADepthPacking, SphereGeometry, Vector3 } from 'three';
import { rng } from './form';

export type Sorte = 'margherita' | 'salami' | 'crudo' | 'vegetariana' | 'marinara';
export const STUECKE = 6;
const W = (Math.PI * 2) / STUECKE;
const C = (h: number) => new Color(h);

const TEIG_ROH = C(0xf5e6c6);
const TEIG_RAND = C(0xe3a24d);
const TEIG_RAND2 = C(0xcf8434);
const TEIG_MITTE = C(0xf0cb8a);

class Sammler {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  roh: number[] = [];
  mitte: number[] = [];
  info: number[] = [];
  ecke(p: Vector3, n: Vector3, c: Color, r: Color, m: Vector3, typ: number, stueck: number, wann: number) {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.col.push(c.r, c.g, c.b);
    this.roh.push(r.r, r.g, r.b);
    this.mitte.push(m.x, m.y, m.z);
    this.info.push(typ, stueck, wann);
  }
  geometrie() {
    const g = new BufferGeometry();
    const set = (name: string, a: number[], n: number) => g.setAttribute(name, new BufferAttribute(new Float32Array(a), n));
    set('position', this.pos, 3);
    set('normal', this.nor, 3);
    set('color', this.col, 3);
    set('aRoh', this.roh, 3);
    set('aMitte', this.mitte, 3);
    set('aInfo', this.info, 3);
    g.computeBoundingSphere();
    g.boundingSphere!.radius = 1.6;
    return g;
  }
}

const cache = new Map<string, BufferGeometry>();

/** Geometrie mit Radius 1; `nur` = nur dieses eine Stück (für die Hand), `fein` = Riesenpizza */
function geometrie(sorte: Sorte, seed: number, fein: boolean, nur = -1) {
  const key = `${sorte}|${seed}|${fein}|${nur}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const S = new Sammler();
  const r = rng(seed);
  const ph = r() * 6.28;
  const rund = (a: number) => 1 + 0.018 * Math.sin(a * 3 + ph) + 0.014 * Math.sin(a * 5 + ph * 2.3) + 0.006 * Math.sin(a * 11 + ph);
  const dick = (a: number) => 1 + 0.16 * Math.sin(a * 4 + ph * 1.7) + 0.1 * Math.sin(a * 7 + ph);
  const na = fein ? 16 : 7;
  const nr = fein ? 14 : 8;

  // Querschnitt: flache Mitte, runder Rand
  const profil: [number, number][] = [
    [0.001, 0.04],
    [0.4, 0.04],
    [0.74, 0.045],
  ];
  for (let i = 0; i <= nr; i++) {
    const a = Math.PI * (1 - (i / nr) * 1.32);
    profil.push([0.885 + 0.115 * Math.cos(a), 0.052 + 0.125 * Math.sin(a)]);
  }
  const punkt = (i: number, a: number, out: Vector3) => {
    const [pr, ph2] = profil[Math.max(0, Math.min(profil.length - 1, i))];
    const h = i > 2 ? 0.05 + (ph2 - 0.05) * dick(a) : ph2;
    const rr = pr * rund(a);
    return out.set(Math.cos(a) * rr, Math.max(0, h), Math.sin(a) * rr);
  };
  const stuecke = nur >= 0 ? [nur] : Array.from({ length: STUECKE }, (_, i) => i);
  const p1 = new Vector3();
  const p2 = new Vector3();
  const p3 = new Vector3();
  const p4 = new Vector3();
  const n0 = new Vector3();
  const null3 = new Vector3();
  const farbe = (i: number, a: number, out: Color) => {
    if (i <= 2) return out.copy(TEIG_MITTE);
    const u = (i - 3) / nr;
    const fleck = 0.5 + 0.5 * Math.sin(a * 9 + ph) * Math.sin(a * 4 + ph * 3);
    return out.copy(TEIG_RAND).lerp(TEIG_RAND2, 0.55 * fleck * Math.sin(Math.min(1, u * 1.2) * Math.PI)).lerp(TEIG_MITTE, Math.max(0, 0.5 - u * 2.4));
  };
  const c = new Color();
  for (const s of stuecke) {
    const a0 = s * W;
    for (let j = 0; j < na; j++) {
      for (let i = 0; i < profil.length - 1; i++) {
        const quad: [number, number][] = [
          [i, j],
          [i, j + 1],
          [i + 1, j + 1],
          [i, j],
          [i + 1, j + 1],
          [i + 1, j],
        ];
        for (const [ii, jj] of quad) {
          const a = a0 + (jj / na) * W;
          punkt(ii, a, p1);
          punkt(ii + 1, a, p2);
          punkt(ii - 1, a, p3);
          p2.sub(p3);
          n0.set(-Math.sin(a), 0, Math.cos(a));
          // Fläche entlang Querschnitt × entlang Umfang
          p4.crossVectors(n0, p2).normalize();
          S.ecke(p1, p4, farbe(ii, a, c), TEIG_ROH, null3, 0, s, 0);
        }
      }
    }
    // Schnittflächen links und rechts
    for (const seite of [0, 1]) {
      const a = a0 + seite * W;
      n0.set(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(seite ? 1 : -1);
      for (let i = 0; i < profil.length - 1; i++) {
        punkt(i, a, p1);
        punkt(i + 1, a, p2);
        p3.set(p2.x, 0, p2.z);
        p4.set(p1.x, 0, p1.z);
        for (const q of [p1, p2, p3, p1, p3, p4]) S.ecke(q, n0, C(0xf3d9a4), TEIG_ROH, null3, 0, s, 0);
      }
    }
    // Sauce als eigene Schicht
    const nrS = 4;
    const sauce = C(sorte === 'marinara' ? 0xd0391f : 0xd4442a);
    const sauceRoh = C(0xd9452b);
    const sr = (a: number) => 0.785 * rund(a) * (1 + 0.02 * Math.sin(a * 8 + ph) + 0.012 * Math.sin(a * 15 + ph));
    n0.set(0, 1, 0);
    for (let j = 0; j < na; j++)
      for (let i = 0; i < nrS; i++)
        for (const [ii, jj] of [
          [i, j],
          [i, j + 1],
          [i + 1, j + 1],
          [i, j],
          [i + 1, j + 1],
          [i + 1, j],
        ]) {
          const a = a0 + (jj / na) * W;
          const q = (ii / nrS) * sr(a);
          p1.set(Math.cos(a) * q, 0.056 + (ii === nrS ? 0.004 : 0), Math.sin(a) * q);
          S.ecke(p1, n0, sauce, sauceRoh, null3, 1, s, 0);
        }
  }

  /* ---------- Beläge ---------- */
  const m = new Matrix4();
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const nm = new Vector3();
  /** Ein Belag; liegt er über einem Schnitt, bekommt jedes Stück seinen Teil */
  const lege = (g: BufferGeometry, x: number, z: number, y: number, skala: [number, number, number], dreh: number, hex: number, roh: number, wann: number, typ = 2, normal = up) => {
    q.setFromUnitVectors(up, normal).multiply(new Quaternion().setFromAxisAngle(up, dreh));
    m.compose(new Vector3(x, y, z), q, new Vector3(...skala));
    const gg = g.index ? g.toNonIndexed() : g;
    const pp = gg.attributes.position;
    const nn = gg.attributes.normal;
    const mitte = new Vector3(x, y, z);
    const gross = Math.max(skala[0], skala[2]) * 1.05;
    const rr = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    const cc = C(hex);
    const cr = C(roh);
    for (const s of stuecke) {
      let d = ang - (s + 0.5) * W;
      d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
      if (rr > gross && d - W / 2 > Math.asin(gross / rr)) continue;
      for (let i = 0; i < pp.count; i++) {
        p1.fromBufferAttribute(pp, i).applyMatrix4(m);
        nm.fromBufferAttribute(nn, i);
        nm.set(nm.x / skala[0], nm.y / skala[1], nm.z / skala[2]).normalize().applyQuaternion(q);
        S.ecke(p1, nm, cc, cr, mitte, typ, s, wann);
      }
    }
  };
  const K = new SphereGeometry(1, fein ? 18 : 9, fein ? 10 : 6).toNonIndexed();
  /** Unregelmässiger Klecks */
  const klecks = (sd: number) => {
    const g = new SphereGeometry(1, fein ? 20 : 11, fein ? 9 : 5);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const f = 1 + 0.16 * Math.sin(a * 3 + sd) + 0.1 * Math.sin(a * 5 + sd * 2);
      p.setX(i, p.getX(i) * f);
      p.setZ(i, p.getZ(i) * f);
    }
    g.computeVertexNormals();
    return g.toNonIndexed();
  };
  /** Punkte mit Mindestabstand */
  const streue = (n: number, rMax: number, abstand: number, start = 0): [number, number][] => {
    const pts: [number, number][] = [];
    for (let i = 0; i < n * 60 && pts.length < n; i++) {
      const rr = start + Math.sqrt(r()) * (rMax - start);
      const a = r() * 6.283;
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;
      if (pts.every(([u, v]) => Math.hypot(u - x, v - z) > abstand)) pts.push([x, z]);
    }
    return pts;
  };
  const wann = (a: number, b: number) => a + r() * (b - a);

  if (sorte !== 'marinara') {
    const viel = sorte === 'margherita' ? 11 : 9;
    for (const [x, z] of streue(viel, 0.62, 0.27)) {
      const s = 0.105 + r() * 0.055;
      lege(klecks(r() * 6), x, z, 0.062, [s * 1.12, 0.034, s], r() * 6, 0xfff0d2, 0xfffaf0, wann(0, 0.45));
    }
  }
  if (sorte === 'margherita') {
    for (const [x, z] of streue(6, 0.56, 0.34)) {
      const d = r() * 6.28;
      const s = 0.13 + r() * 0.03;
      lege(K, x, z, 0.1, [s, 0.022, s * 0.55], d, 0x3f7f3b, 0x4c9a45, wann(0.6, 1));
      lege(K, x, z, 0.114, [s * 0.86, 0.012, 0.009], d, 0x7fb463, 0x86c06d, wann(0.6, 1));
    }
  } else if (sorte === 'salami') {
    for (const [x, z] of streue(10, 0.62, 0.3)) {
      const w = wann(0.45, 1);
      lege(K, x, z, 0.085, [0.125, 0.022, 0.125], 0, 0xa92f24, 0xb8392c, w);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + x * 9;
        lege(K, x + Math.cos(a) * 0.06, z + Math.sin(a) * 0.06, 0.106, [0.017, 0.006, 0.017], 0, 0xe79a80, 0xf0b09a, w);
      }
    }
  } else if (sorte === 'vegetariana') {
    for (const [x, z] of streue(6, 0.6, 0.36)) {
      const w = wann(0.45, 1);
      lege(K, x, z, 0.083, [0.12, 0.02, 0.12], 0, 0x5d8f3c, 0x5d8f3c, w);
      lege(K, x, z, 0.09, [0.095, 0.018, 0.095], 0, 0xd9dd9a, 0xe6eab0, w);
    }
    for (const [x, z] of streue(6, 0.6, 0.34)) {
      const w = wann(0.45, 1);
      lege(K, x, z, 0.095, [0.075, 0.05, 0.075], 0, 0xe23f27, 0xee4b30, w);
    }
    for (const [x, z] of streue(4, 0.55, 0.4)) lege(klecks(r() * 6), x, z, 0.09, [0.14, 0.02, 0.09], r() * 6, 0x6a4568, 0x7c5279, wann(0.45, 1));
  } else if (sorte === 'crudo') {
    for (const [x, z] of streue(6, 0.52, 0.34)) {
      const d = r() * 6;
      const w = wann(0.4, 0.8);
      lege(klecks(r() * 6), x, z, 0.1, [0.21, 0.035, 0.1], d, 0xdf7f74, 0xdf7f74, w);
      lege(K, x, z, 0.128, [0.17, 0.014, 0.022], d, 0xf6d3c4, 0xf6d3c4, w);
    }
    for (const [x, z] of streue(16, 0.6, 0.15)) lege(K, x, z, 0.14, [0.1, 0.014, 0.034], r() * 6, r() > 0.5 ? 0x4b8a3e : 0x5f9f49, 0x5f9f49, wann(0.7, 1));
    for (const [x, z] of streue(5, 0.5, 0.3)) lege(K, x, z, 0.16, [0.07, 0.01, 0.04], r() * 6, 0xfbe7b2, 0xfbe7b2, wann(0.8, 1));
  } else {
    for (const [x, z] of streue(9, 0.62, 0.26)) lege(K, x, z, 0.075, [0.05, 0.018, 0.034], r() * 6, 0xf4dfa8, 0xfbf0cf, wann(0, 0.6));
    for (const [x, z] of streue(20, 0.66, 0.12)) lege(K, x, z, 0.066, [0.026, 0.01, 0.014], r() * 6, 0x4d6b32, 0x5b7f3a, wann(0.4, 1));
  }

  // Braune Backpunkte auf dem Rand (typ 3: wachsen mit dem Backen)
  const punkte = fein ? 26 : 13;
  for (let i = 0; i < punkte; i++) {
    const a = (i / punkte) * 6.283 + (r() - 0.5) * 0.3;
    const u = Math.PI * (0.28 + r() * 0.42);
    const h = 0.05 + (0.002 + 0.125 * Math.sin(u)) * dick(a);
    const rr = (0.885 + 0.115 * Math.cos(u)) * rund(a);
    const n = new Vector3(Math.cos(a) * Math.cos(u), Math.sin(u), Math.sin(a) * Math.cos(u)).normalize();
    const s = 0.018 + r() * r() * 0.04;
    lege(K, Math.cos(a) * rr, Math.sin(a) * rr, h, [s, 0.007, s * (0.7 + r() * 0.5)], r() * 6, r() > 0.5 ? 0x7a431d : 0x94562a, 0xe8c48a, 0, 3, n);
  }

  const g = S.geometrie();
  cache.set(key, g);
  return g;
}

const VERTEX_KOPF = `
attribute vec3 aRoh; attribute vec3 aMitte; attribute vec3 aInfo;
uniform float uBelag, uBack, uWeg, uSpalt, uZug;
varying vec2 vRuhe; varying float vTyp; varying float vStueck; varying float vHoehe;
`;
const VERTEX = `
vec3 transformed = position;
vRuhe = position.xz; vTyp = aInfo.x; vStueck = aInfo.y; vHoehe = position.y;
if (aInfo.x > 2.5) transformed = aMitte + (position - aMitte) * smoothstep(0.25, 1.0, uBack);
else if (aInfo.x > 1.5) {
  float k = clamp((uBelag * 1.22 - aInfo.z) / 0.22, 0.0, 1.0);
  float fall = 1.0 - k * k;
  transformed = aMitte + (position - aMitte) * smoothstep(0.0, 0.5, k);
  transformed.y += fall * 0.55;
}
float mitteW = (aInfo.y + 0.5) * ${W.toFixed(6)};
transformed.xz += vec2(cos(mitteW), sin(mitteW)) * (uSpalt + (abs(aInfo.y - 1.0) < 0.5 ? uZug : 0.0));
if (mod(floor(uWeg / exp2(aInfo.y) + 0.001), 2.0) > 0.5) transformed = vec3(0.0);
`;
const FRAGMENT_KOPF = `
uniform float uSauce, uBiss;
varying vec2 vRuhe; varying float vTyp; varying float vStueck; varying float vHoehe;
`;
const FRAGMENT = `
{
  float w = atan(vRuhe.y, vRuhe.x);
  float rad = length(vRuhe);
  if (vTyp > 0.5 && vTyp < 1.5 && rad > uSauce * (0.86 + 0.06 * sin(w * 5.0) + 0.04 * sin(w * 9.0 + 1.0))) discard;
  if (vTyp > 1.5) { float d = w - (vStueck + 0.5) * ${W.toFixed(6)}; if (abs(atan(sin(d), cos(d))) > ${(W / 2).toFixed(6)}) discard; }
  if (uBiss > 0.0 && rad < uBiss + 0.05 * abs(sin(w * 7.0))) discard;
}
`;

export interface Pizza extends Mesh {
  u: { uSauce: { value: number }; uBelag: { value: number }; uBack: { value: number }; uWeg: { value: number }; uSpalt: { value: number }; uZug: { value: number }; uBiss: { value: number } };
}

/** Neue Pizza, fertig gebacken; über `u` lassen sich die Zustände steuern */
export function machePizza(sorte: Sorte, seed = 1, o: { fein?: boolean; nur?: number; schatten?: boolean } = {}): Pizza {
  const u = { uSauce: { value: 1.2 }, uBelag: { value: 1 }, uBack: { value: 1 }, uWeg: { value: 0 }, uSpalt: { value: 0 }, uZug: { value: 0 }, uBiss: { value: 0 } };
  const patch = (tiefe: boolean) => (shader: { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string }) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_KOPF}`).replace('#include <begin_vertex>', VERTEX);
    if (!tiefe) shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = mix(aRoh, color.rgb, uBack);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${FRAGMENT_KOPF}`).replace('#include <map_fragment>', `${FRAGMENT}\n#include <map_fragment>`);
  };
  const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  mat.onBeforeCompile = patch(false);
  mat.customProgramCacheKey = () => 'stand-pizza';
  const mesh = new Mesh(geometrie(sorte, seed, !!o.fein, o.nur ?? -1), mat) as unknown as Pizza;
  mesh.u = u;
  mesh.receiveShadow = true;
  mesh.castShadow = o.schatten !== false;
  const d = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  d.onBeforeCompile = patch(true);
  d.customProgramCacheKey = () => 'stand-pizza-tiefe';
  mesh.customDepthMaterial = d;
  return mesh;
}

