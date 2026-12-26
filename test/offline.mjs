// Startar spelet en gång med nät och en gång utan.
import { createRequire } from 'module'; import assert from 'assert'; const { chromium } = createRequire('/')('playwright');
const b = await chromium.launch(), c = await b.newContext(), p = await c.newPage(); await p.goto('http://localhost:8123/#test'); await p.waitForFunction(() => window.test); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500);
await c.setOffline(true); await p.reload(); await p.waitForFunction(() => window.test); assert(await p.evaluate(() => document.fonts.ready.then(() => document.fonts.check('600 20px "Grenze Gotisch"')))); console.log('offline ok'); await b.close();
