// Simulation starten: npm run sim -- [Anzahl Durchläufe] [normal|schnell] [max. Tage]
declare const process: { argv: string[]; env: Record<string, string | undefined> };
// Gibt je Epoche die Spieltage, Einnahmequellen und Forschungskäufe aus.
import { EP, GOODS, TECH } from '../src/core/data';
import { MENSCH, runBot, type RunReport, type Strategie } from './bot';

const n = +(process.argv[2] || 5), strat = (process.argv[3] || 'normal') as Strategie, max = +(process.argv[4] || 200);
// Probeweise Kosten skalieren, ohne die JSON-Dateien zu ändern: SKAL="2,2,2,1.5" (Faktor je Epoche 1–4
// auf Epochensprung und Forschungskosten). Nur für Experimente; Ergebnis danach in die JSON-Dateien übertragen.
const skal = (process.env.SKAL || '').split(',').filter(Boolean).map(Number);
skal.forEach((f, i) => {
  const ep = i + 1;
  if (EP[ep].next) EP[ep].next!.cost = Math.round(EP[ep].next!.cost * f);
  for (const t of TECH[ep]) t.m = Math.round(t.m * f);
});
if (skal.length) console.log('Skalierung:', skal.join(' / '));
// Spielerstärke: MENSCH="Sichtweite,Reaktionszeit" (Standard 13 Felder, 1 s)
if (process.env.MENSCH) { const [a, b] = process.env.MENSCH.split(',').map(Number); MENSCH.sicht = a; MENSCH.reaktion = b; console.log('Spieler:', MENSCH); }
// Spielart: MODUS=kurz für das schnelle Spiel (Standard: lang)
const modus = process.env.MODUS === 'kurz' ? 'kurz' : 'lang';
console.log('Spielart:', modus);
const runs: RunReport[] = [];
const t0 = Date.now();
for (let i = 0; i < n; i++) {
  const r = runBot(1000 + i, strat, max, 0.1, modus);
  runs.push(r);
  console.log(`Durchlauf ${i + 1}: ${r.epochen.map(e => `E${e.ep} ${e.tage ?? '–'}`).join(' · ')} | Heute an Tag ${r.heute ?? '–'}, Meister ${r.meister ?? '–'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) / 2)] : NaN; };
console.log(`\n## Ergebnis (${n} Durchläufe, Strategie „${strat}“)\n`);
console.log('| Epoche | Tage (Median) | min–max | Einnahmen/Tag | Angriffe | Schüsse/Tag | verdorben |');
console.log('|---|---|---|---|---|---|---|');
for (let ep = 1; ep <= 5; ep++) {
  const es = runs.map(r => r.epochen.find(e => e.ep === ep)).filter(Boolean) as RunReport['epochen'];
  const fertig = es.filter(e => e.tage !== null).map(e => e.tage!);
  const tage = es.map(e => (e.tage ?? (runs[0].tage - e.start)) || 1);
  const sum = (f: (e: RunReport['epochen'][0]) => number) => es.reduce((v, e) => v + f(e), 0);
  const tageSum = tage.reduce((a, b) => a + b, 0) || 1;
  const ein = sum(e => Object.values(e.einnahmen).reduce((a, b) => a + b, 0));
  console.log(`| ${EP[ep].n} | ${fertig.length ? med(fertig) : '–'} (${fertig.length}/${es.length} fertig) | ${fertig.length ? Math.min(...fertig) + '–' + Math.max(...fertig) : '–'} | ${(ein / tageSum).toFixed(1)} ${EP[ep].cur} | ${sum(e => e.angriffe)} | ${(sum(e => e.schuesse) / tageSum).toFixed(1)} | ${sum(e => e.verdorben)} |`);
}
console.log('\n### Einnahmequellen je Epoche (Anteil)\n');
for (let ep = 1; ep <= 5; ep++) {
  const tot: Record<string, number> = {};
  for (const r of runs) for (const e of r.epochen) if (e.ep === ep) for (const [k, v] of Object.entries(e.einnahmen)) tot[k] = (tot[k] || 0) + v;
  const all = Object.values(tot).reduce((a, b) => a + b, 0) || 1;
  const list = Object.entries(tot).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${(GOODS as Record<string, { n: string }>)[k]?.n || k} ${Math.round(100 * v / all)} %`);
  console.log(`- **${EP[ep].n}:** ${list.join(', ') || '–'}`);
}
console.log('\n### Strecke je Epoche (Summe aller Durchläufe)\n');
for (let ep = 1; ep <= 5; ep++) {
  const tot: Record<string, number> = {};
  for (const r of runs) for (const e of r.epochen) if (e.ep === ep) for (const [k, v] of Object.entries(e.strecke)) tot[k] = (tot[k] || 0) + v;
  console.log(`- **${EP[ep].n}:** ${Object.entries(tot).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || '–'}`);
}
console.log('\n### Forschung (Median-Tag nach Epochenbeginn, Anteil der Durchläufe)\n');
for (let ep = 1; ep <= 5; ep++) {
  const parts: string[] = [];
  for (const t of TECH[ep]) {
    const days: number[] = [];
    for (const r of runs) for (const e of r.epochen) if (e.ep === ep) { const f = e.forschung.find(x => x.id === t.id); if (f) days.push(f.tag - e.start); }
    parts.push(`${t.n}${t.key ? '*' : ''}: ${days.length ? 'Tag ' + med(days) + ` (${days.length}/${runs.length})` : 'nie'}`);
  }
  console.log(`- **${EP[ep].n}:** ${parts.join(' · ')}`);
}
const heute = runs.map(r => r.heute).filter(Boolean) as number[];
const meister = runs.map(r => r.meister).filter(Boolean) as number[];
const std = runs.map(r => r.sekunden / 3600);
console.log(`\nSpielzeit bei Tempo 1× (ohne Menüs): Median ${med(std).toFixed(1)} Stunden (${Math.min(...std).toFixed(1)}–${Math.max(...std).toFixed(1)}), je Spieltag ${(med(runs.map(r => r.sekunden / r.tage)) / 60).toFixed(1)} Minuten.`);
console.log(`\nGesamt: „Heute“ erreicht in ${heute.length}/${n} Durchläufen, Median Tag ${heute.length ? med(heute) : '–'}; Meisterjäger in ${meister.length}/${n}, Median Tag ${meister.length ? med(meister) : '–'}.`);
