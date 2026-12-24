// node tools/shot.mjs имя ширинаxвысота t1 t2 ...   (t или t@скорость) → shots/имя_N.jpg
// переменные: Q — качество 0..3, PAGE=en/ — английская версия, BASE — адрес сайта
import puppeteer from 'puppeteer-core';
const [name, size, ...ts] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
const base = (process.env.BASE || 'http://localhost:5180/') + (process.env.PAGE || '');
const phone = w < 600;
const b = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio'],
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const errs = new Set();
try {
  const p = await b.newPage();
  p.setDefaultTimeout(30000);
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
  p.on('console', (m) => { if (['error', 'warning', 'warn'].includes(m.type())) errs.add(m.text().slice(0, 600)); });
  p.on('pageerror', (e) => errs.add('PAGE ' + String(e.stack).slice(0, 500)));
  const t0 = Date.now();
  await p.goto(`${base}?hold&t=0&q=${process.env.Q || 2}`, { waitUntil: 'domcontentloaded', timeout: 40000 });
  await p.waitForFunction(() => document.body.classList.contains('ready') || document.body.classList.contains('no3d'), { timeout: 40000 });
  console.log('готово за', Date.now() - t0, 'мс');
  await wait(900);
  let i = 0;
  for (const q of ts) {
    if (q.startsWith('ride')) await p.evaluate((k) => { const P = window.__p; P.ride(true); if (k) P.win(); dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' })); if (k) dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); for (let i = 0; i < 80; i++) P.step(0.03, 20 + i * 0.03); }, q === 'ridewin');
    else { const [t, v, n] = q.split('@').map(Number); await p.evaluate((a, c, d) => window.__p.go(a, c, d), t, v || 0, n || 1); }
    await wait(650);
    await p.evaluate((n) => window.__p.step(n, 21.4), +(process.env.DT || 0.001));
    await p.screenshot({ path: `shots/${name}_${i++}.jpg`, type: 'jpeg', quality: 88 });
    console.log(q, JSON.stringify(await p.evaluate(() => window.__p.info)));
  }
} catch (e) {
  errs.add('СКРИПТ ' + String(e).slice(0, 300));
} finally {
  await b.close();
}
if (errs.size) console.log('ОШИБКИ:\n' + [...errs].join('\n---\n'));
