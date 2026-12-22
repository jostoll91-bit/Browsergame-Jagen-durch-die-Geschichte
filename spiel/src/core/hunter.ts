// Jäger: Laufen, Schießen/Werfen, Beute aufnehmen, Fallen, Abladen am Hof.
import { SP, TRANSPORT } from './data';
import {
  E, G, R, abs, birdShot, sfx, bleedMul, cap, curN, dist, has, hitBonus, isProtected, killChance, load, log, loudRadius, maxTraps,
  range, reload, season, transport,
} from './game';
import { FURT, T, WALD, dw, findPath, isRoad, ix, nearHof } from './map';
import { alarm, die, packFlee, removeAnimal, scareAround } from './animals';
import { milestone } from './progress';
import { TUT_HUNT } from './tutorial';
import type { Animal, Carried, Goal } from './types';

export const PROTECTED_FINE = 250;

export function goTo(x: number, y: number, goal?: Goal) {
  const h = G.s.h, p = findPath(h.x, h.y, x, y);
  if (!p) { log('Dort kommst du nicht hin.'); return; }
  h.path = p; h.goal = goal || null; h.hunt = 0;
}

const birdFree = (a: Animal) => !!SP[a.sp].bird && birdShot();

export function hitChance(a: Animal) {
  const d = Math.min(dist(a, G.s.h), range());
  const p = 0.88 - 0.45 * d / range() + hitBonus()
    - (a.st === 'flee' || a.st === 'charge' ? 0.3 : 0) - (a.fly && !birdFree(a) ? 0.35 : 0) + (a.st === 'bayed' ? 0.15 : 0);
  return Math.max(0.05, Math.min(0.95, p));
}

export function shoot(a: Animal) {
  const s = G.s, h = s.h, ammo = E().ammo;
  if (ammo) {
    if (s.arrows <= 0) { log(`Keine ${ammo.n} mehr! ${ammo.craft ? 'Schnitze welche aus Federn oder kaufe sie.' : 'Kauf Nachschub im Lager.'}`, 'w'); h.hunt = 0; return; }
    s.arrows--;
  }
  h.cd = reload(); h.fx = (a.x - h.x) - (a.y - h.y) > 0 ? 1 : -1;
  const assist = !!a.tut && s.tut === TUT_HUNT; // beim ersten Mal soll es klappen
  const hit = assist || R() < hitChance(a), kill = hit && (assist || !!SP[a.sp].small || birdFree(a) || R() < killChance());
  const gun = E().loud > 0;
  G.shot = {
    x0: h.x, y0: h.y, x1: a.x + (hit ? 0 : (R() - 0.5) * 1.6), y1: a.y + (hit ? 0 : (R() - 0.5) * 1.6),
    t: 0, id: a.id, hit, kill, arrow: !!ammo?.recover, gun,
  };
  sfx('shot');
  if (gun) scareAround(h.x, h.y, loudRadius(), a.id);
}

export function resolveShot() {
  const s = G.s, sh = G.shot;
  G.shot = null;
  if (!sh) return;
  if (sh.arrow && !sh.hit && R() < 0.5) s.arrows++;
  const a = s.an.find(b => b.id === sh.id);
  if (!a) return;
  const sp = SP[a.sp];
  if (sh.hit && isProtected(a.sp)) {
    removeAnimal(a);
    s.mu = Math.max(0, s.mu - PROTECTED_FINE);
    log(`${sp.n} ist streng geschützt! Die Behörde verhängt ${PROTECTED_FINE} ${curN()} Strafe und behält das Tier.`, 'w');
    return;
  }
  if (sh.hit) sfx('hit', { x: a.x, y: a.y });
  if (sh.arrow && sh.hit) a.arrow = 1;
  if (sp.pred) {
    if (sh.hit) {
      a.hp -= sh.kill ? 2 : 1;
      if (a.hp <= 0) { die(a, false); log(`${sp.n} erlegt!`, 'g'); if (a.sp === 'wolf') packFlee(a); }
      else if (a.sp === 'baer') { a.st = 'charge'; log('Der Bär ist verletzt und stürmt auf dich zu!', 'w'); }
      else { packFlee(a); log('Getroffen – das Rudel zieht sich zurück.'); }
    } else if (a.sp === 'baer' && dist(a, s.h) < 5 && a.st !== 'charge') { a.st = 'charge'; log('Der Bär stürmt auf dich zu!', 'w'); }
    else log('Daneben!');
    return;
  }
  if (sh.kill) { die(a, false); log(`Sauberer Treffer: ${sp.n} erlegt.`, 'g'); }
  else if (sh.hit) {
    if (!a.wound) { a.wound = 1; a.dieAt = abs() + (40 + R() * 50) * bleedMul(); }
    a.lure = undefined;
    if (a.st !== 'bayed') alarm(a);
    log(s.dog && !s.dog.hurt ? 'Getroffen, aber nicht tödlich – schnall den Hund (E)!' : 'Getroffen, aber nicht tödlich – folge der Blutspur!', 'w');
  } else { a.lure = undefined; if (a.st !== 'bayed') alarm(a); log('Daneben!'); }
}

export function pickUp(o: Carried, fromTrap = false) {
  const s = G.s, w = SP[o.sp].w;
  if (load() + w > cap()) {
    log(cap() >= 10 ? 'Zu schwer – bring erst deine Last zum Hof oder nimm ein größeres Transportmittel.' : 'Zu schwer zum Tragen – erforsche den Schlitten.', 'w');
    return false;
  }
  s.carry.push({ sp: o.sp, age: o.age, m: o.m, arrow: o.arrow });
  sfx('pickup');
  if (o.trail) { s.wi += 2; milestone('nachsuche'); log(`Nachsuche erfolgreich: ${SP[o.sp].n} gefunden (+2 Wissen).`, 'g'); }
  else if (fromTrap) { s.wi += 1; log(`${SP[o.sp].n} aus der ${E().trapN} genommen.`); }
  return true;
}

export function placeTrap() {
  const s = G.s, h = s.h, tn = E().trapN, limit = maxTraps();
  if (s.traps.length >= limit) { log(`Alle ${limit} Fallen sind gestellt. Klick auf eine leere Falle baut sie ab.`); return; }
  if (nearHof(h.x, h.y, 3)) { log('Nicht direkt am Hof – hier kommt kein Tier vorbei.'); return; }
  if (s.traps.some(t => dist(t, h) < 1.5)) { log('Hier steht schon eine Falle.'); return; }
  s.traps.push({ x: h.x, y: h.y, c: null });
  log(dw(h.x, h.y) <= 4 ? `${tn} gestellt – gute Stelle nahe am Wasser.`
    : `${tn} gestellt.${has('kastenfalle') ? ' Im Wald gehen Marder hinein.' : ' Nahe am Wasser fängt sie besser.'}`);
}

/** Tempo des Jägers in Feldern pro Sekunde: Gelände, Pirsch, Last und Transportmittel. */
export function hunterSpeed() {
  const s = G.s, h = s.h, t = T[ix(h.x | 0, h.y | 0)], l = load(), tr = TRANSPORT[transport()];
  let v = 2.4 * (t === WALD ? 0.75 : t === FURT ? 0.5 : isRoad(t) ? 1.25 : 1);
  if (s.pirsch) return v * 0.45; // beim Pirschen bleibt das Fahrzeug zurück
  if (tr.lastBremst) return v * (1 - 0.35 * l / cap()) * (season() === 3 ? 0.85 : 1);
  if (!tr.nurBeladen || l > 0) {
    v *= isRoad(t) ? tr.weg : t === WALD ? tr.wald : tr.sonst;
    if (season() === 3 && tr.winter) v *= tr.winter;
  } else if (season() === 3) v *= 0.85;
  return v;
}

export function updateHunter(dt: number) {
  const s = G.s, h = s.h;
  h.cd -= dt;
  if (h.hunt) {
    const a = s.an.find(b => b.id === h.hunt);
    if (!a) h.hunt = 0;
    else {
      const d = dist(a, h);
      if (d <= range()) { h.path = []; if (h.cd <= 0 && !G.shot) { shoot(a); h.hunt = 0; } }
      else if (d > 18) { h.hunt = 0; h.path = []; log('Das Tier ist zu weit weg.'); }
      else {
        h.rep = (h.rep || 0) - dt;
        if (!h.path.length || h.rep <= 0) { h.path = findPath(h.x, h.y, a.x, a.y) || []; h.rep = 0.7; }
      }
    }
  }
  h.moving = 0;
  if (h.path.length) {
    const [tx, ty] = h.path[0], dx = tx - h.x, dy = ty - h.y, d = Math.hypot(dx, dy);
    const st = Math.min(d, hunterSpeed() * dt);
    if (d > 0.001) { h.x += dx / d * st; h.y += dy / d * st; h.fx = dx - dy > 0 ? 1 : -1; h.moving = 1; }
    if (d - st < 0.03) h.path.shift();
  }
  if (h.goal && !h.path.length) {
    const g = h.goal;
    h.goal = null;
    if (g.t === 'carc') {
      const c = s.carc.find(o => o.id === g.id);
      if (c && dist(c, h) < 1.3 && pickUp(c)) s.carc.splice(s.carc.indexOf(c), 1);
    } else if (g.t === 'stand') {
      const p = s.stands[g.i];
      if (p && dist(p, h) < 1.3) { h.x = p.x; h.y = p.y; log('Du sitzt auf dem Ansitz. Klick auf Wild zum Schießen, auf den Boden zum Absteigen.'); }
    } else {
      const t = s.traps[g.i];
      if (t && dist(t, h) < 1.3) {
        if (t.c) { if (pickUp(t.c, true)) t.c = null; }
        else { s.traps.splice(g.i, 1); log(E().trapN + ' abgebaut.'); }
      }
    }
  }
  for (const t of s.traps) if (t.c && dist(t, h) < 0.6 && load() + SP[t.c.sp].w <= cap()) { if (pickUp(t.c, true)) t.c = null; }
  if (s.carry.length && nearHof(h.x, h.y, 2.4)) {
    for (const c of s.carry) s.queue.push({ sp: c.sp, age: c.age, m: c.m, arrow: c.arrow, p: 0 });
    log(`${s.carry.length === 1 ? 'Ein Stück' : s.carry.length + ' Stück'} Wild zum Zerlegeplatz gebracht.`);
    s.carry = [];
  }
}
