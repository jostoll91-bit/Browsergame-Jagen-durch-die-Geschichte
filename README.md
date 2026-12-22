# Jagen durch die Geschichte

Ein isometrisches Jagd- und Wirtschaftsspiel für den Browser im Look von Anno 1602. Du jagst, stellst Fallen, verarbeitest deine Beute und forschst dich vom Steinzeit-Speer bis zur modernen Büchse durch fünf Epochen – auf einer festen Heimatkarte, die sich mit dir verändert.

## Aktueller Stand

Alle fünf Epochen sind spielbar: Steinzeit, Mittelalter, Frühe Neuzeit, 19. Jahrhundert, Heute.

- Feste Heimatkarte, die sich je Epoche verwandelt: Lager → Hof → Forsthaus → Eisenbahn und Ort → Asphalt und Maisfelder
- 17 Tierarten, darunter Wolf und Bär als Gefahr, heute Wolf und Biber als geschützte Arten
- Wind und Witterung, Sichern, Pirschen, Deckung, Nachsuche mit Hund
- Speer, Bogen, Armbrust, Radschloss, Hinterlader, Repetierer mit Zielfernrohr; Feuerwaffen sind laut
- Fallen, Ansitzleiter und Hochsitz, Lockrufe, Kirrung
- Aufträge mit Geldbonus, Zerlegen, Räuchern, Gerben, Kühlung, Handel
- Transport wählbar: zu Fuß, Schlitten, Handkarren, Packpferd, Pferdekarren, Pferdewagen, Geländewagen, Quad
- Forschung je Epoche, Schlüsseltechnologien, Meilensteine und Bestzeiten in Spieltagen, Ziel „Meisterjäger“
- Geführter erster Tag für neue Spieler, Bedienung auch auf Handy und Tablet, Übersichtskarte
- Zwei Spielarten: Schnelles Spiel (halbe Anforderungen) und Langes Spiel
- Lokale Bestenliste (nur im Browser, mit der Sicherungsdatei übertragbar), getrennt nach Spielart
- Ton: Umgebung, Waffen, Tierlaute und Hund, komplett im Browser erzeugt
- 3 Spielplätze, Sicherungsdatei (Spielstand und Bestzeiten) zum Umziehen auf ein anderes Gerät
- Testmodus: direkt in jeder Epoche starten (Reiter „Ziele“)

## Starten

Online spielen: https://jostoll91-bit.github.io/Browsergame-Jagen-durch-die-Geschichte/

Die Startseite leitet direkt zum Spiel unter `…/spiel/` weiter.

### Entwickeln

Voraussetzung: Node.js 22.

```
cd spiel
npm install
npm run dev     # Spiel lokal mit automatischem Neuladen
npm test        # Tests der Spiellogik
npm run build   # Typprüfung und fertige Seite in spiel/dist
npm run sim     # Bot-Jäger: misst Spieldauer und Einnahmen (siehe docs/balancing.md)
```

Auf dem Handy: Tippen statt Klicken, mit einem Finger ziehen verschiebt die Karte, zwei Finger zoomen; „Menü“ öffnet Lager, Revier, Forschung und Ziele.

Steuerung am PC: Klick auf Boden = gehen, Klick auf Tier = anschleichen und schießen, Ziehen/WASD/Pfeiltasten = Karte verschieben, Mausrad = Zoom, `Q` Pirschen, `E` Hund, `R` Locken, `F` Falle, `G` Ansitz bauen, `C` Übersichtskarte, `V` Tempo, `N` Tag beenden, `O` Ton an/aus, Leertaste = zum Jäger.

Stil-Musterseite mit allen Grafiken: `spiel/muster.html` (online unter …/spiel/muster.html).

## Zweites Spiel: Hof-Management (Prototyp)

Unter [`hof/`](hof/README.md) entsteht ein ruhiges Idle-Spiel über einen heutigen Bauernhof. Fahrplan: [hof/docs/plan.md](hof/docs/plan.md). Es wird noch nicht mit auf GitHub Pages veröffentlicht. Die Idee für einen Hof durch die Epochen steht in [docs/landwirtschaft-geschichte.md](docs/landwirtschaft-geschichte.md).

## Dokumentation

- [Konzept](docs/konzept.md) – Vision, Spielmechaniken, Epochen, Fauna, Transport, Entscheidungen
- [Balancing](docs/balancing.md) – Simulation mit dem Bot-Jäger, Spieldauer je Epoche, Änderungen
- [Stil-Leitfaden](docs/stil.md) – Grafikstil: Farben, Licht, Umriss, Größen, Materialien je Epoche
- [Projektplan](docs/projektplan.md) – Phasen und nächste Schritte
- [CLAUDE.md](CLAUDE.md) – Arbeitsanweisungen für Claude Code

## Aufbau

```
spiel/                Das Spiel: Vite + TypeScript (siehe docs/projektplan.md)
seite/index.html      Startseite für GitHub Pages (leitet zum Spiel weiter)
.github/workflows/    Automatischer Build und Veröffentlichung
docs/konzept.md       Spielkonzept
docs/projektplan.md   Projektplan
```
