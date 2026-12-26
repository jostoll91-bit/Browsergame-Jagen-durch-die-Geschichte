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
- Plattform: Browser; eigener, einheitlicher Grafikstil: flache Vektorgrafik, im Code gezeichnet (Regeln: `docs/stil.md`), kein Umstieg auf Phaser

## Aktueller Code

- `spiel/`: das Spiel. Vite + TypeScript, ohne Engine.
  - `src/data/*.json`: alle Balancing-Werte (Tiere, Waren, Epochen, Technologien, Transport, Lockrufe, Meilensteine). Epochen 1–5 sind vollständig.
  - `src/core/`: Spiellogik ohne DOM und ohne Canvas. Zugriff auf den Zustand über `G` (`core/game.ts`), Meldungen an die Oberfläche nur über `emit`/`log`.
  - `src/render/`: Darstellung mit Canvas 2D, keine Spiellogik hier. Farben und Stilwerte nur in `render/stil.ts`; Grafikänderungen erst auf der Stil-Musterseite (`muster.html`, `src/muster.ts`) prüfen.
  - `src/ui/`: Kopfzeile, Seitenleiste, Dialoge, Eingabe. Symbole als SVG in `src/ui/symbole.ts`; Oberflächenfarben in `UI` (`render/stil.ts`), als CSS-Variablen `--ui-…` verfügbar.
  - `tests/`: Vitest. Neue Spielmechaniken bekommen einen Test. `tests/browser.mjs` (`npm run build && npm run test:browser`, braucht Chrome) prüft fünf Bildschirmgrößen auf Überläufe, Pause, Zurück-Taste und den geführten ersten Tag – nach Änderungen an der Oberfläche laufen lassen.
  - `src/core/revier.ts`: Aufträge, Ansitze, Lockrufe, Kirrungen.
  - `src/core/tutorial.ts` + `src/ui/tutorial.ts`: geführter erster Tag (Logik bzw. Texte/Schritte). `state.tut` = aktueller Schritt, -1 = aus.
  - `src/core/runs.ts`: lokale Bestenliste (Durchläufe mit Name, Tage bis „Heute“/Meisterjäger), Schlüssel `jagen_bestenliste`.
  - `src/ui/sound.ts`: alle Geräusche per Web Audio erzeugt. Die Spiellogik meldet Geräusche nur mit `sfx(id)` (Ereignis `sfx`), nie direkt.
  - `src/core/ziel.ts`: Stand des nächsten Ziels (Epochensprung bzw. Meisterjäger) für Forschung, Ziele, Zielkarte und Tagesübersicht.
  - `src/core/rat.ts` + `src/ui/ratkarte.ts`: höchstens ein Rat und die leise Zielkarte; Regeln in `docs/konzept.md` (Abschnitt Entscheidungen, „Rat und Zielkarte“). Neue Ratschläge brauchen einen Test in `tests/rat.test.ts`.
  - Handymenü: `panelVerdeckt()` (`ui/panel.ts`) hält das Spiel an, solange das Menü die Karte verdeckt – Bedingung identisch mit der Media-Query in `style.css`.
  - `src/core/meister.ts`: Ziel der letzten Epoche (Trophäen, Abschussplan, Revierpacht; Werte in `epochen.json` unter `meister`).
  - `sim/`: Bot-Jäger für das Balancing (`npm run sim`), Ergebnisse und Vorgehen in `docs/balancing.md`. Nach Änderungen an Balancing-Werten nachmessen.
  - Spielarten in `src/data/modi.json` (schnell = Faktor 0,5 auf Epochensprung, Forschung, Abschussplan, Pacht). Kosten im Code immer über `techKosten`, `sprungKosten`, `pachtKosten`, `planAnzahl` (`core/game.ts`) lesen, nie direkt aus den Daten.
  - Spielstand-Version `SAVE_V` in `core/data.ts` (aktuell 9); `core/state.ts` migriert ältere Stände (auch die des früheren Prototyps, der inzwischen entfernt ist), verwaltet 3 Speicherplätze und die Sicherungsdatei (Export/Import).
  - Mit `#debug` in der Adresse ist der Zustand als `window.__G` erreichbar – nur für automatische Browser-Tests.
  - Technik-Effekte wirken nur in ihrer Epoche; was in späteren Epochen selbstverständlich ist, steht in `epochen.json` unter `base` bzw. in den Grundwerten.
- Der frühere Prototyp (eine einzelne HTML-Datei) ist entfernt; er liegt nur noch in der Git-Geschichte. Die Startseite `seite/index.html` leitet zum Spiel weiter.
- `.github/workflows/pages.yml`: testet, baut und veröffentlicht auf GitHub Pages.

## Projektziel

Version 1.0 ist erreicht, wenn die Kriterien Z1–Z10 in `docs/projektplan.md` erfüllt sind. Neue Arbeit sollte auf eines dieser Kriterien einzahlen; Ideen darüber hinaus erst nach Rücksprache.

## Fremdelemente (wichtig)

- Veröffentlichung ist kein Ziel, muss aber jederzeit möglich sein.
- Nur Material mit CC0, CC BY, MIT, Apache-2.0, BSD oder SIL OFL; nichts mit NC/ND, ohne Lizenz oder aus anderen Spielen.
- Jedes Fremdelement vorher in `docs/lizenzen.md` eintragen (Quelle, Urheber, Lizenz, Datum).
- Keine Abrufe von fremden Servern im Spiel (Schriften, Bibliotheken, Bilder liegen im Projekt).
- Bestenliste nur lokal im Browser, kein Server.

## Arbeitsweise

- Kleine, spielbare Schritte; nach jeder Änderung müssen `npm test` und `npm run build` (in `spiel/`) durchlaufen und das Spiel im Browser starten – am PC und in Handy-Breite (390 px); bei Oberflächenänderungen zusätzlich `npm run test:browser`.
- Bedienung folgt den fünf Regeln in `docs/konzept.md` (Abschnitt Entscheidungen, „Bedienung“).
- Balancing-Werte gehören in Daten (später JSON), nicht verstreut in den Code.
- Wenn sich Mechaniken oder Entscheidungen ändern: `docs/konzept.md` und `docs/projektplan.md` mitpflegen.
- Speicherstände tragen eine Versionsnummer; alte Stände müssen weiter laden oder sauber verworfen werden.
