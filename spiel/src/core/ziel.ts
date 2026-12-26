// Das nächste große Ziel: Epochensprung bzw. in der letzten Epoche der Meisterjäger.
// Eine Quelle für Forschung, Ziele, Zielkarte und Tagesübersicht.
import { TECH, TROPHIES } from './data';
import { E, G, curN, pachtKosten, planAnzahl, sprungKosten } from './game';
import { meisterZiel } from './meister';

export interface ZielTeil { n: string; ok: boolean }
export interface ZielStand {
  art: 'sprung' | 'meister';
  titel: string;        // „Epochensprung: Mittelalter“ / „Meisterjäger“
  kurz: string;         // „2 von 3 Schlüssel-Forschungen · 140 von 300 Muscheln“
  teile: ZielTeil[];
  anteil: number;       // 0..1 für den Balken
  moeglich: boolean;    // nächster Schritt (Sprung bzw. Abschluss) ist jetzt möglich
  fehlt: string;        // was noch fehlt, in einem Satz ('' wenn nichts)
  schritt: string;      // Kennung des nächsten Schritts, damit eine weggelegte Zielkarte weiß, ob sich etwas geändert hat
}

/** Stand des Ziels der aktuellen Epoche, oder null wenn es keins (mehr) gibt. */
export function zielStand(): ZielStand | null {
  const s = G.s, cur = curN(), nx = E().next;
  if (nx) {
    const keys = TECH[s.ep].filter(t => t.key), done = keys.filter(t => s.tech[t.id]);
    const kosten = sprungKosten(), geldOk = s.mu >= kosten;
    const offen = keys.filter(t => !s.tech[t.id]).map(t => t.n);
    const fehlt = [
      ...(offen.length ? [offen.length === 1 ? `die Forschung „${offen[0]}“` : `${offen.length} Schlüssel-Forschungen (${offen.join(', ')})`] : []),
      ...(geldOk ? [] : [`${kosten - s.mu} ${cur}`]),
    ];
    return {
      art: 'sprung', titel: `Epochensprung: ${nx.n}`,
      kurz: `${done.length} von ${keys.length} Schlüssel-Forschungen · ${Math.min(s.mu, kosten)} von ${kosten} ${cur}`,
      teile: [...keys.map(t => ({ n: t.n, ok: !!s.tech[t.id] })), { n: `${kosten} ${cur}`, ok: geldOk }],
      anteil: ((keys.length ? done.length / keys.length : 1) + Math.min(1, s.mu / kosten)) / 2,
      moeglich: !fehlt.length, fehlt: fehlt.length ? 'Es fehlen ' + fehlt.join(' und ') + '.' : '',
      schritt: `sprung:${s.ep}:${done.length}:${geldOk ? 1 : 0}`,
    };
  }
  const z = meisterZiel();
  if (!z || s.ms.meister) return null;
  const troph = TROPHIES.filter(k => s.trophies[k]).length;
  const planOk = z.plan.filter((p, i) => (s.plan[i] || 0) >= planAnzahl(p.anzahl)).length;
  const pacht = pachtKosten(z.pacht);
  const fehlt = [
    ...(troph < TROPHIES.length ? [`${TROPHIES.length - troph} Trophäen`] : []),
    ...(planOk < z.plan.length ? [`${z.plan.length - planOk} Posten im Abschussplan`] : []),
    ...(s.pacht ? [] : [s.mu >= pacht ? 'die Revierpacht (bezahlbar)' : `${pacht - s.mu} ${cur} für die Revierpacht`]),
  ];
  return {
    art: 'meister', titel: 'Meisterjäger',
    kurz: `Trophäen ${troph}/${TROPHIES.length} · Abschussplan ${planOk}/${z.plan.length} · Revier ${s.pacht ? 'gepachtet' : 'nicht gepachtet'}`,
    teile: [{ n: 'Trophäen', ok: troph === TROPHIES.length }, { n: 'Abschussplan', ok: planOk === z.plan.length }, { n: 'Eigenes Revier', ok: !!s.pacht }],
    anteil: (troph / TROPHIES.length + planOk / z.plan.length + (s.pacht ? 1 : Math.min(1, s.mu / pacht) * 0.5)) / 3,
    moeglich: !s.pacht && s.mu >= pacht,
    fehlt: fehlt.length ? 'Es fehlen ' + fehlt.join(', ') + '.' : '',
    schritt: `meister:${troph}:${planOk}:${s.pacht ? 1 : s.mu >= pacht ? 'p' : 0}`,
  };
}
