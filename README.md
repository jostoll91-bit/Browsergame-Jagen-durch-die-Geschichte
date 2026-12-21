# Jagen durch die Geschichte

Ein isometrisches Jagd- und Wirtschaftsspiel für den Browser im Look von Anno 1602. Du jagst, stellst Fallen, verarbeitest deine Beute und forschst dich vom Steinzeit-Speer bis zur modernen Büchse durch fünf Epochen – auf einer festen Heimatkarte, die sich mit dir verändert.

## Aktueller Stand

Spielbarer Prototyp mit zwei Epochen, Steinzeit und Mittelalter (eine HTML-Datei, Platzhaltergrafik):

- Heimatkarte mit Wald, Wiesen, Fluss und See, Lager mit Zelt, Feuer und Räuchergestell
- Rothirsch, Wildschwein, Biber, Graugans mit Rudelverhalten
- Wind und Witterung, Sichern, Pirschen, Deckung
- Speerwurf mit Reichweite und Trefferchance, Nachsuche auf der Blutspur
- Schlingen, Tragen und Schlitten
- Zerlegen, Räuchern, Verderb, Tauschplatz (Muscheln)
- 8 Technologien, 3 Schlüsseltechnologien, Epochensprung
- Tagesablauf, Jahreszeiten, Meilensteine und Bestzeiten in Spieltagen
- Mittelalter: Bogen und Pfeile, Jagdhund, Wölfe und Bären als Gefahr, Reh, Fuchs, Marder, Taube, Hof mit Weg, Brücke und Feldern, Gerberei, Handkarren, Packpferd
- Testmodus: direkt im Mittelalter starten (Reiter „Ziele“)
- Speichern im Browser (localStorage, versioniert)

## Starten

Online spielen: https://jostoll91-bit.github.io/Browsergame-Jagen-durch-die-Geschichte/

- Neue Fassung: `…/spiel/`
- Prototyp: `…/prototyp/` (oder lokal `prototyp/index.html` im Browser öffnen)

### Entwickeln (neue Fassung)

Voraussetzung: Node.js 22.

```
cd spiel
npm install
npm run dev     # Spiel lokal mit automatischem Neuladen
npm test        # Tests der Spiellogik
npm run build   # Typprüfung und fertige Seite in spiel/dist
``` Es wird kein Build und kein Server benötigt.

Steuerung: Klick auf Boden = gehen, Klick auf Tier = anschleichen und werfen, Ziehen/Pfeiltasten = Karte verschieben, Mausrad = Zoom, `P` Pirschen, `T` Falle, `H` Hund, `F` Tempo, `N` Tag beenden, Leertaste = zum Jäger.

## Dokumentation

- [Konzept](docs/konzept.md) – Vision, Spielmechaniken, Epochen, Fauna, Transport, Entscheidungen
- [Projektplan](docs/projektplan.md) – Phasen und nächste Schritte
- [CLAUDE.md](CLAUDE.md) – Arbeitsanweisungen für Claude Code

## Aufbau

```
spiel/                Neue Fassung: Vite + TypeScript (siehe docs/projektplan.md)
seite/index.html      Startseite für GitHub Pages (Auswahl Spiel / Prototyp)
.github/workflows/    Automatischer Build und Veröffentlichung
index.html            Weiterleitung zum Prototyp (nur solange Pages „Deploy from a branch“ nutzt)
prototyp/index.html   Prototyp Steinzeit + Mittelalter (eingefroren)
docs/konzept.md       Spielkonzept
docs/projektplan.md   Projektplan
```
