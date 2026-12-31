// Landskapet: mark i rutor, vatten med djup och skum, växter i rutor, gräs runt kameran och brännmärken.
import * as Kit from './kit.js';
import * as THREE from 'three';
import { BIG, HALF_X, HALF_Z, CASTLE_Z, NESTS, VOLCANO, riverZ, smooth, clamp } from './sim.js';
import { V, C, merge, box, cone, ball, material, plants, bridgeGeo, noiseTex } from './models.js';

export const BIOME = {
  green: { sky: ['#6fa7cf', '#f6d3a8'], sun: '#ffe0a8', grass: ['#86ab48', '#5c8a3a', '#a8ab4a'], field: '#d8b04c', sand: '#ead398', deep: '#0f5a70', shallow: '#4fc0bd', rock: '#94887c', path: '#cfae7a', tree: ['#d0592c', '#e6953a', '#8aa63e', '#bf4328', '#6f9a3c'], pine: ['#4f8f62', '#5d9c62', '#417e5a'], blade: ['#a9c65c', '#8ab350', '#c4c262'], flower: ['#fff4d0', '#ff9ab0', '#ffd24a'], shade: 1 },
  snow: { sky: ['#6d96bf', '#dbe6ee'], sun: '#fff0d8', grass: ['#eef3f7', '#d9e6ef', '#f8f7f2'], field: '#cfdfe9', sand: '#c4d2d8', deep: '#1f5676', shallow: '#8fd0de', rock: '#7c8896', path: '#b9a893', tree: ['#b9ccd8', '#dbe6ec', '#a5bac8'], pine: ['#4b7f78', '#f2f7f9', '#5d9088', '#dfeaf0'], blade: ['#c9d8d4', '#a9beb4', '#e4ecea'], flower: ['#9fd0e8'], shade: .35, fall: ['snow', 34] },
  desert: { sky: ['#5fa3c4', '#fbe0a6'], sun: '#ffd590', grass: ['#e6bb6c', '#dba858', '#f0ce8b'], field: '#cf9450', sand: '#f3dca2', deep: '#0f6f70', shallow: '#58cdb8', rock: '#bd6a3e', path: '#f6e4b8', tree: ['#6d9a54', '#7ba85c'], pine: ['#7fb058', '#68984c'], blade: ['#c9b060', '#a99a50', '#dcc27a'], flower: ['#ff7a5a', '#ffd24a'], shade: .4, fall: ['sand', 10] },
  isles: { sky: ['#4fa8d8', '#ffd7b8'], sun: '#ffe8bc', grass: ['#76bd5e', '#52a25a', '#9cc656'], field: '#e8ca62', sand: '#fbe9b8', deep: '#0a6c8c', shallow: '#5fe0d2', rock: '#978a90', path: '#efd8a4', tree: ['#f07a80', '#68ba5a', '#f5ae52', '#5fae66'], pine: ['#4fae62', '#66bd5e'], blade: ['#8fd068', '#62b058', '#c6da62'], flower: ['#ff7a9a', '#ffffff', '#ffb84a'], shade: .5 },
  volcano: { sky: ['#2a1c2c', '#b0564a'], sun: '#ffd0a8', grass: ['#857478', '#665b63', '#957e74'], field: '#7d5244', sand: '#5a3a34', deep: '#ff7a12', shallow: '#ffb02a', rock: '#6a5c66', path: '#ab9079', tree: ['#4a3a3a', '#8a4030', '#5b4642'], pine: ['#5c4e52', '#7a564c'], blade: ['#8a6a4c', '#6b5348', '#a8573a'], flower: ['#ff8a3a'], shade: .2, lava: true, fall: ['ember', 16] },
};
// Vändningarna ändrar himmel, ljus och väder
export const biomeOf = S => { let b = { ...BIOME[S.node], light: 1, far: [110, 330] }; for (const m of S.mods) {
  if (m === 'night') b = { ...b, sky: ['#0a1230', '#3a4a7c'], sun: '#a9bcff', light: .3, dim: .42 };
  if (m === 'fog') b = { ...b, sky: b.lava ? b.sky : ['#9fb0b8', '#c3ccce'], light: b.light * .8, far: [34, 118] };
  if (m === 'storm') b = { ...b, sky: b.lava || S.mods.includes('night') ? b.sky : ['#39485a', '#8d9aa4'], sun: '#dfe8f4', light: b.light * .5, dim: (b.dim || 1) * .8, fall: ['rain', 95] }; } return b; };
// Landskapen i det stora riket: mark, lövträd, barrträd
const LAND = {
  home: [['#86ab48', '#5c8a3a', '#a8ab4a'], ['#6f9a3c', '#8aa63e', '#d0932c'], ['#4f8f62', '#417e5a']],
  plains: [['#c9ae50', '#a59a44', '#dcc268'], ['#d8a03a', '#b9a63e', '#c97a2c'], ['#7d9a4a', '#6b8a46']],
  forest: [['#4c7434', '#37592c', '#64803a'], ['#3f6a2e', '#52752f', '#2f5528'], ['#2c5a40', '#24492f', '#3a6a45']],
  coast: [['#8fc060', '#66a35a', '#c2c878'], ['#68ba5a', '#8ec05a', '#f0a052'], ['#4fae72', '#5aa86a']],
  marsh: [['#5d6b42', '#46553a', '#747848'], ['#66703a', '#4c5a34', '#7d7440'], ['#3d5a48', '#4a6048']],
  mine: [['#988468', '#7c6c58', '#aa9670'], ['#a8803c', '#8a7a40', '#b0602c'], ['#5a7a50', '#4a6a48']],
  frost: [['#edf2f6', '#d5e2ec', '#f8f7f3'], ['#b9ccd8', '#dbe6ec', '#a5bac8'], ['#f2f7f9', '#5d9088', '#dfeaf0']],
  heath: [['#80605a', '#5e484c', '#9a6e5c'], ['#8a3a30', '#a8482c', '#6a3a3a'], ['#5c4e52', '#7a564c']],
  capital: [['#6c5f76', '#544862', '#807080'], ['#7a4a86', '#5d3f70', '#8a5a70'], ['#4a4460', '#5a5070']],
};
const CH = 30;

export function buildWorld(scene, S, B, U, R) {
  const NX = BIG ? 300 : 240, NZ = BIG ? 390 : 300, LX = HALF_X * 2 + 60, LZ = HALF_Z * 2 + 60;
  const T = S.terrain, w1 = NX + 1, hs = new Float32Array(w1 * (NZ + 1)), ld = new Float32Array(hs.length), dx = LX / NX, dz = LZ / NZ, X = i => i * dx - LX / 2, Zz = j => j * dz - LZ / 2;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const o = j * w1 + i; hs[o] = T.height(X(i), Zz(j)); ld[o] = Math.min(20, !BIG && Math.abs(Zz(j)) > CASTLE_Z ? 20 : T.laneDist(X(i), Zz(j))); }
  const grid = a => (x, z) => { const u = clamp((x + LX / 2) / dx, 0, NX - .001), v = clamp((z + LZ / 2) / dz, 0, NZ - .001), i = u | 0, j = v | 0, p = u - i, q = v - j, o = j * w1 + i; return (a[o] * (1 - p) + a[o + 1] * p) * (1 - q) + (a[o + w1] * (1 - p) + a[o + w1 + 1] * p) * q; };
  const ground = grid(hs), lane = grid(ld);
  // ---- brännmärken: r = sot, g = glöd ----
  const SW = BIG ? 400 : 280, SH = BIG ? 500 : 360, sc = new Uint8Array(SW * SH * 4), scT = new THREE.DataTexture(sc, SW, SH, THREE.RGBAFormat); scT.magFilter = scT.minFilter = THREE.LinearFilter; scT.needsUpdate = true; const hot = new Set(); let dirty = false, scT0 = 0;
  const scorch = (x, z, r, k = 1) => { const cx = (x / LX + .5) * SW, cy = (z / LZ + .5) * SH, q = r / LX * SW; for (let j = Math.max(0, cy - q | 0); j <= Math.min(SH - 1, cy + q); j++) for (let i = Math.max(0, cx - q | 0); i <= Math.min(SW - 1, cx + q); i++) { const f = 1 - Math.hypot(i - cx, j - cy) / (q + .5); if (f <= 0) continue; const o = (j * SW + i) * 4; sc[o] = Math.min(235, sc[o] + 190 * f * k); sc[o + 1] = Math.min(255, sc[o + 1] + 255 * f * k); hot.add(o); } dirty = true; };
  const burnt = (x, z) => sc[(((z / LZ + .5) * SH | 0) * SW + ((x / LX + .5) * SW | 0)) * 4] || 0;
  // ---- mark ----
  const gm = new THREE.MeshLambertMaterial({ vertexColors: true }), size = new THREE.Vector2(LX, LZ);
  gm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: U.uT, uNoise: U.uNoise, uScorch: { value: scT }, uSize: { value: size }, uRock: { value: C(B.rock) }, uPath: { value: C(B.path) }, uSnow: { value: S.node === 'snow' ? 1 : 0 } });
    s.vertexShader = 'attribute vec2 aux;varying vec3 vW;varying vec3 vN;varying vec2 vA;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vN=normal;vA=aux;');
    s.fragmentShader = 'uniform sampler2D uNoise,uScorch;uniform float uT,uSnow;uniform vec2 uSize;uniform vec3 uRock,uPath;varying vec3 vW;varying vec3 vN;varying vec2 vA;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 wp=vW.xz;float n1=texture2D(uNoise,wp*.012).r,n2=texture2D(uNoise,wp*.055).g,n3=texture2D(uNoise,wp*.21).b,n4=texture2D(uNoise,wp*.09+.3).a;
      float sl=1.-normalize(vN).y;
      diffuseColor.rgb*=.66+.34*n2+.28*n1+.24*(n3-.2);
      diffuseColor.rgb*=1.-vA.y*.3*smoothstep(-.2,.5,sin(wp.x*2.6+wp.y*.5+n2*1.5));
      float pt=smoothstep(3.4,2.1,vA.x+(n4-.5)*2.6);diffuseColor.rgb=mix(diffuseColor.rgb,uPath*(.68+.5*n3+.12*sin(vA.x*4.)),pt*.94);
      float rk=smoothstep(.13,.3,sl+(n4-.5)*.16);float st=texture2D(uNoise,vec2((vW.x+vW.z)*.02,vW.y*.21)).g;
      diffuseColor.rgb=mix(diffuseColor.rgb,uRock*(.42+.62*st+.4*(n3-.25)),rk);
      vec2 sh=texture2D(uScorch,wp/uSize+.5).rg;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.024,.022)*(1.+n3),clamp(sh.r*(.7+.6*n3),0.,.95));
      diffuseColor.rgb*=1.-.3*smoothstep(.5,.72,texture2D(uNoise,wp*.0022+uT*.0016).r);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.6,.42,.06)*sh.g*sh.g*(.25+.75*smoothstep(.2,.8,n2*.6+n3*.4+.08*sin(uT*4.+wp.x)))*.7;');
  };
  const pal = B.grass.map(C), sand = C(B.sand), field = C(B.field), ash = C('#6a5a68'), snow = C(B.lava ? '#7a3a28' : S.node === 'desert' ? '#e8b07a' : S.node === 'isles' ? '#7fb85a' : '#f4f1ec'), lands = BIG ? T.regs.map(r => LAND[r.k][0].map(C)) : null, tone = [C('#000'), C('#000'), C('#000')], bed = C(B.lava ? '#2a1512' : B.shallow).multiplyScalar(.6), c = C('#000');
  const idx = []; for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) { const a = j * (CH + 1) + i; idx.push(a, a + CH + 1, a + 1, a + 1, a + CH + 1, a + CH + 2); } const index = new THREE.BufferAttribute(new Uint16Array(idx), 1);
  for (let cj = 0; cj < NZ / CH; cj++) for (let ci = 0; ci < NX / CH; ci++) {
    const n = (CH + 1) ** 2, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), aux = new Float32Array(n * 2); let max = -99;
    for (let b = 0, k = 0; b <= CH; b++) for (let a = 0; a <= CH; a++, k++) {
      const i = ci * CH + a, j = cj * CH + b, o = j * w1 + i, x = X(i), z = Zz(j), y = hs[o], hx = (hs[j * w1 + Math.max(0, i - 1)] - hs[j * w1 + Math.min(NX, i + 1)]) / (2 * dx), hz = (hs[Math.max(0, j - 1) * w1 + i] - hs[Math.min(NZ, j + 1) * w1 + i]) / (2 * dz), l = Math.hypot(hx, 1, hz); max = Math.max(max, y);
      pos.set([x, y, z], k * 3); nor.set([hx / l, 1 / l, hz / l], k * 3);
      const m = T.noise(x * .03 + 7, z * .03 + 3), f = smooth(.68, .74, m) * smooth(6.5, 5, y) * smooth(1, 1.6, y) * smooth(.94, .98, 1 / l); let P3 = pal, fd = f; if (lands) { const [u, v, t] = T.mix(x, z); for (let q = 0; q < 3; q++) tone[q].lerpColors(lands[u][q], lands[v][q], t); P3 = tone; const kk = T.regs[u].k; fd = kk === 'plains' ? f : kk === 'home' ? f * .8 : 0; } c.lerpColors(P3[1], P3[0], smooth(.25, .5, m)).lerp(P3[2], smooth(.5, .8, m)).lerp(field, fd);
      const dark = BIG ? false : S.flip ? z > 60 : z < -60; if (dark) c.lerp(ash, smooth(70, 220, Math.abs(z)) * .55 * B.shade); c.lerp(snow, S.node === 'snow' ? smooth(9, 14, y) : smooth(17, 23, y)); c.lerp(sand, smooth(1.15, .55, y)); c.lerp(bed, smooth(-.2, -2.2, y));
      const dc = T.castleDist(x, z); if (dc < 15) c.lerp(C(B.path), .75 * smooth(15, 12, dc)); for (const q of NESTS) { const d = Math.hypot(x - q.x, z - q.z); if (d < 11) c.lerp(C(B.rock), smooth(11, 8, d)); } if (B.lava) { const v = Math.hypot(x - VOLCANO.x, z - VOLCANO.z); if (v < 8) c.set('#ff7a1c'); }
      col.set([c.r, c.g, c.b], k * 3); aux[k * 2] = ld[o]; aux[k * 2 + 1] = fd;
    }
    if (max < -4.4) continue; const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(a, s)); A('position', pos, 3); A('normal', nor, 3); A('color', col, 3); A('aux', aux, 2); g.setIndex(index); const m = new THREE.Mesh(g, gm); m.receiveShadow = m.castShadow = true; scene.add(m);
  }
  // ---- vatten eller lava ----
  const dp = new Uint8Array(w1 * (NZ + 1) * 4); for (let i = 0; i < hs.length; i++) { dp[i * 4] = clamp((-.35 - hs[i]) / 5 * 200 + 40, 0, 255); dp[i * 4 + 3] = 255; } const dT = new THREE.DataTexture(dp, w1, NZ + 1, THREE.RGBAFormat); dT.magFilter = dT.minFilter = THREE.LinearFilter; dT.needsUpdate = true;
  const wm = new THREE.MeshPhongMaterial({ color: '#ffffff', transparent: true, shininess: 60, specular: B.lava ? '#000000' : '#23211c' });
  wm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: U.uT, uNoise: U.uNoise, uDepth: { value: dT }, uSize: { value: size }, uDeep: { value: C(B.deep) }, uShal: { value: C(B.shallow) } });
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = 'uniform sampler2D uNoise,uDepth;uniform float uT;uniform vec2 uSize;uniform vec3 uDeep,uShal;varying vec3 vW;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 wp=vW.xz,uv=wp/uSize+.5;float inside=step(0.,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));float d=mix(5.,(texture2D(uDepth,uv).r*255.-40.)/200.*5.,inside);
      float a1=texture2D(uNoise,wp*.028+uT*vec2(.006,.004)).g,a2=texture2D(uNoise,wp*.043-uT*vec2(.005,.007)).g,a3=texture2D(uNoise,wp*.16+uT*.012).b;` + (B.lava ? `
      float cr=smoothstep(.36,.54,a1*.55+a2*.45+(a3-.5)*.2);diffuseColor.rgb=mix(vec3(.09,.035,.03),vec3(.03),0.);float glow=1.-cr;glow=max(glow*glow,smoothstep(.9,.0,d)*.7);diffuseColor.a=1.;` : `
      diffuseColor.rgb=mix(uShal,uDeep,smoothstep(.1,3.6,d+(a1-.5)*1.4));diffuseColor.a=mix(.45,.94,smoothstep(0.,2.6,d));
      float fo=smoothstep(.75,.1,d+(a3-.5)*.7+sin(uT*1.1+a1*9.)*.14)+.3*smoothstep(.12,.0,abs(d-1.1-sin(uT*.6+a2*5.)*.3))*smoothstep(.5,.7,a3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),clamp(fo,0.,1.)*.8);diffuseColor.a=max(diffuseColor.a,fo*.8);
      diffuseColor.rgb+=.1*smoothstep(.62,.8,a1*a2*1.6);`))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec2 e=vec2(.6,0.);float q1=texture2D(uNoise,(wp+e.xy)*.043-uT*vec2(.005,.007)).g-a2,q2=texture2D(uNoise,(wp+e.yx)*.043-uT*vec2(.005,.007)).g-a2;normal=normalize(normal+(viewMatrix*vec4(-q1*1.2,0.,-q2*1.2,0.)).xyz);')
      .replace('#include <emissivemap_fragment>', B.lava ? '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(vec3(.5,.03,.0),vec3(1.,.36,.04),glow)*glow*.95+vec3(.05,.008,.0);' : '');
  };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(BIG ? 2400 : 1300, BIG ? 2700 : 1500, 1, 1).rotateX(-Math.PI / 2), wm); water.position.y = -.35; water.receiveShadow = true; scene.add(water);
  // ---- himmel ----
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: C(B.sky[0]).convertLinearToSRGB() }, b: { value: C(B.sky[1]).convertLinearToSRGB() }, uNoise: U.uNoise, uT: U.uT, sd: { value: V(-.58, .3, -.75).normalize() } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b,sd;uniform sampler2D uNoise;uniform float uT;varying vec3 p;void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 c=mix(b,a,pow(smoothstep(0.,.75,h),.7));vec2 q=d.xz/(h+.22);float n=texture2D(uNoise,q*.07+uT*.0008).r*.6+texture2D(uNoise,q*.19+uT*.0012).g*.4;c=mix(c,mix(b,vec3(1.),.6),smoothstep(.5,.78,n)*smoothstep(.02,.2,h)*.75);float s=max(dot(d,sd),0.);c+=vec3(1.,.85,.6)*(pow(s,24.)*.22+pow(s,700.)*.8);gl_FragColor=vec4(c,1.);}' })); sky.frustumCulled = false; sky.renderOrder = -5; scene.add(sky);
  // ---- träd och stenar i rutor, så att bara det synliga ritas ----
  const M = new THREE.Matrix4(), P = V(0, 0, 0), Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = V(1, 1, 1), at = (x, y, z, ry, sx, sy = sx) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), Z.set(sx, sy, sx));
  const swap = [], kit = Kit.ready(), tm = material(U, { wind: 1 }), km = kit && Kit.material(U, { wind: 1 }), ks = kit && Kit.material(U), old = plants(S.node), own = [kit && S.node !== 'desert' && S.node !== 'volcano', kit && S.node !== 'desert' && S.node !== 'isles'], geos = [own[0] ? Kit.geo('oak', 0, false) : old[0], own[1] ? Kit.geo('pine', 0, false) : old[1]], cells = {}, CELL = BIG ? 64 : 46;
  for (const t of S.trees) { const k = (t.pine ? 'p' : 'o') + (t.x / CELL | 0) + '_' + (t.x < 0) + (t.z / CELL | 0) + '_' + (t.z < 0); (cells[k] ??= []).push(t); }
  for (const k in cells) { const list = cells[k], m = new THREE.InstancedMesh(geos[k[0] === 'p' ? 1 : 0], own[k[0] === 'p' ? 1 : 0] ? km : tm, list.length), cs = k[0] === 'p' ? B.pine : B.tree; list.forEach((t, i) => { const ls = BIG ? LAND[T.regs[T.regionAt(t.x, t.z)].k][k[0] === 'p' ? 2 : 1] : cs; t.m = m; t.i = i; t.c = C(ls[R() * ls.length | 0]).multiplyScalar(.85 + R() * .3); if (!BIG && (S.flip ? t.z > 120 : t.z < -120)) t.c.lerp(C('#6b4d78'), .5 * B.shade); t.rot = R() * 6; m.setMatrixAt(i, at(t.x, ground(t.x, t.z) - .15, t.z, t.rot, t.s * 1.12)); m.setColorAt(i, t.c); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); const p = k[0] === 'p'; if (own[p ? 1 : 0]) swap.push({ m, hi: m.geometry, lo: Kit.geo(p ? 'lpine' : 'loak', 0, false) }); }
  // buskar, mossiga stenar och klipphyllor: bara till för ögat, i samma rutor som träden
  let detail = 4; const extra = [];
  if (kit) { const deco = {}, skin = (x, z) => { const k = BIG ? T.regs[T.regionAt(x, z)].k : S.node; return k === 'frost' || k === 'snow' ? 's' : ['heath', 'capital', 'mine', 'desert', 'volcano'].includes(k) ? 'b' : ''; }, put = (n, x, z, s, c, dy = 0) => (deco[n + skin(x, z) + (x / CELL | 0) + '_' + (x < 0) + (z / CELL | 0) + '_' + (z < 0)] ??= { n, sk: skin(x, z), l: [] }).l.push([x, ground(x, z) + dy, z, R() * 6, s, c]), free = (x, z, r) => lane(x, z) > r + 3 && T.castleDist(x, z) > 16 && NESTS.every(n => Math.hypot(x - n.x, z - n.z) > 14) && S.buildings.every(b => Math.abs(b.x - x) > 7 + r || Math.abs(b.z - z) > 7 + r), green = S.node === 'green' || S.node === 'isles', cols = (x, z) => BIG ? LAND[T.regs[T.regionAt(x, z)].k][1] : B.tree;
    if (S.trees.length) for (let i = 0, k = 0, j = 0; i < (BIG ? 5000 : 1500); i++) { const t = S.trees[R() * S.trees.length | 0], a = R() * 6.28, d = 2.5 + R() * 6, x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d, y = ground(x, z); if (y < 1.2 || !free(x, z, 1)) continue; if (S.node !== 'desert' && S.node !== 'volcano' && k < (BIG ? 1300 : 420) && R() < .7) { const l = cols(x, z); put('bush', x, z, .65 + R() * .6, C(l[R() * l.length | 0]).multiplyScalar(.7 + R() * .3)); k++; } else if (j < (BIG ? 500 : 180)) { put('boulder', x, z, .45 + R() * R() * .9, C('#fff'), -.15); j++; } }
    if (green) for (let i = 0, k = 0; i < 14000 && k < (BIG ? 150 : 36); i++) { // vid bergens fot
      const x = (R() * 2 - 1) * HALF_X, z = (R() * 2 - 1) * HALF_Z, y = ground(x, z); if (y < 1.5 || y > 6 || !free(x, z, 6)) continue; const a = R() * 6.28, up = ground(x + Math.sin(a) * 8, z + Math.cos(a) * 8); if (up < y + 5) continue; put('cliff', x + Math.sin(a) * 1.5, z + Math.cos(a) * 1.5, .7 + R() * .7, C('#fff'), -1.2); k++; }
    for (const k in deco) { const { n, l, sk } = deco[k], m = new THREE.InstancedMesh(sk && n !== 'bush' ? Kit.bare(n, sk === 's') : Kit.geo(n, 0, false), n === 'bush' ? km : ks, l.length); l.forEach(([x, y, z, r, s, c], i) => { m.setMatrixAt(i, at(x, y - .05, z, r, s)); m.setColorAt(i, c); }); m.castShadow = n !== 'bush'; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); extra.push(m); if (n === 'bush') swap.push({ m, hi: m.geometry, lo: Kit.geo('lbush', 0, false) }); } }
  // broar där vägarna korsar floderna
  const bg = kit ? Kit.geo('bridge') : bridgeGeo(), bm = kit ? Kit.material(U) : material(U); if (BIG) for (const b of T.bridges) { const m = new THREE.Mesh(bg, bm); m.position.set(b.x, ground(b.x, b.z) + .12, b.z); m.rotation.y = b.r; m.castShadow = m.receiveShadow = true; scene.add(m); } else for (let i = 0; i < 2; i++) for (let l = 0; l < 3; l++) { let z = riverZ(i, T.laneX(l, i ? -112 : 100)); z = riverZ(i, T.laneX(l, z)); const x = T.laneX(l, z), m = new THREE.Mesh(bg, bm); m.position.set(x, ground(x, z) + .12, z); m.rotation.y = Math.atan2(T.laneX(l, z + 3) - T.laneX(l, z - 3), 6); m.castShadow = m.receiveShadow = true; scene.add(m); }
  // ---- gräs som följer med kameran ----
  const TILE = 92, NG = 3000, blade = []; for (let i = 0; i < 6; i++) { const a = i * 1.05, g = new THREE.PlaneGeometry(.15, .95 + (i % 3) * .25, 1, 2).translate(0, .45, 0), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = Math.max(0, p.getY(k)); p.setX(k, p.getX(k) * (1 - y * .72)); p.setZ(k, y * y * .3); } const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0); blade.push([g, '#ffffff|#909090', Math.sin(a) * .22, 0, Math.cos(a) * .22, 0, a, 0]); }
  const gg = merge(blade), gmat = material(U, { wind: 1, flat: 1, side: THREE.DoubleSide }), grass = new THREE.InstancedMesh(gg, gmat, NG); { const n = gg.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0); } grass.frustumCulled = false; grass.receiveShadow = true; scene.add(grass);
  const base = Array.from({ length: NG }, (_, i) => { const f = R() < .1; grass.setColorAt(i, C((f ? B.flower : B.blade)[R() * (f ? B.flower : B.blade).length | 0])); return { x: R() * TILE, z: R() * TILE, r: R() * 6, s: (f ? .65 : .75) + R() * .75, cx: 1e9, cz: 1e9 }; });
  const thin = S.node === 'desert' ? .3 : S.node === 'volcano' ? .35 : S.node === 'snow' ? .4 : 1;
  const place = (lx, lz, all) => { let ch = false; for (let i = 0; i < grass.count; i++) { const g = base[i], cx = Math.round((lx - g.x) / TILE), cz = Math.round((lz - g.z) / TILE); if (!all && cx === g.cx && cz === g.cz) continue; g.cx = cx; g.cz = cz; ch = true; const x = g.x + cx * TILE, z = g.z + cz * TILE, y = ground(x, z), slope = Math.abs(ground(x + 1.5, z) - y) + Math.abs(ground(x, z + 1.5) - y), ok = y > .9 && y < 12 && slope < 1.1 && lane(x, z) > 3.4 && (i % 100) / 100 < thin && T.castleDist(x, z) > 14 && NESTS.every(n => Math.hypot(x - n.x, z - n.z) > 9); grass.setMatrixAt(i, at(x, y - .05, z, g.r, ok ? g.s * (burnt(x, z) > 90 ? .3 : 1) : 0)); } if (ch) grass.instanceMatrix.needsUpdate = true; };
  let gt = 0;
  const update = (dt, look) => {
    for (const s of swap) { const c = s.m.boundingSphere.center, d = Math.hypot(c.x - look.x, c.z - look.z) - s.m.boundingSphere.radius, g = d < detail - (s.m.geometry === s.hi ? 0 : 3) ? s.hi : s.lo; if (s.m.geometry !== g) s.m.geometry = g; }
    sky.position.set(look.x, 0, look.z); place(look.x, look.z, (gt += dt) > .4 && dirty && (gt = 0, true));
    scT0 += dt; if (scT0 > .12) { const k = scT0; scT0 = 0; for (const o of hot) { const v = sc[o + 1] - k * 60; if (v <= 0) { sc[o + 1] = 0; hot.delete(o); } else sc[o + 1] = v; dirty = true; } if (dirty) { scT.needsUpdate = true; dirty = false; } }
  };
  return { ground, scorch, update, grass, NG, at, setGrass: n => { grass.count = n; detail = n > 2500 ? 30 : n > 900 ? 4 : -1e9; for (const m of extra) m.visible = n > 900; for (const g of base) g.cx = 1e9; }, tm };
}
