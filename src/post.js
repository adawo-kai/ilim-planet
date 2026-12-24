// Финальная обработка: макетное размытие краёв (tilt-shift), мягкое свечение, тон, виньетка.
import * as THREE from 'three';
export function buildPost(renderer) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const mk = (s) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: s, depthBuffer: s >= 0 && s !== -1 });
  let main = null; const a = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), b = a.clone();
  const V = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const blur = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: V, fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 u; void main(){ vec3 c=min(texture2D(t,u).rgb,6.)*.196; c+=(min(texture2D(t,u+d*1.41).rgb,6.)+min(texture2D(t,u-d*1.41).rgb,6.))*.2965; c+=(min(texture2D(t,u+d*3.29).rgb,6.)+min(texture2D(t,u-d*3.29).rgb,6.))*.0945; c+=(min(texture2D(t,u+d*5.18).rgb,6.)+min(texture2D(t,u-d*5.18).rgb,6.))*.0108; gl_FragColor=vec4(c,1.); }' });
  const fin = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, b: { value: null }, uF: { value: new THREE.Vector2(0.5, 0.2) }, uT: { value: 0 }, uBloom: { value: 0.12 }, uTilt: { value: 1 } }, vertexShader: V, fragmentShader: `
    uniform sampler2D t,b; uniform vec2 uF; uniform float uT,uBloom,uTilt; varying vec2 u;
    vec3 tone(vec3 x){ x*=1.06; vec3 a=x*(2.51*x+.03), c=x*(2.43*x+.59)+.14; return clamp(a/c,0.,1.); }
    void main(){ vec3 s=texture2D(t,u).rgb, g=texture2D(b,u).rgb; float k=smoothstep(uF.y,uF.y+.34,abs(u.y-uF.x))*uTilt; vec3 c=mix(s,g,k*.95); c+=max(g-.75,0.)*uBloom*4.;
      vec2 q=u-.5; c*=1.-dot(q,q)*.42; c=tone(c); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.1); c=pow(max(c,0.),vec3(1./2.2)); float n=fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(c+(n-.5)*.022,1.); }` });
  return {
    fin,
    size(w, h, samples) { main?.dispose(); main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples }); const q = Math.max(2, Math.round(h / 3)), qw = Math.max(2, Math.round((w * q) / h)); a.setSize(qw, q); b.setSize(qw, q); },
    render(sc, camera) {
      renderer.setRenderTarget(main); renderer.render(sc, camera);
      const info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
      quad.material = blur; let src = main.texture;
      for (const s of [1, 2.2]) { blur.uniforms.t.value = src; blur.uniforms.d.value.set(s / a.width, 0); renderer.setRenderTarget(a); renderer.render(scene, cam); blur.uniforms.t.value = a.texture; blur.uniforms.d.value.set(0, s / a.height); renderer.setRenderTarget(b); renderer.render(scene, cam); src = b.texture; }
      quad.material = fin; fin.uniforms.t.value = main.texture; fin.uniforms.b.value = b.texture; renderer.setRenderTarget(null); renderer.render(scene, cam); return info;
    },
  };
}
