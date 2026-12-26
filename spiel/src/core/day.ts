// Zeit: Verarbeitung über Spielminuten, Tagesende, Epochensprung, neues Spiel, Simulationsschritt.
import { EP, GOODS, LAST_EPOCH, MINUTES_PER_SEC, SP, TRANSPORT } from './data';
import {
  E, G, R, curN, cutMul, sprungKosten, dayEnd, dayStart, emit, has, isProtected, log, newWind, price, season, smokeDur, tanDur,
  spoilCarcass, spoilFresh, bloodLife, transport,
} from './game';
import { ACKER, CAMP, GRAS, T, WALD, WIESE, buildMap, cover, dw, ix, okFor } from './map';
import { die, removeAnimal, spawnDay, updateAnimal } from './animals';
import { updateHunter, resolveShot } from './hunter';
import { updateDog } from './dog';
import { ensureDog, keysDone, milestone } from './progress';
import { kirrungHour, morningContracts } from './revier';
import { recordRun } from './runs';
import { zielStand } from './ziel';
import { newState, saveState } from './state';
import type { Carried, GoodId, ModusId, QueueItem, SpeciesId } from './types';

function yieldOf(q: QueueItem) {
  const s = G.s, y = SP[q.sp].ertrag, bad = q.age > spoilCarcass(), got: string[] = [];
  for (const k of Object.keys(y) as GoodId[]) {
    const n = y[k] || 0;
    if (k === 'fleisch') { if (!bad) { for (let i = 0; i < n; i++) s.inv.fleisch.push(q.age); got.push(n + ' Fleisch'); } }
    else { s.inv[k] += n; got.push(n + ' ' + GOODS[k].n.replace(/ \(.*\)/, '')); }
  }
  if (q.m) { s.inv.geweih++; got.push(q.sp === 'reh' ? '1 Gehörn' : '1 Geweih'); }
  if (q.arrow && R() < 0.7) { s.arrows++; got.push('1 Pfeil zurück'); }
  if (q.sp === 'wolf' && G.s.ep >= 2 && price('wolfsfell') > 0) { s.mu += 10; got.push(`10 ${curN()} Schussgeld`); }
  log(`${SP[q.sp].n} zerlegt: ${got.join(', ')}${bad ? ' (Fleisch war verdorben)' : ''}.`);
}

/** Lässt m Spielminuten vergehen: Verderb, Fallen, Zerlegen, Räuchern, Gerben, Pfeile, Blutspuren. */
export function advance(m: number) {
  const s = G.s, sea = season(), sf = spoilFresh(), sc = spoilCarcass();
  s.inv.fleisch = s.inv.fleisch.map(a => a + m);
  const n0 = s.inv.fleisch.length;
  s.inv.fleisch = s.inv.fleisch.filter(a => a < sf);
  const lost = n0 - s.inv.fleisch.length;
  if (lost) { s.today.v += lost; log(`${lost} Fleisch verdorben – räuchern oder schneller verkaufen!`, 'w'); }
  for (const c of s.carc) c.age += m;
  for (const c of s.carry) c.age += m;
  for (const q of s.queue) if (q.p === 0) q.age += m;
  const nc = s.carc.length;
  s.carc = s.carc.filter(c => c.age < sc);
  if (nc > s.carc.length) log('Liegengelassene Beute ist verdorben.', 'w');
  for (const t of s.traps) if (t.c) { t.c.age += m; if (t.c.age > sc) { t.c = null; log('Ein Fang in einer ' + E().trapN + ' ist verdorben.', 'w'); } }
  s.trapClock += m;
  while (s.trapClock >= 60) {
    s.trapClock -= 60;
    kirrungHour();
    for (const t of s.traps) if (!t.c) {
      const w = dw(t.x, t.y), i = ix(t.x | 0, t.y | 0), tt = T[i], fa = E().fauna, forest = tt === WALD || !!cover[i];
      const catchIf = (sp: SpeciesId, ok: boolean, p: number) => { if (!t.c && ok && fa[sp] && !isProtected(sp) && R() < p) t.c = { sp, age: 0, m: 0 }; };
      catchIf('biber', w <= 3, sea === 3 ? 0.03 : 0.07);
      catchIf('gans', sea !== 3 && w <= 5 && tt !== WALD, 0.05);
      catchIf('hase', tt === ACKER || tt === WIESE || tt === GRAS, 0.05);
      if (has('kastenfalle')) {
        catchIf('waschbaer', w <= 4, 0.06);
        catchIf('marder', forest, 0.04);
        catchIf('marderhund', true, 0.03);
        catchIf('fuchs', true, 0.04);
      }
      const got = t.c as Carried | null;
      if (got) log(`In einer ${E().trapN} hat sich etwas gefangen: ${SP[got.sp].n}.`, 'g');
    }
  }
  let mm = m;
  while (mm > 0 && s.queue.length) {
    const q = s.queue[0], dur = SP[q.sp].w * 30 * cutMul(), use = Math.min((1 - q.p) * dur, mm);
    q.p += use / dur; mm -= use;
    if (q.p >= 0.999) { s.queue.shift(); yieldOf(q); }
  }
  for (const k of s.smoke) k.p += m / smokeDur();
  if (s.smoke.some(k => k.p >= 1)) {
    for (const k of s.smoke) if (k.p >= 1) s.inv.rauch += k.n;
    s.smoke = s.smoke.filter(k => k.p < 1); log('Räucherfleisch ist fertig.', 'g');
  }
  for (const k of s.tan) k.p += m / tanDur();
  if (s.tan.some(k => k.p >= 1)) {
    for (const k of s.tan) if (k.p >= 1) s.inv.leder += k.n;
    s.tan = s.tan.filter(k => k.p < 1); milestone('leder'); log('Leder ist fertig gegerbt.', 'g');
  }
  let cm = m;
  while (cm > 0 && s.craft.length) {
    const k = s.craft[0], use = Math.min((1 - k.p) * 120, cm);
    k.p += use / 120; cm -= use;
    if (k.p >= 0.999) { s.craft.shift(); s.arrows += k.n; log(`${k.n} neue Pfeile geschnitzt.`); }
  }
  for (const b of s.blood) b.age += m;
  const bl = bloodLife();
  s.blood = s.blood.filter(b => b.age < bl);
}

const SEASON_NOTES = (ep: number) => {
  const baer = !!EP[ep].fauna.baer, wb = EP[ep].wolvesBold;
  const wolf = wb === 'winter' ? ' An Winterabenden werden hungrige Wölfe mutig.' : wb ? ' Hungrige Wölfe werden mutig.' : '';
  return [
    'Der Frühling ist da – die Gänse kehren zurück' + (baer ? ', die Bären erwachen.' : '.'),
    'Sommer: Fleisch verdirbt jetzt schneller.',
    'Herbst: Brunftzeit – Hirsche sind unaufmerksamer.',
    'Winter: Kurze Tage, Gänse sind fort, Fleisch hält länger.' + (baer ? ' Bären halten Winterruhe.' : '') + wolf + (ep === 1 ? ' Mit Schlitten bist du im Schnee schnell.' : ''),
  ];
};

function resetHunter() {
  const h = G.s.h;
  h.x = CAMP.x + 1.2; h.y = CAMP.y + 0.9; h.path = []; h.hunt = 0; h.goal = null;
}

export function endDay() {
  const s = G.s, old = season(), sum = { ...s.today }, d0 = s.day, injury = s.injury || '';
  s.injury = ''; G.ended = true; G.shot = null;
  if (s.carry.length) { for (const c of s.carry) s.queue.push({ sp: c.sp, age: c.age, m: c.m, arrow: c.arrow, p: 0 }); s.carry = []; }
  resetHunter();
  for (const a of [...s.an]) if (a.wound) die(a, true);
  const rest = 1440 - s.tm;
  s.day++;
  const night = rest + dayStart();
  // Was über Nacht fertig wird, für die Tagesübersicht
  const vor = { q: s.queue.length, rauch: s.inv.rauch, leder: s.inv.leder, pfeile: s.arrows };
  for (let k = 0; k < night; k += 30) advance(Math.min(30, night - k));
  const ammo = E().ammo, fertig = [
    ...(vor.q > s.queue.length ? [`${vor.q - s.queue.length} Stück Wild zerlegt`] : []),
    ...(s.inv.rauch > vor.rauch ? [`${s.inv.rauch - vor.rauch} Räucherfleisch`] : []),
    ...(s.inv.leder > vor.leder ? [`${s.inv.leder - vor.leder} Leder`] : []),
    ...(ammo && s.arrows > vor.pfeile ? [`${s.arrows - vor.pfeile} ${ammo.n}`] : []),
  ];
  s.tm = dayStart(); newWind(); s.dusk = 0; s.warnW = 0;
  for (const a of [...s.an]) {
    a.st = SP[a.sp].pred ? 'roam' : 'graze'; a.warned = 0; a.food = 0;
    if (a.fly) { a.fly = 0; if (!okFor(a.sp, a.x, a.y)) removeAnimal(a); }
    a.tx = a.x; a.ty = a.y;
  }
  const upkeep = Math.min(TRANSPORT[transport()].futter, s.mu);
  s.mu -= upkeep;
  if (s.dog) { s.dog.hurt = 0; s.dog.st = 'follow'; s.dog.x = s.h.x - 0.8; s.dog.y = s.h.y + 0.6; }
  const ns = season();
  let note = '';
  if (ns !== old) { note = SEASON_NOTES(s.ep)[ns]; if (old === 3 && ns === 0) milestone('winter'); }
  spawnDay();
  const newContract = morningContracts();
  s.today = { k: 0, s: 0, v: 0 }; s.warn = 0;
  recordRun();
  if (G.store) saveState(G.store, s);
  emit({ type: 'center' });
  const z = zielStand();
  const ziel = z ? `${z.titel}: ${z.moeglich ? 'jetzt möglich!' : z.fehlt || z.kurz}` : '';
  emit({ type: 'dayEnd', day: d0, next: s.day, k: sum.k, s: sum.s, v: sum.v, injury, upkeep, note, newContract, fertig, ziel });
}

export const canJump = () => !!E().next && keysDone() && G.s.mu >= sprungKosten();

export function epochJump() {
  const s = G.s, nx = E().next;
  if (!nx || !canJump() || s.ep >= LAST_EPOCH) return;
  s.mu -= sprungKosten();
  milestone(nx.ms);
  toEpoch(s.ep + 1);
}

/** Wechselt in eine Epoche: Karte verwandeln, Tierwelt neu, Munition und Ausstattung der Epoche. */
export function toEpoch(ep: number) {
  const s = G.s;
  s.ep = ep; buildMap(ep);
  s.an = []; s.herds = {}; s.carc = []; s.blood = []; s.traps = []; s.carry = []; s.stands = []; s.kirrungen = [];
  s.contracts = []; s.tr = ''; s.callUntil = 0;
  s.arrows = EP[ep].ammo ? EP[ep].ammo!.start : 0;
  resetHunter(); ensureDog(); spawnDay();
  const c = morningContracts();
  if (G.store) saveState(G.store, s);
  emit({ type: 'center' });
  emit({ type: 'epochStart', ep });
  if (c) log(c, 'g');
}


/** Neues Spiel; im Testmodus direkt in einer späteren Epoche mit Startkapital (ohne Bestzeiten). */
export function newGame(testEpoch = 0, tutorial = false, name = 'Jäger', modus: ModusId = 'lang') {
  G.s = newState(); G.s.help = 0; G.s.tut = tutorial && testEpoch < 2 ? 0 : -1; G.s.name = name; G.s.modus = modus;
  buildMap(1); newWind();
  if (testEpoch >= 2) { G.s.test = 1; [G.s.mu, G.s.wi] = EP[testEpoch].testStart || [0, 0]; toEpoch(testEpoch); }
  else { spawnDay(); if (G.store) saveState(G.store, G.s); emit({ type: 'center' }); log('Ein neuer Jäger zieht ins Lager.'); }
}

/** Ein Simulationsschritt (dt in Spielsekunden, also schon mit Tempo multipliziert). */
let pending = 0;
export function tick(dt: number) {
  const s = G.s;
  G.ended = false;
  s.tm += dt * MINUTES_PER_SEC; pending += dt * MINUTES_PER_SEC;
  if (pending >= 5) { advance(pending); pending = 0; }
  updateHunter(dt); updateDog(dt);
  for (const a of [...s.an]) { if (G.ended) return; if (s.an.includes(a)) updateAnimal(a, dt); }
  if (G.ended) return;
  if (G.shot) { G.shot.t += dt / (G.shot.arrow ? 0.22 : 0.32); if (G.shot.t >= 1) resolveShot(); }
  if (s.tm >= dayEnd() - 60 && !s.dusk) { s.dusk = 1; log('Die Dämmerung naht – bring deine Beute heim.', 'w'); }
  if (s.tm >= dayEnd()) endDay();
}

