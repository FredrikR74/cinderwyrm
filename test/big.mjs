// Spelar det stora riket utan grafik: följer målen, slåss på vägen, byter utrustning. Mäter längd, nivåer och byten.
import { createSim, NESTS, migrate, clamp } from '../docs/sim.js'; import assert from 'assert';
export function playBig(save, path = 'ember', max = 6000, stop) {
  let S = createSim(save), D = S.dragon, W = S.big, home = false; const n = {}, marks = [], rar = [0, 0, 0, 0]; let falls = 0, reload = 0, where = [], t0 = performance.now(), steps = 0, stuck = 0, lastFree = 0, worst = 0;
  const mark = t => marks.push(t + '@' + (S.time / 60).toFixed(1) + 'm/L' + D.level);
  while (!S.over && S.time < max) {
    if (D.hp < D.maxHp * .35 || D.gold > 400 || D.egg || S.egg?.held) home = true; if (D.hp > D.maxHp * .95 && !D.gold && !D.egg && !S.egg?.held) home = false;
    let t = null, g = null, b = 34; const dist = o => Math.hypot(o.x - D.x, o.z - D.z);
    if (home) t = NESTS.filter((q, i) => S.nests[i]).sort((a, b) => dist(a) - dist(b))[0];
    else { g = W.goal(1); if (S.rival) t = S.rival; else { const f = g.at; t = f; if (g.k !== 'go' || dist(f) < 200) for (const u of S.units) if (S.foe(u) && u.type !== 'deer' && !u.sleep) { const l = dist(u); if (l < b) { b = l; t = u; } } if ((g.k === 'lord' || g.k === 'duel') && dist(f) < 70) t = f; if (g.k === 'beacons' && dist(f) < 200) t = f; } }
    const l = t ? dist(t) || 1 : 1, k = home ? (l < 5 ? 0 : 1) : l > 10 ? 1 : .3, dodge = S.bombs.some(b => b.hits !== 'foes' && Math.hypot(b.x - D.x, b.z - D.z) < b.r + 3) ? 1.2 : 0, a = Math.atan2(t.x - D.x, t.z - D.z) + dodge;
    S.input.x = Math.sin(a) * (dodge ? 1 : k); S.input.z = Math.cos(a) * (dodge ? 1 : k); const q = Math.random();
    S.input.fire = !home && l < D.range + 5; S.input.dive = !home && l < 24 && (t.wind > 0 && !t.red && t.wind < .8 || g?.k === 'dens' && t.kind === 'den' && l < 16 || q < .01); S.input.power = !home && l < 25; S.input.roar = q > .4 && q < .405;
    const s0 = performance.now(); S.step(1 / 40); steps++; worst = Math.max(worst, performance.now() - s0);
    if (D.site > 0 && D.hoard > 400) S.buildNest(D.site); if (D.atNest) for (const o of S.shop()) if (o.ok && D.hoard > o.cost + 50 && (o.id !== 'troops' || W.regs.some(r => r.state === 3 && !r.guard))) S.buy(o.id);
    for (let i = D.bag.length - 1; i >= 0; i--) if (D.bag[i] && S.better(D.bag[i])) S.equip(i); if (D.bag.length > 12) S.meltWorse();
    while (S.pending) { const c = S.choices(); S.choose(c.includes(path) ? path : c[Math.random() * c.length | 0]); }
    for (const e of S.ev) { n[e.t] = (n[e.t] || 0) + 1; if (e.t === 'item') rar[e.it.r]++; if (e.t === 'fall') falls++; if (e.t === 'freed') { mark('fri:' + W.regs[e.reg].k); lastFree = S.time; } if (['lost', 'opened', 'lord', 'held', 'homeHit', 'rival', 'convoyLost', 'beaconOut'].includes(e.t)) mark(e.t); } S.ev.length = 0;
    assert(Number.isFinite(D.x + D.y + D.hp + D.dps + D.hoard + D.maxHp + D.power), 'NaN'); assert(S.units.length < 230, 'för många');
    if (S.time - lastFree > 1500) { console.log('FAST vid', JSON.stringify({ k: g?.k, reg: g?.reg, n: g?.n }), W.regs.map(r => r.state).join(''), (l => l && [l.hp, l.maxHp, l.mut, l.lvl, l.x, l.z, l.gone, l.type])(W.regs[g?.reg]?.lord), D.x, D.z, W.regs[g?.reg]?.x, W.regs[g?.reg]?.z, D.hp, n.fall, S.quest?.kind); break; }
    if (reload < 6 && S.time > (reload + 1) * 420) { reload++; const v = JSON.parse(JSON.stringify(S.save())), a = [W.regs.map(r => r.state).join(''), S.buildings.filter(b => b.hp > 0).length, D.level, D.power / (S.buff?.k === 'rage' ? 1.7 : 1) | 0]; S = createSim(migrate(v)); D = S.dragon; W = S.big; const b2 = [W.regs.map(r => r.state).join(''), S.buildings.filter(b => b.hp > 0).length, D.level, D.power | 0]; assert.deepEqual(b2, a, 'sparning'); }
  }
  console.log(S.over, (S.time / 60).toFixed(1) + ' min', 'nivå', D.level, 'fall', falls, 'hp', D.maxHp, 'eld', D.power | 0, 'skydd', D.guard.toFixed(2), 'byten', rar.join('/'), 'fällda', S.kills, 'guld', D.hoard, 'ms/steg', ((performance.now() - t0) / steps).toFixed(3), 'värst', worst.toFixed(0), '\n  ', marks.join(' ')); if (process.env.V) console.log(JSON.stringify(n), Object.values(D.gear).map(i => `${i.s} r${i.r} l${i.l} ${i.a.join(' ')}`).join(' | ')); return S;
}
if (process.argv[1].endsWith('test/big.mjs')) { const [, , path = 'ember', stance = 'blue', diff = 'normal', world = 3] = process.argv; playBig({ v: 3, node: 'green', done: [], ups: {}, nest: {}, hoard: 0, stance, diff, world: +world }, path); }
