// Geführter erster Tag: Schritte mit Text, Zielmarkierung und Bedingung, wann es weitergeht.
import { G, curN, dist } from '../core/game';
import { CAMP } from '../core/map';
import { TUT_HUNT, atCamp, spawnTutorialPrey, tutorialPrey } from '../core/tutorial';
import { hint } from '../render/hints';
import { centerOn } from '../render/camera';
import { openPanel, panelState } from './panel';

const $ = (id: string) => document.getElementById(id)!;
const touch = () => matchMedia('(pointer: coarse)').matches;
const click = () => (touch() ? 'Tippe' : 'Klick');

interface Step {
  text: () => string;
  /** Weltpunkt, der markiert wird */
  target?: () => { x: number; y: number } | null | undefined;
  /** CSS-Selektor eines Knopfes, der hervorgehoben wird */
  highlight?: string;
  /** Ist der Schritt geschafft? Ohne Bedingung gibt es einen „Weiter“-Knopf. */
  done?: () => boolean;
  enter?: () => void;
}

let start = { x: 0, y: 0 };

const STEPS: Step[] = [
  {
    text: () => `Willkommen in deinem Lager! ${click()} auf den Boden, um deinen Jäger dorthin laufen zu lassen. ${touch() ? 'Mit einem Finger ziehen verschiebt die Karte, mit zwei Fingern zoomst du.' : 'Ziehen verschiebt die Karte, das Mausrad zoomt.'}`,
    enter: () => { start = { x: G.s.h.x, y: G.s.h.y }; },
    done: () => dist(G.s.h, start) > 2.5,
  },
  {
    text: () => 'Oben siehst du den <b>Wind</b>. Deine Witterung treibt als helle Fäden mit ihm davon. Erreicht sie ein Tier, flieht es. Nähere dich Wild deshalb immer <b>gegen den Wind</b>.',
    highlight: '#hWindBox',
  },
  {
    text: () => `Dort drüben steht ein <b>Wildschwein</b>. ${click()} darauf: Dein Jäger schleicht heran und wirft den Speer, sobald es im gestrichelten Kreis ist. Tipp: Mit <b>Pirschen</b> bist du leiser.`,
    enter: () => { if (!tutorialPrey()) { const a = spawnTutorialPrey(); if (a) centerOn((a.x + G.s.h.x) / 2, (a.y + G.s.h.y) / 2); } },
    target: () => tutorialPrey(),
    highlight: '#bP',
    done: () => G.s.carc.length > 0 || G.s.carry.length > 0 || !!G.s.killed.schwein,
  },
  {
    text: () => `Erlegt! ${click()} auf die Beute, um sie aufzunehmen.`,
    target: () => G.s.carc[0],
    done: () => G.s.carry.length > 0 || G.s.queue.length > 0,
  },
  {
    text: () => 'Bring die Beute zum <b>Lager</b>. Dort wird sie automatisch abgeladen und zum Zerlegeplatz gebracht.',
    enter: () => centerOn((CAMP.x + G.s.h.x) / 2, (CAMP.y + G.s.h.y) / 2),
    target: () => (G.s.carry.length ? CAMP : null),
    done: () => (G.s.queue.length > 0 || G.s.inv.fleisch.length > 0) && (G.s.carry.length === 0 || atCamp()),
  },
  {
    text: () => 'Das Zerlegen dauert ein paar Stunden. Mit <b>Tempo</b> läuft die Zeit dreimal so schnell.',
    highlight: '#bF',
    done: () => G.s.queue.length === 0 && G.s.inv.fleisch.length > 0,
  },
  {
    text: () => `Fleisch und Fell liegen jetzt im Lager. Öffne den Reiter <b>„Lager“</b> und verkaufe etwas mit „1“ oder „Alle“ – dafür gibt es ${curN()}.`,
    enter: () => { panelState.tab = 'lager'; openPanel(true); panelState.dirty = true; },
    highlight: '#pbody .sell:not([disabled])',
    done: () => G.s.earned > 0,
  },
  {
    text: () => `Geschafft – deine erste Jagd! Mit ${curN()} und Wissen erforschst du im Reiter <b>„Forschung“</b> neue Technik. Ziel jeder Epoche: die Schlüsseltechnologien und genug ${curN()} für den Sprung in die nächste Zeit. Das <b>?</b> unten erklärt alles noch einmal. Waidmannsheil!`,
    highlight: '#tabs [data-a="tab:forschung"]',
  },
];

let shown = -2;

function finish() { G.s.tut = -1; hint.on = false; clearHighlight(); $('tut').hidden = true; shown = -2; }
function clearHighlight() { for (const el of document.querySelectorAll('.hl')) el.classList.remove('hl'); }

/** Aktion aus der Oberfläche: „Weiter“ oder „Überspringen“. */
export function tutorialAction(k: string) {
  if (k === 'skip') { finish(); return; }
  if (k === 'next') { G.s.tut++; if (G.s.tut >= STEPS.length) finish(); }
}

/** Wird regelmäßig aufgerufen: Schritt prüfen, Anzeige aktualisieren. */
export function updateTutorial() {
  const s = G.s, box = $('tut');
  if (s.tut < 0) { if (shown !== -2) finish(); return; }
  if (s.tut >= STEPS.length) { finish(); return; }
  let step = STEPS[s.tut];
  if (shown !== s.tut) { step.enter?.(); }
  // Übungswild weg (geflohen, ohne Beute)? Ein neues setzen.
  if (s.tut === TUT_HUNT && !tutorialPrey() && !step.done!()) spawnTutorialPrey();
  if (step.done?.()) { s.tut++; if (s.tut >= STEPS.length) { finish(); return; } step = STEPS[s.tut]; step.enter?.(); }
  if (shown !== s.tut) {
    shown = s.tut;
    box.hidden = false;
    box.innerHTML = `<div class="tutstep">Erster Tag · Schritt ${s.tut + 1} von ${STEPS.length}</div><p>${step.text()}</p>
      <div class="tf">${step.done ? '' : `<button class="sm" data-a="tut:next">${s.tut === STEPS.length - 1 ? 'Fertig' : 'Weiter'}</button>`}<button class="sm ghost" data-a="tut:skip">Anleitung beenden</button></div>`;
  }
  const t = step.target?.();
  hint.on = !!t; if (t) { hint.x = t.x; hint.y = t.y; }
  clearHighlight();
  if (step.highlight) document.querySelectorAll(step.highlight).forEach(el => el.classList.add('hl'));
}
