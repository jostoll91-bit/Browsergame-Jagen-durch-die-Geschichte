// Zeichnet ein Bild: Gelände, Spuren, Objekte (nach Tiefe sortiert), Licht und Wetter.
import { G, bloodLife, cap, dayStart, has, load, range, reload, scentMul, season, spoilCarcass, sunset } from '../core/game';
import { SP } from '../core/data';
import { ACKER, BRUECKE, CAMP, FURT, GLEIS, GRAS, H, SAND, STRASSE, W, WALD, WASSER, WEG, WIESE, T, houses, ix, shade, trees } from '../core/map';
import type { Animal } from '../core/types';
import { TH, TW, cam, iso, onScreen, view } from './camera';
import { hint } from './hints';
import {
  drawAnimal, drawCamp, drawCarcass, drawDog, drawGarden, drawHofHouses, drawHunter, drawKirrung, drawStand, drawTrap, drawTree,
  drawVillageHouse, drawYard, el, ln, poly, setContext, updateSun,
} from './sprites';
import { PAL, UI, hash } from './stil';

let c!: CanvasRenderingContext2D;
export function initRenderer(ctx: CanvasRenderingContext2D) { c = ctx; setContext(ctx); }

// Kurzlebige Effekte (nicht im Spielstand)
const scent: { x: number; y: number; vx: number; vy: number; t: number; l: number }[] = [];
const flakes = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), v: 0.03 + Math.random() * 0.05 }));
export const hover: { animal: Animal | null } = { animal: null };

/** Witterungsfäden und Schnee bewegen (dt: Spielsekunden, rdt: echte Sekunden). */
export function updateEffects(dt: number, rdt: number, now: number) {
  const s = G.s, w = s.wind, wx = Math.cos(w.a), wy = Math.sin(w.a), v = 0.6 + 1.4 * w.s;
  if (dt > 0 && Math.random() < dt * 9) {
    const sc = 9 * (0.4 + 0.6 * w.s) * scentMul();
    scent.push({ x: s.h.x + (Math.random() - 0.5) * 0.3, y: s.h.y + (Math.random() - 0.5) * 0.3, vx: wx * v + (Math.random() - 0.5) * 0.3, vy: wy * v + (Math.random() - 0.5) * 0.3, t: 0, l: sc / v });
  }
  for (const p of scent) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  for (let i = scent.length - 1; i >= 0; i--) if (scent[i].t > scent[i].l) scent.splice(i, 1);
  if (season() === 3) for (const f of flakes) { f.y += f.v * rdt; f.x += Math.sin(now / 900 + f.v * 50) * 0.0006; if (f.y > 1) { f.y = 0; f.x = Math.random(); } }
}

function diamond(a: number, b: number, e = 0) {
  c.beginPath(); c.moveTo(a, b - e); c.lineTo(a + TW / 2 + e * 2, b + TH / 2); c.lineTo(a, b + TH + e); c.lineTo(a - TW / 2 - e * 2, b + TH / 2); c.closePath();
}

// ---- Gelände ----
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function mix(a: string, b: string, t: number) {
  const x = hex(a), y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
}
/** Kachelfarben einmal je Epoche/Jahreszeit berechnen: Grundfarbe, weich geglättete Zufallshelligkeit und große Flecken. */
let tileKey = '', tileCol: string[] = [];
function tileColors(sea: number) {
  const ep = G.s.ep, key = ep + ':' + sea;
  if (key === tileKey && tileCol.length) return tileCol;
  const P = PAL[sea], field = sea === 1 && ep >= 5 ? '#d9b83a' : P.ac;
  const base = [P.g, P.m, P.f, P.w, P.s, P.fu, P.we, field, P.w, sea === 3 ? '#d8d6d0' : '#9a958a', sea === 3 ? '#c9cbcd' : '#6f7175'];
  tileCol = new Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = ix(x, y), t = T[i];
    let sh = shade[i] * 2, n = 2;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = x + dx, v = y + dy;
      if (u >= 0 && v >= 0 && u < W && v < H && T[ix(u, v)] === t) { sh += shade[ix(u, v)]; n++; }
    }
    sh = sh / n + 0.035 * (Math.sin(x * 0.45 + 1) + Math.cos(y * 0.38) + Math.sin((x + y) * 0.21)) / 3;
    if (t === WASSER || t === BRUECKE || t === STRASSE) sh *= 0.4;
    tileCol[i] = sh > 0 ? mix(base[t], '#ffffe6', sh) : mix(base[t], '#102408', -sh);
  }
  tileKey = key;
  return tileCol;
}

/** Kleine Bodendetails, fest je Kachel: Grasbüschel, Blumen, Steine, Laub, Pilze, Schneehügel. */
function decor(x: number, y: number, t: number, a: number, b: number, sea: number) {
  if (t !== GRAS && t !== WIESE && t !== WALD && t !== SAND) return;
  const h = hash(x, y), h2 = hash(x, y, 7);
  const px = (k: number) => a + (hash(x, y, k) - 0.5) * 34, py = (k: number) => b + TH / 2 + (hash(x, y, k + 20) - 0.5) * 14;
  if (sea !== 3 && t !== SAND && h < (t === WALD ? 0.35 : 0.55)) { // Grasbüschel
    c.strokeStyle = sea === 2 ? 'rgba(90,80,20,.45)' : 'rgba(30,70,15,.42)'; c.lineWidth = 1;
    for (let k = 0; k < 2; k++) { const u = px(k), v = py(k); ln(u, v, u - 2, v - 4); ln(u, v, u, v - 5); ln(u, v, u + 2, v - 4); }
  }
  if (sea <= 1 && t !== SAND && h2 < (t === WIESE ? 0.5 : t === GRAS ? 0.2 : 0.06)) { // Blumen
    const cols = sea === 0 ? ['#f4f0e0', '#f2d24a', '#b48ad6'] : ['#f4f0e0', '#e8784a', '#f2d24a'];
    for (let k = 0; k < 3; k++) { c.fillStyle = cols[Math.floor(hash(x, y, k + 40) * 3)]; el(px(k + 3), py(k + 3), 1.3, 1); }
  }
  if (sea === 2 && t !== SAND && h2 < 0.6) { // Laub
    for (let k = 0; k < 4; k++) { c.fillStyle = hash(x, y, k + 50) < 0.5 ? '#c7752c' : '#a8562a'; el(px(k + 6), py(k + 6), 1.6, 0.8); }
  }
  if (sea === 2 && t === WALD && h < 0.12) { const u = px(11), v = py(11); c.fillStyle = '#e8e0d0'; c.fillRect(u - 0.6, v - 3, 1.2, 3); c.fillStyle = '#b8402a'; el(u, v - 3, 2.4, 1.3); }
  if (hash(x, y, 9) < 0.07) { const u = px(12), v = py(12); c.fillStyle = sea === 3 ? '#f6f9fa' : '#8f8a80'; el(u, v - 1, 3, 2); c.fillStyle = sea === 3 ? '#dfe7eb' : '#a9a396'; el(u - 1, v - 2, 1.6, 1); }
  if (sea === 3 && h < 0.2) { c.fillStyle = 'rgba(255,255,255,.7)'; el(px(13), py(13), 5, 2); }
}

function terrain(now: number) {
  const sea = season(), col = tileColors(sea);
  for (let i = 0; i < W; i++) { const [a, b] = iso(i, H), [x, y] = iso(i + 1, H); c.fillStyle = '#4e3a28'; poly(a, b, x, y, x, y + 16, a, b + 16); }
  for (let j = 0; j < H; j++) { const [a, b] = iso(W, j), [x, y] = iso(W, j + 1); c.fillStyle = '#634a33'; poly(a, b, x, y, x, y + 16, a, b + 16); }
  const vis: number[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = ix(x, y), [a, b] = iso(x, y);
    if (!onScreen(a, b + TH / 2, 64)) continue;
    // Raute minimal vergrößert: keine sichtbaren Fugen zwischen den Kacheln
    c.fillStyle = col[i]; diamond(a, b, 0.5); c.fill(); vis.push(i);
  }
  // Kleine Bodendetails nur, wenn sie überhaupt zu erkennen sind
  const fine = view.zoom >= 0.85;
  for (const i of vis) {
    const x = i % W, y = (i - x) / W, t = T[i];
    if (!fine && (t === GRAS || t === WIESE || t === WALD || t === SAND)) continue;
    const [a, b] = iso(x, y); tileDetail(x, y, t, a, b, sea, now);
  }
}

/** Zeichnungen auf einer Kachel: Wasser, Furt, Acker, Wege, Gleise, Brücke, Bodendetails. */
function tileDetail(x: number, y: number, t: number, a: number, b: number, sea: number, now: number) {
  if ((t === WASSER || t === BRUECKE) && sea !== 3) {
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1;
    const o = Math.sin(now / 800 + x * 1.3 + y) * 7; ln(a - 8 + o, b + 14, a + 2 + o, b + 14); ln(a + 4 - o, b + 20, a + 12 - o, b + 20);
    const g = hash(x, y, 3);
    if (g < 0.35) { // Glitzern
      const k = Math.max(0, Math.sin(now / 380 + g * 40)) ** 12;
      if (k > 0.05) { c.fillStyle = `rgba(255,255,240,${k * 0.9})`; el(a + (g - 0.17) * 80, b + 10 + g * 20, 2.2 * k + 0.4, 0.9 * k + 0.3); }
    }
  } else if (t === FURT) { c.fillStyle = '#8f8a80'; for (let k = 0; k < 4; k++) el(a - 12 + k * 8, b + 12 + (k % 2) * 6, 3, 1.6); }
  else if (t === ACKER && sea !== 3) {
    c.strokeStyle = sea === 1 ? 'rgba(120,90,30,.35)' : 'rgba(60,40,20,.3)'; c.lineWidth = 1;
    for (let k = 1; k < 4; k++) ln(a - TW / 2 + k * 8, b + TH / 2 - k * 4, a + k * 8, b + TH - k * 4);
  } else if (t === WEG) { c.strokeStyle = 'rgba(80,60,30,.25)'; c.lineWidth = 1; ln(a - 10, b + 12, a + 10, b + 20); ln(a - 6, b + 10, a + 14, b + 18); }
  else if (t === STRASSE) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.2; c.setLineDash([4, 4]); ln(a - 8, b + 12, a + 8, b + 20); c.setLineDash([]); }
  else if (t === GLEIS) {
    c.strokeStyle = '#5a3b22'; c.lineWidth = 2.5;
    for (let k = 0; k < 4; k++) { const [p0, q0] = iso(x + 0.125 + k * 0.25, y + 0.22), [p1, q1] = iso(x + 0.125 + k * 0.25, y + 0.78); ln(p0, q0, p1, q1); }
    c.strokeStyle = '#4a4a50'; c.lineWidth = 1.6;
    for (const o of [0.38, 0.62]) { const [p0, q0] = iso(x, y + o), [p1, q1] = iso(x + 1, y + o); ln(p0, q0, p1, q1); }
  } else decor(x, y, t, a, b, sea);
  if (t === BRUECKE) {
    c.fillStyle = '#8a6440'; c.beginPath(); c.moveTo(a - TW / 2 + 8, b + TH / 2 - 4); c.lineTo(a + 8, b + 4); c.lineTo(a + TW / 2 - 8, b + TH / 2 + 4); c.lineTo(a - 8, b + TH - 4); c.closePath(); c.fill();
    c.strokeStyle = '#6b4a2b'; c.lineWidth = 1;
    for (let k = 1; k < 5; k++) ln(a - TW / 2 + 8 + k * 8, b + TH / 2 - 4 + k * 4 - 8, a - TW / 2 + 16 + k * 8, b + TH / 2 - 4 + k * 4);
  }
}

/** Für die Stil-Musterseite: eine einzelne Kachel einer Bodenart zeichnen. */
export function tileSample(t: number, sea: number, a: number, b: number, now: number, x = 3, y = 5) {
  const P = PAL[sea], base = [P.g, P.m, P.f, P.w, P.s, P.fu, P.we, sea === 1 && G.s.ep >= 5 ? '#d9b83a' : P.ac, P.w, sea === 3 ? '#d8d6d0' : '#9a958a', sea === 3 ? '#c9cbcd' : '#6f7175'];
  c.fillStyle = base[t]; diamond(a, b, 0.5); c.fill();
  // Details sind in Kachelkoordinaten gezeichnet: so verschieben, dass Kachel (x, y) bei (a, b) liegt
  const [ia, ib] = iso(x, y); c.save(); c.translate(a - ia, b - ib);
  tileDetail(x, y, t, ia, ib, sea, now); c.restore();
}

export function light() {
  const m = G.s.tm, st = dayStart(), en = sunset();
  let rgb = '', al = 0;
  if (m < st + 70) { rgb = '255,150,80'; al = 0.2 * (1 - (m - st) / 70); }
  else if (m > en) { rgb = '15,20,55'; al = 0.55; }
  else if (m > en - 150) { const t = (m - (en - 150)) / 150; if (t < 0.55) { rgb = '255,130,60'; al = 0.2 * t / 0.55; } else { rgb = '35,40,95'; al = 0.18 + 0.25 * (t - 0.55) / 0.45; } }
  if (rgb) { c.fillStyle = `rgba(${rgb},${al})`; c.fillRect(0, 0, view.w, view.h); }
}

export function render(now: number) {
  const s = G.s, sea = season(), P = PAL[sea], { dpr, zoom } = view, h = s.h;
  updateSun();
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#1b2a33'; c.fillRect(0, 0, view.w, view.h);
  c.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (view.w / 2 - cam.x * zoom), dpr * (view.h / 2 - cam.y * zoom));
  terrain(now);
  const bl = bloodLife();
  for (const b0 of s.blood) { const [a, b] = iso(b0.x, b0.y); c.fillStyle = `rgba(150,15,10,${0.85 * (1 - b0.age / bl)})`; el(a, b, 2.6, 1.3); el(a + 3, b + 1, 1.4, 0.8); }
  if (hover.animal || h.hunt) {
    const [a, b] = iso(h.x, h.y), r = range() * Math.SQRT2;
    c.strokeStyle = 'rgba(255,245,210,.75)'; c.lineWidth = 1.5; c.setLineDash([6, 5]);
    c.beginPath(); c.ellipse(a, b, r * TW / 2, r * TH / 2, 0, 0, 7); c.stroke(); c.setLineDash([]);
  }
  if (h.path.length) { const [x, y] = h.path[h.path.length - 1], [a, b] = iso(x, y); c.strokeStyle = 'rgba(255,245,210,.8)'; c.lineWidth = 2; ln(a - 5, b - 2.5, a + 5, b + 2.5); ln(a - 5, b + 2.5, a + 5, b - 2.5); }
  for (const p of scent) { const [a, b] = iso(p.x, p.y); c.fillStyle = `rgba(255,250,225,${(has('wind') ? 0.55 : 0.32) * (1 - p.t / p.l)})`; el(a, b - 10, 2.2, 1.4); }

  // Objekte nach Tiefe (x+y) sortieren, damit Vorderes Hinteres verdeckt
  const objs: [number, () => void][] = [];
  for (const t of trees) { if (t.gone) continue; const [a, b] = iso(t.x, t.y); if (onScreen(a, b)) objs.push([t.x + t.y, () => drawTree(t, P, sea, now)]); }
  if (s.ep >= 2) {
    objs.push([CAMP.x + CAMP.y, () => drawYard(now)]);
    objs.push([30.6, () => drawHofHouses(now)]);
    objs.push([27.1, () => drawGarden()]);
    for (const hs of houses) objs.push([hs.x + hs.w + hs.y + hs.d, () => drawVillageHouse(hs, now)]);
  } else objs.push([CAMP.x + CAMP.y, () => drawCamp(now)]);
  for (const t of s.traps) objs.push([t.x + t.y, () => drawTrap(t, now)]);
  for (const p of s.stands) objs.push([p.x + p.y - 0.05, () => drawStand(p)]);
  for (const p of s.kirrungen) objs.push([p.x + p.y - 0.1, () => drawKirrung(p)]);
  for (const o of s.carc) objs.push([o.x + o.y, () => drawCarcass(o, now)]);
  for (const a of s.an) objs.push([a.x + a.y + (a.fly ? 6 : 0), () => drawAnimal(a, now, hover.animal === a)]);
  objs.push([h.x + h.y, () => drawHunter(now)]);
  if (s.dog) objs.push([s.dog.x + s.dog.y, () => drawDog(now)]);
  objs.sort((p, q) => p[0] - q[0]);
  for (const [, draw] of objs) draw();

  if (hint.on) { // Zielmarkierung: hüpfender Pfeil mit Ring
    const [a, b] = iso(hint.x, hint.y), j = Math.sin(now / 200) * 5;
    c.strokeStyle = 'rgba(232,165,74,.95)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(a, b, 18, 9, 0, 0, 7); c.stroke();
    c.fillStyle = '#e8a54a'; poly(a - 9, b - 62 + j, a + 9, b - 62 + j, a, b - 46 + j); c.fillRect(a - 3, b - 74 + j, 6, 13);
  }
  const sh = G.shot;
  if (sh?.gun) {
    const [x0, y0] = iso(sh.x0, sh.y0), [x1, y1] = iso(sh.x1, sh.y1), t = sh.t;
    c.strokeStyle = `rgba(255,240,200,${0.8 * (1 - t)})`; c.lineWidth = 1; ln(x0 + 14 * h.fx, y0 - 20, x1, y1 - 12);
    c.fillStyle = `rgba(255,200,80,${1 - t * 2})`; el(x0 + 20 * h.fx, y0 - 21, 6 * (1 - t) + 1, 4 * (1 - t) + 1);
    c.fillStyle = `rgba(230,230,225,${0.6 * (1 - t)})`; el(x0 + 24 * h.fx, y0 - 24 - t * 10, 6 + t * 14, 4 + t * 8);
  } else if (sh) {
    const t = sh.t, [a, b] = iso(sh.x0 + (sh.x1 - sh.x0) * t, sh.y0 + (sh.y1 - sh.y0) * t), [x1, y1] = iso(sh.x1, sh.y1), [x0, y0] = iso(sh.x0, sh.y0);
    const lift = Math.sin(Math.PI * t) * (sh.arrow ? 12 : 26) + 16, ang = Math.atan2(y1 - y0, x1 - x0), L = sh.arrow ? 8 : 12;
    c.strokeStyle = sh.arrow ? '#3a2616' : '#6b4b2b'; c.lineWidth = sh.arrow ? 1.2 : 1.8;
    ln(a - Math.cos(ang) * L, b - lift - Math.sin(ang) * L, a + Math.cos(ang) * L, b - lift + Math.sin(ang) * L);
  }
  // Wärmebild: Tiere leuchten in der Nacht
  if (s.tm > sunset() && has('waermebild')) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); light();
    c.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (view.w / 2 - cam.x * zoom), dpr * (view.h / 2 - cam.y * zoom));
    for (const a of s.an) { const [x, y] = iso(a.x, a.y); c.fillStyle = 'rgba(255,220,140,.75)'; el(x, y - 8, 8, 5); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  } else { c.setTransform(dpr, 0, 0, dpr, 0, 0); light(); }
  // Ziel außerhalb des Bildes: Pfeil am Rand zeigt die Richtung
  if (hint.on) {
    const [a, b] = iso(hint.x, hint.y), sx = (a - cam.x) * zoom + view.w / 2, sy = (b - cam.y) * zoom + view.h / 2, m = 36;
    if (sx < m || sy < m || sx > view.w - m || sy > view.h - m) {
      const cx = view.w / 2, cy = view.h / 2, ang = Math.atan2(sy - cy, sx - cx);
      const k = Math.min((view.w / 2 - m) / Math.abs(Math.cos(ang) || 1e-6), (view.h / 2 - m) / Math.abs(Math.sin(ang) || 1e-6));
      const px = cx + Math.cos(ang) * k, py = cy + Math.sin(ang) * k;
      c.save(); c.translate(px, py); c.rotate(ang);
      c.fillStyle = '#e8a54a'; c.strokeStyle = '#1c130b'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, -12); c.lineTo(-4, 0); c.lineTo(-10, 12); c.closePath(); c.fill(); c.stroke();
      c.restore();
    }
  }
  if (sea === 3) { c.fillStyle = 'rgba(255,255,255,.8)'; for (const f of flakes) el(f.x * view.w, f.y * view.h, 1.6, 1.6); }
  anzeigen();
}

/** Bildschirmposition eines Kartenpunkts (nach dem Zurücksetzen der Kamera-Transformation). */
function aufSchirm(x: number, y: number, hoch = 0): [number, number] {
  const [a, b] = iso(x, y);
  return [(a - cam.x) * view.zoom + view.w / 2, (b - hoch - cam.y) * view.zoom + view.h / 2];
}
function pille(x: number, y: number, w: number, h: number) {
  const r = h / 2;
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/** Kleines Schild mit Text in fester Bildschirmgröße; farbe = Rand und Punkt. */
function schild(x: number, y: number, text: string, farbe: string, p?: number) {
  c.font = '700 12px "Alegreya Sans", sans-serif'; c.textBaseline = 'middle';
  const tw = c.measureText(text).width, w = tw + 22 + (p !== undefined ? 34 : 0), x0 = x - w / 2, y0 = y - 20;
  c.fillStyle = 'rgba(28,19,11,.88)'; pille(x0, y0, w, 18); c.fill();
  c.strokeStyle = farbe; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = farbe; c.beginPath(); c.arc(x0 + 9, y0 + 9, 3.5, 0, 7); c.fill();
  c.fillStyle = '#fff8e8'; c.fillText(text, x0 + 16, y0 + 9.5);
  if (p !== undefined) {
    c.fillStyle = 'rgba(255,255,255,.2)'; pille(x0 + w - 32, y0 + 6, 26, 6); c.fill();
    c.fillStyle = farbe; pille(x0 + w - 32, y0 + 6, Math.max(6, 26 * p), 6); c.fill();
  }
}

/** Schilder auf der Karte: Fänge in Fallen (immer), liegende Beute und Ansitz-Nummern (nur bei normalem Zoom, damit die Karte ruhig bleibt). */
function schilder() {
  const s = G.s, sc = spoilCarcass();
  for (const t of s.traps) {
    if (!t.c) continue;
    const rest = Math.max(0, sc - t.c.age), [x, y] = aufSchirm(t.x, t.y, 22);
    schild(x, y, `Fang: ${SP[t.c.sp].n} · ${rest >= 60 ? Math.round(rest / 60) + ' h' : Math.round(rest) + ' min'}`, rest < 120 ? UI.warn : UI.gut);
  }
  if (view.zoom < 0.8) return;
  for (const o of s.carc) {
    const p = Math.max(0, 1 - o.age / sc), [x, y] = aufSchirm(o.x, o.y, 18);
    schild(x, y, SP[o.sp].n, p < 0.25 ? UI.warn : UI.last, p);
  }
  s.stands.forEach((st, i) => {
    const [x, y] = aufSchirm(st.x, st.y, 64);
    c.fillStyle = 'rgba(28,19,11,.88)'; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill();
    c.strokeStyle = UI.geld; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#fff8e8'; c.font = '700 12px "Alegreya Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(String(i + 1), x, y + 0.5); c.textAlign = 'left';
  });
}

/** Last und Nachladen am Jäger, laufende Arbeiten am Lager – in fester Bildschirmgröße, damit sie auch am Handy lesbar sind. */
function anzeigen() {
  schilder();
  const s = G.s, h = s.h;
  c.font = '700 13px "Alegreya Sans", sans-serif'; c.textBaseline = 'middle';
  // Last über dem Kopf – nur wenn der Jäger etwas trägt
  const l = load(), k = cap();
  if (l > 0) {
    const [hx, hy] = aufSchirm(h.x, h.y, 52), txt = `${l}/${k}`;
    const farbe = l >= k ? UI.lastVoll : l / k >= 0.75 ? UI.lastFast : UI.last;
    const tw = c.measureText(txt).width, bw = tw + 30, bx = hx - bw / 2, by = hy - 22;
    c.fillStyle = 'rgba(28,19,11,.85)'; pille(bx, by, bw, 20); c.fill();
    c.strokeStyle = farbe; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = farbe; // kleiner Sack
    c.beginPath(); c.moveTo(bx + 9, by + 4); c.lineTo(bx + 15, by + 4); c.lineTo(bx + 13.5, by + 7); c.quadraticCurveTo(bx + 19, by + 10, bx + 18, by + 15); c.lineTo(bx + 6, by + 15); c.quadraticCurveTo(bx + 5, by + 10, bx + 10.5, by + 7); c.closePath(); c.fill();
    c.fillStyle = '#fff8e8'; c.fillText(txt, bx + 22, by + 10.5);
  }
  // Nachladen: Balken unter den Füßen – nur nach einem Schuss
  if (h.cd > 0) {
    const [fx, fy] = aufSchirm(h.x, h.y), p = Math.max(0, Math.min(1, 1 - h.cd / reload()));
    c.fillStyle = 'rgba(28,19,11,.85)'; pille(fx - 20, fy + 8, 40, 7); c.fill();
    c.fillStyle = UI.nachladen; pille(fx - 19, fy + 9, 38 * p, 5); if (p > 0.1) c.fill();
  }
  // Laufende Arbeiten am Lager/Hof
  const zeilen: [string, string, number][] = [];
  if (s.queue.length) zeilen.push(['Zerlegen', UI.zerlegen, s.queue[0].p]);
  for (const r of s.smoke) zeilen.push(['Räuchern', UI.rauch, r.p]);
  for (const r of s.tan) zeilen.push(['Gerben', UI.gerben, r.p]);
  for (const r of s.craft) zeilen.push(['Pfeile', UI.schnitzen, r.p]);
  if (!zeilen.length) return;
  const [cx, cy] = aufSchirm(CAMP.x, CAMP.y, 96), W0 = 132, H0 = 8 + zeilen.length * 17;
  const x0 = cx - W0 / 2, y0 = cy - H0;
  c.fillStyle = 'rgba(28,19,11,.85)'; c.beginPath(); c.roundRect(x0, y0, W0, H0, 7); c.fill();
  c.font = '600 12px "Alegreya Sans", sans-serif';
  zeilen.forEach(([n, f, p], i) => {
    const y = y0 + 6 + i * 17;
    c.fillStyle = f; c.beginPath(); c.arc(x0 + 10, y + 6, 4, 0, 7); c.fill();
    c.fillStyle = '#f3e7cc'; c.fillText(n, x0 + 18, y + 6.5);
    c.fillStyle = 'rgba(255,255,255,.18)'; pille(x0 + 72, y + 2, 52, 8); c.fill();
    c.fillStyle = f; pille(x0 + 72, y + 2, Math.max(8, 52 * Math.min(1, p)), 8); c.fill();
  });
}
