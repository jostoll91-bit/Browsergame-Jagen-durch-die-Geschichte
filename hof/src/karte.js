// Karte der Gemarkung: Gelände, Wege, Felder. Eine Kachel entspricht einem Hektar.
export const B = 34, H = 34;
export const GRAS = 0, WALD = 1, WASSER = 2, STRASSE = 3, WEG = 4, HOF = 5, FELD = 6, WEIDE = 7, DORF = 8;

/** x, y, Breite, Höhe in Kacheln. start = gehört von Beginn an zum Hof. */
export const FELDER = [
  { id: 'haus', n: 'Hausacker', r: [12, 17, 4, 2], start: true, folge: ['weizen', 'gerste', 'raps'] },
  { id: 'garten', n: 'Gartenstück', r: [12, 20, 4, 2], start: true, folge: ['bohne', 'weizen', 'gerste'] },
  { id: 'kirch', n: 'Kirchbreite', r: [17, 14, 4, 2], start: true, folge: ['gerste', 'raps', 'weizen'] },
  { id: 'lang', n: 'Lange Breite', r: [12, 12, 4, 4], start: true, folge: ['raps', 'weizen', 'gerste'] },
  { id: 'berg', n: 'Bergacker', r: [17, 9, 4, 4] },
  { id: 'sued', n: 'Südhang', r: [10, 23, 6, 3] },
  { id: 'ost', n: 'Ostfeld', r: [22, 12, 5, 4] },
  { id: 'tief', n: 'Tiefes Land', r: [17, 26, 5, 4] },
  { id: 'west', n: 'Westkamp', r: [5, 12, 6, 4] },
  { id: 'moor', n: 'Moorstück', r: [5, 17, 6, 4] },
  { id: 'weit', n: 'Weites Feld', r: [25, 17, 5, 5] },
  { id: 'hoch', n: 'Hochebene', r: [10, 5, 6, 5] },
];
export const TOR = [17, 18];            // Hofeinfahrt
export const HOFPLATZ = { x: 17, y: 17, b: 7, h: 6 };
export const WEIDE_R = [17, 23, 7, 2];
export const RAND = [16, 33];           // hier kommen Lohnunternehmer an

export const T = new Uint8Array(B * H);
export const ix = (x, y) => y * B + x;
export const hash = (x, y, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const flaeche = ([x, y, b, h], t) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + b; i++) T[ix(i, j)] = t; };

for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) {
  const rand = Math.min(x, y, B - 1 - x, H - 1 - y), n = Math.sin(x * 0.55 + 2) + Math.cos(y * 0.47) + Math.sin((x - y) * 0.3);
  if ((rand < 3 && n > -0.5) || (rand < 6 && n > 1.2)) T[ix(x, y)] = WALD;
  if (Math.hypot((x - 26.5) / 3.3, (y - 6) / 2.2) < 1) T[ix(x, y)] = WASSER;
}
flaeche([24, 25, 8, 7], DORF);
for (let i = 0; i < H; i++) { T[ix(16, i)] = STRASSE; T[ix(i, 16)] = STRASSE; }
for (let x = 17; x < 32; x++) if (x > 22) T[ix(x, 28)] = STRASSE;
for (let y = 17; y < 29; y++) T[ix(24, y)] = y < 28 ? WEG : STRASSE;
for (let x = 4; x < 16; x++) { T[ix(x, 22)] = WEG; T[ix(x, 11)] = WEG; }
flaeche([HOFPLATZ.x, HOFPLATZ.y, HOFPLATZ.b, HOFPLATZ.h], HOF);
flaeche(WEIDE_R, WEIDE);
for (const f of FELDER) flaeche(f.r, FELD);

/** Kacheln eines Feldes in Fahrreihenfolge: Bahnen entlang der langen Seite, hin und zurück. */
export function bahnen([x, y, b, h]) {
  const l = [];
  if (b >= h) for (let j = 0; j < h; j++) for (let i = 0; i < b; i++) l.push([x + (j % 2 ? b - 1 - i : i), y + j]);
  else for (let i = 0; i < b; i++) for (let j = 0; j < h; j++) l.push([x + i, y + (i % 2 ? h - 1 - j : j)]);
  return l;
}
export const SPUR = Object.fromEntries(FELDER.map(f => [f.id, bahnen(f.r)]));
/** Reihenfolge-Nummer je Kachel, damit die Grafik weiß, was schon bearbeitet ist. */
export const NR = new Int16Array(B * H).fill(-1);
export const FELD_AN = new Array(B * H).fill(null);
for (const f of FELDER) SPUR[f.id].forEach(([x, y], i) => { NR[ix(x, y)] = i; FELD_AN[ix(x, y)] = f.id; });

const KOSTEN = { [STRASSE]: 1, [WEG]: 1.2, [HOF]: 1.5, [GRAS]: 3, [WEIDE]: 9, [FELD]: 6, [DORF]: 5, [WALD]: 30 };
/** Kürzester Weg (Dijkstra mit Halde) von Kachel zu Kachel; Wege werden bevorzugt, Felder gemieden. */
export function weg(ax, ay, zx, zy) {
  const klemm = (v, m) => Math.max(0, Math.min(m - 1, Math.round(v)));
  const s = ix(klemm(ax, B), klemm(ay, H)), z = ix(klemm(zx, B), klemm(zy, H));
  if (s === z) return [[zx, zy]];
  const d = new Float32Array(B * H).fill(1e9), von = new Int32Array(B * H).fill(-1), halde = [[0, s]];
  d[s] = 0;
  while (halde.length) {
    const [dd, c] = halde[0], letzt = halde.pop();
    if (halde.length) {
      halde[0] = letzt; let i = 0;
      for (;;) { let k = 2 * i + 1; if (k >= halde.length) break; if (k + 1 < halde.length && halde[k + 1][0] < halde[k][0]) k++; if (halde[i][0] <= halde[k][0]) break; [halde[i], halde[k]] = [halde[k], halde[i]]; i = k; }
    }
    if (c === z) break;
    if (dd > d[c]) continue;
    const x = c % B, y = (c / B) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
      const n = ix(nx, ny), k = KOSTEN[T[n]];
      if (!k || dd + k >= d[n]) continue;
      d[n] = dd + k; von[n] = c; halde.push([d[n], n]);
      let i = halde.length - 1;
      while (i) { const p = (i - 1) >> 1; if (halde[p][0] <= halde[i][0]) break; [halde[p], halde[i]] = [halde[i], halde[p]]; i = p; }
    }
  }
  const p = [];
  for (let c = z; c !== s && c >= 0; c = von[c]) p.push([c % B, (c / B) | 0]);
  return p.reverse();
}
