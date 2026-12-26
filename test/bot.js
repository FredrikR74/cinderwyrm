// Spelar igenom ett rike utan grafik, för att hitta fel och få en känsla för balansen.
import { createSim, NEST } from '../docs/sim.js';
for (const mode of ['bot', 'idle']) {
  let sv = null; for (let realm = 1; realm <= (mode === 'bot' ? 2 : 1); realm++) {
  const S = createSim(sv && { ...sv, realm, b: null, rivalDead: false, time: 0 }), D = S.dragon; let falls = 0, home = false, next = 0, n = {}; const marks = [];
  const t0 = performance.now(); let steps = 0;
  while (!S.over && S.time < 2400) {
    if (mode === 'bot') {
      if (D.hp < D.maxHp * .35) home = true; if (D.hp > D.maxHp * .95) home = false;
      let t = null, b = 1e9;
      if (home) t = NEST; else {
        for (const u of S.units) if (u.side) { const l = Math.hypot(u.x - D.x, u.z - D.z); if (l < b) { b = l; t = u; } }
        if (D.level > 6) for (const x of S.buildings) if (x.side && x.hp > 0 && (x.kind === 'tower' || x.kind === 'castle' && S.rivalDead)) { const l = Math.hypot(x.x - D.x, x.z - D.z) - 30; if (l < b) { b = l; t = x; } }
        if (S.rival) t = S.rival;
      }
      const l = t ? Math.hypot(t.x - D.x, t.z - D.z) : 1, k = home ? (l < 5 ? 0 : 1) : l > 9 ? 1 : .15;
      S.input.x = t ? (t.x - D.x) / l * k : 0; S.input.z = t ? (t.z - D.z) / l * k : 0;
      S.input.fire = !home && l < D.range; S.input.dive = !home && l < 12 && Math.random() < .01;
    }
    S.step(1 / 60); steps++;
    while (S.pending) S.choose(S.choices()[0]);
    for (const e of S.ev) { n[e.t] = (n[e.t] || 0) + 1; if (e.t === 'fall') falls++; if (['rival', 'rivalDead', 'over'].includes(e.t)) marks.push(e.t + '@' + (S.time | 0)); } S.ev.length = 0;
    if (S.time > next) { next += 120; marks.push(`${S.time | 0}s L${D.level}`); }
    if (!Number.isFinite(D.x + D.y + D.hp)) throw Error('NaN');
  }
  console.log(mode, 'rike', realm, S.over, (S.time | 0) + 's', 'nivå', D.level, 'fall', falls, 'hus', S.castle.map(c => c.hp | 0), 'ms/steg', ((performance.now() - t0) / steps).toFixed(3), marks.join(' '), JSON.stringify(n));
  if (S.over !== 'win') break; sv = S.save();
}}
