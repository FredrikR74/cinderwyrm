// Modellerna som byggts i Blender (tools/models.py): en komprimerad fil med former och en bild med ytor.
import * as THREE from 'three';
const TINT = ['#4a74b4', '#73509a', '#e07a2c'], lin = new Float32Array(256).map((_, i) => new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r); let raw = null, tex = null; const cache = {}, waiting = [];
export const ready = () => !!raw; export let scales = null;
// drakdelar: råa hörn med skugga och lager, så att draken själv väljer färgerna
export function part(name) { const { b } = raw, o0 = raw.at + raw.d[name][0], v = new DataView(b, o0), n = v.getUint32(0, true), m = v.getUint32(4, true), h = v.getFloat32(8, true); let o = o0 + 12; const P = Float32Array.from(new Int16Array(b, o, n * 3), q => q / 32767 * h); o += n * 6; const U = Float32Array.from(new Int16Array(b, o, n * 2), q => q / 1024); o += n * 4; const ix = new Uint16Array(b, o, m).slice(); o += m * 2; const N = Float32Array.from(new Int8Array(b, o, n * 3), q => q / 127); o += n * 3; const c = new Uint8Array(b, o, n * 3), k = Float32Array.from({ length: n }, (_, i) => (c[i * 3] / 200) ** 1.7); o += n * 3; return { P, N, U, k, ix, L: new Uint8Array(b, o, n).slice() }; }
export async function load(max) {
  try {
    if (!window.DecompressionStream) return; const [b, img] = await Promise.all([fetch('models/kit.bin').then(r => r.ok ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : Promise.reject(r.status)), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'models/surfaces.webp'; }), new Promise(ok => { const i = new Image(); i.onload = () => { scales = i; ok(); }; i.onerror = ok; i.src = 'models/scales.webp'; })]);
    const w = img.width, n = img.height / w, c = document.createElement('canvas'); c.width = w; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); tex = new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, w, img.height).data.buffer), w, w, n);
    Object.assign(tex, { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
    const l = new DataView(b).getUint32(0, true); raw = { b, at: 4 + l, d: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))) }; for (const f of waiting.splice(0)) f();
  } catch (e) { console.warn('modeller', e); }
}
export const whenReady = f => raw ? f() : waiting.push(f);
export function geo(name, side = 0, tint) { // side färgar tak och tyg; tint = false lämnar dem till instansfärgen
  const key = name + side + (tint === false ? 'i' : ''); if (cache[key]) return cache[key];
  const { b } = raw, o0 = raw.at + raw.d[name][0], v = new DataView(b, o0), n = v.getUint32(0, true), m = v.getUint32(4, true), h = v.getFloat32(8, true); let o = o0 + 12;
  const p = new Int16Array(b, o, n * 3); o += n * 6; const t = new Int16Array(b, o, n * 2); o += n * 4; const ix = new Uint16Array(b, o, m).slice(); o += m * 2; const nr = new Int8Array(b, o, n * 3); o += n * 3; const c = new Uint8Array(b, o, n * 3); o += n * 3; const l = new Uint8Array(b, o, n);
  const J = raw.d[name][2], jt = J && new Uint8Array(n); if (J) for (let i = 0; i < n; i++) jt[i] = l[i] / 20 | 0; const la = J ? Uint8Array.from(l, q => q % 20) : l;
  const T = new THREE.Color(tint === false ? '#fff' : TINT[side] || TINT[2]), k = [T.r, T.g, T.b], P = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2), N = new Float32Array(n * 3), L = new Float32Array(n);
  for (let i = 0; i < n * 3; i++) { P[i] = p[i] / 32767 * h; N[i] = nr[i] / 127; C[i] = lin[c[i]] * (la[i / 3 | 0] >= 10 ? k[i % 3] : 1); } for (let i = 0; i < n * 2; i++) U[i] = t[i] / 1024; for (let i = 0; i < n; i++) L[i] = tint === false ? la[i] : la[i] % 10;
  const g = new THREE.BufferGeometry(); for (const [q, a, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['suv', U, 2], ['lay', L, 1]]) g.setAttribute(q, new THREE.BufferAttribute(a, s)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  if (J) { const q = new Float32Array(n * 3); for (let i = 0; i < n; i++) if (jt[i]) q.set(J[jt[i] - 1], i * 3); g.setAttribute('limb', new THREE.BufferAttribute(q, 3)); } return cache[key] = g;
}
// klippor utan grön mossa: snö på toppen eller bar sten
export function bare(name, snow) {
  const key = name + 'bare' + snow; if (cache[key]) return cache[key]; const g = geo(name, 0, false).clone(), c = g.attributes.color, w = new THREE.Color(snow ? '#e6eef4' : '#77706e');
  for (let i = 0; i < c.count; i++) { const r = c.getX(i), a = c.getY(i), b = c.getZ(i); if (a > b * 1.6 && a > r * .9) { const k = Math.min(1, a * 6); c.setXYZ(i, w.r * k, w.g * k, w.b * k); } } return cache[key] = g;
}
// lederna: ben, armar och vingar vrids runt sin axel (limb = sort, höjd, djup), i takt med anim = fas, utslag, slag
const ROT = `float an=0.,wg=0.;if(abs(limb.x)>2.5)wg=sin(anim.x)*anim.y*.75*sign(limb.x);else if(limb.x>1.5)an=-anim.z*1.9-sin(anim.x)*anim.y*.6;else if(limb.x<-1.5)an=sin(anim.x)*anim.y*.6;else if(limb.x!=0.)an=sin(anim.x)*anim.y*limb.x;float cs=cos(an),sn=sin(an),wc=cos(wg),ws=sin(wg);`;
export function material(U, { wind, anim } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.customProgramCacheKey = () => 'kit' + (wind ? 1 : 0) + (anim ? 1 : 0);
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.uT; s.uniforms.uSurf = { value: tex };
    s.vertexShader = 'uniform float uT;attribute vec2 suv;attribute float lay;varying vec3 vS;\n' + (anim ? 'attribute vec3 limb;attribute vec3 anim;\n' : '') + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${anim ? ROT + 'objectNormal.yz=vec2(objectNormal.y*cs-objectNormal.z*sn,objectNormal.y*sn+objectNormal.z*cs);objectNormal.xy=vec2(objectNormal.x*wc-objectNormal.y*ws,objectNormal.x*ws+objectNormal.y*wc);' : ''}`).replace('#include <color_vertex>', '#include <color_vertex>\nvS=vec3(suv,mod(lay+.01,10.));' + (anim ? '' : '\n#ifdef USE_INSTANCING_COLOR\nif(lay<9.5)vColor.rgb=color.rgb;\n#endif'))
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${anim ? 'if(limb.x!=0.){vec2 o=transformed.yz-limb.yz;if(wg!=0.)transformed.xy=vec2(transformed.x*wc-o.x*ws,limb.y+transformed.x*ws+o.x*wc);else transformed.yz=limb.yz+vec2(o.x*cs-o.y*sn,o.x*sn+o.y*cs);}' : ''}${wind ? 'vec4 wq=vec4(0.,0.,0.,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nfloat sw=max(transformed.y-1.,0.);transformed.x+=sin(uT*1.6+wq.x*.25+wq.z*.18)*.02*sw*sw;transformed.z+=cos(uT*1.3+wq.x*.2)*.013*sw*sw;' : ''}`);
    s.fragmentShader = 'uniform mediump sampler2DArray uSurf;varying vec3 vS;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat ly=floor(vS.z+.3);if(ly<5.5)diffuseColor.rgb*=texture(uSurf,vec3(vS.xy,ly)).rgb*3.1;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(ly>5.5)totalEmissiveRadiance+=vColor.rgb*1.5;');
  }; return m;
}
