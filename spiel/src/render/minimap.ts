// Übersichtskarte: Gelände (vorgezeichnet je Epoche und Jahreszeit), Jäger, Hof, Fallen, Ansitze, Beute und Bildausschnitt.
import { G, season } from '../core/game';
import { CAMP, H, W, T, houses, ix } from '../core/map';
import { TH, TW, cam, view } from './camera';
import { PAL } from './sprites';

const K = 1 / 16;                       // Maßstab: 64×32-Kachel → 4×2 Pixel
const OX = (H * TW) / 2;                // Verschiebung, damit links bei 0 beginnt
export const MINI_W = ((W + H) * TW) / 2 * K, MINI_H = ((W + H) * TH) / 2 * K;
const base = document.createElement('canvas');
let baseKey = '';

const mx = (x: number, y: number) => ((x - y) * TW / 2 + OX) * K;
const my = (x: number, y: number) => ((x + y) * TH / 2) * K;

function drawBase() {
  const key = `${G.s.ep}-${season()}`;
  if (key === baseKey) return;
  baseKey = key;
  base.width = MINI_W; base.height = MINI_H;
  const c = base.getContext('2d')!, P = PAL[season()];
  const col = [P.g, P.m, P.f, P.w, P.s, P.fu, P.we, P.ac, P.w, '#9a958a', '#6f7175'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = mx(x, y), b = my(x, y);
    c.fillStyle = col[T[ix(x, y)]];
    c.beginPath(); c.moveTo(a, b); c.lineTo(a + 2, b + 1); c.lineTo(a, b + 2); c.lineTo(a - 2, b + 1); c.closePath(); c.fill();
  }
  c.fillStyle = '#7e3529';
  for (const h of houses) c.fillRect(mx(h.x + 0.5, h.y + 0.5) - 1.5, my(h.x + 0.5, h.y + 0.5) - 1.5, 3, 3);
}

/** Zeichnet die Übersichtskarte in das gegebene Canvas (CSS-Größe w×h). */
export function drawMinimap(cv: HTMLCanvasElement) {
  const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  drawBase();
  const c = cv.getContext('2d')!, sc = w / MINI_W, s = G.s;
  c.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0);
  c.clearRect(0, 0, MINI_W, MINI_H);
  c.drawImage(base, 0, 0);
  const dot = (x: number, y: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(mx(x, y), my(x, y) + 1, r, 0, 7); c.fill(); };
  dot(CAMP.x, CAMP.y, 3, '#3a2616');
  for (const t of s.traps) dot(t.x, t.y, t.c ? 2.4 : 1.6, t.c ? '#ffd36a' : '#5a3b22');
  for (const p of s.stands) dot(p.x, p.y, 2, '#7a5532');
  for (const o of s.carc) dot(o.x, o.y, 2.4, '#fff3d0');
  dot(s.h.x, s.h.y, 3.2, '#c8431e');
  // sichtbarer Ausschnitt
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.2 / sc;
  const vw = view.w / view.zoom, vh = view.h / view.zoom;
  c.strokeRect((cam.x - vw / 2 + OX) * K, (cam.y - vh / 2) * K, vw * K, vh * K);
}

/** Klick auf die Übersichtskarte → Weltpunkt, auf den die Kamera springen soll (in Bildschirm-Iso-Koordinaten). */
export function minimapToCam(px: number, py: number, cssW: number): [number, number] {
  const sc = cssW / MINI_W;
  return [px / sc / K - OX, py / sc / K];
}
