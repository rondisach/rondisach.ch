// Regie der Stand-Animation: eine nahtlose Schleife von 15 Sekunden. Ablauf und Gründe stehen in REGIE.md.
// Jedes Bild hängt nur von der Zeit t ab (kein Zufall, kein Gedächtnis) – darum passt der Schluss genau zum Anfang.
import type { Wetter } from '../../../lib/wetter';
import { CanvasTexture, Color, DirectionalLight, DoubleSide, Euler, Group, HemisphereLight, Matrix4, Mesh, MeshBasicMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Points, BufferGeometry, Float32BufferAttribute, PointsMaterial, AdditiveBlending, Quaternion, Scene, ShaderMaterial, SRGBColorSpace, Vector3, WebGLRenderer } from 'three';
import { bahn, clamp, Form, halt, huegel, kugel, lerp, mod, seg, setzeFeinheit, T, weicheSchatten, welle, type V3 } from './form';
import { machePizza, type Pizza } from './pizza';
import { baueGlas, baueKelle, baueSchaufel, baueStand, baueStehtisch, F, L, STIEL } from './stand';
import { Person, type Aussehen } from './leute';

/** Auf diesem Moment steht das Standbild (Platzhalter beim Laden, «reduzierte Bewegung»); hier beginnt auch die Schleife. */
export const START = 13.45;

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);

interface Lage {
  p: Vector3;
  q: Quaternion;
}
const lage = (): Lage => ({ p: new Vector3(), q: new Quaternion() });

export interface Optionen {
  kompakt?: boolean;
}

export function createStand(canvas: HTMLCanvasElement, o: Optionen = {}) {
  const kompakt = !!o.kompakt;
  setzeFeinheit(kompakt ? 0.75 : 1);
  weicheSchatten(kompakt ? 10 : 16);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();

  /* ---------- Licht: warm von links vorne, Schatten leicht pflaumenfarbig ---------- */
  const sonne = new DirectionalLight(0xfff3e0, 2.6);
  sonne.position.set(-4.6, 7.4, 9.5);
  sonne.target.position.set(0, 1.6, 0);
  sonne.castShadow = true;
  sonne.shadow.mapSize.setScalar(kompakt ? 1024 : 2048);
  const sc = sonne.shadow.camera;
  const sw = kompakt ? 4.2 : 5.4;
  sc.left = -sw;
  sc.right = sw;
  sc.top = 4.4;
  sc.bottom = -4.2;
  sc.near = 4;
  sc.far = 20;
  sonne.shadow.radius = kompakt ? 9 : 18;
  sonne.shadow.bias = kompakt ? -0.002 : -0.0012;
  sonne.shadow.normalBias = kompakt ? 0.045 : 0.025;
  scene.add(sonne, sonne.target);
  const himmelslicht = new HemisphereLight(0xfff0e2, 0xa27a84, 1.8);
  scene.add(himmelslicht);
  const glutlicht = new PointLight(0xff8a3c, 2.4, 3.2, 1.6);
  glutlicht.position.set(L.ofen.x - 0.45, L.ofen.y + 0.55, L.ofen.z + 1.25);
  scene.add(glutlicht);
  const laterne = new PointLight(0xffc877, 0.9, 5, 1.2);
  laterne.position.set(-0.2, 2.0, 0.75);
  scene.add(laterne);
  // Strahler vor dem Schild: Am Abend und in der Nacht leuchtet das Logo, statt grau zu werden
  const schildlicht = new PointLight(0xffe2b4, 0, 4.2, 1.3);
  schildlicht.position.set(L.schild[0], L.schild[1] + 0.2, L.schild[2] + 1.9);
  scene.add(schildlicht);

  const stand = baueStand(kompakt);
  scene.add(stand.gruppe);

  /* ---------- Pizzen ---------- */
  const riese = new Group();
  const riesenPizza = machePizza('margherita', 5, { fein: true });
  riesenPizza.rotation.x = Math.PI / 2;
  const riesenRoll = new Group();
  riesenRoll.add(riesenPizza);
  riese.add(riesenRoll);
  riese.position.set(...L.riese.p);
  scene.add(riese);

  const R = L.R;
  const lauf = [machePizza('margherita', 3), machePizza('margherita', 3)];
  scene.add(...lauf);
  const teigForm = new Form();
  teigForm.add(kugel(0.115, 22), 0xf7e8cc);
  const teig = teigForm.netz();
  scene.add(teig);

  // Feste Pizzen auf dem Buffet: hinten ganze, vorne geschnittene
  const steh = (p: Pizza, x: number, y: number, z: number, neigung: number, drehung: number) => {
    p.scale.setScalar(R);
    p.position.set(x, y, z);
    p.quaternion.setFromAxisAngle(X, neigung).multiply(new Quaternion().setFromAxisAngle(Y, drehung));
    scene.add(p);
    return p;
  };
  const [px, py, pz] = L.platz.p;
  const links = steh(machePizza('salami', 4), px - 0.87, py, pz, L.platz.neigung, 0.3);
  links.u.uSpalt.value = 0.05;
  links.u.uWeg.value = 1 << 1;
  const rechts = steh(machePizza('crudo', 6), px + 0.87, py, pz, L.platz.neigung, 0.1);
  rechts.u.uSpalt.value = 0.05;
  (['vegetariana', 'margherita', 'marinara', 'salami'] as const).forEach((s, i) => steh(machePizza(s, 11 + i), px - 1.02 + i * 0.68, 0.93, 1.0, 0.95, i * 1.3));

  /* ---------- Werkzeug ---------- */
  const schaufel = baueSchaufel();
  scene.add(schaufel);
  const kelle = baueKelle();
  scene.add(kelle);

  /* ---------- Personen ---------- */
  // Das sind wir, nach den Fotos auf «über uns»: Maurice (Locken, gestreiftes T-Shirt) am Teig,
  // Andrin (dunkle Fransen, schwarze Brille) am Ofen, beide mit dunkelblauer Schürze
  const TEAM = { unten: 0x35343a, aermel: 'kurz', ohneBeine: true, schuerze: 0x2c4078 } as const;
  const teigPerson = new Person({ ...TEAM, haut: 0xf3c6a0, haar: 0xb98a4c, frisur: 'lockenkopf', oben: 0xf4efe4, streifen: 0x27304c, gross: 0.97, breit: 1.02 }, [L.brett.p[0], L.dielen, -0.52], 0, 0.3);
  const ofenPerson = new Person({ ...TEAM, haut: 0xf4caa8, haar: 0x2c2220, frisur: 'fransen', brille: 'eckig', oben: 0x26304f, gross: 1.0 }, [0.32, L.dielen, -0.56], 0, 1.7);

  type Gast = { p: Person; stueck?: Pizza; glas?: Object3D; griffe?: number[]; rolle: string; seite: 1 | -1 };
  const gaeste: Gast[] = [];
  const gast = (rolle: string, a: Aussehen, ort: V3, blick: number, phase: number, extra: Partial<Gast> = {}) => {
    const p = new Person(a, ort, blick, phase);
    const g: Gast = { p, rolle, seite: 1, ...extra };
    if (g.stueck) scene.add(g.stueck);
    if (g.glas) scene.add(g.glas);
    gaeste.push(g);
    return g;
  };
  const stueck = (s: 'margherita' | 'salami' | 'crudo', seed: number) => machePizza(s, seed, { nur: 1 });

  gast('greift', { haut: 0xf0bd92, haar: 0x9c4a24, frisur: 'bob', oben: 0xecb84a, unten: 0x4c5b6b, aermel: 'lang', gross: 0.94, breit: 0.94 }, [-2.0, 0, 1.95], 0.95, 0.4, { seite: 1, stueck: stueck('margherita', 3), griffe: [11.75, 2.0, 6.6] });
  gast('greift', { haut: 0x9a623f, haar: 0x2a1c18, frisur: 'locken', oben: 0x6f9a8d, unten: 0x3d3a3c, aermel: 'lang', gross: 0.84, breit: 0.94 }, [1.42, 0, 2.02], -0.95, 2.1, { seite: -1, stueck: stueck('margherita', 3), griffe: [12.85, 3.7, 8.2] });
  gast('kind', { haut: 0xf5cba6, haar: 0xd99a4a, frisur: 'zopf', oben: 0xcd432c, unten: 0x44607a, aermel: 'kurz', gross: 0.66, kind: true }, kompakt ? [-2.5, 0, 2.2] : [-2.72, 0, 2.3], 0.5, 3.0, { stueck: stueck('salami', 4), seite: 1 });
  if (kompakt) {
    gast('trinkt', { haut: 0xf2c8a4, haar: 0xd8d3cb, frisur: 'dutt', oben: 0x8c5a6b, unten: 0x4a4446, aermel: 'lang', rock: true, brille: true, gross: 0.92 }, [2.32, 0, 1.75], -0.55, 1.2, { glas: baueGlas(0xc94b3a), seite: 1 });
  } else {
    scene.add(baueStehtisch(-3.02, 1.02));
    gast('trinkt', { haut: 0x7a4a30, haar: 0x211815, frisur: 'lang', oben: 0xe07a4c, unten: 0x5a4650, aermel: 'kurz', rock: true, gross: 0.95 }, [-2.62, 0, 0.98], -0.35, 1.2, { glas: baueGlas(0xe9b04a), seite: -1 });
    gast('trinkt', { haut: 0xf0c09a, haar: 0xb9b2a8, frisur: 'glatze', bart: 0xcfc8be, oben: 0x4f7489, unten: 0x3f3a3b, aermel: 'lang', gross: 0.99, breit: 1.12 }, [-3.5, 0, 1.12], 0.75, 4.0, { glas: baueGlas(0xe9b04a), seite: 1 });
    gast('trinkt', { haut: 0xf2c8a4, haar: 0xd8d3cb, frisur: 'dutt', oben: 0x8c5a6b, unten: 0x4a4446, aermel: 'lang', rock: true, brille: true, gross: 0.91 }, [2.72, 0, 1.62], 0.5, 1.9, { glas: baueGlas(0xc94b3a), seite: 1 });
    gast('trinkt', { haut: 0xe0a878, haar: 0x2a1f1b, bart: 0x2a1f1b, frisur: 'kappe', kappe: 0x55853f, oben: 0xf3e3c3, unten: 0x5d6b52, aermel: 'kurz', gross: 1.03 }, [3.48, 0, 1.42], -0.62, 5.1, { glas: baueGlas(0xc94b3a), seite: -1 });
  }
  scene.add(teigPerson.mesh, ofenPerson.mesh, ...gaeste.map((g) => g.p.mesh));

  /* ---------- Dampf und Lichtschein ---------- */
  const dampf = (b: number, h: number, staerke: number) => {
    const m = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { uZeit: { value: 0 }, uK: { value: 0 }, uS: { value: staerke } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec2 vUv; uniform float uZeit, uK, uS;
        float faden(float x, float y, float ph, float hoehe) {
          float yy = y / hoehe;
          float mitte = x + 0.055 * sin(y * 9.0 - uZeit * 2.0 + ph) * (0.3 + y);
          float breite = mix(0.012, 0.05, yy);
          float a = smoothstep(breite, breite * 0.25, abs(mitte));
          return a * smoothstep(0.0, 0.18, yy) * smoothstep(1.0, 0.45, yy);
        }
        void main(){
          float a = faden(vUv.x - 0.28, vUv.y, 0.0, 0.8) + faden(vUv.x - 0.5, vUv.y, 2.1, 1.0) + faden(vUv.x - 0.72, vUv.y, 4.0, 0.72);
          gl_FragColor = vec4(1.0, 0.985, 0.95, clamp(a, 0.0, 1.0) * uK * uS);
        }`,
    });
    const mesh = new Mesh(new PlaneGeometry(b, h), m);
    mesh.renderOrder = 5;
    scene.add(mesh);
    return { mesh, m };
  };
  const dBuffet = dampf(0.62, 0.72, 0.9);
  dBuffet.mesh.position.set(px, py + 0.5, pz + 0.1);
  const dRiese = dampf(1.3 * L.riese.r, 0.8 * L.riese.r, 0.95);
  dRiese.mesh.position.set(L.riese.p[0], L.riese.p[1] + 1.18 * L.riese.r, L.riese.p[2]);

  const schein = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!;
    const v = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    v.addColorStop(0, 'rgba(255,214,140,0.75)');
    v.addColorStop(0.35, 'rgba(255,190,100,0.22)');
    v.addColorStop(1, 'rgba(255,180,90,0)');
    x.fillStyle = v;
    x.fillRect(0, 0, 64, 64);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(stand.lampenOrte.flatMap((p) => [p.x, p.y, p.z + 0.06]), 3));
    const p = new Points(g, new PointsMaterial({ map: new CanvasTexture(c), size: 0.42, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    p.renderOrder = 4;
    scene.add(p);
    return p.material;
  })();

  /* ---------- Orte und Haltungen der Pizza ---------- */
  const qBrett = new Quaternion().setFromAxisAngle(X, L.brett.neigung);
  const qPlatz = new Quaternion().setFromAxisAngle(X, L.platz.neigung);
  const brettPunkt = (x: number, y: number, z: number, out: Vector3) => out.set(x, y, z).applyQuaternion(qBrett).add(_o.set(...L.brett.p));
  const _o = new Vector3();
  const _v = new Vector3();
  const _w = new Vector3();
  const _q = new Quaternion();
  const _e = new Euler();
  const _c = new Color();

  /* Schaufel: [Zeit, x, y, z des Blatts, Richtung, Neigung, Kippen zum Betrachter] */
  const links90 = -1.43;
  const SCH: number[][] = [
    [0, -0.42, 2.0, -0.02, -1.15, 0.72, 1.15],
    [4.55, -0.42, 2.0, -0.02, -1.15, 0.72, 1.15],
    [4.95, -0.42, 1.5, 0.08, links90, 0.02, 0.36],
    [5.4, -1.14, 1.155, 0.1, links90, -0.03, 0.42],
    [5.6, -1.02, 1.36, 0.16, links90 + 0.12, 0.05, 0.36],
    [6.0, 0.35, 1.46, 0.95, 0.05, 0.03, 0.3],
    [6.4, 1.08, 1.36, 0.08, 1.75, 0, 0.16],
    [6.8, 1.62, 1.285, -0.36, 1.84, 0, 0.04],
    [7.15, 1.02, 1.32, 0.02, 1.8, 0, 0.1],
    [7.45, 1.3, 1.275, -0.2, 1.84, 0, 0.03],
    [7.9, 1.24, 1.275, -0.12, 1.92, 0, 0.03],
    [8.15, 1.08, 1.3, -0.02, 1.8, 0, 0.06],
    [8.4, 1.3, 1.275, -0.2, 1.84, 0, 0.03],
    [8.85, 1.24, 1.275, -0.12, 1.92, 0, 0.03],
    [9.05, 1.1, 1.3, 0.0, 1.82, 0, 0.05],
    [9.35, 1.62, 1.28, -0.36, 1.84, 0, 0.04],
    [9.75, 1.0, 1.42, 0.12, 1.66, 0.04, 0.2],
    [10.3, 0.02, 1.5, 0.98, -0.1, -0.05, 0.3],
    [10.85, px, py + 0.02, pz + 0.01, -0.3, -0.5, 0.1],
    [11.0, px, py + 0.02, pz + 0.01, -0.3, -0.5, 0.1],
    [11.35, -0.05, 1.28, 1.06, -0.2, -0.2, 0.1],
    [12.1, -0.42, 2.0, -0.02, -1.15, 0.72, 1.15],
  ];
  const richt = (yaw: number, pitch: number, out: Vector3) => out.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  // Bewegt wird der Griff (nicht das Blatt): So schwingt das Blatt in einem Bogen um die Person
  const GRIFF = STIEL + 0.12;
  const schBahn = bahn(
    SCH.map(([t, x, y, z, yaw, pitch, kipp]) => {
      richt(yaw, pitch, _v);
      return [t, x - _v.x * GRIFF, y - _v.y * GRIFF, z - _v.z * GRIFF, yaw, pitch, kipp];
    }),
  );
  const blatt = lage();
  const griff = new Vector3();
  const achse = new Vector3();
  let schYaw = 0;
  const schaufelLage = (t: number) => {
    const [gx, gy, gz, yaw, pitch, kipp] = schBahn(t);
    schYaw = yaw;
    richt(yaw, pitch, achse);
    griff.set(gx, gy, gz);
    blatt.p.copy(griff).addScaledVector(achse, GRIFF);
    blatt.q.setFromEuler(_e.set(-pitch, yaw, kipp * Math.sin(yaw), 'YXZ'));
  };

  const ofenMitte = new Vector3(L.ofen.x - 0.05, L.ofen.y, L.ofen.z + 0.04);
  const ofenDrehung = bahn([
    [0, 0],
    [7.45, 0],
    [7.9, 2.0],
    [8.4, 2.0],
    [8.85, 4.0],
    [14.8, 4.0],
    [14.99, 0],
  ]);
  const AUF = 5.42;
  const IN = 6.82;
  const RAUS = 9.38;
  const DA = 10.9;
  const REIHE = [2, 0, 3, 5, 1, 4]; // in dieser Reihenfolge verschwinden die Stücke
  const GRIFFE = [11.75, 12.85, 17.0, 18.7, 21.6, 23.2];

  const setzePizza = (p: Pizza, tau: number) => {
    // Form: vom Teigling zum Fladen
    p.visible = tau > 0.95 && tau < 24.5;
    if (!p.visible) return;
    const s = lerp(0.6, 1, seg(tau, 1.1, 2.45));
    const hoch = lerp(1.25, 1, seg(tau, 1.1, 2.3));
    p.scale.set(R * s, R * hoch, R * s);
    p.u.uSauce.value = 1.1 * seg(tau, 3.05, 3.95);
    p.u.uBelag.value = clamp((tau - 4.25) / 0.85);
    p.u.uBack.value = seg(tau, IN + 0.2, RAUS);
    const schnitt = seg(tau, DA + 0.25, DA + 0.55);
    p.u.uSpalt.value = 0.05 * schnitt + 0.03 * huegel(tau, DA + 0.25, DA + 0.75);
    let weg = 0;
    GRIFFE.forEach((g, i) => {
      if (tau >= g) weg |= 1 << REIHE[i];
    });
    p.u.uWeg.value = weg;
    // Ort
    if (tau < AUF) {
      const lift = 0.16 * huegel(tau, 1.55, 2.25);
      brettPunkt(0, lift - 0.008, 0, p.position);
      p.quaternion.copy(qBrett).multiply(_q.setFromAxisAngle(Y, 2.4 * seg(tau, 0.5, 2.4) - 2.4));
      p.scale.multiplyScalar(1);
      const k = seg(tau, AUF - 0.14, AUF);
      if (k > 0) {
        p.position.lerp(blatt.p, k);
        p.quaternion.slerp(blatt.q, k);
      }
    } else if (tau < IN) {
      p.position.copy(blatt.p);
      p.quaternion.copy(blatt.q);
    } else if (tau < RAUS) {
      const k = seg(tau, IN, IN + 0.14);
      p.position.copy(ofenMitte);
      p.quaternion.setFromAxisAngle(Y, 1.84 + ofenDrehung(tau)[0]);
      if (k < 1) {
        // die Schaufel wird darunter weggezogen, die Pizza bleibt liegen
        p.position.y = lerp(1.285, ofenMitte.y, k);
      }
    } else if (tau < DA) {
      p.position.copy(blatt.p);
      p.quaternion.copy(blatt.q).multiply(_q.setFromAxisAngle(Y, 4.0));
    } else {
      p.position.set(px, py, pz);
      p.quaternion.copy(qPlatz).multiply(_q.setFromAxisAngle(Y, 0));
      const k = 1 - seg(tau, DA, DA + 0.18);
      if (k > 0) {
        p.position.y += 0.02 * k;
        p.quaternion.slerp(_q.copy(blatt.q).multiply(new Quaternion().setFromAxisAngle(Y, 4.0)), k);
      }
      // kleiner Hüpfer beim Landen
      const h = huegel(tau, DA + 0.02, DA + 0.3);
      p.scale.y *= 1 + 0.5 * h;
    }
  };

  /* ---------- Hände der Person am Teig (auf dem Brett: x, Höhe, z) ---------- */
  const teigR = bahn([
    [0, -0.08, 0.17, 0.06],
    [0.42, -0.09, 0.09, 0.08],
    [0.72, -0.1, 0.17, 0.06],
    [0.95, -0.12, 0.07, 0.08],
    [1.5, -0.2, 0.09, 0.06],
    [1.9, -0.27, 0.22, 0.02],
    [2.4, -0.33, 0.08, 0.04],
    [2.75, -0.43, 0.06, 0.12],
    [5.1, -0.43, 0.06, 0.12],
    [5.9, -0.09, 0.42, 0.14],
    [6.2, -0.16, 0.42, 0.14],
    [6.45, -0.09, 0.42, 0.14],
    [6.9, -0.36, 0.06, 0.16],
    [7.6, -0.05, 0.06, 0.1],
    [8.3, -0.34, 0.06, 0.02],
    [9.0, -0.44, 0.07, 0.14],
    [13.2, -0.44, 0.07, 0.14],
    [13.95, -0.86, 0.16, 0.02],
    [14.3, -0.82, 0.3, 0.02],
    [14.85, -0.1, 0.2, 0.04],
  ]);
  const teigL = bahn([
    [0, 0.12, 0.17, 0.05],
    [0.42, 0.09, 0.09, 0.08],
    [0.72, 0.1, 0.17, 0.06],
    [0.95, 0.12, 0.07, 0.08],
    [1.5, 0.2, 0.09, 0.06],
    [1.9, 0.27, 0.22, 0.02],
    [2.35, 0.33, 0.08, 0.04],
    [2.8, 0.63, 0.34, -0.02],
    [3.1, 0.06, 0.36, 0.02],
    [3.95, 0.12, 0.36, 0.02],
    [4.15, 0.62, 0.36, -0.02],
    [4.4, 0.98, 0.16, 0.02],
    [4.62, 0.16, 0.32, 0.0],
    [4.82, -0.08, 0.32, 0.06],
    [4.95, 0.1, 0.32, 0.08],
    [5.15, 0.14, 0.44, -0.16],
    [5.5, 0.14, 0.44, -0.16],
    [5.9, 0.02, 0.42, 0.16],
    [6.2, 0.09, 0.42, 0.16],
    [6.45, 0.02, 0.42, 0.16],
    [6.9, 0.44, 0.07, 0.14],
    [11.3, 0.44, 0.07, 0.14],
    [11.9, 0.5, 0.82, 0.05],
    [13.0, 0.5, 0.82, 0.05],
    [13.6, 0.44, 0.07, 0.14],
    [14.4, 0.44, 0.07, 0.14],
  ]);

  const hR = new Vector3();
  const hL = new Vector3();
  const reden = (t: number, a: number, b: number, ph: number) => halt(t, a, a + 0.25, b - 0.25, b) * (0.42 + 0.3 * welle(t, 41, ph) + 0.12 * welle(t, 67, ph * 2));
  const lachen = (t: number, a: number, b: number) => halt(t, a, a + 0.3, b - 0.45, b);
  const blinzeln = (t: number, ph: number) => huegel(mod(t + ph, T / 4), 0, 0.17) + huegel(mod(t + ph * 2.7, T / 2), 1.2, 1.36);
  const atmen = (p: Person, t: number, k = 1) => {
    p.h.dy = 0.006 * k * welle(t, 4, p.phase);
    p.h.kopfNeig = 0.035 * k * welle(t, 2, p.phase * 1.7);
    p.h.blinzeln = clamp(blinzeln(t, p.phase));
    p.h.seit = 0.018 * k * welle(t, 1, p.phase);
  };

  function team(t: number) {
    /* Person am Teig */
    const a = teigPerson;
    atmen(a, t, 0.7);
    const arbeit = 1 - seg(t, 5.0, 5.7) + seg(t, 13.6, 14.4);
    const [rx, ry, rz] = teigR(t);
    brettPunkt(rx, ry, rz, hR);
    const [lx, ly, lz] = teigL(t);
    brettPunkt(lx, ly, lz, hL);
    // Saucenspirale
    const sp = halt(t, 3.0, 3.15, 3.8, 3.98);
    const sr = 0.04 + 0.15 * clamp((t - 3.05) / 0.85);
    hL.x += sp * Math.cos((t - 3) * 12) * sr;
    hL.z += sp * Math.sin((t - 3) * 12) * sr * 0.9;
    hL.y -= sp * Math.sin((t - 3) * 12) * sr * 0.4;
    // Winken zu den Gästen
    hL.x += 0.09 * halt(t, 11.8, 12.0, 12.8, 13.0) * Math.sin((t - 11.8) * 11);
    a.h.handR = hR;
    a.h.handL = hL;
    const druck = huegel(t, 0.15, 0.7) + huegel(t, 0.8, 1.35);
    a.h.vor = 0.1 + 0.16 * arbeit + 0.09 * druck;
    a.h.dz = 0.1 * arbeit;
    a.h.dreh = 0.14 * halt(t, 2.5, 2.8, 4.0, 4.6) + 0.22 * halt(t, 5.6, 6.2, 8.4, 9.2) - 0.3 * huegel(t, 13.3, 14.7);
    a.h.kopfNick = 0.3 * arbeit - 0.02;
    a.h.kopfDreh = 0.42 * halt(t, 5.7, 6.4, 8.6, 9.3) + 0.12 * halt(t, 9.8, 10.4, 11, 11.6) - 0.32 * huegel(t, 13.3, 14.6);
    a.h.mund = Math.max(0.12, reden(t, 6.3, 7.6, 0.4), 0.9 * lachen(t, 11.6, 13.2));
    a.h.brauen = lachen(t, 11.6, 13.0) + 0.6 * huegel(t, 4.6, 5.6);
    a.stelle();

    /* Person am Ofen: der Körper folgt der Schaufel */
    schaufelLage(t);
    const b = ofenPerson;
    atmen(b, t, 0.7);
    const drehung = clamp(schYaw * 0.55, -0.85, 1.0);
    b.h.dreh = drehung;
    // Hände am Stiel: die hintere am Griff, die vordere ein Stück weiter vorne
    const hinten = 0.14;
    const vorne = 0.58;
    hR.copy(griff).addScaledVector(achse, hinten);
    hL.copy(griff).addScaledVector(achse, vorne);
    // Becken so verschieben, dass beide Hände hinkommen
    _v.copy(hR).add(hL).multiplyScalar(0.5);
    b.punkt(0, 1.02, 0, _w);
    _v.sub(_w);
    const soll = 0.36;
    b.h.dx = clamp(_v.x - Math.sin(drehung) * soll, -0.34, 0.36);
    b.h.dz = clamp(_v.z - Math.cos(drehung) * soll, -0.25, 0.4);
    b.h.vor = 0.05 + 0.3 * halt(t, 10.2, 10.75, 11.05, 11.5) + 0.1 * halt(t, 6.4, 6.75, 9.3, 9.7);
    b.h.handR = hR;
    b.h.handL = hL;
    const blickOfen = halt(t, 6.2, 6.7, 9.4, 9.9);
    const blickBrett = halt(t, 0.4, 1.0, 5.2, 5.7) + seg(t, 14.4, 14.9);
    const blickGaeste = halt(t, 10.1, 10.6, 14.2, 14.7);
    b.h.kopfDreh = -drehung * 0.55 + 0.42 * blickOfen - 0.42 * blickBrett - 0.18 * blickGaeste;
    b.h.kopfNick = 0.16 * blickOfen + 0.1 * blickBrett + 0.24 * halt(t, 10.3, 10.7, 11, 11.5);
    b.h.mund = Math.max(0.12, reden(t, 1.3, 2.7, 1.1), 0.85 * lachen(t, 11.7, 13.9));
    b.h.brauen = 0.8 * lachen(t, 11.7, 13.6) + 0.5 * huegel(t, 7.2, 9.0);
    b.stelle();
    schaufel.position.copy(blatt.p);
    schaufel.quaternion.copy(blatt.q);

    // Kelle: liegt in der Sauce, bis die Hand sie nimmt
    const kk = halt(t, 2.72, 2.8, 4.1, 4.18);
    kelle.position.set(-0.28, L.theke + 0.29, 0.12).lerp(a.handL, kk);
    kelle.rotation.set(0.1, 0, -0.9 * (1 - kk));
  }

  /* ---------- Gäste ---------- */
  const ziel = new Vector3();
  const qH = new Quaternion();
  const rest = new Vector3();
  const mundZiel = new Vector3();
  const halteStueck = (p: Person, s: Pizza, hand: Vector3, biss: number, schraeg: number) => {
    // Spitze zeigt zum Mund, Rand liegt in der Hand
    _v.subVectors(hand, p.mundOrt);
    _v.y *= 0.55;
    _v.normalize();
    _w.set(0.0, 1, 0.55 + schraeg).normalize();
    _w.addScaledVector(_v, -_w.dot(_v)).normalize();
    _o.crossVectors(_w, _v);
    _m.makeBasis(_o, _w, _v);
    qH.setFromRotationMatrix(_m);
    s.quaternion.copy(qH);
    s.scale.setScalar(R * 0.98);
    s.position.copy(hand).addScaledVector(_v, -R * 0.94).addScaledVector(_w, 0.035);
    s.u.uBiss.value = biss;
  };
  const _m = new Matrix4();

  function gastBewegung(g: Gast, t: number) {
    const p = g.p;
    const h = p.h;
    atmen(p, t);
    h.vor = 0.02;
    h.dreh = 0;
    h.dx = 0.02 * welle(t, 2, p.phase);
    h.dz = 0;
    h.kopfNick = 0;
    h.handL = null;
    h.handR = null;
    h.kL = 1;
    h.kR = 1;
    h.kopfDreh = 0.1 * welle(t, 2, p.phase * 2.1);
    h.brauen = 0.3 + 0.3 * welle(t, 3, p.phase);
    const lach = lachen(t, 13.0 + 0.12 * (p.phase % 1), 14.7);
    h.mund = Math.max(0.1, 0.95 * lach);
    h.dy += 0.012 * lach * Math.abs(welle(t, 52, p.phase));

    if (g.rolle === 'greift') {
      const s = g.stueck!;
      // Welcher Griff ist gerade dran?
      let nr = 0;
      let d = 99;
      g.griffe!.forEach((z, i) => {
        const dd = mod(t - z + 0.95) - 0.95;
        if (dd < d) {
          d = dd;
          nr = i;
        }
      });
      const stk = REIHE[nr * 2 + (g.seite === 1 ? 0 : 1)];
      const wi = (stk + 0.5) * (Math.PI / 3);
      // Hinlehnen und zurück: ein kleiner Schritt zum Buffet
      const hin = halt(d, -0.95, -0.08, 0.12, 0.95);
      ziel.set(Math.cos(wi) * R * 0.98, 0.05, Math.sin(wi) * R * 0.98).applyQuaternion(qPlatz).add(_o.set(px, py, pz));
      const sx = g.seite;
      p.punkt(sx * -0.11, 1.08, 0.36, rest);
      // Biss: Hand geht dreimal zum Mund
      const bisse = [1.35, 2.35, 3.35];
      let zumMund = 0;
      let biss = 0;
      bisse.forEach((b, i) => {
        zumMund = Math.max(zumMund, halt(d, b - 0.4, b - 0.05, b + 0.12, b + 0.45));
        biss = Math.max(biss, seg(d, b, b + 0.08) * [0.34, 0.6, 1.2][i]);
      });
      const laenge = Math.max(0.1, 0.94 - (d < 1.35 ? 0 : d < 2.35 ? 0.34 : 0.6)) * R;
      const inHand = d >= 0 && biss < 1.1;
      const kH = d < 0 ? seg(d, -0.95, -0.3) : 1 - seg(d, 3.7, 4.2);
      if (sx === 1) {
        h.handL = hR;
        h.kL = kH;
      } else {
        h.handR = hR;
        h.kR = kH;
      }
      h.dreh = 0.35 * hin * sx;
      h.vor = 0.03 + 0.3 * hin;
      // Schritt in Richtung Buffet
      const sch = hin;
      p.lokal(_w.set(px + (g.seite === 1 ? -0.78 : 0.78), 0, pz + 0.42));
      const lx = clamp(_w.x, -0.6, 0.6) * sch;
      const lz = clamp(_w.z, -0.6, 0.6) * sch;
      h.dx += lx * 0.9;
      h.dz += lz * 0.9;
      h.dy -= 0.05 * hin;
      const f1 = halt(d, -0.85, -0.35, 0.45, 0.95);
      const f2 = halt(d, -0.6, -0.12, 0.2, 0.7);
      const h1 = huegel(d, -0.85, -0.35) + huegel(d, 0.45, 0.95);
      const h2 = huegel(d, -0.6, -0.12) + huegel(d, 0.2, 0.7);
      const zx = clamp(_w.x, -0.6, 0.6) * 0.8;
      const zz = clamp(_w.z, -0.6, 0.6) * 0.8;
      p.fussL.set(0.115 + zx * f1, 0.07 + 0.05 * h1, 0.03 + zz * f1);
      p.fussR.set(-0.115 + zx * f2, 0.07 + 0.05 * h2, 0.01 + zz * f2);
      h.kopfNick = 0.22 * hin + 0.1 * zumMund;
      h.kopfDreh += 0.35 * hin * sx * (1 - zumMund);
      // Zuerst den Kopf stellen, dann die Hand genau zum Mund führen
      p.stelle();
      mundZiel.copy(p.mundOrt);
      p.punkt(0, 1.0, 0.7, _v);
      _v.sub(p.mundOrt).normalize();
      mundZiel.addScaledVector(_v, laenge);
      hR.copy(rest).lerp(mundZiel, zumMund).lerp(ziel, hin);
      const kauen = d > 1.4 && d < 4.6 ? 0.16 + 0.14 * welle(t, 26, p.phase) : 0;
      const auf = Math.max(...bisse.map((b) => huegel(d, b - 0.32, b + 0.12)));
      h.mund = Math.max(h.mund * (1 - zumMund), 0.12, kauen, 0.85 * auf, 0.8 * huegel(d, 0.2, 1.0));
      h.brauen = Math.max(h.brauen, seg(d, 1.4, 1.7) * (1 - seg(d, 2.2, 2.6)));
      p.stelle();
      s.visible = inHand;
      if (inHand) {
        const hand = sx === 1 ? p.handL : p.handR;
        halteStueck(p, s, hand, biss, 0.2);
        const k = 1 - seg(d, 0, 0.45);
        if (k > 0) {
          // vom Brett lösen
          _q.copy(qPlatz).multiply(new Quaternion().setFromAxisAngle(Y, Math.PI / 2 - wi));
          s.quaternion.slerp(_q, k);
          _v.set(0, 0, 1).applyQuaternion(s.quaternion);
          s.position.copy(hand).addScaledVector(_v, -R * 0.94);
        }
      }
      return;
    }

    if (g.rolle === 'kind') {
      // Kind: hüpft vor Freude, sobald die Pizza auf dem Buffet steht, und isst mit beiden Händen
      const freude = halt(t, 10.9, 11.2, 12.6, 12.9);
      const hopp = freude * Math.abs(Math.sin((t - 10.9) * 7.4));
      h.dy += 0.1 * hopp - 0.02 * freude * (1 - hopp);
      p.fussL.set(0.1, 0.07 + 0.075 * hopp, 0.03);
      p.fussR.set(-0.1, 0.07 + 0.075 * hopp, 0.01);
      const z = Math.max(halt(t, 1.6, 2.0, 2.3, 2.8), halt(t, 5.4, 5.8, 6.1, 6.6), halt(t, 8.4, 8.8, 9.1, 9.6));
      p.punkt(0.04, 1.02, 0.36, rest);
      p.punkt(0, 0.98, 0.7, _v);
      _v.sub(p.mundOrt).normalize();
      mundZiel.copy(p.mundOrt).addScaledVector(_v, R * 0.66);
      hL.copy(rest).lerp(mundZiel, z);
      hL.y += 0.05 * freude;
      hR.copy(hL).add(p.punkt(-0.13, 0, 0, _w).sub(p.punkt(0, 0, 0, _v)));
      h.handL = hL;
      h.handR = hR;
      const kauen = Math.max(halt(t, 2.4, 2.6, 4.2, 4.6), halt(t, 6.2, 6.4, 7.8, 8.2), halt(t, 9.2, 9.4, 10.4, 10.8));
      h.mund = Math.max(0.12, h.mund, freude * 0.95, z * 0.7, kauen * (0.16 + 0.16 * welle(t, 29)));
      h.kopfNick = 0.08 * z - 0.1 * freude;
      h.kopfDreh = 0.3 * freude + 0.1 * welle(t, 1, 1);
      h.brauen = freude;
      p.stelle();
      halteStueck(p, g.stueck!, p.handL, 0.3, 0.3);
      return;
    }

    /* trinkt, redet, stösst an */
    const linksGruppe = p.ort[0] < 0;
    const s = g.seite; // Hand mit dem Glas: 1 = links, -1 = rechts
    const erst = p.phase < 3;
    const prost = linksGruppe ? halt(t, 8.0, 8.5, 8.7, 9.3) : halt(t, 13.0, 13.5, 13.75, 14.4);
    const schluck = linksGruppe ? (erst ? halt(t, 9.4, 9.9, 10.5, 11.1) : halt(t, 3.4, 3.9, 4.5, 5.1)) : erst ? halt(t, 1.0, 1.5, 2.1, 2.7) : halt(t, 5.2, 5.7, 6.3, 6.9);
    p.punkt(s * 0.2, 1.1, 0.34, rest);
    ziel.set(linksGruppe ? -3.06 : 3.12, 1.4, linksGruppe ? 1.42 : 1.88);
    ziel.x += erst === linksGruppe ? 0.055 : -0.055;
    // Auf dem Handy steht hier nur eine Person: Sie prostet in die Runde
    if (kompakt) p.punkt(s * 0.22, 1.42, 0.42, ziel);
    mundZiel.copy(p.mundOrt).add(p.punkt(s * 0.05, -0.05, 0.06, _w).sub(p.punkt(0, 0, 0, _v)));
    hR.copy(rest).lerp(ziel, prost).lerp(mundZiel, schluck);
    hR.y += 0.012 * welle(t, 3, p.phase);
    if (s === 1) h.handL = hR;
    else h.handR = hR;
    // freie Hand redet mit
    const redet = linksGruppe
      ? erst
        ? reden(t, 0.6, 3.1, p.phase) + reden(t, 11.4, 12.8, p.phase)
        : reden(t, 5.4, 7.6, p.phase)
      : erst
        ? reden(t, 3.2, 5.0, p.phase) + reden(t, 9.6, 11.2, p.phase)
        : reden(t, 7.4, 9.4, p.phase) + reden(t, 11.4, 12.7, p.phase);
    const geste = clamp(redet * 2.4);
    p.punkt(-s * 0.3, 1.0 + 0.06 * welle(t, 19, p.phase), 0.34, hL);
    if (s === 1) {
      h.handR = hL;
      h.kR = geste;
    } else {
      h.handL = hL;
      h.kL = geste;
    }
    const lacht = linksGruppe ? lachen(t, 7.4, 8.9) : 0;
    h.mund = Math.max(h.mund, redet, 0.9 * lacht, 0.12) * (1 - schluck);
    h.kopfNick = -0.2 * schluck + 0.06 * welle(t, 5, p.phase) * geste - 0.08 * Math.max(lach, lacht);
    h.brauen = Math.max(h.brauen, lacht, lach);
    p.stelle();
    const hand = s === 1 ? p.handL : p.handR;
    g.glas!.position.copy(hand).add(_v.set(0, 0.035, 0.03));
    p.punkt(0, 0, 0, _w);
    p.punkt(0, 0, 1, _v).sub(_w).normalize();
    g.glas!.quaternion.setFromAxisAngle(_w.crossVectors(Y, _v).normalize(), -0.95 * schluck + 0.25 * prost);
  }

  /* ---------- Riesenpizza auf dem Dach ---------- */
  function dachPizza(t: number) {
    const u = riesenPizza.u;
    const w = seg(t, 13.95, 14.95);
    // Zustand: t läuft in jeder Schleife von Teig bis Schnitt; nach der halben Drehung ist es schon der neue Teig
    const tt = w >= 0.5 ? 0 : t;
    u.uSauce.value = 1.1 * seg(tt, 3.05, 4.05);
    u.uBelag.value = clamp((tt - 4.2) / 1.35);
    u.uBack.value = seg(tt, IN + 0.1, RAUS);
    const schnitt = seg(tt, 11.0, 11.4) * (1 - seg(tt, 13.5, 13.9));
    u.uSpalt.value = 0.022 * schnitt;
    u.uZug.value = 0.17 * halt(tt, 11.3, 12.0, 13.3, 13.85);
    const gross = lerp(0.74, 1, seg(tt, 0.9, 2.5)) + 0.03 * huegel(tt, 1.6, 2.6);
    const dreh = Math.PI * 2 * w;
    riese.rotation.set(-0.06, dreh + 0.05 * welle(t, 1, 0.6), 0);
    riese.position.y = L.riese.p[1] - (1 - gross) * 0.96 * L.riese.r + 0.16 * huegel(t, 13.95, 14.95);
    riese.scale.set(L.riese.r * gross, L.riese.r * gross, L.riese.r * lerp(1.25, 1.0, seg(tt, 0.9, 2.5)));
    riesenRoll.rotation.z = 3.95 + 0.05 * welle(t, 1) + 0.35 * seg(tt, 1.0, 2.6) - 0.35;
  }

  /* ---------- Kamera ---------- */
  const kamera = new PerspectiveCamera(14, 1, 5, 80);
  const rahmen = kompakt ? { x: 0, y: 2.5, b: 6.15, h: 6.9 } : { x: 0, y: 2.5, b: 8.35, h: 6.9 };
  const folge = bahn([
    [0, -0.09, 0.0, 1.0],
    [3.5, -0.11, 0.05, 1.012],
    [7.8, 0.12, 0.0, 1.02],
    [11.6, 0.0, -0.06, 1.025],
    [13.9, 0.0, 0.0, 1.0],
  ]);
  let aspekt = 1;
  let frei: { von: V3; nach: V3; fov: number } | null = null;
  function kameraStellen(t: number) {
    if (frei) {
      kamera.fov = frei.fov;
      kamera.position.set(...frei.von);
      kamera.lookAt(...frei.nach);
      kamera.updateProjectionMatrix();
      return;
    }
    const [weg, fy, naeher] = folge(t);
    // Auf dem Handy ist der Rand knapp: Kamera nur halb so weit mitgehen
    const fx = kompakt ? weg * 0.4 : weg;
    const zoom = kompakt ? 1 : naeher;
    kamera.fov = 14;
    const tan = Math.tan((kamera.fov * Math.PI) / 360);
    const d = Math.max(rahmen.h / 2 / tan, rahmen.b / 2 / (tan * aspekt)) / zoom;
    const hoch = 0.225;
    const seite = fx * 0.22;
    _v.set(rahmen.x + fx, rahmen.y + fy, 0.4);
    kamera.position.set(_v.x + Math.sin(seite) * d * Math.cos(hoch), _v.y + Math.sin(hoch) * d, _v.z + Math.cos(seite) * Math.cos(hoch) * d);
    kamera.lookAt(_v);
    kamera.updateProjectionMatrix();
  }

  /* ---------- Wetter ---------- */
  // Sonne (Farbe, Stärke), Himmelslicht (oben, unten, Stärke), Laterne, Strahler am Schild, Schein der Lämpchen, Tönung der Bäume
  interface Licht { s: Color; si: number; o: Color; u: Color; hi: number; lat: number; sl: number; sch: number; b: Color }
  function lichtFuer({ lage, zeit }: Wetter): Licht {
    const truebe = lage === 'sonnig' ? 0 : lage === 'wolkig' ? 0.25 : lage === 'schnee' ? 0.75 : lage === 'bedeckt' ? 0.8 : 1;
    const l: Licht = {
      s: new Color(0xfff3e0).lerp(new Color(0xe6edf2), truebe),
      si: 2.6 - 1.45 * truebe,
      o: new Color(0xfff0e2).lerp(new Color(0xe4ecf2), truebe),
      u: new Color(0xa27a84).lerp(new Color(0x8b8790), truebe),
      hi: 1.8 + 0.45 * truebe,
      lat: 0.9 + 0.5 * truebe,
      sl: 0,
      sch: 0.42,
      b: new Color(0xffffff).lerp(new Color(0xb9c4c8), truebe),
    };
    if (zeit === 'abend') {
      l.s.lerp(new Color(0xffb878), 0.6);
      l.si *= 0.85;
      l.hi *= 0.85;
      l.lat = 1.7;
      l.sl = 0.9;
      l.sch = 0.6;
      l.b.multiply(new Color(0xf0d2c2));
    } else if (zeit === 'nacht') {
      // Nacht als freundlicher Lichterabend: Mondlicht von oben, der Stand selbst leuchtet warm
      l.s.set(0xc3d1f7);
      l.si = 1.0 - 0.3 * truebe;
      l.o.set(0xe6e2ee);
      l.u.set(0x97868c);
      l.hi = 1.55;
      l.lat = 4.2;
      l.sl = 3.0;
      l.sch = 1.0;
      l.b.set(0x7d8fae);
    }
    return l;
  }
  const licht = lichtFuer({ lage: 'sonnig', zeit: 'tag', stark: false });
  let zielLicht: Licht | null = null;
  /** Licht ein Stück (k) auf das Ziel zu bewegen */
  function lichtStellen(k: number) {
    if (!zielLicht) return;
    const z = zielLicht;
    licht.s.lerp(z.s, k);
    licht.o.lerp(z.o, k);
    licht.u.lerp(z.u, k);
    licht.b.lerp(z.b, k);
    licht.si = lerp(licht.si, z.si, k);
    licht.hi = lerp(licht.hi, z.hi, k);
    licht.lat = lerp(licht.lat, z.lat, k);
    licht.sl = lerp(licht.sl, z.sl, k);
    licht.sch = lerp(licht.sch, z.sch, k);
    sonne.color.copy(licht.s);
    sonne.intensity = licht.si;
    himmelslicht.color.copy(licht.o);
    himmelslicht.groundColor.copy(licht.u);
    himmelslicht.intensity = licht.hi;
    laterne.intensity = licht.lat;
    schildlicht.intensity = licht.sl;
    schein.size = licht.sch;
    stand.baumFarbe.color.copy(licht.b);
    if (k === 1 || Math.abs(licht.si - z.si) + Math.abs(licht.hi - z.hi) + Math.abs(licht.lat - z.lat) + Math.abs(licht.sl - z.sl) < 0.004) zielLicht = null;
  }

  /* ---------- Ein Bild ---------- */
  function stelle(zeit: number) {
    const t = mod(zeit);
    team(t);
    for (const g of gaeste) gastBewegung(g, t);
    // Zwei Pizzen gleichzeitig: die neue und die, die auf dem Buffet gerade gegessen wird
    const t0 = mod(t + 0.8) - 0.8;
    setzePizza(lauf[0], t0);
    setzePizza(lauf[1], t0 + T);
    // Teigkugel: aus der Kiste aufs Brett, dann flach gedrückt
    teig.visible = t0 < 0.95;
    if (teig.visible) {
      if (t0 < -0.12) {
        teig.position.copy(teigPerson.handR).add(_v.set(0.02, -0.06, 0.07));
        teig.scale.setScalar(1);
      } else {
        brettPunkt(0, 0.07, 0, _w);
        const k = seg(t0, -0.12, 0.08);
        teig.position.copy(teigPerson.handR).add(_v.set(0.02, -0.06, 0.07)).lerp(_w, k);
        // zweimal drücken: Die Kugel wird zum flachen Fladen
        const d = 0.55 * seg(t0, 0.12, 0.42) + 0.45 * seg(t0, 0.72, 0.95);
        teig.scale.set(1 + 0.74 * d, 1 - 0.68 * d, 1 + 0.74 * d);
        teig.quaternion.copy(qBrett);
        teig.position.y -= 0.045 * d;
      }
    }
    dachPizza(t);
    dBuffet.m.uniforms.uK.value = halt(t, 10.9, 11.5, 14.0, 15);
    dBuffet.m.uniforms.uZeit.value = t;
    dRiese.m.uniforms.uK.value = halt(t, 8.4, 9.6, 13.2, 13.9);
    dRiese.m.uniforms.uZeit.value = t * 0.8;
    // Flamme: ruhig, zieht an, wenn die Pizza im Ofen ist
    const heiss = halt(t, 6.7, 7.3, 8.9, 9.5);
    stand.flammen.forEach((f, i) => {
      const s = 1.0 + 0.14 * welle(t, 37 + i * 4, i * 2) + 0.08 * welle(t, 71, i) + 0.35 * heiss;
      f.scale.set(0.95 + 0.1 * welle(t, 29, i), s, 1);
      f.rotation.z = 0.12 * welle(t, 23 + i, i * 1.3);
    });
    glutlicht.intensity = 1.1 + 0.12 * welle(t, 31) + 0.08 * welle(t, 47, 1) + 0.6 * heiss;
    // Lichterkette: ganz leichtes Funkeln, eine Lampe nach der anderen
    for (let i = 0; i < stand.lampenOrte.length; i++) {
      const k = 0.9 + 0.1 * welle(t, 3, i * 0.9);
      stand.lampen.setColorAt(i, _c.setRGB(1.0 * k, 0.83 * k, 0.5 * k));
    }
    stand.lampen.instanceColor!.needsUpdate = true;
    kameraStellen(t);
  }

  /* ---------- Grösse, Tempo, An/Aus ---------- */
  // Handy: so scharf wie der Bildschirm (bis 3 Pixel pro Punkt). Die Fläche ist dort klein, und jede Zwischengrösse wird beim Hochrechnen weich.
  const maxPR = kompakt ? 3 : 1.9;
  let pr = Math.min(window.devicePixelRatio || 1, maxPR);
  // Die Bühne ist das Element um die Zeichenfläche: Nach ihr richtet sich, wie gross der Stand ist.
  // Die Zeichenfläche selbst darf grösser sein (CSS in HeroStand.astro). Sie zeigt dann rundherum etwas mehr vom selben Bild,
  // damit Wiese und Dampf nicht am Bühnenrand abgeschnitten werden, wenn die Kamera mitgeht.
  const buehne = canvas.parentElement ?? canvas;
  function groesse() {
    const b = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!b || !h) return;
    renderer.setPixelRatio(pr);
    renderer.setSize(b, h, false);
    const bb = buehne.clientWidth || b;
    const bh = buehne.clientHeight || h;
    const rc = canvas.getBoundingClientRect();
    const rb = buehne.getBoundingClientRect();
    aspekt = bb / bh;
    kamera.setViewOffset(bb, bh, Math.round(rc.left - rb.left), Math.round(rc.top - rb.top), b, h);
    // Eine neue Grösse leert die Zeichenfläche. Darum sofort wieder zeichnen, auch wenn die Schleife läuft: Sie zeichnet erst im
    // nächsten Takt, der Browser zeigt das leere Bild aber schon vorher. Ändert sich die Grösse mehrere Bilder hintereinander
    // (Fenster ziehen, ein- und ausfahrende Leisten auf dem Handy), war der Stand sonst so lange verschwunden.
    bild();
  }
  let zeit = START;
  let laeuft = false;
  let raf = 0;
  let letzte = 0;
  let bilder = 0;
  let cpu = 0;
  function bild() {
    const a = performance.now();
    stelle(zeit);
    renderer.render(scene, kamera);
    cpu = cpu * 0.95 + (performance.now() - a) * 0.05;
  }

  // Schwaches Gerät: Auflösung schrittweise senken statt ruckeln.
  // Dafür muss man wissen, wie schnell der Bildschirm überhaupt Bilder liefert: Im Stromsparmodus sind es auf iPhone und Mac
  // nur 30 pro Sekunde. Das ist dann der normale Takt und kein Grund, unscharf zu werden.
  const FENSTER = 90;
  const PROBEN = 10;
  const dauern = new Float32Array(FENSTER);
  const proben: number[] = [];
  let grundtakt = 1000 / 60;
  let messen = 0;
  /** So lange darf ein Bild höchstens dauern (in ms), sonst zählt es als verpasst */
  const grenze = () => 1.45 * grundtakt * Math.ceil(14.5 / grundtakt);
  const zuLangsam = () => dauern.reduce((n, d) => n + (d > grenze() ? 1 : 0), 0) > FENSTER / 2;
  /** Ein paar Bilder lang nichts zeichnen und nur den Takt messen (beim Start und bevor die Auflösung sinkt) */
  function taktMessen() {
    messen = PROBEN;
    proben.length = 0;
  }
  function probe(dt: number) {
    proben.push(dt);
    if (--messen) return;
    // Die ersten zwei Abstände gehören noch zum Zeichnen davor; danach der zweitkleinste, damit ein Ausreisser nichts verfälscht
    const ruhig = proben.slice(2).sort((a, b) => a - b);
    grundtakt = clamp(ruhig[1], 4, 40);
    if (pr > 1 && zuLangsam()) {
      // Je stärker es ruckelt, desto grösser der Schritt
      const soll = grundtakt * Math.ceil(14.5 / grundtakt);
      const mittel = dauern.reduce((s, d) => s + d, 0) / FENSTER;
      pr = Math.max(1, pr * clamp(1.08 * Math.sqrt(soll / mittel), 0.6, 0.8));
      groesse();
    }
    dauern.fill(0);
    bilder = 0;
  }

  function takt(jetzt: number) {
    if (!laeuft) return;
    raf = requestAnimationFrame(takt);
    const dt = jetzt - letzte;
    if (messen) {
      letzte = jetzt;
      probe(dt);
      return;
    }
    // Höchstens 60 Bilder pro Sekunde, auch auf 120-Hz-Bildschirmen
    if (dt < 14.5) return;
    letzte = jetzt;
    zeit = mod(zeit + Math.min(dt, 100) / 1000);
    if (zielLicht) lichtStellen(1 - Math.exp(-dt / 350));
    bild();
    dauern[bilder++] = dt;
    if (bilder === FENSTER) {
      bilder = 0;
      // Mehr als die Hälfte verpasst: nachmessen, ob es am Gerät liegt oder nur am Takt
      if (pr > 1 && zuLangsam()) taktMessen();
    }
  }
  const beobachter = new ResizeObserver(groesse);
  beobachter.observe(canvas);

  return {
    /** Erstes Bild zeichnen, bevor die Animation eingeblendet wird */
    async bereit() {
      groesse();
      stelle(zeit);
      await renderer.compileAsync(scene, kamera);
      bild();
    },
    /** Licht, Schirme und Schnee auf das Wetter einstellen. Läuft die Animation, wechselt das Licht weich. */
    wetter(w: Wetter, sofort = !laeuft) {
      const nass = w.lage === 'regen' || w.lage === 'schnee';
      stand.schirme.visible = nass;
      for (const m of stand.schnee) m.visible = w.lage === 'schnee';
      zielLicht = lichtFuer(w);
      if (sofort) lichtStellen(1);
      if (!laeuft && canvas.clientWidth) bild();
    },
    start() {
      if (laeuft) return;
      laeuft = true;
      letzte = performance.now();
      // Nach jeder Pause neu messen: Der Stromsparmodus kann inzwischen gewechselt haben
      dauern.fill(0);
      bilder = 0;
      taktMessen();
      raf = requestAnimationFrame(takt);
    },
    stop() {
      laeuft = false;
      cancelAnimationFrame(raf);
    },
    /* Hilfen für die Entwicklung (window.__stand) */
    at(t: number) {
      this.stop();
      zeit = mod(t);
      bild();
    },
    schau(von: V3 | null, nach: V3 = [0, 1.5, 0], fov = 14) {
      frei = von ? { von, nach, fov } : null;
      bild();
    },
    stats: () => ({ cpu, pr, takt: grundtakt, zeit, dreiecke: renderer.info.render.triangles, aufrufe: renderer.info.render.calls }),
    rahmen,
    /** Standbild in fester Grösse (für die Platzhalter-Bilder) */
    foto(b: number, h: number, t = START, art = 'image/png') {
      this.stop();
      renderer.setPixelRatio(1);
      renderer.setSize(b, h, false);
      // Das Standbild zeigt genau die Bühne, ohne den Rand der Zeichenfläche
      kamera.clearViewOffset();
      kamera.aspect = aspekt = b / h;
      zeit = t;
      bild();
      const url = canvas.toDataURL(art, 0.92);
      groesse();
      return url;
    },
    debug: { scene, renderer, sonne, kamera },
  };
}
