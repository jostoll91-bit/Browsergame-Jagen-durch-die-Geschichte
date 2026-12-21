# Jagdspiel – Konzept (Entwurf v0.3)

Stand: 21.12.2026 · Diese Datei im Repository ist die gültige Fassung.

> Arbeitstitel offen. Dieser Entwurf ist die Diskussionsgrundlage – offene Entscheidungen stehen am Ende.

## 1. Vision in einem Satz

Ein isometrisches Jagd- und Wirtschaftsspiel im Look von Anno 1602 für den Browser. Du jagst, stellst Fallen, verarbeitest deine Beute und forschst dich vom Steinzeit-Speer bis zur modernen Büchse durch fünf Epochen – auf einer festen Heimatkarte, die sich mit dir verändert. Das Spiel ist offen; wer will, jagt Bestzeiten für Meilensteine und das Erreichen der letzten Epoche.

## 2. Stil & Perspektive

- Isometrische 2D-Ansicht (2:1-Kacheln, z. B. 64×32 px), feste Kamera, scrollbare Karte – wie Anno 1602.
- Eigener, einheitlicher Look als Ziel, keine zusammengewürfelten Asset-Packs. Bis der Stil steht, laufen Prototypen mit Platzhaltern.
- Tiere und Jäger als Sprites mit 4 bzw. 8 Blickrichtungen.
- UI im „Holz-und-Pergament“-Stil, je Epoche leicht angepasst (Fell/Knochen → Holz/Eisen → Messing → modern).
- Die Heimatkarte altert sichtbar mit: Wälder werden gerodet, Pfade werden zu Wegen und Straßen, das Lager wächst zum Hof.

## 3. Core Loop (ein Spieltag)

1. **Morgen – Planung:** Wetter und Wind ansehen, Ausrüstung wählen, Fallen kontrollieren, Ziel-Revier wählen.
2. **Tag – Jagen & Sammeln:** Echtzeit auf der Karte mit begrenztem Zeitbudget (Tageslicht). Pirsch, Ansitz, Fallen stellen, Beeren/Pilze/Kräuter sammeln.
3. **Abend – Heimkehr:** Beute tragen (Traglast begrenzt!) oder mit Hilfsmitteln transportieren.
4. **Verarbeitung:** Aufträge in Warteschlangen der Stationen – dauert Stunden bis Tage (Spielzeit). Frisches Fleisch verdirbt, wenn es zu lange liegt.
5. **Handel:** Fleisch, Felle, Federn, Geweihe beim Händler verkaufen; Preise schwanken.
6. **Forschung:** Geld + Wissen in Technologien investieren → schneller, effektiver, nächste Epoche.

Spielzeit läuft während der Verarbeitung weiter – der Spieler entscheidet: weiter jagen oder auf die Fertigstellung warten (Zeitraffer).

## 4. Ressourcen & Wirtschaft

| Ressource | Quelle | Verwendung |
| --- | --- | --- |
| Wildbret (frisch) | alle Schalenwild-Arten, Wildschwein, Gänse, Tauben | Verkauf, verdirbt schnell |
| Räucher-/Pökelfleisch | verarbeitetes Wildbret | haltbar, höherer Preis |
| Rohfell / Leder | Fuchs, Marder, Biber, Hirsch, Wildschwein | Gerben → Leder/Pelz, hoher Wert |
| Federn | Gänse, Tauben | Verkauf, Pfeilbau |
| Geweih / Trophäen | Hirschartige, Keiler | Trophäenwert, Werkzeuge |
| Fett / Bibergeil | Wildschwein, Biber | Verkauf, Spezialprodukte |
| Sammelgut | Beeren, Pilze, Kräuter | Nebenerwerb, Köder |
| Geld | Handel | Forschung, Ausrüstung, Gebäude |
| Wissen (Forschungspunkte) | Jagderfolge, Beobachtung, Fährtenlesen | Forschung |

## 5. Jagd-Mechaniken

- **Grundton arcadig:** einfache Steuerung, klare Trefferanzeige, keine Ballistik- oder Trefferzonen-Simulation.
- **Wind (Kernmechanik):** Windpfeil im UI; Tiere wittern den Jäger, wenn er mit dem Wind kommt.
- **Geräusche & Sicht:** Laufen erzeugt Lärm, Deckung (Büsche, Wald) senkt Sichtbarkeit.
- **Fährten & Spuren:** Spuren, Losung, Suhlen und Wechsel zeigen, wo Tiere sind.
- **Tageszeiten:** Dämmerungsaktive Tiere (Rehwild, Wildschwein) vs. tagaktive (Gänse, Tauben).
- **Ansitz vs. Pirsch:** Ansitz = warten, sicherer; Pirsch = aktiv, riskanter.
- **Nachsuche (Kernmechanik):** Angeschossenes Wild flüchtet und hinterlässt eine Spur, der man folgt. Kostet Zeit; später macht ein Hund sie schneller.
- **Fallen:** Schlingen, Kastenfallen, Fallgruben, später Fangeisen u. Ä.; müssen täglich kontrolliert werden, sonst Verderb/Verlust.
- **Kein Populationssystem:** Wild wächst je Gebiet nach. Starker Jagddruck macht es höchstens für ein paar Tage scheu.

## 6. Zeitalter & Fauna

| Epoche | Waffen & Fallen | Transport | Typische Tierwelt | Besonderheit |
| --- | --- | --- | --- | --- |
| 1. Steinzeit (Start) | Speer, Speerschleuder, Fallgrube, Schlinge | Tragen, von Menschen gezogener Schlitten | Auerochse, Wisent, Elch, Wildpferd, Rothirsch, Wildschwein, Biber, Gänse, Wolf, Bär | Lager mit Feuer, Tauschplatz statt Markt |
| 2. Pfeil & Bogen (Mittelalter) | Bogen, Langbogen, Armbrust, Schlinge, Kastenfalle, Jagdhund | Schlitten, Handkarren, Packpferd | Rotwild, Rehwild, Wildschwein, Biber, Fuchs, Marder, Gänse, Tauben; Wolf und Bär als Gefahr | Hof, Weg, Brücke, Felder, Dorfmarkt, Gerberei |
| 3. Frühes Schwarzpulver | Lunten-/Radschloss, Steinschloss-Vorderlader | Reitpferd, Pferdekarren | + Damwild, Fasan, Hase | Laut! Schuss vertreibt Wild im Umkreis |
| 4. Moderne Schwarzpulverwaffen (19. Jh.) | Perkussion, Hinterlader, Drilling | Pferdewagen | Wolf und Biber werden selten | Handelsstadt, Konservierung, Jagdhunde-Zucht |
| 5. Heute | Repetierer mit Optik, Wildkamera, Kühlzelle | Quad/ATV, Geländewagen mit Anhänger | + Mufflon, Waschbär, Marderhund, Nilgans; Biber und Wolf kehren zurück | Wildbretvermarktung, moderne Verarbeitung |

Alle Epochen spielen auf derselben Heimatkarte. Beim Epochensprung verwandelt sie sich: Landschaft, Gebäude und Tierwelt ändern sich, das Gelände bleibt vertraut. Die Fauna orientiert sich lose an der mitteleuropäischen Geschichte (z. B. Aussterben des Auerochsen, Rückkehr von Biber und Wolf).

### Reichweiten (Spielwerte in Feldern)

Nach dem ersten Test wurde die Steinzeit-Reichweite gesenkt, damit spätere Epochen spürbar besser werden. Die Trefferchance sinkt zur maximalen Reichweite hin.

| Epoche | Waffe | Reichweite | Besonderheit |
| --- | --- | --- | --- |
| 1 | Speer → Speerschleuder | 3,5 → 4,5 | langsames Nachladen |
| 2 | Bogen → Langbogen → Armbrust | 5 → 6 → 6,5 | Pfeile als Verbrauchsgut; Armbrust sehr tödlich, lädt langsam |
| 3 | Vorderlader | ca. 7 | laut: Schuss vertreibt Wild im Umkreis |
| 4 | Hinterlader, Drilling | ca. 9 | schneller zweiter Schuss |
| 5 | Repetierer mit Zielfernrohr | ca. 12 | Optik erhöht Reichweite und Treffer |

### Mittelalter im Detail (im Prototyp umgesetzt)

- **Heimatkarte verwandelt:** Lager → Hof mit Fachwerkhaus und Räucherkammer; Felder um den Hof; Weg ins Dorf (Süden) und Weg mit Brücke über den Fluss (Osten). In beiden Epochen gibt es zwei Furten.
- **Bogen und Pfeile:** Jeder Schuss kostet einen Pfeil. Verfehlte Pfeile findet man zu 50 % wieder, Pfeile im Wild zu 70 % beim Zerlegen. Pfeile schnitzen (2 Federn → 5 Pfeile, mit Pfeilmacherei 10) oder im Dorf kaufen. Gänse und Tauben liefern Federn.
- **Jagdhund:** warnt vor Wölfen und Bären, wirft sich bei einem Angriff dazwischen (danach für den Tag verletzt), sucht auf Befehl (H) verletztes Wild. Mit Schweißhund-Ausbildung stellt er das Stück, bis der Jäger da ist. Im Suchmodus scheucht er anderes Wild auf.
- **Gefahr Wölfe:** Rudel aus 3 Wölfen. Tagsüber scheu; ab vier Stunden vor Einbruch der Dunkelheit und im Winter schleichen sie sich an und greifen an. Am Hof ist man sicher. Liegengelassene Beute lockt sie an und wird gefressen. Treffer vertreiben das Rudel; Schussgeld 10 Pfennige pro Wolf.
- **Gefahr Bär:** einzeln, an Wasser und im Wald, im Winter in Winterruhe. Kommt man ihm näher als 3 Felder, richtet er sich auf; wer nicht zurückweicht, wird angegriffen. Verletzte Bären greifen an. Braucht mehrere Treffer, Bärenfell ist sehr wertvoll.
- **Angriff:** Ohne Hund endet der Tag sofort, die Last ist verloren und der Bader kostet Geld (Wolf 6, Bär 12 Pfennige).
- **Neue Tiere:** Reh (Bock mit Gehörn), Fuchs, Baummarder (meist über Kastenfallen), Ringeltaube (Schwärme auf Feldern).
- **Gerberei:** Gerbgrube am Hof, bis zu 3 Felle → Leder in 2 Tagen (6 → 16 Pfennige).
- **Transport:** Schlitten bleibt Grundausstattung (10). Handkarren 14 (schnell auf Wegen, langsam im Wald), Packpferd 20 (überall schneller, 3 Pfennige Futter pro Tag, Wild bemerkt dich leichter).
- **Schlüsseltechnologien:** Langbogen, Jagdhund, Gerberei + 400 Pfennige → Schwarzpulverzeit (im Prototyp das Ende).
- **Testmodus:** Neues Spiel direkt im Mittelalter (ohne Bestzeiten), damit man die Epoche ohne Steinzeit testen kann.

### Geplante Erweiterungen fürs Mittelalter

Beschlossen, werden im neuen Projekt (`spiel/`) umgesetzt:

- **Aufträge vom Grundherrn:** z. B. „6 Wildbret bis Tag 12 für das Erntefest“ oder „2 Fuchsbälge bis Ende der Woche“. Wer pünktlich liefert, bekommt einen Geldbonus über dem Marktpreis (und etwas Wissen); wer zu spät kommt, nur den normalen Preis. Ein bis zwei Aufträge gleichzeitig, neue am Morgen.
- **Ansitzleiter:** am Waldrand aufstellen (wie eine Falle). Sitzt der Jäger darauf, sehen ihn Tiere deutlich schlechter und die Reichweite steigt leicht – dafür kann er sich nicht bewegen. Vorstufe des Hochsitzes in späteren Epochen.
- **Lockrufe:** z. B. Fiepen (lockt Rehböcke im Sommer), Röhren (lockt Hirsche in der Brunft), Mauspfeifen (lockt Füchse). Ein Ruf zieht passendes Wild aus der Umgebung langsam zum Jäger, falsch eingesetzt verscheucht er es.
- **Idee, noch offen:** Jagdrecht und Wilderei – bestimmte Arten (Rotwild) dürfen nur mit Erlaubnis des Grundherrn gejagt werden.

### Transportmittel

Das Transportmittel bestimmt, wie viel Beute pro Tag heimkommt und wie weit man vom Lager weg jagen kann. Werte sind erste Richtwerte.

| Transportmittel | Epoche | Traglast | Tempo & Gelände | Nachteil |
| --- | --- | --- | --- | --- |
| Tragen (zu Fuß) | ab 1 | 1 Stück Niederwild oder ein Reh | langsam, überall | – |
| Schlitten, vom Jäger gezogen | 1 | ein Hirsch | sehr langsam, schwer im Dickicht | ermüdet den Jäger |
| Handkarren | 2 | 14 (4 Rehe) | flott auf Wegen, mühsam im Wald | Wald bremst stark |
| Packpferd / Reitpferd | 2–3 | 20 | schnell, geländegängig | Futterkosten, Wild bemerkt dich leichter |
| Pferdewagen | 3–4 | sehr hoch | mittel, nur auf Wegen | Futterkosten, Wege nötig |
| Quad/ATV mit Wildwanne | 5 | hoch | sehr schnell, geländegängig | laut, Treibstoff |
| Geländewagen mit Anhänger | 5 | sehr hoch | schnell, nur Wege und Feldwege | laut, Treibstoff |

Lärm ist eine Spielmechanik: Pferde und Motoren verscheuchen Wild in der Nähe. Man stellt das Gefährt am Revierrand ab und pirscht zu Fuß weiter. Transportmittel liegen im Forschungszweig Handel/Transport.

## 7. Verarbeitung & Zeit

| Station | Eingang → Ausgang | Basisdauer (Spielzeit) | Upgrades |
| --- | --- | --- | --- |
| Aufbrechen/Zerwirken | Stück Wild → Wildbret, Fell, Geweih | 1–3 h | Werkzeuge, Helfer |
| Räucherei | Wildbret → Räucherfleisch | 1–2 Tage | größere Kammer, besseres Holz |
| Gerberei | Rohfell → Leder/Pelz | 3–7 Tage | Gerbmittel, Fässer, chem. Gerbung (modern) |
| Federn & Trophäen | Rohware → Handelsware | 2–6 h | – |
| Kühlung (ab Epoche 3/4) | verlangsamt Verderb | passiv | Eiskeller → Kühlzelle |

Forschung reduziert Dauern, erhöht Kapazität (parallele Slots) und Ausbeute.

## 8. Forschung & Technologiebaum

- **Zwei Währungen:** Geld (aus Handel) + Wissen (aus Jagderfahrung). Verhindert reines „Grinden“ über Handel.
- **Zweige:** Waffen · Fallen · Verarbeitung · Handel/Transport · Wissen (Fährtenlesen, Wildbiologie).
- **Schlüsseltechnologien:** Pro Epoche 2–3 Pflicht-Techs (z. B. „Schwarzpulver“, „Metallurgie“), dann Epochensprung für einen großen Geldbetrag.
- **Epochensprung:** Die Heimatkarte verwandelt sich, neue Tiere und Gebäude kommen dazu; manche Techs bleiben (Fallenbau), andere werden ersetzt.
- **Meilensteine & Bestzeiten:** Erreichte Meilensteine (z. B. erste Epoche geschafft, erster Hirsch, erstes Pferd) und die Zeit bis zur letzten Epoche werden als persönliche Bestzeiten gespeichert.

## 9. Erster Spielumfang (Vertical Slice / MVP)

Ziel: in wenigen Sessions etwas Spielbares im Browser.

- 1 Epoche (Steinzeit), 1 kleine Heimatkarte (ca. 40×40 Kacheln).
- 4 Tierarten: Rothirsch, Wildschwein, Biber, Gänse.
- Jäger steuern (Klick-to-Move), Speerwurf mit Reichweite + Trefferchance, Windpfeil im UI.
- Einfache Nachsuche: angeschossenes Wild flüchtet und hinterlässt eine Spur.
- 1 Fallentyp (Schlinge); Tragen und Schlitten als Transport.
- 2 Stationen: Zerlegen, Räuchern am Feuer. Tauschplatz mit festen Preisen.
- 6–8 Technologien, kein Epochensprung.
- Tagesablauf mit Zeitraffer, Speichern im Browser.

Danach: Gerberei, Bestzeit-Wertung, zweite Epoche (Pfeil & Bogen) mit Verwandlung der Heimatkarte, eigener Grafikstil.

## 10. Technische Umsetzung

- **Plattform:** Browser; keine Desktop- oder Steam-Version geplant.
- **Aufbau (umgesetzt in `spiel/`):** Vite + TypeScript, ohne Spiele-Engine. Spiellogik (`src/core`) ist strikt von Darstellung (`src/render`) und Oberfläche (`src/ui`) getrennt und kommt ohne Browser aus; sie ist mit Vitest getestet.
- **Engine später:** Sobald echte Grafiken (Sprites, Animationen) kommen, wird die Darstellung gegen Phaser (oder PixiJS) getauscht. Die Spiellogik bleibt dabei unverändert.
- **Veröffentlichung:** GitHub Actions baut und testet bei jedem Push und veröffentlicht auf GitHub Pages.
- **Karte:** Eine feste Heimatkarte, je Epoche verwandelt (derzeit im Code erzeugt; später ggf. Tiled-Editor mit Ebenen pro Epoche).
- **Spieldaten datengetrieben:** Tiere, Waffen, Transportmittel, Techs, Rezepte in JSON-Dateien → Balancing ohne Code-Änderungen.
- **Eigener Look:** Erst Platzhalter. Parallel einen kurzen Stil-Leitfaden festlegen (Farbpalette, Kachelgröße, Lichtrichtung, Detailgrad). Sprites dann selbst zeichnen (z. B. in Aseprite), mit Bildgeneratoren außerhalb von Claude vorentwerfen und nachbearbeiten oder in Auftrag geben. Claude hilft beim Leitfaden und beim Einbauen, zeichnet aber keine fertigen Sprites in Anno-Qualität.

## 11. Getroffene Entscheidungen

| Thema | Entscheidung |
| --- | --- |
| Spielziel | Offenes Spiel ohne klassische Kampagne; Bestzeiten für Meilensteine und das Erreichen der letzten Epoche |
| Bestzeit-Messung | In Spieltagen (Zeitraffer bleibt fair) |
| Realismus | Arcadig, keine Ballistik; Wind und Nachsuche als Kernmechaniken |
| Reichweite | Steigt mit Waffen und Optiken je Epoche (Speer → Bogen → Vorderlader → Büchse mit Zielfernrohr) |
| Jahreszeiten | Ja: Frühling, Sommer, Herbst, Winter mit Auswirkung auf Tiere, Spuren, Verderb und Transport |
| Startepoche | Steinzeit |
| Karte | Eine feste Heimatkarte, die sich pro Epoche verändert |
| Grafik | Eigener, einheitlicher Look |
| Plattform | Browser |
| Populationssystem | Nein, zu komplex |
| Transport | Eigene Progression vom gezogenen Schlitten über Pferde bis zu Quad/ATV |
| Gefahren | Ab dem Mittelalter Wölfe und Bären, denen man ausweicht oder sich stellt |
| Laufende Kosten | Pferde brauchen Futter (umgesetzt); Treibstoff für Fahrzeuge folgt |
| Jahreszeit-Länge | 7 Spieltage (vorerst) |
| Technik | Vite + TypeScript ohne Engine; Logik getrennt von der Darstellung; Phaser erst, wenn echte Grafiken kommen |
| Mittelalter-Ausbau | Aufträge vom Grundherrn mit Geldbonus, Ansitzleiter, Lockrufe |

## 12. Offene Fragen

1. Welche Meilensteine zählen für die Bestzeiten?
2. Grafikstil: eher Pixel-Art wie das Original oder ein gemalter Look?
3. Jagdrecht und Wilderei: ja oder nein?
4. Sollen Wölfe und Bären auch schon in der Steinzeit vorkommen?
