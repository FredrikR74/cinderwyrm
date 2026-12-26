// Kör: node test/shots.mjs (kräver Playwright och en server på port 8123 i docs/)
import { createRequire } from 'module'; import assert from 'assert'; const { chromium } = createRequire('/')('playwright');
const b = await chromium.launch(), errs = [];
await Promise.all([['phone', 844, 390], ['port', 390, 844], ['pad', 1180, 820]].map(async ([name, w, h]) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(40000);
  p.on('pageerror', e => errs.push(name + ' ' + e)); p.on('console', m => m.type() === 'error' && errs.push(name + ' ' + m.text()));
  await p.goto('http://localhost:8123/#test'); await p.waitForFunction(() => window.test); await p.waitForTimeout(1500); await p.screenshot({ path: `shots/${name}-1title.png` });
  await p.tap('#new');
  await p.evaluate(() => { const S = test.S, D = S.dragon; D.level = 9; D.ups = { wide: 1, roar: 1 }; S.stat(); D.hp = D.maxHp; const u = S.buildings.find(b => b.kind === 'tower' && b.side && b.lane === 1); D.x = u.x + 3; D.z = u.z + 15; D.yaw = Math.PI; });
  await p.waitForTimeout(1500); const f = await p.locator('#fire').boundingBox(), cdp = await c.newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: f.x + 40, y: f.y + 40 }] }); await p.waitForTimeout(1500); await p.screenshot({ path: `shots/${name}-3tower.png` }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.tap('#roar'); await p.tap('#dive'); await p.waitForFunction(() => test.S.dragon.roarCd > 0 && test.S.dragon.diveCd > 0);
  await p.tap('#pause'); await p.waitForTimeout(300); await p.screenshot({ path: `shots/${name}-4pause.png` }); await p.tap('#resume');
  await p.evaluate(() => { const S = test.S, k = S.castle[1]; S.pending = 0; S.rivalDead = true; k.hp = 1; S.shots.push({ kind: 'arrow', side: 0, x: k.x, y: 9, z: k.z, vx: 0, vy: 0, vz: 0, dmg: 99, tgt: k, life: 1 }); });
  await p.locator('#next').waitFor(); await p.screenshot({ path: `shots/${name}-6end.png` }); await p.tap('#next'); await p.waitForFunction(() => test.S.realm === 2 && test.S.time > .3); await p.screenshot({ path: `shots/${name}-7realm2.png` });
  await p.reload(); await p.waitForFunction(() => window.test); assert(await p.locator('#cont').isVisible()); await p.tap('#cont'); assert.deepEqual(await p.evaluate(() => [test.S.realm, test.S.dragon.level]), [2, 9]); await c.close(); console.log(name, 'ok');
}));
const p = await b.newPage({ viewport: { width: 512, height: 512 } }); await p.goto('http://localhost:8123/#test'); await p.waitForFunction(() => window.test); await p.waitForTimeout(800); await p.addStyleTag({ content: '#title{display:none!important}' }); await p.screenshot({ path: 'shots/icon.png' });
await b.close(); console.log('fel:', errs);
