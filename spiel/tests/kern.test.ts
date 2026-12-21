import { describe, expect, it } from 'vitest';
import { G, cap, range, maxTraps } from '../src/core/game';
import { BRUECKE, CAMP, H, T, W, WASSER, buildMap, findPath, land, okFor } from '../src/core/map';
import { spawnDay } from '../src/core/animals';
import { advance, endDay, epochJump, newGame } from '../src/core/day';
import { research, sell } from '../src/core/progress';
import { migrate, loadState, PROTO_SAVE_KEY, SAVE_KEY } from '../src/core/state';
import { EP, SAVE_V, TECH } from '../src/core/data';
import { MemoryStore, setup } from './helpers';

describe('Heimatkarte', () => {
  it('ist bei jedem Start gleich und das Lager steht an Land', () => {
    buildMap(1);
    const a = Array.from(T);
    buildMap(1);
    expect(Array.from(T)).toEqual(a);
    expect(land(CAMP.x, CAMP.y)).toBe(true);
  });
  it('bekommt im Mittelalter eine Brücke, die Wasser überquert', () => {
    buildMap(2);
    expect(T.some(t => t === BRUECKE)).toBe(true);
    expect(T.filter(t => t === WASSER).length).toBeGreaterThan(20);
  });
  it('findet einen Weg vom Lager zum anderen Flussufer (Furt oder Brücke)', () => {
    for (const ep of [1, 2]) {
      buildMap(ep);
      const p = findPath(CAMP.x, CAMP.y, 37.5, 17.5);
      expect(p, `Epoche ${ep}`).not.toBeNull();
      expect(p!.every(([x, y]) => land(x, y))).toBe(true);
    }
  });
});

describe('Tiere', () => {
  it('erscheinen nur in ihrem Lebensraum und nicht am Lager', () => {
    for (const ep of [1, 2]) {
      setup({ ep });
      spawnDay();
      expect(G.s.an.length).toBeGreaterThan(10);
      for (const a of G.s.an) {
        expect(okFor(a.sp, a.x, a.y) || okFor(a.sp, Math.round(a.x), Math.round(a.y)), a.sp).toBe(true);
        expect(Math.hypot(a.x - CAMP.x, a.y - CAMP.y)).toBeGreaterThan(7);
        expect(a.x).toBeGreaterThan(0); expect(a.x).toBeLessThan(W); expect(a.y).toBeLessThan(H);
      }
    }
  });
  it('Gänse und Bären fehlen im Winter', () => {
    setup({ ep: 2, day: 22 });
    spawnDay();
    expect(G.s.an.some(a => a.sp === 'gans' || a.sp === 'baer')).toBe(false);
  });
});

describe('Regeln aus den Spieldaten', () => {
  it('Reichweite steigt mit der Forschung', () => {
    setup({ ep: 1 });
    expect(range()).toBe(3.5);
    G.s.tech.schleuder = 1;
    expect(range()).toBe(4.5);
    setup({ ep: 2 });
    expect(range()).toBe(5);
    G.s.tech.langbogen = 1; G.s.tech.armbrust = 1;
    expect(range()).toBe(6.5);
  });
  it('Steinzeit-Technik wirkt im Mittelalter nicht doppelt', () => {
    setup({ ep: 2 });
    G.s.tech.schlingen = 1; G.s.tech.schlitten = 1;
    expect(maxTraps()).toBe(3);
    expect(cap()).toBe(10);
  });
  it('Forschung kostet Geld und Wissen und braucht Voraussetzungen', () => {
    setup({ ep: 2, mu: 500, wi: 100 });
    research('armbrust');
    expect(G.s.tech.armbrust).toBeUndefined();
    research('langbogen');
    expect(G.s.tech.langbogen).toBe(1);
    expect(G.s.mu).toBe(500 - TECH[2].find(t => t.id === 'langbogen')!.m);
    research('hund');
    expect(G.s.dog).not.toBeNull();
  });
});

describe('Wirtschaft', () => {
  it('Zerlegen liefert Fleisch, Fell und Geweih', () => {
    setup({ ep: 1 });
    G.s.queue.push({ sp: 'hirsch', age: 0, m: 1, p: 0 });
    advance(6 * 30);
    expect(G.s.inv.fleisch.length).toBe(5);
    expect(G.s.inv.fell).toBe(1);
    expect(G.s.inv.geweih).toBe(1);
  });
  it('frisches Fleisch verdirbt, Verkauf bringt die Epochenwährung', () => {
    setup({ ep: 2, mu: 0 });
    G.s.inv.fleisch = [0, 0, 47 * 60];
    advance(2 * 60);
    expect(G.s.inv.fleisch.length).toBe(2);
    sell('fleisch', true);
    expect(G.s.mu).toBe(6);
  });
  it('Wolf bringt Schussgeld beim Zerlegen', () => {
    setup({ ep: 2, mu: 0 });
    G.s.queue.push({ sp: 'wolf', age: 0, m: 0, p: 0 });
    advance(4 * 30);
    expect(G.s.inv.wolfsfell).toBe(1);
    expect(G.s.mu).toBe(10);
  });
});

describe('Tage und Epochen', () => {
  it('Tagesende speichert und meldet die Bilanz', () => {
    const ev = setup({ ep: 1 });
    spawnDay();
    endDay();
    expect(G.s.day).toBe(2);
    expect(ev.some((e: any) => e.type === 'dayEnd')).toBe(true);
    expect((G.store as MemoryStore).data.has('jagen_platz_1')).toBe(true);
  });
  it('Epochensprung verwandelt die Karte und gibt Pfeile', () => {
    setup({ ep: 1, mu: EP[1].next!.cost + 50 });
    Object.assign(G.s.tech, { spitze: 1, schleuder: 1, spuren: 1 });
    epochJump();
    expect(G.s.ep).toBe(2);
    expect(G.s.mu).toBe(50);
    expect(G.s.arrows).toBe(20);
    expect(T.some(t => t === BRUECKE)).toBe(true);
  });
  it('Testmodus startet im Mittelalter', () => {
    setup();
    newGame(2);
    expect(G.s.ep).toBe(2);
    expect(G.s.test).toBe(1);
  });
});

describe('Spielstände', () => {
  it('übernimmt Spielstände des Prototyps (Version 1 und 2)', () => {
    const v1 = { v: 1, day: 5, mu: 30, inv: { fleisch: [], rauch: 2, fell: 1, pelz: 0, geweih: 0, federn: 0 }, tech: {}, an: [] };
    const s = migrate(JSON.parse(JSON.stringify(v1)))!;
    expect(s.v).toBe(SAVE_V);
    expect(s.ep).toBe(1);
    expect(s.inv.leder).toBe(0);
    expect(s.day).toBe(5);
    const store = new MemoryStore();
    store.setItem(PROTO_SAVE_KEY, JSON.stringify({ ...v1, v: 2, ep: 2, arrows: 7 }));
    expect(loadState(store)!.arrows).toBe(7);
  });
  it('verwirft unbekannte oder kaputte Stände', () => {
    expect(migrate({ v: 99 })).toBeNull();
    const store = new MemoryStore();
    store.setItem(SAVE_KEY, '{kaputt');
    expect(loadState(store)).toBeNull();
  });
});
