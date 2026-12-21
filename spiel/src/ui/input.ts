// Maus, Touch und Tastatur → Spielaktionen.
import { SP } from '../core/data';
import { E, G, dist, has, isProtected, range, scentMul, standKind } from '../core/game';
import { findPath, H, W } from '../core/map';
import { goTo, hitChance, placeTrap, shoot } from '../core/hunter';
import { dogCommand } from '../core/dog';
import { buyAmmo, craftArrows, research, sell, startSmoking, startTanning } from '../core/progress';
import { bestCall, buildKirrung, buildStand, call, deliver, removeStand } from '../core/revier';
import { endDay, epochJump, newGame } from '../core/day';
import type { Animal, Carcass, GoodId, Spot, Trap, TransportId } from '../core/types';
import { cam, centerOn, clampCam, toScreen, toTile, view, zoomAt } from '../render/camera';
import { hover } from '../render/renderer';
import { closeOverlay, overlayOpen, showHelp, ui } from './overlay';
import { panelState, renderPanel, updateHud, type Tab } from './panel';

const $ = (id: string) => document.getElementById(id)!;
export const keys: Record<string, boolean> = {};
export const camState = { lastPan: 0 };

type Pick = { k: 'an'; o: Animal } | { k: 'carc'; o: Carcass } | { k: 'trap'; o: Trap; i: number } | { k: 'stand'; o: Spot; i: number } | null;

function pick(px: number, py: number): Pick {
  const s = G.s, z = view.zoom;
  let best: Pick = null, bd = 1e9;
  for (const a of s.an) {
    const [sx, sy] = toScreen(a.x, a.y), d = Math.hypot(px - sx, py - (sy - (10 + (a.fly ? 20 : 0)) * z));
    if (d < Math.max(20, 22 * z) && d < bd) { bd = d; best = { k: 'an', o: a }; }
  }
  if (best) return best;
  for (const o of s.carc) {
    const [sx, sy] = toScreen(o.x, o.y), d = Math.hypot(px - sx, py - (sy - 6 * z));
    if (d < Math.max(18, 18 * z) && d < bd) { bd = d; best = { k: 'carc', o }; }
  }
  s.traps.forEach((t, i) => {
    const [sx, sy] = toScreen(t.x, t.y), d = Math.hypot(px - sx, py - (sy - 6 * z));
    if (d < Math.max(16, 14 * z) && d < bd) { bd = d; best = { k: 'trap', o: t, i }; }
  });
  if (best) return best;
  s.stands.forEach((p, i) => {
    const [sx, sy] = toScreen(p.x, p.y), d = Math.hypot(px - sx, py - (sy - 24 * z));
    if (d < Math.max(22, 22 * z) && d < bd) { bd = d; best = { k: 'stand', o: p, i }; }
  });
  return best;
}

function click(px: number, py: number) {
  if (ui.paused) return;
  const s = G.s, h = s.h, p = pick(px, py);
  if (p?.k === 'an') {
    const a = p.o;
    h.goal = null;
    if (dist(a, h) <= range()) { h.path = []; if (h.cd <= 0 && !G.shot) shoot(a); }
    else { h.hunt = a.id; h.path = findPath(h.x, h.y, a.x, a.y) || []; h.rep = 0.7; }
    return;
  }
  if (p?.k === 'carc') { goTo(p.o.x, p.o.y, { t: 'carc', id: p.o.id }); return; }
  if (p?.k === 'trap') { goTo(p.o.x, p.o.y, { t: 'trap', i: p.i }); return; }
  if (p?.k === 'stand') { goTo(p.o.x, p.o.y, { t: 'stand', i: p.i }); return; }
  const [x, y] = toTile(px, py);
  if (x >= 0 && y >= 0 && x < W && y < H) goTo(x, y);
}

function tooltip(p: Pick): string {
  if (!p) return '';
  if (p.k === 'an') {
    const a = p.o, sp = SP[a.sp], d = dist(a, G.s.h);
    const tag = isProtected(a.sp) ? ' – streng geschützt, nicht schießen!'
      : sp.pred ? (a.sp === 'baer' ? ' – gefährlich, Abstand halten!' : E().wolvesBold ? ' – abends und im Winter gefährlich' : '') : '';
    const male = a.m ? ` (${sp.trophy})` : '';
    let wind = '';
    if (has('fernglas')) {
      const h = G.s.h, w = G.s.wind, dx = a.x - h.x, dy = a.y - h.y, dd = Math.hypot(dx, dy) || 1;
      const downwind = (dx * Math.cos(w.a) + dy * Math.sin(w.a)) / dd > 0.55, sc = sp.scent * (0.4 + 0.6 * w.s) * scentMul();
      wind = downwind ? (dd < sc ? ' · wittert dich!' : ' · unter Wind – nicht näher') : ' · Wind gut';
    }
    return `${sp.n}${male}${a.wound ? ' – verletzt' : ''}${a.lure ? ' – angelockt' : ''}${tag} · ${d <= range() ? 'Treffer ca. ' + Math.round(hitChance(a) * 100) + ' %' : 'außer Reichweite – Klick zum Anschleichen'}${wind}`;
  }
  if (p.k === 'carc') return `${SP[p.o.sp].n} aufnehmen (Last ${SP[p.o.sp].w})`;
  if (p.k === 'stand') return `${standKind() === 'hochsitz' ? 'Hochsitz' : 'Ansitzleiter'} – Klick zum Hinaufsteigen`;
  return p.o.c ? `${E().trapN}: ${SP[p.o.c.sp].n} gefangen` : `Leere ${E().trapN} – Klick baut sie ab`;
}

/** Knöpfe und Tasten. Gibt true zurück, wenn sich etwas geändert hat. */
export function action(k: string, v?: string) {
  const s = G.s;
  switch (k) {
    case 'tab': panelState.tab = v as Tab; break;
    case 'tr': s.tr = v as TransportId; break;
    case 'deliver': deliver(+v!); break;
    case 'call': if (!ui.paused) call(v!); break;
    case 'lure': { const c = bestCall(); if (c && !ui.paused) call(c); break; }
    case 'stand': if (!ui.paused) buildStand(); break;
    case 'gostand': { const p = s.stands[+v!]; if (p) goTo(p.x, p.y, { t: 'stand', i: +v! }); break; }
    case 'rmstand': removeStand(+v!); break;
    case 'kirrung': buildKirrung(); break;
    case 'close': closeOverlay(); break;
    case 'pirsch': s.pirsch = s.pirsch ? 0 : 1; break;
    case 'trap': if (!ui.paused) placeTrap(); break;
    case 'dog': if (!ui.paused) dogCommand(); break;
    case 'speed': s.speed = s.speed === 1 ? 3 : 1; break;
    case 'center': centerOn(s.h.x, s.h.y); break;
    case 'end': if (!ui.paused) endDay(); break;
    case 'help': showHelp(); break;
    case 'sell1': sell(v as GoodId, false); break;
    case 'sellall': sell(v as GoodId, true); break;
    case 'smoke': startSmoking(); break;
    case 'tan': startTanning(); break;
    case 'craft': craftArrows(); break;
    case 'buy': buyAmmo(); break;
    case 'tech': research(v!); break;
    case 'epoch': epochJump(); break;
    case 'new': closeOverlay(); newGame(0); break;
    case 'test': closeOverlay(); newGame(+v!); break;
  }
  updateHud(); renderPanel();
}

export function bindInput(cv: HTMLCanvasElement) {
  let down: { x: number; y: number; cx: number; cy: number; drag: boolean } | null = null;
  document.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null;
    if (!b) return;
    const [k, v] = (b.dataset.a || '').split(':');
    action(k, v);
  });
  cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, drag: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.hypot(dx, dy) > 7) down.drag = true;
      if (down.drag) { cam.x = down.cx - dx / view.zoom; cam.y = down.cy - dy / view.zoom; clampCam(); camState.lastPan = performance.now(); }
    }
    const p = pick(px, py), tip = $('tip');
    hover.animal = p?.k === 'an' ? p.o : null;
    const text = down?.drag ? '' : tooltip(p);
    if (text) {
      tip.textContent = text; tip.style.display = 'block';
      tip.style.left = Math.min(px + 14, view.w - tip.offsetWidth - 6) + 'px'; tip.style.top = (py + 16) + 'px';
    } else tip.style.display = 'none';
  });
  cv.addEventListener('pointerup', e => {
    if (down && !down.drag) { const r = cv.getBoundingClientRect(); click(e.clientX - r.left, e.clientY - r.top); }
    down = null;
  });
  cv.addEventListener('pointerleave', () => { hover.animal = null; $('tip').style.display = 'none'; });
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const r = cv.getBoundingClientRect();
    zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0012));
  }, { passive: false });
  addEventListener('keydown', e => {
    if ((e.target as HTMLElement).closest('input,textarea')) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { keys[k] = true; e.preventDefault(); return; }
    if (k === 'escape' && overlayOpen()) { closeOverlay(); return; }
    const map: Record<string, string> = { ' ': 'center', p: 'pirsch', t: 'trap', h: 'dog', f: 'speed', n: 'end', b: 'stand', l: 'lure' };
    if (map[k]) { if (k === ' ') e.preventDefault(); action(map[k]); }
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  $('ov').addEventListener('click', e => { if (e.target === $('ov')) closeOverlay(); });
  $('panel').addEventListener('pointerdown', () => { panelState.hold = true; });
  addEventListener('pointerup', () => setTimeout(() => { panelState.hold = false; }, 50));
}

/** Kamera per Tastatur bewegen und dem Jäger folgen, wenn er den Rand erreicht. */
export function updateCamera(rdt: number, now: number) {
  const ps = 600 * rdt / view.zoom;
  const l = keys.arrowleft || keys.a, r = keys.arrowright || keys.d, u = keys.arrowup || keys.w, d = keys.arrowdown || keys.s;
  if (l) cam.x -= ps; if (r) cam.x += ps; if (u) cam.y -= ps; if (d) cam.y += ps;
  if (l || r || u || d) { clampCam(); camState.lastPan = now; }
  const h = G.s.h;
  if (h.moving && now - camState.lastPan > 2500) {
    const [sx, sy] = toScreen(h.x, h.y);
    if (sx < view.w * 0.25 || sx > view.w * 0.75 || sy < view.h * 0.25 || sy > view.h * 0.75) {
      const tx = (h.x - h.y) * 32, ty = (h.x + h.y) * 16;
      cam.x += (tx - cam.x) * 0.04; cam.y += (ty - cam.y) * 0.04;
    }
  }
}
