// Bilder på landskap och modeller: node test/look.mjs <rike> [low|medium|high] [bredd höjd]
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright');
const [node = 'green', q = 'high', w = 1180, h = 820] = process.argv.slice(2); const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: true, locale: 'sv-SE' }), p = await c.newPage();
p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text()) && errs.push(m.text().slice(0, 900)));
const path = { green: 'ember', snow: 'frost', desert: 'storm', isles: 'ember', volcano: 'storm' }[node];
await p.addInitScript(([n, q, path]) => { localStorage.setItem('cinderwyrm-1', JSON.stringify({ v: 3, node: n, done: ['green'], level: 9, ups: { roar: 1 }, path, hoard: 500, nest: { egg: 1, wall: 1, guard: 1 }, stance: 'blue' })); localStorage.setItem('cinderwyrm-1-gfx', q); localStorage.setItem('cinderwyrm-1-tips', '{"fly":1,"fire":1,"dive":1,"shop":1,"grab":1}'); }, [node, q, path]);
const shot = n => p.screenshot({ path: `shots/l-${node}-${n}.png` });
try {
  await p.goto('http://localhost:8123/#test'); await p.waitForFunction(() => window.test, null, { timeout: 40000 }); await p.waitForTimeout(1200); await shot('0title');
  await p.tap('#cont'); const go = async (n, f, t = 1300) => { await p.evaluate(f); await run(n === '6chest' ? 12 : 28); await shot(n); };
  const run = n => p.evaluate(n => { const S = test.S; for (let i = 0; i < n; i++) { S.step(1 / 40); for (const e of S.ev) test.view.event(e); S.ev.length = 0; test.view.frame(1 / 40, S, false, 0); } }, n);
  await p.evaluate(() => { const S = test.S; S.quest = null; S.questT = 1e9; S.dragon.hp = S.dragon.maxHp = 1e6; });
  await go('1nest', () => { const D = test.S.dragon; D.x = -50; D.z = 134; D.yaw = 2.5; });
  await go('2river', () => { const D = test.S.dragon; D.x = 4; D.z = 104; D.yaw = 2.4; });
  await go('3fort', () => { const S = test.S, D = S.dragon, f = S.buildings.find(b => b.kind === 'fort' && b.side === 1); D.x = f.x + 6; D.z = f.z + 13; D.yaw = 3.4; });
  await p.keyboard.down('Space'); await p.waitForTimeout(300); await go('4fire', () => { const S = test.S, D = S.dragon, f = S.buildings.find(b => b.kind === 'fort' && b.side === 1); D.x = f.x + 5; D.z = f.z + 16; D.yaw = 3.4; D.breath = 100; }); await p.keyboard.up('Space');
  await go('5village', () => { const S = test.S, D = S.dragon, v = S.villages.find(v => v.side === 1); D.x = v.x + 3; D.z = v.z + 9; D.yaw = 3; v.houses.slice(0, 2).forEach(b => S.shots.push({ kind: 'arrow', side: 0, x: b.x, y: b.y + 1, z: b.z, vx: 0, vy: 0, vz: 0, dmg: 9e4, tgt: b, life: 1 })); }, 900);
  await go('6chest', () => { const S = test.S, D = S.dragon, q = S.pois.find(p => p.guard === 'troll') || S.pois[0]; D.x = q.x + 5; D.z = q.z + 6; D.yaw = 3; }, 1500);
  await go('7castle', () => { const S = test.S, D = S.dragon; D.x = 4; D.z = -196; D.yaw = 3.1; }, 1500);
  console.log(node, q, JSON.stringify(await p.evaluate(() => test.view.info())));
} catch (e) { console.log('FEL', e.message.slice(0, 400)); await shot('x').catch(() => { }); }
console.log(node, 'fel', errs.slice(0, 4)); await b.close();
