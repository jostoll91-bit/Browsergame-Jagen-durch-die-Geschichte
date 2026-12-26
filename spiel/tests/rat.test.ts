import { describe, expect, it } from 'vitest';
import { G, spoilFresh, sprungKosten } from '../src/core/game';
import { TECH } from '../src/core/data';
import { RAT_PAUSE, neueKnoepfe, rat, ratWeglegen, zielKarte, zielWeglegen } from '../src/core/rat';
import { research } from '../src/core/progress';
import { endDay } from '../src/core/day';
import { zielStand } from '../src/core/ziel';
import { migrate } from '../src/core/state';
import { setup } from './helpers';

describe('Rat', () => {
  it('schweigt, wenn nichts zu tun ist und während des geführten ersten Tages', () => {
    setup({ tut: -1 });
    expect(rat()).toBeNull();
    setup({ tut: 2 }); G.s.inv.fleisch = [spoilFresh() - 30];
    expect(rat()).toBeNull();
  });
  it('rät zum Räuchern, wenn Fleisch bald verdirbt, mit Zeit und Preisen', () => {
    setup({ tut: -1 }); G.s.inv.fleisch = [spoilFresh() - 120, 10];
    const r = rat()!;
    expect(r.id).toBe('raeuchern');
    expect(r.aktion).toBe('smoke');
    expect(r.text).toMatch(/verdirbt in 2 h/);
    expect(r.text).toMatch(/Räucherfleisch \(je \d+ statt \d+ Muscheln\)/);
  });
  it('zeigt nie mehr als einen Rat und hält die Reihenfolge ein', () => {
    setup({ tut: -1, mu: 999, wi: 99 });
    G.s.inv.fleisch = [spoilFresh() - 60];
    const key = TECH[1].find(t => t.key)!;
    expect(rat()!.id).toBe('raeuchern');
    G.s.inv.fleisch = [];
    expect(rat()!.id).toBe('tech:' + key.id);
  });
  it('schweigt beim Pirschen und auf der Nachsuche', () => {
    setup({ tut: -1 }); G.s.inv.fleisch = [spoilFresh() - 60];
    G.s.pirsch = 1; expect(rat()).toBeNull();
    G.s.pirsch = 0; G.s.h.hunt = 7; expect(rat()).toBeNull();
  });
  it('„So lassen“ legt einen Rat für zwei Spieltage weg', () => {
    setup({ tut: -1 }); G.s.inv.fleisch = [spoilFresh() - 200];
    ratWeglegen('raeuchern');
    expect(rat()).toBeNull();
    G.s.tm += RAT_PAUSE + 1;
    G.s.inv.fleisch = [spoilFresh() - 60];
    expect(rat()?.id).toBe('raeuchern');
  });
  it('meldet einen lieferbaren Auftrag mit Erlös', () => {
    setup({ tut: -1 });
    G.s.inv.fell = 3;
    G.s.contracts = [{ id: 5, k: 'fell', n: 2, due: 4, why: 'für Decken', giver: 'Der Älteste', mul: 1.5 } as never];
    const r = rat()!;
    expect(r.aktion).toBe('deliver:5');
    expect(r.text).toMatch(/wartet auf 2 × .*du hast 3/);
    expect(r.knopf).toMatch(/^Liefern · \+\d+ Muscheln$/);
  });
});

describe('Zielkarte', () => {
  it('erscheint einmal zu Beginn der Epoche und bleibt nach dem Weglegen weg', () => {
    setup({ tut: -1 });
    expect(zielKarte()?.neu).toBe(true);
    zielWeglegen();
    expect(zielKarte()).toBeNull();
    G.s.mu = 1; // kleine Änderung ohne neuen möglichen Schritt
    expect(zielKarte()).toBeNull();
  });
  it('meldet sich wieder, sobald der Epochensprung möglich wird', () => {
    setup({ tut: -1 }); zielWeglegen();
    for (const t of TECH[1].filter(t => t.key)) G.s.tech[t.id] = 1;
    G.s.mu = sprungKosten();
    expect(zielStand()!.moeglich).toBe(true);
    const k = zielKarte()!;
    expect(k.neu).toBe(false);
    expect(k.text).toMatch(/Sprung kostet/);
    zielWeglegen();
    expect(zielKarte()).toBeNull();
  });
  it('nennt den Fortschritt zum Epochensprung', () => {
    setup({ tut: -1, mu: 40 });
    const z = zielStand()!, keys = TECH[1].filter(t => t.key).length;
    expect(z.kurz).toBe(`0 von ${keys} Schlüssel-Forschungen · 40 von ${sprungKosten()} Muscheln`);
    expect(z.fehlt).toMatch(/^Es fehlen /);
  });
  it('alte Spielstände (Version 8) bekommen keine Einführungskarte und kennen die Knöpfe', () => {
    setup();
    const alt = { ...JSON.parse(JSON.stringify(G.s)), v: 8, ep: 3 };
    delete alt.zielEp; delete alt.gesehen; delete alt.ratWeg; delete alt.zielWeg;
    const s = migrate(alt)!;
    expect(s.zielEp).toBe(3);
    expect(s.gesehen).toEqual({ hund: 1, ansitz: 1, locken: 1 });
    expect(s.ratWeg).toEqual({});
  });
});

describe('Folgen sichtbar', () => {
  it('nach einer Forschung steht die Änderung in der Meldung', () => {
    const events = setup({ tut: -1, mu: 999, wi: 99 });
    const t = TECH[1].find(x => x.id === 'schleuder')!;
    research(t.id);
    const msg = events.map(e => JSON.stringify(e)).find(e => e.includes('Erforscht'))!;
    expect(msg).toMatch(/Reichweite 3,5 → 4,5 Felder/);
  });
  it('die Tagesübersicht nennt, was über Nacht fertig wurde, und das Ziel', () => {
    const events = setup({ tut: -1 });
    G.s.smoke = [{ n: 3, p: 0.9 }];
    G.s.tm = 1200; endDay();
    const e = events.find(x => (x as { type: string }).type === 'dayEnd') as { fertig: string[]; ziel: string };
    expect(e.fertig).toContain('3 Räucherfleisch');
    expect(e.ziel).toMatch(/^Epochensprung: Mittelalter: /);
  });
  it('neue Knöpfe werden genau einmal erklärt', () => {
    const events = setup({ tut: -1, ep: 2 });
    G.s.dog = { x: 0, y: 0, st: 'follow', fx: 1, hurt: 0 };
    neueKnoepfe(); neueKnoepfe();
    expect(events.filter(e => JSON.stringify(e).includes('Hund schnallen')).length).toBe(1);
  });
});
