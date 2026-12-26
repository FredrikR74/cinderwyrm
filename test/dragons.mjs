// Drakar i rutnät från flera håll. Kör: node test/dragons.mjs <under|side|top|mix> [frö] [väg]
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright'); const [,, cam = 'mix', seed = '1', path = ''] = process.argv;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 900 } }); p.on('pageerror', e => console.log(e.stack)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
await p.route('**/blank', r => r.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"three":"./vendor/three.module.min.js"}}</script><body style="margin:0">' })); await p.goto('http://localhost:8123/blank');
await p.evaluate(async ([cam, seed, path, process_armor]) => {
  window.requestAnimationFrame = () => 0; const T = await import('three'), { Dragon } = await import('./dragon.js'), sim = await import('./sim.js'); const g = await import('./genes.js'), R = sim.rng(+seed * 77), look = i => g.lookOf({ dna: i === 0 && seed === '1' ? g.CLASSIC : g.wild(R), path: path.split(',')[0] || null, path2: path.split(',')[1] || null, armor: +(process_armor) ? 1 + i % 3 : 0 });
  document.body.innerHTML = ''; const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1500, 900); r.toneMapping = T.ACESFilmicToneMapping; document.body.append(r.domElement); r.setScissorTest(true);
  const cols = cam === 'big' ? 2 : 4, rows = cam === 'big' ? 1 : 3, w = 1500 / cols, h = 900 / rows;
  for (let i = 0; i < cols * rows; i++) {
    const s = new T.Scene(); s.background = new T.Color('#9cc3d8'); s.add(new T.HemisphereLight('#cfe4ff', '#8a7550', 1.45)); const l = new T.DirectionalLight('#ffe0a8', 3.3); l.position.set(-8, 11, 6); s.add(l);
    const d = new Dragon(s, look(cam === 'mix' || cam === 'big' ? i : i)); d.scale = 1; const o = { x: 0, y: 0, z: 0, yaw: 0, scale: 1, level: 9, speed: 8, turn: 0, dive: 0, aim: 0, landed: cam === 'land' }; if (cam === 'land') { o.speed = 0; } for (let k = 0; k < 24; k++) d.update(o, .05, () => -9, k * .05, false);
    const c = new T.PerspectiveCamera(36, w / h, .1, 200), v = cam === 'mix' ? 'side' : cam; const P = { under: [7, -12, 5], side: [22, 6, 9], top: [3, 21, -7], front: [6, 1, 17], head: [4.6, 1.2, 9.5], land: [15, 4, 14], big: i ? [13, -5, 12] : [6, -10, 5] }[v]; c.position.set(...P); c.lookAt(...(cam === 'head' ? [0, 1.9, 5.4] : [0, .1, cam === 'big' && !i ? .4 : cam === 'side' || cam === 'land' ? 0 : -.8]));
    const x = i % cols * w, y = 900 - (Math.floor(i / cols) + 1) * h; r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.render(s, c);
  }
}, [cam, seed, path, process.env.ARMOR || 0]); await p.screenshot({ path: `shots/d-${cam}.png` }); await b.close();
