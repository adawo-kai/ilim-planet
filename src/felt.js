// Материал «войлок»: стандартное освещение three.js + слои ворса + нитяной шум.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 }, uShellMax: { value: 6 }, uNight: { value: 0 }, uRim: { value: new THREE.Color('#ffffff') }, uRimK: { value: 0.5 }, uWool: { value: null }, uFar: { value: new THREE.Color('#8fd0da') }, uFog: { value: 0.0 }, uNear: { value: 5.2 },
};
export function makeWool(size = 48) {
  const n = size, a = new Uint8Array(n * n * n * 4), rnd = mulberry(7);
  const base = [0, 1, 2, 3].map((c) => { const m = [16, 8, 8, 24][c], g = new Float32Array(m * m * m).map(() => rnd()); return { m, g }; });
  const s = (t) => t * t * (3 - 2 * t);
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) {
    const { m, g } = base[c], fx = (x / n) * m, fy = (y / n) * m, fz = (z / n) * m, i = fx | 0, j = fy | 0, k = fz | 0, u = s(fx - i), v = s(fy - j), w = s(fz - k);
    const G = (p, q, r) => g[(p % m) + m * ((q % m) + m * (r % m))], L = (p, q, t) => p + (q - p) * t;
    a[(x + n * (y + n * z)) * 4 + c] = 255 * L(L(L(G(i, j, k), G(i + 1, j, k), u), L(G(i, j + 1, k), G(i + 1, j + 1, k), u), v), L(L(G(i, j, k + 1), G(i + 1, j, k + 1), u), L(G(i, j + 1, k + 1), G(i + 1, j + 1, k + 1), u), v), w);
  }
  const t = new THREE.Data3DTexture(a, n, n, n);
  t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  U.uWool.value = t;
}
export const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const VHEAD = `attribute float aShell; uniform float uShellMax,uLen,uTime; varying float vSh; varying vec3 vFP; varying vec3 vWN;\n`;
const VBODY = String.raw`
  vSh = uShellMax > 0.5 ? aShell / uShellMax * (uShellMax < 1.5 ? 0.45 : 1.0) : 0.0;
  vFP = position * uScale;
  float lenK = 1.0;
  __LENK__
  transformed += normalize(objectNormal) * vSh * uLen * lenK;
`;
const FHEAD = `precision highp sampler3D; uniform sampler3D uWool; uniform float uShellMax,uLen,uTime,uNight,uDens,uRimK,uFog,uNear; uniform vec3 uRim,uFar; varying float vSh; varying vec3 vFP; varying vec3 vWN;
float strands(vec3 p){ vec3 w = texture(uWool, p*0.11).gba - 0.5; vec3 q = p + w*2.6; float a = texture(uWool, q*0.21).r, b = texture(uWool, q.zxy*0.47+0.3).r;
  float r = 1.0-abs(a*2.0-1.0)*1.7, s = 1.0-abs(b*2.0-1.0)*1.9; return clamp(max(r, s*0.92),0.0,1.0); }\n`;

export function felt(o = {}) {
  const own = { uLen: { value: o.len ?? 0.05 }, uDens: { value: o.dens ?? 7 }, uScale: { value: 1 }, ...(o.uniforms || {}) };
  const m = new THREE.MeshStandardMaterial({ vertexColors: o.vertexColors ?? true, roughness: 1, metalness: 0, map: o.map || null, alphaToCoverage: true, side: o.side ?? THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = VHEAD + 'uniform float uScale;\n' + (o.vhead || '') + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VBODY.replace('__LENK__', o.vlen || '') + (o.vbody || ''));
    s.fragmentShader = FHEAD + (o.fhead || '') + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float fib = strands(vFP*uDens);
        float aa = 1.0; if (vSh > 0.001) { float th = 0.18 + vSh*0.74; aa = clamp((fib-th)/max(fwidth(fib)*1.4, 0.03) + 0.5, 0.0, 1.0); if (aa < 0.04) discard; } // сначала отсечь пустоту, потом считать цвет
        ${o.fcolor || ''}
        diffuseColor.a = aa;
        float glow = 0.0;
        { vec3 c0 = diffuseColor.rgb; float k = smoothstep(0.35,0.6,c0.r)*smoothstep(0.22,0.4,c0.g)*(1.0-smoothstep(0.03,0.16,c0.b)); glow = k*uNight; }
        ${o.fglow || ''}
        diffuseColor.rgb *= mix(0.62, 1.16, fib*0.62 + vSh*0.38);
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 g = texture(uWool, vFP*uDens*0.33).rgb - 0.5; normal = normalize(normal + g*0.55); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float nv = clamp(dot(normal, normalize(vViewPosition)),0.0,1.0); float r = pow(1.0-nv, 2.6);
          totalEmissiveRadiance += (diffuseColor.rgb*0.75+0.12) * uRim * r * uRimK * (0.5+0.5*vSh) ;
          totalEmissiveRadiance += diffuseColor.rgb * glow * 2.4; }`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uFar, clamp((length(vViewPosition)-14.0)*0.028,0.0,1.0)*uFog);`);
  };
  m.customProgramCacheKey = () => 'felt' + (o.key || '');
  m.userData.own = own;
  return m;
}
const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
depthMat.onBeforeCompile = (s) => {
  s.vertexShader = 'attribute float aShell;\n' + s.vertexShader.replace(/}\s*$/, ' if (aShell > 0.5) gl_Position = vec4(2.0,2.0,2.0,1.0);\n}');
};
export const MAX_SHELLS = 11;
// Один предмет или россыпь: экземпляры = места × слои ворса (слой за слоем, поэтому число слоёв меняется через count)
export function feltMesh(geo, mat, places = null) {
  const P = places ? places.length : 1, n = P * MAX_SHELLS, g = geo.clone();
  const sh = new Float32Array(n), im = new THREE.InstancedMesh(g, mat, n), I = new THREE.Matrix4();
  for (let s = 0; s < MAX_SHELLS; s++) for (let i = 0; i < P; i++) { sh[s * P + i] = s; im.setMatrixAt(s * P + i, places ? places[i] : I); }
  g.setAttribute('aShell', new THREE.InstancedBufferAttribute(sh, 1));
  im.customDepthMaterial = depthMat; im.castShadow = im.receiveShadow = true;
  im.onBeforeShadow = () => { im.userData.keep = im.count; im.count = im.userData.live; }; im.onAfterShadow = () => { im.count = im.userData.keep; };
  im.userData.places = places; im.userData.live = P;
  im.setShells = (k) => { im.count = im.userData.live * (Math.min(k, MAX_SHELLS - 1) + 1); };
  if (!places) im.computeBoundingSphere(); else im.frustumCulled = false;
  return im;
}
// оставить только места, видимые из-за горизонта
const v = new THREE.Vector3();
export function cullScatter(im, camDir, minDot, shells) {
  const pl = im.userData.places, vis = []; for (const m of pl) { v.setFromMatrixPosition(m).normalize(); if (v.dot(camDir) > minDot) vis.push(m); }
  const K = Math.min(shells, MAX_SHELLS - 1) + 1, a = im.geometry.getAttribute('aShell');
  let q = 0; for (let s = 0; s < K; s++) for (const m of vis) { im.setMatrixAt(q, m); a.array[q++] = s; }
  im.count = q; im.visible = q > 0; im.instanceMatrix.needsUpdate = true; a.needsUpdate = true; im.userData.live = vis.length;
}
export async function loadModels(url, onProgress) {
  const res = await fetch(url), total = +res.headers.get('x-size') || 0, rd = res.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProgress?.(got, total); }
  let buf = await new Blob(parts).arrayBuffer();
  if (new Uint8Array(buf, 0, 2)[0] === 0x1f && new Uint8Array(buf, 0, 2)[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), b = 4 + hl, out = {};
  const lin = new Float32Array(256).map((_, i) => { const c = i / 255; return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  for (const [k, h] of Object.entries(head)) {
    const q = new Uint16Array(buf, b + h.p, h.n * 3), pos = new Float32Array(h.n * 3), c8 = new Uint8Array(buf, b + h.c, h.n * 3), col = new Float32Array(h.n * 3);
    for (let i = 0; i < pos.length; i++) { const a = i % 3; pos[i] = h.mn[a] + (q[i] / 65535) * (h.mx[a] - h.mn[a]); col[i] = lin[c8[i]]; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, b + h.nr, h.n * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(h.w === 2 ? new Uint16Array(buf, b + h.i, h.ic) : new Uint32Array(buf, b + h.i, h.ic), 1));
    out[k] = g;
  }
  return out;
}
