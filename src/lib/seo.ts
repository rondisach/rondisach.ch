// Angaben für Google & Co. (strukturierte Daten), an einem Ort gesammelt.
// Das Einzugsgebiet sollte zum Einzugsgebiet im Google-Unternehmensprofil passen.

export const SITE = 'https://rondisach.ch/';
export const BUSINESS_ID = `${SITE}#business`;

// Eintrag von rondisach auf Google Maps (Unternehmensprofil)
export const MAPS_URL = 'https://maps.google.com/?cid=1041172613595372127';

const orte = ['Luzern', 'Kriens', 'Horw', 'Emmen', 'Ebikon', 'Sursee', 'Zug'];
const kantone = ['Luzern', 'Zug', 'Schwyz', 'Nidwalden', 'Obwalden', 'Uri'];

export const areaServed = [
  ...orte.map((name) => ({ '@type': 'City', name })),
  ...kantone.map((name) => ({ '@type': 'AdministrativeArea', name: `Kanton ${name}` })),
  { '@type': 'Place', name: 'Zentralschweiz' },
];

/** Ersetzt {preis} und {mindestauftrag} in Texten aus dem CMS durch die aktuellen Werte aus preise.json. */
export function fillPrices(text: string, preis: number | null | undefined, mindest: number) {
  const chf = (n: number) => `CHF ${n.toLocaleString('de-CH')}`;
  return text.replaceAll('{preis}', preis ? chf(preis) : 'auf Anfrage').replaceAll('{mindestauftrag}', chf(mindest));
}
