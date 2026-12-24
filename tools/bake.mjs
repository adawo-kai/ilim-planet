// Собирает все модели в один файл public/models.bin.gz (квантованные вершины).
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { defs } from '../src/models.js';
const head = {}, chunks = []; let off = 0;
const put = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength); const o = off; chunks.push(b); off += b.length; const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } return o; };
for (const [name, f] of Object.entries(defs)) {
  const t = Date.now(), m = f(), n = m.pos.length / 3;
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n * 3; i++) { mn[i % 3] = Math.min(mn[i % 3], m.pos[i]); mx[i % 3] = Math.max(mx[i % 3], m.pos[i]); }
  const q = new Uint16Array(n * 3), nr = new Int8Array(n * 3);
  for (let i = 0; i < n * 3; i++) { q[i] = Math.round(((m.pos[i] - mn[i % 3]) / (mx[i % 3] - mn[i % 3])) * 65535); nr[i] = Math.round(m.nor[i] * 127); }
  const idx = n < 65536 ? new Uint16Array(m.idx) : m.idx;
  head[name] = { n, mn, mx, p: put(q), nr: put(nr), c: put(m.col), i: put(idx), ic: idx.length, w: idx.BYTES_PER_ELEMENT };
  console.log(name.padEnd(12), String(n).padStart(6), 'вершин', String(idx.length / 3).padStart(6), 'треуг.', Date.now() - t, 'мс');
}
const j = Buffer.from(JSON.stringify(head)), pad = (4 - (j.length % 4)) % 4, h = Buffer.alloc(4); h.writeUInt32LE(j.length + pad);
const out = Buffer.concat([h, j, Buffer.alloc(pad, 32), ...chunks]);
const gz = gzipSync(out, { level: 9 }); writeFileSync('public/models.bin.gz', gz);
console.log('итого', (out.length / 1024).toFixed(0), 'КБ, gzip', (gz.length / 1024).toFixed(0), 'КБ');
