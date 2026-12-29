// Bossarnas anfall. Varje anfall föregås av en laddning som syns och hörs.
// Guld: dyk in i bossen medan den laddar, så tappar den balansen och tar dubbel skada. Rött: går inte att bryta, flyg undan.
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), DAZE = 2.8, RED = new Set(['slam', 'nova']);
const KIT = {
  soldier: ['line', 'rain', 'slam'], spider: ['net', 'line', 'brood'], wraith: ['nova', 'fan', 'rain'], golem: ['line', 'rain', 'slam'], troll: ['rain', 'line', 'slam'], wyvern: ['fan', 'dash', 'nova'],
  // herrarna: var och en har sitt eget knep
  plains: ['dash', 'line'], forest: ['net', 'brood', 'line'], coast: ['storm', 'dash', 'nova', 'fan'], marsh: ['blink', 'nova', 'rain'], mine: ['rain', 'line', 'slam'], frost: ['cross', 'slam', 'rain'], heath: ['combo', 'lava', 'nova'],
  shadow: ['fan', 'dash', 'nova'], ash: ['rain', 'dash', 'nova', 'fan'], giant: ['line', 'rain', 'slam'], king: ['fan', 'net', 'line'], serpent: ['nova', 'fan', 'rain'],
};
export function makeBoss({ S, H, R, lob, hurtDragon, emit, enemy }) {
  const D = S.dragon, rage = o => o.hp < o.maxHp * .5, k = o => (o.k || 1) * .62, top = o => ({ x: o.x, y: o.y + 6, z: o.z }), lead = t => [D.x + Math.sin(D.yaw) * D.speed * t, D.z + Math.cos(D.yaw) * D.speed * t];
  // raka klot som inte söker sig mot draken, så att det går att flyga mellan dem
  const orb = (o, a, v, dmg, life) => S.shots.push({ kind: 'orb', dumb: 1, side: 3, x: o.x + Math.sin(a) * 2, y: D.y, z: o.z + Math.cos(a) * 2, vx: Math.sin(a) * v, vy: 0, vz: Math.cos(a) * v, v, dmg: dmg * k(o), tgt: D, own: o, air: true, life });
  const ACT = {
    line(o) { for (let i = 1; i < 8; i++) lob('rock', top(o), o.x + Math.sin(o.dir) * i * 6, o.z + Math.cos(o.dir) * i * 6, .55 + i * .1, 3.7, 17 * k(o), 'dragon', o); },
    slam(o) { lob('rock', top(o), o.x, o.z, .55, 12, 24 * k(o), 'dragon', o); emit('stomp', { x: o.x, y: o.y, z: o.z }); },
    rain(o) { const [x, z] = lead(.9), n = rage(o) ? 7 : 5; lob('rock', top(o), x, z, 1.15, 4.4, 17 * k(o), 'dragon', o); for (let i = 1; i < n; i++) { const a = i / (n - 1) * 6.28 + R(), r = 8 + R() * 6; lob('rock', top(o), x + Math.sin(a) * r, z + Math.cos(a) * r, 1.2 + i * .1, 4, 15 * k(o), 'dragon', o); } },
    nova(o) { emit('nova2', { x: o.x, y: o.y, z: o.z }); const gap = Math.atan2(D.x - o.x, D.z - o.z) + (R() < .5 ? 1 : -1) * (.5 + R() * .7), n = 20; for (let i = 0; i < n; i++) { const a = i / n * 6.283; if (Math.abs(angDiff(a, gap)) > .5) orb(o, a, 13, 15, 2.8); } },
    fan(o) { emit('shoot', { kind: 'orb', x: o.x, z: o.z }); const [x, z] = lead(.45), a = Math.atan2(x - o.x, z - o.z), n = rage(o) ? 7 : 5; for (let i = 0; i < n; i++) orb(o, a + (i - (n - 1) / 2) * .3, 18, 13, 2.2); },
    net(o) { const [x, z] = lead(.7); lob('net', top(o), x, z, 1.1, 4.6, 9 * k(o), 'dragon', o); if (rage(o)) lob('net', top(o), D.x, D.z, 1.3, 4.6, 9 * k(o), 'dragon', o); },
    brood(o) { if (enemy) for (let i = 0; i < 3; i++) enemy('spider', 3, o.lane, o.x + (R() - .5) * 9, o.z + (R() - .5) * 9, { lvl: o.lvl - 1, hold: 1, home: o.home }); },
    dash(o) { o.dash = .75; o.hit = 0; },
    combo(o) { o.combo = rage(o) ? 3 : 2; ACT.dash(o); },
    cross(o) { const a0 = o.dir; for (let j = 0; j < 4; j++) for (let i = 1; i < 6; i++) { const a = a0 + j * Math.PI / 2; lob('rock', top(o), o.x + Math.sin(a) * i * 6.5, o.z + Math.cos(a) * i * 6.5, .55 + i * .12, 3.7, 16 * k(o), 'dragon', o); } },
    storm(o) { const [x, z] = lead(1); for (let i = 0; i < (rage(o) ? 7 : 5); i++) { const a = i * 2.4, r = i ? 6 + i * 1.6 : 0; lob('sky', { x, y: 40, z }, x + Math.sin(a) * r, z + Math.cos(a) * r, 1.1 + i * .16, 4.2, 15 * k(o), 'dragon', o); } },
    lava(o) { const [x, z] = lead(1); for (let i = 0; i < (rage(o) ? 6 : 4); i++) lob('lava', top(o), x + (i ? (R() - .5) * 26 : 0), z + (i ? (R() - .5) * 26 : 0), 1.2 + i * .14, 4.6, 17 * k(o), 'dragon', o); },
    blink(o) { emit('blink', { x: o.x, y: o.y, z: o.z }); const a = Math.atan2(D.x - o.x, D.z - o.z) + (R() - .5) * 1.4, x = D.x + Math.sin(a) * 13, z = D.z + Math.cos(a) * 13; if (!o.home || Math.hypot(x - o.home.x, z - o.home.z) < 60) { o.x = x; o.z = z; o.y = H(x, z); } emit('blink', { x: o.x, y: o.y, z: o.z }); ACT.fan(o); },
    burn(o) { o.mode = 'burn'; o.t = 0; emit('rfire', { x: o.x, z: o.z }); },
  };
  const start = (o, act, t) => {
    o.act = act; o.red = RED.has(act); o.wind = o.wind0 = t; o.dir = Math.atan2(D.x - o.x, D.z - o.z); emit('windup', { x: o.x, y: o.y, z: o.z, act, red: o.red });
    if (act === 'dash' || act === 'combo') for (let i = 1; i < 7; i++) lob('mark', o, o.x + Math.sin(o.dir) * i * 5.5, o.z + Math.cos(o.dir) * i * 5.5, t + i * .09, 3.4, 0, 'dragon', o);
  };
  // Säger vad bossen är upptagen med. Tomt svar betyder att den får röra sig som vanligt.
  const tick = (o, dt, type, reach, only) => {
    const l = Math.hypot(D.x - o.x, D.z - o.z); o.bcd = (o.bcd ?? 1.2) - dt;
    if (o.daze > 0) { o.daze -= dt; return 'daze'; }
    if (o.dash > 0) {
      o.dash -= dt; o.yaw = o.dir; o.x += Math.sin(o.dir) * 46 * dt; o.z += Math.cos(o.dir) * 46 * dt;
      if (!o.hit && !D.dead && l < 3.2 + D.scale) { o.hit = 1; if (D.dive > 0) emit('dodge', { x: D.x, y: D.y, z: D.z }); else hurtDragon(24 * k(o), o); } if (o.dash <= 0 && --o.combo > 0) start(o, 'dash', .62); return 'dash';
    }
    if (o.wind > 0) { o.wind -= dt; if (o.wind <= 0) { const a = o.act; o.act = null; if (!D.dead) ACT[a](o); o.bcd = (only ? 2.6 : rage(o) ? 1.5 : 2.1) + (a === 'nova' ? .5 : 0); } return 'wind'; }
    if (o.bcd > 0 || D.dead || D.landed || l > reach) return '';
    const kit = only || KIT[type]; let a = kit.includes('slam') && l < 13 && R() < .6 ? 'slam' : kit[R() * kit.length | 0]; if (a === 'slam' && l > 17 || a === o.last && kit.length > 1) a = kit[(kit.indexOf(a) + 1) % kit.length]; if (a === 'slam' && l > 17) a = kit[0]; o.last = a;
    start(o, a, o.teach ? 2 : o.kit === 'plains' ? 1.5 : rage(o) && !only ? 1 : 1.2); return 'wind';
  };
  // ett dyk mitt i laddningen bryter anfallet
  const counter = o => {
    if (!(o.wind > 0) || o.red) return false; o.wind = 0; o.act = null; o.daze = o.teach ? 5 : DAZE + (S.boons.frost ? 1.2 : 0); o.combo = 0; o.bcd = 1; if (S.boons.frost) for (const u of S.units) if (u !== o && S.foe(u) && Math.hypot(u.x - o.x, u.z - o.z) < 18) u.frozen = 3; if (o.mode === 'warn') { o.mode = 'hunt'; o.t = 0; } S.bombs = S.bombs.filter(b => !(b.kind === 'mark' && b.own === o));
    D.diveCd = Math.min(D.diveCd, 1.4); emit('stagger', { x: o.x, y: o.y, z: o.z }); return true;
  };
  return { tick, counter, start };
}
