import { describe, expect, it } from 'vitest';
import { G } from '../src/core/game';
import { EP } from '../src/core/data';
import { die } from '../src/core/animals';
import { migrate } from '../src/core/state';
import { meisterZiel, pachten, planErfuellt } from '../src/core/meister';
import { runBot } from '../sim/bot';
import { setup } from './helpers';
import type { Animal, SpeciesId } from '../src/core/types';

const tier = (sp: SpeciesId, m = 0): Animal => ({ id: Math.floor(Math.random() * 1e6), sp, x: 5.5, y: 5.5, herd: 0, st: 'graze', tx: 5, ty: 5, wait: 0, fx: 1, t: 0, dt: 0, m, hp: 1 });

describe('Meisterjäger (letzte Epoche)', () => {
  it('braucht Trophäen, Abschussplan und Revierpacht', () => {
    const z = EP[5].meister!;
    setup({ ep: 5, mu: z.pacht, plan: [], pacht: 0, trophies: {} });
    for (const sp of ['hirsch', 'dam', 'reh', 'mufflon'] as SpeciesId[]) { G.s.an.push(tier(sp, 1)); die(G.s.an[G.s.an.length - 1], false); }
    expect(G.s.ms.meister).toBeUndefined(); // Trophäen allein reichen nicht mehr
    z.plan.forEach(p => { for (let i = 0; i < p.anzahl; i++) { const a = tier(p.sp[0]); G.s.an.push(a); die(a, false); } });
    expect(planErfuellt()).toBe(true);
    expect(G.s.ms.meister).toBeUndefined();
    pachten();
    expect(G.s.pacht).toBe(1);
    expect(G.s.mu).toBe(0);
    expect(G.s.ms.meister).toBeGreaterThan(0);
  });
  it('gibt es nur in der letzten Epoche', () => {
    setup({ ep: 4 });
    expect(meisterZiel()).toBeNull();
  });
  it('alte Spielstände bekommen leeren Plan und keine Pacht', () => {
    const s = migrate({ v: 6, inv: { fleisch: [] }, tech: {}, an: [] })!;
    expect(s.plan).toEqual([]);
    expect(s.pacht).toBe(0);
  });
});

describe('Simulation (Bot-Jäger)', () => {
  it('spielt einige Tage ohne Fehler und verdient Geld', () => {
    const r = runBot(7, 'normal', 4);
    expect(r.tage).toBe(4);
    const ein = Object.values(r.epochen[0].einnahmen).reduce((a, b) => a + b, 0);
    expect(ein).toBeGreaterThan(0);
  });
});
