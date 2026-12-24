// Живая проверка собранного сайта: BASE=http://localhost:5182/ node tools/check.mjs
import puppeteer from 'puppeteer-core';
const base = process.env.BASE || 'http://localhost:5182/';
const only = process.argv[2] || 'desktop';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const args = ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--mute-audio'];
if (only === 'no3d') args.push('--disable-gpu', '--disable-3d-apis');
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args });
const errs = new Set(), log = (...a) => console.log(`[${only}]`, ...a);
try {
  const p = await b.newPage(), phone = only === 'phone';
  p.setDefaultTimeout(25000);
  await p.setViewport(phone ? { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { width: 1440, height: 900 });
  if (only === 'calm') await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  p.on('console', (m) => { if (['error', 'warning', 'warn'].includes(m.type())) errs.add(m.text().slice(0, 300)); });
  p.on('pageerror', (e) => errs.add('PAGE ' + String(e.stack).slice(0, 400)));
  let bytes = 0; const cdp = await p.createCDPSession(); await cdp.send('Network.enable'); cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
  const t0 = Date.now();
  await p.goto(base + (only === 'en' || only === 'ky' ? only + '/' : ''), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => document.body.matches('.ready,.no3d'));
  log('готово за', Date.now() - t0, 'мс, передано', Math.round(bytes / 1024), 'КБ, режим', await p.evaluate(() => document.body.className), await p.title());
  if (only === 'no3d') {
    log('карточек видно:', await p.evaluate(() => [...document.querySelectorAll('.card')].filter((c) => getComputedStyle(c).visibility === 'visible' && c.offsetHeight > 0).length));
    await p.screenshot({ path: 'shots/no3d.jpg', type: 'jpeg', quality: 80 });
  } else {
    await wait(only === 'calm' ? 300 : 4200);
    await p.evaluate(() => { window.__d = []; let l = performance.now(); const f = (n) => { window.__d.push(n - l); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    const H = await p.evaluate(() => document.querySelector('.stop').offsetHeight), seen = [];
    for (let i = 0; i < 8; i++) {
      const from = await p.evaluate(() => scrollY), to = i * H;
      for (let k = 1; k <= 12; k++) { await p.evaluate((y) => scrollTo(0, y), from + ((to - from) * k) / 12); await wait(70); }
      await wait(900); seen.push(await p.evaluate(() => document.querySelector('.stop.on')?.id || '-'));
    }
    log('карточки по остановкам:', seen.join(' '));
    const d = await p.evaluate(() => { const a = window.__d.slice(5).sort((x, y) => x - y); return { n: a.length, med: +a[a.length >> 1].toFixed(1), p95: +a[Math.floor(a.length * 0.95)].toFixed(1), max: +a.at(-1).toFixed(0), tier: window.__p.tier, ...window.__p.info }; });
    log('кадр, мс:', JSON.stringify(d));
    log('горизонтальный скролл:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
    if (only === 'desktop' || phone) {
      await p.evaluate(() => document.querySelector('.ridebtn').click()); await wait(300);
      const a = await p.evaluate(() => window.__p.S.pos.toArray());
      if (phone) { const t = await p.touchscreen.touchStart(200, 500); await t.move(200, 420); await wait(1500); await t.end(); } else { await p.keyboard.down('ArrowUp'); await wait(1500); await p.keyboard.up('ArrowUp'); }
      const moved = await p.evaluate((q) => window.__p.S.pos.distanceTo({ x: q[0], y: q[1], z: q[2] }) * 16, a); log('проехал:', moved.toFixed(2));
      for (let i = 0; i < 7; i++) { await p.evaluate((k) => window.__p.S.pos.copy(window.__p.AS[k].d), i); await wait(120); }
      log('асыки:', await p.evaluate(() => document.querySelector('#score').textContent.trim() + ' крылья ' + window.__p.S.won + ' | ' + document.querySelector('#hint').textContent));
      await p.evaluate(() => window.__p.S.pos.copy(window.__p.SITE[2].camDir).lerp(window.__p.SITE[2].dir, 0.7).normalize()); await wait(300);
      log('кнопка у постройки:', await p.evaluate(() => { const n = document.querySelector('#near'); return n.hidden ? 'нет' : n.textContent + ' ' + n.href; }));
      await p.screenshot({ path: `shots/ride_${only}.jpg`, type: 'jpeg', quality: 80 });
      // упереться в школу: конь должен съехать вдоль стены
      const slid = await p.evaluate(() => { const P = window.__p, S = P.S, s = P.SITE[2]; S.pos.copy(s.camDir).lerp(s.dir, 0.55).normalize(); S.hd.copy(s.dir).addScaledVector(S.pos, -s.dir.dot(S.pos)).normalize(); S.y = 0; S.v = 5; return S.pos.toArray(); });
      await p.keyboard.down('ArrowUp'); await wait(2600); await p.keyboard.up('ArrowUp');
      log('в лоб в школу, сместился на', (await p.evaluate((q) => window.__p.S.pos.distanceTo({ x: q[0], y: q[1], z: q[2] }) * 16, slid)).toFixed(2));
      await p.evaluate(() => document.querySelector('#exit').click()); await wait(1200);
      log('вернулся к', await p.evaluate(() => (document.querySelector('.stop.on')?.id || '-') + ' scrollY ' + Math.round(scrollY)));
      await p.evaluate(() => document.querySelector('#snd').click()); await wait(700); log('фокус:', await p.evaluate(() => document.activeElement.className), '| адрес:', await p.evaluate(() => location.hash)); log('звук:', await p.evaluate(() => document.querySelector('#snd').getAttribute('aria-pressed')));
    }
  }
} catch (e) { errs.add('СКРИПТ ' + String(e).slice(0, 300)); } finally { await b.close(); }
log(errs.size ? 'ОШИБКИ:\n' + [...errs].join('\n---\n') : 'ошибок нет');
