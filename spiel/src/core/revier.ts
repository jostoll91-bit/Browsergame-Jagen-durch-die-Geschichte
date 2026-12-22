// Revierarbeit: Aufträge, Ansitze, Lockrufe und Kirrungen.
import { CALLS, GOODS, LURE, SP } from './data';
import {
  E, G, R, abs, callsAvailable, contractMul, curN, dist, has, himmelsrichtung, isProtected, kirrungAvailable, log, maxContracts, maxStands,
  price, season, sfx, standKind,
} from './game';
import { CAMP, WALD, T, ix, land, nearHof } from './map';
import { milestone } from './progress';
import type { Contract, GoodId, SpeciesId } from './types';

// ---------------- Aufträge ----------------

const ANLAESSE = ['für das Erntefest', 'für eine Hochzeit', 'für den Wintervorrat', 'für ein Jagdessen', 'für die Kirmes', 'für hohen Besuch', 'für den Markttag'];

/** Was kann in dieser Epoche bestellt werden (Ware, Menge von–bis)? */
function wishes(): [GoodId, number, number][] {
  const s = G.s, fa = E().fauna, list: [GoodId, number, number][] = [['fleisch', 5, 10], ['fell', 2, 3]];
  if (s.ep >= 2) list.push(['rauch', 3, 6]);
  if (fa.fuchs || fa.biber || fa.waschbaer) list.push(['pelz', 1, 2]);
  if (fa.marder) list.push(['edel', 1, 1]);
  if (fa.hirsch || fa.reh) list.push(['geweih', 1, 2]);
  if (fa.gans || fa.taube || fa.fasan) list.push(['federn', 6, 12]);
  if (has('gerberei')) list.push(['leder', 2, 3]);
  if (fa.wolf && !isProtected('wolf')) list.push(['wolfsfell', 1, 2]);
  return list.filter(([k]) => price(k) > 0);
}

/** Bonus über dem Marktpreis bei pünktlicher Lieferung. */
export const contractBonus = (c: Contract) => Math.round((price(c.k) * c.n * 0.6 + 4 * G.s.ep) * contractMul());
export const contractValue = (c: Contract) => price(c.k) * c.n + contractBonus(c);
export const have = (k: GoodId) => (k === 'fleisch' ? G.s.inv.fleisch.length : G.s.inv[k]);

/** Am Morgen: abgelaufene Aufträge streichen, eventuell einen neuen vergeben. Gibt den Text des neuen Auftrags zurück. */
export function morningContracts(): string {
  const s = G.s;
  const gone = s.contracts.filter(c => c.due < s.day);
  if (gone.length) { s.contracts = s.contracts.filter(c => c.due >= s.day); log(`${gone.length === 1 ? 'Ein Auftrag ist' : gone.length + ' Aufträge sind'} verfallen.`, 'w'); }
  if (s.contracts.length >= maxContracts() || (s.contracts.length && R() > 0.6)) return '';
  const w = wishes();
  if (!w.length) return '';
  const [k, lo, hi] = w[Math.floor(R() * w.length)];
  const c: Contract = {
    id: s.nid++, giver: E().giver, why: ANLAESSE[Math.floor(R() * ANLAESSE.length)],
    k, n: lo + Math.floor(R() * (hi - lo + 1)), due: s.day + 3 + Math.floor(R() * 4),
  };
  s.contracts.push(c);
  return `${c.giver} bestellt ${c.n} × ${GOODS[k].n} ${c.why} – bis Tag ${c.due}.`;
}

export function deliver(id: number) {
  const s = G.s, c = s.contracts.find(x => x.id === id);
  if (!c || have(c.k) < c.n) return;
  if (c.k === 'fleisch') { s.inv.fleisch.sort((a, b) => a - b); s.inv.fleisch.splice(0, c.n); } // das frischeste Fleisch
  else s.inv[c.k] -= c.n;
  const pay = contractValue(c), bonus = contractBonus(c);
  s.mu += pay; s.earned += pay; s.today.s += pay; s.wi += 2 * s.ep;
  sfx('coin');
  s.contracts = s.contracts.filter(x => x !== c); s.contractsDone++;
  log(`Auftrag erfüllt: ${pay} ${curN()} (davon ${bonus} Bonus) und ${2 * s.ep} Wissen.`, 'g');
  milestone('auftrag');
  if (s.contractsDone >= 10) milestone('auftraege10');
}

// ---------------- Ansitz ----------------

export function buildStand() {
  const s = G.s, h = s.h, max = maxStands();
  if (!max) { log('Dafür fehlt dir noch die Forschung „Ansitzleiter“.'); return; }
  if (s.stands.length >= max) { log(`Du hast schon ${max} Ansitze. Klick auf einen und dann „abbauen“ im Lager, um ihn zu versetzen.`); return; }
  if (nearHof(h.x, h.y, 4)) { log('So nah am Hof lohnt sich kein Ansitz.'); return; }
  if (s.stands.some(p => dist(p, h) < 3)) { log('Hier steht schon ein Ansitz.'); return; }
  const x = Math.floor(h.x) + 0.5, y = Math.floor(h.y) + 0.5;
  if (!land(x, y)) return;
  s.stands.push({ x, y });
  h.x = x; h.y = y;
  const kind = standKind() === 'hochsitz' ? 'Hochsitz' : 'Ansitzleiter';
  log(`${kind} gebaut. Bleib oben sitzen – Wild sieht dich kaum, und du schießt weiter.`, 'g');
  if (standKind() === 'hochsitz') milestone('hochsitz');
}
export function removeStand(i: number) { G.s.stands.splice(i, 1); log('Ansitz abgebaut.'); }

// ---------------- Lockrufe ----------------

export const callsNow = () => (callsAvailable() ? CALLS.filter(c => c.ep <= G.s.ep && c.sp.some(sp => E().fauna[sp])) : []);
export const callReady = () => abs() >= G.s.callUntil;

/** Lockruf: passendes Wild in der Umgebung kommt näher – in der richtigen Jahreszeit viel eher. */
export function call(id: string) {
  const s = G.s, c = callsNow().find(x => x.id === id);
  if (!c) return;
  if (!callReady()) { log('Warte ein wenig, bevor du wieder lockst – sonst wird das Wild misstrauisch.'); return; }
  s.callUntil = abs() + 30;
  sfx('call:' + c.id);
  const inSeason = c.seasons.includes(season());
  let scared = 0, inRange = 0, sx = 0, sy = 0;
  const came: Partial<Record<SpeciesId, number>> = {};
  for (const a of s.an) {
    if (SP[a.sp].pred || a.st === 'flee' || a.wound) continue;
    const d = dist(a, s.h);
    if (d > LURE.reichweite) continue;
    if (c.sp.includes(a.sp)) {
      inRange++;
      if (R() < (inSeason ? LURE.chance : LURE.chanceAus)) {
        a.lure = { x: s.h.x, y: s.h.y, until: abs() + 90 }; a.lured = 1; a.st = 'graze'; a.wait = 0;
        came[a.sp] = (came[a.sp] || 0) + 1; sx += a.x - s.h.x; sy += a.y - s.h.y;
      }
    } else if (d < 5) { a.st = 'alert'; a.t = 2; scared++; }
  }
  const n = Object.values(came).reduce((x, y) => x + y, 0);
  if (n) {
    const wer = (Object.entries(came) as [SpeciesId, number][]).map(([sp, k]) => (k === 1 ? (sp === 'gans' || sp === 'nilgans' ? 'eine ' : sp === 'dam' ? 'ein Stück ' : 'ein ') : k + ' × ') + SP[sp].n).join(' und ');
    log(`${c.n}: Antwort aus ${himmelsrichtung(sx, sy, true)} – ${wer} ${n === 1 ? 'kommt' : 'kommen'} näher. Bleib still stehen!`, 'g');
  } else if (!inRange) log(`${c.n}: Nichts rührt sich – im Umkreis ist gerade kein passendes Wild. Versuch es an einer anderen Stelle.`);
  else log(`${c.n}: Nichts rührt sich.${inSeason ? ' Versuch es gleich noch einmal.' : ' Außerhalb der richtigen Jahreszeit antwortet seltener etwas.'}`);
  if (scared) log('Anderes Wild in der Nähe ist misstrauisch geworden.');
}
/** Taste R: wählt den Ruf, der gerade am besten passt. */
export function bestCall(): string | null {
  const list = callsNow();
  if (!list.length) return null;
  return (list.find(c => c.seasons.length < 4 && c.seasons.includes(season())) || list.find(c => c.id === 'mauspfeife') || list[0]).id;
}

// ---------------- Kirrung ----------------

export function buildKirrung() {
  const s = G.s, h = s.h;
  if (!kirrungAvailable()) return;
  if (s.kirrungen.length >= 2) { log('Du hast schon 2 Kirrungen.'); return; }
  if (nearHof(h.x, h.y, 6)) { log('Nicht so nah am Hof.'); return; }
  s.kirrungen.push({ x: h.x, y: h.y });
  log(T[ix(h.x | 0, h.y | 0)] === WALD ? 'Kirrung angelegt – gute Stelle im Wald.' : 'Kirrung angelegt. Im Wald nehmen Sauen sie lieber an.', 'g');
}
/** Stündlich: Wildschweinrotten in der Nähe ziehen zur Kirrung. */
export function kirrungHour() {
  const s = G.s;
  for (const k of s.kirrungen) for (const hid in s.herds) {
    const a = s.an.find(b => b.herd === +hid && b.sp === ('schwein' as SpeciesId));
    if (a && dist(a, k) < 14 && R() < 0.35) s.herds[+hid] = { x: k.x + (R() - 0.5) * 2, y: k.y + (R() - 0.5) * 2 };
  }
}

export { CAMP };
