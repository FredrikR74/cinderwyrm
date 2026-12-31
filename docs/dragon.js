// Draken: mjuk kropp med fjäll, ådrade vingar och ett skulpterat huvud. Kropp och vingar formas om varje bildruta.
import * as THREE from 'three';
import { clamp, smooth } from './sim.js';
import * as Kit from './kit.js';
import { V, C, merge, loft, horn as hornOld, ball, cone } from './models.js';
const UP = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(0, 0, 0), Z = V(1, 1, 1), E = new THREE.Euler();

// ---- delarna från Blender: allt delar ett material, och varje hörn säger själv om det ska ha fjäll ----
function segHorn(pts, r0, col, ring = 6, seg = 5, flat = 1) { // horn i tydliga led, som på skisserna
  const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), rows = [], pos = [], nor = [], cl = [], c0 = C(col).multiplyScalar(col === '#e9dcc0' ? .95 : .62), c = C('#fff'), t = V(0, 0, 0), X = V(1, 0, 0), Y = V(0, 0, 0);
  for (let i = 0; i < seg; i++) for (const [q, g, k] of [[0, 1.1, .62], [.94, .95, 1.12]]) { const u = (i + q) / seg; cv.getTangent(u, t); if (Math.abs(t.dot(X)) > .95) X.set(0, 1, 0); X.addScaledVector(t, -X.dot(t)).normalize(); Y.crossVectors(t, X); const p = cv.getPoint(u), r = r0 * (1 - u) ** .8 * g + .004; rows.push([p, Array.from({ length: ring }, (_, j) => { const a = j / ring * 6.28318; return V(0, 0, 0).copy(p).addScaledVector(X, Math.cos(a) * r).addScaledVector(Y, Math.sin(a) * r * flat); }), k * (.72 + .4 * u)]); }
  const n = V(0, 0, 0), e = V(0, 0, 0), m = V(0, 0, 0); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < ring; j++) { const A = rows[i], B = rows[i + 1], a = A[1][j], b = A[1][(j + 1) % ring], d = B[1][(j + 1) % ring], f = B[1][j]; n.subVectors(d, a).cross(e.subVectors(f, b)).normalize(); m.addVectors(a, d).multiplyScalar(.5).sub(A[0]).normalize(); if (n.dot(m) < 0) n.negate(); const T3 = [[a, A], [b, A], [d, B]], T4 = [[a, A], [d, B], [f, B]], o = q => e.subVectors(q[1][0], q[0][0]).cross(m.subVectors(q[2][0], q[0][0])).dot(n) < 0 ? [q[0], q[2], q[1]] : q; for (const [q, k] of [...o(T3), ...o(T4)]) { pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); c.copy(c0).multiplyScalar(k[2]); cl.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); return g;
}
// En del från Blender i drakens egna färger. Lager: 0 hud, 1 rygg, 2 buk, 3 horn, 4 gap, 6 mörkt
function piece(name, p, skin) {
  const { P, N, U, k, ix, L } = Kit.part(name), n = k.length, pal = [skin || p.main, p.back, p.belly, p.horn, '#5e1f22', '#fff', '#140a0a'].map(C), col = new Float32Array(n * 3), fl = new Float32Array(n); for (let i = 0; i < n; i++) { const c = pal[L[i]], q = k[i]; col[i * 3] = c.r * q; col[i * 3 + 1] = c.g * q; col[i * 3 + 2] = c.b * q; fl[i] = L[i] > 2 ? 1 : .62; }
  const g = new THREE.BufferGeometry(); for (const [a, b, s] of [['position', P, 3], ['normal', N, 3], ['color', col, 3], ['uv', U, 2], ['flat1', fl, 1]]) g.setAttribute(a, new THREE.BufferAttribute(b, s)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
}
function cat(parts) { // fogar ihop delar: [form, färg, x, y, z, rx, ry, rz]. Former med egna färger behåller dem
  const pos = [], nor = [], col = [], uv = [], fl = []; for (let [g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) { g = g.index ? g.toNonIndexed() : g.clone(); g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Z.set(1, 1, 1))); const a = g.attributes, n = a.position.count, c = C(color ? color.split('|')[0] : '#fff'); for (let i = 0; i < n; i++) { pos.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); nor.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); if (a.color) col.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); else col.push(c.r, c.g, c.b); const f = a.flat1; uv.push(f ? a.uv.getX(i) : 0, f ? a.uv.getY(i) : 0); fl.push(f ? f.getX(i) : 1); } }
  const o = new THREE.BufferGeometry(); for (const [q, a, k] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2], ['flat1', fl, 1]]) o.setAttribute(q, new THREE.Float32BufferAttribute(a, k)); return o;
}
let tex, texK; function textures() {
  const kit = Kit.ready() && Kit.scales; if (tex && texK === !!kit) return tex; texK = !!kit; const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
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
  // med din fjällbild: stora fjäll runt om och vinklade plåtar på buken
  const kc = kit && cv(1024, 512, (x, w, h) => { x.drawImage(kit, 0, 0); x.drawImage(kit, 512, 0); const A = 372, B = 652, H = 102.4;
    for (let r = 6; r >= -2; r--) { const y = r * H, m = (A + B) / 2, D = 40, g = x.createLinearGradient(0, y - D, 0, y + H + 8); g.addColorStop(0, '#5a5a5a'); g.addColorStop(.35, '#bdbdbd'); g.addColorStop(.85, '#f4f4f4'); g.addColorStop(1, '#d0d0d0'); x.beginPath(); x.moveTo(A, y - D); x.lineTo(m, y - 6); x.lineTo(B, y - D); x.lineTo(B - 6, y + H - D + 4); x.lineTo(m, y + H + 6); x.lineTo(A + 6, y + H - D + 4); x.closePath(); x.fillStyle = g; x.fill(); x.strokeStyle = '#2c2c2c'; x.lineWidth = 6; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(A + 16, y + H - D - 8); x.lineTo(m, y + H - 8); x.lineTo(B - 16, y + H - D - 8); x.stroke(); x.strokeStyle = 'rgba(60,60,60,.35)'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(m + s * 46, y + 6); x.lineTo(m + s * (38 + r * 9 % 14), y + H * .6); x.stroke(); } } });
  if (kc) return tex = { scale: T(kc, true), scaleN: T(normal(cv(512, 256, x => x.drawImage(kc, 0, 0, 512, 256)), 1.6)), veinC: vn, veinN: T(normal(vn, 1.5)) };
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
    if (p.veil === 'eyes') for (let i = 0; i < 16; i++) { const y = .3 + rn() * .62; x.globalAlpha = .25 + rn() * .35; x.beginPath(); x.ellipse(rn() * F, y * h, (12 + rn() * 30) * U, (8 + rn() * 18) * U, rn() * 3, 0, 7); x.fill(); }
    // smuts och solblekt hud
    for (let i = 0; i < 26; i++) { x.globalAlpha = .05 + rn() * .09; x.fillStyle = i % 2 ? '#0c0710' : '#e8d8b8'; x.beginPath(); x.ellipse(rn() * F, rn() * h, (14 + rn() * 46) * U, (10 + rn() * 34) * U, rn() * 3, 0, 7); x.fill(); }
    x.restore(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'multiply'; x.drawImage(T.veinC, 0, 0, w, h);
  // revor i kanten och några hål från gamla strider
  x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; const torn = p.wings === 'ragged' ? 9 : 5;
  for (let q = 0; q < 4; q++) { for (let i = 0; i < torn; i++) { const X = (q + .1 + rn() * .8) * F, d = (.03 + rn() * rn() * .17) * h, w2 = F * (.015 + rn() * .035); x.beginPath(); x.moveTo(X - w2, h + 2); x.lineTo(X - w2 * .5, h - d * .55); x.lineTo(X + w2 * .3, h - d); x.lineTo(X + w2 * .6, h - d * .4); x.lineTo(X + w2, h + 2); x.fill(); }
    if (q % 2 === 0 || p.wings === 'ragged') { const X = (q + .25 + rn() * .5) * F, Y = h * (.6 + rn() * .22), a = 5 + rn() * 9; x.beginPath(); for (let k = 0; k < 7; k++) { const t = k / 7 * 6.283, e = a * U * (.6 + rn() * .7); x.lineTo(X + Math.cos(t) * e, Y + Math.sin(t) * e * 1.7); } x.fill(); } }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Smidd plåt: hamrat stål, guldkant längst ned och nitar
let steelT; function steel() {
  if (steelT) return steelT; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#24262c'); g.addColorStop(.55, '#4a4e57'); g.addColorStop(.8, '#7d838d'); g.addColorStop(1, '#4d515a'); x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  let sd = 5; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(10,12,20,.1)'; x.beginPath(); x.ellipse(rn() * 256, rn() * 100, 6 + rn() * 14, 5 + rn() * 9, rn() * 3, 0, 7); x.fill(); }
  x.fillStyle = '#5d3c12'; x.fillRect(0, 100, 256, 28); x.fillStyle = '#d19a3e'; x.fillRect(0, 104, 256, 20); x.fillStyle = '#f3cf86'; x.fillRect(0, 106, 256, 4); for (let i = 0; i < 4; i++) { x.fillStyle = '#3a3d45'; x.beginPath(); x.arc(32 + i * 64, 88, 7, 0, 7); x.fill(); x.fillStyle = '#e4e8ee'; x.beginPath(); x.arc(30 + i * 64, 86, 4, 0, 7); x.fill(); }
  steelT = new THREE.CanvasTexture(c); steelT.wrapS = steelT.wrapT = THREE.RepeatWrapping; steelT.anisotropy = 4; steelT.colorSpace = THREE.SRGBColorSpace; return steelT;
}
const prof = [[4.9, .4], [4.2, .45], [3.4, .54], [2.4, .7], [1.3, 1], [.4, 1.05], [-.6, .92], [-1.5, .78], [-2.6, .6], [-4.2, .42], [-6.2, .24], [-8.7, .05]];
const profK = [[4.9, .4], [4.2, .42], [3.4, .52], [2.4, .75], [1.3, 1.1], [.4, 1.02], [-.6, .8], [-1.6, .82], [-2.6, .69], [-4.2, .47], [-6.2, .25], [-8.7, .06]];
const radius = (z, prof) => { for (let i = 1; i < prof.length; i++) if (z >= prof[i][0]) { const [a, ra] = prof[i - 1], [b, rb] = prof[i]; return rb + (ra - rb) * smooth(0, 1, (z - b) / (a - b)); } return .05; };
const bump = (z, c, w) => Math.exp(-(((z - c) / w) ** 2));
// Fingrarnas längd utåt och bakåt, hur djupt kanten är urringad och armens längd
const WINGS = { bat: [[3.6, 1.1], [2.7, 3.2], [1.2, 4.3], [-.35, 4.4], .2, 1], swift: [[5.3, 2], [3.5, 2.7], [1.6, 2.9], [-.2, 2.9], .16, 1.04], broad: [[3.7, .3], [3.5, 3.3], [1.8, 5.1], [-.4, 5.3], .13, 1], ragged: [[4.1, 1.2], [2.9, 3.7], [1.2, 5], [-.4, 4.7], .46, 1], round: [[3.1, -.3], [3.7, 2.3], [2.3, 4.5], [0, 5], .02, .96] };
const SNOUTK = { classic: [.74, 1], long: [.9, .93], short: [.62, 1.08], beak: [.78, .94] };
// skissernas färger: lite ljusare och jordigare hud, varmt ljus genom vingens kant
function kitPal(p) { const h = {}, up = (q, s, l, a) => { const c = C(q); c.getHSL(h); return '#' + c.setHSL(h.h, h.s * s, Math.min(.92, h.l * l + a)).getHexString(); }, mx = (a, b, k) => '#' + C(a).lerp(C(b), k).getHexString(), main = up(p.main, .76, 1.46, .02), wing = up(p.wing, .8, 1.62, .025);
  return { ...p, k0: 1, neck: p.neck * 1.36, tailLen: p.tailLen * 1.27, leg: p.leg * 1.06, main, back: up(p.back, .82, 1.4, .015), mark: up(p.mark, .85, 1.2, .01), wing, wingEdge: p.glow ? p.wingEdge : mx(wing, p.belly, .58), belly: mx(mx(p.belly, '#d9983f', .22), main, .16), horn: mx(p.horn, '#4a3a26', .62) }; }
const SNOUT = { classic: [1, 1], long: [1.2, .86], short: [.8, 1.14], beak: [1.04, .9] };
// Muskel: smal nertill, bukig upptill, avrundad i ändarna
const muscle = n => { const g = new THREE.LatheGeometry([[0, -.5], [.42, -.49], [.55, -.4], [.6, -.2], [.82, .08], [1, .26], [.94, .4], [.6, .49], [0, .5]].map(([x, y]) => new THREE.Vector2(x, y)), n); return g; };

function hornsOf(p, lod) { // allt som sitter på skallen och växer med nivån
  const hs = [], horn = Kit.ready() ? (pts, r, a) => segHorn(pts, r, a) : hornOld, hr = p.horn, K = p.kind, tip = K === 'ember' ? '#ff9a2e' : '#ffffff', kit = Kit.ready(), a = lod ? 6 : 10, b = lod ? 8 : 18, h = (pts, r, t = tip) => hs.push([kit ? segHorn(pts, r * (r > .12 ? 1.12 : 1.05), hr, 6, lod ? 4 : r > .12 ? 9 : 5) : hornOld(pts, r, hr, t, a, b), hr]);
  // krona av svepta taggar som alla drakar har, längre ju äldre de blir
  if (!lod && !kit) for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const a = i / 5, x0 = .14 + a * .4, y0 = .5 - a * a * .5, l = (.85 + Math.sin(i * 2.3) * .16) * (1 - a * .3); h([[s * x0, y0, -.42], [s * (x0 + .1 + a * .16), y0 + .16 - a * .1, -.42 - l * .5], [s * (x0 + .14 + a * .3), y0 + .16 - a * .26, -.42 - l]], .085, hr); }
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
  return kit ? cat(hs) : merge(hs);
}
function tailOf(p) {
  const kit = Kit.ready(), hr = p.horn, h = (pts, r) => [kit ? segHorn(pts, r * 1.2, hr, 6, 4, .7) : hornOld(pts, r, hr, '#ffffff', 7, 8), hr], horn = kit ? (pts, r, a) => segHorn(pts, r, a) : hornOld, out = [];
  // en kort rad fjälltaggar längst ut på alla, sedan spets efter gen
  for (let i = 0; i < 3; i++) out.push(h([[0, .06, 1.1 - i * .5], [0, .3 - i * .05, .85 - i * .5], [0, .42 - i * .07, .4 - i * .5]], .07));
  if (p.tail === 'whip') out.push([horn([[0, 0, .3], [.05, .03, -1], [-.06, .02, -2.4], [.04, 0, -3.8]], .1, p.back, hr, 7, 16), p.back]);
  if (p.tail === 'spade') out.push([new THREE.OctahedronGeometry(1, 0).scale(Kit.ready() ? .26 : .42, .1, 1.5), p.back, 0, 0, -.9], [new THREE.OctahedronGeometry(1, 0).scale(.1, .16, 1.6), hr, 0, 0, -.95]);
  if (p.tail === 'scythe') out.push(h([[0, 0, .3], [0, -.12, -.7], [0, .12, -1.7], [0, .85, -2.4]], .17), h([[0, 0, 0], [0, .4, -.4], [0, 1, -.65]], .1));
  if (p.tail === 'thorns') for (const s of [1, -1]) for (let i = 0; i < 3; i++) out.push(h([[0, 0, .7 - i * .5], [s * .34, .1, .35 - i * .55], [s * .52, .2, -.35 - i * .6]], .1));
  if (p.tail === 'fork') for (const s of [1, -1]) out.push([horn([[0, 0, .3], [s * .4, .05, -.6], [s * .95, .1, -1.3], [s * .85, .2, -2.3]], .16, p.main, hr, 7, 12), p.main], [new THREE.OctahedronGeometry(.35, 0).scale(.8, .25, 1.5), hr, s * .82, .22, -2.4]);
  return kit ? cat(out) : merge(out);
}

export class Dragon {
  constructor(scene, pal, lod = 0) {
    this.pal = pal; this.scene = scene; const T = textures(), kit0 = Kit.ready() && Kit.scales, p = pal = this.pal = kit0 && !pal.k0 ? kitPal(pal) : pal, kit = this.kit = Kit.ready() && !!Kit.scales, join = kit ? cat : merge, horn = kit ? (pts, r, a) => segHorn(pts, r, a, a === '#e9dcc0' ? 5 : 6, a === '#e9dcc0' ? 1 : 4) : hornOld;
    this.N = lod ? 24 : 58; this.R = lod ? 8 : 24; const N = this.N, R = this.R;
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.root.rotation.order = this.body.rotation.order = 'YXZ'; scene.add(this.root);
    // ljus kant runt siluetten, och studsljus från marken så att undersidan inte blir svart
    const metal = p.finish === 'metal', pearl = p.finish === 'pearl', key = 'rim' + (pearl ? 'P' : '');
    const rim = (m, thin) => { m.customProgramCacheKey = () => key + (thin ? 'W' : '') + (m.userData.steel ? 'S' : '') + (m.userData.kit ? 'K' : ''); m.onBeforeCompile = s => { if (m.userData.kit) { s.vertexShader = 'attribute float flat1;varying float vFl;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFl=flat1;'); s.fragmentShader = 'varying float vFl;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb*=mix(texture2D(map,vMapUv).rgb*1.75,vec3(1.25),vFl);').replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale*(1.-vFl);')); }
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `vec3 vn3=normalize(normal),wn=inverseTransformDirection(vn3,viewMatrix);float fr=1.-saturate(dot(normalize(vViewPosition),vn3)),rm=pow(fr,3.);
      ${thin ? 'outgoingLight+=diffuseColor.rgb*smoothstep(.15,-.75,wn.y)*.55;' : 'outgoingLight+=diffuseColor.rgb*(rm*.75+smoothstep(.1,-.9,wn.y)*.34)+vec3(1.,.8,.55)*rm*.1;'}
      ${pearl && !m.userData.steel ? 'outgoingLight+=(.5+.5*cos(6.283*(fr*1.1+vec3(0.,.33,.67))))*(.015+fr*.09);' : ''}\n#include <opaque_fragment>`); }; return m; };
    const surf = { roughness: metal ? .3 : p.finish === 'matte' ? .78 : pearl ? .34 : .5, metalness: metal ? .5 : .06 };
    const mat = this.mat = rim(new THREE.MeshStandardMaterial({ userData: { kit }, vertexColors: true, map: T.scale, normalMap: T.scaleN, normalScale: new THREE.Vector2(1.15, 1.15), ...surf }));
    const plain = this.plain = kit ? mat : rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }));
    this.wingTex = skinOf(p, lod); const wingMat = this.wingMat = rim(new THREE.MeshStandardMaterial({ map: this.wingTex, alphaTest: .5, normalMap: T.veinN, normalScale: new THREE.Vector2(.7, .7), side: THREE.DoubleSide, roughness: metal ? .45 : .62, emissive: '#fff', emissiveMap: this.wingTex, emissiveIntensity: p.glow ? .75 : .1 }), 1);
    const put = (geo, m, to = this.body) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.castShadow = true; to.add(o); return o; };
    const back = C(p.back), main = C(p.main), belly = C(p.belly), mark = C(p.mark), c = C('#fff'), shade = up => { c.copy(main); if (up > .25) c.lerp(back, smooth(.3, .98, up) * .85); if (up < -.55) c.lerp(belly, smooth(-.55, -.7, up)); return c; };
    const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); };
    const spots = (z, a) => { let m = 9; const X = z * 1.5, Y = a * 1.9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const q = Math.floor(X) + i, w = Math.floor(Y) + j; m = Math.min(m, Math.hypot(q + hash(q, w) - X, w + hash(w, q) - Y)); } return smooth(.46, .3, m); };
    const paint = (z, a) => { const up = Math.cos(a); shade(up); const side = smooth(-.6, -.35, up); let k = 0; // mönstret längs kroppen
      if (p.pattern === 'stripes') k = smooth(.25, .6, Math.sin(z * 3 + Math.abs(a) * 1.1)) * smooth(-.5, .1, up); if (p.pattern === 'spots') k = spots(z, a) * side; if (p.pattern === 'saddle') k = smooth(.15, .5, up + Math.sin(z * 2.4) * .12) * smooth(-4.5, -3.4, z) * smooth(2.6, 1.6, z);
      if (p.pattern === 'bands') k = smooth(-.1, .25, Math.sin(z * 1.35 + .5)) * side; if (p.pattern === 'mask') k = Math.max(smooth(2.3, 3.6, z), smooth(-4.4, -6, z)) * side; if (p.pattern === 'fade') k = smooth(2.5, -6.5, z) * side; return c.lerp(mark, k * .85); };
    // kropp
    const g = this.skin = new THREE.BufferGeometry(), n = N * (R + 1), col = [], uv = [], idx = []; this.z = Array.from({ length: N }, (_, i) => 4.9 - i * (13.6 / (N - 1))); { let l = 0; this.len = this.z.map((z, i) => i ? l -= 13.6 / (N - 1) * (z < -2.4 ? p.tailLen : z > .8 ? p.neck : 1) / (3.1 * Math.max(.32, radius(z, profK)) * p.bulk) : 0); }
    for (let i = 0; i < N; i++) for (let j = 0; j <= R; j++) { paint(this.z[i], (j > R / 2 ? j - R : j) / R * 6.28318); const k = .94 + .12 * Math.sin(i * 1.3) * Math.sin(j * 1.7); col.push(c.r * k, c.g * k, c.b * k); uv.push(j / R, kit ? this.len[i] : i / N * 13); }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (kit) g.setAttribute('flat1', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setIndex(idx); put(g, mat); this.spine = Array.from({ length: N }, () => V(0, 0, 0));
    this.ring = this.z.map(z => { const t = bump(z, .1, 2.6), r = radius(z, kit ? profK : prof) * (1 + (p.bulk - 1) * (.35 + t * .9)); return { r, w: r * (1 + bump(z, 1.1, .9) * (kit ? .24 : .1) + (kit ? bump(z, -1.8, .7) * .1 : 0)), low: 1.04 + bump(z, .8, 1.1) * .16 - bump(z, -1.9, .7) * .16, top: 1.14 + bump(z, .9, .7) * .06 }; });
    this.at = z => clamp(Math.round((4.9 - z) / 13.6 * (N - 1)), 0, N - 1);
    // huvud: skalle, nos, bryn, ögon, käke, tänder. Nosen sträcks eller trycks ihop efter genen
    const H = this.head = new THREE.Group(); this.body.add(H); const rg = lod ? 10 : 18, [sl, sw] = (kit ? SNOUTK : SNOUT)[p.snout], beak = p.snout === 'beak'; this.sl = sl;
    const warp = (g, off = 0) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getZ(i) + off; if (z > .3) { a.setX(i, a.getX(i) * (1 + (sw - 1) * smooth(.3, .9, z))); a.setZ(i, .3 + (z - .3) * sl - off); if (beak) a.setY(i, a.getY(i) - smooth(.8, 1.6, z) * (off ? .04 : .16)); } } a.needsUpdate = true; if (!kit) g.computeVertexNormals(); return g; };
    const mz = p.pattern === 'mask' || p.pattern === 'fade' && 0;
    if (kit) put(warp(piece('dhead' + (lod ? '_' : ''), p, p.pattern === 'mask' ? '#' + C(p.main).lerp(mark, .8).getHexString() : 0)), mat, H);
    else put(warp(loft([[-.8, .02, .02, .02], [-.74, .02, .4, .38], [-.4, .1, .57, .46, .9], [0, .15, .62, .46, .75], [.35, .13, .55, .39, .65], [.75, .05, .42, .29, .6], [1.25, 0, .35, .23, .6], [1.75, -.01, .34, .22, .65], [2.1, -.03, .29, .19, .7], [2.3, -.06, .17, .11, .8], [2.36, -.08, .02, .02]], rg, (u, k) => { shade(Math.max(u, -.4)); if (mz) c.lerp(mark, .85); if (beak) c.lerp(C(p.horn), smooth(.72, .95, k)); return c; }, [1, 3])), mat, H);
    const parts = [], bc = '#' + C(p.main).lerp(C(p.horn), .22).getHexString(), hr = p.horn;
    for (const s of [1, -1]) {
      // tungt bryn som skuggar ögat, åsar längs nosen, näsborrar
      if (!kit) { parts.push([loft([[-.45, .04, .01, .01], [-.2, .08, .17, .13], [.25, .03, .2, .13], [.62, -.09, .11, .08], [.85, -.14, .02, .02]], 8, () => back), bc, s * .4, .47, .12, .16, s * -.2, s * -.25]);
      for (let i = 0; i < 4; i++) parts.push([horn([[s * (.47 - i * .02), .52 - i * .06, .28 - i * .16 + .1], [s * (.56 - i * .01), .68 - i * .05, .06 - i * .17], [s * (.6 + i * .01), .76 - i * .06, -.2 - i * .19]], .07, hr, '#ffffff', 6, 6), hr]);
      for (let i = 0; i < 5; i++) parts.push([new THREE.OctahedronGeometry(.075 - i * .006, 0).scale(.8, 1.1, 1.9), bc, s * (.2 - i * .012), .32 - i * .032, .75 + i * .26]);
      parts.push([ball(.1, 1).scale(1, .8, 1.3), bc, s * .15, .15, 2.02], [ball(.05, 1), '#0d0808', s * .2, .17, 2.1]); }
      // tänder: oftast helt dolda när käken är stängd, annars några huggtänder eller ett helt krokodilgap
      for (let i = 0; i < 10; i++) { const out = p.teeth === 'jagged' || p.teeth === 'fangs' && (i === 6 || i === 8), q = out ? 1 : .7 - i * .025, z = .42 + i * .19 + (i % 3) * .025, l = out ? p.teeth === 'fangs' ? .34 : [.1, .2, .13, .24, .12, .17, .33, .14, .4, .2][i] * (kit ? .8 : 1) : [.14, .2, .16, .2, .15, .16, .17, .13, .14, .1][i], y = kit ? out ? -.17 : -.13 : out ? -.1 : -.05, x0 = kit && out ? 1.04 : 1; parts.push([horn([[s * x0 * (.42 - i * .018) * q, y, z], [s * (.44 - i * .018) * q, y - .02 - l * .55, z + .03], [s * (.42 - i * .018) * q, y - .02 - l, z - .05]], .045 + l * .07, '#e9dcc0', '#fff8e8', 5, 4), '#fff']); }
      // kindtaggar som pekar bakåt
      if (!kit) for (let i = 0; i < 4; i++) { const y = .05 - i * .13, l = .5 + (i % 2) * .25; parts.push([horn([[s * (.56 - i * .05), y, -.25 + i * .12], [s * (.76 - i * .04), y - .05, -.4 - l * .4 + i * .12], [s * (.84 - i * .04), y, -.45 - l + i * .12]], .08, hr, '#ffffff', 6, 6), hr]); }
      if (!kit && (p.frill === 'none' || p.frill === 'whiskers')) for (let i = 0; i < 3; i++) parts.push([horn([[s * .42, -.02 - i * .12, -.2 - i * .06], [s * .72, .02 - i * .16, -.55], [s * .86, .1 - i * .14, -.95 + i * .12]], .1 - i * .018, hr, '#ffffff', 6, 6), hr]);
      if (p.frill === 'fan') { const A = Array.from({ length: 6 }, (_, i) => { const a = -.7 + i * .42; return [s * (.42 + Math.cos(a) * 1.05), .1 + Math.sin(a) * 1.15, -.75 - Math.cos(a) * .35]; }); for (const q of A) parts.push([horn([[s * .42, .1, -.25], q.map((v, i) => (v + [s * .42, .1, -.25][i]) / 2 + (i === 2 ? .08 : 0)), q], .06, hr, hr, 5, 5), hr]); const v = []; for (let i = 0; i < 5; i++) { const a = A[i], b = A[i + 1], m = a.map((q, k) => (q + b[k]) / 2 * .88 + [s * .42, .1, -.25][k] * .12); v.push(s * .42, .1, -.25, ...a, ...m, s * .42, .1, -.25, ...m, ...b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); parts.push([g, `${p.mark}|${p.wing}`]); }
      if (p.frill === 'whiskers') for (let i = 0; i < 2; i++) parts.push([horn([[s * .5, -.1 - i * .14, .1 + i * .3], [s * (.95 - i * .1), -.3 - i * .12, -.3 + i * .2], [s * (1.05 - i * .1), -.1 - i * .14, -1.25 + i * .3]], .11, hr, '#ffffff', 7, 10), hr]);
    }
    if (p.horns === 'nose') parts.push([horn([[0, .15, 1.75], [0, .6, 1.95], [0, 1.15, 1.72]], .19, hr, '#ffffff', 9, 12), hr], [horn([[0, .2, 1.25], [0, .5, 1.3], [0, .75, 1.15]], .12, hr, '#ffffff', 8, 8), hr]);
    if (beak) parts.push([horn([[0, .02, 2.05], [0, -.08, 2.38], [0, -.42, 2.36]], .16, hr, hr, 9, 8), hr]);
    put(warp(join(parts)), plain, H);
    const eyeM = this.eyeM = new THREE.MeshBasicMaterial({ color: p.eye }), pup = new THREE.MeshBasicMaterial({ color: '#140a08' }); for (const s of [1, -1]) { const e = new THREE.Mesh(ball(kit ? .14 : .105, 2), eyeM), u = new THREE.Mesh(ball(.05, 1), pup); e.position.set(s * (kit ? .49 : .5), kit ? .2 : .27, kit ? .53 : .42); (this.eyes ??= []).push(e); e.scale.set(.7, .72, 1.25); u.position.set(s * (kit ? .112 : .075), 0, .03); u.scale.set(.6, 2, .32); e.add(u); H.add(e); }
    this.jaw = new THREE.Group(); this.jaw.position.set(0, -.14, .05); H.add(this.jaw);
    const jh = { slim: 1, heavy: 1.5, chin: 1.12 }[p.jaw], jw = p.jaw === 'heavy' ? 1.1 : 1, ch = p.jaw === 'chin' ? .1 : 0;
    if (kit) { const g = piece('djaw' + (lod ? '_' : ''), p), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), z = a.getZ(i); a.setX(i, a.getX(i) * jw); if (y < 0) a.setY(i, y * jh * (1 + ch * 5 * smooth(1.3, 1.8, z))); if (ch) a.setZ(i, z + .16 * smooth(1.3, 1.9, z)); } put(warp(g, .05), mat, this.jaw); }
    else put(warp(loft([[-.3, .02, .42, .12], [.15, -.05, .47, .17, .8], [.75, -.05, .34, .14, .75], [1.4, -.03, .27, .11 + ch * .3, .75], [1.95, -.02 - ch * .3, .22 + ch * .3, .1 + ch * .7, .8], [2.16 + ch, 0, .02, .02]].map(([z, y, w, h, k]) => [z, y - h * (jh - 1), w * (w > .1 ? jw : 1), h * jh, k]), rg, (u, k) => u > .2 ? c.set('#6b1a22') : (c.copy(main).lerp(belly, .35), c), [1, 2]), .05), mat, this.jaw);
    const beard = (p.frill === 'beard' ? [0, 1, 2, 3, 4] : kit ? [] : [0, 2, 4]).flatMap(i => (i ? [1, -1] : [0]).map(s => { const l = p.frill === 'beard' ? .72 - i * .08 : .26 + i * .05; return [horn([[s * .075 * i, -.1, 1.75 - i * .32], [s * .1 * i, -.1 - l * .5, 1.6 - i * .32], [s * .12 * i, -.12 - l * .75, 1.6 - i * .32 - l * .55]], .08, hr, '#ffffff', 6, 6), hr]; }));
    put(warp(join([...(kit ? [] : [[loft([[.1, .1, .12, .04], [1, .13, .14, .04], [1.7, .17, .02, .02]], 8, () => C('#a83444')), '#a83444']]), ...[1, -1].flatMap(s => [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const out = p.teeth === 'jagged' || p.teeth === 'under' && (i === 5 || i === 7), l = out ? p.teeth === 'under' ? .3 - (i === 5) * .06 : [.12, .2, .13, .24, .15, .18, .34, .2][i] : [.12, .17, .13, .18, .14, .16, .2, .15][i]; return [cone(.035 + l * .06, l, 5), '#efe2c4', s * (.37 - i * .022) * (out ? p.teeth === 'under' ? 1.24 : 1 : .62 - i * .02), .04 + l * .5, .4 + i * .21]; })), ...beard]), .05), plain, this.jaw);
    this.horns = put(hornsOf(p, lod), plain, H); this.tip = put(tailOf(p), plain);
    // smitt pansar: bringa, sedan hjälm och halskrage, sist ryggplåt och axelskydd
    if (p.armor && (!lod || p.kin)) {
      const T3 = p.armor, am = this.armM = rim(new THREE.MeshStandardMaterial({ userData: { steel: 1 }, map: steel(), color: '#ffffff', roughness: .38, metalness: .25, side: THREE.DoubleSide }));
      const on = (i, j) => { const z = this.z[i], u = Math.cos(j / R * 6.28318); return z < 2.45 && z > -.7 && u < .2 || T3 > 1 && z < 4.5 && z > 2.2 && u > -.2 || T3 > 2 && z <= 2.3 && z > -3 && u > .1; };
      // varje plåt är en egen remsa som ligger omlott med nästa
      const m = [], ix = [], tx = []; for (let b = 1; b < N - 4; b += 3) for (let j = 0; j < R; j++) { const J = (j + 1) % R; if (!on(b, j) || !on(b, J) || !on(b + 3, j) || !on(b + 3, J)) continue; const o = m.length; for (let q = 0; q < 4; q++) for (const e of [j, j + 1]) { m.push([((b + q) * (R + 1) + e) * 3, .04 + q * .045]); tx.push(e / 4, 1 - q / 3); } for (let q = 0; q < 3; q++) { const a = o + q * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const g = this.mail = new THREE.BufferGeometry(); this.mailV = m; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m.length * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(m.length * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tx, 2)); g.setIndex(ix); put(g, am);
      if (T3 > 1) { // hjälm: tre omlottliggande plåtar över hjässa och nos, med taggkam
        const sec = [[-.8, .06, .62, .5, 1.25], [-.35, .12, .8, .64, 1.2], [.1, .16, .82, .66, 1], [.55, .1, .7, .56, .85], [1.05, .03, .56, .42, .8], [1.55, 0, .47, .35, .8], [2, -.03, .4, .3, .75]], pos = [], uv = [], id = [], K = 10;
        for (const [f, t] of [[4, 6], [2, 4], [0, 2]]) { const o = pos.length / 3; for (let i = f; i <= t; i++) { const [z, y0, w0, h0, A] = sec[i], q = (t - i) * .03, y = y0 + (kit ? .08 : 0), w = w0 * (kit ? 1.1 : 1), h = h0 * (kit ? 1.16 : 1); for (let j = 0; j <= K; j++) { const a = (j / K * 2 - 1) * A; pos.push(Math.sin(a) * (w + q), y + Math.cos(a) * (h + q), z); uv.push(j / K * 2, (i - f) / (t - f)); if (i < t && j < K) { const v = o + (i - f) * (K + 1) + j; id.push(v, v + K + 1, v + 1, v + 1, v + K + 1, v + K + 2); } } } }
        const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hg.setIndex(id); hg.computeVertexNormals(); put(warp(hg), am, H);
        put(warp(join([0, 1, 2, 3, 4].map(i => [horn([[0, .76 - i * .11, -.1 + i * .36], [0, 1.08 - i * .14, -.34 + i * .36], [0, 1.2 - i * .16, -.8 + i * .36]], .13 - i * .013, '#a9752c', '#f0d08a', 7, 7), '#a9752c']))), plain, H);
      }
      if (T3 > 2) for (const s of [1, -1]) put(join([[ball(.62, 2).scale(.62, .8, 1), '#565b65', 0, 0, 0], [ball(.66, 2).scale(.5, .3, 1.02), '#c08a34', 0, -.28, 0], ...[0, 1, 2].map(i => [horn([[s * .2, .25, .35 - i * .35], [s * .6, .55, .3 - i * .4], [s * .8, 1, .05 - i * .45]], .12, '#8c9098', '#f4f0e4', 7, 7), '#8c9098'])]), plain).position.set(s * .8 * p.bulk, .62, 1.1);
    }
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
    const kg = (g, n) => { const o = new THREE.InstancedMesh(g, mat, n); o.frustumCulled = false; o.castShadow = true; this.body.add(o); return o; }, e = lod ? '_' : '';
    this.sticks = im(ms, 44, limb, 1); this.joints = im(bs, 28, limb, 1); this.claws = kit ? kg(cat([[segHorn([[0, -.5, 0], [0, .05, .22], [0, .5, -.12]], .5, hr, 6, 3)]]), 22) : im(cone(1, 1, 7), 22, hr); if (kit) { this.legs = ['dupper', 'dlower', 'dfoot'].map(q => kg(piece(q + e, p, limb), 4)); this.tuck = 0; }
    const S = { spikes: cone(1, 2, 5), plates: new THREE.OctahedronGeometry(1, 0), mane: cone(1, 2, 5), smooth: new THREE.OctahedronGeometry(1, 0), sail: cone(1, 2, 6) }[p.crest]; const blade = [[0, -1, 0], [0, .1, .12], [0, 1, -.6]]; this.spikes = kit && p.crest !== 'smooth' ? kg(cat([p.crest === 'plates' ? [new THREE.OctahedronGeometry(1, 0), hr] : [segHorn(blade, 1, p.crest === 'mane' ? p.mark : hr, 5, 2), hr]]), 60) : im(S, 60, p.crest === 'mane' ? p.mark : hr);
    // enkel skugga för låg grafik
    this.shadow = new THREE.Group(); this.shadow.rotation.order = 'YXZ'; const sm = new THREE.MeshBasicMaterial({ color: '#0d1a22', transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -60 });
    for (const q of [g, this.wings[0].geo, this.wings[1].geo]) { const o = new THREE.Mesh(q, sm); o.frustumCulled = false; this.shadow.add(o); } scene.add(this.shadow);
    this.lod = lod; this.ph = 0; this.lag = 0; this.lag2 = 0; this.jawA = 0; this.fold = 0; this.gnd = 0; this.bank = 0; this.scale = 1; this.pitch = 0; this.mouth = V(0, 0, 0); this.flapped = false; this.wk = 0; this.load = 0; this.carry = 0; this.grip = V(0, 0, 0); this.gripQ = new THREE.Quaternion();
  }
  // a är den smala änden, b den tjocka
  bone(i, a, b, r, long = 1.06) { this.sticks.setMatrixAt(i, M.compose(P.addVectors(a, b).multiplyScalar(.5), Q.setFromUnitVectors(UP, Z.subVectors(b, a).normalize()), Z.set(r, a.distanceTo(b) * long, r))); }
  joint(i, a, x, y, z) { this.joints.setMatrixAt(i, M.compose(a, Q.identity(), Z.set(x, y, z))); }
  update(d, dt, ground, t, blob) {
    const yg = d.young || 0, G0 = this.pal, G = this.gene ??= Object.create(G0); G.neck = G0.neck * (1 - (this.kit ? .36 : .24) * yg); G.tailLen = G0.tailLen * (1 - .2 * yg); G.head = G0.head * (1 + (this.kit ? .7 : .42) * yg); G.hornSize = G0.hornSize * (1 - .5 * yg); G.crestSize = G0.crestSize * (1 - .4 * yg); G.span = G0.span * (1 - (this.kit ? .3 : .16) * yg); G.leg = G0.leg * (this.kit ? 1 - .2 * yg + .7 * yg * (1 - yg) : 1 - .1 * yg); const k = Math.min(1, dt * 6), dead = d.dead > 0, dive = d.dive > 0 ? 1 : 0, land = d.landed || d.ground ? 1 : 0, walk = d.ground && !d.landed ? Math.min(1, d.speed / 3) : 0; this.wk += dt * (d.speed || 0) * 1.1 / this.scale;
    this.scale += ((d.body ?? d.scale) - this.scale) * Math.min(1, dt * 2.5); const turn = d.turn || 0, sp = clamp((d.speed || 0) / 20, 0, 1.6);
    this.fold += ((dive ? .75 : land ? .62 : dead ? .5 : 0) - this.fold) * k;
    this.gnd += (land - this.gnd) * Math.min(1, dt * 5); const old = this.ph; this.ph += dt * (land ? 1.2 : dive ? 0 : 5.2 - sp * 1.6); this.flapped = Math.floor(old / 6.283) !== Math.floor(this.ph / 6.283) && !land;
    this.lag += (turn - this.lag) * Math.min(1, dt * 5); this.lag2 += (this.lag - this.lag2) * Math.min(1, dt * 3.5);
    this.bank += (-turn * .32 * Math.min(1, .3 + sp) - this.bank) * k; this.pitch += ((dive ? (d.dive > .55 ? .55 : -.25) : dead ? .7 : .05 + (land ? 0 : (1 - Math.min(1, sp)) * -.3)) - this.pitch) * k;
    const s = this.scale, bob = Math.sin(this.ph + 2.2) * .28 * (1 - this.fold);
    this.root.position.set(d.x, d.y + bob * s, d.z); this.root.rotation.y = d.yaw; this.body.scale.setScalar(s); if (this.kit) { this.body.position.y = this.gnd * (1.02 + (this.pal.leg - 1) * 2.4) * s - (d.landed ? this.gnd * Math.max(0, .75 - .5 * s) : 0); for (const e of this.eyes) e.scale.set(.75, .72, 1.15).multiplyScalar(1 + .75 * yg); } this.body.rotation.set(this.pitch, 0, this.bank + (dead ? t * 3 : 0));
    // kropp
    const pos = this.skin.attributes.position.array, nor = this.skin.attributes.normal.array, sp3 = this.spine, N = this.N, R = this.R, br = 1 + Math.sin(t * 1.7) * .018, ring = this.ring, TQ = this.kit ? 1.4 : 1;
    for (let i = 0; i < N; i++) {
      const z = this.z[i], f = Math.max(0, z - .8) * G.neck, b = Math.max(0, -z - .8) * (z < -2.4 ? 1 + (G.tailLen - 1) * smooth(-2.4, -5, z) : 1), p = sp3[i], F = Math.min(f, 6);
      p.x = f * f * (d.aim || 0) * .16 / G.neck + f * f * this.lag * .03 + b * b * this.lag2 * .045 + Math.sin(t * 1.9 - b * .55) * b * .09 + (this.kit ? this.gnd * b * b * .035 : 0); p.y = F * .42 - F * F * .035 + Math.sin(this.ph - b * .5 - .6) * b * .07 - b * .05 - land * b * .08 + (this.kit ? this.gnd * (F * .58 - F * F * .035 - b * .05 - .012 * b * b) : land * f * .25); p.z = (z > .8 ? .8 * TQ + f : z < -.8 ? -.8 * TQ - b : z * TQ) - f * f * Math.abs(d.aim || 0) * .05 - (this.kit ? this.gnd * f * f * .042 : 0);
    }
    for (let i = 0; i < N; i++) {
      const z = this.z[i], p = sp3[i], e = ring[i], r = e.r * (z > -2 && z < 2 ? br : 1), A = ring[Math.max(0, i - 1)], B = ring[Math.min(N - 1, i + 1)], q = sp3[Math.max(0, i - 1)], w = sp3[Math.min(N - 1, i + 1)], dz = q.z - w.z || 1, dr = (A.r - B.r) / dz, sl = (q.y - w.y) / dz, sx = (q.x - w.x) / dz;
      for (let j = 0; j <= R; j++) { const a = j / R * 6.28318, sa = Math.sin(a), ca = Math.cos(a), o = (i * (R + 1) + j) * 3, oy = ca * r * (ca > 0 ? e.top : e.low), ox = sa * r * e.w / e.r; pos[o] = p.x + ox; pos[o + 1] = p.y + oy; pos[o + 2] = p.z - oy * sl * .8 - ox * sx * .8; const nz = -dr - ca * sl - sa * sx, l = Math.hypot(sa, ca, nz); nor[o] = sa / l; nor[o + 1] = ca / l; nor[o + 2] = nz / l; }
    }
    this.skin.attributes.position.needsUpdate = this.skin.attributes.normal.needsUpdate = true;
if (this.mail) { const a = this.mail.attributes.position.array, b = this.mail.attributes.normal.array; this.mailV.forEach(([k, o], i) => { for (let q = 0; q < 3; q++) { a[i * 3 + q] = pos[k + q] + nor[k + q] * o; b[i * 3 + q] = nor[k + q]; } }); this.mail.attributes.position.needsUpdate = this.mail.attributes.normal.needsUpdate = true; }
    this.jawA += ((d.firing ? .62 : Math.max(0, Math.sin(t * .9) - .4) * .12) - this.jawA) * Math.min(1, dt * 14); this.jaw.rotation.x = this.jawA;
    this.head.position.copy(sp3[0]); if (this.kit) this.head.scale.set(1, 1 + .1 * yg, 1 - .3 * yg).multiplyScalar(G.head * 1.1); else this.head.scale.setScalar(G.head); this.head.rotation.set(d.firing ? .3 : .12, (d.aim || 0) * .95 + this.lag * .15, -this.bank * .5);
    const big = clamp(((d.level || 1) - 1) / 9, 0, 1.3); this.horns.scale.setScalar((.5 + big * .5) * G.hornSize); this.tip.position.copy(sp3[N - 1]).add(P.set(0, 0, .25)); this.tip.scale.setScalar((.55 + big * .3)); this.tip.rotation.set(0, this.lag2 * .3, 0);
    // rygg: taggar, plåtar, man eller segel
    const cr = G.crest, cs = G.crestSize, back = (k, z0, z1) => { const v = (4.9 - (z0 + (z1 - z0) * k)) / 13.6 * (N - 1), i = clamp(v | 0, 0, N - 2); this._r = ring[i].r + (ring[i + 1].r - ring[i].r) * (v - i); return P.copy(sp3[i]).lerp(sp3[i + 1], v - i); };
    let n = Math.round(22 + big * 12); if (this.kit && cr === 'spikes') n = Math.round(18 + big * 8); if (cr === 'plates') n = Math.round(16 + big * 10); if (cr === 'mane') n = this.lod ? 20 : 54; if (cr === 'smooth') n = 30; if (cr === 'sail') n = 11;
    for (let i = 0; i < n; i++) { const u = i / (n - 1), p = cr === 'mane' ? back(u, 4.6, -1.8) : cr === 'sail' ? back(u, 4.5, 2.6) : back(u, 4.4, -8), r = this._r, m = Math.sin(clamp(u * 1.15, 0, 1) * 3.14159);
      if (cr === 'plates') { const h = (.2 + big * .24) * (.45 + m * 1.1) * cs, side = i % 2 ? 1 : -1; this.spikes.setMatrixAt(i, M.compose(P.set(p.x + side * r * .24, p.y + r * 1.08 + h * .55, p.z), Q.setFromEuler(E.set(-.75, 0, side * -.35)), Z.set(.06, h * 1.25, h * .6))); }
      else if (cr === 'mane') { const h = (.32 + big * .3) * (.5 + r * .55) * cs, side = (i % 3 - 1); this.spikes.setMatrixAt(i, M.compose(P.set(p.x + side * r * .42, p.y + r * (1.12 - Math.abs(side) * .16) + h * .3, p.z - h * .5), Q.setFromEuler(E.set(-1.05 + Math.sin(t * 2.4 + i) * .07, 0, side * -.55)), Z.set(.1, h, .075))); }
      else if (cr === 'smooth') { const h = (.08 + r * .1) * cs * (i % 2 ? .75 : 1); this.spikes.setMatrixAt(i, M.compose(P.set(p.x, p.y + r * 1.13, p.z), Q.identity(), Z.set(h * .8, h * .6, h * 1.7))); }
      else { const h = (.3 + big * .4) * (.42 + r * .6) * cs * (cr === 'sail' ? .7 : 1) * (i % 3 === 1 ? 1.25 : .85); this.spikes.setMatrixAt(i, M.compose(P.set(p.x, p.y + r * 1.12 + h * .25, p.z - h * .3), Q.setFromEuler(E.set(-1, 0, 0)), this.kit ? Z.set(.1 + r * .07, h * .95, .2 + big * .05 + r * .14) : Z.set(.06 + big * .025, h, .11 + big * .05 + r * .07))); } }
    if (this.kit && cr !== 'mane' && cr !== 'smooth' && !this.lod) for (let i = 0; i < 9; i++) for (const s of [1, -1]) { const p = back(i / 8, 4, -2.2), r = this._r, h = (.2 + big * .18) * (.5 + r * .5) * (1 + .9 * smooth(3, 0, i)); this.spikes.setMatrixAt(n++, M.compose(P.set(p.x + s * (r * .68 + h * .25), p.y + r * .9 + h * .2, p.z - h * .3), Q.setFromEuler(E.set(-.95, 0, s * -.75)), Z.set(.1, h, .15))); }
    this.spikes.count = n; this.spikes.instanceMatrix.needsUpdate = true;
    if (this.sail) { const a = this.sail.attributes.position.array, m = this.sailN; for (let i = 0; i < m; i++) { const u = i / (m - 1), p = back(u, 2.3, -5.6), r = this._r, h = Math.pow(Math.sin(Math.pow(u, .7) * 3.14159), .7) * (.55 + big * .5) * cs * (1 - (i % 4 === 2 ? .2 : 0)); const o = i * 6; a[o] = p.x; a[o + 1] = p.y + r * 1.02; a[o + 2] = p.z; a[o + 3] = p.x + Math.sin(t * 2 - u * 5) * .07 * h; a[o + 4] = p.y + r * 1.02 + h; a[o + 5] = p.z - h * .28; } this.sail.attributes.position.needsUpdate = true; this.sail.computeVertexNormals(); }
    // vingar: S axel, E armbåge, W handled, 3-6 fingertoppar, 7 fästet vid kroppen
    this.carry += ((this.load && !land ? 1 : 0) - this.carry) * Math.min(1, dt * 9); if (this.load) this.lr = Math.min(1.25, this.load / s); const lr = this.lr || .6, gc = this._g ??= V(0, 0, 0); gc.set(0, -.95 * this.pal.bulk ** .5 - lr, -2.05);
    const amp = (land ? .06 : .72 - sp * .16) * (1 - this.fold), a1 = Math.sin(this.ph) * amp + .2 + this.fold * .5, a2 = Math.sin(this.ph - .55) * amp * 1.15 - .02 + this.fold * .1, a3 = Math.sin(this.ph - 1.15) * amp * 1.35 - .08 - this.fold * .25, fo = 1 - this.fold * .62, U = this.U, W = this.W, shape = WINGS[G.wings], cut = shape[4], bk = G.bulk, lk = G.leg; let si = 0, ci = 0, ji = 0; if (this.kit) this.tuck += ((dive ? 1 : 0) - this.tuck) * k;
    for (const w of this.wings) {
      const S = w.s, p = w.p, grow = (1 + big * .18) * G.span, arm = 2.3 * shape[5];
      p[0].set(S * (this.kit ? .56 : .62) * bk, this.kit ? .66 : .5, 1.15); p[1].set(p[0].x + S * Math.cos(a1) * arm * fo * grow, p[0].y + Math.sin(a1) * arm * grow, .75 - this.fold * .8); p[2].set(p[1].x + S * Math.cos(a2) * arm * fo * grow, p[1].y + Math.sin(a2) * arm * grow, (this.kit ? 2.35 : 1.75) - this.fold * 1.2);
      const tip = (i, out, back) => { out *= fo * grow; back = (back + this.fold * out * .9) * grow; p[i].set(p[2].x + S * out * Math.cos(a3), p[2].y + out * Math.sin(a3) - Math.cos(this.ph - .9) * back * .13 * (1 - this.fold), p[2].z - back); }; for (let i = 0; i < 4; i++) tip(3 + i, ...shape[i]); p[7].set(S * .42 * bk, .3, -2.1);
      if (this.gnd > .01 && this.kit) { // på marken: vingarna reses halvt hopfällda över ryggen
        const e = this.gnd, br = Math.sin(t * 1.3) * .06, to = (q, x, y, z) => { q.x += (x - q.x) * e; q.y += (y - q.y) * e; q.z += (z - q.z) * e; }, g = grow;
        to(p[1], S * (.56 * bk + 1.15 * g), 2.2 * g + br, -.1); to(p[2], S * (.56 * bk + 1.9 * g), 4.3 * g + br * 2, 1.1); [[6.7, 1.0, -.9], [6, .3, -2.7], [4.4, .1, -4.1], [2.4, .3, -4.7]].forEach(([x, y, z], i) => to(p[3 + i], S * (.4 * bk + x * g), y + br, z * (.7 + .1 * Math.hypot(...shape[i]))));
      } else if (this.gnd > .01) { // till fots: handleden i marken, fingrarna vikta bakåt längs sidan
        const e = this.gnd, st = this.wk + (S > 0 ? 3.14 : 0), lift = Math.max(0, Math.sin(st)) * walk * .55, go = Math.cos(st) * walk * .75, to = (q, x, y, z) => { q.x += (x - q.x) * e; q.y += (y - q.y) * e; q.z += (z - q.z) * e; };
        to(p[1], S * (1.75 * bk + .1), .95 + lift * .5, -.1 + go * .3); to(p[2], S * (1.7 * bk + .25), -1.42 + lift, 1.55 + go); for (let i = 0; i < 4; i++) to(p[3 + i], S * (1.75 * bk + .5 - i * .12), .95 - i * .42 + lift * .4, -2.9 - (3 - i) * .55 + i * .15 + go * .4);
      }
      const arr = w.geo.attributes.position.array, puff = .3 + Math.cos(this.ph - .4) * .16 * (1 - this.fold), knee = this.kit ? (.34 * (1 - this.fold * .4) + 1.15 * this.gnd) * grow : 0, lift = u => (u < .5 ? u * 2 : 2 - u * 2) * knee; let o = 0;
      for (let q = 0; q < 4; q++) for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) {
        const u = i / U, v = j / W, sv = Math.sin(v * 3.14159); let x, y, z;
        if (q < 3) { const A = p[3 + q], B = p[4 + q], O = p[2], l = u * (1 - cut * sv * u); x = O.x + (A.x + (B.x - A.x) * v - O.x) * l; y = O.y + (A.y + (B.y - A.y) * v - O.y) * l + sv * u * puff * (1 - this.gnd) + lift(l); z = O.z + (A.z + (B.z - A.z) * v - O.z) * l; }
        else { const e = v < .5 ? [p[2], p[1], v * 2] : [p[1], p[0], v * 2 - 1], tx = e[0].x + (e[1].x - e[0].x) * e[2], ty = e[0].y + (e[1].y - e[0].y) * e[2], tz = e[0].z + (e[1].z - e[0].z) * e[2], l = u * (1 - cut * .85 * sv * u); x = tx + (p[6].x + (p[7].x - p[6].x) * v - tx) * l; y = ty + (p[6].y + (p[7].y - p[6].y) * v - ty) * l + sv * Math.sin(u * 2.2) * puff * (1 - this.gnd) + lift(l) * (1 - v); z = tz + (p[6].z + (p[7].z - p[6].z) * v - tz) * l; }
        arr[o++] = x; arr[o++] = y; arr[o++] = z;
      }
      w.geo.attributes.position.needsUpdate = true; w.geo.computeVertexNormals();
      this.bone(si++, p[1], p[0], .42 * bk); this.bone(si++, p[2], p[1], .29 * bk); if (this.kit) for (const i of [3, 4, 5, 6]) { const m = this._m ??= V(0, 0, 0); m.addVectors(p[i], p[2]).multiplyScalar(.5).y += knee; this.bone(si++, m, p[2], .15, 1.02); this.bone(si++, p[i], m, .11, 1.02); this.joint(ji++, m, .13, .13, .13); this.claws.setMatrixAt(ci++, M.compose(P.copy(p[i]).addScaledVector(Z.subVectors(p[i], m).normalize(), .22), Q.setFromUnitVectors(UP, Z), Z.set(.25, .84, .25))); }
      else for (const i of [3, 4, 5, 6]) this.bone(si++, p[i], p[2], .1, 1.01); this.joint(ji++, P.set(S * .58 * bk, .32, 1), .5 * bk, .56, 1); this.joint(ji++, p[1], .2, .2, .2); this.joint(ji++, p[2], .16, .16, .16);
      if (this.kit) this.claws.setMatrixAt(ci++, M.compose(P.copy(p[2]).add(Z.set(S * .05, .22 + this.gnd * .12, .32)), Q.setFromEuler(E.set(.95, 0, S * -.2)), Z.set(.5, 1.45, .5)));
      else for (const o of [0, 1]) this.claws.setMatrixAt(ci++, M.compose(P.copy(p[2]).add(Z.set(o * S * -.16, .14 - this.gnd * .16, .34)), Q.setFromEuler(E.set(1.1 + this.gnd * .7, o * S * -.4, 0)), Z.set(.12, .8 - o * .2, .12)));
      // ben: lår som smälter in i kroppen, vad, fot med tre tår och sporre
      if (this.kit) for (const f of [1, 0]) { // fyra ben: i luften dras de in, vid grepp och dyk sträcks de fram
        const e = this.gnd, g = this.tuck, ph = this.wk * .8 + (S > 0 ? 0 : 3.14) + (f ? 0 : 3.14), up = Math.max(0, Math.sin(ph)) * walk * .5, go = Math.cos(ph) * walk * .6, l = lk * (1 - e * .0), hx = (f ? .84 + .42 * e : .66 + .3 * e) * bk, hz = f ? (this.kit ? 1.7 : 1.4) + .15 * e : -1.9 - .35 * e, w = (a, b, c) => (a + (b - a) * g) * (1 - e) + c * e, sw = Math.sin(t * 1.7 + f * 2 + S) * .05 * (1 - e);
        const hip = (this._h ??= V(0, 0, 0)).set(S * hx, -.18, hz), kn = (this._k ??= V(0, 0, 0)), an = (this._a ??= V(0, 0, 0));
        if (f) { kn.set(S * (hx + w(.3, .3, .72)), -.18 - w(.76, .6, 1.12) * l, hz + w(-.62, .55, -.3) + go * .4); an.set(S * (hx + w(.16, .2, .56)), -.18 - w(1.08 + sw, 1.5, 2.42) * l + up, hz + w(.38, 1.15, .22) + go); }
        else { kn.set(S * (hx + w(.34, .32, .5)), -.18 - w(.66, .85, 1.08) * l, hz + w(-.35, .5, .5) + go * .4); an.set(S * (hx + w(.2, .2, .42)), -.18 - w(1 + sw, 1.8, 2.42) * l + up, hz + w(-1.4, .75, -.18) + go);
          if (this.carry > .01) { const c = this.carry, T = (q, x, y, z) => { q.x += (x - q.x) * c; q.y += (y - q.y) * c; q.z += (z - q.z) * c; }; T(kn, S * (hx * .6 + lr * .85 + .12), gc.y + lr * 1.0 + .1, gc.z + .55); T(an, S * lr * .86, gc.y + lr * .5, gc.z - .1); } }
        if (f && !this.lod) for (let q = 0; q < 3; q++) { const h = (.42 - q * .08) * (.6 + big * .5); this.claws.setMatrixAt(ci++, M.compose(P.copy(kn).lerp(an, .08 + q * .24).add(Z.set(S * .3, .1, -.42 + q * .06)), Q.setFromEuler(E.set(-1.05, 0, S * -.35)), Z.set(.2, h * 1.9, .2))); } // armbågstaggar
        const i = (S > 0 ? 0 : 2) + f, put = (m, a, b, L, r, k) => this.legs[m].setMatrixAt(i, M.compose(P.addVectors(a, b).multiplyScalar(.5), Q.setFromUnitVectors(UP, Z.subVectors(b, a).normalize()), Z.set(r, a.distanceTo(b) / L * k, r)));
        put(0, kn, hip, 1.12, (f ? 1.24 : 1.32) * bk, 1.16); put(1, an, kn, 1.12, 1.32 * bk ** .7, 1.12); this.legs[2].setMatrixAt(i, M.compose(an, Q.setFromEuler(E.set(f ? w(1.15, .5, 0) : w(2.3, .7, 0) + (1.35 - w(2.3, .7, 0)) * this.carry, S * (f ? .22 : .16), f ? 0 : S * -.55 * this.carry, 'YXZ')), Z.setScalar(1.48 * bk ** .5))); E.order = 'XYZ';
      }
      else for (const [z, len, th] of [[-1.25, 1.35, .6]]) {
        const tuck = land ? 0 : dive || d.held ? -.5 : .8, w1 = this.wk + (S > 0 ? 0 : 3.14) + (z > 0 ? 0 : 3.14), hx = z > 0 ? .56 * bk : .46 * bk, hip = V(S * hx, -.22, z), knee = V(S * (hx + .4), -.22 - .62 * lk - (1 - Math.abs(tuck)) * .15, z + (z > 0 ? -.4 : .28) - tuck * .3), foot = V(S * (hx + .34), -.22 - 1.28 * lk - (1 - tuck) * .1 + tuck * .12 + Math.max(0, Math.sin(w1)) * walk * .5, z + .08 - tuck * len + Math.cos(w1) * walk * .7);
        this.bone(si++, knee, hip, th * bk, 1.25); this.bone(si++, foot, knee, .31 * bk, 1.12); this.joint(ji++, hip, th * .95 * bk, th * 1.35, th * 1.55); this.joint(ji++, foot, .23, .17, .3);
        const droop = tuck > 0 ? .3 : 0; for (const o of [-1, 0, 1, 2]) { const bk2 = o === 2, tx = bk2 ? 0 : o * .26, tz = bk2 ? -.4 : .56 - Math.abs(o) * .1, toe = V(foot.x + tx, foot.y - .08 - droop * (bk2 ? 0 : .6), foot.z + tz * (1 - droop * .5)); if (!this.lod) this.bone(si++, toe, foot, bk2 ? .12 : .165, 1.25); if (o < 2) this.claws.setMatrixAt(ci++, M.compose(P.set(toe.x + tx * .25, toe.y - .05 - droop * .1, toe.z + .14), Q.setFromEuler(E.set(1.95 + droop, o * .5, 0)), Z.set(.095, .52, .095))); }
      }
    }
    if (this.legs) for (const m of this.legs) m.instanceMatrix.needsUpdate = true;
    this.sticks.count = si; this.claws.count = Math.min(22, ci); this.joints.count = ji; this.sticks.instanceMatrix.needsUpdate = this.claws.instanceMatrix.needsUpdate = this.joints.instanceMatrix.needsUpdate = true;
    this.root.updateMatrixWorld(true); this.mouth.set(0, -.05, .3 + 1.9 * this.sl).applyMatrix4(this.head.matrixWorld); this.grip.copy(gc).applyMatrix4(this.body.matrixWorld); this.grip.x -= d.x; this.grip.y -= d.y; this.grip.z -= d.z; this.body.getWorldQuaternion(this.gripQ);
    this.shadow.visible = blob && this.root.visible; if (blob) { const g = Math.max(.1, ground(d.x, d.z)), h = d.y - g; this.shadow.position.set(d.x + h * .35, g + .4, d.z + h * .2); this.shadow.rotation.y = d.yaw; this.shadow.scale.set(s, .001, s); }
  }
  remove() { this.scene.remove(this.root, this.shadow); this.wingTex.dispose(); for (const g of [this.root, this.shadow]) g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
  flash(v) { this.mat.emissive.setRGB(v * .4, v * .05, v * .03); }
  set visible(v) { this.root.visible = v; if (!v) this.shadow.visible = false; }
}
