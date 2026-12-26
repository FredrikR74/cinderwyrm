// Spellogiken. Vet ingenting om grafik: allt som ska synas eller höras läggs i sim.ev.
export const HALF_X = 125, HALF_Z = 165, CASTLE_Z = 112, NEST = { x: -29, z: 64 };
export const MAX_LEVEL = 16;

export const UPGRADES = {
  heat:  { name: 'Hetare låga', max: 4, text: 'Elden gör 30 % mer skada.' },
  wide:  { name: 'Bredare eld', max: 3, text: 'Eldkonen blir bredare och träffar fler.' },
  reach: { name: 'Längre låga', max: 3, text: 'Elden når 20 % längre.' },
  lungs: { name: 'Djupa lungor', max: 3, text: 'Du orkar spruta eld 35 % längre.' },
  scale: { name: 'Tåliga fjäll', max: 4, text: 'Mer hälsa och 12 % mindre skada.' },
  wings: { name: 'Snabbare vingar', max: 3, text: 'Högre fart och snävare svängar.' },
  jaws:  { name: 'Rovkäftar', max: 3, text: 'Dyket gör mer skada och ger mer hälsa per byte.' },
  roar:  { name: 'Skräckvrål', max: 3, text: 'Ny förmåga: fiender omkring dig tappar fattningen.' },
  ice:   { name: 'Isande andedräkt', max: 1, text: 'Elden blir till frost som saktar ner fiender.', element: true },
  bolt:  { name: 'Åskans andedräkt', max: 1, text: 'Elden blir till blixtar som hoppar mellan fiender.', element: true },
};

export const UNITS = {
  soldier:  { hp: 30, speed: 3.4, range: 2,  dmg: 7,  cd: 1.0, xp: 4 },
  archer:   { hp: 20, speed: 3.2, range: 15, dmg: 5,  cd: 1.8, xp: 6,  air: 21, shot: 'arrow' },
  ballista: { hp: 75, speed: 2.0, range: 20, dmg: 20, cd: 3.4, xp: 18, air: 28, shot: 'bolt' },
  mage:     { hp: 45, speed: 2.8, range: 16, dmg: 13, cd: 3.2, xp: 20, air: 22, shot: 'orb' },
  hunter:   { hp: 65, speed: 8.0, range: 13, dmg: 9,  cd: 2.2, xp: 26, air: 18, shot: 'bolt' },
};
const BUILD = { castle: { hp: 4500, r: 10 }, tower: { hp: 850, r: 3.5 }, house: { hp: 80, r: 2.4 } };

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const angDiff = (a, b) => { let d = (a - b) % 6.283185; if (d > 3.141593) d -= 6.283185; if (d < -3.141593) d += 6.283185; return d; };

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export function makeTerrain(seed) {
  const hash = (x, z) => { let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const noise = (x, z) => {
    const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const laneX = (l, z) => ((l - 1) * 58 + Math.sin(z * .045 + l * 2 + seed) * 7) * (1 - smooth(70, CASTLE_Z - 6, Math.abs(z)));
  const laneDist = (x, z) => Math.min(Math.abs(x - laneX(0, z)), Math.abs(x - laneX(1, z)), Math.abs(x - laneX(2, z)));
  const height = (x, z) => {
    const n = noise(x * .035, z * .035), n2 = noise(x * .09 + 50, z * .09), wild = smooth(5, 19, laneDist(x, z));
    let h = 1.3 + (n * 6 + n2 * 2.5 + Math.pow(noise(x * .05 + 9, z * .05 + 9), 3) * 16) * wild;
    const dc = Math.hypot(x, Math.abs(z) - CASTLE_Z);
    h = 2 + (h - 2) * smooth(15, 28, dc);
    const dn = Math.hypot(x - NEST.x, z - NEST.z);
    h += (12 - h) * smooth(15, 7, dn) * (dn < 15 ? 1 : 0);
    const e = Math.pow(Math.abs(x) / 112, 4) + Math.pow(Math.abs(z) / 150, 4) + (noise(x * .06 + 30, z * .06) - .5) * .5;
    return h + (-5 - h) * smooth(.62, 1.05, e);
  };
  return { height, noise, laneX, laneDist };
}

export function createSim(save) {
  const realm = save?.realm || 1, seed = 11 + realm * 7, R = rng(seed), terrain = makeTerrain(seed), H = terrain.height;
  const hard = 1 + (realm - 1) * .45;
  const S = {
    realm, terrain, ev: [], units: [], shots: [], gold: [], buildings: [], trees: [], rival: null,
    time: save?.time || 0, wave: 3, rivalDead: !!save?.rivalDead, over: null, pending: 0, kills: save?.kills || 0,
    input: { x: 0, z: 0, fire: false, dive: false, roar: false },
  };
  const D = S.dragon = {
    x: NEST.x, z: NEST.z, y: 20, yaw: Math.PI * .8, speed: 0, turn: 0, level: save?.level || 1, xp: save?.xp || 0, ups: { ...save?.ups },
    hp: 1, breath: 100, firing: false, aim: 0, dive: 0, diveCd: 0, roarCd: 0, gold: 0, hoard: save?.hoard || 0, dead: 0, calm: 9, slow: 0, tired: false, atNest: false,
  };
  const up = k => D.ups[k] || 0;
  const emit = (t, o) => S.ev.push({ ...o, t });
  const stat = S.stat = () => {
    D.scale = .72 + .075 * (D.level - 1);
    D.maxHp = 100 + 15 * (D.level - 1) + 35 * up('scale') + Math.min(200, Math.floor(D.hoard / 100) * 10);
    D.vmax = 18 * (1 + .14 * up('wings'));
    D.range = (13 + D.scale * 4) * (1 + .2 * up('reach'));
    D.cone = .27 + .1 * up('wide');
    D.power = (38 + 4.5 * D.level) * (1 + .3 * up('heat'));
    D.element = up('ice') ? 'ice' : up('bolt') ? 'bolt' : 'fire';
  };
  S.xpNeed = () => Math.round(42 * Math.pow(D.level, 1.5));
  stat(); D.hp = D.maxHp;

  // ---- världen ----
  let id = 0;
  const addB = (kind, side, x, z, lane) => {
    const b = { id: id++, kind, side, x, z, lane, r: BUILD[kind].r, cd: R() * 2, building: true };
    b.maxHp = BUILD[kind].hp * (side ? hard : 1); b.hp = b.maxHp; b.y = H(x, z); b.rot = R() * 6.28; S.buildings.push(b); return b;
  };
  S.castle = [addB('castle', 0, 0, CASTLE_Z), addB('castle', 1, 0, -CASTLE_Z)];
  for (let l = 0; l < 3; l++) for (const s of [0, 1]) { const z = s ? -46 : 46; addB('tower', s, terrain.laneX(l, z) + 7, z, l); }
  for (const [cx, cz, s] of [[-30, -28, 1], [30, -32, 1], [-28, -72, 1], [32, -76, 1], [31, 40, 0], [34, 78, 0]])
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + R() * .5, r = 6 + R() * 4, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (terrain.laneDist(x, z) > 5) addB('house', s, x, z); }
  for (let i = 0; i < 2600 && S.trees.length < 620; i++) {
    const x = (R() - .5) * 220, z = (R() - .5) * 300, h = H(x, z);
    if (h < 1.4 || h > 13 || terrain.laneDist(x, z) < 6 || Math.hypot(x - NEST.x, z - NEST.z) < 13 || terrain.noise(x * .05 + 80, z * .05) < .42) continue;
    if (S.buildings.some(b => Math.hypot(b.x - x, b.z - z) < b.r + (b.kind === 'castle' ? 12 : 3))) continue;
    S.trees.push({ x, z, y: h, s: .8 + R() * .8, pine: terrain.noise(x * .03, z * .03 + 40) > .5, burn: 0 });
  }
  save?.b?.forEach((hp, i) => { const b = S.buildings[i]; if (b) { b.hp = Math.min(hp, b.maxHp); if (b.hp <= 0) b.dead = 60; } });

  const enemy = (type, side, lane, x, z) => {
    if (S.units.length > 150) return;
    const T = UNITS[type], k = side ? (1 + (D.level - 1) * .05) * hard : 1 + (realm - 1) * .4;
    const u = { type, side, lane, x, z, y: 0, yaw: side ? 0 : Math.PI, hp: T.hp * k, maxHp: T.hp * k, k, cd: R() * T.cd, ox: (R() - .5) * 8, look: R() * .5, tgt: null, slow: 0, fear: 0, burn: 0, hitDive: 0, move: 0, ph: R() * 6 };
    S.units.push(u);
  };
  const group = (side, lane, z) => {
    const list = ['soldier', 'soldier', 'soldier', 'archer'], n = D.level;
    if (side) {
      const strong = S.buildings.some(b => b.kind === 'tower' && b.side && b.lane === lane && b.hp > 0);
      if (n >= 2) list.push('archer');
      for (let i = 1; i <= Math.min(6, S.time / 200); i++) list.push('soldier');
      if (n >= 4 && strong && R() < .75) list.push('ballista');
      if (n >= 6 && R() < .7) list.push('mage');
      if (n >= 9) list.push('soldier', R() < .5 ? 'ballista' : 'mage');
    } else if (S.time > 150) list.push('archer');
    for (const t of list) enemy(t, side, lane, terrain.laneX(lane, z) + (R() - .5) * 7, z + (R() - .5) * 7);
  };
  for (let l = 0; l < 3; l++) for (const z of [10, 34, 80]) { group(0, l, z); group(1, l, -z); }

  // ---- skada och erfarenhet ----
  const gainXp = n => {
    if (D.level >= MAX_LEVEL) return;
    D.xp += n;
    while (D.level < MAX_LEVEL && D.xp >= S.xpNeed()) {
      D.xp -= S.xpNeed(); D.level++; S.pending++;
      const f = D.hp / D.maxHp; stat(); D.hp = D.maxHp * Math.min(1, f + .35); emit('level', { level: D.level });
    }
  };
  S.choices = () => {
    const pool = Object.keys(UPGRADES).filter(k => up(k) < UPGRADES[k].max && !(UPGRADES[k].element && (D.level < 4 || up('ice') || up('bolt'))));
    const out = []; if (D.level === 3 && !up('roar')) out.push('roar');
    if (D.level >= 4 && pool.includes('ice') && R() < .6) out.push(R() < .5 ? 'ice' : 'bolt');
    while (out.length < 3 && pool.length) { const k = pool.splice(R() * pool.length | 0, 1)[0]; if (!out.includes(k)) out.push(k); }
    return out;
  };
  S.choose = k => { if (k) D.ups[k] = up(k) + 1; S.pending--; const m = D.maxHp; stat(); D.hp += D.maxHp - m; };

  const dropGold = (x, z, n) => { for (let i = 0; i < n; i++) S.gold.push({ x: x + (R() - .5) * 5, z: z + (R() - .5) * 5, v: 10, life: 60 }); };
  const hurt = (o, dmg, byDragon) => {
    if (o.hp <= 0) return;
    if (o === S.rival) { o.hp -= dmg; if (o.hp <= 0) { S.rival = null; S.rivalDead = true; dropGold(o.x, o.z, 15); gainXp(400); emit('rivalDead', o); } return; }
    if (o.building) {
      if (o.kind === 'castle' && o.side && !S.rivalDead) { if (byDragon) S.focus = o; return; }
      o.hp -= dmg; if (byDragon) S.focus = o;
      if (o.hp <= 0) {
        o.hp = 0; o.dead = 0; emit('collapse', o);
        if (o.side) { gainXp(o.kind === 'house' ? 14 : 90); dropGold(o.x, o.z, o.kind === 'house' ? 2 : 8); }
        if (o.kind === 'castle') { S.over = o.side ? 'win' : 'lose'; emit('over', {}); }
        if (o.side && o.kind === 'tower' && !S.rivalDead && !S.rival && S.towersLeft() === 0) spawnRival();
      }
      return;
    }
    o.hp -= dmg;
    if (byDragon) o.mine = 1;
    if (o.hp <= 0) {
      emit('die', { x: o.x, y: o.y, z: o.z, unit: o.type });
      if (o.side) { if (o.mine) { S.kills++; gainXp(UNITS[o.type].xp); if (o.type === 'hunter') dropGold(o.x, o.z, 2); } else if (Math.hypot(o.x - D.x, o.z - D.z) < 30) gainXp(1); }
    }
  };
  const hurtDragon = (n, src) => {
    if (D.dead || S.over) return;
    D.hp -= n * (1 - .12 * up('scale')) * (D.dive > 0 ? .5 : 1); D.calm = 0; emit('ouch', { n });
    if (D.hp <= 0) { D.hp = 0; D.dead = 4.5; D.gold = 0; D.firing = false; emit('fall', {}); }
  };
  S.towersLeft = () => S.buildings.filter(b => b.kind === 'tower' && b.side && b.hp > 0).length;
  const spawnRival = () => {
    const hp = (1500 + D.level * 90) * hard;
    S.rival = { x: 0, z: -CASTLE_Z, y: 24, yaw: 0, speed: 14, turn: 0, scale: Math.max(1.5, D.scale * 1.12), hp, maxHp: hp, mode: 'hunt', t: 0, aim: 0, firing: false, dive: 0, rival: true, level: 12, shotCd: 3 };
    emit('rival', {});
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
  const flyStep = dt => {
    const I = S.input;
    if (D.dead) { D.dead -= dt; D.y = Math.max(H(D.x, D.z) + 1, D.y - 14 * dt); D.speed *= 1 - dt; if (D.dead <= 0) { D.dead = 0; Object.assign(D, { x: NEST.x, z: NEST.z, y: 40, speed: 0, breath: 100, calm: 9 }); D.hp = D.maxHp; emit('rise', {}); } return; }
    let mag = Math.min(1, Math.hypot(I.x, I.z)), want = 0; if (mag < .12) mag = 0;
    if (mag) {
      const d = angDiff(Math.atan2(I.x, I.z), D.yaw), max = (2.7 + .4 * up('wings')) * (D.dive > 0 ? .8 : 1);
      want = clamp(d * 4.5, -max, max);
    }
    D.turn += (want - D.turn) * Math.min(1, dt * 7); D.yaw += D.turn * dt;
    let v = mag ? D.vmax * (.4 + .6 * mag) * (1 - Math.min(.3, Math.abs(D.turn) * .08)) : 0;
    if (D.slow > 0) { D.slow -= dt; v *= .65; }
    if (D.dive > 0) { D.dive -= dt; v = D.vmax * 2; }
    D.speed += (v - D.speed) * Math.min(1, dt * (D.dive > 0 ? 6 : v > D.speed ? 2.4 : 1.7));
    D.x += Math.sin(D.yaw) * D.speed * dt; D.z += Math.cos(D.yaw) * D.speed * dt;
    D.x = clamp(D.x, -HALF_X, HALF_X); D.z = clamp(D.z, -HALF_Z, HALF_Z);
    D.diveCd -= dt; D.roarCd -= dt; D.calm += dt;
    if (I.dive && D.diveCd <= 0) { D.dive = .95; D.diveCd = 3; D.diveId = (D.diveId || 0) + 1; emit('dive', {}); }
    I.dive = false;
    const nd = Math.hypot(D.x - NEST.x, D.z - NEST.z);
    D.atNest = nd < 9;
    const landed = D.atNest && !mag && D.dive <= 0, g = Math.max(0, H(D.x, D.z));
    const alt = landed ? 1.6 * D.scale : D.dive > .15 ? 1.6 + D.scale * .5 : 8 + D.scale * 2.2;
    D.landed = landed; D.y += (g + alt - D.y) * Math.min(1, dt * (D.dive > .15 ? 7 : 2.6));
    if (D.atNest) {
      if (D.hp < D.maxHp) D.hp = Math.min(D.maxHp, D.hp + D.maxHp * .16 * dt);
      if (D.gold > 0) { const n = D.gold; D.gold = 0; const m = D.maxHp; D.hoard += n; stat(); D.hp += D.maxHp - m; emit('hoard', { n }); gainXp(n * .8); }
    } else if (D.calm > 5) D.hp = Math.min(D.maxHp, D.hp + 1.5 * dt);

    if (D.dive > 0 && D.y - g < 5) {
      for (const u of S.units) if (u.side && u.hitDive !== D.diveId && Math.hypot(u.x - D.x, u.z - D.z) < 2.6 + D.scale * 1.5) {
        u.hitDive = D.diveId; hurt(u, (42 + D.level * 5) * (1 + .35 * up('jaws')), true); emit('bite', { x: u.x, y: u.y, z: u.z });
        if (u.hp <= 0) D.hp = Math.min(D.maxHp, D.hp + 5 + 3 * up('jaws'));
      }
      for (const b of S.buildings) if (b.side && b.hp > 0 && b.hitDive !== D.diveId && Math.hypot(b.x - D.x, b.z - D.z) < b.r + 1 + D.scale) { b.hitDive = D.diveId; hurt(b, 45 + D.level * 6, true); emit('bite', { x: b.x, y: b.y + 2, z: b.z }); }
    }
    if (I.roar && up('roar') && D.roarCd <= 0) {
      D.roarCd = 14 - up('roar') * 2; emit('roar', {});
      for (const u of S.units) if (u.side && Math.hypot(u.x - D.x, u.z - D.z) < 20 + up('roar') * 4) u.fear = 2.5 + up('roar');
    }
    I.roar = false;
  };
  let tick = 0;
  const breathStep = dt => {
    const max = 100;
    if (D.breath <= 0) D.tired = true; if (D.breath > 22) D.tired = false;
    const was = D.firing; D.firing = S.input.fire && !D.dead && !D.tired;
    if (!D.firing) { D.breath = Math.min(max, D.breath + 24 * dt); D.aim *= 1 - Math.min(1, dt * 5); return; }
    if (!was) emit('fire', {});
    D.breath -= 27 / (1 + .35 * up('lungs')) * dt;
    // hjälp med siktet: huvudet söker sig mot närmaste fiende framåt
    let best = null, bs = 1e9;
    const look = (o, r) => { const dx = o.x - D.x, dz = o.z - D.z, l = Math.hypot(dx, dz) - r; if (l > D.range) return; const a = Math.abs(angDiff(Math.atan2(dx, dz), D.yaw)); if (a > 1.1) return; const s = l + a * 14; if (s < bs) { bs = s; best = o; } };
    for (const u of S.units) if (u.side) look(u, 0);
    for (const b of S.buildings) if (b.side && b.hp > 0) look(b, b.r);
    if (S.rival) look(S.rival, 8);
    const a = best ? clamp(angDiff(Math.atan2(best.x - D.x, best.z - D.z), D.yaw), -.9, .9) : 0;
    D.aim += (a - D.aim) * Math.min(1, dt * 8);
    const dmg = D.power * dt;
    let chain = 0;
    for (const u of S.units) if (u.side && u.hp > 0 && inCone(u, D, D.range, D.cone, .8)) {
      hurt(u, dmg, true);
      if (D.element === 'fire') u.burn = 2.2;
      else if (D.element === 'ice') u.slow = 2.5;
      else if (chain < 3 && R() < dt * 7) {
        chain++;
        const o = S.units.find(o => o.side && o !== u && o.hp > 0 && Math.hypot(o.x - u.x, o.z - u.z) < 9 && !inCone(o, D, D.range, D.cone, .8));
        if (o) { emit('arc', { a: { x: u.x, y: u.y + 1, z: u.z }, b: { x: o.x, y: o.y + 1, z: o.z } }); hurt(o, D.power * .55, true); o.fear = Math.max(o.fear, .5); }
      }
    }
    for (const b of S.buildings) if (b.side && b.hp > 0 && inCone(b, D, D.range, D.cone, b.r)) hurt(b, dmg * .85, true);
    if (S.rival && inCone(S.rival, D, D.range + 3, D.cone + .1, 3)) hurt(S.rival, dmg, true);
    if (D.element !== 'ice' && (tick++ & 3) === 0) for (const t of S.trees) if (!t.burn && Math.abs(t.x - D.x) < 30 && Math.abs(t.z - D.z) < 30 && inCone(t, D, D.range, D.cone * .8, .5) && R() < .35) { t.burn = .01; emit('tree', {}); }
  };

  // ---- rivalen ----
  const rivalStep = dt => {
    const r = S.rival; if (!r) return;
    r.t += dt; r.shotCd -= dt;
    const dx = D.x - r.x, dz = D.z - r.z, l = Math.hypot(dx, dz), to = Math.atan2(dx, dz); let goal = to, v = 15;
    if (D.dead) { goal = Math.atan2(-r.x, -70 - r.z); r.mode = 'hunt'; r.firing = false; r.t = 0; }
    else if (r.mode === 'hunt') { v = l > 16 ? 19 : l > 10 ? 9 : 2; if (l < 15 && Math.abs(angDiff(to, r.yaw)) < .5) { r.mode = 'warn'; r.t = 0; emit('warn', {}); } else if (l > 16 && l < 42 && r.shotCd < 0) { r.shotCd = 2.6; shoot('orb', 1, r.x, r.y, r.z, D, 15 * hard); } }
    else if (r.mode === 'warn') { v = 5; if (r.t > .7) { r.mode = 'burn'; r.t = 0; emit('rfire', {}); } }
    else if (r.mode === 'burn') { v = 8; r.firing = true; if (inCone(D, r, 19, .4, 1)) hurtDragon((20 + D.level) * hard * dt * 1.15); if (r.t > 1.7) { r.firing = false; r.mode = 'away'; r.t = 0; r.side = R() < .5 ? 1 : -1; } }
    else { v = 20; goal = to + 2.3 * r.side; if (r.t > 2.8) { r.mode = 'hunt'; r.t = 0; } }
    const w = clamp(angDiff(goal, r.yaw) * 3, -1, 1) * (r.mode === 'burn' ? .75 : 1.9);
    r.turn += (w - r.turn) * Math.min(1, dt * 5); r.yaw += r.turn * dt; r.speed += (v - r.speed) * dt * 2;
    r.x = clamp(r.x + Math.sin(r.yaw) * r.speed * dt, -HALF_X, HALF_X); r.z = clamp(r.z + Math.cos(r.yaw) * r.speed * dt, -HALF_Z, HALF_Z);
    r.y += (Math.max(0, H(r.x, r.z)) + 11 - r.y) * dt * 2;
  };

  // ---- trupperna ----
  const unitStep = (u, dt) => {
    const T = UNITS[u.type]; u.cd -= dt; u.look -= dt; u.move = 0;
    if (u.burn > 0) { u.burn -= dt; hurt(u, D.power * .16 * dt, true); }
    let sp = T.speed; if (u.slow > 0) { u.slow -= dt; sp *= .35; u.cd += dt * .55; }
    const dx = D.x - u.x, dz = D.z - u.z, dd = Math.hypot(dx, dz);
    const go = (x, z) => { const a = Math.atan2(x - u.x, z - u.z); u.yaw += angDiff(a, u.yaw) * Math.min(1, dt * 6); u.x += Math.sin(a) * sp * dt; u.z += Math.cos(a) * sp * dt; u.move = sp; };
    if (u.fear > 0) { u.fear -= dt; sp *= 1.4; go(u.x - dx, u.z - dz); u.y = H(u.x, u.z); return; }
    if (u.look <= 0) {
      u.look = .4 + R() * .25; u.tgt = null; let best = 17;
      for (const o of S.units) {
        const l = Math.abs(o.x - u.x) + Math.abs(o.z - u.z); if (l > 26) continue;
        if (o.side !== u.side) { const m = Math.hypot(o.x - u.x, o.z - u.z); if (m < best) { best = m; u.tgt = o; } }
        else if (o !== u && l < 1.7) { const m = l || 1; u.x += (u.x - o.x) / m * .35; u.z += (u.z - o.z) / m * .35; }
      }
      if (!u.tgt) for (const b of S.buildings) if (b.side !== u.side && b.hp > 0 && b.kind !== 'house') { const m = Math.hypot(b.x - u.x, b.z - u.z) - b.r; if (m < best) { best = m; u.tgt = b; } }
    }
    if (u.side && T.air && !D.dead && !D.landed && dd < T.air) {
      u.yaw += angDiff(Math.atan2(dx, dz), u.yaw) * Math.min(1, dt * 5);
      if (u.cd <= 0) { u.cd = T.cd * (.85 + R() * .3); shoot(T.shot, 1, u.x, u.y + 1.6, u.z, D, T.dmg * u.k); }
      if (u.type !== 'hunter') { u.y = H(u.x, u.z); return; }
    }
    if (u.type === 'hunter') {
      // jägarna går efter draken och plundrar nästet
      const nd = Math.hypot(u.x - NEST.x, u.z - NEST.z);
      if (nd < 9) { if (u.cd <= 0) { u.cd = 2; if (D.hoard > 0) { D.hoard = Math.max(0, D.hoard - 10); emit('loot', {}); } } } else go(NEST.x, NEST.z);
      u.y = H(u.x, u.z); return;
    }
    const t = u.tgt;
    if (t && t.hp > 0) {
      const m = Math.hypot(t.x - u.x, t.z - u.z) - (t.r || 0);
      if (m <= T.range) {
        u.yaw += angDiff(Math.atan2(t.x - u.x, t.z - u.z), u.yaw) * Math.min(1, dt * 8);
        if (u.cd <= 0) { u.cd = T.cd * (.85 + R() * .3); const d = T.dmg * u.k * (t.building ? .4 : 1); if (T.shot) shoot(T.shot, u.side, u.x, u.y + 1.6, u.z, t, d); else { hurt(t, d); u.swing = .25; if (dd < 40) emit('clash', { x: u.x, z: u.z }); } }
      } else go(t.x, t.z);
    } else { const s = u.side ? 1 : -1, z = clamp(u.z + s * 7, -CASTLE_Z, CASTLE_Z); go(terrain.laneX(u.lane, z) + u.ox * (Math.abs(z) > 95 ? .4 : 1), z); }
    if (u.swing > 0) u.swing -= dt;
    u.y = H(u.x, u.z);
  };

  S.step = dt => {
    if (S.over) return;
    S.time += dt;
    flyStep(dt); breathStep(dt); rivalStep(dt);
    for (let i = 0; i < S.units.length; i++) if (S.units[i].hp > 0) unitStep(S.units[i], dt);
    S.units = S.units.filter(u => u.hp > 0);
    for (const b of S.buildings) {
      if (b.hp <= 0) { b.dead += dt; if (b.kind === 'house' && b.dead > 100) { b.hp = b.maxHp; emit('rebuilt', b); } continue; }
      if (b.kind === 'house') continue;
      b.cd -= dt; if (b.cd > 0) continue;
      const top = b.y + (b.kind === 'castle' ? 14 : 9.5);
      if (b.side && !D.dead && Math.hypot(D.x - b.x, D.z - b.z) < 27) { b.cd = 2.5; shoot('bolt', 1, b.x, top, b.z, D, (13 + D.level * .8) * hard); continue; }
      const u = S.units.find(u => u.side !== b.side && Math.hypot(u.x - b.x, u.z - b.z) < 20);
      if (u) { b.cd = 1.6; shoot('arrow', b.side, b.x, top, b.z, u, 16); } else b.cd = .3;
    }
    for (const s of S.shots) {
      s.life -= dt;
      if (s.kind === 'orb' && s.life > .8) { const t = s.tgt, ty = t === D ? D.y : (t.y || 0) + 1, dx = t.x - s.x, dy = ty - s.y, dz = t.z - s.z, l = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, dt * 2.3); s.vx += (dx / l * s.v - s.vx) * k; s.vy += (dy / l * s.v - s.vy) * k; s.vz += (dz / l * s.v - s.vz) * k; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      if (s.air) { if (!D.dead && Math.hypot(s.x - D.x, s.y - D.y, s.z - D.z) < .9 + D.scale * .9) { hurtDragon(s.dmg); if (s.kind === 'bolt') D.slow = .7; emit('zap', s); s.life = -1; } }
      else if (s.life <= 0 || Math.hypot(s.x - s.tgt.x, s.z - s.tgt.z) < 1 + (s.tgt.r || 0)) { hurt(s.tgt, s.dmg); if (s.kind === 'orb') emit('zap', s); s.life = -1; }
      if (s.y < H(s.x, s.z) - .5) s.life = -1;
    }
    S.shots = S.shots.filter(s => s.life > 0);
    for (const g of S.gold) { g.life -= dt; const dx = D.x - g.x, dz = D.z - g.z, l = Math.hypot(dx, dz); if (!D.dead && l < 9 + D.scale * 2) { g.x += dx / l * 26 * dt; g.z += dz / l * 26 * dt; if (l < 2) { D.gold += g.v; g.life = -1; emit('coin', {}); } } }
    S.gold = S.gold.filter(g => g.life > 0);
    for (const t of S.trees) if (t.burn && t.burn < 7) t.burn += dt;
    if ((S.wave -= dt) <= 0) {
      S.wave = 15;
      for (const s of [0, 1]) if (S.units.filter(u => u.side === s).length < 62) for (let l = 0; l < 3; l++) group(s, l, s ? -98 : 98);
      if (D.level >= 5 && R() < .45) { for (let i = 0; i < 1 + D.level / 5 | 0; i++) enemy('hunter', 1, 0, -20 + i * 4, -90); emit('hunters', {}); }
    }
  };
  S.save = () => ({ realm, level: D.level, xp: D.xp, ups: D.ups, hoard: D.hoard, time: S.time, kills: S.kills, rivalDead: S.rivalDead, b: S.buildings.map(b => Math.round(b.hp)) });
  return S;
}
