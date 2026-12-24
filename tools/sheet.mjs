// Лист из картинок: node tools/sheet.mjs итог.jpg столбцов высота a.jpg b.jpg ... (пути внутри shots/)
import { execFileSync } from 'node:child_process';
const [out, cols, h, ...f] = process.argv.slice(2), c = +cols;
while (f.length % c) f.push(f.at(-1));
const rows = []; for (let i = 0; i < f.length; i += c) rows.push(f.slice(i, i + c).map((_, k) => i + k));
let g = f.map((_, i) => `[${i}]scale=-2:${h},setsar=1[s${i}]`).join(';');
rows.forEach((r, j) => { g += r.length > 1 ? `;${r.map((i) => `[s${i}]`).join('')}hstack=${r.length}[r${j}]` : `;[s${r[0]}]null[r${j}]`; });
g += rows.length > 1 ? `;${rows.map((_, j) => `[r${j}]`).join('')}vstack=${rows.length}[o]` : ';[r0]null[o]';
execFileSync('ffmpeg', ['-v', 'error', '-y', ...f.flatMap((x) => ['-i', 'shots/' + x]), '-filter_complex', g, '-map', '[o]', '-q:v', '3', 'shots/' + out]);
