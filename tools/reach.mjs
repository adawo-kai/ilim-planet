// До каждого асыка можно доехать? Заливка по планете от дороги с теми же запретами, что и в игре.
import { Vector3 } from 'three';
import { R, pathFrame, frame, offset, height, lakeDist, pathDir } from '../src/world.js';
import { ASYKS } from '../src/content.js';
const pts = [], n = 60000, g = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y); pts.push(new Vector3(Math.cos(g * i) * r, y, Math.sin(g * i) * r)); }
const free = pts.map((d) => lakeDist(d) > 0.25 && height(d) < 2.0), cell = (d) => [d.x, d.y, d.z].map((v) => Math.floor(v * 40)), map = new Map(); pts.forEach((d, i) => { if (!free[i]) return; const k = cell(d).join(); (map.get(k) || map.set(k, []).get(k)).push(i); });
const seen = new Set(), st = []; const near = (d, w) => { const [a, b, c] = cell(d), o = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const j of map.get([a + x, b + y, c + z].join()) || []) if (pts[j].angleTo(d) * R < w) o.push(j); return o; };
for (const j of near(pathDir(0.02), 0.35)) { seen.add(j); st.push(j); } while (st.length) for (const j of near(pts[st.pop()], 0.3)) if (!seen.has(j) && height(pts[j]) < 1.9) { seen.add(j); st.push(j); }
let bad = 0; ASYKS.forEach(([t, s], i) => { const d = offset(pathFrame(t, frame()), s, 0); let m = 99; for (const j of seen) m = Math.min(m, pts[j].angleTo(d) * R); const ok = m < 0.8; if (!ok) bad++; console.log(i, ok ? 'можно взять' : 'НЕЛЬЗЯ', 'ближе всего', m.toFixed(2), '| до озера', lakeDist(d).toFixed(2), 'высота', height(d).toFixed(2)); });
process.exit(bad ? 1 : 0);
