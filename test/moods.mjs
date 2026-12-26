// Bilder på vändningarnas väder: natt, dimma och åska
import { createRequire } from 'module'; import { modsFor } from '../docs/sim.js'; const { chromium } = createRequire('/')('playwright'); const b = await chromium.launch();
for (const m of ['night', 'fog', 'storm']) { let w = 1; while (modsFor(w, 'snow', 0, 1).join() !== m) w++; const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, locale: 'sv-SE' })).newPage(); p.on('pageerror', e => console.log(e.stack));
  await p.addInitScript(w => { localStorage.setItem('cinderwyrm-1-tips', '{"fly":1,"fire":1,"dive":1,"shop":1,"grab":1}'); localStorage.setItem('cinderwyrm-1', JSON.stringify({ v: 3, node: 'snow', done: ['green'], world: w, level: 11, path: 'storm', path2: 'gale', xp: 0, ups: { heat: 2 }, hoard: 200, kills: 3 })); }, w);
  await p.goto('http://localhost:8123/#test'); await p.waitForFunction(() => window.test); await p.tap('#cont'); await p.evaluate(() => { const D = test.S.dragon; D.x = 0; D.z = 40; D.hp = D.maxHp = 9e3; }); await p.waitForTimeout(3500); await p.screenshot({ path: `shots/o-${m}.png` }); await p.close(); }
await b.close(); console.log('klar');
