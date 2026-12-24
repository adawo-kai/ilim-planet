// Звук ролика целиком из формул: комуз (Карплус — Стронг), бас, ритм, копыта, ветер, звоны. film/part_*.json → film/sound.wav
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const SR = 48000, DUR = 30, N = SR * DUR, L = new Float32Array(N), Rr = new Float32Array(N); let seed = 5; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const put = (t, buf, g = 1, pan = 0) => { const o = Math.round(t * SR), l = g * Math.cos(((pan + 1) * Math.PI) / 4), r = g * Math.sin(((pan + 1) * Math.PI) / 4); for (let i = 0; i < buf.length; i++) { const j = o + i; if (j >= 0 && j < N) { L[j] += buf[i] * l; Rr[j] += buf[i] * r; } } };
const pc = {}; function pluck(f, dur = 1.5, bright = 1) { const key = f.toFixed(2) + bright; if (pc[key]) return pc[key]; const P = SR / f - 0.45, p = Math.floor(P), fr = P - p, n = (SR * dur) | 0, d = new Float32Array(n), r = new Float32Array(p + 1).map(() => rnd() * 2 - 1); for (let k = 0; k < (bright > 1 ? 1 : 2); k++) for (let i = 1; i <= p; i++) r[i] = (r[i] + r[i - 1]) * 0.5; for (let i = 0; i <= p; i++) d[i] = r[i]; for (let i = p + 1; i < n; i++) { const a = d[i - p] * (1 - fr) + d[i - p - 1] * fr, b = i > p + 1 ? d[i - p - 1] * (1 - fr) + (d[i - p - 2] || 0) * fr : a; d[i] = (a * 0.55 + b * 0.45) * 0.9965; } for (let i = 0; i < 90; i++) d[i] *= i / 90; for (let i = 0; i < 2000; i++) d[n - 1 - i] *= i / 2000; return (pc[key] = d); }
const make = (dur, f) => { const n = (SR * dur) | 0, d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = f(i / SR, i); return d; };
const lpNoise = (dur, cut, env) => { let y = 0, z = 0; return make(dur, (t) => { const c = 1 - Math.exp((-2 * Math.PI * cut(t)) / SR); y += c * (rnd() * 2 - 1 - y); z += c * (y - z); return z * env(t); }); };
// ---- музыка: ре минорная пентатоника, 120 ударов в минуту
const SC = [0, 3, 5, 7, 10, 12, 15, 17, 19], hz = (s) => 146.83 * 2 ** (s / 12), B = 0.5;
const kick = make(0.28, (t) => Math.sin(2 * Math.PI * (48 * t + 9 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 13)), dap = lpNoise(0.16, () => 2600, (t) => 5 * Math.exp(-t * 34)), tick = lpNoise(0.05, () => 9000, (t) => 2.2 * Math.exp(-t * 90));
const bassN = (s, d) => make(d, (t) => { const p = 2 * Math.PI * hz(s) * t; return (Math.sin(p) + 0.35 * Math.sin(2 * p) + 0.12 * Math.sin(3 * p)) * Math.min(1, t * 90) * Math.exp(-t * 2.4) * Math.min(1, (d - t) * 30); });
const ROOT = [0, 0, -4, -2], A = [[0, 0], [3, 0.5], [4, 0.75], [3, 1], [2, 1.25], [1, 1.5], [0, 2], [2, 2.5], [3, 2.75], [4, 3], [3, 3.5]], Bm = [[5, 0], [4, 0.25], [5, 0.5], [6, 1], [5, 1.5], [4, 1.75], [3, 2], [4, 2.5], [3, 2.75], [2, 3], [0, 3.5]];
for (let bar = 0; bar < 14; bar++) { // такт = 2 с
  const t0 = bar * 2, soft = bar === 0 || bar >= 13, mel = bar % 4 === 3 || (bar >= 8 && bar % 2 === 1) ? Bm : A, root = ROOT[bar % 4];
  for (const [i, b] of mel) { if (t0 + b * B >= 25.4 && t0 < 26 || t0 === 26) continue; const s = SC[i] + (root === -4 && i === 0 ? 3 : 0); put(t0 + b * B, pluck(hz(s + 12), 1.2, 2), soft ? 0.3 : 0.42, -0.18); if (b % 1 === 0) put(t0 + b * B + 0.012, pluck(hz(s), 1.5), 0.3, 0.2); }
  if (bar >= 1 && bar < 13) for (let q = 0; q < 4; q++) { if (t0 + q * B >= 25.4) continue; put(t0 + q * B, kick, bar >= 1 ? 0.6 : 0); if (q % 2) put(t0 + q * B, dap, 0.42, 0.1); for (const o of [0.25, 0.5, 0.75]) put(t0 + (q + o) * B, tick, 0.16 + 0.08 * (o === 0.5), 0.35); put(t0 + q * B, bassN(root - 12, 0.46), 0.3); }
  else if (bar !== 13) put(t0, bassN(root - 12, 1.9), 0.3);
}
[0, 7, 12, 15, 19].forEach((s, i) => put(26 + i * 0.06, pluck(hz(s), 1.9), 0.5, (i - 2) * 0.2)); put(26, bassN(-12, 1.9), 0.42); put(26, kick, 0.7); [[5, 27.5], [4, 27.75], [3, 28], [2, 28.25], [0, 28.5]].forEach(([i, t]) => put(t, pluck(hz(SC[i] + 12), 1.4, 2), 0.32, -0.15)); put(28.5, bassN(-12, 1.4), 0.26);
// ---- события из кадров
const ev = readdirSync('film').filter((f) => /^part_\d+\.json$/.test(f)).sort().flatMap((f) => JSON.parse(readFileSync('film/' + f, 'utf8')));
const hoof = [0, 1, 2].map((k) => make(0.11, (t) => Math.sin(2 * Math.PI * (70 + k * 9 + 110 * Math.exp(-t * 60)) * t) * Math.exp(-t * 42))), grass = lpNoise(0.07, () => 1800, (t) => 3 * Math.exp(-t * 60));
const whoosh = lpNoise(0.5, (t) => 300 + 3800 * Math.sin((Math.PI * t) / 0.5) ** 2, (t) => 2.6 * Math.sin((Math.PI * t) / 0.5) ** 2), flap = lpNoise(0.26, (t) => 500 + 500 * Math.sin((Math.PI * t) / 0.26), (t) => 3.4 * Math.sin((Math.PI * t) / 0.26) ** 2);
const wind = lpNoise(4.6, (t) => 420 + 260 * Math.sin(t * 2.1), (t) => 1.4 * Math.sin((Math.PI * t) / 4.6)), bell = (s) => make(0.9, (t) => (Math.sin(2 * Math.PI * hz(s) * 4 * t) + 0.5 * Math.sin(2 * Math.PI * hz(s) * 8.02 * t) * Math.exp(-t * 6)) * Math.exp(-t * 6) * Math.min(1, t * 400));
const thump = make(0.2, (t) => Math.sin(2 * Math.PI * (90 * t + 3 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 20)), pop = make(0.09, (t) => Math.sin(2 * Math.PI * (320 + 900 * t * 6) * t) * Math.exp(-t * 40));
let h = 0; for (const [n, t, v] of ev) {
  if (n === 'hoof' && t > 2.9 && (t < 18.5 || t > 22)) { put(t, hoof[h++ % 3], 0.5, h % 2 ? -0.15 : 0.15); put(t, grass, 0.12); }
  if (n === 'cut' && t > 0.5) { put(t - 0.25, whoosh, 0.24, v % 2 ? 0.4 : -0.4); put(t + 0.03, pop, 0.22); }
  if (n === 'asyk') { put(t, bell(SC[v % 9]), 0.24, 0.2); put(t + 0.06, bell(SC[(v + 2) % 9]), 0.14, -0.2); }
  if (n === 'name') { for (let i = 0; i < 6; i++) put(t + 0.1 + i * 0.055, thump, 0.34, -0.5 + i * 0.2); put(t + 0.45, bell(12), 0.12); }
}
[0, 3, 7, 12, 15, 19].forEach((s, i) => put(17.5 + i * 0.07, bell(s), 0.2, -0.4 + i * 0.16)); for (let t = 18.9; t < 21.9; t += 0.571) put(t, flap, 0.42); put(18.7, wind, 0.36);
// лёгкое эхо и сборка
for (const [d, g] of [[0.187, 0.16], [0.311, 0.1]]) { const k = Math.round(d * SR); for (let i = N - 1; i >= k; i--) { L[i] += Rr[i - k] * g; Rr[i] += L[i - k] * g; } }
const b = Buffer.alloc(44 + N * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { const f = Math.min(1, (N - i) / (SR * 0.5)); b.writeInt16LE((Math.tanh(L[i] * 0.8 * f) * 32000) | 0, 44 + i * 4); b.writeInt16LE((Math.tanh(Rr[i] * 0.8 * f) * 32000) | 0, 46 + i * 4); }
writeFileSync('film/sound.wav', b); const c = {}; for (const e of ev) c[e[0]] = (c[e[0]] || 0) + 1; console.log('звук готов, событий:', JSON.stringify(c));
