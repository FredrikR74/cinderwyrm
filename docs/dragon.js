// Draken: mjuk kropp med fjäll, ådrade vingar och ett skulpterat huvud. Kropp och vingar formas om varje bildruta.
import * as THREE from 'three';
import { clamp, smooth } from './sim.js';
import { V, C, merge, loft, horn, ball, cone } from './models.js';
const UP = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(0, 0, 0), Z = V(1, 1, 1), E = new THREE.Euler();

let tex; function textures() {
  if (tex) return tex; const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const normal = (c, k) => { const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, o = cv(w, h, () => { }), x = o.getContext('2d'), I = x.createImageData(w, h), g = (i, j) => s[((j + h) % h * w + (i + w) % w) * 4] / 255; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (g(i - 1, j) - g(i + 1, j)) * k, b = (g(i, j - 1) - g(i, j + 1)) * k, l = Math.hypot(a, b, 1), q = (j * w + i) * 4; I.data[q] = (a / l * .5 + .5) * 255; I.data[q + 1] = (-b / l * .5 + .5) * 255; I.data[q + 2] = (1 / l * .5 + .5) * 255; I.data[q + 3] = 255; } x.putImageData(I, 0, 0); return o; };
  const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  // fjäll runt om, breda bukplåtar i mitten
  const sc = cv(512, 128, (x, w, h) => { x.fillStyle = '#777'; x.fillRect(0, 0, w, h); const s = 32; for (let r = -1; r <= h / 16 + 1; r++) for (let c = -1; c <= w / s; c++) { const X = c * s + (r & 1 ? s / 2 : 0) + s / 2, Y = r * 16, g = x.createRadialGradient(X, Y - 3, 1, X, Y, 19); g.addColorStop(0, '#fff'); g.addColorStop(.62, '#d8d8d8'); g.addColorStop(.9, '#8a8a8a'); g.addColorStop(1, '#4a4a4a'); x.fillStyle = g; x.beginPath(); x.moveTo(X - 16, Y - 10); x.quadraticCurveTo(X - 16, Y + 8, X, Y + 17); x.quadraticCurveTo(X + 16, Y + 8, X + 16, Y - 10); x.closePath(); x.fill(); }
    // buken: välvda plåtar som ligger omlott, med en rad smala sidofjäll på var sida
    const A = w * .375, B = w * .625, M = w / 2; x.fillStyle = '#8c8c8c'; x.fillRect(A, 0, B - A, h);
    for (let r = -1; r < 3; r++) { const y = r * 64; for (const [a, b, dy] of [[A, A + 22, 20], [B - 22, B, 20], [A + 19, B - 19, 0]]) { const m = (a + b) / 2, q = dy ? 7 : 15, g = x.createLinearGradient(0, y + dy, 0, y + dy + 78); g.addColorStop(0, '#8a8a8a'); g.addColorStop(.3, '#dcdcdc'); g.addColorStop(.62, '#ffffff'); g.addColorStop(.86, '#f2f2f2'); g.addColorStop(1, '#8e8e8e'); x.beginPath(); x.moveTo(a, y + dy); x.lineTo(b, y + dy); x.lineTo(b, y + dy + 58); x.quadraticCurveTo(m, y + dy + 58 + q * 1.6, a, y + dy + 58); x.closePath(); x.shadowColor = 'rgba(0,0,0,.9)'; x.shadowBlur = 8; x.shadowOffsetY = 3; x.fillStyle = g; x.fill(); x.shadowColor = 'transparent'; } } });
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
        for (let i = 1; i <= n; i++) { const k = i / n; a += bend / n + Math.sin(i * 1.3 + X) * .025; const nx = px + Math.cos(a) * len / n, ny = py + Math.sin(a) * len / n, W = t * (1 - k * .8), al = (.95 - d * .17) * (1 - k * .55) * Math.min(1, ny / h * 5 + .15); for (const [m, o] of [[2.8, .16], [1, 1]]) { x.strokeStyle = `rgba(112,112,112,${al * o * .8})`; x.lineWidth = W * m; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); } px = nx; py = ny; if (d < 3 && i % (d ? 4 : 3) === 2 && k < .9) kids.push([px, py, a, t * (1 - k * .8) * .62, len * (d ? .42 : .4) * (1 - k * .45)]); }
        kids.forEach(([X, Y, a, t, l], i) => vein(X, Y, a + (i % 2 ? 1 : -1) * (.5 + rn() * .16), l, t, d + 1)); };
      vein(F * (.5 + (rn() - .5) * .1), h * .03, Math.PI / 2 + (rn() - .5) * .1, h * .95, 6, 0);
      for (let i = 0; i < 6; i++) { const Y = h * (.2 + i * .125); vein(2, Y, .95 + rn() * .15, h * .31, 3, 1); vein(F - 2, Y + h * .06, Math.PI - .95 - rn() * .15, h * .31, 3, 1); }
      // tunn, mörk söm mot vingkanten
      const e = x.createLinearGradient(0, h * .9, 0, h); e.addColorStop(0, 'rgba(90,90,90,0)'); e.addColorStop(1, 'rgba(90,90,90,.55)'); x.fillStyle = e; x.fillRect(0, h * .9, F, h * .1); x.restore();
    }
  });
  return tex = { scale: T(sc, true), scaleN: T(normal(sc, 2)), veinC: vn, veinN: T(normal(vn, 1.5)) };
}

// Vingens hud: grundfärg som mörknar mot kanten, drakens eget mönster och ådrorna ovanpå
function skinOf(p, lod) {
  const T = textures(), w = lod ? 512 : 1024, h = w / 2, F = w / 4, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, p.wing); g.addColorStop(.5, p.wing); g.addColorStop(1, p.wingEdge); x.fillStyle = g; x.fillRect(0, 0, w, h);
  let sd = 11; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647, m = p.mark, U = h / 512;
  for (let q = 0; q < 4; q++) { x.save(); x.beginPath(); x.rect(q * F, 0, F, h); x.clip(); x.translate(q * F, 0); x.fillStyle = x.strokeStyle = m;
    const arc = (y, t, a) => { x.globalAlpha = a; x.lineWidth = t * U; x.beginPath(); x.moveTo(-4, (y + 26) * U); x.quadraticCurveTo(F / 2, (y - 40) * U, F + 4, (y + 26) * U); x.stroke(); };
    if (p.veil === 'bands') { arc(215, 46, .8); arc(330, 30, .7); arc(420, 16, .6); }
    if (p.veil === 'rim') { const g = x.createLinearGradient(0, h * .6, 0, h); g.addColorStop(0, m + '00'); g.addColorStop(.6, m); g.addColorStop(1, m); x.fillStyle = g; x.globalAlpha = .9; x.fillRect(0, h * .6, F, h * .4); }
    if (p.veil === 'rays') for (const X of [.2, .5, .8]) { const g = x.createLinearGradient(0, h * .15, 0, h * .95); g.addColorStop(0, m + '00'); g.addColorStop(.5, m); g.addColorStop(1, m + '00'); x.fillStyle = g; x.globalAlpha = .85; x.beginPath(); x.moveTo(F * X, h * .1); x.lineTo(F * (X + .1), h * .8); x.lineTo(F * X, h * .97); x.lineTo(F * (X - .1), h * .8); x.fill(); }
    if (p.veil === 'stars') for (let i = 0; i < 46; i++) { const y = .12 + rn() * .84; x.globalAlpha = .5 + rn() * .5; x.beginPath(); x.ellipse(rn() * F, y * h, (2 + rn() * 9 * y) * U * 2, (2 + rn() * 7) * U, 0, 0, 7); x.fill(); }
    if (p.veil === 'eyes') { const X = F / 2, Y = h * .66, e = (r, f, a = 1) => { x.globalAlpha = a; x.fillStyle = f; x.beginPath(); x.ellipse(X, Y, F * r, h * r * .42, 0, 0, 7); x.fill(); }; e(.36, p.wingEdge, .8); e(.29, m); e(.18, p.back); e(.09, p.eye); }
    x.restore(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'multiply'; x.drawImage(T.veinC, 0, 0, w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const prof = [[4.9, .3], [4.2, .33], [3.4, .37], [2.4, .52], [1.3, .93], [.4, 1.08], [-.6, .98], [-1.5, .8], [-2.6, .55], [-4.2, .36], [-6.2, .2], [-8.7, .05]];
const radius = z => { for (let i = 1; i < prof.length; i++) if (z >= prof[i][0]) { const [a, ra] = prof[i - 1], [b, rb] = prof[i]; return rb + (ra - rb) * smooth(0, 1, (z - b) / (a - b)); } return .05; };
const bump = (z, c, w) => Math.exp(-(((z - c) / w) ** 2));
// Fingrarnas längd utåt och bakåt, hur djupt kanten är urringad och armens längd
const WINGS = { bat: [[3.6, 1.1], [2.7, 3.2], [1.2, 4.3], [-.35, 4.4], .2, 1], swift: [[5.3, 2], [3.5, 2.7], [1.6, 2.9], [-.2, 2.9], .16, 1.04], broad: [[3.7, .3], [3.5, 3.3], [1.8, 5.1], [-.4, 5.3], .13, 1], ragged: [[4.1, 1.2], [2.9, 3.7], [1.2, 5], [-.4, 4.7], .46, 1], round: [[3.1, -.3], [3.7, 2.3], [2.3, 4.5], [0, 5], .02, .96] };
const SNOUT = { classic: [1, 1], long: [1.42, .8], short: [.7, 1.2], beak: [1.02, .82] };
// Muskel: smal nertill, bukig upptill, avrundad i ändarna
const muscle = n => { const g = new THREE.LatheGeometry([[0, -.5], [.42, -.49], [.55, -.4], [.6, -.2], [.82, .08], [1, .26], [.94, .4], [.6, .49], [0, .5]].map(([x, y]) => new THREE.Vector2(x, y)), n); return g; };

function hornsOf(p, lod) { // allt som sitter på skallen och växer med nivån
  const hs = [], hr = p.horn, K = p.kind, tip = K === 'ember' ? '#ff9a2e' : '#ffffff', a = lod ? 6 : 10, b = lod ? 8 : 18, h = (pts, r, t = tip) => hs.push([horn(pts, r, hr, t, a, b), hr]);
  for (const s of [1, -1]) {
    const X = (pts, r, t) => h(pts.map(([x, y, z]) => [s * x, y, z]), r, t);
    if (p.horns === 'sweep') { X([[.3, .4, -.35], [.52, .85, -.95], [.62, .95, -1.7], [.5, 1.35, -2.25]], .2); X([[.45, .3, -.45], [.85, .4, -.95], [1, .7, -1.4]], .13); }
    if (p.horns === 'ram') { X([[.34, .42, -.25], [.72, .95, -.6], [1.1, .7, -1.15], [1.18, 0, -1], [1.12, -.25, -.4], [1.3, .1, -.1]], .27); X([[.18, .5, -.45], [.25, .8, -.9], [.2, .85, -1.35]], .1); }
    if (p.horns === 'crown') for (let i = 0; i < 4; i++) X([[.1 + i * .13, .5 - i * .05, -.2 - i * .1], [.16 + i * .28, 1 - i * .1, -.4 - i * .12], [.14 + i * .4, 1.65 - i * .22, -.5 - i * .24]], .13 - i * .012);
    if (p.horns === 'antler') { X([[.26, .42, -.3], [.6, .95, -.7], [1.05, 1.45, -1], [1.1, 2.1, -1.25]], .15); X([[.55, .88, -.65], [.62, 1.35, -.35], [.55, 1.7, 0]], .09); X([[.95, 1.3, -.92], [1.4, 1.5, -.75], [1.65, 1.85, -.6]], .08); X([[.8, 1.15, -.85], [.8, 1.3, -1.4], [.7, 1.65, -1.75]], .08); }
    if (p.horns === 'bull') { X([[.36, .4, -.25], [1, .5, -.35], [1.4, .75, .15], [1.3, 1, .85]], .23); }
    if (p.horns === 'nose') { X([[.36, .4, -.4], [.6, .6, -.85], [.65, .85, -1.25]], .14); }
    if (p.horns === 'stub') { for (let i = 0; i < 3; i++) X([[.2 + i * .13, .48 - i * .1, -.1 - i * .2], [.28 + i * .2, .72 - i * .1, -.35 - i * .22]], .13); }
    if (K === 'ember') X([[.2, .55, .05], [.32, 1.05, -.15], [.25, 1.45, -.6]], .11, '#fff0b0');
    if (K === 'frost') hs.push(...[0, 1, 2].map(i => [new THREE.OctahedronGeometry(.2, 0).scale(.6, 3 - i * .5, .6), '#e8fbff|#7fd0ee', s * (.25 + i * .22), .75 - i * .1, -.6 - i * .15, -.9, 0, s * -.35 * i]));
  }
  if (K === 'storm') for (let i = -2; i <= 2; i++) hs.push([horn([[i * .1, .5, -.3], [i * .22, 1.05, -.75], [i * .34, 1.2 - Math.abs(i) * .12, -1.6 + Math.abs(i) * .25]], .1, '#ffe45c', '#fffbe0', 6, 7), '#fff3a0|#ffc928']);
  return merge(hs);
}
function tailOf(p) {
  const hr = p.horn, h = (pts, r) => [horn(pts, r, hr, '#ffffff', 7, 8), hr], out = [];
  if (p.tail === 'spade') out.push([new THREE.OctahedronGeometry(1, 0).scale(.8, .16, 1.3), hr, 0, 0, -.7]);
  if (p.tail === 'club') { out.push([ball(.62, 2).scale(1, .8, 1.2), p.main, 0, 0, -.6]); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1 - i / 8 * 2, q = Math.sqrt(1 - y * y); out.push(h([[Math.sin(a) * q * .5, y * .42, -.6 + Math.cos(a) * q * .6], [Math.sin(a) * q * 1.05, y * .95, -.65 + Math.cos(a) * q * 1.15]], .17)); } }
  if (p.tail === 'thorns') for (const s of [1, -1]) for (let i = 0; i < 3; i++) out.push(h([[0, 0, .6 - i * .55], [s * .55, .3, .45 - i * .6], [s * 1.25, .75, 0 - i * .65]], .15));
  if (p.tail === 'fan') { for (let i = -3; i <= 3; i++) out.push(h([[0, 0, .1], [i * .22, .04, -.8], [i * .5, .1, -1.7 + Math.abs(i) * .16]], .08)); const v = [], q = i => [i * .5, .1, -1.7 + Math.abs(i) * .16]; for (let i = -3; i < 3; i++) { const a = q(i), b = q(i + 1), m = a.map((k, j) => (k + b[j]) / 2 * .86); v.push(0, 0, .1, ...a, ...m, 0, 0, .1, ...m, ...b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); out.push([g, p.wing]); }
  if (p.tail === 'fork') for (const s of [1, -1]) out.push([horn([[0, 0, .3], [s * .4, .05, -.6], [s * .95, .1, -1.3], [s * .85, .2, -2.3]], .16, p.main, hr, 7, 12), '#fff'], [new THREE.OctahedronGeometry(.35, 0).scale(.8, .25, 1.5), hr, s * .82, .22, -2.4]);
  return merge(out);
}

export class Dragon {
  constructor(scene, pal, lod = 0) {
    this.pal = pal; this.scene = scene; const T = textures(), p = pal;
    this.N = lod ? 24 : 58; this.R = lod ? 8 : 24; const N = this.N, R = this.R;
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.root.rotation.order = this.body.rotation.order = 'YXZ'; scene.add(this.root);
    // ljus kant runt siluetten, och studsljus från marken så att undersidan inte blir svart
    const metal = p.finish === 'metal', pearl = p.finish === 'pearl', key = 'rim' + (pearl ? 'P' : '');
    const rim = (m, thin) => { m.customProgramCacheKey = () => key + (thin ? 'W' : ''); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `vec3 vn3=normalize(normal),wn=inverseTransformDirection(vn3,viewMatrix);float fr=1.-saturate(dot(normalize(vViewPosition),vn3)),rm=pow(fr,3.);
      ${thin ? 'outgoingLight+=diffuseColor.rgb*smoothstep(.15,-.75,wn.y)*.55;' : 'outgoingLight+=diffuseColor.rgb*(rm*.75+smoothstep(.1,-.9,wn.y)*.34)+vec3(1.,.8,.55)*rm*.1;'}
      ${pearl ? 'outgoingLight+=(.5+.5*cos(6.283*(fr*1.1+vec3(0.,.33,.67))))*(.03+fr*.17);' : ''}\n#include <opaque_fragment>`); }; return m; };
    const surf = { roughness: metal ? .3 : p.finish === 'matte' ? .78 : pearl ? .34 : .5, metalness: metal ? .5 : .06 };
    const mat = this.mat = rim(new THREE.MeshStandardMaterial({ vertexColors: true, map: T.scale, normalMap: T.scaleN, normalScale: new THREE.Vector2(.75, .75), ...surf }));
    const plain = this.plain = rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }));
    this.wingTex = skinOf(p, lod); const wingMat = this.wingMat = rim(new THREE.MeshStandardMaterial({ map: this.wingTex, normalMap: T.veinN, normalScale: new THREE.Vector2(.7, .7), side: THREE.DoubleSide, roughness: metal ? .45 : .62, emissive: '#fff', emissiveMap: this.wingTex, emissiveIntensity: .2 }), 1);
    const put = (geo, m, to = this.body) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.castShadow = true; to.add(o); return o; };
    const back = C(p.back), main = C(p.main), belly = C(p.belly), mark = C(p.mark), c = C('#fff'), shade = up => { c.copy(main); if (up > .25) c.lerp(back, smooth(.3, .98, up) * .85); if (up < -.55) c.lerp(belly, smooth(-.55, -.7, up)); return c; };
    const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); };
    const spots = (z, a) => { let m = 9; const X = z * 1.5, Y = a * 1.9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const q = Math.floor(X) + i, w = Math.floor(Y) + j; m = Math.min(m, Math.hypot(q + hash(q, w) - X, w + hash(w, q) - Y)); } return smooth(.46, .3, m); };
    const paint = (z, a) => { const up = Math.cos(a); shade(up); const side = smooth(-.6, -.35, up); let k = 0; // mönstret längs kroppen
      if (p.pattern === 'stripes') k = smooth(.25, .6, Math.sin(z * 3 + Math.abs(a) * 1.1)) * smooth(-.5, .1, up); if (p.pattern === 'spots') k = spots(z, a) * side; if (p.pattern === 'saddle') k = smooth(.15, .5, up + Math.sin(z * 2.4) * .12) * smooth(-4.5, -3.4, z) * smooth(2.6, 1.6, z);
      if (p.pattern === 'bands') k = smooth(-.1, .25, Math.sin(z * 1.35 + .5)) * side; if (p.pattern === 'mask') k = Math.max(smooth(2.3, 3.6, z), smooth(-4.4, -6, z)) * side; if (p.pattern === 'fade') k = smooth(2.5, -6.5, z) * side; return c.lerp(mark, k * .85); };
    // kropp
    const g = this.skin = new THREE.BufferGeometry(), n = N * (R + 1), col = [], uv = [], idx = []; this.z = Array.from({ length: N }, (_, i) => 4.9 - i * (13.6 / (N - 1)));
    for (let i = 0; i < N; i++) for (let j = 0; j <= R; j++) { paint(this.z[i], (j > R / 2 ? j - R : j) / R * 6.28318); const k = .94 + .12 * Math.sin(i * 1.3) * Math.sin(j * 1.7); col.push(c.r * k, c.g * k, c.b * k); uv.push(j / R, i / N * 13); }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); put(g, mat); this.spine = Array.from({ length: N }, () => V(0, 0, 0));
    this.ring = this.z.map(z => { const t = bump(z, .1, 2.6), r = radius(z) * (1 + (p.bulk - 1) * (.35 + t * .9)); return { r, w: r * (1 + bump(z, 1, .8) * .1), low: 1.04 + bump(z, .7, 1) * .1 - bump(z, -1.9, .7) * .16, top: 1.14 + bump(z, .9, .7) * .06 }; });
    this.at = z => clamp(Math.round((4.9 - z) / 13.6 * (N - 1)), 0, N - 1);
    // huvud: skalle, nos, bryn, ögon, käke, tänder. Nosen sträcks eller trycks ihop efter genen
    const H = this.head = new THREE.Group(); this.body.add(H); const rg = lod ? 10 : 18, [sl, sw] = SNOUT[p.snout], beak = p.snout === 'beak'; this.sl = sl;
    const warp = (g, off = 0) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getZ(i) + off; if (z > .3) { a.setX(i, a.getX(i) * (1 + (sw - 1) * smooth(.3, .9, z))); a.setZ(i, .3 + (z - .3) * sl - off); if (beak) a.setY(i, a.getY(i) - smooth(.8, 1.6, z) * (off ? .04 : .16)); } } a.needsUpdate = true; g.computeVertexNormals(); return g; };
    const mz = p.pattern === 'mask' || p.pattern === 'fade' && 0;
    put(warp(loft([[-.75, .02, .02, .02], [-.7, .02, .3, .32], [-.4, .1, .46, .44], [0, .14, .54, .47, .85], [.35, .12, .5, .41, .8], [.65, .05, .37, .31, .8], [1, .02, .31, .25, .8], [1.3, .02, .32, .24, .8], [1.52, 0, .25, .18, .85], [1.6, -.01, .02, .02]], rg, (u, k) => { shade(Math.max(u, -.4)); if (mz) c.lerp(mark, .85); if (beak) c.lerp(C(p.horn), smooth(.55, .8, k)); return c; }, [1, 2])), mat, H);
    const parts = [], bc = '#' + C(p.main).lerp(C(p.horn), .22).getHexString(), hr = p.horn;
    for (const s of [1, -1]) {
      parts.push([loft([[-.35, 0, .01, .01], [-.1, .05, .13, .12], [.3, .03, .15, .13], [.62, -.04, .02, .02]], 8, () => back), bc, s * .37, .5, .1, .1, s * -.16, 0], [ball(.09, 1), bc, s * .15, .2, 1.36], [ball(.045, 1), '#120c0c', s * .19, .23, 1.42]);
      if (!beak) for (let i = 0; i < 6; i++) parts.push([cone(.045 + (i === 4 ? .025 : 0), .2 + (i === 4 ? .14 : 0), 5), '#fff6dd', s * (.4 - i * .035), -.17, .45 + i * .2, 3.14]);
      if (p.frill === 'none' || p.frill === 'whiskers') for (let i = 0; i < 3; i++) parts.push([horn([[s * .42, -.02 - i * .12, -.2 - i * .06], [s * .72, .02 - i * .16, -.55], [s * .86, .1 - i * .14, -.95 + i * .12]], .1 - i * .018, hr, '#ffffff', 6, 6), hr]);
      if (p.frill === 'fan') { const A = Array.from({ length: 6 }, (_, i) => { const a = -.7 + i * .42; return [s * (.42 + Math.cos(a) * 1.05), .1 + Math.sin(a) * 1.15, -.75 - Math.cos(a) * .35]; }); for (const q of A) parts.push([horn([[s * .42, .1, -.25], q.map((v, i) => (v + [s * .42, .1, -.25][i]) / 2 + (i === 2 ? .08 : 0)), q], .06, hr, hr, 5, 5), hr]); const v = []; for (let i = 0; i < 5; i++) { const a = A[i], b = A[i + 1], m = a.map((q, k) => (q + b[k]) / 2 * .88 + [s * .42, .1, -.25][k] * .12); v.push(s * .42, .1, -.25, ...a, ...m, s * .42, .1, -.25, ...m, ...b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); parts.push([g, `${p.mark}|${p.wing}`]); }
      if (p.frill === 'whiskers') parts.push([horn([[s * .24, .02, 1.35], [s * .8, .1, 1.5], [s * 1.25, -.3, .9], [s * 1.6, -.2, 0], [s * 1.75, .1, -.9]], .055, p.mark, hr, 5, 14), hr]);
    }
    if (p.horns === 'nose') parts.push([horn([[0, .22, 1.2], [0, .75, 1.42], [0, 1.4, 1.2]], .2, hr, '#ffffff', 9, 12), hr], [horn([[0, .4, .72], [0, .7, .78], [0, .98, .66]], .12, hr, '#ffffff', 8, 8), hr]);
    if (beak) parts.push([horn([[0, .1, 1.35], [0, .02, 1.68], [0, -.32, 1.74]], .2, hr, hr, 9, 8), hr]);
    put(warp(merge(parts)), plain, H);
    const eyeM = this.eyeM = new THREE.MeshBasicMaterial({ color: p.eye }), pup = new THREE.MeshBasicMaterial({ color: '#140a08' }); for (const s of [1, -1]) { const e = new THREE.Mesh(ball(.13, 2), eyeM), u = new THREE.Mesh(ball(.06, 1), pup); e.position.set(s * .43, .3, .36); u.position.set(s * .075, .02, .05); u.scale.set(.55, 1.6, .55); e.add(u); H.add(e); }
    this.jaw = new THREE.Group(); this.jaw.position.set(0, -.14, .05); H.add(this.jaw);
    put(warp(loft([[-.2, 0, .3, .1], [.2, -.05, .4, .15, .85], [.7, -.05, .28, .12, .85], [1.2, -.03, .24, .1, .85], [1.42, 0, .02, .02]], rg, (u, k) => u > .2 ? c.set('#7a2030') : (c.copy(belly), beak ? c.lerp(C(hr), smooth(.4, .7, k)) : c), [1, 1]), .05), plain, this.jaw);
    const beard = p.frill === 'beard' ? [0, 1, 2, 3, 4].flatMap(i => (i ? [1, -1] : [0]).map(s => [horn([[s * .08 * i, -.12, 1.05 - i * .18], [s * .12 * i, -.55 + i * .03, .95 - i * .2], [s * .13 * i, -1.05 + i * .13, .6 - i * .2]], .085, hr, '#ffffff', 6, 8), hr])) : [[horn([[0, -.1, 1], [0, -.45, .9], [0, -.7, .55]], .1, hr, '#fff', 6, 6), hr]];
    put(warp(merge([[loft([[.1, .1, .1, .04], [.7, .12, .13, .04], [1.15, .14, .02, .02]], 8, () => C('#d84a5a')), '#d84a5a'], ...(beak ? [] : [1, -1].flatMap(s => [0, 1, 2, 3, 4].map(i => [cone(.04, .18, 5), '#fff6dd', s * (.33 - i * .03), .12, .4 + i * .2]))), ...beard]), .05), plain, this.jaw);
    this.horns = put(hornsOf(p, lod), plain, H); this.tip = put(tailOf(p), plain);
    // vingar: fyra fält med spänd hud mellan fingrarna
    const U = this.U = lod ? 3 : 7, W = this.W = lod ? 3 : 6;
    this.wings = [1, -1].map(s => {
      const w = new THREE.BufferGeometry(), k = 4 * (U + 1) * (W + 1), tx = [], id = []; for (let q = 0; q < 4; q++) for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) { const u = i / U, v = j / W; tx.push((q + .02 + v * .96) / 4, 1 - u); if (i < U && j < W) { const o = q * (U + 1) * (W + 1) + i * (W + 1) + j; id.push(o, o + W + 1, o + 1, o + 1, o + W + 1, o + W + 2); } }
      w.setAttribute('position', new THREE.BufferAttribute(new Float32Array(k * 3), 3)); w.setAttribute('uv', new THREE.Float32BufferAttribute(tx, 2)); w.setIndex(id); w.computeVertexNormals(); put(w, wingMat);
      return { s, geo: w, p: Array.from({ length: 8 }, () => V(0, 0, 0)) };
    });
    // segel på ryggen
    if (p.crest === 'sail') { const m = this.sailN = lod ? 14 : 34, v = this.sail = new THREE.BufferGeometry(), tx = [], id = []; for (let i = 0; i < m; i++) { const k = i / (m - 1); tx.push(k * .98, .98, k * .98, .06); if (i < m - 1) { const o = i * 2; id.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } v.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m * 6), 3)); v.setAttribute('uv', new THREE.Float32BufferAttribute(tx, 2)); v.setIndex(id); put(v, wingMat); }
    const im = (geo, n, color, map) => { const o = new THREE.InstancedMesh(geo, rim(new THREE.MeshStandardMaterial({ color, ...surf, ...(map ? { map: T.scale, normalMap: T.scaleN, normalScale: new THREE.Vector2(.6, .6) } : { metalness: 0 }) })), n); o.frustumCulled = false; o.castShadow = true; this.body.add(o); return o; };
    const limb = '#' + (p.pattern === 'mask' ? C(p.main).lerp(mark, .7) : C(p.main).lerp(back, .15)).getHexString(), ms = muscle(lod ? 7 : 12), mu = ms.attributes.uv; for (let i = 0; i < mu.count; i++) mu.setXY(i, .02 + mu.getX(i) * .3, mu.getY(i) * 3.2); const bs = ball(1, lod ? 1 : 3), bu = bs.attributes.uv; if (bu) for (let i = 0; i < bu.count; i++) bu.setXY(i, bu.getX(i) * .34, bu.getY(i) * 2.4);
    this.sticks = im(ms, 44, limb, 1); this.joints = im(bs, 28, limb, 1); this.claws = im(cone(1, 1, 7), 22, hr);
    const S = { spikes: new THREE.OctahedronGeometry(1, 0), plates: new THREE.OctahedronGeometry(1, 0), mane: cone(1, 2, 5), smooth: ball(1, 1), sail: cone(1, 2, 6) }[p.crest]; this.spikes = im(S, 60, p.crest === 'mane' ? p.mark : hr);
    // enkel skugga för låg grafik
    this.shadow = new THREE.Group(); this.shadow.rotation.order = 'YXZ'; const sm = new THREE.MeshBasicMaterial({ color: '#0d1a22', transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -60 });
    for (const q of [g, this.wings[0].geo, this.wings[1].geo]) { const o = new THREE.Mesh(q, sm); o.frustumCulled = false; this.shadow.add(o); } scene.add(this.shadow);
    this.lod = lod; this.ph = 0; this.lag = 0; this.lag2 = 0; this.jawA = 0; this.fold = 0; this.bank = 0; this.scale = 1; this.pitch = 0; this.mouth = V(0, 0, 0); this.flapped = false; this.wk = 0;
  }
  // a är den smala änden, b den tjocka
  bone(i, a, b, r, long = 1.06) { this.sticks.setMatrixAt(i, M.compose(P.addVectors(a, b).multiplyScalar(.5), Q.setFromUnitVectors(UP, Z.subVectors(b, a).normalize()), Z.set(r, a.distanceTo(b) * long, r))); }
  joint(i, a, x, y, z) { this.joints.setMatrixAt(i, M.compose(a, Q.identity(), Z.set(x, y, z))); }
  update(d, dt, ground, t, blob) {
    const G = this.pal, k = Math.min(1, dt * 6), dead = d.dead > 0, dive = d.dive > 0 ? 1 : 0, land = d.landed || d.ground ? 1 : 0, walk = d.ground && !d.landed ? Math.min(1, d.speed / 3) : 0; this.wk += dt * (d.speed || 0) * 1.1 / this.scale;
    this.scale += (d.scale - this.scale) * Math.min(1, dt * 2.5); const turn = d.turn || 0, sp = clamp((d.speed || 0) / 20, 0, 1.6);
    this.fold += ((dive ? .75 : land ? .62 : dead ? .5 : 0) - this.fold) * k;
    const old = this.ph; this.ph += dt * (land ? 1.2 : dive ? 0 : 5.2 - sp * 1.6); this.flapped = Math.floor(old / 6.283) !== Math.floor(this.ph / 6.283) && !land;
    this.lag += (turn - this.lag) * Math.min(1, dt * 5); this.lag2 += (this.lag - this.lag2) * Math.min(1, dt * 3.5);
    this.bank += (-turn * .32 * Math.min(1, .3 + sp) - this.bank) * k; this.pitch += ((dive ? (d.dive > .55 ? .55 : -.25) : dead ? .7 : .05 + (land ? 0 : (1 - Math.min(1, sp)) * -.3)) - this.pitch) * k;
    const s = this.scale, bob = Math.sin(this.ph + 2.2) * .28 * (1 - this.fold);
    this.root.position.set(d.x, d.y + bob * s, d.z); this.root.rotation.y = d.yaw; this.body.scale.setScalar(s); this.body.rotation.set(this.pitch, d.sweep > 0 ? (1 - d.sweep / .45) * 6.283 : 0, this.bank + (dead ? t * 3 : 0));
    // kropp
    const pos = this.skin.attributes.position.array, nor = this.skin.attributes.normal.array, sp3 = this.spine, N = this.N, R = this.R, br = 1 + Math.sin(t * 1.7) * .018, ring = this.ring;
    for (let i = 0; i < N; i++) {
      const z = this.z[i], f = Math.max(0, z - .8) * G.neck, b = Math.max(0, -z - .8) * (z < -2.4 ? 1 + (G.tailLen - 1) * smooth(-2.4, -5, z) : 1), p = sp3[i], F = Math.min(f, 6);
      p.x = f * f * (d.aim || 0) * .16 / G.neck + f * f * this.lag * .03 + b * b * this.lag2 * .045 + Math.sin(t * 1.9 - b * .55) * b * .09; p.y = F * .42 - F * F * .035 + Math.sin(this.ph - b * .5 - .6) * b * .07 - b * .05 - land * b * .08 + land * f * .25; p.z = (z > .8 ? .8 + f : z < -.8 ? -.8 - b : z) - f * f * Math.abs(d.aim || 0) * .05;
    }
    for (let i = 0; i < N; i++) {
      const z = this.z[i], p = sp3[i], e = ring[i], r = e.r * (z > -2 && z < 2 ? br : 1), A = ring[Math.max(0, i - 1)], B = ring[Math.min(N - 1, i + 1)], q = sp3[Math.max(0, i - 1)], w = sp3[Math.min(N - 1, i + 1)], dz = q.z - w.z || 1, dr = (A.r - B.r) / dz, sl = (q.y - w.y) / dz, sx = (q.x - w.x) / dz;
      for (let j = 0; j <= R; j++) { const a = j / R * 6.28318, sa = Math.sin(a), ca = Math.cos(a), o = (i * (R + 1) + j) * 3, oy = ca * r * (ca > 0 ? e.top : e.low), ox = sa * r * e.w / e.r; pos[o] = p.x + ox; pos[o + 1] = p.y + oy; pos[o + 2] = p.z - oy * sl * .8 - ox * sx * .8; const nz = -dr - ca * sl - sa * sx, l = Math.hypot(sa, ca, nz); nor[o] = sa / l; nor[o + 1] = ca / l; nor[o + 2] = nz / l; }
    }
    this.skin.attributes.position.needsUpdate = this.skin.attributes.normal.needsUpdate = true;
    this.jawA += ((d.firing ? .62 : .05 + Math.max(0, Math.sin(t * .9)) * .06) - this.jawA) * Math.min(1, dt * 14); this.jaw.rotation.x = this.jawA;
    this.head.position.copy(sp3[0]); this.head.scale.setScalar(G.head); this.head.rotation.set(d.firing ? .3 : .12, (d.aim || 0) * .95 + this.lag * .15, -this.bank * .5);
    const big = clamp(((d.level || 1) - 1) / 9, 0, 1.3); this.horns.scale.setScalar((.5 + big * .5) * G.hornSize); this.tip.position.copy(sp3[N - 1]).add(P.set(0, 0, .25)); this.tip.scale.setScalar((.5 + big * .4) * (.8 + G.crestSize * .2)); this.tip.rotation.set(0, this.lag2 * .3, 0);
    // rygg: taggar, plåtar, man eller segel
    const cr = G.crest, cs = G.crestSize, back = (k, z0, z1) => { const v = (4.9 - (z0 + (z1 - z0) * k)) / 13.6 * (N - 1), i = clamp(v | 0, 0, N - 2); this._r = ring[i].r + (ring[i + 1].r - ring[i].r) * (v - i); return P.copy(sp3[i]).lerp(sp3[i + 1], v - i); };
    let n = Math.round(10 + big * 11); if (cr === 'plates') n = Math.round(9 + big * 8); if (cr === 'mane') n = this.lod ? 20 : 54; if (cr === 'smooth') n = 14; if (cr === 'sail') n = 7;
    for (let i = 0; i < n; i++) { const u = i / (n - 1), p = cr === 'mane' ? back(u, 4.6, -1.8) : cr === 'sail' ? back(u, 4.5, 2.6) : back(u, 4.4, -8), r = this._r, m = Math.sin(clamp(u * 1.15, 0, 1) * 3.14159);
      if (cr === 'plates') { const h = (.3 + big * .45) * (.35 + m * 1.25) * cs, side = i % 2 ? 1 : -1; this.spikes.setMatrixAt(i, M.compose(P.set(p.x + side * r * .24, p.y + r * 1.08 + h * .55, p.z), Q.setFromEuler(E.set(-.25, 0, side * -.28)), Z.set(.07, h, h * .72))); }
      else if (cr === 'mane') { const h = (.32 + big * .3) * (.5 + r * .55) * cs, side = (i % 3 - 1); this.spikes.setMatrixAt(i, M.compose(P.set(p.x + side * r * .42, p.y + r * (1.12 - Math.abs(side) * .16) + h * .3, p.z - h * .5), Q.setFromEuler(E.set(-1.05 + Math.sin(t * 2.4 + i) * .07, 0, side * -.55)), Z.set(.1, h, .075))); }
      else if (cr === 'smooth') { const h = (.1 + r * .13) * cs; this.spikes.setMatrixAt(i, M.compose(P.set(p.x, p.y + r * 1.13, p.z), Q.identity(), Z.set(h * .8, h * .6, h * 1.7))); }
      else { const h = (.3 + big * .5) * (.4 + r * .75) * cs * (cr === 'sail' ? .55 : 1); this.spikes.setMatrixAt(i, M.compose(P.set(p.x, p.y + r * 1.12 + h * .25, p.z - h * .3), Q.setFromEuler(E.set(-.8, 0, 0)), Z.set(.07 + big * .03, h, .17 + big * .08 + r * .1))); } }
    this.spikes.count = n; this.spikes.instanceMatrix.needsUpdate = true;
    if (this.sail) { const a = this.sail.attributes.position.array, m = this.sailN; for (let i = 0; i < m; i++) { const u = i / (m - 1), p = back(u, 2.3, -5.6), r = this._r, h = Math.pow(Math.sin(Math.pow(u, .7) * 3.14159), .7) * (.75 + big * .75) * cs * (1 - (i % 4 === 2 ? .09 : 0)); const o = i * 6; a[o] = p.x; a[o + 1] = p.y + r * 1.02; a[o + 2] = p.z; a[o + 3] = p.x + Math.sin(t * 2 - u * 5) * .07 * h; a[o + 4] = p.y + r * 1.02 + h; a[o + 5] = p.z - h * .28; } this.sail.attributes.position.needsUpdate = true; this.sail.computeVertexNormals(); }
    // vingar: S axel, E armbåge, W handled, 3-6 fingertoppar, 7 fästet vid kroppen
    const amp = (land ? .06 : .72 - sp * .16) * (1 - this.fold), a1 = Math.sin(this.ph) * amp + .2 + this.fold * .5, a2 = Math.sin(this.ph - .55) * amp * 1.15 - .02 + this.fold * .1, a3 = Math.sin(this.ph - 1.15) * amp * 1.35 - .08 - this.fold * .25, fo = 1 - this.fold * .62, U = this.U, W = this.W, shape = WINGS[G.wings], cut = shape[4], bk = G.bulk, lk = G.leg; let si = 0, ci = 0, ji = 0;
    for (const w of this.wings) {
      const S = w.s, p = w.p, grow = (1 + big * .18) * G.span, arm = 2.3 * shape[5];
      p[0].set(S * .62 * bk, .5, 1.15); p[1].set(p[0].x + S * Math.cos(a1) * arm * fo * grow, p[0].y + Math.sin(a1) * arm * grow, .75 - this.fold * .8); p[2].set(p[1].x + S * Math.cos(a2) * arm * fo * grow, p[1].y + Math.sin(a2) * arm * grow, 1.75 - this.fold * 1.2);
      const tip = (i, out, back) => { out *= fo * grow; back = (back + this.fold * out * .9) * grow; p[i].set(p[2].x + S * out * Math.cos(a3), p[2].y + out * Math.sin(a3) - Math.cos(this.ph - .9) * back * .13 * (1 - this.fold), p[2].z - back); }; for (let i = 0; i < 4; i++) tip(3 + i, ...shape[i]); p[7].set(S * .42 * bk, .3, -2.1);
      const arr = w.geo.attributes.position.array, puff = .3 + Math.cos(this.ph - .4) * .16 * (1 - this.fold); let o = 0;
      for (let q = 0; q < 4; q++) for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) {
        const u = i / U, v = j / W, sv = Math.sin(v * 3.14159); let x, y, z;
        if (q < 3) { const A = p[3 + q], B = p[4 + q], O = p[2], l = u * (1 - cut * sv * u); x = O.x + (A.x + (B.x - A.x) * v - O.x) * l; y = O.y + (A.y + (B.y - A.y) * v - O.y) * l + sv * u * puff; z = O.z + (A.z + (B.z - A.z) * v - O.z) * l; }
        else { const e = v < .5 ? [p[2], p[1], v * 2] : [p[1], p[0], v * 2 - 1], tx = e[0].x + (e[1].x - e[0].x) * e[2], ty = e[0].y + (e[1].y - e[0].y) * e[2], tz = e[0].z + (e[1].z - e[0].z) * e[2], l = u * (1 - cut * .85 * sv * u); x = tx + (p[6].x + (p[7].x - p[6].x) * v - tx) * l; y = ty + (p[6].y + (p[7].y - p[6].y) * v - ty) * l + sv * Math.sin(u * 2.2) * puff; z = tz + (p[6].z + (p[7].z - p[6].z) * v - tz) * l; }
        arr[o++] = x; arr[o++] = y; arr[o++] = z;
      }
      w.geo.attributes.position.needsUpdate = true; w.geo.computeVertexNormals();
      this.bone(si++, p[1], p[0], .36 * bk); this.bone(si++, p[2], p[1], .23 * bk); for (const i of [3, 4, 5, 6]) this.bone(si++, p[i], p[2], .1, 1.01); this.joint(ji++, P.set(S * .58 * bk, .32, 1), .42 * bk, .5, .85); this.joint(ji++, p[1], .2, .2, .2); this.joint(ji++, p[2], .16, .16, .16);
      this.claws.setMatrixAt(ci++, M.compose(P.copy(p[2]).add(Z.set(0, .18, .3)), Q.setFromEuler(E.set(1.1, 0, 0)), Z.set(.1, .75, .1)));
      // ben: lår som smälter in i kroppen, vad, fot med tre tår och sporre
      for (const [z, len, th] of [[.9, .85, .34], [-1.35, 1.2, .46]]) {
        const tuck = land ? 0 : dive || d.held ? -.5 : .8, w1 = this.wk + (S > 0 ? 0 : 3.14) + (z > 0 ? 0 : 3.14), hx = z > 0 ? .56 * bk : .46 * bk, hip = V(S * hx, -.22, z), knee = V(S * (hx + .4), -.22 - .62 * lk - (1 - Math.abs(tuck)) * .15, z + (z > 0 ? -.4 : .28) - tuck * .3), foot = V(S * (hx + .34), -.22 - 1.28 * lk - (1 - tuck) * .1 + tuck * .12 + Math.max(0, Math.sin(w1)) * walk * .5, z + .08 - tuck * len + Math.cos(w1) * walk * .7);
        this.bone(si++, knee, hip, th * bk, 1.25); this.bone(si++, foot, knee, .23 * bk, 1.12); this.joint(ji++, hip, th * .95 * bk, th * 1.35, th * 1.55); this.joint(ji++, foot, .17, .13, .24);
        const droop = tuck > 0 ? .3 : 0; for (const o of [-1, 0, 1, 2]) { const bk2 = o === 2, tx = bk2 ? 0 : o * .19, tz = bk2 ? -.3 : .4 - Math.abs(o) * .07, toe = V(foot.x + tx, foot.y - .08 - droop * (bk2 ? 0 : .6), foot.z + tz * (1 - droop * .5)); if (!this.lod) this.bone(si++, toe, foot, bk2 ? .085 : .12, 1.25); if (o < 2) this.claws.setMatrixAt(ci++, M.compose(P.set(toe.x + tx * .25, toe.y - .05 - droop * .1, toe.z + .14), Q.setFromEuler(E.set(1.95 + droop, o * .5, 0)), Z.set(.065, .34, .065))); }
      }
    }
    this.sticks.count = si; this.claws.count = Math.min(22, ci); this.joints.count = ji; this.sticks.instanceMatrix.needsUpdate = this.claws.instanceMatrix.needsUpdate = this.joints.instanceMatrix.needsUpdate = true;
    this.root.updateMatrixWorld(true); this.mouth.set(0, -.05, .3 + 1.2 * this.sl).applyMatrix4(this.head.matrixWorld);
    this.shadow.visible = blob && this.root.visible; if (blob) { const g = Math.max(.1, ground(d.x, d.z)), h = d.y - g; this.shadow.position.set(d.x + h * .35, g + .4, d.z + h * .2); this.shadow.rotation.y = d.yaw; this.shadow.scale.set(s, .001, s); }
  }
  remove() { this.scene.remove(this.root, this.shadow); this.wingTex.dispose(); for (const g of [this.root, this.shadow]) g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
  flash(v) { this.mat.emissive.setRGB(v * .4, v * .05, v * .03); }
  set visible(v) { this.root.visible = v; if (!v) this.shadow.visible = false; }
}
