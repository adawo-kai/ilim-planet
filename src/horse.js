// Конь и всадник: игрушка на суставах, походка зависит от скорости.
import * as THREE from 'three';
import { felt, feltMesh } from './felt.js';
export function buildHorse(M) {
  const gold = { value: 0 }, mat = felt({ key: 'horse', len: 0.045, dens: 13, uniforms: { uGold: gold }, fhead: 'uniform float uGold;\n', fcolor: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0,.50,.07)*(0.75+dot(diffuseColor.rgb,vec3(.8))), uGold*step(dot(diffuseColor.rgb,vec3(1.)),1.2)*0.92);', fglow: 'glow = uGold*.1;' });
  const riderMat = felt({ key: 'rider', len: 0.022, dens: 18, fglow: 'glow = 0.0;' }), all = [];
  const part = (g, m = mat) => { const x = feltMesh(M[g], m); all.push(x); return x; }, G = () => new THREE.Group();
  const root = G(), body = G(); root.add(body); body.add(part('horseBody'));
  const head = G(); head.position.set(0, 1.6, 0.8); head.add(part('horseHead')); body.add(head);
  const tail = G(); tail.position.set(0, 1.1, -0.68); tail.add(part('horseTail')); body.add(tail);
  const legs = [[0.15, 0.36, 0], [-0.15, 0.36, 1], [0.15, -0.44, 2], [-0.15, -0.44, 3]].map(([x, z]) => { const u = G(), l = G(); u.position.set(x, 0.9, z); l.position.set(0, -0.42, 0); u.add(part('legUp')); l.add(part('legLow')); u.add(l); body.add(u); return { u, l }; });
  const rider = G(); rider.position.set(0, 1.27, -0.06); rider.add(part('rider', riderMat)); body.add(rider);
  const wings = [1, -1].map((s) => { const w = G(); w.position.set(s * 0.2, 1.2, 0.1); w.scale.set(s, 1, 1); const m = feltMesh(M.wing, felt({ key: 'wing', len: 0.04, dens: 12, side: THREE.DoubleSide, fglow: 'glow*=.14;' })); w.add(m); all.push(m); w.visible = false; body.add(w); return w; });
  let ph = 0, step = 0; const st = { v: 0, air: 0 };
  return {
    root, all, gold, wings, onStep: null,
    update(dt, speed, air, calm, t = performance.now() / 1000) { // speed в ед./с: рысь ~3, галоп ~9
      st.v += (speed - st.v) * Math.min(1, dt * 7); st.air += (air - st.air) * Math.min(1, dt * 5);
      const v = st.v, run = THREE.MathUtils.smoothstep(v, 4, 8), go = THREE.MathUtils.smoothstep(v, 0.05, 1.2);
      ph += dt * (go * 5.5 + Math.min(v, 14) * 0.95) * (1 - 0.6 * st.air);
      const tr = [0, Math.PI, Math.PI, 0], ga = [0, 0.75, 3.3, 4.0];
      legs.forEach((L, i) => {
        const o = ph + tr[i] * (1 - run) + ga[i] * run, A = go * (0.42 + 0.42 * run), hind = i > 1 ? 1 : 0;
        let up = Math.sin(o) * A, lo = -Math.max(0, Math.cos(o)) * go * (0.75 + 0.75 * run) * (hind ? -0.35 : -1) * 1;
        lo = Math.max(0, Math.cos(o)) * go * (0.8 + 0.7 * run);
        if (st.air > 0.01) { up = THREE.MathUtils.lerp(up, hind ? 0.75 : -0.85, st.air); lo = THREE.MathUtils.lerp(lo, hind ? 0.35 : 1.15, st.air); }
        L.u.rotation.x = -up; L.l.rotation.x = lo;
      });
      const bob = Math.sin(ph * (run > 0.5 ? 1 : 2) + 0.6);
      body.position.y = go * (0.03 + 0.09 * run) * bob; body.rotation.x = go * run * 0.11 * Math.sin(ph + 2.2) - st.air * 0.16;
      head.rotation.x = (1 - go) * 0.05 * Math.sin(t * 1.1) * calm + go * 0.12 * Math.sin(ph + 0.4) - 0.1 * run; head.rotation.y = (1 - go) * 0.22 * Math.sin(t * 0.45) * calm;
      tail.rotation.x = 0.1 + run * 0.95 + 0.12 * Math.sin(ph * 1 + 1); tail.rotation.y = Math.sin(t * 1.7) * 0.2 * (1 - run) * calm;
      rider.position.y = 1.27 + go * 0.055 * Math.max(0, Math.sin(ph * (run > 0.5 ? 1 : 2) + 1.5)); rider.rotation.x = run * 0.2 + go * 0.05 * Math.sin(ph + 1);
      wings.forEach((w, i) => { const f = Math.sin(t * (st.air > 0.3 ? 11 : 2.2)); w.rotation.z = (i ? -1 : 1) * (0.25 + f * (0.12 + 0.55 * st.air)); });
      const s = Math.floor(ph / (Math.PI / (run > 0.5 ? 1.5 : 1))); if (s !== step) { step = s; if (go > 0.5 && st.air < 0.2) this.onStep?.(run); }
    },
  };
}
