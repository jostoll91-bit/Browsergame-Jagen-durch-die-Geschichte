// Stil-Musterseite: zeigt alle Figuren, Tiere, Fahrzeuge, Gebäude, Bäume und Bodenarten nebeneinander.
// Nur zum Begutachten des Grafikstils (docs/stil.md) – kein Spiel, kein Speichern.
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sc/latin-700.css';
import { EP, SEASON_LEN, SP, TECH, TRANSPORT } from './core/data';
import { G, transports } from './core/game';
import { CAMP, buildMap, type House, type Tree } from './core/map';
import { newState } from './core/state';
import type { Animal, Carcass, SpeciesId, TransportId } from './core/types';
import { iso, view } from './render/camera';
import { PAL } from './render/stil';
import { initRenderer, light, tileSample } from './render/renderer';
import {
  drawAnimal, drawCamp, drawCarcass, drawDog, drawGarden, drawHofHouses, drawHunter, drawKirrung, drawStand, drawTrap, drawTree,
  drawVillageHouse, drawYard, updateSun,
} from './render/sprites';

const $ = (id: string) => document.getElementById(id) as HTMLInputElement;
const cv = document.getElementById('cv') as HTMLCanvasElement, c = cv.getContext('2d')!, sp = document.getElementById('sp')!;
initRenderer(c);
G.s = newState(); G.store = null;
for (const list of Object.values(TECH)) for (const t of list) G.s.tech[t.id] = 1; // alles erforscht: alle Fahrzeuge, Fallen, Ansitze sichtbar
buildMap(1);

const CELL = 130;
/** Bildschirmpunkt (Weltpixel) → Kachelkoordinaten, damit iso(x, y) genau dort landet. */
const at = (px: number, py: number): [number, number] => { const u = px / 32, v = py / 16; return [(u + v) / 2, (v - u) / 2]; };
// Auf der Musterseite ist alles erforscht – für die Schlinge die Kastenfallen kurz „vergessen“ (Steinzeit, ohne Grundausstattung)
const ohneKasten = (f: () => void) => withEp(1, () => { const o = G.s.tech.kastenfalle; delete G.s.tech.kastenfalle; try { f(); } finally { G.s.tech.kastenfalle = o; } });
const withEp = (e: number, f: () => void) => { const o = G.s.ep; G.s.ep = e; try { f(); } finally { G.s.ep = o; } };

interface Item { label: string; span?: number; rows?: number; ground?: boolean; draw: (x: number, y: number, now: number, ep: number) => void }
interface Section { title: string; items: Item[] }

const SPECIES = Object.keys(SP) as SpeciesId[];
function animal(sp: SpeciesId, x: number, y: number, m: number, anim: boolean, st?: Animal['st']): Animal {
  const [tx, ty] = at(x, y);
  return { id: SPECIES.indexOf(sp) * 3 + m, sp, x: tx, y: ty, herd: 0, st: st || (anim ? 'roam' : 'graze'), tx, ty, wait: anim ? 0 : 5, fx: 1, t: 0, dt: 0, m, hp: 1 };
}
const firstEp = (tr: TransportId) => [1, 2, 3, 4, 5].find(e => { let ok = false; withEp(e, () => { ok = transports().includes(tr); }); return ok; }) || 1;

function sections(anim: boolean, ep: number): Section[] {
  const tiere: Item[] = [];
  for (const sp of SPECIES) {
    const horned = sp === 'hirsch' || sp === 'reh' || sp === 'dam' || sp === 'mufflon';
    tiere.push({ label: SP[sp].n + (horned ? ' ♂' : ''), draw: (x, y, now) => drawAnimal(animal(sp, x, y, horned ? 1 : 0, anim), now, false) });
    if (horned) tiere.push({ label: SP[sp].n + ' ♀', draw: (x, y, now) => drawAnimal(animal(sp, x, y, 0, anim), now, false) });
  }
  tiere.push({ label: 'Bär, aufgerichtet', draw: (x, y, now) => drawAnimal(animal('baer', x, y, 0, anim, 'threat'), now, false) });
  tiere.push({ label: 'Reh, alarmiert', draw: (x, y, now) => drawAnimal(animal('reh', x, y, 0, anim, 'alert'), now, true) });
  tiere.push({ label: 'Gans, fliegend', draw: (x, y, now) => { const a = animal('gans', x, y, 0, true); a.fly = 1; drawAnimal(a, now, false); } });

  const hunter = (x: number, y: number, now: number, tr: TransportId, carry: boolean, pirsch = 0) => {
    const s = G.s, [tx, ty] = at(x, y);
    Object.assign(s.h, { x: tx, y: ty, fx: 1, moving: anim ? 1 : 0, path: [], cd: 0 });
    s.tr = tr; s.pirsch = pirsch; s.carry = carry ? [{ sp: 'reh', age: 0, m: 0 }] : [];
    drawHunter(now);
  };
  const figuren: Item[] = [1, 2, 3, 4, 5].map(e => ({ label: 'Jäger · ' + EP[e].n, draw: (x, y, now) => withEp(e, () => hunter(x, y, now, 'tragen', false)) }));
  figuren.push({ label: 'Pirschen', draw: (x, y, now, e) => withEp(e, () => hunter(x, y, now, 'tragen', false, 1)) });
  figuren.push({ label: 'Mit Last', draw: (x, y, now, e) => withEp(e, () => hunter(x, y, now, 'tragen', true)) });
  figuren.push({
    label: 'Hund', draw: (x, y, now) => {
      const [tx, ty] = at(x, y);
      G.s.dog = { x: tx, y: ty, st: 'follow', fx: 1, hurt: 0, moving: anim ? 1 : 0 }; drawDog(now); G.s.dog = null;
    },
  });
  const fahrzeuge: Item[] = (['schlitten', 'karren', 'pferd', 'pferdekarren', 'pferdewagen', 'quad', 'gelaende'] as TransportId[]).map(tr => ({
    label: TRANSPORT[tr].n, draw: (x, y, now) => withEp(firstEp(tr), () => hunter(x + 14, y, now, tr, true)),
  }));

  const baeume: Item[] = [];
  const tree = (t: Partial<Tree>) => (x: number, y: number, now: number) => { const [tx, ty] = at(x, y); drawTree({ x: tx, y: ty, s: 1, ...t }, PALsea(), sea(), now); };
  for (let k = 0; k < 4; k++) baeume.push({ label: 'Laubbaum ' + (k + 1), draw: (x, y, now) => tree({ s: 0.9 + k * 0.08 })(x + k * 3, y + k * 2, now) });
  for (let k = 0; k < 3; k++) baeume.push({ label: 'Kiefer ' + (k + 1), draw: (x, y, now) => tree({ c: true, s: 0.9 + k * 0.1 })(x + k * 5, y + k, now) });
  baeume.push({ label: 'Fichte', draw: (x, y, now) => tree({ fichte: true, s: 1.1 })(x, y, now) });
  for (let k = 0; k < 2; k++) baeume.push({ label: 'Busch ' + (k + 1), draw: (x, y, now) => tree({ b: true, s: 1 })(x + k * 9, y, now) });

  const bauten: Item[] = [];
  if (ep === 1) bauten.push({ label: 'Lager (Steinzeit)', span: 2, draw: (x, y, now) => { const [a, b] = iso(CAMP.x, CAMP.y); c.save(); c.translate(x - a, y - b); drawCamp(now); c.restore(); } });
  else bauten.push({
    label: 'Hof · ' + EP[ep].n, span: 3, rows: 3, ground: false, draw: (x, y, now) => {
      const [a, b] = iso(CAMP.x, CAMP.y); c.save(); c.translate(x - a + 20, y - b);
      G.s.dog = { x: -99, y: -99, st: 'follow', fx: 1, hurt: 0 };
      drawGarden(); drawYard(now); drawHofHouses(now); G.s.dog = null; c.restore();
    },
  });
  for (const e of [2, 3, 4, 5]) for (const hc of [0, 1]) bauten.push({
    label: 'Dorfhaus · ' + EP[e].n + (hc ? ' (2)' : ''), draw: (x, y, now) => {
      const hs: House = { x: 0, y: 0, w: 1.6, d: 1.2, c: hc, ep: e };
      const [a, b] = iso(hs.w / 2, hs.d / 2); c.save(); c.translate(x - a, y - b + 6); drawVillageHouse(hs, now + hc * 777); c.restore();
    },
  });

  const objekte: Item[] = [
    { label: 'Schlinge', draw: (x, y, now) => ohneKasten(() => { const [tx, ty] = at(x, y); drawTrap({ x: tx, y: ty, c: null }, now); }) },
    { label: 'Schlinge mit Beute', draw: (x, y, now) => ohneKasten(() => { const [tx, ty] = at(x, y); drawTrap({ x: tx, y: ty, c: { sp: 'hase', age: 0, m: 0 } }, now); }) },
    { label: 'Kastenfalle', draw: (x, y, now) => withEp(2, () => { const [tx, ty] = at(x, y); drawTrap({ x: tx, y: ty, c: null }, now); }) },
    { label: 'Kastenfalle mit Beute', draw: (x, y, now) => withEp(2, () => { const [tx, ty] = at(x, y); drawTrap({ x: tx, y: ty, c: { sp: 'marder', age: 0, m: 0 } }, now); }) },
    { label: 'Ansitzleiter', draw: (x, y) => withEp(2, () => { const [tx, ty] = at(x, y); drawStand({ x: tx, y: ty }); }) },
    { label: 'Hochsitz', draw: (x, y) => withEp(4, () => { const [tx, ty] = at(x, y); drawStand({ x: tx, y: ty }); }) },
    { label: 'Kirrung', draw: (x, y) => { const [tx, ty] = at(x, y); drawKirrung({ x: tx, y: ty }); } },
  ];
  for (const sp of ['hirsch', 'schwein', 'fuchs', 'gans'] as SpeciesId[]) objekte.push({
    label: 'Beute: ' + SP[sp].n, draw: (x, y, now) => { const [tx, ty] = at(x, y); const o: Carcass = { id: 1, sp, x: tx, y: ty, age: 0, m: sp === 'hirsch' ? 1 : 0, trail: 0 }; drawCarcass(o, now); },
  });

  const BODEN = ['Gras', 'Wiese', 'Wald', 'Wasser', 'Sand', 'Furt', 'Weg', 'Acker', 'Brücke', 'Gleis', 'Straße'];
  const boden: Item[] = BODEN.map((n, t) => ({ label: n, ground: false, draw: (x, y, now) => { for (const [dx, dy] of [[0, -16], [-32, 0], [32, 0], [0, 16]]) tileSample(t, sea(), x + dx, y + dy - 16, now, 3 + dx / 32 + t * 4, 5 + dy / 16 + t); } }));

  return [
    { title: 'Tiere', items: tiere },
    { title: 'Jäger und Hund', items: figuren },
    { title: 'Transport', items: fahrzeuge },
    { title: 'Bäume und Büsche', items: baeume },
    { title: 'Gebäude', items: bauten },
    { title: 'Fallen, Ansitze, Beute', items: objekte },
    { title: 'Bodenarten', items: boden },
  ];
}

let PAL_SEA = 0;
const sea = () => PAL_SEA;
const PALsea = () => PAL[sea()];

function frame(now: number) {
  const ep = +$('ep').value, se = +$('sea').value, zoom = +$('zoom').value, anim = $('anim').checked, tm = +$('tm').value;
  const s = G.s;
  if (s.ep !== ep) { s.ep = ep; buildMap(ep); }
  PAL_SEA = se; s.day = se * SEASON_LEN + 2; s.tm = tm; s.wind = { a: 0.6, s: $('wind').checked ? 1 : 0.3 };
  $('tmT').textContent = `${String(Math.floor(tm / 60)).padStart(2, '0')}:${String(tm % 60).padStart(2, '0')}`;
  const t = anim ? now : 0;
  updateSun();

  // Anordnung: Abschnitte mit Rasterzellen
  const W = document.documentElement.clientWidth, cols = Math.max(2, Math.floor((W / zoom - 24) / CELL));
  const secs = sections(anim, ep);
  type Placed = { it: Item; x: number; y: number; ly: number };
  const placed: Placed[] = [], titles: [string, number][] = [];
  let y = 10;
  for (const sec of secs) {
    titles.push([sec.title, y + 22]); y += 34;
    let col = 0, rowH = 1;
    for (const it of sec.items) {
      const sp = Math.min(cols, it.span || 1);
      if (col + sp > cols) { col = 0; y += CELL * rowH; rowH = 1; }
      const r = it.rows || 1;
      placed.push({ it, x: 16 + (col + sp / 2) * CELL, y: y + (r === 1 ? CELL * 0.7 : CELL * r * 0.62), ly: y + CELL * r - 12 });
      col += sp; rowH = Math.max(rowH, it.rows || 1);
    }
    y += CELL * rowH + 8;
  }
  // Nur den sichtbaren Ausschnitt zeichnen: Die Zeichenfläche ist so groß wie das Fenster
  // (Safari zeichnet sehr große Flächen gar nicht). Die Seitenhöhe kommt von einem leeren Platzhalter.
  const head = document.querySelector('header')!.getBoundingClientRect().height;
  const total = y * zoom + head, Hv = window.innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  sp.style.height = total + 'px';
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hv * dpr)) {
    cv.width = Math.round(W * dpr); cv.height = Math.round(Hv * dpr); cv.style.width = W + 'px'; cv.style.height = Hv + 'px';
  }
  const off = head - window.scrollY; // Bildschirm-y des Inhaltsanfangs
  view.w = W; view.h = Hv; view.dpr = dpr; view.zoom = zoom;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#2b2018'; c.fillRect(0, 0, W, Hv);
  c.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, dpr * off);
  const top = -off / zoom - CELL * 3, bottom = (Hv - off) / zoom + CELL;
  for (const { it, x, y: yy } of placed) {
    if (yy < top || yy > bottom) continue;
    if (it.ground !== false) for (const [dx, dy] of [[0, -16], [-32, 0], [32, 0], [0, 16]]) tileSample(0, se, x + dx, yy + dy - 16, t, 1 + dx / 32, 1 + dy / 16);
    c.save(); it.draw(x, yy, t, ep); c.restore();
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  light();
  c.fillStyle = '#f3e7cf'; c.font = '700 18px "Alegreya SC", serif';
  for (const [tt, ty] of titles) c.fillText(tt, 12, ty * zoom + off);
  c.font = '13px "Alegreya Sans", sans-serif'; c.textAlign = 'center';
  for (const { it, x, ly } of placed) c.fillText(it.label, x * zoom, ly * zoom + off);
  c.textAlign = 'left';
  requestAnimationFrame(frame);
}
if (window.innerWidth < 600) $('zoom').value = '1'; // am Handy passt sonst kaum etwas in eine Zeile
requestAnimationFrame(frame);
