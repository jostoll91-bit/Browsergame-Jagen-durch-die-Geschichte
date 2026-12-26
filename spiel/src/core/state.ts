// Spielstand: anlegen, migrieren, speichern. Speicher wird übergeben, damit Tests ohne Browser laufen.
import { CAMP } from './map';
import { SAVE_V } from './data';
import type { GameState } from './types';
import { loadRuns, mergeRuns, newRunId, saveRuns } from './runs';

export const SAVE_KEY = 'jagen_spielstand';
export const BEST_KEY = 'jagen_bestzeiten';
// Schlüssel des früheren Prototyps (gleiche Domain auf GitHub Pages) – alte Stände werden beim ersten Start weiter übernommen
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
    today: { k: 0, s: 0, v: 0 }, help: 1, done: 0, warn: 0, test: 0, tut: 0,
    runId: newRunId(), name: 'Jäger', plan: [], pacht: 0, modus: 'lang',
    ratWeg: {}, zielWeg: '', zielEp: 0, gesehen: {},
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
  if (s.v === 4) { s.v = 5; s.tut = -1; } // Version 5: geführter erster Tag – wer schon spielt, bekommt ihn nicht mehr
  if (s.v === 5) { s.v = 6; } // Version 6: Durchlauf-Kennung und Name für die Bestenliste (werden unten ergänzt)
  if (s.v === 6) { s.v = 7; } // Version 7: Abschussplan und Revierpacht für den Meisterjäger (werden unten ergänzt)
  if (s.v === 7) { s.v = 8; s.modus = 'lang'; } // Version 8: Spielart; bisherige Spiele sind lange Spiele
  if (s.v === 8) { s.v = 9; s.zielEp = s.ep; s.gesehen = { hund: 1, ansitz: 1, locken: 1 }; } // Version 9: Rat, Zielkarte, erklärte Knöpfe – wer schon spielt, kennt die Knöpfe
  for (const k in fresh) if (s[k] === undefined) s[k] = fresh[k];
  for (const k in fresh.inv) if (s.inv[k] === undefined) s.inv[k] = fresh.inv[k];
  return s as GameState;
}

export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem?(k: string): void }

// ---------------- Speicherplätze ----------------

export const SLOTS = 3;
const ACTIVE_KEY = 'jagen_aktiver_platz';
const slotKey = (n: number) => `jagen_platz_${n}`;

export function activeSlot(store: Store): number {
  const n = Number(store.getItem(ACTIVE_KEY));
  return n >= 1 && n <= SLOTS ? n : 1;
}
export function setActiveSlot(store: Store, n: number) { try { store.setItem(ACTIVE_KEY, String(n)); } catch { /* egal */ } }

/** Speichert in den aktiven Platz (mit Zeitstempel für die Übersicht). */
export function saveState(store: Store, s: GameState, slot = activeSlot(store)) {
  try { store.setItem(slotKey(slot), JSON.stringify({ ...s, savedAt: Date.now() })); } catch { /* Speicher voll oder gesperrt */ }
}

export function loadSlot(store: Store, n: number): GameState | null {
  try { const raw = store.getItem(slotKey(n)); return raw ? migrate(JSON.parse(raw)) : null; } catch { return null; }
}
export function deleteSlot(store: Store, n: number) {
  try { if (store.removeItem) store.removeItem(slotKey(n)); else store.setItem(slotKey(n), ''); } catch { /* egal */ }
}
export interface SlotInfo { n: number; ep: number; day: number; mu: number; test: number; savedAt: number }
export function slotInfo(store: Store, n: number): SlotInfo | null {
  try {
    const raw = store.getItem(slotKey(n));
    if (!raw) return null;
    const s = JSON.parse(raw);
    return { n, ep: s.ep || 1, day: s.day || 1, mu: s.mu || 0, test: s.test || 0, savedAt: s.savedAt || 0 };
  } catch { return null; }
}

/** Lädt den aktiven Platz; ältere Stände (eigene Version 3/4 oder Prototyp) werden einmalig in Platz 1 übernommen. */
export function loadState(store: Store): GameState | null {
  const own = loadSlot(store, activeSlot(store));
  if (own) return own;
  try {
    for (const key of [SAVE_KEY, PROTO_SAVE_KEY]) {
      const raw = store.getItem(key);
      if (!raw) continue;
      const s = migrate(JSON.parse(raw));
      if (s) { setActiveSlot(store, 1); saveState(store, s, 1); return s; }
    }
  } catch { /* beschädigter Spielstand → neues Spiel */ }
  return null;
}

export function loadBests(store: Store): Record<string, number> {
  try { return JSON.parse(store.getItem(BEST_KEY) || store.getItem(PROTO_BEST_KEY) || '{}'); } catch { return {}; }
}
export function saveBests(store: Store, b: Record<string, number>) { try { store.setItem(BEST_KEY, JSON.stringify(b)); } catch { /* egal */ } }

// ---------------- Export / Import ----------------

export const EXPORT_KIND = 'jagen-durch-die-geschichte';

/** Alles, was zum Sichern gehört, als Text: aktueller Spielstand und Bestzeiten. */
export function exportData(store: Store, s: GameState): string {
  return JSON.stringify({ kind: EXPORT_KIND, version: s.v, exportedAt: new Date().toISOString(), state: s, bests: loadBests(store), runs: loadRuns(store) }, null, 1);
}

/** Liest eine Sicherungsdatei. Gibt den Spielstand zurück und übernimmt bessere Bestzeiten; bei Fehlern eine Meldung. */
export function importData(store: Store, text: string): { state: GameState } | { error: string } {
  let d: any;
  try { d = JSON.parse(text); } catch { return { error: 'Die Datei ist keine gültige Sicherung.' }; }
  if (!d || d.kind !== EXPORT_KIND) return { error: 'Die Datei stammt nicht aus diesem Spiel.' };
  const s = migrate(d.state);
  if (!s) return { error: 'Der Spielstand ist zu neu oder beschädigt.' };
  if (d.bests && typeof d.bests === 'object') {
    const b = loadBests(store);
    for (const [k, v] of Object.entries(d.bests)) if (typeof v === 'number' && (!b[k] || v < b[k])) b[k] = v;
    saveBests(store, b);
  }
  if (Array.isArray(d.runs)) saveRuns(store, mergeRuns(loadRuns(store), d.runs));
  return { state: s };
}
