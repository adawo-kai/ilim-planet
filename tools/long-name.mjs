// Самое длинное имя на трёх экранах: заголовок не должен вылезать из карточки
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
for (const [w, h] of [[320, 640], [390, 844], [1440, 900]]) { await p.goto('about:blank'); await p.setViewport({ width: w, height: h }); await p.goto((process.env.BASE || 'http://localhost:5180/') + 'ky/?q=1#name=' + encodeURIComponent('Нурмухаммедалибековканов')); await p.waitForFunction(() => document.body.classList.contains('ready')); await new Promise((r) => setTimeout(r, 4500));
  console.log(w, await p.evaluate(() => { const c = document.querySelector('#s0 .card'), q = document.querySelector('#s0 h1'); return [q.textContent, q.scrollWidth, q.clientWidth, c.getBoundingClientRect().top | 0].join(' | '); })); await p.screenshot({ path: `shots/long_${w}.jpg`, type: 'jpeg' }); }
await b.close();
