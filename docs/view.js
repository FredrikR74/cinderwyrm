// Grafiken. Läser spelets tillstånd från sim.js och ritar det med three.js.
import * as THREE from 'three';
import { HALF_X, HALF_Z, NESTS, NEST, CASTLE_Z, VOLCANO, clamp, smooth, rng } from './sim.js';
import * as G from './models.js';
import { V, C, merge, ball, box, cone, cyl, material } from './models.js';
import { Dragon } from './dragon.js';
import { lookOf, wild, breed } from './genes.js';
import { BIOME, biomeOf, buildWorld } from './world.js';
export { BIOME };
const UP = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(0, 0, 0), Z = V(1, 1, 1), E = new THREE.Euler();

// Fiendernas drakar har egna färger men slumpad kroppsbyggnad
const ASH = { main: '#4b4448', back: '#17131a', belly: '#ff7a1c', horn: '#ffd08a', wing: '#c9401c', wingEdge: '#1c1216', eye: '#ffe04a', mark: '#ff6a1c', kind: 'ember', horns: 'crown', crest: 'plates', tail: 'scythe', hornSize: 1.5, crestSize: 1.5, bulk: 1.25, finish: 'matte' };
const WYVERN = { main: '#5a7a3a', back: '#2c4022', belly: '#e0cf8a', horn: '#efe4c0', wing: '#9fb84a', wingEdge: '#3f5526', mark: '#31461f', eye: '#ffb02a', finish: 'scale' };
const SHADOW = { main: '#3c3350', back: '#17121f', belly: '#8d6bb8', horn: '#d9c9ef', wing: '#7a3fc0', wingEdge: '#241539', mark: '#7dffb0', eye: '#7dffb0', finish: 'scale' };

const RAMP = {
  fire: ['#fffbe0', '#ffd84a', '#ff8a1f', '#e23c12', '#4b2a28'], ice: ['#ffffff', '#d8fbff', '#8fe4ff', '#4fb0ee', '#cfeaf5'], bolt: ['#ffffff', '#fdf6a8', '#8fc7ff', '#5a7dff', '#2f3f94'],
  shade: ['#eaffef', '#9dffc0', '#7b5cff', '#4a22a8', '#1d1230'], smoke: ['#6a5d58', '#7d706a', '#8d827c', '#9a918c', '#aaa39f'], dust: ['#d9c9a0', '#cdbb92', '#c4b28a', '#bba982', '#b0a07c'],
  snow: ['#ffffff', '#ffffff', '#f4faff', '#eaf4fb', '#e0eef7'], sand: ['#f6dc9e', '#efcf8a', '#e8c67e', '#e0ba70', '#d8ae62'], ember: ['#ffe27a', '#ffae3a', '#ff7a1c', '#c93a12', '#4b2a28'], water: ['#ffffff', '#dff8fb', '#a9e4ee', '#6fc4d6', '#4aa9bf'],
  gold: ['#fffbe0', '#ffe270', '#ffc928', '#f0a818', '#d88a10'], magic: ['#ffffff', '#f3b8ff', '#d86bff', '#9a35d8', '#521a80'], stone: ['#9a938a', '#8d867e', '#807a73', '#746f69', '#6a6560'],
};

// partiklar: k = hur mycket de täcker (0 lyser rent, 1 rök), s = storlek
const LOOKS = { fire: [.35, 2.3], ice: [.4, 2.1], bolt: [.15, 1.6], shade: [.35, 2.3], magic: [.2, 1.9], gold: [.15, 1.3], ember: [.1, 1.4], smoke: [.8, 2.9], dust: [.75, 2.4], stone: [.95, 1.1], snow: [.7, 1], sand: [.5, 1.9], water: [.6, 1.7] };
for (const k in RAMP) RAMP[k] = Object.assign(RAMP[k].map(c => C(c).convertLinearToSRGB()), { k: LOOKS[k][0], s: LOOKS[k][1], name: k });

// low, medium, high: skuggor, gräs, partiklar, ljus
export const QUALITY = { low: { pr: 1, sh: 0, grass: 0, parts: 450, light: 0 }, medium: { pr: 1.6, sh: 1024, grass: 1500, parts: 900, light: 1 }, high: { pr: 2, sh: 2048, grass: 3000, parts: 1500, light: 1 } };

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const camera = new THREE.PerspectiveCamera(44, 1, 1, 900), U = { uT: { value: 0 }, uNoise: { value: G.noiseTex() } };
  let pr = 1, W = 1, HH = 1, q = QUALITY.medium, auto = true, level = 'medium';
  const resize = () => { W = innerWidth; HH = innerHeight; renderer.setPixelRatio(pr); renderer.setSize(W, HH, false); camera.aspect = W / HH; camera.updateProjectionMatrix(); };
  const quality = (l, a) => { level = l; auto = !!a; q = QUALITY[l]; pr = Math.min(devicePixelRatio || 1, q.pr); resize(); applyQ(); };

  let scene, world, S, B, R = Math.random, dragon, rival, boss, brood = [], wyv = [], trolls = [], bs, units, shots, goldM, rocksM, bombM, rings, eggM, held, nests, hoard, pois, shield, net, rope, sun, lamp, deb, tm = 0, shake = 0, flash = 0, look = V(0, 0, 0), first = true;
  const PN = 1500, part = Array.from({ length: PN }, () => ({ life: 0 })), debris = Array.from({ length: 130 }, () => ({ life: 0 })); let pi = 0, di = 0, pts, glow, gH = () => 0;
  const puff = (ramp, x, y, z, vx, vy, vz, life, size, g = 0) => { pi = (pi + 1) % q.parts; const p = part[pi]; p.ramp = RAMP[ramp]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.max = life; p.size = size * p.ramp.s; p.g = g; p.r = R() * 6; p.w = (R() - .5) * 3; };
  const burst = (ramp, x, y, z, n, v, life, size, g = 0) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, u = R(), k = v * (.4 + R() * .6); puff(ramp, x, y, z, Math.cos(a) * k * (1 - u * .6), u * k, Math.sin(a) * k * (1 - u * .6), life * (.6 + R() * .6), size * (.6 + R() * .7), g); } };
  // byggnader går i bitar
  const wreck = (x, y, z, n, v, cols, size) => { for (let i = 0; i < n; i++) { di = (di + 1) % debris.length; const d = debris[di], a = R() * 6.28, k = v * (.3 + R()); Object.assign(d, { x: x + Math.cos(a) * size, y: y + R() * size * 2, z: z + Math.sin(a) * size, vx: Math.cos(a) * k, vy: 5 + R() * v * 1.3, vz: Math.sin(a) * k, rx: R() * 6, ry: R() * 6, wx: (R() - .5) * 14, wy: (R() - .5) * 14, sx: .3 + R() * .8, sy: .25 + R() * .6, sz: .3 + R() * 1.1, life: 5 + R() * 3, c: C(cols[R() * cols.length | 0]) }); } };

  // på låg grafik ritas skuggorna bara om ibland, så då får det som rör sig inte vara med
  const shades = on => { const set = r => r?.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = on; }); for (const v of [dragon, rival, ...brood, ...wyv.map(w => w.d)]) set(v?.root); set(boss); for (const t of trolls) set(t.o); for (const k in units) for (const m of units[k]) m.castShadow = on; deb.castShadow = on; };
  const applyQ = () => { if (!scene) return; const on = q.sh > 0; sun.castShadow = true; const n = on ? q.sh : 1024; if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); sun.shadow.map?.dispose(); sun.shadow.map = null; } shades(on); renderer.shadowMap.autoUpdate = on; renderer.shadowMap.needsUpdate = true; world.setGrass(q.grass); lamp.visible = !!q.light; };

  // välj den vinkel mot nästet där minst mark skymmer draken
  let turn0 = null; const denTurn = k => { if (turn0 !== null) return turn0; const r = (W > HH ? 25 : 33) * (.42 + k * .8); let best = 1e9; for (const t of [.95, -.95, 1.5, -1.5, .5, -.5, 2.2, -2.2]) { let m = 0; const a = S.dragon.yaw + t; for (let i = 2; i <= 10; i++) { const q = i / 10 * r; m = Math.max(m, gH(S.dragon.x + Math.sin(a) * q, S.dragon.z + Math.cos(a) * q) - S.dragon.y - q * .22); } if (m < best - .8) { best = m; turn0 = t; } } return turn0; };
  // vridning i menyerna: draken snurrar, kameran höjs och sänks. Släpper man fortsätter den en stund
  let spin = 0, spinV = 0, tilt = 0, grip = false, lastT = 0; const turn = (x, y, h) => { const n = performance.now(); if (h && x) spinV = spinV * .5 + clamp(x / Math.max(.008, (n - lastT) / 1000), -9, 9) * .5; else if (!h && x) spinV = 0; if (!h && !x && n - lastT > 90) spinV = 0; if (x || !h) lastT = n; spin += x; tilt = clamp(tilt + y, -.3, .75); grip = h; };
  let lift = 0;
  let guest = null; // en drake som visas upp i kläckningen eller ättlingasalen
  const foeLook = (o, k) => lookOf({ dna: wild(rng(S.seed + k * 7 + 5)), over: o });
  const babe = i => ({ dna: breed(S.dragon.dna, wild(rng(S.seed + i * 31)), rng(S.seed + i * 17 + 3)), path: S.dragon.path, path2: S.dragon.path2 });
  function show(o) { guest = o; const s = dragon.scale; dragon.remove(); dragon = new Dragon(scene, lookOf(o || S.dragon)); dragon.scale = o ? 1.05 : s; shades(q.sh > 0); }
  function build(sim) {
    if (scene) scene.traverse(o => { o.geometry?.dispose(); if (o.material) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); });
    S = sim; first = true; R = rng(5); B = biomeOf(S); brood = []; scene = new THREE.Scene(); const sk = s => s > 1 ? 2 : S.flip ? 1 - s : s;
    scene.fog = new THREE.Fog(C(B.sky[1]), ...B.far); scene.add(new THREE.HemisphereLight(B.lava ? '#ffc4b0' : '#cfe4ff', B.lava ? '#ff5a1c' : '#8a7550', (B.lava ? 1.9 : 1.45) * (B.dim || 1)));
    sun = new THREE.DirectionalLight(B.sun, 3.3 * B.light); sun.shadow.bias = -.0012; sun.shadow.normalBias = .12; Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 72, bottom: -72, near: 10, far: 330 }); sun.shadow.mapSize.set(1024, 1024); scene.add(sun, sun.target);
    lamp = new THREE.PointLight('#ff8a30', 0, 46, 1.6); scene.add(lamp);
    world = buildWorld(scene, S, B, U, R); gH = world.ground; const vc = o => material(U, o), mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
    const inst = (geo, mat, n, sh) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.castShadow = !!sh; scene.add(m); return m; };
    // byggnader
    const bm = vc(), geo = {}, gOf = (k, s) => geo[k + s] ??= k === 'house' ? G.houseGeo(s) : k === 'bighouse' ? G.houseGeo(s, 1) : k === 'tower' ? G.towerGeo(s) : k === 'fort' ? G.fortGeo(s) : k === 'lair' ? G.lairGeo(s) : G.castleGeo(s), rg = k => geo['r' + k] ??= G.ruinGeo(k);
    bs = S.buildings.map((b, i) => { const k = b.kind === 'house' && i % 5 === 0 ? 'bighouse' : b.kind, set = () => { o.s = b.side; o.alive = b.hp > 0; o.m.geometry = o.alive ? gOf(k, sk(b.side)) : rg(b.kind); }, m = mesh(ball(1), bm, b.x, b.y - .1, b.z), o = { b, m, set }; m.rotation.y = b.kind === 'house' ? b.rot : 0; set(); return o; });
    net = new THREE.Mesh(ball(1, 2), new THREE.MeshBasicMaterial({ color: '#efe4c8', wireframe: true, transparent: true, opacity: .85 })); rope = new THREE.Mesh(cyl(.09, .09, 1, 6), new THREE.MeshLambertMaterial({ color: '#e8d2a0' })); for (const o of [net, rope]) { o.visible = o.frustumCulled = false; scene.add(o); }
    shield = new THREE.Mesh(ball(20, 4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: U.uT, uNoise: U.uNoise }, vertexShader: 'varying vec3 n,v,p;void main(){p=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float uT;uniform sampler2D uNoise;varying vec3 n,v,p;void main(){float f=pow(1.-abs(dot(n,v)),2.2);float k=texture2D(uNoise,p.xz*.02+vec2(p.y*.03+uT*.02,0.)).g;gl_FragColor=vec4(mix(vec3(.55,.25,1.),vec3(.95,.8,1.),f),f*.75+.1+.35*smoothstep(.55,.7,k));}' })); shield.position.set(0, 3, -CASTLE_Z); scene.add(shield);
    // nästen
    const ng = G.nestGeo(R), nm = vc(), rm = new THREE.RingGeometry(8, 8.7, 40).rotateX(-Math.PI / 2); nests = NESTS.map(n => { const y = gH(n.x, n.z), o = mesh(ng, nm, n.x, y, n.z), r = new THREE.Mesh(rm, new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: .4, depthWrite: false })); r.position.set(n.x, y + 1, n.z); scene.add(r); return { o, r }; });
    const coins = []; for (let i = 0; i < 130; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 3.6; coins.push(i % 9 ? [cyl(.34, .34, .1, 10), i % 5 ? '#ffc928' : '#fff0a0', Math.cos(a) * r, (3.6 - r) * .45 * R() + .1, Math.sin(a) * r, R(), 0, R()] : [new THREE.OctahedronGeometry(.36, 0), ['#ff4a6a', '#4ab8ff', '#5fe08a'][i % 3], Math.cos(a) * r, (3.6 - r) * .45 + .25, Math.sin(a) * r, R(), R(), 0]); }
    hoard = mesh(merge(coins), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .35, roughness: .3, emissive: '#7a4a00', emissiveIntensity: .5 }), NEST.x, gH(NEST.x, NEST.z), NEST.z);
    // platser
    const pg = { chest: G.chestGeo(), shrine: G.shrineGeo() }, cg = G.boxGeo(), xg = G.crystalGeo(); pois = S.pois.map(p => { mesh(pg[p.kind], bm, p.x, p.y, p.z); return { p, o: p.kind === 'chest' ? mesh(cg, bm, p.x, p.y + .2, p.z) : mesh(xg, new THREE.MeshStandardMaterial({ color: '#7fe8ff', emissive: '#2aa8ff', emissiveIntensity: 1.1, roughness: .2 }), p.x, p.y + 3, p.z) }; });
    // trupper
    const um = vc({ anim: 1 }); units = {}; for (const t of ['wagon', 'soldier', 'archer', 'ballista', 'mage', 'hunter', 'deer']) units[t] = [0, 1].map(s => { const g = G.unitGeo(t, sk(s)), m = inst(g, um, 100, 1); g.setAttribute('anim', m.anim = new THREE.InstancedBufferAttribute(new Float32Array(300), 3)); m.setColorAt(0, C('#fff')); m.receiveShadow = true; return m; });
    shots = { arrow: inst(merge([[cyl(.04, .04, 1.7, 5), '#e8dcc4', 0, 0, 0, 1.57], [cone(.09, .3, 5), '#dfe6ec', 0, 0, .95, 1.57], [box(.2, .02, .3), '#ffffff', 0, 0, -.8]]), vc(), 160), bolt: inst(merge([[cyl(.12, .12, 3, 7), '#7a5230', 0, 0, 0, 1.57], [cone(.32, 1, 7), '#ffdf9a', 0, 0, 1.8, 1.57], [box(.6, .04, .6), '#d84a2b', 0, 0, -1.3]]), new THREE.MeshBasicMaterial({ vertexColors: true }), 80), orb: inst(ball(.6, 2), new THREE.MeshBasicMaterial({ color: '#ffd9ff' }), 60) };
    goldM = inst(merge([0, 1, 2, 3, 4].map(i => [cyl(.42, .42, .13, 12), i % 2 ? '#ffe680' : '#ffc928', Math.sin(i * 1.3) * .45, .2 + i * .13, Math.cos(i * 1.3) * .4, .3 * i, 0, .4])), new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#a86800', emissiveIntensity: .7, metalness: .3, roughness: .3 }), 160);
    const rk = vc({ color: C(B.rock).lerp(C('#ffffff'), .06) }); rocksM = inst(G.rockGeo(), rk, 110, 1); { const g = rocksM.geometry; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); } rocksM.receiveShadow = true;
    bombM = inst(ball(1, 1), new THREE.MeshBasicMaterial({ color: '#fff' }), 60); bombM.setColorAt(0, C('#fff'));
    rings = inst(new THREE.RingGeometry(.86, 1, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff3a1c', transparent: true, opacity: .8, depthTest: false }), 60); rings.renderOrder = 4;
    eggM = mesh(ball(1, 3), new THREE.MeshStandardMaterial({ color: '#ffe9b8', emissive: '#c97a1c', emissiveIntensity: .5, roughness: .35 })); eggM.scale.set(.9, 1.25, .9); held = mesh(rocksM.geometry, rk);
   
    // rivaler och minibossar
    const giant = (...c) => { const g = G.giantGeo(...c), o = new THREE.Group(), m = vc(), add = (geo, x, y) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, 0); k.castShadow = true; o.add(k); return k; }; add(g.body, 0, 0); o.legs = [add(g.leg, 1.6, 4.1), add(g.leg, -1.6, 4.1)]; o.arms = [add(g.arm, 3.7, 10.2), add(g.arm, -3.7, 10.2)]; o.visible = false; scene.add(o); return o; };
    boss = null; if (S.node === 'desert') boss = mesh(G.kingGeo(), vc()); if (S.node === 'snow') boss = giant();
    if (S.node === 'isles') { boss = new THREE.Group(); const c = '#e0357e|#6a1648', f = '#ffd86a|#e08a1c', sm = vc(); boss.segs = Array.from({ length: 22 }, (_, i) => { const r = 1.75 - i * .055, o = new THREE.Mesh(merge([[ball(r, 2), c], [ball(r * .8, 2), '#ffe0a8', 0, -.3, .5], [cone(.5, 1.7, 5), f, 0, r + .3, -.2, -.4], [cone(.25, .9, 5), f, r * .8, r * .55, -.2, -.3, 0, -.8], [cone(.25, .9, 5), f, -r * .8, r * .55, -.2, -.3, 0, .8]]), sm); o.castShadow = true; boss.add(o); return o; });
      const fin = s => new THREE.CircleGeometry(2.2, 9, 0, 1.9); boss.head = new THREE.Mesh(merge([[ball(1, 3).scale(1.35, 1.05, 1.5), c, 0, .1, 0], [ball(1, 3).scale(.95, .55, 1.6), c, 0, .15, 1.7], [ball(1, 2).scale(.85, .3, 1.5), '#ffe0a8', 0, -.6, 1.4, .25], ...[1, -1].flatMap(s => [[ball(.33, 2), '#fff27a', s * .95, .55, .8], [ball(.17, 1), '#140a08', s * 1.12, .6, 1.02], [fin(), f, s * .9, .1, -.5, 0, s > 0 ? -.5 : 3.64, s * .1], [fin(), f, s * .9, .1, -.52, 0, s > 0 ? 2.64 : .5, 0], ...[0, 1, 2, 3].map(i => [cone(.1, .5, 5), '#fff', s * (.75 - i * .1), -.35, 1.2 + i * .5, 3.14])]), [G.horn([[0, 1, .2], [0, 2.2, -.3], [0, 2.6, -1.8]], .45, '#ffd86a', '#fff'), f]]), vc({ side: THREE.DoubleSide })); boss.head.castShadow = true; boss.add(boss.head); scene.add(boss); }
    if (boss) boss.visible = false;
    trolls = S.units.filter(u => u.type === 'troll').map(u => ({ u, o: giant('#8fa35c', '#55682f', '#c9b98a', '#ffd24a', '#6b4a2c') })); wyv = S.units.filter(u => u.type === 'wyvern').map(u => ({ u, d: new Dragon(scene, foeLook(WYVERN, u.x | 0), 1) })); for (const w of wyv) w.d.scale = .8;
    dragon = new Dragon(scene, lookOf(guest || S.dragon)); rival = S.node === 'green' || S.node === 'volcano' ? new Dragon(scene, foeLook(S.node === 'volcano' ? ASH : SHADOW, 3)) : null; if (rival) rival.visible = false; dragon.scale = S.dragon.scale;
    // bråte och partiklar
    deb = inst(box(1, 1, 1), new THREE.MeshLambertMaterial(), debris.length, 1); deb.setColorAt(0, C('#fff')); for (const p of part) p.life = 0; for (const p of debris) p.life = 0;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 32, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, k = 30 - r * .34, g = cx.createRadialGradient(x, y, 0, x, y, k); g.addColorStop(0, `rgba(255,255,255,${.34 - r * .005})`); g.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = g; cx.fillRect(0, 0, 128, 128); } const tex = new THREE.CanvasTexture(cv);
    const pg2 = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['col', 4], ['par', 3]]) { const a = new THREE.BufferAttribute(new Float32Array(PN * k), k); a.setUsage(THREE.DynamicDrawUsage); pg2.setAttribute(n, a); }
    pts = new THREE.Points(pg2, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: { value: tex }, k: { value: 1 } }, vertexShader: 'attribute vec4 col;attribute vec3 par;uniform float k;varying vec4 c;varying vec2 r;varying float o;void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(420.,par.x*k/-q.z);c=col;r=vec2(cos(par.y),sin(par.y));o=par.z;}', fragmentShader: 'uniform sampler2D map;varying vec4 c;varying vec2 r;varying float o;void main(){vec2 p=gl_PointCoord-.5;p=vec2(p.x*r.x-p.y*r.y,p.x*r.y+p.y*r.x)+.5;float a=texture2D(map,p).a*c.a;if(a<.01)discard;gl_FragColor=vec4(c.rgb*a,a*o);}' })); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    glow = [0, 1].map(() => { const g = cx.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); const c2 = document.createElement('canvas'); c2.width = c2.height = 128; const x2 = c2.getContext('2d'); x2.fillStyle = g; x2.fillRect(0, 0, 128, 128); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c2), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.renderOrder = 6; s.visible = false; scene.add(s); return s; });
    applyQ();
  }

  const claw = d => { const k = dragon.scale, s = Math.sin(d.yaw), c = Math.cos(d.yaw); return { x: d.x - s * 3.4 * k + c * 1.3 * k, y: d.y - 2.2 * k, z: d.z - c * 3.4 * k - s * 1.3 * k }; };
  let scT = 0;
  function breath(v, d, ramp, range, wide, gl, dt) {
    gl.visible = d.firing; if (!d.firing) return;
    const a = d.yaw + (d.aim || 0), m = v.mouth, sx = Math.sin(a), sz = Math.cos(a), g = Math.max(0, gH(d.x + sx * range * .7, d.z + sz * range * .7)) + .5, reach = Math.max(6, range - 4 * v.scale), life = .55, vh = reach / life * 1.1, vy = (g - m.y) / life * 1.05;
    gl.position.copy(m); gl.scale.setScalar((3.6 + R() * 1.6) * v.scale); gl.material.color.copy(ramp[2]);
    const hot = ramp.name === 'fire', N = dt * (q.parts > 800 ? 210 : 120), n = (N | 0) + (R() < N % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) { const b = a + (R() - .5) * wide * 1.75, k = .72 + R() * .42, f = R() * .05; puff(ramp.name, m.x + Math.sin(b) * vh * f, m.y + vy * f, m.z + Math.cos(b) * vh * f, Math.sin(b) * vh * k + Math.sin(d.yaw) * d.speed * .35, vy * k, Math.cos(b) * vh * k + Math.cos(d.yaw) * d.speed * .35, life * (.75 + R() * .55), (.8 + R() * .9) * (.6 + v.scale * .4), hot ? 14 : 8); }
    if (hot && R() < dt * 26) { const b = a + (R() - .5) * wide * 1.6, k = range * (.55 + R() * .45), x = d.x + Math.sin(b) * k, z = d.z + Math.cos(b) * k; puff('smoke', x, gH(x, z) + 1.5, z, 0, 6, 0, 1.3, 1.1); puff('ember', x, gH(x, z) + 1, z, (R() - .5) * 6, 9, (R() - .5) * 6, .9, .35, -5); }
    if (hot && (scT += dt) > .05) { scT = 0; for (let i = 0; i < 3; i++) { const b = a + (R() - .5) * wide * 1.6, k = range * (.35 + R() * .65), x = d.x + Math.sin(b) * k, z = d.z + Math.cos(b) * k; if (gH(x, z) > 0) world.scorch(x, z, 1.7 + R() * 1.6, .32); } }
    if (gl === glow[0]) { lamp.position.set(m.x + sx * reach * .45, (m.y + g) / 2 + 2, m.z + sz * reach * .45); lamp.color.copy(C({ fire: '#ff8a30', ice: '#7fd8ff', bolt: '#8fa8ff' }[ramp.name] || '#a07bff')); lamp.intensity = 420 + R() * 160; }
  }

  function event(e) {
    const h = gH;
    const ringOf = (ramp, x, y, z, n, v, life, size) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; puff(ramp, x, y, z, Math.sin(a) * v, 1, Math.cos(a) * v, life, size); } };
    if (e.t === 'boom') { if (e.kind === 'ball' || e.kind === 'lava') world.scorch(e.x, e.z, e.r * .9, 1); if (e.kind === 'rock') wreck(e.x, e.y + .5, e.z, 6, 7, ['#8d857c', '#6b645d'], .4); const k = e.r / 5, b = e.kind === 'ball' || e.kind === 'lava'; burst(b ? 'fire' : 'stone', e.x, e.y + 1, e.z, 16 * k, 13 * k, .6, 1.3 * k, b ? 0 : -20); burst('smoke', e.x, e.y + 1, e.z, 5, 5, 1, 1.5); shake = Math.max(shake, .4 * k); }
    else if (e.t === 'strike') { for (let i = 0; i < 16; i++) puff('bolt', e.x + (R() - .5) * 2.2, e.y + i * 1.5, e.z + (R() - .5) * 2.2, 0, 0, 0, .28, .75); burst('bolt', e.x, e.y + 1, e.z, 8, 11, .35, .6); shake = Math.max(shake, .45); }
    else if (e.t === 'nova') { const d = S.dragon, y = h(d.x, d.z) + 1.5; ringOf('ice', d.x, y, d.z, 60, e.r * 2, .55, 1.6); ringOf('snow', d.x, y + 1, d.z, 40, e.r * 1.4, .6, 1.1); shake = .8; }
    else if (e.t === 'sweep') { const d = S.dragon; ringOf('dust', d.x, h(d.x, d.z) + .8, d.z, 30, e.r * 2.2, .42, 1.1); shake = Math.max(shake, .5); }
    else if (e.t === 'grab') burst('dust', e.x, e.y + .5, e.z, 7, 6, .5, .7);
    else if (e.t === 'stomp') { ringOf('dust', e.x, e.y + 1, e.z, 26, 18, .6, 1.4); burst('stone', e.x, e.y + 1, e.z, 14, 13, .8, .9, -22); shake = Math.max(shake, .9); }
    else if (e.t === 'surface') { burst('water', e.x, 0, e.z, 50, 20, 1, 1.5, -22); shake = Math.max(shake, .6); }
    else if (e.t === 'erupt') { const v = VOLCANO, y = h(v.x, v.z); burst('fire', v.x, y + 3, v.z, 60, 30, 1.5, 2.4, -8); burst('smoke', v.x, y + 6, v.z, 20, 12, 2.6, 3.4); }
    else if (e.t === 'land') { const d = S.dragon; ringOf('dust', d.x, h(d.x, d.z) + .5, d.z, 16, 9, .5, .9); }
    else if (e.t === 'buy' && (e.id === 'armor' || e.id === 'rite')) { const d = S.dragon; if (e.id === 'armor') { const s = dragon.scale, g = dragon.gnd, f = dragon.fold; dragon.remove(); dragon = new Dragon(scene, lookOf(d)); Object.assign(dragon, { scale: s, gnd: g, fold: f }); shades(q.sh > 0); } for (let i = 0; i < 26; i++) { const a = i * .9; puff('fire', d.x + Math.sin(a) * 4, d.y - 1.5 + i * .08, d.z + Math.cos(a) * 4, -Math.sin(a) * 5, 5, -Math.cos(a) * 5, .7, .7); } }
    else if (e.t === 'levelup') { const d = S.dragon, k = { fire: 'fire', ice: 'ice', bolt: 'bolt' }[d.element], s = d.scale; for (let i = 0; i < 70; i++) { const a = i * .0898, v = 9 + (i % 3) * 4; puff(i % 4 ? k : 'gold', d.x + Math.sin(a) * 3 * s, d.y - 1, d.z + Math.cos(a) * 3 * s, Math.sin(a) * v * s, 1 + (i % 5) * 2, Math.cos(a) * v * s, .9, .9); } }
    else if (e.t === 'evolve') { const d = S.dragon, s = dragon.scale, k = { fire: 'fire', ice: 'ice', bolt: 'bolt' }[d.element]; dragon.remove(); dragon = new Dragon(scene, lookOf(d)); dragon.scale = s; shades(q.sh > 0); for (let i = 0; i < 90; i++) { const a = i * .5; puff(k, d.x + Math.sin(a) * 5, d.y - 4 + i * .1, d.z + Math.cos(a) * 5, -Math.sin(a) * 6, 5, -Math.cos(a) * 6, 1, 1.1); } }
    else if (e.t === 'questEnd' && e.ok && e.kind === 'egg') burst('gold', NEST.x, h(NEST.x, NEST.z) + 2, NEST.z, 40, 14, 1.1, .7, -12);
    if (e.t === 'die') { burst('dust', e.x, e.y + .6, e.z, 5, 5, .5, .5, -8); if (e.unit === 'ballista') burst('fire', e.x, e.y + 1, e.z, 8, 7, .5, .7); }
    else if (e.t === 'bite') { burst('dust', e.x, e.y + .5, e.z, 8, 10, .5, .7, -12); shake = Math.max(shake, .35); }
    else if (e.t === 'collapse') { const n = e.kind === 'house' ? 14 : 45, r = e.kind === 'house' ? 9 : 17; burst('fire', e.x, e.y + 3, e.z, n, r, .9, 1.5); burst('stone', e.x, e.y + 4, e.z, n, r, 1.1, 1, -25); burst('smoke', e.x, e.y + 2, e.z, n / 2, r * .5, 1.8, 2.2, 3); shake = Math.max(shake, e.kind === 'house' ? .4 : 1.3); wreck(e.x, e.y + 1, e.z, e.kind === 'house' ? 14 : e.kind === 'castle' ? 90 : 42, r * .8, e.kind === 'house' ? ['#7a5230', '#f0e2c4', '#a8482c', '#4a301c'] : ['#b8ae9c', '#8d8474', '#6b645d', '#d8d0be'], e.kind === 'house' ? 1.4 : e.kind === 'castle' ? 8 : 2.4); world.scorch(e.x, e.z, e.r ? e.r + 2 : 5, .8); }
    else if (e.t === 'capture' || e.t === 'tribute' || e.t === 'nest') { ringOf('gold', e.x, h(e.x, e.z) + 1, e.z, 34, 15, .8, 1); burst('gold', e.x, h(e.x, e.z) + 3, e.z, 24, 15, 1.1, .7, -10); shake = Math.max(shake, .5); }
    else if (e.t === 'relic' || e.t === 'reborn' || e.t === 'twin') { const d = S.dragon; for (let i = 0; i < 16; i++) { const a = i * 1.3; puff(e.t === 'relic' ? 'gold' : 'ice', d.x + Math.sin(a) * 4, d.y - 3 + i * .3, d.z + Math.cos(a) * 4, -Math.sin(a) * 5, 5, -Math.cos(a) * 5, .9, .8); } }
    else if (e.t === 'snap') { burst('dust', e.x, e.y + 2, e.z, 16, 12, .5, .8, -8); shake = Math.max(shake, .8); }
    else if (e.t === 'netted' || e.t === 'hooked') { const d = S.dragon; burst('dust', d.x, d.y, d.z, 14, 9, .5, .7); shake = Math.max(shake, .6); }
    else if (e.t === 'chest') burst('gold', e.x, e.y + 1, e.z, 50, 17, 1.2, .8, -14);
    else if (e.t === 'shrine') { ringOf('ice', e.x, e.y + 2, e.z, 40, 20, .8, 1.3); burst('magic', e.x, e.y + 3, e.z, 30, 14, 1, 1); }
    else if (e.t === 'zap') burst(e.kind === 'orb' ? 'magic' : 'stone', e.x, e.y, e.z, 9, 8, .4, .5);
    else if (e.t === 'ouch') { flash = Math.max(flash, Math.min(1, e.n * .09)); if (e.n > 6) shake = Math.max(shake, .5); }
    else if (e.t === 'arc') for (let i = 0; i <= 8; i++) { const k = i / 8; puff('bolt', e.a.x + (e.b.x - e.a.x) * k + (R() - .5), e.a.y + Math.sin(k * 3.14) * 2 + (R() - .5), e.a.z + (e.b.z - e.a.z) * k + (R() - .5), 0, 0, 0, .22, .45); }
    else if (e.t === 'roar') { const d = S.dragon; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283; puff('dust', d.x, h(d.x, d.z) + 2, d.z, Math.sin(a) * 38, 1, Math.cos(a) * 38, .65, 1.1); } shake = 1; }
    else if (e.t === 'level') { const d = S.dragon; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 * 3; puff('gold', d.x + Math.sin(a) * 3, d.y - 3, d.z + Math.cos(a) * 3, Math.sin(a) * 7, 9 + i * .25, Math.cos(a) * 7, .9, .6); } }
    else if (e.t === 'hoard') burst('gold', NEST.x, h(NEST.x, NEST.z) + 1, NEST.z, 26, 13, .9, .5, -18);
    else if (e.t === 'rivalDead') { burst('shade', e.x, e.y, e.z, 90, 24, 1.3, 2); burst('smoke', e.x, e.y, e.z, 30, 12, 2, 2.4); shake = 2; }
    else if (e.t === 'rebuilt') burst('dust', e.x, e.y + 1, e.z, 8, 5, .7, 1);
  }


  let slowT = 0, avg = 16, was = 0; // was: takten före senaste sänkningen. Hjälpte den inte är det enheten som begränsar till 30 bilder/s
  function frame(dt, sim, title, real = dt) {
    tm += dt; U.uT.value = tm; const D = S.dragon, H = gH;
    // automatiskt läge: sänk nivån om enheten inte hinner med
    if (real) avg += (Math.min(100, real * 1000) - avg) * .04; slowT += real; if (auto && slowT > 4 && avg > 25) { slowT = 0; if (was && avg > was * .93 && avg < 36) { quality('medium', 0); was = 0; } else if (was = avg, pr > 1.25) { pr = Math.max(1, pr * .8); resize(); } else if (level === 'high') quality('medium', 1); else if (level === 'medium') quality('low', 1); }
    lamp.intensity *= 1 - Math.min(1, dt * 9); let dirty = false; const near = (x, z, d) => Math.abs(x - look.x) < d && Math.abs(z - look.z) < d;
    for (const o of bs) { const b = o.b; if (o.s !== b.side || o.alive !== b.hp > 0) { o.set(); dirty = true; } o.m.visible = title || near(b.x, b.z, 130); if (!near(b.x, b.z, 90)) continue; const f = b.hp / b.maxHp, live = b.hp > 0, big = b.kind !== 'house'; if ((live ? f < .6 : b.dead < 16) && R() < dt * (big ? 14 : 6)) { const r = b.r * .6, x = b.x + (R() - .5) * r * 2, z = b.z + (R() - .5) * r * 2, y = b.y + (live ? (b.kind === 'fort' ? 3.5 : big ? 9 : 3.4) : 1); puff('fire', x, y, z, 1, 4 + R() * 3, 0, .8, big ? 1.5 : 1); if (R() < .5) puff('smoke', x, y + 2, z, 2, 6 + R() * 3, 0, 2.2, big ? 2 : 1.3); } }
    for (const t of S.trees) if (t.burn && !t.done) { if (R() < dt * 9) { puff('fire', t.x + (R() - .5) * 1.5, t.y + 1 + R() * 3 * t.s, t.z + (R() - .5) * 1.5, .5, 4, 0, .6, .9 * t.s); if (R() < .25) puff('smoke', t.x, t.y + 4, t.z, 1, 5, 0, 1.8, 1.2); } const k = clamp(t.burn / 5, 0, 1); t.m.setColorAt(t.i, t.c.clone().lerp(C('#1d1614'), k)); t.m.instanceColor.needsUpdate = true; if (t.burn > 6.9) { t.done = true; t.m.setMatrixAt(t.i, world.at(t.x, t.y - .2, t.z, t.rot, t.s * .42, t.s * .85)); t.m.instanceMatrix.needsUpdate = true; dirty = true; } }
    shield.visible = !S.rivalDead; hoard.scale.setScalar(.35 + Math.min(1, D.hoard / 900) * .95);
    nests.forEach((n, i) => { n.o.visible = !!S.nests[i]; n.r.material.color.set(S.nests[i] ? '#ffe27a' : '#8fe4ff'); n.r.material.opacity = S.nests[i] && (D.gold > 0 || D.hp < D.maxHp * .5) ? .5 + Math.sin(tm * 5) * .3 : .3; });
    for (const { p, o } of pois) if (p.kind === 'chest') { o.visible = !p.taken; if (!p.taken && near(p.x, p.z, 70) && R() < dt * 7) puff('gold', p.x + (R() - .5) * 2, p.y + 1, p.z + (R() - .5) * 2, 0, 4, 0, 1, .4); } else { const on = p.cd <= 0; o.rotation.y = tm; o.position.y = p.y + 3 + Math.sin(tm * 2) * .3; o.material.emissiveIntensity = on ? 1.2 : .05; if (on && near(p.x, p.z, 70) && R() < dt * 9) puff('ice', p.x + (R() - .5) * 4, p.y + 1, p.z + (R() - .5) * 4, 0, 4, 0, 1.1, .4); }
    // trupper
    for (const k in units) units[k][0].count = units[k][1].count = 0; const white = C('#fff'), tint = C('#fff'), extra = D.held && D.held.type !== 'rock' ? [{ type: D.held.type, side: D.held.side, ...claw(D), yaw: D.yaw, ph: 0, move: 6, burn: 0, slow: 0 }] : [];
    for (const u of extra.length ? S.units.concat(extra) : S.units) {
      if (!units[u.type] || !near(u.x, u.z, 88)) continue; const m = units[u.type][u.side === 1 ? 1 : 0]; if (m.count >= 100) continue; const i = m.count++, ho = u.type === 'hunter' || u.type === 'deer', ph = tm * (u.move || 0) * (ho ? 1.5 : 2.3) + u.ph, w = u.move ? 1 : 0, wheel = u.type === 'ballista' || u.type === 'wagon';
      m.setMatrixAt(i, M.compose(P.set(u.x, (u.side === undefined ? u.y : Math.max(u.y, H(u.x, u.z))) + w * Math.abs(Math.sin(ph)) * (ho ? .3 : wheel ? .04 : .1), u.z), Q.setFromEuler(E.set(w && !wheel ? .07 : 0, u.yaw, wheel ? Math.sin(ph) * .02 * w : 0, 'YXZ')), Z.setScalar(u.type === 'deer' ? 1.15 : u.chief >= 0 ? 2 : 1.3))); m.anim.setXYZ(i, ph, w * (ho ? .75 : .7), u.swing > 0 ? Math.sin(u.swing / .25 * 3.14) : u.cd > 0 && u.tgt ? .12 : 0);
      m.setColorAt(i, u.frozen > 0 ? tint.set('#8fdcff') : u.slow > 0 ? tint.set('#b5e6ff') : u.burn > 0 ? tint.set('#ff9a50') : u.chief >= 0 ? tint.set('#ffe0a0') : white); if (u.loot && R() < dt * 16) puff('gold', u.x, u.y + 2.6, u.z, 0, 4, 0, .8, .55); if (u.burn > 0 && R() < dt * 7) puff('fire', u.x, u.y + 1.6, u.z, 0, 4, 0, .45, .6);
      if (u.move > 7 && R() < dt * 8) puff('dust', u.x, u.y + .4, u.z, 0, 2, 0, .6, .6);
    }
    for (const k in units) for (const m of units[k]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.anim.needsUpdate = true; }
    for (const { u, o } of trolls) { o.visible = u.hp > 0 && near(u.x, u.z, 110); if (!o.visible) continue; o.position.set(u.x, u.y, u.z); o.rotation.y = u.yaw; o.scale.setScalar(.58); limbs(o, u.move ? Math.sin(tm * 4) * .5 : 0, u.swing); }
    for (const w of wyv) { const v = w.u.hp > 0 && near(w.u.x, w.u.z, 110); w.d.visible = v; if (v) w.d.update({ ...w.u, scale: .85, aim: 0, dive: 0, level: 5, speed: w.u.move || 0 }, dt, H, tm, !q.sh); }
    for (const k in shots) shots[k].count = 0; for (const s of S.shots) { const m = shots[s.kind]; if (m.count >= m.instanceMatrix.count) continue; m.setMatrixAt(m.count++, M.compose(P.set(s.x, s.y, s.z), Q.setFromUnitVectors(V(0, 0, 1), V(s.vx, s.vy, s.vz).normalize()), Z.setScalar(1))); if (s.kind === 'orb' && R() < dt * 45) puff('magic', s.x, s.y, s.z, 0, 0, 0, .5, .75); } for (const k in shots) shots[k].instanceMatrix.needsUpdate = true;
    goldM.count = 0; for (const g of S.gold) if (goldM.count < 160) goldM.setMatrixAt(goldM.count++, M.compose(P.set(g.x, H(g.x, g.z) + .4 + Math.sin(tm * 4 + g.x) * .25, g.z), Q.setFromEuler(E.set(0, tm * 2, 0)), Z.setScalar(1.2))); goldM.instanceMatrix.needsUpdate = true;
    rocksM.count = 0; for (const r of S.rocks) if (r.gone <= 0 && near(r.x, r.z, 88)) rocksM.setMatrixAt(rocksM.count++, M.compose(P.set(r.x, r.y + .4, r.z), Q.setFromEuler(E.set(r.x, r.z, 0)), Z.set(1.15, .95, 1.25))); rocksM.instanceMatrix.needsUpdate = true;
    held.visible = D.held?.type === 'rock'; if (held.visible) { const c = claw(D); held.position.set(c.x, c.y + 1, c.z); held.rotation.y = D.yaw; }
    bombM.count = rings.count = 0; const bc = C('#fff'); for (const b of S.bombs) { if (bombM.count >= 60 || b.cx === undefined) continue; const hot = b.kind === 'ball' || b.kind === 'lava'; bombM.setMatrixAt(bombM.count, M.compose(P.set(b.cx, b.y, b.cz), Q.setFromEuler(E.set(b.t * 6, b.t * 4, 0)), Z.setScalar(b.kind === 'sky' ? 0 : b.kind === 'body' ? .8 : b.r * .26))); bombM.setColorAt(bombM.count++, bc.set(hot ? '#ffd24a' : b.kind === 'net' ? '#efe4c8' : '#8d857c')); if (hot && R() < dt * 90) puff('fire', b.cx, b.y, b.cz, 0, 1, 0, .5, b.r * .3); if (hot && R() < dt * 20) puff('smoke', b.cx, b.y, b.cz, 0, 2, 0, 1.1, b.r * .25); if (b.hits !== 'foes') rings.setMatrixAt(rings.count++, M.compose(P.set(b.x, Math.max(0, H(b.x, b.z)) + .6, b.z), Q.identity(), Z.setScalar(b.r * (1.7 - .7 * b.t / b.T)))); } bombM.instanceMatrix.needsUpdate = bombM.instanceColor.needsUpdate = rings.instanceMatrix.needsUpdate = true;
    const qu = S.quest; eggM.visible = qu?.kind === 'egg'; if (eggM.visible) { if (D.egg) { const c = claw(D); eggM.position.set(c.x, c.y + 1, c.z); } else { eggM.position.set(qu.at.x, qu.at.y + 1.6 + Math.sin(tm * 3) * .3, qu.at.z); if (R() < dt * 14) puff('gold', qu.at.x + (R() - .5) * 2, qu.at.y + 1, qu.at.z + (R() - .5) * 2, 0, 9, 0, 1.1, .5); } eggM.rotation.y = tm; }
    if (qu && qu.kind !== 'egg' && R() < dt * 9) puff('gold', qu.at.x, qu.at.y + 3, qu.at.z, 0, 7, 0, .9, .5);
    // väder
    if (B.fall && !title) { const [k, rate] = B.fall; let n = dt * rate; n = (n | 0) + (R() < n % 1 ? 1 : 0); for (let i = 0; i < n; i++) { const x = look.x + (R() - .5) * 80, z = look.z + (R() - .5) * 64; k === 'rain' ? puff('ice', x, look.y + 24, z, 5, -46, 3, .75, .42) : k === 'ember' ? puff(k, x, look.y + R() * 8, z, 2, 5 + R() * 4, 0, 2.2, .4) : k === 'sand' ? puff(k, x - 20, look.y + R() * 10, z, 26, 0, 4, 1.6, 1) : puff(k, x, look.y + 26, z, 3, -11, 2, 2.6, .42); } }
    // drakar
    while (brood.length < S.brood.length) { const v = new Dragon(scene, lookOf(babe(brood.length)), 1); v.scale = .3; v.of = D.path; v.of2 = D.path2; brood.push(v); shades(q.sh > 0); }
    S.brood.forEach((b, i) => { let v = brood[i]; if (v.of !== D.path || v.of2 !== D.path2) { v.remove(); v = brood[i] = new Dragon(scene, lookOf(babe(i)), 1); v.scale = b.scale; v.of = D.path; v.of2 = D.path2; } v.visible = title || near(b.x, b.z, 100); v.update(b, dt, H, tm + i, !q.sh); if (b.firing) for (let j = 0; j < 2; j++) if (R() < dt * 45) { const a = b.yaw, m = v.mouth; puff({ fire: 'fire', ice: 'ice', bolt: 'bolt' }[D.element], m.x, m.y, m.z, Math.sin(a + (R() - .5) * .4) * 18, -5, Math.cos(a + (R() - .5) * .4) * 18, .42, .6); } });
    const y0 = D.yaw; if (title === true) { if (!grip) { spin += spinV * dt; spinV *= Math.exp(-dt * 1.8); } D.yaw += spin; } else spin = spinV = tilt = 0; dragon.update(guest ? Object.assign(Object.create(D), { scale: 1.05, level: guest.level || 7 }) : D, dt, H, tm, !q.sh); D.yaw = y0; flash = Math.max(0, flash - dt * 3); dragon.flash(flash); breath(dragon, D, RAMP[D.element], D.range, D.cone, glow[0], dt);
    if (D.ground && D.speed > 4 && R() < dt * 12) puff('dust', D.x, H(D.x, D.z) + .3, D.z, 0, 2, 0, .5, .7); const gy0 = H(D.x, D.z);
    if (D.dive > 0 && D.y - gy0 < 5) puff(gy0 < -.3 ? 'water' : 'dust', D.x + (R() - .5) * 4, Math.max(-.2, gy0) + .4, D.z + (R() - .5) * 4, 0, gy0 < -.3 ? 7 : 3, 0, .6, 1, gy0 < -.3 ? -9 : 0);
    net.visible = D.net > 0; if (net.visible) { const k = dragon.scale * 4.2 * Math.min(1, D.net * 3); net.position.set(D.x, D.y, D.z); net.scale.set(k, k * .55, k); net.rotation.set(0, D.yaw + Math.sin(tm * 9) * .08, Math.sin(tm * 13) * .08); }
    rope.visible = !!D.hook; if (D.hook) { const u = D.hook.u, a = V(u.x, u.y + 3, u.z), b = V(D.x, D.y - .6, D.z), l = a.distanceTo(b); rope.position.copy(a).add(b).multiplyScalar(.5); rope.scale.set(1, l, 1); rope.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); }
    if (S.buff && R() < dt * 14) puff({ rage: 'fire', wind: 'bolt', ward: 'ice' }[S.buff.k], D.x + (R() - .5) * 4, D.y - 1, D.z + (R() - .5) * 4, 0, 4, 0, .7, .5);
    const q2 = S.rival; glow[1].visible = false;
    if (boss) { boss.visible = !!q2 && !(q2.under && q2.y < -8); if (q2) {
      boss.position.set(q2.x, q2.y, q2.z); boss.rotation.y = q2.yaw;
      if (q2.kind === 'king') { boss.position.y += Math.abs(Math.sin(tm * 9)) * .5 * Math.min(1, q2.speed / 5); boss.rotation.x = Math.sin(tm * 9) * .05; boss.scale.setScalar(1.25); }
      if (q2.kind === 'giant') limbs(boss, q2.speed ? Math.sin(tm * 2.6) * .5 : 0, q2.swing);
      if (q2.kind === 'serpent') { boss.scale.setScalar(1.35); boss.segs.forEach((o, i) => { if (i < 10) { const k = i / 9; o.position.set(Math.sin(tm * 1.6 + k * 3) * .8 * (1 - k), 8.6 * (1 - k * k) - .6, 3 * (1 - k) * (1 - k)); } else { const k = (i - 9) * .8; o.position.set(Math.sin(tm * 1.2 + k * .5) * 2, Math.sin(k * 1.05 + tm * 1.5) * 2.3 - 1, -k * 2.1); const sy = Math.sin(q2.yaw), cy = Math.cos(q2.yaw), ox = o.position.x * 1.35, oz = o.position.z * 1.35; o.visible = H(q2.x + ox * cy + oz * sy, q2.z - ox * sy + oz * cy) < -.3; } }); boss.head.position.set(Math.sin(tm * 1.6) * .8, 9.4, 4); boss.head.rotation.x = q2.firing ? .45 : .15; if (R() < dt * 25) puff('water', q2.x + (R() - .5) * 7, 0, q2.z + (R() - .5) * 7, 0, 5, 0, .6, .9); }
      if (q2.firing) { const a = q2.yaw, sx = q2.x + Math.sin(a) * 6, sz = q2.z + Math.cos(a) * 6; for (let i = 0; i < Math.ceil(dt * 160); i++) { const b = a + (R() - .5) * .55; puff('water', sx, 11, sz, Math.sin(b) * 34, 1, Math.cos(b) * 34, .5, 1.1); } }
    } } else if (rival) { rival.visible = !!q2; if (q2) { rival.update(q2, dt, H, tm, !q.sh); breath(rival, q2, q2.kind === 'ash' ? RAMP.fire : RAMP.shade, 18, .38, glow[1], dt); if (q2.mode === 'warn') { glow[1].visible = true; glow[1].material.color.set(q2.kind === 'ash' ? '#ffb040' : '#9dffc0'); glow[1].position.copy(rival.mouth); glow[1].scale.setScalar(5 + q2.t * 11); } } }
    // bråte
    let n = 0; for (const d of debris) if (d.life > 0) { d.life -= dt; d.vy -= 26 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const g = H(d.x, d.z) + d.sy * .4; if (d.y < g) { d.y = g; d.vy = Math.abs(d.vy) > 3 ? -d.vy * .32 : 0; d.vx *= .55; d.vz *= .55; d.wx *= .4; d.wy *= .4; } d.rx += d.wx * dt; d.ry += d.wy * dt; const k = Math.min(1, d.life); deb.setMatrixAt(n, M.compose(P.set(d.x, d.y, d.z), Q.setFromEuler(E.set(d.rx, d.ry, 0)), Z.set(d.sx * k, d.sy * k, d.sz * k))); deb.setColorAt(n++, d.c); } deb.count = n; deb.visible = n > 0; deb.instanceMatrix.needsUpdate = deb.instanceColor.needsUpdate = true;
    // partiklar
    n = 0; const pa = pts.geometry.attributes, po = pa.position.array, co = pa.col.array, pr2 = pa.par.array; for (const p of part) if (p.life > 0) { p.life -= dt; if (p.life <= 0) continue; const k = 1 - p.life / p.max; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; const f = k * 3.99, i = f | 0, m = f - i, a = p.ramp[i], b = p.ramp[i + 1]; po[n * 3] = p.x; po[n * 3 + 1] = p.y; po[n * 3 + 2] = p.z; co[n * 4] = a.r + (b.r - a.r) * m; co[n * 4 + 1] = a.g + (b.g - a.g) * m; co[n * 4 + 2] = a.b + (b.b - a.b) * m; co[n * 4 + 3] = Math.min(1, k * 9) * (1 - k * k) * (p.ramp.k > .7 ? .75 : 1); pr2[n * 3] = p.size * (.55 + k * .95) * 2; pr2[n * 3 + 1] = p.r; pr2[n++ * 3 + 2] = p.ramp.k; }
    pts.geometry.setDrawRange(0, n); pa.position.needsUpdate = pa.col.needsUpdate = pa.par.needsUpdate = true; pts.material.uniforms.k.value = HH * pr / (2 * Math.tan(.384));
    if (title === 'level') { const k = { fire: 'ember', ice: 'ice', bolt: 'bolt' }[D.element] || 'ember'; for (let i = 0; i < 2; i++) { const a = R() * 6.28, q = (3 + R() * 9) * D.scale; puff(k, D.x + Math.sin(a) * q, D.y - 7, D.z + Math.cos(a) * q, 0, 7 + R() * 6, 0, 1.4, .45); } }
    // kamera
    if (title !== 'nest' && title !== 'level') turn0 = null; if (title) { const up = title === 'level', den = title === 'nest' || up, side = guest || den, a = (den ? D.yaw + denTurn(dragon.scale) : 1.72) + Math.sin(tm * .13) * .2, wide = W > HH, r = (wide ? up ? 31 : den ? 25 : side ? 23 : 22 : den ? 33 : side ? 30 : 37) * (.42 + dragon.scale * .8); look.set(D.x, D.y - 8, D.z);
      const cx = D.x + Math.sin(a) * r, cz = D.z + Math.cos(a) * r; camera.position.set(cx, Math.max(D.y + (up ? r * .16 : den ? r * .3 : 3.2 + tilt * r), H(cx, cz) + 2), cz); camera.lookAt(D.x, D.y + (wide ? .8 : 2.2), D.z); if (up) camera.setViewOffset(W, HH, 0, HH * (wide ? .13 : .2), W, HH); else if (wide) camera.setViewOffset(W, HH, -W * (side ? .27 : .23), 0, W, HH); else if (side) camera.setViewOffset(W, HH, 0, HH * (den ? .27 : .2), W, HH); else camera.setViewOffset(W, HH, 0, HH * .05, W, HH); first = true; }
    else {
      camera.clearViewOffset(); const tall = clamp(HH / W, .5, 2), dist = (30 + D.scale * 17 - (D.ground ? 9 : 0)) * (.86 + tall * .28) - (D.dive > 0 ? 3 : 0), f = Math.sin(D.yaw) * D.speed * .3, fz = Math.cos(D.yaw) * D.speed * .3, gy = D.base ?? Math.max(0, H(D.x, D.z));
      const k = first ? 1 : Math.min(1, dt * 3.2); first = false; look.x += (D.x + f - look.x) * k; look.z += (D.z + fz - look.z) * k; look.y += (gy + 4 + Math.max(0, D.y - gy - 11 - D.scale * 2.2) - look.y) * k; shake = Math.max(0, shake - dt * 2.4); const s = shake * shake * .6;
      // skymmer ett berg draken eller marken runt den höjs kameran
      let up = 0; const cy = look.y + dist * .82; for (const ox of [-9, 0, 9]) for (let i = 1; i < 9; i++) { const t = i / 9, py = look.y + (cy - look.y) * t; up = Math.max(up, (gH(look.x + ox * (1 - t), look.z + dist * .6 * t) + 3 - py) / t); } lift += (Math.min(up, 45) - lift) * (k === 1 ? 1 : Math.min(1, dt * 3.5));
      camera.position.set(look.x + Math.sin(tm * 47) * s, cy + lift + Math.sin(tm * 53) * s, look.z + dist * .6); camera.lookAt(look.x, look.y, look.z - 1);
    }
    // solen och skuggorna följer med, i hela pixlar så att de inte darrar
    const st = 144 / sun.shadow.mapSize.x * (q.sh ? 1 : 60), lx = Math.round(look.x / st) * st, lz = Math.round((look.z - 6) / st) * st; if (!q.sh && (lx !== sun.target.position.x || lz !== sun.target.position.z || dirty)) renderer.shadowMap.needsUpdate = true; sun.target.position.set(lx, 0, lz); sun.position.set(lx - 88, 112, lz - 58);
    world.update(dt, look); renderer.render(scene, camera); return dragon.flapped;
  }
  const limbs = (o, w, swing) => { const s = swing > 0 ? -Math.sin(swing / .6 * 3.14) * 2.4 : 0; o.legs[0].rotation.x = w; o.legs[1].rotation.x = -w; o.arms[0].rotation.x = -w * .7 + s; o.arms[1].rotation.x = w * .7 + s; };
  const project = (x, y, z) => { const v = V(x, y, z).project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * HH, back: v.z > 1 }; };
  resize();
  return { build, frame, show, turn, eye: () => camera.position, event, resize, project, quality, level: () => level, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, pr, avg: Math.round(avg), level, spin }) };
}
