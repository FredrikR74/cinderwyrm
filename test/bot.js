// Spelar kampanjen utan grafik. Hittar fel och ger en känsla för balansen.
import { createSim, NESTS, REALMS, PATHS, SHOP, migrate } from '../docs/sim.js';
import assert from 'assert'; import { playBig } from './big.mjs';
{ const m = migrate({ realm: 2, level: 11, xp: 5, ups: { heat: 2, ice: 1 }, hoard: 300, b: [1, 2] }); assert(m.path === 'frost' && !m.ups.ice && m.level === 11 && m.done[0] === 'green'); createSim(m); }
{ // vända på stället: lite utslag ska vrida draken utan att den far iväg
  const S = createSim(), D = S.dragon; D.x = 40; D.z = 0; D.yaw = 0; S.input.z = -.35; for (let i = 0; i < 90; i++) S.step(1 / 60); assert(Math.abs(Math.cos(D.yaw) + 1) < .02 && Math.hypot(D.x - 40, D.z) < .5, 'vänder på stället');
}
export function play(save, path, max = 1800) {
  const S = createSim(save), D = S.dragon, n = {}; let falls = 0, home = false, NEST = NESTS[0]; const marks = [], t0 = performance.now(); let steps = 0;
  while (!S.over && S.time < max) {
    if (D.hp < D.maxHp * .35 || D.gold > 150 || D.egg) home = true; if (D.hp > D.maxHp * .95 && !D.gold && !D.egg) home = false;
    let t = null, b = 1e9;
    if (home) t = NEST = NESTS.filter((n, i) => S.nests[i]).sort((a, b) => Math.hypot(a.x - D.x, a.z - D.z) - Math.hypot(b.x - D.x, b.z - D.z))[0]; else {
      for (const u of S.units) if (S.foe(u) && u.type !== 'deer') { const l = Math.hypot(u.x - D.x, u.z - D.z); if (l < b) { b = l; t = u; } }
      if (D.level > 6) for (const x of S.buildings) if (S.foe(x) && x.hp > 0 && (x.kind === 'tower' || x.kind === 'fort' || x.kind === 'castle' && (S.rivalDead || !x.side))) { const l = Math.hypot(x.x - D.x, x.z - D.z) - 30; if (l < b) { b = l; t = x; } }
      if (S.quest && S.quest.kind !== 'caravan') t = S.quest.at; if (S.rival) t = S.rival;
    }
    const l = t ? Math.hypot(t.x - D.x, t.z - D.z) : 1, k = home ? (l < 5 ? 0 : 1) : l > 9 ? 1 : .3;
    S.input.x = t ? (t.x - D.x) / l * k : 0; S.input.z = t ? (t.z - D.z) / l * k : 0; const q = Math.random();
    S.input.fire = !home && l < D.range; S.input.dive = !home && l < 12 && q < .01; S.input.power = !home && l < 25; S.input.grab = !home && q > .995; S.input.roar = q > .4 && q < .41; S.input.land = q > .7 && q < (D.ground ? .71 : .7005);
    S.step(1 / 60); steps++;
    if (D.site > 0) S.buildNest(D.site); if (D.atNest) for (const o of S.shop()) if (o.ok && D.hoard > o.cost + 50) S.buy(o.id);
    for (let i = D.bag.length - 1; i >= 0; i--) if (S.better(D.bag[i])) S.equip(i); if (D.bag.length > 12) S.meltWorse();
    while (S.pending) { const c = S.choices(); S.choose(c.includes(path) ? path : c[Math.random() * c.length | 0]); }
    for (const e of S.ev) { const m = e.t === 'questEnd' ? e.t + e.kind + e.ok : e.t === 'buy' ? 'buy' + e.id : e.t; n[m] = (n[m] || 0) + 1; if (e.t === 'fall') falls++; if (['chief', 'loot', 'gone', 'back', 'saved', 'raid', 'hunters', 'lair', 'hooked', 'snap', 'rival', 'rivalDead', 'capture', 'tribute', 'chest', 'miniboss'].includes(e.t)) marks.push(e.t + '@' + (S.time | 0)); } S.ev.length = 0;
    assert(Number.isFinite(D.x + D.y + D.hp + D.dps + D.hoard), 'NaN');
  }
  console.log(S.node, S.mods.join('+'), S.worn.join('+'), S.stance, save?.diff || 'normal', path, S.over, (S.time | 0) + 's', 'nivå', D.level, 'fall', falls, 'hp', D.maxHp, 'eld', D.power | 0, 'ms', ((performance.now() - t0) / steps).toFixed(2), marks.join(' '));
  if (process.env.V) console.log(JSON.stringify(n)); return S;
}
const path = process.argv[2] || 'ember', stance = process.argv[3] || 'blue', diff = process.argv[4] || 'normal';
let sv = { v: 3, done: [], stance, diff, world: +process.argv[5] || 0, traits: process.argv[5] ? ['wise'] : [] }; const lost = [];
// SKIP=1: hoppa över det stora riket och börja med en typisk drake därifrån
if (process.env.SKIP) { const m = await import('../docs/items.js'), { rng } = await import('../docs/sim.js'), R = rng(5), gear = {}; for (const q of m.SLOTS) gear[q] = m.rollItem(R, 27, 2, q); sv = { ...sv, done: ['green'], level: 30, path, path2: { ember: 'magma', storm: 'tempest', frost: 'glacier' }[path], ups: { heat: 6, wide: 3, reach: 4, lungs: 3, scale: 5, wings: 2, jaws: 3, roar: 1 }, hoard: 2000, nest: { egg: 3, hearth: 3, armor: 3 }, gear, bag: [], relics: ['fang', 'horn', 'moon'], worn: ['fang', 'horn', 'moon'], boons: { fire: 12, hp: 120, armor: 6 } }; }
for (const node of [...(process.env.SKIP ? [] : ['green']), path === 'frost' ? 'desert' : 'snow', 'isles', 'volcano']) { const S = node === 'green' ? playBig({ ...sv, node }, path) : play({ ...sv, node }, path); if (S.over !== 'win') { lost.push(node); break; } sv = { ...S.keep(), done: [...sv.done, node] }; }
console.log(lost.length ? 'Klarade inte ' + lost : 'Hela kampanjen klar');
