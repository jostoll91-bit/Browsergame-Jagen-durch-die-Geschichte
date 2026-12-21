// Seitenleiste (Lager, Forschung, Ziele) und Kopfzeile.
import { EP, GOODS, GOOD_IDS, MS, SEASONS, SP, TECH } from '../core/data';
import {
  E, G, TRANSPORT_NAME, cap, curN, dayEnd, dayStart, has, hhmm, load, maxTraps, price, season, smokeDur, smokeSlots, spoilFresh, transport,
} from '../core/game';
import { ARROW_PACK, arrowsPerCraft, bests, canResearch } from '../core/progress';
import { canJump } from '../core/day';

const $ = (id: string) => document.getElementById(id)!;
export const panelState = { tab: 'lager' as 'lager' | 'forschung' | 'ziele', dirty: true, hold: false };

const bar = (p: number) => `<div class="bar"><i style="width:${Math.round(Math.min(1, p) * 100)}%"></i></div>`;
const DIRS = ['O', 'SO', 'S', 'SW', 'W', 'NW', 'N', 'NO'];

export function updateHud() {
  const s = G.s;
  $('hEp').textContent = E().n + (s.test ? ' · Testmodus' : '');
  $('hDay').textContent = 'Tag ' + s.day; $('hSeason').textContent = SEASONS[season()]; $('hTime').textContent = hhmm(s.tm);
  ($('hClock').firstElementChild as HTMLElement).style.width = Math.round(Math.max(0, Math.min(1, (s.tm - dayStart()) / (dayEnd() - dayStart()))) * 100) + '%';
  const wx = Math.cos(s.wind.a), wy = Math.sin(s.wind.a), ang = Math.atan2((wx + wy) / 2, wx - wy);
  $('hWind').style.transform = `rotate(${ang * 180 / Math.PI + 90}deg)`;
  $('hWindT').textContent = `${s.wind.s < 0.45 ? 'schwach' : s.wind.s < 0.75 ? 'mäßig' : 'stark'} nach ${DIRS[((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8]}`;
  $('hCur').textContent = curN(); $('hMu').textContent = String(s.mu); $('hWi').textContent = String(s.wi);
  $('hLoad').textContent = load() + '/' + cap();
  $('hArr').hidden = !E().arrows; $('hArrN').textContent = String(s.arrows);
  $('bP').setAttribute('aria-pressed', String(!!s.pirsch));
  ($('bT').firstChild as Text).textContent = `${E().trapN} ${s.traps.length}/${maxTraps()}`;
  ($('bF').firstChild as Text).textContent = `Tempo ${s.speed}×`;
  $('bH').hidden = !s.dog;
  if (s.dog) ($('bH').firstChild as Text).textContent = s.dog.hurt ? 'Hund verletzt' : s.dog.st === 'search' ? 'Hund rufen' : 'Hund schnallen';
}

function lager() {
  const s = G.s, cur = curN();
  let h = `<h3>Beim Jäger</h3><p class="mute">Traglast ${load()}/${cap()} · ${TRANSPORT_NAME[transport()]}</p>`;
  h += s.carry.length
    ? s.carry.map(o => `<div class="row"><span>${SP[o.sp].n}</span><span class="mute">Last ${SP[o.sp].w}</span></div>`).join('')
    : `<p class="mute">Nichts dabei. Bring Beute zum ${s.ep >= 2 ? 'Hof' : 'Lager'}, dort wird sie abgeladen.</p>`;
  h += '<h3>Zerlegeplatz</h3>' + (s.queue.length
    ? s.queue.map((q, i) => `<div class="row"><span>${SP[q.sp].n}</span>${i ? '<span class="mute">wartet</span>' : bar(q.p)}</div>`).join('')
    : '<p class="mute">Leer.</p>');
  const slots = smokeSlots();
  h += '<h3>Räucherplätze</h3>' + s.smoke.map(k => `<div class="row"><span>${k.n} Fleisch</span>${bar(k.p)}</div>`).join('') +
    (s.smoke.length < slots ? `<div class="row"><span class="mute">${slots - s.smoke.length} frei · ${Math.round(smokeDur() / 60)} h</span><button class="sm" data-a="smoke" ${s.inv.fleisch.length ? '' : 'disabled'}>Räuchern</button></div>` : '');
  if (s.ep >= 2 && has('gerberei')) {
    h += '<h3>Gerbgrube</h3>' + (s.tan.length
      ? s.tan.map(k => `<div class="row"><span>${k.n} Felle</span>${bar(k.p)}</div>`).join('')
      : `<div class="row"><span class="mute">Bis zu 3 Felle · 2 Tage</span><button class="sm" data-a="tan" ${s.inv.fell ? '' : 'disabled'}>Gerben</button></div>`);
  }
  if (E().arrows) {
    h += `<h3>Pfeile</h3><p class="mute">Im Köcher: ${s.arrows}. Verfehlte Pfeile findest du oft wieder.</p>` +
      s.craft.map(k => `<div class="row"><span>${k.n} Pfeile</span>${bar(k.p)}</div>`).join('') +
      `<div class="row"><span>Schnitzen: 2 Federn → ${arrowsPerCraft()} Pfeile (2 h)</span><button class="sm" data-a="craft" ${s.inv.federn >= 2 && s.craft.length < 2 ? '' : 'disabled'}>Schnitzen</button></div>
       <div class="row"><span>Im Dorf kaufen: ${ARROW_PACK.n} Pfeile</span><span class="mute">${ARROW_PACK.cost}</span><button class="sm" data-a="buy" ${s.mu >= ARROW_PACK.cost ? '' : 'disabled'}>Kaufen</button></div>`;
  }
  const oldest = s.inv.fleisch.length ? Math.max(...s.inv.fleisch) : 0;
  h += `<h3>Vorräte & ${s.ep >= 2 ? 'Dorfmarkt' : 'Tauschplatz'}</h3><p class="mute">Preise in ${cur}.</p>`;
  for (const k of GOOD_IDS) {
    if ((GOODS[k].ep || 1) > s.ep) continue;
    const n = k === 'fleisch' ? s.inv.fleisch.length : s.inv[k];
    h += `<div class="row"><span>${GOODS[k].n} <b>${n}</b>${k === 'fleisch' && n ? `<br><span class="mute">ältestes verdirbt in ${Math.max(0, Math.round((spoilFresh() - oldest) / 60))} h</span>` : ''}</span>
      <span class="mute">${price(k)}</span><button class="sm" data-a="sell1:${k}" ${n ? '' : 'disabled'}>1</button><button class="sm" data-a="sellall:${k}" ${n ? '' : 'disabled'}>Alle</button></div>`;
  }
  return h;
}

function forschung() {
  const s = G.s, list = TECH[s.ep];
  let h = `<p class="mute">${E().n}: Kosten in ${curN()} + Wissen. Wissen gibt es für Beute, neue Arten und Nachsuchen.</p>`;
  for (const t of list) {
    const done = s.tech[t.id], missing = t.req && !s.tech[t.req] ? list.find(x => x.id === t.req)?.n : '';
    h += `<div class="tech${done ? ' done' : ''}"><h4>${t.n}${t.key ? '<span class="key">Schlüssel</span>' : ''}</h4>
      <p>${t.d}${missing ? ` <i>Benötigt: ${missing}.</i>` : ''}</p>
      <div class="tf"><span class="cost">${t.m} ${curN()} · ${t.w} Wissen</span>${done ? '<b>Erforscht</b>' : `<button class="sm" data-a="tech:${t.id}" ${canResearch(t.id) ? '' : 'disabled'}>Erforschen</button>`}</div></div>`;
  }
  const nx = E().next, fin = s.ep === 2 && s.done;
  h += `<div class="ep"><h3>Epochensprung: ${nx.n}</h3><p>${list.filter(t => t.key).map(t => `<span class="${s.tech[t.id] ? 'ok' : ''}">${s.tech[t.id] ? '✓' : '○'} ${t.n}</span>`).join('<br>')}
    <br><span class="${s.mu >= nx.cost ? 'ok' : ''}">${s.mu >= nx.cost ? '✓' : '○'} ${nx.cost} ${curN()}</span></p>
    <button class="btn" data-a="epoch" ${canJump() ? '' : 'disabled'}>${fin ? 'Erreicht' : 'In die ' + nx.n}</button></div>`;
  return h;
}

function ziele() {
  const s = G.s, b = bests();
  let h = `<h3>Meilensteine</h3><p class="mute">Gemessen in Spieltagen. Bestzeiten bleiben in diesem Browser gespeichert${s.test ? ' (nicht im Testmodus)' : ''}.</p>`;
  for (const ep of [1, 2]) {
    h += `<h4>${EP[ep].n}</h4>` + MS.filter(m => m.ep === ep).map(m =>
      `<div class="row"><span>${m.n}</span><span>${s.ms[m.id] ? 'Tag ' + s.ms[m.id] : '–'}</span><span class="mute">Best: ${b[m.id] ? 'Tag ' + b[m.id] : '–'}</span></div>`).join('');
  }
  h += `<h3>Spiel</h3><p class="mute">Gespeichert wird automatisch am Ende jedes Tages.</p>
    <div class="tf"><button class="sm" data-a="help">Anleitung</button><button class="sm" data-a="new">Neues Spiel</button></div>
    <h3>Testmodus</h3><p class="mute">Startet ein neues Spiel direkt im Mittelalter, mit 60 Pfennigen und 20 Wissen. Bestzeiten werden dabei nicht gespeichert; dein bisheriger Spielstand wird überschrieben.</p>
    <button class="sm" data-a="test">Im Mittelalter starten</button>`;
  return h;
}

export function renderPanel() {
  const t = panelState.tab;
  $('pbody').innerHTML = t === 'lager' ? lager() : t === 'forschung' ? forschung() : ziele();
  for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-selected', String((b as HTMLElement).dataset.a === 'tab:' + t));
}
