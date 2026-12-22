// Kleiner lokaler Server zum Ausprobieren: npm start, dann http://localhost:4173 öffnen.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const ORT = import.meta.dirname, ART = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const port = +(process.env.PORT || 4173);
createServer(async (q, a) => {
  const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)), datei = join(ORT, p.endsWith('/') ? p + 'index.html' : p);
  try { if (!datei.startsWith(ORT)) throw 0; const d = await readFile(datei); a.writeHead(200, { 'content-type': (ART[extname(datei)] || 'text/plain') + '; charset=utf-8', 'cache-control': 'no-store' }); a.end(d); }
  catch { a.writeHead(404); a.end('nicht gefunden'); }
}).listen(port, '127.0.0.1', () => console.log('Hofspiel läuft: http://localhost:' + port));
