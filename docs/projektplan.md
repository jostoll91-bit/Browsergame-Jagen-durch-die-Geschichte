# Projektplan

Stand: 21.12.2026

Grundsatz: in kleinen, spielbaren Schritten vorgehen. Jede Phase endet mit etwas, das man im Browser ausprobieren kann.

## Projektziel: Version 1.0

Das Projekt ist fertig, wenn alle Punkte erfüllt sind. Eine Veröffentlichung gehört ausdrücklich **nicht** zum Ziel – sie muss aber jederzeit möglich sein (siehe „Regeln für Fremdelemente“).

| Nr. | Kriterium | Woran wir es messen |
|---|---|---|
| Z1 | Ein komplettes Spiel von der Steinzeit bis „Heute“ ist ohne Testmodus spielbar. | Ein vollständiger Durchlauf von dir, ohne Abbruch durch Fehler oder Sackgassen. |
| Z2 | Ein langes Spiel bis zum Meisterjäger dauert 60–90 Spieltage, jede Epoche 10–20 Spieltage; ein schnelles Spiel etwa die Hälfte. | Simulation (Bot-Jäger, viele Durchläufe, siehe [balancing.md](balancing.md)) und dein eigener Durchlauf liegen in diesem Bereich. |
| Z3 | Keine Technologie ist nutzlos. | In der Simulation oder beim Testen wird jede Technologie mindestens einmal sinnvoll gekauft. |
| Z4 | Neue Spieler kommen ohne Hilfe zum ersten Erfolg. | Geführter erster Tag; eine Person, die das Spiel nicht kennt, erlegt und verkauft am ersten Tag ein Stück Wild. |
| Z5 | Spielbar mit Maus und auf Tablet/Handy. | Alle Aktionen gehen per Touch; nichts überlappt bei 390 px Breite. |
| Z6 | Sound: Hintergrund je Epoche und die wichtigsten Effekte. | Ambiente für 5 Epochen und 4 Jahreszeiten, Schuss/Bogen, mindestens 6 Tierlaute, Hund, Erfolgsklang; abschaltbar. |
| Z7 | Einheitlicher eigener Grafikstil (flache Vektorgrafik). | Stil-Leitfaden `docs/stil.md` liegt vor; alle Tiere, Jäger, Gebäude, Fahrzeuge und Gelände folgen ihm; auf der Stil-Musterseite geprüft, am Handy jede Tierart ohne Zoom erkennbar. |
| Z8 | Lokale Bestenliste ohne Server. | Liste der eigenen Durchläufe (Name, Tage bis „Heute“, Tage bis Meisterjäger, Datum), nur im Browser; Spielstand und Bestenliste als Datei exportier- und importierbar. |
| Z9 | Stabil. | Alle Tests grün; keine offenen Fehler-Issues der Stufe „hoch“; läuft in aktuellem Chrome, Firefox und Safari. |
| Z10 | Rechtlich sauber. | Jedes Fremdelement steht mit Lizenz in [lizenzen.md](lizenzen.md); keine Inhalte, die eine Veröffentlichung verhindern würden. |

**Z1 ist erfüllt:** vollständiger Durchlauf bis zum Ende am 26.12.2026.

Z2 ist nach der ersten Simulation bestätigt: guter Spieler etwa 58, schwächerer etwa 72 Spieltage bis zum Meisterjäger (Details in [balancing.md](balancing.md)).

## Fahrplan

| Phase | Inhalt | Ziel-Bezug | Status |
|---|---|---|---|
| 0–2 | Konzept, Prototyp, neues Projekt `spiel/` mit Tests und automatischer Veröffentlichung | – | erledigt |
| 2b | Aufträge mit Geldbonus, Ansitzleiter/Hochsitz, Lockrufe | – | erledigt |
| 5–6e | Bedienung nach „Hof & Halm“: Lager/Forschung aufgeräumt, Preise und Bestand überall, Ziel-Balken, Ziele mit Unterreitern, Handy-Vollbildmenü mit Pause und Zurück-Taste, ein Rat und eine leise Zielkarte, Schilder auf der Karte (Fänge, Beute, Ansitze), Wirkung von Forschung sichtbar, Tagesübersicht mit „über Nacht fertig“, Browsertest `npm run test:browser` | Z4, Z5, Z9 | umgesetzt, wird getestet |
| 5–6d | Anzeige (Issue #5): größere Schrift, farbige Felder mit Symbolen für Geld/Wissen/Pfeile/Last, deutlichere Meldungen, Last und Nachladen am Jäger, Arbeitstafel am Lager, farbige Fortschrittsbalken mit Restzeit, Mengen hervorgehoben, „Es fehlen …“ unter grauen Knöpfen | Z4, Z5 | umgesetzt, wird getestet |
| 5–6c | Feinschliff nach Test 1: Issues #3 (Epochenname), #4 (Tasten um WASD), #6 (Gerben über Nacht), #7 (Locken stärker, mit Richtung); Jahreszeiten 2 bzw. 3 Tage je Spielart | Z2, Z3, Z4 | umgesetzt, wird getestet |
| 5–6b | Wolf und Bär schon in der Steinzeit (Wölfe nur an Winterabenden mutig, Schamane statt Bader) | Z1, Z2 | umgesetzt, wird getestet |
| 5–6 | Epochen 3–5: Frühe Neuzeit, 19. Jahrhundert, Heute, Meisterjäger | Z1 | erledigt, wird getestet |
| **A** | **Simulation und Balancing:** Bot-Jäger (`npm run sim`) misst Spieltage je Epoche, Einnahmequellen und Forschungskäufe. Erste Runde: Kosten für Epochensprung und Forschung erhöht, Meisterjäger um Abschussplan und Revierpacht erweitert (siehe [balancing.md](balancing.md)). Weiter: echte Spieldauern von Testern einarbeiten | Z1, Z2, Z3 | erste Runde umgesetzt, wird getestet |
| **B** | **Bedienung und Einstieg:** geführter erster Tag (8 Schritte, Übungs-Wildschwein, Zielmarkierung), Handy/Tablet (Tippen, Zoomen mit zwei Fingern, Menü als ausklappbares Blatt, Knopfleiste zum Wischen), Übersichtskarte (M), 3 Spielplätze, Sicherungsdatei mit Spielstand und Bestzeiten | Z4, Z5, Z8 | umgesetzt, wird getestet |
| **C** | **Lokale Bestenliste:** Name beim Spielstart, jeder Durchlauf wird gespeichert, zwei Ranglisten (Tage bis „Heute“, Tage bis Meisterjäger), Testmodus zählt nicht, wandert mit der Sicherungsdatei | Z8 | umgesetzt, wird getestet |
| **D** | **Sound:** komplett im Browser erzeugt (keine Audiodateien). Wind nach Spielwind, Vögel je Jahreszeit, Grillen/Waldkauz nachts, Dorfglocke ab Mittelalter, Zug und Verkehr ab 19. Jahrhundert; Speer, Bogen, Vorderlader, Büchse, Schalldämpfer; Warnlaute von Reh/Hirsch, Sau, Gänsen, Federwild, Fuchs, Wolfsheulen, Bärenknurren, Hund, Lockrufe, Falle, Münzen, Meilenstein; Ton an/aus (`O`) und Lautstärke | Z6 | Grundfassung umgesetzt, wird getestet (Klang später verfeinern) |
| **E** | **Mehr Tiefe** (nach Bedarf aus den Tests): Wetter, Tierverhalten nach Tageszeit, Jagdbuch und Trophäenwand, Ereignisse (Treibjagd, Wilderer, Schweinepest), Übergangstexte zwischen den Epochen; zurückgestellt bis nach 1.0: Jagdrecht und Wilderei, Förster | Spielspaß | offen |
| **F** | **Grafik:** Stil-Leitfaden (fertig), zentrale Stilwerte, Stil-Musterseite, erster Durchgang (fugenloses Gelände, Bodendetails, Umriss, Schatten nach Sonnenstand, wippende Figuren, Baumvarianten im Wind, glitzerndes Wasser, Rauch im Dorf). Zweiter Durchgang: kleine Arten deutlicher, Jäger je Epoche, Fahrzeuge (Jäger auf dem Quad, im Geländewagen, Pferd am Führstrick), Häuser mit Fenstern und Mauerwerk je Epoche, Hausgarten | Z7 | umgesetzt, wird getestet |
| **G** | **Abschluss:** Fehler beheben, Browser-Tests, Lizenzliste prüfen, Testmodus entfernen oder behalten, Version 1.0 | Z9, Z10 | offen |

Reihenfolge: A → B → C → D, E nach Bedarf; F läuft parallel, sobald der Grafikstil entschieden ist.

## Regeln für Fremdelemente

Alles, was nicht von uns selbst stammt (Grafiken, Sounds, Schriften, Code-Bibliotheken, KI-generierte Inhalte), muss eine spätere Veröffentlichung erlauben – auch eine kommerzielle.

- **Erlaubt:** CC0 / Public Domain, CC BY (mit Namensnennung), MIT, Apache-2.0, BSD, SIL Open Font License; selbst Erstelltes; Auftragsarbeiten mit schriftlicher Nutzungsübertragung.
- **Nicht erlaubt:** CC BY-NC (nicht kommerziell), CC BY-ND (keine Bearbeitung), „nur für private/redaktionelle Nutzung“, Material ohne klare Lizenz, Grafiken oder Sounds aus anderen Spielen (auch nicht „nachgebaut“).
- **KI-generierte Inhalte:** nur aus Werkzeugen, deren Nutzungsbedingungen kommerzielle Nutzung erlauben; Werkzeug und Datum werden notiert.
- **Keine Abrufe von fremden Servern** im fertigen Spiel (z. B. Schriften von Google), damit keine Daten der Spieler weitergegeben werden.
- **Jedes Fremdelement** wird in [lizenzen.md](lizenzen.md) mit Quelle, Urheber, Lizenz und Datum eingetragen, bevor es ins Repository kommt.

## Testen

Der frühere Prototyp ist entfernt (22.12.2026), es gibt nur noch `spiel/`. Der Testmodus (direkt in einer späteren Epoche starten) bleibt, bis alle Epochen durchgetestet sind; vor Version 1.0 wird entschieden, ob er drin bleibt.

Beim Spielen notieren, am besten als GitHub-Issue (ein Punkt pro Issue):

- Was ist zu leicht oder zu schwer (Witterung, Trefferchance, Fluchtverhalten, Gefahren)?
- Passen Preise, Forschungskosten und das Tempo bis zum Epochensprung?
- Wie viele Spieltage hat eine Epoche gedauert?
- Was macht Spaß, was ist langweilig, was ist unklar?

## Technischer Aufbau

```
spiel/
  src/data/      tiere, waren, epochen, technologien, transport, lockrufe, meilensteine (JSON)
  src/core/      Spiellogik ohne Browser: Karte, Regeln, Tiere, Jäger, Hund, Revier, Wirtschaft, Tage, Spielstand
  src/render/    Darstellung (Canvas 2D, flache Vektorgrafik; Stilwerte in stil.ts)
  muster.html    Stil-Musterseite (alle Grafiken nebeneinander)
  src/ui/        Kopfzeile, Seitenleiste, Dialoge, Eingabe, Ton (Web Audio)
  tests/         Vitest-Tests der Spiellogik
```

## Offene Fragen

Siehe Abschnitt „Offene Fragen“ in [konzept.md](konzept.md).
