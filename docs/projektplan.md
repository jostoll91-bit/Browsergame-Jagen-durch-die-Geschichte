# Projektplan

Stand: 21.12.2026 (aktualisiert nach dem ersten Test)

Grundsatz: in kleinen, spielbaren Schritten vorgehen. Jede Phase endet mit etwas, das man im Browser ausprobieren kann.

| Phase | Inhalt | Ergebnis | Status |
|---|---|---|---|
| 0 | Konzept, Steinzeit-Prototyp als einzelne HTML-Datei | `docs/konzept.md`, `prototyp/index.html` | erledigt |
| 1 | Prototyp testen, Balancing-Notizen sammeln | Liste mit Änderungen (Issues) | Steinzeit getestet, Reichweiten angepasst |
| 1b | Mittelalter im Prototyp: Bogen, Pfeile, Hund, Wölfe, Bären, neue Tiere, Hof/Weg/Brücke, Gerberei, Handkarren, Packpferd | spielbare zweite Epoche | erledigt, wird getestet |
| 2 | Projekt-Setup: Vite + TypeScript + Phaser 3, Spieldaten als JSON, Prototyp-Logik übertragen | Steinzeit läuft im neuen Projekt | offen |
| 3 | Steinzeit vollständig: Gerberei, Jahreszeiten-Feinschliff, Meilensteine, Speicherstand-Versionen | spielbare erste Epoche | offen |
| 4 | Grafikstil: Stil-Leitfaden (Palette, Kachelgröße, Licht, Detailgrad), erste eigene Sprites | einheitlicher Look für Steinzeit | offen |
| 5 | Epoche 2 aus dem Prototyp ins neue Projekt übernehmen und ausbauen | zweite Epoche | offen |
| 6 | Epochen 3–5: Schwarzpulver, 19. Jahrhundert, Heute; Reichweite steigt mit Waffen und Optiken; Pferdewagen, Quad/ATV | komplettes Spiel | offen |

## Phase 1 – Testen

Der Prototyp ist inzwischen deutlich gewachsen (eine Datei, ca. 600 Zeilen sehr dichter Code, rund 100 KB). Vor Epoche 3 sollte Phase 2 (sauberes Projekt) kommen, sonst wird er schwer wartbar.


Beim Spielen notieren:

- Was ist zu leicht oder zu schwer (Witterung, Trefferchance, Fluchtverhalten)?
- Passen Preise, Forschungskosten und das Tempo bis zum Epochensprung?
- Wie viele Spieltage dauert die Steinzeit (Ziel festlegen)?
- Was macht Spaß, was ist langweilig?

Notizen am besten als GitHub-Issues anlegen.

## Phase 2 – Technischer Aufbau (Vorschlag)

```
src/
  main.ts            Einstieg, Phaser-Konfiguration
  scenes/            Karte, Oberfläche, Menüs
  systems/           Zeit, Wind, Tiere (KI), Jagd, Verarbeitung, Handel, Forschung
  data/              tiere.json, waffen.json, transport.json, technologien.json, epochen.json
  save/              Speichern/Laden mit Versionsnummer
public/assets/       Grafiken (zuerst Platzhalter)
```

- Spieldaten konsequent in JSON, damit Balancing ohne Code-Änderung geht.
- Karte als Tiled-Karte mit Ebenen pro Epoche (Gelände bleibt, Bewuchs, Wege und Gebäude wechseln).
- Bereitstellung über GitHub Pages.

## Offene Fragen

Siehe Abschnitt „Offene Fragen“ in [konzept.md](konzept.md).
