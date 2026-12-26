// Mäter om larmen på minikartan kommer innan ett eget torn, fort eller borgen faller, och hur ofta de syns.
import { createSim, NESTS } from '../docs/sim.js';
let lost = 0, early = 0, lead = 0, late = [], told = 0, t1 = 0, t2 = 0, T = 0, red = 0, redLost = 0;
for (const [node, lvl, seed] of [['green', 1], ['green', 6], ['snow', 9], ['isles', 12], ['desert', 9]]) for (const help of [0, 1]) {
  const S = createSim({ v: 3, node, level: lvl, done: node === 'green' ? [] : ['green'], stance: 'blue' }), D = S.dragon, first = {}, was = new Map(); const open = [];
  while (!S.over && S.time < 500) {
    if (!help) { D.x = -58; D.z = 190; } else { const u = S.units.filter(u => u.side === 1).sort((a, b) => Math.hypot(a.x - D.x, a.z - D.z) - Math.hypot(b.x - D.x, b.z - D.z))[0]; if (u) { const l = Math.hypot(u.x - D.x, u.z - D.z) || 1; S.input.x = (u.x - D.x) / l; S.input.z = (u.z - D.z) / l; S.input.fire = l < D.range; } }
    S.step(1 / 30); T += 1 / 30; while (S.pending) S.choose(S.choices()[0]);
    for (const l of [0, 1, 2, 3]) { const a = S.alarms.find(a => a.l === l); if (a) { first[l] ??= S.time; a.lvl > 1 ? t2 += 1 / 30 : t1 += 1 / 30; } else delete first[l]; }
    for (const b of S.buildings) if (b.kind !== 'house') { const own = b.side === 0 && b.hp > 0, w = was.get(b); if (w && !own) { lost++; const k = b.kind === 'castle' ? 3 : b.lane, s = first[k] === undefined ? 0 : S.time - first[k]; if (s >= 5) { early++; lead += s; } else late.push(`${node}${lvl} ${b.kind} ${s.toFixed(1)}s`); } was.set(b, own); }
    told += S.ev.filter(e => e.t === 'alarm').length; S.ev.length = 0;
  }
}
console.log({ förlorade: lost, minst5sInnan: early, snittVarning: +(lead / early).toFixed(1), gulAndel: +(t1 / T).toFixed(2), rödAndel: +(t2 / T).toFixed(2), rödaMeddelandenPerMinut: +(told / T * 60).toFixed(2) }, late.slice(0, 12));
