# Hinweise für Claude

## Projekt

Browserspiel „Jagen durch die Geschichte“: isometrisches Jagd- und Wirtschaftsspiel im Stil von Anno 1602. Das Konzept steht in `docs/konzept.md`, der Fahrplan in `docs/projektplan.md`. Lies beide, bevor du größere Änderungen machst.

## Sprache

- Kommunikation, Spieltexte, Doku und Commit-Nachrichten auf Deutsch.
- Code-Bezeichner dürfen deutsch oder englisch sein, aber innerhalb einer Datei einheitlich.

## Getroffene Entscheidungen (nicht ohne Rückfrage ändern)

- Offenes Spiel, Bestzeiten in Spieltagen für Meilensteine und die letzte Epoche
- Arcadig, keine Ballistik; Wind und Nachsuche sind Kernmechaniken
- Reichweite steigt mit Waffen und Optiken
- Fünf Epochen, Start in der Steinzeit
- Eine feste Heimatkarte, die sich pro Epoche verändert
- Jahreszeiten ja, Populationssystem nein
- Transport-Progression vom gezogenen Schlitten bis Quad/ATV
- Plattform: Browser; Ziel ist ein eigener, einheitlicher Grafikstil

## Aktueller Code

- `prototyp/index.html`: Prototyp mit Steinzeit und Mittelalter in einer Datei, Canvas 2D, ohne Abhängigkeiten. Spieldaten (Tiere, Waren, Epochen, Technologien) stehen gesammelt oben im Skript. Speicherstand-Version: `SAVE_V` (aktuell 2, mit Migration von 1).
- Vor Epoche 3 soll der Prototyp in ein Vite + TypeScript + Phaser 3 Projekt übertragen werden (Phase 2).

## Arbeitsweise

- Kleine, spielbare Schritte; nach jeder Änderung muss das Spiel im Browser starten.
- Balancing-Werte gehören in Daten (später JSON), nicht verstreut in den Code.
- Wenn sich Mechaniken oder Entscheidungen ändern: `docs/konzept.md` und `docs/projektplan.md` mitpflegen.
- Speicherstände tragen eine Versionsnummer; alte Stände müssen weiter laden oder sauber verworfen werden.
