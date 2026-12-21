# Lizenzen und Fremdelemente

Jedes Element, das nicht selbst erstellt wurde, steht hier – **bevor** es ins Repository kommt. Regeln: siehe „Regeln für Fremdelemente“ in [projektplan.md](projektplan.md).

## Im Spiel enthalten (`spiel/`, wird ausgeliefert)

| Element | Quelle | Urheber | Lizenz | Eingetragen |
|---|---|---|---|---|
| Schrift „Alegreya Sans“ (400, 500, 700, Latin) | npm `@fontsource/alegreya-sans` 5.3.1 | Juan Pablo del Peral, Huerta Tipográfica | SIL Open Font License 1.1 | 21.12.2026 |
| Schrift „Alegreya SC“ (700, Latin) | npm `@fontsource/alegreya-sc` 5.3.1 | Juan Pablo del Peral, Huerta Tipográfica | SIL Open Font License 1.1 | 21.12.2026 |

Alle Grafiken (Platzhalter), Texte, Spieldaten und der Spielcode sind selbst erstellt. Alle Geräusche werden zur Laufzeit im Browser erzeugt (Web Audio, `spiel/src/ui/sound.ts`); es gibt keine fremden Audiodateien.

## Nur zum Entwickeln (wird nicht ausgeliefert)

| Werkzeug | Lizenz |
|---|---|
| Vite | MIT |
| TypeScript | Apache-2.0 |
| Vitest | MIT |

## Hinweis zum Prototyp

`prototyp/index.html` lädt seine Schriften noch direkt von Google Fonts. Er ist eingefroren und gehört nicht zur Version 1.0; vor einer Veröffentlichung wird er aus der Seite entfernt oder ebenfalls umgestellt.
