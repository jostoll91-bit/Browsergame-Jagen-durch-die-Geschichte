// npm run sim -- [Durchläufe] [Jahre]
import * as K from '../src/kern.js';
import { spiele } from './bot.js';
const n = +(process.argv[2] || 6), jahre = +(process.argv[3] || 15), med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
for (const stil of ['nichts', 'ruhig', 'fleissig']) {
  const l = Array.from({ length: n }, (_, i) => spiele(100 + i, stil, jahre));
  console.log(`\n## ${stil} (${n} Durchläufe)\nJahr: Geld T€ / Kredit T€ / ha / Boden / Maschinen`);
  for (let j = 0; j < jahre - 1; j++) if (j < 5 || j % 3 === 2) console.log(`${j + 2}: ` + [0, 1, 2, 3, 4].map(k => med(l.map(r => r.verlauf[j][k]))).join(' / '));
  const z = {}; for (const r of l) for (const [k, t] of Object.entries(r.s.ziele)) (z[k] ||= []).push(Math.floor(t / 360) + 1);
  console.log('Ziele (Median-Jahr, Anteil):', Object.entries(z).map(([k, a]) => `${k} J${med(a)} ${a.length}/${n}`).join(' · '));
  const b = l[0].s.jahre[0]; console.log('Letzte Bilanz:', JSON.stringify(b, (k, v) => typeof v === 'number' ? Math.round(v) : v));
  console.log('Käufe:', l[0].kaeufe.map(k => k.join(':')).join(' '));
}
