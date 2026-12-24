// Звук целиком синтезируется: щипок комуза (Карплус — Стронг), топот, ветер. По умолчанию выключен.
let ac, out, timer, on = false, bar = 0; const cache = {};
const SC = [0, 3, 5, 7, 10, 12, 15, 17], base = 146.83;
function pluck(f) {
  if (cache[f]) return cache[f]; const sr = ac.sampleRate, n = sr * 1.6 | 0, p = Math.round(sr / f), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), r = new Float32Array(p).map(() => Math.random() * 2 - 1);
  for (let k = 0; k < 2; k++) for (let i = 1; i < p; i++) r[i] = (r[i] + r[i - 1]) * 0.5; let prev = 0;
  for (let i = 0; i < n; i++) { const v = r[i % p]; d[i] = v * 0.9; r[i % p] = (v + prev) * 0.4982; prev = v; } return (cache[f] = b);
}
function note(semi, t, g) { const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = pluck(+(base * 2 ** (semi / 12)).toFixed(1)); a.gain.value = g; s.connect(a).connect(out); s.start(t); }
const RIFF = [[0, 0], [3, 1], [4, 1.5], [3, 2], [2, 2.5], [1, 3], [0, 3.5]], RIFF2 = [[5, 0], [4, 0.5], [3, 1], [4, 1.5], [2, 2], [1, 3], [0, 3.5]];
function play() { if (!on) return; const t = ac.currentTime + 0.08, q = 0.36, r = bar % 4 === 3 ? RIFF2 : RIFF; for (const [i, b] of r) { note(SC[(i + (bar % 4 === 2 ? 1 : 0)) % 8], t + b * q, 0.3); if (b % 1 === 0) note(-12 + (bar % 4 === 1 ? 5 : 0), t + b * q, 0.2); } bar++; timer = setTimeout(play, q * 4000); }
export function toggle() {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination);
    const n = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = l * 5; } const w = ac.createBufferSource(), wg = ac.createGain(); w.buffer = n; w.loop = true; wg.gain.value = 0.05; w.connect(wg).connect(out); w.start(); }
  on = !on; ac.resume(); out.gain.setTargetAtTime(on ? 0.75 : 0, ac.currentTime, 0.1); clearTimeout(timer); if (on) play(); return on;
}
export const quiet = (h) => { if (ac) h ? ac.suspend() : on && ac.resume(); };
export function hoof(run) { if (!on) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150 + Math.random() * 40, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.07); g.gain.setValueAtTime(0.16 + run * 0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1); o.connect(g).connect(out); o.start(t); o.stop(t + 0.12); }
export function chime(k) { if (!on) return; [0, 4, 7, 12].forEach((s, i) => note(12 + SC[k % 8] * 0 + s, ac.currentTime + i * 0.08, 0.35)); }
