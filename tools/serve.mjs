// Простой сервер папки: node tools/serve.mjs film/site 5183 (для съёмки с замороженной сборки)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname, resolve, sep } from 'node:path';
const [dir = 'dist', port = '5183'] = process.argv.slice(2), root = resolve(dir), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff' };
createServer(async (q, r) => {
  let f = normalize(join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (f !== root && !f.startsWith(root + sep)) { r.writeHead(403); return r.end(); }
  if (!extname(f)) f = join(f, 'index.html');
  try { const b = await readFile(f); r.writeHead(200, { 'content-type': T[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(+port, '127.0.0.1', () => console.log('http://localhost:' + port));
