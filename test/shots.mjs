// Kör: npm start, och sedan node test/shots.mjs [phone|port|pad]. Kräver Playwright.
import { createRequire } from 'module'; import assert from 'assert'; const { chromium } = createRequire('/')('playwright');
const [name, w, h, en] = { phone: ['phone', 844, 390], port: ['port', 390, 844], pad: ['pad', 1180, 820, 1] }[process.argv[2] || 'phone'];
const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, locale: en ? 'en-GB' : 'sv-SE' }), p = await c.newPage(); p.setDefaultTimeout(15000);
p.on('pageerror', e => { errs.push('' + e.stack); }); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
const shot = n => p.screenshot({ path: `shots/${name}-${n}.png` }), cdp = await c.newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
const pickAll = async () => { while (await p.locator('.card').first().isVisible()) { await p.locator('.card').first().tap(); await p.waitForTimeout(450); } };
try {
  await p.addInitScript(() => { if (!localStorage.getItem('cinderwyrm-1')) localStorage.setItem('cinderwyrm-1', JSON.stringify({ realm: 2, level: 9, xp: 1, ups: { heat: 1, roar: 1 }, hoard: 900, kills: 4 })); });
  await p.goto('http://localhost:8123/#test'); await p.waitForFunction(() => window.test); await p.waitForTimeout(900); await shot('a-title');
  await p.tap('#cont'); await p.waitForTimeout(300); await shot('b-map'); const node = { phone: 'snow', port: 'desert', pad: 'snow' }[name]; await p.tap('#node-' + node); if (en) await p.tap('#stance-shadow');
  await p.tap('#fly'); await p.waitForTimeout(500); await shot('c-path'); await p.locator('.card').nth({ phone: 2, port: 0, pad: 1 }[name]).tap(); await p.waitForTimeout(500);
  await p.evaluate(() => { const D = test.S.dragon; D.x = -29; D.z = 64; }); await p.waitForTimeout(700); await p.tap('#open'); await p.tap('#buy-egg'); await p.tap('#buy-egg'); await p.tap('#buy-wall'); await p.tap('#buy-guard'); await shot('d-nest'); assert(await p.evaluate(() => test.S.brood.length === 2)); await p.tap('#leave'); await p.waitForTimeout(700); await shot('e-home');
  // lite utslag: vänd på stället
  await p.evaluate(() => { const D = test.S.dragon; D.x = -12; D.z = 20; D.yaw = 0; D.speed = 0; D.hp = D.maxHp = 9e3; }); const s = { x: 90, y: h - 100, id: 1 }; await touch('touchStart', [s]); await touch('touchMove', [{ ...s, y: s.y - 20 }]); await p.waitForFunction(() => Math.cos(test.S.dragon.yaw) < -.95);
  const t = await p.evaluate(() => { const D = test.S.dragon; return [Math.cos(D.yaw), Math.hypot(D.x + 12, D.z - 20)]; }); console.log(name, 'vände', t); assert(t[0] < -.9 && t[1] < 1.5); await touch('touchEnd', []);
  await p.evaluate(() => { const S = test.S, D = S.dragon, u = S.units.filter(u => u.side); u.slice(0, 7).forEach((u, i) => { u.x = D.x + i * 1.6 - 5; u.z = D.z - 11; }); u.slice(7, 10).forEach((u, i) => { Object.assign(u, { type: 'hunter', x: -60 + i * 50, z: -20 }); }); });
  await p.tap('#power'); await p.waitForTimeout(350); await shot('f-power'); await p.tap('#grab'); await p.waitForTimeout(450); await shot('g-grab'); await p.tap('#grab'); await p.tap('#land'); await p.waitForTimeout(900); await p.tap('#dive'); await p.waitForTimeout(200); await shot('h-ground'); await pickAll(); await p.tap('#map'); await p.tap('#land'); await p.waitForTimeout(500);
  const f = await p.locator('#fire').boundingBox();
  const boss = async (node, tag) => { await p.evaluate(n => { const S = test.S; }, node); await p.evaluate(() => { const S = test.S, D = S.dragon; S.pending = 0; D.xp = 0; for (const b of S.buildings) if (b.kind === 'tower' && b.side) { b.hp = 1; S.shots.push({ kind: 'arrow', side: 0, x: b.x, y: b.y + 5, z: b.z, vx: 0, vy: 0, vz: 0, dmg: 99, tgt: b, life: 1 }); } D.x = 6; D.z = -76; D.yaw = 3.14; D.hp = D.maxHp = 9e3; }); await p.waitForFunction(() => test.S.rival); await p.waitForTimeout(node === 'isles' ? 4200 : 1800); await pickAll();
    await p.evaluate(() => { const q = test.S.rival, D = test.S.dragon; D.x = q.x + 5; D.z = q.z + 15; D.yaw = 3.4; D.breath = 100; }); await touch('touchStart', [{ x: f.x + 40, y: f.y + 40 }]); await p.waitForTimeout(700); await shot('i-boss-' + tag); await touch('touchEnd', []); await pickAll(); };
  await boss(node, node); await p.tap('#pause'); await p.waitForTimeout(200); await shot('j-pause'); await p.tap('#resume');
  await p.evaluate(() => { const S = test.S, k = S.castle[1]; S.rival = null; S.rivalDead = true; S.pending = 0; k.hp = 1; S.shots.push({ kind: 'arrow', side: 0, x: k.x, y: 9, z: k.z, vx: 0, vy: 0, vz: 0, dmg: 99, tgt: k, life: 1 }); });
  await p.locator('#next').waitFor(); await p.tap('#next'); const nx = 'isles'; assert(!await p.locator('#node-' + nx).isDisabled()); if (name === 'phone') await p.tap('#stance-both');
  await p.tap('#node-' + nx); await p.tap('#fly'); await p.waitForTimeout(600); await pickAll(); await boss('isles', 'isles');
  await p.reload(); await p.waitForFunction(() => window.test); assert.equal(await p.evaluate(() => test.S.node), 'isles'); 
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('cinderwyrm-1')); s.node = 'volcano'; s.b = null; s.rivalDead = false; s.done = ['green', 'snow', 'isles']; window.onbeforeunload = null; localStorage.setItem('cinderwyrm-1', JSON.stringify(s)); }); await p.reload(); await p.waitForFunction(() => window.test); await p.tap('#cont'); await p.waitForTimeout(500); await pickAll(); await boss('volcano', 'volcano');
  console.log(name, 'ok', JSON.stringify(await p.evaluate(() => test.view.info())));
} catch (e) { await shot('x-fel'); console.log(name, 'FEL', e.message.slice(0, 700)); }
console.log(name, 'fel:', errs.slice(0, 4)); await b.close();
