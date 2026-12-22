# Betriebsleiter (Arbeitstitel)

Ruhiges Idle-Spiel über einen heutigen Bauernhof. Die Mannschaft arbeitet von allein. Du legst Fruchtfolgen fest, kaufst Maschinen, pachtest Land und schaust zu.

## Starten

Voraussetzung: Node.js 22. Fremde Pakete gibt es nicht, `npm install` entfällt.

```
cd hof
npm start      # http://localhost:4173
npm test       # Tests der Spiellogik
npm run sim    # Bot spielt 15 Jahre in drei Spielweisen
```

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/daten.js` | alle Balancing-Werte: Früchte, Maschinen, Gebäude, Ziele |
| `src/karte.js` | Gelände, Felder, Fahrspuren, Wegsuche |
| `src/kern.js` | Spiellogik ohne Browser; alle Funktionen arbeiten auf dem Spielstand `s` |
| `src/grafik.js` | Karte und Maschinen, im Code gezeichnet (Canvas 2D) |
| `src/ui.js` | Menüs, Eingabe, Spielschleife, Speichern |
| `sim/` | Bot-Betriebsleiter |
| `docs/plan.md` | Entscheidungen, Messwerte und Fahrplan |

Mit `#debug` in der Adresse ist der Zustand als `window.__hof` erreichbar, nur für Browser-Tests.
