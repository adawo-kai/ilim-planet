// Имя гостя войлочными буквами: шрифт → поле расстояний → объём → сетка. Работает прямо в браузере, имя никуда не отправляется.
import * as THREE from 'three';
import { mesh } from './sdf.js';
const COLORS = ['#c21f2c', '#e8a126', '#138a8c', '#fff9ee'], S = 72, PADPX = 14; // S — высота шрифта в пикселях
export const MAX = 12;
export const clean = (s) => (s || '').normalize('NFC').replace(/[^\p{L}\p{N} -]/gu, '').replace(/\s+/g, ' ').trim().slice(0, MAX).trim();
const FONT = `900 ${S}px "Dela Gothic One", "Onest Variable", system-ui, sans-serif`;
// точное евклидово расстояние (Фельзенсвальб — Хуттенлохер), квадрат
function edt(g, w, h) {
  const n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const line = (m) => { let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < m; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * (q - r)); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; } };
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; line(h); for (let y = 0; y < h; y++) g[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = g[y * w + x]; line(w); for (let x = 0; x < w; x++) g[y * w + x] = d[x]; }
}
function glyph(ctx, ch) {
  const mt = ctx.measureText(ch), w = Math.ceil(mt.width) + PADPX * 2, h = Math.ceil(S * 1.5) + PADPX * 2, cv = ctx.canvas; cv.width = w; cv.height = h;
  ctx.font = FONT; ctx.fillStyle = '#fff'; const base = Math.round(S * 1.08) + PADPX; ctx.fillText(ch, PADPX, base);
  const px = ctx.getImageData(0, 0, w, h).data, a = new Float64Array(w * h), b = new Float64Array(w * h); let any = false;
  for (let i = 0; i < w * h; i++) { const on = px[i * 4 + 3] > 127; any ||= on; a[i] = on ? 0 : 1e12; b[i] = on ? 1e12 : 0; }
  if (!any) return { adv: mt.width / S, empty: true };
  edt(a, w, h); edt(b, w, h); const d = new Float32Array(w * h); for (let i = 0; i < d.length; i++) d[i] = (Math.sqrt(a[i]) - Math.sqrt(b[i])) / S;
  // в единицах «высота шрифта = 1», начало в базовой линии
  const f = (x, y) => { const u = Math.min(w - 1.001, Math.max(0, x * S + PADPX)), v = Math.min(h - 1.001, Math.max(0, base - y * S)), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * w + i; return (d[k] * (1 - p) + d[k + 1] * p) * (1 - q) + (d[k + w] * (1 - p) + d[k + w + 1] * p) * q; };
  return { adv: mt.width / S, f, w: w / S, h: h / S, base: base / S };
}
export async function nameGeometry(name) {
  const text = clean(name).toLocaleUpperCase('ru'); if (!text) return null;
  await Promise.all([document.fonts.load(FONT, text), document.fonts.load(`900 ${S}px "Onest Variable"`, text)]).catch(() => {});
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); ctx.font = FONT;
  const gl = [...text].map((c) => { ctx.font = FONT; return glyph(ctx, c); }), gap = 0.03, wide = gl.reduce((s, g) => s + g.adv + gap, -gap);
  const k = Math.min(2.5, 6.8 / wide), dep = Math.max(0.12, 0.17 * Math.min(1, k / 2)), R = 0.06, P = [], N = [], C = [], I = [], pins = [], lift = 0.25 + 1.3 * Math.min(1, Math.max(0, (2.5 - k) / 0.9)); // длинное имя висит выше всадника
  let x = (-wide * k) / 2, n = 0, ci = 0;
  for (const g of gl) {
    if (!g.empty) {
      const F = (X, Y, Z) => { const a = g.f(X / k, Y / k) * k + R, b = Math.abs(Z) - dep + R; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - R; };
      const m = mesh([{ f: F, c: COLORS[ci++ % 4], k: 0 }], [[-0.12 * k, -0.34 * k, -dep - 0.12], [(g.adv + 0.12) * k, 1.12 * k, dep + 0.12]], Math.max(0.045, k * 0.024));
      const ox = x, mid = ox + (g.adv * k) / 2, oy = lift + (ci % 2 ? 0.05 : -0.03) * k; pins.push([mid, oy + 0.6 * k]); // буквы висят на нитках чуть вразнобой
      for (let i = 0; i < m.pos.length; i += 3) { P.push(m.pos[i] + ox, m.pos[i + 1] + oy, m.pos[i + 2]); }
      for (const v of m.nor) N.push(v);
      for (const v of m.col) { const c = v / 255; C.push(c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); }
      for (const v of m.idx) I.push(v + n);
      n += m.pos.length / 3;
    }
    x += (g.adv + gap) * k;
  }
  if (!n) return null;
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I);
  return { geo: G, text, pins };
}
