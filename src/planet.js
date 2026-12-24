// Сама планета: 20 граней икосаэдра с рельефом, лоскуты войлока со швами, дорога-шырдак.
import * as THREE from 'three';
import { R, height, pathFrame, frame, lakeDist, pathDist, offset } from './world.js';
import { felt, feltMesh, MAX_SHELLS } from './felt.js';

const PLANET_F = `
varying float vH; varying float vL; varying vec3 vDir;
vec3 h33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
vec3 pal(float h){ // лоскуты: трава, степь, охра, бирюза
  if(h<.30) return vec3(.105,.29,.085); if(h<.52) return vec3(.235,.38,.055); if(h<.68) return vec3(.045,.20,.10); if(h<.82) return vec3(.62,.33,.035); if(h<.93) return vec3(.40,.43,.10); return vec3(.02,.24,.22); }
`;
const PLANET_C = `
  vec3 d = normalize(vDir), P = d*5.2 + (texture(uWool, d*1.3).gba-.5)*.55; vec3 ip = floor(P), fp = fract(P);
  float F1=9., F2=9.; vec3 c1=vec3(0.), c2=vec3(0.); float hh=0.;
  for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec3 g=vec3(float(i),float(j),float(k)); vec3 o=h33(ip+g); vec3 r=g+o-fp; float q=dot(r,r); if(q<F1){F2=F1;c2=c1;F1=q;c1=r;hh=h33(ip+g+7.).x;} else if(q<F2){F2=q;c2=r;} }
  float edge = dot(.5*(c1+c2), normalize(c2-c1)); vec3 tg = normalize(cross(normalize(c2-c1), d));
  vec3 col = pal(hh); float seam = smoothstep(.035,.0,edge);
  col *= mix(1., .55, smoothstep(.12,.0,edge)); 
  float dash = step(.42, fract(dot(P,tg)*8.0)); float st = smoothstep(.0135,.008,abs(edge-.07))*dash;
  float snow = smoothstep(1.25,1.75,vH + (fib-.5)*.7), rock = smoothstep(.55,1.1,vH)*(1.-snow);
  col = mix(col, vec3(.19,.12,.20)*(.8+.5*hh), rock); col = mix(col, vec3(.93,.90,.86), snow);
  col = mix(col, vec3(.90,.82,.62), st*(1.-snow)*(1.-smoothstep(-.1,.5,-vL)));
  float shore = smoothstep(.75,.45,vL); col = mix(col, vec3(.86,.74,.50), shore);
  float water = smoothstep(.22,.05,vL); float wv = sin(vL*7.5 + uTime*.9 + texture(uWool,d*2.).g*5.);
  vec3 wc = mix(vec3(.008,.17,.36), vec3(.02,.38,.50), smoothstep(-2.4,.1,vL)); wc = mix(wc, vec3(.75,.90,.90), smoothstep(.86,.97,wv)*.75);
  col = mix(col, wc, water); diffuseColor.rgb = col;
`;
const SITEHILL = offset(pathFrame(0, frame()), 6.2, -0.2);
export function buildPlanet() {
  const mat = felt({ key: 'planet', vertexColors: false, len: 0.13, dens: 4.2, vlen: 'lenK = aHL.z;', vhead: 'attribute vec3 aHL; varying float vH; varying float vL; varying vec3 vDir;\n', vbody: 'vH=aHL.x; vL=aHL.y; vDir=position;', fhead: PLANET_F, fcolor: PLANET_C, fglow: 'glow = 0.0;' });
  const src = new THREE.IcosahedronGeometry(1, 0).getAttribute('position'), group = new THREE.Group(), n = 52;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3(), d = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), q = new THREE.Vector3(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
  const at = (dir, o) => o.copy(dir).multiplyScalar(R + height(dir));
  for (let f = 0; f < 20; f++) {
    A.fromBufferAttribute(src, f * 3); B.fromBufferAttribute(src, f * 3 + 1); Cc.fromBufferAttribute(src, f * 3 + 2);
    const pos = [], nor = [], hl = [], idx = [], id = (i, j) => (i * (i + 1)) / 2 + j;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= i; j++) {
      d.copy(A).multiplyScalar(1 - i / n).addScaledVector(B, (i - j) / n).addScaledVector(Cc, j / n).normalize();
      t1.set(d.y, -d.x, 0.123).cross(d).normalize(); t2.crossVectors(d, t1);
      const e = 0.012, h = height(d); p0.copy(d).multiplyScalar(R + h);
      at(q.copy(d).addScaledVector(t1, e).normalize(), p1); at(q.copy(d).addScaledVector(t2, e).normalize(), p2);
      p1.sub(p0); p2.sub(p0); p1.cross(p2).normalize(); if (p1.dot(d) < 0) p1.negate();
      pos.push(p0.x, p0.y, p0.z); nor.push(p1.x, p1.y, p1.z); { const pd = pathDist(d), ld = lakeDist(d); hl.push(Math.min(h, SITEHILL.dot(d) > 0.93 ? 0.2 : 9), ld, (pd < 0.95 ? 0.25 : Math.min(1, 0.25 + (pd - 0.95) * 1.5)) * (ld < 0.2 ? 0.45 : 1)); }
      if (i < n) { idx.push(id(i, j), id(i + 1, j), id(i + 1, j + 1)); if (j < i) idx.push(id(i, j), id(i + 1, j + 1), id(i, j + 1)); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aHL', new THREE.Float32BufferAttribute(hl, 3)); g.setIndex(idx);
    const m = feltMesh(g, mat); m.castShadow = true; m.userData.c = A.clone().add(B).add(Cc).normalize(); group.add(m);
  }
  return group;
}
function shyrdak() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
  const red = '#b81826', ink = '#17131d', milk = '#f6ead2', och = '#eaa31f';
  x.fillStyle = red; x.fillRect(0, 0, 512, 512);
  for (const s of [0, 1]) { x.save(); if (s) { x.translate(512, 0); x.scale(-1, 1); }
    x.fillStyle = ink; x.fillRect(0, 0, 74, 512); x.fillStyle = milk; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(12, i * 64); x.lineTo(60, i * 64 + 32); x.lineTo(12, i * 64 + 64); x.fill(); }
    x.fillStyle = och; x.fillRect(74, 0, 12, 512); x.restore(); }
  // «кочкор мүйүз»
  const hornAt = (cx, cy, k, col) => { x.save(); x.translate(cx, cy); x.scale(k, k); x.strokeStyle = col; x.lineWidth = 30; x.lineCap = 'round'; x.lineJoin = 'round';
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.beginPath(); x.moveTo(0, 104); x.lineTo(0, 10); x.bezierCurveTo(6, -92, 122, -96, 120, -14); x.bezierCurveTo(118, 44, 48, 40, 54, -8); x.stroke(); x.beginPath(); x.moveTo(0, 70); x.quadraticCurveTo(54, 74, 74, 104); x.stroke(); x.restore(); } x.restore(); };
  hornAt(256, 128, 0.94, milk); x.save(); x.translate(0, 0); hornAt(256, 384, -0.94, milk); x.restore();
  x.fillStyle = och; for (const y of [0, 256, 512]) { x.beginPath(); x.moveTo(256, y - 20); x.lineTo(280, y); x.lineTo(256, y + 20); x.lineTo(232, y); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function buildRoad() {
  const own = { uUnroll: { value: 1 } }, W = 0.88, S = 900, K = 6, pos = [], nor = [], uv = [], idx = [], f = frame(), p = new THREE.Vector3(), q = new THREE.Vector3(); let len = 0; const last = new THREE.Vector3();
  for (let i = 0; i <= S; i++) { pathFrame(i / S, f); q.copy(f.up).multiplyScalar(R); if (i) len += q.distanceTo(last); last.copy(q);
    for (let j = 0; j <= K; j++) { const s = (j / K) * 2 - 1; p.copy(f.up).multiplyScalar(R + 0.09).addScaledVector(f.right, s * W).normalize(); const h = Math.max(0, height(p)); p.multiplyScalar(R + h + 0.12 - 0.05 * Math.pow(Math.abs(s), 6)); pos.push(p.x, p.y, p.z); nor.push(f.up.x, f.up.y, f.up.z); uv.push(j / K, len); } }
  const rep = Math.round(len / (2 * W)); for (let i = 1; i < uv.length; i += 2) uv[i] *= rep / len;
  for (let i = 0; i < S; i++) for (let j = 0; j < K; j++) { const a = i * (K + 1) + j, b = a + K + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = feltMesh(g, felt({ key: 'road', vertexColors: false, map: shyrdak(), len: 0.045, dens: 8, uniforms: own, side: THREE.DoubleSide, fhead: 'uniform float uUnroll;\n', fcolor: `if (vMapUv.y > uUnroll*${rep.toFixed(1)}) discard;`, fglow: 'glow = 0.0;' }));
  m.castShadow = false; m.frustumCulled = false; m.userData.own = own; return m;
}
