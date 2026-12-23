# Regie: Einstieg «Stand»

Methode nach DIRECTOR.md aus lemo-opuscar, umgesetzt als Live-Animation (Three.js, ohne Ton, 15 s Schleife).

**Drei Ideen:** (1) Kamerafahrt am Stand entlang, (2) reine Pizza-Grossaufnahme, (3) festes Bild, durch das eine Pizza wandert.
Gewählt: 3. Neben Überschrift und Knopf muss das Bild ruhig bleiben, und man versteht es auch, wenn man mitten in der Schleife dazukommt.

**In einem Satz:** Aus einer Teigkugel wird eine Pizza, und am Schluss lachen die Gäste.

**Das Besondere (native move):** Die Riesenpizza auf dem Dach erzählt gross mit, was unten klein passiert: Teig, Sauce, Belag, Bräunung, Schnitt.
Für den nächsten Durchgang dreht sie sich einmal wie eine Münze, und aus der gebackenen wird wieder frischer Teig. Das versteckt die Naht der Schleife.
Das Schild mit dem Logo sitzt genau in der Mitte des Stands, vorne an der Dachkante. Die Riesenpizza steht mittig dahinter und schaut darüber hinaus.
Im Oval steht der Schriftzug so, dass er rundum gleich viel Abstand zum Rand hat (nicht nach seinem Rahmen, sonst sässe er sichtbar zu tief).

**Vorbild:** flache, warme Laden-Illustration mit weichen Schatten. Übernommen: Aufbau, Schattenart, dunkler Grund, ein übergrosses Objekt.
Nicht übernommen: Gebäude, Schildform, Farbe der Markise, Texte.

| Zeit | Was passiert | Blick geht zu |
|---|---|---|
| 0.0–2.4 | Teigkugel wird gedrückt und ausgezogen | links am Stand |
| 2.4–5.0 | Sauce, Käse, Basilikum; oben dasselbe in gross | links, Dach |
| 5.0–7.0 | Pizza auf die Schaufel und in den Gasofen | wandert nach rechts |
| 7.0–9.2 | zweimal drehen, Flamme zieht an, Rand wird braun | rechts, Ofen |
| 9.2–11.2 | Pizza kommt aufs Buffet und dampft | Mitte unten |
| 11.2–14.0 | Gäste greifen zu, essen, lachen, stossen an | Gäste |
| 14.0–15.0 | Atempause, Riesenpizza dreht sich, neue Teigkugel | Dach, links |

**Kamera:** fast frontal. Sie folgt der Pizza nur ein wenig (seitlich und in der Höhe) und kehrt zum Ausgangspunkt zurück.
Weil sie mitgeht, ragen die Wiese und der Dampf der Riesenpizza kurz über den Rand der Bühne hinaus. Darum ist die Zeichenfläche ab 761 px oben und seitlich etwas grösser als die Bühne (CSS in `HeroStand.astro`, `groesse()` in `szene.ts`), sonst wären sie dort gerade abgeschnitten.
**Rhythmus:** immer nur eine Hauptbewegung. Alle anderen atmen, schauen und reden leise weiter.
