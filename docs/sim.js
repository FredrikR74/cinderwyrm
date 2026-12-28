// Spellogiken. Vet ingenting om grafik: allt som ska synas eller höras läggs i sim.ev.
import { CLASSIC } from './genes.js';
export const HALF_X = 250, HALF_Z = 330, CASTLE_Z = 224, VOLCANO = { x: 58, z: 6 };
// Hemnästet först, sedan två som går att bygga
export const NESTS = [{ x: -58, z: 128, cost: 0 }, { x: 58, z: 62, cost: 100 }, { x: -58, z: -62, cost: 220 }], NEST = NESTS[0];
export const riverZ = (i, x) => (i ? -112 : 100) + Math.sin(x * .022 + i * 2.4) * 17 + Math.sin(x * .06 + i) * 4;
export const MAX_LEVEL = 22;

export const UPGRADES = { heat: 4, wide: 3, reach: 3, lungs: 3, scale: 4, wings: 3, jaws: 3, roar: 3 };
// Utvecklingsvägar: en på nivå 5, en fördjupning på nivå 10
export const PATHS = { ember: { element: 'fire', cd: 9, next: ['magma', 'tyrant'] }, storm: { element: 'bolt', cd: 10, next: ['thunder', 'gale'] }, frost: { element: 'ice', cd: 12, next: ['winter', 'glacier'] } };
export const REALMS = {
  green:   { seed: 18, boss: 'shadow', needs: [] },
  snow:    { seed: 31, boss: 'giant', needs: ['green'] },
  desert:  { seed: 47, boss: 'king', needs: ['green'] },
  isles:   { seed: 58, boss: 'serpent', needs: ['snow', 'desert'] },
  volcano: { seed: 73, boss: 'ash', needs: ['isles'] },
};
// Vändningar: varje rike får en eller två, bestämda av drakens värld. r är hur svår den är och styr belöningen.
export const MODS = { night: 1, goldrush: 1, twins: 2, hordes: 1, mages: 2, brittle: 0, wildlands: 1, storm: 1, steel: 2, fog: 1 };
export function modsFor(world, node, loop = 0, count = 0) {
  if (!world) return []; const R = rng(world * 31 + REALMS[node].seed * 977 + loop * 7919), pool = Object.keys(MODS).filter(k => MODS[k] < 2 || count + loop > 0), out = [], n = count + loop > 0 && R() < .55 + loop * .3 ? 2 : 1;
  if (node === 'volcano') pool.splice(pool.indexOf('night'), 1); while (out.length < n) { const m = pool.splice(R() * pool.length | 0, 1)[0]; if ((m === 'night' && out.includes('fog')) || (m === 'fog' && out.includes('night'))) continue; out.push(m); } return out;
}
export const bonusOf = mods => mods.reduce((a, m) => a + MODS[m], 0);
export const RELICS = ['ember', 'gold', 'fang', 'feather', 'titan', 'hunger', 'horn', 'cutter', 'moon', 'greed', 'glass', 'clock', 'bane', 'thorn'];
export const open = (k, done) => !REALMS[k].needs.length || REALMS[k].needs.some(n => done.includes(n));
// Det man kan köpa i nästet
export const SHOP = {
  egg:    { max: 3, cost: n => [120, 240, 400][n] },
  hearth: { max: 3, cost: n => 70 + 70 * n },
  armor:  { max: 3, cost: n => [90, 170, 280][n] },
  rite:   { max: 3, cost: n => 80 + 60 * n },
  troops: { max: 99, cost: () => 70, war: true },
  repair: { max: 99, cost: () => 90, war: true },
};
const DIFF = { easy: [.75, .6], normal: [1, 1], hard: [1.22, 1.22] };

export const UNITS = {
  troll:    { hp: 620, speed: 3.5, range: 4, dmg: 26, cd: 2.4, xp: 170, air: 30 },
  wyvern:   { hp: 480, speed: 11, range: 0, dmg: 15, cd: 1.9, xp: 170, air: 30 },
  deer:     { hp: 14, speed: 6, range: 0, dmg: 0, cd: 9, xp: 3 },
  wagon:    { hp: 260, speed: 3.6, range: 0, dmg: 0, cd: 9, xp: 30 },
  soldier:  { hp: 30, speed: 3.4, range: 2,  dmg: 7,  cd: 1.0, xp: 4 },
  archer:   { hp: 20, speed: 3.2, range: 15, dmg: 5,  cd: 1.8, xp: 6,  air: 21, shot: 'arrow' },
  ballista: { hp: 75, speed: 2.0, range: 20, dmg: 20, cd: 3.4, xp: 18, air: 28, shot: 'bolt' },
  mage:     { hp: 45, speed: 2.8, range: 16, dmg: 13, cd: 3.2, xp: 20, air: 22, shot: 'orb' },
  hunter:   { hp: 65, speed: 8.0, range: 13, dmg: 9,  cd: 2.2, xp: 26, air: 18, shot: 'bolt' },
};
const TREE = 7;
const BUILD = { castle: { hp: 4500, r: 10 }, tower: { hp: 850, r: 3.5 }, house: { hp: 80, r: 2.4 }, fort: { hp: 620, r: 5.5 }, lair: { hp: 520, r: 5 } };

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const angDiff = (a, b) => { let d = (a - b) % 6.283185; if (d > 3.141593) d -= 6.283185; if (d < -3.141593) d += 6.283185; return d; };

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export function makeTerrain(seed, biome = 'green') {
  const hash = (x, z) => { let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const noise = (x, z) => {
    const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const laneX = (l, z) => ((l - 1) * 116 + Math.sin(z * .027 + l * 2 + seed) * 15) * (1 - smooth(150, CASTLE_Z - 6, Math.abs(z)));
  const laneDist = (x, z) => Math.min(Math.abs(x - laneX(0, z)), Math.abs(x - laneX(1, z)), Math.abs(x - laneX(2, z)));
  // Bergen: få men stora, mellan vägarna och längs kusterna. Varje berg är en huvudtopp med ett par lägre axlar.
  const SHAPE = { green: [26, 36], snow: [32, 46], desert: [15, 22], isles: [17, 26], volcano: [20, 28] }[biome], peaks = [], mr = rng(seed * 13 + 7), aim = 6 + (mr() * 3 | 0);
  if (biome === 'volcano') peaks.push({ x: VOLCANO.x, z: VOLCANO.z, r: 43, h: 50, crater: 1, bumps: [] });
  for (let i = 0; i < 500 && peaks.length < aim; i++) {
    const outer = peaks.filter(p => !p.crater && Math.abs(p.x) > 100).length < Math.ceil(aim * .6), sx = mr() < .5 ? -1 : 1, r = outer ? 31 + mr() * 9 : 27 + mr() * 5, x = sx * (outer ? 172 + mr() * 14 : 58), z = (mr() - .5) * 500;
    if (laneDist(x, z) < r + 9 || NESTS.some(n => Math.hypot(n.x - x, n.z - z) < r + 17) || Math.hypot(x, Math.abs(z) - CASTLE_Z) < r + 32 || peaks.some(p => Math.hypot(p.x - x, p.z - z) < r + p.r + 12) || [0, 1].some(k => Math.abs(z - riverZ(k, x)) < r + 8)) continue;
    const a = mr() * 6.28; peaks.push({ x, z, r, h: SHAPE[0] + mr() * (SHAPE[1] - SHAPE[0]), bumps: [0, 2.2].map(q => ({ x: Math.cos(a + q) * r * .42, z: Math.sin(a + q) * r * .42, k: .5 + mr() * .22, r: r * .56 })) });
  }
  const hill = (x, z) => { let top = 0; for (const p of peaks) {
    const dx = x - p.x, dz = z - p.z; if (Math.abs(dx) > p.r * 1.25 || Math.abs(dz) > p.r * 1.25) continue; const d = Math.hypot(dx, dz), rough = (noise(x * .11 + 11, z * .11) - .5) * .34; let y = 0;
    if (p.crater) { const v = smooth(p.r, 7, d); y = p.h * (.35 * v + .65 * v * v) - 21 * smooth(9, 1, d); }
    else { const part = (l, h) => { const q = clamp(1 - l + rough * (1 - Math.max(0, .25 - l) * 3), 0, 1); return h * (biome === 'desert' ? .5 * smooth(.02, .2, q) + .5 * smooth(.36, .5, q) : biome === 'isles' ? .75 * smooth(.02, .34, q) + .25 * q : Math.pow(q, 1.3)); }; y = part(d / p.r, p.h); for (const b of p.bumps) y = Math.max(y, part(Math.hypot(dx - b.x, dz - b.z) / b.r, p.h * b.k)); }
    top = Math.max(top, y); } return top; };
  const height = (x, z) => {
    const n = noise(x * .03, z * .03), ld = laneDist(x, z), wild = smooth(5, 24, ld), dc = Math.hypot(x, Math.abs(z) - CASTLE_Z);
    // fälten böljar bara ett par meter
    let h = 1.9 + (n * 1.7 + noise(x * .08 + 50, z * .08) * .5) * wild;
    if (biome === 'desert') h += Math.abs(Math.sin(x * .07 + z * .035 + n * 4)) * 1.3 * wild;
    if (biome === 'isles') h -= smooth(.47, .58, noise(x * .036 + 70, z * .036)) * 8 * smooth(12, 22, ld);
    const m = hill(x, z) * smooth(8, 20, ld); h = m > 0 ? Math.max(h, 2) + m : h;
    // floder från kust till kust, med vad där vägarna korsar
    for (let i = 0; i < 2; i++) { const d = Math.abs(z - riverZ(i, x)); if (d < 12) h += (-2.6 - h) * smooth(11, 3.5, d) * smooth(4.5, 8, ld) * (biome === 'volcano' ? smooth(38, 50, Math.hypot(x - VOLCANO.x, z - VOLCANO.z)) : 1); }
    h = 2 + (h - 2) * smooth(15, 28, dc);
    for (const q of NESTS) { const dn = Math.hypot(x - q.x, z - q.z); if (dn < 19) h += (7 - h) * smooth(19, 8, dn); }
    const e = Math.pow(Math.abs(x) / 228, 5) + Math.pow(Math.abs(z) / 306, 6) + (noise(x * .03 + 30, z * .03) - .5) * .45 + (noise(x * .08, z * .08 + 60) - .5) * .15;
    return h + (-5 - h) * smooth(.62, 1.05, e);
  };
  return { height, noise, laneX, laneDist, peaks };
}

// Gör om sparfiler från första versionen
export function migrate(v) {
  if (!v) return v; if (v.v === 3) { const n = v.nest; if (n && ('wall' in n || 'guard' in n)) { for (let i = 0; i < (n.wall || 0); i++) v.hoard += 60 + 60 * i; for (let i = 0; i < (n.guard || 0); i++) v.hoard += 80 + 70 * i; delete n.wall; delete n.guard; } // borttagna köp ger guldet tillbaka
    // Kartorna ritades om med flackare fält. Ett rike på gång börjar om, och det som köpts där betalas tillbaka
    if (v.b && v.land !== 2) { for (let i = 0; i < (v.rite || 0); i++) v.hoard += 80 + 60 * i; v.nests?.forEach((o, i) => { if (o && i) v.hoard += NESTS[i].cost; }); for (const k of ['b', 't', 'p', 'time', 'rivalDead', 'moon', 'twinDown', 'lives', 'nests', 'rite']) delete v[k]; v.node = null; }
    v.relics ??= []; v.worn ??= []; v.traits ??= []; return v; }
  if (v.v === 2) { const { b, time, rivalDead, lives, ...rest } = v; return { ...rest, v: 3, node: null }; }
  const ups = { ...v.ups }, path = ups.ice ? 'frost' : ups.bolt ? 'storm' : null; delete ups.ice; delete ups.bolt;
  return { v: 3, node: null, done: (v.realm || 1) > 1 ? ['green'] : [], loop: 0, diff: 'normal', stance: 'blue', level: v.level || 1, xp: v.xp || 0, ups, path, hoard: v.hoard || 0, kills: v.kills || 0, nest: {} };
}

export function createSim(save) {
  const node = save?.node || 'green', RE = REALMS[node], done = save?.done || [], loop = save?.loop || 0, stance = save?.stance || 'blue', both = stance === 'both', world = save?.world || 0;
  const mods = modsFor(world, node, loop, done.filter(k => k !== node).length), mod = k => mods.includes(k), bonus = bonusOf(mods), seed = RE.seed + loop * 101 + world * 7919;
  const UN = structuredClone(UNITS); if (mod('night') || mod('fog')) for (const k in UN) if (UN[k].air) UN[k].air *= mod('fog') ? .68 : .78; if (mod('steel')) UN.soldier.hp *= 1.6;
  const R = rng(seed), R2 = rng(seed + 3), terrain = makeTerrain(seed, node), H = terrain.height, [dHp, dDmg] = DIFF[save?.diff] || DIFF.normal;
  const depth = done.filter(k => k !== node).length + loop * 4, hard = (1 + depth * .5) * dHp, bite = (1 + depth * .25) * dDmg;
  const foe = o => o.side === 1 || o.side === 3 || (both && o.side === 0); // 0 och 1 är rikena, 2 är drakens egna, 3 är vilda
  const S = {
    seed, world, mods, bonus, relics: [...(save?.relics || [])], worn: [...(save?.worn || [])].slice(0, 3), moon: !!save?.moon, twin: mod('twins') && !save?.twinDown,
    node, stance, both, flip: stance === 'shadow', terrain, ev: [], units: [], shots: [], bombs: [], gold: [], buildings: [], trees: [], rocks: [], brood: [], villages: [], pois: [], nests: save?.nests || [1, 0, 0], buff: null, tribT: 30, rival: null, quest: null, questT: 40, foe,
    time: save?.time || 0, wave: 3, rivalDead: !!save?.rivalDead, over: null, pending: 0, kills: save?.kills || 0, lives: save?.lives ?? 5, nest: { egg: 0, hearth: 0, armor: 0, ...save?.nest, rite: save?.rite || 0 },
    input: { x: 0, z: 0, fire: false, dive: false, roar: false, grab: false, power: false, land: false },
  };
  const D = S.dragon = {
    x: NEST.x, z: NEST.z, y: 20, yaw: Math.PI * .8, speed: 0, turn: 0, level: save?.level || 1, xp: save?.xp || 0, ups: { ...save?.ups }, path: save?.path || null, path2: save?.path2 || null, dna: save?.dna || CLASSIC, name: save?.name || '', traits: save?.traits || [], gen: save?.gen || 1,
    hp: 1, breath: 100, firing: false, aim: 0, dive: 0, diveCd: 0, roarCd: 0, powCd: 0, gold: 0, hoard: save?.hoard || 0, dead: 0, calm: 9, slow: 0, tired: false, atNest: false, ground: false, held: null, dip: 0, egg: false, dps: 0, sweep: 0,
  };
  let dealt = 0, lavaT = 14, boltT = 8; const has = k => S.worn.includes(k), born = k => D.traits.includes(k); S.has = has;
  if (born('roar') && !D.ups.roar) D.ups.roar = 1;
  if (D.level >= 5 && !D.path) S.pending++; if (D.level >= 10 && !D.path2) S.pending++;
  const up = k => D.ups[k] || 0;
  const emit = (t, o) => S.ev.push({ ...o, t });
  const stat = S.stat = () => {
    D.armor = S.nest.armor; D.scale = .72 + .075 * (D.level - 1);
    D.maxHp = 100 + 15 * (D.level - 1) + 35 * up('scale') + Math.min(200, Math.floor(D.hoard / 100) * 10) + (born('thick') ? 30 : 0) + (has('titan') ? 80 : 0); if (has('glass')) D.maxHp *= .75;
    if (D.path === 'frost') D.maxHp *= 1.15; if (D.path2 === 'glacier') D.maxHp *= 1.25; D.maxHp = Math.round(D.maxHp);
    D.vmax = 19.5 * (S.buff?.k === 'wind' ? 1.4 : 1) * (1 + .14 * up('wings')) * (D.path === 'storm' ? 1.12 : 1) * (D.path2 === 'gale' ? 1.18 : 1) * (born('swift') ? 1.08 : 1) * (has('feather') ? 1.15 : 1) * (has('titan') ? .93 : 1) * (mod('storm') ? 1.1 : 1);
    D.range = (13 + D.scale * 4) * (1 + .2 * up('reach'));
    D.cone = .27 + .1 * up('wide');
    D.power = (S.buff?.k === 'rage' ? 1.7 : 1) * (38 + 4.5 * D.level) * (1 + .3 * up('heat')) * (D.path === 'ember' ? 1.15 : 1) * (born('hot') ? 1.12 : 1) * (has('glass') ? 1.4 : 1) * (1 + .15 * S.nest.rite);
    D.powMax = (D.path ? PATHS[D.path].cd : 1) * (has('clock') ? .65 : 1); D.diveMax = (D.path2 === 'gale' ? 1.8 : 3) * (has('feather') ? .75 : 1) * (born('diver') ? .8 : 1);
    D.element = D.path ? PATHS[D.path].element : 'fire';
  };
  S.xpNeed = () => Math.round(48 * Math.pow(D.level, 1.6));
  stat(); D.hp = D.maxHp;

  // ---- världen ----
  let id = 0;
  const addB = (kind, side, x, z, lane) => {
    const b = { id: id++, kind, side, x, z, lane, r: BUILD[kind].r, cd: R() * 2, building: true };
    b.maxHp = BUILD[kind].hp * (mod('brittle') ? .6 : 1) * (side ? hard : both ? hard : (1 + depth * .5) * (kind === 'castle' ? 1.6 : 1)); b.hp = b.maxHp; b.y = H(x, z); b.rot = R() * 6.28; S.buildings.push(b); return b;
  };
  S.castle = [addB('castle', 0, 0, CASTLE_Z), addB('castle', 1, 0, -CASTLE_Z)];
  for (let l = 0; l < 3; l++) for (const s of [0, 1]) { const z = s ? -88 : 84; addB('tower', s, terrain.laneX(l, z) + 7, z, l); }
  for (let l = 0; l < 3; l++) for (const s of [0, 1]) { const z = s ? -34 : 34; addB('fort', s, terrain.laneX(l, z), z, l); }
  const VILL = [[-56, -20, 1], [56, -36, 1], [-60, -96, 1], [60, -88, 1], [-160, -60, 1], [165, -70, 1], [-62, -150, 1], [64, -160, 1], [-165, -130, 1], [62, 118, 0], [-160, 90, 0], [165, 110, 0], [-60, 170, 0]];
  // nya världar spegelvänder och flyttar byar, skatter och läger
  const flipX = world && R2() < .5 ? -1 : 1, jog = (v, k) => world ? v + (R2() - .5) * k : v;
  if (world) for (const v of VILL) { v[0] = jog(v[0] * flipX, Math.abs(v[0]) > 100 ? 34 : 14); v[1] = jog(v[1], 30); if (NESTS.some(n => Math.hypot(n.x - v[0], n.z - v[1]) < 27)) v[0] = -v[0]; }
  // byarna ligger på fälten, aldrig på ett berg
  for (const v of VILL) for (const p of terrain.peaks) { const m = p.r + 13, dx = v[0] - p.x, dz = v[1] - p.z, l = Math.hypot(dx, dz) || 1; if (l < m) { if (Math.abs(p.x) < 100) v[1] = p.z + (dz < 0 ? -m : m); else { v[0] = p.x + dx / l * m; v[1] = p.z + dz / l * m; if (Math.abs(v[0]) > 192) { v[0] = Math.sign(v[0]) * 176; v[1] = p.z + (dz < 0 ? -m : m); } } } }
  for (const [cx, cz, s] of VILL) {
    const v = { x: cx, z: cz, side: s, houses: [] }, n = 5 + (R() * 3 | 0);
    for (let i = 0; i < n * 2 && v.houses.length < n; i++) { const a = i / n * 6.28 + R() * .5, d = 6 + R() * 5 + (i >= n ? 5 : 0), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (terrain.laneDist(x, z) > 6 && H(x, z) > .9 && H(x, z) < 6) { const b = addB('house', s, x, z); b.vill = S.villages.length; v.houses.push(b); } }
    if (v.houses.length) S.villages.push(v);
  }
  // platser att upptäcka: ruiner med skatter och offerstenar
  const spot = (x, z) => { for (let i = 0; i < 60; i++) { const a = R() * 6.28, d = i * .7, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (H(X, Z) > 1.2 && H(X, Z) < 5.5 && terrain.laneDist(X, Z) > 13 && !S.buildings.some(b => Math.hypot(b.x - X, b.z - Z) < 14) && NESTS.every(n => Math.hypot(n.x - X, n.z - Z) > 19) && !S.pois.some(p => Math.hypot(p.x - X, p.z - Z) < 25)) return { x: X, z: Z, y: H(X, Z) }; } };
  for (const [kind, x, z, guard] of [['chest', -178, 20, 'troll'], ['chest', 178, 10, 'wyvern'], ['chest', 60, -128, 'troll'], ['chest', -170, -180, 'wyvern'], ['chest', 170, -170, 'camp'], ['chest', 175, 60, 'camp'], ['chest', -58, 30, 'camp'], ['chest', -175, 170, ''], ['chest', 170, 180, ''], ['shrine', -60, 80, ''], ['shrine', 180, -25, ''], ['shrine', -172, -30, '']]) { const p = spot(jog(x * flipX, 30), jog(z, 70)); if (p) S.pois.push({ ...p, kind, guard: mod('wildlands') && kind === 'chest' ? (S.pois.length % 2 ? 'wyvern' : 'troll') : guard, found: 0, taken: 0, cd: 0 }); }
  save?.p?.forEach((v, i) => { if (S.pois[i]) { S.pois[i].found = v > 0; S.pois[i].taken = v > 1; } });
  for (let i = 0; i < 12000 && S.trees.length < 1900; i++) {
    const x = (R() - .5) * 460, z = (R() - .5) * 610, h = H(x, z);
    if (h < 1.4 || h > 13 || terrain.laneDist(x, z) < 12 || NESTS.some(n => Math.hypot(x - n.x, z - n.z) < 13) || S.pois.some(p => Math.hypot(x - p.x, z - p.z) < 6) || terrain.noise(x * .05 + 80, z * .05) < .5) continue;
    if (S.buildings.some(b => Math.hypot(b.x - x, b.z - z) < b.r + (b.kind === 'castle' ? 12 : 3))) continue;
    S.trees.push({ x, z, y: h, s: .7 + R() * .55, pine: terrain.noise(x * .03, z * .03 + 40) > .5, burn: 0 });
  }
  for (let i = 0; i < 3000 && S.rocks.length < 95; i++) { const x = (R() - .5) * 400, z = (R() - .5) * 520; if (H(x, z) > 1 && H(x, z) < 6 && terrain.laneDist(x, z) > 4 && terrain.laneDist(x, z) < 45 && NESTS.every(n => Math.hypot(x - n.x, z - n.z) > 14) && !S.buildings.some(b => Math.hypot(b.x - x, b.z - z) < b.r + 9)) S.rocks.push({ x, z, y: H(x, z), gone: 0 }); }
  // jägarnas läger. Läggs till sist så att äldre sparningar fortfarande stämmer
  const lairAt = spot(jog(-150 * flipX, 30), jog(-75, 60)) || { x: -150, z: -75 }, lair = addB('lair', 1, lairAt.x, lairAt.z); S.lair = lair;
  S.trees = S.trees.filter(t => Math.hypot(t.x - lair.x, t.z - lair.z) > 9); S.rocks = S.rocks.filter(t => Math.hypot(t.x - lair.x, t.z - lair.z) > 9);
  const hatch = () => S.brood.push({ x: NEST.x, y: 14, z: NEST.z, yaw: R() * 6, speed: 0, turn: 0, scale: .3, aim: 0, dive: 0, level: 1, firing: false, a: S.brood.length * 2.1 });
  for (let i = 0; i < S.nest.egg; i++) hatch();
  save?.b?.forEach((hp, i) => { const b = S.buildings[i]; if (b) { if (b.kind === 'fort') { b.side = hp / 10000 | 0; hp %= 10000; } b.hp = Math.min(hp, b.maxHp); if (b.hp <= 0) b.dead = 60; } });
  save?.t?.forEach((o, i) => { const v = S.villages[i]; if (v && o) { v.side = 2; for (const b of v.houses) { b.side = 2; b.hp = b.maxHp; } } });

  const enemy = (type, side, lane, x, z, more) => {
    if (S.units.length > 200 && !more) return;
    const T = UN[type], k = (side === 0 && !both && has('horn') ? 1.35 : 1) * (side === 1 || side === 3 || both ? (1 + (D.level - 1) * .05) * hard : 1 + depth * .42 + (D.level - 1) * .03);
    const u = { type, side, lane, x, z, y: 0, yaw: side ? 0 : Math.PI, hp: T.hp * k, maxHp: T.hp * k, k: side || both ? k / dHp * dDmg : k, side0: side, cd: R() * T.cd, ox: (R() - .5) * 8, look: R() * .5, tgt: null, slow: 0, fear: 0, burn: 0, hitDive: 0, move: 0, ph: R() * 6 };
    Object.assign(u, more); S.units.push(u); return u;
  };
  const group = (side, lane, z) => {
    const list = ['soldier', 'soldier', 'soldier', 'archer'], n = D.level;
    if (S.castle[side].hp <= 0) return;
    if (side || both) {
      const strong = S.buildings.some(b => b.kind === 'tower' && b.side === side && b.lane === lane && b.hp > 0);
      if (n >= 2) list.push('archer');
      for (let i = 1; i <= Math.min(6, S.time / 200); i++) list.push('soldier');
      if (n >= 4 && strong && R() < .75) list.push('ballista');
      if (n >= 6 && R() < .7) list.push('mage');
      if (n >= 9) list.push('soldier', R() < .5 ? 'ballista' : 'mage');
    } else if (S.time > 150) list.push('archer');
    if (mod('hordes')) list.push('soldier', 'soldier', 'archer'); if (mod('mages') && n >= 2) list.push('mage');
    for (const t of list) enemy(t, side, lane, terrain.laneX(lane, z) + (R() - .5) * 7, z + (R() - .5) * 7);
  };
  for (let l = 0; l < 3; l++) for (const z of [9, 26, 70]) { group(0, l, z); group(1, l, -z); }
  const wild = (type, x, z, more) => enemy(type, 3, 1, x, z, { hold: 1, home: { x, z }, ...more });
  for (const p of S.pois) if (!p.taken) { if (p.guard === 'camp') { for (let i = 0; i < 6; i++) enemy(i > 3 ? 'archer' : i > 2 ? 'mage' : 'soldier', 1, 1, p.x + Math.cos(i) * 6, p.z + Math.sin(i) * 6, { hold: 1 }); } else if (p.guard) wild(p.guard, p.x + 4, p.z + 4, { boss: 1, alt: 9 }); }
  const watch = () => { for (let i = 0; i < 4; i++) enemy(i ? 'archer' : 'soldier', 1, 1, lair.x + Math.cos(i * 1.6) * 8, lair.z + Math.sin(i * 1.6) * 8, { hold: 1 }); }; if (lair.hp > 0) watch();
  const herd = () => { for (let k = 0; k < 40; k++) { const x = (R() - .5) * 400, z = (R() - .5) * 520; if (H(x, z) > 1 && H(x, z) < 6 && terrain.laneDist(x, z) > 14 && Math.hypot(x - D.x, z - D.z) > 60) { for (let i = 0; i < 5; i++) wild('deer', x + (R() - .5) * 9, z + (R() - .5) * 9); return; } } };
  for (let i = 0; i < 9; i++) herd();

  // ---- skada och erfarenhet ----
  const gainXp = n => {
    if (D.level >= MAX_LEVEL) return;
    D.xp += n * (born('wise') ? 1.15 : 1) * (1 + .1 * bonus);
    while (D.level < MAX_LEVEL && D.xp >= S.xpNeed()) {
      D.xp -= S.xpNeed(); D.level++; S.pending++;
      const f = D.hp / D.maxHp; stat(); D.hp = D.maxHp * Math.min(1, f + .35); emit('level', { level: D.level });
    }
  };
  S.choices = () => {
    if (D.level >= 5 && !D.path) return Object.keys(PATHS);
    if (D.level >= 10 && !D.path2) return PATHS[D.path].next;
    const pool = Object.keys(UPGRADES).filter(k => up(k) < UPGRADES[k]), out = []; if (D.level === 3 && !up('roar')) out.push('roar');
    while (out.length < 3 && pool.length) { const k = pool.splice(R() * pool.length | 0, 1)[0]; if (!out.includes(k)) out.push(k); }
    return out;
  };
  // vad ett värde blir om man väljer kortet, utan att välja det
  S.peek = (k, f) => { const u = D.ups[k]; D.ups[k] = (u || 0) + 1; stat(); const v = f(); if (u) D.ups[k] = u; else delete D.ups[k]; stat(); return v; };
  S.choose = k => {
    if (PATHS[k]) { D.path = k; emit('evolve', {}); } else if (D.path && PATHS[D.path].next.includes(k)) { D.path2 = k; emit('evolve', {}); } else if (k) D.ups[k] = up(k) + 1;
    S.pending--; const m = D.maxHp; stat(); D.hp += D.maxHp - m;
  };
  // trupperna samlas vid det främsta fort riket äger på vägen
  const front = (side, l) => { const s = side ? -1 : 1, own = S.buildings.filter(b => b.kind === 'fort' && b.lane === l && b.side === side).map(b => b.z * s); return s * (own.length ? Math.min(...own) + 7 : CASTLE_Z - 14); };
  S.front = front;
  S.buildNest = i => { const c = NESTS[i].cost; if (S.nests[i] || D.gold + D.hoard < c) return false; const g = Math.min(D.gold, c); D.gold -= g; D.hoard -= c - g; S.nests[i] = 1; stat(); D.hp = Math.min(D.hp, D.maxHp); emit('nest', { x: NESTS[i].x, z: NESTS[i].z }); return true; };
  S.shop = () => Object.keys(SHOP).filter(k => !(both && SHOP[k].war)).map(k => { const have = S.nest[k] || 0, full = have >= SHOP[k].max || (k === 'repair' && !S.buildings.some(b => b.kind !== 'house' && b.side === 0 && b.hp < b.maxHp)), cost = full ? 0 : SHOP[k].cost(have); return { id: k, have, max: SHOP[k].max, full, cost, ok: !full && D.hoard >= cost }; });
  S.buy = k => {
    const o = S.shop().find(o => o.id === k); if (!o?.ok) return false; D.hoard -= o.cost;
    if (k === 'troops') for (let l = 0; l < 3; l++) { const z = front(0, l) + 4; group(0, l, z); group(0, l, z + 7); enemy('ballista', 0, l, terrain.laneX(l, z), z); enemy('mage', 0, l, terrain.laneX(l, z + 3), z + 3); }
    else if (k === 'repair') for (const b of S.buildings) { if (b.side === 0 && b.kind !== 'house') { if (b.hp <= 0) emit('rebuilt', b); b.hp = Math.min(b.maxHp, b.hp + b.maxHp * (b.kind === 'castle' ? .35 : 1)); } }
    else { S.nest[k]++; if (k === 'egg') hatch(); }
    stat(); D.hp = Math.min(D.hp, D.maxHp); emit('buy', { id: k }); return true;
  };

  const dropGold = (x, z, n) => { for (let i = 0; i < n; i++) S.gold.push({ x: x + (R() - .5) * 5, z: z + (R() - .5) * 5, v: Math.round(10 * (born('greedy') ? 1.25 : 1) * (has('greed') ? 1.5 : 1) * (mod('goldrush') ? 2 : 1)), life: 60 }); };
  const relic = () => { const pool = RELICS.filter(k => !S.relics.includes(k)); if (!pool.length) return; const id = pool[R() * pool.length | 0], on = S.worn.length < 3; S.relics.push(id); if (on) S.worn.push(id); refit(); emit('relic', { id, on }); };
  const refit = () => { const f = D.hp / D.maxHp; stat(); D.hp = D.maxHp * f; };
  S.wear = id => { if (!S.relics.includes(id)) return false; const i = S.worn.indexOf(id); if (i >= 0) S.worn.splice(i, 1); else if (S.worn.length < 3) S.worn.push(id); else return false; refit(); return true; }; S.gift = relic;
  const hurt = (o, dmg, byDragon) => {
    if (o.hp <= 0) return;
    if (byDragon) { if (has('bane') && (o.building || o === S.rival || o.boss || o.chief >= 0)) dmg *= 1.35; if (born('hunter') && o.type === 'hunter') dmg *= 1.6; dealt += Math.min(dmg, o.hp); if (has('fang') && !D.dead) D.hp = Math.min(D.maxHp, D.hp + Math.min(dmg, o.hp) * .025); }
    if (o === S.rival) { if (o.under) return; o.hp -= dmg; if (o.hp <= 0) { S.rival = null; dropGold(o.x, o.z, 15); if (S.twin) { S.twin = false; gainXp(250); relic(); emit('twin', {}); spawnRival(.75); return; } S.rivalDead = true; relic(); gainXp(400); emit('rivalDead', o); } return; }
    if (o.building) {
      if (o.kind === 'castle' && o.side && !S.rivalDead) { if (byDragon) S.focus = o; return; }
      if (o.side === 2 || o.safe > 0) return;
      o.hp -= dmg; if (byDragon) S.focus = o;
      if (o.kind === 'fort' && o.hp <= 0) { const mine = foe(o); o.side = both && byDragon ? 2 : 1 - o.side; o.hp = o.maxHp * .5; o.safe = 5; S.focus = null; if (mine && byDragon) { gainXp(60); dropGold(o.x, o.z, 5); } emit('capture', { x: o.x, y: o.y, z: o.z, side: o.side }); return; }
      if (o.hp <= 0) {
        o.hp = 0; o.dead = 0; emit('collapse', o);
        if (o.kind === 'lair') emit('lair', {});
        if (foe(o)) { gainXp(o.kind === 'house' ? 14 : 90); dropGold(o.x, o.z, o.kind === 'house' ? 2 : 8); }
        if (o.kind === 'house' && foe(o)) { const v = S.villages[o.vill]; if (byDragon) v.mine = 1; if (v.mine && v.houses.every(h => h.hp <= 0)) { v.side = 2; for (const h of v.houses) { h.side = 2; h.dead = 82; } emit('tribute', { x: v.x, z: v.z }); } }
        if (o.kind === 'castle' && (!both || S.castle.every(c => c.hp <= 0))) { S.over = both || o.side ? 'win' : 'lose'; if (S.over === 'win') { S.reward = bonus * 60; D.hoard += S.reward; } emit('over', {}); }
        if (o.side === 1 && o.kind === 'tower' && !S.rivalDead && !S.rival && S.towersLeft() === 0) spawnRival();
      }
      return;
    }
    o.hp -= dmg;
    if (byDragon) o.mine = 1;
    if (o.hp <= 0) {
      emit('die', { x: o.x, y: o.y, z: o.z, unit: o.type });
      if (o.quest && S.quest) questEnd(o.side === 1, o);
      if (foe(o)) { if (o.mine) { S.kills++; if (has('hunger')) D.breath = Math.min(100, D.breath + 5); gainXp(UN[o.type].xp); if (o.type === 'hunter') { if (o.loot && Math.hypot(o.x - D.x, o.z - D.z) < 45) { for (let i = 0; i < 5; i++) S.gold.push({ x: o.x + (R() - .5) * 5, z: o.z + (R() - .5) * 5, v: Math.ceil(o.loot * .25), life: 60 }); emit('saved', { n: Math.ceil(o.loot * .25) * 5 }); o.loot = 0; } else dropGold(o.x, o.z, 2); if (o.chief >= 0) { dropGold(o.x, o.z, 10); gainXp(80 + D.level * 14); emit('chief', { chief: o.chief }); if (R() < .5) relic(); } } if (o.boss) { dropGold(o.x, o.z, 6); emit('miniboss', { unit: o.type }); if (R() < .4) relic(); } } else if (Math.hypot(o.x - D.x, o.z - D.z) < 30) gainXp(1); }
      if (o.loot) { D.hoard += o.loot; stat(); emit('back', { n: o.loot }); }
    }
  };
  const hurtDragon = (n, src) => {
    if (D.dead || S.over) return;
    if (S.buff?.k === 'ward') n *= .4; n *= (has('greed') ? 1.15 : 1) * bite * (1 - .1 * S.nest.armor) * (1 - .12 * up('scale')) * (D.dive > 0 ? .5 : 1) * (D.path2 === 'glacier' ? .8 : 1); D.hp -= n; D.calm = 0; emit('ouch', { n }); if (has('thorn')) { const u = S.units.filter(u => foe(u) && u.hp > 0 && Math.hypot(u.x - D.x, u.z - D.z) < 28).sort((a, b) => Math.hypot(a.x - D.x, a.z - D.z) - Math.hypot(b.x - D.x, b.z - D.z))[0]; if (u) { hurt(u, n * 2.5, true); emit('strike', { x: u.x, y: u.y, z: u.z, soft: 1 }); } }
    if (D.hp <= 0 && has('moon') && !S.moon) { S.moon = true; D.hp = D.maxHp * .5; S.buff = { k: 'ward', t: 6 }; D.hook = null; D.net = 0; emit('reborn', {}); return; }
    if (D.hp <= 0) { D.hp = 0; D.dead = 4.5; D.gold = 0; D.firing = D.ground = false; D.held = D.hook = null; D.net = 0; if (D.egg) questEnd(false); emit('fall', {}); if (both && --S.lives <= 0) { S.over = 'lose'; emit('over', {}); } }
  };
  S.towersLeft = () => S.buildings.filter(b => b.kind === 'tower' && b.side === 1 && b.hp > 0).length;
  // slungade saker: eldklot, stenar, lava. Landar efter T sekunder och skadar i en cirkel.
  const lob = (kind, a, x, z, T, r, dmg, hits) => S.bombs.push({ kind, x0: a.x, y0: a.y, z0: a.z, x, z, y: 0, t: 0, T, r, dmg, hits });
  const boom = b => {
    if (b.kind === 'sky') emit('strike', { x: b.x, y: Math.max(0, H(b.x, b.z)), z: b.z }); else emit('boom', { x: b.x, y: Math.max(0, H(b.x, b.z)), z: b.z, r: b.r, kind: b.kind });
    if (b.hits !== 'foes' && !D.dead && Math.hypot(D.x - b.x, D.z - b.z) < b.r + D.scale * .5) { hurtDragon(b.dmg); if (b.kind === 'net' && !D.dead && !has('cutter')) { D.net = 3.2; emit('netted', {}); } }
    if (b.hits === 'dragon') return;
    for (const u of S.units) if ((b.hits === 'all' || foe(u)) && Math.hypot(u.x - b.x, u.z - b.z) < b.r + .5) { hurt(u, b.dmg, b.hits === 'foes'); if (b.kind === 'ball') u.burn = 3; }
    if (b.hits === 'foes') { for (const o of S.buildings) if (foe(o) && o.hp > 0 && Math.hypot(o.x - b.x, o.z - b.z) < b.r + o.r) hurt(o, b.dmg, true); if (S.rival && Math.hypot(S.rival.x - b.x, S.rival.z - b.z) < b.r + 3) hurt(S.rival, b.dmg, true); }
  };
  const spawnRival = (weak = 1) => {
    const kind = RE.boss, hp = weak * (S.twin ? .8 : 1) * (1500 + D.level * 90) * hard * { shadow: 1, giant: 1.35, king: .85, serpent: 1, ash: 1.3 }[kind];
    S.rival = { kind, x: 0, z: -CASTLE_Z + 14, y: kind === 'giant' || kind === 'king' ? 2 : 24, yaw: 0, speed: 8, turn: 0, scale: Math.max(1.5, D.scale * (kind === 'ash' ? 1.35 : 1.12)), hp, maxHp: hp, mode: 'hunt', t: 0, aim: 0, firing: false, dive: 0, rival: true, level: 12, shotCd: 3, callCd: 6, under: kind === 'serpent' };
    emit('rival', { kind });
  };
  if (!S.rivalDead && S.towersLeft() === 0) spawnRival();

  const shoot = (kind, side, x, y, z, tgt, dmg) => {
    const v = { arrow: 30, bolt: 36, orb: 13 }[kind], air = tgt === D;
    let tx = tgt.x, ty = air ? D.y : H(tgt.x, tgt.z) + 1.2, tz = tgt.z;
    const t = Math.hypot(tx - x, ty - y, tz - z) / v;
    if (air && kind !== 'orb') { const j = kind === 'arrow' ? 3.2 : 2; tx += Math.sin(D.yaw) * D.speed * t * .85 + (R() - .5) * j; tz += Math.cos(D.yaw) * D.speed * t * .85 + (R() - .5) * j; }
    const l = Math.hypot(tx - x, ty - y, tz - z) || 1;
    S.shots.push({ kind, side, x, y, z, vx: (tx - x) / l * v, vy: (ty - y) / l * v, vz: (tz - z) / l * v, v, dmg, tgt, air, life: kind === 'orb' ? 3.6 : air ? 1.5 : t + .1 });
    if (kind !== 'arrow') emit('shoot', { kind, x, z });
  };

  // ---- drakens flykt och eld ----
  const inCone = (o, d, range, cone, r) => {
    const dx = o.x - d.x, dz = o.z - d.z, l = Math.hypot(dx, dz); if (l > range + r) return false;
    return l < r + 2 || Math.abs(angDiff(Math.atan2(dx, dz), d.yaw + d.aim)) < cone + Math.atan(r / l);
  };
  // Lägsta tillåtna höjd: mark, träd, hus och ruiner med en brant ramp runt om, så att inget flyger genom något.
  const SOLID = { castle: [31, 12.2], tower: [17.2, 3.8], house: [6, 3], fort: [8.6, 5.6], lair: [5.4, 6] }, grid = new Map(), cell = (x, z) => (Math.floor(x / 8) + 200) * 1000 + Math.floor(z / 8) + 200;
  for (const t of S.trees) { const k = cell(t.x, t.z); grid.has(k) ? grid.get(k).push(t) : grid.set(k, [t]); }
  const cover = (x, z, size) => {
    const clear = 1 + size * 1.8, pad = size * 1.8; let y = Math.max(0, H(x, z)) + clear;
    const over = (top, r, d, k) => { const v = top + clear - Math.max(0, d - r - pad) * k; if (v > y) y = v; };
    for (const b of S.buildings) { const [h, r] = SOLID[b.kind], dx = b.x - x, dz = b.z - z, m = r + pad + 20; if (dx > m || dx < -m || dz > m || dz < -m) continue; over(b.y + (b.hp > 0 ? h : Math.min(h, 4)), r, Math.hypot(dx, dz), 2.4); }
    for (const p of S.pois) if (Math.abs(p.x - x) < 14 && Math.abs(p.z - z) < 14) over(p.y + 5, 4, Math.hypot(p.x - x, p.z - z), 3);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of grid.get(cell(x + i * 8, z + j * 8)) || []) if (!t.done) over(t.y + TREE * t.s, 1.2 * t.s, Math.hypot(t.x - x, t.z - z), 3);
    return y;
  };
  S.cover = cover;
  // högsta hindret en bit framåt, så att draken börjar stiga i tid
  const lookout = (o, size, times) => { let y = 0; for (const t of times) { const l = o.speed * t; y = Math.max(y, cover(o.x + Math.sin(o.yaw) * l, o.z + Math.cos(o.yaw) * l, size)); } return y; };
  // till fots går draken runt byggnaderna i stället för in i dem
  const aside = (o, x, z, r, max) => { const dx = o.x - x, dz = o.z - z, l = Math.hypot(dx, dz) || .01; if (l >= r) return false; const k = Math.min(r - l, max); o.x += dx / l * k; o.z += dz / l * k; return r - l > max; };

  // närmaste fiende framför draken som ett dyk kan nå. Rakt fram går före nära.
  const prey = () => { let best = 1e9, hit = null; const reach = D.vmax * 1.7, see = (o, w) => { const l = Math.hypot(o.x - D.x, o.z - D.z); if (l > reach || l < 4) return; const a = Math.abs(angDiff(Math.atan2(o.x - D.x, o.z - D.z), D.yaw)); if (a > .75) return; const v = l * (1 + a * 1.6) * w; if (v < best) { best = v; hit = o; } };
    for (const u of S.units) if (foe(u) && u.hp > 0 && u.type !== 'deer') see(u, u.chief >= 0 || u.loot || u.type === 'ballista' ? .6 : 1); if (S.rival && !S.rival.under) see(S.rival, .5); if (!hit) for (const b of S.buildings) if (foe(b) && b.hp > 0) see(b, 1); return hit; };

  const flyStep = dt => {
    const I = S.input;
    if (S.over) return; if (D.dead) { D.dead -= dt; D.y = Math.max(H(D.x, D.z) + 1, D.y - 14 * dt); D.speed *= 1 - dt; if (D.dead <= 0) { D.dead = 0; const n = NESTS.filter((n, i) => S.nests[i]).sort((a, b) => Math.hypot(a.x - D.x, a.z - D.z) - Math.hypot(b.x - D.x, b.z - D.z))[0]; Object.assign(D, { x: n.x, z: n.z, y: 40, speed: 0, breath: 100, calm: 9 }); D.hp = D.maxHp; emit('rise', {}); } return; }
    let mag = Math.min(1, Math.hypot(I.x, I.z)), want = 0; if (mag < .12) mag = 0;
    // Lite utslag på spaken: vänd på stället. Mer utslag: flyg. Tvära vändningar bromsar i stället för att ta en vid sväng.
    let v = 0;
    if (mag) {
      const d = angDiff(Math.atan2(I.x, I.z), D.yaw), go = Math.max(0, (mag - .5) / .5), pivot = go ? 0 : 1, max = (2.9 + .4 * up('wings') + 1.1 * pivot) * (D.dive > 0 ? .8 : 1);
      want = clamp(d * 5.5, -max, max);
      if (go) v = D.vmax * (.35 + .65 * go) * clamp(Math.cos(d) * 1.25, .1, 1);
    }
    // dyket styr mot målet tills draken är framme, om spelaren inte drar åt ett annat håll
    if (D.dive > 0 && D.prey) { const t = D.prey, l = Math.hypot(t.x - D.x, t.z - D.z), a = Math.atan2(t.x - D.x, t.z - D.z), off = angDiff(a, D.yaw); if (t.hp <= 0 || l < 3 || Math.abs(off) > 1.5 || (mag && Math.abs(angDiff(Math.atan2(I.x, I.z), a)) > 1.1)) D.prey = null; else want = clamp(off * 9, -5, 5); }
    D.turn += (want - D.turn) * Math.min(1, dt * (D.dive > 0 && D.prey ? 16 : 9)); D.yaw += D.turn * dt;
    if (I.land) { if (!D.atNest && (D.ground || H(D.x, D.z) > .5)) { D.ground = !D.ground; emit(D.ground ? 'land' : 'lift', {}); } I.land = false; }
    if (D.ground) { v *= .45; if (H(D.x, D.z) < .2) { D.ground = false; emit('lift', {}); } }
    if (D.held) v *= .9;
    if (D.slow > 0) { D.slow -= dt; v *= .65; }
    if (D.net > 0) { D.net -= dt; v *= .45; }
    if (D.dive > 0) { D.dive -= dt; v = D.vmax * 2; }
    D.speed += (v - D.speed) * Math.min(1, dt * (D.dive > 0 ? 6 : v > D.speed ? 2.4 : D.ground ? 6 : 2.6));
    D.x += Math.sin(D.yaw) * D.speed * dt; D.z += Math.cos(D.yaw) * D.speed * dt;
    if (D.hook) { // harpunen håller fast draken tills den dyker, ledaren faller eller linan brister
      const h = D.hook, u = h.u, dx = D.x - u.x, dz = D.z - u.z, l = Math.hypot(dx, dz) || 1; h.t -= dt;
      if (D.dive > 0) { D.hook = null; D.net = 0; u.fear = 2; u.cd = 4; hurt(u, 30 + D.level * 5, true); emit('snap', { x: u.x, y: u.y, z: u.z }); }
      else if (u.hp <= 0 || h.t <= 0) D.hook = null;
      else if (l > 13) { const k = (l - 13) / l; D.x -= dx * k * .9; D.z -= dz * k * .9; u.x += dx * k * .1; u.z += dz * k * .1; }
    }
    D.x = clamp(D.x, -HALF_X, HALF_X); D.z = clamp(D.z, -HALF_Z, HALF_Z);
    D.diveCd -= dt; D.roarCd -= dt; D.powCd -= dt; D.calm += dt; D.dip -= dt; D.sweep -= dt; D.pull -= dt;
    if (I.dive && D.ground && D.diveCd <= 0) {
      D.diveCd = 1.5; D.sweep = .45; const rr = 5 + D.scale * 2.6, dmg = (48 + D.level * 6) * (1 + .35 * up('jaws')) * (D.path2 === 'tyrant' ? 1.8 : 1); emit('sweep', { r: rr });
      for (const u of S.units) if (foe(u) && Math.hypot(u.x - D.x, u.z - D.z) < rr) { hurt(u, dmg, true); u.fear = Math.max(u.fear, .6); }
      for (const b of S.buildings) if (foe(b) && b.hp > 0 && Math.hypot(b.x - D.x, b.z - D.z) < rr + b.r) hurt(b, dmg, true);
      if (S.rival && Math.hypot(S.rival.x - D.x, S.rival.z - D.z) < rr + 2) hurt(S.rival, dmg, true);
    } else if (I.dive && !D.ground && D.diveCd <= 0) { D.prey = prey(); D.dive = D.prey ? clamp(Math.hypot(D.prey.x - D.x, D.prey.z - D.z) / (D.vmax * 1.8) + .45, .85, 1.25) : .95; D.diveCd = D.diveMax; if (has('ember')) lob('ball', D, D.x + Math.sin(D.yaw) * 13, D.z + Math.cos(D.yaw) * 13, .55, 5, 45 + D.level * 7, 'foes'); D.diveId = (D.diveId || 0) + 1; emit('dive', {}); }
    I.dive = false;
    D.site = NESTS.findIndex(n => Math.hypot(D.x - n.x, D.z - n.z) < 9); D.atNest = D.site >= 0 && !!S.nests[D.site];
    const landed = D.atNest && !mag && D.dive <= 0, g = Math.max(0, H(D.x, D.z));
    // D.base är markens höjd utjämnad över trakten: draken och kameran följer den, inte varje grop
    let wide = g * 2; for (let i = 0; i < 6; i++) wide += Math.max(0, H(D.x + Math.cos(i * 1.047) * 15, D.z + Math.sin(i * 1.047) * 15)); wide /= 8;
    D.base = D.ground || landed ? g : D.base === undefined ? wide : D.base + (wide - D.base) * Math.min(1, dt * 1.8);
    const alt = landed ? 1.6 * D.scale : D.ground ? 1.6 * D.scale : D.dive > .15 || D.dip > .15 ? 1.6 + D.scale * .5 : 10 + D.scale * 2.2;
    const low = D.dive > .15 || D.dip > .15, q0 = S.rival, giant = q0 && (q0.kind === 'giant' || q0.kind === 'king') ? q0 : null, tall = giant?.kind === 'giant' ? 15 : 10; let y = (low ? Math.max(g, Math.min(D.base, g + 2)) : D.base) + alt, floor = 0, need = false; if (D.dive > 0) D.pull = 1;
    if (D.ground) { floor = g + D.scale * .8; for (const b of S.buildings) if (b.hp > 0) { const top = b.y + SOLID[b.kind][0], high = D.y > top; if (aside(D, b.x, b.z, SOLID[b.kind][1] + D.scale, high ? 25 * dt : 99) && high) floor = Math.max(floor, top + D.scale); } }
    else if (!landed) { if (D.rise > 0) for (const b of S.buildings) if (b.hp > 0 && D.y < b.y + SOLID[b.kind][0] + D.scale) aside(D, b.x, b.z, SOLID[b.kind][1] + D.scale, 99);
      floor = cover(D.x, D.z, D.scale); { const o = lookout(D, D.scale, low ? [.1, .2, .3] : [.2, .4, .65, .9, 1.15]) + (low ? 0 : 1); if (o > y) { y = o; need = o > D.y + 3; } } if (giant && !low && Math.hypot(giant.x - D.x, giant.z - D.z) < 14) y = Math.max(y, giant.y + tall + 1 + D.scale * 1.8); }
    // rakt upp från marken stiger draken mjukt även när den står intill ett hus eller träd
    D.rise = D.ground || landed ? 1 : D.rise - dt; if (D.rise > 0 && !D.ground) floor = Math.min(floor, Math.max(g + 1, D.y + 26 * dt));
    if (giant && D.y < giant.y + tall) aside(D, giant.x, giant.z, 2.5 + D.scale, 60 * dt);
    D.landed = landed; D.y += (y - D.y) * Math.min(1, dt * (low ? 10 : D.ground || need ? 4 : D.pull > 0 ? 2.2 : y > D.y ? 3 : 2.2)); if (D.y < floor) D.y = floor;
    if (D.atNest) {
      if (D.hp < D.maxHp) D.hp = Math.min(D.maxHp, D.hp + D.maxHp * (.16 + .1 * S.nest.hearth) * dt);
      if (D.egg) questEnd(true);
      if (D.gold > 0) { const n = D.gold; D.gold = 0; const m = D.maxHp; D.hoard += n; stat(); D.hp += D.maxHp - m; emit('hoard', { n }); gainXp(n * .8); }
    } else if (D.calm > 5) D.hp = Math.min(D.maxHp, D.hp + (born('mend') ? 6 : 1.5) * dt);

    if (D.dive > 0) for (const b of S.buildings) if (foe(b) && b.hp > 0 && b.hitDive !== D.diveId && D.y < b.y + SOLID[b.kind][0] + 5 + D.scale * 2 && Math.hypot(b.x - D.x, b.z - D.z) < b.r + 1 + D.scale) { b.hitDive = D.diveId; hurt(b, 45 + D.level * 6, true); emit('bite', { x: b.x, y: b.y + SOLID[b.kind][0], z: b.z }); }
    if (D.dive > 0 && D.y - g < 6.5 + D.scale * 2) {
      for (const u of S.units) if (foe(u) && u.hitDive !== D.diveId && Math.hypot(u.x - D.x, u.z - D.z) < 2.6 + D.scale * 1.5) {
        u.hitDive = D.diveId; hurt(u, (42 + D.level * 5) * (1 + .35 * up('jaws')) * (D.path2 === 'tyrant' ? 1.8 : 1), true); emit('bite', { x: u.x, y: u.y, z: u.z });
        if (u.hp <= 0) D.hp = Math.min(D.maxHp, D.hp + (5 + 3 * up('jaws')) * (D.path2 === 'tyrant' ? 1.7 : 1));
      }
      const q = S.rival; if (q && !q.under && q.hitDive !== D.diveId && Math.hypot(q.x - D.x, q.z - D.z) < 4 + D.scale * 1.5) { q.hitDive = D.diveId; hurt(q, 60 + D.level * 8, true); emit('bite', q); }
    }
    if (I.grab) grab(); I.grab = false; if (I.power && D.path && D.powCd <= 0) power(); I.power = false;
    if (I.roar && up('roar') && D.roarCd <= 0) {
      D.roarCd = 14 - up('roar') * 2; emit('roar', {});
      for (const u of S.units) if (foe(u) && Math.hypot(u.x - D.x, u.z - D.z) < 20 + up('roar') * 4) u.fear = 2.5 + up('roar');
    }
    I.roar = false;
  };
  // närmaste mål framåt, för siktet
  const target = (range, wide) => {
    let best = null, bs = 1e9;
    const look = (o, r) => { const dx = o.x - D.x, dz = o.z - D.z, l = Math.hypot(dx, dz) - r; if (l > range) return; const a = Math.abs(angDiff(Math.atan2(dx, dz), D.yaw)); if (a > wide) return; const s = l + a * 14; if (s < bs) { bs = s; best = o; } };
    for (const u of S.units) if (foe(u)) look(u, 0);
    for (const b of S.buildings) if (foe(b) && b.hp > 0) look(b, b.r);
    if (S.rival && !S.rival.under) look(S.rival, 8);
    return best;
  };
  const ahead = l => ({ x: D.x + Math.sin(D.yaw) * l, z: D.z + Math.cos(D.yaw) * l });
  const grab = () => {
    if (D.held) { const t = target(34, .8) || ahead(16), rock = D.held.type === 'rock'; lob(rock ? 'rock' : 'body', D, t.x, t.z, .7, rock ? 5.5 : 4.5, rock ? 95 + D.level * 11 : 50 + D.level * 7, 'foes'); if (!rock) { S.kills++; gainXp(UN[D.held.type].xp); } D.held = null; emit('throw', {}); return; }
    let best = null, m = 8 + D.scale * 2.5; const look = (o, w) => { const l = Math.hypot(o.x - D.x, o.z - D.z) + w; if (l < m) { m = l; best = o; } };
    for (const u of S.units) if (foe(u) && u.type !== 'wagon' && !u.boss && !(u.chief >= 0)) look(u, 0); for (const r of S.rocks) if (r.gone <= 0) look(r, 0);
    if (!best) return emit('nograb', {});
    D.dip = D.ground ? 0 : .5; D.held = { type: best.type || 'rock', side: best.side }; if (best.type) best.hp = 0; else best.gone = 35; emit('grab', { x: best.x, y: best.y, z: best.z });
  };
  const power = () => {
    D.powCd = D.powMax; const L = D.level;
    if (D.path === 'ember') { const t = target(38, .8) || ahead(20), m = D.path2 === 'magma' ? 1.5 : 1; lob('ball', D, t.x, t.z, .8, 6.5 * m, (100 + L * 13) * m, 'foes'); }
    else if (D.path === 'storm') {
      const n = D.path2 === 'thunder' ? 12 : 6, l = o => Math.hypot(o.x - D.x, o.z - D.z), list = S.units.filter(u => foe(u) && l(u) < 30).concat(S.rival && !S.rival.under ? [S.rival] : [], S.buildings.filter(b => foe(b) && b.hp > 0)).filter(o => l(o) < 30).sort((a, b) => l(a) - l(b)).slice(0, n);
      for (const o of list) { emit('strike', { x: o.x, y: o.y, z: o.z }); hurt(o, (70 + L * 10) * (o.building || o.rival ? 1.6 : 1), true); }
    } else { const r = D.path2 === 'winter' ? 26 : 18; emit('nova', { r }); for (const u of S.units) if (foe(u) && Math.hypot(u.x - D.x, u.z - D.z) < r) { u.slow = 6; u.frozen = 3.5; hurt(u, 35 + L * 5, true); } if (S.rival && Math.hypot(S.rival.x - D.x, S.rival.z - D.z) < r) { S.rival.chill = 3; hurt(S.rival, 90 + L * 10, true); } }
    emit('power', {});
  };
  let tick = 0;
  const breathStep = dt => {
    const max = 100;
    if (D.breath <= 0) D.tired = true; if (D.breath > 22) D.tired = false;
    const was = D.firing; D.firing = S.input.fire && !D.dead && !D.tired;
    if (!D.firing) { D.breath = Math.min(max, D.breath + 24 * (born('lungs') ? 1.35 : 1) * dt); D.aim *= 1 - Math.min(1, dt * 5); return; }
    if (!was) emit('fire', {});
    D.breath -= 27 / (1 + .35 * up('lungs')) * dt;
    // hjälp med siktet: huvudet söker sig mot närmaste fiende framåt
    const best = target(D.range, 1.1);
    const a = best ? clamp(angDiff(Math.atan2(best.x - D.x, best.z - D.z), D.yaw), -.9, .9) : 0;
    D.aim += (a - D.aim) * Math.min(1, dt * 8);
    const dmg = D.power * (D.ground ? 1.35 : 1) * dt;
    let chain = 0;
    for (const u of S.units) if (foe(u) && u.hp > 0 && inCone(u, D, D.range, D.cone, .8)) {
      hurt(u, dmg * (u.slow > 0 && D.path2 === 'winter' ? 1.5 : 1), true);
      if (D.element === 'fire') u.burn = 2.2;
      else if (D.element === 'ice') u.slow = 2.5;
      else if (chain < (D.path2 === 'thunder' ? 6 : 3) && R() < dt * 7) {
        chain++;
        const o = S.units.find(o => foe(o) && o !== u && o.hp > 0 && Math.hypot(o.x - u.x, o.z - u.z) < 9 && !inCone(o, D, D.range, D.cone, .8));
        if (o) { emit('arc', { a: { x: u.x, y: u.y + 1, z: u.z }, b: { x: o.x, y: o.y + 1, z: o.z } }); hurt(o, D.power * .55, true); o.fear = Math.max(o.fear, .5); }
      }
    }
    for (const b of S.buildings) if (foe(b) && b.hp > 0 && inCone(b, D, D.range, D.cone, b.r)) hurt(b, dmg * .85, true);
    if (S.rival && inCone(S.rival, D, D.range + 3, D.cone + .1, 3)) hurt(S.rival, dmg, true);
    if (D.path2 === 'magma' && R() < dt * 2.5) { const p = ahead(D.range * .75); lob('ball', D, p.x + (R() - .5) * 6, p.z + (R() - .5) * 6, .45, 3.5, D.power * .7, 'foes'); }
    if (D.element !== 'ice' && (tick++ & 3) === 0) for (const t of S.trees) if (!t.burn && Math.abs(t.x - D.x) < 30 && Math.abs(t.z - D.z) < 30 && inCone(t, D, D.range, D.cone * .8, .5) && R() < .35) { t.burn = .01; emit('tree', {}); }
  };

  // ---- rivalen ----
  const rivalStep = dt => {
    const r = S.rival; if (!r) return; if (r.chill > 0) { r.chill -= dt; dt *= .45; }
    r.t += dt; r.shotCd -= dt; r.callCd -= dt;
    const dx = D.x - r.x, dz = D.z - r.z, l = Math.hypot(dx, dz), to = Math.atan2(dx, dz); let goal = to, v = 15;
    const face = (a, w) => { r.yaw += clamp(angDiff(a, r.yaw) * 3, -w, w) * dt; }, walk = v => { r.speed = v; r.x += Math.sin(r.yaw) * v * dt; r.z += Math.cos(r.yaw) * v * dt; r.y = Math.max(-.5, H(r.x, r.z)); };
    if (r.kind === 'giant') {
      // vandrar mot borgen, krossar det som står i vägen och kastar block mot draken
      const b = S.buildings.find(b => b.side === 0 && b.hp > 0 && b.kind !== 'house' && Math.hypot(b.x - r.x, b.z - r.z) < b.r + 6), z = r.z + 6;
      if (b) { face(Math.atan2(b.x - r.x, b.z - r.z), 2); r.speed = 0; if (r.callCd < 0) { r.callCd = 2.4; r.swing = .6; hurt(b, 90 * dHp); emit('stomp', { x: r.x, y: r.y, z: r.z }); } } else { face(Math.atan2(terrain.laneX(1, z) - r.x, 6), 1.2); if (r.z < CASTLE_Z - 14) walk(3.2); }
      if (!D.dead && l < 48 && r.shotCd < 0) { r.shotCd = r.hp < r.maxHp * .5 ? 1.7 : 2.6; r.swing = .6; const T = 1.35; lob('rock', { x: r.x, y: r.y + 10, z: r.z }, D.x + Math.sin(D.yaw) * D.speed * .8 * T, D.z + Math.cos(D.yaw) * D.speed * .8 * T, T, 4.5, 24, 'dragon'); }
      if (!D.dead && D.y - r.y < 6 && l < 7 && r.t > 1.6) { r.t = 0; r.swing = .6; hurtDragon(18); emit('stomp', { x: r.x, y: r.y, z: r.z }); }
      r.swing -= dt; return;
    }
    if (r.kind === 'king') {
      if (D.dead) { face(Math.atan2(-r.x, -120 - r.z), 2); if (Math.hypot(r.x, r.z + 120) > 6) walk(9); return; }
      face(l > 20 ? to : to + 1.45, 3); walk(l > 20 ? 13 : 9); if (H(r.x, r.z) < .3) { r.x -= r.x * dt * .6; r.z -= (r.z + 120) * dt * .1; }
      if (l < 30 && r.shotCd < 0) { r.shotCd = r.hp < r.maxHp * .5 ? 1.6 : 2.4; for (let i = 0; i < 3; i++) shoot('bolt', 1, r.x, r.y + 5, r.z, D, 11); }
      if (r.callCd < 0) { r.callCd = 15; for (let i = 0; i < 3; i++) enemy('hunter', 1, 1, r.x + i * 2 - 2, r.z - 4, { role: 'hunt', t: 30 }); emit('hunters', { chief: -1 }); }
      return;
    }
    if (r.kind === 'serpent') {
      // dyker och kommer upp i vattnet närmast draken
      if (r.under) { r.firing = false; r.y = -9; if (r.t > 2.6) { let b = null, m = 1e9; for (let i = 0; i < 90; i++) { const x = D.x + (R() - .5) * 110, z = D.z + (R() - .5) * 110, q = Math.hypot(x - D.x, z - D.z); if (Math.abs(x) < HALF_X && Math.abs(z) < HALF_Z && q > 9 && q < m && H(x, z) < -1.6) { m = q; b = { x, z }; } } if (b) { r.x = b.x; r.z = b.z; r.under = false; r.t = 0; r.shotCd = 1; emit('surface', { x: r.x, y: 0, z: r.z }); } else r.t = 0; } return; }
      r.y += (0 - r.y) * Math.min(1, dt * 4); face(to, 2.4); r.speed = 0;
      if (!D.dead && l < 44 && r.shotCd < 0 && !r.firing) { r.shotCd = r.hp < r.maxHp * .5 ? .9 : 1.4; shoot('orb', 1, r.x + Math.sin(r.yaw) * 5, 9, r.z + Math.cos(r.yaw) * 5, D, 12); }
      r.firing = !D.dead && l < 18 && r.t % 4 > 2.2; if (r.firing && inCone(D, r, 19, .35, 1)) hurtDragon((18 + D.level) * dt);
      if (r.t > 10) { r.under = true; r.t = 0; emit('surface', { x: r.x, y: 0, z: r.z }); }
      return;
    }
    if (r.kind === 'ash' && !D.dead && r.callCd < 0) { r.callCd = 5; for (let i = 0; i < 3; i++) lob('lava', r, D.x + (R() - .5) * 16, D.z + (R() - .5) * 16, 1.5 + i * .25, 4, 20, 'dragon'); }
    if (D.dead) { goal = Math.atan2(-r.x, -150 - r.z); r.mode = 'hunt'; r.firing = false; r.t = 0; }
    else if (r.mode === 'hunt') { v = l > 16 ? 19 : l > 10 ? 9 : 2; if (l < 15 && Math.abs(angDiff(to, r.yaw)) < .5) { r.mode = 'warn'; r.t = 0; emit('warn', {}); } else if (l > 16 && l < 42 && r.shotCd < 0) { r.shotCd = 2.6; shoot('orb', 1, r.x, r.y, r.z, D, 15); } }
    else if (r.mode === 'warn') { v = 5; if (r.t > .7) { r.mode = 'burn'; r.t = 0; emit('rfire', {}); } }
    else if (r.mode === 'burn') { v = 8; r.firing = true; if (inCone(D, r, 19, .4, 1)) hurtDragon((20 + D.level) * dt * 1.15); if (r.t > 1.7) { r.firing = false; r.mode = 'away'; r.t = 0; r.side = R() < .5 ? 1 : -1; } }
    else { v = 20; goal = to + 2.3 * r.side; if (r.t > 2.8) { r.mode = 'hunt'; r.t = 0; } }
    const w = clamp(angDiff(goal, r.yaw) * 3, -1, 1) * (r.mode === 'burn' ? .75 : 1.9);
    r.turn += (w - r.turn) * Math.min(1, dt * 5); r.yaw += r.turn * dt; r.speed += (v - r.speed) * dt * 2;
    r.x = clamp(r.x + Math.sin(r.yaw) * r.speed * dt, -HALF_X, HALF_X); r.z = clamp(r.z + Math.cos(r.yaw) * r.speed * dt, -HALF_Z, HALF_Z);
    r.y = Math.max(cover(r.x, r.z, r.scale), r.y + (Math.max(Math.max(0, H(r.x, r.z)) + 11, lookout(r, r.scale, [.3, .7])) - r.y) * dt * 3);
  };

  // ---- trupperna ----
  // ---- drakjägare: jaktlag som spårar draken, och ibland tjuvar som tar en säck guld och flyr ----
  const early = node === 'desert', minLvl = early ? 3 : 4; let huntT = early ? 60 : 110, raidT = early ? 170 : 280, chiefN = R() * 6 | 0;
  const hunterStep = (u, dt, T, dx, dz, dd, go, speed) => {
    const nd = Math.hypot(u.x - NEST.x, u.z - NEST.z); if (u.swing > 0) u.swing -= dt;
    if (u.role === 'raid') {
      if (u.loot) { go(0, -CASTLE_Z + 12); if (Math.hypot(u.x, u.z + CASTLE_Z - 12) < 6) { u.gone = 1; emit('gone', { n: u.loot }); } }
      else if (nd > 7) { speed(10); go(NEST.x, NEST.z); }
      else { u.loot = Math.min(D.hoard, Math.ceil(D.hoard * .15 / u.of)); if (!u.loot) u.gone = 1; else { D.hoard -= u.loot; stat(); D.hp = Math.min(D.hp, D.maxHp); emit('loot', { n: u.loot }); } }
    } else {
      u.t -= dt; const away = u.t <= 0 || D.dead;
      if (away) { u.left = (u.left || 0) + dt; speed(11); go(u.x - dx, u.z - dz); if (dd > 60 || u.left > 9) { u.gone = 1; if (u.chief >= 0) emit('huntEnd', {}); } }
      else {
        if (dd > 30) speed(16); if (dd > 15) go(D.x, D.z); else { const a = Math.atan2(dx, dz) + (u.ox > 0 ? 1.45 : -1.45); speed(6.5); go(u.x + Math.sin(a) * 5, u.z + Math.cos(a) * 5); }
        if (dd < T.air + 3 && !D.landed && u.cd <= 0) {
          if (u.chief >= 0) { u.shots = (u.shots || 0) + 1; u.cd = 2.6; u.swing = .25; if (u.shots % 3 === 1) lob('net', { x: u.x, y: u.y + 3, z: u.z }, D.x + Math.sin(D.yaw) * D.speed * .7, D.z + Math.cos(D.yaw) * D.speed * .7, 1.1, 4.2, 5 * u.k, 'dragon'); else { shoot('bolt', 1, u.x, u.y + 2.2, u.z, D, 7 * u.k); if (u.shots % 3 === 2) S.shots[S.shots.length - 1].from = u; } }
          else { u.cd = T.cd * (1 + R() * .4); shoot('bolt', 1, u.x, u.y + 1.6, u.z, D, T.dmg * .75 * u.k); }
        }
      }
    }
    u.y = Math.max(-1, H(u.x, u.z));
  };
  const huntStep = dt => {
    if (D.level < minLvl || lair.hp <= 0 || S.rival) return; const active = S.units.some(u => u.type === 'hunter');
    if (!active && !D.dead && !D.landed && (huntT -= mod('goldrush') ? dt * 2 : dt) < 0) {
      huntT = (early ? 110 : 190) + R() * 50; const a = Math.atan2(lair.x - D.x, lair.z - D.z), d = Math.min(70, Math.hypot(lair.x - D.x, lair.z - D.z)), x = clamp(D.x + Math.sin(a) * d, -HALF_X + 5, HALF_X - 5), z = clamp(D.z + Math.cos(a) * d, -HALF_Z + 5, HALF_Z - 5);
      const n = 1 + Math.min(3, D.level / 5 | 0); for (let i = 0; i < n; i++) enemy('hunter', 1, 1, x + i * 3 - n, z + 3, { role: 'hunt', t: 70, ox: i % 2 ? 1 : -1 });
      const c = enemy('hunter', 1, 1, x, z, { role: 'hunt', t: 70, chief: chiefN++ % 6 }); c.hp = c.maxHp *= 6; emit('hunters', { chief: c.chief });
    }
    if (!active && D.hoard >= 150 && (raidT -= mod('goldrush') ? dt * 2 : dt) < 0) { raidT = (early ? 200 : 330) + R() * 90; const n = 2 + (D.level > 9); for (let i = 0; i < n; i++) enemy('hunter', 1, 1, NEST.x - 70 + i * 3, NEST.z - 60, { role: 'raid', of: n }); emit('raid', {}); }
  };
  S.callHunt = () => { huntT = 0; }; S.callRaid = () => { raidT = 0; };

  // den som går till fots rundar bergen i stället för att klättra över dem
  const skirt = u => { for (const p of terrain.peaks) { const m = p.r * .72, dx = u.x - p.x, dz = u.z - p.z; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const l = Math.hypot(dx, dz) || .1, k = m - l; if (k <= 0) continue; const s = Math.sin(u.yaw) * dz - Math.cos(u.yaw) * dx > 0 ? 1 : -1, q = Math.min(k, .3); u.x += (dx + dz * s) / l * q; u.z += (dz - dx * s) / l * q; } };
  const unitStep = (u, dt) => {
    const T = UN[u.type]; u.cd -= dt; u.look -= dt; u.move = 0;
    if (u.frozen > 0) { u.frozen -= dt; return; }
    if (u.burn > 0) { u.burn -= dt; hurt(u, D.power * .16 * dt, true); }
    let sp = T.speed * (node === 'snow' && u.type !== 'hunter' ? .85 : 1); if (u.slow > 0) { u.slow -= dt; sp *= .35; u.cd += dt * .55; }
    const dx = D.x - u.x, dz = D.z - u.z, dd = Math.hypot(dx, dz);
    const go = (x, z) => { const a = Math.atan2(x - u.x, z - u.z); u.yaw += angDiff(a, u.yaw) * Math.min(1, dt * 6); u.x += Math.sin(a) * sp * dt; u.z += Math.cos(a) * sp * dt; u.move = sp; if (u.type !== 'wyvern') skirt(u); };
    if (u.fear > 0) { u.fear -= dt; sp *= 1.4; go(u.x - dx, u.z - dz); u.y = H(u.x, u.z); return; }
    if (u.type === 'deer') { if (!D.dead && dd < 15 + D.scale * 3) go(u.x - dx, u.z - dz); else if (u.look <= 0) { u.look = 2 + R() * 4; u.goal = R() < .5 ? { x: u.home.x + (R() - .5) * 18, z: u.home.z + (R() - .5) * 18 } : null; } if (!u.move && u.goal && Math.hypot(u.goal.x - u.x, u.goal.z - u.z) > 1) { sp = 1.6; go(u.goal.x, u.goal.z); } u.y = H(u.x, u.z); if (u.y < .4) { u.x = u.home.x; u.z = u.home.z; } return; }
    if (u.boss) {
      const hd = Math.hypot(u.home.x - D.x, u.home.z - D.z), fly = u.type === 'wyvern'; u.turn ??= 0; u.firing = false; u.swing = (u.swing || 0) - dt;
      if (D.dead || hd > 46) { if (Math.hypot(u.home.x - u.x, u.home.z - u.z) > 3) go(u.home.x, u.home.z); else u.hp = Math.min(u.maxHp, u.hp + u.maxHp * .05 * dt); }
      else if (fly) { const a = Math.atan2(dx, dz) + (dd < 13 ? 1.5 : 0), w = clamp(angDiff(a, u.yaw) * 3, -2, 2); u.turn += (w - u.turn) * dt * 5; u.yaw += u.turn * dt; u.x += Math.sin(u.yaw) * sp * dt; u.z += Math.cos(u.yaw) * sp * dt; u.move = sp; if (dd < 26 && u.cd <= 0) { u.cd = T.cd; shoot('orb', 3, u.x, u.y, u.z, D, T.dmg * u.k); } }
      else { u.yaw += angDiff(Math.atan2(dx, dz), u.yaw) * Math.min(1, dt * 4); if (u.cd <= 0 && dd < 34) { u.cd = T.cd; u.swing = .6; lob('rock', { x: u.x, y: u.y + 6, z: u.z }, D.x + Math.sin(D.yaw) * D.speed * .9, D.z + Math.cos(D.yaw) * D.speed * .9, 1.2, 4, 19 * u.k, 'dragon'); } }
      u.speed = u.move; u.y += ((fly ? Math.max(0, H(u.x, u.z)) + 10 : H(u.x, u.z)) - u.y) * Math.min(1, dt * 3); if (fly) u.y = Math.max(u.y, cover(u.x, u.z, .8)); return;
    }
    if (u.type === 'wagon') { const z = u.z + u.dir * 5; go(terrain.laneX(u.lane, z), z); u.y = H(u.x, u.z); if ((u.to - u.z) * u.dir < 0) { u.gone = 1; if (S.quest) questEnd(u.side === 0, u); } return; }
    if (u.look <= 0) {
      u.look = .4 + R() * .25; u.tgt = null; let best = 17;
      for (const o of S.units) {
        const l = Math.abs(o.x - u.x) + Math.abs(o.z - u.z); if (l > 26 || o.side === 3) continue;
        if (o.side !== u.side) { const m = Math.hypot(o.x - u.x, o.z - u.z); if (m < best) { best = m; u.tgt = o; } }
        else if (o !== u && l < 1.7) { const m = l || 1; u.x += (u.x - o.x) / m * .35; u.z += (u.z - o.z) / m * .35; }
      }
      if (!u.tgt) for (const b of S.buildings) if (b.side !== u.side && b.side !== 2 && b.hp > 0 && b.kind !== 'house' && !(b.safe > 0)) { const m = Math.hypot(b.x - u.x, b.z - u.z) - b.r; if (m < best) { best = m; u.tgt = b; } }
    }
    if (u.type === 'hunter') return hunterStep(u, dt, T, dx, dz, dd, go, v => sp = v * (u.slow > 0 ? .35 : 1));
    if (foe(u) && !T.air && !D.dead && D.ground && dd < 12) {
      // draken står på marken: fotfolket vågar sig fram
      if (dd < 3 + D.scale * 1.6) { u.yaw += angDiff(Math.atan2(dx, dz), u.yaw) * Math.min(1, dt * 8); if (u.cd <= 0) { u.cd = T.cd; u.swing = .25; hurtDragon(T.dmg * u.k * .5); } } else go(D.x, D.z);
      if (u.swing > 0) u.swing -= dt; u.y = H(u.x, u.z); return;
    }
    if (foe(u) && T.air && !D.dead && !D.landed && dd < T.air) {
      u.yaw += angDiff(Math.atan2(dx, dz), u.yaw) * Math.min(1, dt * 5);
      if (u.cd <= 0) { u.cd = T.cd * (.85 + R() * .3); shoot(T.shot, 1, u.x, u.y + 1.6, u.z, D, T.dmg * u.k); }
      u.y = H(u.x, u.z); return;
    }
    const t = u.tgt;
    if (t && t.hp > 0) {
      const m = Math.hypot(t.x - u.x, t.z - u.z) - (t.r || 0);
      if (m <= T.range) {
        u.yaw += angDiff(Math.atan2(t.x - u.x, t.z - u.z), u.yaw) * Math.min(1, dt * 8);
        if (u.cd <= 0) { u.cd = T.cd * (.85 + R() * .3); const d = T.dmg * u.k * (t.building ? .4 : 1); if (T.shot) shoot(T.shot, u.side, u.x, u.y + 1.6, u.z, t, d); else { hurt(t, d); u.swing = .25; if (dd < 40) emit('clash', { x: u.x, z: u.z }); } }
      } else go(t.x, t.z);
    } else if (!u.hold) { const s = u.side ? 1 : -1, z = clamp(u.z + s * 7, -CASTLE_Z, CASTLE_Z); go(terrain.laneX(u.lane, z) + u.ox * (Math.abs(z) > 195 ? .4 : 1), z); }
    if (u.swing > 0) u.swing -= dt;
    u.y = H(u.x, u.z);
  };

  // ---- drakungar ----
  const broodStep = dt => S.brood.forEach((b, i) => {
    b.a += dt * .7; b.level = D.level * .6; b.scale = .26 + D.scale * .13;
    let t = null, m = 26; if (!D.dead) { for (const u of S.units) if (foe(u) && u.type !== 'wagon' && u.type !== 'deer') { const l = Math.hypot(u.x - D.x, u.z - D.z) + Math.hypot(u.x - b.x, u.z - b.z) * .6; if (l < m) { m = l; t = u; } } if (!t && S.rival && !S.rival.under && Math.hypot(S.rival.x - D.x, S.rival.z - D.z) < 24) t = S.rival; }
    const thief = S.units.find(u => u.role === 'raid' && u.hp > 0 && Math.hypot(u.x - NEST.x, u.z - NEST.z) < 55); if (thief) t = thief; // ungarna flyger hem och försvarar skatten
    const hx = D.dead ? NEST.x : D.x, hz = D.dead ? NEST.z : D.z, g = t ? { x: t.x + Math.sin(b.a * 2 + i * 2) * 5, z: t.z + Math.cos(b.a * 2 + i * 2) * 5 } : { x: hx + Math.sin(b.a + i * 2.1) * (6 + D.scale * 3), z: hz + Math.cos(b.a + i * 2.1) * (6 + D.scale * 3) };
    const dx = g.x - b.x, dz = g.z - b.z, l = Math.hypot(dx, dz), near = t && Math.hypot(t.x - b.x, t.z - b.z) < 8.5;
    const w = clamp(angDiff(near ? Math.atan2(t.x - b.x, t.z - b.z) : Math.atan2(dx, dz), b.yaw) * 5, -4.5, 4.5); b.turn += (w - b.turn) * Math.min(1, dt * 8); b.yaw += b.turn * dt;
    b.speed += ((near ? 1.5 : Math.min(27, l * 2.2)) - b.speed) * Math.min(1, dt * 4); b.x += Math.sin(b.yaw) * b.speed * dt; b.z += Math.cos(b.yaw) * b.speed * dt;
    b.y += (Math.max(0, H(b.x, b.z)) + (near ? 4.5 : 7 + D.scale * 2) - b.y) * Math.min(1, dt * 3); b.y = Math.max(b.y, cover(b.x, b.z, b.scale));
    b.firing = !!near && Math.abs(angDiff(Math.atan2(t.x - b.x, t.z - b.z), b.yaw)) < .5; if (b.firing) { hurt(t, (10 + D.level * 1.7) * dt, true); if (D.element === 'fire') t.burn = 1; else if (D.element === 'ice') t.slow = 1.5; }
  });

  // ---- uppdrag på vägen ----
  const questStart = () => {
    const kinds = both ? ['gold', 'egg'] : ['caravan', 'gold', 'egg'], kind = kinds[R() * kinds.length | 0], lane = R() * 3 | 0;
    if (kind === 'caravan') { const u = enemy('wagon', 0, lane, terrain.laneX(lane, 120), 120, { quest: 1, dir: -1, to: 6, hp: 340 * (1 + depth * .3), maxHp: 340 * (1 + depth * .3) }); S.quest = { kind, at: u, t: 90 }; }
    else if (kind === 'gold') { const u = enemy('wagon', 1, lane, terrain.laneX(lane, -48), -48, { quest: 1, dir: -1, to: -190, yaw: Math.PI }); for (let i = 0; i < 5; i++) enemy(i > 3 ? 'archer' : 'soldier', 1, lane, u.x + (R() - .5) * 8, u.z + 3 + R() * 5); S.quest = { kind, at: u, t: 60 }; }
    else { const v = S.buildings.filter(b => b.side === 1 && b.kind === 'house' && b.hp > 0); if (!v.length) return; const h = v[R() * v.length | 0], e = { x: h.x + 4, z: h.z + 3 }; e.y = H(e.x, e.z); for (let i = 0; i < 5; i++) enemy(i > 2 ? 'archer' : 'soldier', 1, 1, e.x + (R() - .5) * 9, e.z + (R() - .5) * 9, { hold: 1 }); S.quest = { kind, at: e, t: 100 }; }
    emit('quest', { kind });
  };
  const questEnd = (ok, o) => {
    const q = S.quest; if (!q) return; S.quest = null; S.questT = 45 + R() * 25; D.egg = false;
    if (ok) { gainXp(40 + D.level * 12); if (q.kind === 'egg') { if (S.nest.egg < 3) { S.nest.egg++; hatch(); } else D.gold += 150; } else dropGold(o.x, o.z, q.kind === 'gold' ? 12 : 10); }
    emit('questEnd', { kind: q.kind, ok });
  };
  // var går det dåligt för den egna sidan? En plats per väg och en för borgen. lvl 1 = underläge, 2 = nära att falla
  let alarmT = 0; S.alarms = [];
  const might = (side, x, z, r) => { let n = 0; for (const u of S.units) if (u.side === side && u.type !== 'wagon' && u.type !== 'hunter' && Math.hypot(u.x - x, u.z - z) < r) n += Math.max(0, u.hp) / u.maxHp * UN[u.type].xp * u.k; return n; };
  const alarmStep = dt => {
    if (both || (alarmT -= dt) > 0) return; alarmT = .5;
    for (let l = 0; l < 4; l++) {
      let lvl = 0, x = 0, z = 0, kind = '', worst = 0;
      for (const b of S.buildings) if (b.side === 0 && b.hp > 0 && b.kind !== 'house' && (l === 3 ? b.kind === 'castle' : b.lane === l)) {
        const e = might(1, b.x, b.z, 30); if (!e) continue; const a = might(0, b.x, b.z, 30), f = b.hp / b.maxHp, near = might(1, b.x, b.z, b.r + 17), k = b.kind === 'castle' ? .85 : .55;
        const v = near && f < k && e > a * .8 ? 2 : e > a * 1.35 && (near || e > 12) ? 1 : 0, w = v + e / (e + a + 1); if (v && w > worst) { worst = w; lvl = v; x = b.x; z = b.z; kind = b.kind; }
      }
      const old = S.alarms.find(a => a.l === l);
      if (lvl) { if (!old) S.alarms.push({ l, lvl, x, z, kind, hold: 3 }); else { if (lvl >= old.lvl || old.hold <= 0) Object.assign(old, { lvl, x, z, kind }); old.hold = 3; } if (lvl === 2 && (old?.lvl !== 2 || !old.told)) { const a = S.alarms.find(a => a.l === l); a.lvl = 2; if (!a.told) { a.told = 1; emit('alarm', { x, z, lane: l, kind }); } } }
      else if (old && (old.hold -= .5) <= 0) S.alarms.splice(S.alarms.indexOf(old), 1);
    }
  };
  const placeStep = dt => {
    alarmStep(dt);
    if (S.buff && (S.buff.t -= dt) < 0) { S.buff = null; stat(); }
    if ((S.tribT -= dt) < 0) { S.tribT = 30; const n = S.villages.filter(v => v.side === 2).length * 6; if (n) { D.hoard += n; stat(); emit('income', { n }); } if (S.units.filter(u => u.type === 'deer').length < 30) herd(); }
    for (const p of S.pois) {
      p.cd -= dt; const l = Math.hypot(p.x - D.x, p.z - D.z); if (l < 42 && !p.found) { p.found = 1; emit('found', { kind: p.kind }); }
      if (D.dead || l > 5 + D.scale || p.taken || p.cd > 0) continue;
      if (p.kind === 'chest') { if (S.units.some(u => (u.boss || u.hold) && u.type !== 'deer' && Math.hypot(u.x - p.x, u.z - p.z) < 32)) { p.cd = 3; emit('guarded', {}); continue; } p.taken = 1; dropGold(p.x, p.z, 7 + D.level / 3 | 0); gainXp(50 + D.level * 8); emit('chest', { x: p.x, y: p.y, z: p.z }); }
      else { p.cd = 150; const k = ['rage', 'wind', 'ward'][R() * 3 | 0]; S.buff = { k, t: 40 }; stat(); emit('shrine', { x: p.x, y: p.y, z: p.z, k }); }
    }
  };
  const questStep = dt => {
    const q = S.quest; if (!q) { if (D.level >= 2 && !S.rival && (S.questT -= dt) < 0) questStart(); return; }
    if ((q.t -= dt) < 0 && q.kind === 'egg' && !D.egg) return questEnd(false);
    if (q.kind === 'egg' && !D.egg && !D.dead && Math.hypot(q.at.x - D.x, q.at.z - D.z) < 4 + D.scale) { D.egg = true; emit('egg', {}); }
  };

  S.step = dt => {
    if (S.over) return;
    S.time += dt;
    flyStep(dt); breathStep(dt); rivalStep(dt); broodStep(dt); questStep(dt); placeStep(dt); huntStep(dt);
    D.dps += (dealt / dt - D.dps) * Math.min(1, dt / .8); dealt = 0;
    for (const b of S.bombs) { b.t += dt; const k = Math.min(1, b.t / b.T), g = Math.max(0, H(b.x, b.z)); b.cx = b.x0 + (b.x - b.x0) * k; b.cz = b.z0 + (b.z - b.z0) * k; b.y = b.y0 + (g - b.y0) * k + Math.sin(k * Math.PI) * b.T * (b.kind === 'lava' ? 12 : 4); if (b.t >= b.T) boom(b); }
    S.bombs = S.bombs.filter(b => b.t < b.T);
    for (const r of S.rocks) if (r.gone > 0) r.gone -= dt;
    if (node === 'volcano' && !D.dead && (lavaT -= dt) < 0) { lavaT = 9 + R() * 6; for (let i = 0; i < 4; i++) lob('lava', { x: VOLCANO.x, y: 48, z: VOLCANO.z }, D.x + (R() - .5) * 30, D.z + (R() - .5) * 30, 2 + R(), 4, 16, 'all'); emit('erupt', {}); }
    // ovädret slår ner där det vill, men aldrig utan varning
    if (mod('storm') && !D.dead && (boltT -= dt) < 0) { boltT = 5 + R() * 5; for (let i = 0; i < 2; i++) { const x = D.x + (R() - .5) * 46, z = D.z + (R() - .5) * 40; lob('sky', { x, y: 40, z }, x, z, 1.7, 4.5, 14, 'all'); } }
    for (let i = 0; i < S.units.length; i++) if (S.units[i].hp > 0) unitStep(S.units[i], dt);
    S.units = S.units.filter(u => u.hp > 0 && !u.gone);
    for (const b of S.buildings) {
      if (b.hp <= 0) { b.dead += dt; if (b.kind === 'house' && b.dead > 110) { b.hp = b.maxHp; emit('rebuilt', b); } if (b.kind === 'lair' && b.dead > 300) { b.hp = b.maxHp; watch(); emit('rebuilt', b); emit('lairUp', {}); } continue; }
      if (b.safe > 0) b.safe -= dt; if (b.kind === 'house') continue;
      b.cd -= dt; if (b.cd > 0) continue;
      const top = b.y + (b.kind === 'castle' ? 14 : b.kind === 'fort' ? 6 : 9.5);
      if (foe(b) && !D.dead && Math.hypot(D.x - b.x, D.z - b.z) < 27) { b.cd = 2.5; shoot('bolt', b.side, b.x, top, b.z, D, 13 + D.level * .8); continue; }
      const u = S.units.find(u => u.side !== b.side && u.side !== 3 && Math.hypot(u.x - b.x, u.z - b.z) < 20);
      if (u) { b.cd = 1.6; shoot('arrow', b.side, b.x, top, b.z, u, 16); } else b.cd = .3;
    }
    for (const s of S.shots) {
      s.life -= dt;
      if (s.kind === 'orb' && s.life > .8) { const t = s.tgt, ty = t === D ? D.y : (t.y || 0) + 1, dx = t.x - s.x, dy = ty - s.y, dz = t.z - s.z, l = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, dt * 2.3); s.vx += (dx / l * s.v - s.vx) * k; s.vy += (dy / l * s.v - s.vy) * k; s.vz += (dz / l * s.v - s.vz) * k; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      if (s.air) { if (!D.dead && Math.hypot(s.x - D.x, s.y - D.y, s.z - D.z) < .9 + D.scale * .9) { hurtDragon(s.dmg); if (s.kind === 'bolt') D.slow = .7; if (s.from?.hp > 0 && !D.dead && !D.hook && D.dive <= 0 && !has('cutter')) { D.hook = { u: s.from, t: 7 }; D.diveCd = Math.min(D.diveCd, .5); emit('hooked', {}); } emit('zap', s); s.life = -1; } }
      else if (s.life <= 0 || Math.hypot(s.x - s.tgt.x, s.z - s.tgt.z) < 1 + (s.tgt.r || 0)) { hurt(s.tgt, s.dmg); if (s.kind === 'orb') emit('zap', s); s.life = -1; }
      if (s.y < H(s.x, s.z) - .5) s.life = -1;
    }
    S.shots = S.shots.filter(s => s.life > 0);
    for (const g of S.gold) { g.life -= dt; const dx = D.x - g.x, dz = D.z - g.z, l = Math.hypot(dx, dz); if (!D.dead && l < 9 + D.scale * 2) { g.x += dx / l * 26 * dt; g.z += dz / l * 26 * dt; if (l < 2) { D.gold += g.v; g.life = -1; if (has('gold') && !D.dead) D.hp = Math.min(D.maxHp, D.hp + 4); emit('coin', {}); } } }
    S.gold = S.gold.filter(g => g.life > 0);
    for (const t of S.trees) if (t.burn && t.burn < 7) t.burn += dt;
    if ((S.wave -= dt) <= 0) {
      S.wave = 15;
      for (const s of [0, 1]) if (S.units.filter(u => u.side === s).length < (mod('hordes') ? 82 : 62)) for (let l = 0; l < 3; l++) group(s, l, front(s, l));
    }
  };
  S.keep = () => ({ v: 3, done, loop, diff: save?.diff || 'normal', stance, level: D.level, xp: D.xp, ups: D.ups, path: D.path, path2: D.path2, dna: D.dna, name: D.name, traits: D.traits, gen: D.gen, world, from: save?.from, relics: S.relics, worn: S.worn, hoard: D.hoard, kills: S.kills, nest: { egg: S.nest.egg, hearth: S.nest.hearth, armor: S.nest.armor } });
  S.save = () => ({ ...S.keep(), node, land: 2, rite: S.nest.rite, time: S.time, rivalDead: S.rivalDead, moon: S.moon, twinDown: mod('twins') && !S.twin, lives: S.lives, nests: S.nests, b: S.buildings.map(b => Math.round(b.hp) + (b.kind === 'fort' ? b.side * 10000 : 0)), t: S.villages.map(v => v.side === 2 ? 1 : 0), p: S.pois.map(p => p.taken ? 2 : p.found ? 1 : 0) });
  return S;
}
