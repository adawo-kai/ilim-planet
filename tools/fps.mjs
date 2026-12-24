// Честное время кадра (с ожиданием видеокарты) на каждом уровне качества: node tools/fps.mjs [ширина] [высота]
import puppeteer from 'puppeteer-core';
const base = process.env.BASE || 'http://localhost:5182/', w = +(process.argv[2] || 1920), h = +(process.argv[3] || 1080);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  for (const q of (process.env.QS || '0,1,2,3,4').split(',')) {
    const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: +(process.env.DPR || 1) }); await p.goto(`${base}?hold&t=0&q=${q}`); await p.waitForFunction(() => document.body.classList.contains('ready'));
    const r = await p.evaluate(() => { const P = window.__p, gl = P.renderer.getContext(), px = new Uint8Array(4), out = []; for (const s of [0, 1.5, 3, 5]) { P.go(s, 6); const d = []; for (let i = 0; i < 30; i++) { const t = performance.now(); P.step(0.016, 30 + i * 0.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); d.push(performance.now() - t); } d.sort((a, b) => a - b); out.push(d[15].toFixed(1)); } return out; });
    console.log(`качество ${q}, ${w}×${h}: мс на кадр у остановок 0 / 1.5 / 3 / 5 —`, r.join(' / ')); await p.close();
  }
} finally { await b.close(); }
