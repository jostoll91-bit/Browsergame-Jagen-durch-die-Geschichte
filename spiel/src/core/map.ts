// Heimatkarte: Gelände wird einmal (mit festem Startwert) erzeugt; je Epoche ändern sich Bewuchs, Wege und Gebäude.
import { SP } from './data';
import type { SpeciesId } from './types';

export const W = 40, H = 40;
export const CAMP = { x: 16.5, y: 16.5 };
export const GRAS = 0, WIESE = 1, WALD = 2, WASSER = 3, SAND = 4, FURT = 5, WEG = 6, ACKER = 7, BRUECKE = 8, GLEIS = 9, STRASSE = 10;
export const isRoad = (t: number) => t === WEG || t === STRASSE || t === BRUECKE;

export interface Tree { x: number; y: number; c?: boolean; b?: boolean; s: number; gone?: boolean; fichte?: boolean }
export interface House { x: number; y: number; w: number; d: number; c: number; ep: number }

export const TB = new Uint8Array(W * H);        // Grundgelände (Steinzeit)
export const T = new Uint8Array(W * H);         // aktuelles Gelände
export const shade = new Float32Array(W * H);   // leichte Farbvariation je Kachel
export const dW = new Uint8Array(W * H);        // Abstand zum Wasser
export const cover = new Uint8Array(W * H);     // Deckung durch Bäume/Büsche
export const blocked = new Uint8Array(W * H);   // unpassierbar (Häuser)
export const trees: Tree[] = [];
export const houses: House[] = [];

export const ix = (x: number, y: number) => y * W + x;
export const isWater = (t: number) => t === WASSER || t === FURT || t === BRUECKE;
const roadX = (y: number) => 16 + Math.round(Math.sin(y * 0.35) * 1.2);

function generate() {
  let seed = 1602;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const G = 8, g: number[] = [];
  for (let i = 0; i < (G + 1) * (G + 1); i++) g.push(rnd());
  const sm = (t: number) => t * t * (3 - 2 * t);
  const vn = (x: number, y: number) => {
    const fx = x / W * G, fy = y / H * G, x0 = fx | 0, y0 = fy | 0, tx = sm(fx - x0), ty = sm(fy - y0);
    const a = g[y0 * (G + 1) + x0], b = g[y0 * (G + 1) + x0 + 1], c = g[(y0 + 1) * (G + 1) + x0], d = g[(y0 + 1) * (G + 1) + x0 + 1];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = vn(x, y) * 0.8 + rnd() * 0.2;
    let t = n > 0.56 ? WALD : n < 0.33 ? WIESE : GRAS;
    const rx = 29 + 3.5 * Math.sin(y * 0.22) + 1.5 * Math.sin(y * 0.61 + 1);
    if (Math.abs(x + 0.5 - rx) < 1.3) t = (y === 8 || y === 31) ? FURT : WASSER;
    if (Math.hypot(x + 0.5 - 9, y + 0.5 - 30) < 3.6) t = WASSER;
    if (Math.hypot(x + 0.5 - CAMP.x, y + 0.5 - CAMP.y) < 3.2 && t !== WASSER) t = GRAS;
    TB[ix(x, y)] = t; shade[ix(x, y)] = rnd() * 0.1 - 0.05;
  }
  dW.fill(255);
  const q: number[] = [];
  for (let i = 0; i < W * H; i++) if (isWater(TB[i])) { dW[i] = 0; q.push(i); }
  while (q.length) {
    const i = q.shift()!, x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ix(nx, ny);
      if (dW[j] > dW[i] + 1) { dW[j] = dW[i] + 1; q.push(j); }
    }
  }
  for (let i = 0; i < W * H; i++) if (!isWater(TB[i]) && dW[i] === 1 && rnd() < 0.55) TB[i] = SAND;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = TB[ix(x, y)], far = Math.hypot(x + 0.5 - CAMP.x, y + 0.5 - CAMP.y) > 3.3;
    if (t === WALD) { const k = 1 + (rnd() < 0.5 ? 1 : 0); for (let j = 0; j < k; j++) trees.push({ x: x + 0.2 + rnd() * 0.6, y: y + 0.2 + rnd() * 0.6, c: rnd() < 0.55, s: 0.8 + rnd() * 0.45 }); }
    else if ((t === GRAS || t === WIESE) && far && rnd() < 0.045) trees.push({ x: x + 0.5, y: y + 0.5, c: rnd() < 0.3, s: 0.8 + rnd() * 0.4 });
    else if ((t === GRAS || t === WIESE) && far && rnd() < 0.07) trees.push({ x: x + 0.3 + rnd() * 0.4, y: y + 0.3 + rnd() * 0.4, b: true, s: 0.8 + rnd() * 0.4 });
  }
}
generate();

// Dorfhäuser: ab welcher Epoche sie stehen (das Dorf wächst zum Ort)
const VILLAGE: [number, number, number, number][] = [
  [13.5, 35.5, 0, 2], [19.5, 34.5, 1, 2], [19.5, 37.5, 0, 2], [13.2, 38.4, 1, 2], [21.6, 36.2, 1, 2],
  [12.6, 32.6, 0, 3], [21.5, 32.5, 1, 3], [23.5, 38.5, 0, 3],
  [10.5, 35.6, 1, 4], [24.6, 34.4, 0, 4], [11.4, 38.6, 0, 4], [25.5, 37.0, 1, 4],
];

/** Verwandelt die Heimatkarte für eine Epoche: Felder, Wege, Brücken, Bahn, Dorf und Wald. */
export function buildMap(ep: number) {
  T.set(TB); blocked.fill(0); houses.length = 0;
  const set = (x: number, y: number, t: number, overWater = false) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = ix(x, y);
    if (isWater(T[i])) { if (overWater) T[i] = BRUECKE; return; }
    T[i] = t;
  };
  if (ep >= 2) {
    const fields: [number, number, number][] = [[11, 12, 4.3]];
    if (ep >= 3) fields.push([21, 25, 3.2]);
    if (ep >= 4) { fields[0][2] = 5.2; fields.push([6, 21, 3]); }
    for (const [fx, fy, r] of fields) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (Math.hypot(x + 0.5 - fx, y + 0.5 - fy) < r && !isWater(T[ix(x, y)])) T[ix(x, y)] = ACKER;
    const road = ep >= 5 ? STRASSE : WEG;
    for (let y = 18; y < H; y++) set(roadX(y), y, road);
    for (let x = 18; x < W; x++) set(x, 17, road, true);
    if (ep >= 3) for (let y = 0; y < 15; y++) set(16, y, road);
    if (ep >= 4) for (let x = 0; x < W; x++) set(x, 4, GLEIS, true);
    for (const [hx, hy, c, from] of VILLAGE) {
      if (ep < from) continue;
      houses.push({ x: hx - 0.5, y: hy - 0.5, w: 1, d: 1, c, ep });
      const i = ix(hx | 0, hy | 0);
      if (!isRoad(T[i])) { blocked[i] = 1; T[i] = GRAS; }
    }
  }
  for (const t of trees) {
    const i = ix(t.x | 0, t.y | 0), tt = T[i], dc = Math.hypot(t.x - CAMP.x, t.y - CAMP.y);
    const cleared = tt === ACKER || isRoad(tt) || tt === GLEIS || !!blocked[i];
    t.gone = ep >= 2 && (cleared || dc < 5 || (TB[i] === WALD && dc < 8 && i % 3 === 0) || (ep >= 3 && TB[i] === WALD && i % 5 === 1));
    // 19. Jahrhundert: Fichtenforst im Nordwesten
    t.fichte = ep >= 4 && !t.b && t.x < 13 && t.y < 15;
  }
  cover.fill(0);
  for (const t of trees) if (!t.gone) cover[ix(t.x | 0, t.y | 0)] = 1;
}

export const tile = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H) ? -1 : T[ix(x | 0, y | 0)];
export const land = (x: number, y: number) => { const t = tile(x, y); return t >= 0 && t !== WASSER && !blocked[ix(x | 0, y | 0)]; };
export const dw = (x: number, y: number) => dW[ix(x | 0, y | 0)];
export const nearHof = (x: number, y: number, r: number) => Math.hypot(x - CAMP.x, y - CAMP.y) < r;

/** Darf ein Tier dieser Art hier leben (Ziel beim Umherziehen und Erscheinen)? */
export function okFor(sp: SpeciesId, x: number, y: number) {
  if (x < 0.5 || y < 0.5 || x > W - 0.5 || y > H - 0.5) return false;
  const i = ix(x | 0, y | 0), t = T[i];
  if (blocked[i]) return false;
  switch (SP[sp].hab) {
    case 'biber': return dw(x, y) <= 2 && !isRoad(t);
    case 'ufer': return t !== WASSER && dw(x, y) <= 4 && !isRoad(t) && !nearHof(x, y, 5);
    case 'gans': return t === WASSER || (dw(x, y) <= 4 && t !== WALD && !isRoad(t));
    case 'feld': return (t === ACKER || t === WIESE || t === GRAS) && !nearHof(x, y, 3.5);
    case 'wald': return t === WALD;
    case 'wolf': return t !== WASSER && !isRoad(t) && !nearHof(x, y, 10);
    case 'baer': return (t === WALD || dw(x, y) <= 2) && t !== WASSER && !isRoad(t) && !nearHof(x, y, 11);
    default: return t !== WASSER && t !== BRUECKE && !nearHof(x, y, 4);
  }
}
/** Kann ein Tier dieser Art die Stelle betreten? */
export function passFor(sp: SpeciesId, x: number, y: number) {
  if (x < 0.2 || y < 0.2 || x > W - 0.2 || y > H - 0.2) return false;
  const i = ix(x | 0, y | 0), t = T[i];
  if (blocked[i]) return false;
  return t !== WASSER || sp === 'biber' || sp === 'gans';
}

/** A*-Wegsuche für den Jäger auf dem Kachelraster. */
export function findPath(sx0: number, sy0: number, tx0: number, ty0: number): [number, number][] | null {
  const sx = sx0 | 0, sy = sy0 | 0;
  let tx = Math.max(0, Math.min(W - 1, Math.floor(tx0))), ty = Math.max(0, Math.min(H - 1, Math.floor(ty0)));
  if (!land(tx, ty)) {
    let best: [number, number] | null = null, bd = 9;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const x = tx + dx, y = ty + dy;
      if (land(x, y)) { const d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = [x, y]; } }
    }
    if (!best) return null;
    [tx, ty] = best;
  }
  const N = W * H, g = new Float32Array(N).fill(1e9), f = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const s = ix(sx, sy), t = ix(tx, ty);
  g[s] = 0; f[s] = Math.hypot(tx - sx, ty - sy);
  const open = [s];
  const cost: Record<number, number> = { [WALD]: 1.4, [FURT]: 2, [WEG]: 0.8, [STRASSE]: 0.75, [BRUECKE]: 0.8 };
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (f[open[i]] < f[open[bi]]) bi = i;
    const c = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    if (c === t) break;
    if (closed[c]) continue;
    closed[c] = 1;
    const cx = c % W, cy = (c / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (!land(nx, ny)) continue;
      if (dx && dy && (!land(cx + dx, cy) || !land(cx, cy + dy))) continue;
      const n = ix(nx, ny), ng = g[c] + (dx && dy ? 1.414 : 1) * (cost[T[n]] || 1);
      if (ng < g[n]) { g[n] = ng; f[n] = ng + Math.hypot(tx - nx, ty - ny) * 0.8; from[n] = c; open.push(n); }
    }
  }
  if (s !== t && from[t] < 0) return null;
  const p: [number, number][] = [];
  let c = t;
  while (c !== s && c >= 0) { p.push([c % W + 0.5, ((c / W) | 0) + 0.5]); c = from[c]; }
  return p.reverse();
}
