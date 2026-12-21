// Geführter erster Tag: Logik ohne Oberfläche (Übungswild, Fortschritt). Texte und Anzeige stehen in ui/tutorial.ts.
import { G, R, dist } from './game';
import { CAMP, H, W, WALD, T, ix, nearHof, okFor } from './map';
import type { Animal } from './types';

/** Schritt, in dem das Übungswild gejagt wird – der erste Treffer sitzt dann sicher. */
export const TUT_HUNT = 2;
export const tutorialActive = () => G.s.tut >= 0;
export const tutorialPrey = () => G.s.an.find(a => a.tut);

/** Setzt ein ruhiges Wildschwein in Sichtweite und dreht den Wind so, dass es den Jäger nicht wittert. */
export function spawnTutorialPrey(): Animal | null {
  const s = G.s, h = s.h;
  for (let k = 0; k < 400; k++) {
    const ang = R() * Math.PI * 2, d = 6 + R() * 2;
    const x = h.x + Math.cos(ang) * d, y = h.y + Math.sin(ang) * d;
    if (x < 2 || y < 2 || x > W - 2 || y > H - 2 || !okFor('schwein', x, y) || T[ix(x | 0, y | 0)] === WALD || nearHof(x, y, 4)) continue;
    const herd = s.nid++;
    const a: Animal = { id: s.nid++, sp: 'schwein', x, y, herd, st: 'graze', tx: x, ty: y, wait: 1e6, fx: 1, t: 0, dt: 0, m: 0, hp: 1, tut: 1 };
    s.herds[herd] = { x, y };
    s.an.push(a);
    s.wind = { a: Math.atan2(h.y - y, h.x - x), s: 0.3 }; // Wind weht vom Wild zum Jäger
    return a;
  }
  return null;
}

/** Ist der Jäger am Lager? */
export const atCamp = () => dist(G.s.h, CAMP) < 2.6;
