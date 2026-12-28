// Bossanfallen i den riktiga vyn: guldring, röd ring, tappad balans, dykknappen lyser. Tar bilder.
import { createRequire } from 'module'; import assert from 'assert'; const { chromium } = createRequire('/')('playwright'); const b = await chromium.launch(), errs = [];
const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8123/#test'); await p.waitForFunction(() => window.test?.S);
await p.evaluate(() => { document.querySelector('#new')?.click(); }); await p.waitForTimeout(500);
await p.evaluate(() => { document.querySelector('#sgo')?.click(); }); await p.waitForTimeout(800);
await p.evaluate(() => { document.querySelector('#fly')?.click(); }); await p.waitForTimeout(400); await p.evaluate(() => { document.querySelector('#bgo')?.click(); }); await p.waitForTimeout(500);
await p.evaluate(() => { const S = test.S, D = S.dragon; S.big.summon(1); const u = S.big.regs[1].lord; for (const b of S.buildings) if (b.side === 1 && b.lane === 1) b.hp = 0; D.x = u.x + 12; D.z = u.z + 7; D.y = Math.max(0, S.terrain.height(D.x, D.z)) + 13; D.maxHp = D.hp = 9999; window.u = u; });
await p.waitForTimeout(1500);
const force = (act, red) => p.evaluate(([act, red]) => { const D = test.S.dragon; D.hp = D.maxHp; D.diveCd = 0; Object.assign(u, { daze: 0, act, red, wind: 30, wind0: 32, dir: Math.atan2(D.x - u.x, D.z - u.z) }); }, [act, red]);
const info = () => p.evaluate(() => ({ w: document.querySelector('#foe').dataset.w, t: document.querySelector('#foemut').textContent, now: document.querySelector('#dive').classList.contains('now') }));
await force('line', false); await p.waitForTimeout(1600); const g = await info(); await p.screenshot({ path: 'shots/K-1-guld.png' });
await force('slam', true); await p.waitForTimeout(1600); const r = await info(); await p.screenshot({ path: 'shots/K-2-rod.png' });
await p.evaluate(() => { u.wind = 0; u.act = null; u.daze = 30; }); await p.waitForTimeout(1600); const d = await info(); await p.screenshot({ path: 'shots/K-3-rubbad.png' });
await p.evaluate(() => { u.daze = 0; u.act = 'rain'; u.wind = .02; u.wind0 = 1; u.bcd = 9; }); await p.waitForTimeout(500); await p.screenshot({ path: 'shots/K-4-regn.png' });
console.log({ g, r, d, fel: errs }); await b.close(); assert(g.w === 'gold' && g.now && r.w === 'red' && !r.now && d.w === 'daze' && !errs.length);
