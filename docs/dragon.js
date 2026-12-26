// Draken: mjuk kropp med fjäll, ådrade vingar och ett skulpterat huvud. Kropp och vingar formas om varje bildruta.
import * as THREE from 'three';
import { clamp, smooth } from './sim.js';
import { V, C, merge, loft, horn, ball, cone, cyl } from './models.js';
const UP = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(0, 0, 0), Z = V(1, 1, 1), E = new THREE.Euler();

let tex; function textures() {
  if (tex) return tex; const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const normal = (c, k) => { const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, o = cv(w, h, () => { }), x = o.getContext('2d'), I = x.createImageData(w, h), g = (i, j) => s[((j + h) % h * w + (i + w) % w) * 4] / 255; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (g(i - 1, j) - g(i + 1, j)) * k, b = (g(i, j - 1) - g(i, j + 1)) * k, l = Math.hypot(a, b, 1), q = (j * w + i) * 4; I.data[q] = (a / l * .5 + .5) * 255; I.data[q + 1] = (-b / l * .5 + .5) * 255; I.data[q + 2] = (1 / l * .5 + .5) * 255; I.data[q + 3] = 255; } x.putImageData(I, 0, 0); return o; };
  const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  // fjäll runt om, breda bukplåtar i mitten
  const sc = cv(512, 128, (x, w, h) => { x.fillStyle = '#777'; x.fillRect(0, 0, w, h); const s = 32; for (let r = -1; r <= h / 16 + 1; r++) for (let c = -1; c <= w / s; c++) { const X = c * s + (r & 1 ? s / 2 : 0) + s / 2, Y = r * 16, g = x.createRadialGradient(X, Y - 3, 1, X, Y, 19); g.addColorStop(0, '#fff'); g.addColorStop(.62, '#d8d8d8'); g.addColorStop(.9, '#8a8a8a'); g.addColorStop(1, '#4a4a4a'); x.fillStyle = g; x.beginPath(); x.moveTo(X - 16, Y - 10); x.quadraticCurveTo(X - 16, Y + 8, X, Y + 17); x.quadraticCurveTo(X + 16, Y + 8, X + 16, Y - 10); x.closePath(); x.fill(); }
    for (let r = 0; r < 4; r++) { const g = x.createLinearGradient(0, r * 32, 0, r * 32 + 32); g.addColorStop(0, '#6a6a6a'); g.addColorStop(.18, '#ffffff'); g.addColorStop(.8, '#dadada'); g.addColorStop(1, '#6a6a6a'); x.fillStyle = g; x.fillRect(w * .37, r * 32, w * .26, 32); } });
  // vingar: fyra egna fält bredvid varandra. Ådrorna löper från handleden ut mot kanten och grenar sig från fingrarna, tunnare och blekare utåt
  const vn = cv(1024, 512, (x, w, h) => {
    x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, w, h); const F = w / 4; let sd = 7; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 150; i++) { const X = rn() * w, Y = rn() * h, r = 20 + rn() * 50, g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(${i % 2 ? '255,255,255' : '170,170,170'},.13)`); g.addColorStop(1, 'rgba(200,200,200,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); }
    for (let q = 0; q < 4; q++) {
      x.save(); x.beginPath(); x.rect(q * F, 0, F, h); x.clip(); x.translate(q * F, 0); x.lineCap = 'round';
      // mörkare hud närmast fingrarna, ljusare mitt där ljuset lyser igenom
      const g = x.createLinearGradient(0, 0, F, 0); g.addColorStop(0, 'rgba(120,120,120,.5)'); g.addColorStop(.16, 'rgba(160,160,160,.12)'); g.addColorStop(.5, 'rgba(255,255,255,.32)'); g.addColorStop(.84, 'rgba(160,160,160,.12)'); g.addColorStop(1, 'rgba(120,120,120,.5)'); x.fillStyle = g; x.fillRect(0, 0, F, h);
      // fina veck längs med kanten
      for (let i = 0; i < 9; i++) { const Y = h * (.42 + i * .065), b = 10 + i * 5; x.strokeStyle = `rgba(110,110,110,${.05 + i * .012})`; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, Y + b); x.quadraticCurveTo(F / 2, Y - b, F, Y + b); x.stroke(); }
      const vein = (X, Y, a, len, t, d) => { // en ådra ritas som korta, avsmalnande bitar med mjuk skugga
        const n = Math.max(5, len / 9 | 0); let px = X, py = Y; const kids = [], bend = (Math.PI / 2 - a) * .55;
        for (let i = 1; i <= n; i++) { const k = i / n; a += bend / n + Math.sin(i * 1.3 + X) * .025; const nx = px + Math.cos(a) * len / n, ny = py + Math.sin(a) * len / n, W = t * (1 - k * .8), al = (.95 - d * .17) * (1 - k * .55) * Math.min(1, ny / h * 5 + .15); for (const [m, o] of [[2.8, .16], [1, 1]]) { x.strokeStyle = `rgba(74,74,74,${al * o})`; x.lineWidth = W * m; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); } px = nx; py = ny; if (d < 3 && i % (d ? 4 : 3) === 2 && k < .9) kids.push([px, py, a, t * (1 - k * .8) * .62, len * (d ? .42 : .4) * (1 - k * .45)]); }
        kids.forEach(([X, Y, a, t, l], i) => vein(X, Y, a + (i % 2 ? 1 : -1) * (.5 + rn() * .16), l, t, d + 1)); };
      vein(F * (.5 + (rn() - .5) * .1), h * .03, Math.PI / 2 + (rn() - .5) * .1, h * .95, 6, 0);
      for (let i = 0; i < 6; i++) { const Y = h * (.2 + i * .125); vein(2, Y, .95 + rn() * .15, h * .31, 3, 1); vein(F - 2, Y + h * .06, Math.PI - .95 - rn() * .15, h * .31, 3, 1); }
      // tunn, mörk söm mot vingkanten
      const e = x.createLinearGradient(0, h * .9, 0, h); e.addColorStop(0, 'rgba(90,90,90,0)'); e.addColorStop(1, 'rgba(90,90,90,.55)'); x.fillStyle = e; x.fillRect(0, h * .9, F, h * .1); x.restore();
    }
  });
  return tex = { scale: T(sc, true), scaleN: T(normal(sc, 2.4)), vein: T(vn, true), veinN: T(normal(vn, 1.5)) };
}

const prof = [[4.9, .3], [4.2, .33], [3.4, .37], [2.4, .52], [1.3, .93], [.4, 1.08], [-.6, .98], [-1.5, .8], [-2.6, .55], [-4.2, .36], [-6.2, .2], [-8.7, .05]];
const radius = z => { for (let i = 1; i < prof.length; i++) if (z >= prof[i][0]) { const [a, ra] = prof[i - 1], [b, rb] = prof[i]; return rb + (ra - rb) * smooth(0, 1, (z - b) / (a - b)); } return .05; };

export class Dragon {
  constructor(scene, pal, lod = 0) {
    this.pal = pal; this.scene = scene; const X = this.X = { horn: 1, spike: 1, wing: 1, ...pal.x }, T = textures();
    this.N = lod ? 22 : 42; this.R = lod ? 8 : 16; const N = this.N, R = this.R;
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.root.rotation.order = this.body.rotation.order = 'YXZ'; scene.add(this.root);
    const rim = m => { m.customProgramCacheKey = () => 'rim'; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rm=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);outgoingLight+=diffuseColor.rgb*rm*.75+vec3(1.,.8,.55)*rm*.1;\n#include <opaque_fragment>'); }; return m; };
    const mat = this.mat = rim(new THREE.MeshStandardMaterial({ vertexColors: true, map: T.scale, normalMap: T.scaleN, normalScale: new THREE.Vector2(.8, .8), roughness: .46, metalness: .08 }));
    const plain = this.plain = rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }));
    const wingMat = this.wingMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: T.vein, normalMap: T.veinN, side: THREE.DoubleSide, roughness: .62, emissive: pal.wing, emissiveMap: T.vein, emissiveIntensity: .2 });
    const put = (geo, m, p = this.body) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.castShadow = true; p.add(o); return o; };
    const back = C(pal.back), main = C(pal.main), belly = C(pal.belly), c = C('#fff'), shade = up => { c.copy(main); if (up > .25) c.lerp(back, smooth(.25, .95, up)); if (up < -.45) c.lerp(belly, smooth(-.45, -.72, up)); return c; };
    // kropp
    const g = this.skin = new THREE.BufferGeometry(), n = N * (R + 1), col = [], uv = [], idx = [];
    for (let i = 0; i < N; i++) for (let j = 0; j <= R; j++) { shade(Math.cos(j / R * 6.28318)); const k = .92 + .16 * Math.sin(i * 1.9) * Math.sin(j * 2.3); col.push(c.r * k, c.g * k, c.b * k); uv.push(j / R, i / N * 13); }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); put(g, mat); this.spine = Array.from({ length: N }, () => V(0, 0, 0));
    // huvud: skalle, nos, bryn, ögon, käke, tänder, horn
    const H = this.head = new THREE.Group(); this.body.add(H); const rg = lod ? 10 : 18;
    put(loft([[-.75, .02, .02, .02], [-.7, .02, .3, .32], [-.4, .1, .46, .44], [0, .14, .54, .47, .85], [.35, .12, .5, .41, .8], [.65, .05, .37, .31, .8], [1, .02, .31, .25, .8], [1.3, .02, .32, .24, .8], [1.52, 0, .25, .18, .85], [1.6, -.01, .02, .02]], rg, u => { shade(Math.max(u, -.4)); return c; }, [1, 2]), mat, H);
    const parts = [], bc = '#' + C(pal.main).lerp(C(pal.horn), .22).getHexString(), hr = pal.horn;
    for (const s of [1, -1]) {
      parts.push([loft([[-.35, 0, .01, .01], [-.1, .05, .13, .12], [.3, .03, .15, .13], [.62, -.04, .02, .02]], 8, () => back), bc, s * .37, .5, .1, .1, s * -.16, 0], [ball(.09, 1), bc, s * .15, .2, 1.36], [ball(.045, 1), '#120c0c', s * .19, .23, 1.42]);
      for (let i = 0; i < 6; i++) parts.push([cone(.045 + (i === 4 ? .025 : 0), .2 + (i === 4 ? .14 : 0), 5), '#fff6dd', s * (.4 - i * .035), -.17, .45 + i * .2, 3.14]);
      for (let i = 0; i < 3; i++) parts.push([horn([[s * .42, -.02 - i * .12, -.2 - i * .06], [s * .72, .02 - i * .16, -.55], [s * .86, .1 - i * .14, -.95 + i * .12]], .1 - i * .018, hr, '#ffffff', 6, 6), hr]);
    }
    put(merge(parts), plain, H);
    const eyeM = this.eyeM = new THREE.MeshBasicMaterial({ color: pal.eye }), pup = new THREE.MeshBasicMaterial({ color: '#140a08' }); for (const s of [1, -1]) { const e = new THREE.Mesh(ball(.13, 2), eyeM), u = new THREE.Mesh(ball(.06, 1), pup); e.position.set(s * .43, .3, .36); u.position.set(s * .075, .02, .05); u.scale.set(.55, 1.6, .55); e.add(u); H.add(e); }
    this.jaw = new THREE.Group(); this.jaw.position.set(0, -.14, .05); H.add(this.jaw);
    put(loft([[-.2, 0, .3, .1], [.2, -.05, .4, .15, .85], [.7, -.05, .28, .12, .85], [1.2, -.03, .24, .1, .85], [1.42, 0, .02, .02]], rg, u => u > .2 ? c.set('#7a2030') : c.copy(belly), [1, 1]), plain, this.jaw);
    put(merge([[loft([[.1, .1, .1, .04], [.7, .12, .13, .04], [1.15, .14, .02, .02]], 8, () => C('#d84a5a')), '#d84a5a'], ...[1, -1].flatMap(s => [0, 1, 2, 3, 4].map(i => [cone(.04, .18, 5), '#fff6dd', s * (.33 - i * .03), .12, .4 + i * .2])), [horn([[0, -.1, 1], [0, -.45, .9], [0, -.7, .55]], .1, hr, '#fff', 6, 6), hr]]), plain, this.jaw);
    const hs = [], K = pal.kind; for (const s of [1, -1]) {
      hs.push([horn([[s * .3, .4, -.35], [s * .52, .85, -.95], [s * .62, .95, -1.7], [s * .5, 1.35, -2.25]], .2, hr, K === 'ember' ? '#ff9a2e' : '#ffffff', lod ? 6 : 10, lod ? 8 : 18), hr], [horn([[s * .45, .3, -.45], [s * .85, .4, -.95], [s * 1, .7, -1.4]], .13, hr, '#ffffff', 7, 9), hr]);
      if (K === 'ember') hs.push([horn([[s * .2, .55, .05], [s * .32, 1.05, -.15], [s * .25, 1.45, -.6]], .13, '#ffb03a', '#fff0b0', 7, 9), '#ffd070|#ff8a1f']);
      if (K === 'frost') hs.push(...[0, 1, 2].map(i => [new THREE.OctahedronGeometry(.2, 0).scale(.6, 3 - i * .5, .6), '#e8fbff|#7fd0ee', s * (.25 + i * .22), .75 - i * .1, -.6 - i * .15, -.9, 0, s * -.35 * i]));
    }
    if (K === 'storm') for (let i = -2; i <= 2; i++) hs.push([horn([[i * .1, .5, -.3], [i * .22, 1.05, -.75], [i * .34, 1.2 - Math.abs(i) * .12, -1.6 + Math.abs(i) * .25]], .1, '#ffe45c', '#fffbe0', 6, 7), '#fff3a0|#ffc928']);
    this.horns = put(merge(hs), plain, H);
    this.tip = put(merge([[new THREE.OctahedronGeometry(1, 0).scale(.75, .16, 1.2), hr, 0, 0, -.7], [horn([[.1, 0, -.1], [.75, .05, -.3], [1, .1, -1]], .13, hr, '#fff', 6, 6), hr], [horn([[-.1, 0, -.1], [-.75, .05, -.3], [-1, .1, -1]], .13, hr, '#fff', 6, 6), hr]]), plain);
    // vingar: fyra fält med spänd hud mellan fingrarna
    const U = this.U = lod ? 3 : 6, W = this.W = lod ? 3 : 5, a = C(pal.wing), b = C(pal.wingEdge);
    this.wings = [1, -1].map(s => {
      const w = new THREE.BufferGeometry(), k = 4 * (U + 1) * (W + 1), cl = [], tx = [], id = []; for (let q = 0; q < 4; q++) for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) { const u = i / U, v = j / W; c.lerpColors(a, b, smooth(.35, 1.05, u) * .8 + (1 - Math.sin(v * 3.14)) * .16); cl.push(c.r, c.g, c.b); tx.push((q + .02 + v * .96) / 4, 1 - u); if (i < U && j < W) { const o = q * (U + 1) * (W + 1) + i * (W + 1) + j; id.push(o, o + W + 1, o + 1, o + 1, o + W + 1, o + W + 2); } }
      w.setAttribute('position', new THREE.BufferAttribute(new Float32Array(k * 3), 3)); w.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); w.setAttribute('uv', new THREE.Float32BufferAttribute(tx, 2)); w.setIndex(id); w.computeVertexNormals(); put(w, wingMat);
      return { s, geo: w, p: Array.from({ length: 8 }, () => V(0, 0, 0)) };
    });
    const im = (geo, n, color, map) => { const o = new THREE.InstancedMesh(geo, rim(new THREE.MeshStandardMaterial({ color, roughness: .5, ...(map ? { map: T.scale, normalMap: T.scaleN } : {}) })), n); o.frustumCulled = false; o.castShadow = true; this.body.add(o); return o; };
    this.sticks = im(cyl(.6, 1, 1, lod ? 6 : 10), 24, pal.main, 1); this.joints = im(ball(1, lod ? 1 : 2), 24, pal.main, 1); this.claws = im(cone(1, 1, 7), 22, pal.horn); this.spikes = im(new THREE.OctahedronGeometry(1, 0), 26, pal.horn);
    // enkel skugga för låg grafik
    this.shadow = new THREE.Group(); this.shadow.rotation.order = 'YXZ'; const sm = new THREE.MeshBasicMaterial({ color: '#0d1a22', transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -60 });
    for (const q of [g, this.wings[0].geo, this.wings[1].geo]) { const o = new THREE.Mesh(q, sm); o.frustumCulled = false; this.shadow.add(o); } scene.add(this.shadow);
    this.ph = 0; this.lag = 0; this.lag2 = 0; this.jawA = 0; this.fold = 0; this.bank = 0; this.scale = 1; this.pitch = 0; this.mouth = V(0, 0, 0); this.flapped = false; this.wk = 0;
  }
  bone(i, a, b, r) { this.sticks.setMatrixAt(i, M.compose(P.addVectors(a, b).multiplyScalar(.5), Q.setFromUnitVectors(UP, Z.subVectors(b, a).normalize()), Z.set(r, a.distanceTo(b), r))); }
  joint(i, a, x, y, z) { this.joints.setMatrixAt(i, M.compose(a, Q.identity(), Z.set(x, y, z))); }
  update(d, dt, ground, t, blob) {
    const k = Math.min(1, dt * 6), dead = d.dead > 0, dive = d.dive > 0 ? 1 : 0, land = d.landed || d.ground ? 1 : 0, walk = d.ground && !d.landed ? Math.min(1, d.speed / 3) : 0; this.wk += dt * d.speed * 1.1 / this.scale;
    this.scale += (d.scale - this.scale) * Math.min(1, dt * 2.5); const sp = clamp(d.speed / 20, 0, 1.6);
    this.fold += ((dive ? .75 : land ? .62 : dead ? .5 : 0) - this.fold) * k;
    const old = this.ph; this.ph += dt * (land ? 1.2 : dive ? 0 : 5.2 - sp * 1.6); this.flapped = Math.floor(old / 6.283) !== Math.floor(this.ph / 6.283) && !land;
    this.lag += (d.turn - this.lag) * Math.min(1, dt * 5); this.lag2 += (this.lag - this.lag2) * Math.min(1, dt * 3.5);
    this.bank += (-d.turn * .32 * Math.min(1, .3 + sp) - this.bank) * k; this.pitch += ((dive ? (d.dive > .55 ? .55 : -.25) : dead ? .7 : .05 + (land ? 0 : (1 - Math.min(1, sp)) * -.3)) - this.pitch) * k;
    const s = this.scale, bob = Math.sin(this.ph + 2.2) * .28 * (1 - this.fold);
    this.root.position.set(d.x, d.y + bob * s, d.z); this.root.rotation.y = d.yaw; this.body.scale.setScalar(s); this.body.rotation.set(this.pitch, d.sweep > 0 ? (1 - d.sweep / .45) * 6.283 : 0, this.bank + (dead ? t * 3 : 0));
    // kropp
    const pos = this.skin.attributes.position.array, nor = this.skin.attributes.normal.array, sp3 = this.spine, N = this.N, R = this.R, br = 1 + Math.sin(t * 1.7) * .018;
    for (let i = 0; i < N; i++) {
      const z = 4.9 - i * (13.6 / (N - 1)), f = Math.max(0, z - .8), b = Math.max(0, -z - .8), p = sp3[i];
      p.x = f * f * (d.aim || 0) * .16 + f * f * this.lag * .03 + b * b * this.lag2 * .045 + Math.sin(t * 1.9 - b * .55) * b * .09; p.y = f * .42 - f * f * .035 + Math.sin(this.ph - b * .5 - .6) * b * .07 - b * .05 - land * b * .08 + land * f * .25; p.z = z - f * f * Math.abs(d.aim || 0) * .05;
    }
    for (let i = 0; i < N; i++) {
      const z = 4.9 - i * (13.6 / (N - 1)), p = sp3[i], r = radius(z) * (z > -2 && z < 2 ? br : 1), dr = (radius(z + .15) - radius(z - .15)) / .3, q = sp3[Math.max(0, i - 1)], w = sp3[Math.min(N - 1, i + 1)], sl = (q.y - w.y) / (q.z - w.z || 1), sx = (q.x - w.x) / (q.z - w.z || 1);
      for (let j = 0; j <= R; j++) { const a = j / R * 6.28318, sa = Math.sin(a), ca = Math.cos(a), o = (i * (R + 1) + j) * 3, oy = ca * r * (ca > 0 ? 1.16 : 1.05), ox = sa * r; pos[o] = p.x + ox; pos[o + 1] = p.y + oy; pos[o + 2] = p.z - oy * sl * .8 - ox * sx * .8; const nz = -dr - ca * sl - sa * sx, l = Math.hypot(sa, ca, nz); nor[o] = sa / l; nor[o + 1] = ca / l; nor[o + 2] = nz / l; }
    }
    this.skin.attributes.position.needsUpdate = this.skin.attributes.normal.needsUpdate = true;
    this.jawA += ((d.firing ? .62 : .05 + Math.max(0, Math.sin(t * .9)) * .06) - this.jawA) * Math.min(1, dt * 14); this.jaw.rotation.x = this.jawA;
    this.head.position.copy(sp3[0]); this.head.rotation.set(d.firing ? .3 : .12, (d.aim || 0) * .95 + this.lag * .15, -this.bank * .5);
    const big = clamp(((d.level || 1) - 1) / 9, 0, 1.3); this.horns.scale.setScalar((.5 + big * .5) * this.X.horn); this.tip.position.copy(sp3[N - 1]); this.tip.scale.setScalar(.45 + big * .4);
    const n = Math.round(10 + big * 11); this.spikes.count = n;
    for (let i = 0; i < n; i++) { const p = sp3[Math.min(N - 2, 2 + Math.round(i * (N - 6) / (n - 1)))], r = radius(p.z), h = (.3 + big * .5) * (.4 + r * .75) * this.X.spike; this.spikes.setMatrixAt(i, M.compose(P.set(p.x, p.y + r * 1.12 + h * .25, p.z - h * .3), Q.setFromEuler(E.set(-.8, 0, 0)), Z.set(.07 + big * .03, h, .17 + big * .08 + r * .1))); } this.spikes.instanceMatrix.needsUpdate = true;
    // vingar: S axel, E armbåge, W handled, 3-6 fingertoppar, 7 fästet vid kroppen
    const amp = (land ? .06 : .72 - sp * .16) * (1 - this.fold), a1 = Math.sin(this.ph) * amp + .2 + this.fold * .5, a2 = Math.sin(this.ph - .55) * amp * 1.15 - .02 + this.fold * .1, a3 = Math.sin(this.ph - 1.15) * amp * 1.35 - .08 - this.fold * .25, fo = 1 - this.fold * .62, U = this.U, W = this.W; let si = 0, ci = 0, ji = 0;
    for (const w of this.wings) {
      const S = w.s, p = w.p, grow = (1 + big * .18) * this.X.wing;
      p[0].set(S * .68, .55, 1.15); p[1].set(p[0].x + S * Math.cos(a1) * 2.3 * fo * grow, p[0].y + Math.sin(a1) * 2.3 * grow, .75 - this.fold * .8); p[2].set(p[1].x + S * Math.cos(a2) * 2.3 * fo * grow, p[1].y + Math.sin(a2) * 2.3 * grow, 1.75 - this.fold * 1.2);
      const tip = (i, out, back) => { out *= fo * grow; back = (back + this.fold * out * .9) * grow; p[i].set(p[2].x + S * out * Math.cos(a3), p[2].y + out * Math.sin(a3) - Math.cos(this.ph - .9) * back * .13 * (1 - this.fold), p[2].z - back); }; tip(3, 3.6, 1.1); tip(4, 2.7, 3.2); tip(5, 1.2, 4.3); tip(6, -.35, 4.4); p[7].set(S * .45, .35, -2.1);
      const arr = w.geo.attributes.position.array, puff = .3 + Math.cos(this.ph - .4) * .16 * (1 - this.fold); let o = 0;
      for (let q = 0; q < 4; q++) for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) {
        const u = i / U, v = j / W, sv = Math.sin(v * 3.14159); let x, y, z;
        if (q < 3) { const A = p[3 + q], B = p[4 + q], O = p[2], l = u * (1 - .2 * sv * u); x = O.x + (A.x + (B.x - A.x) * v - O.x) * l; y = O.y + (A.y + (B.y - A.y) * v - O.y) * l + sv * u * puff; z = O.z + (A.z + (B.z - A.z) * v - O.z) * l; }
        else { const e = v < .5 ? [p[2], p[1], v * 2] : [p[1], p[0], v * 2 - 1], tx = e[0].x + (e[1].x - e[0].x) * e[2], ty = e[0].y + (e[1].y - e[0].y) * e[2], tz = e[0].z + (e[1].z - e[0].z) * e[2], l = u * (1 - .17 * sv * u); x = tx + (p[6].x + (p[7].x - p[6].x) * v - tx) * l; y = ty + (p[6].y + (p[7].y - p[6].y) * v - ty) * l + sv * Math.sin(u * 2.2) * puff; z = tz + (p[6].z + (p[7].z - p[6].z) * v - tz) * l; }
        arr[o++] = x; arr[o++] = y; arr[o++] = z;
      }
      w.geo.attributes.position.needsUpdate = true; w.geo.computeVertexNormals();
      this.bone(si++, p[1], p[0], .25); this.bone(si++, p[2], p[1], .18); for (const i of [3, 4, 5, 6]) this.bone(si++, p[2], p[i], .085); for (let q = si - 4; q < si; q++) { } this.joint(ji++, p[0], .42, .36, .5); this.joint(ji++, p[1], .2, .2, .2); this.joint(ji++, p[2], .17, .17, .17);
      this.claws.setMatrixAt(ci++, M.compose(P.copy(p[2]).add(Z.set(0, .18, .3)), Q.setFromEuler(E.set(1.1, 0, 0)), Z.set(.1, .75, .1)));
      for (const [z, len] of [[.95, .9], [-1.2, 1.2]]) {
        const tuck = land ? 0 : dive || d.held ? -.5 : .8, w1 = this.wk + (S > 0 ? 0 : 3.14) + (z > 0 ? 0 : 3.14), hip = V(S * .62, -.25, z), knee = V(S * 1.05, -.78 - (1 - Math.abs(tuck)) * .15, z - .35 - tuck * .3), foot = V(S * .98, -1.45 - (1 - tuck) * .1 + Math.max(0, Math.sin(w1)) * walk * .5, z + .1 - tuck * len + Math.cos(w1) * walk * .7);
        this.bone(si++, knee, hip, .32); this.bone(si++, foot, knee, .19); this.joint(ji++, hip, .42, .55, .52); this.joint(ji++, knee, .22, .22, .22); this.joint(ji++, foot, .2, .14, .28);
        for (const o of [-.17, 0, .17]) this.claws.setMatrixAt(ci++, M.compose(P.set(foot.x + o, foot.y - .06, foot.z + .3), Q.setFromEuler(E.set(1.9, o * 1.5, 0)), Z.set(.075, .42, .075)));
      }
    }
    this.sticks.count = si; this.claws.count = Math.min(22, ci); this.joints.count = ji; this.sticks.instanceMatrix.needsUpdate = this.claws.instanceMatrix.needsUpdate = this.joints.instanceMatrix.needsUpdate = true;
    this.root.updateMatrixWorld(true); this.mouth.set(0, -.05, 1.5).applyMatrix4(this.head.matrixWorld);
    this.shadow.visible = blob && this.root.visible; if (blob) { const g = Math.max(.1, ground(d.x, d.z)), h = d.y - g; this.shadow.position.set(d.x + h * .35, g + .4, d.z + h * .2); this.shadow.rotation.y = d.yaw; this.shadow.scale.set(s, .001, s); }
  }
  remove() { this.scene.remove(this.root, this.shadow); for (const g of [this.root, this.shadow]) g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
  flash(v) { this.mat.emissive.setRGB(v * .4, v * .05, v * .03); }
  set visible(v) { this.root.visible = v; if (!v) this.shadow.visible = false; }
}
