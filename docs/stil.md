# Stil-Leitfaden

Stand: 21.12.2026 · Gilt für alles, was im Spiel gezeichnet wird.

## Grundrichtung

**Flache, geometrische Vektorgrafik**, isometrisch wie Anno 1602. Ruhig, zeitlos, gut lesbar, auch auf dem Handy.

- Alles wird **im Code gezeichnet** (`spiel/src/render/`), es gibt keine Bilddateien. Dadurch passt automatisch alles zusammen. Jede Epoche, Jahreszeit und Tageszeit lässt sich ohne Zusatzaufwand zeichnen, und es gibt keine Lizenzfragen.
- Keine Pixelgrafik, keine Verläufe, keine Texturen, keine Fotos. Formen sind Vielecke, Ellipsen und Linien in flachen Farben.
- Tiefe entsteht durch **zwei bis drei Helligkeitsstufen** je Körper (Licht-, Grund- und Schattenseite), nicht durch Verläufe.
- **Phaser oder eine andere Engine ist nicht geplant.** Die Trennung von Spiellogik und Darstellung bleibt trotzdem bestehen.

## Zentrale Werte

Alle Stilwerte stehen in `spiel/src/render/stil.ts`, nicht verstreut im Code. Neue Farben kommen zuerst dorthin.

| Thema | Regel |
| --- | --- |
| Kacheln | 2:1-Rauten, 64 × 32 px. Kanten zwischen Kacheln sind nicht sichtbar, das Gelände wirkt wie eine Fläche. |
| Licht | Von **links oben**. Linke und obere Flächen sind heller, rechte Seitenwände dunkler (etwa 10–15 %). |
| Schatten | Weiche, halbtransparente Ellipsen am Fuß (`schatten()`). Morgens fallen sie lang nach links, mittags sind sie kurz, abends lang nach rechts. Nachts sind sie fast unsichtbar. |
| Umriss | **Figuren** (Jäger, Hund, Tiere, Beute, Fahrzeuge) haben einen dunklen Umriss um die ganze Silhouette, 1,2 px, Farbe `umriss`. Innen gibt es keine Linien. Gelände, Bäume und Häuser haben keinen Umriss. |
| Größen | Jäger etwa 1 Kachel hoch, sein Kopf etwa 1/6 der Höhe. Tiere sind gegenüber der Wirklichkeit **etwas vergrößert**, damit man sie erkennt (Faktor `figur` in `stil.ts`). Rothirsch > Damwild > Reh > Fuchs > Hase. Häuser 2–3 Kacheln breit. |
| Lesbarkeit | Jede Tierart erkennt man an **einem Merkmal**: Geweih, Spiegel, Flecken, Rüssel, buschiger Schwanz, Maske, Ringelschwanz. Gefahr ist immer rot markiert (Raubtier-Ring, Ausrufezeichen). |
| Kleine Arten | Werden zusätzlich vergrößert (`KLEIN` in `stil.ts`). Merkmale: Fuchs mit buschiger Lunte, weißer Spitze und dunklen Läufen; Baummarder schlank mit langem Schwanz und gelbem Kehlfleck; Waschbär mit schwarzer Maske und Ringelschwanz; Marderhund gedrungen mit dunklem Augenfleck, hellem Backenbart und kurzem Schwanz; Hase mit dunklen Ohrspitzen; Taube mit rosa Brust und weißem Halsfleck. |
| Jäger je Epoche | Steinzeit: Fellumhang, Stirnband, Speer. Mittelalter: grüne Kapuze, Köcher, Bogen. Frühe Neuzeit: langer roter Rock, Halstuch, Dreispitz, lange Flinte. 19. Jh.: Lodenjacke, Kniebundhose mit hellen Strümpfen, Hut mit Gamsbart, Rucksack, Riemen. Heute: Signalweste mit Reflexstreifen, orange Kappe, Zielfernrohr. |
| Fahrzeuge | Pferd und Gespann gehen hinter dem Jäger am Führstrick, versetzt, damit sich nichts überdeckt. Auf dem Quad sitzt der Jäger, im Geländewagen sieht man ihn im Fenster. |
| Fallen | Schlinge: gebogene Rute mit Schnur und Schlaufe am Boden. Kastenfalle: Holzkasten mit dunkler Öffnung und hochgeklappter Klappe. |
| Häuser | Fenster je Epoche: Mittelalter kleine dunkle Luken mit Holzläden; Frühe Neuzeit Sprossenfenster mit grünen Läden; 19. Jh. hohe Sprossenfenster, Backstein mit feinen Fugen; heute breite Fenster mit weißem Rahmen und Sockel. Am Hof ein Garten mit Beeten und Zaun (solange dort kein Acker liegt). |
| Bewegung | Laufen: Beine schwingen, der Körper wippt leicht (1–1,5 px). Bäume wiegen sich mit dem Spielwind. Wasser glitzert, aus Schornsteinen steigt Rauch. Bewegungen bleiben langsam und ruhig. |
| Vielfalt | Wiederholungen werden gebrochen: Bäume in Größe, Form und Farbton leicht verschieden, Bodendetails wie Grasbüschel, Steine, Blumen und Laub zufällig, aber **fest je Kachel**, damit nichts flackert. |

## Farben

- **Natur:** gedämpfte, erdige Töne. Die Grundpaletten je Jahreszeit stehen in `PAL` (Frühling, Sommer, Herbst, Winter).
- **Akzente** sind sparsam und haben eine Bedeutung:
  - Orange `#e8a54a`: Hinweise, Ziele
  - Rot: Gefahr, Blut
  - Gelb: Beute in der Falle
  - Signalorange der heutigen Jagdkleidung
- Holz, Erde, Haut und Umriss kommen aus festen Farben in `stil.ts` (`holz`, `holzDunkel`, `erde`, `haut`, `umriss`).
- Tageszeit und Wetter werden als **Farbschleier über das ganze Bild** gelegt: Morgenrot, Abendrot, blaue Nacht, Schneetreiben. Einzelne Objekte färbt man dafür nicht um.

## Materialien je Epoche

| Epoche | Materialien und Farben | Bauten |
| --- | --- | --- |
| Steinzeit | Fell, Leder, Knochen, Stein; Braun und Ocker | Zelt, Feuerstelle, Räuchergestell |
| Mittelalter | Holz, Lehm, Stroh, Leinen; Fachwerk, Strohgelb, Waldgrün | Fachwerkhof, Strohdächer, Dorf, Holzbrücke |
| Frühe Neuzeit | Ziegel, Eisen, Tuch; Ziegelrot, Dunkelbraun | Forsthaus mit Ziegeldach, Eiskeller, Zaun |
| 19. Jahrhundert | Backstein, Gusseisen, Messing; Rotbraun, Loden | Backsteinbauten, Eisenbahn, Fichtenforst |
| Heute | Beton, Asphalt, Kunststoff; Weiß, Anthrazit, Signalorange | Putzhäuser, Carport, Straßen, Maisfelder |

## Oberfläche

- Holz und Pergament: dunkelbraune Leisten, cremefarbenes Papier. Die Schrift ist Alegreya Sans, Überschriften in Alegreya SC.
- Knöpfe haben eine Mindestgröße von 40 px Höhe zum Tippen. Wichtige Knöpfe sind dunkelbraun mit heller Schrift.
- Grundschrift 17 px am PC (Handy 14–15 px). Kopfzeile am PC größer, Spielname 28 px.
- **Geld, Wissen, Pfeile und Last** stehen als farbige Felder mit Symbol in der Kopfzeile (Gold, Hellblau, Sand, Grün; Last wird bei ¾ orange und voll rot). Auf dem Handy nur Symbol und Zahl.
- Symbole werden als kleine SVGs im Code gezeichnet (`spiel/src/ui/symbole.ts`): Muschel (Steinzeit), Münze, Buch, Sack, Pfeil.
- Oberflächenfarben stehen in `UI` in `stil.ts` und werden beim Start als CSS-Variablen `--ui-…` gesetzt. Fortschritt hat je Vorgang eine Farbe: Zerlegen Rotbraun, Räuchern Rauchblau, Gerben Ocker, Pfeile Grün.
- **Meldungen** erscheinen oben links, neueste oben, mit Symbol und Farbe je Art: ✓ Erfolg (gold), ! Warnung (rot), • Hinweis. Die neueste gleitet herein und leuchtet kurz auf, ältere werden kleiner und blasser.
- **Auf der Karte:** über dem Jäger seine Last (nur wenn er etwas trägt), unter ihm der Nachladebalken (nur nach einem Schuss); über dem Lager/Hof eine Tafel mit den laufenden Arbeiten. Diese Anzeigen haben eine feste Bildschirmgröße, unabhängig vom Zoom.
- **Schilder auf der Karte** (feste Bildschirmgröße): Fang in einer Falle mit Restzeit bis zum Verderb, immer sichtbar (rot unter 2 Stunden); liegende Beute mit Frische-Balken und Ansitz-Nummern nur ab normalem Zoom, damit die Karte ruhig bleibt.
- **Rat und Zielkarte** stehen als dunkle Karte mit goldenem Rand unten links über der Werkzeugleiste, nie mehr als eine. Auf dem Handy eingeklappt als eine Zeile, ein Tipp klappt auf.
- **Handymenü:** unter 600 px und quer auf voller Fläche unter der Kopfzeile, Reiter unten. Lange Erklärungen und Erledigtes stehen hinter einklappbaren Zeilen („Mehr dazu“, „Erforscht“).
- Mengen im Lager sind farbig hinterlegt (vorhanden: orange). Unter grauen Knöpfen steht, was fehlt („Es fehlen 23 Pfennige“).

## Prüfen

- **Stil-Musterseite:** `spiel/muster.html` (online unter `…/spiel/muster.html`). Sie zeigt alle Tiere, Figuren, Fahrzeuge, Gebäude, Bäume und Bodenarten nebeneinander. Epoche, Jahreszeit, Tageszeit und Zoom sind umschaltbar. Jede Grafikänderung wird hier zuerst angesehen.
- Prüfung in zwei Größen: in normaler Ansicht am PC und in Handy-Breite (390 px). Auf dem Handy muss jede Tierart ohne Zoomen erkennbar sein.
