// Anzeige von Rat und Zielkarte auf dem Spielfeld (höchstens eine Karte zur Zeit).
import { G } from '../core/game';
import { rat, zielKarte } from '../core/rat';

const $ = (id: string) => document.getElementById(id)!;
let zuletzt = '', aufId = '';

/** Auf dem Handy steht die Karte eingeklappt als eine Zeile; ein Tipp klappt sie auf. */
export function ratAufklappen() {
  const el = $('rat');
  aufId = el.classList.contains('auf') ? '' : el.dataset.id || '';
  zuletzt = ''; zeigeRat();
}

export function zeigeRat() {
  const el = $('rat');
  if (!G.s) return;
  const z = zielKarte(), r = z ? null : rat();
  let html = '', id = '';
  if (z) {
    id = 'ziel:' + z.schritt;
    html = `<div class="rk zielk" data-a="zielklick"><b>${z.titel}</b><span class="rt">${z.text}</span></div>
      <div class="rb"><button class="sm oeffnet" data-a="zielgo">Ansehen</button><button class="sm leise" data-a="zielweg">Später</button></div>`;
  } else if (r) {
    id = r.id;
    html = `<div class="rk" data-a="ratauf"><b>Rat</b><span class="rt">${r.text}</span></div>
      <div class="rb"><button class="sm${r.aktion.startsWith('tab:') ? ' oeffnet' : ''}" data-a="${r.aktion}">${r.knopf}</button><button class="sm leise" data-a="ratweg:${r.id}">So lassen</button></div>`;
  }
  const key = id + '|' + html + '|' + (aufId === id);
  if (key === zuletzt) return;
  zuletzt = key;
  el.hidden = !html; el.innerHTML = html; el.dataset.id = id;
  el.classList.toggle('auf', aufId === id);
}
