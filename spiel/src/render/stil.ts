// Zentrale Stilwerte (siehe docs/stil.md). Neue Farben und Größen zuerst hier eintragen.

export interface Palette { g: string; m: string; f: string; s: string; w: string; c: string; d: string; fu: string; we: string; ac: string }

/** Grundpaletten je Jahreszeit: Gras, Wiese, Wald, Sand, Wasser, Nadelbaum, Laubbaum, Furt, Weg, Acker. */
export const PAL: Palette[] = [
  { g: '#86b84e', m: '#a9c75e', f: '#5d9842', s: '#dcc98d', w: '#3d7ea6', c: '#2f6b2a', d: '#5f9e3c', fu: '#6fa6c4', we: '#b59a6a', ac: '#8e6c44' },
  { g: '#78a843', m: '#c1bb5c', f: '#4f8735', s: '#dcc489', w: '#367599', c: '#2a6226', d: '#4f8f33', fu: '#66a0bf', we: '#bc9f6c', ac: '#cdb357' },
  { g: '#959e4b', m: '#c4a455', f: '#7a7d37', s: '#d6bf86', w: '#3c6f8c', c: '#2d5a29', d: '#c7752c', fu: '#6d9bb3', we: '#a98d60', ac: '#a1804c' },
  { g: '#e8eef0', m: '#dfe7eb', f: '#d0dbe0', s: '#e4e4dc', w: '#a2c2d2', c: '#2c4f33', d: '#7b6a58', fu: '#bcd3de', we: '#d6d3c8', ac: '#e2e6e4' },
];

/** Laubfarben-Abwandlungen je Jahreszeit (Bäume sollen nicht alle gleich aussehen). */
export const LAUB: string[][] = [
  ['#5f9e3c', '#6aa944', '#55913a'],
  ['#4f8f33', '#5a9a3a', '#46832e'],
  ['#c7752c', '#d29a35', '#a8562a'],
  ['#7b6a58', '#7b6a58', '#7b6a58'],
];

export const STIL = {
  umriss: '#2a1d14',     // Umriss um Figuren
  umrissBreite: 1.2,
  holz: '#5a3b22',
  holzHell: '#7a5532',
  holzDunkel: '#3a2616',
  erde: '#4a3020',
  haut: '#d29a6c',
  akzent: '#e8a54a',
  gefahr: '#c8431e',
  blut: '#b01e14',
  figur: 1.15,           // Vergrößerung von Jäger, Hund und Tieren für die Lesbarkeit
  schatten: 0.22,        // Grunddeckkraft der Schatten
};

/** Farben der Oberfläche (Kopfzeile, Lager, Anzeigen am Jäger und am Lager).
 *  Werden beim Start als CSS-Variablen gesetzt (--ui-…), damit Karte und Seitenleiste dieselben Farben nutzen. */
export const UI = {
  geld: '#f0c35a',       // Muscheln/Pfennige/…: Gold
  wissen: '#8ec5e8',     // Wissen: Hellblau
  last: '#9fcf6a',       // Last mit Platz: Grün
  lastFast: '#e8a54a',   // Last fast voll
  lastVoll: '#e0603a',   // Last voll
  pfeile: '#d9c7a0',
  zerlegen: '#c0603a',   // Fortschritt Zerlegen: Rotbraun
  rauch: '#8fa9ba',      // Räuchern: Rauchblau
  gerben: '#d4a03c',     // Gerben: Ocker
  schnitzen: '#7fae52',  // Pfeile schnitzen: Grün
  nachladen: '#f3e7cc',  // Nachladebalken am Jäger
  gut: '#e8a54a',        // Meldung: Erfolg
  warn: '#e0603a',       // Meldung: Warnung/Gefahr
  info: '#a8957a',       // Meldung: neutral
};

/** Zusätzliche Vergrößerung kleiner Arten, damit man sie am Handy unterscheiden kann. */
export const KLEIN: Record<string, number> = {
  fuchs: 1.25, marder: 1.3, waschbaer: 1.3, marderhund: 1.3, hase: 1.25, taube: 1.35, biber: 1.2, fasan: 1.15,
};

/** Fester Pseudozufall je Kachel/Objekt (0..1), damit Details nicht flackern. */
export function hash(x: number, y: number, k = 0) {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177 | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
