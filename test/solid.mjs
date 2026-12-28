// Flyger draken kors och tvärs, även i dyk, och kontrollerar att den aldrig går in i mark, hus, torn, borg eller träd.
import { createSim } from '../docs/sim.js'; import assert from 'assert';
const TOP = { castle: [31, 12.2], tower: [17.2, 3.8], house: [4.6, 2.2], fort: [8.6, 5.5], lair: [5.4, 6], depot: [3, 2], den: [3, 2], obelisk: [6, 1.2], ship: [5, 2.5], beacon: [4, 1.2], camp: [2.5, 2], roost: [4, 2] };
for (const node of ['green', 'volcano', 'isles']) for (const level of [1, 16]) {
  const S = createSim({ v: 3, node, level, done: [], stance: 'blue', path: 'ember', path2: 'magma' }), D = S.dragon; let n = 0, inB = 0, inT = 0, inG = 0, ground = 0, jump = 0, dives = 0, hits = 0;
  const goals = [...S.buildings.filter(b => b.kind !== 'house'), ...S.buildings.filter(b => b.kind === 'house').slice(0, 12)];
  for (let gi = 0; gi < goals.length; gi++) for (const mode of ['fly', 'dive', 'walk']) {
    const b = goals[gi], a = gi * 2.4; D.x = b.x + Math.sin(a) * 45; D.z = b.z + Math.cos(a) * 45; D.y = 60; D.yaw = a + Math.PI; D.speed = 0; D.ground = false; for (const o of S.buildings) o.hp = o.maxHp; let last = 0;
    for (let i = 0; i < 150; i++) {
      D.hp = D.maxHp = 1e6; S.pending = 0; S.over = null; S.rival = null; const l = Math.hypot(b.x - D.x, b.z - D.z); if (i < 40) { D.x = b.x + Math.sin(a) * 45; D.z = b.z + Math.cos(a) * 45; D.speed = 0; } S.input.x = i > 110 ? -Math.sin(a) : (b.x - D.x) / l; S.input.z = i > 110 ? -Math.cos(a) : (b.z - D.z) / l;
      if (mode === 'dive' && l < 26 && i > 40) { S.input.dive = true; } if (mode === 'walk' && i === 41) S.input.land = true;
      S.step(1 / 30); for (const e of S.ev) if (e.t === 'bite') hits++; S.ev.length = 0; if (i < 45) { last = D.y; continue; } n++;
      for (const o of S.buildings) if (o.hp > 0) { const [h, r] = TOP[o.kind], d = Math.hypot(o.x - D.x, o.z - D.z); if (d < r + D.scale * .3 && D.y < o.y + h) { inB++; if (D.ground) ground++; } }
      if (!D.ground) for (const t of S.trees) if (Math.hypot(t.x - D.x, t.z - D.z) < t.s && D.y < t.y + 5.5 * t.s) { if (!(D.rise > 0)) inT++; }
      if (D.y < S.terrain.height(D.x, D.z)) inG++; if (Math.abs(D.y - last) > 4) (S.hop ??= []).push([mode, b.kind, i, +(D.y - last).toFixed(1), +D.rise.toFixed(2), +D.speed.toFixed(0)]); jump = Math.max(jump, Math.abs(D.y - last)); last = D.y;
    }
  }
  console.log(node, 'nivå', level, { n, inB, ground, inT, inG, dykträffar: hits, störstaHopp: +jump.toFixed(2) }); if (S.hop) console.log(S.hop.length, JSON.stringify(S.hop.slice(0, 6))); assert(!inB && !inT && !inG && hits);
}
