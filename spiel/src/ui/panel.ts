// Seitenleiste (Lager, Revier, Forschung, Ziele) und Kopfzeile.
import { CALLS, EP, GOODS, GOOD_IDS, LAST_EPOCH, LURE, MODI, MS, SEASONS, SP, TECH, TRANSPORT, TROPHIES } from '../core/data';
import { cap, curN, cutMul, tanDur, dayEnd, dayStart, E, G, has, himmelsrichtung, seasonDaysLeft, hhmm, kirrungAvailable, load, maxContracts, maxStands, maxTraps, onStand, pachtKosten, planAnzahl, price, season, smokeDur, smokeSlots, spoilFresh, sprungKosten, standKind, sunset, techKosten, transport, transports } from '../core/game';
import { arrowsPerCraft, bests, canResearch } from '../core/progress';
import { canJump } from '../core/day';
import { bestCall, callReady, callsNow, contractBonus, contractValue, have } from '../core/revier';
import { SLOTS, activeSlot, slotInfo } from '../core/state';
import { loadRuns, ranking, type Run } from '../core/runs';
import { meisterZiel } from '../core/meister';
import { zielStand } from '../core/ziel';
import { sound } from './sound';
import { SYM } from './symbole';

const $ = (id: string) => document.getElementById(id)!;
export type Tab = 'lager' | 'revier' | 'forschung' | 'ziele';
export const panelState = { tab: 'lager' as Tab, sub: 'ziele' as 'ziele' | 'bestenliste' | 'spiel', dirty: true, hold: false, open: new Set<string>() };

/** Fortschrittsbalken; kind wählt die Farbe (zerlegen, rauch, gerben, schnitzen), rest = verbleibende Minuten. */
const bar = (p: number, kind = '', rest?: number) => `<span class="prog ${kind}"><span class="bar"><i style="width:${Math.round(Math.min(1, p) * 100)}%"></i></span>${rest !== undefined ? `<small>${dauer(rest)}</small>` : ''}</span>`;
const dauer = (min: number) => (min >= 60 ? `noch ${Math.ceil(min / 60)} h` : `noch ${Math.max(1, Math.ceil(min))} min`);
/** Hinweis unter grauen Knöpfen: was noch fehlt. */
const fehlt = (teile: string[]) => (teile.length ? `<span class="fehlt">Es fehlen ${teile.join(' und ')}</span>` : '');
const fehltGeld = (m: number, w = 0) => fehlt([...(G.s.mu < m ? [`${m - G.s.mu} ${curN()}`] : []), ...(G.s.wi < w ? [`${w - G.s.wi} Wissen`] : [])]);
/** Menge im Lager als farbig hinterlegte Zahl. */
const anzahl = (n: number) => `<b class="cnt${n > 0 ? ' voll' : ''}">${n}</b>`;
let symEp = 0;
const btn = (a: string, label: string, ok = true, cls = '') => `<button class="sm${cls ? ' ' + cls : ''}" data-a="${a}" ${ok ? '' : 'disabled'}>${label}</button>`;

/** Schmale Fenster: das Menü ist ein- und ausklappbar (sonst immer sichtbar). */
export const panelMobil = () => matchMedia('(max-width: 820px)').matches;
/** Das offene Menü deckt die Karte ganz ab (Handy hochkant oder quer) – dann ruht das Spiel. Gleiche Bedingung wie in style.css. */
export const panelVerdeckt = () => $('panel').classList.contains('open') && matchMedia('(max-width: 599px), (max-width: 820px) and (max-height: 500px)').matches;

/** Seitenleiste auf dem Handy ein-/ausklappen. Beim Öffnen gibt es einen Verlaufseintrag, damit die Zurück-Taste nur das Menü schließt. */
export function openPanel(open?: boolean, ausVerlauf = false) {
  const p = $('panel'), war = p.classList.contains('open'), o = open ?? !war;
  if (o === war) return;
  p.classList.toggle('open', o);
  $('bM').setAttribute('aria-expanded', String(o));
  document.body.classList.toggle('verdeckt', panelVerdeckt());
  panelState.dirty = true;
  if (!panelMobil()) return;
  if (o) history.pushState({ menu: 1 }, '');
  else if (!ausVerlauf && history.state?.menu) history.back();
}
addEventListener('popstate', () => { if ($('panel').classList.contains('open')) openPanel(false, true); });

export function updateHud() {
  const s = G.s, ammo = E().ammo;
  $('hEp').textContent = E().n + (s.test ? ' · Testmodus' : s.modus === 'kurz' ? ' · Schnell' : '');
  $('hDay').textContent = 'Tag ' + s.day; const left = seasonDaysLeft();
  $('hSeason').textContent = SEASONS[season()] + (left === 1 ? ' · letzter Tag' : ` · noch ${left} Tage`);
  $('hTime').textContent = hhmm(s.tm) + (s.tm > sunset() ? ' · Nacht' : '');
  ($('hClock').firstElementChild as HTMLElement).style.width = Math.round(Math.max(0, Math.min(1, (s.tm - dayStart()) / (dayEnd() - dayStart()))) * 100) + '%';
  const wx = Math.cos(s.wind.a), wy = Math.sin(s.wind.a), ang = Math.atan2((wx + wy) / 2, wx - wy);
  $('hWind').style.transform = `rotate(${ang * 180 / Math.PI + 90}deg)`;
  $('hWindT').textContent = `${s.wind.s < 0.45 ? 'schwach' : s.wind.s < 0.75 ? 'mäßig' : 'stark'} nach ${himmelsrichtung(wx, wy)}`;
  if (symEp !== s.ep) {
    symEp = s.ep;
    $('hCurSym').innerHTML = s.ep === 1 ? SYM.muschel : SYM.muenze; $('hWiSym').innerHTML = SYM.wissen;
    $('hLastSym').innerHTML = SYM.last; $('hArrSym').innerHTML = SYM.pfeile;
  }
  $('hCur').textContent = curN(); $('hMu').textContent = String(s.mu); $('hWi').textContent = String(s.wi);
  $('hLoad').textContent = load() + '/' + cap();
  const lq = load() / cap();
  $('hLast').classList.toggle('fast', lq >= 0.75 && lq < 1); $('hLast').classList.toggle('voll', lq >= 1);
  $('hArr').hidden = !ammo; $('hArrL').textContent = ammo ? ammo.n : ''; $('hArrN').textContent = String(s.arrows);
  $('bP').setAttribute('aria-pressed', String(!!s.pirsch));
  ($('bT').firstChild as Text).textContent = `${E().trapN} ${s.traps.length}/${maxTraps()}`;
  ($('bF').firstChild as Text).textContent = `Tempo ${s.speed}×`;
  $('bH').hidden = !s.dog;
  if (s.dog) ($('bH').firstChild as Text).textContent = s.dog.hurt ? 'Hund verletzt' : s.dog.st === 'search' ? 'Hund rufen' : 'Hund schnallen';
  $('bB').hidden = !maxStands();
  if (maxStands()) ($('bB').firstChild as Text).textContent = `${standKind() === 'hochsitz' ? 'Hochsitz' : 'Ansitz'} ${s.stands.length}/${maxStands()}`;
  $('bL').hidden = !callsNow().length;
  const bc = bestCall();
  if (bc) ($('bL').firstChild as Text).textContent = 'Locken: ' + CALLS.find(c => c.id === bc)!.n;
  $('bL').toggleAttribute('disabled', !callReady());
  $('stand').hidden = !onStand();
}

/** Einklappbarer Abschnitt; der Zustand bleibt über das sekündliche Neuzeichnen erhalten. */
const mehr = (k: string, summary: string, inner: string) => `<details data-k="${k}"${panelState.open.has(k) ? ' open' : ''}><summary>${summary}</summary>${inner}</details>`;
/** Ziel der Epoche als Balken mit Teilen – oben in Forschung und Ziele. */
function zielBlock() {
  const z = zielStand();
  if (!z) return G.s.ms.meister ? '<div class="ziel ok"><b>Meisterjäger erreicht!</b> Du kannst weiterjagen und Bestzeiten verbessern.</div>' : '';
  return `<div class="ziel${z.moeglich ? ' ok' : ''}"><div class="zk"><b>${z.titel}</b><span class="mute">${Math.round(z.anteil * 100)} %</span></div>
    <span class="bar zielbar"><i style="width:${Math.round(z.anteil * 100)}%"></i></span>
    <p class="mute">${z.kurz}</p>${z.moeglich ? `<p class="ok"><b>${z.art === 'sprung' ? 'Der Epochensprung ist jetzt möglich.' : 'Die Revierpacht ist jetzt bezahlbar.'}</b></p>` : z.fehlt ? `<p class="mute">${z.fehlt}</p>` : ''}</div>`;
}

function lager() {
  const s = G.s, cur = curN(), ammo = E().ammo, opts = transports(), slots = smokeSlots();
  const fl = s.inv.fleisch.length, oldest = fl ? Math.max(...s.inv.fleisch) : 0;
  // 1. Was jetzt geht
  const tun: string[] = [];
  if (fl && s.smoke.length < slots) tun.push(`<div class="row"><span><b>Räuchern</b><br><span class="mute">${fl} frisches Fleisch, ältestes verdirbt in ${Math.max(0, Math.round((spoilFresh() - oldest) / 60))} h · ${slots - s.smoke.length} Platz frei · ${Math.round(smokeDur() / 60)} h</span></span>${btn('smoke', 'Räuchern')}</div>`);
  if (s.ep >= 2 && has('gerberei') && s.inv.fell && !s.tan.length) tun.push(`<div class="row"><span><b>Gerben</b><br><span class="mute">${s.inv.fell} Felle da, bis zu 3 · ${E().tanH} h · Leder je ${price('leder')} statt ${price('fell')}</span></span>${btn('tan', 'Gerben')}</div>`);
  if (ammo?.craft && s.inv.federn >= 2 && s.craft.length < 2) tun.push(`<div class="row"><span><b>Pfeile schnitzen</b><br><span class="mute">2 Federn → ${arrowsPerCraft()} Pfeile · 2 h · ${s.inv.federn} Federn da</span></span>${btn('craft', 'Schnitzen')}</div>`);
  let h = tun.length ? '<h3>Jetzt möglich</h3>' + tun.join('') : '';
  // 2. Was gerade läuft
  const laeuft = [
    ...s.queue.map((q, i) => `<div class="row"><span>Zerlegen: ${SP[q.sp].n}</span>${i ? '<span class="mute">wartet</span>' : bar(q.p, 'zerlegen', (1 - q.p) * SP[q.sp].w * 30 * cutMul())}</div>`),
    ...s.smoke.map(k => `<div class="row"><span>Räuchern: ${k.n} Fleisch</span>${bar(k.p, 'rauch', (1 - k.p) * smokeDur())}</div>`),
    ...s.tan.map(k => `<div class="row"><span>Gerben: ${k.n} Felle</span>${bar(k.p, 'gerben', (1 - k.p) * tanDur())}</div>`),
    ...s.craft.map(k => `<div class="row"><span>Schnitzen: ${k.n} Pfeile</span>${bar(k.p, 'schnitzen', (1 - k.p) * 120)}</div>`),
  ];
  if (laeuft.length) h += `<h3>Läuft gerade</h3>${panelVerdeckt() ? '<p class="mute angehalten">Spiel angehalten, solange das Menü offen ist.</p>' : ''}` + laeuft.join('');
  // 3. Beim Jäger
  h += `<h3>Beim Jäger</h3><p class="mute">Traglast <b>${load()}/${cap()}</b> · ${TRANSPORT[transport()].n}</p>`;
  if (opts.length > 1) {
    h += `<div class="tf">${opts.map(t => `<button class="sm tr${transport() === t ? ' on' : ''}" data-a="tr:${t}" aria-pressed="${transport() === t}">${TRANSPORT[t].n}<small>Traglast ${TRANSPORT[t].cap}${TRANSPORT[t].futter ? ` · ${TRANSPORT[t].futter} ${cur} am Tag` : ''}</small></button>`).join('')}</div>
      <p class="mute">Zu Fuß bist du leiser, ein Fahrzeug trägt mehr. ${s.ep >= 5 ? 'Treibstoff' : 'Futter'} kostet nur das gewählte Transportmittel.</p>`;
  }
  if (s.carry.length) h += s.carry.map(o => `<div class="row"><span>${SP[o.sp].n}</span><span class="mute">Last ${SP[o.sp].w}</span></div>`).join('');
  if (!tun.length && !laeuft.length && !s.carry.length) h += `<p class="mute">Am ${s.ep >= 2 ? 'Hof' : 'Lager'} ist gerade nichts zu tun – Zeit zum Jagen. Beute bringst du hierher, dort wird sie zerlegt.</p>`;
  // 4. Munition
  if (ammo) {
    h += `<h3>${ammo.n}</h3><div class="row"><span>Du hast noch <b>${s.arrows}</b> ${ammo.n}.${ammo.recover ? '<br><span class="mute">Verfehlte Pfeile findest du oft wieder.</span>' : ''}${fehltGeld(ammo.cost) ? '<br>' + fehltGeld(ammo.cost) : ''}</span>${btn('buy', `${ammo.pack} kaufen · ${ammo.cost} ${cur}`, s.mu >= ammo.cost)}</div>`;
    if (ammo.craft && s.inv.federn < 2) h += `<p class="mute">Schnitzen: 2 Federn → ${arrowsPerCraft()} Pfeile. Es fehlen ${2 - s.inv.federn} Federn (Gänse, Tauben).</p>`;
  }
  // 5. Vorräte und Markt
  h += `<h3>Vorräte & ${['Tauschplatz', 'Dorfmarkt', 'Markt', 'Wildhändler', 'Wildhandel'][s.ep - 1]}</h3>`;
  for (const k of GOOD_IDS) {
    const n = k === 'fleisch' ? fl : s.inv[k], pr = price(k);
    if ((GOODS[k].ep || 1) > s.ep || (!pr && !n)) continue;
    h += `<div class="row${n ? '' : ' leer'}"><span>${GOODS[k].n} ${anzahl(n)}<br><span class="mute">${pr ? `je ${pr} ${cur}` : 'hier unverkäuflich'}${k === 'fleisch' && n ? ` · ältestes verdirbt in ${Math.max(0, Math.round((spoilFresh() - oldest) / 60))} h` : ''}</span></span>
      ${btn('sell1:' + k, '1', n > 0 && pr > 0, 'sell')}${btn('sellall:' + k, n > 1 && pr ? `Alle · ${n * pr}` : 'Alle', n > 0 && pr > 0, 'sell')}</div>`;
  }
  return h;
}

function revier() {
  const s = G.s, cur = curN();
  let h = `<h3>Aufträge</h3><p class="mute">${E().giver} vergibt bis zu ${maxContracts()} Aufträge, pünktlich geliefert mit Bonus.</p>`;
  h += s.contracts.length ? s.contracts.map(c => {
    const hat = have(c.k), ok = hat >= c.n, left = c.due - s.day;
    return `<div class="contract${ok ? ' bereit' : ''}"><b>${c.n} × ${GOODS[c.k].n}</b> ${c.why}<br>
      <span class="mute">${c.giver} · bis Tag ${c.due}${left === 0 ? ' (heute!)' : ''} · du hast ${hat}${ok ? '' : `, es fehlt noch ${c.n - hat}`}</span>
      <div class="tf"><span class="cost">davon ${contractBonus(c)} ${cur} Bonus</span>${btn('deliver:' + c.id, `Liefern · +${contractValue(c)} ${cur}`, ok)}</div></div>`;
  }).join('') : '<p class="mute">Gerade keine Aufträge. Neue kommen morgens.</p>';
  const calls = callsNow();
  if (calls.length) {
    h += `<h3>Lockrufe</h3><p class="mute">Ein Ruf lockt passendes Wild im Umkreis von ${LURE.reichweite} Feldern an – danach still stehen bleiben.${callReady() ? '' : ' <b>Gerade gelockt – kurz warten.</b>'}</p>`;
    h += mehr('lockrufe', 'Mehr dazu', '<p class="mute">In seiner Jahreszeit kommt fast immer etwas, sonst seltener. Taste R nimmt den Ruf, der gerade am besten passt. Achte auf den Wind und lock am besten von einem Ansitz aus. Die Meldung verrät, aus welcher Richtung das Wild kommt.</p>');
    h += calls.map(c => `<div class="row"><span><b>${c.n}</b><br><span class="mute">${c.d}${c.seasons.length < 4 && c.seasons.includes(season()) ? ' <b>Jetzt ist die richtige Zeit!</b>' : ''}</span></span>${btn('call:' + c.id, 'Rufen', callReady(), 'karte')}</div>`).join('');
  }
  const ms = maxStands();
  if (ms) {
    const kind = standKind() === 'hochsitz' ? 'Hochsitz' : 'Ansitzleiter';
    h += `<h3>Ansitze</h3><p class="mute">${kind}: Taste G baut am aktuellen Ort. Oben sieht dich Wild kaum, Reichweite +${standKind() === 'hochsitz' ? '1,5' : '0,5'}. ${s.stands.length}/${ms} gebaut.</p>`;
    h += s.stands.map((_, i) => `<div class="row"><span><b class="nr">${i + 1}</b> ${kind}</span>${btn('showstand:' + i, 'Zeigen', true, 'karte')}${btn('gostand:' + i, 'Hingehen', true, 'karte')}${btn('rmstand:' + i, 'Abbauen')}</div>`).join('');
  }
  if (kirrungAvailable()) {
    h += `<h3>Kirrungen</h3><p class="mute">Futterstellen locken Wildschweine aus der Umgebung an. ${s.kirrungen.length}/2 angelegt.</p>
      <div class="tf">${btn('kirrung', 'Hier anlegen', s.kirrungen.length < 2, 'karte')}</div>`;
  }
  if (E().protected.length) h += `<h3>Geschützte Arten</h3><p class="mute">${E().protected.map(k => SP[k].n).join(' und ')} sind streng geschützt. Wer sie erlegt, zahlt 250 ${cur} Strafe.</p>`;
  return h;
}

function techKarte(t: (typeof TECH)[number][number]) {
  const k = techKosten(t), ok = canResearch(t.id);
  return `<div class="tech"><h4>${t.n}${t.key ? '<span class="key">Schlüssel</span>' : ''}</h4><p>${t.d}</p>
    <div class="tf"><span class="cost">${k.m} ${curN()} · ${k.w} Wissen</span>${btn('tech:' + t.id, 'Erforschen', ok)}</div>${fehltGeld(k.m, k.w)}</div>`;
}

function forschung() {
  const s = G.s, list = TECH[s.ep];
  const offen = list.filter(t => !s.tech[t.id]), done = list.filter(t => s.tech[t.id]);
  const bereit = offen.filter(t => !t.req || s.tech[t.req]), gesperrt = offen.filter(t => t.req && !s.tech[t.req]);
  let h = zielBlock() + `<p class="mute">Kosten in ${curN()} und Wissen. Wissen gibt es für Beute, neue Arten, Nachsuchen und Aufträge.</p>`;
  // Schlüssel-Forschungen zuerst
  h += [...bereit.filter(t => t.key), ...bereit.filter(t => !t.key)].map(techKarte).join('');
  if (gesperrt.length) h += `<h4>Später</h4>` + gesperrt.map(t => `<div class="row"><span>${t.n}${t.key ? ' <span class="key">Schlüssel</span>' : ''}<br><span class="mute">braucht erst ${list.find(x => x.id === t.req)?.n}</span></span><span class="mute">${techKosten(t).m} ${curN()}</span></div>`).join('');
  const nx = E().next;
  if (nx) {
    const kosten = sprungKosten();
    h += `<div class="ep"><h3>Epochensprung: ${nx.n}</h3><p>${list.filter(t => t.key).map(t => `<span class="${s.tech[t.id] ? 'ok' : ''}">${s.tech[t.id] ? '✓' : '○'} ${t.n}</span>`).join('<br>')}
      <br><span class="${s.mu >= kosten ? 'ok' : ''}">${s.mu >= kosten ? '✓' : '○'} ${kosten} ${curN()}</span></p>
      <button class="btn" data-a="epoch" ${canJump() ? '' : 'disabled'}>Weiter: ${nx.n} · ${kosten} ${curN()}</button>${canJump() ? '' : `<br><span class="fehlt">${zielStand()?.fehlt || ''}</span>`}</div>`;
  } else {
    const z = meisterZiel(), mark = (ok: boolean, t: string) => `<span class="${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${t}</span>`;
    h += `<div class="ep"><h3>Ziel: Meisterjäger</h3>
      <p><b>Trophäen</b> – je ein Stück in dieser Epoche:<br>${TROPHIES.map(k => mark(!!s.trophies[k], SP[k].trophy!)).join('<br>')}</p>`;
    if (z) {
      h += `<p><b>Abschussplan</b>:<br>${z.plan.map((p, i) => mark((s.plan[i] || 0) >= planAnzahl(p.anzahl), `${p.n}: ${Math.min(s.plan[i] || 0, planAnzahl(p.anzahl))}/${planAnzahl(p.anzahl)}`)).join('<br>')}</p>
        <p><b>Eigenes Revier</b>:<br>${mark(!!s.pacht, s.pacht ? 'gepachtet' : `Pacht ${pachtKosten(z.pacht)} ${curN()}`)}</p>
        ${s.pacht ? '' : `<button class="btn" data-a="pacht" ${s.mu >= pachtKosten(z.pacht) ? '' : 'disabled'}>Revier pachten · ${pachtKosten(z.pacht)} ${curN()}</button>${fehltGeld(pachtKosten(z.pacht)) ? '<br>' + fehltGeld(pachtKosten(z.pacht)) : ''}`}`;
    }
    h += '</div>';
  }
  if (done.length) h += mehr('erforscht', `Erforscht (${done.length})`, done.map(t => `<div class="row"><span>✓ ${t.n}<br><span class="mute">${t.d}</span></span></div>`).join(''));
  return h;
}

function board(title: string, runs: Run[], key: 'heute' | 'meister') {
  const me = G.s.runId;
  if (!runs.length) return `<h4>${title}</h4><p class="mute">Noch niemand – sei der Erste!</p>`;
  return `<h4>${title}</h4><ol class="board">${runs.map(r => `<li class="${r.id === me ? 'me' : ''}"><span>${r.name}</span><b>Tag ${r[key]}</b><span class="mute">${new Date(r.updated).toLocaleDateString('de-DE')}</span></li>`).join('')}</ol>`;
}

export type Unter = 'ziele' | 'bestenliste' | 'spiel';
function ziele() {
  const s = G.s, sub = panelState.sub;
  let h = `<div class="sub" role="tablist">${([['ziele', 'Ziele'], ['bestenliste', 'Bestenliste'], ['spiel', 'Spiel']] as const).map(([k, n]) => `<button role="tab" data-a="sub:${k}" aria-selected="${sub === k}">${n}</button>`).join('')}</div>`;
  if (sub === 'ziele') {
    const b = bests();
    h += zielBlock();
    h += `<h3>Meilensteine</h3><p class="mute">Gemessen in Spieltagen. Bestzeiten bleiben in diesem Browser gespeichert${s.test ? ' (nicht im Testmodus)' : ''}.</p>`;
    const zeile = (m: (typeof MS)[number]) => `<div class="row"><span>${s.ms[m.id] ? '✓ ' : ''}${m.n}</span><span>${s.ms[m.id] ? 'Tag ' + s.ms[m.id] : '–'}</span><span class="mute">Best: ${b[m.id] ? 'Tag ' + b[m.id] : '–'}</span></div>`;
    h += `<h4>${EP[s.ep].n}</h4>` + MS.filter(m => m.ep === s.ep).map(zeile).join('');
    for (let ep = 1; ep <= LAST_EPOCH; ep++) if (ep !== s.ep) h += mehr('ms' + ep, EP[ep].n, MS.filter(m => m.ep === ep).map(zeile).join(''));
  } else if (sub === 'bestenliste') {
    const runs = G.store ? loadRuns(G.store) : [];
    h += `<p class="mute">Nur auf diesem Gerät gespeichert – mit der Sicherungsdatei kannst du sie mitnehmen. Testmodus-Spiele zählen nicht.</p>
      <div class="tf"><label for="nameEdit" class="mute">Dein Name</label><input id="nameEdit" class="txt" maxlength="24" value="${s.name.replace(/"/g, '')}">${btn('rename', 'Ändern')}</div>
      ${s.test ? '<p class="mute"><b>Dieses Spiel läuft im Testmodus und erscheint nicht in der Liste.</b></p>' : `<p class="mute">Dein Durchlauf: ${EP[s.ep].n}, Tag ${s.day}.</p>`}
      ${(['kurz', 'lang'] as const).map(m => `<h4 class="modus">${MODI[m].n}</h4>${board('Am schnellsten bis „Heute“', ranking(runs, 'heute', 10, m), 'heute')}${board('Am schnellsten zum Meisterjäger', ranking(runs, 'meister', 10, m), 'meister')}`).join('')}`;
  } else {
    h += `<div class="tf">${btn('help', 'Anleitung')}${btn('new', 'Neues Spiel')}</div>
      <h3>Ton</h3><div class="tf">${btn('sound', sound.on ? 'Ton aus' : 'Ton an')}<label class="mute" for="volume">Lautstärke</label><input id="volume" type="range" min="0" max="100" step="5" value="${Math.round(sound.vol * 100)}">${btn('windton', sound.wind ? 'Windgeräusch aus' : 'Windgeräusch an')}</div>
      <h3>Spielstände</h3><p class="mute">Gespeichert wird automatisch am Ende jedes Tages – in den aktiven Platz.</p>`;
    const act = G.store ? activeSlot(G.store) : 1;
    for (let n = 1; n <= SLOTS; n++) {
      const info = G.store ? slotInfo(G.store, n) : null;
      const desc = info ? `${EP[info.ep].n}, Tag ${info.day}${info.test ? ' (Test)' : ''}${info.savedAt ? ' · ' + new Date(info.savedAt).toLocaleDateString('de-DE') : ''}` : 'leer';
      h += `<div class="row"><span><b>Platz ${n}</b>${n === act ? ' <span class="key">aktiv</span>' : ''}<br><span class="mute">${desc}</span></span>
        ${n === act ? '' : btn(`slot:load:${n}`, 'Laden', !!info)}${n === act ? '' : btn(`slot:save:${n}`, 'Hierhin')}${n === act ? '' : btn(`slot:del:${n}`, 'Löschen', !!info)}</div>`;
    }
    h += `<div class="tf" style="margin-top:8px">${btn('export', 'Als Datei sichern')}${btn('import', 'Datei laden')}</div>
      <p class="mute">Die Datei enthält den aktuellen Spielstand und deine Bestzeiten – damit kannst du auf ein anderes Gerät umziehen.</p>
      <h3>Testmodus</h3><p class="mute">Startet ein neues Spiel direkt in einer späteren Epoche, mit etwas Startkapital. Bestzeiten werden dabei nicht gespeichert. Tipp: vorher einen freien Spielplatz wählen („Hierhin“), sonst wird der aktive überschrieben.</p>
      <div class="tf">${[2, 3, 4, 5].map(e => btn('test:' + e, EP[e].n)).join('')}</div>`;
  }
  return h;
}

export function renderPanel() {
  const t = panelState.tab;
  $('pbody').innerHTML = t === 'lager' ? lager() : t === 'revier' ? revier() : t === 'forschung' ? forschung() : ziele();
  for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-selected', String((b as HTMLElement).dataset.a === 'tab:' + t));
  const ready = G.s.contracts.filter(c => have(c.k) >= c.n).length;
  $('tabRevier').textContent = 'Revier' + (ready ? ` (${ready})` : '');
}
