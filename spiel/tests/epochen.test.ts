import { describe, expect, it } from 'vitest';
import { EP, GOODS, LAST_EPOCH, SAVE_V, TECH, TRANSPORT } from '../src/core/data';
import { G, cap, dist, maxStands, onStand, range, reload, sunset, spoilFresh, transport, transports } from '../src/core/game';
import { GLEIS, STRASSE, T, CAMP } from '../src/core/map';
import { detect, spawnDay, updateAnimal, wolvesBold } from '../src/core/animals';
import { shoot, resolveShot, PROTECTED_FINE } from '../src/core/hunter';
import { advance, endDay, epochJump, newGame, toEpoch } from '../src/core/day';
import { research, startTanning } from '../src/core/progress';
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
    setup({ ep: 2, day: 5 }); // Sommer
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

describe('Wolf und Bär in der Steinzeit', () => {
  it('kommen in der Steinzeit vor, aber nicht am geführten ersten Tag', () => {
    setup({ ep: 1, day: 3, tut: 0 }); G.s.an = []; spawnDay();
    expect(G.s.an.some(a => a.sp === 'wolf' || a.sp === 'baer')).toBe(false);
    G.s.tut = -1; spawnDay();
    expect(G.s.an.filter(a => a.sp === 'wolf').length).toBe(EP[1].fauna.wolf);
    expect(G.s.an.filter(a => a.sp === 'baer').length).toBe(1);
  });
  it('Steinzeit-Wölfe sind nur an Winterabenden mutig, im Mittelalter auch an Sommerabenden', () => {
    setup({ ep: 1, day: 5, tut: -1 }); // Sommer
    G.s.tm = 1150; expect(wolvesBold()).toBe(false);
    G.s.day = 22; // Winter
    G.s.tm = 600; expect(wolvesBold()).toBe(false);
    G.s.tm = 1000; expect(wolvesBold()).toBe(true);
    G.s.tut = 0; expect(wolvesBold()).toBe(false);
    setup({ ep: 2, day: 5, tut: -1 });
    G.s.tm = 1150; expect(wolvesBold()).toBe(true);
  });
  it('nach einem Angriff in der Steinzeit behandelt der Schamane', () => {
    const events = setup({ ep: 1, day: 3, tut: -1, mu: 50 }); G.s.an = [];
    G.s.h.x = CAMP.x + 10; G.s.h.y = CAMP.y; // nicht am Lager, dort ist man sicher
    const w = animal({ sp: 'wolf', x: G.s.h.x + 0.5, st: 'charge' });
    updateAnimal(w, 0.05);
    const end = events.find(e => (e as { type: string }).type === 'dayEnd') as { injury: string };
    expect(end.injury).toContain('Schamane');
    expect(G.s.mu).toBe(44);
  });
  it('Wolfsfell bringt Muscheln, aber kein Schussgeld', () => {
    setup({ ep: 1, mu: 0 });
    G.s.queue.push({ sp: 'wolf', age: 0, m: 0, p: 0 });
    advance(4 * 30);
    expect(G.s.inv.wolfsfell).toBe(1);
    expect(G.s.mu).toBe(0);
    expect(GOODS.wolfsfell.p[0]).toBeGreaterThan(0);
    expect(GOODS.baerfell.p[0]).toBeGreaterThan(0);
  });
});

describe('Gerben', () => {
  it('Felle sind über Nacht gegerbt', () => {
    setup({ ep: 2, tut: -1 });
    G.s.tech.gerberei = 1; G.s.inv.fell = 3; G.s.inv.leder = 0;
    startTanning();
    expect(G.s.tan.length).toBe(1);
    G.s.tm = sunset(); endDay();
    expect(G.s.inv.leder).toBe(3);
    expect(G.s.tan.length).toBe(0);
  });
});

describe('Locken bis in Schussweite', () => {
  it('ein angelocktes Reh kommt bis in Schussweite, wenn der Jäger still steht', () => {
    let erfolg = 0;
    for (let k = 0; k < 20; k++) {
      setup({ ep: 2, day: 5, tut: -1 }); // Sommer: Blattzeit
      G.s.tech.lockrufe = 1; G.s.an = []; G.s.wind = { a: 0, s: 0.2 };
      G.s.h.x = CAMP.x + 10; G.s.h.y = CAMP.y; G.s.h.moving = 0;
      const reh = animal({ sp: 'reh', x: G.s.h.x + 12, y: G.s.h.y + 3, herd: 200 });
      while (!reh.lure) { G.s.callUntil = 0; call('fiepen'); }
      let nah = false;
      for (let t = 0; t < 4000 && !nah; t++) {
        updateAnimal(reh, 0.05);
        if (reh.st === 'flee') break;
        if (dist(reh, G.s.h) <= range()) nah = true;
      }
      if (nah) erfolg++;
    }
    expect(erfolg).toBeGreaterThanOrEqual(15);
  });
  it('der Ruf reicht 20 Felder weit und sagt die Richtung', () => {
    const events = setup({ ep: 2, day: 5, tut: -1 });
    G.s.tech.lockrufe = 1; G.s.an = [];
    G.s.h.x = CAMP.x + 10; G.s.h.y = CAMP.y;
    const reh = animal({ sp: 'reh', x: G.s.h.x + 18, y: G.s.h.y, herd: 201 });
    while (!reh.lure) { G.s.callUntil = 0; call('fiepen'); }
    expect(events.some(e => /Antwort aus [A-Z]/.test(JSON.stringify(e)))).toBe(true);
  });
});
