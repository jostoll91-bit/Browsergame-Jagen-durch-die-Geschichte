import { describe, expect, it } from 'vitest';
import { EP, LAST_EPOCH, SAVE_V, TECH, TRANSPORT } from '../src/core/data';
import { G, cap, maxStands, onStand, range, reload, spoilFresh, transport, transports } from '../src/core/game';
import { GLEIS, STRASSE, T, CAMP } from '../src/core/map';
import { detect, spawnDay } from '../src/core/animals';
import { shoot, resolveShot, PROTECTED_FINE } from '../src/core/hunter';
import { endDay, epochJump, newGame, toEpoch } from '../src/core/day';
import { research } from '../src/core/progress';
import { buildStand, call, contractBonus, deliver, morningContracts } from '../src/core/revier';
import { migrate } from '../src/core/state';
import type { Animal } from '../src/core/types';
import { setup } from './helpers';

function animal(patch: Partial<Animal>): Animal {
  const a: Animal = { id: G.s.nid++, sp: 'reh', x: G.s.h.x + 5, y: G.s.h.y, herd: 999, st: 'graze', tx: 0, ty: 0, wait: 5, fx: 1, t: 0, dt: 0, m: 0, hp: 1, ...patch };
  a.tx = a.x; a.ty = a.y;
  G.s.an.push(a);
  return a;
}

describe('Epochen 3–5', () => {
  it('jede Epoche hat Tiere, Forschung und Waffenwerte; die Reichweite steigt', () => {
    let last = 0;
    for (let ep = 1; ep <= LAST_EPOCH; ep++) {
      expect(TECH[ep].length).toBeGreaterThan(5);
      expect(Object.keys(EP[ep].fauna).length).toBeGreaterThan(3);
      expect(EP[ep].range).toBeGreaterThan(last);
      last = EP[ep].range;
      setup({ ep });
      spawnDay();
      expect(G.s.an.length).toBeGreaterThan(10);
    }
  });
  it('man kann von der Steinzeit bis in die heutige Zeit springen', () => {
    setup({ ep: 1, mu: 99999 });
    for (let ep = 1; ep < LAST_EPOCH; ep++) {
      for (const t of TECH[ep]) if (t.key) G.s.tech[t.id] = 1;
      epochJump();
      expect(G.s.ep).toBe(ep + 1);
    }
    expect(G.s.ms.epoche4).toBeTruthy();
    expect(EP[G.s.ep].next).toBeNull();
    expect(G.s.dog).not.toBeNull(); // Hund gehört ab der Frühen Neuzeit dazu
  });
  it('die Karte bekommt Eisenbahn und Straßen', () => {
    setup(); toEpoch(4);
    expect(T.some(t => t === GLEIS)).toBe(true);
    toEpoch(5);
    expect(T.some(t => t === STRASSE)).toBe(true);
  });
  it('Feuerwaffen sind laut: Wild im Umkreis flieht', () => {
    setup(); toEpoch(3);
    G.s.an = [];
    const target = animal({ x: G.s.h.x + 3 }), near = animal({ x: G.s.h.x + 4, y: G.s.h.y + 3 }), far = animal({ x: G.s.h.x + 15 });
    shoot(target);
    expect(near.st).toBe('flee');
    expect(far.st).toBe('graze');
    expect(G.s.arrows).toBe(EP[3].ammo!.start - 1);
  });
  it('geschützte Arten kosten eine Strafe', () => {
    setup(); toEpoch(5);
    G.s.an = []; G.s.mu = 1000;
    const w = animal({ sp: 'wolf', x: G.s.h.x + 2 });
    G.shot = { x0: 0, y0: 0, x1: 0, y1: 0, t: 1, id: w.id, hit: true, kill: true, arrow: false, gun: true };
    resolveShot();
    expect(G.s.mu).toBe(1000 - PROTECTED_FINE);
    expect(G.s.carc.length).toBe(0);
  });
  it('Kühlung lässt Fleisch länger halten, Hinterlader lädt schneller', () => {
    setup(); toEpoch(3);
    const base = spoilFresh();
    G.s.tech.eiskeller = 1;
    expect(spoilFresh()).toBeCloseTo(base * 2.5);
    toEpoch(4);
    const r = reload();
    G.s.tech.hinterlader = 1;
    expect(reload()).toBeCloseTo(r / 2);
  });
  it('Transportmittel sind wählbar; zu Fuß geht immer', () => {
    setup(); toEpoch(5);
    expect(transport()).toBe('gelaende');
    G.s.tech.quad = 1;
    expect(transports()).toEqual(expect.arrayContaining(['tragen', 'gelaende', 'quad']));
    G.s.tr = 'tragen';
    expect(cap()).toBe(TRANSPORT.tragen.cap);
  });
  it('Testmodus startet in jeder Epoche', () => {
    for (const ep of [2, 3, 4, 5]) { setup(); newGame(ep); expect(G.s.ep).toBe(ep); expect(G.s.test).toBe(1); }
  });
});

describe('Aufträge', () => {
  it('pünktliche Lieferung bringt Marktpreis plus Bonus und Wissen', () => {
    setup({ ep: 2, mu: 0, wi: 0 });
    G.s.contracts = [{ id: 1, giver: 'Der Grundherr', why: 'für das Erntefest', k: 'fell', n: 2, due: 5 }];
    G.s.inv.fell = 2;
    const bonus = contractBonus(G.s.contracts[0]);
    expect(bonus).toBeGreaterThan(0);
    deliver(1);
    expect(G.s.mu).toBe(2 * 6 + bonus);
    expect(G.s.wi).toBe(4);
    expect(G.s.contracts.length).toBe(0);
    expect(G.s.ms.auftrag).toBeTruthy();
  });
  it('ohne Ware keine Lieferung, abgelaufene Aufträge verfallen', () => {
    setup({ ep: 2, day: 3 });
    G.s.contracts = [{ id: 999, giver: 'x', why: 'y', k: 'fell', n: 2, due: 2 }];
    deliver(999);
    expect(G.s.contracts.length).toBe(1);
    morningContracts();
    expect(G.s.contracts.some(c => c.id === 999)).toBe(false);
  });
  it('morgens kommen neue Aufträge, nie mehr als erlaubt', () => {
    setup({ ep: 3 });
    for (let i = 0; i < 20; i++) { spawnDay(); endDay(); }
    expect(G.s.contracts.length).toBeGreaterThan(0);
    expect(G.s.contracts.length).toBeLessThanOrEqual(2);
  });
});

describe('Ansitz und Lockrufe', () => {
  it('auf dem Ansitz sieht dich Wild schlechter und du schießt weiter', () => {
    setup({ ep: 2, mu: 500, wi: 100 });
    G.s.h.x = CAMP.x + 8; G.s.h.y = CAMP.y + 0.5;
    expect(maxStands()).toBe(0);
    research('ansitzleiter');
    const r0 = range();
    buildStand();
    expect(G.s.stands.length).toBe(1);
    expect(onStand()).toBe(true);
    expect(range()).toBeCloseTo(r0 + 0.5);
    G.s.wind = { a: Math.PI, s: 0.3 }; // Wind weht vom Reh zum Jäger
    const a = animal({ sp: 'reh', x: G.s.h.x + 3, y: G.s.h.y });
    expect(detect(a)).toBeNull();
    G.s.stands = [];
    G.s.h.moving = 1;
    expect(detect(a)).toBe('see');
  });
  it('Lockrufe ziehen passendes Wild heran – in der richtigen Jahreszeit', () => {
    setup({ ep: 2, day: 8 }); // Sommer
    G.s.tech.lockrufe = 1;
    G.s.an = [];
    const rehe = [0, 1, 2, 3, 4, 5].map(i => animal({ sp: 'reh', x: G.s.h.x + 8, y: G.s.h.y + i * 0.5, herd: 100 + i }));
    call('fiepen');
    expect(rehe.filter(r => r.lure).length).toBeGreaterThan(2);
    // im Winter antwortet kaum etwas
    setup({ ep: 2, day: 22 });
    G.s.tech.lockrufe = 1; G.s.an = [];
    const winter = [0, 1, 2, 3, 4, 5].map(i => animal({ sp: 'reh', x: G.s.h.x + 8, y: G.s.h.y + i * 0.5, herd: 100 + i }));
    call('fiepen');
    expect(winter.filter(r => r.lure).length).toBeLessThan(rehe.filter(r => r.lure).length);
  });
});

describe('Spielstand Version 4', () => {
  it('ergänzt Aufträge, Ansitze und Trophäen in alten Ständen', () => {
    const s = migrate({ v: 3, ep: 2, day: 4, inv: { fleisch: [] }, tech: {}, an: [] })!;
    expect(s.v).toBe(SAVE_V);
    expect(s.contracts).toEqual([]);
    expect(s.stands).toEqual([]);
    expect(s.trophies).toEqual({});
    expect(s.inv.balg).toBe(0);
  });
});
