// Sjöormens kropp: ett mjukt fjälligt rör som följer en böljande ryggrad, med taggig ryggfena och stjärtfena.
import * as THREE from 'three';
const N = 64, M = 14, S = M + 5, K = 22; // ringar, hörn runt, hörn per ring med fenor, styrpunkter
// ryggradens form: S-formad hals och tre bukter över ytan; i = styrpunkt, t = tid
export const coil = (i, o, t) => { const k = i / 7, b = 1 - k, q = (i - 7) * .8; if (i < 8) o.set(Math.sin(t * 1.6 + k * 3) * .8 * b, 10.6 * (1 - k * k * k) - 3 * k, 3.6 * b * b * b - 1.7 * Math.sin(k * 6.283)); else o.set(Math.sin(t * 1.2 + q * .5) * 2 * Math.min(1, q), Math.sin(q * 1.05 + t * 1.5 * Math.min(1, q) - .9) * 3.2 - 1.2, -q * 2.4); };
export function serpentBody(img) {
  const g = new THREE.BufferGeometry(), n = N * S, P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2), ix = [], c = new THREE.Color(), pal = ['#2f7a72', '#3f9385', '#cfd3ae', '#1c5552', '#a3c9bd'].map(q => new THREE.Color(q));
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const o = i * S + j, a = j / M * Math.PI * 2, b = Math.cos(a); if (j <= M) c.copy(pal[0]).lerp(pal[b > .55 ? 3 : 1], b > .55 ? .6 : .35 + .35 * Math.sin(i * 1.7 + j)).lerp(pal[2], b < -.55 ? 1 : 0).multiplyScalar(b < -.55 && i % 2 ? .82 : 1); else c.copy(pal[j % 2 ? 3 : 4]); C.set([c.r, c.g, c.b], o * 3); U.set([j / M * 4, i * .42], o * 2); }
  for (let i = 0; i < N - 1; i++) { for (let j = 0; j < M; j++) { const a = i * S + j, b = a + S; ix.push(a, a + 1, b, a + 1, b + 1, b); } for (const j of [M + 1, M + 3]) { const a = i * S + j, b = a + S; ix.push(a, a + 1, b, a + 1, b + 1, b); } }
  g.setIndex(ix); for (const [k, a, s] of [['position', P, 3], ['normal', Nn, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, s));
  const map = img && new THREE.Texture(img); if (map) { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.needsUpdate = true; }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: .5, side: THREE.DoubleSide, emissive: '#1c4a48', emissiveIntensity: .35 })); m.castShadow = true; m.frustumCulled = false;
  const Q = Array.from({ length: K }, () => new THREE.Vector3()), p = new THREE.Vector3(), q = new THREE.Vector3(), T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), d = new THREE.Vector3();
  const at = (t, o) => { const f = Math.min(K - 1.001, Math.max(0, t * (K - 1))), i = f | 0, u = f - i, a = Q[Math.max(0, i - 1)], b = Q[i], e = Q[i + 1], h = Q[Math.min(K - 1, i + 2)]; for (const k of ['x', 'y', 'z']) o[k] = .5 * (2 * b[k] + (e[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * e[k] - h[k]) * u * u + (3 * b[k] - a[k] - 3 * e[k] + h[k]) * u * u * u); return o; };
  // punkterna räknas ut av anroparen; dry(p) sänker delar som annars skulle ligga på land
  m.pose = f => {
    for (let i = 0; i < K; i++) f(i, Q[i]);
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1); at(t, p); at(Math.min(1, t + .008), q); T.copy(q); at(Math.max(0, t - .008), q); T.sub(q).normalize(); X.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); Y.crossVectors(X, T);
      const r = (1.5 + .45 * Math.sin(Math.min(1, t * 2.2) * Math.PI * .5)) * (t > .55 ? 1 - ((t - .55) / .45) ** 1.3 * .88 : 1), fin = (i % 3 === 0 ? 2.5 : i % 3 === 1 ? 1.4 : .75) * (.55 + .45 * Math.sin(Math.min(1, t * 5) * 1.57)) + (t > .86 ? (t - .86) / .14 * 3.4 * (t > .97 ? .75 : 1) : 0), low = t > .86 ? (t - .86) / .14 * 2.6 * (t > .97 ? .75 : 1) : 0;
      const put = (j, x, y, nx, ny) => { const o = (i * S + j) * 3; d.copy(p).addScaledVector(X, x).addScaledVector(Y, y); P[o] = d.x; P[o + 1] = d.y; P[o + 2] = d.z; d.set(0, 0, 0).addScaledVector(X, nx).addScaledVector(Y, ny); Nn[o] = d.x; Nn[o + 1] = d.y; Nn[o + 2] = d.z; };
      for (let j = 0; j <= M; j++) { const a = j / M * Math.PI * 2, s = Math.sin(a), k = Math.cos(a); put(j, s * r * .92, k * r, s, k); } put(M + 1, 0, r * .9, .6, .8); put(M + 2, 0, r + fin, .6, .8); put(M + 3, 0, -r * .8, .6, -.8); put(M + 4, 0, -r - low, .6, -.8);
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; return Q;
  };
  return m;
}
