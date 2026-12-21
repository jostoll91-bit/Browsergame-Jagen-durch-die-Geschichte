// Dialoge über dem Spielfeld: Anleitung, Tagesende, Epochenwechsel.
import { E, G, curN } from '../core/game';
import type { GameEvent } from '../core/types';

const $ = (id: string) => document.getElementById(id)!;
export const ui = { paused: false };

export function showOverlay(html: string) {
  $('ovc').innerHTML = html; $('ov').hidden = false; ui.paused = true;
  ($('ovc').querySelector('button') as HTMLButtonElement | null)?.focus();
}
export function closeOverlay() { $('ov').hidden = true; ui.paused = false; }
export const overlayOpen = () => !$('ov').hidden;

export function showHelp() {
  const s = G.s, med = s.ep >= 2;
  showOverlay(`<h2>So jagst du</h2><ul>
  <li><b>Klick auf den Boden:</b> hingehen. Ziehen oder Pfeiltasten verschieben die Karte, Mausrad zoomt.</li>
  <li><b>Klick auf ein Tier:</b> Der Jäger schleicht heran und ${med ? 'schießt' : 'wirft'}, sobald es im Kreis (Reichweite) ist.</li>
  <li><b>Wind:</b> Der Pfeil oben zeigt, wohin er weht. Deine Witterung treibt als helle Fäden mit – erreicht sie ein Tier, flieht es.</li>
  <li><b>Sichert ein Tier (!):</b> stehen bleiben. Pirschen (P) ist langsam, aber unauffälliger. Wald und Büsche geben Deckung.</li>
  <li><b>Angeschossenes Wild</b> flieht und blutet. Folge der roten Spur – oder schick den Hund (H).</li>
  <li><b>Beute anklicken</b> zum Aufnehmen, am Hof wird sie zerlegt. Frisches Fleisch verdirbt: räuchern oder verkaufen.</li>
  <li><b>Fallen (T)</b> fangen Biber und Gänse, am besten nahe am Wasser.</li>
  ${med ? '<li class="warn">Wölfe (rot markiert) sind abends und im Winter gefährlich, Bären immer aus der Nähe. Am Hof bist du sicher.</li>' : ''}
  <li><b>Ziel:</b> die Schlüsseltechnologien und genug ${curN()} für den Epochensprung – in möglichst wenigen Spieltagen.</li></ul>
  <button class="btn" data-a="close">Los geht's</button>`);
  s.help = 0;
}

export function showEvent(e: GameEvent) {
  if (e.type === 'dayEnd') {
    showOverlay(`<h2>Tag ${e.day} ist vorbei</h2>${e.injury ? `<p class="warn">${e.injury}</p>` : ''}
      <ul><li>Erlegt: ${e.k}</li><li>Verkauft: ${e.s} ${curN()}</li><li>Verdorben: ${e.v} Fleisch</li>
      ${e.upkeep ? `<li>Futter fürs Packpferd: ${e.upkeep} ${curN()}</li>` : ''}</ul>
      <p>Über Nacht wurde weiter verarbeitet.${e.note ? '<br><b>' + e.note + '</b>' : ''}</p>
      <button class="btn" data-a="close">Tag ${e.next} beginnen</button>`);
  } else if (e.type === 'epochStart' && e.ep === 2) {
    showOverlay(`<h2>Das Mittelalter beginnt</h2><p>Aus deinem Lager ist ein Hof geworden. Ein Weg führt ins Dorf, eine Brücke über den Fluss, um den Hof liegen Felder.</p><ul>
      <li><b>Bogen statt Speer:</b> Reichweite ${E().range} Felder, schnelleres Nachladen. Jeder Schuss kostet einen Pfeil. Pfeile schnitzt du aus Federn oder kaufst sie.</li>
      <li><b>Neue Tiere:</b> Reh, Fuchs, Baummarder und Ringeltauben. Muscheln sind jetzt Pfennige.</li>
      <li class="warn">Gefahr: Wölfe werden am Abend und im Winter mutig und schleichen sich an. Am Hof bist du sicher. Einem Bären kommst du besser nicht zu nahe.</li>
      <li><b>Liegengelassene Beute</b> lockt Wölfe an.</li>
      <li><b>Neue Forschung:</b> Jagdhund, Langbogen, Gerberei, Handkarren, Packpferd und mehr.</li></ul>
      <button class="btn" data-a="close">Auf zur Jagd</button>`);
  } else if (e.type === 'epochEnd') {
    showOverlay(`<h2>Schwarzpulverzeit erreicht!</h2><p class="big">Tag ${e.day}</p>
      ${G.s.test ? '<p>Testmodus: keine Bestzeit gespeichert.</p>' : `<p>Deine Bestzeit: Tag ${e.best}.</p>`}
      <p>Als Nächstes kommen Vorderlader, Damwild, Fasan und Hase – und jeder Schuss ist laut. Bis dahin kannst du weiterjagen.</p>
      <button class="btn" data-a="close">Weiterjagen</button> <button class="btn" data-a="new">Neues Spiel</button>`);
  }
}
