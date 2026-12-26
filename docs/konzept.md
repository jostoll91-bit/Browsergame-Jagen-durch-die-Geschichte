# Jagdspiel – Konzept (Entwurf v0.4)

Stand: 21.12.2026 · Diese Datei im Repository ist die gültige Fassung.

> Arbeitstitel offen. Dieser Entwurf ist die Diskussionsgrundlage – offene Entscheidungen stehen am Ende.

## 1. Vision in einem Satz

Ein isometrisches Jagd- und Wirtschaftsspiel im Look von Anno 1602 für den Browser. Du jagst, stellst Fallen, verarbeitest deine Beute und forschst dich vom Steinzeit-Speer bis zur modernen Büchse durch fünf Epochen – auf einer festen Heimatkarte, die sich mit dir verändert. Das Spiel ist offen; wer will, jagt Bestzeiten für Meilensteine und das Erreichen der letzten Epoche.

## 2. Stil & Perspektive

- Isometrische 2D-Ansicht (2:1-Kacheln, z. B. 64×32 px), feste Kamera, scrollbare Karte – wie Anno 1602.
- Eigener, einheitlicher Look: **flache, geometrische Vektorgrafik**, komplett im Code gezeichnet (keine Bilddateien, keine Asset-Packs). Regeln im [Stil-Leitfaden](stil.md), Vorschau auf der Stil-Musterseite (`spiel/muster.html`).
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
| 3. Frühe Neuzeit (Schwarzpulver) | Radschlossbüchse, Steinschloss, gezogener Lauf, Vogelflinte | Packpferd, Pferdekarren | Rotwild, Damwild, Reh, Wildschwein, Fuchs, Marder, Hase, Fasan, Gänse, Tauben, Wolf; Biber selten, Bär verschwunden | Forsthaus, Eiskeller, Weg nach Norden; Schuss vertreibt Wild |
| 4. 19. Jahrhundert | Perkussionsbüchse, Hinterlader, Drilling, Hochsitz | Pferdekarren, Pferdewagen | + Mufflon; Wolf und Biber ausgerottet | Eisenbahn, Fichtenforst, Ort statt Dorf |
| 5. Heute | Repetierbüchse, Zielfernrohr, Schalldämpfer, Wärmebild, Kirrung | zu Fuß, Geländewagen, Quad | + Waschbär, Marderhund, Nilgans; Wolf und Biber zurück und streng geschützt; viele Wildschweine | Asphalt, Maisfelder, Kühlzelle, Direktvermarktung |

Alle Epochen spielen auf derselben Heimatkarte. Beim Epochensprung verwandelt sie sich: Landschaft, Gebäude und Tierwelt ändern sich, das Gelände bleibt vertraut. Die Fauna orientiert sich lose an der mitteleuropäischen Geschichte (z. B. Aussterben des Auerochsen, Rückkehr von Biber und Wolf).

### Reichweiten (Spielwerte in Feldern)

Nach dem ersten Test wurde die Steinzeit-Reichweite gesenkt, damit spätere Epochen spürbar besser werden. Die Trefferchance sinkt zur maximalen Reichweite hin.

| Epoche | Waffe | Reichweite | Besonderheit |
| --- | --- | --- | --- |
| 1 | Speer → Speerschleuder | 3,5 → 4,5 | langsames Nachladen |
| 2 | Bogen → Langbogen → Armbrust | 5 → 6 → 6,5 | Pfeile als Verbrauchsgut; Armbrust sehr tödlich, lädt langsam |
| 3 | Radschlossbüchse → gezogener Lauf | 6,5 → 7,5 | Nachladen 4 s (Steinschloss 2,2 s); Knall vertreibt Wild in 10 Feldern |
| 4 | Perkussionsbüchse → Hinterlader | 8 → 9 | Nachladen 2 s → 1 s; Knall 8 Felder (rauchschwaches Pulver 5) |
| 5 | Repetierbüchse → Zielfernrohr | 9 → 12 | Nachladen 1,2 s; Knall 7 Felder (Schalldämpfer 2) |

Ansitze erhöhen die Reichweite zusätzlich (Leiter +0,5, Hochsitz +1,5).

### Mittelalter im Detail

- **Heimatkarte verwandelt:** Lager → Hof mit Fachwerkhaus und Räucherkammer; Felder um den Hof; Weg ins Dorf (Süden) und Weg mit Brücke über den Fluss (Osten). In beiden Epochen gibt es zwei Furten.
- **Bogen und Pfeile:** Jeder Schuss kostet einen Pfeil. Verfehlte Pfeile findet man zu 50 % wieder, Pfeile im Wild zu 70 % beim Zerlegen. Pfeile schnitzen (2 Federn → 5 Pfeile, mit Pfeilmacherei 10) oder im Dorf kaufen. Gänse und Tauben liefern Federn.
- **Jagdhund:** warnt vor Wölfen und Bären, wirft sich bei einem Angriff dazwischen (danach für den Tag verletzt), sucht auf Befehl (E) verletztes Wild. Mit Schweißhund-Ausbildung stellt er das Stück, bis der Jäger da ist. Im Suchmodus scheucht er anderes Wild auf.
- **Gefahr Wölfe:** Rudel aus 3 Wölfen, schon ab der Steinzeit. Tagsüber scheu; im Mittelalter und in der Frühen Neuzeit schleichen sie sich ab vier Stunden vor Einbruch der Dunkelheit und den ganzen Winter über an und greifen an. In der Steinzeit sind sie nur an Winterabenden mutig, weil es dort noch keinen Hund gibt. Am Lager bzw. Hof ist man sicher. Liegengelassene Beute lockt sie an und wird gefressen. Treffer vertreiben das Rudel; ab dem Mittelalter Schussgeld 10 Pfennige pro Wolf. Wolfsfell tauscht schon die Steinzeit (11 Muscheln).
- **Gefahr Bär:** einzeln, in Steinzeit und Mittelalter, an Wasser und im Wald, im Winter in Winterruhe. Kommt man ihm näher als 3 Felder, richtet er sich auf; wer nicht zurückweicht, wird angegriffen. Verletzte Bären greifen an. Braucht mehrere Treffer, Bärenfell ist sehr wertvoll (Steinzeit 28 Muscheln, Mittelalter 35 Pfennige). In der Steinzeit ist ein Bär mit dem Speer eine echte Mutprobe.
- **Angriff:** Ohne Hund endet der Tag sofort, die Last ist verloren und die Behandlung kostet Geld (Wolf 6, Bär 12): in der Steinzeit beim Schamanen, danach beim Bader. Am geführten ersten Tag gibt es noch keine Raubtiere.
- **Neue Tiere:** Reh (Bock mit Gehörn), Fuchs, Baummarder (meist über Kastenfallen), Ringeltaube (Schwärme auf Feldern).
- **Gerberei:** Gerbgrube am Hof, bis zu 3 Felle → Leder in 8 Stunden (abends eingelegt, morgens fertig) (6 → 16 Pfennige).
- **Transport:** Schlitten bleibt Grundausstattung (10). Handkarren 14 (schnell auf Wegen, langsam im Wald), Packpferd 20 (überall schneller, 3 Pfennige Futter pro Tag, Wild bemerkt dich leichter).
- **Schlüsseltechnologien:** Langbogen, Jagdhund, Gerberei + 800 Pfennige → Frühe Neuzeit.
- **Testmodus:** Neues Spiel direkt im Mittelalter (ohne Bestzeiten), damit man die Epoche ohne Steinzeit testen kann.

### Aufträge, Ansitz, Lockrufe, Kirrung (umgesetzt in `spiel/`)

- **Aufträge:** Jede Epoche hat einen Auftraggeber (Sippe, Grundherr, fürstlicher Hof, Gutsherr, Landgasthaus). Morgens kommt eventuell ein neuer Auftrag, z. B. „6 × Frisches Fleisch für das Erntefest – bis Tag 12“. Lieferung im Reiter „Revier“: Marktpreis + Bonus (60 % des Warenwerts + 4 je Epoche, mit Forstordnung/Jagdgenossenschaft mehr) + Wissen. Verpasste Aufträge verfallen. Höchstens 1–3 gleichzeitig.
- **Ansitz (Taste G):** ab Mittelalter mit Forschung „Ansitzleiter“, ab Frühe Neuzeit Grundausstattung, ab 19. Jh. als Hochsitz. Oben sieht dich Wild viel schlechter (Leiter 35 %, Hochsitz 20 % der Sichtweite), auf dem Hochsitz wittert es dich auch schlechter; Reichweite +0,5 bzw. +1,5. Man klickt auf den Ansitz zum Hinaufsteigen.
- **Lockrufe (Taste R):** Fiepen (Reh, Sommer), Röhren (Hirsch/Damwild, Herbst), Mauspfeife (Fuchs, Marderhund, Waschbär, ganzjährig), ab Frühe Neuzeit Gänselocker (Frühjahr/Herbst). In der richtigen Jahreszeit kommen 75 % des passenden Wilds im Umkreis von 20 Feldern heran, sonst 40 % (Werte in `lockrufe.json`). Die Meldung nennt Art und Richtung („Antwort aus Nordwesten – ein Fuchs kommt näher“), der Knopf zeigt den gewählten Ruf. Anderes Wild in der Nähe wird misstrauisch. Danach 30 Minuten Pause.
- **Kirrung (Heute):** bis zu 2 Futterstellen; Wildschweinrotten in der Umgebung ziehen stündlich mit etwas Glück dorthin.
- **Idee, zurückgestellt (nach 1.0):** Jagdrecht und Wilderei, Förster und Wilderer – siehe Offene Fragen.

### Frühe Neuzeit, 19. Jahrhundert und Heute (umgesetzt in `spiel/`)

- **Feuerwaffen sind laut:** Jeder Schuss lässt Wild im Umkreis fliehen – je später die Epoche, desto leiser (Forschung macht es noch leiser). Munition (Pulver, Patronen) wird gekauft.
- **Kühlung:** Eiskeller (Frühe Neuzeit), Wildkammer (19. Jh.), Kühlzelle (Heute) lassen Fleisch viel länger halten.
- **Transport wählbar:** Im Lager wählt man zwischen „zu Fuß“ und den freigeschalteten Fahrzeugen. Fahrzeuge tragen mehr, sind aber lauter und kosten Futter bzw. Treibstoff. Beim Pirschen bleibt das Fahrzeug zurück.
- **Geschützte Arten (Heute):** Wolf und Biber. Wer einen erlegt, zahlt 250 Euro Strafe, das Tier wird eingezogen. Wölfe sind heute scheu und greifen nicht an.
- **Neozoen (Heute):** Waschbär, Marderhund, Nilgans – Bejagung erwünscht, Waschbär und Marderhund gehen auch in Kastenfallen.
- **Nachtjagd (Heute):** Mit Wärmebildkamera 2 Stunden länger jagen, Tiere leuchten in der Dunkelheit.
- **Spielziel der letzten Epoche:** Meisterjäger – in der heutigen Zeit je einen Rothirsch, Damhirsch, Rehbock und Muffelwidder erlegen, den Abschussplan erfüllen (10 Wildschweine, 6 Raubwild/Neozoen: Fuchs, Waschbär, Marderhund, Nilgans) und ein eigenes Revier pachten (2000 Euro). Danach geht das Spiel offen weiter.
- **Testmodus:** Neues Spiel direkt in jeder Epoche ab Mittelalter.

### Transportmittel

Das Transportmittel bestimmt, wie viel Beute pro Tag heimkommt und wie weit man vom Lager weg jagen kann. Die Werte stehen in `spiel/src/data/transport.json`.

| Transportmittel | Epoche | Traglast | Tempo & Gelände | Nachteil |
| --- | --- | --- | --- | --- |
| Tragen (zu Fuß) | immer | 4 | Last bremst | – (am leisesten) |
| Schlitten | 1–2 | 10 | langsam, im Winter schnell | – |
| Handkarren | 2 | 14 | flott auf Wegen, mühsam im Wald | Wald bremst stark |
| Packpferd | 2–3 | 20 | überall schneller | 3 Futter/Tag, etwas lauter |
| Pferdekarren | 3–4 | 30 | schnell auf Wegen, schwerfällig im Wald | 4 Futter/Tag |
| Pferdewagen | 4 | 40 | sehr schnell auf Wegen, im Wald kaum brauchbar | 5 Futter/Tag |
| Geländewagen | 5 | 50 | am schnellsten auf Straßen | laut, 6 Treibstoff/Tag |
| Quad | 5 | 30 | auch im Wald flott | sehr laut, 4 Treibstoff/Tag |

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
- **Keine Engine:** Die Grafik wird im Code gezeichnet (Canvas 2D), ein Umstieg auf Phaser ist nicht mehr geplant. Spiellogik und Darstellung bleiben trotzdem getrennt.
- **Veröffentlichung:** GitHub Actions baut und testet bei jedem Push und veröffentlicht auf GitHub Pages.
- **Karte:** Eine feste Heimatkarte, je Epoche verwandelt (derzeit im Code erzeugt; später ggf. Tiled-Editor mit Ebenen pro Epoche).
- **Schriften und Medien liegen im Projekt** (keine Abrufe von Google oder anderen Servern).
- **Spieldaten datengetrieben:** Tiere, Waffen, Transportmittel, Techs, Rezepte in JSON-Dateien → Balancing ohne Code-Änderungen.
- **Eigener Look:** Flache Vektorgrafik nach dem [Stil-Leitfaden](stil.md): Palette und Stilwerte zentral in `spiel/src/render/stil.ts`, Licht von links oben, Umriss um Figuren, Schatten nach Sonnenstand, Bodendetails und Bewegung (Wind, Wasser, Rauch). Keine Sprites, keine Bilddateien.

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
| Grafik | Eigener, einheitlicher Look: flache Vektorgrafik, im Code gezeichnet (keine Pixelgrafik, keine Bilddateien); Regeln in stil.md |
| Plattform | Browser |
| Populationssystem | Nein, zu komplex |
| Transport | Eigene Progression vom gezogenen Schlitten über Pferde bis zu Quad/ATV |
| Gefahren | Ab der Steinzeit Wölfe und Bären, denen man ausweicht oder sich stellt; Steinzeit-Wölfe nur an Winterabenden gefährlich |
| Laufende Kosten | Pferde brauchen Futter (umgesetzt); Treibstoff für Fahrzeuge folgt |
| Jahreszeit-Länge | Je nach Spielart: 2 Spieltage im schnellen, 3 im langen Spiel – ein Jahr dauert etwa so lange wie eine Epoche, jede Epoche erlebt jede Jahreszeit (Wert `jahreszeit` in `modi.json`). Die Kopfzeile zeigt, wie viele Tage die Jahreszeit noch dauert. |
| Technik | Vite + TypeScript ohne Engine; Logik getrennt von der Darstellung; kein Umstieg auf Phaser geplant |
| Mittelalter-Ausbau | Aufträge mit Geldbonus (in allen Epochen), Ansitzleiter, Lockrufe – umgesetzt |
| Epochen 3–5 | Umgesetzt: laute Feuerwaffen, Kühlung, wählbarer Transport, geschützte Arten, Nachtjagd, Kirrung |
| Spielende | Letzte Epoche erreichen (Bestzeit) und Meisterjäger werden (Trophäen, Abschussplan, Revierpacht); danach offenes Weiterspielen |
| Spieldauer | Langes Spiel: 60–90 Spieltage bis zum Meisterjäger, jede Epoche 10–20 (ca. 2,5–3 h bei Tempo 1×); gemessen mit dem Bot-Jäger |
| Spielarten | Schnelles Spiel (halbe Anforderungen, ca. 30–36 Spieltage) und Langes Spiel; Wahl beim Start, Bestzeiten getrennt |
| Projektziel | Version 1.0 mit messbaren Kriterien Z1–Z10, siehe [projektplan.md](projektplan.md) |
| Bestenliste | Nur lokal im Browser, ohne Server; Name beim Spielstart, Ranglisten nach Spieltagen bis „Heute“ und bis Meisterjäger; Testmodus zählt nicht; als Datei exportier- und importierbar |
| Ton | Wird im Browser erzeugt (Web Audio), keine Audiodateien; abschaltbar, Lautstärke einstellbar |
| Bedienung | Nach fünf Regeln (übernommen aus „Hof & Halm“, 26.12.2026): nur zeigen, was gerade zählt; jeder Hinweis nennt das Ding beim Namen (was, warum, Preis, Nutzen); Preise stehen immer da, was fehlt kommt dazu; eine Meldung kommt einmal; Folgen sind vorher und nachher sichtbar |
| Rat und Zielkarte | Höchstens ein Rat auf dem Spielfeld (Räuchern, Liefern, Munition, Schlüssel-Forschung, Gerben), mit Knopf, der die Sache ausführt; „So lassen“ = zwei Spieltage Ruhe; kein Rat beim Pirschen und auf der Nachsuche. Die Zielkarte meldet sich nur zu Beginn jeder Epoche und wenn Epochensprung bzw. Revierpacht gerade möglich werden. Kein selbstlaufender Betrieb: Jagen bleibt Handarbeit |
| Handymenü | Unter 600 px Breite und bei Handys quer deckt das Menü die Karte ganz ab; **das Spiel ruht dann**, damit kein Wolf unbemerkt angreift. Zurück-Taste schließt nur das Menü |
| Neue Knöpfe | Hund, Ansitz und Locken werden beim ersten Erscheinen einmal in einem Satz erklärt. Reiter werden nicht versteckt (geführter erster Tag reicht) |
| Veröffentlichung | Kein Ziel – muss aber jederzeit möglich sein: nur Fremdelemente mit passender Lizenz, Liste in [lizenzen.md](lizenzen.md), keine Abrufe von fremden Servern |

## 12. Offene Fragen

1. Balancing: erste Runde per Simulation erledigt (Epochenkosten 300 / 800 / 1400 / 2100, Ziel 60–90 Spieltage bis zum Meisterjäger, siehe [balancing.md](balancing.md)). Offen: Abgleich mit echten Spieldauern von Testern.
2. ~~Grafikstil~~ – entschieden: flache Vektorgrafik (siehe stil.md).
3. Jagdrecht und Wilderei – zurückgestellt bis nach Version 1.0, die Idee bleibt. Möglicher Ansatz: ab dem Mittelalter darf Hochwild nur mit Jagdrecht (Kauf/Pacht) geschossen werden, sonst ist es Wilderei mit Risiko, erwischt zu werden (Strafe, Beute weg); laute Waffen erhöhen das Risiko. Förster als Figur und Wilderer als Ereignis ebenfalls später.
4. ~~Wölfe und Bären in der Steinzeit~~ – entschieden: ja; Wölfe nur an Winterabenden mutig, ein Bär, Behandlung beim Schamanen.
