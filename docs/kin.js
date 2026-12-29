// Drakungarna som slåss vid din sida: stadier, roller, träning och hur de beter sig i luften.
import { breed, wild, nameOf } from './genes.js';
export const GROW = [150, 700], ROLES = ['guardian', 'hunter', 'mystic'], TRAIN = [150, 350, 800, 1600, 3000], ARMOR = [500, 1500], ELEMENT = 600;
// erfarenhet som krävs för nivå 1-20. Ungdrake på nivå 5 och vuxen på nivå 12
export const LEVELS = [0, 25, 60, 100, 150, 205, 270, 345, 425, 510, 600, 700, 820, 960, 1120, 1300, 1500, 1720, 1960, 2220];
export const level = k => { let l = 20; while (l > 1 && k.xp < LEVELS[l - 1]) l--; return l; };
const curve = (l, [a, b, c, d]) => l < 5 ? a + (b - a) * (l - 1) / 4 : l < 12 ? b + (c - b) * (l - 5) / 7 : c + (d - c) * (l - 12) / 8;
export const stage = k => k.xp >= GROW[1] ? 2 : k.xp >= GROW[0] ? 1 : 0;
const ROLE = { guardian: [.7, 1.7, .95], hunter: [1.15, .9, 1.2], mystic: [.65, 1, 1] }, NONE = [1, 1, 1], POWER = { guardian: 20, hunter: 9, mystic: 25 };
export const born = (D, R, xp = 0) => ({ dna: breed(D.dna, wild(R), R), name: nameOf(R), xp, role: null, el: null, up: { power: 0, hp: 0, speed: 0 }, armor: 0 });
export const cost = (k, w) => w === 'armor' ? ARMOR[k.armor] : k.up[w] !== undefined ? TRAIN[k.up[w]] : k.el === w ? undefined : ELEMENT;

export function flock(S, { R, emit, hurt, foe, cover, target, home, clamp, angDiff, UN }) {
  const D = S.dragon, A = {}, H = S.terrain.height, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  A.stat = k => { const t = ROLE[k.role] || NONE, l = level(k); return { dps: D.power * curve(l, [.1, .115, .13, .15]) * t[0] * (1 + .08 * k.up.power), hp: Math.round(D.maxHp * curve(l, [.35, .5, .65, .78]) * t[1] * (1 + .15 * k.up.hp) * (1 + .2 * k.armor)), speed: 27 * t[2] * (1 + .06 * k.up.speed) }; };
  A.add = k => { const n = home(); S.kin.includes(k) || S.kin.push(k); S.brood.push({ k, x: n.x, y: 14, z: n.z, yaw: R() * 6, speed: 0, turn: 0, scale: .2, aim: 0, dive: 0, level: 1, firing: false, a: S.brood.length * 2.1, hp: A.stat(k).hp, out: 0, cd: 4, calm: 9 }); };
  A.xp = n => S.brood.forEach((b, i) => { if (b.out > 0) return; const s = stage(b.k), l = level(b.k), h = A.stat(b.k).hp; b.k.xp += n; if (level(b.k) > l) { b.hp += A.stat(b.k).hp - h; emit('kinlvl', { i, x: b.x, y: b.y, z: b.z }); } if (stage(b.k) > s) { b.hp = A.stat(b.k).hp; emit('kingrow', { i, name: b.k.name, stage: stage(b.k), x: b.x, y: b.y, z: b.z }); } });
  A.hit = (b, n) => { if (b.out > 0) return; b.hp -= n; b.calm = 0; if (b.hp <= 0) { b.hp = 0; b.out = 60; b.firing = false; emit('kinout', { name: b.k.name, x: b.x, y: b.y, z: b.z }); } };
  // väktaren tar en del av smällen, och en vuxen väktare stoppar en hel träff då och då
  A.guard = n => { for (const b of S.brood) if (b.k.role === 'guardian' && b.out <= 0 && dist(b, D) < 32) { if (stage(b.k) > 1 && b.cd <= 0 && n > D.maxHp * .08) { b.cd = POWER.guardian; emit('kinblock', { x: D.x, y: D.y, z: D.z }); return 0; } A.hit(b, n * .25); return n * .75; } return n; };
  A.blast = (x, z, r, n) => { for (const b of S.brood) if (dist(b, { x, z }) < r) A.hit(b, n * .6); };
  A.cost = (i, w) => cost(S.kin[i], w);
  A.buy = (i, w) => { const k = S.kin[i], c = k && cost(k, w); if (!c || D.hoard < c || !D.atNest) return false; D.hoard -= c; if (w === 'armor') k.armor++; else if (k.up[w] !== undefined) k.up[w]++; else k.el = w; const b = S.brood[i]; if (b.out <= 0) b.hp = A.stat(k).hp; emit('kinbuy', { w }); return true; };
  A.role = (i, r) => { const k = S.kin[i]; if (!k || k.role || !stage(k) || !ROLES.includes(r)) return false; k.role = r; S.brood[i].hp = A.stat(k).hp; emit('kinrole', {}); return true; };
  A.wants = () => S.kin.findIndex(k => stage(k) && !k.role);
  A.step = dt => S.brood.forEach((b, i) => {
    const k = b.k, st = stage(k), q = A.stat(k), role = k.role; b.a += dt * .7; b.level = [2, 6, 12][st]; b.young = st ? st > 1 ? 0 : .35 : 1 - .5 * k.xp / GROW[0]; b.scale = [.15, .2, .24][st] + [.07, .14, .22][st] * D.body; b.cd -= dt; b.calm += dt;
    if (b.out > 0) { b.out -= dt; if (b.out <= 0) { b.out = 0; b.hp = q.hp; b.x = D.x - Math.sin(D.yaw) * 40; b.z = D.z - Math.cos(D.yaw) * 40; b.y = D.y + 6; emit('kinback', { name: k.name }); } }
    else if (b.calm > 4) b.hp = Math.min(q.hp, b.hp + q.hp * .05 * dt);
    if (b.out <= 0 && !D.dead && dist(b, D) > 95) { b.x = D.x - Math.sin(D.yaw) * 45; b.z = D.z - Math.cos(D.yaw) * 45; }
    let t = null, m = 26; if (!D.dead && b.out <= 0) { for (const u of S.units) if (foe(u) && u.type !== 'wagon' && u.type !== 'deer' && !u.sleep) { const l = dist(u, D) + dist(u, b) * .6 - (role === 'hunter' && (u.shoots || u.type === 'ballista') ? 12 : 0); if (l < m) { m = l; t = u; } } if (!t && S.rival && !S.rival.under && dist(S.rival, D) < 24) t = S.rival; }
    const nest = home(), thief = b.out <= 0 && S.units.find(u => u.role === 'raid' && u.hp > 0 && dist(u, nest) < 55); if (thief) t = thief; // ungarna flyger hem och försvarar skatten
    const base = D.dead || b.out > 0 ? nest : D, ring = 5 + D.body * 4 + st, g = t ? { x: t.x + Math.sin(b.a * 2 + i * 2) * 5, z: t.z + Math.cos(b.a * 2 + i * 2) * 5 } : { x: base.x + Math.sin(b.a + i * 2.1) * ring, z: base.z + Math.cos(b.a + i * 2.1) * ring };
    const dx = g.x - b.x, dz = g.z - b.z, l = Math.hypot(dx, dz), near = t && dist(t, b) < 8.5;
    const w = clamp(angDiff(near || t && dist(t, b) < 13 ? Math.atan2(t.x - b.x, t.z - b.z) : Math.atan2(dx, dz), b.yaw) * 5, -4.5, 4.5); b.turn += (w - b.turn) * Math.min(1, dt * 8); b.yaw += b.turn * dt;
    // jägaren dyker på sitt byte
    if (b.dive > 0) { b.dive -= dt; if (t && b.dive <= 0) { hurt(t, q.dps * 4, true); emit('kinhit', { x: t.x, y: t.y, z: t.z }); } }
    else if (role === 'hunter' && st > 1 && b.cd <= 0 && near) { b.cd = POWER.hunter; b.dive = .55; }
    if (role === 'mystic' && b.out <= 0 && !D.dead && dist(b, D) < 34) { D.hp = Math.min(D.maxHp, D.hp + D.maxHp * .004 * dt); if (st > 1 && b.cd <= 0 && D.hp < D.maxHp * .5) { b.cd = POWER.mystic; D.hp += D.maxHp * .14; emit('kinheal', { x: D.x, y: D.y, z: D.z }); } }
    b.speed += ((near ? 0 : Math.min(Math.max(q.speed, D.dead || t ? 0 : D.speed * 1.1), l * 2.2)) - b.speed) * Math.min(1, dt * 4); b.x += Math.sin(b.yaw) * b.speed * dt; b.z += Math.cos(b.yaw) * b.speed * dt; if (near) { const e = Math.min(1, dt * 2.4); b.x += (g.x - b.x) * e; b.z += (g.z - b.z) * e; }
    b.y += (Math.max(0, H(b.x, b.z)) + (b.dive > 0 ? 1.6 : near ? 4.5 : 7 + D.body * 3) - b.y) * Math.min(1, dt * (b.dive > 0 ? 7 : 3)); b.y = Math.max(b.y, cover(b.x, b.z, b.scale));
    b.firing = !!near && !(b.dive > 0) && Math.abs(angDiff(Math.atan2(t.x - b.x, t.z - b.z), b.yaw)) < .5; const el = k.el || D.element;
    if (b.firing) { hurt(t, q.dps * dt, true); if (el === 'fire') t.burn = 1; else if (el === 'ice') t.slow = 1.5; if (role === 'mystic') t.slow = Math.max(t.slow || 0, 1); }
    if (near && !(t.daze > 0) && UN[t.type]) A.hit(b, UN[t.type].dmg * (t.k || 1) * .22 * dt);
  });
  return A;
}
