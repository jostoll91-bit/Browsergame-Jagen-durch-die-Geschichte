// Darstellung: flache Vektorgrafik, isometrisch, Licht von links oben (Regeln: ../../docs/stil.md). Keine Spiellogik.
import { FRUECHTE } from './daten.js';
import { B, DORF, FELD, FELDER, FELD_AN, GRAS, H, HOF, NR, STRASSE, T, WALD, WASSER, WEG, WEIDE, WEIDE_R, hash, ix } from './karte.js';
import * as K from './kern.js';

export const KB = 64, KH = 32;
export const sicht = { w: 1, h: 1, dpr: 1, zoom: 1, x: 0, y: 0, ruhig: false };
let c, OL = false, sea = 1, jetzt = 0;
export const init = ctx => { c = ctx; };
export const iso = (x, y, z = 0) => [(x - y) * KB / 2, (x + y) * KH / 2 - z];
export const zuKachel = (px, py) => {
  const a = ((px - sicht.w / 2) / sicht.zoom + sicht.x) / (KB / 2), b = ((py - sicht.h / 2) / sicht.zoom + sicht.y) / (KH / 2);
  return [Math.floor((a + b) / 2), Math.floor((b - a) / 2)];
};
export const zuBild = (x, y, z = 0) => { const [a, b] = iso(x, y, z); return [(a - sicht.x) * sicht.zoom + sicht.w / 2, (b - sicht.y) * sicht.zoom + sicht.h / 2]; };
export function klemme() { sicht.x = Math.max(-H * 26, Math.min(B * 26, sicht.x)); sicht.y = Math.max(60, Math.min((B + H) * 15, sicht.y)); }
export function zentriere(x, y) { [sicht.x, sicht.y] = iso(x, y); klemme(); }
export function zoome(px, py, f) {
  const wx = (px - sicht.w / 2) / sicht.zoom + sicht.x, wy = (py - sicht.h / 2) / sicht.zoom + sicht.y;
  sicht.zoom = Math.max(0.35, Math.min(2.4, sicht.zoom * f));
  sicht.x = wx - (px - sicht.w / 2) / sicht.zoom; sicht.y = wy - (py - sicht.h / 2) / sicht.zoom; klemme();
}
const zuSehen = (a, b, m = 90) => { const x = (a - sicht.x) * sicht.zoom + sicht.w / 2, y = (b - sicht.y) * sicht.zoom + sicht.h / 2, z = sicht.zoom; return x > -m * z && x < sicht.w + m * z && y > -m * z && y < sicht.h + m * 1.4 * z; };

// ---------------- Werkzeuge ----------------
const PAL = [ // Frühling, Sommer, Herbst, Winter
  { gras: '#8fbf57', wiese: '#a4cb62', wald: '#6a9f49', wasser: '#4b93b8', weg: '#c3a878', himmel: '#cfe6e4', laub: ['#79b04a', '#8cbd55', '#689f42'], nadel: '#35713a' },
  { gras: '#80b049', wiese: '#94bb50', wald: '#588c3c', wasser: '#3f86ab', weg: '#c9ae7c', himmel: '#c8e2e6', laub: ['#558f38', '#649c42', '#497f31'], nadel: '#2d6433' },
  { gras: '#a3a552', wiese: '#b5ab58', wald: '#8a8a40', wasser: '#4a7f98', weg: '#b89a6c', himmel: '#ead9c0', laub: ['#cf7f2f', '#dca23a', '#b05c2b'], nadel: '#315f33' },
  { gras: '#e7eef0', wiese: '#dee8eb', wald: '#d3dfe3', wasser: '#a9cad8', weg: '#d8d6cd', himmel: '#d5e0e8', laub: ['#7f6f60', '#7f6f60', '#7f6f60'], nadel: '#325a3e' },
];
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mischCache = new Map();
export function misch(a, b, t) {
  t = Math.round(Math.max(0, Math.min(1, t)) * 32) / 32; const k = a + b + t; let r = mischCache.get(k);
  if (!r) { const x = hx(a), y = hx(b); r = '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); if (mischCache.size > 6000) mischCache.clear(); mischCache.set(k, r); }
  return r;
}
const dunkel = (f, t = 0.2) => misch(f, '#1a1410', t), hell = (f, t = 0.15) => misch(f, '#fff8dc', t);
const KONTUR = 'rgba(38,26,18,.55)';
function vieleck(f, ...p) { c.fillStyle = f; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); if (OL) { c.strokeStyle = KONTUR; c.lineWidth = 0.8; c.lineJoin = 'round'; c.stroke(); } }
function kreis(f, x, y, rx, ry = rx) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
function linie(f, b, ...p) { c.strokeStyle = f; c.lineWidth = b; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }
function raute(f, a, b, e = 0.5) { c.fillStyle = f; c.beginPath(); c.moveTo(a, b - e); c.lineTo(a + 32 + e * 2, b + 16); c.lineTo(a, b + 32 + e); c.lineTo(a - 32 - e * 2, b + 16); c.closePath(); c.fill(); }
/** Quader in Weltkoordinaten: Oberseite, linke und rechte Seite. */
function quader(x0, y0, x1, y1, z0, z1, f, oben) {
  const L = iso(x0, y1, z0), V = iso(x1, y1, z0), R = iso(x1, y0, z0), h = z1 - z0, O = iso(x0, y0, z1);
  vieleck(misch(f, '#1a1410', 0.1), L[0], L[1], V[0], V[1], V[0], V[1] - h, L[0], L[1] - h);
  vieleck(misch(f, '#1a1410', 0.28), V[0], V[1], R[0], R[1], R[0], R[1] - h, V[0], V[1] - h);
  vieleck(oben || hell(f, 0.14), O[0], O[1], R[0], R[1] - h, V[0], V[1] - h, L[0], L[1] - h);
}
function schatten(x, y, b, t, h = 8) { // flacher Schlagschatten nach rechts unten
  const o = h / 40, p = [iso(x, y + t), iso(x + b, y + t), iso(x + b, y), iso(x + b + o, y + o * 0.2), iso(x + b + o, y + t + o * 0.3), iso(x + o * 0.4, y + t + o * 0.3)];
  c.fillStyle = 'rgba(25,30,20,.18)'; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.fill();
}
function haus(x, y, w, d, h, rh, wand, dach, o = {}) {
  schatten(x, y, w, d, h + rh);
  const A = iso(x, y + d), V = iso(x + w, y + d), C = iso(x + w, y);
  vieleck(wand, A[0], A[1], V[0], V[1], V[0], V[1] - h, A[0], A[1] - h);
  vieleck(dunkel(wand, 0.18), V[0], V[1], C[0], C[1], C[0], C[1] - h, ...iso(x + w, y + d / 2, h + rh), V[0], V[1] - h);
  const wandPunkt = (u, z) => iso(x + w * u, y + d, z), feld = (f, u0, u1, z0, z1) => vieleck(f, ...wandPunkt(u0, z0), ...wandPunkt(u1, z0), ...wandPunkt(u1, z1), ...wandPunkt(u0, z1));
  if (o.tore) for (let i = 0; i < o.tore; i++) { const u = (i + 0.14) / o.tore, v = (i + 0.86) / o.tore; feld(o.torFarbe || '#5b6b62', u, v, 0, h * 0.8); for (let z = 1; z < 4; z++) linie('rgba(0,0,0,.18)', 0.8, ...wandPunkt(u, h * 0.2 * z), ...wandPunkt(v, h * 0.2 * z)); }
  else {
    feld('#6d4a30', 0.44, 0.56, 0, h * 0.62);
    for (const u of [0.1, 0.27, 0.66, 0.83]) { feld('#f6f2e4', u - 0.015, u + 0.115, h * 0.36, h * 0.78); feld(o.licht ? '#ffd779' : '#5b7f92', u, u + 0.1, h * 0.41, h * 0.73); }
  }
  const g = 0.13, R0 = iso(x - g, y + d / 2, h + rh), R1 = iso(x + w + g, y + d / 2, h + rh), E0 = iso(x - g, y + d + 0.16, h - 2), E1 = iso(x + w + g, y + d + 0.16, h - 2), F0 = iso(x - g, y - 0.16, h - 2), F1 = iso(x + w + g, y - 0.16, h - 2);
  const df = sea === 3 && !o.solar ? misch(dach, '#f3f8fa', 0.8) : dach;
  vieleck(dunkel(df, 0.16), ...F0, ...F1, ...R1, ...R0); vieleck(df, ...E0, ...E1, ...R1, ...R0);
  const auf = (u, v) => [E0[0] + (E1[0] - E0[0]) * u + (R0[0] - E0[0]) * v, E0[1] + (E1[1] - E0[1]) * u + (R0[1] - E0[1]) * v];
  if (o.solar) for (let i = 0; i < o.solar; i++) for (let j = 0; j < 2; j++) { const u = 0.06 + i * 0.88 / o.solar, v = 0.12 + j * 0.42, b = 0.8 / o.solar; vieleck('#23426b', ...auf(u, v), ...auf(u + b, v), ...auf(u + b, v + 0.36), ...auf(u, v + 0.36)); linie('rgba(190,220,245,.5)', 0.7, ...auf(u + b / 2, v), ...auf(u + b / 2, v + 0.36)); }
  else for (let i = 1; i < 4; i++) linie('rgba(40,20,10,.13)', 0.8, ...auf(0, i / 4), ...auf(1, i / 4));
  if (o.kamin) { const k = iso(x + w * 0.75, y + d * 0.4, h + rh); vieleck(dunkel(wand, 0.3), k[0] - 2.5, k[1] + 5, k[0] + 2.5, k[1] + 5, k[0] + 2.5, k[1] - 7, k[0] - 2.5, k[1] - 7); if (sea !== 1) for (let i = 0; i < 4; i++) { const t = (jetzt / 2600 + i / 4) % 1; kreis(`rgba(235,238,238,${0.45 * (1 - t)})`, k[0] + t * 13, k[1] - 9 - t * 26, 2 + t * 5); } }
}

// ---------------- Natur ----------------
const baeume = [];
for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) {
  const t = T[ix(x, y)], h = hash(x, y, 1);
  if (t === WALD) for (let i = 0; i < (h < 0.55 ? 2 : 1); i++) baeume.push({ x: x + 0.2 + hash(x, y, 5 + i) * 0.6, y: y + 0.2 + hash(x, y, 8 + i) * 0.6, s: 0.85 + hash(x, y, 11 + i) * 0.5, nadel: hash(x, y, 14 + i) < 0.5, v: hash(x, y, 17 + i) });
  else if (t === GRAS && h < 0.12) baeume.push({ x: x + 0.5, y: y + 0.5, s: h < 0.06 ? 0.7 + h * 5 : 0.6, busch: h >= 0.06, v: hash(x, y, 20) });
  else if (t === DORF && h < 0.25) baeume.push({ x: x + 0.15, y: y + 0.8, s: 0.6 + h, v: hash(x, y, 20) });
}
for (const [x, y] of [[17.25, 17.15], [23.7, 20.3], [23.6, 22.7], [15.6, 19.5], [15.5, 11.4], [17.4, 13.5]]) baeume.push({ x, y, s: 1, v: hash(x | 0, y | 0, 3) });
function baum(t, P) {
  const [a, b] = iso(t.x, t.y), s = t.s, w = sicht.ruhig ? 0 : Math.sin(jetzt / 1500 + t.x + t.y * 0.6) * 1.1 * s;
  if (t.busch) { kreis('rgba(25,30,20,.16)', a + 3, b, 9 * s, 3.5 * s); const f = sea === 3 ? '#c4d0d4' : P.laub[(t.v * 3) | 0]; kreis(dunkel(f, 0.12), a, b - 5 * s, 9 * s, 7 * s); kreis(f, a - 1.5 * s, b - 7 * s, 7 * s, 5 * s); return; }
  kreis('rgba(25,30,20,.18)', a + 7 * s, b + 2, 13 * s, 5 * s);
  vieleck('#6b4a30', a - 1.8 * s, b, a + 1.8 * s, b, a + 1.2 * s, b - 14 * s, a - 1.2 * s, b - 14 * s);
  if (t.nadel) for (let i = 0; i < 3; i++) { const y = b - (7 + i * 10) * s, r = (13 - i * 3.3) * s, o = w * (i + 1) / 3, f = sea === 3 ? misch(P.nadel, '#f3f8fa', 0.35) : P.nadel; vieleck(hell(f, 0.1), a - r + o, y, a + o, y + 2 * s, a + o * 1.3, y - 18 * s); vieleck(dunkel(f, 0.14), a + o, y + 2 * s, a + r + o, y, a + o * 1.3, y - 18 * s); }
  else if (sea === 3) { for (const [dx, dy] of [[-8, 27], [7, 29], [0, 34], [-4, 20], [9, 22]]) linie('#7b6a5a', 1.5 * s, a, b - 13 * s, a + dx * s + w, b - dy * s); }
  else { const f = P.laub[(t.v * 3) | 0], x = a + w; kreis(dunkel(f, 0.16), x + 3 * s, b - 20 * s, 13 * s, 10 * s); kreis(f, x - 3 * s, b - 23 * s, 12 * s, 10 * s); kreis(f, x + 2 * s, b - 30 * s, 9 * s, 8 * s); kreis(hell(f, 0.18), x - 4 * s, b - 29 * s, 6 * s, 5 * s); }
}
function windrad(x, y, ph) {
  const [a, b] = iso(x, y), w = sicht.ruhig ? ph : jetzt / 1400 + ph, h = 118;
  kreis('rgba(25,30,20,.16)', a + 14, b + 4, 20, 5);
  vieleck('#f4f6f5', a - 3, b, a + 3, b, a + 1.4, b - h, a - 1.4, b - h); vieleck('#d5dcdc', a, b, a + 3, b, a + 1.4, b - h, a, b - h);
  for (let i = 0; i < 3; i++) { const r = w + i * Math.PI * 2 / 3, u = Math.cos(r), v = Math.sin(r); vieleck('#ffffff', a - v * 2, b - h + u * 2, a + u * 46, b - h + v * 46, a + v * 2.4, b - h - u * 2.4); }
  kreis('#c9d2d2', a, b - h, 3.2);
}

// ---------------- Felder ----------------
const HOEHE = { weizen: 10, gerste: 9, raps: 12, mais: 22, bohne: 9, klee: 5 };
/** Sichtbares Wachstum: Winterfrüchte bleiben bis zum Frühling klein. */
function bild(f, g) {
  const k = FRUECHTE[f.frucht]; let h;
  if (f.frucht === 'klee') h = 0.25 + 0.75 * g; else if (k.winter) h = g < 0.5 ? 0.04 + g * 0.24 : 0.16 + Math.min(1, (g - 0.5) / 0.33) * 0.84; else h = 0.03 + Math.min(1, g / 0.65) * 0.97;
  return { h: HOEHE[f.frucht] * h, reife: f.frucht === 'klee' ? 0 : Math.max(0, Math.min(1, (g - 0.84) / 0.15)) };
}
const GRUEN = { weizen: '#6da544', gerste: '#85b254', raps: '#6f9f47', mais: '#4d8c38', bohne: '#6c9c50', klee: '#62a845' };
const ERDE = '#8b6444', STOPPEL = '#cdb16b';
function fremd(f, s) { // Felder der Nachbarn bekommen ein glaubwürdiges Aussehen
  const k = ['weizen', 'mais', 'gerste', 'raps'][FELDER.findIndex(x => x.id === f.id) % 4], d = K.jahrTag(s.t), q = FRUECHTE[k], l = q.reif - q.a + (q.winter ? 360 : 0), g = ((d - q.a + 360) % 360) / l;
  return { frucht: k, g: g <= 1 ? g : -1 };
}
function feldKachel(s, f, x, y, objekte, P) {
  const i = NR[ix(x, y)], [a, b] = iso(x, y), tag = K.jahrTag(s.t), fertig = i < f.erledigt - 0.5, laengs = FELDER.find(q => q.id === f.id).r, quer = laengs[2] < laengs[3];
  let frucht = f.frucht, g = K.wuchs(s, f), art = 'wuchs';
  if (!f.besitz) { const n = fremd(f, s); frucht = n.frucht; g = n.g; if (g < 0) art = 'stoppel'; }
  else if (f.stufe === 'stoppel') art = fertig ? 'erde' : 'stoppel';
  else if (f.stufe === 'bereit') { art = fertig ? 'saat' : 'erde'; }
  else if (f.stufe === 'reif' && fertig) art = 'stoppel';
  else if (f.frucht === 'klee' && fertig) g = 0.05;
  const v = hash(x, y, 2) * 0.1, winter = K.schnee(s), nass = s.regen ? 0.12 : 0;
  const rillen = (farbe, n, br = 1) => { for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; if (quer) linie(farbe, br, ...iso(x + t, y), ...iso(x + t, y + 1)); else linie(farbe, br, ...iso(x, y + t), ...iso(x + 1, y + t)); } };
  if (art === 'erde' || art === 'saat') {
    raute(misch(misch(ERDE, '#4a3020', v + nass), '#eef3f4', winter ? 0.6 : 0), a, b);
    if (sicht.zoom > 0.5) { rillen(winter ? 'rgba(90,70,60,.3)' : 'rgba(50,30,18,.38)', art === 'saat' ? 6 : 4, art === 'saat' ? 0.9 : 1.8); if (art === 'saat') rillen('rgba(215,185,135,.25)', 3, 0.8); }
    return;
  }
  if (art === 'stoppel') {
    raute(misch(misch(STOPPEL, '#8f7a45', v * 2 + nass + Math.min(0.4, Math.max(0, s.t - f.abgeerntet - 20) / 150)), '#eef3f4', winter ? 0.65 : 0), a, b);
    if (sicht.zoom > 0.5) rillen('rgba(110,85,35,.35)', 5, 0.9);
    if (f.besitz && i % 5 === 2 && s.t - f.abgeerntet < 30 && f.stufe === 'stoppel' && !fertig && f.vor[0] !== 'klee') objekte.push([x + y + 1, () => { const [u, w] = iso(x + 0.5, y + 0.5); kreis('rgba(25,30,20,.2)', u + 3, w + 2, 8, 3.5); kreis('#d9b75c', u + 2, w - 4, 6, 6); kreis('#ecd183', u - 2, w - 4, 5.4, 6); linie('#b8923d', 0.9, u - 5, w - 4, u + 1, w - 4); }]);
    return;
  }
  const { h, reife } = bild({ frucht }, g), q = FRUECHTE[frucht], bluete = frucht === 'raps' && tag > 100 && tag < 146 ? Math.min(1, (tag - 100) / 8, (146 - tag) / 8) : 0;
  let farbe = misch(misch(GRUEN[frucht], '#3d7a30', v * 2), q.farbe, reife); if (bluete) farbe = misch(farbe, '#f5d922', bluete); if (frucht === 'raps' && reife) farbe = misch(farbe, '#b98f4a', reife * 0.7);
  if (!f.besitz) farbe = misch(farbe, '#9a9a86', 0.22);
  if (winter) farbe = misch(farbe, '#eef4f5', 0.5); if (s.regen) farbe = dunkel(farbe, 0.07);
  if (h < 3) { // junge Saat: Reihen auf Erde
    raute(winter ? '#e2e8e8' : misch(misch(ERDE, '#4a3020', v + nass), farbe, frucht === 'klee' ? 0.85 : 0.12 + h * 0.16), a, b);
    if (sicht.zoom > 0.5) rillen(farbe, 5, 0.7 + h * 0.8);
    return;
  }
  objekte.push([x + y + 1, () => {
    const w = sicht.ruhig ? 0 : Math.sin(jetzt / 900 - x * 0.9 + y * 0.5) * 0.5 + 0.5, L = iso(x, y + 1), V = iso(x + 1, y + 1), R = iso(x + 1, y);
    vieleck(dunkel(farbe, 0.2), L[0] - 1, L[1], V[0], V[1] + 0.5, V[0], V[1] - h, L[0] - 1, L[1] - h);
    vieleck(dunkel(farbe, 0.34), V[0], V[1] + 0.5, R[0] + 1, R[1], R[0] + 1, R[1] - h, V[0], V[1] - h);
    raute(misch(farbe, '#fff6c8', w * (0.06 + reife * 0.12)), a, b - h);
    if (sicht.zoom > 0.5) {
      c.save(); c.translate(0, -h); rillen(dunkel(farbe, 0.16), frucht === 'mais' ? 3 : 5, frucht === 'mais' ? 2 : 1); c.restore();
      if (frucht === 'mais' || frucht === 'bohne') for (let k = 0; k < 5; k++) { const [u, z] = iso(x + hash(x, y, k + 30), y + hash(x, y, k + 40), h); linie(hell(farbe, 0.25), 1.2, u, z + 2, u + (w - 0.5), z - 4); }
      if (bluete || frucht === 'klee') for (let k = 0; k < 6; k++) { const [u, z] = iso(x + hash(x, y, k + 30), y + hash(x, y, k + 40), h); kreis(bluete ? '#fff08a' : '#e6b7d2', u, z - 1, 1.3, 1); }
    }
  }]);
}

// ---------------- Maschinen: aus Bausteinen zusammengesetzt ----------------
const GERAET = { grubber: '#2f6fb0', saat: '#3b8a57', streuer: '#e0862b', maeher: '#5c9b3a' };
/** m: Stelle x/y (Kachelmitte), Richtung rx/ry, Traktor- und Gerätedaten. */
function fahrzeug(m, trak, ger, arbeitet) {
  const X = m.x + 0.5, Y = m.y + 0.5, dx = m.rx || 0, dy = m.rx ? 0 : (m.ry || 1), gr = trak.gr, wackel = arbeitet && !sicht.ruhig ? Math.sin(jetzt / 70) * 0.5 : 0, teile = [];
  const welt = (f, q) => [X + (f * dx - q * dy) * gr, Y + (f * dy + q * dx) * gr];
  const kasten = (f0, f1, q0, q1, z0, z1, farbe, oben) => { const [ax, ay] = welt(f0, q0), [bx, by] = welt(f1, q1), l = [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)]; teile.push([(l[0] + l[1] + l[2] + l[3]) / 2 + z0 * 0.012, () => quader(...l, z0 * gr + wackel, z1 * gr + wackel, farbe, oben)]); };
  const rad = (f, q, r) => { const [ax, ay] = welt(f, q), sx = (dx - dy) * 32, sy = (dx + dy) * 16; teile.push([ax + ay + 0.01, () => { for (const o of [-0.03, 0.03]) { const [ux, uy] = welt(f, q + o), [u, v] = iso(ux, uy, r * gr); c.save(); c.translate(u, v); c.transform(sx / 36, sy / 36, 0, 1, 0, 0); kreis('#26221f', 0, 0, r * gr); kreis('#e6c34a', 0, 0, r * gr * 0.48); c.restore(); } }]); };
  kreis('rgba(25,30,20,.22)', ...iso(X + 0.1, Y + 0.1), 24 * gr, 11 * gr);
  if (trak.art === 'drescher') {
    for (const q of [-0.23, 0.23]) { rad(0.14, q, 8.5); rad(-0.3, q, 5); }
    kasten(-0.46, 0.16, -0.2, 0.2, 7, 22, trak.farbe); kasten(-0.36, 0.02, -0.17, 0.17, 22, 26, '#d8b13e', '#e6c665');
    kasten(0.16, 0.36, -0.17, 0.17, 9, 25, '#9fc9d6'); kasten(0.14, 0.38, -0.19, 0.19, 25, 27, '#f3f4ee');
    kasten(0.36, 0.48, -0.07, 0.07, 5, 10, '#d8b13e'); kasten(0.48, 0.62, -0.52, 0.52, 2, 8, '#c93a28');
    kasten(-0.3, -0.24, 0.2, arbeitet ? 0.24 : 0.24, 20, 28, trak.farbe);
  } else {
    for (const q of [-0.19, 0.19]) { rad(-0.17, q, 8.5); rad(0.24, q, 5.4); }
    kasten(-0.3, 0.36, -0.09, 0.09, 6, 9, '#3a3a3a'); kasten(0.02, 0.38, -0.1, 0.1, 9, 16, trak.farbe); kasten(-0.26, 0.03, -0.13, 0.13, 9, 23, '#9fc9d6'); kasten(-0.28, 0.05, -0.15, 0.15, 23, 25.5, trak.farbe); kasten(0.18, 0.21, 0.05, 0.08, 16, 23, '#4a4a4a');
    if (ger) {
      const f = GERAET[ger.art], b = ger.br / 2 / gr;
      if (ger.art === 'maeher') { kasten(-1.02, -0.42, -0.19, 0.19, 6, arbeitet ? 21 : 19, f, '#8fb84a'); for (const q of [-0.2, 0.2]) rad(-0.75, q, 5.5); }
      else if (ger.art === 'streuer') { kasten(-0.58, -0.34, -0.17, 0.17, 7, 18, f, '#f5f0e2'); kasten(-0.62, -0.56, -b, b, 5, 7, '#8a8f8c'); }
      else { kasten(-0.42, -0.3, -0.05, 0.05, 6, 8, '#6a6a6a'); kasten(-0.6, -0.42, -b, b, 3, 6, f); if (ger.art === 'saat') kasten(-0.56, -0.42, -b * 0.85, b * 0.85, 6, 15, f, '#dcc48a'); else kasten(-0.72, -0.64, -b, b, 1, 4, '#55565a'); }
    }
  }
  OL = true; teile.sort((p, q) => p[0] - q[0]); for (const t of teile) t[1](); OL = false;
  if (!arbeitet || sicht.ruhig) return;
  const [a, b] = iso(X - dx * 0.7, Y - dy * 0.7), ku = trak.art === 'drescher' ? '225,200,140' : ger?.art === 'streuer' ? '255,255,255' : '165,135,100';
  for (let i = 0; i < 7; i++) { const t = (jetzt / 900 + i / 7) % 1, z = hash(i, m.id || 1) - 0.5; kreis(`rgba(${ku},${0.4 * (1 - t)})`, a - (dx - dy) * t * 16 + z * 30 * (0.4 + t), b - (dx + dy) * t * 8 - t * 12 + z * 8, 1.8 + t * (ger?.art === 'streuer' ? 1 : 6)); }
  if (ger?.art === 'grubber') for (let i = 0; i < 4; i++) { const r = jetzt / 700 + i * 1.7, [u, v] = iso(X - dx * 1.3 + Math.cos(r) * 0.7, Y - dy * 1.3 + Math.sin(r * 0.8) * 0.7, 26 + Math.sin(r * 1.3) * 9), fl = Math.sin(jetzt / 90 + i) * 2.5; linie('#ffffff', 1.5, u - 5, v - fl, u, v, u + 5, v - fl); }
}
function kuh(x, y, i) {
  const [a, b] = iso(x, y), f = i % 2 ? '#f5f1ea' : '#7a4a30', r = hash(i, 4) < 0.5 ? -1 : 1, kopf = sicht.ruhig ? 0 : Math.max(0, Math.sin(jetzt / 1700 + i * 2)) * 4;
  c.save(); c.translate(a, b); c.scale(r, 1); kreis('rgba(25,30,20,.18)', 0, 0, 9, 3.4);
  for (const u of [-5, -3, 3, 5]) linie(dunkel(f, 0.3), 1.4, u, -4, u, 0); kreis(f, 0, -7, 7.6, 4.2); if (i % 2) { kreis('#2e2622', -2, -8, 2.8, 2); kreis('#2e2622', 4, -6, 1.8, 1.6); }
  kreis(f, 8.4, -9 + kopf, 2.8, 2.3); kreis('#e0aaa0', 10.4, -8.3 + kopf, 1.2); c.restore();
}

// ---------------- Hof und Dorf ----------------
function silo(x, y, r, h) { const [a, b] = iso(x, y), R = r * 45; kreis('rgba(25,30,20,.18)', a + 8, b + 3, R * 1.3, R * 0.7); vieleck('#c9d0d0', a - R, b, a - R, b - h, a, b - h, a, b + R * 0.5); vieleck('#aab4b5', a, b + R * 0.5, a, b - h, a + R, b - h, a + R, b); kreis('#b9c2c3', a, b, R, R * 0.5); vieleck('#c9d0d0', a - R, b, a - R, b - h, a - R * 0.2, b - h, a - R * 0.2, b + R * 0.45); for (let z = 8; z < h; z += 9) { c.strokeStyle = 'rgba(60,70,70,.22)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(a, b - z, R, R * 0.5, 0, 0, Math.PI); c.stroke(); } vieleck('#e8ecea', a - R, b - h, a + R, b - h, a, b - h - R * 0.8); vieleck('#c3cccc', a, b - h + R * 0.4, a + R, b - h, a, b - h - R * 0.8); }
/** Autos auf der Landstraße, rein dekorativ. */
function verkehr(o) {
  if (sicht.ruhig) return;
  [['#e9e4d6', 5200, 0, 1], ['#3f7fb3', 7900, 1, -1], ['#d9a02c', 9700, 0, -1], ['#8b4f8f', 12800, 1, 1]].forEach(([f, tempo, quer, r], i) => {
    const u = ((jetzt / tempo * 4 + i * 11) % (H + 14)) - 7, p = r > 0 ? u : H - 1 - u; if (p < 0 || p > H - 1) return;
    const v = 16 + (r > 0 === !quer ? 0.7 : 0.3), x = quer ? p : v, y = quer ? v : p, l = 0.2, b = 0.09, dx = quer ? l : b, dy = quer ? b : l;
    o.push([x + y, () => { const [a, z] = iso(x, y); kreis('rgba(25,30,20,.22)', a + 2, z + 1, 11, 5); OL = true; quader(x - dx, y - dy, x + dx, y + dy, 2, 6, f); quader(x - dx * 0.55, y - dy * 0.75, x + dx * 0.5, y + dy * 0.75, 6, 10, '#7fa3b2', f); OL = false; }]);
  });
}
function hof(s, o) {
  const g = s.gebaeude, abend = sea === 3, x = 17, y = 17;
  const setze = (hx, hy, w, d, f) => o.push([hx + hy + (w + d) / 2, f]);
  setze(18, 17.15, 1.9, 1.05, () => haus(18, 17.15, 1.9, 1.05, 17, 17, '#f4ecd8', '#b9472f', { kamin: true, licht: abend, solar: g.solar > 1 ? 5 : 0 }));
  setze(20.6, 17.15, 2.7, 1.2, () => haus(20.6, 17.15, 2.7, 1.2, 19, 13, '#a9bfae', '#6f8791', { tore: 3, torFarbe: '#3f5b4c', solar: g.solar ? 8 : 0 }));
  if (g.lager) for (let i = 0; i < g.lager * 2; i++) { const sx = 18.15 + (i % 3) * 0.72, sy = 19.0 + Math.floor(i / 3) * 0.6; o.push([sx + sy, () => silo(sx, sy, 0.27, 30 + g.lager * 6)]); }
  if (g.stall) setze(21.9, 19.1, 1.9, 1 + g.stall * 0.55, () => haus(21.9, 19.1, 1.9, 1 + g.stall * 0.55, 13, 12, '#d9c3a0', '#8c4a35', { tore: 2, torFarbe: '#5a4030' }));
  if (g.werkstatt) setze(17.2, 21.95, 1.9, 0.85, () => haus(17.2, 21.95, 1.9, 0.85, 14, 9, '#c7ccd0', '#3f6d8c', { tore: 2, torFarbe: '#d3763a' }));
  if (g.stall) for (let i = 0; i < 4 + g.stall * 4; i++) { const t = sicht.ruhig ? 0 : Math.sin(jetzt / 9000 + i * 1.9) * 0.4, kx = WEIDE_R[0] + 0.6 + hash(i, 1) * 5.8 + t, ky = WEIDE_R[1] + 0.3 + hash(i, 2) * 1.4; if (sea !== 3) o.push([kx + ky, () => kuh(kx, ky, i)]); }
  const [zx, zy, zb, zh] = WEIDE_R, pf = (px, py) => { const [a, b] = iso(px, py); vieleck('#8a6742', a - 1, b, a + 1, b, a + 1, b - 8, a - 1, b - 8); };
  for (let i = 0; i <= zb; i++) for (const j of [0, zh]) o.push([zx + i + zy + j + (j ? 0.02 : 0), () => { if (i < zb) for (const z of [3.5, 6.5]) linie('#a57e53', 1.2, ...iso(zx + i, zy + j, z), ...iso(zx + i + 1, zy + j, z)); pf(zx + i, zy + j); }]);
}
const DORFHAUS = [[24.6, 26.2], [26.4, 25.7], [28.4, 26.3], [30.2, 25.8], [25.3, 29.3], [27.3, 29.8], [29.5, 29.3], [26.2, 31], [30.3, 31]];
function dorf(o) {
  DORFHAUS.forEach(([x, y], i) => o.push([x + y + 1, () => haus(x, y, 1.15, 0.85, 13, 12, ['#f1e6d0', '#e8d2b4', '#dfe4df'][i % 3], ['#b5523a', '#8d4a3a', '#6d6f78'][(i * 2) % 3], { kamin: i % 2 === 0, licht: sea === 3 })]));
  o.push([28.2 + 31.2 + 0.4, () => { haus(28.1, 31, 1.6, 0.9, 19, 14, '#efe9dc', '#6d4b42'); quader(27.5, 31.1, 28.1, 31.7, 0, 42, '#efe9dc'); const [a, b] = iso(27.8, 31.4, 42), L = iso(27.45, 31.75, 41), V = iso(28.15, 31.75, 41), R = iso(28.15, 31.05, 41); vieleck('#5d6f6a', ...L, ...V, a, b - 34); vieleck('#465651', ...V, ...R, a, b - 34); linie('#d8b13e', 1.4, a, b - 34, a, b - 42); linie('#d8b13e', 1.4, a - 3, b - 39, a + 3, b - 39); }]);
}

// ---------------- Ein Bild ----------------
const flocken = Array.from({ length: 80 }, (_, i) => [hash(i, 1), hash(i, 2), 0.4 + hash(i, 3)]);
export function zeichne(s, now, auswahl, ueber) {
  jetzt = now; const d = K.jahrTag(s.t); sea = K.schnee(s) ? 3 : d < 150 ? 0 : d < 262 ? 1 : 2;
  const P = PAL[sea], { dpr, zoom } = sicht, objekte = [];
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = s.regen ? dunkel(P.himmel, 0.14) : P.himmel; c.fillRect(0, 0, sicht.w, sicht.h);
  c.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (sicht.w / 2 - sicht.x * zoom), dpr * (sicht.h / 2 - sicht.y * zoom));
  { const L = iso(0, H), V = iso(B, H), R = iso(B, 0); vieleck('#7a5a3e', ...L, ...V, V[0], V[1] + 26, L[0], L[1] + 26); vieleck('#5f452f', ...V, ...R, R[0], R[1] + 26, V[0], V[1] + 26); }
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) {
    const [a, b] = iso(x, y); if (!zuSehen(a, b + 16)) continue;
    const i = ix(x, y), t = T[i];
    if (t === FELD) { feldKachel(s, K.feld(s, FELD_AN[i]), x, y, objekte, P); continue; }
    const v = (Math.sin(x * 0.7) + Math.cos(y * 0.6) + hash(x, y, 2)) * 0.035 + 0.05;
    const f = t === WALD ? P.wald : t === WASSER ? P.wasser : t === STRASSE ? (sea === 3 ? '#c3c7ca' : '#8b8d8f') : t === WEG ? P.weg : t === HOF ? (sea === 3 ? '#dddcd6' : '#c9b793') : t === DORF ? P.wiese : t === WEIDE ? P.wiese : P.gras;
    raute(t === STRASSE || t === WASSER ? f : misch(f, '#3f5a28', Math.max(0, v)), a, b);
    if (zoom < 0.5) continue;
    if (t === STRASSE) { const quer = T[ix(x, Math.min(H - 1, y + 1))] === STRASSE && T[ix(x, Math.max(0, y - 1))] === STRASSE && !(T[ix(Math.min(B - 1, x + 1), y)] === STRASSE && T[ix(Math.max(0, x - 1), y)] === STRASSE), laengs = T[ix(Math.min(B - 1, x + 1), y)] === STRASSE && T[ix(Math.max(0, x - 1), y)] === STRASSE && T[ix(x, Math.min(H - 1, y + 1))] !== STRASSE; if (quer) linie('rgba(255,255,255,.75)', 1.4, ...iso(x + 0.5, y + 0.2), ...iso(x + 0.5, y + 0.75)); else if (laengs) linie('rgba(255,255,255,.75)', 1.4, ...iso(x + 0.2, y + 0.5), ...iso(x + 0.75, y + 0.5)); }
    else if (t === WASSER) { const o = sicht.ruhig ? 0 : Math.sin(now / 1100 + x * 1.4 + y) * 6; linie('rgba(255,255,255,.35)', 1.2, a - 9 + o, b + 14, a + 3 + o, b + 14); }
    else if (t === GRAS || t === WEIDE) { const z = hash(x, y, 6); if (sea < 2 && z < 0.4) for (let k = 0; k < 3; k++) kreis(['#fdf8e6', '#f6d64c', '#e99ac0'][(z * 30 + k) % 3 | 0], a + (hash(x, y, k + 60) - 0.5) * 34, b + 16 + (hash(x, y, k + 70) - 0.5) * 14, 1.3, 1); else if (sea !== 3) { linie('rgba(50,85,30,.35)', 1, a - 6, b + 16, a - 7, b + 12); linie('rgba(50,85,30,.35)', 1, a - 5, b + 16, a - 4, b + 11); } }
  }
  for (const id of new Set([ueber, auswahl])) { // Umriss des gewählten Feldes
    const f = FELDER.find(q => q.id === id); if (!f) continue; const [x, y, b, h] = f.r, ho = id === auswahl;
    c.setLineDash(ho ? [] : [6, 5]); c.lineJoin = 'round'; linie(ho ? '#fff7d6' : 'rgba(255,255,255,.75)', ho ? 4 : 2, ...iso(x, y), ...iso(x + b, y), ...iso(x + b, y + h), ...iso(x, y + h), ...iso(x, y), ...iso(x + b, y)); c.setLineDash([]);
  }
  for (const t of baeume) { const [a, b] = iso(t.x, t.y); if (zuSehen(a, b)) objekte.push([t.x + t.y, () => baum(t, P)]); }
  hof(s, objekte); dorf(objekte); verkehr(objekte);
  objekte.push([3.5 + 8, () => windrad(3.5, 8, 0)], [30.5 + 10.5, () => windrad(30.5, 10.5, 1.1)], [6 + 28, () => windrad(6, 28, 2.2)]);
  for (const m of s.maschinen) if (K.fahrbar(m) && !s.jobs.some(j => j.m === m.id)) { const [x, y] = K.platz(s, m); objekte.push([x + y + 1, () => fahrzeug({ x: x - 0.1, y: y - 0.3, rx: 0, ry: 1, id: m.id }, K.typ(m), null, false)]); }
  for (const j of s.jobs) {
    const m = s.maschinen.find(q => q.id === j.m), g = s.maschinen.find(q => q.id === j.g), art = j.art === 'heim' ? j.von : j.art;
    const trak = m ? K.typ(m) : { art: art === 'ernte' ? 'drescher' : 'traktor', farbe: '#e08a2c', gr: 1 }, ger = g ? K.typ(g) : !m && art !== 'ernte' ? { art: { boden: 'grubber', saat: 'saat', duengen: 'streuer', pflege: 'streuer', mahd: 'maeher' }[art], br: 0.65 } : null;
    objekte.push([j.x + j.y + 1.02, () => fahrzeug({ ...j, id: j.nr }, trak, ger, j.phase === 'arbeit' && !j.steht)]);
  }
  objekte.sort((p, q) => p[0] - q[0]); for (const o of objekte) o[1]();
  // Schilder über den Feldern: was wartet, was ist zu haben
  for (const f of FELDER) {
    const z = K.feld(s, f.id), [a, b] = iso(f.r[0] + f.r[2] / 2, f.r[1] + f.r[3] / 2, 34);
    const wartet = z.besitz && z.offen && !s.jobs.some(j => j.feld === f.id && j.art !== 'heim') && s.t - z.seit > 4;
    const gross = f.id === ueber || f.id === auswahl, text = !z.besitz ? (gross ? `${f.n} · ${K.ha(z)} ha zu haben` : s.geld > K.abstand(z) ? '+' : '') : wartet ? f.n + ' wartet' : f.id === ueber || f.id === auswahl ? f.n : '';
    if (!text) continue;
    const q = Math.max(0.75, 1 / zoom) ; c.save(); c.translate(a, b); c.scale(q, q); c.font = '600 13px "Trebuchet MS","Segoe UI",sans-serif'; const w = c.measureText(text).width / 2 + 9;
    c.fillStyle = !z.besitz ? 'rgba(255,255,255,.9)' : wartet ? '#ffd24d' : '#1f3b2c'; c.beginPath(); c.roundRect(-w, -12, w * 2, 23, 6); c.fill(); c.beginPath(); c.moveTo(-5, 10); c.lineTo(5, 10); c.lineTo(0, 17); c.fill();
    c.fillStyle = z.besitz && !wartet ? '#fff' : '#1c2a20'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 0.5); c.restore();
  }
  if (!sicht.ruhig) for (let i = 0; i < 4; i++) { const x = ((now / 90 + i * 900) % 3400) - 1700, [, b] = iso(8 + i * 6, 8 + i * 5); kreis('rgba(30,45,60,.035)', x, b, 230, 80); kreis('rgba(30,45,60,.03)', x + 130, b + 26, 190, 66); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (s.regen && sea !== 3) { c.fillStyle = 'rgba(40,60,80,.13)'; c.fillRect(0, 0, sicht.w, sicht.h); if (!sicht.ruhig) { c.strokeStyle = 'rgba(225,238,248,.5)'; c.lineWidth = 1.1; c.beginPath(); for (const [u, v, w] of flocken) { const x = ((u + now * 0.00006) % 1) * sicht.w, y = ((v + now * 0.0011 * w) % 1) * sicht.h; c.moveTo(x, y); c.lineTo(x - 3, y + 13); } c.stroke(); } }
  if (sea === 3 && !sicht.ruhig) for (const [u, v, w] of flocken) kreis('rgba(255,255,255,.9)', ((u + Math.sin(now / 2500 + v * 9) * 0.01 + 1) % 1) * sicht.w, ((v + now * 0.00004 * w) % 1) * sicht.h, 1 + w);
}
