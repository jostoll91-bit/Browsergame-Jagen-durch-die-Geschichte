// Gemeinsamer Spielkontext: aktueller Spielstand, Zufall, Ereignisse und abgeleitete Regeln.
import { EP, GOODS, SEASON_LEN, SP, TECH } from './data';
import type { GameEvent, GameState, GoodId, Shot, Tech } from './types';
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

// ---- Abgeleitete Werte ----
export const E = () => EP[G.s.ep];
export const curN = () => E().cur;
export const season = () => Math.floor((G.s.day - 1) / SEASON_LEN) % 4;
export const dayStart = () => (season() === 3 ? 420 : 360);
export const dayEnd = () => (season() === 3 ? 1080 : 1200);
export const abs = () => G.s.day * 1440 + G.s.tm;
export const has = (k: string) => !!G.s.tech[k];

const activeTech = (): Tech[] => TECH[G.s.ep].filter(t => G.s.tech[t.id]);
type NumKey = 'range' | 'hit' | 'kill' | 'cap' | 'traps' | 'cut' | 'smoke' | 'smokeMul' | 'scent' | 'blood' | 'bleed' | 'reload';
const sum = (k: NumKey, b: number) => activeTech().reduce((v, t) => v + (t[k] || 0), b);
const mul = (k: NumKey) => activeTech().reduce((v, t) => v * (t[k] || 1), 1);
const max = (k: NumKey, b: number) => activeTech().reduce((v, t) => Math.max(v, t[k] || 0), b);

export const range = () => sum('range', E().range);
export const hitBonus = () => sum('hit', E().hit);
export const killChance = () => sum('kill', E().kill);
export const reload = () => max('reload', E().reload);
export const cap = () => max('cap', E().cap);
export const maxTraps = () => sum('traps', E().traps);
export const cutMul = () => E().cut * mul('cut');
export const smokeSlots = () => sum('smoke', E().smoke);
export const smokeDur = () => E().smokeH * 60 * mul('smokeMul');
export const scentMul = () => mul('scent');
export const bloodLife = () => 6 * 60 * mul('blood') * (season() === 3 ? 1.5 : 1);
export const bleedMul = () => mul('bleed');

export type Transport = 'pferd' | 'karren' | 'schlitten' | 'tragen';
export const transport = (): Transport =>
  G.s.ep >= 2 && has('packpferd') ? 'pferd' : G.s.ep >= 2 && has('handkarren') ? 'karren' : cap() >= 10 ? 'schlitten' : 'tragen';
export const TRANSPORT_NAME: Record<Transport, string> = { pferd: 'Packpferd', karren: 'Handkarren', schlitten: 'Schlitten', tragen: 'zu Fuß' };

export const load = () => G.s.carry.reduce((s, c) => s + SP[c.sp].w, 0);
export const price = (k: GoodId) => GOODS[k].p[G.s.ep - 1];
export const spoilFresh = () => [48, 30, 48, 96][season()] * 60;
export const spoilCarcass = () => (season() === 3 ? 40 : 20) * 60;
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
export const hhmm = (m: number) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
export function newWind() { G.s.wind = { a: R() * Math.PI * 2, s: 0.25 + R() * 0.75 }; }
