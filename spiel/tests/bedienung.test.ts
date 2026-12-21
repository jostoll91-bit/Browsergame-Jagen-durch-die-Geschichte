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
