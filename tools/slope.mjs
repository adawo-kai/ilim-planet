// Конь едет от дороги прямо в горы, на холм и к озеру с обычной камерой: node tools/slope.mjs → shots/sl_*.jpg
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage(); await p.setViewport({ width: 900, height: 640 }); p.on('pageerror', (e) => console.log('ОШИБКА', String(e.stack).slice(0, 400)));
  await p.goto((process.env.BASE || 'http://localhost:5180/') + '?hold&q=3'); await p.waitForFunction(() => document.body.classList.contains('ready'));
  await p.addStyleTag({ content: '#gl{transition:none!important}main,header,.dots,.ride,.poster,.loader{display:none!important}' });
  // [место на дороге, сторона, секунд]
  const runs = [[2.5, 1, 4], [2.5, -1, 4], [4.5, 1, 5], [6.4, -1, 5], [0, 1, 1.6], [0, 1, 6], [3.2, 1, 4], [5.5, -1, 4], [1.5, -1, 9]];
  for (const [i, [t, side, sec]] of runs.entries()) { console.log(t, side, await p.evaluate((t, side, sec, i) => {
    const P = window.__p, { S, pathFrame, TH } = P; if (!S.ride) P.ride(true); const f = { up: new TH.Vector3(), fwd: new TH.Vector3(), right: new TH.Vector3() }; pathFrame(t / 8, f);
    S.pos.copy(f.up); S.hd.copy(f.right).multiplyScalar(side); S.y = 0; S.v = 0; S.day = 0.6; let maxTilt = 0; dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' }));
    for (let k = 0; k < sec * 30; k++) { S.day = 0.6; P.step(1 / 30, 20 + i * 20 + k / 30); maxTilt = Math.max(maxTilt, new TH.Vector3(0, 1, 0).applyQuaternion(P.horse.root.quaternion).angleTo(S.pos)); }
    dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowUp' })); P.cull(); P.step(0.001, 60 + i * 20); return `ушёл от дороги на ${(S.pos.angleTo(f.up) * 16).toFixed(1)}, высота ${(P.horse.root.position.length() - 16).toFixed(2)}, наклон до ${(maxTilt * 57.3).toFixed(0)}°, скорость ${S.v.toFixed(1)}`;
  }, t, side, sec, i)); await p.screenshot({ path: `shots/sl_${i}.jpg`, type: 'jpeg', quality: 85 }); }
} finally { await b.close(); }
