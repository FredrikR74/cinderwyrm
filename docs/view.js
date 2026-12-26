// Grafiken. Läser spelets tillstånd från sim.js och ritar det med three.js.
import * as THREE from 'three';
import { HALF_X, HALF_Z, NEST, CASTLE_Z, clamp, smooth, angDiff, rng } from './sim.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), C = c => new THREE.Color(c);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(0, 0, 0), Z = V(1, 1, 1), E = new THREE.Euler();

// ---- små byggklossar: slår ihop färgade former till en enda geometri ----
function merge(parts) {
  const pos = [], col = [], nor = [];
  for (let [g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) {
    g = g.index ? g.toNonIndexed() : g.clone();
    g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Z.set(1, 1, 1))); g.computeVertexNormals();
    const c = C(color), p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b); }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return o;
}
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);

const SIDE = [{ a: '#2f6fc4', b: '#f2efe4', wall: '#cfc8b8' }, { a: '#5d2f86', b: '#2a2433', wall: '#6d6577' }];

function unitGeo(type, s) {
  const c = SIDE[s], skin = '#e0ab82', steel = s ? '#8d8799' : '#c9d2da', wood = '#6b4426';
  const man = (cloth, h = 0) => [[cyl(.32, .55, 1.15), cloth, 0, .85 + h, 0], [ball(.36, 1), skin, 0, 1.75 + h, 0], [box(.2, .45, .25), wood, -.2, .2 + h, 0], [box(.2, .45, .25), wood, .2, .2 + h, 0]];
  if (type === 'soldier') return merge([...man(c.a), [cone(.42, .5), steel, 0, 2.08, 0], [cyl(.5, .5, .12, 8), c.b, .5, 1.05, .35, 1.57], [cyl(.05, .05, 2.6, 4), wood, -.55, 1.4, .3], [cone(.13, .45, 4), steel, -.55, 2.9, .3]]);
  if (type === 'archer') return merge([...man(c.b), [cone(.44, .75), c.a, 0, 2.12, -.08], [new THREE.TorusGeometry(.75, .06, 4, 7, 2.6), wood, -.35, 1.2, .5, 0, 1.57, -1.3]]);
  if (type === 'mage') return merge([[cone(.7, 1.7), c.a, 0, .85, 0], [ball(.36, 1), skin, 0, 1.8, 0], [cone(.5, 1.2), c.b, 0, 2.5, 0], [cyl(.06, .06, 2.6, 4), wood, .65, 1.3, .2], [ball(.28), '#e06bff', .65, 2.75, .2]]);
  if (type === 'ballista') return merge([[box(1.3, .35, 2.4), wood, 0, .8, 0], [cyl(.55, .55, .2, 9), '#4a2f1b', .8, .55, .6, 0, 0, 1.57], [cyl(.55, .55, .2, 9), '#4a2f1b', -.8, .55, .6, 0, 0, 1.57], [cyl(.55, .55, .2, 9), '#4a2f1b', .8, .55, -.8, 0, 0, 1.57], [cyl(.55, .55, .2, 9), '#4a2f1b', -.8, .55, -.8, 0, 0, 1.57], [box(3.4, .22, .25), c.a, 0, 1.65, .8, -.5], [box(.3, .3, 2.6), wood, 0, 1.5, .1, -.5], [cone(.2, .7, 4), steel, 0, 2.3, 1.5, 1.07]]);
  return merge([[box(.75, .8, 1.9), '#3b2a22', 0, 1.25, 0], [box(.4, .95, .45), '#3b2a22', 0, 1.9, 1, .5], [box(.35, .35, .75), '#3b2a22', 0, 2.25, 1.35, .3], ...[[.25, .7], [-.25, .7], [.25, -.7], [-.25, -.7]].map(([x, z]) => [box(.2, .95, .22), '#2a1d17', x, .45, z]), [cyl(.3, .45, 1), c.a, 0, 2.1, -.15], [ball(.34, 1), skin, 0, 2.9, -.15], [cone(.42, .55), '#d84a2b', 0, 3.25, -.15], [cyl(.05, .05, 3.4, 4), wood, -.5, 2.4, .4, 1.1], [cone(.18, .7, 4), steel, -.5, 3.2, 2.1, 1.1]]);
}
function houseGeo(s) { const w = s ? '#8f8094' : '#efe3c8', r = s ? '#3f2a57' : '#a8482c'; return merge([[box(3, 2.2, 3.6), w, 0, 1, 0], [new THREE.CylinderGeometry(.01, 2.55, 1.9, 4, 1), r, 0, 3, 0, 0, .785], [box(.8, 1.3, .2), '#4a2f1b', 0, .6, 1.8], [box(.5, 1.4, .5), '#77706a', .8, 3.4, -.6], [box(.6, .6, .1), '#ffd98a', 1, 1.3, 1.82], [box(.1, .6, .6), '#ffd98a', 1.52, 1.3, .3]]); }
function towerGeo(s) { const c = SIDE[s]; return merge([[cyl(2.5, 3.2, 9, 8), c.wall, 0, 4, 0], [cyl(3.2, 2.7, 1.4, 8), c.wall, 0, 9, 0], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [box(.9, .9, .6), c.wall, Math.sin(i * .785) * 2.9, 10.1, Math.cos(i * .785) * 2.9, 0, i * .785]), [cone(2.3, 3.4, 8), c.a, 0, 11.8, 0], [cyl(.08, .08, 3, 4), '#4a2f1b', 0, 14, 0], [box(1.8, 1, .1), c.a, .95, 14.8, 0], [box(1, 2, .3), '#2b1f1a', 0, 1.3, 3.05]]); }
function castleGeo(s) {
  const c = SIDE[s], p = [], q = 9;
  for (const [x, z] of [[-q, -q], [q, -q], [-q, q], [q, q]]) p.push([cyl(2.5, 3, 11, 8), c.wall, x, 4.5, z], [cyl(3.1, 2.6, 1.2, 8), c.wall, x, 10.4, z], [cone(3.1, 5, 8), c.a, x, 13.4, z], [cyl(.08, .08, 2.4, 4), '#4a2f1b', x, 16.6, z], [box(1.7, .9, .1), c.a, x + .9, 17.2, z]);
  for (let i = 0; i < 4; i++) { const a = i * 1.5708, sx = Math.sin(a), cz = Math.cos(a); p.push([box(15, 7, 1.8), c.wall, sx * q, 2.8, cz * q, 0, a]); for (let k = -3; k <= 3; k++) p.push([box(1, 1.1, 1.9), c.wall, sx * q + cz * k * 1.9, 6.8, cz * q - sx * k * 1.9, 0, a]); p.push([box(3, 4, 2), '#2b1f1a', sx * q, 1.6, cz * q, 0, a]); }
  p.push([box(8, 11, 8), c.wall, 0, 5.5, 0], [box(9, 1.2, 9), c.wall, 0, 11, 0], [cyl(2.6, 2.9, 8, 8), c.wall, 0, 15, 0], [cone(3.6, 7, 8), c.a, 0, 22, 0], [cyl(.1, .1, 4, 4), '#4a2f1b', 0, 26.5, 0], [box(3, 1.6, .12), c.a, 1.6, 27.6, 0]);
  for (const [x, z] of [[0, 4.1], [4.1, 0], [-4.1, 0], [0, -4.1]]) p.push([box(x ? .2 : 1, 2, z ? .2 : 1), s ? '#d88bff' : '#ffd98a', x, 7.5, z]);
  return merge(p);
}

// ---- draken ----
const N = 28, RING = 8;
const spineZ = i => 4.9 - i * (13.6 / (N - 1));
const prof = [[4.9, .27], [3.6, .36], [2.2, .55], [1, .95], [0, 1.02], [-1.4, .8], [-2.8, .5], [-5, .27], [-8.7, .05]];
const radius = z => { for (let i = 1; i < prof.length; i++) if (z >= prof[i][0]) { const [a, ra] = prof[i - 1], [b, rb] = prof[i]; return rb + (ra - rb) * smooth(0, 1, (z - b) / (a - b)); } return .05; };

export class Dragon {
  constructor(scene, pal) {
    this.pal = pal; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.root.rotation.order = this.body.rotation.order = 'YXZ'; scene.add(this.root);
    const mat = this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .5, metalness: .1, transparent: true });
    const wingMat = this.wingMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, roughness: .7, emissive: pal.wing, emissiveIntensity: .16, transparent: true });
    // kropp
    const g = this.skin = new THREE.BufferGeometry(), col = [], idx = [], dark = C(pal.back), main = C(pal.main), belly = C(pal.belly);
    for (let i = 0; i < N; i++) for (let j = 0; j < RING; j++) { const up = Math.cos(j / RING * 6.283), c = up > .6 ? dark : up < -.6 ? belly : main; col.push(c.r, c.g, c.b); }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < RING; j++) { const a = i * RING + j, b = i * RING + (j + 1) % RING; idx.push(a, b, a + RING, b, b + RING, a + RING); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * RING * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = 2; this.body.add(o); return o; };
    add(g, mat); this.spine = Array.from({ length: N }, () => V(0, 0, 0));
    // huvud
    const H = this.head = new THREE.Group(), solid = (geo, p) => { const o = new THREE.Mesh(geo, mat); o.renderOrder = 2; p.add(o); return o; };
    solid(merge([[box(.86, .62, .95), pal.main, 0, .1, 0], [box(.58, .36, 1.05), pal.main, 0, .08, .85, .1], [box(.62, .16, 1), pal.back, 0, .42, .15, .12], [box(.16, .16, .16), pal.back, .17, .3, 1.25], [box(.16, .16, .16), pal.back, -.17, .3, 1.25], ...[.5, .8, 1.1].flatMap(z => [[cone(.06, .22, 4), '#fff6dd', .24, -.14, z, 3.14], [cone(.06, .22, 4), '#fff6dd', -.24, -.14, z, 3.14]])]), H);
    const eye = new THREE.MeshBasicMaterial({ color: pal.eye, transparent: true }); for (const s of [1, -1]) { const e = new THREE.Mesh(box(.1, .17, .26), eye); e.position.set(s * .42, .24, .3); e.renderOrder = 2; H.add(e); }
    this.jaw = solid(merge([[box(.5, .16, 1.15), pal.belly, 0, -.06, .6]]), H); this.jaw.position.set(0, -.2, .1);
    this.horns = solid(merge([1, -1].flatMap(s => [[cone(.16, 1.3, 5), pal.horn, s * .33, .62, -.75, -1.15, 0, s * -.12], [cone(.1, .7, 5), pal.horn, s * .5, .12, -.6, -1.4, 0, s * -.5]])), H);
    this.body.add(H);
    this.tip = solid(merge([[cone(.55, 1.5, 4), pal.horn, 0, 0, -.5, -1.57]]), this.body); this.tip.scale.set(1, .25, 1);
    // vingar
    this.wings = [1, -1].map(s => {
      const w = new THREE.BufferGeometry(), c = [], a = C(pal.wing), b = C(pal.wingEdge), bone = C(pal.main);
      const kind = [bone, bone, bone, a, b, a, b, a, b, a, b, bone]; for (const k of kind) c.push(k.r, k.g, k.b);
      w.setAttribute('position', new THREE.BufferAttribute(new Float32Array(36), 3)); w.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      w.setIndex([2, 3, 4, 2, 4, 5, 2, 5, 6, 2, 6, 7, 2, 7, 8, 2, 8, 9, 2, 9, 1, 1, 9, 10, 1, 10, 11, 1, 11, 0]); add(w, wingMat);
      return { s, geo: w, p: Array.from({ length: 12 }, () => V(0, 0, 0)) };
    });
    const im = (geo, n, color) => { const o = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .6, transparent: true }), n); o.frustumCulled = false; o.renderOrder = 2; this.body.add(o); return o; };
    this.sticks = im(cyl(.55, 1, 1, 5), 22, pal.main); this.claws = im(cone(1, 1, 4), 14, pal.horn); this.spikes = im(cone(1, 1, 4), 18, pal.horn);
    // skugga på marken
    this.shadow = new THREE.Group(); this.shadow.rotation.order = 'YXZ'; const sm = new THREE.MeshBasicMaterial({ color: '#0d1a22', transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -300 });
    for (const geo of [g, this.wings[0].geo, this.wings[1].geo]) { const o = new THREE.Mesh(geo, sm); o.frustumCulled = false; o.renderOrder = 1; this.shadow.add(o); } scene.add(this.shadow);
    this.ph = 0; this.lag = 0; this.lag2 = 0; this.jawA = 0; this.fold = 0; this.bank = 0; this.scale = 1; this.pitch = 0; this.py = null; this.mouth = V(0, 0, 0); this.flapped = false;
  }
  stick(i, a, b, r) { this.sticks.setMatrixAt(i, M.compose(P.addVectors(a, b).multiplyScalar(.5), Q.setFromUnitVectors(UP, Z.subVectors(b, a).normalize()), Z.set(r, a.distanceTo(b), r))); }
  update(d, dt, ground, t) {
    const k = Math.min(1, dt * 6), dead = d.dead > 0, dive = d.dive > 0 ? 1 : 0, land = d.landed ? 1 : 0;
    this.scale += (d.scale - this.scale) * Math.min(1, dt * 2.5);
    const sp = clamp(d.speed / 20, 0, 1.6);
    this.fold += ((dive ? .75 : land ? .62 : dead ? .5 : 0) - this.fold) * k;
    const rate = land ? 1.2 : dive ? 0 : 5.2 - sp * 1.6 + (d.climb || 0); const old = this.ph; this.ph += dt * rate; this.flapped = Math.floor(old / 6.283) !== Math.floor(this.ph / 6.283) && !land;
    this.lag += (d.turn - this.lag) * Math.min(1, dt * 5); this.lag2 += (this.lag - this.lag2) * Math.min(1, dt * 3.5);
    this.bank += (-d.turn * .32 * Math.min(1, .3 + sp) - this.bank) * k; this.pitch += ((dive ? (d.dive > .55 ? .55 : -.25) : dead ? .7 : .05 + (land ? 0 : (1 - Math.min(1, sp)) * -.3)) - this.pitch) * k;
    const s = this.scale, bob = Math.sin(this.ph + 2.2) * .28 * (1 - this.fold);
    this.root.position.set(d.x, d.y + bob * s, d.z); this.root.rotation.y = d.yaw; this.body.scale.setScalar(s); this.body.rotation.set(this.pitch, 0, this.bank + (dead ? t * 3 : 0));
    // ryggrad
    const pos = this.skin.attributes.position.array, sp3 = this.spine;
    for (let i = 0; i < N; i++) {
      const z = spineZ(i), f = Math.max(0, z - .8), b = Math.max(0, -z - .8), p = sp3[i];
      p.x = f * f * (d.aim || 0) * .16 + f * f * this.lag * .03 + b * b * this.lag2 * .045 + Math.sin(t * 1.9 - b * .55) * b * .09;
      p.y = f * .42 - f * f * .035 + Math.sin(this.ph - b * .5 - .6) * b * .07 - b * .05 - land * b * .08 + land * f * .25;
      p.z = z - f * f * Math.abs(d.aim || 0) * .05;
      const r = radius(z); for (let j = 0; j < RING; j++) { const a = j / RING * 6.283, o = (i * RING + j) * 3; pos[o] = p.x + Math.sin(a) * r; pos[o + 1] = p.y + Math.cos(a) * r * 1.12; pos[o + 2] = p.z; }
    }
    this.skin.attributes.position.needsUpdate = true;
    this.jawA += ((d.firing ? .6 : .06 + Math.max(0, Math.sin(t * .9)) * .06) - this.jawA) * Math.min(1, dt * 14); this.jaw.rotation.x = this.jawA;
    this.head.position.copy(sp3[0]); this.head.rotation.set(d.firing ? .3 : .12, (d.aim || 0) * .95 + this.lag * .15, -this.bank * .5);
    const big = clamp(((d.level || 1) - 1) / 9, 0, 1.2); this.horns.scale.setScalar(.45 + big * .85);
    this.tip.position.copy(sp3[N - 1]); this.tip.scale.set(.5 + big, .25, .7 + big * .6);
    // taggar längs ryggen
    const n = Math.round(6 + big * 10); this.spikes.count = n;
    for (let i = 0; i < n; i++) { const p = sp3[Math.min(N - 2, 1 + Math.round(i * (N - 5) / (n - 1)))], r = radius(p.z), h = (.35 + big * .75) * (.45 + r * .7); this.spikes.setMatrixAt(i, M.compose(P.set(p.x, p.y + r * 1.1 + h * .3, p.z), Q.setFromEuler(E.set(-.55, 0, 0)), Z.set(.13 + big * .07, h, .2 + big * .1))); }
    this.spikes.instanceMatrix.needsUpdate = true;
    // vingar
    const amp = (land ? .06 : .72 - sp * .16) * (1 - this.fold), a1 = Math.sin(this.ph) * amp + .2 + this.fold * .5, a2 = Math.sin(this.ph - .55) * amp * 1.15 - .02 + this.fold * .1, a3 = Math.sin(this.ph - 1.15) * amp * 1.35 - .08 - this.fold * .25, fo = 1 - this.fold * .62;
    let si = 0, ci = 0;
    for (const w of this.wings) {
      const S = w.s, p = w.p, grow = 1 + big * .18;
      p[0].set(S * .65, .5, 1.15);
      p[1].set(p[0].x + S * Math.cos(a1) * 2.3 * fo * grow, p[0].y + Math.sin(a1) * 2.3 * grow, .75 - this.fold * .8);
      p[2].set(p[1].x + S * Math.cos(a2) * 2.3 * fo * grow, p[1].y + Math.sin(a2) * 2.3 * grow, 1.75 - this.fold * 1.2);
      const tip = (i, out, back) => { out *= fo * grow; back = (back + this.fold * out * .9) * grow; p[i].set(p[2].x + S * out * Math.cos(a3), p[2].y + out * Math.sin(a3) - Math.cos(this.ph - .9) * back * .13 * (1 - this.fold), p[2].z - back); };
      tip(3, 3.5, 1.1); tip(5, 2.6, 3.1); tip(7, 1.2, 4.1); tip(9, -.3, 4.2);
      p[11].set(S * .42, .35, -1.9);
      for (const [m, a, b, c] of [[4, 3, 5, 2], [6, 5, 7, 2], [8, 7, 9, 2], [10, 9, 11, 1]]) p[m].addVectors(p[a], p[b]).multiplyScalar(.5).lerp(p[c], .24);
      const arr = w.geo.attributes.position.array; p.forEach((q, i) => { arr[i * 3] = q.x; arr[i * 3 + 1] = q.y; arr[i * 3 + 2] = q.z; }); w.geo.attributes.position.needsUpdate = true;
      this.stick(si++, p[0], p[1], .2); this.stick(si++, p[1], p[2], .15); for (const i of [3, 5, 7, 9]) this.stick(si++, p[2], p[i], .075);
      this.claws.setMatrixAt(ci++, M.compose(P.copy(p[2]).add(Z.set(0, .15, .25)), Q.setFromEuler(E.set(1.2, 0, 0)), Z.set(.1, .6, .1)));
      // ben
      for (const [z, len] of [[.9, .9], [-1.1, 1.15]]) {
        const tuck = land ? 0 : dive ? -.5 : .8, hip = V(S * .6, -.3, z), knee = V(S * 1.02, -.75 - (1 - Math.abs(tuck)) * .15, z - .35 - tuck * .3), foot = V(S * .95, -1.45 - (1 - tuck) * .1, z + .1 - tuck * len);
        this.stick(si++, knee, hip, .27); this.stick(si++, foot, knee, .16);
        for (const o of [-.14, .14]) this.claws.setMatrixAt(ci++, M.compose(P.set(foot.x + o, foot.y - .08, foot.z + .2), Q.setFromEuler(E.set(1.9, 0, 0)), Z.set(.09, .42, .09)));
      }
    }
    this.sticks.count = si; this.claws.count = ci; this.sticks.instanceMatrix.needsUpdate = this.claws.instanceMatrix.needsUpdate = true;
    this.root.updateMatrixWorld(true); this.mouth.set(0, -.1, 1.5).applyMatrix4(this.head.matrixWorld);
    const g = Math.max(.1, ground(d.x, d.z)), hgt = d.y - g; this.shadow.position.set(d.x + hgt * .35, g + .35, d.z + hgt * .2); this.shadow.rotation.y = d.yaw; this.shadow.scale.set(s, .001, s);
  }
  flash(v) { this.mat.emissive.setRGB(v * .8, v * .15, v * .1); }
  set visible(v) { this.root.visible = this.shadow.visible = v; }
}

export const PLAYER = { main: '#c22a2e', back: '#6f1220', belly: '#f0b45c', horn: '#f6e6c4', wing: '#e8622c', wingEdge: '#8f1a2b', eye: '#fff27a' };
export const RIVAL = { main: '#3c3350', back: '#17121f', belly: '#8d6bb8', horn: '#d9c9ef', wing: '#7a3fc0', wingEdge: '#241539', eye: '#7dffb0' };

const RAMP = {
  fire: ['#fffbe0', '#ffd84a', '#ff8a1f', '#e23c12', '#4b2a28'], ice: ['#ffffff', '#d8fbff', '#8fe4ff', '#4fb0ee', '#cfeaf5'], bolt: ['#ffffff', '#fdf6a8', '#8fc7ff', '#5a7dff', '#2f3f94'],
  shade: ['#eaffef', '#9dffc0', '#7b5cff', '#4a22a8', '#1d1230'], smoke: ['#6a5d58', '#7d706a', '#8d827c', '#9a918c', '#aaa39f'], dust: ['#d9c9a0', '#cdbb92', '#c4b28a', '#bba982', '#b0a07c'],
  gold: ['#fffbe0', '#ffe270', '#ffc928', '#f0a818', '#d88a10'], magic: ['#ffffff', '#f3b8ff', '#d86bff', '#9a35d8', '#521a80'], stone: ['#9a938a', '#8d867e', '#807a73', '#746f69', '#6a6560'],
};
for (const k in RAMP) RAMP[k] = RAMP[k].map(C);

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const camera = new THREE.PerspectiveCamera(44, 1, 1, 420);
  let pr = Math.min(devicePixelRatio || 1, 2), W = 1, HH = 1;
  const resize = () => { W = innerWidth; HH = innerHeight; renderer.setPixelRatio(pr); renderer.setSize(W, HH, false); camera.aspect = W / HH; camera.updateProjectionMatrix(); };
  resize();

  let scene, S, R = Math.random, dragon, rival, bs, trees, units, shots, goldM, water, shield, hoard, nestRing, sun, tm = 0, shake = 0, flash = 0, look = V(0, 0, 0), first = true;
  const PN = 850, part = Array.from({ length: PN }, () => ({ life: 0 })); let pi = 0, pm, glow;
  const puff = (ramp, x, y, z, vx, vy, vz, life, size, g = 0) => { const p = part[pi = (pi + 1) % PN]; p.ramp = RAMP[ramp]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.max = life; p.size = size; p.g = g; p.r = R() * 6; };
  const burst = (ramp, x, y, z, n, v, life, size, g = 0) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, u = R(), q = v * (.4 + R() * .6); puff(ramp, x, y, z, Math.cos(a) * q * (1 - u * .6), u * q, Math.sin(a) * q * (1 - u * .6), life * (.6 + R() * .6), size * (.6 + R() * .7), g); } };

  function build(sim) {
    if (scene) scene.traverse(o => { o.geometry?.dispose(); if (o.material) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); });
    S = sim; first = true; R = rng(5); const H = sim.terrain.height, T = sim.terrain;
    scene = new THREE.Scene(); const sky = C('#f3c9a0'); scene.background = sky; scene.fog = new THREE.Fog(sky, 95, 250);
    scene.add(new THREE.HemisphereLight('#cfe3ff', '#7a6a4a', 1.5));
    sun = new THREE.DirectionalLight('#ffe2b0', 3); sun.position.set(-110, 130, -65); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.002; sun.shadow.normalBias = .4;
    Object.assign(sun.shadow.camera, { left: -175, right: 175, top: 150, bottom: -150, near: 10, far: 400 }); scene.add(sun);
    // mark
    const nx = 120, nz = 156, g = new THREE.PlaneGeometry(HALF_X * 2 + 30, HALF_Z * 2 + 30, nx, nz); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const j = i % (nx + 1) && (i + 1) % (nx + 1) ? 1 : 0, x = p.getX(i) + (R() - .5) * 1.1 * j, z = p.getZ(i) + (R() - .5) * 1.1 * j; p.setXYZ(i, x, H(x, z), z); }
    const flat = g.toNonIndexed(), q = flat.attributes.position, col = [], c = C('#000'), sand = C('#e5cd92'), deep = C('#2b7f8c'), grass = [C('#7fa344'), C('#5f8d3c'), C('#a3a748')], field = [C('#d9b24a'), C('#c98f3a')], rock = C('#8b8078'), snow = C('#efe9e2'), path = C('#cfae78'), ash = C('#6a5a68');
    flat.computeVertexNormals(); const nn = flat.attributes.normal;
    for (let i = 0; i < q.count; i += 3) {
      const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3, z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3, up = nn.getY(i), n = T.noise(x * .06 + 7, z * .06 + 3), ld = T.laneDist(x, z);
      if (y < -.4) c.copy(sand).lerp(deep, smooth(-.4, -3, y)); else if (y < .7) c.copy(sand); else {
        c.copy(grass[n < .4 ? 1 : n < .7 ? 0 : 2]); if (n > .72 && up > .9 && y < 6) c.copy(field[(x * .16 | 0) + (z * .16 | 0) & 1]);
        if (z < -30) c.lerp(ash, smooth(-35, -110, z) * .6);
        if (up < .74) c.copy(rock); if (y > 13.5) c.lerp(snow, smooth(13.5, 16, y)); if (ld < 2.3 && Math.abs(z) < CASTLE_Z) c.lerp(path, .85);
        if (Math.hypot(x, Math.abs(z) - CASTLE_Z) < 13) c.lerp(path, .7); if (Math.hypot(x - NEST.x, z - NEST.z) < 10) c.copy(rock);
      }
      c.multiplyScalar(.94 + R() * .12); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    }
    flat.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const land = new THREE.Mesh(flat, new THREE.MeshLambertMaterial({ vertexColors: true })); land.receiveShadow = land.castShadow = true; scene.add(land);
    // hav
    const wg = new THREE.PlaneGeometry(700, 760, 70, 76); wg.rotateX(-Math.PI / 2); const wm = new THREE.MeshPhongMaterial({ color: '#2f95a3', flatShading: true, transparent: true, opacity: .8, shininess: 60, specular: '#ffd9a0' });
    const time = { value: 0 }; wm.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;transformed.y+=sin(position.x*.21+uT)*.28+sin(position.z*.27+uT*1.3+position.x*.1)*.28;'); };
    water = new THREE.Mesh(wg, wm); water.position.y = -.35; water.userData.t = time; scene.add(water);
    // träd
    const vc = o => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o });
    const geos = [merge([[cyl(.18, .28, 1.4, 5), '#5b3a22', 0, .5, 0], [ball(1.45), '#ffffff', 0, 2.3, 0], [ball(.95), '#e8e8e8', .7, 1.8, .4]]), merge([[cyl(.16, .24, 1.2, 5), '#5b3a22', 0, .4, 0], [cone(1.35, 2, 6), '#e4e4e4', 0, 1.7, 0], [cone(1.05, 1.8, 6), '#f2f2f2', 0, 2.8, 0], [cone(.65, 1.5, 6), '#ffffff', 0, 3.9, 0]])];
    trees = geos.map((geo, k) => { const list = S.trees.filter(t => (t.pine ? 1 : 0) === k), m = new THREE.InstancedMesh(geo, vc(), list.length || 1); m.castShadow = true; m.frustumCulled = false; m.count = list.length;
      const cs = k ? ['#2f5e46', '#3a6d4a', '#29543f'] : ['#c5562c', '#dd8a33', '#7f9a3a', '#b8402c'];
      list.forEach((t, i) => { t.m = m; t.i = i; t.c = C(cs[R() * cs.length | 0]); if (t.z < -60) t.c.lerp(C('#6b4d78'), .5); t.rot = R() * 6; m.setMatrixAt(i, M.compose(P.set(t.x, t.y - .2, t.z), Q.setFromEuler(E.set(0, t.rot, 0)), Z.setScalar(t.s))); m.setColorAt(i, t.c); }); scene.add(m); return m; });
    // byggnader
    const bg = { house: [houseGeo(0), houseGeo(1)], tower: [towerGeo(0), towerGeo(1)], castle: [castleGeo(0), castleGeo(1)] }, bm = vc(), ruin = vc({ color: '#4a4240' });
    bs = S.buildings.map(b => { const m = new THREE.Mesh(bg[b.kind][b.side], bm); m.position.set(b.x, b.y - .1, b.z); m.rotation.y = b.kind === 'house' ? b.rot : 0; m.castShadow = true; scene.add(m); return { b, m, bm, ruin, alive: true }; });
    shield = new THREE.Mesh(ball(20, 2), new THREE.MeshBasicMaterial({ color: '#a45cff', transparent: true, opacity: .2, wireframe: false, side: THREE.DoubleSide, depthWrite: false })); shield.position.set(0, 3, -CASTLE_Z); scene.add(shield);
    const wire = new THREE.Mesh(ball(20.1, 2), new THREE.MeshBasicMaterial({ color: '#dca8ff', transparent: true, opacity: .3, wireframe: true })); shield.add(wire);
    // näste
    const ny = H(NEST.x, NEST.z), sticks = []; for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283; sticks.push([cyl(.16, .24, 4.5, 5), i % 3 ? '#6e4a2c' : '#94683d', Math.cos(a) * 5.6, .4 + (i % 4) * .32, Math.sin(a) * 5.6, 1.45, -a + (R() - .5) * .8, 0]); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .4; sticks.push([cone(1.3, 4 + R() * 3, 5), '#7d736c', Math.cos(a) * 9, 1, Math.sin(a) * 9, 0, i, (R() - .5) * .4]); }
    const nest = new THREE.Mesh(merge(sticks), vc()); nest.position.set(NEST.x, ny, NEST.z); nest.castShadow = true; scene.add(nest);
    const coins = []; for (let i = 0; i < 70; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 3.4; coins.push([cyl(.38, .38, .14, 7), i % 5 ? '#ffc928' : '#fff0a0', Math.cos(a) * r, (3.4 - r) * .4 * R() + .1, Math.sin(a) * r, R(), 0, R()]); }
    hoard = new THREE.Mesh(merge(coins), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .3, roughness: .35, emissive: '#7a4a00', emissiveIntensity: .5 })); hoard.position.set(NEST.x, ny, NEST.z); scene.add(hoard);
    nestRing = new THREE.Mesh(new THREE.RingGeometry(8, 8.7, 32), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: .5, depthWrite: false })); nestRing.rotation.x = -Math.PI / 2; nestRing.position.set(NEST.x, ny + 1, NEST.z); scene.add(nestRing);
    // trupper, skott, guld, partiklar
    units = {}; for (const t of ['soldier', 'archer', 'ballista', 'mage', 'hunter']) units[t] = [0, 1].map(s => { const m = new THREE.InstancedMesh(unitGeo(t, s), vc(), 110); m.frustumCulled = false; m.count = 0; m.setColorAt(0, C('#fff')); scene.add(m); return m; });
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
    shots = { arrow: inst(box(.09, .09, 1.6), new THREE.MeshBasicMaterial({ color: '#f4ead2' }), 160), bolt: inst(merge([[box(.2, .2, 3), '#5a3820'], [cone(.32, 1, 4), '#ffdf9a', 0, 0, 1.8, 1.57]]), new THREE.MeshBasicMaterial({ vertexColors: true }), 80), orb: inst(ball(.75, 1), new THREE.MeshBasicMaterial({ color: '#e58bff' }), 60) };
    goldM = inst(merge([[cyl(.6, .6, .22, 8), '#ffc928', 0, .2, 0, .3], [cyl(.55, .55, .22, 8), '#ffe680', .3, .5, .1, 1.2, .4], [cyl(.5, .5, .22, 8), '#ffb810', -.35, .4, .2, .8, 0, .7]]), new THREE.MeshBasicMaterial({ vertexColors: true }), 120);
    pm = inst(ball(1), new THREE.MeshBasicMaterial({ color: '#fff' }), PN); pm.setColorAt(0, C('#fff'));
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64); const tex = new THREE.CanvasTexture(cv);
    glow = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.renderOrder = 3; s.visible = false; scene.add(s); return s; });
    dragon = new Dragon(scene, PLAYER); rival = new Dragon(scene, RIVAL); rival.visible = false; dragon.scale = S.dragon.scale; for (const q of part) q.life = 0;
    renderer.shadowMap.needsUpdate = true;
  }

  function breath(v, d, ramp, range, wide, gl, dt) {
    gl.visible = d.firing; if (!d.firing) return;
    const a = d.yaw + (d.aim || 0), m = v.mouth, g = Math.max(0, S.terrain.height(d.x + Math.sin(a) * range * .7, d.z + Math.cos(a) * range * .7)) + .5;
    const reach = Math.max(6, range - 4 * v.scale), life = .5, vh = reach / life * 1.15, vy = (g - m.y) / life * 1.1;
    gl.position.copy(m); gl.scale.setScalar((5 + R() * 2) * v.scale); gl.material.color.copy(ramp[2]);
    let n = dt * 210 * Math.min(1.4, .7 + v.scale * .35); n = (n | 0) + (R() < n % 1 ? 1 : 0);
    const key = Object.keys(RAMP).find(k => RAMP[k] === ramp);
    for (let i = 0; i < n; i++) { const b = a + (R() - .5) * wide * 1.7, k = .75 + R() * .4, f = R() * .04; puff(key, m.x + Math.sin(b) * vh * f, m.y + vy * f, m.z + Math.cos(b) * vh * f, Math.sin(b) * vh * k + Math.sin(d.yaw) * d.speed * .35, vy * k, Math.cos(b) * vh * k + Math.cos(d.yaw) * d.speed * .35, life * (.75 + R() * .5), (.75 + R() * .8) * (.6 + v.scale * .4), 9); }
  }

  function event(e) {
    const h = S.terrain.height;
    if (e.t === 'die') { burst('dust', e.x, e.y + .6, e.z, 5, 5, .5, .5, -8); if (e.unit === 'ballista') burst('fire', e.x, e.y + 1, e.z, 8, 7, .5, .7); }
    else if (e.t === 'bite') { burst('dust', e.x, e.y + .5, e.z, 8, 10, .5, .7, -12); shake = Math.max(shake, .35); }
    else if (e.t === 'collapse') { const n = e.kind === 'house' ? 14 : 45, r = e.kind === 'house' ? 9 : 17; burst('fire', e.x, e.y + 3, e.z, n, r, .9, 1.5); burst('stone', e.x, e.y + 4, e.z, n, r, 1.1, 1, -25); burst('smoke', e.x, e.y + 2, e.z, n / 2, r * .5, 1.8, 2.2, 3); shake = Math.max(shake, e.kind === 'house' ? .4 : 1.3); }
    else if (e.t === 'zap') burst(e.kind === 'orb' ? 'magic' : 'stone', e.x, e.y, e.z, 9, 8, .4, .5);
    else if (e.t === 'ouch') { flash = Math.max(flash, Math.min(1, e.n * .09)); if (e.n > 6) shake = Math.max(shake, .5); }
    else if (e.t === 'arc') for (let i = 0; i <= 8; i++) { const k = i / 8; puff('bolt', e.a.x + (e.b.x - e.a.x) * k + (R() - .5), e.a.y + Math.sin(k * 3.14) * 2 + (R() - .5), e.a.z + (e.b.z - e.a.z) * k + (R() - .5), 0, 0, 0, .22, .45); }
    else if (e.t === 'roar') { const d = S.dragon; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283; puff('dust', d.x, h(d.x, d.z) + 2, d.z, Math.sin(a) * 38, 1, Math.cos(a) * 38, .65, 1.1); } shake = 1; }
    else if (e.t === 'level') { const d = S.dragon; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 * 3; puff('gold', d.x + Math.sin(a) * 3, d.y - 3, d.z + Math.cos(a) * 3, Math.sin(a) * 7, 9 + i * .25, Math.cos(a) * 7, .9, .6); } }
    else if (e.t === 'hoard') burst('gold', NEST.x, h(NEST.x, NEST.z) + 1, NEST.z, 26, 13, .9, .5, -18);
    else if (e.t === 'rivalDead') { burst('shade', e.x, e.y, e.z, 90, 24, 1.3, 2); burst('smoke', e.x, e.y, e.z, 30, 12, 2, 2.4); shake = 2; }
    else if (e.t === 'rebuilt') burst('dust', e.x, e.y + 1, e.z, 8, 5, .7, 1);
  }

  let slowT = 0, avg = 16;
  function frame(dt, sim, title) {
    tm += dt; water.userData.t.value = tm; const D = S.dragon, H = S.terrain.height;
    // sänk upplösningen om enheten inte hinner med
    avg += (Math.min(100, dt * 1000) - avg) * .03; slowT += dt; if (slowT > 2.5 && avg > 24 && pr > 1) { pr = Math.max(1, pr * .82); slowT = 0; resize(); }
    let dirty = false;
    for (const o of bs) { const live = o.b.hp > 0; if (live !== o.alive) { o.alive = live; o.m.material = live ? o.bm : o.ruin; o.m.scale.y = live ? 1 : .22; dirty = true; } const f = o.b.hp / o.b.maxHp, big = o.b.kind !== 'house'; if ((live ? f < .6 : o.b.dead < 14) && R() < dt * (big ? 9 : 4)) { const r = o.b.r * .6; puff(R() < .5 ? 'fire' : 'smoke', o.b.x + (R() - .5) * r * 2, o.b.y + (live ? (big ? 9 : 3.4) : 1), o.b.z + (R() - .5) * r * 2, 1.5, 4 + R() * 3, 0, 1.3, big ? 1.4 : .8); } }
    for (const t of S.trees) if (t.burn && !t.done) { if (R() < dt * 7) puff('fire', t.x, t.y + 1 + R() * 3 * t.s, t.z, .5, 4, 0, .6, .8 * t.s); const k = clamp(t.burn / 5, 0, 1); t.m.setColorAt(t.i, t.c.clone().lerp(C('#1d1614'), k)); t.m.instanceColor.needsUpdate = true; if (t.burn > 6.9) { t.done = true; t.m.setMatrixAt(t.i, M.compose(P.set(t.x, t.y - .2, t.z), Q.setFromEuler(E.set(0, t.rot, 0)), Z.set(t.s * .4, t.s * .8, t.s * .4))); t.m.instanceMatrix.needsUpdate = true; } }
    if (dirty) renderer.shadowMap.needsUpdate = true;
    shield.visible = !S.rivalDead; shield.rotation.y = tm * .15; shield.material.opacity = .13 + Math.sin(tm * 2) * .04;
    hoard.scale.setScalar(.35 + Math.min(1, D.hoard / 900) * .95); nestRing.material.opacity = D.gold > 0 || D.hp < D.maxHp * .5 ? .5 + Math.sin(tm * 5) * .3 : .18;
    // trupper
    for (const k in units) units[k][0].count = units[k][1].count = 0;
    const white = C('#fff'), tint = C('#fff');
    for (const u of S.units) {
      const m = units[u.type][u.side]; if (m.count >= 110) continue; const w = u.type === 'ballista' ? .02 : .13, hop = u.move ? Math.abs(Math.sin(tm * u.move * 2.2 + u.ph)) * (w * 2) : 0;
      m.setMatrixAt(m.count, M.compose(P.set(u.x, u.y + hop, u.z), Q.setFromEuler(E.set(u.swing > 0 ? .45 : u.move ? .1 : 0, u.yaw, u.move ? Math.sin(tm * u.move * 2.2 + u.ph) * w : 0, 'YXZ')), Z.setScalar(1.35)));
      m.setColorAt(m.count++, u.slow > 0 ? tint.set('#7fd6ff') : u.burn > 0 ? tint.set('#ff9a50') : white);
      if (u.burn > 0 && R() < dt * 5) puff('fire', u.x, u.y + 1.6, u.z, 0, 4, 0, .4, .5);
    }
    for (const k in units) for (const m of units[k]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    for (const k in shots) shots[k].count = 0;
    for (const s of S.shots) { const m = shots[s.kind]; if (m.count >= m.instanceMatrix.count) continue; m.setMatrixAt(m.count++, M.compose(P.set(s.x, s.y, s.z), Q.setFromUnitVectors(V(0, 0, 1), V(s.vx, s.vy, s.vz).normalize()), Z.setScalar(1))); if (s.kind === 'orb' && R() < dt * 30) puff('magic', s.x, s.y, s.z, 0, 0, 0, .5, .5); }
    for (const k in shots) shots[k].instanceMatrix.needsUpdate = true;
    goldM.count = 0; for (const g of S.gold) if (goldM.count < 120) goldM.setMatrixAt(goldM.count++, M.compose(P.set(g.x, H(g.x, g.z) + .5 + Math.sin(tm * 4 + g.x) * .25, g.z), Q.setFromEuler(E.set(0, tm * 2, 0)), Z.setScalar(1.15))); goldM.instanceMatrix.needsUpdate = true;
    // drakar
    dragon.update(D, dt, H, tm); flash = Math.max(0, flash - dt * 3); dragon.flash(flash);
    breath(dragon, D, RAMP[D.element], D.range, D.cone, glow[0], dt);
    if (D.dive > 0 && D.y - H(D.x, D.z) < 5) puff('dust', D.x + (R() - .5) * 4, H(D.x, D.z) + .4, D.z + (R() - .5) * 4, 0, 3, 0, .6, 1);
    if (S.rival) { rival.visible = true; rival.update(S.rival, dt, H, tm); breath(rival, S.rival, RAMP.shade, 18, .38, glow[1], dt); if (S.rival.mode === 'warn') { glow[1].visible = true; glow[1].material.color.set('#9dffc0'); glow[1].position.copy(rival.mouth); glow[1].scale.setScalar(4 + S.rival.t * 9); } } else { rival.visible = false; glow[1].visible = false; }
    // partiklar
    let n = 0; const cc = C('#000');
    for (const p of part) if (p.life > 0) { p.life -= dt; const k = 1 - p.life / p.max; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.life <= 0) continue; const s = p.size * (k < .3 ? .35 + k * 2.2 : 1 - (k - .3) * 1.25), f = k * 3.99, i = f | 0; pm.setMatrixAt(n, M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.r + k * 3, p.r, 0)), Z.setScalar(Math.max(.02, s)))); pm.setColorAt(n++, cc.copy(p.ramp[i]).lerp(p.ramp[i + 1], f - i)); }
    pm.count = n; pm.instanceMatrix.needsUpdate = true; pm.instanceColor.needsUpdate = true;
    // kamera
    if (title) { const a = 1.72 + Math.sin(tm * .13) * .2, wide = W > HH, r = wide ? 17 : 23; camera.position.set(D.x + Math.sin(a) * r, D.y + 3.6, D.z + Math.cos(a) * r); camera.lookAt(D.x, D.y + (wide ? .6 : 2.2), D.z); if (wide) camera.setViewOffset(W, HH, -W * .17, 0, W, HH); else camera.clearViewOffset(); first = true; }
    else {
      camera.clearViewOffset(); const tall = clamp(HH / W, .5, 2), dist = (30 + D.scale * 17) * (.86 + tall * .28) - (D.dive > 0 ? 3 : 0), f = Math.sin(D.yaw) * D.speed * .3, fz = Math.cos(D.yaw) * D.speed * .3, gy = Math.max(0, H(D.x, D.z));
      const k = first ? 1 : Math.min(1, dt * 3.2); first = false; look.x += (D.x + f - look.x) * k; look.z += (D.z + fz - look.z) * k; look.y += (gy + 4 - look.y) * k;
      shake = Math.max(0, shake - dt * 2.4); const q = shake * shake * .6;
      camera.position.set(look.x + Math.sin(tm * 47) * q, look.y + dist * .84 + Math.sin(tm * 53) * q, look.z + dist * .58); camera.lookAt(look.x, look.y, look.z - 1);
    }
    renderer.render(scene, camera);
    return dragon.flapped;
  }
  const project = (x, y, z) => { const v = V(x, y, z).project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * HH, back: v.z > 1 }; };
  return { build, frame, event, resize, project, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, pr, avg }) };
}
