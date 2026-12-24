import * as THREE from 'three';
import { T, LANGS, ASYKS, planetOf } from './content.js';
import { R, N, pathFrame, frame, offset, height, pathDist, pathNear, lakeDist, noise } from './world.js';
import { U, makeWool, loadModels, felt, feltMesh, cullScatter, mulberry } from './felt.js';
import { buildPlanet, buildRoad } from './planet.js';
import { buildHorse } from './horse.js';
import { buildPost } from './post.js';
import * as snd from './audio.js';

let FT = new URLSearchParams(location.search).get('t'); FT = FT === null ? null : +FT; // отладка: закрепить остановку
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], B = document.body;
const L = LANGS[document.documentElement.lang] ? document.documentElement.lang : 'ru', tx = T[L], Q = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const { lerp, clamp, smoothstep: sst, damp } = THREE.MathUtils;
const V3 = () => new THREE.Vector3();

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, powerPreference: 'high-performance' }); } catch { B.classList.remove('loading'); B.classList.add('no3d'); }
if (renderer) start().catch((e) => { console.error(e); B.classList.remove('loading'); B.classList.add('no3d'); });

async function start() {
  // ---------- качество ----------
  const small = Math.min(screen.width, screen.height) < 700;
  const TIERS = [{ dpr: 0.75, sh: 1, ms: 0, sm: 512, half: true }, { dpr: 1, sh: 2, ms: 0, sm: 512 }, { dpr: 1.35, sh: 4, ms: 2, sm: 1024 }, { dpr: 1.6, sh: 6, ms: 4, sm: 2048 }, { dpr: 2, sh: 9, ms: 4, sm: 2048 }];
  let tier = Q.has('q') ? +Q.get('q') : small || touch ? 2 : 3, W = 0, H = 0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  const post = buildPost(renderer), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.3, 160);
  makeWool();
  const M = await loadModels('/models.bin.gz', (g) => { $('#bar').style.width = Math.min(92, 6 + (g / 2.0e6) * 86) + '%'; });
  await new Promise((r) => setTimeout(r, 20));

  // ---------- мир ----------
  const planet = buildPlanet(), road = buildRoad(); scene.add(planet, road);
  const statics = [], scat = [], rnd = mulberry(20), F = Array.from({ length: N }, (_, i) => pathFrame(i / N, frame()));
  const NF = 'float nd=length(vViewPosition)*1.7; if (nd<uNear && fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)>smoothstep(uNear*.55,uNear,nd)) discard;', mat = felt({ key: 'obj', len: 0.055, dens: 9, fcolor: NF }), matDim = felt({ key: 'objdim', len: 0.055, dens: 9, fcolor: NF, fglow: 'glow*=.12;' }), matBig = felt({ key: 'obj', len: 0.085, dens: 6.5 });
  const basis = new THREE.Matrix4(), xA = V3(), tmp = V3(), tmp2 = V3();
  // поставить предмет: направление, куда смотрит (вектор), масштаб
  function place(dir, face, sc = 1, lift = 0, o = new THREE.Matrix4()) {
    const z = V3().copy(face).addScaledVector(dir, -face.dot(dir)).normalize(), x = V3().crossVectors(dir, z);
    return o.makeBasis(x, dir, z).scale(tmp.set(sc, sc, sc)).setPosition(V3().copy(dir).multiplyScalar(R + height(dir) + lift));
  }
  // где стоит постройка и камера у каждой остановки
  const SITE = [
    { m: L === 'en' ? 'name_en' : 'name_ru', s: 5.6, a: -0.3, k: 1.12, cam: [-10.2, 2.5, -1.6], look: [2.4, 1.05, -0.2], lift: -0.05 },
    { m: 'jaw', s: 3.9, a: 1.9, k: 1.05 }, { m: 'school', s: 4.2, a: 2.2, k: 0.98 }, { m: 'house', s: 4.0, a: 2.2, k: 0.95 },
    { m: 'podium', s: 3.8, a: 2.0, k: 1 }, { m: 'tower', s: 3.8, a: 2.0, k: 1.05 }, { m: 'cinema', s: 3.9, a: 2.2, k: 1 }, { m: 'balbal', s: 3.0, a: 1.7, k: 1.15 },
  ];
  const chair = { fab: { value: new THREE.Color('#c21f2c') } };
  const film = {};
  SITE.forEach((S, i) => {
    S.cam ??= [-2.9, 3.0, -6.0]; S.look ??= [1.75, 0.95, 1.5];
    S.dir = offset(F[i], S.s, S.a);
    const face = V3().addScaledVector(F[i].right, S.cam[0] - S.s).addScaledVector(F[i].fwd, i ? (S.cam[2] - S.a) * 0.8 : 0);
    S.mat = place(S.dir, face, S.k, S.lift || 0);
    S.obj = new THREE.Group(); S.obj.matrixAutoUpdate = false; S.obj.matrix.copy(S.mat); scene.add(S.obj);
    const extra = i === 6 ? { key: 'cinema', fcolor: `if (vFP.y>0.6 && vFP.y<1.94 && vFP.x>-1.14 && vFP.x<0.82 && vFP.z>0.33) { vec2 q=vec2((vFP.x+0.16)/0.98,(vFP.y-1.27)/0.66); float tt=uTime*.45; float ho=-.25+.22*sin(q.x*3.+tt*3.)+.1*sin(q.x*7.-tt*2.); vec3 s=mix(vec3(.95,.42,.12),vec3(.12,.2,.55),q.y*.5+.5); s=mix(s,vec3(1.,.82,.25),smoothstep(.27,.23,length(q-vec2(.45*cos(tt),.25)))); s=mix(s,vec3(.05,.22,.2),step(q.y,ho)); s=mix(s,vec3(.7,.06,.1),step(q.y,ho-.32)); diffuseColor.rgb=s; }`, fglow: 'if (vFP.y>0.6 && vFP.y<1.94 && vFP.x>-1.14 && vFP.x<0.82 && vFP.z>0.33) glow=max(glow,.25+uNight*.35);' } : null;
    const me = feltMesh(M[S.m], extra ? felt({ len: 0.055, dens: 9, ...extra }) : i === 0 ? felt({ key: 'name', len: 0.075, dens: 8, fglow: 'glow=0.0;' }) : S.m === 'school' ? matDim : mat); S.obj.add(me); if (!i) S.word = me; statics.push(me);
    if (S.m === 'podium') { const c = feltMesh(M.chair, felt({ key: 'chair', len: 0.055, dens: 9, uniforms: { uFab: chair.fab }, fhead: 'uniform vec3 uFab;\n', fcolor: 'if (dot(diffuseColor.rgb,vec3(1.))>2.4) diffuseColor.rgb = uFab;', fglow: 'glow=0.0;' })); c.position.y = 0.44; S.obj.add(c); statics.push(c); S.spin = c; }
    S.r = i === 0 ? 0 : i === 7 ? 1.0 : 1.85;
    S.camDir = offset(F[i], S.cam[0], S.cam[2]);
  });
  const extraYurt = (i, s, a, k) => { const d = offset(F[i], s, a), f = V3().addScaledVector(F[i].right, -s).addScaledVector(F[i].fwd, -a - 3); return { m: place(d, f, k), d, r: 1.5 * k }; };
  const yurts = [extraYurt(3, 1.9, 6.4, 0.8), extraYurt(3, 5.8, 6.2, 0.68), extraYurt(0, 3.4, 5.6, 0.9), extraYurt(0, 3.6, -6.2, 0.8), extraYurt(6, 7.4, 5.0, 0.8), extraYurt(1, -5.2, 6.2, 0.8), extraYurt(4, -5.4, 5.6, 0.75)];
  const solid = [...SITE.filter((s) => s.r).map((s) => ({ d: s.dir, r: s.r })), ...yurts];
  const free = (d, r) => { for (const s of solid) if (Math.acos(clamp(s.d.dot(d), -1, 1)) * R < s.r + r) return false; { const q = tmp2.copy(d).multiplyScalar(R), s = q.dot(F[0].right), a = q.dot(F[0].fwd); if (F[0].up.dot(d) > 0.5 && s > -12 && s < 7.2 && Math.abs(a + 0.8) < 2.6 + Math.max(0, s) * 0.25 + (r > 0.45 ? 1.2 : 0)) return false; } for (const s of SITE) if (s.camDir.angleTo(d) * R < 3.4) return false; for (let i = 1; i < N; i++) for (const k of [0.3, 0.55, 0.8]) if (tmp2.copy(SITE[i].camDir).lerp(SITE[i].dir, k).normalize().angleTo(d) * R < 1.5) return false; return true; };
  function scatter(name, n, mt, ok, size, shells, minDot = 0.36) {
    const pl = [], d = V3(), f = V3(); let guard = 0;
    while (pl.length < n && guard++ < n * 60) { d.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); const l = d.length(); if (l > 1 || l < 0.1) continue; d.multiplyScalar(1 / l); if (!ok(d, pathDist(d), height(d), lakeDist(d))) continue; f.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5); pl.push(place(d.clone(), f, size[0] + rnd() * (size[1] - size[0]), -0.04)); }
    const im = feltMesh(M[name], mt, pl); im.userData.shells = shells; im.userData.minDot = minDot; scene.add(im); scat.push(im); return im;
  }
  const green = felt({ key: 'tree', len: 0.12, dens: 5, fcolor: 'float nd=length(vViewPosition)*1.0; if (nd<uNear && fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)>smoothstep(uNear*.55,uNear,nd)) discard;', fglow: 'glow=0.0;' });
  scatter('spruce', 460, green, (d, p, h, l) => p > 2.4 && l > 1.2 && h < 1.5 && noise(d.x * 5, d.y * 5 + 3, d.z * 5) > (p < 4 ? 0.62 : 0.42) && free(d, 0.7), [0.65, 1.35], 5);
  const trees = scat.at(-1).userData.places.map((m) => ({ d: V3().setFromMatrixPosition(m).normalize(), r: 0.22 * m.getMaxScaleOnAxis() }));
  scatter('stone', 120, mat, (d, p, h, l) => p > 1.4 && l > 0.3 && free(d, 0.4), [0.4, 1.1], 3);
  scatter('tulip', 420, felt({ key: 'tulip', len: 0.02, dens: 16, fglow: 'glow=0.0;' }), (d, p, h, l) => p > 1.15 && p < 5 && l > 0.9 && noise(d.x * 9, d.y * 9, d.z * 9) > 0.5 && free(d, 0.0), [0.75, 1.25], 2, 0.6);
  scatter('sheep', 46, felt({ key: 'sheep', len: 0.07, dens: 10, fglow: 'glow=0.0;', vbody: 'transformed.y += pow(abs(sin(uTime*2.6 + dot(instanceMatrix[3].xyz, vec3(3.1,1.7,2.3)))), 3.0)*0.13*step(0.0, sin(uTime*0.37 + dot(instanceMatrix[3].xyz, vec3(1.3,2.9,0.7))));' }), (d, p, h, l) => p > 1.7 && p < 6 && l > 1 && noise(d.x * 3 + 5, d.y * 3, d.z * 3) > 0.52 && free(d, 0.5), [0.8, 1.15], 6);
  const yim = feltMesh(M.yurt, mat, yurts.map((y) => y.m)); yim.userData.shells = 4; yim.userData.minDot = 0.3; scene.add(yim); scat.push(yim);

  solid.push(...trees); // сквозь ёлки конь не ездит
  // облака на нитках
  const clouds = [], cm = felt({ key: 'cloud', len: 0.22, dens: 2.6, fglow: 'glow=0.0;' }), thread = new THREE.MeshBasicMaterial({ color: '#fff3d8' });
  for (let i = 0; i < 13; i++) { const g = new THREE.Group(), c = feltMesh(M.cloud, cm), t = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 40, 4), thread); t.position.y = 20.4; g.add(c, t); const f = pathFrame((i + 0.5) / 13, frame()), d = offset(f, (i % 2 ? 1 : -1) * (4 + rnd() * 5) + (i % 3 === 0 ? 2 : 0), 0), s = 0.75 + rnd() * 0.7; if (d.angleTo(SITE[0].dir) * R < 9) continue; c.castShadow = false; clouds.push({ g, d, s, h: 5.4 + rnd() * 1.8, ph: rnd() * 6 }); scene.add(g); statics.push(c); }
  // солнце и луна тоже на нитках
  const hang = (n, col, k) => { const g = new THREE.Group(), m = feltMesh(M[n], new Proxy(felt({ key: n, len: 0.1, dens: 4, fglow: `glow=${k.toFixed(2)};` }), {})), t = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 60, 4), thread); t.position.y = 31; m.castShadow = m.receiveShadow = false; g.add(m, t); scene.add(g); statics.push(m); return g; };
  const sunB = hang('sunball', 0, 0.34), moonB = hang('moonball', 0, 0.3);
  { const w = SITE[0].word; w.position.y = 1.2; for (const px of L === 'en' ? [-1.75, -0.8, 0.2, 1.35] : [-2.12, -0.75, 0.63, 2.13]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 30, 4), thread); t.position.set(px, 16.6, 0); w.add(t); } }
  // асыки
  const beamG = new THREE.CylinderGeometry(0.1, 0.26, 4.4, 12, 1, true), beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float v; void main(){ v=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float v; void main(){ gl_FragColor=vec4(vec3(1.,.68,.16)*pow(1.-v,1.6)*.55,1.); }' });
  const AS = ASYKS.map(([t, s]) => { const f = pathFrame(t, frame()), g = feltMesh(M.asyk, felt({ key: 'asyk', len: 0.03, dens: 13, fglow: 'glow=0.35;' })), d = offset(f, s, 0); g.visible = false; g.scale.setScalar(1.5); { const r = new THREE.Mesh(beamG, beamM); r.position.y = 1.9; g.add(r); } scene.add(g); statics.push(g); return { g, d, got: false }; });

  const horse = buildHorse(M); scene.add(horse.root); horse.onStep = snd.hoof;
  const roll = feltMesh(M.roll, mat); scene.add(roll); statics.push(roll);

  // ---------- небо и свет ----------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, up: { value: V3() }, ...U }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp sampler3D; uniform sampler3D uWool; uniform vec3 a,b,up; uniform float uNight,uTime; varying vec3 d;
    float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
    void main(){ vec3 n=normalize(d); float y=dot(n,up); vec3 w=texture(uWool,n*1.1).gba-.5; float f=1.-abs(texture(uWool,n*3.2+w*.35).r*2.-1.)*1.5; vec3 c=mix(b,a,smoothstep(-.27,.07,y+w.x*.10)); c*=.93+.13*f;
      vec3 q=n*17., i=floor(q); float k=h(i); vec3 sw=i+.5+(vec3(h(i+3.),h(i+5.),h(i+9.))-.5)*.3; if(k>.52 && uNight>.2 && abs(length(sw)-17.)<.2){ vec3 sc=normalize(sw)*17.; vec3 r=q-sc; vec3 e1=normalize(cross(sc,up+.013)), e2=normalize(cross(e1,sc)); float an=h(i+11.)*.9; vec2 v=mat2(cos(an),-sin(an),sin(an),cos(an))*vec2(dot(r,e1),dot(r,e2)); float z=.10+.13*h(i+17.); float s=max(smoothstep(.026,.012,abs(v.x))*smoothstep(z,z-.03,abs(v.y)),smoothstep(.026,.012,abs(v.y))*smoothstep(z,z-.03,abs(v.x))); c+=s*smoothstep(.25,.9,uNight)*vec3(1.,.86,.55)*(.6+.4*sin(uTime*1.5+k*90.))*1.2; }
      gl_FragColor=vec4(c,1.); }` })); sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
  const key = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#bfe6ff', '#7a5a3a', 1.2); key.castShadow = true; key.shadow.camera.left = key.shadow.camera.bottom = -13; key.shadow.camera.right = key.shadow.camera.top = 13; key.shadow.camera.near = 1; key.shadow.camera.far = 60; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.05; scene.add(key, key.target, hemi);
  const lamp = new THREE.PointLight('#ffb04a', 0, 9, 1.6); scene.add(lamp);
  const col = (a) => a.map((c) => new THREE.Color(c));
  const DAY = { top: col(['#1597bd', '#0f83bb', '#118fae', '#1a7fa6', '#d2572c', '#4b2370', '#141243', '#0a0c2b']), hor: col(['#ffd884', '#8fdcdc', '#ffdf8e', '#ffc673', '#ffbd55', '#f26a4c', '#6a3c8e', '#2c3a7a']), sun: col(['#ffe2b5', '#fff3dc', '#ffeccb', '#ffd9a0', '#ffb066', '#ff8a6a', '#8f9cff', '#8aa0ff']), pw: [3.3, 3.5, 3.4, 3.3, 3.1, 2.3, 1.35, 1.25], amb: [1.25, 1.35, 1.3, 1.2, 1.05, 0.95, 0.8, 0.75], sky: col(['#bfe8ff', '#c8efff', '#cdeeff', '#bfe0f0', '#ffc9a0', '#c79be8', '#7f8de8', '#7488e0']), gr: col(['#8a6a3c', '#7f7a48', '#8a7440', '#8a6a3c', '#8c4a2c', '#6a3352', '#2c2650', '#1e2148']), n: [0, 0, 0, 0.08, 0.3, 0.75, 1, 1], az: [-0.9, -0.6, -0.4, -0.75, -1.0, -1.05, -0.5, -0.7], el: [0.95, 1.05, 1.0, 0.8, 0.55, 0.5, 0.85, 0.9] };
  const pick = (arr, t, o) => { const i = Math.min(N - 2, Math.floor(t)), f = clamp(t - i, 0, 1); return o ? o.copy(arr[i]).lerp(arr[i + 1], f) : lerp(arr[i], arr[i + 1], f); };

  // ---------- размер ----------
  const shift = { x: 0, y: 0 }; let fit = 1;
  // длинное имя гостя не должно вылезать из карточки
  function fitTitle() { const h = $('#s0 h1'); h.style.fontSize = h.style.overflowWrap = ''; if (h.scrollWidth > h.clientWidth) { h.style.fontSize = Math.max(15, Math.floor(parseFloat(getComputedStyle(h).fontSize) * h.clientWidth / h.scrollWidth * 0.98)) + 'px'; h.style.overflowWrap = 'anywhere'; } }
  addEventListener('resize', fitTitle);
  function resize() {
    W = innerWidth; H = $('#gl').clientHeight || innerHeight; const q = TIERS[tier]; renderer.setPixelRatio(Math.min(devicePixelRatio, q.dpr)); renderer.setSize(W, H, false);
    const pr = renderer.getPixelRatio(); post.size(Math.round(W * pr), Math.round(H * pr), q.ms); cam.aspect = W / H; fit = clamp(1.5 / cam.aspect, 1, 1.75); cam.fov = cam.aspect < 1 ? 46 : 36; cam.updateProjectionMatrix();
    if (key.shadow.mapSize.x !== q.sm) { key.shadow.mapSize.set(q.sm, q.sm); key.shadow.map?.dispose(); key.shadow.map = null; }
    U.uShellMax.value = q.sh; [...statics, ...horse.all, road].forEach((m) => m.setShells(q.sh)); horse.all.forEach((m) => m.setShells(Math.min(q.sh, 7))); planet.children.forEach((m) => m.setShells(Math.min(q.sh, 7))); cullT = 0; layout();
  }
  let secs = [], secH = 1, cullT = 0;
  function layout() { secs = $$('.stop'); secH = secs[0].offsetHeight; }
  let keepF = null, keepW = innerWidth; // при повороте экрана остаёмся на той же остановке
  addEventListener('resize', () => { if (innerWidth !== keepW) { keepW = innerWidth; keepF ??= S.lf ?? 0; } clearTimeout(resize.t); resize.t = setTimeout(() => { resize(); if (keepF !== null) { if (!S.ride) scrollTo(0, keepF * secH); else backY = keepF * secH; keepF = null; } }, 120); });

  // ---------- состояние ----------
  const S = { t: 0, tv: 0, face: 1, ride: false, riseT: 0, pos: V3(), hd: V3(), v: 0, y: 0, vy: 0, intro: calm || Q.has('t') ? 1 : 0, won: false, tt: 0, zoom: 0 };
  const cf = frame(), cp = V3(), cl = V3(), cu = V3(0, 1, 0), wantP = V3(), wantL = V3(), wantU = V3(), hp = V3();
  function storyT() { const f = clamp(scrollY / secH, 0, N - 1), i = Math.floor(f), r = f - i; return i + sst(r, 0.26, 0.94) ; }
  const keys = {}, KEY = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ShiftLeft: 'f', ShiftRight: 'f', Space: 'j' }, joy = { x: 0, y: 0, id: null, ox: 0, oy: 0, up: false };
  addEventListener('keydown', (e) => { if (S.ride && KEY[e.code] && !(e.code === 'Space' && e.target.closest?.('#end'))) { keys[KEY[e.code]] = 1; e.preventDefault(); } if (S.ride && e.code === 'Escape') leave(); });
  addEventListener('keyup', (e) => { if (KEY[e.code]) keys[KEY[e.code]] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  const cv = $('#gl');
  cv.addEventListener('pointerdown', (e) => { if (!S.ride) return; if (joy.id === null) { joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; cv.setPointerCapture(e.pointerId); if (e.pointerType === 'touch') { const j = $('#joy'); j.hidden = false; j.style.translate = `${e.clientX}px ${e.clientY}px`; j.firstElementChild.style.translate = '0 0'; } } else joy.up = true; });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) { joy.x = clamp((e.clientX - joy.ox) / 70, -1, 1); joy.y = clamp((joy.oy - e.clientY) / 70, -1, 1); $('#joy').firstElementChild.style.translate = `${joy.x * 38}px ${-joy.y * 38}px`; } });
  const drop = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('#joy').hidden = true; } joy.up = false; }; cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
  let backY = 0, focusTo = null, moved = 0;
  // ---------- игра на время ----------
  const fill = (s, t) => s.replace('{t}', t.toLocaleString(L === 'en' ? 'en' : 'ru', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '\u00a0' + tx.sec);
  const dareT = (() => { const v = parseFloat((/[#&]dare=([\d.]+)/.exec(location.hash) || [])[1]); return v >= 5 && v < 1000 ? v : 0; })(); let myT = 0;
  if (dareT) { $('#dared').textContent = fill(tx.dared, dareT); $('#dared').hidden = false; }
  function finish() {
    myT = Math.max(0.1, Math.round(S.tt * 10) / 10); let best = 0; try { best = +localStorage.getItem('asyk') || 0; if (!best || myT < best) localStorage.setItem('asyk', myT); } catch {}
    $('#endt').textContent = fill(tx.done, myT); $('#endb').textContent = dareT ? (myT < dareT ? tx.beat : fill(tx.lost, dareT)) : best && myT >= best ? fill(tx.best, best) : best ? tx.newbest : ''; $('#endh').textContent = touch ? tx.winTouch : tx.win; $('#end').hidden = false; $('#clock').textContent = '';
  }
  function again() {
    S.won = false; S.tt = 0; S.y = S.vy = S.v = 0; myT = 0; AS.forEach((a) => { a.got = false; a.g.visible = true; }); horse.wings.forEach((w) => (w.visible = false)); $('#score b').textContent = 0; $('#end').hidden = true; $('#clock').textContent = '';
    pathFrame(0, cf); S.pos.copy(cf.up); S.hd.copy(cf.fwd); $('#hint').textContent = touch ? tx.hintTouch : tx.hint; moved = 0; $('#hint').classList.remove('gone'); $('#exit').focus({ preventScroll: true });
  }
  async function share(b, url, text, label) { if (touch && navigator.share) { navigator.share({ title: tx.title, text, url }).catch(() => {}); return; } try { await navigator.clipboard.writeText(text ? text + ' ' + url : url); b.textContent = tx.copied; } catch { b.textContent = tx.bar; } setTimeout(() => (b.textContent = label), 2500); }
  $('#again').addEventListener('click', again);
  $('#dare').addEventListener('click', (e) => { const u = location.origin + location.pathname + '#dare=' + myT; e.currentTarget.dataset.url = u; share(e.currentTarget, u, fill(tx.dareText, myT), tx.dare); });
  function ride(on, from) {
    if (on === S.ride) return; S.ride = on; B.classList.toggle('riding', on); $('.ride').hidden = !on;
    if (on) { backY = scrollY; if (!history.state?.ride) history.pushState({ ride: 1 }, ''); history.scrollRestoration = 'manual'; if (S.tt && !S.won) { cf.up.copy(S.pos); } else { pathFrame(S.t / N, cf); S.pos.copy(cf.up); S.hd.copy(cf.fwd); } S.v = 0; S.y = 0; $('#hint').textContent = S.won ? (touch ? tx.winTouch : tx.win) : touch ? tx.hintTouch : tx.hint; moved = 0; $('#hint').classList.remove('gone'); if (from) $('#exit').focus({ preventScroll: true }); }
    else { let b = 0, m = -1; for (let i = 0; i <= N - 1; i++) { const q = F[i].up.dot(S.pos); if (q > m) { m = q; b = i; } } layout(); scrollTo(0, Math.min(b * secH, document.documentElement.scrollHeight - innerHeight)); S.t = S.tv = b; focusTo = b; active = -1; setTimeout(() => (history.scrollRestoration = 'auto'), 400); }
    AS.forEach((a) => (a.g.visible = on && !a.got));
  }
  $$('.ridebtn').forEach((b) => b.addEventListener('click', (e) => ride(true, e.detail === 0))); const leave = () => (history.state?.ride ? history.back() : ride(false)); $('#exit').addEventListener('click', leave); addEventListener('popstate', () => { if (S.ride && !history.state?.ride) ride(false); });
  $('#endx').addEventListener('click', () => { $('#end').hidden = true; $('#exit').focus({ preventScroll: true }); });
  $('#snd').addEventListener('click', (e) => { const on = snd.toggle(); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.setAttribute('aria-label', on ? tx.soundOff : tx.soundOn); });
  document.addEventListener('visibilitychange', () => snd.quiet(document.hidden));
  $$('a[href^="#s"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); if (S.ride) ride(false); const i = +a.hash.slice(2); scrollTo({ top: Math.min(i * secH + (i && i < N - 1 ? 4 : 0), document.documentElement.scrollHeight - innerHeight), behavior: calm ? 'auto' : 'smooth' }); focusTo = i; if (active === i) active = -1; }));
  $$('.lang').forEach((a) => a.addEventListener('click', () => { a.href = LANGS[a.lang][0] + location.hash; }));
  const FAB = col(['#c21f2c', '#138a8c', '#e8a126', '#2b2f77', '#ef8a8f']); let last = 0, active = -1, fps = [], frames = 0, wasV = 0; const info = { calls: 0, tris: 0 };

  // в свободной езде сутки идут сами: туда и обратно примерно за четыре минуты
  function rideDay(dt) { S.dir ??= 1; S.day = (S.day ?? 0) + dt * 0.055 * S.dir; if (S.day > 6.6) S.dir = -1; if (S.day < 0.4) S.dir = 1; return S.day; }
  // уклон земли вокруг точки: вектор «в гору», длина — подъём на единицу пути
  const pf = frame(), gA = V3(), gB = V3(), gP = V3(), grad = V3();
  function slope(d, w, o = grad) { gA.set(0, 1, 0); if (Math.abs(d.y) > 0.9) gA.set(1, 0, 0); gA.addScaledVector(d, -gA.dot(d)).normalize(); gB.crossVectors(d, gA); const H = (v, k) => Math.max(0, height(gP.copy(d).addScaledVector(v, (k * w) / R).normalize())), a = (H(gA, 1) - H(gA, -1)) / (2 * w), b = (H(gB, 1) - H(gB, -1)) / (2 * w); return o.copy(gA).multiplyScalar(a).addScaledVector(gB, b); }
  function moveRide(dt) {
    const turn = (keys.l ? 1 : 0) - (keys.r ? 1 : 0) - joy.x, go = Math.max(-0.35, (keys.u ? 1 : 0) - (keys.d ? 0.35 : 0) + joy.y), top = (keys.f || Math.abs(joy.y) > 0.95 ? 9.5 : 5.6) * (S.y > 0.2 ? 1.25 : 1);
    S.v = damp(S.v, go * top, 2.6, dt); const a = turn * dt * (1.5 + 0.5 * Math.min(1, Math.abs(S.v) / 5)); S.hd.applyAxisAngle(S.pos, a);
    if (Math.abs(turn) < 0.12 && S.v > 0.5 && S.y < 0.5) { const q = pathNear(S.pos); if (q.dist < 1.7) { pathFrame(q.t, pf); const s = pf.fwd.dot(S.hd) < 0 ? -1 : 1, al = Math.abs(pf.fwd.dot(S.hd)); if (al > 0.6) { gP.copy(pf.fwd).multiplyScalar(s).addScaledVector(gB.copy(pf.up).sub(S.pos), R * 0.45).addScaledVector(S.hd, -1); S.hd.addScaledVector(gP, Math.min(1, dt * 5)).normalize(); } } } // у дороги конь сам держит её изгиб
    const nx = tmp.copy(S.pos).addScaledVector(S.hd, (S.v * dt) / R).normalize(); let ok = true;
    if (S.y < 1.5) { for (const s of solid) { const q = Math.acos(clamp(s.d.dot(nx), -1, 1)) * R; if (q < s.r + 0.45) { const push = tmp2.copy(nx).addScaledVector(s.d, -nx.dot(s.d)).normalize(); nx.copy(s.d).multiplyScalar(Math.cos((s.r + 0.46) / R)).addScaledVector(push, Math.sin((s.r + 0.46) / R)).normalize(); const side = V3().crossVectors(nx, push), sg = side.dot(S.hd) < 0 ? -1 : 1; if (push.dot(S.hd) < -0.2) S.hd.addScaledVector(side, sg * dt * 4 * Math.min(1, Math.abs(S.v))).normalize(); S.v *= 0.985; } } if (lakeDist(nx) < 0.25 && lakeDist(nx) < lakeDist(S.pos)) ok = false; if (height(nx) > 2.6 && height(nx) > height(S.pos)) ok = false;
      const st = slope(nx, 1).length(); if (st > 0.95) { grad.multiplyScalar(1 / st); const m = tmp2.copy(nx).sub(S.pos), up = m.dot(grad); if (up > 0) m.addScaledVector(grad, -up); m.addScaledVector(grad, (-Math.min(3, (st - 0.95) * 4) * dt) / R); nx.copy(S.pos).add(m).normalize(); const f = S.hd.dot(grad) * Math.sign(S.v || 1); if (f > 0.2) S.hd.addScaledVector(grad, -Math.sign(S.v || 1) * f * dt * 3 * Math.min(1, Math.abs(S.v))).normalize(); } }
    if (ok) S.pos.copy(nx); else S.v *= 0.8; S.hd.addScaledVector(S.pos, -S.hd.dot(S.pos)).normalize();
    const up = S.won && (keys.j || joy.up); S.vy = damp(S.vy, up ? 3.4 : -3.2, 3, dt); S.y = clamp(S.y + S.vy * dt, 0, 5.2); if (S.y === 0) S.vy = Math.max(0, S.vy);
    if (S.won) $('#end').classList.toggle('fly', S.y > 0.6);
    if (!S.won) { if (S.tt || Math.abs(S.v) > 0.3) { S.tt += S.real ?? dt; const s = Math.floor(S.tt) + (dareT ? ' / ' + Math.floor(dareT) : '') + ' ' + tx.sec; if ($('#clock').textContent !== s) $('#clock').textContent = s; } }
    if (Math.abs(S.v) > 1 && (moved += dt) > 6) $('#hint').classList.add('gone');
    { let m = 9, q = null; for (const s of AS) if (!s.got) { const a = s.d.angleTo(S.pos); if (a < m) { m = a; q = s; } } const ar = $('#arrow'); ar.toggleAttribute('hidden', !q); if (q) { const v = V3().copy(q.d).addScaledVector(S.pos, -q.d.dot(S.pos)); ar.style.rotate = Math.atan2(v.dot(cf.right), v.dot(S.hd)) + 'rad'; } }
    let nb = null; for (let i = 1; i < N; i++) if (SITE[i].dir.angleTo(S.pos) * R < 4.2) nb = i; const el = $('#near'); if (nb !== wasNear) { wasNear = nb; el.hidden = nb === null; if (nb !== null) { const s = tx.stops[nb]; el.href = s.a[0][1]; el.textContent = s.name + ' · ' + s.a[0][0]; } }
    AS.forEach((s, i) => { if (!s.got && s.d.angleTo(S.pos) * R < 1.15 && S.y < 1.6) { s.got = true; s.g.visible = false; snd.chime(i); const c = AS.filter((q) => q.got).length; $('#score b').textContent = c; if (c === 7) { S.won = true; finish(); horse.wings.forEach((w) => (w.visible = true)); $('#hint').textContent = touch ? tx.winTouch : tx.win; moved = 0; $('#hint').classList.remove('gone'); } } });
  }
  let wasNear = null;

  function tick(now) {
    let dt = Math.min(0.05, (now - last) / 1000 || 0.016); S.real = Math.min(1, (now - last) / 1000 || 0.016); last = now; if (Q.has('freeze')) dt = 0.016; step(dt, now / 1000);
  }
  function step(dt, time) {
    U.uTime.value = calm ? 3 : time; if (S.intro < 1) S.intro = Math.min(1, S.intro + dt / 3.4);
    let speed = 0;
    if (S.ride) { moveRide(dt); cf.up.copy(S.pos); cf.fwd.copy(S.hd); cf.right.crossVectors(cf.fwd, cf.up); speed = Math.abs(S.v); }
    else { const want = FT ?? storyT(), o = S.t; S.t = FT !== null ? want : damp(S.t, want, calm ? 30 : 3.6, dt); const v = ((S.t - o) / N) * Math.PI * 2 * R * 1.05 / dt; speed = Math.min(12, Math.abs(v)); if (Math.abs(v) > 0.25) S.face = Math.sign(v); if (S.test) speed = S.test; pathFrame(S.t / N, cf); S.y = S.film ? S.film.y || 0 : damp(S.y, 0, 4, dt); }
    // конь
    const gr = R + height(cf.up) + (pathDist(cf.up) < 0.9 ? 0.09 : 0.02); hp.copy(cf.up).multiplyScalar(gr + S.y); const dirF = tmp.copy(cf.fwd).multiplyScalar(S.ride ? 1 : S.face); if (!S.ride && !S.film) { const nr = Math.round(S.t), tw = nr ? (1 - sst(Math.abs(S.t - nr), 0.02, 0.14)) * 1.3 : 0; dirF.applyAxisAngle(cf.up, -tw * S.face); } const nU = V3().copy(cf.up); if (S.ride && S.y < 1) { const g = slope(cf.up, 0.7), l = g.length(); nU.addScaledVector(g, (-Math.min(l, 0.6) / Math.max(l, 1e-4)) * (1 - S.y)).normalize(); dirF.addScaledVector(nU, -dirF.dot(nU)).normalize(); }
    basis.makeBasis(xA.crossVectors(nU, dirF), nU, dirF); const qx = horse.q ||= new THREE.Quaternion().setFromRotationMatrix(basis); qx.slerp(new THREE.Quaternion().setFromRotationMatrix(basis), 1 - Math.exp(-dt * (S.ride ? 14 : 8))); horse.root.quaternion.copy(qx); horse.root.position.copy(hp); horse.update(dt, speed, S.y > 0.15 ? 1 : 0, calm ? 0 : 1, time); horse.gold.value = damp(horse.gold.value, S.won ? 1 : 0, 2, dt);
    // камера
    const T0 = S.t, near = Math.round(T0), w = S.ride ? 0 : 1 - sst(Math.abs(T0 - near), 0.10, 0.36), Si = SITE[near], add = (o, c, k = 1) => o.copy(hp).addScaledVector(cf.right, c[0] * k).addScaledVector(cf.up, c[1] * k).addScaledVector(cf.fwd, c[2] * k);
    const dist = lerp(fit, 1, 0.25), chase = S.ride ? [0, 2.9 + S.y * 0.12, -6.4] : [-2.2 * S.face, 2.9, -6.6 * S.face], chL = S.ride ? [0, 0.9, 2.2] : [0.6 * S.face, 0.8, 2.4 * S.face];
    add(wantP, chase, dist); add(wantL, chL);
    if (w > 0) { const pt = cam.aspect < 1 && near, k = near === 0 ? fit : pt ? dist * 1.12 : dist; wantP.lerp(add(tmp, Si.cam, k), w); wantL.lerp(add(tmp2, pt ? [Si.s * 0.68, 1.0, Si.a * 0.75] : Si.look), w); }
    const io = 1 - Math.pow(1 - S.intro, 3), far = S.film?.far ?? Math.max(1 - io, 0); wantU.copy(cf.up);
    if (far > 0.001) { wantP.lerp(tmp.copy(cf.right).multiplyScalar(-34 * fit).addScaledVector(cf.up, 40 * fit).applyAxisAngle(cf.up, (1 - io) * 1.2), far); wantL.lerp(tmp2.set(0, 0, 0), far); }
    const floor = R + height(tmp.copy(wantP).normalize()) + 0.9; if (wantP.length() < floor) wantP.setLength(floor);
    const kk = S.card || frames < 2 || FT !== null || S.intro < 1 ? 1 : 1 - Math.exp(-dt * (S.ride ? 5 : 6.5)); if (S.intro >= 1 && cp.distanceTo(wantP) > R * 0.9) { cp.copy(wantP); cl.copy(wantL); cu.copy(wantU); } cp.lerp(wantP, kk); { const fl = R + height(tmp.copy(cp).normalize()) + 0.8; if (cp.length() < fl) cp.setLength(fl); } cl.lerp(wantL, kk); cu.lerp(wantU, kk).normalize(); if (S.film?.cam) S.film.cam(cp, cl, cu, hp, cf); cam.position.copy(cp); cam.up.copy(cu); cam.lookAt(cl);
    const port = cam.aspect < 1, sx = S.card ? 0 : S.ride ? 0 : port ? 0 : H < 560 ? 0.21 : W > 820 ? (near === 0 ? 0.13 : 0.12) : 0.14, sy = S.ride || S.card ? 0 : port ? (S.film?.sy ?? 0.17) : 0; shift.x = damp(shift.x, sx * io, 4, dt); shift.y = damp(shift.y, sy * io, 4, dt); if (frames < 2 || FT !== null || S.card) { shift.x = sx; shift.y = sy; } cam.setViewOffset(W, H, -shift.x * W, shift.y * H, W, H);
    // время суток
    const td = S.film?.td ?? (S.ride ? rideDay(dt) : (S.day = T0)), sk = sky.material.uniforms; pick(DAY.top, td, sk.a.value); pick(DAY.hor, td, sk.b.value); sk.up.value.copy(cu); sky.position.copy(cam.position); U.uNight.value = pick(DAY.n, td); pick(DAY.sun, td, key.color); key.intensity = pick(DAY.pw, td); hemi.intensity = pick(DAY.amb, td); pick(DAY.sky, td, hemi.color); pick(DAY.gr, td, hemi.groundColor); hemi.position.copy(cf.up); pick(DAY.hor, td, U.uFar.value); U.uNear.value = damp(U.uNear.value, S.ride ? 7.4 : 5.2, 3, dt); U.uFog.value = (port ? 0.2 : 0.42) * (1 - far); U.uRim.value.copy(hemi.color).lerp(key.color, 0.4); U.uRimK.value = 0.62;
    const az = pick(DAY.az, td), el = pick(DAY.el, td); key.target.position.copy(hp); key.target.updateMatrixWorld(); const camR = tmp.crossVectors(tmp2.copy(cl).sub(cp).normalize(), cf.up).normalize(); key.position.copy(hp).addScaledVector(cf.up, 26 * Math.sin(el)).addScaledVector(camR, 26 * Math.cos(el) * Math.sin(az)).addScaledVector(tmp2.crossVectors(cf.up, camR), -26 * Math.cos(el) * Math.cos(az) * 0.5);
    if (far > 0.3) { key.shadow.camera.left = -13; }
    const back = tmp2.copy(cl).sub(cp); back.addScaledVector(cf.up, -back.dot(cf.up)).normalize(); const side = V3().crossVectors(back, cf.up);
    sunB.position.copy(cp).addScaledVector(back, 34).addScaledVector(side, port ? (S.film?.sunX ?? -5) : -3.5).addScaledVector(cf.up, lerp(S.ride ? 3 : port && !S.card ? 9 : 4.4, -13, sst(td, 3.4, 5.2))); moonB.position.copy(cp).addScaledVector(back, 34).addScaledVector(side, port ? 1.5 : -1.2).addScaledVector(cf.up, lerp(-16, port ? 2.5 : -0.6, sst(td, 4.8, 6))); for (const g of [sunB, moonB]) { basis.makeBasis(side, cf.up, back.clone().negate()); g.quaternion.setFromRotationMatrix(basis).multiply(new THREE.Quaternion().setFromAxisAngle(tmp.set(0, 0, 1), Math.sin(U.uTime.value * 0.6) * 0.05)); g.scale.setScalar(1.55); g.visible = far < 0.5 && (g === sunB ? td < 5.1 : td > 4.9); }
    // предметы
    if (S.pop !== undefined && S.pop < 1) { S.pop = Math.min(1, S.pop + dt / 0.9); const k = S.pop, e = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); SITE[0].word.scale.setScalar(Math.max(0.01, calm ? 1 : e)); }
    for (const c of clouds) { const d = tmp.copy(c.d); c.g.position.copy(d).multiplyScalar(R + c.h + Math.sin(U.uTime.value * 0.5 + c.ph) * 0.18); c.g.quaternion.setFromUnitVectors(tmp2.set(0, 1, 0), d); c.g.rotateY(c.ph + Math.sin(U.uTime.value * 0.23 + c.ph) * 0.5); const cd = sst(c.g.position.distanceTo(cam.position), 3, 6); c.g.scale.setScalar(Math.max(0.01, c.s * cd)); c.g.visible = d.dot(cf.up) > 0.45 && cd > 0.02 && !S.film?.clear; }
    SITE.forEach((s, i) => { s.obj.visible = s.dir.dot(cf.up) > 0.42 || far > 0.05; }); if (!S.film) SITE[0].word.visible = S.ride || S.t < 5.5; const pod = SITE[4].spin; pod.rotation.y = U.uTime.value * 0.45; { const k = (U.uTime.value * 0.4) % FAB.length, i = Math.floor(k); chair.fab.value.copy(FAB[i]).lerp(FAB[(i + 1) % FAB.length], sst(k - i, 0.75, 1)); }
    AS.forEach((a, i) => { if (!a.g.visible) return; a.g.position.copy(a.d).multiplyScalar(R + height(a.d) + 0.95 + Math.sin(U.uTime.value * 2 + i) * 0.12); a.g.quaternion.setFromUnitVectors(tmp2.set(0, 1, 0), a.d); a.g.rotateY(U.uTime.value * 1.4); });
    planet.children.forEach((m) => (m.visible = far > 0.05 || m.userData.c.dot(cf.up) > -0.05));
    const li = S.ride ? 3 : near, ld = SITE[li]; lamp.position.copy(ld.dir).multiplyScalar(R + 1.6).addScaledVector(tmp.copy(cp).sub(ld.dir.clone().multiplyScalar(R)).normalize(), 2.6); lamp.intensity = U.uNight.value * 16;
    // дорога раскатывается на вступлении
    const un = S.intro < 1 ? sst(S.intro, 0.12, 0.92) : 1; road.userData.own.uUnroll.value = un; roll.visible = un > 0.002 && un < 0.999; if (roll.visible) { const f = pathFrame(un, frame()); basis.makeBasis(f.right.clone().negate(), f.up, f.fwd); roll.quaternion.setFromRotationMatrix(basis); roll.rotateX(un * 90); roll.position.copy(f.up).multiplyScalar(R + height(f.up) + 0.4 * (1 - un * 0.4)); roll.scale.setScalar(1.25 - un * 0.4); }
    if (--cullT <= 0) { cullT = 14; const sh = U.uShellMax.value; scat.forEach((s) => cullScatter(s, cf.up, far > 0.05 ? -2 : s.userData.minDot, Math.min(sh, far > 0.05 ? 1 : s.userData.shells))); }
    post.fin.uniforms.uT.value = (time * 13) % 97; post.fin.uniforms.uTilt.value = S.ride ? 0.55 : port ? 0.7 : 0.9; post.fin.uniforms.uF.value.set(port ? 0.62 : 0.47, port ? 0.24 : 0.24); post.fin.uniforms.uBloom.value = 0.05 + 0.12 * U.uNight.value;
    key.shadow.autoUpdate = !TIERS[tier].half; if (TIERS[tier].half) key.shadow.needsUpdate = frames % 2 === 0;
    renderer.info.reset(); Object.assign(info, post.render(scene, cam)); frames++;
    // подписи
    if (!S.ride) { const f = clamp(scrollY / secH, 0, N - 1), i = Math.round(f), on = S.intro > 0.7 && Math.abs(f - i) < 0.34 ? i : -1; if (on === -1 && S.intro >= 1) { const go = f > S.lf ? Math.ceil(f) : f < S.lf ? Math.floor(f) : S.go ?? i; if (go !== S.go || $('#next').hidden) { S.go = go; $('#next').textContent = tx.next + ' ' + tx.stops[go].name; $('#next').hidden = false; } } else if (!$('#next').hidden) $('#next').hidden = true; if (keepF === null) S.lf = f;
      if (on !== active) { active = on; if (on >= 0 && S.intro >= 1) { const h = [on ? 's' + on : '', guest ? 'name=' + encodeURIComponent(guest) : '', dareT ? 'dare=' + dareT : ''].filter(Boolean).join('&'); history.replaceState(history.state, '', h ? '#' + h : location.pathname + location.search); } secs.forEach((s, k) => s.classList.toggle('on', k === on)); if (on >= 0 && focusTo === on) { focusTo = null; secs[on].querySelector('.card').focus({ preventScroll: true }); } $$('.dots a').forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'))); } }
    // подстройка качества
    if (!Q.has('q') && S.intro >= 1 && frames > 30) { fps.push(dt); if (fps.length === 90) { const m = fps.slice().sort((a, b) => a - b)[45]; fps = []; if (m > 0.024 && tier > 0) { tier--; resize(); } } }
  }
  // ---------- имя гостя на холме и открытка ----------
  const dlg = $('#namedlg'), inp = $('#nameinp'), msg = $('#namemsg'); let guest = '';
  const nice = () => guest.toLocaleLowerCase('ru').replace(/(^|[ -])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('ru'));
  async function setName(v) {
    const { nameGeometry } = await import('./letters.js'), g = await nameGeometry(v); if (!g) return false;
    const o = SITE[0].word, m = feltMesh(g.geo, o.material); m.setShells(TIERS[tier].sh); SITE[0].obj.remove(o); statics.splice(statics.indexOf(o), 1, m); if (o.userData.guest) o.geometry.dispose();
    for (const [px, py] of g.pins) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 30, 4), thread); t.position.set(px, py + 15, 0); m.add(t); } m.userData.guest = true; SITE[0].obj.add(m); SITE[0].word = m; S.pop = calm ? 1 : 0; if (!calm) m.scale.setScalar(0.01); guest = g.text; $('#s0 h1').textContent = planetOf(L, nice()); fitTitle(); $('#nameact').hidden = false; $$('.namebtn').forEach((b) => (b.textContent = tx.nameOther)); B.classList.add('named'); return true;
  }
  const link = () => location.origin + location.pathname + '#name=' + encodeURIComponent(guest);
  $$('.namebtn').forEach((b) => b.addEventListener('click', () => { msg.textContent = ''; dlg.showModal(); inp.select(); }));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  $('#nameform').addEventListener('submit', async (e) => { e.preventDefault(); if (!(await setName(inp.value).catch(() => false))) { msg.textContent = tx.nameBad; inp.focus(); return; } dlg.close(); active = -1; focusTo = 0; scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); });
  $('#namelink').addEventListener('click', (e) => share(e.currentTarget, link(), '', tx.share));
  function postcard() { // отдельный кадр 1080×1350 с вышитой рамкой
    const w = 1080, h = 1350, keep = { FT, S: { ...S, pos: S.pos, hd: S.hd }, p: cp.clone(), l: cl.clone(), u: cu.clone(), sx: shift.x, sy: shift.y, pr: renderer.getPixelRatio(), W, H, fit, fov: cam.fov, as: cam.aspect, pop: SITE[0].word.scale.x };
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); post.size(w, h, 4); W = w; H = h; cam.aspect = w / h; fit = 1.28; cam.fov = 46; cam.updateProjectionMatrix(); SITE[0].word.scale.setScalar(1); S.pop = 1; S.card = true; S.t = 0; FT = 0; cullT = 0; hp.set(0, 0, 0);
    for (let i = 0; i < 3; i++) step(0.05, 20);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(cv, 0, 0, w, h);
    x.strokeStyle = '#fff6e4'; x.lineWidth = 56; x.strokeRect(0, 0, w, h); x.beginPath(); x.roundRect(28, 28, w - 56, h - 56, 34); x.lineWidth = 34; x.stroke(); x.strokeStyle = '#c21f2c'; x.lineWidth = 6; x.setLineDash([26, 16]); x.lineCap = 'round'; x.beginPath(); x.roundRect(22, 22, w - 44, h - 44, 34); x.stroke();
    x.setLineDash([]); x.textAlign = 'center'; const s = planetOf(L, nice()); let fs = 82; do x.font = `400 ${--fs}px "Dela Gothic One", "Onest Variable"`; while (x.measureText(s).width > w - 230); const tw = Math.max(520, x.measureText(s).width);
    x.fillStyle = '#fff6e4'; x.beginPath(); x.roundRect(w / 2 - tw / 2 - 52, h - 300, tw + 104, 204, 40); x.fill(); x.fillStyle = '#1a1620'; x.fillText(s, w / 2, h - 205 + fs * 0.12); x.fillStyle = '#c21f2c'; x.font = '400 30px "Dela Gothic One"'; x.fillText('planeta-ilima.vercel.app', w / 2, h - 134);
    FT = keep.FT; S.t = keep.S.t; S.tv = keep.S.tv; S.pop = keep.S.pop; S.card = false; cp.copy(keep.p); cl.copy(keep.l); cu.copy(keep.u); shift.x = keep.sx; shift.y = keep.sy; SITE[0].word.scale.setScalar(keep.pop); resize(); step(0.001, performance.now() / 1000);
    return c;
  }
  $('#namecard').addEventListener('click', () => postcard().toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'planeta-' + guest.toLowerCase().replace(/ /g, '-') + '.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/jpeg', 0.92));
  { const m = /[#&]name=([^&]+)/.exec(location.hash); if (m) { let v = ''; try { v = decodeURIComponent(m[1]); } catch {} inp.value = v.slice(0, 24); await setName(v).catch(() => {}); S.pop = 1; SITE[0].word.scale.setScalar(1); } }
  function filmSize(w, h) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); post.size(w, h, 4); W = w; H = h; cam.aspect = w / h; fit = 1.75; cam.fov = 46; cam.updateProjectionMatrix(); S.card = true; }
  window.__p = { filmSize, yurts: yim, cull() { cullT = Math.min(cullT, 3); }, warm(t, v) { for (let i = 0; i < 12; i++) horse.update(0.03, v, S.y > 0.15 ? 1 : 0, 1, i * 0.03); cullT = 0; }, F, U, TH: THREE, pathFrame, get word() { return SITE[0].word; }, postcard, setName, step, at(t, v) { FT = t; S.test = v; }, win() { AS.forEach((a) => { a.got = true; a.g.visible = false; }); S.won = true; $('#score b').textContent = 7; $('#hint').textContent = touch ? tx.winTouch : tx.win; horse.wings.forEach((w) => (w.visible = true)); },
    go(t, speed = 0, intro = 1) {
      FT = t; S.test = speed;
      for (let i = 0; i < 40; i++) { S.intro = intro; step(0.03, 20 + i * 0.03); cullT = i > 36 ? 0 : 9; }
      const k = Math.round(t);
      secs.forEach((s, j) => s.classList.toggle('on', j === k && Math.abs(t - k) < 0.34));
      if (secs[k]) scrollTo(0, secs[k].offsetTop);
      active = k; S.intro = intro; if (intro < 1) secs.forEach((s) => s.classList.remove('on')); step(0.001, 21.3);
    }, S, info, horse, ride, AS, SITE, cam, renderer, get tier() { return tier; } };
  resize(); if (FT !== null) S.t = FT;
  $('#bar').style.width = '100%'; step(0.016, 1); await renderer.compileAsync?.(scene, cam);
  B.classList.remove('loading'); B.classList.add('ready'); if (!Q.has('hold')) renderer.setAnimationLoop(tick);
}
