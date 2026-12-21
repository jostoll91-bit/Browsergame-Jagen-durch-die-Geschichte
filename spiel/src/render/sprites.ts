// Platzhaltergrafik: alle Figuren und Gebäude werden mit einfachen Formen gezeichnet.
// Später durch echte Sprites (oder Phaser) ersetzbar – die Spiellogik weiß nichts von dieser Datei.
import { SP } from '../core/data';
import { G, dayEnd, dayStart, has, transport } from '../core/game';
import { CAMP, type House, type Tree } from '../core/map';
import { inWater } from '../core/animals';
import type { Animal, Carcass, Trap } from '../core/types';
import { iso, iso3 } from './camera';

export interface Palette { g: string; m: string; f: string; s: string; w: string; c: string; d: string; fu: string; we: string; ac: string }
export const PAL: Palette[] = [
  { g: '#86b84e', m: '#a9c75e', f: '#5d9842', s: '#dcc98d', w: '#3d7ea6', c: '#2f6b2a', d: '#5f9e3c', fu: '#6fa6c4', we: '#b59a6a', ac: '#8e6c44' },
  { g: '#78a843', m: '#c1bb5c', f: '#4f8735', s: '#dcc489', w: '#367599', c: '#2a6226', d: '#4f8f33', fu: '#66a0bf', we: '#bc9f6c', ac: '#cdb357' },
  { g: '#959e4b', m: '#c4a455', f: '#7a7d37', s: '#d6bf86', w: '#3c6f8c', c: '#2d5a29', d: '#c7752c', fu: '#6d9bb3', we: '#a98d60', ac: '#a1804c' },
  { g: '#e8eef0', m: '#dfe7eb', f: '#d0dbe0', s: '#e4e4dc', w: '#a2c2d2', c: '#2c4f33', d: '#7b6a58', fu: '#bcd3de', we: '#d6d3c8', ac: '#e2e6e4' },
];

let c!: CanvasRenderingContext2D;
export function setContext(ctx: CanvasRenderingContext2D) { c = ctx; }

export function el(x: number, y: number, rx: number, ry: number) { c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, 7); c.fill(); }
export function poly(...p: number[]) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
export function ln(x0: number, y0: number, x1: number, y1: number) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
function legs(xs: number[], top: number, swing: number) { xs.forEach((x, i) => ln(x, top, x + (i % 2 ? 1 : -1) * swing, 0)); }

/** Haus als Quader mit Satteldach (First entlang x). */
function house(x: number, y: number, w: number, d: number, h: number, rh: number, wl: string, wr: string, r1: string, r2: string, beams: boolean) {
  const A = iso3(x, y + d, 0), B = iso3(x + w, y + d, 0), C = iso3(x + w, y, 0);
  c.fillStyle = wl; poly(A[0], A[1], B[0], B[1], B[0], B[1] - h, A[0], A[1] - h);
  c.fillStyle = wr; poly(B[0], B[1], C[0], C[1], C[0], C[1] - h, B[0], B[1] - h);
  if (beams) {
    c.strokeStyle = '#4a3222'; c.lineWidth = 1.6;
    for (let k = 0; k <= 3; k++) { const p = iso3(x + w * k / 3, y + d, 0); ln(p[0], p[1], p[0], p[1] - h); }
    const m0 = iso3(x, y + d, h * 0.5), m1 = iso3(x + w, y + d, h * 0.5); ln(m0[0], m0[1], m1[0], m1[1]);
    const q = iso3(x + w, y + d / 2, 0); ln(q[0], q[1], q[0], q[1] - h);
  }
  const D0 = iso3(x + w * 0.4, y + d, 0), D1 = iso3(x + w * 0.58, y + d, 0);
  c.fillStyle = '#3a2616'; poly(D0[0], D0[1], D1[0], D1[1], D1[0], D1[1] - h * 0.6, D0[0], D0[1] - h * 0.6);
  const R0 = iso3(x - 0.12, y + d / 2, h + rh), R1 = iso3(x + w + 0.12, y + d / 2, h + rh);
  const E0 = iso3(x - 0.12, y + d + 0.18, h - 3), E1 = iso3(x + w + 0.12, y + d + 0.18, h - 3);
  const F0 = iso3(x - 0.12, y - 0.18, h - 3), F1 = iso3(x + w + 0.12, y - 0.18, h - 3);
  c.fillStyle = r2; poly(F0[0], F0[1], F1[0], F1[1], R1[0], R1[1], R0[0], R0[1]);
  const G1 = iso3(x + w, y, h), G2 = iso3(x + w, y + d, h), G3 = iso3(x + w, y + d / 2, h + rh);
  c.fillStyle = wr; poly(G1[0], G1[1], G2[0], G2[1], G3[0], G3[1]);
  c.fillStyle = r1; poly(E0[0], E0[1], E1[0], E1[1], R1[0], R1[1], R0[0], R0[1]);
}

export function drawTree(t: Tree, P: Palette, sea: number) {
  const [a, b] = iso(t.x, t.y), s = t.s;
  if (t.b) {
    c.fillStyle = 'rgba(0,0,0,.16)'; el(a + 2, b, 9 * s, 3.5 * s);
    c.fillStyle = sea === 3 ? '#c9d4d8' : sea === 2 ? '#8e8a3c' : '#3f7a30'; el(a, b - 5 * s, 9 * s, 6 * s);
    c.fillStyle = sea === 3 ? '#f4f8fa' : 'rgba(255,255,200,.18)'; el(a - 2 * s, b - 8 * s, 5 * s, 3 * s);
    return;
  }
  c.fillStyle = 'rgba(0,0,0,.2)'; el(a + 5 * s, b + 1, 12 * s, 4.5 * s);
  if (t.c) {
    c.fillStyle = '#5a3b22'; c.fillRect(a - 1.5 * s, b - 8 * s, 3 * s, 8 * s);
    for (let k = 0; k < 3; k++) {
      const y0 = b - 6 * s - k * 9 * s, w = (13 - k * 3.2) * s;
      c.fillStyle = P.c; poly(a - w, y0, a + w, y0, a, y0 - 17 * s);
      c.fillStyle = 'rgba(255,255,220,.12)'; poly(a - w, y0, a, y0, a, y0 - 17 * s);
      if (sea === 3) { c.fillStyle = '#f4f8fa'; poly(a - w * 0.55, y0 - 7 * s, a + w * 0.4, y0 - 7 * s, a, y0 - 17 * s); }
    }
  } else {
    c.strokeStyle = '#5a3b22'; c.lineWidth = 3 * s; ln(a, b, a, b - 16 * s);
    if (sea === 3) {
      c.lineWidth = 1.5 * s;
      ln(a, b - 12 * s, a - 8 * s, b - 24 * s); ln(a, b - 14 * s, a + 7 * s, b - 26 * s); ln(a, b - 16 * s, a + s, b - 30 * s); ln(a - 4 * s, b - 18 * s, a - 9 * s, b - 21 * s);
    } else {
      c.fillStyle = P.d; el(a - 6 * s, b - 20 * s, 9 * s, 8 * s); el(a + 6 * s, b - 21 * s, 9 * s, 8 * s); el(a, b - 28 * s, 10 * s, 9 * s);
      c.fillStyle = 'rgba(255,255,210,.16)'; el(a - 3 * s, b - 30 * s, 6 * s, 5 * s);
    }
  }
}

function fire(a: number, b: number, now: number) {
  c.fillStyle = '#7d7a72';
  for (let i = 0; i < 7; i++) { const an = i / 7 * Math.PI * 2; el(a + Math.cos(an) * 8, b + Math.sin(an) * 4, 2.4, 1.6); }
  c.strokeStyle = '#4a2f1a'; c.lineWidth = 2.4; ln(a - 5, b + 2, a + 5, b - 2); ln(a - 5, b - 2, a + 5, b + 2);
  const fl = Math.sin(now / 90) * 1.5 + Math.sin(now / 57), s = G.s;
  if (s.tm > dayEnd() - 120 || s.tm < dayStart() + 60) { c.fillStyle = 'rgba(255,170,60,.18)'; el(a, b - 2, 40, 20); }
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
  c.fillStyle = 'rgba(0,0,0,.2)'; el(a - 16, b + 4, 20, 7);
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
  s.smoke.forEach((_, k) => { c.fillStyle = k ? '#7a2f22' : '#8e3a2a'; for (let j = 0; j < 3; j++) c.fillRect(rx - 7 + j * 6 + k * 2, ry - 17 - j * 0.7 + k * 3, 3, 9); });
  smokePuffs(s.smoke.length ? rx : a, (s.smoke.length ? ry : b) - 10, now, s.smoke.length > 0);
  if (s.queue.length) { c.fillStyle = SP[s.queue[0].sp].col; el(a + 10, b + 22, 9, 3.5); }
}

/** Mittelalter-Hof: Platz mit Feuer, Zerlegetisch und Gerbgrube. */
export function drawYard(now: number) {
  const s = G.s, [a, b] = iso(CAMP.x, CAMP.y);
  c.fillStyle = 'rgba(90,60,30,.22)'; el(a, b + 2, 52, 22);
  fire(a + 2, b + 8, now);
  if (s.queue.length) { c.fillStyle = '#6b4a2b'; c.fillRect(a + 16, b + 12, 22, 4); c.fillStyle = SP[s.queue[0].sp].col; el(a + 27, b + 10, 10, 3.5); }
  if (has('gerberei')) {
    const [g, h] = iso(CAMP.x + 1.8, CAMP.y - 1.2);
    c.fillStyle = '#4a3524'; el(g, h, 14, 6); c.fillStyle = s.tan.length ? '#7a5a32' : '#5d4630'; el(g, h, 10, 4);
    c.strokeStyle = '#5a3b22'; c.lineWidth = 2; ln(g - 14, h, g - 14, h - 14); ln(g + 14, h, g + 14, h - 14); ln(g - 15, h - 13, g + 15, h - 13);
    if (s.inv.fell + s.tan.length) { c.fillStyle = '#8a6038'; c.fillRect(g - 8, h - 13, 7, 10); c.fillRect(g + 2, h - 13, 7, 9); }
  }
}
export function drawHofHouses(now: number) {
  const s = G.s;
  house(13.4, 13.2, 2.4, 1.7, 22, 16, '#ece0c4', '#d9c9a6', '#b48a4e', '#9c7440', true);
  house(18.4, 13.2, 1.1, 1.1, 15, 9, '#a89e8e', '#938a7b', '#6e6458', '#5c5349', false);
  const ch = iso3(18.95, 13.75, 30);
  c.fillStyle = '#5c5349'; c.fillRect(ch[0] - 3, ch[1] - 8, 6, 10);
  smokePuffs(ch[0], ch[1] - 10, now, s.smoke.length > 0);
  if (s.dog) house(14.4, 18.1, 0.6, 0.6, 7, 5, '#8a6440', '#755434', '#5a3b22', '#4a3020', false);
  if (has('packpferd')) {
    const [a, b] = iso(19.6, 16.2);
    c.strokeStyle = '#6b4a2b'; c.lineWidth = 2; ln(a - 20, b, a + 20, b - 10); ln(a - 20, b - 6, a + 20, b - 16);
    for (const o of [-20, 0, 20]) ln(a + o, b - o / 4 + 2, a + o, b - o / 4 - 16);
  }
}
export function drawVillageHouse(h: House) {
  house(h.x, h.y, h.w, h.d, 16, 11, '#e6d7b8', '#cfbf9c', h.c ? '#9a4434' : '#b48a4e', h.c ? '#7e3529' : '#9c7440', true);
}

export function drawHunter(now: number) {
  const s = G.s, h = s.h, [a, b] = iso(h.x, h.y), step = h.moving ? Math.sin(now / (s.pirsch ? 160 : 90)) * 3 : 0, tr = transport(), med = s.ep >= 2;
  if (tr === 'pferd') {
    const sx = a - h.fx * 22, sy = b - 2;
    c.fillStyle = 'rgba(0,0,0,.22)'; el(sx, sy + 2, 15, 4);
    c.save(); c.translate(sx, sy); c.scale(h.fx, 1);
    c.strokeStyle = '#3a2414'; c.lineWidth = 2.6;
    const sw = h.moving ? Math.sin(now / 110) * 3 : 0;
    for (const [x, i] of [[-9, 0], [-6, 1], [7, 0], [10, 1]]) ln(x, -14, x + (i ? sw : -sw), 0);
    c.fillStyle = '#7a5232'; el(0, -19, 13, 7); poly(9, -22, 13, -24, 19, -35, 15, -37); el(19, -35, 5, 3);
    c.fillStyle = '#3a2414'; poly(9, -24, 15, -36, 12, -37, 7, -25);
    if (s.carry.length) { c.fillStyle = SP[s.carry[0].sp].col; el(-2, -28, 10, 5); } else { c.fillStyle = '#a07a4a'; c.fillRect(-8, -27, 12, 6); }
    c.restore();
    c.strokeStyle = '#4a3020'; c.lineWidth = 1; ln(sx + 16 * h.fx, sy - 30, a, b - 16);
  } else if ((tr === 'schlitten' || tr === 'karren') && s.carry.length) {
    const sx = a - h.fx * 18, sy = b - 1;
    c.fillStyle = 'rgba(0,0,0,.2)'; el(sx, sy + 2, 13, 3.5);
    if (tr === 'karren') {
      c.fillStyle = '#8b6a45'; poly(sx - 12, sy - 10, sx + 12, sy - 14, sx + 12, sy - 4, sx - 12, sy);
      c.strokeStyle = '#4a3020'; c.lineWidth = 2; c.beginPath(); c.ellipse(sx, sy - 2, 5, 5, 0, 0, 7); c.stroke();
      c.fillStyle = SP[s.carry[0].sp].col; el(sx, sy - 14, 10, 5);
    } else {
      c.strokeStyle = '#5a3b22'; c.lineWidth = 2; ln(sx - 13, sy + 1, sx + 13, sy + 1); ln(sx + 13, sy + 1, sx + 16, sy - 3);
      c.fillStyle = '#8b6a45'; c.fillRect(sx - 11, sy - 4, 22, 4); c.fillStyle = SP[s.carry[0].sp].col; el(sx, sy - 8, 10, 5);
    }
    c.strokeStyle = '#4a3020'; c.lineWidth = 1; ln(sx + 10 * h.fx, sy - 5, a, b - 12);
  }
  c.fillStyle = 'rgba(0,0,0,.25)'; el(a, b, 7, 3);
  c.save(); c.translate(a, b); c.scale(h.fx, s.pirsch ? 0.8 : 1);
  c.strokeStyle = med ? '#3e2f22' : '#4a3020'; c.lineWidth = 2.6; ln(-2, -10, -2 - step * 0.6, 0); ln(2, -10, 2 + step * 0.6, 0);
  if (s.carry.length && tr === 'tragen') { c.fillStyle = SP[s.carry[0].sp].col; el(-6, -21, 6, 6); }
  c.fillStyle = med ? '#4f6b3a' : '#8a6038'; poly(-5, -23, 5, -23, 7, -9, -7, -9);
  c.fillStyle = med ? '#3b2a1c' : '#6f4a2a'; c.fillRect(-6, -14, 12, 2);
  if (med) { c.fillStyle = '#6b4a2b'; c.fillRect(-8, -24, 3, 12); c.strokeStyle = '#e8e0c8'; c.lineWidth = 1; for (let k = 0; k < 3; k++) ln(-7 + k, -24, -7 + k, -27); }
  c.strokeStyle = '#d29a6c'; c.lineWidth = 2.2; ln(4, -20, 8, -15);
  if (med) {
    c.strokeStyle = '#5a3b22'; c.lineWidth = 2; c.beginPath(); c.arc(6, -19, 10, -1.25, 1.25); c.stroke();
    c.strokeStyle = '#e8e0c8'; c.lineWidth = 0.8; const t = h.cd > 0 ? 0 : 3; ln(9.2 - t, -28.5, 9.2 - t, -9.5);
  } else if (h.cd < 0.9) { c.strokeStyle = '#6b4b2b'; c.lineWidth = 1.6; ln(-6, -4, 13, -38); c.fillStyle = '#9a958c'; poly(11, -36, 15, -35, 15, -42); }
  c.fillStyle = '#d29a6c'; el(0, -27, 4.2, 4.2);
  if (med) { c.fillStyle = '#3f5a30'; c.beginPath(); c.arc(0, -28, 5, Math.PI * 0.9, Math.PI * 2.05); c.fill(); poly(-5, -28, -3, -22, -7, -23); }
  else { c.fillStyle = '#3a2616'; c.beginPath(); c.arc(0, -28, 4.4, Math.PI, 0); c.fill(); el(-3, -26, 1.6, 3); }
  c.restore();
  c.strokeStyle = 'rgba(255,240,200,.55)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(a, b, 10, 4.5, 0, 0, 7); c.stroke();
}

export function drawDog(now: number) {
  const dg = G.s.dog;
  if (!dg) return;
  const [a, b] = iso(dg.x, dg.y), sw = dg.moving ? Math.sin(now / 60) * 2.5 : 0;
  c.fillStyle = 'rgba(0,0,0,.2)'; el(a, b, 7, 2.5);
  c.save(); c.translate(a, b); c.scale(dg.fx || 1, 1);
  c.strokeStyle = '#4a3020'; c.lineWidth = 1.8; legs([-5, -3, 3, 5], -6, sw);
  c.fillStyle = '#8a5a30'; el(0, -8, 7, 3.5); c.fillStyle = '#efe6d4'; el(2, -7, 3, 2);
  c.fillStyle = '#8a5a30'; el(7, -12, 3.4, 2.6); poly(9, -12, 12, -10.5, 9, -10); c.fillStyle = '#5a3a20'; poly(5.5, -14, 7.5, -14, 6, -9);
  c.strokeStyle = '#8a5a30'; c.lineWidth = 1.8; ln(-6, -9, -10, -13 + Math.sin(now / 80) * 3);
  c.restore();
  if (dg.hurt) { c.fillStyle = '#b01e14'; c.fillRect(a - 1, b - 20, 2, 6); c.fillRect(a - 3, b - 18, 6, 2); }
  if (dg.bark) { c.fillStyle = '#fff6dd'; el(a + 10, b - 22, 13, 7); c.fillStyle = '#3a2616'; c.font = 'bold 9px sans-serif'; c.fillText('Wuff!', a + 1, b - 19); }
}

export function drawAnimal(a: Animal, now: number, hover: boolean) {
  const [a0, b0] = iso(a.x, a.y), sp = SP[a.sp];
  const moving = a.st === 'flee' || a.st === 'charge' || a.st === 'stalk' || ((a.st === 'graze' || a.st === 'roam') && a.wait <= 0);
  const sw = moving ? Math.sin(now / (a.st === 'flee' || a.st === 'charge' ? 55 : 140) + a.id) * 3 : 0;
  const lift = a.fly ? 20 + Math.sin(now / 130 + a.id) * 2 : 0;
  const big = a.sp === 'baer' ? 14 : a.sp === 'hirsch' ? 11 : a.sp === 'schwein' || a.sp === 'wolf' ? 9 : a.sp === 'reh' ? 8 : 6;
  c.fillStyle = 'rgba(0,0,0,.22)'; el(a0, b0, big, 3);
  const danger = a.st === 'stalk' || a.st === 'charge' || a.st === 'threat';
  if (sp.pred) { c.strokeStyle = danger ? 'rgba(220,40,20,.95)' : 'rgba(220,40,20,.5)'; c.lineWidth = 2; c.beginPath(); c.ellipse(a0, b0, big + 4, 5, 0, 0, 7); c.stroke(); }
  const wet = inWater(a);
  c.save(); c.translate(a0, b0 - lift);
  if (hover) { c.strokeStyle = 'rgba(255,240,200,.9)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, lift, big + 3, 6, 0, 0, 7); c.stroke(); }
  c.scale(a.fx, 1);
  if (wet) { c.beginPath(); c.rect(-30, -60, 60, 58); c.clip(); }
  c.strokeStyle = '#3a2414'; c.lineWidth = 2;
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
    case 'schwein':
      legs([-6, -3, 4, 7], -5, sw * 0.7);
      c.fillStyle = sp.col; el(0, -8, 10, 6); c.fillStyle = '#2f241d'; el(-1, -12.5, 8, 2.4);
      c.fillStyle = sp.col; poly(7, -12, 15, -7, 15, -4, 7, -3); c.fillStyle = '#2b2019'; el(15, -5.5, 1.3, 1.9);
      c.fillStyle = sp.col; poly(8, -12, 10, -16, 11, -11); c.strokeStyle = '#e8dcc4'; c.lineWidth = 1; ln(13, -5, 14, -8);
      break;
    case 'biber':
      c.fillStyle = '#3b2a1c'; el(-9, -1.5, 4.5, 1.6); c.fillStyle = sp.col; el(0, -5, 7, 4.5); el(6, -6.5, 3.6, 3);
      c.fillStyle = '#e8dcc4'; c.fillRect(8.6, -5.2, 1.2, 1.6); c.fillStyle = '#111'; el(7, -7.6, 0.7, 0.7);
      break;
    case 'fuchs':
      c.lineWidth = 1.6; legs([-4, -2, 3, 5], -5, sw * 0.8);
      c.fillStyle = sp.col; el(0, -7, 7, 3.2); el(-9, -6, 5, 2.4); c.fillStyle = '#f2ece0'; el(-13, -6, 1.8, 1.6); el(5, -6, 2.4, 1.8);
      c.fillStyle = sp.col; el(7, -9, 3.2, 2.4); poly(9, -9, 13, -8, 9, -7.5); poly(5.5, -10.5, 6.5, -14, 8, -10.5); c.fillStyle = '#2a1a10'; el(13, -8.3, 0.8, 0.8);
      break;
    case 'marder':
      c.lineWidth = 1.4; legs([-4, -2, 3, 5], -3.5, sw * 0.6);
      c.fillStyle = sp.col; el(0, -5.5, 8, 2.4); el(-11, -5, 4.5, 1.8); c.fillStyle = '#e8c25a'; el(6, -5, 2.2, 1.6);
      c.fillStyle = sp.col; el(8, -7, 2.6, 2); poly(7, -8.5, 8, -10.5, 9, -8.5);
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
      if (a.sp === 'taube') {
        c.fillStyle = sp.col; el(0, -5, 5, 3); el(4, -8, 2.2, 2); c.fillStyle = '#f2f2f2'; el(3, -6.5, 1.2, 0.9);
        c.fillStyle = '#e0a060'; poly(6, -8.5, 7.8, -8, 6, -7.5); c.fillStyle = '#6d7280'; poly(-4, -6, -8, -6, -4, -4);
      } else {
        c.fillStyle = sp.col; el(0, -6, 7, 4); poly(-6, -7, -10, -9, -6, -4); c.fillStyle = '#d8d4c8'; el(1, -4.5, 5, 2);
        c.strokeStyle = '#5b5850'; c.lineWidth = 2.4; ln(4, -8, 8, -15); c.fillStyle = '#5b5850'; el(8.6, -16, 2.4, 1.8);
        c.fillStyle = '#e08a3a'; poly(10, -17, 13.5, -16, 10, -15.2);
      }
  }
  c.restore();
  const top = a.sp === 'baer' ? (a.st === 'threat' ? 54 : 36) : a.sp === 'hirsch' ? 44 : 30;
  if (a.st === 'alert' || danger) {
    const red = !!sp.pred;
    c.fillStyle = red ? '#c8431e' : '#fff6dd'; el(a0, b0 - top - lift, 5.5, 6.5);
    c.fillStyle = red ? '#fff6dd' : '#c8431e'; c.fillRect(a0 - 1, b0 - top - 5 - lift, 2, 6); c.fillRect(a0 - 1, b0 - top + 2.5 - lift, 2, 2);
  }
  if (a.wound) { c.fillStyle = '#b01e14'; el(a0, b0 - 18 - lift, 2, 2); }
}

function marker(a: number, b: number, now: number, col: string) {
  const j = Math.sin(now / 250) * 2; c.fillStyle = col; poly(a - 4, b - 24 + j, a + 4, b - 24 + j, a, b - 18 + j);
}
export function drawCarcass(o: Carcass, now: number) {
  const [a, b] = iso(o.x, o.y), sp = SP[o.sp];
  const s = o.sp === 'baer' ? 1.3 : o.sp === 'hirsch' ? 1 : o.sp === 'schwein' || o.sp === 'wolf' ? 0.85 : o.sp === 'reh' ? 0.75 : 0.55;
  c.fillStyle = 'rgba(0,0,0,.2)'; el(a, b + 1, 12 * s, 3.5 * s); c.fillStyle = sp.col; el(a, b - 3 * s, 11 * s, 4 * s);
  c.strokeStyle = '#3a2414'; c.lineWidth = 1.6; ln(a - 4 * s, b - 1, a - 7 * s, b + 4 * s); ln(a + 3 * s, b - 1, a + 7 * s, b + 3 * s);
  if (o.m) { c.strokeStyle = '#e0cfa5'; c.lineWidth = 1.3; ln(a + 10 * s, b - 5, a + 16, b - 12); ln(a + 13, b - 8, a + 12, b - 13); }
  marker(a, b, now, '#fff3d0');
}
export function drawTrap(t: Trap, now: number) {
  const [a, b] = iso(t.x, t.y);
  if (G.s.ep >= 2 && has('kastenfalle')) {
    c.fillStyle = '#7a5a38'; poly(a - 8, b - 2, a + 6, b - 6, a + 10, b - 1, a - 4, b + 3);
    c.fillStyle = '#8f6c45'; poly(a - 8, b - 2, a - 8, b - 10, a + 6, b - 14, a + 6, b - 6);
    c.fillStyle = '#6b4e30'; poly(a + 6, b - 6, a + 6, b - 14, a + 10, b - 9, a + 10, b - 1);
  } else {
    c.strokeStyle = '#5a3b22'; c.lineWidth = 2; ln(a, b, a, b - 12);
    c.strokeStyle = '#c8b48a'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(a + 5, b - 1, 5, 2.2, 0, 0, 7); c.stroke(); ln(a, b - 10, a + 4, b - 2);
  }
  if (t.c) { c.fillStyle = SP[t.c.sp].col; el(a + 6, b - 3, 4.5, 2.4); marker(a, b - 2, now, '#ffd36a'); }
}
