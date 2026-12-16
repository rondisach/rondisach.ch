# Handy-Animation: zwei am Pizzaofen

Quelle der Animation, die auf dem Handy oben auf der Startseite läuft (`public/assets/handy/ofen.webp`, eingebunden in `src/components/HandyPizza.astro`). Dieser Ordner gehört nicht zum Website-Build.

- `index.html`: die Szene in Three.js, nur aus einfachen Formen gebaut (keine fremden Modelle oder Bilder). `window.render(t)` zeichnet das Bild zur Sekunde `t`. Die Schleife dauert 6 Sekunden, und jede Bewegung hängt nur von der Zeit ab, deshalb geht das Ende nahtlos in den Anfang über.
- `encode.py`: setzt die einzelnen Bilder zu einem animierten WebP zusammen (Pillow).

## Neu erzeugen

Gerendert wird mit den Werkzeugen von [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) (MIT-Lizenz): `core/render/still.mjs` öffnet die Seite in einem Headless-Chrome und speichert Bild für Bild. Die Seite lädt von dort auch `core/lib.js` (kleine Hilfsfunktionen für Übergänge).

1. Lemo-Opuscar in einen eigenen Ordner klonen und `npm ci --ignore-scripts` ausführen (lädt nur `three` und `playwright-core`).
2. Für Pillow: `python3 -m venv venv && venv/bin/pip install pillow`.
3. Im Lemo-Opuscar-Ordner die 90 Bilder rendern (15 pro Sekunde, doppelte Grösse für glatte Kanten):

   ```bash
   node core/render/still.mjs <pfad>/animation/handy-ofen --range 0:5.95:0.0666667 --size 1440x1120 --out /tmp/ofen-frames --prefix f_
   ```

   Ohne installierten Playwright-Browser `PLAYWRIGHT_CHROME=<pfad zu Chromium>` setzen.
4. Zusammensetzen (Qualität 55 ergibt rund 360 KB):

   ```bash
   venv/bin/python -I <pfad>/animation/handy-ofen/encode.py /tmp/ofen-frames public/assets/handy/ofen.webp 15 55
   ```

   Das erste Bild wird zusätzlich als `ofen-still.webp` gespeichert (Standbild bei «reduzierter Bewegung»).

Einzelne Momente ansehen: `node core/render/still.mjs <pfad>/animation/handy-ofen 0 3.2 4.7 --size 720x560`. Mit `--q 'cam=x,y,z&look=x,y,z'` lässt sich die Kamera verschieben, etwa für Nahaufnahmen.

Ablauf in der Schleife (Sekunden): 0–2 sie legt den Belag auf, er wartet mit der Schaufel. 2.3–3.35 er hält die Schaufel an den Tisch, sie schiebt die Pizza darauf. 3.35–4.8 er schiesst die Pizza in den Ofen und geht danach zurück. Ab 4.45 holt sie den nächsten Teigling vom Stapel und verteilt die Sauce.
