# Balancing

Stand: 21.12.2026 · Grundlage: Simulation mit dem Bot-Jäger (`spiel/sim/`).

## Ziel (aus dem Projektplan)

- **Z2:** Ein ganzes Spiel dauert für einen durchschnittlichen Spieler 60–90 Spieltage, jede Epoche 10–20.
- **Z3:** Keine Forschung ist nutzlos.

## Methode

Ein Bot spielt das Spiel mit der echten Spiellogik, ohne Oberfläche und im Schnelldurchlauf. Ein ganzes Spiel dauert so wenige Sekunden. Er spielt wie ein aufmerksamer Spieler, aber nicht perfekt:

- **Sicht:** Er sieht nur Wild in Bildschirmweite (13 Felder).
- **Reaktion:** Er entscheidet einmal pro Spielsekunde.
- **Jagd:** Er pirscht sich an und meidet Wild, das ihn wittern würde. Fehlschüsse sucht er mit dem Hund nach. Beute bringt er heim, sobald die Last voll ist.
- **Fallen:** Er stellt sie am Wasser auf, ab den Kastenfallen auch im Wald, und leert sie jeden Morgen.
- **Wirtschaft:** Er räuchert, sobald das mehr bringt, gerbt und liefert Aufträge. Er kauft Munition und schnitzt Pfeile.
- **Forschung:** Schlüsseltechniken haben Vorrang. Nebenforschung kauft er nur mit Geldpolster. Ansitz und Kirrung nutzt er nicht.

Gemessen werden drei Spielertypen:

| Spielertyp | Einstellung | Bedeutung |
| --- | --- | --- |
| Schnell | `npm run sim -- 8 schnell` | Bestzeit-Jäger: nur Schlüsseltechniken, dann sofort weiter |
| Gut | `npm run sim -- 10 normal` | Standard-Bot |
| Schwächer | `MENSCH=8,2.5 npm run sim -- 8 normal` | sieht weniger weit, reagiert langsamer |

**Annahme:** Ein durchschnittlicher Mensch liegt zwischen „gut“ und „schwächer“. Er braucht vermutlich eher länger, weil er Zeit mit Ausprobieren, Umwegen und Fehlern verbringt. Sobald echte Spieltage von Testern vorliegen, wird diese Annahme überprüft.

## Ausgangslage (vor dem Balancing)

Der gute Bot erreichte „Heute“ nach etwa **26 Spieltagen**, je Epoche nach 4–10 Tagen. Den Meisterjäger schaffte er 1–3 Tage später. Das Spiel war damit etwa doppelt so schnell wie geplant, und die letzte Epoche war praktisch sofort vorbei.

## Änderungen

| Was | Vorher | Nachher | Datei |
| --- | --- | --- | --- |
| Epochensprung | 150 / 400 / 700 / 1400 | 300 / 800 / 1400 / 2100 | `epochen.json` |
| Forschungskosten (Geld) | – | Epoche 1–3 × 2, Epoche 4 × 1,5, Epoche 5 unverändert | `technologien.json` |
| Federn | 1 in allen Epochen | 2 in Früher Neuzeit und 19. Jh. (macht Federwild und Vogelflinte lohnender) | `waren.json` |
| Meisterjäger | 4 Trophäen | 4 Trophäen + Abschussplan (10 Wildschweine, 6 Raubwild/Neozoen) + Revierpacht 2000 € | `epochen.json` (`meister`) |
| Startkapital Testmodus | im Code | in den Daten (`testStart`), an die neuen Kosten angepasst | `epochen.json` |

Wissenskosten, Preise, Tierbestände und Waffenwerte bleiben unverändert. Die Einnahmen pro Tag wirken stimmig, verschoben hat sich nur das Verhältnis zu den Kosten.

## Ergebnis (nachher)

Spieltage bis zum Ende jeder Epoche (Median). Bei „Heute“ zählen die Tage bis zum Meisterjäger.

| Spielertyp | Steinzeit | Mittelalter | Frühe Neuzeit | 19. Jh. | Heute | „Heute“ erreicht | Meisterjäger |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Schnell | 9 | 9 | 10 | 9 | – | Tag 38 | – |
| Gut | 10 | 13 | 12 | 13 | ≈ 9 | Tag 49 | Tag 58 |
| Schwächer | 12 | 16 | 15 | 17 | ≈ 11 | Tag 60 | Tag 72 |

Die Zeile „Schnell“ wurde vor Einführung des neuen Meisterziels gemessen, deshalb fehlen dort „Heute“ und der Meisterjäger.

**Bewertung:**
- Ein durchschnittlicher Spieler landet voraussichtlich bei 60–75 Tagen, Z2 ist damit erfüllt.
- Für Bestzeit-Jäger bleibt Luft, sie kommen etwa ab Tag 45 ans Ziel.
- Jede Epoche dauert 9–17 Tage.

## Spielarten

Beim Start wählt man zwischen **Schnellem Spiel** und **Langem Spiel** (`spiel/src/data/modi.json`). Das schnelle Spiel halbiert Epochensprung, Forschungskosten (Geld und Wissen), Abschussplan und Revierpacht. Bestzeiten und Bestenliste werden getrennt geführt. Ältere Spielstände gelten als lange Spiele.

| Spielart | Spielertyp | Steinzeit | Mittelalter | Frühe Neuzeit | 19. Jh. | Meisterjäger | Spielzeit bei 1× |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Schnell | gut | 6 | 7 | 6 | 6 | Tag 30 | ca. 1,2 h |
| Schnell | schwächer | 6 | 8 | 7 | 9 | Tag 36 | ca. 1,5 h |
| Lang | gut | 10 | 13 | 12 | 13 | Tag 58 | ca. 2,3 h |
| Lang | schwächer | 12 | 16 | 15 | 17 | Tag 72 | ca. 3,0 h |

Nachmessen: `MODUS=kurz npm run sim -- 8 normal`.

## Wolf und Bär in der Steinzeit (21.12.2026)

Seit Wolf (Rudel aus 3) und Bär (einer) schon in der Steinzeit vorkommen, dauert die Steinzeit etwas länger: Die Wölfe fressen liegengelassene Beute, an Winterabenden greifen sie an, und um den Bären macht der Jäger einen Bogen. Nachgemessen mit je 10 Durchläufen:

| Spielart | Spielertyp | Steinzeit vorher | Steinzeit nachher | Angriffe Steinzeit (10 Läufe) | Meisterjäger vorher | Meisterjäger nachher |
| --- | --- | --- | --- | --- | --- | --- |
| Lang | gut | 10 | 12 (10–16) | 11 | Tag 58 | Tag 60 |
| Lang | schwächer | 12 | 13 (13–16) | 4 | Tag 72 | Tag 70 |
| Schnell | gut | 6 | 6 (5–7) | 4 | Tag 30 | Tag 31 |

Alle Werte bleiben im Ziel (Epoche 10–20, Meisterjäger 60–90 Spieltage). Die Tabelle unter „Spielarten“ ist der Stand davor.

## Kürzere Jahreszeiten (22.12.2026)

Eine Jahreszeit dauert jetzt 2 Tage im schnellen und 3 Tage im langen Spiel (vorher 7). Damit erlebt jede Epoche Brunft, Blattzeit, Gänsezug und Winter. Gleichzeitig wurden Lockrufe stärker (Reichweite 20 statt 14 Felder, außerhalb der Jahreszeit 40 statt 20 %) und Gerben dauert 8 statt 48 Stunden. Je 10 Durchläufe:

| Spielart | Spielertyp | Steinzeit | Mittelalter | Frühe Neuzeit | 19. Jh. | Meisterjäger (vorher) |
| --- | --- | --- | --- | --- | --- | --- |
| Lang | gut | 11 | 12 | 11 | 12 | Tag 54 (60) |
| Lang | schwächer | – | – | – | – | Tag 67 (70) |
| Schnell | gut | 6 | 7 | 6 | 6 | Tag 29 (31) |
| Schnell | schwächer | – | – | – | – | Tag 34 (36) |

Die Spiele werden etwas kürzer. Der Grund: Vorher fiel die letzte Epoche beim guten Bot zufällig fast ganz in den Winter (kurze Tage, keine Gänse); jetzt verteilt sie sich auf alle Jahreszeiten, die Einnahmen in „Heute“ sind etwa doppelt so hoch. Der schwächere Spieler liegt mit 67 Tagen weiter im Ziel (60–90), der gute Bot entspricht eher einem Bestzeit-Jäger. Falls echte Durchläufe deutlich unter 60 Tagen bleiben, die Meisterjäger-Anforderungen in „Heute“ leicht anheben.

## Spielzeit

Ein Spieltag dauert bei Tempo 1× etwa **2,5 Minuten** echte Zeit (Sommer 14, Winter 11 Spielstunden). Bis zum Meisterjäger sind das reine Spielzeit:

| Spielertyp | Spieltage | Spielzeit bei 1× |
| --- | --- | --- |
| Gut | 58 | ca. 2,3 Stunden |
| Schwächer | 72 | ca. 3,0 Stunden |

Hinzu kommt die Zeit in Menüs (Verkaufen, Forschen, Aufträge). Wer Tempo 3× nutzt, braucht entsprechend weniger.

## Einnahmequellen

- Hauptquelle in allen Epochen ist **Räucherfleisch** (30–35 %).
- Danach folgen **Aufträge** (13–16 %), frisches Fleisch, Geweihe und Pelze.
- **Steinzeit:** Biber aus den Schlingen sind sehr einträglich (Pelz 24 %). Das passt zur Idee, Fallen am Wasser zu stellen.
- **Ab dem Mittelalter:** Schussgeld und Wolfsfell spielen eine kleine Rolle (je etwa 2 %).
- **Nahezu wertlos:** Hasenbalg und Federn. Federn dienen vor allem zum Pfeilschnitzen.

## Forschung (Z3)

Der Bot kauft alle Forschungen außer Ansitzleiter und Kirrung, die er nicht bedienen kann. Für Menschen sind beide nützlich: Ansitz für Sicht und Reichweite, Kirrung für Sauen beim Abschussplan.

Zwei Forschungen wirken nur über die Oberfläche:
- **Fernglas** zeigt an, ob ein Tier dich wittert.
- **Schweißhund in der Frühen Neuzeit** ist nur für Spieler gedacht, die ihn im Mittelalter ausgelassen haben.

In der letzten Epoche kauft der Bot Zielfernrohr, Schalldämpfer, Kühlzelle und Direktvermarktung fast immer, Wärmebild meist, den Quad in der Hälfte der Durchläufe. Eine nutzlose Forschung ist nicht aufgefallen.

## Beobachtungen für später

- **Mittelalter:** Wölfe greifen den schwächeren Bot hin und wieder an, etwa einmal in 1–2 Spielen. Das ist gewollt, aber im Blick zu behalten.
- **Verderb:** Fleisch verdirbt kaum, weil der Bot jeden Morgen verkauft oder räuchert. Menschen vergessen das eher.
- **Fehlende Daten:** Echte Spieldauern von Testern fehlen noch. Mit ihnen lässt sich die Spanne „gut“ bis „schwächer“ eichen.

## So wird nachgemessen

```bash
cd spiel
npm run sim -- 10 normal            # 10 Durchläufe, guter Spieler
MENSCH=8,2.5 npm run sim -- 8 normal  # schwächerer Spieler
npm run sim -- 8 schnell             # Bestzeit-Strategie
SKAL=1.2,1,1,1 npm run sim -- 8      # Kosten probeweise skalieren (Faktor je Epoche 1–4), ohne die JSON-Dateien zu ändern
```

Die Ausgabe zeigt je Epoche die Spieltage, die Einnahmen pro Tag, die Einnahmequellen, die Strecke und wann welche Forschung gekauft wurde.
