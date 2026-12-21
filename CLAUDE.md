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

- `spiel/`: die Fassung, an der weiterentwickelt wird. Vite + TypeScript, ohne Engine.
  - `src/data/*.json`: alle Balancing-Werte (Tiere, Waren, Epochen, Technologien, Transport, Lockrufe, Meilensteine). Epochen 1–5 sind vollständig.
  - `src/core/`: Spiellogik ohne DOM und ohne Canvas. Zugriff auf den Zustand über `G` (`core/game.ts`), Meldungen an die Oberfläche nur über `emit`/`log`.
  - `src/render/`: Darstellung mit Canvas 2D (Platzhaltergrafik). Soll später durch Phaser ersetzbar sein, daher keine Spiellogik hier.
  - `src/ui/`: Kopfzeile, Seitenleiste, Dialoge, Eingabe.
  - `tests/`: Vitest. Neue Spielmechaniken bekommen einen Test.
  - `src/core/revier.ts`: Aufträge, Ansitze, Lockrufe, Kirrungen.
  - Spielstand-Version `SAVE_V` in `core/data.ts` (aktuell 4); `core/state.ts` migriert ältere Stände, auch die des Prototyps.
  - Technik-Effekte wirken nur in ihrer Epoche; was in späteren Epochen selbstverständlich ist, steht in `epochen.json` unter `base` bzw. in den Grundwerten.
- `prototyp/index.html`: eingefrorener Prototyp, nur noch zum Vergleich. Nicht mehr ändern.
- `.github/workflows/pages.yml`: testet, baut und veröffentlicht auf GitHub Pages.

## Arbeitsweise

- Kleine, spielbare Schritte; nach jeder Änderung müssen `npm test` und `npm run build` (in `spiel/`) durchlaufen und das Spiel im Browser starten.
- Balancing-Werte gehören in Daten (später JSON), nicht verstreut in den Code.
- Wenn sich Mechaniken oder Entscheidungen ändern: `docs/konzept.md` und `docs/projektplan.md` mitpflegen.
- Speicherstände tragen eine Versionsnummer; alte Stände müssen weiter laden oder sauber verworfen werden.
