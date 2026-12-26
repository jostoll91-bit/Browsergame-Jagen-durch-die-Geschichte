// Dialoge über dem Spielfeld: Anleitung, Tagesende, Epochenwechsel, Meisterjäger.
import { EP, MODI, TRANSPORT } from '../core/data';
import { E, G, curN, maxStands, transport } from '../core/game';
import { callsNow } from '../core/revier';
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
  const s = G.s, ep = s.ep, gun = E().loud > 0;
  showOverlay(`<h2>So jagst du</h2><ul>
  <li><b>Klick auf den Boden:</b> hingehen. Ziehen oder Pfeiltasten verschieben die Karte, Mausrad zoomt.</li>
  <li><b>Klick auf ein Tier:</b> Der Jäger schleicht heran und ${ep === 1 ? 'wirft' : 'schießt'}, sobald es im Kreis (Reichweite) ist.</li>
  <li><b>Wind:</b> Der Pfeil oben zeigt, wohin er weht. Deine Witterung treibt als helle Fäden mit – erreicht sie ein Tier, flieht es.</li>
  <li><b>Sichert ein Tier (!):</b> stehen bleiben. Pirschen (Q) ist langsam, aber unauffälliger. Wald und Büsche geben Deckung.</li>
  ${gun ? '<li><b>Ein Schuss ist laut:</b> Wild in der Umgebung flieht. Wähle dein Ziel mit Bedacht.</li>' : ''}
  <li><b>Angeschossenes Wild</b> flieht und blutet. Folge der roten Spur${s.dog ? ' – oder schick den Hund (E)' : ''}.</li>
  <li><b>Beute anklicken</b> zum Aufnehmen, am Hof wird sie zerlegt. Frisches Fleisch verdirbt: räuchern oder verkaufen.</li>
  <li><b>Fallen (F)</b> fangen Kleinwild, am besten nahe am Wasser.</li>
  ${maxStands() ? '<li><b>Ansitz (G):</b> baut eine Leiter oder einen Hochsitz. Klick darauf, um hinaufzusteigen.</li>' : ''}
  ${callsNow().length ? '<li><b>Lockrufe (R):</b> passendes Wild in der Nähe kommt zu dir – in der richtigen Jahreszeit fast immer (Fiepen: Sommer, Röhren: Herbst, Mauspfeife: immer). Still stehen, Wind beachten!</li>' : ''}
  ${ep >= 2 ? '<li><b>Reiter „Revier“:</b> Aufträge mit Bonus, Lockrufe und Ansitze.</li>' : ''}
  ${E().wolvesBold ? '<li class="warn">Wölfe (rot markiert) sind ' + (E().wolvesBold === 'winter' ? 'an Winterabenden' : 'abends und im Winter') + ' gefährlich' + (E().fauna.baer ? ', Bären immer aus der Nähe' : '') + `. Am ${ep === 1 ? 'Lager' : 'Hof'} bist du sicher.</li>` : ''}
  <li><b>Ziel:</b> ${E().next ? `die Schlüsseltechnologien und genug ${curN()} für den Epochensprung – in möglichst wenigen Spieltagen.` : 'Meisterjäger werden – vier Trophäen, der Abschussplan und ein eigenes Revier (siehe Forschung).'}</li></ul>
  <button class="btn" data-a="close">Los geht's</button>`);
  s.help = 0;
}

export function showEvent(e: GameEvent) {
  if (e.type === 'dayEnd') {
    const tr = TRANSPORT[transport()];
    showOverlay(`<h2>Tag ${e.day} ist vorbei</h2>${e.injury ? `<p class="warn">${e.injury}</p>` : ''}
      <ul><li>Erlegt: ${e.k}</li><li>Eingenommen: ${e.s} ${curN()}</li><li>Verdorben: ${e.v} Fleisch</li>
      ${e.upkeep ? `<li>${G.s.ep >= 5 ? 'Treibstoff' : 'Futter'} für ${tr.n}: ${e.upkeep} ${curN()}</li>` : ''}</ul>
      ${e.newContract ? `<p><b>Neuer Auftrag:</b> ${e.newContract}</p>` : ''}
      <p>${e.fertig.length ? `<b>Über Nacht fertig:</b> ${e.fertig.join(', ')}.` : 'Über Nacht wurde weiter verarbeitet.'}${e.note ? '<br><b>' + e.note + '</b>' : ''}</p>
      ${e.ziel ? `<p class="mute">${e.ziel}</p>` : ''}
      <button class="btn" data-a="close">Tag ${e.next} beginnen</button>`);
  } else if (e.type === 'epochStart') {
    const intro = EP[e.ep].intro;
    if (!intro) return;
    showOverlay(`<h2>${intro.title}</h2><p>${intro.text}</p><ul>
      ${intro.items.map(i => i.startsWith('!') ? `<li class="warn">${i.slice(1)}</li>` : `<li>${i}</li>`).join('')}</ul>
      <button class="btn" data-a="close">Auf zur Jagd</button>`);
  } else if (e.type === 'master') {
    showOverlay(`<h2>Meisterjäger!</h2><p class="big">Tag ${e.day}</p>
      <p>Alle vier Trophäen, der Abschussplan erfüllt und ein eigenes Revier – von der Steinzeit bis heute: Waidmannsheil!</p>
      ${G.s.test ? '<p>Testmodus: keine Bestzeit gespeichert.</p>' : ''}
      <button class="btn" data-a="close">Weiterjagen</button> <button class="btn" data-a="new">Neues Spiel</button>`);
  }
}

/** Begrüßung beim allerersten Start und bei „Neues Spiel“: mit oder ohne geführten ersten Tag. */
export function showWelcome(replacing: boolean) {
  showOverlay(`<h2>${replacing ? 'Neues Spiel' : 'Willkommen, Jäger!'}</h2>
    <p>Du beginnst in der Steinzeit mit einem Speer und einem kleinen Lager. Jage, verarbeite deine Beute, forsche – und bring deine Familie Epoche für Epoche bis in die heutige Zeit.</p>
    ${replacing ? '<p class="warn">Der aktive Spielplatz wird überschrieben.</p>' : ''}
    <p><label for="nameInput"><b>Dein Name</b> für die Bestenliste</label><br>
    <input id="nameInput" class="txt" maxlength="24" autocomplete="nickname" value="${G.s.name && G.s.name !== 'Jäger' ? G.s.name.replace(/"/g, '') : ''}" placeholder="Jäger"></p>
    <fieldset class="modi"><legend><b>Spielart</b></legend>
      ${(['kurz', 'lang'] as const).map(m => `<label class="modus"><input type="radio" name="modus" value="${m}" ${m === 'kurz' ? 'checked' : ''}>
        <span><b>${MODI[m].n}</b><br><span class="mute">${MODI[m].d}</span></span></label>`).join('')}
    </fieldset>
    <p>Spielst du zum ersten Mal? Dann begleitet dich ein <b>geführter erster Tag</b> Schritt für Schritt.</p>
    <div class="tf"><button class="btn" data-a="newgo:1">Mit geführtem ersten Tag</button><button class="btn" data-a="newgo:0">Ohne Anleitung</button>
    ${replacing ? '<button class="btn" data-a="close">Abbrechen</button>' : ''}</div>`);
}

/** Rückfrage vor Aktionen, die etwas überschreiben oder löschen. */
export function showConfirm(title: string, text: string, action: string, label: string) {
  showOverlay(`<h2>${title}</h2><p>${text}</p>
    <div class="tf"><button class="btn" data-a="${action}">${label}</button><button class="btn" data-a="close">Abbrechen</button></div>`);
}
