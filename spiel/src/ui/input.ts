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
import { closeOverlay, overlayOpen, showConfirm, showHelp, showOverlay, showWelcome, ui } from './overlay';
import { tutorialAction } from './tutorial';
import { EP } from '../core/data';
import { buildMap } from '../core/map';
import { SLOTS, activeSlot, deleteSlot, exportData, importData, loadSlot, saveState, setActiveSlot } from '../core/state';
import { log } from '../core/game';
import { minimapToCam } from '../render/minimap';
import { cleanName, recordRun } from '../core/runs';
import { pachten } from '../core/meister';
import { playSfx, setSound, setWind, sound, unlockAudio } from './sound';
import { openPanel, panelMobil, panelState, renderPanel, updateHud, type Tab } from './panel';
import { ratWeglegen, zielWeglegen } from '../core/rat';
import { ratAufklappen, zeigeRat } from './ratkarte';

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
      : sp.pred ? (a.sp === 'baer' ? ' – gefährlich, Abstand halten!' : E().wolvesBold === 'winter' ? ' – an Winterabenden gefährlich' : E().wolvesBold ? ' – abends und im Winter gefährlich' : '') : '';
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
export function action(k: string, v?: string, w?: string) {
  const s = G.s;
  switch (k) {
    case 'tab': panelState.tab = v as Tab; $('pbody').scrollTop = 0; break;
    case 'sub': panelState.sub = v as typeof panelState.sub; break;
    case 'ratweg': ratWeglegen(v!); break;
    case 'ratauf': ratAufklappen(); break;
    case 'zielweg': zielWeglegen(); break;
    case 'zielklick': if (panelMobil() && !document.getElementById('rat')!.classList.contains('auf')) ratAufklappen(); else zielWeglegen(); break;
    case 'zielgo': zielWeglegen(); panelState.tab = 'forschung'; openPanel(true); break;
    case 'showstand': { const p = s.stands[+v!]; if (p) { centerOn(p.x, p.y); camState.lastPan = performance.now(); } break; }
    case 'tr': s.tr = v as TransportId; break;
    case 'deliver': deliver(+v!); break;
    case 'pacht': pachten(); break;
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
    case 'new': showWelcome(true); break;
    case 'newgo': {
      const n = cleanName((document.getElementById('nameInput') as HTMLInputElement | null)?.value || '');
      const m = (document.querySelector('input[name="modus"]:checked') as HTMLInputElement | null)?.value === 'lang' ? 'lang' : 'kurz';
      closeOverlay(); newGame(0, v === '1', n, m); recordRun(); afterLoad(); break;
    }
    case 'sound': setSound(!sound.on); unlockAudio(); log(sound.on ? 'Ton an.' : 'Ton aus.'); break;
    case 'windton': setWind(!sound.wind); log(sound.wind ? 'Windgeräusch an.' : 'Windgeräusch aus.'); break;
    case 'rename': { s.name = cleanName((document.getElementById('nameEdit') as HTMLInputElement | null)?.value || ''); recordRun(); log(`Name geändert: ${s.name}.`); break; }
    case 'test': closeOverlay(); newGame(+v!); afterLoad(); break;
    case 'tut': tutorialAction(v!); break;
    case 'menu': openPanel(); break;
    case 'menuclose': openPanel(false); break;
    case 'mini': document.getElementById('miniwrap')!.classList.toggle('off'); break;
    case 'slot': slotAction(v!, +w!); break;
    case 'slotgo': slotAction(v!, +w!, true); break;
    case 'export': exportFile(); break;
    case 'import': (document.getElementById('importFile') as HTMLInputElement).click(); break;
  }
  updateHud(); renderPanel();
}

/** Nach dem Laden oder Starten: Karte zur Epoche bauen, Kamera auf den Jäger. */
function afterLoad() { buildMap(G.s.ep); centerOn(G.s.h.x, G.s.h.y); hover.animal = null; }

function slotAction(kind: string, n: number, confirmed = false) {
  const store = G.store;
  if (!store || n < 1 || n > SLOTS) return;
  if (kind === 'save') { saveState(store, G.s, n); setActiveSlot(store, n); log(`Spiel in Platz ${n} gesichert – dort wird jetzt weitergespeichert.`, 'g'); return; }
  if (kind === 'load') {
    if (!confirmed) { showConfirm(`Platz ${n} laden?`, 'Fortschritt seit Beginn des heutigen Spieltags geht verloren, wenn du ihn nicht vorher sicherst.', `slotgo:load:${n}`, 'Laden'); return; }
    const st = loadSlot(store, n);
    closeOverlay();
    if (!st) { log('Dieser Platz ist leer oder beschädigt.', 'w'); return; }
    G.s = st; setActiveSlot(store, n); afterLoad(); log(`Platz ${n} geladen: ${EP[st.ep].n}, Tag ${st.day}.`, 'g');
    return;
  }
  if (kind === 'del') {
    if (!confirmed) { showConfirm(`Platz ${n} löschen?`, 'Das lässt sich nicht rückgängig machen.', `slotgo:del:${n}`, 'Löschen'); return; }
    closeOverlay(); deleteSlot(store, n); log(`Platz ${n} gelöscht.`);
  }
}

function exportFile() {
  if (!G.store) return;
  const blob = new Blob([exportData(G.store, G.s)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `jagen-spielstand-${EP[G.s.ep].n.replace(/[^A-Za-zÄÖÜäöüß0-9]+/g, '-')}-tag-${G.s.day}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  log('Sicherungsdatei erstellt.', 'g');
}

async function importFile(file: File) {
  if (!G.store) return;
  const r = importData(G.store, await file.text());
  if ('error' in r) { showOverlay(`<h2>Laden nicht möglich</h2><p>${r.error}</p><button class="btn" data-a="close">OK</button>`); return; }
  G.s = r.state; saveState(G.store, G.s, activeSlot(G.store)); afterLoad();
  log(`Sicherung geladen: ${EP[G.s.ep].n}, Tag ${G.s.day} (in Platz ${activeSlot(G.store)}).`, 'g');
  updateHud(); renderPanel();
}

export function bindInput(cv: HTMLCanvasElement) {
  let down: { x: number; y: number; cx: number; cy: number; drag: boolean } | null = null;
  document.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null;
    if (!b) return;
    const [k, v, w] = (b.dataset.a || '').split(':');
    action(k, v, w);
    // Knöpfe, deren Wirkung auf der Karte weitergeht, schließen auf dem Handy das Menü
    if (b.classList.contains('karte') && panelMobil()) openPanel(false);
    if (b.classList.contains('oeffnet') && panelMobil()) openPanel(true);
    if (b.closest('#rat')) zeigeRat();
  });
  // Mehrere Finger: zwei Finger = Zoomen und Verschieben, ein Finger/Maus = Ziehen oder Tippen
  const pts = new Map<number, { x: number; y: number }>();
  let pinch: { d: number; mx: number; my: number } | null = null;
  let tipTimer = 0;
  const local = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
  const showTip = (p: Pick, px: number, py: number) => {
    const tip = $('tip'), text = tooltip(p);
    if (!text) { tip.style.display = 'none'; return; }
    tip.textContent = text; tip.style.display = 'block';
    tip.style.left = Math.max(6, Math.min(px + 14, view.w - tip.offsetWidth - 6)) + 'px'; tip.style.top = Math.min(py + 16, view.h - 40) + 'px';
  };
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [p1, p2] = [...pts.values()];
      pinch = { d: Math.hypot(p1.x - p2.x, p1.y - p2.y), mx: (p1.x + p2.x) / 2, my: (p1.y + p2.y) / 2 };
      down = null;
    } else if (pts.size === 1) down = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, drag: false };
  });
  cv.addEventListener('pointermove', e => {
    const [px, py] = local(e);
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) {
      const [p1, p2] = [...pts.values()], d = Math.hypot(p1.x - p2.x, p1.y - p2.y), mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      const r = cv.getBoundingClientRect();
      cam.x -= (mx - pinch.mx) / view.zoom; cam.y -= (my - pinch.my) / view.zoom; clampCam();
      if (pinch.d > 10) zoomAt(mx - r.left, my - r.top, d / pinch.d);
      pinch = { d, mx, my }; camState.lastPan = performance.now();
      return;
    }
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.hypot(dx, dy) > (e.pointerType === 'touch' ? 12 : 7)) down.drag = true;
      if (down.drag) { cam.x = down.cx - dx / view.zoom; cam.y = down.cy - dy / view.zoom; clampCam(); camState.lastPan = performance.now(); }
    }
    if (e.pointerType === 'touch') return; // auf dem Handy gibt es kein Darüberfahren
    const p = pick(px, py);
    hover.animal = p?.k === 'an' ? p.o : null;
    if (down?.drag) $('tip').style.display = 'none'; else showTip(p, px, py);
  });
  const end = (e: PointerEvent) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (down && !down.drag && e.type === 'pointerup') {
      const [px, py] = local(e);
      if (e.pointerType === 'touch') { // beim Tippen kurz zeigen, was man getroffen hat
        const p = pick(px, py);
        hover.animal = p?.k === 'an' ? p.o : null;
        showTip(p, px, py);
        clearTimeout(tipTimer); tipTimer = window.setTimeout(() => { $('tip').style.display = 'none'; hover.animal = null; }, 1800);
      }
      // Mittlere Breiten: Karte und Menü sind beide sichtbar – ein Tipp auf die Karte schließt nur das Menü
      if ($('panel').classList.contains('open') && panelMobil()) openPanel(false);
      else click(px, py);
    }
    if (!pts.size) down = null;
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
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
    // Aktionen liegen um WASD herum (WASD selbst verschiebt die Kamera); kein Y/Z wegen QWERTZ/QWERTY.
    const map: Record<string, string> = { ' ': 'center', q: 'pirsch', e: 'dog', r: 'lure', f: 'trap', g: 'stand', c: 'mini', v: 'speed', n: 'end', o: 'sound' };
    if (map[k]) { if (k === ' ') e.preventDefault(); action(map[k]); }
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  $('ov').addEventListener('click', e => { if (e.target === $('ov')) closeOverlay(); });
  const mini = $('mini') as HTMLCanvasElement;
  mini.addEventListener('pointerdown', e => {
    const r = mini.getBoundingClientRect();
    [cam.x, cam.y] = minimapToCam(e.clientX - r.left, e.clientY - r.top, r.width); clampCam(); camState.lastPan = performance.now();
    e.stopPropagation();
  });
  $('pbody').addEventListener('input', e => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'volume') { setSound(true, +el.value / 100); unlockAudio(); }
  });
  // Auf- und zugeklappte Abschnitte merken (die Seitenleiste wird jede Sekunde neu gezeichnet)
  $('pbody').addEventListener('toggle', e => {
    const d = e.target as HTMLDetailsElement, k = d.dataset?.k;
    if (k) { if (d.open) panelState.open.add(k); else panelState.open.delete(k); }
  }, true);
  $('pbody').addEventListener('change', e => { if ((e.target as HTMLElement).id === 'volume') playSfx('coin'); });
  ($('importFile') as HTMLInputElement).addEventListener('change', e => {
    const inp = e.target as HTMLInputElement, f = inp.files?.[0];
    if (f) importFile(f);
    inp.value = '';
  });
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
