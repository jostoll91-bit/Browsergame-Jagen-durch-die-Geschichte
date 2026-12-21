// Isometrische Projektion und Kamera. 2:1-Kacheln, 64×32 Pixel.
import { H, W } from '../core/map';

export const TW = 64, TH = 32;
export const view = { w: 1, h: 1, dpr: 1, zoom: 1 };
export const cam = { x: 0, y: 0 };

export const iso = (x: number, y: number): [number, number] => [(x - y) * TW / 2, (x + y) * TH / 2];
/** Weltpunkt mit Höhe z (Pixel) → Bildschirmkoordinaten im Weltraster. */
export const iso3 = (x: number, y: number, z: number): [number, number] => { const [a, b] = iso(x, y); return [a, b - z]; };
export const toScreen = (x: number, y: number): [number, number] => {
  const [a, b] = iso(x, y);
  return [(a - cam.x) * view.zoom + view.w / 2, (b - cam.y) * view.zoom + view.h / 2];
};
export const toTile = (px: number, py: number): [number, number] => {
  const a = ((px - view.w / 2) / view.zoom + cam.x) / (TW / 2), b = ((py - view.h / 2) / view.zoom + cam.y) / (TH / 2);
  return [(a + b) / 2, (b - a) / 2];
};
export function clampCam() {
  cam.x = Math.max(-H * TW / 2, Math.min(W * TW / 2, cam.x));
  cam.y = Math.max(0, Math.min((W + H) * TH / 2, cam.y));
}
export function centerOn(x: number, y: number) { [cam.x, cam.y] = iso(x, y); clampCam(); }
export function zoomAt(px: number, py: number, factor: number) {
  const wx = (px - view.w / 2) / view.zoom + cam.x, wy = (py - view.h / 2) / view.zoom + cam.y;
  view.zoom = Math.max(0.6, Math.min(2.2, view.zoom * factor));
  cam.x = wx - (px - view.w / 2) / view.zoom; cam.y = wy - (py - view.h / 2) / view.zoom;
  clampCam();
}
export function onScreen(a: number, b: number, m = 80) {
  const sx = (a - cam.x) * view.zoom + view.w / 2, sy = (b - cam.y) * view.zoom + view.h / 2, z = view.zoom;
  return sx > -m * z && sx < view.w + m * z && sy > -m * 1.5 * z && sy < view.h + m * z;
}
