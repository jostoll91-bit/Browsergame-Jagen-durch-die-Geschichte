// Gemeinsamer Spielkontext: aktueller Spielstand, Zufall, Ereignisse und abgeleitete Regeln.
import { EP, GOODS, MODI, SP, TECH, TRANSPORT } from './data';
import type { GameEvent, GameState, GoodId, Shot, SpeciesId, StandKind, Tech, TransportId } from './types';
import type { Store } from './state';

type Listener = (e: GameEvent) => void;

export const G = {
  s: null as unknown as GameState,
  rng: Math.random as () => number,
  shot: null as Shot | null,
  ended: false,
  listeners: [] as Listener[],
  store: null as Store | null,
};

export const R = () => G.rng();
export function emit(e: GameEvent) { for (const l of G.listeners) l(e); }
export function on(l: Listener) { G.listeners.push(l); }
export const log = (text: string, kind: '' | 'w' | 'g' = '') => emit({ type: 'log', text, kind });
/** Geräusch für die Tonausgabe (optional mit Ort und Tierart). */
export const sfx = (id: string, o: { sp?: SpeciesId; x?: number; y?: number } = {}) => emit({ type: 'sfx', id, ...o });

// ---- Spielart: Anforderungen skalieren ----
export const modusFaktor = () => MODI[G.s.modus || 'lang'].faktor;
/** Geldbeträge auf glatte Werte runden (ab 20 auf Fünfer). */
const rund = (v: number) => (v >= 20 ? Math.round(v / 5) * 5 : Math.max(1, Math.round(v)));
export const techKosten = (t: Tech) => ({ m: rund(t.m * modusFaktor()), w: Math.max(1, Math.round(t.w * modusFaktor())) });
export const sprungKosten = () => (E().next ? rund(E().next!.cost * modusFaktor()) : 0);
export const pachtKosten = (p: number) => rund(p * modusFaktor());
export const planAnzahl = (n: number) => Math.max(1, Math.ceil(n * modusFaktor()));

// ---- Epoche, Zeit ----
export const E = () => EP[G.s.ep];
export const curN = () => E().cur;
const RICHTUNG = ['O', 'SO', 'S', 'SW', 'W', 'NW', 'N', 'NO'];
const RICHTUNG_LANG = ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'];
/** Himmelsrichtung eines Kartenvektors, so wie man sie auf dem Bildschirm sieht (oben = Norden). */
export function himmelsrichtung(dx: number, dy: number, lang = false) {
  const ang = Math.atan2((dx + dy) / 2, dx - dy), i = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
  return (lang ? RICHTUNG_LANG : RICHTUNG)[i];
}
/** Spieltage pro Jahreszeit – hängt von der Spielart ab (modi.json). */
export const seasonLen = () => MODI[G.s.modus || 'lang'].jahreszeit;
export const season = () => Math.floor((G.s.day - 1) / seasonLen()) % 4;
/** Verbleibende Tage der aktuellen Jahreszeit, heute mitgezählt. */
export const seasonDaysLeft = () => seasonLen() - ((G.s.day - 1) % seasonLen());
export const dayStart = () => (season() === 3 ? 420 : 360);
export const sunset = () => (season() === 3 ? 1080 : 1200);
export const dayEnd = () => sunset() + sum('night', 0);
export const abs = () => G.s.day * 1440 + G.s.tm;

/** Besitzt der Spieler diese Technik – erforscht oder als Grundausstattung der Epoche? */
export const has = (k: string) => !!G.s.tech[k] || E().base.includes(k);

// Nur Techniken der aktuellen Epoche wirken mit Zahlen; frühere sind in den Grundwerten enthalten.
const activeTech = (): Tech[] => TECH[G.s.ep].filter(t => G.s.tech[t.id]);
type AddKey = 'range' | 'hit' | 'kill' | 'traps' | 'smoke' | 'stands' | 'contracts' | 'night';
type MulKey = 'cut' | 'smokeMul' | 'scent' | 'blood' | 'bleed' | 'reloadMul' | 'spoilMul' | 'loudMul' | 'contractMul' | 'priceMul';
const sum = (k: AddKey, b: number) => activeTech().reduce((v, t) => v + (t[k] || 0), b);
const mul = (k: MulKey) => activeTech().reduce((v, t) => v * (t[k] || 1), 1);
const flag = (k: 'calls' | 'kirrung' | 'birdShot') => activeTech().some(t => t[k]);

export const range = () => sum('range', E().range) + (onStand() ? standBonus() : 0);
export const hitBonus = () => sum('hit', E().hit);
export const killChance = () => sum('kill', E().kill);
export const reload = () => E().reload * mul('reloadMul');
export const maxTraps = () => sum('traps', E().traps);
export const cutMul = () => E().cut * mul('cut');
export const smokeSlots = () => sum('smoke', E().smoke);
export const smokeDur = () => E().smokeH * 60 * mul('smokeMul');
export const tanDur = () => E().tanH * 60;
export const scentMul = () => mul('scent');
export const bloodLife = () => 6 * 60 * mul('blood') * (season() === 3 ? 1.5 : 1);
export const bleedMul = () => mul('bleed');
export const loudRadius = () => E().loud * mul('loudMul');
export const contractMul = () => mul('contractMul');
export const maxContracts = () => sum('contracts', E().contracts);
export const callsAvailable = () => has('lockrufe') || flag('calls');
export const kirrungAvailable = () => flag('kirrung');
export const birdShot = () => has('vogelflinte') || flag('birdShot');
export const isProtected = (sp: SpeciesId) => E().protected.includes(sp);

// ---- Ansitz ----
export const standKind = (): StandKind | null => {
  const t = activeTech().find(x => x.stand === 'hochsitz') || activeTech().find(x => x.stand);
  return (t?.stand as StandKind) || E().stand;
};
export const maxStands = () => (standKind() ? sum('stands', E().stands) : 0);
export const standBonus = () => (standKind() === 'hochsitz' ? 1.5 : 0.5);
/** Sitzt der Jäger gerade auf einem Ansitz? */
export function onStand() {
  const h = G.s.h;
  return !h.path.length && G.s.stands.some(p => Math.hypot(p.x - h.x, p.y - h.y) < 0.45);
}

// ---- Transport ----
export function transports(): TransportId[] {
  const list: TransportId[] = ['tragen', E().tr];
  for (const t of activeTech()) if (t.tr) list.push(t.tr);
  return [...new Set(list)];
}
export function transport(): TransportId {
  const list = transports(), s = G.s;
  if (s.tr && list.includes(s.tr)) return s.tr;
  return list.reduce((a, b) => (TRANSPORT[b].cap > TRANSPORT[a].cap ? b : a));
}
export const cap = () => TRANSPORT[transport()].cap;
export const load = () => G.s.carry.reduce((s, c) => s + SP[c.sp].w, 0);

// ---- Waren ----
export function price(k: GoodId) {
  const p = GOODS[k].p[G.s.ep - 1] || 0;
  return k === 'fleisch' || k === 'rauch' ? Math.round(p * mul('priceMul')) : p;
}
export const spoilMul = () => E().spoil * mul('spoilMul');
export const spoilFresh = () => [48, 30, 48, 96][season()] * 60 * spoilMul();
export const spoilCarcass = () => (season() === 3 ? 40 : 20) * 60;

export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
export const hhmm = (m: number) => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
export function newWind() { G.s.wind = { a: R() * Math.PI * 2, s: 0.25 + R() * 0.75 }; }

/** Wichtige Kennwerte des Jägers – vor und nach einer Forschung verglichen, damit die Wirkung sichtbar wird. */
export function kennwerte(): [string, number, string][] {
  const pct = (x: number) => Math.round(x * 100);
  return [
    ['Reichweite', range(), ' Felder'], ['Trefferchance', pct(hitBonus()), ' %'], ['Sofort tödlich', pct(killChance()), ' %'],
    ['Traglast', cap(), ''], ['Nachladen', reload(), ' s'], ['Fallen', maxTraps(), ''], ['Räucherplätze', smokeSlots(), ''],
    ['Räuchern', smokeDur() / 60, ' h'], ['Ansitze', maxStands(), ''], ['Aufträge', maxContracts(), ''],
    ['Zerlegen', pct(cutMul()), ' % der Zeit'], ['Witterung', pct(scentMul()), ' % der Distanz'], ['Blutspuren', bloodLife() / 60, ' h sichtbar'],
  ];
}
/** Unterschiede zwischen zwei Kennwert-Listen als Text, z. B. „Reichweite 5 → 6 Felder“. */
export function kennwertVergleich(vor: [string, number, string][], nach: [string, number, string][]) {
  const f = (x: number) => (Math.round(x * 10) / 10).toLocaleString('de-DE');
  return nach.filter((k, i) => Math.abs(k[1] - vor[i][1]) > 1e-6).map(k => { const v = vor.find(x => x[0] === k[0])!; return `${k[0]} ${f(v[1])} → ${f(k[1])}${k[2]}`; });
}
