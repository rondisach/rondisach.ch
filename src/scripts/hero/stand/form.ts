// Werkzeugkasten für die flache, warme Illustration: runde Formen mit Farbe in den Ecken, in wenige Netze zusammengefasst.
import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  ShaderChunk,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Länge der Schleife in Sekunden */
export const T = 15;

export type V3 = [number, number, number];
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
/** Weich von 0 nach 1 zwischen a und b */
export const seg = (x: number, a: number, b: number) => ease((x - a) / (b - a));
/** 0 → 1 → 1 → 0: steigt von a bis b, hält, fällt von c bis d */
export const halt = (x: number, a: number, b: number, c: number, d: number) => seg(x, a, b) * (1 - seg(x, c, d));
/** 0 → 1 → 0 */
export const huegel = (x: number, a: number, b: number) => (x <= a || x >= b ? 0 : Math.sin(((x - a) / (b - a)) * Math.PI));
/** Schwingung mit k ganzen Perioden pro Schleife – so passt der Schluss immer zum Anfang */
export const welle = (t: number, k: number, phase = 0) => Math.sin((t / T) * k * Math.PI * 2 + phase);
/** Zeit in die Schleife zurückholen */
export const mod = (t: number, m = T) => ((t % m) + m) % m;

export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bewegung von Pose zu Pose: [Zeit, Werte…]. Läuft über das Schleifenende nahtlos weiter. */
export function bahn(keys: number[][]) {
  const n = keys.length;
  const size = keys[0].length - 1;
  const out = new Array<number>(size).fill(0);
  return (time: number) => {
    const t = mod(time);
    let i = n - 1;
    while (i >= 0 && keys[i][0] > t) i--;
    const a = keys[i < 0 ? n - 1 : i];
    const b = keys[(i + 1 + n) % n];
    const ta = i < 0 ? a[0] - T : a[0];
    const tb = i === n - 1 ? b[0] + T : b[0];
    const k = tb > ta ? ease((t - ta) / (tb - ta)) : 1;
    for (let q = 0; q < size; q++) out[q] = lerp(a[q + 1], b[q + 1], k);
    return out;
  };
}

export interface Platz {
  p?: V3;
  r?: V3;
  s?: number | V3;
}
const _p = new Vector3();
const _q = new Quaternion();
const _s = new Vector3();
const _e = new Euler();
const _m = new Matrix4();
const _n = new Matrix3();
const _v = new Vector3();
const _c = new Color();

export function matrix(o: Platz = {}, out = new Matrix4()) {
  _p.set(...(o.p ?? [0, 0, 0]));
  _q.setFromEuler(_e.set(...(o.r ?? [0, 0, 0])));
  if (typeof o.s === 'number') _s.setScalar(o.s);
  else _s.set(...(o.s ?? [1, 1, 1]));
  return out.compose(_p, _q, _s);
}

export type Farbe = number | ((p: Vector3, out: Color) => void);

/** Sammelt Formen mit ihrer Farbe zu einem einzigen Netz. `knochen` ordnet Teile einem Gelenk zu (für Personen). */
export class Form {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private bone: number[] = [];
  /** Zusätzliche Verschiebung für alles, was folgt */
  basis = new Matrix4();
  knochen = 0;

  add(geo: BufferGeometry, farbe: Farbe, platz: Platz = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const m = matrix(platz, _m).premultiply(this.basis);
    _n.getNormalMatrix(m);
    const flip = m.determinant() < 0;
    const p = g.attributes.position;
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const k = flip ? i - (i % 3) + (2 - (i % 3)) : i;
      _v.fromBufferAttribute(p, k);
      if (typeof farbe === 'number') _c.setHex(farbe);
      else farbe(_v, _c);
      _v.applyMatrix4(m);
      this.pos.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(n, k).applyMatrix3(_n).normalize();
      this.nor.push(_v.x, _v.y, _v.z);
      this.col.push(_c.r, _c.g, _c.b);
      this.bone.push(this.knochen);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
    return this;
  }

  geometrie(mitKnochen = false) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    if (mitKnochen) {
      const idx = new Uint16Array(this.bone.length * 4);
      const w = new Float32Array(this.bone.length * 4);
      this.bone.forEach((b, i) => {
        idx[i * 4] = b;
        w[i * 4] = 1;
      });
      g.setAttribute('skinIndex', new BufferAttribute(idx, 4));
      g.setAttribute('skinWeight', new BufferAttribute(w, 4));
    }
    g.computeBoundingSphere();
    return g;
  }

  netz(mat: Material = MATT, schatten = true) {
    const m = new Mesh(this.geometrie(), mat);
    m.castShadow = schatten;
    m.receiveShadow = true;
    return m;
  }
}

/** Matt und ohne Glanz: Licht und weiche Schatten machen die Form. */
export const MATT = new MeshLambertMaterial({ vertexColors: true });
/** Leuchtet selbst (Lämpchen, Glut, Flamme) */
export const LICHT = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });

/* ---------- Grundformen ---------- */

let fein = 1;
/** Handy: rundere Formen mit weniger Flächen bauen */
export const setzeFeinheit = (k: number) => (fein = k);
const teile = (n: number) => Math.max(6, Math.round(n * fein));

export const box = (w: number, h: number, d: number, r = 0.03, s = fein < 1 ? 1 : 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2, h / 2, d / 2));
export const kugel = (r = 1, seg = 18) => new SphereGeometry(r, teile(seg), teile(seg * 0.7));
export const zyl = (r1: number, r2: number, h: number, seg = 24) => new CylinderGeometry(r1, r2, h, teile(seg));
export const kapsel = (r: number, len: number, seg = 14) => new CapsuleGeometry(r, len, fein < 1 ? 3 : 4, teile(seg));
export const dreh = (pts: [number, number][], seg = 28) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), teile(seg));

/** Runder Stab zwischen zwei Punkten */
export function stab(a: V3, b: V3, r: number, seg = 8) {
  const von = new Vector3(...a);
  const d = new Vector3(...b).sub(von);
  const g = new CapsuleGeometry(r, d.length(), 4, seg);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize()));
  return g.translate(von.x + d.x / 2, von.y + d.y / 2, von.z + d.z / 2);
}

/** Ausgeschnittene Platte mit runder Kante – der Relief-Look der Illustration */
export function platte(shape: Shape | Shape[], tiefe: number, kante = 0.02, curveSegments = 12) {
  const g = new ExtrudeGeometry(shape, { depth: Math.max(0.001, tiefe - 2 * kante), bevelEnabled: kante > 0, bevelSize: kante, bevelThickness: kante, bevelOffset: -kante, bevelSegments: 3, curveSegments });
  g.translate(0, 0, kante);
  return toCreasedNormals(g, 0.7);
}

export function rundRechteck(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Weichere Schatten: mehr Messpunkte als die Vorgabe von Three.js, sonst wird der weite Schatten körnig. */
export function weicheSchatten(proben: number) {
  const key = 'shadowmap_pars_fragment' as const;
  const src = ShaderChunk[key];
  const neu = src.replace(
    /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5, phi \)[\s\S]*?\) \* 0\.2;/,
    `shadow = 0.0;
				for ( int i = 0; i < ${proben}; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, ${proben}, phi ) * radius, shadowCoord.z ) );
				shadow /= ${proben}.0;`,
  );
  (ShaderChunk as Record<string, string>)[key] = neu;
}
