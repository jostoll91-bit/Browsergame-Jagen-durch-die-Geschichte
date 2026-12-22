// Spiellogik des Hofspiels: ohne Browser, ohne Grafik. Alle Funktionen arbeiten auf dem Spielstand `s`.
import { ARBEIT, FRUECHTE, GEBAEUDE, GEBRAUCHT, KUH, LOHN, MASCHINEN, MONATE, SPIEL, STARTPARK, ZIELE } from './daten.js';
import { FELDER, HOFPLATZ, RAND, SPUR, TOR, weg } from './karte.js';

export const VERSION = 1;
export const FELD = Object.fromEntries(FELDER.map(f => [f.id, f]));
export const ha = f => SPUR[f.id].length;
export const jahrTag = t => ((t % 360) + 360) % 360;
export const jahr = s => Math.floor(s.t / 360) + 1;
export const monat = s => Math.floor(jahrTag(s.t) / 30);
export const winterruhe = s => { const d = jahrTag(s.t); return d >= 348 || d < 45; };
export const schnee = s => { const d = jahrTag(s.t); return d >= 340 || d < 50; };
export const euro = v => Math.round(v).toLocaleString('de-DE') + ' €';
const klemm = (v, a, b) => Math.max(a, Math.min(b, v));

/** Reproduzierbarer Zufall, der im Spielstand liegt. */
function zufall(s) {
  s.saatgut = (s.saatgut + 0x6d2b79f5) | 0;
  let t = s.saatgut; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function melde(s, text, art = '') { s.log.unshift({ t: s.t, text, art, nr: ++s.lfd }); if (s.log.length > 30) s.log.pop(); }
export function buche(s, kat, betrag) {
  if (!betrag) return;
  s.geld += betrag;
  const k = betrag > 0 ? s.bilanz.ein : s.bilanz.aus;
  k[kat] = (k[kat] || 0) + Math.abs(betrag);
}
const leereBilanz = () => ({ ein: {}, aus: {} });

// ---------------- Neuer Hof ----------------

export function neuesSpiel(saatgut = (Math.random() * 1e9) | 0) {
  const a = SPIEL.start;
  const s = {
    v: VERSION, saatgut, t: a.tag, geld: a.geld, kredit: a.kredit, tilgung: 1000, leute: a.leute, lfd: 0,
    felder: [], maschinen: [], jobs: [], gebaeude: { lager: 0, stall: 0, solar: 0, werkstatt: 0 },
    lager: { weizen: 0, gerste: 0, raps: 0, mais: 0, bohne: 0, klee: 0 }, markt: {}, verkauf: 'sofort',
    lohn: { ernte: true, rest: true }, regen: 0, wetterBis: a.tag + 9, jahrgang: 1,
    bilanz: leereBilanz(), jahre: [], ziele: {}, stau: {}, log: [], naechsteVerteilung: 0,
  };
  for (const k in FRUECHTE) s.markt[k] = 1;
  for (const f of FELDER) s.felder.push({
    id: f.id, besitz: f.start ? 'kauf' : null, boden: f.start ? 62 : 55 + Math.round(zufall(s) * 20), folge: [...(f.folge || [['raps', 'weizen', 'gerste'], ['weizen', 'gerste', 'raps'], ['mais', 'weizen', 'bohne'], ['gerste', 'raps', 'weizen']][FELDER.indexOf(f) % 4])], fi: 0,
    stufe: 'stoppel', frucht: null, saat: 0, reif: 0, schnitt: 0, erledigt: 0, summe: 0, geduengt: false, gepflegt: false, vor: [], offen: null, seit: 0, zuerst: false, abgeerntet: -99,
  });
  // Im März steht das Wintergetreide schon auf dem Feld
  for (const [id, frucht, geduengt] of [['haus', 'weizen', false], ['kirch', 'gerste', true], ['lang', 'raps', false]]) {
    const f = feld(s, id); f.stufe = 'wachsen'; f.frucht = frucht; f.saat = FRUECHTE[frucht].a - 350; f.reif = FRUECHTE[frucht].reif; f.geduengt = geduengt;
  }
  Object.assign(feld(s, 'garten'), { stufe: 'bereit', frucht: 'bohne' });
  for (const [typ, zustand] of STARTPARK) stelleHin(s, typ, zustand, 'kauf');
  melde(s, 'Willkommen auf dem Hof. Deine Mannschaft fängt schon an.', 'gut');
  return s;
}
export const feld = (s, id) => s.felder.find(f => f.id === id);
export const eigene = s => s.felder.filter(f => f.besitz);
export const flaeche = s => eigene(s).reduce((n, f) => n + ha(f), 0);
export const bodenSchnitt = s => eigene(s).reduce((n, f) => n + f.boden * ha(f), 0) / flaeche(s);

/** Fester Stellplatz je Maschine auf dem Hof. */
export function platz(s, m) {
  const reihe = s.maschinen.filter(x => fahrbar(x)).indexOf(m);
  return [HOFPLATZ.x + 0.6 + (reihe % 4) * 1.05, HOFPLATZ.y + 3.1 + Math.floor(reihe / 4) * 0.95];
}
export const typ = m => MASCHINEN[m.typ];
export const fahrbar = m => typ(m).art === 'traktor' || typ(m).art === 'drescher';
function stelleHin(s, t, zustand, art) {
  const m = { id: ++s.lfd, typ: t, zustand, art, kaputt: 0, x: 0, y: 0, rx: 1, ry: 0 };
  s.maschinen.push(m);
  if (fahrbar(m)) [m.x, m.y] = platz(s, m);
  return m;
}

// ---------------- Entscheidungen des Spielers ----------------

export function kaufe(s, t, art) { // art: neu | gebraucht | leasing
  const d = MASCHINEN[t], preis = art === 'neu' ? d.preis : art === 'gebraucht' ? d.preis * GEBRAUCHT.preis : 0;
  if (!d || s.geld < preis) return false;
  buche(s, 'Maschinenkauf', -preis);
  stelleHin(s, t, art === 'gebraucht' ? GEBRAUCHT.zustand : 100, art === 'leasing' ? 'leasing' : 'kauf');
  melde(s, `${d.n} ${art === 'leasing' ? 'geleast' : 'gekauft'}.`, 'gut');
  s.gekauft = 1; pruefeZiele(s); return true;
}
export const wert = m => m.art === 'leasing' ? 0 : Math.round(typ(m).preis * (0.2 + 0.45 * m.zustand / 100) / 100) * 100;
export const inArbeit = (s, m) => s.jobs.some(j => j.art !== 'heim' && (j.m === m.id || j.g === m.id));
export function verkaufeMaschine(s, id) {
  const m = s.maschinen.find(x => x.id === id);
  if (!m || inArbeit(s, m)) return false;
  s.jobs = s.jobs.filter(j => j.m !== id);
  buche(s, 'Maschinenverkauf', wert(m)); s.maschinen = s.maschinen.filter(x => x !== m);
  melde(s, `${typ(m).n} ${m.art === 'leasing' ? 'zurückgegeben' : 'verkauft'}.`); return true;
}
export const bauStufe = (s, k) => GEBAEUDE[k].stufen[s.gebaeude[k]] || null;
export const bauWert = (s, k) => s.gebaeude[k] ? GEBAEUDE[k].stufen[s.gebaeude[k] - 1].wert : 0;
export function baue(s, k) {
  const st = bauStufe(s, k);
  if (!st || s.geld < st.preis) return false;
  buche(s, 'Gebäude', -st.preis); s.gebaeude[k]++;
  melde(s, `${GEBAEUDE[k].n}: ${st.t} fertig.`, 'gut'); pruefeZiele(s); return true;
}
export const abstand = f => ha(f) * SPIEL.abstandHa;
export const landPreis = f => ha(f) * SPIEL.kaufHa;
export function nimmFeld(s, id, art) { // art: pacht | kauf
  const f = feld(s, id);
  if (f.besitz === 'kauf' || (f.besitz === 'pacht' && art === 'pacht')) return false;
  if (art === 'kauf') { if (s.geld < landPreis(f)) return false; buche(s, 'Landkauf', -landPreis(f)); }
  else { if (s.geld < abstand(f)) return false; buche(s, 'Pachtabstand', -abstand(f)); }
  if (!f.besitz) { f.stufe = 'stoppel'; f.frucht = null; f.erledigt = 0; f.offen = null; f.fi = 0; waehleFrucht(s, f); }
  f.besitz = art; melde(s, `${FELD[id].n} (${ha(f)} ha) ${art === 'kauf' ? 'gekauft' : 'gepachtet'}.`, 'gut'); pruefeZiele(s); return true;
}
export function kuendige(s, id) {
  const f = feld(s, id);
  if (f.besitz !== 'pacht' || f.stufe === 'wachsen' || f.stufe === 'reif' || s.jobs.some(j => j.feld === id)) return false;
  f.besitz = null; f.frucht = null; f.stufe = 'stoppel'; f.offen = null; melde(s, `Pacht für ${FELD[id].n} beendet.`); return true;
}
export function setzeFolge(s, id, folge) {
  const f = feld(s, id); f.folge = folge.filter(k => FRUECHTE[k]).slice(0, 4);
  if (!f.folge.length) f.folge = ['weizen'];
  f.fi = 0;
  if (f.stufe === 'stoppel' || f.stufe === 'bereit') { if (!s.jobs.some(j => j.feld === id && j.art === 'saat')) waehleFrucht(s, f); }
  else { const i = f.folge.indexOf(f.frucht); f.fi = i >= 0 ? i : f.folge.length - 1; } // laufende Frucht bleibt stehen, danach geht es in der neuen Folge weiter
}
export function setzeLeute(s, d) { const n = klemm(s.leute + d, 2, SPIEL.maxLeute); if (n === s.leute) return false; s.leute = n; return true; }
export function tilge(s, betrag) { const b = Math.min(betrag, s.kredit, s.geld); if (b <= 0) return false; s.kredit -= b; s.geld -= b; pruefeZiele(s); return true; }
export const kreditRahmen = s => Math.max(0, 150000 + eigene(s).filter(f => f.besitz === 'kauf').length * 25000 - s.kredit);
export function leihe(s, betrag) { if (kreditRahmen(s) < betrag) return false; s.kredit += betrag; s.geld += betrag; return true; }

// ---------------- Fruchtfolge ----------------

const wartezeit = (k, t) => { const c = FRUECHTE[k], d = jahrTag(t); return d >= c.a && d <= c.b - 4 ? 0 : jahrTag(c.a - d); };
/** Legt die nächste Frucht fest. Passt das Zeitfenster nicht mehr, springt eine Zwischenlösung ein statt eines verlorenen Jahres. */
function waehleFrucht(s, f) {
  let k = f.folge[f.fi % f.folge.length];
  if (wartezeit(k, s.t) > 290) k = ['bohne', 'weizen', 'klee'].reduce((a, b) => wartezeit(b, s.t) < wartezeit(a, s.t) ? b : a);
  f.frucht = k;
}
const naechsterSchnitt = (t, ab) => { let j = Math.floor(t / 360); for (;;) { for (const d of FRUECHTE.klee.schnitte) if (j * 360 + d >= ab) return j * 360 + d; j++; } };
const dauer = f => f.folge.every(k => k === 'klee');
function feldFertig(s, f) { f.vor.unshift(f.frucht); f.vor.length = Math.min(f.vor.length, 3); f.stufe = 'stoppel'; f.abgeerntet = s.t; f.erledigt = 0; f.summe = 0; f.fi = (f.fi + 1) % f.folge.length; waehleFrucht(s, f); }

/** Wachstum 0..1 */
export function wuchs(s, f) {
  if (f.stufe === 'reif') return 1;
  if (f.stufe !== 'wachsen') return 0;
  if (f.frucht === 'klee') { const von = Math.max(f.saat, f.letzterSchnitt || 0); return klemm((s.t - von) / Math.max(20, f.schnitt - von), 0.03, 1); }
  return klemm((s.t - f.saat) / (f.reif - f.saat), 0, 1);
}
export function folgeFaktor(f) {
  let v = 1; if (f.vor[0] === f.frucht) v *= 0.84;
  if (f.frucht === 'raps' && f.vor.slice(0, 2).includes('raps')) v *= 0.9;
  return v;
}
export const bodenFaktor = f => 0.55 + 0.45 * f.boden / 70;

/** Welche Arbeit braucht das Feld jetzt? */
export function offeneArbeit(s, f) {
  if (!f.besitz || winterruhe(s)) return null;
  const d = jahrTag(s.t), c = FRUECHTE[f.frucht];
  if (f.stufe === 'stoppel') return 'boden';
  if (f.stufe === 'bereit') return d >= c.a && d <= c.b ? 'saat' : null;
  if (f.stufe === 'reif') return 'ernte';
  if (f.frucht === 'klee') return s.t >= f.schnitt ? 'mahd' : null;
  if (!f.geduengt && c.duenger && s.t - f.saat > 25 && d >= c.dw[0] && d <= c.dw[1]) return 'duengen';
  if (!f.gepflegt && c.pf && s.t - f.saat > 25 && d >= c.pf[0] && d <= c.pf[1]) return 'pflege';
  return null;
}

// ---------------- Arbeit verteilen ----------------

const arbeiten = s => s.jobs.filter(j => !j.lohn && j.art !== 'heim');
export const freieLeute = s => s.leute - arbeiten(s).length;
const frei = (s, m) => m.kaputt <= s.t && !inArbeit(s, m);

/** Bestes freies Gespann für einen Arbeitsgang; sonst der Grund, warum es nicht geht. */
function gespann(s, art) {
  const ger = ARBEIT[art].ger, alle = s.maschinen.filter(m => typ(m).art === ger);
  if (!alle.length) return { grund: ger };
  const fr = alle.filter(m => frei(s, m)).sort((a, b) => typ(b).leistung - typ(a).leistung);
  if (!fr.length) return { grund: ger };
  if (ger === 'drescher') return { m: fr[0], leistung: typ(fr[0]).leistung };
  const tr = s.maschinen.filter(m => typ(m).art === 'traktor' && frei(s, m)).sort((a, b) => typ(a).ps - typ(b).ps);
  if (!tr.length) return { grund: 'traktor' };
  for (const g of fr) { const t = tr.find(m => typ(m).ps >= typ(g).ps); if (t) return { m: t, g, leistung: typ(g).leistung }; }
  return { grund: 'ps' };
}
function rang(s, f, art) {
  const d = jahrTag(s.t), c = FRUECHTE[f.frucht];
  return (f.zuerst ? 1000 : 0) + (art === 'ernte' ? 100 : art === 'saat' ? 90 + (30 - Math.min(30, c.b - d)) : art === 'mahd' ? 70 : art === 'duengen' || art === 'pflege' ? 60 : 40 + (30 - Math.min(30, wartezeit(f.frucht, s.t)))) + Math.min(20, s.t - f.seit);
}
function starte(s, f, art, g, lohn) {
  const ziel = SPUR[f.id][Math.min(Math.floor(f.erledigt), ha(f) - 1)];
  const j = { nr: ++s.lfd, art, feld: f.id, m: g.m?.id || 0, g: g.g?.id || 0, leistung: g.leistung, lohn, phase: 'hin', x: RAND[0], y: RAND[1], rx: 0, ry: -1 };
  if (g.m) { s.jobs = s.jobs.filter(x => !(x.art === 'heim' && x.m === g.m.id)); j.x = g.m.x; j.y = g.m.y; j.rx = g.m.rx; j.ry = g.m.ry; }
  j.pfad = weg(j.x, j.y, ziel[0], ziel[1]);
  if (art === 'saat') { buche(s, 'Saatgut und Pflanzenschutz', -FRUECHTE[f.frucht].kosten * ha(f)); f.verspaetet = Math.max(0, jahrTag(s.t) - FRUECHTE[f.frucht].b + 25); }
  if (art === 'duengen') buche(s, 'Dünger', -FRUECHTE[f.frucht].duenger * ha(f));
  s.jobs.push(j);
}
function verteile(s, dt) {
  const offen = [];
  for (const f of s.felder) {
    if (s.jobs.some(j => j.feld === f.id && j.art !== 'heim')) continue;
    const a = offeneArbeit(s, f);
    if (a !== f.offen) { f.offen = a; f.seit = s.t; }
    if (a && !(ARBEIT[a].trocken && s.regen)) offen.push([rang(s, f, a), f, a]);
  }
  offen.sort((a, b) => b[0] - a[0]);
  for (const [, f, art] of offen) {
    const g = gespann(s, art), wartet = s.t - f.seit;
    if (g.m && freieLeute(s) > 0) { starte(s, f, art, g, false); continue; }
    const grund = g.m ? 'leute' : g.grund, geld = ARBEIT[art].ger === 'drescher' ? s.lohn.ernte : s.lohn.rest;
    if (wartet > 5) s.stau[grund] = (s.stau[grund] || 0) + dt;
    if (geld && wartet >= (art === 'ernte' ? LOHN.warteErnte : LOHN.warteRest) && s.jobs.filter(j => j.lohn && j.art !== 'heim').length < LOHN.max) starte(s, f, art, { leistung: LOHN.leistung }, true);
  }
}
function fahre(j, dt) { // folgt j.pfad; true = angekommen
  let r = SPIEL.fahrTempo * dt;
  while (r > 0 && j.pfad.length) {
    const [zx, zy] = j.pfad[0], dx = zx - j.x, dy = zy - j.y, e = Math.hypot(dx, dy);
    if (e > 0.01) { if (Math.abs(dx) > Math.abs(dy)) { j.rx = Math.sign(dx); j.ry = 0; } else { j.rx = 0; j.ry = Math.sign(dy); } }
    if (e <= r) { j.x = zx; j.y = zy; j.pfad.shift(); r -= e; } else { j.x += dx / e * r; j.y += dy / e * r; r = 0; }
  }
  return !j.pfad.length;
}
const verschleiss = (s, m, h) => { if (m && m.art !== 'x') m.zustand = Math.max(5, m.zustand - h * (typ(m).art === 'drescher' ? 0.07 : 0.045) * (s.gebaeude.werkstatt ? 0.5 : 1)); };

function arbeite(s, j, dt) {
  const m = s.maschinen.find(x => x.id === j.m), g = s.maschinen.find(x => x.id === j.g);
  if (j.art === 'heim') { const an = fahre(j, dt); if (m) { m.x = j.x; m.y = j.y; m.rx = j.rx; m.ry = j.ry; } if (an) { j.weg = 1; if (m) { m.rx = 1; m.ry = 0; } } return; }
  const f = feld(s, j.feld), spur = SPUR[f.id], n = spur.length;
  j.steht = false;
  if (m && m.kaputt > s.t) { j.steht = true; return; }
  if (j.phase === 'hin') { if (fahre(j, dt)) j.phase = 'arbeit'; if (m) { m.x = j.x; m.y = j.y; } return; }
  if (ARBEIT[j.art].trocken && s.regen) { j.steht = true; return; }
  if (m && zufall(s) < dt * 0.02 * Math.max(0, 50 - Math.min(m.zustand, g ? g.zustand : 100)) / 50) {
    const k = Math.round(typ(m).preis * 0.012 / 50) * 50; m.kaputt = s.t + (s.gebaeude.werkstatt ? 2 : 4);
    buche(s, 'Reparatur', -k); melde(s, `${typ(m).n} steht kurz: Reparatur für ${euro(k)}.`, 'warn'); return;
  }
  const h = Math.min(j.leistung * dt, n - f.erledigt);
  if (j.art === 'ernte') f.summe += h * (1 - klemm((s.t - f.reif - SPIEL.kulanz) * SPIEL.verlustTag, 0, 0.4));
  f.erledigt += h; verschleiss(s, m, h); verschleiss(s, g, h);
  if (j.lohn) buche(s, 'Lohnunternehmer', -h * ARBEIT[j.art].lohn); else buche(s, 'Diesel', -h * SPIEL.diesel);
  const p = Math.min(f.erledigt, n - 1), i = Math.floor(p), a = spur[i], b = spur[Math.min(i + 1, n - 1)], r = p - i;
  j.x = a[0] + (b[0] - a[0]) * r; j.y = a[1] + (b[1] - a[1]) * r;
  if (b !== a) { j.rx = b[0] - a[0]; j.ry = b[1] - a[1]; }
  if (m) { m.x = j.x; m.y = j.y; m.rx = j.rx; m.ry = j.ry; }
  if (f.erledigt >= n - 1e-6) { fertig(s, f, j); j.weg = 1; heim(s, j, m); }
}
function heim(s, j, m) {
  const z = m ? platz(s, m) : RAND, p = m ? [...weg(j.x, j.y, TOR[0], TOR[1]), z] : weg(j.x, j.y, z[0], z[1]);
  s.jobs.push({ nr: ++s.lfd, art: 'heim', von: j.art, m: j.m, g: j.g, lohn: j.lohn, pfad: p, x: j.x, y: j.y, rx: j.rx, ry: j.ry });
}
function fertig(s, f, j) {
  const c = FRUECHTE[f.frucht], n = ha(f); f.erledigt = 0; f.offen = null; f.zuerst = false;
  if (j.art === 'boden') f.stufe = 'bereit';
  else if (j.art === 'saat') {
    f.stufe = 'wachsen'; f.saat = s.t; f.geduengt = false; f.gepflegt = false; f.letzterSchnitt = 0;
    if (f.frucht === 'klee') f.schnitt = naechsterSchnitt(s.t, s.t + 45);
    else { f.reif = Math.floor(s.t / 360) * 360 + c.reif; if (f.reif < s.t + 40) f.reif += 360; }
  } else if (j.art === 'duengen') f.geduengt = true;
  else if (j.art === 'pflege') f.gepflegt = true;
  else if (j.art === 'mahd') {
    const t = n * c.ertrag * bodenFaktor(f) * s.jahrgang; s.lager.klee += t; f.letzterSchnitt = s.t;
    const alt = Math.floor(s.t / 360); f.schnitt = naechsterSchnitt(s.t, s.t + 40);
    melde(s, `${FELD[f.id].n}: ${Math.round(t)} t Futter geborgen.`, 'gut');
    if (Math.floor(f.schnitt / 360) > alt) { f.boden = klemm(f.boden + c.boden, 30, 100); if (!dauer(f)) feldFertig(s, f); }
    verkaufeFutter(s);
  } else if (j.art === 'ernte') {
    const t = f.summe * c.ertrag * bodenFaktor(f) * folgeFaktor(f) * (f.geduengt || !c.duenger ? 1 : SPIEL.ohneDuenger) * (f.gepflegt || !c.pf ? 1 : SPIEL.ohnePflege) * (1 - Math.min(0.2, (f.verspaetet || 0) * 0.006)) * s.jahrgang;
    f.letzte = { frucht: f.frucht, t, ha: t / n }; s.lager[f.frucht] += t; f.boden = klemm(f.boden + c.boden, 30, 100);
    melde(s, `${FELD[f.id].n}: ${Math.round(t)} t ${c.kurz} geerntet (${(t / n).toLocaleString('de-DE', { maximumFractionDigits: 1 })} t/ha).`, 'gut');
    s.geerntet = 1; feldFertig(s, f); verkaufeErnte(s); pruefeZiele(s);
  }
}

// ---------------- Markt ----------------

export const preis = (s, k) => FRUECHTE[k].preis * s.markt[k] * (k === 'klee' ? 1 : 1 + 0.12 * Math.cos((jahrTag(s.t) - 65) / 180 * Math.PI));
export const KORN = ['weizen', 'gerste', 'raps', 'mais', 'bohne'];
export const lagerVoll = s => KORN.reduce((n, k) => n + s.lager[k], 0);
export function verkaufe(s, k, t) { t = Math.min(t, s.lager[k]); if (t <= 0) return 0; const e = t * preis(s, k); s.lager[k] -= t; buche(s, k === 'klee' ? 'Futterverkauf' : 'Ernteverkauf', e); return e; }
export function verkaufeAlles(s) { let e = 0; for (const k of KORN) e += verkaufe(s, k, 1e9); if (e) melde(s, `Lager verkauft: ${euro(e)}.`, 'gut'); return e; }
function verkaufeErnte(s) {
  const platz = s.verkauf === 'warten' ? bauWert(s, 'lager') : 0, zuviel = lagerVoll(s) - platz;
  if (zuviel <= 0) return;
  let rest = zuviel, e = 0;
  for (const k of [...KORN].sort((a, b) => preis(s, a) - preis(s, b))) { const t = Math.min(rest, s.lager[k]); e += verkaufe(s, k, t); rest -= t; }
  if (e > 0) melde(s, `Ernte verkauft: ${euro(e)}.`, 'gut');
}
const futterJahr = s => bauWert(s, 'stall') * KUH.futterTag * 360;
function verkaufeFutter(s) { const zuviel = s.lager.klee - futterJahr(s) * 1.2; if (zuviel > 0) verkaufe(s, 'klee', zuviel); }

// ---------------- Monat und Jahr ----------------

export const lohnkosten = s => Math.max(0, s.leute - 2) * SPIEL.lohn;
export const leasingkosten = s => s.maschinen.reduce((n, m) => n + (m.art === 'leasing' ? typ(m).preis * SPIEL.leasing : 0), 0);
export const pachtkosten = s => s.felder.reduce((n, f) => n + (f.besitz === 'pacht' ? ha(f) * SPIEL.pachtHa / 12 : 0), 0);
export const fixkosten = s => SPIEL.haushalt + lohnkosten(s) + leasingkosten(s) + pachtkosten(s) + s.kredit * SPIEL.zins / 12 + Math.min(s.tilgung, s.kredit);

function neuerMonat(s) {
  const m = monat(s);
  buche(s, 'Privat', -SPIEL.haushalt); buche(s, 'Löhne', -lohnkosten(s)); buche(s, 'Leasing', -leasingkosten(s)); buche(s, 'Pacht', -pachtkosten(s));
  buche(s, 'Zinsen', -s.kredit * SPIEL.zins / 12);
  if (s.geld > s.tilgung && s.kredit > 0) { const b = Math.min(s.tilgung, s.kredit); s.kredit -= b; s.geld -= b; }
  const kuehe = bauWert(s, 'stall');
  if (kuehe) {
    buche(s, 'Milch', kuehe * KUH.milchTag * 30); buche(s, 'Tierpflege', -kuehe * KUH.pflege);
    const braucht = kuehe * KUH.futterTag * 30, hat = Math.min(braucht, s.lager.klee); s.lager.klee -= hat;
    buche(s, 'Futterzukauf', -(braucht - hat) * KUH.futterPreis);
  }
  buche(s, 'Solarstrom', bauWert(s, 'solar') * (1 - 0.75 * Math.cos((m + 0.5) / 6 * Math.PI)));
  for (const k in s.markt) s.markt[k] = klemm(s.markt[k] + (1 - s.markt[k]) * 0.12 + (zufall(s) - 0.5) * 0.11, 0.72, 1.35);
  for (const k in s.stau) s.stau[k] *= 0.88;
  if (m === 11) buche(s, 'Flächenprämie', flaeche(s) * SPIEL.praemie);
  if (m === 2 && s.verkauf === 'warten') verkaufeAlles(s);
  if (m === 1) { // Winterwartung
    let k = 0; for (const x of s.maschinen) if (x.zustand < 90) { k += typ(x).preis * 0.018; x.zustand = Math.min(90, x.zustand + 22); }
    buche(s, 'Wartung', -k); if (k) melde(s, `Winterwartung erledigt: ${euro(k)}.`);
    for (const f of eigene(s)) f.boden = klemm(f.boden + Math.max(0, 60 - f.boden) * SPIEL.erholung + (kuehe ? KUH.mist : 0), 30, 100);
  }
  if (m === 0) {
    const sum = o => Object.values(o).reduce((a, b) => a + b, 0), e = { jahr: jahr(s) - 1, ein: s.bilanz.ein, aus: s.bilanz.aus, plus: sum(s.bilanz.ein) - sum(s.bilanz.aus), flaeche: flaeche(s), geld: s.geld, kredit: s.kredit };
    s.jahre.unshift(e); s.jahre.length = Math.min(s.jahre.length, 30); s.bilanz = leereBilanz(); s.jahrgang = 0.9 + zufall(s) * 0.2;
    melde(s, `Jahr ${e.jahr} abgeschlossen: ${e.plus >= 0 ? 'Überschuss' : 'Minus'} ${euro(Math.abs(e.plus))}.`, e.plus >= 0 ? 'gut' : '');
  }
  if (s.geld < SPIEL.dispo) { s.kredit += SPIEL.stundung; s.geld += SPIEL.stundung; melde(s, `Die Bank hilft aus: ${euro(SPIEL.stundung)} mehr Kredit. Kein Grund zur Sorge.`, 'warn'); }
  pruefeZiele(s);
}
const erreicht = {
  ernte: s => s.geerntet, 'gerät': s => s.gekauft, ha60: s => flaeche(s) >= 60, ha120: s => flaeche(s) >= 120, alles: s => s.felder.every(f => f.besitz),
  dresch: s => s.maschinen.some(m => typ(m).art === 'drescher'), gebaeude: s => Object.values(s.gebaeude).filter(Boolean).length >= 3,
  schuldenfrei: s => s.kredit <= 0, boden: s => bodenSchnitt(s) >= 75,
};
export function pruefeZiele(s) {
  for (const z of ZIELE) if (!s.ziele[z.id] && erreicht[z.id](s)) { s.ziele[z.id] = Math.floor(s.t); buche(s, 'Zielprämie', z.geld); melde(s, `Ziel erreicht: ${z.n}. ${euro(z.geld)} Prämie.`, 'ziel'); }
}

// ---------------- Beratung ----------------

/** Eine einzige, ruhige Empfehlung: Wo hakt es gerade am meisten? */
export function rat(s) {
  const [k, v] = Object.entries(s.stau).sort((a, b) => b[1] - a[1])[0] || ['', 0];
  const text = {
    leute: ['Felder warten auf freie Hände.', 'Stell jemanden ein.', 'hof'],
    traktor: ['Alle Traktoren sind unterwegs, während Felder warten.', 'Ein weiterer Traktor würde helfen.', 'maschinen'],
    ps: ['Deinen freien Traktoren fehlt Kraft für das vorhandene Gerät.', 'Ein stärkerer Traktor löst das.', 'maschinen'],
    grubber: ['Die Bodenbearbeitung kommt nicht hinterher.', 'Schau dir einen größeren Grubber an.', 'maschinen'],
    saat: ['Beim Säen stauen sich die Felder.', 'Eine breitere Sämaschine schafft mehr am Tag.', 'maschinen'],
    streuer: ['Felder warten auf Dünger.', 'Ein zweiter oder größerer Streuer hilft.', 'maschinen'],
    maeher: ['Kleegras wartet auf die Ernte.', 'Du brauchst einen Ladewagen oder den Lohnunternehmer.', 'maschinen'],
    drescher: ['Reifes Getreide wartet auf den Lohnunternehmer.', 'Ein eigener Mähdrescher ist schneller da. Er lohnt sich mit wachsender Fläche.', 'maschinen'],
  };
  if (v > 14 && text[k]) return text[k];
  if (bodenSchnitt(s) < 52) return ['Deine Böden sind müde.', 'Bohnen oder Kleegras in der Fruchtfolge bauen sie wieder auf.', 'felder'];
  if (s.geld > 60000 && flaeche(s) < 217) return ['Du hast Luft auf dem Konto.', 'Ein Nachbarfeld zu pachten bringt mehr Ernte.', 'felder'];
  if (s.gebaeude.lager && s.verkauf === 'sofort') return ['Dein Lager steht leer.', 'Stell den Verkauf im Büro auf „Einlagern“.', 'buero'];
  return ['Der Hof läuft rund.', 'Lehn dich zurück und schau zu.', ''];
}
export function status(s, f) {
  const j = s.jobs.find(x => x.feld === f.id && x.art !== 'heim');
  if (!f.besitz) return 'nicht in deiner Hand';
  const c = FRUECHTE[f.frucht];
  if (j) return `${ARBEIT[j.art].n}${j.art === 'saat' ? ' · ' + c.kurz : ''}${j.lohn ? ' (Lohnunternehmer)' : ''}${j.phase === 'hin' ? ' – Anfahrt' : j.steht ? (s.regen && ARBEIT[j.art].trocken ? ' – Pause, es regnet' : ' – Pause') : ''}`;
  if (f.stufe === 'stoppel') return `abgeerntet, danach ${c.kurz}`;
  if (f.stufe === 'bereit') { const w = wartezeit(f.frucht, s.t); return w ? `vorbereitet, ${c.kurz} ab ${MONATE[Math.floor(c.a / 30)]}` : `wartet auf Aussaat · ${c.kurz}`; }
  if (f.stufe === 'reif') return s.regen ? `${c.kurz} reif, wartet auf trockenes Wetter` : `${c.kurz} reif, wartet auf Drescher`;
  if (f.frucht === 'klee') return s.t >= f.schnitt ? 'Kleegras wartet auf den Schnitt' : 'Kleegras wächst';
  return `${c.kurz} wächst`;
}

// ---------------- Zeit ----------------

/** Ein Schritt von dt Tagen (höchstens ein halber Tag). */
export function schritt(s, dt) {
  const m0 = Math.floor(s.t / 30);
  s.t += dt;
  if (s.t >= s.wetterBis) { s.regen = s.regen ? 0 : 1; s.wetterBis = s.t + (s.regen ? 1 + zufall(s) * 3 : 4 + zufall(s) * 11); }
  for (const f of s.felder) {
    if (!f.besitz) continue;
    if (f.stufe === 'wachsen' && f.frucht !== 'klee' && s.t >= f.reif) { f.stufe = 'reif'; f.summe = 0; f.erledigt = 0; s.jobs = s.jobs.filter(j => !(j.feld === f.id && (j.art === 'duengen' || j.art === 'pflege'))); }
    if (f.stufe === 'bereit' && f.erledigt === 0 && !s.jobs.some(j => j.feld === f.id) && jahrTag(s.t) > FRUECHTE[f.frucht].b && wartezeit(f.frucht, s.t) > 290) waehleFrucht(s, f);
  }
  for (const j of [...s.jobs]) arbeite(s, j, dt);
  s.jobs = s.jobs.filter(j => !j.weg);
  s.naechsteVerteilung -= dt;
  if (s.naechsteVerteilung <= 0) { verteile(s, 0.5); s.naechsteVerteilung = 0.5; }
  if (Math.floor(s.t / 30) !== m0) neuerMonat(s);
}
export function vergehe(s, tage) { while (tage > 1e-6) { const d = Math.min(0.25, tage); schritt(s, d); tage -= d; } }

/** Nachholen nach einer Pause. Gibt eine Zusammenfassung zurück. */
export function nachholen(s, sekunden) {
  const tage = Math.min(SPIEL.offlineTage, sekunden / SPIEL.sekProTag);
  if (tage < 5) return null;
  const g = s.geld, k = s.kredit; vergehe(s, tage);
  return { tage: Math.round(tage), geld: s.geld - g, kredit: s.kredit - k };
}
export function lade(roh) { return roh && typeof roh === 'object' && roh.v === VERSION && Array.isArray(roh.felder) ? roh : null; }
