// Lokale Bestenliste: jeder Spieldurchlauf mit Namen und den Spieltagen bis „Heute“ und bis zum Meisterjäger.
// Liegt nur im Browser (kein Server) und wandert mit der Sicherungsdatei.
import { G } from './game';
import type { Store } from './state';
import type { ModusId } from './types';

export interface Run {
  id: string; name: string; started: number; updated: number;
  ep: number; day: number;
  heute: number | null;   // Spieltag, an dem „Heute“ erreicht wurde
  meister: number | null; // Spieltag des Meisterjägers
  modus?: ModusId;        // fehlt bei älteren Einträgen = langes Spiel
}

export const RUNS_KEY = 'jagen_bestenliste';
export const MAX_RUNS = 50;

export function loadRuns(store: Store): Run[] {
  try { const r = JSON.parse(store.getItem(RUNS_KEY) || '[]'); return Array.isArray(r) ? r : []; } catch { return []; }
}
export function saveRuns(store: Store, runs: Run[]) {
  // Ältere unfertige Durchläufe fliegen zuerst raus, wenn es zu viele werden
  const keep = [...runs].sort((a, b) => Number(!!b.heute) - Number(!!a.heute) || b.updated - a.updated).slice(0, MAX_RUNS);
  try { store.setItem(RUNS_KEY, JSON.stringify(keep)); } catch { /* egal */ }
}

export const newRunId = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Trägt den aktuellen Durchlauf ein oder aktualisiert ihn. Testmodus-Spiele zählen nicht. */
export function recordRun(now = Date.now()) {
  const s = G.s, store = G.store;
  if (!store || s.test || !s.runId) return;
  const runs = loadRuns(store);
  let r = runs.find(x => x.id === s.runId);
  if (!r) { r = { id: s.runId, name: s.name, started: now, updated: now, ep: 1, day: 1, heute: null, meister: null }; runs.push(r); }
  r.name = s.name; r.updated = now; r.modus = s.modus; r.ep = s.ep; r.day = s.day;
  r.heute = s.ms.epoche4 || null; r.meister = s.ms.meister || null;
  saveRuns(store, runs);
}

/** Rangliste: fertige Durchläufe nach Spieltagen, die wenigsten zuerst. */
export function ranking(runs: Run[], key: 'heute' | 'meister', n = 10, modus: ModusId = 'lang') {
  return runs.filter(r => r[key] && (r.modus || 'lang') === modus).sort((a, b) => a[key]! - b[key]! || a.updated - b.updated).slice(0, n);
}

/** Beim Import: Durchläufe zusammenführen, bei gleicher Kennung gilt der neuere Stand. */
export function mergeRuns(a: Run[], b: Run[]) {
  const m = new Map<string, Run>();
  for (const r of [...a, ...b]) {
    if (!r || typeof r.id !== 'string') continue;
    const old = m.get(r.id);
    if (!old || r.updated > old.updated) m.set(r.id, r);
  }
  return [...m.values()];
}

export const cleanName = (n: string) => n.replace(/[<>&"]/g, '').trim().slice(0, 24) || 'Jäger';
