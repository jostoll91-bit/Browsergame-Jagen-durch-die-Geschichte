# Projektplan

Stand: 21.12.2026 (aktualisiert nach dem ersten Test)

Grundsatz: in kleinen, spielbaren Schritten vorgehen. Jede Phase endet mit etwas, das man im Browser ausprobieren kann.

| Phase | Inhalt | Ergebnis | Status |
|---|---|---|---|
| 0 | Konzept, Steinzeit-Prototyp als einzelne HTML-Datei | `docs/konzept.md`, `prototyp/index.html` | erledigt |
| 1 | Prototyp testen, Balancing-Notizen sammeln | Liste mit Änderungen (Issues) | Steinzeit getestet, Reichweiten angepasst |
| 1b | Mittelalter im Prototyp: Bogen, Pfeile, Hund, Wölfe, Bären, neue Tiere, Hof/Weg/Brücke, Gerberei, Handkarren, Packpferd | spielbare zweite Epoche | erledigt, wird getestet |
| 2 | Neues Projekt `spiel/`: Vite + TypeScript (ohne Engine), Spieldaten als JSON, Logik getrennt und getestet, automatische Veröffentlichung | Steinzeit und Mittelalter laufen im neuen Projekt | erledigt |
| 2b | Aufträge (alle Epochen, mit Geldbonus), Ansitzleiter/Hochsitz, Lockrufe | tieferes Mittelalter | erledigt |
| 3 | Feinschliff: Jahreszeiten, Meilensteine, Bedienung auf dem Handy | runderes Spiel | offen |
| 4 | Grafikstil: Stil-Leitfaden (Palette, Kachelgröße, Licht, Detailgrad), erste eigene Sprites | einheitlicher Look für Steinzeit | offen |
| 5 | Epoche 3 Frühe Neuzeit: laute Feuerwaffen, Munition, Eiskeller, Damwild, Hase, Fasan | dritte Epoche | erledigt |
| 6 | Epochen 4–5: Eisenbahn, Hochsitz, Mufflon; Heute mit Neozoen, Schutz, Nachtjagd, Kirrung, Meisterjäger | komplettes Spiel | erledigt, wird getestet |
| 6b | Balancing über alle Epochen nach Tests (Issues) | rundes Spiel | als Nächstes |
| 7 | Darstellung auf Phaser umstellen, sobald echte Sprites da sind | Grafik-Engine | offen |

## Phase 1 – Testen

Der Prototyp (`prototyp/index.html`) bleibt eingefroren zum Testen und Vergleichen. Weiterentwickelt wird nur noch `spiel/`.


Beim Spielen notieren:

- Was ist zu leicht oder zu schwer (Witterung, Trefferchance, Fluchtverhalten)?
- Passen Preise, Forschungskosten und das Tempo bis zum Epochensprung?
- Wie viele Spieltage dauert die Steinzeit (Ziel festlegen)?
- Was macht Spaß, was ist langweilig?

Notizen am besten als GitHub-Issues anlegen.

## Phase 2 – Technischer Aufbau (umgesetzt)

```
spiel/
  src/data/      tiere.json, waren.json, epochen.json, technologien.json, meilensteine.json
  src/core/      Spiellogik ohne Browser: Karte, Regeln, Tiere, Jäger, Hund, Wirtschaft, Tage, Spielstand
  src/render/    Darstellung (Canvas 2D, Platzhaltergrafik) – später durch Phaser ersetzbar
  src/ui/        Kopfzeile, Seitenleiste, Dialoge, Eingabe
  tests/         Vitest-Tests der Spiellogik
```

- Spieldaten in JSON, damit Balancing ohne Code-Änderung geht.
- Der Spielstand des Prototyps wird beim ersten Start übernommen (Version 1/2 → 3).
- GitHub Actions: Tests, Build, Veröffentlichung von Startseite, `/spiel/` und `/prototyp/`.

## Offene Fragen

Siehe Abschnitt „Offene Fragen“ in [konzept.md](konzept.md).
