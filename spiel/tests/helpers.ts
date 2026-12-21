import { G } from '../src/core/game';
import { buildMap } from '../src/core/map';
import { newState, type Store } from '../src/core/state';
import type { GameState } from '../src/core/types';

export class MemoryStore implements Store {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
}

/** Frisches Spiel mit festem Zufall und Speicher im Arbeitsspeicher. */
export function setup(patch: Partial<GameState> = {}, seed = 42) {
  let x = seed;
  G.rng = () => ((x = (x * 16807) % 2147483647) / 2147483647);
  G.store = new MemoryStore();
  G.listeners = [];
  G.shot = null;
  G.s = Object.assign(newState(), patch);
  buildMap(G.s.ep);
  const events: unknown[] = [];
  G.listeners.push(e => events.push(e));
  return events;
}
