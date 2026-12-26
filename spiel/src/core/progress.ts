// Fortschritt und Wirtschaft: Meilensteine, Handel, Verarbeitung starten, Forschung.
import { MS, TECH } from './data';
import { E, G, has, kennwertVergleich, kennwerte, log, price, sfx, smokeSlots, techKosten } from './game';
import { loadBests, saveBests } from './state';
import type { GoodId } from './types';
import { recordRun } from './runs';

/** Bestzeiten getrennt nach Spielart: lange Spiele unter der Meilenstein-Kennung, schnelle mit Vorsilbe „kurz:“. */
const bestKey = (id: string) => (G.s.modus === 'kurz' ? 'kurz:' + id : id);
export function bests(): Record<string, number> {
  if (!G.store) return {};
  const all = loadBests(G.store), out: Record<string, number> = {};
  for (const [k, v] of Object.entries(all)) {
    if (G.s.modus === 'kurz') { if (k.startsWith('kurz:')) out[k.slice(5)] = v; }
    else if (!k.includes(':')) out[k] = v;
  }
  return out;
}

export function milestone(id: string) {
  const s = G.s;
  if (s.ms[id]) return;
  s.ms[id] = s.day;
  const m = MS.find(x => x.id === id);
  log(`Meilenstein: ${m ? m.n : id} (Tag ${s.day})`, 'g');
  sfx('success');
  if (id.startsWith('epoche') || id === 'meister') recordRun();
  if (!s.test && G.store) {
    const b = loadBests(G.store), k = bestKey(id);
    if (!b[k] || s.day < b[k]) { b[k] = s.day; saveBests(G.store, b); }
  }
}

export function sell(k: GoodId, all: boolean) {
  const s = G.s, pr = price(k);
  let n = k === 'fleisch' ? s.inv.fleisch.length : s.inv[k];
  if (!n || !pr) return;
  n = all ? n : 1;
  if (k === 'fleisch') { s.inv.fleisch.sort((a, b) => b - a); s.inv.fleisch.splice(0, n); } else s.inv[k] -= n;
  s.mu += n * pr; s.earned += n * pr; s.today.s += n * pr;
  sfx('coin');
  if (s.ep === 1 && s.earned >= 100) milestone('m100');
}

export function startSmoking() {
  const s = G.s;
  if (s.smoke.length >= smokeSlots() || !s.inv.fleisch.length) return;
  s.inv.fleisch.sort((a, b) => b - a);
  const n = Math.min(4, s.inv.fleisch.length);
  s.inv.fleisch.splice(0, n); s.smoke.push({ n, p: 0 });
  log(`${n} Fleisch hängen im Rauch.`);
}
export function startTanning() {
  const s = G.s;
  if (!has('gerberei') || s.tan.length || !s.inv.fell) return;
  const n = Math.min(3, s.inv.fell);
  s.inv.fell -= n; s.tan.push({ n, p: 0 });
  log(`${n} Felle liegen in der Gerbgrube.`);
}
export const arrowsPerCraft = () => (has('pfeilmacher') ? 10 : 5);
export function craftArrows() {
  const s = G.s;
  if (!E().ammo?.craft || s.inv.federn < 2 || s.craft.length >= 2) return;
  s.inv.federn -= 2; s.craft.push({ n: arrowsPerCraft(), p: 0 });
}
/** Munition kaufen: Pfeile, Pulver oder Patronen – je nach Epoche. */
export function buyAmmo() {
  const s = G.s, a = E().ammo;
  if (!a || s.mu < a.cost) return;
  s.mu -= a.cost; s.arrows += a.pack;
  log(`${a.pack} ${a.n} gekauft.`);
}

export function canResearch(id: string) {
  const s = G.s, t = TECH[s.ep].find(x => x.id === id);
  if (!t) return false;
  const k = techKosten(t);
  return !s.tech[id] && s.mu >= k.m && s.wi >= k.w && (!t.req || !!s.tech[t.req]);
}
export function research(id: string) {
  const s = G.s, t = TECH[s.ep].find(x => x.id === id);
  if (!t || !canResearch(id)) return;
  const k = techKosten(t);
  const vor = kennwerte();
  s.mu -= k.m; s.wi -= k.w; s.tech[id] = 1;
  const diff = kennwertVergleich(vor, kennwerte());
  log(`Erforscht: ${t.n}.${diff.length ? ' ' + diff.join(', ') + '.' : ''}`, 'g');
  if (id === 'hund') {
    ensureDog();
    milestone('hund');
    log('Ein junger Jagdhund folgt dir jetzt. Mit „Hund schnallen“ (Taste E) schickst du ihn auf die Wundfährte.');
  }
}
export const keysDone = () => TECH[G.s.ep].filter(t => t.key).every(t => G.s.tech[t.id]);

/** Legt den Hund an, falls er dem Spieler zusteht (Forschung oder Grundausstattung der Epoche). */
export function ensureDog() {
  const s = G.s;
  if (!s.dog && has('hund')) s.dog = { x: s.h.x - 0.8, y: s.h.y + 0.6, st: 'follow', fx: 1, hurt: 0 };
}
