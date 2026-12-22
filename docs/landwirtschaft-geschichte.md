# Übergabe: „Ackern durch die Geschichte“ (Konzept A)

Stand: 22.12.2026 · Diese Datei enthält alles, was ein neuer Chat braucht, um das Spiel weiterzuentwickeln.

## Auftrag an Claude

Du entwickelst ein Browserspiel, in dem ein Hof durch fünf Epochen geführt wird. Es ist die Schwester des Jagdspiels „Jagen durch die Geschichte“.

1. Lies diese Datei ganz. Lies danach im Repository `jostoll91-bit/Browsergame-Jagen-durch-die-Geschichte` die Dateien `CLAUDE.md`, `docs/konzept.md`, `docs/stil.md` und `docs/balancing.md`.
2. Kläre die offenen Fragen am Ende dieser Datei mit dem Nutzer, bevor du baust.
3. Baue dann nur den ersten Prototyp: ein spielbares Jahr im Mittelalter.
4. Arbeite auf Deutsch, in kleinen spielbaren Schritten, mit Tests für jede Mechanik.

Im selben Repository liegt unter `hof/` ein zweites, unabhängiges Spiel über einen heutigen Hof. Ändere dort und in `spiel/` nichts, ohne zu fragen.

## Idee in zwei Sätzen

Du führst denselben Hof durch fünf Epochen, und jede Epoche ist eine Generation der Familie. Was du dem Boden antust, erbt die nächste.

## Was feststeht und was nicht

**Vom Nutzer entschieden**

- Browserspiel, Entwicklung durch die Geschichte
- Näher am Jagdspiel als das Management-Spiel unter `hof/`

**Vorschlag, noch nicht bestätigt:** alles Weitere in dieser Datei. Für das Management-Spiel wünscht sich der Nutzer Aufträge statt Kleinarbeit, etwas zum Zuschauen und keinen Stress. Frage nach, ob das auch hier gelten soll.

## Kernmechaniken

| Mechanik | Regel | Entscheidung für den Spieler |
| --- | --- | --- |
| Boden | Jeder Schlag hat eine Fruchtbarkeit von 0 bis 100. Getreide zehrt; Brache, Klee und Mist bauen auf. | Heute ernten oder für später schonen? |
| Arbeit | Familie und Gesinde schaffen begrenzt viel pro Tag. Zur Ernte wird es eng. | Wer macht was zuerst? |
| Vorrat | Nach der Ernte wird das Korn aufgeteilt: Saatgut, Essen, Futter, Abgaben, Verkauf. | Wie viel darf ich verkaufen? |
| Wetter | Heu und Getreide brauchen trockene Tage. | Früh und unreif oder spät und riskant ernten? |
| Erbe | Boden, gerodete Fläche, Hecken und Obstbäume bleiben über Epochen erhalten. | Was hinterlasse ich? |

## Das Jahr

1. **Frühling:** pflügen, Sommergetreide säen, Vieh austreiben
2. **Sommer:** Heu machen, Unkraut hacken, Getreide ernten
3. **Herbst:** dreschen, Vorrat aufteilen, Wintergetreide säen, schlachten
4. **Winter:** vom Vorrat leben, Geräte bauen, forschen, planen

## Fünf Epochen

| Epoche | Neue Kernidee | Früchte und Tiere | Arbeit und Technik | Druck von außen |
| --- | --- | --- | --- | --- |
| 1. Jungsteinzeit | roden, Saatgut zurücklegen | Emmer, Einkorn, Erbsen, Lein; Rind, Schwein, Ziege | Grabstock, Hacke, Sichel | Wildschäden, erschöpfter Boden |
| 2. Mittelalter | Dreifelderwirtschaft | Roggen, Hafer; Ochse, später Pferd | Räderpflug, Kummet, Mühle | Zehnt, Frondienst |
| 3. Frühe Neuzeit | Brache durch Klee und Kartoffeln ersetzen | Kartoffel, Klee, Rüben; Milchvieh im Stall | Mist sammeln, bessere Pflüge | Krieg, Missernten |
| 4. 19. Jahrhundert | Dünger und Maschinen zukaufen | Zuckerrübe, Weizen | Guano, Mähmaschine, Dampfdrusch, Eisenbahn | Schulden, schwankende Preise |
| 5. Heute | spezialisieren und wirtschaftlich denken | Mais, Raps, Weizen | Traktor, Mähdrescher, GPS | Marktpreise, Auflagen, Wetterextreme |

Die Angaben lehnen sich lose an die mitteleuropäische Geschichte an und stammen aus Allgemeinwissen. Vor der Umsetzung einer Epoche die Einzelheiten nachprüfen.

## Fortschritt und Ziel

- **Epochensprung:** zwei bis drei Schlüsseltechniken, ein Überschuss im Speicher und ein überstandener Winter
- **Missernte:** kein Spielende. Saatgut leihen oder Vieh verkaufen und geschwächt weitermachen
- **Endziel:** den Hof schuldenfrei und mit gesundem Boden übergeben. Eine Hofchronik bewertet jede Generation
- **Dauer:** etwa vier Jahre je Epoche zu je rund neun Minuten, zusammen etwa drei Stunden

## Aus dem Jagdspiel übernehmen

| Teil | Ort in `spiel/` | Anpassung |
| --- | --- | --- |
| Isometrische Kamera | `src/render/camera.ts` | Kartengröße |
| Zeichenfunktionen, Häuser, Bäume, Figuren, Pferd und Wagen | `src/render/sprites.ts` | Figuren mit Hacke, Sense, Pflug |
| Farben und Stilwerte | `src/render/stil.ts` | Feldfrüchte je Wachstumsstufe ergänzen |
| Epochen als Daten, Kartenwandel | `src/data/epochen.json`, `src/core/map.ts` | Felder als Objekte statt als Kreise im Code |
| Forschung mit Geld und Wissen | `src/core/progress.ts`, `src/core/game.ts` | Inhalte neu |
| Speicherplätze, Sicherungsdatei, Übernahme alter Stände | `src/core/state.ts` | neue Schlüssel |
| Bestenliste, Ton, geführter Einstieg | `src/core/runs.ts`, `src/ui/sound.ts`, `src/ui/tutorial.ts` | Inhalte neu |
| Bot für das Balancing | `sim/` | neuer Bot, gleiches Prinzip |

## Aus dem Hofspiel lernen (`hof/`)

- Felder als Objekte mit Fahrspur: `hof/src/karte.js`
- Automatische Arbeitsvergabe mit Rangfolge: Funktion `verteile` in `hof/src/kern.js`
- Wachsende Bestände Kachel für Kachel zeichnen: Funktion `feldKachel` in `hof/src/grafik.js`
- Eine einzige Empfehlung aus gemessenen Engpässen: Funktion `rat` in `hof/src/kern.js`

## Anders machen als im Jagdspiel

- Dort hängt alles an einer Figur (`G.s.h`). Hier arbeiten mehrere Menschen und Tiere eine Auftragsliste ab.
- Dort ist die Jahreszeit eine Randbedingung. Hier ist das Jahr der Spieltakt.
- Dort verfällt Technik mit der Epoche. Hier wandert der Bodenzustand mit.

## Erster Prototyp

Ein Jahr im Mittelalter: drei Felder, drei Arbeitskräfte, ein Ochse. Mit der Dreifelderwirtschaft hat diese Epoche die klarste Entscheidung, und Hof, Felder und Figuren gibt es schon als Grafik.

1. **Kern ohne Grafik, mit Tests:** Felder, Boden, Arbeit, Vorrat, Jahreslauf
2. **Bot, der zehn Jahre am Stück spielt:** Raubbau, Dreifelderwirtschaft und Schonung müssen deutlich verschiedene Ergebnisse bringen
3. **Karte und Bedienung:** ein Jahr spielbar am PC und bei 390 px Breite
4. **Zwei bis drei Testspieler:** Wollen sie nach der Ernte freiwillig ein zweites Jahr spielen?

**Fertig, wenn:** alle Tests grün sind, Raubbau in den ersten Jahren mehr und nach zehn Jahren weniger einbringt als Dreifelderwirtschaft, und das Jahr im Browser ohne Erklärung verständlich ist.

Erst wenn die Testspieler weiterspielen wollen, folgen weitere Epochen. Danach je Epoche: Kernidee, Daten, Grafik, Bot-Messung, Spieltest.

## Regeln

- Grafik im Code gezeichnet, keine Bilddateien, Stil nach `docs/stil.md`
- Alle Balancing-Werte in Daten, nicht im Code
- Keine Abrufe von fremden Servern im Spiel
- Fremdes Material nur mit CC0, CC BY, MIT, Apache-2.0, BSD oder SIL OFL und vorher in `docs/lizenzen.md` eintragen
- Spielstände tragen eine Versionsnummer

## Offene Fragen an den Nutzer

1. Aufträge verteilen oder eine Figur selbst steuern? Vorschlag: Aufträge.
2. Ruhiges Idle-Spiel wie `hof/` oder mit spürbarem Druck durch Winter und Abgaben? Vorschlag: spürbar, aber ohne Spielende.
3. Start in der Jungsteinzeit oder im Mittelalter? Vorschlag: Prototyp im Mittelalter, fertiges Spiel ab Jungsteinzeit.
4. Gleiche Heimatkarte wie im Jagdspiel oder eine neue? Vorschlag: eine neue, mit mehr Platz für Felder.
5. Eigener Ordner `geschichte/` oder eigenes Repository? Vorschlag: eigener Ordner für den Prototyp.
