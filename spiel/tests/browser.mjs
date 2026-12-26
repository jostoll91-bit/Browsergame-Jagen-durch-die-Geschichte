// Browsertest (nicht Teil von `npm test`): prüft fünf Bildschirmgrößen auf Überläufe, die Pause bei
// verdeckter Karte, die Zurück-Taste und den geführten ersten Tag.
// Aufruf: erst `npm run build`, dann `npm run test:browser`. Braucht ein installiertes Chrome/Chromium
// (Pfad über CHROME=…, Vorgabe /usr/bin/google-chrome).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';

const DIST = new URL('../dist/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    const datei = p.endsWith('/') ? p + 'index.html' : p, body = await readFile(join(DIST, datei));
    res.writeHead(200, { 'content-type': TYPES[extname(datei)] || 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const URL0 = `http://localhost:${server.address().port}/#debug`;

const GROESSEN = [
  { name: 'PC', w: 1280, h: 800, touch: false },
  { name: 'mittel', w: 760, h: 900, touch: true },
  { name: 'Handy 390', w: 390, h: 844, touch: true },
  { name: 'Handy 360', w: 360, h: 740, touch: true },
  { name: 'Handy quer', w: 800, h: 380, touch: true },
];

// Spielstand mit möglichst viel Inhalt in jedem Reiter
const FUELLEN = `(() => { const s = __G.s; s.ep = 2; s.mu = 37; s.wi = 14; s.tech.gerberei = 1; s.tech.lockrufe = 1;
  s.inv.fleisch = [100, 200]; s.inv.fell = 2; s.inv.pelz = 1; s.inv.rauch = 4; s.arrows = 2; s.inv.federn = 3;
  s.smoke = [{ n: 3, p: 0.4 }]; s.queue = [{ sp: 'hirsch', age: 0, m: 0, p: 0.3 }]; s.speed = 1; })()`;

const UEBERLAUF = `(() => { const out = [];
  for (const el of document.querySelectorAll('#panel *, #hud *, #log *, #tut *, #rat *')) {
    if (!el.offsetParent || el.closest('#tools')) continue;
    const cs = getComputedStyle(el);
    if (cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.textOverflow === 'ellipsis') continue;
    if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2) out.push((el.id || el.className || el.tagName) + ' läuft über');
    if (el.getBoundingClientRect().right > innerWidth + 1) out.push((el.id || el.className || el.tagName) + ' ragt über den Rand');
  }
  return [...new Set(out)].slice(0, 6); })()`;

const fehler = [];
const pruefe = (ok, text) => { if (!ok) fehler.push(text); console.log((ok ? '  ✓ ' : '  ✗ ') + text); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });

for (const g of GROESSEN) {
  console.log(`${g.name} (${g.w}×${g.h})`);
  const ctx = await browser.newContext({ viewport: { width: g.w, height: g.h }, hasTouch: g.touch });
  const pg = await ctx.newPage(), jsFehler = [];
  pg.on('pageerror', e => jsFehler.push(String(e)));
  await pg.goto(URL0); await pg.waitForTimeout(800);
  await pg.click('text=Ohne Anleitung'); await pg.waitForTimeout(400);
  await pg.evaluate(FUELLEN); await pg.waitForTimeout(300);
  const mobil = await pg.isVisible('#bM');
  if (mobil) { await pg.click('#bM'); await pg.waitForTimeout(350); }
  for (const tab of ['lager', 'revier', 'forschung', 'ziele']) {
    await pg.click(`#tabs button[data-a="tab:${tab}"]`); await pg.waitForTimeout(200);
    for (const sub of tab === 'ziele' ? ['ziele', 'bestenliste', 'spiel'] : [null]) {
      if (sub) { await pg.click(`.sub button[data-a="sub:${sub}"]`); await pg.waitForTimeout(200); }
      const ue = await pg.evaluate(UEBERLAUF);
      pruefe(!ue.length, `Reiter ${tab}${sub ? ' / ' + sub : ''} ohne Überlauf${ue.length ? ': ' + ue.join(', ') : ''}`);
    }
  }
  const verdeckt = await pg.evaluate("document.body.classList.contains('verdeckt')");
  if (verdeckt) {
    const t0 = await pg.evaluate('__G.s.tm'); await pg.waitForTimeout(1000);
    pruefe((await pg.evaluate('__G.s.tm')) === t0, 'Spielzeit steht, solange das Menü die Karte verdeckt');
  }
  if (mobil) {
    await pg.goBack(); await pg.waitForTimeout(300);
    pruefe(pg.url().endsWith('#debug') && !(await pg.evaluate("document.getElementById('panel').classList.contains('open')")), 'Zurück-Taste schließt nur das Menü');
    const t0 = await pg.evaluate('__G.s.tm'); await pg.waitForTimeout(1000);
    pruefe((await pg.evaluate('__G.s.tm')) > t0, 'Spielzeit läuft nach dem Schließen weiter');
  }
  const ue = await pg.evaluate(UEBERLAUF);
  pruefe(!ue.length, `Karte mit Rat/Zielkarte ohne Überlauf${ue.length ? ': ' + ue.join(', ') : ''}`);
  pruefe((await pg.locator('#rat').count()) === 1, 'höchstens eine Karte (Rat oder Ziel) auf dem Spielfeld');

  // Geführter erster Tag: Schritte über den Spielstand erfüllen, das Verkaufen echt anklicken
  if (g.name === 'PC' || g.name === 'Handy 390') {
    await pg.goto(URL0); await pg.waitForTimeout(600);
    await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.waitForTimeout(800);
    await pg.click('button[data-a="newgo:1"]'); await pg.waitForTimeout(500);
    for (let i = 0; i < 40; i++) {
      const st = await pg.evaluate('__G.s.tut');
      if (st < 0) break;
      const box = await pg.isVisible('#tut');
      if (!box) { await pg.waitForTimeout(200); continue; }
      const weiter = pg.locator('#tut button[data-a="tut:next"]');
      if (await weiter.count()) { await weiter.click(); await pg.waitForTimeout(250); continue; }
      if (st === 6) { // Verkaufen im Reiter Lager (öffnet sich selbst)
        const knopf = pg.locator('#pbody .sell:not([disabled])').first();
        await knopf.scrollIntoViewIfNeeded(); await knopf.click({ trial: false }); await pg.waitForTimeout(300); continue;
      }
      await pg.evaluate(`(() => { const s = __G.s, st = s.tut;
        if (st === 0) { s.h.x += 3; }
        if (st === 2) { s.killed.schwein = 1; }
        if (st === 3) { s.carry = [{ sp: 'schwein', age: 0, m: 0 }]; s.carc = []; }
        if (st === 4) { s.queue.push({ sp: 'schwein', age: 0, m: 0, p: 0 }); s.carry = []; }
        if (st === 5) { s.queue = []; s.inv.fleisch.push(0, 0); s.inv.fell++; }
      })()`);
      await pg.waitForTimeout(350);
    }
    pruefe((await pg.evaluate('__G.s.tut')) === -1, 'geführter erster Tag läuft bis zum Ende');
  }
  pruefe(!jsFehler.length, `keine JavaScript-Fehler${jsFehler.length ? ': ' + jsFehler[0] : ''}`);
  await ctx.close();
}
await browser.close(); server.close();
console.log(fehler.length ? `\n${fehler.length} Fehler.` : '\nAlles in Ordnung.');
process.exit(fehler.length ? 1 : 0);
