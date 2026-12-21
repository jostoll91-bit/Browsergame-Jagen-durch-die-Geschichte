import { describe, expect, it } from 'vitest';
import { G } from '../src/core/game';
import { detect } from '../src/core/animals';
import { newGame } from '../src/core/day';
import { resolveShot, shoot } from '../src/core/hunter';
import { TUT_HUNT, spawnTutorialPrey } from '../src/core/tutorial';
import {
  EXPORT_KIND, SAVE_KEY, activeSlot, deleteSlot, exportData, importData, loadBests, loadSlot, loadState, migrate, saveBests,
  saveState, setActiveSlot, slotInfo,
} from '../src/core/state';
import { SAVE_V } from '../src/core/data';
import { MemoryStore, setup } from './helpers';

describe('Spielstände', () => {
  it('speichert in den aktiven Platz und lädt ihn wieder', () => {
    setup({ day: 7, mu: 42 });
    const store = G.store as MemoryStore;
    setActiveSlot(store, 2);
    saveState(store, G.s);
    expect(activeSlot(store)).toBe(2);
    expect(slotInfo(store, 2)).toMatchObject({ n: 2, day: 7, mu: 42 });
    expect(slotInfo(store, 1)).toBeNull();
    expect(loadState(store)!.day).toBe(7);
    deleteSlot(store, 2);
    expect(loadSlot(store, 2)).toBeNull();
  });
  it('übernimmt einen alten Einzel-Spielstand einmalig in Platz 1', () => {
    const store = new MemoryStore();
    store.setItem(SAVE_KEY, JSON.stringify({ v: 4, ep: 3, day: 12, inv: { fleisch: [] }, tech: {}, an: [] }));
    const s = loadState(store)!;
    expect(s.ep).toBe(3);
    expect(s.v).toBe(SAVE_V);
    expect(s.tut).toBe(-1); // wer schon spielt, bekommt keine Anleitung
    expect(loadSlot(store, 1)!.day).toBe(12);
  });
  it('Export und Import übertragen Spielstand und bessere Bestzeiten', () => {
    setup({ ep: 2, day: 30 });
    const a = G.store as MemoryStore;
    saveBests(a, { epoche: 20 });
    const text = exportData(a, G.s);
    expect(JSON.parse(text).kind).toBe(EXPORT_KIND);
    const b = new MemoryStore();
    saveBests(b, { epoche: 25, hirsch: 3 });
    const r = importData(b, text);
    expect('state' in r && r.state.day).toBe(30);
    expect(loadBests(b)).toEqual({ epoche: 20, hirsch: 3 });
  });
  it('lehnt fremde oder kaputte Dateien ab', () => {
    const b = new MemoryStore();
    expect('error' in importData(b, 'kein json')).toBe(true);
    expect('error' in importData(b, JSON.stringify({ kind: 'anderes Spiel' }))).toBe(true);
    expect('error' in importData(b, JSON.stringify({ kind: EXPORT_KIND, state: { v: 999 } }))).toBe(true);
  });
  it('Version 4 → 5 ergänzt den Anleitungs-Schritt', () => {
    expect(migrate({ v: 4, inv: { fleisch: [] }, tech: {}, an: [] })!.tut).toBe(-1);
  });
});

describe('Geführter erster Tag', () => {
  it('neues Spiel mit Anleitung startet bei Schritt 0, Testmodus ohne', () => {
    setup(); newGame(0, true); expect(G.s.tut).toBe(0);
    newGame(0, false); expect(G.s.tut).toBe(-1);
    newGame(3, true); expect(G.s.tut).toBe(-1);
  });
  it('das Übungs-Wildschwein steht in Sichtweite, wittert den Jäger nicht und der erste Wurf sitzt', () => {
    for (let seed = 1; seed < 15; seed++) {
      setup({ tut: TUT_HUNT }, seed);
      G.s.an = [];
      const a = spawnTutorialPrey()!;
      expect(a).not.toBeNull();
      const d = Math.hypot(a.x - G.s.h.x, a.y - G.s.h.y);
      expect(d).toBeGreaterThan(5); expect(d).toBeLessThan(9);
      expect(detect(a)).toBeNull();
      G.s.h.x = a.x - 2; G.s.h.y = a.y; // herangeschlichen
      shoot(a); resolveShot();
      expect(G.s.carc.length).toBe(1);
    }
  });
});

import { loadRuns, mergeRuns, ranking, recordRun, type Run } from '../src/core/runs';
import { milestone } from '../src/core/progress';

describe('Bestenliste', () => {
  it('trägt Durchläufe ein und sortiert nach Spieltagen', () => {
    setup({ name: 'Anna', runId: 'a1', day: 40 });
    G.s.ms.epoche4 = 40; recordRun(1);
    G.s = { ...G.s, name: 'Ben', runId: 'b1', day: 35, ms: { epoche4: 35 } }; recordRun(2);
    G.s = { ...G.s, name: 'Cem', runId: 'c1', day: 10, ms: {} }; recordRun(3);
    const runs = loadRuns(G.store!);
    expect(runs.length).toBe(3);
    expect(ranking(runs, 'heute').map(r => r.name)).toEqual(['Ben', 'Anna']);
    expect(ranking(runs, 'meister')).toEqual([]);
  });
  it('Meilenstein „Heute“ und Meisterjäger aktualisieren den Durchlauf, Testmodus zählt nicht', () => {
    setup({ name: 'Dora', runId: 'd1', day: 61 });
    milestone('epoche4');
    expect(loadRuns(G.store!)[0].heute).toBe(61);
    setup({ name: 'Test', runId: 't1', test: 1 });
    milestone('epoche4');
    expect(loadRuns(G.store!)).toEqual([]);
  });
  it('beim Zusammenführen gewinnt der neuere Stand', () => {
    const a: Run = { id: 'x', name: 'A', started: 0, updated: 5, ep: 3, day: 20, heute: null, meister: null };
    const b: Run = { ...a, updated: 9, ep: 5, heute: 50 };
    expect(mergeRuns([a], [b])[0].heute).toBe(50);
    expect(mergeRuns([b], [a])[0].heute).toBe(50);
  });
  it('Version 5 → 6 bekommt Kennung und Namen', () => {
    const s = migrate({ v: 5, inv: { fleisch: [] }, tech: {}, an: [] })!;
    expect(s.runId).toMatch(/^r/);
    expect(s.name).toBe('Jäger');
  });
});

import { on } from '../src/core/game';
import { sell as verkaufen } from '../src/core/progress';

describe('Ton', () => {
  it('die Spiellogik meldet Geräusche als Ereignis, ohne selbst Ton zu erzeugen', () => {
    setup({ mu: 0 }); G.s.inv.fleisch = [0, 0, 0];
    const ids: string[] = [];
    on(e => { if (e.type === 'sfx') ids.push(e.id); });
    verkaufen('fleisch', true);
    milestone('epoche2');
    expect(ids).toEqual(expect.arrayContaining(['coin', 'success']));
  });
});
