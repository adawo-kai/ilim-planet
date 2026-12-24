// Сценарий ролика: выполняется внутри страницы. 30 секунд, 120 ударов в минуту, склейки попадают в долю.
window.film = async (w, h) => {
  const P = window.__p, { S, F, TH, AS, SITE, horse, cam, U } = P, V = () => new TH.Vector3(), { lerp, clamp, smoothstep: ss } = TH.MathUtils;
  P.filmSize(w, h); const out = document.createElement('canvas'); out.width = w; out.height = h; const x = out.getContext('2d'), gl = P.renderer.domElement, k = w / 1080;
  const ev = [], R = 16, a = V(), b = V(), ease = (t) => t * t * (3 - 2 * t), back = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; let now = 0, state = '';
  horse.onStep = (run) => ev.push(['hoof', now, run]);
  const rel = (o, f, hp, r, u, fw) => o.copy(hp).addScaledVector(f.right, r).addScaledVector(f.up, u).addScaledVector(f.fwd, fw);
  const fixed = (i, r, u, fw, o) => { const f = F[i]; o.copy(f.up).multiplyScalar(R).addScaledVector(f.right, r).addScaledVector(f.fwd, fw); return o.setLength(o.length() + u); };
  // каждая сцена: [начало, конец, подпись, функция(t 0..1, секунды) → настройки]
  const pass = (i, r = -7.4, u = 2.2, go = 0) => (t) => ({ t: i - 0.045 + go + t * 0.16, td: i, fov: 46, cam: (p, l, up) => { fixed(i, r, u, 0.2 + t * 1.9, p); fixed(i, 2.4, 1.55, 0.7 + t * 1.5, l); up.copy(F[i].up); } });
  const shots = [
    [0, 3, 'Это не мультик', (t) => ({ t: 0, intro: 0.02 + 0.72 * t, td: 0.6, sy: -0.07 })],
    [3, 5, 'Это сайт', (t) => ({ t: 0.22 + t * 1.1, td: 0.9, fov: 44, cam: (p, l, up, hp, f) => { rel(p, f, hp, -6.4 + t * 0.9, 0.8 + t * 0.5, 2.9 - t * 1.9); rel(l, f, hp, 0, 1.75, 0.1); up.copy(f.up); } })],
    [5, 7, 'Листаешь — конь скачет', (t) => ({ t: 1.35 + t * 1.15, td: 1.2 + t * 0.6, fov: 50, cam: (p, l, up, hp, f) => { rel(p, f, hp, -5.2 + t * 1.2, 2.7 - t * 0.5, -4.6 - t * 0.6); rel(l, f, hp, 0.2, 1.7, 1.1); up.copy(f.up); } })],
    [7, 8.5, 'JawView|3D-снимок зубов', pass(1)], [8.5, 10, 'Мугалим|помощник учителя', pass(2, -8)], [10, 11.5, 'Meyman|поездки и отели', pass(3, -6.5, 2.5)], [11.5, 13, 'Studio 3D|товар в твоей комнате', pass(4, -5.8, 2.1, 0.01)], [13, 14.5, 'Живой Аалам|мир из одной строки', pass(5, -8, 2.0)],
    [14.5, 17.5, 'Собери семь асыков', (t) => ({ t: 2.05 + t * 1.55, td: 2.2 + t * 1.2, fov: 46, asyk: true, sunX: -40, cam: (p, l, up, hp, f) => { rel(p, f, hp, -2.1 + t * 0.7, 2.5 + t * 0.3, 7.4 - t * 0.6); rel(l, f, hp, 0, 1.55, 0.9); up.copy(f.up); } })],
    [17.5, 19.5, 'Конь станет тулпаром', (t) => ({ t: 3.62 + t * 0.85, td: 3.4 + t * 1.0, fov: 46, wings: back(clamp(t * 2.6, 0, 1)), gold: ss(t, 0, 0.4), y: ss(t, 0.45, 1) * 3, cam: (p, l, up, hp, f) => { const an = -0.6 + t * 2.8; rel(p, f, hp, Math.sin(an) * 7.6, 1.5 + t * 0.6, Math.cos(an) * 7.6); rel(l, f, hp, 0, 1.75, 0); up.copy(f.up); } })],
    [19.5, 22, 'И взлетит', (t) => ({ t: 4.5 + t * 1.5, td: 4.6 + t * 2.4, fov: 52, wings: 1, gold: 1, y: 3 + ease(t) * 2.4, cam: (p, l, up, hp, f) => { rel(p, f, hp, lerp(3.4, -2.6, ease(t)), 2.3 + Math.sin(t * 3) * 0.4, -8.2); rel(l, f, hp, 0, 1.7, 0.4); up.copy(f.up).addScaledVector(f.right, Math.sin(t * 6.28) * 0.1).normalize(); } })],
    [22, 25.5, 'А в небе — твоё имя', (t) => ({ t: -0.19 + t * 0.23, td: 0.4, name: Math.min(2, Math.floor(t * 3)), wings: 0, gold: 0, fov: 40, sunX: -40, sy: 0.14, cam: (p, l, up) => { fixed(0, -15.2 + t * 1.6, 2.5 + t * 0.9, -4.6 + t * 4.4, p); fixed(0, 2.6, 4.0, -0.75, l); up.copy(F[0].up); } })],
    [25.5, 30.01, '', (t) => ({ t: 3.2 + t * 0.9, td: 5.0 + t * 0.9, far: 1, fov: 40, wings: 1, gold: 1, y: 3.4, end: t, clear: true, cam: (p, l, up, hp, f) => { const c = F[4]; p.copy(c.right).multiplyScalar(-30).addScaledVector(c.up, 84 - t * 6).applyAxisAngle(c.up, -0.7 + t * 0.7); l.set(0, 0, 0).addScaledVector(c.right, 5.5); up.copy(c.right); } })],
  ];
  // для ролика асыки стоят прямо на дороге
  const fr = { up: V(), fwd: V(), right: V() }; const at = AS.map((_, i) => 2.32 + i * 0.185); AS.forEach((s, i) => { P.pathFrame(at[i] / 8, fr); s.d.copy(fr.up); });
  const names = ['Айгерим', 'Нурсултан', 'Твоё имя'];
  const A0 = 14.5, AT = (j) => A0 + (3 * (at[j] - 0.115 - 2.05)) / 1.55; // когда конь касается асыка
  function asyks(time) { // искры там, где взят асык, и счёт под подписью
    let n = 0, last = -9; for (let j = 0; j < 7; j++) { const q = (time - AT(j)) / 0.45; if (q < 0) continue; n++; last = AT(j); if (q > 1) continue;
      P.pathFrame(at[j] / 8, fr); a.copy(fr.up).multiplyScalar(R + 1.05).project(cam); const cx = (a.x * 0.5 + 0.5) * w, cy = (0.5 - a.y * 0.5) * h, e = 1 - (1 - q) ** 3;
      x.save(); x.translate(cx, cy); x.lineCap = 'round'; x.lineWidth = 26 * k * (1 - q); for (let i = 0; i < 11; i++) { const an = i * 0.571 + j, r0 = (60 + 210 * e) * k, r1 = r0 + 130 * k * (1 - q); x.strokeStyle = i % 2 ? '#fff6e4' : '#ffc53d'; x.beginPath(); x.moveTo(Math.cos(an) * r0, Math.sin(an) * r0); x.lineTo(Math.cos(an) * r1, Math.sin(an) * r1); x.stroke(); } x.restore(); }
    const p = clamp((time - A0 - 0.12) / 0.25, 0, 1), z = clamp((17.5 - time) / 0.16, 0, 1), sc = back(p) * ease(z) * (1 + 0.28 * Math.exp(-(time - last) * 11)); if (sc < 0.02) return;
    x.save(); x.translate(w / 2, h * 0.312); x.scale(sc, sc); x.fillStyle = n === 7 ? '#ffc53d' : '#c21f2c'; x.beginPath(); x.roundRect(-128 * k, -58 * k, 256 * k, 116 * k, 34 * k); x.fill(); x.fillStyle = n === 7 ? '#1a1620' : '#fff6e4'; x.font = `400 ${72 * k}px "Dela Gothic One"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n + ' / 7', 0, 4 * k); x.restore();
  }
  function label(full, t, T) { // нашивка: выскакивает и держится
    const p = clamp(t / 0.28, 0, 1), q = clamp((T - t) / 0.16, 0, 1), sc = back(p) * ease(q), [text, sub] = full.split('|'); if (sc < 0.02 || !text) return;
    const words = text.length > 13 ? text.split(/ (?!— )/) : [text], lines = []; for (const s of words) { const L = lines.at(-1); if (L !== undefined && (L + ' ' + s).length <= 13) lines[lines.length - 1] = L + ' ' + s; else lines.push(s); }
    const fs = 92 * k, lh = 108 * k; x.save(); x.font = `400 ${fs}px "Dela Gothic One"`; let tw = Math.max(...lines.map((s) => x.measureText(s).width)); const sf = `600 ${54 * k}px "Onest Variable", Onest, sans-serif`, sh = sub ? 70 * k : 0; if (sub) { x.font = sf; tw = Math.max(tw, x.measureText(sub).width); } const bw = tw + 120 * k, bh = lines.length * lh + 74 * k + sh;
    x.translate(w / 2, h * 0.2); x.rotate(-0.022 * (2 - back(p))); x.scale(sc, sc); x.fillStyle = '#fff6e4'; x.beginPath(); x.roundRect(-bw / 2, -bh / 2, bw, bh, 44 * k); x.fill(); x.strokeStyle = '#c21f2c'; x.lineWidth = 6 * k; x.lineCap = 'round'; x.setLineDash([22 * k, 15 * k]); x.beginPath(); x.roundRect(-bw / 2 + 17 * k, -bh / 2 + 17 * k, bw - 34 * k, bh - 34 * k, 30 * k); x.stroke();
    x.fillStyle = '#1a1620'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `400 ${fs}px "Dela Gothic One"`; lines.forEach((s, i) => x.fillText(s, 0, (i - (lines.length - 1) / 2) * lh + 4 * k - sh / 2)); if (sub) { x.font = sf; x.fillText(sub, 0, bh / 2 - 74 * k); } x.restore();
  }
  await document.fonts.load('400 90px "Dela Gothic One"', 'Это не мультик planeta-ilima.vercel.app');
  let lastShot = -1;
  return { ev, dur: 30, canvas: out, async frame(time, dt) {
    now = time; const i = shots.findIndex((s) => time >= s[0] && time < s[1]), [s0, s1, text, fn] = shots[i], T = s1 - s0, t = (time - s0) / T, o = fn(t); if (i !== lastShot) { ev.push(['cut', time, i]); }
    S.intro = o.intro ?? 1; P.at(o.t, 0); S.film = { cam: o.cam, y: o.y, far: o.far, td: o.td, sy: o.sy, sunX: o.sunX, clear: o.clear }; P.yurts.layers.set(o.asyk ? 1 : 0); P.word.visible = (i === 0 && time >= 2) || o.name !== undefined; if (i === 0) { P.word.scale.setScalar(Math.max(0.01, back(clamp((time - 2) / 0.4, 0, 1)))); if (time >= 2 && state !== 'hook') { state = 'hook'; ev.push(['name', time, -1]); } } cam.fov = o.fov || 46; cam.updateProjectionMatrix(); P.cull();
    const wg = o.wings || 0; horse.wings.forEach((g, j) => { g.visible = wg > 0.01; g.scale.set((j ? -1 : 1) * Math.max(0.01, wg), Math.max(0.01, wg), Math.max(0.01, wg)); }); S.won = (o.gold || 0) > 0.5; horse.gold.value = o.gold || 0;
    AS.forEach((s, j) => { const vis = !!o.asyk && o.t < at[j] - 0.115, near = (at[j] - o.t) * 13.2; s.g.scale.setScalar(1.05 * (1 - ss(near, 4.2, 5.4)) + 0.001); if (s.g.visible && !vis && o.asyk) ev.push(['asyk', time, j]); s.g.visible = vis; });
    if (o.name !== undefined && state !== 'n' + o.name) { state = 'n' + o.name; await P.setName(names[o.name]); P.word.position.y = 0.95; ev.push(['name', time, o.name]); }
    if (i !== lastShot) { lastShot = i; horse.q = null; AS.forEach((s) => s.g.children.forEach((c) => (c.visible = false))); S.t = o.t - (dt * 0.6) * 0.5; P.warm(o.t, o.cam && o.name === undefined ? 9 : 0); }
    P.step(dt, 20 + time); x.drawImage(gl, 0, 0, w, h);
    if (o.asyk) asyks(time); // плашка хука уходит к 1,9 с, чтобы имя упало на пустое место
    label(text, time - s0 + (i ? 0 : 0.28), i ? T : 2.2);
    if (o.end !== undefined) { { const g = x.createLinearGradient(0, h * 0.07, 0, h * 0.27), c = (a) => `rgba(46,17,92,${a * clamp((time - s0) / 0.3, 0, 1)})`; g.addColorStop(0, c(0)); g.addColorStop(0.3, c(0.92)); g.addColorStop(0.75, c(0.92)); g.addColorStop(1, c(0)); x.fillStyle = g; x.fillRect(0, h * 0.07, w, h * 0.2); } const p = clamp((time - s0 - 0.2) / 0.3, 0, 1); if (p > 0) { x.save(); x.translate(w / 2, h * 0.17); x.scale(back(p), back(p)); x.shadowColor = '#150a35'; x.shadowBlur = 46 * k; x.textAlign = 'center'; x.fillStyle = '#fff6e4'; x.font = `400 ${104 * k}px "Dela Gothic One"`; x.fillText('Планета Илима', 0, 0); x.restore(); label2(clamp((time - s0 - 0.42) / 0.3, 0, 1)); } }
    if (time > 29.6) { x.fillStyle = `rgba(10,12,43,${clamp((time - 29.6) / 0.38, 0, 1)})`; x.fillRect(0, 0, w, h); }
  } };
  function label2(p) { if (p <= 0) return; x.save(); x.translate(w / 2, h * 0.225); x.scale(back(p), back(p)); x.font = `400 ${52 * k}px "Dela Gothic One"`; const s = 'planeta-ilima.vercel.app', tw = x.measureText(s).width; x.fillStyle = '#c21f2c'; x.beginPath(); x.roundRect(-tw / 2 - 36 * k, -46 * k, tw + 72 * k, 92 * k, 26 * k); x.fill(); x.fillStyle = '#fff6e4'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 0, 3 * k); x.restore(); }
};
