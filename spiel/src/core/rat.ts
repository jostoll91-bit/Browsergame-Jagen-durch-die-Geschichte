// Ein Rat zur Zeit und eine leise Zielkarte.
// Regeln: höchstens ein Rat, er nennt das Ding beim Namen (was, warum, Preis, Nutzen) und führt die Sache per Knopf aus.
// „So lassen“ legt ihn für längere Zeit weg. Die Zielkarte meldet sich nur, wenn der nächste Schritt gerade möglich
// geworden ist, und einmal zu Beginn jeder Epoche.
import { GOODS, TECH } from './data';
import { E, G, abs, curN, has, log, maxStands, price, smokeDur, smokeSlots, spoilFresh, standKind, techKosten } from './game';
import { arrowsPerCraft, canResearch } from './progress';
import { callsNow, contractValue, have } from './revier';
import { zielStand } from './ziel';

export interface Rat {
  id: string;     // Kennung für „So lassen“
  text: string;
  knopf: string;  // Beschriftung des Knopfs
  aktion: string; // Aktion der Oberfläche (data-a), z. B. 'smoke' oder 'deliver:3'
}
export interface ZielKarte { text: string; titel: string; schritt: string; neu: boolean }

/** Wie lange ein weggelegter Rat schweigt (Spielminuten): zwei Spieltage. */
export const RAT_PAUSE = 2 * 1440;
/** Ab wie vielen Minuten vor dem Verderb das Räuchern empfohlen wird. */
const VERDERB_WARN = 4 * 60;

/** Gerade beschäftigt: pirschen, auf Nachsuche, Jäger läuft zum Schuss – dann kein Rat. */
function beschaeftigt() {
  const s = G.s;
  return s.tut >= 0 || !!s.pirsch || !!s.h.hunt || s.dog?.st === 'search' || s.an.some(a => a.wound);
}

function kandidaten(): Rat[] {
  const s = G.s, cur = curN(), out: Rat[] = [];
  // 1. Fleisch verdirbt bald und ein Räucherplatz ist frei
  if (s.inv.fleisch.length && s.smoke.length < smokeSlots()) {
    const rest = spoilFresh() - Math.max(...s.inv.fleisch);
    if (rest <= VERDERB_WARN) {
      const n = Math.min(4, s.inv.fleisch.length), h = Math.max(0, Math.round(rest / 60));
      out.push({ id: 'raeuchern', knopf: 'Räuchern', aktion: 'smoke',
        text: `${s.inv.fleisch.length} frisches Fleisch – das älteste verdirbt ${h ? `in ${h} h` : 'gleich'}. Räuchern macht aus ${n} Stück Räucherfleisch (je ${price('rauch')} statt ${price('fleisch')} ${cur}), fertig in ${Math.round(smokeDur() / 60)} h.` });
    }
  }
  // 2. Ein Auftrag ist lieferbar
  for (const c of s.contracts) {
    if (have(c.k) < c.n) continue;
    out.push({ id: 'auftrag:' + c.id, knopf: `Liefern · +${contractValue(c)} ${cur}`, aktion: 'deliver:' + c.id,
      text: `${c.giver} wartet auf ${c.n} × ${GOODS[c.k].n}, du hast ${have(c.k)}. Das bringt ${contractValue(c)} ${cur}${c.due === s.day ? ' – heute ist der letzte Tag' : ''}.` });
  }
  // 3. Munition geht zur Neige
  const am = E().ammo;
  if (am && s.arrows <= 3) {
    if (am.craft && s.inv.federn >= 2 && s.craft.length < 2) out.push({ id: 'munition', knopf: 'Schnitzen', aktion: 'craft',
      text: `Nur noch ${s.arrows} ${am.n}. Aus 2 Federn schnitzt du ${arrowsPerCraft()} neue, das dauert 2 Stunden.` });
    else out.push({ id: 'munition', knopf: `${am.pack} kaufen · ${am.cost} ${cur}`, aktion: s.mu >= am.cost ? 'buy' : 'tab:lager',
      text: `Nur noch ${s.arrows} ${am.n}. ${am.pack} Stück kosten ${am.cost} ${cur}${s.mu < am.cost ? ` – dir fehlen noch ${am.cost - s.mu}` : ''}.` });
  }
  // 4. Eine Schlüssel-Forschung ist bezahlbar
  const t = TECH[s.ep].find(x => x.key && canResearch(x.id));
  if (t) {
    const k = techKosten(t);
    out.push({ id: 'tech:' + t.id, knopf: `Erforschen · ${k.m} ${cur}`, aktion: 'tech:' + t.id,
      text: `${t.n} ist bezahlbar: ${k.m} ${cur} und ${k.w} Wissen. ${t.d} Eine der Schlüssel-Forschungen für die nächste Epoche.` });
  }
  // 5. Felle liegen da und die Gerbgrube ist leer
  if (s.ep >= 2 && has('gerberei') && s.inv.fell && !s.tan.length) {
    const n = Math.min(3, s.inv.fell);
    out.push({ id: 'gerben', knopf: 'Gerben', aktion: 'tan',
      text: `${s.inv.fell} Felle liegen im Lager und die Gerbgrube ist leer. ${n} gegerbte Felle bringen ${n * price('leder')} statt ${n * price('fell')} ${cur}.` });
  }
  return out;
}

/** Der eine Rat, der gerade zählt – oder null. */
export function rat(): Rat | null {
  if (beschaeftigt()) return null;
  const weg = G.s.ratWeg || {}, jetzt = abs();
  return kandidaten().find(r => !(weg[r.id] > jetzt)) || null;
}

/** „So lassen“: diesen Rat für zwei Spieltage nicht mehr zeigen. */
export function ratWeglegen(id: string) {
  const s = G.s, jetzt = abs();
  s.ratWeg = Object.fromEntries(Object.entries(s.ratWeg || {}).filter(([, t]) => t > jetzt));
  s.ratWeg[id] = jetzt + RAT_PAUSE;
}

/** Die Zielkarte: einmal am Beginn jeder Epoche, danach nur, wenn der nächste Schritt gerade möglich geworden ist. */
export function zielKarte(): ZielKarte | null {
  const s = G.s, z = zielStand();
  if (!z || s.tut >= 0) return null;
  if (s.zielEp !== s.ep) return { titel: `Neues Ziel: ${z.titel}`, text: z.kurz + '.', schritt: z.schritt, neu: true };
  if (z.moeglich && s.zielWeg !== z.schritt) return { titel: z.titel, text: z.art === 'sprung' ? `Alles beisammen – der Sprung kostet ${z.teile[z.teile.length - 1].n}.` : 'Die Revierpacht ist jetzt bezahlbar.', schritt: z.schritt, neu: false };
  return null;
}

/** Zielkarte weglegen („Später“ oder Antippen): bleibt weg, bis sich der nächste Schritt ändert. */
export function zielWeglegen() {
  const s = G.s, z = zielStand();
  s.zielEp = s.ep;
  if (z) s.zielWeg = z.schritt;
}

/** Neue Knöpfe in der Werkzeugleiste beim ersten Erscheinen einmal mit einem Satz erklären. */
export function neueKnoepfe() {
  const s = G.s;
  if (s.tut >= 0) return;
  s.gesehen ||= {};
  const neu: [string, boolean, string][] = [
    ['hund', !!s.dog, 'Neu: „Hund schnallen“ (Taste E) – der Hund sucht verletztes Wild und folgt der Blutspur.'],
    ['ansitz', maxStands() > 0, `Neu: „${standKind() === 'hochsitz' ? 'Hochsitz' : 'Ansitz'}“ (Taste G) – baut am aktuellen Ort einen Ansitz; oben sieht dich das Wild kaum und du schießt weiter.`],
    ['locken', callsNow().length > 0, 'Neu: „Locken“ (Taste R) – ruft passendes Wild herbei; danach still stehen und auf den Wind achten.'],
  ];
  for (const [k, da, text] of neu) if (da && !s.gesehen[k]) { s.gesehen[k] = 1; log(text, 'g'); }
}
