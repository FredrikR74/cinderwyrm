// Bördan ska sitta i bakfötterna, och en död boss får aldrig ligga kvar
import { createRequire } from 'module'; import assert from 'assert'; const { chromium } = createRequire('/')('playwright'); const b = await chromium.launch(), errs = [], out = [];
for (const lv of [1, 16]) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true }); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(lv => { localStorage.setItem('cinderwyrm-1', JSON.stringify({ v: 3, node: 'green', world: 7, done: [], level: lv, path: lv > 4 ? 'ember' : null, path2: lv > 9 ? 'magma' : null, ups: {}, hoard: 0, nest: { egg: 0 }, stance: 'blue' })); localStorage.setItem('cinderwyrm-1-gfx', 'medium'); localStorage.setItem('cinderwyrm-1-tips', '{"fly":1,"fire":1,"dive":1,"shop":1,"grab":1}'); }, lv);
  await p.goto('http://localhost:8123/#test'); await p.waitForFunction(() => window.test); await p.evaluate(() => { test.S.pending = 0; test.S.kinA.wants = () => -1; }); await p.tap('#cont'); await p.waitForTimeout(400);
  for (const k of ['rock', 'egg', 'soldier']) {
    await p.evaluate(k => { clearInterval(window.hold); const S = test.S, D = S.dragon; test.go('play'); D.x += 60; const set = () => { S.pending = 0; D.hp = D.maxHp; S.over = null; D.held = k === 'egg' ? null : { type: k, side: 1 }; S.egg = k === 'egg' ? { x: D.x, z: D.z, held: 1, k: S.dragon.dna ? { seed: 5 } : 5 } : null; }; set(); window.hold = setInterval(set, 30); }, k);
    await p.waitForTimeout(1300); const r = await p.evaluate(() => { const g = test.view.beasts.dragon; return { lada: +g.load.toFixed(2), skala: +g.scale.toFixed(2), grepp: g.grip.toArray().map(v => +v.toFixed(1)) }; }); out.push([lv, k, r]); await p.screenshot({ path: `shots/Y-${lv}-${k}.png`, clip: { x: 232, y: 60, width: 380, height: 270 } });
  }
  if (lv > 9) { // läckande boss dör med skott i luften
    await p.evaluate(() => { clearInterval(window.hold); const S = test.S, D = S.dragon; D.held = null; S.egg = null; window.hold = setInterval(() => { S.pending = 0; D.hp = D.maxHp; const at = S.big.regs[4]; const u = window.u ||= S.units.find(u => u.duel); if (!window.killed) { D.x = (u || at).x + 9; D.z = (u || at).z + (u ? 7 : 40); } }, 40); });
    await p.waitForFunction(() => window.u && test.view.beasts.wyv.some(w => w.u === u && w.d.root.visible), null, { timeout: 20000 });
    await p.evaluate(() => { const S = test.S, D = S.dragon; window.killed = 1; u.mut = ['leech']; u.leechT = 0; u.hp = 0; for (let i = 0; i < 12; i++) S.shots.push({ kind: 'orb', dumb: 1, side: 3, x: D.x, y: D.y, z: D.z, vx: 0, vy: 0, vz: 0, v: 1, dmg: 1, tgt: D, own: u, air: true, life: 2 }); }); await p.waitForTimeout(1500);
    const d = await p.evaluate(() => ({ kvar: test.S.units.includes(u), hp: u.hp, synlig: test.view.beasts.wyv.some(w => w.u === u && w.d.root.visible) })); out.push(d); assert(!d.kvar && !d.synlig && d.hp <= 0, 'död boss syns');
  }
  await p.close();
}
console.log(out.map(o => JSON.stringify(o)).join('\n'), errs); await b.close(); assert(!errs.length);
