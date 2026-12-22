# Betriebsleiter: Plan vom Prototyp zur Version 1.0

Stand: 22.12.2026 · Diese Datei ist die gültige Fassung.

## Leitlinien

1. **Der Hof läuft ohne dich.** Jede Arbeit wird automatisch vergeben. Nichts verfällt, weil du nicht geklickt hast.
2. **Entscheiden statt bedienen.** Du legst Regeln und Richtung fest, nie den einzelnen Handgriff.
3. **Kein Druck.** Keine Fristen, kein Spielende, keine blinkenden Warnungen. Ein Fehler kostet Geld oder Zeit, nie den Spielstand.
4. **Fortschritt sieht man auf der Karte.** Wer eine Maschine kauft, sieht sie fahren.
5. **Immer genau ein Rat.** Das Spiel nennt den größten Engpass, keine Liste von Problemen.

Jede neue Idee muss zu diesen fünf Punkten passen. Sonst kommt sie nicht hinein.

## Was der Prototyp kann

- 12 Felder mit 217 Hektar, davon 40 zum Start; pachten oder kaufen
- 6 Früchte mit Saatfenstern, Fruchtfolge, Bodengüte, Düngung und Pflege
- 16 Maschinen in 6 Arten: neu, gebraucht oder geleast, mit Zugkraftbedarf, Verschleiß und Reparatur
- Automatische Arbeitsvergabe, Personal, Lohnunternehmer als Rückfallebene
- Lager, schwankende Preise, Kuhstall, Solardach, Werkstatt, Kredit, Jahresergebnis
- Isometrische Karte mit Jahreszeiten, Wetter, Dorf, Vieh und fahrenden Maschinen
- Speichern im Browser; nach einer Pause werden bis zu 360 Tage nachgeholt
- 12 Tests und ein Bot

## Messwerte des Bots

Ein Jahr dauert bei Tempo 1× etwa 7 Minuten. Zehn Durchläufe je Spielweise, 15 Jahre:

| Spielweise | Fläche in Jahr 6 | Erste Maschine | Eigener Drescher | Alle Felder | Schuldenfrei |
| --- | --- | --- | --- | --- | --- |
| nur zuschauen | 40 ha | – | – | – | Jahr 11 |
| ruhig, eine Entscheidung im Monat | 162 ha | Jahr 3 | Jahr 4 | Jahr 6 | nur 2 von 10 bis Jahr 16 |
| fleißig, alle fünf Tage | 217 ha | Jahr 3 | Jahr 4 | Jahr 5 | nur 4 von 10 bis Jahr 16 |

Angegeben ist jeweils der Median. Zwei Dinge fallen auf: Zuschauen ist tragfähig, wie gewünscht. Die erste Maschine kommt mit Jahr 3 aber recht spät, das prüft Etappe 1.

Der Bot ist kein Mensch. Ob sich das Tempo gut anfühlt, zeigen erst echte Spieler.

## Bekannte Lücken

- Von Dezember bis Mitte Februar ruht die Feldarbeit; auch im Juni passiert auf dem Starthof fast nichts.
- Kein Ton, nur ein Speicherplatz, keine Sicherungsdatei.
- Sobald alle Felder bewirtschaftet sind, fehlen neue Aufgaben.
- Alle Preise und Erträge sind Spielwerte ohne Abgleich mit Betriebsdaten.
- Geprüft nur in Chromium, noch nicht in Firefox, Safari oder auf einem echten Handy.

## Fahrplan

Jede Etappe endet spielbar. Die Reihenfolge ist nach Nutzen für das Spielgefühl gewählt. Nach Etappe 1 entscheiden Testspieler, ob die Richtung stimmt.

### Etappe 1: Spieltest und Tempo

**Frage:** Ist es entspannend und trotzdem interessant?

- Du und zwei weitere Personen spielen je mindestens fünf Hofjahre, ohne Erklärung.
- Notieren: Wann kam die erste eigene Entscheidung? Wann wurde es langweilig? Was war unklar? Was wurde gern angeschaut?
- Danach Tempo, Startgeld, Preise und die erste große Anschaffung nachstellen.
- Lücken im Jahr füllen: Strohballen holen, Holz machen im Winter, Hecken schneiden.

**Fertig, wenn:** alle drei Personen ohne Hilfe eine Maschine gekauft haben und mindestens zwei von sich aus weiterspielen wollen.

### Etappe 2: Festes Fundament

- Umstieg auf Vite und TypeScript wie in `spiel/`; Werte aus `daten.js` in JSON-Dateien.
- Drei Speicherplätze, Sicherungsdatei, Übernahme älterer Spielstände.
- Eigene Musterseite für alle Maschinen, Gebäude und Früchte in jeder Jahreszeit.
- Veröffentlichung unter `/hof/` neben dem Jagdspiel, mit gemeinsamer Startseite.

**Fertig, wenn:** ein Stand aus dem Prototyp weiter lädt und jeder Push automatisch getestet wird.

### Etappe 3: Maschinen mit Charakter

Der wichtigste Ausbau, denn hier liegt der Reiz des Landwirtschaftssimulators.

- **Gebrauchtmarkt:** wechselnde Einzelstücke mit Baujahr, Betriebsstunden und Eigenheiten. Angebote bleiben lange stehen.
- **Maschinenhalle:** eigene Ansicht, in der jede Maschine groß zu sehen ist, mit Lebenslauf, Farbe und Namen.
- **Neue Geräte:** Pflug, Feldspritze, Walze, Ballenpresse, Anhänger, Frontlader, Rübenroder.
- **Fiktive Marken** mit Stärken: sparsam, robust oder schnell.
- **Lohnarbeit für Nachbarn:** Freie Maschinen verdienen auf fremden Feldern Geld. So lohnt sich ein großer Drescher auch auf kleinem Hof.
- **Teilen:** eine Maschine gemeinsam mit einem Nachbarn anschaffen.

**Fertig, wenn:** der Bot je nach Strategie verschiedene Fuhrparks aufbaut und keine Maschine nie gekauft wird.

### Etappe 4: Mehr zum Zuschauen

- Kamera folgt auf Wunsch einer Maschine; Zuschaumodus ohne Menüs.
- Erntekette sichtbar: Drescher, Anhänger, Fahrt zum Lager.
- Menschen auf dem Hof, Hofhund, Störche, Rehe am Waldrand.
- Morgen- und Abendlicht, Nebel, Gewitter in der Ferne.
- Ton nach dem Prinzip des Jagdspiels: im Browser erzeugt, leise und abschaltbar.

**Fertig, wenn:** Testspieler das Spiel nebenbei offen lassen, weil sie gern hinsehen.

### Etappe 5: Betriebszweige

Jeder Zweig bringt eine eigene Entscheidung und ein eigenes Bild auf der Karte. Einer nach dem anderen, nie zwei zugleich.

| Zweig | Neue Entscheidung | Zu sehen |
| --- | --- | --- |
| Milchvieh ausbauen | Weide oder Stall, Futterfläche oder Zukauf | Melken, Weidegang |
| Hofladen | Was verarbeiten: Käse, Mehl, Eier? | Kunden, Marktstand |
| Kartoffeln und Rüben | hoher Ertrag gegen teure Technik | Dämme, Roder, Mieten |
| Bio-Umstellung | weniger Ertrag, bessere Preise, Hacken statt Spritzen | Blühstreifen, Striegel |
| Energie | Mais für Biogas oder für den Verkauf | Biogasanlage, Windrad |

**Fertig, wenn:** in der Simulation mindestens drei verschiedene Ausrichtungen tragfähig sind und keine mehr als 1,5-mal so viel verdient wie die anderen.

### Etappe 6: Leute und Regeln

- Mitarbeiter mit Namen, Lieblingsarbeit und Erfahrung, die mit der Zeit wächst.
- Dauerregeln, zum Beispiel „Verkaufe Weizen über 220 Euro“ oder „Halte immer 20.000 Euro zurück“.
- Ein Verwalter, der auf Wunsch kleinere Anschaffungen selbst vorschlägt.

**Fertig, wenn:** ein großer Hof nicht mehr Klicks pro Jahr braucht als ein kleiner.

### Etappe 7: Markt und Ereignisse

- Lieferverträge mit Mühle, Molkerei und Brauerei: fester Preis gegen freie Wahl.
- Ruhige Ereignisse mit zwei bis drei Antworten. Sie warten, bis du Zeit hast, und haben eine vernünftige Voreinstellung.
- Gute und schlechte Jahre, die man in der Landschaft erkennt.

**Fertig, wenn:** kein Ereignis eine Antwort innerhalb einer Frist verlangt.

### Etappe 8: Langzeitziel

- Zweite Gemarkung mit anderem Boden und Klima, zum Beispiel Marsch oder Mittelgebirge.
- Hofübergabe: Der nächste Hof startet mit einem Vorteil deiner Wahl.
- Szenarien wie „Schuldenfrei in zehn Jahren“ oder „Nur mit alten Maschinen“, immer freiwillig.
- Hofchronik mit Bildern aus jedem Jahr.

### Etappe 9: Version 1.0

| Nr. | Kriterium | Messung |
| --- | --- | --- |
| H1 | Der Hof übersteht zehn Jahre ohne jede Eingabe. | Test, im Prototyp erfüllt |
| H2 | Neue Spieler treffen ohne Hilfe die erste sinnvolle Entscheidung. | drei Testspieler |
| H3 | Jede Maschine und jedes Gebäude lohnt sich in mindestens einer Spielweise. | Bot |
| H4 | Mindestens 20 Hofjahre bringen regelmäßig etwas Neues. | Bot und eigener Durchlauf |
| H5 | Alles ist mit Maus und Finger bedienbar, auch bei 390 px Breite. | Browser-Test, echtes Handy |
| H6 | Kein Text, Ton oder Bild erzeugt Zeitdruck. | Durchsicht nach den Leitlinien |
| H7 | Läuft in aktuellem Chrome, Firefox und Safari; alte Spielstände laden. | Tests |
| H8 | Alle Fremdelemente sind mit Lizenz eingetragen. | `docs/lizenzen.md` |

## Risiken

| Risiko | Gegenmittel |
| --- | --- |
| Zuschauen wird nach einer Stunde langweilig | Etappe 1 klärt das vor allem anderen; Etappen 3 und 4 liefern Nachschub |
| Zu viele Zahlen | ein Rat zur Zeit, Einzelheiten nur auf Antippen |
| Großer Hof macht Arbeit statt Freude | Dauerregeln, Verwalter, gemessene Klicks pro Jahr |
| Die Milch verdient später am meisten und verdrängt den Ackerbau | Etappe 5 begrenzt den Abstand zwischen den Zweigen auf 1,5 |

## Getroffene Entscheidungen

| Thema | Entscheidung |
| --- | --- |
| Spielart | Idle-Spiel ohne Zeitdruck, Arbeit über Aufträge |
| Ort im Repository | `hof/`, unabhängig vom Jagdspiel in `spiel/` |
| Technik des Prototyps | JavaScript ohne fremde Pakete; Umstieg in Etappe 2 |
| Grafik | gleicher Grundstil wie das Jagdspiel: flach, isometrisch, im Code gezeichnet |
| Marken | nur erfundene Namen |

## Offene Fragen

1. Wie heißt das Spiel? „Betriebsleiter“ ist ein Arbeitstitel.
2. Soll es als eigenes Repository weiterleben, sobald Etappe 2 beginnt?
3. Reicht ein Jahr Nachholzeit nach einer Pause, oder soll der Hof länger weiterlaufen?
