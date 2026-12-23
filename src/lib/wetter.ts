// Aktuelles Wetter in Luzern für den Einstieg: Messwerte von MeteoSchweiz (Station Luzern, alle 10 Minuten neu, frei nutzbar mit Quellenangabe).
// Daraus wird eine von fünf Wetterlagen und eine von drei Tageszeiten, und daraus die Farben der Landschaft.

export type Lage = 'sonnig' | 'wolkig' | 'bedeckt' | 'regen' | 'schnee';
export type Tageszeit = 'tag' | 'abend' | 'nacht';
export interface Wetter {
  lage: Lage;
  zeit: Tageszeit;
  /** Kräftiger Regen oder Schneefall */
  stark: boolean;
}
export const LAGEN: Lage[] = ['sonnig', 'wolkig', 'bedeckt', 'regen', 'schnee'];
export const ZEITEN: Tageszeit[] = ['tag', 'abend', 'nacht'];

const URL_MESSWERTE = 'https://data.geo.admin.ch/ch.meteoschweiz.messwerte-aktuell/VQHA80.csv';
const STATION = 'LUZ';
const BREITE = 47.036;
const LAENGE = 8.301;

/** Sinus der Sonnenhöhe über Luzern (1 = senkrecht, unter 0 = untergegangen) */
export function sonnenhoehe(d: Date) {
  const tage = d.getTime() / 86400000 - 10957.5; // seit 1.1.2000, 12 Uhr UTC
  const rad = Math.PI / 180;
  const g = (357.529 + 0.98560028 * tage) * rad;
  const l = (280.459 + 0.98564736 * tage + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = 23.439 * rad;
  const dekl = Math.asin(Math.sin(e) * Math.sin(l));
  const rekt = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
  const stern = (280.46061837 + 360.98564736629 * tage + LAENGE) * rad;
  return Math.sin(BREITE * rad) * Math.sin(dekl) + Math.cos(BREITE * rad) * Math.cos(dekl) * Math.cos(stern - rekt);
}

/** Tag, wenn die Sonne mehr als 5° hoch steht; Nacht, wenn sie mehr als 6° unter dem Horizont ist */
export function tageszeit(d: Date): Tageszeit {
  const h = sonnenhoehe(d);
  return h > 0.087 ? 'tag' : h > -0.105 ? 'abend' : 'nacht';
}

/** Messwerte (CSV mit Strichpunkten) lesen. Gibt null zurück, wenn sie fehlen oder älter als zwei Stunden sind. */
export function deute(csv: string, jetzt: Date): Wetter | null {
  const zeilen = csv.split(/\r?\n/);
  const kopf = zeilen[0].split(';');
  const werte = zeilen.find((z) => z.startsWith(`${STATION};`))?.split(';');
  if (!werte) return null;
  const lies = (name: string) => {
    const roh = werte[kopf.indexOf(name)];
    return roh === undefined || roh === '' || roh === '-' ? NaN : Number(roh);
  };
  const s = werte[1] ?? '';
  const stand = Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(8, 10), +s.slice(10, 12));
  if (!(Math.abs(jetzt.getTime() - stand) < 2 * 3600e3)) return null;

  const temperatur = lies('tre200s0'); // °C
  const regen = lies('rre150z0'); // mm in 10 Minuten
  const sonne = lies('sre000z0'); // Sonnenminuten in 10 Minuten
  const strahlung = lies('gre000z0'); // W/m²
  const zeit = tageszeit(jetzt);
  if (regen > 0) return { lage: temperatur <= 1 ? 'schnee' : 'regen', zeit, stark: regen >= 0.5 };

  // Nachts misst die Station keine Bewölkung: Mond, Sterne und ein paar Wolken
  let lage: Lage = 'wolkig';
  if (sonne >= 7) lage = 'sonnig';
  else if (zeit === 'tag' && !(sonne > 0)) {
    // Keine Sonne: Wie viel Licht kommt im Vergleich zu klarem Himmel noch durch?
    const h = sonnenhoehe(new Date(stand));
    if (strahlung / (1098 * h * Math.exp(-0.057 / h)) < 0.65) lage = 'bedeckt';
  }
  return { lage, zeit, stark: false };
}

/** Klappt etwas nicht, bleibt es sonnig, aber mit der richtigen Tageszeit. */
export async function ladeWetter(): Promise<Wetter> {
  const jetzt = new Date();
  const ersatz: Wetter = { lage: 'sonnig', zeit: tageszeit(jetzt), stark: false };
  const abbruch = new AbortController();
  const uhr = setTimeout(() => abbruch.abort(), 6000);
  try {
    const r = await fetch(URL_MESSWERTE, { signal: abbruch.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    return (r.ok && deute(await r.text(), jetzt)) || ersatz;
  } catch {
    return ersatz;
  } finally {
    clearTimeout(uhr);
  }
}

/* ---------- Farben der Landschaft ---------- */

/** Farbe bei Sonne und wie stark sie bei Schnee weiss wird (0–1) */
const FARBEN: Record<string, [string, number]> = {
  wolken: ['#f7efdc', 0], ferne: ['#b7c9b6', 0.5], pilatus: ['#8ea9a8', 0.25], schatten: ['#6d8b8b', 0.2], schnee: ['#fdf9ef', 0],
  vorberg: ['#86a683', 0.4], huegel: ['#a3bf88', 0.78], wald: ['#76996c', 0.3], haus: ['#f4e7cd', 0], dach: ['#bf6540', 0.75], fenster: ['#7d5a3a', 0],
  see: ['#93bfc1', 0.1], welle: ['#bfdcd7', 0], glanz: ['#fbe7b0', 0], turm: ['#d3bf9b', 0], turmschatten: ['#bba47f', 0], turmdach: ['#b24c34', 0.6],
  bruecke: ['#a87442', 0], brueckendach: ['#b24c34', 0.75], pfahl: ['#7a5836', 0], segel: ['#fbf5e6', 0], wiese: ['#aec885', 0.86], wiese2: ['#9fbd76', 0.86],
  nah: ['#6a9462', 0.35], halme: ['#7fa35a', 0.55], b1: ['#efb840', 0.8], b2: ['#cd432c', 0.8], b3: ['#fbf3df', 0.8], voegel: ['#6f7f72', 0],
};
const HIMMEL: Record<Lage, string[]> = {
  sonnig: ['#bcd2c8', '#dbdfc8', '#f6dfba'],
  wolkig: ['#b9c9c6', '#d5d9cc', '#ecdfc8'],
  bedeckt: ['#aab4b5', '#c3c9c5', '#d9d8cd'],
  regen: ['#93a1a7', '#adb7b9', '#c6cbc8'],
  schnee: ['#b4bec4', '#ccd3d6', '#e4e6e4'],
};
/** Grauschleier: Farbe und Stärke */
const DUNST: Record<Lage, [string, number]> = { sonnig: ['#ffffff', 0], wolkig: ['#aeb9bb', 0.12], bedeckt: ['#98a3a6', 0.32], regen: ['#83919a', 0.42], schnee: ['#c5ced4', 0.22] };

const mische = (a: string, b: string, k: number) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

/** Alle Farben als CSS-Variablen: [Name, Farbe] */
export function farben({ lage, zeit }: Wetter): [string, string][] {
  const [grau, k] = DUNST[lage];
  const aus: [string, string][] = Object.entries(FARBEN).map(([name, [basis, weiss]]) => {
    if (zeit !== 'tag' && name === 'fenster') return [name, '#ffd77a'];
    const trueb = lage === 'bedeckt' || lage === 'regen' || lage === 'schnee';
    let c = lage === 'schnee' ? mische(basis, '#f6f8f7', weiss) : basis;
    if (name === 'wolken' && trueb) c = '#e6eaec';
    c = mische(c, grau, k);
    if (zeit === 'abend') c = mische(c, '#b5776a', 0.2);
    // Nacht: blau und mondhell statt grau und finster; der Schnee am Pilatus bleibt hell, damit man den Berg erkennt
    if (zeit === 'nacht') c = mische(c, '#31456f', name === 'glanz' ? 0.15 : name === 'schnee' ? 0.3 : 0.5);
    return [name, c];
  });
  const klar = HIMMEL[lage];
  const himmel = zeit === 'tag' ? klar : zeit === 'abend' ? ['#93abb9', '#e8c4a8', '#f7bd90'].map((c, i) => mische(c, klar[i], lage === 'sonnig' ? 0 : 0.5)) : ['#2d4274', '#51679c', '#93a0c4'].map((c, i) => mische(c, klar[i], lage === 'sonnig' ? 0 : 0.12));
  himmel.forEach((c, i) => aus.push([`himmel${i + 1}`, c]));
  return aus;
}
