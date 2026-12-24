// Мягкие формы: функции расстояния + сетка методом surface nets.
// Модели собираются заранее (tools/bake.mjs); в браузере так строятся только буквы имени (letters.js).
export const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
};
const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
const len3 = Math.hypot;

export const sphere = (c, r) => (x, y, z) => len3(x - c[0], y - c[1], z - c[2]) - r;
export const ellipsoid = (c, r) => (x, y, z) => {
  const px = x - c[0], py = y - c[1], pz = z - c[2];
  const k0 = len3(px / r[0], py / r[1], pz / r[2]);
  const k1 = len3(px / r[0] ** 2, py / r[1] ** 2, pz / r[2] ** 2);
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
export const capsule = (a, b, r1, r2 = r1) => {
  const d = V.sub(b, a), dd = V.dot(d, d) || 1e-9;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const h = cl((px * d[0] + py * d[1] + pz * d[2]) / dd, 0, 1);
    return len3(px - d[0] * h, py - d[1] * h, pz - d[2] * h) - (r1 + (r2 - r1) * h);
  };
};
export const box = (c, s, r = 0.03) => (x, y, z) => {
  const qx = Math.abs(x - c[0]) - s[0] + r, qy = Math.abs(y - c[1]) - s[1] + r, qz = Math.abs(z - c[2]) - s[2] + r;
  return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
};
// усечённый конус по оси Y: снизу y0/r0, сверху y1/r1, со скруглением
export const cone = (c, y0, y1, r0, r1, r = 0.04) => {
  const h = (y1 - y0) / 2 - r, cy = (y0 + y1) / 2;
  const R0 = Math.max(r0 - r, 0), R1 = Math.max(r1 - r, 0);
  return (x, y, z) => {
    const qx = len3(x - c[0], z - c[2]), qy = y - c[1] - cy;
    const k2x = R1 - R0, k2y = 2 * h;
    const cax = qx - Math.min(qx, qy < 0 ? R0 : R1), cay = Math.abs(qy) - h;
    const t = cl(((R1 - qx) * k2x + (h - qy) * k2y) / (k2x * k2x + k2y * k2y), 0, 1);
    const cbx = qx - R1 + k2x * t, cby = qy - h + k2y * t;
    const s = cbx < 0 && cay < 0 ? -1 : 1;
    return s * Math.sqrt(Math.min(cax * cax + cay * cay, cbx * cbx + cby * cby)) - r;
  };
};
export const torus = (c, R, r, axis = 'y') => (x, y, z) => {
  let px = x - c[0], py = y - c[1], pz = z - c[2];
  if (axis === 'x') [px, py] = [py, px];
  if (axis === 'z') [pz, py] = [py, pz];
  return len3(len3(px, pz) - R, py) - r;
};
// ломаная-жгут, например завиток «рога барана»
export const cord = (pts, r) => {
  const s = [];
  for (let i = 0; i < pts.length - 1; i++) s.push(capsule(pts[i], pts[i + 1], r));
  return (x, y, z) => { let d = 1e9; for (const f of s) { const v = f(x, y, z); if (v < d) d = v; } return d; };
};
export const rotY = (f, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => f(c * x - s * z, y, s * x + c * z); };
export const rotX = (f, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => f(x, c * y + s * z, -s * y + c * z); };
export const rotZ = (f, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => f(c * x + s * y, -s * x + c * y, z); };
export const move = (f, t) => (x, y, z) => f(x - t[0], y - t[1], z - t[2]);
export const cut = (f, g) => (x, y, z) => Math.max(f(x, y, z), -g(x, y, z));
export const both = (f, g) => (x, y, z) => Math.max(f(x, y, z), g(x, y, z));
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

// parts: [{ f, c:'#rrggbb', k }] , bounds: [min,max], h: шаг сетки
export function mesh(parts, bounds, h) {
  const P = parts.map((p) => ({ f: p.f, k: p.k ?? 0.05, c: hex(p.c) }));
  const D = (x, y, z) => { let d = 1e9; for (const p of P) d = d === 1e9 ? p.f(x, y, z) : smin(d, p.f(x, y, z), p.k); return d; };
  const [mn, mx] = bounds;
  const n = [0, 1, 2].map((i) => Math.ceil((mx[i] - mn[i]) / h) + 1);
  const [nx, ny, nz] = n, at = (i, j, k) => i + nx * (j + ny * k);
  const g = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[at(i, j, k)] = D(mn[0] + i * h, mn[1] + j * h, mn[2] + k * h);
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = []; let m = 0;
    for (let q = 0; q < 8; q++) { const v = g[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; c.push(v); if (v < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, cnt = 0;
    for (const [a, b] of E) {
      if ((c[a] < 0) === (c[b] < 0)) continue;
      const t = c[a] / (c[a] - c[b]);
      const ax = a & 1, ay = (a >> 1) & 1, az = a >> 2, bx = b & 1, by = (b >> 1) & 1, bz = b >> 2;
      sx += ax + (bx - ax) * t; sy += ay + (by - ay) * t; sz += az + (bz - az) * t; cnt++;
    }
    vid[at(i, j, k)] = pos.length / 3;
    pos.push(mn[0] + (i + sx / cnt) * h, mn[1] + (j + sy / cnt) * h, mn[2] + (k + sz / cnt) * h);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = g[at(i, j, k)] < 0;
    if (s !== g[at(i + 1, j, k)] < 0) quad(vid[at(i, j - 1, k - 1)], vid[at(i, j, k - 1)], vid[at(i, j, k)], vid[at(i, j - 1, k)], !s);
    if (s !== g[at(i, j + 1, k)] < 0) quad(vid[at(i - 1, j, k - 1)], vid[at(i - 1, j, k)], vid[at(i, j, k)], vid[at(i, j, k - 1)], !s);
    if (s !== g[at(i, j, k + 1)] < 0) quad(vid[at(i - 1, j - 1, k)], vid[at(i, j - 1, k)], vid[at(i, j, k)], vid[at(i - 1, j, k)], !s);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), col = new Uint8Array(N * 3), e = h * 0.5;
  for (let v = 0; v < N; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    let gx = D(x + e, y, z) - D(x - e, y, z), gy = D(x, y + e, z) - D(x, y - e, z), gz = D(x, y, z + e) - D(x, y, z - e);
    const l = len3(gx, gy, gz) || 1;
    nor.set([gx / l, gy / l, gz / l], v * 3);
    let best = 1e9, bc = P[0].c;
    for (const p of P) { const d = p.f(x, y, z); if (d < best - 1e-5) { best = d; bc = p.c; } }
    col.set(bc, v * 3);
  }
  return { pos: new Float32Array(pos), nor, col, idx: new Uint32Array(idx) };
}
export function join(...ms) {
  const N = ms.reduce((s, m) => s + m.pos.length, 0), I = ms.reduce((s, m) => s + m.idx.length, 0);
  const o = { pos: new Float32Array(N), nor: new Float32Array(N), col: new Uint8Array(N), idx: new Uint32Array(I) };
  let a = 0, b = 0;
  for (const m of ms) { o.pos.set(m.pos, a); o.nor.set(m.nor, a); o.col.set(m.col, a); for (let i = 0; i < m.idx.length; i++) o.idx[b + i] = m.idx[i] + a / 3; a += m.pos.length; b += m.idx.length; }
  return o;
}
