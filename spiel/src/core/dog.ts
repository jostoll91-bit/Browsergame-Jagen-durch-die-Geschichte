// Jagdhund: folgt dem Jäger, sucht verletztes Wild, stellt es (Schweißhund), warnt vor Raubtieren.
import { SP } from './data';
import { G, dist, has, log, sfx } from './game';
import { CAMP } from './map';
import { alarm } from './animals';

export function dogCommand() {
  const s = G.s, dg = s.dog;
  if (!dg) return;
  if (dg.hurt) { log('Dein Hund ist verletzt und ruht sich heute am Hof aus.'); return; }
  if (dg.st === 'search') { dg.st = 'follow'; log('Du rufst den Hund zurück.'); return; }
  const byDist = <T extends { x: number; y: number }>(arr: T[]) => arr.filter(o => dist(o, s.h) < 30).sort((p, q) => dist(p, s.h) - dist(q, s.h))[0];
  const w = byDist(s.an.filter(a => a.wound));
  const c = w ? undefined : byDist(s.carc.filter(o => o.trail));
  if (w) { dg.st = 'search'; dg.tid = w.id; dg.cid = 0; log('Der Hund nimmt die Wundfährte auf!'); }
  else if (c) { dg.st = 'search'; dg.tid = 0; dg.cid = c.id; log('Der Hund nimmt die Fährte auf!'); }
  else log('Der Hund findet keine frische Wundfährte.');
}

export function updateDog(dt: number) {
  const s = G.s, dg = s.dog, h = s.h;
  if (!dg) return;
  if (dg.hurt) { dg.x = CAMP.x - 1.6; dg.y = CAMP.y + 1.4; dg.moving = 0; return; }
  let tx = h.x - h.fx * 0.7, ty = h.y + 0.7, v = Math.max(3, dist(dg, h) * 1.6);
  dg.bark = 0;
  if (dg.st === 'search') {
    const a = dg.tid ? s.an.find(b => b.id === dg.tid) : undefined;
    const c = !a && dg.cid ? s.carc.find(o => o.id === dg.cid) : undefined;
    const tg = a || c;
    if (!tg) dg.st = 'follow';
    else {
      tx = tg.x; ty = tg.y; v = 5;
      if (dist(dg, tg) < 0.9) {
        dg.bark = 1; v = a ? SP[a.sp].flee * 0.6 : 0;
        if (a && has('schweisshund') && a.st !== 'bayed') { a.st = 'bayed'; sfx('bark', { x: dg.x, y: dg.y }); log('Der Hund hat das kranke Stück gestellt – schnell hin!', 'g'); }
      }
      // Im Suchmodus scheucht der Hund anderes Wild auf
      for (const b of s.an) if (!SP[b.sp].pred && b !== a && b.st !== 'flee' && !b.wound && dist(b, dg) < 2.5) alarm(b);
    }
  }
  const dx = tx - dg.x, dy = ty - dg.y, d = Math.hypot(dx, dy);
  dg.moving = 0;
  if (d > 0.25 && v > 0) { const st = Math.min(d, v * dt); dg.x += dx / d * st; dg.y += dy / d * st; dg.fx = dx - dy > 0 ? 1 : -1; dg.moving = 1; }
  dg.wt = (dg.wt || 0) - dt;
  if (dg.wt <= 0) {
    dg.wt = 0.5;
    for (const a of s.an) if (SP[a.sp].pred && dist(a, h) < 10 && !a.warned) {
      a.warned = 1; dg.bark = 1; sfx('bark', { x: dg.x, y: dg.y });
      log(`Dein Hund knurrt – ${a.sp === 'wolf' ? 'Wölfe' : 'ein Bär'} in der Nähe!`, 'w');
    }
  }
}
