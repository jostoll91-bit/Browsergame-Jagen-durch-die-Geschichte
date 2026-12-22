// Oberfläche: Kopfzeile, Reiter, Eingabe, Spielschleife, Speichern.
import { ARBEIT, ARTEN, FOLGEN, FRUECHTE, GEBAEUDE, GEBRAUCHT, KUH, MASCHINEN, MONATE, SPIEL, ZIELE } from './daten.js';
import { FELDER, FELD_AN, B, H, ix } from './karte.js';
import * as K from './kern.js';
import * as G from './grafik.js';

const $ = id => document.getElementById(id), cv = $('cv'), main = document.querySelector('main');
const SCHLUESSEL = 'hof_spielstand_v1', { euro } = K;
const zahl = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n });
let s = null, tempo = 1, reiter = 'felder', auswahl = null, ueber = null, haendler = 'traktor', frage = false, gedrueckt = false, letzteMeldung = 0;

// ---------------- Speichern ----------------
function speichere() { try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ s, zeit: Date.now(), tempo })); } catch { /* gesperrt oder voll */ } }
function hole() { try { const r = JSON.parse(localStorage.getItem(SCHLUESSEL)); const l = K.lade(r?.s); return l && { s: l, zeit: r.zeit, tempo: r.tempo }; } catch { return null; } }

// ---------------- Reiter ----------------
const balken = (p, f) => `<div class="balken"><i style="width:${Math.max(0, Math.min(100, p))}%${f ? ';background:' + f : ''}"></i></div>`;
const knopf = (a, text, o = {}) => `<button data-a="${a}" class="${o.k || ''}" ${o.aus ? 'disabled' : ''}>${text}${o.klein ? `<small>${o.klein}</small>` : ''}</button>`;
const fehlt = v => s.geld >= v ? '' : `es fehlen ${euro(v - s.geld)}`;
const bodenFarbe = b => b < 50 ? '#c8702b' : b < 65 ? '#b9a02e' : '#5a9a4a';

const TAFEL = {
  felder() {
    const z = auswahl && K.feld(s, auswahl);
    if (z) return feldDetail(z);
    const frei = s.felder.filter(f => !f.besitz);
    return `<h2>${zahl(K.flaeche(s))} Hektar in Arbeit</h2><p class="leise">Tippe ein Feld auf der Karte oder hier an, um seine Fruchtfolge zu ändern.</p>` +
      K.eigene(s).map(f => { const j = s.jobs.find(x => x.feld === f.id && x.art !== 'heim'), p = j ? f.erledigt / K.ha(f) * 100 : K.wuchs(s, f) * 100; return `<button class="k zeile" data-a="feld:${f.id}"><span class="zeile"><b>${K.FELD[f.id].n}</b><span class="leise">${K.ha(f)} ha${f.besitz === 'pacht' ? ' · Pacht' : ''}</span></span><span class="leise" style="display:block;text-align:left">${K.status(s, f)}</span>${balken(p, j ? '#e08a2c' : FRUECHTE[f.frucht].farbe)}</button>`; }).join('') +
      (frei.length ? `<h3>Zu haben</h3>` + frei.map(f => `<button class="k zeile" data-a="feld:${f.id}"><span class="zeile"><b>${K.FELD[f.id].n}</b><span class="leise">${K.ha(f)} ha · Boden ${Math.round(f.boden)}</span></span></button>`).join('') : '');
  },
  maschinen() {
    const bestand = s.maschinen.map(m => { const d = K.typ(m), arb = K.inArbeit(s, m), w = K.wert(m); return `<div class="k"><div class="zeile"><b>${d.n}</b><span class="leise">${m.kaputt > s.t ? 'in Reparatur' : arb ? 'unterwegs' : 'auf dem Hof'}</span></div><div class="zeile leise"><span>${d.ps && d.art === 'traktor' ? d.ps + ' PS' : zahl(d.leistung, 1) + ' ha am Tag'} · Zustand ${Math.round(m.zustand)} %${m.art === 'leasing' ? ' · geleast' : ''}</span></div>${balken(m.zustand, bodenFarbe(m.zustand))}<div class="tat">${knopf('weg:' + m.id, m.art === 'leasing' ? 'Zurückgeben' : `Verkaufen für ${euro(w)}`, { k: 'hell', aus: arb })}</div></div>`; }).join('');
    const maxPs = Math.max(0, ...s.maschinen.filter(m => K.typ(m).art === 'traktor').map(m => K.typ(m).ps));
    const angebot = Object.entries(MASCHINEN).filter(([, d]) => d.art === haendler).map(([t, d]) => {
      const g = d.preis * GEBRAUCHT.preis, schwach = d.ps && d.art !== 'traktor' && d.ps > maxPs;
      return `<div class="k"><div class="zeile"><b>${d.n}</b><span class="leise">${d.art === 'traktor' ? d.ps + ' PS' : zahl(d.leistung, 1) + ' ha am Tag'}</span></div>${d.art !== 'traktor' && d.ps ? `<div class="leise ${schwach ? 'minus' : ''}">braucht ${d.ps} PS${schwach ? ', dein stärkster Traktor hat ' + maxPs : ''}</div>` : ''}<div class="tat">${knopf(`kauf:${t}:neu`, 'Neu', { klein: euro(d.preis), aus: s.geld < d.preis })}${knopf(`kauf:${t}:gebraucht`, 'Gebraucht', { klein: euro(g), aus: s.geld < g, k: 'hell' })}${knopf(`kauf:${t}:leasing`, 'Leasen', { klein: euro(d.preis * SPIEL.leasing) + '/Monat', k: 'hell' })}</div></div>`;
    }).join('');
    return `<h2>Händler</h2><div class="tat" style="margin:0 0 10px">${Object.entries(ARTEN).map(([k, n]) => knopf('haendler:' + k, n, { k: haendler === k ? 'an' : 'hell' })).join('')}</div>${angebot}<p class="leise">Gebrauchtes startet mit ${GEBRAUCHT.zustand} % Zustand und fällt öfter kurz aus. Die Winterwartung läuft von allein.</p><h2 style="margin-top:22px">Dein Fuhrpark</h2>${bestand}`;
  },
  hof() {
    return `<h2>Mannschaft</h2><div class="k"><div class="zeile"><b>${s.leute} Leute</b><span class="leise">${K.freieLeute(s)} gerade frei</span></div><p class="leise">Zwei gehören zur Familie. Jede weitere Kraft kostet ${euro(SPIEL.lohn)} im Monat. Pro Person fährt eine Maschine.</p><div class="tat">${knopf('leute:1', 'Einstellen', { aus: s.leute >= SPIEL.maxLeute })}${knopf('leute:-1', 'Vertrag beenden', { k: 'hell', aus: s.leute <= 2 })}</div></div>
    <h3>Lohnunternehmer</h3><div class="k"><label class="wahl"><input type="checkbox" id="l1" data-w="ernte" ${s.lohn.ernte ? 'checked' : ''}><span>Drischt, wenn reifes Getreide wartet <span class="leise">(${ARBEIT.ernte.lohn} € je ha)</span></span></label><label class="wahl"><input type="checkbox" id="l2" data-w="rest" ${s.lohn.rest ? 'checked' : ''}><span>Hilft auch bei allen anderen Arbeiten <span class="leise">(${ARBEIT.duengen.lohn} bis ${ARBEIT.mahd.lohn} € je ha)</span></span></label></div>
    <h2 style="margin-top:22px">Gebäude</h2>` + Object.entries(GEBAEUDE).map(([k, d]) => { const n = s.gebaeude[k], st = K.bauStufe(s, k); return `<div class="k"><div class="zeile"><b>${d.n}</b><span class="leise">${n ? d.stufen[n - 1].t : 'noch nicht gebaut'}</span></div><p class="leise">${d.d}</p>${k === 'stall' && n ? `<p class="leise">Futtervorrat: ${zahl(s.lager.klee)} t, Bedarf im Jahr: ${zahl(K.bauWert(s, 'stall') * KUH.futterTag * 360)} t</p>` : ''}${st ? `<div class="tat">${knopf('bau:' + k, `${n ? 'Erweitern' : 'Bauen'} auf ${st.t}`, { klein: fehlt(st.preis) || euro(st.preis), aus: s.geld < st.preis })}</div>` : '<span class="fertig">Voll ausgebaut</span>'}</div>`; }).join('');
  },
  buero() {
    const sum = o => Object.values(o).reduce((a, b) => a + b, 0), ein = sum(s.bilanz.ein), aus = sum(s.bilanz.aus), max = Math.max(1, ein, aus);
    const liste = (o, f) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="zeile leise"><span>${k}</span><span>${euro(v)}</span></div>${balken(v / max * 100, f)}`).join('') || '<p class="leise">Noch nichts gebucht.</p>';
    const jm = Math.max(1, ...s.jahre.slice(0, 7).map(j => Math.abs(j.plus)));
    return `<h2>Verkauf</h2><div class="k"><div class="tat" style="margin:0 0 9px">${knopf('verkauf:sofort', 'Sofort nach der Ernte', { k: s.verkauf === 'sofort' ? 'an' : 'hell' })}${knopf('verkauf:warten', 'Einlagern bis März', { k: s.verkauf === 'warten' ? 'an' : 'hell', aus: !s.gebaeude.lager, klein: s.gebaeude.lager ? '' : 'braucht ein Lager' })}</div>${K.KORN.map(k => { const m = K.preis(s, k) / FRUECHTE[k].preis; return `<div class="zeile"><span>${FRUECHTE[k].kurz}${s.lager[k] > 0.5 ? ` <span class="leise">${zahl(s.lager[k])} t im Lager</span>` : ''}</span><span class="${m > 1.05 ? 'fertig' : m < 0.93 ? 'minus' : ''}">${zahl(K.preis(s, k))} € je t</span></div>`; }).join('')}${K.lagerVoll(s) > 0.5 ? `<div class="tat">${knopf('alles', 'Lager jetzt verkaufen')}</div>` : ''}</div>
    <h2 style="margin-top:22px">Bank</h2><div class="k"><div class="zeile"><span>Kredit</span><b>${euro(s.kredit)}</b></div><div class="zeile leise"><span>feste Kosten im Monat</span><span>${euro(K.fixkosten(s))}</span></div><div class="tat">${knopf('tilge', '10.000 € tilgen', { aus: s.geld < 10000 || s.kredit <= 0 })}${knopf('leihe', '25.000 € leihen', { k: 'hell', aus: K.kreditRahmen(s) < 25000 })}</div></div>
    <h2 style="margin-top:22px">Dieses Jahr</h2><div class="k"><div class="zeile"><b>Einnahmen</b><b>${euro(ein)}</b></div>${liste(s.bilanz.ein, '#5a9a4a')}<div class="zeile" style="margin-top:12px"><b>Ausgaben</b><b>${euro(aus)}</b></div>${liste(s.bilanz.aus, '#c8702b')}</div>
    ${s.jahre.length ? `<h3>Ergebnis der letzten Jahre</h3><div class="k jahre">${s.jahre.slice(0, 7).reverse().map(j => `<div>${zahl(j.plus / 1000)}<i class="${j.plus < 0 ? 'm' : ''}" style="height:${Math.max(3, Math.abs(j.plus) / jm * 62)}px"></i>J${j.jahr}</div>`).join('')}</div><p class="leise">in Tausend Euro</p>` : ''}
    <h3>Neu anfangen</h3><div class="tat">${frage ? knopf('neu', 'Ja, Hof aufgeben') + knopf('nein', 'Lieber nicht', { k: 'hell' }) : knopf('frage', 'Neues Spiel beginnen', { k: 'hell' })}</div>`;
  },
  ziele() {
    return `<h2>Ziele</h2><p class="leise">Es gibt keine Fristen. Jedes Ziel bringt eine Prämie.</p>` + ZIELE.map(z => `<div class="k zeile"><span>${z.n}</span><span class="${s.ziele[z.id] ? 'fertig' : 'leise'}">${s.ziele[z.id] ? 'Jahr ' + (Math.floor(s.ziele[z.id] / 360) + 1) : euro(z.geld)}</span></div>`).join('') +
      `<h3>Hofbuch</h3>` + s.log.slice(0, 14).map(l => `<div class="zeile leise" style="padding:4px 0"><span>${l.text}</span><span style="white-space:nowrap">${MONATE[Math.floor(K.jahrTag(l.t) / 30)].slice(0, 3)} J${Math.floor(l.t / 360) + 1}</span></div>`).join('');
  },
};
function feldDetail(z) {
  const d = K.FELD[z.id], zur = knopf('feld:', 'Alle Felder', { k: 'hell' });
  if (!z.besitz) return `<h2>${d.n}</h2><p>${K.ha(z)} Hektar, Bodengüte ${Math.round(z.boden)} von 100. Das Feld gehört einem Nachbarn.</p><div class="tat">${knopf(`land:${z.id}:pacht`, 'Pachten', { klein: fehlt(K.abstand(z)) || `${euro(K.abstand(z))} Abstand, ${euro(K.ha(z) * SPIEL.pachtHa)} im Jahr`, aus: s.geld < K.abstand(z) })}${knopf(`land:${z.id}:kauf`, 'Kaufen', { klein: fehlt(K.landPreis(z)) || euro(K.landPreis(z)), aus: s.geld < K.landPreis(z), k: 'hell' })}</div><div class="tat">${zur}</div>`;
  const slots = [0, 1, 2, 3].map(i => { const k = z.folge[i]; return `<select data-slot="${i}" id="slot${i}" aria-label="Frucht ${i + 1}" class="${k && k === z.frucht && i === z.fi % z.folge.length ? 'dran' : ''}" style="--f:${k ? FRUECHTE[k].farbe + '88' : '#e6ebe2'}"><option value="">–</option>${Object.entries(FRUECHTE).map(([q, f]) => `<option value="${q}" ${q === k ? 'selected' : ''}>${f.kurz}</option>`).join('')}</select>`; }).join('');
  const j = s.jobs.find(x => x.feld === z.id && x.art !== 'heim'), ff = K.folgeFaktor(z);
  return `<h2>${d.n}</h2><div class="k"><div class="zeile"><span>${K.status(s, z)}</span><b>${K.ha(z)} ha</b></div>${balken(j ? z.erledigt / K.ha(z) * 100 : K.wuchs(s, z) * 100, j ? '#e08a2c' : FRUECHTE[z.frucht].farbe)}
    <div class="zeile" style="margin-top:9px"><span>Bodengüte</span><b>${Math.round(z.boden)} von 100</b></div>${balken(z.boden, bodenFarbe(z.boden))}
    ${ff < 1 && z.stufe !== 'stoppel' ? `<p class="leise minus">Gleiche Frucht zu oft hintereinander: ${Math.round((1 - ff) * 100)} % weniger Ertrag.</p>` : ''}${z.letzte ? `<p class="leise" style="margin-top:8px">Letzte Ernte: ${zahl(z.letzte.t)} t ${FRUECHTE[z.letzte.frucht].kurz}, ${zahl(z.letzte.ha, 1)} t je Hektar</p>` : ''}
    <div class="tat">${knopf('zuerst:' + z.id, z.zuerst ? 'Kommt als Nächstes dran' : 'Dieses Feld vorziehen', { k: z.zuerst ? 'an' : 'hell' })}</div></div>
    <h3>Fruchtfolge</h3><div class="slots">${slots}</div><p class="leise" style="margin-top:8px">Die Mannschaft baut diese Früchte der Reihe nach an, Jahr für Jahr. Umrandet ist die Frucht, die gerade dran ist.</p>
    ${FOLGEN.map((f, i) => `<button class="k zeile" data-a="folge:${i}"><b>${f.n}</b><span class="leise" style="display:block;text-align:left">${f.d}</span></button>`).join('')}
    <div class="tat">${zur}${z.besitz === 'pacht' ? knopf(`land:${z.id}:kauf`, 'Feld kaufen', { klein: fehlt(K.landPreis(z)) || euro(K.landPreis(z)), aus: s.geld < K.landPreis(z) }) + knopf('ende:' + z.id, 'Pacht beenden', { k: 'hell', aus: z.stufe === 'wachsen' || z.stufe === 'reif' || !!j }) : ''}</div>`;
}

// ---------------- Auffrischen ----------------
const alt = {};
function setze(id, html) { if (alt[id] === html) return; alt[id] = html; const fokus = document.activeElement?.dataset?.a; $(id).innerHTML = html; if (fokus && !document.activeElement?.dataset?.a) $(id).querySelector(`[data-a="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true }); }
function auffrischen(zwang) {
  const d = K.jahrTag(s.t);
  setze('datum', `${MONATE[Math.floor(d / 30)]}, Jahr ${K.jahr(s)}`);
  setze('wetter', K.winterruhe(s) ? 'Winterruhe' : s.regen ? 'Regen, der Drescher pausiert' : 'trocken');
  $('jahrbalken').style.width = d / 3.6 + '%';
  setze('geld', euro(s.geld)); setze('kreditzeile', s.kredit > 0 ? `Kredit ${euro(s.kredit)}` : 'schuldenfrei');
  for (const t of [0, 1, 3, 8]) { $('t' + t).className = t === tempo ? 'an' : ''; $('t' + t).setAttribute('aria-pressed', t === tempo); }
  const r = K.rat(s); setze('rat', `<b>${r[0]}</b><span>${r[1]}</span>`); $('rat').dataset.a = r[2] ? 'reiter:' + r[2] : '';
  setze('arbeit', s.jobs.filter(j => j.art !== 'heim').slice(0, 6).map(j => { const f = K.feld(s, j.feld); return `<div class="${j.lohn ? 'lohn' : ''}" style="--p:${Math.round(f.erledigt / K.ha(f) * 100)}%"><span>${ARBEIT[j.art].n}</span><span>${K.FELD[j.feld].n}</span></div>`; }).join(''));
  const neu = s.log.filter(l => l.nr > letzteMeldung).slice(0, 3);
  setze('meldung', neu.map(l => `<div class="${l.art}">${l.text}</div>`).join(''));
  setze('reiter', [['felder', 'Felder'], ['maschinen', 'Maschinen'], ['hof', 'Hof'], ['buero', 'Büro'], ['ziele', 'Ziele']].map(([k, n]) => `<button data-a="reiter:${k}" class="${k === reiter ? 'an' : ''}">${n}</button>`).join(''));
  if (zwang || (!gedrueckt && document.activeElement?.tagName !== 'SELECT')) setze('tafel', TAFEL[reiter]());
}
setInterval(() => { if (s) letzteMeldung = Math.max(letzteMeldung, (s.log[2]?.nr || 0)); }, 4000);
let still = 0; setInterval(() => { if (!s) return; const n = s.log[0]?.nr || 0; if (n === still) letzteMeldung = n; still = n; }, 7000);

// ---------------- Aktionen ----------------
const TAT = {
  tempo(t) { tempo = +t; }, zoom(f) { G.zoome(G.sicht.w / 2, G.sicht.h / 2, +f); },
  reiter(k) { if (k === reiter && !auswahl && innerWidth <= 820) main.classList.toggle('zu'); else main.classList.remove('zu'); if (k === reiter) auswahl = null; reiter = k; frage = false; $('tafel').scrollTop = 0; },
  feld(id) { auswahl = id || null; if (id) { const r = K.FELD[id].r; G.zentriere(r[0] + r[2] / 2, r[1] + r[3] / 2); } $('tafel').scrollTop = 0; },
  haendler(k) { haendler = k; }, kauf(t, a) { K.kaufe(s, t, a); }, weg(id) { K.verkaufeMaschine(s, +id); },
  leute(d) { K.setzeLeute(s, +d); }, bau(k) { K.baue(s, k); }, land(id, a) { K.nimmFeld(s, id, a); }, ende(id) { K.kuendige(s, id); },
  zuerst(id) { const f = K.feld(s, id); f.zuerst = !f.zuerst; }, folge(i) { K.setzeFolge(s, auswahl, FOLGEN[i].f); },
  verkauf(k) { s.verkauf = k; }, alles() { K.verkaufeAlles(s); }, tilge() { K.tilge(s, 10000); }, leihe() { K.leihe(s, 25000); },
  frage() { frage = true; }, nein() { frage = false; }, neu() { s = K.neuesSpiel(); letzteMeldung = 0; frage = false; auswahl = null; reiter = 'felder'; begruesse(); }, zu() { $('dialog').hidden = true; },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || !b.dataset.a) return; const [k, ...a] = b.dataset.a.split(':'); TAT[k]?.(...a); auffrischen(true); if (k !== 'zoom') speichere(); });
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.w) s.lohn[t.dataset.w] = t.checked;
  if (t.dataset.slot) { const f = [0, 1, 2, 3].map(i => $('slot' + i).value).filter(Boolean); K.setzeFolge(s, auswahl, f); t.blur(); alt.tafel = ''; }
  auffrischen(true); speichere();
});
addEventListener('pointerdown', () => { gedrueckt = true; }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => setTimeout(() => { gedrueckt = false; }, 60), true);
function zeige(html) { $('dialog').innerHTML = `<div role="dialog" aria-modal="true">${html}<button class="gross" data-a="zu" style="width:100%">Los geht’s</button></div>`; $('dialog').hidden = false; $('dialog').querySelector('button').focus(); }
function begruesse() {
  zeige(`<h2>Dein Hof, dein Tempo</h2><p>Du übernimmst 40 Hektar, zwei alte Traktoren und einen Kredit. Die Mannschaft arbeitet von allein. Du entscheidest, wohin es geht:</p><ul><li><b>Fruchtfolge:</b> Tippe ein Feld an und lege fest, was dort wächst.</li><li><b>Maschinen:</b> Größeres Gerät schafft mehr am Tag, braucht aber einen starken Traktor.</li><li><b>Wachsen:</b> Pachte Felder, stell Leute ein, baue Stall oder Lager.</li></ul><p class="leise">Nichts läuft dir davon. Der Hof hält sich auch, wenn du nur zuschaust. Schließt du das Fenster, holt er beim nächsten Besuch bis zu ein Jahr nach.</p>`);
}

// ---------------- Karte bedienen ----------------
const zeiger = new Map(); let zug = 0, abstand = 0;
const feldBei = e => { const r = cv.getBoundingClientRect(), [x, y] = G.zuKachel(e.clientX - r.left, e.clientY - r.top); return x >= 0 && y >= 0 && x < B && y < H ? FELD_AN[ix(x, y)] : null; };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); zeiger.set(e.pointerId, [e.clientX, e.clientY]); if (zeiger.size === 1) zug = 0; else zug = 99; abstand = 0; });
cv.addEventListener('pointermove', e => {
  const p = zeiger.get(e.pointerId); if (!p) { ueber = feldBei(e); cv.className = ueber ? 'feld' : ''; return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; zug += Math.abs(dx) + Math.abs(dy);
  G.sicht.x -= dx / G.sicht.zoom / zeiger.size; G.sicht.y -= dy / G.sicht.zoom / zeiger.size; G.klemme();
  if (zeiger.size === 2) { const [a, b] = [...zeiger.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = cv.getBoundingClientRect(); if (abstand) G.zoome((a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top, d / abstand); abstand = d; }
});
const los = e => { if (zeiger.delete(e.pointerId) && e.type === 'pointerup' && zug < 8) { const f = feldBei(e); auswahl = f; if (f) { reiter = 'felder'; main.classList.remove('zu'); $('tafel').scrollTop = 0; } auffrischen(true); } abstand = 0; };
cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los); cv.addEventListener('pointerleave', () => { ueber = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); G.zoome(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0013)); }, { passive: false });
addEventListener('keydown', e => { if (e.target.closest?.('select,input')) return; if (e.key === 'Escape') { $('dialog').hidden = true; auswahl = null; auffrischen(true); } const p = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key]; if (p && !$('tafel').contains(document.activeElement)) { G.sicht.x += p[0]; G.sicht.y += p[1]; G.klemme(); } });

// ---------------- Start und Schleife ----------------
const stand = hole(); s = stand?.s || K.neuesSpiel(); if (stand) tempo = stand.tempo ?? 1;
G.init(cv.getContext('2d')); G.sicht.ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
const groesse = () => { const r = $('buehne').getBoundingClientRect(), v = G.sicht; v.w = Math.max(1, r.width); v.h = Math.max(1, r.height); v.dpr = Math.min(2, devicePixelRatio || 1); cv.width = v.w * v.dpr; cv.height = v.h * v.dpr; };
const beobachter = new ResizeObserver(groesse); beobachter.observe($('buehne')); groesse();
G.sicht.zoom = Math.max(0.5, Math.min(1.15, G.sicht.w / 900)); G.zentriere(17.5, 18);
if (!stand) begruesse();
else { letzteMeldung = s.log[0]?.nr || 0; const n = tempo ? K.nachholen(s, (Date.now() - stand.zeit) / 1000 * tempo) : null; if (n && n.tage > 20) zeige(`<h2>Willkommen zurück</h2><p>Der Hof hat ${n.tage} Tage ohne dich weitergearbeitet.</p><p><b>${n.geld >= 0 ? 'Mehr' : 'Weniger'} auf dem Konto: ${euro(Math.abs(n.geld))}</b></p>`); }
let zuletzt = performance.now(), letzteTafel = 0, versteckt = 0;
function bild(now) {
  const dt = Math.min(0.1, (now - zuletzt) / 1000);
  if (dt >= 0.03) { // rund 30 Bilder je Sekunde: ruhig genug und schont den Akku
    zuletzt = now; if (tempo && $('dialog').hidden) K.vergehe(s, dt * tempo / SPIEL.sekProTag);
    G.zeichne(s, now, auswahl, ueber);
    if (now - letzteTafel > 400) { letzteTafel = now; auffrischen(); }
  }
  requestAnimationFrame(bild);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { versteckt = Date.now(); speichere(); } else if (versteckt && tempo) { K.nachholen(s, (Date.now() - versteckt) / 1000 * tempo); versteckt = 0; letzteMeldung = s.log[1]?.nr || 0; } });
addEventListener('pagehide', speichere); setInterval(speichere, 10000);
if (location.hash === '#debug') window.__hof = { get s() { return s; }, K, G };
auffrischen(true); requestAnimationFrame(bild);
