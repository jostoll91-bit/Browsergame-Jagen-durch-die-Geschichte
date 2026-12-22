import test from 'node:test';
import assert from 'node:assert/strict';
import { ARBEIT, FRUECHTE, MASCHINEN, SPIEL } from '../src/daten.js';
import { FELDER, FELD as FELDKACHEL, SPUR, T, TOR, ix, weg } from '../src/karte.js';
import * as K from '../src/kern.js';

test('Felder überschneiden sich nicht und sind vom Hof aus erreichbar', () => {
  const gesehen = new Set();
  for (const f of FELDER) {
    for (const [x, y] of SPUR[f.id]) { assert.equal(T[ix(x, y)], FELDKACHEL); assert.ok(!gesehen.has(ix(x, y)), f.n); gesehen.add(ix(x, y)); }
    const p = weg(TOR[0], TOR[1], ...SPUR[f.id][0]); assert.deepEqual(p.at(-1), SPUR[f.id][0]);
  }
});
test('gleicher Zufallswert ergibt den gleichen Verlauf', () => {
  const a = K.neuesSpiel(7), b = K.neuesSpiel(7); K.vergehe(a, 200); K.vergehe(b, 200); assert.equal(a.geld, b.geld);
});
test('ohne jeden Eingriff läuft der Hof zehn Jahre und baut Schulden ab', () => {
  for (const n of [1, 2, 3]) { const s = K.neuesSpiel(n); K.vergehe(s, 3600); assert.ok(s.kredit < 30000, 'Kredit ' + s.kredit); assert.ok(s.geld > 0, 'Geld ' + s.geld); assert.ok(s.ziele.ernte); }
});
test('jede angebaute Frucht wird irgendwann geerntet, kein Feld hängt fest', () => {
  for (const k in FRUECHTE) {
    const s = K.neuesSpiel(3); for (const f of K.eigene(s)) K.setzeFolge(s, f.id, [k]);
    let zuletzt = 0; for (let i = 0; i < 1800; i++) { K.vergehe(s, 1); if (s.log[0]?.art === 'gut') zuletzt = i; }
    assert.ok(zuletzt > 1300, k);
  }
});
test('neue Fruchtfolge lässt die wachsende Frucht stehen und setzt danach richtig fort', () => {
  const s = K.neuesSpiel(1), f = K.feld(s, 'lang'); assert.equal(f.frucht, 'raps');
  K.setzeFolge(s, 'lang', ['raps', 'mais']); assert.equal(f.frucht, 'raps'); while (f.vor[0] !== 'raps') K.vergehe(s, 1); assert.equal(f.frucht, 'mais');
});
test('größeres Gerät braucht einen starken Traktor', () => {
  const s = K.neuesSpiel(1); s.geld = 1e6; s.lohn.rest = false; s.maschinen = s.maschinen.filter(m => K.typ(m).art !== 'grubber');
  K.kaufe(s, 'g7', 'neu'); K.vergehe(s, 360); assert.ok(s.stau.ps > 5); assert.ok(!s.jobs.some(j => j.art === 'boden'));
  K.kaufe(s, 't220', 'neu'); K.vergehe(s, 60); assert.ok(K.eigene(s).some(f => f.stufe !== 'stoppel'));
});
test('Kauf, Leasing und Verkauf buchen richtig', () => {
  const s = K.neuesSpiel(1); s.geld = 50000; assert.equal(K.kaufe(s, 'e10', 'neu'), false);
  const g = s.geld; K.kaufe(s, 'g3', 'gebraucht'); assert.equal(s.geld, g - MASCHINEN.g3.preis * 0.55 + 3000); // Zielprämie
  K.kaufe(s, 'e10', 'leasing'); assert.ok(Math.abs(K.leasingkosten(s) - MASCHINEN.e10.preis * SPIEL.leasing) < 1);
  const m = s.maschinen.at(-1); assert.equal(K.wert(m), 0); assert.ok(K.verkaufeMaschine(s, m.id));
});
test('gebraucht kaufen und sofort verkaufen bringt keinen Gewinn', () => {
  for (const t in MASCHINEN) for (const z of [[1, 100], [0.55, 55]]) assert.ok(K.wert({ typ: t, zustand: z[1], art: 'kauf' }) < MASCHINEN[t].preis * z[0], t);
});
test('bei Regen wird nicht gedroschen', () => {
  const s = K.neuesSpiel(2); while (!s.felder.some(f => f.stufe === 'reif' && f.erledigt > 0.5)) K.vergehe(s, 0.25);
  s.regen = 1; s.wetterBis = s.t + 30; const f = s.felder.find(x => x.stufe === 'reif' && x.erledigt > 0.5), stand = f.erledigt;
  K.vergehe(s, 5); assert.equal(f.erledigt, stand); assert.ok(ARBEIT.ernte.trocken);
  s.regen = 0; K.vergehe(s, 1); assert.notEqual(f.erledigt, stand);
});
test('leeres Konto beendet das Spiel nicht, die Bank stundet', () => {
  const s = K.neuesSpiel(1); s.geld = -30000; const k = s.kredit; K.vergehe(s, 31); assert.ok(s.kredit > k); assert.ok(s.geld > SPIEL.dispo);
});
test('Nachholen nach der Pause ist auf ein Jahr begrenzt', () => {
  const s = K.neuesSpiel(1), t = s.t; const r = K.nachholen(s, 86400 * 30); assert.equal(r.tage, 360); assert.ok(Math.abs(s.t - t - 360) < 0.01);
  assert.equal(K.nachholen(s, 2), null);
});
test('Spielstand übersteht Speichern und Laden, fremde Stände werden verworfen', () => {
  const s = K.neuesSpiel(4); K.vergehe(s, 100); const l = K.lade(JSON.parse(JSON.stringify(s))); K.vergehe(s, 300); K.vergehe(l, 300); assert.equal(l.geld, s.geld);
  assert.equal(K.lade({ v: 99, felder: [] }), null); assert.equal(K.lade(null), null);
});
