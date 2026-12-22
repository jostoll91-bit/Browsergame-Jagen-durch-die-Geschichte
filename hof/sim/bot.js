// Bot-Betriebsleiter für das Balancing: trifft höchstens eine Entscheidung alle paar Tage und folgt der Beratung.
import { GEBAEUDE, LOHN, MASCHINEN } from '../src/daten.js';
import * as K from '../src/kern.js';

const NAECHST = { grubber: ['g5', 'g7'], saat: ['s4', 's6'], streuer: ['d24', 'd24'], maeher: ['m3', 'm6'], drescher: ['e4', 'e7', 'e10'], traktor: ['t130', 't220'], ps: ['t130', 't220'] };
/** stil: 'nichts' = schaut nur zu, 'ruhig' = eine Entscheidung im Monat, 'fleissig' = alle fünf Tage */
export function spiele(saatgut, stil, jahre) {
  const s = K.neuesSpiel(saatgut), takt = stil === 'fleissig' ? 5 : 30, verlauf = [], kaeufe = [];
  const polster = () => 9000 + K.fixkosten(s) * 2;
  const kauf = t => { for (const a of ['neu', 'gebraucht']) if (s.geld - MASCHINEN[t].preis * (a === 'neu' ? 1 : 0.55) > polster()) { if (K.kaufe(s, t, a)) { kaeufe.push([K.jahr(s), t]); return true; } } return false; };
  function entscheide() {
    const stau = Object.entries(s.stau).sort((a, b) => b[1] - a[1])[0];
    if (stau && stau[1] > 12) {
      if (stau[0] === 'leute') { if (s.geld > 25000 && K.setzeLeute(s, 1)) { s.stau.leute = 0; return; } }
      else for (const t of [...NAECHST[stau[0]]].reverse()) {
        const d = MASCHINEN[t], zieht = d.art === 'traktor' || d.art === 'drescher' || s.maschinen.some(m => K.typ(m).art === 'traktor' && K.typ(m).ps >= d.ps);
        if (s.maschinen.filter(m => m.typ === t).length > 2) continue;
        if (!zieht) { if (kauf(d.ps > 130 ? 't220' : 't130')) return; continue; } // erst die Zugkraft, dann das Gerät
        if (kauf(t)) { s.stau[stau[0]] = 0; return; }
      }
    }
    const f = s.felder.find(x => !x.besitz);
    if (f && s.geld > 15000 + K.abstand(f) && Object.values(s.stau).every(v => v < 25)) { K.nimmFeld(s, f.id, 'pacht'); return; }
    for (const k of ['solar', 'lager', 'stall', 'werkstatt']) { const st = K.bauStufe(s, k); if (st && s.geld - st.preis > polster()) { K.baue(s, k); kaeufe.push([K.jahr(s), k]); if (k === 'lager') s.verkauf = 'warten'; if (k === 'stall') { K.setzeFolge(s, 'garten', ['klee']); } return; } }
    if (s.geld > 120000) K.tilge(s, 40000);
  }
  let n = 0;
  for (let t = 0; t < jahre * 360; t += 0.25) {
    K.schritt(s, 0.25); n += 0.25;
    if (stil !== 'nichts' && n >= takt) { n = 0; entscheide(); }
    if (t % 360 === 0 && t) verlauf.push([Math.round(s.geld / 1000), Math.round(s.kredit / 1000), K.flaeche(s), Math.round(K.bodenSchnitt(s)), s.maschinen.length]);
  }
  return { s, verlauf, kaeufe };
}
