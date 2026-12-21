// Tiere: Erscheinen, Wahrnehmung (Wind, Sicht), Flucht, Rudel, Raubtiere.
import { SP, TRANSPORT, TROPHIES } from './data';
import { E, G, R, abs, curN, dist, has, sfx, isProtected, log, onStand, scentMul, season, standKind, sunset, transport } from './game';
import { CAMP, H, W, WASSER, cover, ix, land, nearHof, okFor, passFor, tile } from './map';
import { milestone } from './progress';
import { endDay } from './day';
import { pruefeMeister, zaehleAbschuss } from './meister';
import type { Animal, SpeciesId } from './types';

/** Füllt den Wildbestand für den Tag auf (je Epoche und Jahreszeit). */
export function spawnDay() {
  const s = G.s, sea = season(), tgt = { ...E().fauna };
  if (sea === 3) { tgt.gans = 0; tgt.baer = 0; s.an = s.an.filter(a => a.sp !== 'gans' && a.sp !== 'baer'); }
  for (const sp of Object.keys(tgt) as SpeciesId[]) {
    if (SP[sp].pred && s.tut >= 0) continue; // geführter erster Tag: noch keine Raubtiere
    let have = s.an.filter(a => a.sp === sp).length, tries = 0;
    const want = tgt[sp] || 0;
    while (have < want && tries++ < 500) {
      const x = 0.5 + R() * (W - 1), y = 0.5 + R() * (H - 1);
      if (!okFor(sp, x, y) || Math.hypot(x - s.h.x, y - s.h.y) < (SP[sp].pred ? 13 : 10) || nearHof(x, y, 8)) continue;
      const [lo, hi] = SP[sp].herd, n = Math.min(lo + Math.floor(R() * (hi - lo + 1)), want - have), hid = s.nid++;
      s.herds[hid] = { x, y };
      for (let k = 0; k < n; k++) {
        let ax = x + R() - 0.5, ay = y + R() - 0.5;
        if (!okFor(sp, ax, ay)) { ax = x; ay = y; }
        s.an.push({
          id: s.nid++, sp, x: ax, y: ay, herd: hid, st: SP[sp].pred ? 'roam' : 'graze', tx: ax, ty: ay,
          wait: R() * 3, fx: R() < 0.5 ? 1 : -1, t: 0, dt: R() * 0.25,
          m: SP[sp].trophy && k === 0 ? 1 : 0, hp: SP[sp].hp || 1,
        });
      }
      have += n;
    }
  }
  const live = new Set(s.an.map(a => a.herd));
  for (const k in s.herds) if (!live.has(+k)) delete s.herds[k];
}

/** Bemerkt das Tier den Jäger? 'scent' = gewittert (Wind), 'see' = gesehen/gehört. */
export function detect(a: Animal): 'scent' | 'see' | null {
  const sp = SP[a.sp], h = G.s.h, dx = a.x - h.x, dy = a.y - h.y, d = Math.hypot(dx, dy);
  if (d < 1.3) return 'see';
  const stand = onStand() ? standKind() : null;
  const w = G.s.wind, wx = Math.cos(w.a), wy = Math.sin(w.a);
  const sc = sp.scent * (0.4 + 0.6 * w.s) * scentMul() * (stand === 'hochsitz' ? 0.6 : 1);
  if (d < sc && (dx * wx + dy * wy) / d > 0.55) return 'scent';
  const noise = h.moving && !G.s.pirsch ? TRANSPORT[transport()].laerm : 1;
  let si = sp.sight * (cover[ix(h.x | 0, h.y | 0)] ? 0.55 : 1) * (h.moving ? (G.s.pirsch ? 0.6 : 1) : 0.45) * noise;
  if (stand) si *= stand === 'hochsitz' ? 0.2 : 0.35;
  if (a.sp === 'hirsch' && season() === 2) si *= 0.7; // Brunft
  return d < si ? 'see' : null;
}

export function flee(b: Animal) {
  b.st = 'flee';
  const h = G.s.h, dx = b.x - h.x, dy = b.y - h.y, d = Math.hypot(dx, dy) || 1;
  b.vx = dx / d; b.vy = dy / d; b.t = 3.5 + R() * 2.5;
  if (SP[b.sp].bird) b.fly = 1;
}
export function alarm(a: Animal) {
  let n = 0;
  for (const b of G.s.an) if (b.herd === a.herd && b.st !== 'flee' && b.st !== 'bayed') { flee(b); n++; }
  if (n) sfx('alarm', { sp: a.sp, x: a.x, y: a.y });
}
export function packFlee(a: Animal) { for (const b of G.s.an) if (b.herd === a.herd) { flee(b); b.t = 6 + R() * 3; } }
export function removeAnimal(a: Animal) {
  const i = G.s.an.indexOf(a);
  if (i >= 0) G.s.an.splice(i, 1);
  if (G.s.h.hunt === a.id) G.s.h.hunt = 0;
}
function settle(a: Animal) {
  a.st = SP[a.sp].pred ? 'roam' : 'graze';
  G.s.herds[a.herd] = { x: a.x, y: a.y }; a.tx = a.x; a.ty = a.y; a.wait = 1;
}

/** Tier verendet/wird erlegt: wird zum Stück Beute auf der Karte (an Land). */
export function die(a: Animal, trail: boolean) {
  const s = G.s;
  removeAnimal(a);
  let x = a.x, y = a.y;
  if (!land(x, y)) {
    let best: [number, number] | null = null, bd = 9;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const nx = (x | 0) + dx, ny = (y | 0) + dy;
      if (land(nx, ny)) { const d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = [nx + 0.5, ny + 0.5]; } }
    }
    if (best) [x, y] = best;
  }
  s.carc.push({ id: s.nid++, sp: a.sp, x, y, age: 0, trail: trail ? 1 : 0, m: a.m, arrow: a.arrow ? 1 : 0 });
  const first = !s.killed[a.sp];
  s.killed[a.sp] = 1; s.today.k++; s.wi += first ? 4 : 1;
  if (s.ep === 1) {
    milestone('erste');
    if (a.sp === 'hirsch') milestone('hirsch');
    if ((['hirsch', 'schwein', 'biber', 'gans'] as SpeciesId[]).every(k => s.killed[k])) milestone('alle');
  } else {
    const ms: Partial<Record<SpeciesId, string>> = { reh: 'reh', wolf: 'wolf', baer: 'baer', dam: 'dam', fasan: 'fasan', mufflon: 'mufflon', waschbaer: 'waschbaer' };
    const id = ms[a.sp];
    if (id) milestone(id);
  }
  if (!trail && onStand()) milestone('ansitz');
  if (a.lured) milestone('locken');
  zaehleAbschuss(a.sp);
  if (s.ep === 5) {
    if (s.tm > sunset()) milestone('nacht');
    if (a.m && TROPHIES.includes(a.sp)) {
      s.trophies[a.sp] = 1;
    }
    pruefeMeister();
  }
}

/** Ein Schuss aus einer Feuerwaffe: Wild im Umkreis flieht (außer dem Ziel, das wird gesondert behandelt). */
export function scareAround(x: number, y: number, r: number, exceptId: number) {
  if (r <= 0) return;
  let n = 0;
  for (const b of G.s.an) {
    if (b.id === exceptId || b.st === 'bayed' || b.st === 'charge') continue;
    if (Math.hypot(b.x - x, b.y - y) < r) { if (b.st !== 'flee') n++; flee(b); b.lure = undefined; }
  }
  if (n >= 3) log(`Der Knall hat ${n} Tiere in der Umgebung aufgescheucht.`);
}

function moveGraze(a: Animal, dt: number) {
  const sp = SP[a.sp];
  a.wait -= dt;
  if (a.wait > 0) return;
  if (a.lure) {
    if (abs() > a.lure.until) a.lure = undefined;
    else {
      const ld = Math.hypot(a.lure.x - a.x, a.lure.y - a.y);
      if (ld < 2.5) { a.wait = 1; return; }
      const ang = Math.atan2(a.lure.y - a.y, a.lure.x - a.x);
      a.tx = a.x + Math.cos(ang) * Math.min(2, ld - 2); a.ty = a.y + Math.sin(ang) * Math.min(2, ld - 2);
    }
  }
  const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
  if (d < 0.1) {
    const hd = G.s.herds[a.herd] || (G.s.herds[a.herd] = { x: a.x, y: a.y });
    if (R() < 0.1) { hd.x = Math.max(1, Math.min(W - 1, hd.x + (R() - 0.5) * 6)); hd.y = Math.max(1, Math.min(H - 1, hd.y + (R() - 0.5) * 6)); }
    const rr = sp.pred ? 7 : 4;
    for (let k = 0; k < 12; k++) {
      const tx = hd.x + (R() - 0.5) * rr, ty = hd.y + (R() - 0.5) * rr;
      if (okFor(a.sp, tx, ty)) { a.tx = tx; a.ty = ty; break; }
    }
    a.wait = (sp.pred ? 0.5 : 1.5) + R() * (sp.pred ? 2 : 4);
    return;
  }
  const st = Math.min(d, sp.walk * (a.wound ? 0.6 : 1) * dt), nx = a.x + dx / d * st, ny = a.y + dy / d * st;
  if (passFor(a.sp, nx, ny)) { a.x = nx; a.y = ny; } else { a.tx = a.x; a.ty = a.y; }
  a.fx = dx - dy > 0 ? 1 : -1;
}
function moveFlee(a: Animal, dt: number) {
  const sp = SP[a.sp];
  a.t -= dt;
  const st = sp.flee * (a.wound ? 0.55 : 1) * dt, nx = a.x + (a.vx || 0) * st, ny = a.y + (a.vy || 0) * st;
  if (a.fly) {
    a.x = nx; a.y = ny;
    if (a.x < -2 || a.y < -2 || a.x > W + 2 || a.y > H + 2) { removeAnimal(a); return; }
    if (a.t <= 0) { if (okFor(a.sp, a.x, a.y)) { a.fly = 0; settle(a); } else a.t = 0.6; }
  } else {
    if (!passFor(a.sp, nx, ny)) {
      const ang = Math.atan2(a.vy || 0, a.vx || 0) + (R() < 0.5 ? 1 : -1) * (0.8 + R());
      a.vx = Math.cos(ang); a.vy = Math.sin(ang);
    } else { a.x = nx; a.y = ny; }
    if (a.t <= 0) settle(a);
  }
  a.fx = (a.vx || 0) - (a.vy || 0) > 0 ? 1 : -1;
}
function moveTo(a: Animal, tx: number, ty: number, v: number, dt: number) {
  const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
  if (d < 0.05) return;
  const st = Math.min(d, v * dt);
  let nx = a.x + dx / d * st, ny = a.y + dy / d * st;
  if (!passFor(a.sp, nx, ny)) {
    const ang = Math.atan2(dy, dx) + (a.id % 2 ? 1 : -1) * 1.1;
    nx = a.x + Math.cos(ang) * st; ny = a.y + Math.sin(ang) * st;
    if (!passFor(a.sp, nx, ny)) return;
  }
  a.x = nx; a.y = ny; a.fx = dx - dy > 0 ? 1 : -1;
}

export function updateAnimal(a: Animal, dt: number) {
  const s = G.s, sp = SP[a.sp];
  if (a.wound && abs() >= (a.dieAt || 0)) { die(a, true); return; }
  if (sp.pred) { updatePredator(a, dt); return; }
  if (a.st === 'bayed') {
    const dg = s.dog;
    if (!dg || dg.st !== 'search' || dg.tid !== a.id || dg.hurt) flee(a);
    else { a.fx = (dg.x - a.x) - (dg.y - a.y) > 0 ? 1 : -1; return; }
  }
  if (a.st !== 'flee') {
    a.dt -= dt;
    if (a.dt <= 0) {
      a.dt = 0.25;
      const r = detect(a);
      if (r === 'scent') {
        alarm(a);
        if (s.warn < 2) { s.warn++; log(sp.n + ' hat dich gewittert – achte auf den Wind!', 'w'); }
      } else if (r === 'see') {
        if (a.st === 'graze') { a.st = 'alert'; a.t = 2.5; }
        else if ((s.h.moving && !s.pirsch) || a.t <= 0) alarm(a);
      } else if (a.st === 'alert' && a.t <= 0) a.st = 'graze';
    }
  }
  if (a.st === 'alert') { a.t -= dt; a.fx = (s.h.x - a.x) - (s.h.y - a.y) > 0 ? 1 : -1; return; }
  const mx0 = a.x, my0 = a.y;
  if (a.st === 'flee') moveFlee(a, dt); else moveGraze(a, dt);
  if (!s.an.includes(a)) return;
  if (a.wound) {
    a.bd = (a.bd || 0) + Math.hypot(a.x - mx0, a.y - my0);
    if (a.bd > 0.45) { a.bd = 0; if (!a.fly) s.blood.push({ x: a.x + (R() - 0.5) * 0.2, y: a.y + (R() - 0.5) * 0.2, age: 0 }); }
  }
  if (!a.fly) for (const t of s.traps) {
    if (!t.c && !isProtected(a.sp) && Math.abs(t.x - a.x) < 0.45 && Math.abs(t.y - a.y) < 0.45 &&
      ((sp.small && (!sp.box || has('kastenfalle'))) || (a.sp === 'schwein' && R() < 0.005))) {
      t.c = { sp: a.sp, age: 0, m: a.m }; removeAnimal(a); sfx('snap', { x: t.x, y: t.y });
      log(sp.n + ' hat sich in einer ' + E().trapN + ' gefangen.', 'g');
      return;
    }
  }
}

/** Wölfe werden am späten Nachmittag und im Winter mutig; in der Steinzeit („winter“) nur an Winterabenden.
 *  Während des geführten ersten Tags greifen sie nie an. */
export function wolvesBold() {
  const b = E().wolvesBold, abend = G.s.tm > sunset() - 240;
  if (!b || G.s.tut >= 0) return false;
  return b === 'winter' ? season() === 3 && abend : season() === 3 || abend;
}

function updatePredator(a: Animal, dt: number) {
  const s = G.s, sp = SP[a.sp], h = s.h, d = dist(a, h), safe = nearHof(h.x, h.y, 4);
  if (a.st === 'flee') { moveFlee(a, dt); return; }
  if (a.st === 'charge') {
    if (d > 12 || safe) { settle(a); return; }
    moveTo(a, h.x, h.y, sp.flee, dt);
    if (d < 0.75) attack(a);
    return;
  }
  if (a.st === 'threat') {
    a.t -= dt; a.fx = (h.x - a.x) - (h.y - a.y) > 0 ? 1 : -1;
    if (a.t <= 0) {
      if (d < 3.3) { a.st = 'charge'; log('Der Bär greift an!', 'w'); }
      else { settle(a); log('Der Bär lässt von dir ab.'); }
    }
    return;
  }
  if (a.st === 'stalk') {
    a.t -= dt;
    if (safe) { settle(a); return; }
    if (d > 3) moveTo(a, h.x, h.y, sp.walk * 2.2, dt); else a.fx = (h.x - a.x) - (h.y - a.y) > 0 ? 1 : -1;
    if (a.t <= 0) {
      if (s.dog && !s.dog.hurt && R() < 0.6) { packFlee(a); log('Dein Hund verbellt die Wölfe – sie ziehen ab.', 'g'); }
      else for (const b of s.an) if (b.herd === a.herd && b.st === 'stalk') b.st = 'charge';
    }
    return;
  }
  a.dt -= dt;
  if (a.dt <= 0) {
    a.dt = 0.3;
    if (a.sp === 'baer') {
      if (d < 3.2 && !safe) { a.st = 'threat'; a.t = 2.2; sfx('growl', { x: a.x, y: a.y }); log('Ein Bär richtet sich auf – weich zurück!', 'w'); return; }
      if (detect(a) && d > 5 && !a.wound && R() < 0.5) flee(a);
    } else {
      if (detect(a)) {
        if (wolvesBold() && !safe) {
          for (const b of s.an) if (b.herd === a.herd && b.st === 'roam') { b.st = 'stalk'; b.t = 6 + R() * 6; }
          if (!s.warnW) { s.warnW = 1; sfx('howl', { x: a.x, y: a.y }); log('Wölfe schleichen heran – zurück zum Hof oder wehr dich!', 'w'); }
          return;
        }
        alarm(a);
      }
      if (!a.food) { const c = s.carc.find(o => dist(o, a) < 7 && dist(o, h) > 5); if (c) a.food = c.id; }
    }
  }
  if (a.food) {
    const c = s.carc.find(o => o.id === a.food);
    if (!c || dist(c, h) < 4) { a.food = 0; a.eat = 0; }
    else if (dist(a, c) > 0.5) moveTo(a, c.x, c.y, sp.walk * 2, dt);
    else {
      a.eat = (a.eat || 0) + dt;
      if (a.eat > 12) { s.carc.splice(s.carc.indexOf(c), 1); a.food = 0; a.eat = 0; log('Wölfe haben eine liegengelassene Beute gefressen.', 'w'); }
    }
    return;
  }
  moveGraze(a, dt);
}

function attack(a: Animal) {
  const s = G.s, dg = s.dog;
  if (dg && !dg.hurt) {
    dg.hurt = 1; dg.st = 'follow'; packFlee(a);
    log('Dein Hund wirft sich dazwischen! Er ist verletzt und humpelt heim – du bist in Sicherheit.', 'w');
    return;
  }
  sfx('growl', { x: a.x, y: a.y });
  const pen = a.sp === 'baer' ? 12 : 6;
  s.mu = Math.max(0, s.mu - pen);
  const lost = s.carry.length;
  s.carry = []; packFlee(a);
  s.injury = `${a.sp === 'baer' ? 'Ein Bär hat' : 'Die Wölfe haben'} dich verletzt.${lost ? ' Deine Last ist verloren.' : ''} Der ${E().heiler} kostete ${pen} ${curN()}. Der Tag ist für dich vorbei.`;
  endDay();
}

/** Für die Darstellung: steht ein Tier im Wasser? */
export const inWater = (a: Animal) => tile(a.x, a.y) === WASSER && !a.fly;
export { CAMP };
