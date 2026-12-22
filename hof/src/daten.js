// Alle Balancing-Werte des Hofspiels. Preise und Erträge sind Spielwerte, keine Betriebsdaten.
// Ein Jahr hat 360 Tage (12 Monate zu 30). Tag 0 = 1. Januar.

export const SPIEL = {
  start: { tag: 62, geld: 42000, kredit: 120000, leute: 2 },
  sekProTag: 1.2,          // echte Sekunden je Spieltag bei Tempo 1 (ein Jahr = 7,2 Minuten)
  zins: 0.035,
  haushalt: 1300,          // Privatentnahme je Monat
  lohn: 2300,              // je Angestelltem und Monat
  maxLeute: 8,
  praemie: 250,            // Flächenprämie je Hektar, einmal im Jahr
  diesel: 11,              // je Hektar und Arbeitsgang
  pachtHa: 320,            // je Hektar und Jahr
  abstandHa: 1000,         // einmaliger Abstand je Hektar bei neuer Pacht
  erholung: 0.14,          // Anteil, um den sich müder Boden (unter 60) je Winter erholt
  kaufHa: 8500,            // je Hektar
  fahrTempo: 7,            // Felder pro Tag auf dem Weg
  dispo: -20000,           // darunter stundet die Bank automatisch
  stundung: 30000,
  offlineTage: 360,        // höchstens so viel wird nach einer Pause nachgeholt
  kulanz: 14,              // Tage nach der Reife ohne Verlust
  verlustTag: 0.008,
  ohneDuenger: 0.82,       // Ertragsfaktor, wenn nicht gedüngt wurde
  ohnePflege: 0.93,
  leasing: 0.017,          // Rate je Monat vom Neupreis
};

/** a/b = Aussaat von/bis, reif = Tag der Reife, dw/pf = Fenster fürs Düngen und Pflegen, boden = Wirkung auf die Bodengüte. */
export const FRUECHTE = {
  weizen: { n: 'Winterweizen', kurz: 'Weizen', a: 265, b: 345, reif: 210, ertrag: 7.6, preis: 205, kosten: 250, duenger: 150, dw: [75, 117], pf: [118, 172], boden: -3, winter: true, farbe: '#e0b23f' },
  gerste: { n: 'Wintergerste', kurz: 'Gerste', a: 255, b: 310, reif: 185, ertrag: 7.2, preis: 185, kosten: 225, duenger: 130, dw: [70, 104], pf: [105, 155], boden: -2, winter: true, farbe: '#d9c069' },
  raps: { n: 'Winterraps', kurz: 'Raps', a: 230, b: 272, reif: 198, ertrag: 3.7, preis: 465, kosten: 295, duenger: 170, dw: [62, 100], pf: [101, 140], boden: 0, winter: true, farbe: '#f0d11f' },
  mais: { n: 'Körnermais', kurz: 'Mais', a: 105, b: 150, reif: 272, ertrag: 9.6, preis: 190, kosten: 330, duenger: 160, dw: [152, 185], pf: [186, 222], boden: -5, farbe: '#c98f2e' },
  bohne: { n: 'Ackerbohnen', kurz: 'Bohnen', a: 62, b: 112, reif: 226, ertrag: 4.3, preis: 250, kosten: 180, duenger: 0, pf: [130, 180], boden: 8, farbe: '#7d9a4e' },
  klee: { n: 'Kleegras', kurz: 'Klee', a: 75, b: 262, schnitte: [140, 195, 248], ertrag: 4.2, preis: 95, kosten: 120, duenger: 0, boden: 9, farbe: '#5fa04a' },
};
export const FOLGEN = [
  { n: 'Klassisch', d: 'Raps, Weizen, Gerste – solide Einnahmen', f: ['raps', 'weizen', 'gerste'] },
  { n: 'Boden schonen', d: 'Bohnen, Weizen, Kleegras – der Boden erholt sich', f: ['bohne', 'weizen', 'klee'] },
  { n: 'Mais und Weizen', d: 'viel Ertrag, zehrt am Boden', f: ['mais', 'weizen'] },
  { n: 'Dauergrünland', d: 'jedes Jahr drei Schnitte Futter für die Kühe', f: ['klee'] },
];

/** Arbeitsgänge. ger = nötige Geräteart, lohn = Preis des Lohnunternehmers je Hektar. */
export const ARBEIT = {
  boden: { n: 'Grubbern', ger: 'grubber', lohn: 62 },
  saat: { n: 'Säen', ger: 'saat', lohn: 74 },
  duengen: { n: 'Düngen', ger: 'streuer', lohn: 28 },
  pflege: { n: 'Pflegen', ger: 'streuer', lohn: 26 },
  mahd: { n: 'Futter bergen', ger: 'maeher', lohn: 88, trocken: true },
  ernte: { n: 'Dreschen', ger: 'drescher', lohn: 155, trocken: true },
};
export const LOHN = { leistung: 2, warteErnte: 6, warteRest: 14, max: 2 };

/** ps bei Traktoren = Leistung, bei Geräten = Bedarf. leistung = Hektar je Tag. */
export const MASCHINEN = {
  t75: { art: 'traktor', n: 'Brummer 75', ps: 75, preis: 32000, farbe: '#c8402b', gr: 0.82 },
  t130: { art: 'traktor', n: 'Brummer 130', ps: 130, preis: 68000, farbe: '#c8402b', gr: 0.98 },
  t220: { art: 'traktor', n: 'Brummer 220', ps: 220, preis: 135000, farbe: '#c8402b', gr: 1.14 },
  g3: { art: 'grubber', n: 'Grubber 3 m', ps: 65, leistung: 1.2, preis: 9000, br: 0.55 },
  g5: { art: 'grubber', n: 'Grubber 5 m', ps: 120, leistung: 2.8, preis: 21000, br: 0.78 },
  g7: { art: 'grubber', n: 'Grubber 7 m', ps: 200, leistung: 5.5, preis: 43000, br: 0.96 },
  s3: { art: 'saat', n: 'Sämaschine 3 m', ps: 60, leistung: 1.2, preis: 14000, br: 0.55 },
  s4: { art: 'saat', n: 'Säkombination 4 m', ps: 115, leistung: 2.8, preis: 36000, br: 0.75 },
  s6: { art: 'saat', n: 'Säkombination 6 m', ps: 190, leistung: 5.5, preis: 74000, br: 0.96 },
  d12: { art: 'streuer', n: 'Düngerstreuer 12 m', ps: 50, leistung: 3, preis: 7000, br: 0.5 },
  d24: { art: 'streuer', n: 'Düngerstreuer 24 m', ps: 110, leistung: 7, preis: 24000, br: 0.7 },
  m3: { art: 'maeher', n: 'Mäh- und Ladewagen', ps: 65, leistung: 2, preis: 22000, br: 0.6 },
  m6: { art: 'maeher', n: 'Großladewagen', ps: 125, leistung: 4.5, preis: 62000, br: 0.8 },
  e4: { art: 'drescher', n: 'Ährenkönig 4', leistung: 1.8, preis: 78000, farbe: '#3f8f4f', gr: 0.95 },
  e7: { art: 'drescher', n: 'Ährenkönig 7', leistung: 3.6, preis: 150000, farbe: '#3f8f4f', gr: 1.1 },
  e10: { art: 'drescher', n: 'Ährenkönig 10', leistung: 7, preis: 280000, farbe: '#3f8f4f', gr: 1.25 },
};
export const ARTEN = { traktor: 'Traktoren', grubber: 'Boden', saat: 'Sätechnik', streuer: 'Düngung', maeher: 'Futterernte', drescher: 'Mähdrescher' };
export const GEBRAUCHT = { preis: 0.55, zustand: 55 };
export const STARTPARK = [['t75', 58], ['t75', 44], ['g3', 60], ['s3', 62], ['d12', 70]];

export const GEBAEUDE = {
  lager: { n: 'Getreidelager', d: 'Ernte einlagern und im Spätwinter teurer verkaufen.', stufen: [{ preis: 38000, wert: 350, t: '350 t' }, { preis: 72000, wert: 900, t: '900 t' }, { preis: 135000, wert: 2200, t: '2.200 t' }] },
  stall: { n: 'Kuhstall', d: 'Milch bringt jeden Monat Geld, Mist verbessert den Boden. Braucht Kleegras, sonst wird Futter zugekauft.', stufen: [{ preis: 98000, wert: 30, t: '30 Kühe' }, { preis: 125000, wert: 70, t: '70 Kühe' }, { preis: 190000, wert: 130, t: '130 Kühe' }] },
  solar: { n: 'Solardach', d: 'Verdient still vor sich hin, im Sommer am meisten.', stufen: [{ preis: 45000, wert: 520, t: 'Ø 520 € im Monat' }, { preis: 70000, wert: 1400, t: 'Ø 1.400 € im Monat' }] },
  werkstatt: { n: 'Werkstatt', d: 'Halb so viel Verschleiß und kürzere Reparaturen.', stufen: [{ preis: 36000, wert: 0.5, t: 'halber Verschleiß' }] },
};
export const KUH = { milchTag: 4.1, pflege: 22, futterTag: 0.0115, futterPreis: 125, mist: 3 };

export const ZIELE = [
  { id: 'ernte', n: 'Erste Ernte einfahren', geld: 6000 },
  { id: 'gerät', n: 'Eine eigene Maschine anschaffen', geld: 3000 },
  { id: 'ha60', n: '60 Hektar bewirtschaften', geld: 10000 },
  { id: 'dresch', n: 'Eigener Mähdrescher', geld: 12000 },
  { id: 'gebaeude', n: 'Drei verschiedene Gebäude errichten', geld: 15000 },
  { id: 'boden', n: 'Bodengüte über alle Felder mindestens 75', geld: 15000 },
  { id: 'ha120', n: '120 Hektar bewirtschaften', geld: 25000 },
  { id: 'schuldenfrei', n: 'Hof schuldenfrei', geld: 30000 },
  { id: 'alles', n: 'Alle Felder der Gemarkung bewirtschaften', geld: 60000 },
];
export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
