// Ролик из живой сцены, кадр за кадром.
// Проба:   node tools/film.mjs test              → shots/film.jpg (лист кадров; AT=1.5,3 — моменты)
// Кусок:   node tools/film.mjs part 0 300 2160   → film/f/00000.jpg ... (первый кадр, сколько, ширина)
// Сборка:  node tools/film.mjs join              → film/planeta_4k.mp4 и film/planeta_1080.mp4
import puppeteer from 'puppeteer-core';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync } from 'node:fs';
const [mode = 'test', from = '0', count = '300', width = '2160'] = process.argv.slice(2), FPS = 60, test = mode === 'test', w = test ? 540 : +width, h = (w * 16) / 9;
mkdirSync('film/f', { recursive: true }); mkdirSync('shots/f', { recursive: true });
if (mode === 'all') { // все куски по порядку; готовые пропускаются, упавшие повторяются
  for (let s = 0; s < 1800; s += 150) for (let k = 0; k < 4 && !existsSync(`film/part_${String(s).padStart(4, '0')}.json`); k++) try { execFileSync(process.execPath, ['tools/film.mjs', 'part', String(s), '150', from === '0' ? '2160' : from], { stdio: 'inherit' }); } catch {}
  process.exit(0);
}
if (mode === 'join') {
  const n = readdirSync('film/f').length; if (n !== 1800) { console.log('кадров', n, 'из 1800'); process.exit(1); }
  const col = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart'], src = ['-framerate', String(FPS), '-i', 'film/f/%05d.jpg', '-i', 'film/sound.wav'], snd = ['-af', 'loudnorm=I=-14:TP=-1.2:LRA=9', '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-shortest'];
  const vf = (sc) => ['-filter_threads', '2', '-vf', `${sc},scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'libx264'], run = (a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' });
  const dur = (f) => { const d = +String(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])).trim(); console.log(f, d, 'с'); if (!(Math.abs(d - 30) < 0.1)) { console.log('ДЛИНА НЕВЕРНА'); process.exit(1); } };
  if (from !== '4k') { run([...src, ...vf('scale=1080:1920:flags=lanczos'), '-preset', 'medium', '-crf', '18', '-maxrate', '12M', '-bufsize', '18M', '-threads', '6', ...snd, ...col, 'film/planeta_1080.mp4']); dur('film/planeta_1080.mp4'); }
  if (from !== '1080') { // 4K кусками по 2,5 с: целиком не помещается в память; звук берётся готовый из 1080
    const parts = []; for (let s = 0; s < 1800; s += 150) { const o = `film/v_${String(s).padStart(4, '0')}.mp4`; parts.push(o); run(['-threads', '2', '-framerate', String(FPS), '-start_number', String(s), '-i', 'film/f/%05d.jpg', '-frames:v', '150', ...vf('null'), '-preset', 'veryfast', '-crf', '19', '-maxrate', '75M', '-bufsize', '90M', '-threads', '4', '-rc-lookahead', '10', '-bf', '1', ...col.slice(0, 6), o]); }
    writeFileSync('film/v.txt', parts.map((o) => `file '${o.slice(5)}'`).join('\n')); run(['-f', 'concat', '-i', 'film/v.txt', '-i', 'film/planeta_1080.mp4', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', 'film/planeta_4k.mp4']); dur('film/planeta_4k.mp4');
  }
  console.log('собрано'); process.exit(0);
}
const frames = test ? (process.env.AT || '0.2,1.5,2.8,3.4,4.6,5.5,6.6,7.3,7.7,8.4,9.4,10.4,11.4,12.3,13.5,14.7,15.3,16,17.2,18.2,19.6,21,22,23.6,25.4,26.4,27.6,29').split(',').map((t) => Math.round(+t * FPS)) : Array.from({ length: +count }, (_, i) => +from + i);
let n = 0, last = Date.now(); const srv = createServer((q, r) => { const c = []; q.on('data', (d) => c.push(d)); q.on('end', () => { const b = Buffer.concat(c), id = +q.url.slice(1); if (b.length) { writeFileSync(test ? `shots/f/${String(n).padStart(3, '0')}.jpg` : `film/f/${String(id).padStart(5, '0')}.jpg`, b); n++; last = Date.now(); } r.writeHead(200, { 'access-control-allow-origin': '*' }); r.end('ok'); }); }).listen(0);
const port = srv.address().port, t0 = Date.now(); let ok = false;
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, protocolTimeout: 580000, args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const dog = setInterval(async () => { if (Date.now() - last > 40000) { console.log('кадры встали, перезапуск'); clearInterval(dog); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 5000))]); process.exit(1); } }, 3000);
try {
  const p = await b.newPage(); await p.setViewport({ width: 360, height: 640 }); p.on('pageerror', (e) => console.log('ОШИБКА', String(e.stack).slice(0, 500))); p.on('console', (m) => { if (m.type() === 'error') console.log('ОШИБКА', m.text().slice(0, 400)); });
  await p.goto((process.env.BASE || 'http://localhost:5180/') + '?hold&t=0&q=4'); await p.waitForFunction(() => document.body.classList.contains('ready')); await p.evaluate(readFileSync('tools/film-page.js', 'utf8'));
  const ev = await p.evaluate(async (list, w, h, port, FPS, test) => {
    const f = await window.film(w, h), post = (id) => new Promise((res, rej) => f.canvas.toBlob((b) => fetch(`http://localhost:${port}/${id}`, { method: 'POST', body: b, mode: 'no-cors' }).then(res, rej), 'image/jpeg', test ? 0.85 : 0.96));
    if (!test) for (let i = Math.max(0, list[0] - 20); i < list[0]; i++) await f.frame(i / FPS, 1 / FPS); // разогрев, чтобы куски склеивались без скачка
    f.ev.length = 0; let wait = Promise.resolve(); for (const i of list) { if (test) for (let k = 12; k > 0; k--) await f.frame(Math.max(0, i - k) / FPS, 1 / FPS); await f.frame(i / FPS, 1 / FPS); await wait; wait = post(i); } await wait; return f.ev;
  }, frames, w, h, port, FPS, test);
  if (!test) writeFileSync(`film/part_${String(from).padStart(4, '0')}.json`, JSON.stringify(ev)); ok = n === frames.length;
} catch (e) { console.log('СКРИПТ', String(e).slice(0, 400)); } finally { clearInterval(dog); await b.close(); srv.close(); }
console.log(ok ? 'готово' : 'НЕ готово', n, 'кадров,', ((Date.now() - t0) / 1000).toFixed(1), 'с');
if (test) execFileSync('ffmpeg', ['-v', 'error', '-y', '-start_number', '0', '-i', 'shots/f/%03d.jpg', '-vf', `scale=270:-1,tile=${Math.min(10, n)}x${Math.ceil(n / 10)}`, '-frames:v', '1', 'shots/film.jpg']);
process.exit(ok ? 0 : 1);
