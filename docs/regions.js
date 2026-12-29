// Det stora riket: nio landskap med var sin natur, uppgift och herre, och kriget mellan dem.
import { rng, smooth, clamp } from './sim.js';
import { rollItem, rollRarity } from './items.js';

export const BIGX = 500, BIGZ = 640, NEED = 5; // så många landskap måste vara fria innan huvudborgen går att anfalla
// lvl: monstrens lägsta nivå. packs: vilka flockar som strövar där. boon: vad draken får när landskapet är fritt
export const REG = [
  { k: 'home', c: [0, 1], lvl: 1, peaks: 1, side: 'camp', n2: 2, packs: [['soldier', 'soldier', 'archer']] },
  { k: 'plains', c: [1, 1], lvl: 2, peaks: 1, task: 'burn', kind: 'depot', n: 4, side: 'camp', packs: [['soldier', 'soldier', 'archer'], ['soldier', 'archer', 'ballista']], lord: 'soldier', boon: ['gold', 20] },
  { k: 'forest', c: [-1, 1], lvl: 5, peaks: 2, task: 'dens', kind: 'den', n: 4, side: 'roost', packs: [['spider']], lord: 'spider', boon: ['speed', 5] },
  { k: 'coast', c: [1, 0], lvl: 8, peaks: 1, task: 'fleet', kind: 'ship', n: 6, side: 'camp', packs: [['harpy'], ['soldier', 'archer', 'archer']], lord: 'wyvern', boon: ['breath', 15] },
  { k: 'marsh', c: [-1, 0], lvl: 11, peaks: 1, task: 'duel', side: 'camp', packs: [['wraith'], ['mage', 'soldier', 'soldier']], lord: 'wraith', boon: ['leech', .5] },
  { k: 'mine', c: [-1, -1], lvl: 14, peaks: 5, task: 'escort', side: 'camp', packs: [['golem', 'soldier', 'soldier'], ['ballista', 'archer', 'soldier']], lord: 'golem', boon: ['armor', 6] },
  { k: 'frost', c: [1, -1], lvl: 17, peaks: 5, task: 'beacons', kind: 'beacon', n: 4, side: 'roost', packs: [['golem', 'golem', 'wraith']], lord: 'troll', boon: ['hp', 80] },
  { k: 'heath', c: [0, -1], lvl: 20, peaks: 3, task: 'wards', kind: 'obelisk', n: 4, side: 'camp', packs: [['wraith', 'mage'], ['soldier', 'soldier', 'mage']], lord: 'soldier', boon: ['fire', 12] },
  { k: 'capital', c: [0, 0], lvl: 23, peaks: 2, task: 'siege', side: 'camp', packs: [['soldier', 'soldier', 'archer', 'ballista'], ['mage', 'golem', 'soldier']] },
];
const EDGES = [[0, 1], [0, 2], [1, 3], [2, 4], [4, 5], [3, 6], [5, 7], [6, 7], [0, 8], [4, 8], [3, 8], [7, 8]];
export const CAP = 8, DUEL = REG.findIndex(r => r.task === 'duel');

// Ritningen: var landskapen, vägarna och nästena ligger. Slumpas för varje värld
export function makePlan(seed) {
  const R = rng(seed * 7 + 99), flip = R() < .5 ? -1 : 1, regs = REG.map(r => ({ ...r, x: r.c[0] * flip * 312 + (R() - .5) * (r.c[0] ? 26 : 50), z: r.c[1] * 404 + (R() - .5) * 34 }));
  const roads = EDGES.map(([a, b]) => { const A = regs[a], B = regs[b], dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz), p = (R() - .5) * 60, q = (R() - .5) * 36, pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26, s = Math.sin(Math.PI * t) * p + Math.sin(Math.PI * 2 * t) * q; pts.push({ x: A.x + dx * t - dz / l * s, z: A.z + dz * t + dx / l * s }); } return { a, b, pts }; });
  // vägavståndet läggs i ett rutnät: marken frågar efter det hundratusentals gånger
  const C = 4, W = Math.ceil((BIGX * 2 + 80) / C), Hh = Math.ceil((BIGZ * 2 + 80) / C), g = new Float32Array((W + 1) * (Hh + 1)).fill(60), ox = W * C / 2, oz = Hh * C / 2;
  for (const { pts } of roads) for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z, ll = dx * dx + dz * dz, x0 = Math.max(0, (Math.min(a.x, b.x) - 46 + ox) / C | 0), x1 = Math.min(W, (Math.max(a.x, b.x) + 46 + ox) / C | 0), z0 = Math.max(0, (Math.min(a.z, b.z) - 46 + oz) / C | 0), z1 = Math.min(Hh, (Math.max(a.z, b.z) + 46 + oz) / C | 0);
    for (let j = z0; j <= z1; j++) for (let k = x0; k <= x1; k++) { const x = k * C - ox, z = j * C - oz, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / ll, 0, 1), d = Math.hypot(a.x + dx * t - x, a.z + dz * t - z), o = j * (W + 1) + k; if (d < g[o]) g[o] = d; } }
  const laneDist = (x, z) => { const u = clamp((x + ox) / C, 0, W - .01), v = clamp((z + oz) / C, 0, Hh - .01), i = u | 0, j = v | 0, p = u - i, q = v - j, o = j * (W + 1) + i; return (g[o] * (1 - p) + g[o + 1] * p) * (1 - q) + (g[o + W + 1] * (1 - p) + g[o + W + 2] * p) * q; };
  // nästena en bit från fästningen, på den sida som ligger längst från vägarna
  const nests = regs.slice(0, CAP).map((r, i) => { let best = null, m = -1; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, x = r.x + Math.cos(a) * 66, z = r.z + Math.sin(a) * 66; if (Math.abs(x) > BIGX * .8 || Math.abs(z) > BIGZ * .82 || (r.k === 'coast' && x * r.x > r.x * r.x)) continue; const d = laneDist(x, z); if (d > m) { m = d; best = { x, z }; } } return { ...best, cost: [0, 150, 180, 240, 280, 340, 380, 420][i] }; });
  const bay = { x: regs[3].x + Math.sign(regs[3].x) * 98, z: regs[3].z + 20, r: 84 };
  return { regs, roads, laneDist, nests, bay, castles: [regs[0], regs[CAP]] };
}

export function bigTerrain(plan, noise, seed, riverZ) {
  const { regs, laneDist, bay } = plan, dist = (r, x, z) => Math.hypot((x - r.x) / 312, (z - r.z) / 404);
  // vilket landskap en plats hör till, det näst närmaste och hur mycket de blandas (0 till 0,5)
  const mix = (x, z) => { const X = x + (noise(x * .02, z * .02 + 9) - .5) * 80, Z = z + (noise(x * .02 + 40, z * .02) - .5) * 90; let a = 0, b = 1, da = 9, db = 9; for (let i = 0; i < 9; i++) { const d = dist(regs[i], X, Z); if (d < da) { db = da; b = a; da = d; a = i; } else if (d < db) { db = d; b = i; } } return [a, b, .5 * (1 - smooth(0, .13, db - da))]; };
  const regionAt = (x, z) => mix(x, z)[0], share = (x, z, i) => { const [a, b, t] = mix(x, z); return a === i ? 1 - t : b === i ? t : 0; };
  const SHAPE = { frost: [36, 54], mine: [28, 42] }, peaks = [], mr = rng(seed * 13 + 7);
  for (const r of regs) for (let i = 0, n = 0; i < 260 && n < r.peaks; i++) {
    const R = (r.k === 'frost' || r.k === 'mine' ? 27 : 24) + mr() * 13, x = r.x + (mr() - .5) * 300, z = r.z + (mr() - .5) * 380;
    if (Math.abs(x) > BIGX * .86 || Math.abs(z) > BIGZ * .86 || laneDist(x, z) < R + 9 || Math.hypot(x - r.x, z - r.z) < R + 44 || Math.hypot(x - bay.x, z - bay.z) < R + bay.r || plan.nests.some(n => Math.hypot(n.x - x, n.z - z) < R + 18) || peaks.some(p => Math.hypot(p.x - x, p.z - z) < R + p.r + 8) || [0, 1].some(k => Math.abs(z - riverZ(k, x)) < R + 9)) continue;
    const a = mr() * 6.28, s = SHAPE[r.k] || [20, 32]; n++; peaks.push({ x, z, r: R, h: s[0] + mr() * (s[1] - s[0]), bumps: [0, 2.2].map(q => ({ x: Math.cos(a + q) * R * .42, z: Math.sin(a + q) * R * .42, k: .5 + mr() * .22, r: R * .56 })) });
  }
  const hill = (x, z) => { let top = 0; for (const p of peaks) { const dx = x - p.x, dz = z - p.z; if (dx > p.r * 1.25 || dx < -p.r * 1.25 || dz > p.r * 1.25 || dz < -p.r * 1.25) continue; const rough = (noise(x * .11 + 11, z * .11) - .5) * .34, part = (l, h) => { const q = clamp(1 - l + rough * (1 - Math.max(0, .25 - l) * 3), 0, 1); return h * Math.pow(q, 1.3); }; let y = part(Math.hypot(dx, dz) / p.r, p.h); for (const b of p.bumps) y = Math.max(y, part(Math.hypot(dx - b.x, dz - b.z) / b.r, p.h * b.k)); if (y > top) top = y; } return top; };
  const height = (x, z) => {
    const ld = laneDist(x, z), wild = smooth(5, 24, ld); let h = 1.9 + (noise(x * .03, z * .03) * 1.7 + noise(x * .08 + 50, z * .08) * .5) * wild;
    if (ld > 10) { const m = share(x, z, 4); if (m) h -= smooth(.5, .62, noise(x * .05 + 70, z * .05) * .72 + noise(x * .13 + 5, z * .13 + 8) * .28) * 4.4 * m * smooth(10, 20, ld); }
    const db = Math.hypot(x - bay.x, z - bay.z); if (db < bay.r) h += (-4.6 - h) * smooth(bay.r, bay.r - 34, db + (noise(x * .05, z * .05 + 20) - .5) * 24) * smooth(8, 24, ld);
    const m = hill(x, z) * smooth(8, 20, ld); if (m > 0) h = Math.max(h, 2) + m;
    for (let i = 0; i < 2; i++) { const d = Math.abs(z - riverZ(i, x)); if (d < 13) h += (-2.6 - h) * smooth(12, 4, d) * smooth(4.5, 8, ld); }
    for (const r of regs) { const d = Math.abs(x - r.x) + Math.abs(z - r.z); if (d < 46) h = 2 + (h - 2) * smooth(16, 30, Math.hypot(x - r.x, z - r.z)); }
    for (const q of plan.nests) { const dn = Math.hypot(x - q.x, z - q.z); if (dn < 19) h += (7 - h) * smooth(19, 8, dn); }
    const e = Math.pow(Math.abs(x) / (BIGX * .925), 9) + Math.pow(Math.abs(z) / (BIGZ * .935), 11) + (noise(x * .03 + 30, z * .03) - .5) * .45 + (noise(x * .08, z * .08 + 60) - .5) * .15;
    return h + (-5 - h) * smooth(.62, 1.05, e);
  };
  // broarna: där en väg korsar en flod
  const bridges = []; for (const { pts } of plan.roads) for (let k = 0; k < 2; k++) for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], fa = a.z - riverZ(k, a.x), fb = b.z - riverZ(k, b.x); if (fa * fb < 0) { const t = fa / (fa - fb); bridges.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, r: Math.atan2(b.x - a.x, b.z - a.z) }); } }
  return { height, noise, laneDist, laneX: () => 0, peaks, mix, regionAt, regs, bridges, plan };
}

// Allt som händer i det stora riket. A är simuleringens egna verktyg
export function realm(S, A, save) {
  const { D, R, H, emit, enemy, foe, both } = A, plan = S.terrain.plan, ally = both ? 2 : 0, old = save?.w && save.w.v !== 2, w = old ? { ...save.w, b: null, cm: null, lh: null, st: save.w.st.map((s, i) => s === 3 ? 3 : save.w.lo?.[i] ? 1 : 0) } : save?.w, FW = 25, FH = 32;
  const regs = plan.regs.map((r, i) => ({ i, k: r.k, x: r.x, z: r.z, base: r.lvl + A.loop * 12, lvl: r.lvl, def: REG[i], state: w?.st?.[i] ?? (i ? 0 : 3), guard: w?.g?.[i] || 0, packs: [], sites: [], prog: 0, lord: null, lost: w?.lo?.[i] || 0 }));
  // state: 0 uppgiften återstår, 1 fästningen är öppen, 2 herren är framme, 3 fritt
  const W = S.big = { regs, target: w?.tg ?? 1, attack: null, attT: w?.at ?? 190, fog: new Uint8Array(FW * FH), fogN: 0, FW, FH, here: 0, plan, skirT: 12, siege: 0 };
  if (w?.f) for (let i = 0; i < FW * FH; i++) W.fog[i] = +w.f[i] || 0;
  const free = () => regs.filter(r => r.i && r.i < CAP && r.state === 3).length; W.free = free; W.open = () => free() >= NEED;
  const near = (o, d) => Math.hypot(o.x - D.x, o.z - D.z) < d, level = r => r.state === 3 ? r.base : Math.min(r.base + 3, Math.max(r.base, D.level - 1));
  W.levelAt = (x, z) => regs[S.terrain.regionAt(x, z)].lvl;
  const spot = (x, z, min = 13, rnd = R) => { for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, d = i * .8, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, h = H(X, Z); if (h > 1.2 && h < 6 && S.terrain.laneDist(X, Z) > min && !S.buildings.some(b => Math.hypot(b.x - X, b.z - Z) < 16) && plan.nests.every(n => Math.hypot(n.x - X, n.z - Z) > 20) && Math.abs(X) < BIGX * .84 && Math.abs(Z) < BIGZ * .86) return { x: X, z: Z }; } return null; };

  // ---- det som står i varje landskap ----
  for (const r of regs) {
    if (r.i === 0 || r.i === CAP) { for (const [x, z] of r.i ? [[-25, -22], [25, -22], [-25, 22], [25, 22]] : [[-22, -8], [22, -8]]) A.addB('tower', r.i ? 1 : ally, r.x + x, r.z + z, r.i); continue; }
    r.fort = A.addB('fort', 1, r.x, r.z, r.i); for (const s of [-1, 1]) r.towers = [...(r.towers || []), A.addB('tower', 1, r.x + s * 15, r.z + (R() - .5) * 12, r.i)];
    const { kind, n } = r.def; if (!kind) continue; const a0 = R() * 6.28;
    for (let k = 0; k < n; k++) {
      let p; if (kind === 'ship') { const a = a0 + k / n * 6.28, b = plan.bay; for (let q = b.r * .5; q > 4 && !p; q -= 5) { const x = b.x + Math.cos(a) * q, z = b.z + Math.sin(a) * q; if (H(x, z) < -2.5) p = { x, z }; } p ||= { x: b.x + k * 9 - 18, z: b.z }; }
      else for (let q = 0; q < 12 && !p; q++) { const a = a0 + (k + q * .3) / n * 6.28; p = spot(r.x + Math.cos(a) * 104, r.z + Math.sin(a) * 118, 11); }
      if (!p) continue; const b = A.addB(kind, 1, p.x, p.z, r.i); if (kind === 'ship') { b.y = -.4; b.a = a0 + k; b.cx = p.x; b.cz = p.z; } r.sites.push(b); r.packs.push({ x: p.x, z: p.z, site: b, mix: kind === 'ship' ? ['harpy'] : r.def.packs[k % r.def.packs.length], land: kind !== 'ship' });
    }
  }
  A.villages(regs.flatMap(r => { const a = R() * 6.28; return [0, 2.4].map(q => [r.x + Math.cos(a + q) * (74 + R() * 24), r.z + Math.sin(a + q) * (80 + R() * 30), r.i ? 1 : ally, r.i]); }));
  if (w?.b) w.b.forEach((v, i) => { const b = S.buildings[i]; if (!b) return; b.side = v / 10000 | 0; v %= 10000; b.hp = v / 1000 * b.maxHp; if (b.hp <= 0) b.dead = 60; });
  if (old) for (const r of regs) if (r.i && r.state === 3) for (const b of S.buildings) if (b.lane === r.i) b.side = b.kind === 'house' ? 2 : b.kind === 'fort' || b.kind === 'tower' ? ally : b.side; // äldre sparning: uppgifterna har bytt plats
  // herrelösa flockar mellan byarna
  A.places(regs, spot);
  // lägren: varje flock hör hemma någonstans man kan se, och är borta för gott när lägret brinner
  { const cr = rng(S.seed * 31 + 5); let q = 0; for (const r of regs) { r.camps = []; const n = r.def.n2 || 3, a0 = cr() * 6.28; for (let k = 0; k < n; k++) { let p; for (let j = 0; j < 10 && !p; j++) { const a = a0 + (k + j * .23) / n * 6.28; p = spot(r.x + Math.cos(a) * 86, r.z + Math.sin(a) * 96, 12, cr); } if (!p) continue; const b = A.addB(r.def.side, 1, p.x, p.z, r.i), f = w?.cm?.[q++]; if (f !== undefined) { b.hp = f * b.maxHp; if (b.hp <= 0) b.dead = 60; } r.camps.push(b); r.packs.push({ x: p.x, z: p.z, site: b, camp: 1, mix: r.def.side === 'roost' ? ['harpy'] : r.def.packs[(k + 1) % r.def.packs.length], land: true }); } } }
  // stora skattväktare bor för sig själva, så att de inte ser ut att höra till fortet eller uppdraget
  for (const p of S.pois) if (p.guard && p.guard !== 'camp') {
    const i = S.terrain.regionAt(p.x, p.z), foes = S.buildings.filter(b => b.side === 1 && b.kind !== 'house'), gap = (x, z) => Math.min(...foes.map(b => Math.hypot(b.x - x, b.z - z))); if (gap(p.x, p.z) >= 80) continue;
    let best = null, top = -1e9;
    for (let x = p.x - 204; x <= p.x + 204; x += 12) for (let z = p.z - 204; z <= p.z + 204; z += 12) { const h = H(x, z); if (h < 1.2 || h > 6 || Math.abs(x) > BIGX * .84 || Math.abs(z) > BIGZ * .86 || S.terrain.regionAt(x, z) !== i || S.terrain.laneDist(x, z) < 16 || plan.nests.some(n => Math.hypot(n.x - x, n.z - z) < 50) || S.pois.some(q => q !== p && Math.hypot(q.x - x, q.z - z) < 30) || S.buildings.some(b => Math.hypot(b.x - x, b.z - z) < 20)) continue; const g = Math.min(80, gap(x, z)) * 10 - Math.hypot(x - p.x, z - p.z); if (g > top) { top = g; best = { x, z, y: h }; } }
    if (best) Object.assign(p, best);
  }
  for (const p of S.pois) if (p.guard && !p.taken) regs[S.terrain.regionAt(p.x, p.z)].packs.push({ x: p.x + 5, z: p.z + 5, poi: p, land: true, mix: null });

  const scale = r => { r.lvl = level(r); for (const b of S.buildings) if (b.lane === r.i && b.side === 1 && b.kind !== 'house') { const f = b.hp / b.maxHp; b.maxHp = b.hp0 * A.grow(r.lvl) * A.hard; b.hp = f * b.maxHp; } };
  const party = (r, x, z, mix, n, more, side) => { const out = []; for (let i = 0; i < n; i++) { const t = mix[i % mix.length], wildOne = t === 'spider' || t === 'harpy' || t === 'golem' || t === 'wraith'; let X = x + (R() - .5) * 13, Z = z + (R() - .5) * 13; if (t !== 'harpy') for (let q = 0; q < 8 && H(X, Z) < .5; q++) { X += (r.x - X) * .1; Z += (r.z - Z) * .1; } out.push(enemy(t, side ?? (wildOne ? 3 : 1), r.i, X, Z, { lvl: r.lvl, hold: 1, home: { x: X, z: Z }, ...more })); } return out.filter(Boolean); };
  const spawn = (r, p) => {
    p.on = 1; let us;
    if (p.poi) { if (p.poi.taken) return; const g = p.poi.guard; if (g === 'camp') us = party(r, p.x, p.z, r.def.packs[0], 6); else us = [enemy(g, 3, r.i, p.x, p.z, { lvl: r.lvl + 1, hold: 1, boss: 1, alt: 9, home: { x: p.x, z: p.z }, sleep: p.poi.sleep ? 1 : 0 })]; if (us[0]) { A.mutate(us[0], g === 'camp' ? 1 : 2, g === 'camp' ? r.lvl : Math.min(7, r.lvl)); if (g !== 'camp') { us[0].treasure = 1; us[0].hp = us[0].maxHp = (p.poi.sleep ? 560 : 430) * A.grow(r.lvl) * A.hard; us[0].k *= .75; if (g === 'wyvern') us[0].size = Math.min(us[0].size, 1.05); } } }
    else { us = party(r, p.x, p.z, p.mix, 5 + (R() * 3 | 0) + (r.lvl > 9 ? 2 : 0), p.land ? {} : { afloat: 1 }); if (!p.land) us = us.filter(u => u.type === 'harpy' || (u.gone = 1, u.hp = 0)); const v = R(); if (us.length) { if (r.i && p.site && v < .35) A.mutate(us[0], 2, r.lvl); else if (v < .5) for (const u of us.slice(0, 1 + (R() * 2 | 0))) A.mutate(u, 1, r.lvl); } }
    // den första vakten vid förråden är en lärare: hård som sten tills man dyker in i guldringen
    if (r.i === 1 && p.site?.kind === 'depot' && !W.taught && !free() && us[0] && !S.units.some(u => u.teach && u.hp > 0 && !u.gone && u !== us[0])) { const u = us[0]; Object.assign(u, { boss: 1, teach: 1, rank: 2, mut: [], size: 1.9, side: 1, type: 'soldier' }); u.hp = u.maxHp = 330 * A.grow(r.lvl) * A.hard; u.k *= .5; }
    p.us = us;
  };
  const packStep = () => { for (const r of regs) { if (Math.abs(r.x - D.x) > 420 || Math.abs(r.z - D.z) > 470) { for (const p of r.packs) if (p.on) { for (const u of p.us || []) u.gone = 1; p.on = 0; } continue; }
    for (const p of r.packs) { const d = Math.hypot(p.x - D.x, p.z - D.z);
      if (p.on) { const live = (p.us || []).filter(u => u.hp > 0 && !u.gone); if (!live.length) { p.on = 0; p.dead = 1; p.t = S.time; } else if (d > 215) { for (const u of live) u.gone = 1; p.on = 0; } }
      else if (!(p.site?.hp <= 0) && (p.dead ? S.time - p.t > 280 && d > 130 && !p.poi : true)) { if (d < 150 && (d > 60 || !p.seen) && S.units.length < 130 && !(r.state === 3 && !p.camp && p.mix && p.mix[0] === 'soldier')) { p.dead = 0; p.seen = 1; spawn(r, p); } } } } };

  // ---- uppgifterna ----
  const left = r => r.sites.filter(b => b.hp > 0).length; W.left = left;
  const opened = r => { if (r.state) return; r.state = 1; W.escort = r.def.task === 'escort' ? null : W.escort; A.prize(.3); emit('opened', { reg: r.i, x: r.x, z: r.z }); };
  // vad som är skyddat just nu
  W.ward = b => { if (b.side !== 1) return false; const r = regs[b.lane]; if (!r || b.kind === 'house') return false; if (r.i === CAP) return !W.open() || (b.kind === 'castle' && S.towersLeft() > 0); if (b.kind === 'fort') return r.state === 0; if (b.kind === 'obelisk') return !(b.crack > 0); return false; };
  W.down = b => { // en byggnad har fallit
    const r = regs[b.lane]; if (!r) return; if (r.camps.includes(b)) { const n = r.camps.filter(q => q.hp > 0).length; A.prize(.06); A.dropGold(b.x, b.z, 6); emit('camp', { reg: r.i, n, of: r.camps.length }); if (!n) { A.prize(.15); A.drop(b.x, b.z, 2, r.lvl + 1); D.hoard += 20 + r.lvl * 6; } return; } if (!r.i) return; if (r.state < 3 && r.i !== CAP) W.target = r.i;
    if (r.sites.includes(b)) { if (r.def.task === 'beacons') { b.lit = 60; emit('beacon', { n: r.sites.filter(q => q.hp <= 0).length, of: r.sites.length }); } else emit('site', { reg: r.i, n: left(r) }); A.prize(.08); if (r.state === 0 && !left(r)) opened(r); else if (r.state === 0 && r.def.task === 'burn') { r.fort.hp *= .9; } if (b.kind === 'depot') A.lob('ball', { x: b.x, y: b.y + 3, z: b.z }, b.x, b.z, .15, 15, 130 * A.grow(r.lvl), 'foes'); }
    if (b.kind === 'fort') { if (r.lost) return liberate(r); r.state = 2; lord(r); }
  };
  const lord = r => { const t = r.def.lord, big = { soldier: 3.4, spider: 3.6, wraith: 3.2, golem: 2.3, troll: 1.25, wyvern: 1.3 }[t], u = enemy(t, 3, r.i, r.x, r.z + 14, { lvl: r.lvl + 2, hold: 1, boss: 1, lord: r.i, home: { x: r.x, z: r.z + 14 }, alt: 10 }); A.mutate(u, 3, Math.min(17, r.lvl)); u.size = big; u.hp = u.maxHp = (r.i === 1 ? 620 : 1050 + r.i * 150) * A.grow(r.lvl + 1) * A.hard; u.kit = r.k; if (t === 'golem') u.shell = 1; if (r.i === 1) u.k *= .7; if (w?.lh?.[r.i]) { u.hp *= w.lh[r.i]; w.lh[r.i] = 0; } u.k *= 1.25; r.lord = u; emit('lord', { reg: r.i, x: u.x, y: H(u.x, u.z), z: u.z }); };
  const liberate = r => {
    if (r.state === 3) return; const first = !r.lost; r.state = 3; if (r.lord) for (const u of S.units) if (u.lord === r.i && u !== r.lord) u.gone = 1; r.lost = 0; r.lord = null; for (const b of S.buildings) if (b.lane === r.i && (b.kind === 'fort' || b.kind === 'tower')) { b.side = ally; b.hp = b.maxHp = b.hp0 * A.grow(r.lvl) * 1.5; }
    for (const v of S.villages) if (v.reg === r.i) { v.side = 2; for (const h of v.houses) { h.side = 2; if (h.hp <= 0) h.dead = 82; } } S.nests[r.i] = 1; for (const u of S.units) if (u.lane === r.i && u.side === 1 && near(u, 200)) u.fear = 9; for (const p of r.packs) if (p.mix?.[0] === 'soldier') p.t = 1e9;
    if (first) { const [k, v] = r.def.boon; S.boons[r.k] = Math.max(1, (S.boons[r.k] || 0) + (A.loop && S.boons[r.k] <= A.loop ? 1 : S.boons[r.k] ? 0 : 1)); A.restat(); A.prize(.55); D.hoard += 60 + r.lvl * 14; emit('boon', { k, v }); }
    W.attT = Math.max(W.attT, 150); emit('freed', { reg: r.i, x: r.x, z: r.z, first }); if (W.target === r.i) W.target = next().i;
  };
  W.summon = i => lord(regs[i]);
  W.killed = u => { if (u.lord !== undefined) { const r = regs[u.lord]; for (let i = 0; i < 3; i++) A.drop(u.x + (i - 1) * 3, u.z, i ? Math.max(2, rollRarity(R, 3, D.gearSum.luck)) : 2, r.lvl + 2); A.dropGold(u.x, u.z, 16); liberate(r); } if (u.duel) { A.drop(u.x, u.z, 2, regs[DUEL].lvl + 1); opened(regs[DUEL]); } if (u.captain && W.attack) held(true); if (u.teach) { W.taught = 1; A.drop(u.x, u.z, 1, regs[1].lvl + 1); emit('taught', {}); } };
  // nästa landskap på tur: det lättaste som gränsar till fri mark
  const borders = r => plan.roads.some(e => (e.a === r.i && regs[e.b].state === 3) || (e.b === r.i && regs[e.a].state === 3));
  const next = () => regs.filter(r => r.i && r.i < CAP && r.state !== 3).sort((a, b) => (borders(b) - borders(a)) || a.base - b.base)[0] || regs[CAP]; W.next = next; W.borders = borders;
  const PASS = plan.roads.find(e => e.a === 4 && e.b === 5).pts.slice(9), convoy = r => { const p = PASS; W.escort = { t: 0, amb: 0, us: [0, 1, 2].map(i => enemy('wagon', ally, 5, p[0].x, p[0].z + i * 6, { escort: 1, lvl: r.lvl, route: p, leg: 1, wait: i * 1.4, hp: 1, maxHp: 1 })) }; for (const u of W.escort.us) u.hp = u.maxHp = 420 * A.bite(r.lvl) * 1.5; emit('convoy', {}); };
  const taskStep = (r, dt) => {
    const t = r.def.task;
    if (t === 'dens' || t === 'wards') for (const b of r.sites) if (b.crack > 0 && (b.crack -= dt) > 0) ; else if (b.hp > 0 && near(b, t === 'dens' ? 52 : 40) && !D.dead) { b.act = (b.act ?? 4) - dt; if (b.act < 0) { if (t === 'dens') { b.act = 9; if (S.units.filter(u => u.type === 'spider').length < 16) { party(r, b.x, b.z, ['spider'], 2, { brood: 1 }); emit('hatchling', { x: b.x, y: b.y, z: b.z }); } } else { b.act = 3.4; A.lob('sky', { x: D.x, y: 40, z: D.z }, D.x + Math.sin(D.yaw) * D.speed * 1.1, D.z + Math.cos(D.yaw) * D.speed * 1.1, 1.5, 4.5, 10 * A.bite(r.lvl), 'dragon'); S.bombs[S.bombs.length - 1].lure = b; } } }
    if (t === 'beacons' && r.state === 0) for (const b of r.sites) if (b.hp <= 0 && b.lit > 0 && (b.lit -= dt) <= 0) { b.hp = b.maxHp; emit('rebuilt', b); emit('beaconOut', {}); }
    if (t === 'escort' && r.state === 0) {
      const e = W.escort, s = PASS[0]; if (!e) { if (near(s, 46) && !D.dead && !(W.escWait > S.time)) convoy(r); return; }
      const live = e.us.filter(u => u.hp > 0 && !u.gone); if (e.us.some(u => u.there)) { r.fort.hp = r.fort.maxHp * .35; for (const u of e.us) if (u.hp > 0) u.gone = 1; opened(r); return; }
      if (!live.length) { W.escort = null; W.escWait = S.time + 25; emit('convoyLost', {}); return; }
      const lead = Math.max(...live.map(u => u.leg)); for (let k = 0; k < 3; k++) if (lead >= [3, 7, 11][k] && !(e.amb >> k & 1)) { e.amb |= 1 << k; const p = PASS[Math.min(PASS.length - 1, lead + 2)], us = party(r, p.x + (R() - .5) * 20, p.z, k > 1 ? ['golem', 'soldier', 'archer', 'ballista'] : ['soldier', 'soldier', 'archer', 'golem'], 6 + k, { hold: 0, route: PASS.slice(0, lead + 1).reverse(), leg: 0 }, 1); if (us[0]) A.mutate(us[0], 1, r.lvl); emit('ambush', {}); }
    }
    if (t === 'duel' && r.state === 0) { if (!r.drake || r.drake.gone) { if (near(r, 170)) { const p = r.drakeAt ??= spot(r.x + 70 * Math.sign(plan.nests[DUEL].x > r.x ? -1 : 1), r.z - 40, 0) || { x: r.x, z: r.z - 60 }; r.drake = enemy('wyvern', 3, r.i, p.x, p.z, { lvl: r.lvl + 1, hold: 1, boss: 1, duel: 1, alt: 10, home: p }); A.mutate(r.drake, 3, r.lvl); r.drake.size = 1.7; r.drake.hp = r.drake.maxHp = 1700 * A.grow(r.lvl + 1) * A.hard; } } else if (!near(r, 290)) { r.drake.gone = 1; } }
    if (r.state === 2 && !(r.lord?.hp > 0 && !r.lord.gone)) lord(r); // sparat spel mitt i striden
  };
  const shipStep = dt => { for (const b of regs[3].sites) if (b.hp > 0) { b.a += dt * .11; const x = b.cx + Math.cos(b.a) * 13, z = b.cz + Math.sin(b.a) * 13; if (H(x, z) < -1.4) { b.x = x; b.z = z; } b.rot = -b.a;
    // bredsidan: kanonerna sitter på sidorna, så den som kommer i för eller akter går fri
    if (near(b, 36) && !D.dead && regs[3].state === 0 && (b.gun = (b.gun ?? 1.5) - dt) < 0) { const a = Math.atan2(D.x - b.x, D.z - b.z) - b.rot, s = Math.sin(a); if (Math.abs(s) < .6) { b.gun = .3; continue; } b.gun = 2.8; const q = b.rot + (s > 0 ? 1 : -1) * Math.PI / 2; for (let i = -2; i < 3; i++) S.shots.push({ kind: 'orb', dumb: 1, side: 1, x: b.x + Math.sin(b.rot) * i * 3.2, y: D.y, z: b.z + Math.cos(b.rot) * i * 3.2, vx: Math.sin(q) * 17, vy: 0, vz: Math.cos(q) * 17, v: 17, dmg: 13 * A.bite(regs[3].lvl), tgt: D, air: true, life: 2.2 }); emit('shoot', { kind: 'bolt', x: b.x, z: b.z }); } } };

  // ---- fiendens motanfall ----
  const held = won => { const a = W.attack; W.attack = null; W.attT = 290 + R() * 100 - Math.min(60, free() * 12); for (const u of S.units) if (u.army) { u.army = 0; u.fear = 6; u.fade = 14; } if (won) { D.hoard += 40 + regs[a.reg].lvl * 8; A.prize(.18); A.drop(D.x, D.z, Math.max(1, rollRarity(R, 2, D.gearSum.luck)), regs[a.reg].lvl + 1); } emit('held', { reg: a.reg, won }); };
  const lose = a => { const r = regs[a.reg]; W.attack = null; W.attT = 170; for (const u of S.units) if (u.army) u.fade = 6;
    if (r.guard > 0) { r.guard--; emit('held', { reg: r.i, guard: 1 }); return; }
    if (!r.i) { const c = S.castle[0]; c.hp -= c.maxHp * .34; emit('stomp', { x: c.x, y: c.y, z: c.z }); if (c.hp <= 0) { c.hp = 0; c.dead = 0; emit('collapse', c); S.over = 'lose'; emit('over', {}); } else emit('homeHit', { f: c.hp / c.maxHp }); return; }
    r.state = 1; r.lost = 1; S.nests[r.i] = 0; for (const b of S.buildings) if (b.lane === r.i && (b.kind === 'fort' || b.kind === 'tower')) { b.side = 1; b.hp = b.maxHp = b.hp0 * A.grow(r.lvl) * A.hard * .7; } for (const v of S.villages) if (v.reg === r.i) { v.side = 1; for (const h of v.houses) h.side = 1; } emit('lost', { reg: r.i }); };
  // hemborgen hotas bara när fienden har tagit tillbaka ett landskap intill den
  const breach = W.breach = () => !both && plan.roads.some(e => (e.a === 0 || e.b === 0) && regs[e.a || e.b].lost && regs[e.a || e.b].state !== 3);
  const attackStep = dt => {
    const a = W.attack;
    if (!a) { if (free() < 1 || S.rival || regs[W.here].state === 2 || W.escort || D.level < 4 || (W.attT -= dt) > 0) return; const all = regs.filter(r => r.state === 3 && (r.i || breach()) && plan.roads.some(e => (e.a === r.i && regs[e.b].state !== 3) || (e.b === r.i && regs[e.a].state !== 3))); if (!all.length) { W.attT = 60; return; }
      const r = all[R() * all.length | 0], e = plan.roads.filter(e => (e.a === r.i && regs[e.b].state !== 3) || (e.b === r.i && regs[e.a].state !== 3)), q = e[R() * e.length | 0]; W.attack = { reg: r.i, from: q.a === r.i ? q.b : q.a, road: q, t: 120, on: 0, away: 0 }; emit('attack', { reg: r.i }); return; }
    const r = regs[a.reg], pts = a.road.a === r.i ? [...a.road.pts].reverse() : a.road.pts, here = near(r, 150);
    if (!a.on) { a.t -= dt; const k = clamp(Math.floor((1 - a.t / 120) * 17), 0, 17); a.x = pts[k].x; a.z = pts[k].z; if (a.t <= 0 && !here) return lose(a);
      if (here && a.t < 100 || a.t <= 0) { a.on = 1; r.lvl = Math.max(r.base, level(regs[a.from])); const from = pts.length - 9, p = pts[from], go = pts.slice(from); for (let s = 0; s < 3; s++) { const q = pts[Math.max(0, from - s * 2)]; for (const u of party(r, q.x, q.z, ['soldier', 'soldier', 'archer', 'soldier', s ? 'mage' : 'ballista', 'archer'], 5 + Math.min(3, r.lvl / 7 | 0), { hold: 0, army: 1, route: go, leg: 0 }, 1)) if (R() < .12) A.mutate(u, 1, r.lvl); } const c = enemy('soldier', 1, r.i, p.x, p.z, { lvl: r.lvl + 1, army: 1, captain: 1, route: go, leg: 0 }); A.mutate(c, 2, r.lvl); a.cap = c; for (let i = 0; i < 6 + r.guard * 3; i++) { const u = enemy(i % 3 ? 'soldier' : 'archer', ally, r.i, r.x + (R() - .5) * 16, r.z + (R() - .5) * 16, { lvl: r.lvl, hold: 1, home: { x: r.x, z: r.z }, fade: 160 }); if (u && both) u.side = 2; } emit('battle', { reg: r.i }); } return; }
    a.x = a.cap.x; a.z = a.cap.z; a.away = here || near(a.cap, 120) ? 0 : a.away + dt; if (a.away > 40) lose(a); else if (!S.units.some(u => u.army && u.hp > 0)) held(true);
    if (a.cap.hp > 0 && Math.hypot(a.cap.x - r.x, a.cap.z - r.z) < 17 && r.i) { const f = S.buildings.find(b => b.kind === 'fort' && b.lane === r.i); f.hp -= f.maxHp * .02 * dt; if (f.hp < f.maxHp * .05) lose(a); }
  };
  // småstrider på vägarna mellan fri och ockuperad mark, bara där draken ser dem
  const skirmish = dt => { if (both || (W.skirT -= dt) > 0) return; W.skirT = 24; for (const e of plan.roads) { const a = regs[e.a], b = regs[e.b]; if ((a.state === 3) === (b.state === 3)) continue; const m = e.pts[13], d = Math.hypot(m.x - D.x, m.z - D.z); if (d > 165 || d < 30 || S.units.length > 105) continue; const mine = a.state === 3 ? e.pts : [...e.pts].reverse(), foes = [...mine].reverse(), r = a.state === 3 ? b : a; for (const [side, road, mix] of [[0, mine, ['soldier', 'soldier', 'archer', 'soldier', 'mage']], [1, foes, ['soldier', 'archer', 'soldier', 'soldier']]]) party(r, road[7].x, road[7].z, mix, 5, { hold: 0, route: road.slice(8, 20), leg: 0, fade: 75 }, side); } };

  // patruller marscherar mellan forten så att vägarna aldrig är tomma
  W.patT = 6; const patrol = dt => { if ((W.patT -= dt) > 0) return; W.patT = 16; if (S.units.length > 110 || S.units.filter(u => u.patrol && u.hp > 0).length > 9) return; const o = []; for (const e of plan.roads) e.pts.forEach((p, i) => { const d = Math.hypot(p.x - D.x, p.z - D.z); if (d > 85 && d < 135 && i > 2 && i < 24) o.push([e, i]); }); if (!o.length) return; const [e, i] = o[R() * o.length | 0], p = e.pts[i], r = regs[S.terrain.regionAt(p.x, p.z)], own = r.state === 3; if (own && both) return;
    const fwd = e.pts.slice(i + 1), back = e.pts.slice(0, i).reverse(), end = q => q.length && Math.hypot(q[Math.min(q.length - 1, 6)].x - D.x, q[Math.min(q.length - 1, 6)].z - D.z); const route = end(fwd) < end(back) ? fwd : back; for (const u of party(r, p.x, p.z, own ? ['soldier', 'archer', 'soldier'] : ['soldier', 'soldier', 'archer', r.lvl > 5 ? 'mage' : 'archer'], own ? 4 : 5, { hold: 0, route, leg: 0, fade: 80, patrol: 1 }, own ? ally : 1)) u.patrol = 1; };

  let slow = 0;
  W.step = dt => {
    const h = S.terrain.regionAt(D.x, D.z); if (h !== W.here || !W.seen) { W.here = h; W.seen = 1; const r = regs[h]; if (r.state !== 3) scale(r); else r.lvl = level(r); emit('enter', { reg: h, lvl: r.lvl }); }
    if ((slow -= dt) < 0) { slow = .4; packStep(); const i0 = (D.x + BIGX) / 40, j0 = (D.z + BIGZ) / 40; for (let j = Math.max(0, j0 - 3 | 0); j <= Math.min(FH - 1, j0 + 3); j++) for (let i = Math.max(0, i0 - 3 | 0); i <= Math.min(FW - 1, i0 + 3); i++) if (!W.fog[j * FW + i] && Math.hypot(i + .5 - i0, j + .5 - j0) < 2.7) { W.fog[j * FW + i] = 1; W.fogN++; } }
    const r = regs[h]; if (r.i && (r.state < 3)) taskStep(r, dt); if (h !== 5 && regs[5].state === 0 && (W.escort || near(PASS[0], 60))) taskStep(regs[5], dt); if (h === DUEL || !regs[DUEL].drake) ; else if (regs[DUEL].state === 0) taskStep(regs[DUEL], dt); shipStep(dt); attackStep(dt); skirmish(dt); patrol(dt);
    for (const u of S.units) if (u.fade && (u.fade -= dt) <= 0 && !near(u, 60)) u.gone = 1;
    // små garnisoner lagar försvaret
    for (const b of S.buildings) if (b.side === ally && b.hp > 0 && b.hp < b.maxHp && b.kind !== 'castle' && !W.attack) b.hp = Math.min(b.maxHp, b.hp + b.maxHp * .01 * dt);
  };
  W.known = (x, z) => W.fog[clamp((z + BIGZ) / 40 | 0, 0, FH - 1) * FW + clamp((x + BIGX) / 40 | 0, 0, FW - 1)] > 0;
  W.garrison = () => { for (const r of regs) if (r.state === 3) r.guard++; };
  // vad draken ska göra härnäst: landskap, steg och plats
  W.goal = war => {
    if (war && W.attack && (W.attack.on || !S.units.some(u => u.boss && near(u, 60)))) return { k: 'defend', reg: W.attack.reg, at: W.attack.on ? W.attack : regs[W.attack.reg], t: W.attack.on ? 0 : W.attack.t };
    const here = regs[W.here], r = regs[W.target].state === 3 ? next() : regs[W.target], c = l => l.sort((a, b) => Math.hypot(a.x - D.x, a.z - D.z) - Math.hypot(b.x - D.x, b.z - D.z))[0];
    if (r.i === CAP) return W.open() ? S.towersLeft() ? { k: 'walls', reg: CAP, at: c(S.buildings.filter(b => b.kind === 'tower' && b.side === 1 && b.lane === CAP && b.hp > 0)), n: S.towersLeft() } : { k: 'keep', reg: CAP, at: S.castle[1] } : { k: 'go', reg: next().i, at: next() };
    if (here !== r && !(r.i === 5 && r.state === 0 && (W.escort || near(PASS[0], 60)))) return { k: 'go', reg: r.i, at: r.def.task === 'escort' && r.state === 0 ? PASS[0] : r };
    if (r.state === 2) return { k: 'lord', reg: r.i, at: r.lord || r }; if (r.state === 1) return { k: 'fort', reg: r.i, at: r.fort };
    if (r.def.task === 'escort') return W.escort ? { k: 'convoy', reg: r.i, at: c(W.escort.us.filter(u => u.hp > 0)) || r } : { k: 'escort', reg: r.i, at: PASS[0] };
    if (r.def.task === 'duel') return { k: 'duel', reg: r.i, at: r.drake || r };
    return { k: r.def.task, reg: r.i, at: c(r.sites.filter(b => b.hp > 0)) || r, n: left(r), of: r.sites.length };
  };
  // landskapets uppdrag steg för steg: vad som är klart och hur långt man har kommit
  W.steps = r => { const f = b => 1 - clamp(b.hp / b.maxHp, 0, 1), t = r.def.task;
    if (r.i === CAP) { const n = S.buildings.filter(b => b.kind === 'tower' && b.lane === CAP), dn = n.filter(b => b.hp <= 0).length, c = S.castle[1]; return [{ k: 'lands', n: Math.min(NEED, free()), of: NEED }, { k: 'walls', n: dn, of: n.length }, { k: 'keep', f: f(c) }, { k: 'ruler', f: S.rival ? f(S.rival) : 0 }].map((s, i, l) => ({ ...s, f: s.f ?? s.n / s.of })).map(s => ({ ...s, done: s.f >= 1 })); }
    const lead = W.escort && t === 'escort' ? Math.max(0, ...W.escort.us.filter(u => u.hp > 0).map(u => u.leg)) / PASS.length : 0, n = r.sites.length - left(r);
    const one = r.state > 0 ? { k: 'task', f: 1, n: r.sites.length, of: r.sites.length } : t === 'escort' ? { k: 'task', f: lead } : t === 'duel' ? { k: 'task', f: r.drake?.hp > 0 && !r.drake.gone ? f(r.drake) : 0 } : { k: 'task', f: n / r.sites.length, n, of: r.sites.length };
    if (r.lost && r.state < 3) return [{ k: 'fort', f: f(r.fort), done: false }]; return [{ ...one, done: r.state > 0 }, { k: 'fort', f: r.state > 1 ? 1 : f(r.fort), done: r.state > 1 }, { k: 'lord', f: r.state === 3 ? 1 : r.lord ? f(r.lord) : 0, done: r.state === 3 }]; };
  W.taught = w?.tc || 0; W.save = () => ({ v: 2, tc: W.taught, st: regs.map(r => r.state), lo: regs.map(r => r.lost), g: regs.map(r => r.guard), lh: regs.map(r => r.state === 2 && r.lord?.hp > 0 ? +Math.max(.01, r.lord.hp / r.lord.maxHp).toFixed(2) : 0), tg: W.target, cm: regs.flatMap(r => r.camps.map(b => b.hp > 0 ? Math.max(.001, +(b.hp / b.maxHp).toFixed(3)) : 0)), at: Math.round(W.attT), f: Array.from(W.fog).join(''), b: S.buildings.map(b => (b.hp > 0 ? Math.max(1, Math.round(clamp(b.hp / b.maxHp, 0, 1) * 1000)) : 0) + b.side * 10000) });
  for (const r of regs) { r.lvl = level(r); if (r.i && r.state !== 3) scale(r); }
  return W;
}
