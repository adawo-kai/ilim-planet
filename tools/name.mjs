// Проверка имени на холме, ссылки и открытки: node tools/name.mjs → shots/n_*.jpg
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:5180/', wait = (ms) => new Promise((r) => setTimeout(r, ms)), errs = new Set();
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const p = await b.newPage(); p.setDefaultTimeout(20000); await p.setViewport({ width: 1440, height: 900 });
  p.on('pageerror', (e) => errs.add(String(e.stack).slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') errs.add(m.text().slice(0, 300)); });
  await p.goto(base + '?q=2'); await p.waitForFunction(() => document.body.classList.contains('ready')); await wait(4600);
  await p.click('.namebtn'); await wait(300); await p.type('#nameinp', '!!'); await p.click('#nameform [type=submit]'); await wait(700);
  console.log('пустое имя:', await p.evaluate(() => [document.querySelector('#namedlg').open, document.querySelector('#namemsg').textContent].join(' ')));
  await p.evaluate(() => (document.querySelector('#nameinp').value = '')); await p.type('#nameinp', 'Айгерим'); await p.screenshot({ path: 'shots/n_dlg.jpg', type: 'jpeg' });
  const t = Date.now(); await p.click('#nameform [type=submit]'); await p.waitForFunction(() => document.body.classList.contains('named')); console.log('буквы за', Date.now() - t, 'мс', await p.evaluate(() => location.hash)); await wait(1600);
  await p.screenshot({ path: 'shots/n_0.jpg', type: 'jpeg', quality: 88 });
  const card = async (f) => writeFileSync(f, Buffer.from((await p.evaluate(() => window.__p.postcard().toDataURL('image/jpeg', 0.9))).split(',')[1], 'base64'));
  await card('shots/n_card1.jpg'); await wait(400); await p.screenshot({ path: 'shots/n_after.jpg', type: 'jpeg', quality: 80 });
  let i = 1; for (const n of ['Өмүрбек', 'Max', 'Нурсултан 12', 'Я']) { await p.evaluate((n) => window.__p.setName(n), n); await wait(1300); await p.screenshot({ path: `shots/n_${i++}.jpg`, type: 'jpeg', quality: 80 }); }
  await card('shots/n_card2.jpg');
  await p.goto('about:blank'); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await p.goto(base + '#name=' + encodeURIComponent('Бегимай')); await p.waitForFunction(() => document.body.classList.contains('ready')); await wait(5000); await p.screenshot({ path: 'shots/n_mob.jpg', type: 'jpeg', quality: 80 });
} catch (e) { errs.add('СКРИПТ ' + e); } finally { await b.close(); }
console.log(errs.size ? 'ОШИБКИ\n' + [...errs].join('\n') : 'ошибок нет');
