// Närbild på elden, brännmärken, nivåcirkeln och låg grafik.
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright'); const b = await chromium.launch();
await Promise.all([['ember', process.argv[2] || 'high']].map(async ([path, q]) => {
  const c = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, locale: 'sv-SE' }), p = await c.newPage(); p.on('pageerror', e => console.log(e.stack));
  await p.addInitScript(([path, q]) => { localStorage.setItem('cinderwyrm-1', JSON.stringify({ v: 3, node: 'green', done: [], level: 7, ups: { roar: 1, wide: 1 }, path, hoard: 100, nest: { egg: 1 }, stance: 'blue' })); localStorage.setItem('cinderwyrm-1-gfx', q); localStorage.setItem('cinderwyrm-1-fps', '1'); localStorage.setItem('cinderwyrm-1-tips', '{"fly":1,"fire":1,"dive":1}'); }, [path, q]);
  await p.goto('http://localhost:8123/#test'); await p.waitForFunction(() => window.test); await p.tap('#cont'); await p.keyboard.down('Space');
  await p.evaluate(() => { const S = test.S, D = S.dragon; D.hp = D.maxHp = 9e4; D.x = -30; D.z = 60; D.yaw = 1.9; S.questT = 1e9; S.units.filter(u => u.side === 1 && u.type === 'soldier').slice(0, 9).forEach((u, i) => { u.x = -14 + i % 3 * 3; u.z = 50 + (i / 3 | 0) * 4; }); D.breath = 100; for (let i = 0; i < 45; i++) { S.step(1 / 45); for (const e of S.ev) test.view.event(e); S.ev.length = 0; D.breath = 100; test.view.frame(1 / 45, S, false, 0); } });
  await p.screenshot({ path: `shots/f-${q}.png` }); await p.evaluate(() => { document.getElementById('c').remove(); const m = document.getElementById('me'); m.style.zoom = 2; });  await p.screenshot({ path: 'shots/f-lvl.png', clip: { x: 0, y: 0, width: 400, height: 170 } }); await c.close();
})); await b.close();
