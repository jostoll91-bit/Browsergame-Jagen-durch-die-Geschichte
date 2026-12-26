// Einstieg: Spielstand laden, Darstellung und Oberfläche verbinden, Spielschleife starten.
// Schriften liegen im Projekt (keine Abrufe von fremden Servern), Lizenz: SIL Open Font License
import '@fontsource/alegreya-sans/latin-400.css';
import { ambience, playSfx, unlockAudio } from './ui/sound';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sc/latin-700.css';
import './style.css';
import { E, G, on } from './core/game';
import { buildMap } from './core/map';
import { spawnDay } from './core/animals';
import { tick } from './core/day';
import { newWind } from './core/game';
import { loadState, newState } from './core/state';
import { centerOn, view } from './render/camera';
import { initRenderer, render, updateEffects } from './render/renderer';
import { bindInput, updateCamera } from './ui/input';
import { showEvent, showWelcome, ui } from './ui/overlay';
import { updateTutorial } from './ui/tutorial';
import { drawMinimap } from './render/minimap';
import { UI } from './render/stil';

// Oberflächenfarben aus stil.ts als CSS-Variablen bereitstellen
for (const [k, v] of Object.entries(UI)) document.documentElement.style.setProperty('--ui-' + k, v);
import { panelState, panelVerdeckt, renderPanel, updateHud } from './ui/panel';
import { zeigeRat } from './ui/ratkarte';
import { neueKnoepfe } from './core/rat';

const $ = (id: string) => document.getElementById(id)!;
// Für automatische Tests: mit #debug in der Adresse ist der Spielzustand von außen lesbar
if (location.hash === '#debug') (window as unknown as { __G: typeof G }).__G = G;
const cv = $('cv') as HTMLCanvasElement, ctx = cv.getContext('2d')!;

// Speicher: localStorage, falls verfügbar (in manchen Umgebungen gesperrt)
try { localStorage.getItem('x'); G.store = localStorage; } catch { G.store = null; }

// Meldungen der Spiellogik
const logs: { text: string; kind?: string }[] = [];
on(e => {
  if (e.type === 'log') {
    logs.unshift(e); if (logs.length > 5) logs.pop();
    // Neueste Meldung oben, mit Farbe und Symbol je Art (g = Erfolg, w = Warnung, sonst Hinweis); ältere werden blasser.
    $('log').innerHTML = logs.map((l, i) => `<div class="${l.kind || 'i'}${i === 0 ? ' neu' : ''}">${l.text}</div>`).join('');
  } else if (e.type === 'center') centerOn(G.s.h.x, G.s.h.y);
  else if (e.type === 'sfx') { playSfx(e.id, e.sp, e.x, e.y); return; }
  else showEvent(e);
  panelState.dirty = true;
});

addEventListener('pointerdown', unlockAudio, true);
addEventListener('keydown', unlockAudio, true);

function resize() {
  const r = $('stage').getBoundingClientRect();
  view.w = Math.max(1, r.width); view.h = Math.max(1, r.height); view.dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = view.w * view.dpr; cv.height = view.h * view.dpr; cv.style.width = view.w + 'px'; cv.style.height = view.h + 'px';
  // Höhe der Kopfzeile für das Vollbild-Menü auf dem Handy
  document.documentElement.style.setProperty('--hudh', $('hud').getBoundingClientRect().height + 'px');
}
const ro = new ResizeObserver(resize);
ro.observe($('stage')); ro.observe($('hud'));
resize();

const loaded = G.store && loadState(G.store);
G.s = loaded || newState();
buildMap(G.s.ep);
if (!G.s.an.length) { newWind(); spawnDay(); }
initRenderer(ctx);
bindInput(cv);
centerOn(G.s.h.x, G.s.h.y);
if (!loaded) showWelcome(false); // allererster Start: mit oder ohne geführten ersten Tag
else G.listeners.forEach(l => l({ type: 'log', text: `Willkommen zurück – Tag ${G.s.day}, ${E().n}.` }));

let last = performance.now();
function frame(now: number) {
  const rdt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // Pause bei offenem Dialog oder wenn das Handymenü die Karte ganz verdeckt
  const verdeckt = panelVerdeckt();
  document.body.classList.toggle('verdeckt', verdeckt);
  const dt = ui.paused || verdeckt ? 0 : rdt * G.s.speed;
  if (dt > 0) tick(dt);
  updateEffects(dt, rdt, now);
  updateCamera(rdt, now);
  render(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Oberfläche regelmäßig auffrischen (Fortschrittsbalken, Uhr)
let lastPanel = 0;
const mini = $('mini') as HTMLCanvasElement;
setInterval(() => {
  updateHud();
  updateTutorial();
  neueKnoepfe(); zeigeRat();
  if (!$('miniwrap').classList.contains('off')) drawMinimap(mini);
  const now = Date.now();
  ambience(now);
  const typing = document.activeElement instanceof HTMLInputElement && $('pbody').contains(document.activeElement);
  if ((panelState.dirty || now - lastPanel > 1000) && !panelState.hold && !typing) { panelState.dirty = false; lastPanel = now; renderPanel(); }
}, 250);
updateHud(); renderPanel();
