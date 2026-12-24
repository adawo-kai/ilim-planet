// Картинки из живой сцены: public/poster.jpg, public/og.jpg, docs/*.jpg и docs/ride.webp (нужен ffmpeg)
// node tools/cards.mjs [still|film]
import puppeteer from 'puppeteer-core';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const what = process.argv[2] || 'still', base = process.env.BASE || 'http://localhost:5180/';
mkdirSync('docs', { recursive: true });
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
try {
  const p = await b.newPage(); p.setDefaultTimeout(30000);
  const open = async (w, h) => { await p.setViewport({ width: w, height: h }); await p.goto(base + '?hold&t=0&q=3', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.body.classList.contains('ready')); await p.addStyleTag({ content: '#gl{transition:none!important}.clean main,.clean header,.clean .dots,.clean .poster{display:none!important}' }); await new Promise((r) => setTimeout(r, 900)); };
  const shot = async (path, t, clean, q = 86) => { await p.evaluate((t, c) => { document.body.classList.toggle('clean', c); window.__p.go(t); document.querySelectorAll('.dots a').forEach((d, k) => (k === Math.round(t) ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'))); }, t, clean); await new Promise((r) => setTimeout(r, 500)); await p.evaluate(() => window.__p.step(0.001, 21.4)); await p.screenshot({ path, type: 'jpeg', quality: q }); };
  if (what === 'still') {
    await open(1600, 900);
    await shot('public/poster.jpg', 0, true, 72);
    for (const [i, n] of [[0, 'start'], [1, 'jawview'], [3, 'meyman'], [4, 'studio3d'], [5, 'aalam'], [7, 'letter']]) await shot(`docs/${n}.jpg`, i, false);
    await p.evaluate(() => window.__p.setName('Айгерим')); writeFileSync('docs/card.jpg', Buffer.from((await p.evaluate(() => { const c = window.__p.postcard(); return c.toDataURL('image/jpeg', 0.88); })).split(',')[1], 'base64'));
    await open(1200, 630); await shot('public/og.jpg', 0, false, 84);
  } else {
    await open(960, 540); await p.evaluate(() => document.body.classList.add('clean'));
    mkdirSync('shots/film', { recursive: true });
    const n = 110; // одна поездка от первой остановки до телевизора
    for (let i = 0; i < n; i++) {
      await p.evaluate((i, n) => { const P = window.__p, t = 0.02 + (i / (n - 1)) * 5.9; if (!i) P.go(0.02, 9); P.at(t, 9); for (let k = 0; k < 3; k++) P.step(0.022, 30 + i * 0.066 + k * 0.022); }, i, n);
      await p.screenshot({ path: `shots/film/${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 90 });
    }
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '15', '-i', 'shots/film/%03d.jpg', '-vf', 'scale=800:-1', '-c:v', 'libwebp', '-quality', '62', '-loop', '0', 'docs/ride.webp']);
    rmSync('shots/film', { recursive: true });
  }
} finally { await b.close(); }
