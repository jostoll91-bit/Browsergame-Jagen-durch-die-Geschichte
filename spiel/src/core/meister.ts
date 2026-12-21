// Ziel der letzten Epoche: Meisterjäger = vier Trophäen + Abschussplan + eigenes Revier (Werte in epochen.json).
import { TROPHIES } from './data';
import { E, G, curN, emit, log } from './game';
import { milestone } from './progress';
import type { SpeciesId } from './types';

export const meisterZiel = () => E().meister || null;

/** Erlegtes Wild für den Abschussplan zählen (nur in der Epoche mit Meisterziel). */
export function zaehleAbschuss(sp: SpeciesId) {
  const z = meisterZiel(), s = G.s;
  if (!z || s.ms.meister) return;
  z.plan.forEach((p, i) => { if (p.sp.includes(sp)) s.plan[i] = (s.plan[i] || 0) + 1; });
}

export const planErfuellt = () => { const z = meisterZiel(); return !!z && z.plan.every((p, i) => (G.s.plan[i] || 0) >= p.anzahl); };
export const trophaeenKomplett = () => TROPHIES.every(k => G.s.trophies[k]);

/** Eigenes Revier pachten. */
export function pachten() {
  const z = meisterZiel(), s = G.s;
  if (!z || s.pacht || s.mu < z.pacht) return;
  s.mu -= z.pacht; s.pacht = 1;
  log(`Du hast ein eigenes Revier gepachtet (${z.pacht} ${curN()}).`, 'g');
  pruefeMeister();
}

export function pruefeMeister() {
  const s = G.s;
  if (!meisterZiel() || s.ms.meister) return;
  if (trophaeenKomplett() && planErfuellt() && s.pacht) { milestone('meister'); emit({ type: 'master', day: s.day }); }
}
