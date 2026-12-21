// Bot-Jäger für das Balancing: spielt mit der echten Spiellogik (ohne Oberfläche) und misst,
// wie lange die Epochen dauern, woher das Geld kommt und was erforscht wird.
// Er spielt wie ein durchschnittlicher, aufmerksamer Spieler – nicht perfekt:
// pirscht sich an, meidet Wild direkt unter dem Wind, stellt Fallen am Wasser, räuchert, liefert Aufträge,
// nutzt Hund und Lockrufe, kauft Munition. Ansitze und Kirrung nutzt er nicht.
import { GOOD_IDS, SP, TECH } from '../src/core/data';
import {
  E, G, callsAvailable, cap, dayEnd, dist, has, kirrungAvailable, load, maxTraps, pachtKosten, planAnzahl, price, smokeSlots,
  sprungKosten, techKosten,
} from '../src/core/game';
import { CAMP, H, W, findPath, land, nearHof, dw, T, ix, WALD } from '../src/core/map';
import { canJump, endDay, epochJump, newGame, tick } from '../src/core/day';
import { buyAmmo, canResearch, craftArrows, research, sell, startSmoking, startTanning } from '../src/core/progress';
import { bestCall, call, callReady, deliver, have } from '../src/core/revier';
import { goTo, placeTrap } from '../src/core/hunter';
import { dogCommand } from '../src/core/dog';
import { meisterZiel, pachten } from '../src/core/meister';
import type { Animal, GoodId, ModusId } from '../src/core/types';

export type Strategie = 'normal' | 'schnell';

export interface EpochReport {
  ep: number; start: number; ende: number | null; tage: number | null;
  einnahmen: Record<string, number>; auftraege: number; forschung: { id: string; tag: number; key: boolean }[];
  strecke: Record<string, number>; angriffe: number; schuesse: number; verdorben: number;
}
export interface RunReport {
  seed: number; strategie: Strategie; tage: number; heute: number | null; meister: number | null; epochen: EpochReport[];
  sekunden: number; // Spielzeit in echten Sekunden bei Tempo 1× (ohne Zeit in Menüs)
}

/** Kleiner, reproduzierbarer Zufallsgenerator (mulberry32). */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Forschungen, die der Bot nicht sinnvoll nutzen kann (Ansitz, Kirrung) bzw. erst kauft, wenn sonst nichts mehr fehlt
const BOT_NUTZT_NICHT = new Set(['ansitzleiter', 'kirrung']);

/** Wie menschlich der Bot spielt: Sichtweite (Felder, etwa ein Bildschirm) und Reaktionszeit (Spielsekunden). */
export const MENSCH = { sicht: 13, reaktion: 1.0 };

export function runBot(seed: number, strategie: Strategie = 'normal', maxTage = 200, dt = 0.1, modus: ModusId = 'lang'): RunReport {
  G.rng = seeded(seed); G.store = null; G.listeners = [];
  newGame(0, false, 'Bot', modus);
  const s = () => G.s;
  const reports: EpochReport[] = [];
  const neueEpoche = (ep: number) => reports.push({ ep, start: s().day, ende: null, tage: null, einnahmen: {}, auftraege: 0, forschung: [], strecke: {}, angriffe: 0, schuesse: 0, verdorben: 0 });
  neueEpoche(1);
  const cur = () => reports[reports.length - 1];
  const earn = (k: string, v: number) => { if (v > 0) cur().einnahmen[k] = (cur().einnahmen[k] || 0) + v; };

  G.listeners.push(e => {
    if (e.type === 'dayEnd') { if (e.injury) cur().angriffe++; cur().verdorben += e.v; }
    if (e.type === 'log' && /Schussgeld/.test(e.text)) earn('schussgeld', 10);
    if (e.type === 'log') { const m = /^(.+?) zerlegt:/.exec(e.text); if (m) cur().strecke[m[1]] = (cur().strecke[m[1]] || 0) + 1; }
  });

  // ---- Wirtschaft am Morgen ----
  function wirtschaft() {
    const st = s();
    // Aufträge liefern
    for (const c of [...st.contracts]) if (have(c.k) >= c.n) { const m0 = st.mu; deliver(c.id); if (st.mu > m0) { earn('auftraege', st.mu - m0); cur().auftraege++; } }
    const reserviert = (k: GoodId) => st.contracts.filter(c => c.k === k).reduce((n, c) => n + c.n, 0);
    // Räuchern lohnt sich, wenn Räucherfleisch deutlich mehr bringt
    while (st.smoke.length < smokeSlots() && st.inv.fleisch.length && price('rauch') > price('fleisch') * 1.2) startSmoking();
    if (has('gerberei') && price('leder') > price('fell') * 1.5) startTanning();
    // Pfeile schnitzen (Mittelalter)
    if (E().ammo?.craft) while (st.arrows < 25 && st.inv.federn >= 2 && st.craft.length < 2) craftArrows();
    // Verkaufen, was nicht für Aufträge oder Pfeile gebraucht wird
    for (const k of GOOD_IDS) {
      const keep = reserviert(k) + (k === 'federn' && E().ammo?.craft ? 6 : 0);
      let n = (k === 'fleisch' ? st.inv.fleisch.length : st.inv[k]) - keep;
      if (k === 'fell' && has('gerberei') && price('leder') > price('fell') * 1.5) n = Math.max(0, n - 3);
      while (n-- > 0 && price(k) > 0) { const m0 = st.mu; sell(k, false); earn(k, st.mu - m0); }
    }
    // Munition
    if (E().ammo && !E().ammo!.craft) while (st.arrows < 15 && st.mu >= E().ammo!.cost + 10) buyAmmo();
    if (E().ammo?.craft && st.arrows < 8 && st.mu >= E().ammo!.cost + 10) buyAmmo();
    forschen();
  }

  function forschen() {
    const st = s();
    if (canJump()) {
      cur().ende = st.day; cur().tage = st.day - cur().start;
      epochJump(); neueEpoche(st.ep); return;
    }
    // Letzte Epoche: Revier pachten, sobald es geht
    const z = meisterZiel();
    if (z && !st.pacht) { if (st.mu >= pachtKosten(z.pacht)) { pachten(); cur().forschung.push({ id: 'pacht', tag: st.day, key: true }); } }
    const list = TECH[st.ep];
    const keys = list.filter(t => t.key && !st.tech[t.id]).sort((a, b) => a.m - b.m);
    for (const t of keys) if (canResearch(t.id)) { research(t.id); cur().forschung.push({ id: t.id, tag: st.day, key: true }); }
    if (strategie === 'schnell') return;
    // Nebenforschung: nur, wenn danach noch ein Polster bleibt; Schlüsseltechniken haben Vorrang
    const offen = keys.filter(t => !st.tech[t.id]);
    const polster = offen.reduce((n, t) => n + techKosten(t).m, 0) * 0.5 + sprungKosten() * 0.15 + (z && !st.pacht ? pachtKosten(z.pacht) * 0.5 : 0);
    const neben = list.filter(t => !t.key && !st.tech[t.id] && !BOT_NUTZT_NICHT.has(t.id) && !(t.id === 'kirrung' && !kirrungAvailable())).sort((a, b) => a.m - b.m);
    for (const t of neben) if (canResearch(t.id) && st.mu - techKosten(t).m >= polster) { research(t.id); cur().forschung.push({ id: t.id, tag: st.day, key: false }); }
  }

  // ---- Fallenplätze: nahe am Wasser (später auch Wald), nicht am Hof, mit Abstand ----
  function fallenPlätze() {
    const spots: [number, number, number][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const px = x + 0.5, py = y + 0.5;
      if (!land(px, py) || nearHof(px, py, 4)) continue;
      const d = Math.hypot(px - CAMP.x, py - CAMP.y);
      if (d > 13) continue;
      const gut = dw(px, py) <= 2 ? 2 : has('kastenfalle') && T[ix(x, y)] === WALD ? 1.5 : 0;
      if (gut) spots.push([px, py, d / gut]);
    }
    spots.sort((a, b) => a[2] - b[2]);
    const out: [number, number][] = [];
    for (const [x, y] of spots) if (out.every(([u, v]) => Math.hypot(u - x, v - y) > 2.5)) out.push([x, y]);
    return out;
  }

  // ---- Jagd ----
  const sperre = new Map<number, number>(); // Tiere, die gerade nicht erreichbar sind
  function wert(a: Animal) {
    const y = SP[a.sp].ertrag; let v = 0;
    for (const k of Object.keys(y) as GoodId[]) v += (y[k] || 0) * Math.max(price(k), k === 'fleisch' ? price('rauch') * 0.6 : 0);
    if (a.m && SP[a.sp].trophy) v += price('geweih') + (s().trophies[a.sp] ? 0 : 40);
    const z = meisterZiel();
    if (z) z.plan.forEach((p, i) => { if (p.sp.includes(a.sp) && (s().plan[i] || 0) < planAnzahl(p.anzahl)) v += 25; });
    return v;
  }
  function unterWind(a: Animal) {
    const h = s().h, w = s().wind, dx = a.x - h.x, dy = a.y - h.y, d = Math.hypot(dx, dy) || 1;
    return (dx * Math.cos(w.a) + dy * Math.sin(w.a)) / d > 0.6 && d < SP[a.sp].scent;
  }
  function ziel(): Animal | null {
    const st = s(), h = st.h, now = st.day * 1440 + st.tm;
    let best: Animal | null = null, bs = 0;
    for (const a of st.an) {
      const sp = SP[a.sp];
      if (E().protected.includes(a.sp)) continue;
      if (sp.pred && !(a.sp === 'wolf' && (a.st === 'stalk' || a.st === 'charge') )) continue;
      if ((sperre.get(a.id) || 0) > now) continue;
      if (a.fly) continue;
      if (load() + sp.w > cap() && !sp.pred) continue;
      const d = dist(a, h);
      if (d > MENSCH.sicht) continue;
      let sc = (wert(a) + (a.wound ? 15 : 0) + (a.st === 'bayed' ? 30 : 0) + (sp.pred ? 100 : 0)) / (d + 4);
      if (a.st === 'flee' && !a.wound) sc *= 0.2;
      if (unterWind(a) && !a.wound) sc *= 0.15;
      if (sc > bs) { bs = sc; best = a; }
    }
    return best;
  }

  type Phase = 'morgen' | 'fallen' | 'jagd' | 'heim';
  let sekunden = 0;
  let phase: Phase = 'morgen', denk = 0, fallenRunde: number[] = [], tagZuletzt = 0, fehlend: [number, number][] = [];

  const endTag = () => { if (s().day < maxTage) endDay(); };

  while (s().day < maxTage) {
    const st = s();
    if (st.ep === 5 && st.ms.meister) break;
    if (st.day !== tagZuletzt) { tagZuletzt = st.day; phase = 'morgen'; }
    if (phase === 'morgen') {
      wirtschaft();
      const st2 = s();
      // Fallen: fehlende stellen, volle leeren
      const plätze = fallenPlätze();
      fallenRunde = [];
      for (let i = 0; i < st2.traps.length; i++) if (st2.traps[i].c) fallenRunde.push(i);
      fehlend = plätze.filter(([x, y]) => st2.traps.every(t => Math.hypot(t.x - x, t.y - y) > 1)).slice(0, Math.max(0, maxTraps() - st2.traps.length));
      phase = 'fallen'; denk = 0;
    }
    // Entscheidungen zweimal pro Spielsekunde
    denk -= dt;
    if (denk <= 0) {
      denk = MENSCH.reaktion;
      const h = st.h, late = st.tm > dayEnd() - 100;
      if (phase === 'fallen') {
        if (!h.path.length && !h.goal) {
          const i = fallenRunde.shift();
          if (i !== undefined && st.traps[i]?.c && load() + SP[st.traps[i].c!.sp].w <= cap()) goTo(st.traps[i].x, st.traps[i].y, { t: 'trap', i });
          else if (i === undefined) {
            const f = fehlend.shift();
            if (f) {
              if (Math.hypot(h.x - f[0], h.y - f[1]) < 0.3) { placeTrap(); }
              else { goTo(f[0], f[1]); fehlend.unshift(f); if (!h.path.length) fehlend.shift(); }
            } else phase = 'jagd';
          }
        }
        if (late) phase = 'heim';
      } else if (phase === 'jagd') {
        // Beute auf dem Boden einsammeln
        const liegt = st.carc.filter(o => load() + SP[o.sp].w <= cap()).sort((p, q) => dist(p, h) - dist(q, h))[0];
        if (st.dog && !st.dog.hurt && st.dog.st === 'follow' && st.an.some(a => a.wound && dist(a, h) < 25)) dogCommand();
        if (load() >= cap() * 0.75 || late || (load() > 0 && !st.an.some(a => !SP[a.sp].pred && load() + SP[a.sp].w <= cap()))) { phase = 'heim'; st.h.hunt = 0; }
        else if (liegt && dist(liegt, h) < MENSCH.sicht && !h.hunt) { if (!h.goal) goTo(liegt.x, liegt.y, { t: 'carc', id: liegt.id }); }
        else if (!h.goal) {
          const a = ziel();
          if (a && h.hunt !== a.id) {
            const p = findPath(h.x, h.y, a.x, a.y);
            if (!p) sperre.set(a.id, st.day * 1440 + st.tm + 120);
            else { h.hunt = a.id; h.path = p; h.rep = 0.7; }
          }
          if (a) st.pirsch = dist(a, h) < 11 && !a.wound && a.st !== 'bayed' ? 1 : 0;
          else st.pirsch = 0;
          // Lockruf, wenn nichts in der Nähe ist
          if (callsAvailable() && callReady() && (!a || dist(a, h) > 10)) { const c = bestCall(); if (c) call(c); }
          if (!a && !h.path.length) { // umherstreifen
            for (let k = 0; k < 20; k++) {
              const x = 2 + G.rng() * (W - 4), y = 2 + G.rng() * (H - 4);
              if (land(x, y) && !nearHof(x, y, 6)) { goTo(x, y); if (h.path.length) break; }
            }
          }
        }
        // Bär in der Nähe: ausweichen
        const baer = st.an.find(a => a.sp === 'baer' && dist(a, h) < 5 && a.st !== 'flee');
        if (baer) { h.hunt = 0; const dx = h.x - baer.x, dy = h.y - baer.y, d = Math.hypot(dx, dy) || 1; goTo(h.x + dx / d * 6, h.y + dy / d * 6); }
      } else if (phase === 'heim') {
        st.pirsch = 0;
        if (nearHof(h.x, h.y, 2.4) && !st.carry.length) {
          if (st.tm < dayEnd() - 200) { phase = 'jagd'; }
          else { endTag(); continue; }
        } else if (!h.path.length) goTo(CAMP.x + 1, CAMP.y + 1);
      }
    }
    const shots0 = G.shot;
    tick(dt); sekunden += dt;
    if (!shots0 && G.shot) cur().schuesse++;
    // Erlegtes zählen (über killed reicht nicht – hier über Zerlegen wäre zu spät)
  }
  const st = s();
  if (cur().ende === null) cur().tage = null;
  return { seed, strategie, tage: st.day, heute: st.ms.epoche4 || null, meister: st.ms.meister || null, epochen: reports, sekunden };
}
