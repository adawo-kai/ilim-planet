// Геометрия мира: путь по планете, рельеф, остановки.
import { Vector3 } from 'three';
export const R = 16;
export const N = 8; // остановок
const TAU = Math.PI * 2;
export function pathDir(t, o = new Vector3()) {
  const a = t * TAU, l = 0.24 * Math.sin(2 * a + 0.6) + 0.09 * Math.sin(5 * a);
  return o.set(Math.cos(a) * Math.cos(l), Math.sin(l), Math.sin(a) * Math.cos(l));
}
const e1 = new Vector3(), e2 = new Vector3();
export function pathFrame(t, f) {
  pathDir(t, f.up); pathDir(t + 0.0015, e1); pathDir(t - 0.0015, e2);
  f.fwd.copy(e1).sub(e2); f.fwd.addScaledVector(f.up, -f.fwd.dot(f.up)).normalize();
  f.right.crossVectors(f.fwd, f.up).normalize();
  return f;
}
export const frame = () => ({ up: new Vector3(), fwd: new Vector3(), right: new Vector3() });
// точка в стороне от пути: s вправо, a вперёд (в единицах длины)
export function offset(f, s, a, o = new Vector3()) {
  return o.copy(f.up).multiplyScalar(R).addScaledVector(f.right, s).addScaledVector(f.fwd, a).normalize();
}
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const sm = (t) => t * t * (3 - 2 * t);
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}
const PS = 360, PP = Array.from({ length: PS }, (_, i) => pathDir(i / PS));
export function pathDist(d) { let m = -1; for (const p of PP) { const q = p.x * d.x + p.y * d.y + p.z * d.z; if (q > m) m = q; } return Math.acos(Math.min(1, m)) * R; }
export function pathNear(d) { let m = -1, k = 0; for (let i = 0; i < PS; i++) { const p = PP[i], q = p.x * d.x + p.y * d.y + p.z * d.z; if (q > m) { m = q; k = i; } } return { t: k / PS, dist: Math.acos(Math.min(1, m)) * R }; }
export const LAKES = [
  { c: offset(pathFrame(3 / N, frame()), 9.6, 2.6), r: 4.6 },
  { c: offset(pathFrame(5.55 / N, frame()), -5.6, 0), r: 2.3 },
];
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function lakeDist(d) { let m = 1e9; for (const l of LAKES) m = Math.min(m, Math.acos(Math.min(1, l.c.dot(d))) * R - l.r - (noise(d.x * 7, d.y * 7, d.z * 7) - 0.5) * 1.6); return m; }
const HILL = offset(pathFrame(0, frame()), 6.2, -0.2);
export function height(d) {
  const far = pathDist(d), ld = lakeDist(d);
  const roll = (noise(d.x * 4 + 9, d.y * 4, d.z * 4) - 0.5) * 0.7 * ss(1.2, 4, far);
  let r = 0, a = 1, f = 3.1;
  for (let i = 0; i < 4; i++) { const n = 1 - Math.abs(noise(d.x * f + 31, d.y * f + 7, d.z * f) * 2 - 1); r += n * n * a; a *= 0.48; f *= 2.1; }
  const mt = ss(6.2, 11, far) * ss(0.2, 3.5, ld) * Math.pow(Math.max(0, r - 0.42), 1.25) * 3.7;
  const hq = Math.acos(Math.min(1, HILL.dot(d))) * R, hill = 1.75 * ss(5.0, 1.6, hq) * ss(1.2, 3.2, far);
  const land = roll * (1 - 0.8 * ss(5, 2, hq)) + mt * ss(3, 6, hq) + hill;
  return ld < 1.1 ? land * ss(0, 1.1, ld) - 0.42 * ss(0.5, -0.7, ld) : land;
}
