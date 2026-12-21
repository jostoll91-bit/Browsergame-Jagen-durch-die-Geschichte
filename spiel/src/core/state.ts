// Spielstand: anlegen, migrieren, speichern. Speicher wird übergeben, damit Tests ohne Browser laufen.
import { CAMP } from './map';
import { SAVE_V } from './data';
import type { GameState } from './types';

export const SAVE_KEY = 'jagen_spielstand';
export const BEST_KEY = 'jagen_bestzeiten';
// Schlüssel des Prototyps (gleiche Domain auf GitHub Pages) – wird beim ersten Start übernommen
export const PROTO_SAVE_KEY = 'jagd_save_v1';
export const PROTO_BEST_KEY = 'jagd_best_v1';

export function newState(): GameState {
  return {
    v: SAVE_V, ep: 1, day: 1, tm: 360, speed: 1, mu: 10, wi: 0, nid: 1, arrows: 0, dog: null, tr: '',
    h: { x: CAMP.x + 1.2, y: CAMP.y + 0.9, path: [], fx: 1, cd: 0, hunt: 0, goal: null, moving: 0 },
    pirsch: 0, carry: [], an: [], carc: [], blood: [], traps: [], stands: [], kirrungen: [], queue: [], smoke: [], tan: [], craft: [],
    contracts: [], contractsDone: 0, callUntil: 0, trophies: {},
    inv: { fleisch: [], rauch: 0, fell: 0, leder: 0, pelz: 0, edel: 0, balg: 0, wolfsfell: 0, baerfell: 0, geweih: 0, federn: 0 },
    tech: {}, ms: {}, killed: {}, herds: {}, wind: { a: 0, s: 0.5 }, trapClock: 0, earned: 0,
    today: { k: 0, s: 0, v: 0 }, help: 1, done: 0, warn: 0, test: 0,
  };
}

/** Hebt ältere Spielstände (auch aus dem Prototyp) auf die aktuelle Version. Unbekanntes → null. */
export function migrate(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, any>;
  if (typeof s.v !== 'number' || s.v > SAVE_V) return null;
  const fresh = newState() as unknown as Record<string, any>;
  if (s.v === 1) { // Prototyp Steinzeit
    s.ep = 1; if (s.done) s.done = 0; s.v = 2;
  }
  if (s.v === 2) s.v = 3; // Prototyp Mittelalter: gleiche Struktur, fehlende Felder werden unten ergänzt
  if (s.v === 3) s.v = 4; // Version 4: Aufträge, Ansitze, Kirrungen, Transportwahl, Epochen 3–5
  for (const k in fresh) if (s[k] === undefined) s[k] = fresh[k];
  for (const k in fresh.inv) if (s.inv[k] === undefined) s.inv[k] = fresh.inv[k];
  return s as GameState;
}

export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void }

export function saveState(store: Store, s: GameState) { try { store.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* Speicher voll oder gesperrt */ } }

export function loadState(store: Store): GameState | null {
  try {
    const own = store.getItem(SAVE_KEY);
    if (own) return migrate(JSON.parse(own));
    const proto = store.getItem(PROTO_SAVE_KEY);
    if (proto) return migrate(JSON.parse(proto));
  } catch { /* beschädigter Spielstand → neues Spiel */ }
  return null;
}

export function loadBests(store: Store): Record<string, number> {
  try { return JSON.parse(store.getItem(BEST_KEY) || store.getItem(PROTO_BEST_KEY) || '{}'); } catch { return {}; }
}
export function saveBests(store: Store, b: Record<string, number>) { try { store.setItem(BEST_KEY, JSON.stringify(b)); } catch { /* egal */ } }
