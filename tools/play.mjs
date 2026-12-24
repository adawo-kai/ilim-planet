// Честный игрок: сам рулит от асыка к асыку клавишами, потом взлетает. Без телепортов. node tools/play.mjs
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--mute-audio'] }); let ok = false;
try {
  const p = await b.newPage(); await p.setViewport({ width: 640, height: 400 }); p.on('pageerror', (e) => console.log('ОШИБКА', String(e.stack).slice(0, 400)));
  await p.goto((process.env.BASE || 'http://localhost:5180/') + '?hold&q=0#dare=99.5'); await p.waitForFunction(() => document.body.classList.contains('ready'));
  console.log('вызов в карточке:', await p.evaluate(() => document.querySelector('#dared').textContent));
  const r = await p.evaluate(() => { const P = window.__p, { S, AS, TH } = P, V = () => new TH.Vector3(), v = V(), rt = V(), log = []; P.ride(true); const down = {}; const key = (c, on) => { if (!!down[c] === on) return; down[c] = on; dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c })); };
    let T = 0, stuck = 0, dodge = 0, side = 1; const step = () => { P.step(1 / 30, 20 + T); T += 1 / 30; };
    while (AS.some((a) => !a.got) && T < 400) {
      const q = AS.filter((a) => !a.got).sort((a, b) => a.d.angleTo(S.pos) - b.d.angleTo(S.pos))[0], t0 = T, i = AS.indexOf(q);
      while (!q.got && T - t0 < 60) { v.copy(q.d).addScaledVector(S.pos, -q.d.dot(S.pos)).normalize(); rt.crossVectors(S.hd, S.pos); const an = Math.atan2(v.dot(rt), v.dot(S.hd)); if (dodge > 0) { dodge--; key('ArrowRight', side > 0); key('ArrowLeft', side < 0); key('ArrowUp', true); } else { key('ArrowRight', an > 0.12); key('ArrowLeft', an < -0.12); key('ArrowUp', Math.abs(an) < 1.2 || q.d.angleTo(S.pos) * 16 > 4); const o = S.pos.clone(); step(); if (S.pos.angleTo(o) * 16 < 0.02 && down.ArrowUp) { if (++stuck > 25) { stuck = 0; dodge = 26; side = -side; } } else stuck = Math.max(0, stuck - 1); continue; } step(); }
      log.push(`асык ${i}: ${q.got ? 'взят за ' + (T - t0).toFixed(0) + ' с' : 'НЕ ВЗЯТ, осталось ' + (q.d.angleTo(S.pos) * 16).toFixed(1)}`); if (!q.got) break; }
    key('ArrowRight', false); key('ArrowLeft', false); key('Space', true); for (let k = 0; k < 60; k++) step(); log.push('тулпар: ' + S.won + ', высота полёта ' + S.y.toFixed(1) + ', всего ' + T.toFixed(0) + ' с'); return { log, ok: S.won && S.y > 2 }; });
  console.log(r.log.join('\n')); ok = r.ok;
  const look = () => p.evaluate(() => ['#endt', '#endb', '#clock', '#score b', '#hint'].map((q) => document.querySelector(q).textContent).join(' | ') + ' | панель ' + !document.querySelector('#end').hidden);
  console.log('финиш:', await look()); for (const [n, w, h] of [['pl_d', 1280, 720], ['pl_m', 390, 844], ['pl_l', 844, 390]]) { await p.setViewport({ width: w, height: h }); await new Promise((r) => setTimeout(r, 300)); await p.evaluate(() => { document.querySelector('#gl').style.transition = 'none'; for (let i = 0; i < 5; i++) window.__p.step(0.03, 60 + i); }); await p.screenshot({ path: `shots/${n}.jpg`, type: 'jpeg', quality: 85 }); }
  await p.evaluate(() => { document.querySelector('#dare').click(); }); console.log('ссылка другу:', await p.evaluate(() => document.querySelector('#dare').dataset.url)); await p.evaluate(() => document.querySelector('#again').click()); const z = await p.evaluate(() => { const { S, AS } = window.__p; return { won: S.won, t: S.tt, left: AS.filter((a) => !a.got).length }; }); console.log('ещё раз:', JSON.stringify(z), await look()); ok = ok && !z.won && z.left === 7;
} catch (e) { console.log('СКРИПТ', String(e).slice(0, 300)); } finally { await b.close(); }
console.log(ok ? 'игру можно пройти' : 'ИГРУ НЕ ПРОЙТИ'); process.exit(ok ? 0 : 1);
