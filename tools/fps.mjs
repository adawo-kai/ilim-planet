// Время кадра на каждом уровне качества: node tools/fps.mjs [ширина] [высота]
import puppeteer from 'puppeteer-core';
const base = process.env.BASE || 'http://localhost:5182/', w = +(process.argv[2] || 1920), h = +(process.argv[3] || 1080), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
try {
  for (const q of [0, 1, 2, 3]) {
    const p = await b.newPage(); await p.setViewport({ width: w, height: h }); await p.goto(`${base}?q=${q}`); await p.waitForFunction(() => document.body.classList.contains('ready')); await wait(3800);
    const r = await p.evaluate(async () => { const out = [], H = document.querySelector('.stop').offsetHeight; for (const s of [0, 1.5, 3, 5]) { scrollTo(0, s * H); await new Promise((r) => setTimeout(r, 900)); const d = []; await new Promise((res) => { let l = performance.now(); const f = (n) => { d.push(n - l); l = n; d.length < 70 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); }); d.sort((a, b) => a - b); out.push(+d[35].toFixed(1)); } return out; });
    console.log(`качество ${q}, ${w}×${h}: мс на кадр у остановок 0 / 1.5 / 3 / 5 —`, r.join(' / ')); await p.close();
  }
} finally { await b.close(); }
