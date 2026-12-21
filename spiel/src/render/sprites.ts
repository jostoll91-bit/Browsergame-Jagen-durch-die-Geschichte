// Figuren, Gebäude und Bäume als flache Vektorgrafik (Regeln: docs/stil.md, Werte: stil.ts).
// Die Spiellogik weiß nichts von dieser Datei.
import { SP } from '../core/data';
import { G, dayStart, has, onStand, season, standKind, sunset, transport } from '../core/game';
import { ACKER, CAMP, T, ix, type House, type Tree } from '../core/map';
import { inWater } from '../core/animals';
import type { Animal, Carcass, Spot, Trap } from '../core/types';
import { iso, iso3 } from './camera';
import { KLEIN, LAUB, PAL, STIL, hash, type Palette } from './stil';
export { PAL, type Palette };


let c!: CanvasRenderingContext2D;
export function setContext(ctx: CanvasRenderingContext2D) { c = ctx; }

// Umriss-Durchgang: Figuren werden zweimal gezeichnet – erst jede Form dunkel und etwas dicker
// (ergibt den Umriss der ganzen Silhouette), dann normal darüber. Halbtransparentes wird dabei ausgelassen.
let OL = false;
const transparent = (st: string | CanvasGradient | CanvasPattern) => typeof st === 'string' && st.startsWith('rgba');
function olFill() {
  const f = c.fillStyle;
  if (transparent(f)) return;
  c.fillStyle = STIL.umriss; c.strokeStyle = STIL.umriss; c.lineWidth = STIL.umrissBreite * 2; c.lineJoin = 'round';
  c.fill(); c.stroke(); c.fillStyle = f;
}
function olStroke() {
  const st = c.strokeStyle, w = c.lineWidth;
  if (transparent(st)) return;
  c.strokeStyle = STIL.umriss; c.lineWidth = w + STIL.umrissBreite * 2; c.lineCap = 'round';
  c.stroke(); c.strokeStyle = st; c.lineWidth = w; c.lineCap = 'butt';
}
const fillP = () => (OL ? olFill() : c.fill());
const strokeP = () => (OL ? olStroke() : c.stroke());
function outlined(f: () => void) { OL = true; try { f(); } finally { OL = false; } f(); }

export function el(x: number, y: number, rx: number, ry: number) { c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, 7); fillP(); }
export function poly(...p: number[]) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); fillP(); }
export function ln(x0: number, y0: number, x1: number, y1: number) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); strokeP(); }
function rect(x: number, y: number, w: number, h: number) { c.beginPath(); c.rect(x, y, w, h); fillP(); }
function arcF(x: number, y: number, r: number, a0: number, a1: number) { c.beginPath(); c.arc(x, y, r, a0, a1); fillP(); }
function arcS(x: number, y: number, r: number, a0: number, a1: number) { c.beginPath(); c.arc(x, y, r, a0, a1); strokeP(); }
function ring(x: number, y: number, rx: number, ry: number) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); strokeP(); }

// Sonnenstand für Schatten: morgens lang nach links, mittags kurz, abends lang nach rechts, nachts kaum sichtbar
const sun = { len: 1, dx: 0, k: 1 };
export function updateSun() {
  const s = G.s, st = dayStart(), en = sunset();
  if (s.tm < st || s.tm > en) { sun.len = 1; sun.dx = 0; sun.k = 0.35; return; }
  const t = (s.tm - st) / (en - st), off = Math.abs(2 * t - 1);
  sun.len = 1 + 1.1 * off ** 1.6; sun.dx = (t < 0.5 ? -1 : 1) * (sun.len - 1) * 0.85; sun.k = 1 - 0.35 * off ** 3;
}
/** Schatten am Fuß eines Objekts. */
export function shadow(x: number, y: number, rx: number, ry: number, al = STIL.schatten) {
  if (OL) return;
  c.fillStyle = `rgba(20,15,5,${al * sun.k})`; el(x + sun.dx * Math.abs(rx), y, rx * sun.len, ry);
}
function legs(xs: number[], top: number, swing: number) { xs.forEach((x, i) => ln(x, top, x + (i % 2 ? 1 : -1) * swing, 0)); }

/** Fenster je Epoche auf beiden sichtbaren Wänden (Tür sitzt vorn bei 40–58 %). */
function windows(x: number, y: number, w: number, d: number, h: number, ep: number) {
  const ww = ep >= 5 ? 0.36 : ep === 2 ? 0.18 : 0.24, z0 = h * (ep === 4 ? 0.3 : 0.36), z1 = h * (ep === 4 ? 0.78 : ep === 2 ? 0.62 : 0.7);
  const glass = ep >= 5 ? '#8fb0c4' : ep === 2 ? '#2a1d12' : '#2e3a44', frame = ep >= 5 ? '#ffffff' : '#efe6d4';
  const shutter = ep === 2 ? '#6b4a2b' : ep === 3 ? '#3f6a48' : null;
  const one = (P: (t: number, z: number) => [number, number], t: number) => {
    const p = [P(t - ww / 2, z0), P(t + ww / 2, z0), P(t + ww / 2, z1), P(t - ww / 2, z1)];
    if (shutter) {
      c.fillStyle = shutter;
      for (const sgn of [-1, 1]) { const q = [P(t + sgn * ww / 2, z0), P(t + sgn * ww, z0), P(t + sgn * ww, z1), P(t + sgn * ww / 2, z1)]; poly(...q.flat()); }
    }
    c.fillStyle = glass; poly(...p.flat());
    if (ep >= 3) {
      c.strokeStyle = frame; c.lineWidth = ep >= 5 ? 1.2 : 0.9;
      c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (const q of p.slice(1)) c.lineTo(q[0], q[1]); c.closePath(); c.stroke();
      const m0 = P(t, z0), m1 = P(t, z1); if (ep < 5) ln(m0[0], m0[1], m1[0], m1[1]);
      const k0 = P(t - ww / 2, (z0 + z1) / 2), k1 = P(t + ww / 2, (z0 + z1) / 2); ln(k0[0], k0[1], k1[0], k1[1]);
    }
  };
  const front = (u: number, z: number) => iso3(x + u, y + d, z), side = (v: number, z: number) => iso3(x + w, y + v, z);
  const us = w >= 1.9 ? [w * 0.18, w * 0.8] : [w * 0.82];
  for (const u of us) one(front, u);
  if (d >= 0.9) one(side, d * 0.5);
}

/** Haus als Quader mit Satteldach (First entlang x). ep: Fenster und Mauerwerk passend zur Epoche (0 = keine). */
function house(x: number, y: number, w: number, d: number, h: number, rh: number, wl: string, wr: string, r1: string, r2: string, beams: boolean, ep = 0) {
  const A = iso3(x, y + d, 0), B = iso3(x + w, y + d, 0), C = iso3(x + w, y, 0);
  c.fillStyle = wl; poly(A[0], A[1], B[0], B[1], B[0], B[1] - h, A[0], A[1] - h);
  c.fillStyle = wr; poly(B[0], B[1], C[0], C[1], C[0], C[1] - h, B[0], B[1] - h);
  if (ep === 4) { // Backstein: feine Fugen
    c.strokeStyle = 'rgba(70,30,20,.22)'; c.lineWidth = 0.7;
    for (let z = 3; z < h; z += 3) { ln(A[0], A[1] - z, B[0], B[1] - z); ln(B[0], B[1] - z, C[0], C[1] - z); }
  }
  if (ep >= 5) { c.fillStyle = 'rgba(60,60,60,.35)'; poly(A[0], A[1], B[0], B[1], B[0], B[1] - 2.5, A[0], A[1] - 2.5); poly(B[0], B[1], C[0], C[1], C[0], C[1] - 2.5, B[0], B[1] - 2.5); }
  if (beams) {
    c.strokeStyle = '#4a3222'; c.lineWidth = 1.6;
    for (let k = 0; k <= 3; k++) { const p = iso3(x + w * k / 3, y + d, 0); ln(p[0], p[1], p[0], p[1] - h); }
    const m0 = iso3(x, y + d, h * 0.5), m1 = iso3(x + w, y + d, h * 0.5); ln(m0[0], m0[1], m1[0], m1[1]);
    const q = iso3(x + w, y + d / 2, 0); ln(q[0], q[1], q[0], q[1] - h);
  }
  if (ep) windows(x, y, w, d, h, ep);
  const D0 = iso3(x + w * 0.4, y + d, 0), D1 = iso3(x + w * 0.58, y + d, 0);
  c.fillStyle = ep >= 5 ? '#6b4a32' : '#3a2616'; poly(D0[0], D0[1], D1[0], D1[1], D1[0], D1[1] - h * 0.6, D0[0], D0[1] - h * 0.6);
  const R0 = iso3(x - 0.12, y + d / 2, h + rh), R1 = iso3(x + w + 0.12, y + d / 2, h + rh);
  const E0 = iso3(x - 0.12, y + d + 0.18, h - 3), E1 = iso3(x + w + 0.12, y + d + 0.18, h - 3);
  const F0 = iso3(x - 0.12, y - 0.18, h - 3), F1 = iso3(x + w + 0.12, y - 0.18, h - 3);
  c.fillStyle = r2; poly(F0[0], F0[1], F1[0], F1[1], R1[0], R1[1], R0[0], R0[1]);
  const G1 = iso3(x + w, y, h), G2 = iso3(x + w, y + d, h), G3 = iso3(x + w, y + d / 2, h + rh);
  c.fillStyle = wr; poly(G1[0], G1[1], G2[0], G2[1], G3[0], G3[1]);
  c.fillStyle = r1; poly(E0[0], E0[1], E1[0], E1[1], R1[0], R1[1], R0[0], R0[1]);
}

export function drawTree(t: Tree, P: Palette, sea: number, now = 0) {
  const [a, b] = iso(t.x, t.y), s = t.s, hx = Math.floor(t.x * 7), hy = Math.floor(t.y * 7);
  const v = Math.floor(hash(hx, hy, 1) * 3), tint = hash(hx, hy, 2);
  // Wiegen im Wind: oben mehr als unten
  const sw = Math.sin(now / 1300 + t.x * 0.7 + t.y * 0.4) * (0.4 + G.s.wind.s * 1.6) * s;
  if (t.b) {
    shadow(a + 2, b, 9 * s, 3.5 * s, .16);
    c.fillStyle = sea === 3 ? '#c9d4d8' : sea === 2 ? (v ? '#8e8a3c' : '#9a6a32') : v === 1 ? '#4a8436' : '#3f7a30'; el(a + sw * 0.3, b - 5 * s, 9 * s, 6 * s);
    if (v === 2 && sea !== 3) el(a + 6 * s + sw * 0.3, b - 3 * s, 6 * s, 4 * s);
    c.fillStyle = sea === 3 ? '#f4f8fa' : 'rgba(255,255,200,.18)'; el(a - 2 * s + sw * 0.3, b - 8 * s, 5 * s, 3 * s);
    return;
  }
  shadow(a + 5 * s, b + 1, 12 * s, 4.5 * s, .2);
  if (t.c || t.fichte) {
    c.fillStyle = '#5a3b22'; rect(a - 1.5 * s, b - 8 * s, 3 * s, 8 * s);
    const n = v === 1 ? 4 : 3, step = n === 4 ? 7.5 : 9, slim = t.fichte ? 0.82 : 1;
    for (let k = 0; k < n; k++) {
      const y0 = b - 6 * s - k * step * s, w = (13 - k * (n === 4 ? 2.6 : 3.2)) * s * slim, o = sw * (k + 1) / n;
      c.fillStyle = P.c; poly(a - w + o, y0, a + w + o, y0, a + o * 1.3, y0 - 17 * s);
      c.fillStyle = tint < 0.35 ? 'rgba(0,30,0,.14)' : 'rgba(255,255,220,.12)'; poly(a - w + o, y0, a + o, y0, a + o * 1.3, y0 - 17 * s);
      c.fillStyle = 'rgba(0,25,10,.13)'; poly(a + o, y0, a + w + o, y0, a + o * 1.3, y0 - 17 * s);
      if (sea === 3) { c.fillStyle = '#f4f8fa'; poly(a - w * 0.55 + o, y0 - 7 * s, a + w * 0.4 + o, y0 - 7 * s, a + o * 1.3, y0 - 17 * s); }
    }
  } else {
    c.strokeStyle = '#5a3b22'; c.lineWidth = 3 * s; ln(a, b, a, b - 16 * s);
    if (sea === 3) {
      c.lineWidth = 1.5 * s;
      ln(a, b - 12 * s, a - 8 * s + sw, b - 24 * s); ln(a, b - 14 * s, a + 7 * s + sw, b - 26 * s); ln(a, b - 16 * s, a + s + sw, b - 30 * s); ln(a - 4 * s, b - 18 * s, a - 9 * s + sw, b - 21 * s);
    } else {
      const L = LAUB[sea] || [P.d], col = sea === 2 && tint > 0.75 ? L[2] : L[Math.floor(tint * 3) % L.length];
      c.fillStyle = col; const x = a + sw;
      if (v === 1) { el(x - 4 * s, b - 22 * s, 7 * s, 9 * s); el(x + 4 * s, b - 23 * s, 7 * s, 9 * s); el(x, b - 33 * s, 7.5 * s, 9 * s); }
      else if (v === 2) { el(x - 8 * s, b - 19 * s, 9 * s, 7 * s); el(x + 8 * s, b - 20 * s, 9 * s, 7 * s); el(x, b - 26 * s, 12 * s, 8 * s); }
      else { el(x - 6 * s, b - 20 * s, 9 * s, 8 * s); el(x + 6 * s, b - 21 * s, 9 * s, 8 * s); el(x, b - 28 * s, 10 * s, 9 * s); }
      c.fillStyle = 'rgba(0,25,0,.14)'; el(x + 5 * s, b - 18 * s, 7 * s, 5 * s);
      c.fillStyle = 'rgba(255,255,210,.18)'; el(x - 3 * s, b - (v === 1 ? 35 : 30) * s, 6 * s, 5 * s);
    }
  }
}

function fire(a: number, b: number, now: number) {
  c.fillStyle = '#7d7a72';
  for (let i = 0; i < 7; i++) { const an = i / 7 * Math.PI * 2; el(a + Math.cos(an) * 8, b + Math.sin(an) * 4, 2.4, 1.6); }
  c.strokeStyle = '#4a2f1a'; c.lineWidth = 2.4; ln(a - 5, b + 2, a + 5, b - 2); ln(a - 5, b - 2, a + 5, b + 2);
  const fl = Math.sin(now / 90) * 1.5 + Math.sin(now / 57), s = G.s;
  if (s.tm > sunset() - 120 || s.tm < dayStart() + 60) { c.fillStyle = 'rgba(255,170,60,.18)'; el(a, b - 2, 40, 20); }
  c.fillStyle = '#e8662a'; poly(a - 5, b, a + 5, b, a + fl * 0.6, b - 16 - fl);
  c.fillStyle = '#ffd36a'; poly(a - 2.5, b - 1, a + 2.5, b - 1, a - fl * 0.4, b - 11 - fl * 0.5);
}
function smokePuffs(x: number, y: number, now: number, on: boolean) {
  for (let k = 0; k < 4; k++) {
    const t = (now / 1600 + k / 4) % 1;
    c.fillStyle = `rgba(220,220,215,${(on ? 0.4 : 0.25) * (1 - t)})`;
    el(x + Math.sin(t * 6 + k) * 4, y - t * 50, 4 + t * 8, 3 + t * 6);
  }
}

/** Steinzeit-Lager: Zelt, Feuer, Räuchergestell. */
export function drawCamp(now: number) {
  const s = G.s, [a, b] = iso(CAMP.x, CAMP.y);
  c.fillStyle = 'rgba(60,40,20,.25)'; el(a, b + 4, 46, 18);
  shadow(a - 16, b + 4, 20, 7, .2);
  c.fillStyle = '#b98d5b'; poly(a - 36, b + 2, a - 4, b + 8, a - 20, b - 38);
  c.fillStyle = '#93693d'; poly(a - 20, b - 38, a - 4, b + 8, a - 12, b + 6);
  c.fillStyle = '#3a2616'; poly(a - 22, b + 5, a - 14, b + 7, a - 18, b - 10);
  c.strokeStyle = '#4a2f1a'; c.lineWidth = 1.6; ln(a - 20, b - 38, a - 26, b - 46); ln(a - 20, b - 38, a - 14, b - 47); ln(a - 20, b - 38, a - 20, b - 48);
  c.strokeStyle = '#7a5530'; c.lineWidth = 1; ln(a - 31, b - 6, a - 10, b - 1); ln(a - 27, b - 16, a - 12, b - 12);
  if (s.inv.fell + s.inv.pelz > 0) { c.fillStyle = '#7b5533'; el(a - 34, b + 14, 8, 3); }
  fire(a, b + 10, now);
  c.strokeStyle = '#5a3b22'; c.lineWidth = 2;
  const rx = a + 24, ry = b - 2;
  ln(rx - 10, ry + 6, rx - 10, ry - 20); ln(rx + 10, ry + 2, rx + 10, ry - 24); ln(rx - 12, ry - 18, rx + 12, ry - 22);
  s.smoke.forEach((_, k) => { c.fillStyle = k ? '#7a2f22' : '#8e3a2a'; for (let j = 0; j < 3; j++) rect(rx - 7 + j * 6 + k * 2, ry - 17 - j * 0.7 + k * 3, 3, 9); });
  smokePuffs(s.smoke.length ? rx : a, (s.smoke.length ? ry : b) - 10, now, s.smoke.length > 0);
  if (s.queue.length) { c.fillStyle = SP[s.queue[0].sp].col; el(a + 10, b + 22, 9, 3.5); }
}

/** Mittelalter-Hof: Platz mit Feuer, Zerlegetisch und Gerbgrube. */
export function drawYard(now: number) {
  const s = G.s, [a, b] = iso(CAMP.x, CAMP.y);
  c.fillStyle = 'rgba(90,60,30,.22)'; el(a, b + 2, 52, 22);
  fire(a + 2, b + 8, now);
  if (s.queue.length) { c.fillStyle = '#6b4a2b'; rect(a + 16, b + 12, 22, 4); c.fillStyle = SP[s.queue[0].sp].col; el(a + 27, b + 10, 10, 3.5); }
  if (has('gerberei')) {
    const [g, h] = iso(CAMP.x + 1.8, CAMP.y - 1.2);
    c.fillStyle = '#4a3524'; el(g, h, 14, 6); c.fillStyle = s.tan.length ? '#7a5a32' : '#5d4630'; el(g, h, 10, 4);
    c.strokeStyle = '#5a3b22'; c.lineWidth = 2; ln(g - 14, h, g - 14, h - 14); ln(g + 14, h, g + 14, h - 14); ln(g - 15, h - 13, g + 15, h - 13);
    if (s.inv.fell + s.tan.length) { c.fillStyle = '#8a6038'; rect(g - 8, h - 13, 7, 10); rect(g + 2, h - 13, 7, 9); }
  }
}
export function drawHofHouses(now: number) {
  const s = G.s, ep = s.ep;
  if (ep === 2) house(13.4, 13.2, 2.4, 1.7, 22, 16, '#ece0c4', '#d9c9a6', '#b48a4e', '#9c7440', true, 2);
  else if (ep === 3) house(13.4, 13.2, 2.6, 1.8, 26, 17, '#d9d0bf', '#c4bba9', '#9a4434', '#7e3529', true, 3);
  else if (ep === 4) house(13.4, 13.2, 2.6, 1.8, 26, 17, '#b8684a', '#a05a40', '#4a4f57', '#3a3e45', false, 4);
  else house(13.4, 13.2, 2.6, 1.8, 24, 12, '#f2efe8', '#dcd8cf', '#4a4f57', '#3a3e45', false, 5);
  // Räucherkammer/Räucherei mit Schornstein
  house(18.4, 13.2, 1.1, 1.1, 15, 9, ep >= 5 ? '#c9c4bb' : '#a89e8e', ep >= 5 ? '#b3aea5' : '#938a7b', '#6e6458', '#5c5349', false);
  const ch = iso3(18.95, 13.75, 30);
  c.fillStyle = '#5c5349'; rect(ch[0] - 3, ch[1] - 8, 6, 10);
  smokePuffs(ch[0], ch[1] - 10, now, s.smoke.length > 0);
  // Eiskeller (Erdhügel mit Tür) / Kühlzelle
  if (ep === 3 ? has('eiskeller') : ep === 4) {
    const [a, b] = iso(12.4, 17.4);
    c.fillStyle = s.day % 28 > 20 ? '#e8eef0' : '#6b8a3a'; el(a, b - 4, 18, 9); c.fillStyle = '#7d7a72'; poly(a - 5, b + 2, a + 5, b + 2, a + 5, b - 7, a - 5, b - 7); c.fillStyle = '#3a2616'; rect(a - 3, b - 6, 6, 8);
  }
  if (ep >= 5 && has('kuehlzelle')) house(12.0, 17.0, 0.9, 0.9, 14, 2, '#f7f7f7', '#e2e4e6', '#c9ccd0', '#b9bcc0', false);
  if (s.dog) house(14.4, 18.1, 0.6, 0.6, 7, 5, '#8a6440', '#755434', '#5a3b22', '#4a3020', false);
  if (transport() === 'pferd' || ep === 3 || ep === 4) {
    const [a, b] = iso(19.6, 16.2);
    c.strokeStyle = '#6b4a2b'; c.lineWidth = 2; ln(a - 20, b, a + 20, b - 10); ln(a - 20, b - 6, a + 20, b - 16);
    for (const o of [-20, 0, 20]) ln(a + o, b - o / 4 + 2, a + o, b - o / 4 - 16);
  }
  if (ep >= 5) { // Garage / Carport
    house(19.2, 14.8, 1.4, 1.0, 13, 3, '#dcd8cf', '#c9c4bb', '#5a5f67', '#4a4f57', false);
  }
}
/** Hausgarten mit Beeten und niedrigem Zaun (ab Mittelalter). */
export function drawGarden() {
  const s = G.s, sea = season(), x0 = 11.9, y0 = 15.2, w = 1.3, d = 1.1;
  if (T[ix(12, 16)] === ACKER || T[ix(13, 15)] === ACKER) return; // später liegt hier Ackerland
  const P = (x: number, y: number) => iso(x0 + x, y0 + y);
  const q = [P(0, 0), P(w, 0), P(w, d), P(0, d)];
  c.fillStyle = sea === 3 ? '#e8ecee' : '#7a5a38'; poly(...q.flat());
  if (sea !== 3) for (let k = 0; k < 4; k++) {
    const y = 0.15 + k * 0.27, [a0, b0] = P(0.12, y), [a1, b1] = P(w - 0.12, y);
    c.strokeStyle = sea === 2 ? '#9a8a3a' : sea === 0 ? '#7fae4a' : '#4f8f33'; c.lineWidth = 3; ln(a0, b0, a1, b1);
    if (sea === 1) { c.fillStyle = k % 2 ? '#d84a2a' : '#e8c84a'; for (let j = 1; j < 5; j++) { const [u, v] = P(w * j / 5, y); el(u, v - 1, 1.2, 1); } }
  }
  c.strokeStyle = s.ep >= 5 ? '#d8d4ca' : '#6b4a2b'; c.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) { const [p0, p1] = [q[i], q[(i + 1) % 4]]; ln(p0[0], p0[1] - 5, p1[0], p1[1] - 5); }
  for (const p of q) ln(p[0], p[1], p[0], p[1] - 6);
}
export function drawVillageHouse(h: House, now = 0) {
  let hh: number, rh: number;
  if (h.ep >= 5) { hh = 18; rh = 9; house(h.x, h.y, h.w, h.d, hh, rh, h.c ? '#efe6d2' : '#f2efe8', h.c ? '#d9cfbb' : '#dcd8cf', h.c ? '#8a3a2e' : '#4a4f57', h.c ? '#6e2e25' : '#3a3e45', false, 5); }
  else if (h.ep >= 4) { hh = 20; rh = 10; house(h.x, h.y, h.w, h.d, hh, rh, h.c ? '#b8684a' : '#cfa98a', h.c ? '#a05a40' : '#b8937a', h.c ? '#4a4f57' : '#6e3a30', h.c ? '#3a3e45' : '#5a3028', false, 4); }
  else { hh = 16; rh = 11; house(h.x, h.y, h.w, h.d, hh, rh, '#e6d7b8', '#cfbf9c', h.c ? '#9a4434' : '#b48a4e', h.c ? '#7e3529' : '#9c7440', true, h.ep >= 3 ? 3 : 2); }
  // Schornstein; Rauch bei Kälte und morgens (heute selten)
  const r = hash(Math.floor(h.x * 3), Math.floor(h.y * 3), 4);
  if (r < 0.7) {
    const p = iso3(h.x + h.w * (0.25 + r * 0.5), h.y + h.d / 2, hh + rh - 2);
    c.fillStyle = h.ep >= 4 ? '#7a4a3a' : '#6e6458'; rect(p[0] - 2.5, p[1] - 9, 5, 10);
    const s = G.s, cold = s.ep < 5 ? season() >= 2 || s.tm < dayStart() + 150 || s.tm > sunset() - 60 : season() === 3;
    if (cold) smokePuffs(p[0], p[1] - 11, now + r * 5000, false);
  }
}

/** Ansitzleiter oder Hochsitz. */
export function drawStand(p: Spot) {
  const [a, b] = iso(p.x, p.y), hoch = standKind() === 'hochsitz';
  shadow(a, b + 2, 14, 5, .2);
  c.strokeStyle = '#5a3b22'; c.lineWidth = 2.4;
  if (hoch) {
    for (const [x, y] of [[-9, 2], [9, 2], [-6, -3], [6, -3]]) ln(a + x, b + y, a + x * 0.7, b - 34 + y * 0.3);
    c.fillStyle = '#7a5532'; poly(a - 10, b - 34, a + 10, b - 34, a + 10, b - 46, a - 10, b - 46);
    c.fillStyle = '#5a3b22'; poly(a - 12, b - 46, a + 12, b - 46, a, b - 54);
    c.fillStyle = '#2a1d12'; rect(a - 6, b - 44, 12, 4);
    c.lineWidth = 1.2; for (let k = 0; k < 6; k++) ln(a - 6, b - 4 - k * 5, a + 2, b - 6 - k * 5);
  } else {
    ln(a - 5, b + 2, a - 2, b - 30); ln(a + 5, b + 2, a + 2, b - 30);
    c.lineWidth = 1.4; for (let k = 0; k < 6; k++) ln(a - 5 + k * 0.5, b - 3 - k * 5, a + 5 - k * 0.5, b - 3 - k * 5);
    c.fillStyle = '#7a5532'; rect(a - 7, b - 33, 14, 3);
  }
}
/** Kirrung: Futtertrog mit Mais. */
export function drawKirrung(p: Spot) {
  const [a, b] = iso(p.x, p.y);
  shadow(a, b + 1, 10, 4, .2);
  c.fillStyle = '#7a5532'; poly(a - 9, b - 1, a + 9, b - 5, a + 9, b - 1, a - 9, b + 3);
  c.fillStyle = '#e2b53a'; el(a, b - 3, 6, 2);
}

/** Fahrzeug; driver zeichnet den Jäger auf bzw. in dem Fahrzeug (Quad, Geländewagen). */
function vehicle(kind: string, sx: number, sy: number, fx: number, now: number, moving: boolean, loadCol: string | null, driver?: () => void) {
  c.save(); c.translate(sx, sy); c.scale(fx * STIL.figur, STIL.figur);
  const sw = moving ? Math.sin(now / 110) * 3 : 0;
  const horse = (x: number) => {
    c.strokeStyle = '#3a2414'; c.lineWidth = 2.6;
    for (const [lx, i] of [[-9, 0], [-6, 1], [7, 0], [10, 1]]) ln(x + lx, -14, x + lx + (i ? sw : -sw), 0);
    c.fillStyle = '#7a5232'; el(x, -19, 13, 7); poly(x + 9, -22, x + 13, -24, x + 19, -35, x + 15, -37); el(x + 19, -35, 5, 3);
    c.fillStyle = '#3a2414'; poly(x + 9, -24, x + 15, -36, x + 12, -37, x + 7, -25); // Mähne
    c.strokeStyle = '#3a2414'; c.lineWidth = 2.4; ln(x - 13, -21, x - 16, -12 + sw * 0.3); // Schweif
    c.fillStyle = '#f2ece0'; el(x + 22.5, -35, 1.2, 1.4); // Blesse
  };
  const wheel = (x: number, r: number) => {
    c.strokeStyle = '#3a2616'; c.lineWidth = 2; ring(x, -r, r, r);
    c.lineWidth = 1; ln(x - r, -r, x + r, -r); ln(x, -2 * r, x, 0);
  };
  if (kind === 'pferd') {
    horse(0);
    c.fillStyle = '#6b4a2b'; rect(-8, -27, 12, 2.5); // Packsattel
    if (loadCol) { c.fillStyle = loadCol; el(-2, -29, 10, 5); } else { c.fillStyle = '#a07a4a'; rect(-8, -32, 12, 6); }
  } else if (kind === 'pferdekarren' || kind === 'pferdewagen') {
    const big = kind === 'pferdewagen', x0 = -36 - (big ? 8 : 0);
    c.fillStyle = '#8b6a45'; poly(x0, -16, -12, -18, -12, -8, x0, -6);
    c.fillStyle = '#6b4e30'; poly(x0, -16, -12, -18, -12, -15, x0, -13);
    if (big) { c.fillStyle = '#6b4e30'; rect(x0 + 2, -22, 2, 7); rect(-15, -24, 2, 7); }
    wheel(x0 + 6, 6); wheel(-17, 6);
    if (loadCol) { c.fillStyle = loadCol; el((x0 - 12) / 2, -20, 10, 5); }
    c.strokeStyle = '#4a3020'; c.lineWidth = 1.5; ln(-12, -12, -2, -16);
    horse(5);
  } else if (kind === 'quad') {
    c.fillStyle = '#2a2a2a'; el(-10, -4, 5, 5); el(9, -4, 5, 5);
    c.fillStyle = '#b8321f'; poly(-15, -8, 14, -8, 11, -15, -12, -15);
    c.fillStyle = '#8e2617'; poly(-15, -8, 14, -8, 14, -6, -15, -6);
    c.fillStyle = '#3a3a3a'; rect(-15, -18, 8, 3); // Gepäckträger
    if (loadCol) { c.fillStyle = loadCol; el(-11, -20, 6, 3.5); }
    if (driver) { c.save(); c.translate(-1, -9); driver(); c.restore(); }
    c.strokeStyle = '#2a2a2a'; c.lineWidth = 1.6; ln(8, -15, 10, -22); ln(8, -22, 12, -22); // Lenker
  } else if (kind === 'gelaende') {
    c.fillStyle = '#3f5a3a'; poly(-20, -8, 18, -8, 18, -20, 6, -20, 0, -30, -18, -30, -20, -20);
    c.fillStyle = '#334a30'; poly(-20, -8, 18, -8, 18, -11, -20, -11);
    c.fillStyle = '#a8c4d2'; poly(-15, -22, -2, -22, 2, -28, -15, -28);
    if (driver) { // Fahrer im Fenster
      c.save(); c.beginPath(); c.moveTo(-15, -22); c.lineTo(-2, -22); c.lineTo(2, -28); c.lineTo(-15, -28); c.closePath(); c.clip();
      c.translate(-8, -1); c.scale(0.9, 0.9); driver(); c.restore();
    }
    c.fillStyle = '#e8eef0'; rect(16, -17, 2, 2.5); // Scheinwerfer
    c.fillStyle = '#222'; el(-12, -6, 5, 5); el(10, -6, 5, 5);
    c.fillStyle = '#777'; el(-12, -6, 2, 2); el(10, -6, 2, 2);
    if (loadCol) { c.fillStyle = loadCol; el(-12, -32, 6, 3); }
  }
  c.restore();
}

/** Kleidung je Epoche (Waffen und Kopfbedeckung siehe figure()). */
const OUTFIT = [
  null,
  { coat: '#8a6038', belt: '#6f4a2a', legs: '#4a3020', lower: '#4a3020' },
  { coat: '#4f6b3a', belt: '#3b2a1c', legs: '#6b5236', lower: '#3e2f22' },
  { coat: '#7a3a2a', belt: '#2a1d12', legs: '#e6dcc4', lower: '#2a1d12' },
  { coat: '#55623f', belt: '#2a1d12', legs: '#6b5a3a', lower: '#d8cdb5' },
  { coat: '#4f5a45', belt: '#2a2a2a', legs: '#3a3a3a', lower: '#2a2a2a' },
];

/** Der Jäger selbst, Füße bei (0, 0). seated: Beine nach vorn (auf dem Quad, im Wagen). */
function figure(ep: number, step: number, seated: boolean, back: string | null, cd: number) {
  const o = OUTFIT[ep]!;
  // Rucksack bzw. Last auf dem Rücken
  if (back) { c.fillStyle = back; el(-6, -21, 6, 6); }
  else if (ep === 4) { c.fillStyle = '#7a5a38'; poly(-9, -23, -4, -23, -4, -13, -9, -14); }
  else if (ep === 2) { c.fillStyle = '#6b4a2b'; rect(-8, -24, 3, 12); c.strokeStyle = '#e8e0c8'; c.lineWidth = 1; for (let k = 0; k < 3; k++) ln(-7 + k, -24, -7 + k, -27); }
  // Beine: Oberschenkel und Unterschenkel (Stiefel, Gamaschen)
  c.lineWidth = 2.6;
  if (seated) { c.strokeStyle = o.legs; ln(-1, -10, 5, -9); ln(1, -10, 6, -9); c.strokeStyle = o.lower; ln(5, -9, 6, -3); ln(6, -9, 7, -3); }
  else {
    const l = -2 - step * 0.6, r = 2 + step * 0.6;
    c.strokeStyle = o.legs; ln(-2, -10, (l - 2) / 2, -5); ln(2, -10, (r + 2) / 2, -5);
    c.strokeStyle = o.lower; ln((l - 2) / 2, -5, l, 0); ln((r + 2) / 2, -5, r, 0);
  }
  // Rumpf
  if (ep === 3) { c.fillStyle = o.coat; poly(-5, -23, 5, -23, 8, -6, -8, -6); c.fillStyle = '#5e2c20'; poly(0, -23, 1.5, -23, 1.5, -6, 0, -6); }
  else { c.fillStyle = o.coat; poly(-5, -23, 5, -23, 7, -9, -7, -9); }
  c.fillStyle = o.belt; rect(-6, -14, 12, 2);
  if (ep === 1) { c.fillStyle = '#c9a675'; poly(-6, -24, 6, -24, 7, -18, 5, -16, 3, -18, 1, -16, -1, -18, -3, -16, -5, -18, -7, -16); } // Fellumhang
  if (ep === 3) { c.fillStyle = '#efe6d4'; el(1.5, -22, 2.2, 1.6); } // Halstuch
  if (ep === 4) { c.strokeStyle = '#3a2a1a'; c.lineWidth = 1; ln(-4, -23, 5, -12); } // Gewehrriemen
  if (ep === 5) { c.fillStyle = '#f07a1a'; poly(-5, -22.5, 5, -22.5, 6, -12, -6, -12); c.fillStyle = '#f4f0e0'; rect(-6, -17, 12, 1.3); } // Signalweste
  c.strokeStyle = STIL.haut; c.lineWidth = 2.2; ln(4, -20, 8, -15); // Arm
  // Waffe
  if (ep === 1) { if (cd < 0.9) { c.strokeStyle = '#6b4b2b'; c.lineWidth = 1.6; ln(-6, -4, 13, -38); c.fillStyle = '#9a958c'; poly(11, -36, 15, -35, 15, -42); } }
  else if (ep === 2) {
    c.strokeStyle = STIL.holz; c.lineWidth = 2; arcS(6, -19, 10, -1.25, 1.25);
    c.strokeStyle = '#e8e0c8'; c.lineWidth = 0.8; const t = cd > 0 ? 0 : 3; ln(9.2 - t, -28.5, 9.2 - t, -9.5);
  } else {
    c.strokeStyle = ep === 5 ? '#2a2a2a' : STIL.holzDunkel; c.lineWidth = 2.2; ln(-2, -13, 6, -16); // Schaft
    c.strokeStyle = ep === 3 ? '#4a4a4a' : '#2a2a2a'; c.lineWidth = 1.5; ln(6, -16, ep === 3 ? 24 : 20, ep === 3 ? -22.5 : -21); // Lauf
    if (ep === 5 && has('zielfernrohr')) { c.fillStyle = '#1a1a1a'; rect(7, -21, 7, 2.5); }
  }
  // Kopf
  c.fillStyle = STIL.haut; el(0, -27, 4.2, 4.2);
  if (ep === 1) { c.fillStyle = '#3a2616'; arcF(0, -28, 4.4, Math.PI, 0); el(-3, -25, 1.8, 4); c.fillStyle = '#b8402a'; rect(-4.4, -29.5, 8.8, 1.2); }
  else if (ep === 2) { c.fillStyle = '#3f5a30'; arcF(0, -28, 5, Math.PI * 0.9, Math.PI * 2.05); poly(-5, -28, -3, -22, -7, -23); }
  else if (ep === 3) { c.fillStyle = '#2a1d12'; poly(-8, -29, 8, -29, 0, -35); el(0, -29.5, 6, 1.6); }
  else if (ep === 4) { c.fillStyle = '#3e4a30'; rect(-4.5, -35, 9, 5); el(0, -30, 7, 1.6); c.strokeStyle = '#c9a65a'; c.lineWidth = 1; ln(3, -35, 5, -39); ln(3.6, -35, 6.5, -38); }
  else { c.fillStyle = '#f07a1a'; arcF(0, -28.5, 4.6, Math.PI, 0); rect(0, -29, 7, 1.5); }
}

export const drawHunter = (now: number) => outlined(() => hunter(now));
function hunter(now: number) {
  const s = G.s, h = s.h, ep = s.ep, [a, b] = iso(h.x, h.y), step = h.moving ? Math.sin(now / (s.pirsch ? 160 : 90)) * 3 : 0, tr = transport();
  const loadCol = s.carry.length ? SP[s.carry[0].sp].col : null;
  const riding = !s.pirsch && (tr === 'quad' || tr === 'gelaende');
  if (riding) {
    shadow(a, b, 20, 5, .24);
    const bob = h.moving ? Math.sin(now / 70) * 0.6 : 0;
    vehicle(tr, a, b - 2 - bob, h.fx, now, !!h.moving, loadCol, () => figure(ep, 0, true, null, h.cd));
  } else if (!s.pirsch && tr !== 'tragen' && tr !== 'schlitten' && tr !== 'karren') {
    // Pferd bzw. Gespann geht hinter dem Jäger, etwas versetzt, damit sich nichts überdeckt
    const off = tr === 'pferd' ? 18 : 30, dy = tr === 'pferd' ? 5 : 6;
    shadow(a - h.fx * off, b - dy, tr === 'pferd' ? 16 : 24, 4, .22);
    vehicle(tr, a - h.fx * off, b - dy - 2, h.fx, now, !!h.moving, loadCol);
    c.strokeStyle = '#4a3020'; c.lineWidth = 1;
    const head = a - h.fx * (off - (tr === 'pferd' ? 22 : 27) * STIL.figur);
    ln(head, b - dy - 36 * STIL.figur, a + 4 * h.fx, b - 17); // Führstrick
  } else if ((tr === 'schlitten' || tr === 'karren') && s.carry.length) {
    const sx = a - h.fx * 18, sy = b - 1;
    shadow(sx, sy + 2, 13, 3.5, .2);
    if (tr === 'karren') {
      c.fillStyle = '#8b6a45'; poly(sx - 12, sy - 10, sx + 12, sy - 14, sx + 12, sy - 4, sx - 12, sy);
      c.strokeStyle = '#4a3020'; c.lineWidth = 2; ring(sx, sy - 2, 5, 5);
      c.fillStyle = loadCol!; el(sx, sy - 14, 10, 5);
    } else {
      c.strokeStyle = STIL.holz; c.lineWidth = 2; ln(sx - 13, sy + 1, sx + 13, sy + 1); ln(sx + 13, sy + 1, sx + 16, sy - 3);
      c.fillStyle = '#8b6a45'; rect(sx - 11, sy - 4, 22, 4); c.fillStyle = loadCol!; el(sx, sy - 8, 10, 5);
    }
    c.strokeStyle = '#4a3020'; c.lineWidth = 1; ln(sx + 10 * h.fx, sy - 5, a, b - 12);
  }
  if (!riding) {
    const up = onStand() ? (standKind() === 'hochsitz' ? 34 : 30) : 0;
    if (!up) shadow(a, b, 7, 3, .25);
    const bob = h.moving ? Math.abs(Math.sin(now / (s.pirsch ? 160 : 90))) * 1.3 : 0;
    c.save(); c.translate(a, b - up - bob); c.scale(h.fx * STIL.figur, (s.pirsch ? 0.8 : 1) * STIL.figur);
    figure(ep, step, false, s.carry.length && (tr === 'tragen' || s.pirsch) ? loadCol : null, h.cd);
    c.restore();
  }
  if (!OL) { c.strokeStyle = 'rgba(255,240,200,.55)'; c.lineWidth = 1.5; ring(a, b, riding ? 16 : 10, riding ? 6 : 4.5); }
}

export const drawDog = (now: number) => outlined(() => dog(now));
function dog(now: number) {
  const dg = G.s.dog;
  if (!dg) return;
  const [a, b] = iso(dg.x, dg.y), sw = dg.moving ? Math.sin(now / 60) * 2.5 : 0;
  shadow(a, b, 7, 2.5, .2);
  const bob = dg.moving ? Math.abs(Math.sin(now / 60)) : 0;
  c.save(); c.translate(a, b - bob); c.scale((dg.fx || 1) * STIL.figur, STIL.figur);
  c.strokeStyle = '#4a3020'; c.lineWidth = 1.8; legs([-5, -3, 3, 5], -6, sw);
  c.fillStyle = '#8a5a30'; el(0, -8, 7, 3.5); c.fillStyle = '#efe6d4'; el(2, -7, 3, 2);
  c.fillStyle = '#8a5a30'; el(7, -12, 3.4, 2.6); poly(9, -12, 12, -10.5, 9, -10); c.fillStyle = '#5a3a20'; poly(5.5, -14, 7.5, -14, 6, -9);
  c.strokeStyle = '#8a5a30'; c.lineWidth = 1.8; ln(-6, -9, -10, -13 + Math.sin(now / 80) * 3);
  c.restore();
  if (dg.hurt) { c.fillStyle = '#b01e14'; rect(a - 1, b - 20, 2, 6); rect(a - 3, b - 18, 6, 2); }
  if (dg.bark && !OL) { c.fillStyle = '#fff6dd'; el(a + 10, b - 22, 13, 7); c.fillStyle = '#3a2616'; c.font = 'bold 9px sans-serif'; c.fillText('Wuff!', a + 1, b - 19); }
}

export const drawAnimal = (a: Animal, now: number, hover: boolean) => outlined(() => animal(a, now, hover));
function animal(a: Animal, now: number, hover: boolean) {
  const [a0, b0] = iso(a.x, a.y), sp = SP[a.sp];
  const moving = a.st === 'flee' || a.st === 'charge' || a.st === 'stalk' || ((a.st === 'graze' || a.st === 'roam') && a.wait <= 0);
  const sw = moving ? Math.sin(now / (a.st === 'flee' || a.st === 'charge' ? 55 : 140) + a.id) * 3 : 0;
  const lift = a.fly ? 20 + Math.sin(now / 130 + a.id) * 2 : 0;
  const big = STIL.figur * (a.sp === 'baer' ? 14 : a.sp === 'hirsch' ? 11 : a.sp === 'schwein' || a.sp === 'wolf' || a.sp === 'dam' ? 9 : a.sp === 'reh' || a.sp === 'mufflon' ? 8 : 6);
  shadow(a0, b0, big, 3, .22);
  const danger = a.st === 'stalk' || a.st === 'charge' || a.st === 'threat';
  if (sp.pred && !OL) { c.strokeStyle = danger ? 'rgba(220,40,20,.95)' : 'rgba(220,40,20,.5)'; c.lineWidth = 2; ring(a0, b0, big + 4, 5); }
  const wet = inWater(a);
  const bob = moving && !a.fly ? Math.abs(Math.sin(now / (a.st === 'flee' || a.st === 'charge' ? 55 : 140) + a.id)) * (a.st === 'flee' ? 1.6 : 0.8) : 0;
  c.save(); c.translate(a0, b0 - lift - bob);
  if (hover && !OL) { c.strokeStyle = 'rgba(255,240,200,.9)'; c.lineWidth = 1.5; ring(0, lift + bob, big + 3, 6); }
  c.scale(a.fx * STIL.figur, STIL.figur);
  if (wet) { c.beginPath(); c.rect(-30, -60, 60, 58); c.clip(); }
  c.strokeStyle = '#3a2414'; c.lineWidth = 2;
  const kl = KLEIN[a.sp]; if (kl) c.scale(kl, kl);
  switch (a.sp) {
    case 'hirsch': case 'reh': {
      const s = a.sp === 'reh' ? 0.75 : 1; c.scale(s, s);
      legs([-8, -5, 6, 9], -11, sw);
      c.fillStyle = sp.col; el(0, -15, 11, 5.5); poly(6, -18, 10, -20, 16, -29, 12, -31); el(16, -30, 4.6, 2.6);
      c.fillStyle = '#b98a60'; el(0, -12, 8, 2); c.fillStyle = '#eadcc4'; el(-10, -15, 2.4, 3); c.fillStyle = sp.col; poly(13, -32, 15, -36, 16, -32);
      if (a.m) {
        c.strokeStyle = '#e0cfa5'; c.lineWidth = 1.4;
        if (a.sp === 'hirsch') for (const o of [0, 3]) { ln(13 + o, -33, 10 + o, -43); ln(10 + o, -43, 7 + o, -50); ln(11 + o, -39, 15 + o, -42); ln(9 + o, -46, 12 + o, -50); }
        else for (const o of [0, 2.5]) { ln(14 + o, -33, 13 + o, -40); ln(13.5 + o, -37, 16 + o, -38); }
      }
      break;
    }
    case 'dam': {
      c.scale(0.85, 0.85); legs([-8, -5, 6, 9], -11, sw);
      c.fillStyle = sp.col; el(0, -15, 11, 5.5); poly(6, -18, 10, -20, 16, -29, 12, -31); el(16, -30, 4.6, 2.6);
      c.fillStyle = '#f2e6cc'; for (const [x, y] of [[-6, -17], [-2, -18], [2, -17], [-4, -14], [1, -14], [5, -16]]) el(x, y, 1.1, 0.9);
      c.fillStyle = '#f2e6cc'; el(-10, -15, 2.6, 3.2); c.fillStyle = '#2a1d12'; el(-11, -15, 0.8, 2.4);
      if (a.m) { c.fillStyle = '#e0cfa5'; for (const o of [0, 3]) { c.strokeStyle = '#e0cfa5'; c.lineWidth = 1.4; ln(13 + o, -33, 11 + o, -39); poly(9 + o, -39, 15 + o, -41, 16 + o, -47, 10 + o, -45); } }
      break;
    }
    case 'mufflon':
      c.scale(0.8, 0.8); legs([-7, -4, 5, 8], -10, sw);
      c.fillStyle = sp.col; el(0, -14, 10, 5.5); c.fillStyle = '#e8dcc4'; el(-2, -15, 3.5, 2.5); el(-9, -12, 2, 3);
      c.fillStyle = sp.col; poly(6, -16, 10, -18, 14, -24, 10, -25); el(14, -24, 4, 2.6); c.fillStyle = '#e8dcc4'; el(16.5, -23, 1.6, 1.3);
      if (a.m) { c.strokeStyle = '#b8a07a'; c.lineWidth = 2.6; arcS(11, -25, 4, -2.6, 1.6); }
      break;
    case 'hase':
      c.fillStyle = sp.col; el(0, -4, 5.5, 3.6); el(5, -6.5, 2.6, 2.2); c.fillStyle = '#f2ece0'; el(-5.5, -4.5, 1.8, 1.6);
      c.fillStyle = sp.col; poly(4, -8, 5, -14, 6.5, -8); poly(5.5, -8, 7.5, -13.5, 7.5, -8);
      c.fillStyle = '#2a1d12'; poly(4.6, -12.5, 5, -14, 5.6, -12.4); poly(6.8, -12.2, 7.5, -13.5, 7.5, -12); // dunkle Ohrspitzen
      c.fillStyle = '#1a1008'; el(6, -7, 0.6, 0.6);
      break;
    case 'waschbaer': {
      c.lineWidth = 1.6; c.strokeStyle = '#2a2420'; legs([-4, -2, 3, 5], -4, sw * 0.6);
      c.fillStyle = sp.col; el(0, -6.5, 7, 3.8);
      for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#2a2420' : '#b9b4ac'; el(-8 - k * 2.2, -7 - k * 0.7, 1.9, 2.1); } // Ringelschwanz
      c.fillStyle = sp.col; el(7.5, -8, 3.4, 2.8); poly(5.6, -10, 6.4, -13, 7.8, -10.3);
      c.fillStyle = '#f2eee6'; el(8.8, -7.4, 2.6, 1.9); poly(6.2, -10.6, 6.4, -12.2, 7.2, -10.7);
      c.fillStyle = '#2a2420'; el(8.4, -8.3, 2.6, 0.95); el(11.2, -7.2, 0.7, 0.6); // Maske, Nase
      break;
    }
    case 'marderhund':
      c.lineWidth = 1.8; c.strokeStyle = '#2a2420'; legs([-4, -2, 3, 5], -4, sw * 0.6);
      c.fillStyle = sp.col; el(0, -6.5, 7.5, 4); c.fillStyle = '#4a3f35'; el(-1, -9.2, 5.5, 1.6);
      c.fillStyle = sp.col; el(-8.5, -6, 3, 2); c.fillStyle = '#4a3f35'; el(-9, -7, 2.2, 0.9); // kurzer, buschiger Schwanz
      c.fillStyle = '#d8cdbd'; el(6.4, -6.4, 2.4, 2); // heller Backenbart
      c.fillStyle = sp.col; el(7.4, -8, 3.2, 2.6); poly(9, -8.8, 12, -7.6, 9, -6.8); poly(5.8, -9.8, 6.4, -12, 7.6, -10);
      c.fillStyle = '#2a2420'; el(8.4, -8.3, 1.7, 1.2); el(11.8, -7.6, 0.6, 0.55); // dunkler Augenfleck, Nase
      break;
    case 'schwein':
      legs([-6, -3, 4, 7], -5, sw * 0.7);
      c.fillStyle = sp.col; el(0, -8, 10, 6); c.fillStyle = '#2f241d'; el(-1, -12.5, 8, 2.4);
      c.fillStyle = sp.col; poly(7, -12, 15, -7, 15, -4, 7, -3); c.fillStyle = '#2b2019'; el(15, -5.5, 1.3, 1.9);
      c.fillStyle = sp.col; poly(8, -12, 10, -16, 11, -11); c.strokeStyle = '#e8dcc4'; c.lineWidth = 1; ln(13, -5, 14, -8);
      break;
    case 'biber':
      c.fillStyle = '#3b2a1c'; el(-9, -1.5, 4.5, 1.6); c.strokeStyle = '#2a1d12'; c.lineWidth = 0.6; ln(-12, -1.5, -6, -1.5);
      c.fillStyle = sp.col; el(0, -5, 7, 4.5); el(6, -6.5, 3.6, 3);
      c.fillStyle = '#e8a03a'; rect(8.4, -5.2, 1.4, 1.8); c.fillStyle = '#111'; el(7, -7.6, 0.7, 0.7);
      break;
    case 'fuchs':
      c.lineWidth = 1.6; c.strokeStyle = '#2a1a10'; legs([-4, -2, 3, 5], -5, sw * 0.8); // dunkle „Strümpfe“
      c.fillStyle = sp.col; poly(-6, -8, -12, -12, -17, -11, -15, -6.5, -7, -6); // buschige Lunte
      c.fillStyle = '#f2ece0'; el(-16.3, -9.6, 2, 1.8);
      c.fillStyle = sp.col; el(0, -7, 7, 3.2); c.fillStyle = '#f2ece0'; el(5, -6, 2.4, 1.8);
      c.fillStyle = sp.col; el(7, -9.5, 3.2, 2.6); poly(9, -10, 14, -8.6, 9, -8); poly(5.4, -11, 6.2, -15, 7.8, -11.2); poly(7.6, -11.2, 8.8, -15, 9.6, -11);
      c.fillStyle = '#f2ece0'; el(8.8, -8.3, 1.7, 0.9); c.fillStyle = '#2a1a10'; el(13.8, -8.6, 0.8, 0.7);
      break;
    case 'marder':
      c.lineWidth = 1.4; c.strokeStyle = '#2a1d12'; legs([-4, -2, 3, 5], -3.5, sw * 0.6);
      c.fillStyle = sp.col; el(0, -5, 8.5, 2.3); poly(-7, -5.5, -15, -7.5, -18, -5.8, -15, -3.8, -7, -4); // schlanker Körper, langer Schwanz
      c.fillStyle = '#e8c25a'; el(6.6, -4.4, 2.2, 1.5); // gelber Kehlfleck
      c.fillStyle = sp.col; el(8.8, -6.2, 2.6, 1.9); poly(10, -6.8, 12.6, -5.9, 10, -5.3); el(7.6, -8.2, 1, 1.1); el(9.4, -8.4, 1, 1.1);
      c.fillStyle = '#1a1008'; el(12.4, -6, 0.6, 0.55);
      break;
    case 'wolf':
      legs([-7, -4, 5, 8], -8, sw);
      c.fillStyle = sp.col; el(0, -11, 10, 4.5); c.fillStyle = '#5f5b54'; el(-1, -14, 7, 2);
      c.fillStyle = sp.col; poly(-9, -12, -16, -6, -14, -5, -8, -10); el(10, -14, 4, 3.2); poly(12, -14, 17, -12.5, 12, -11.5); poly(8, -16, 9, -21, 11, -16);
      c.fillStyle = '#d8d2c6'; el(5, -9, 3, 2); c.fillStyle = '#e8c84a'; el(11.5, -14.5, 0.8, 0.7);
      break;
    case 'baer':
      if (a.st === 'threat') {
        c.fillStyle = sp.col; el(0, -18, 8, 14); el(2, -34, 6, 5.5); poly(5, -35, 11, -33, 5, -31); el(-2, -38, 1.8, 1.8); el(5, -39, 1.8, 1.8);
        c.strokeStyle = sp.col; c.lineWidth = 4; ln(-5, -24, -11, -32); ln(5, -24, 11, -31);
      } else {
        c.lineWidth = 4; legs([-9, -5, 6, 10], -9, sw * 0.6);
        c.fillStyle = sp.col; el(0, -14, 14, 8); el(-2, -19, 8, 5); el(13, -14, 5, 4.2); poly(16, -14, 21, -12.5, 16, -11.5); el(11, -18, 1.8, 1.8);
        c.fillStyle = '#1a1008'; el(20.5, -12.8, 1, 1);
      }
      break;
    default: // Vögel
      if (a.fly) { const fl = Math.sin(now / 70 + a.id) * 9; c.fillStyle = '#8e8a80'; poly(-3, -7, 4, -7, 0, -7 - fl); }
      else { c.lineWidth = 1.4; c.strokeStyle = a.sp === 'taube' ? '#c05a6a' : '#d07a32'; if (!wet) legs([-1, 2], -3, sw * 0.5); }
      if (a.sp === 'fasan') {
        c.fillStyle = '#8a3a1e'; el(0, -5, 5.5, 3); c.fillStyle = '#2e5a3a'; el(4.5, -8, 2.2, 2); c.fillStyle = '#c8281e'; el(5.5, -8.3, 1, 0.9);
        c.fillStyle = '#f2f2f2'; rect(3.2, -6.6, 2.4, 0.8); c.fillStyle = '#e0b060'; poly(6.5, -8.3, 8, -7.8, 6.5, -7.4);
        c.strokeStyle = '#7a4a2a'; c.lineWidth = 1.6; ln(-4, -6, -13, -9);
      } else if (a.sp === 'taube') {
        c.fillStyle = sp.col; el(0, -5, 5, 3); c.fillStyle = '#b88a98'; el(2.4, -4.6, 2.4, 1.8); c.fillStyle = sp.col; el(4, -8, 2.2, 2); c.fillStyle = '#f2f2f2'; el(3, -6.5, 1.4, 1);
        c.fillStyle = '#e0a060'; poly(6, -8.5, 7.8, -8, 6, -7.5); c.fillStyle = '#6d7280'; poly(-4, -6, -8, -6, -4, -4);
      } else {
        const nil = a.sp === 'nilgans', neck = nil ? '#c9b49a' : '#5b5850';
        c.fillStyle = sp.col; el(0, -6, 7, 4); poly(-6, -7, -10, -9, -6, -4); c.fillStyle = nil ? '#e8dccb' : '#d8d4c8'; el(1, -4.5, 5, 2);
        c.strokeStyle = neck; c.lineWidth = 2.4; ln(4, -8, 8, -15); c.fillStyle = neck; el(8.6, -16, 2.4, 1.8);
        if (nil) { c.fillStyle = '#6b3a20'; el(8.4, -16.2, 1.1, 0.9); }
        c.fillStyle = nil ? '#e0a0a0' : '#e08a3a'; poly(10, -17, 13.5, -16, 10, -15.2);
      }
  }
  c.restore();
  const top = STIL.figur * (a.sp === 'baer' ? (a.st === 'threat' ? 54 : 36) : a.sp === 'hirsch' ? 44 : 30);
  if ((a.st === 'alert' || danger) && !OL) {
    const red = !!sp.pred;
    c.fillStyle = red ? '#c8431e' : '#fff6dd'; el(a0, b0 - top - lift, 5.5, 6.5);
    c.fillStyle = red ? '#fff6dd' : '#c8431e'; rect(a0 - 1, b0 - top - 5 - lift, 2, 6); rect(a0 - 1, b0 - top + 2.5 - lift, 2, 2);
  }
  if (a.wound) { c.fillStyle = '#b01e14'; el(a0, b0 - 18 - lift, 2, 2); }
}

function marker(a: number, b: number, now: number, col: string) {
  const j = Math.sin(now / 250) * 2; c.fillStyle = col; poly(a - 4, b - 24 + j, a + 4, b - 24 + j, a, b - 18 + j);
}
export const drawCarcass = (o: Carcass, now: number) => outlined(() => carcass(o, now));
function carcass(o: Carcass, now: number) {
  const [a, b] = iso(o.x, o.y), sp = SP[o.sp];
  const s = STIL.figur * (o.sp === 'baer' ? 1.3 : o.sp === 'hirsch' ? 1 : o.sp === 'schwein' || o.sp === 'wolf' || o.sp === 'dam' ? 0.85 : o.sp === 'reh' || o.sp === 'mufflon' ? 0.75 : 0.55);
  shadow(a, b + 1, 12 * s, 3.5 * s, .2); c.fillStyle = sp.col; el(a, b - 3 * s, 11 * s, 4 * s);
  c.strokeStyle = '#3a2414'; c.lineWidth = 1.6; ln(a - 4 * s, b - 1, a - 7 * s, b + 4 * s); ln(a + 3 * s, b - 1, a + 7 * s, b + 3 * s);
  if (o.m) { c.strokeStyle = '#e0cfa5'; c.lineWidth = 1.3; ln(a + 10 * s, b - 5, a + 16, b - 12); ln(a + 13, b - 8, a + 12, b - 13); }
  marker(a, b, now, '#fff3d0');
}
export function drawTrap(t: Trap, now: number) {
  const [a, b] = iso(t.x, t.y);
  if (has('kastenfalle')) { // Holzkasten mit hochgeklappter Falltür und dunkler Öffnung
    shadow(a + 1, b + 1, 11, 3.5, .2);
    c.fillStyle = '#7a5a38'; poly(a - 9, b - 2, a + 5, b - 7, a + 10, b - 2, a - 4, b + 3);
    c.fillStyle = '#9a7548'; poly(a - 9, b - 2, a - 9, b - 11, a + 5, b - 16, a + 5, b - 7);
    c.fillStyle = '#6b4e30'; poly(a + 5, b - 7, a + 5, b - 16, a + 10, b - 11, a + 10, b - 2);
    c.fillStyle = '#2a1d12'; poly(a + 6, b - 6, a + 6, b - 13, a + 9, b - 10.5, a + 9, b - 3.5); // Öffnung
    c.fillStyle = '#b08a58'; poly(a + 5, b - 16, a + 10, b - 11, a + 12, b - 19, a + 7, b - 24); // Klappe offen
    c.strokeStyle = '#4a3020'; c.lineWidth = 0.8; ln(a - 5, b - 12.5, a + 1, b - 15); ln(a - 5, b - 8, a + 1, b - 10.5); // Bretter
  } else { // Schlinge: gebogene Rute, Schnur, Schlaufe am Boden, zwei Pflöcke
    shadow(a + 3, b + 1, 8, 2.5, .15);
    c.strokeStyle = '#5a3b22'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(a - 6, b + 1); c.quadraticCurveTo(a - 6, b - 16, a + 6, b - 14); c.stroke(); // Rute
    c.strokeStyle = '#d8c49a'; c.lineWidth = 1; ln(a + 6, b - 14, a + 6, b - 3); // Schnur
    c.lineWidth = 1.3; c.beginPath(); c.ellipse(a + 6, b - 1, 4.5, 2, 0, 0, 7); c.stroke(); // Schlaufe
    c.strokeStyle = '#4a3020'; c.lineWidth = 1.6; ln(a + 1, b + 1, a + 1, b - 4); ln(a + 11, b - 1, a + 11, b - 6); // Pflöcke
  }
  if (t.c) { c.fillStyle = SP[t.c.sp].col; el(a + 6, b - 2, 4.5, 2.4); marker(a, b - 6, now, '#ffd36a'); }
}
