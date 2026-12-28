import { BIG, RELICS, modsFor, bonusOf, rng, createSim, migrate, open, UPGRADES, REALMS, PATHS, UNITS, MAX_LEVEL, HALF_X, HALF_Z, NESTS, clamp } from './sim.js';
import { eggs, nameOf } from './genes.js';
import { SLOTS, BAG } from './items.js';
import { REGT, DUELN, MUTT, UNITT, foeName, RARITY, SLOTT, itemName, affix, L, MODT, RELT, TRAITT, looks, hidden, CHIEF, CARD, SHOPT, REALM, twist, getLang } from './text.js';
import { createView, BIOME, QUALITY } from './view.js';
import * as audio from './audio.js';

const $ = i => document.getElementById(i), KEY = 'cinderwyrm-1';
const load = () => { try { return migrate(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } };
const store = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { } };

let view; try { view = createView($('c')); } catch (e) { $('msg').textContent = L('Spelet behöver WebGL, och det gick inte att starta i den här webbläsaren.', 'The game needs WebGL, which could not start in this browser.'); throw e; }
let S, mode = 'title', shown = {}, saveT = 0, map0;
const set = (id, v, f) => { if (shown[id] !== v) { shown[id] = v; f($(id), v); } };
const text = (id, v) => set(id, v, (e, v) => e.textContent = v), width = (id, v) => set(id, Math.round(v * 200) / 2, (e, v) => e.style.transform = `scaleX(${v / 100})`);
const hide = (id, v) => { const k = id + '?'; if (shown[k] !== v) { shown[k] = v; $(id).hidden = v; } };

function begin(save) { S = createSim(save); view.build(S); document.body.classList.toggle('dark', S.node === 'volcano' || S.mods.includes('night') || S.mods.includes('storm')); drawLand(); if (location.hash === '#test') window.test = { S, view, go }; }
function go(m) { mode = m; document.body.dataset.mode = m; if (m !== 'play') release(); }

// ---- styrning med tummarna ----
const I = { x: 0, z: 0, fire: false }; let stick = null; const RAD = 58;
const pad = $('pad'), knob = $('knob');
function release() { stick = null; I.x = I.z = 0; I.fire = false; pad.classList.remove('on'); $('fire').classList.remove('down'); keys.clear(); }
const keys = new Set();
$('left').addEventListener('pointerdown', e => { if (stick) return; e.preventDefault(); $('left').setPointerCapture(e.pointerId); stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; place(); pad.classList.add('on'); move(e); });
const place = () => { pad.style.left = stick.x + 'px'; pad.style.top = stick.y + 'px'; };
function move(e) {
  if (!stick || e.pointerId !== stick.id) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const l = Math.hypot(dx, dy);
  if (l > RAD * 1.5) { const k = (l - RAD * 1.5) / l; stick.x += dx * k; stick.y += dy * k; dx -= dx * k; dy -= dy * k; place(); }
  const n = Math.hypot(dx, dy) || 1, m = Math.min(1, n / RAD); I.x = dx / n * m; I.z = dy / n * m; knob.style.transform = `translate(${I.x * RAD}px,${I.z * RAD}px)`; if (m > .5) learn('fly');
}
$('left').addEventListener('pointermove', move);
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('left').addEventListener(t, e => { if (stick?.id === e.pointerId) { stick = null; I.x = I.z = 0; pad.classList.remove('on'); knob.style.transform = ''; pad.style.left = pad.style.top = ''; } });
$('fire').addEventListener('pointerdown', e => { e.preventDefault(); $('fire').setPointerCapture(e.pointerId); I.fire = true; $('fire').classList.add('down'); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('fire').addEventListener(t, () => { I.fire = false; $('fire').classList.remove('down'); });
for (const k of ['dive', 'roar', 'grab', 'power', 'land']) $(k).addEventListener('pointerdown', e => { e.preventDefault(); if (mode === 'play') S.input[k] = true; });
for (const t of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Escape' && (mode === 'nest' || mode === 'chart') || e.code === 'KeyM' && mode === 'chart') return go('play'); if (e.code === 'KeyM' && mode === 'play') return chart(); if (e.code === 'Escape' && (mode === 'play' || mode === 'pause')) return go(mode === 'play' ? 'pause' : 'play'); if (mode !== 'play') return; keys.add(e.code); if (e.code === 'ShiftLeft' || e.code === 'KeyF') S.input.dive = true; if (e.code === 'KeyE') S.input.power = true; if (e.code === 'KeyQ') S.input.grab = true; if (e.code === 'KeyR') S.input.roar = true; if (e.code === 'KeyC') S.input.land = true; if (/Space|Arrow/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', release);
function readInput() {
  const k = (a, b) => (keys.has(a) || keys.has(b)) ? 1 : 0; let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), z = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); const l = Math.hypot(x, z);
  if (l) learn('fly'); S.input.x = l ? x / l : I.x; S.input.z = l ? z / l : I.z; S.input.fire = I.fire || keys.has('Space');
}

// ---- mål och tips ----
let learned = {}; try { learned = JSON.parse(localStorage.getItem(KEY + '-tips')) || {}; } catch { }
const learn = k => { if (!learned[k]) { learned[k] = 1; try { localStorage.setItem(KEY + '-tips', JSON.stringify(learned)); } catch { } } };
let note = '', noteT = 0; const say = (s, t = 3.5) => { note = s; noteT = t; };
const names = () => S.flip ? [L('Skuggriket', 'the Shadow Realm'), 'Nordvall'] : ['Nordvall', L('Skuggriket', 'the Shadow Realm')];
function goal() {
  const D = S.dragon, n = S.towersLeft(), q = S.quest;
  if (D.dead) return [L('Du är fälld. Du vaknar snart i nästet.', 'You are down. You will wake in the nest.')];
  if (!learned.fly) return [L('Dra med vänster tumme för att flyga. Dra lite för att vända på stället', 'Drag with your left thumb to fly. Drag a little to turn on the spot')];
  if (!learned.fire) return [L('Håll in Eld när du är nära fiender', 'Hold Fire when you are near enemies'), near()];
  if (!learned.dive) return [L('Tryck Dyk för att sluka soldater och få hälsa', 'Tap Dive to devour soldiers and heal'), near()];
  const NEST = home(); if (D.egg) return [L('Bär ägget hem till nästet', 'Carry the egg home to the nest'), NEST];
  if (D.hp < D.maxHp * .3) return [L('Flyg hem till nästet och hela dig', 'Fly home to the nest and heal'), NEST];
  if (D.gold >= 60) return [L('Bär hem guldet till nästet', 'Carry the gold home to the nest'), NEST];
  if (S.rival) return [L('Besegra: ', 'Defeat: ') + bossName(), S.rival];
  if (S.big && !q) return bigGoal();
  if (q) { const t = q.kind === 'egg' ? ` (${Math.ceil(q.t)} s)` : ''; return [{ caravan: L('Skydda karavanen hela vägen fram', 'Protect the caravan all the way'), gold: L('Stoppa guldtransporten innan den når borgen', 'Stop the gold wagon before it reaches the castle'), egg: L('Rädda drakägget ur byn', 'Rescue the dragon egg from the village'), bounty: L('Prisjakt: fäll ', 'Bounty: slay ') + foeName(q.at) }[q.kind] + t, q.at]; }
  const al = S.alarms.find(a => a.lvl > 1); if (al) return [alarmText(al), al];
  if (!learned.shop && D.hoard >= 120) return [L('Du har råd med ett ägg. Flyg hem och öppna nästet', 'You can afford an egg. Fly home and open the nest'), NEST];
  if (!learned.grab && D.level >= 2) return [L('Tryck Grip nära en fiende eller sten, och igen för att kasta', 'Tap Grab near an enemy or boulder, and again to throw'), near()];
  if (!S.rivalDead) { if (D.level < 4) return [L('Bränn trupper och hus för att växa', 'Burn troops and houses to grow'), near()]; return [L(`Riv vakttornen, ${n} kvar`, `Tear down the watchtowers, ${n} left`), tower()]; }
  const c = S.castle[1].hp > 0 ? S.castle[1] : S.castle[0]; return [L('Bränn ner borgen!', 'Burn down the castle!'), c];
}
const home = () => closest(NESTS.filter((n, i) => S.nests[i]));
const BUFF = k => ({ rage: L('Ursinne: starkare eld', 'Rage: stronger fire'), wind: L('Medvind: snabbare', 'Tailwind: faster'), ward: L('Stenskinn: tål mer', 'Stoneskin: tougher') })[k];
// ---- det stora riket ----
const regName = i => { const k = S.big.regs[i].k; return k === 'capital' ? S.flip ? L('Nordborgen', 'Northkeep') : L('Skuggborgen', 'Shadowkeep') : REGT[k][0]; };
function bigGoal() {
  const g = S.big.goal(), r = S.big.regs[g.reg], n = regName(g.reg), of = g.of ? `, ${g.of - g.n}/${g.of}` : '', t = REGT[r.k][2];
  const s = { go: L(`Flyg till ${n}, nivå ${r.lvl}`, `Fly to ${n}, level ${r.lvl}`), defend: g.t ? L(`Försvara ${n}! Fienden är framme om ${Math.ceil(g.t)} s`, `Defend ${n}! The enemy arrives in ${Math.ceil(g.t)} s`) : L(`Försvara ${n}! Fäll deras kapten`, `Defend ${n}! Slay their captain`), fort: L('Skölden är borta. Bränn fortet!', 'The shield is down. Burn the fort!'), lord: L('Besegra ', 'Defeat ') + REGT[r.k][1], walls: L(`Riv borgens torn, ${g.n} kvar`, `Raze the castle towers, ${g.n} left`), keep: L('Bränn ner borgen!', 'Burn down the castle!'), escort: L('Möt vagnarna där vägen börjar', 'Meet the wagons where the road begins'), convoy: L('Skydda vagnarna genom passet', 'Guard the wagons through the pass'), duel: L('Besegra draken ', 'Defeat the dragon ') + DUELN() }[g.k];
  return [s || t + of, g.at];
}
const uName = u => u.lord !== undefined ? REGT[S.big.regs[u.lord].k][1] : u.duel ? DUELN() : u.chief >= 0 ? CHIEF(u.chief) : u.rank > 1 ? foeName(u) : UNITT[u.type];
const wild = () => S.units.filter(u => (u.type === 'troll' || u.type === 'wyvern' || u.chief >= 0 || u.rank) && u.hp > 0 && !u.gone && S.foe(u) && Math.hypot(u.x - S.dragon.x, u.z - S.dragon.z) < (u.lord !== undefined || u.duel ? 60 : u.rank === 1 ? 22 : 36)).sort((a, b) => rankOf(b) - rankOf(a))[0];
const rankOf = u => u.lord !== undefined || u.duel ? 9 : u.chief >= 0 ? 5 : u.rank || 3;
const alarmText = a => a.kind === 'region' ? L('Motanfall mot ', 'Counterattack on ') + regName(a.reg) : a.kind === 'castle' ? L('Din borg är under attack! Flyg dit', 'Your castle is under attack! Fly there') : [L('Vänstra', 'The left'), L('Mittersta', 'The middle'), L('Högra', 'The right')][a.l ?? a.lane] + (a.kind === 'fort' ? L(' fortet är nära att falla!', ' fort is about to fall!') : L(' tornet är nära att falla!', ' tower is about to fall!'));
const bossName = () => S.flip && S.rival?.kind === 'shadow' ? L('Nordvalls drake', 'The Dragon of Nordvall') : REALM[S.node][1];
const closest = l => { let b = null, m = 1e9; for (const o of l) { const d = Math.hypot(o.x - S.dragon.x, o.z - S.dragon.z); if (d < m) { m = d; b = o; } } return b; };
const near = () => closest(S.units.filter(S.foe)), tower = () => closest(S.buildings.filter(b => b.kind === 'tower' && b.side && b.hp > 0));

// ---- karta ----
// Den lilla kartan rymmer rikets hela bredd och följer draken i höjdled, den stora hela riket. Båda ritas av samma funktion.
const mc = $('map'), big = $('big'), INK = '#16232b';
function drawLand() {
  const B = BIOME[S.node], w = HALF_X, h = HALF_Z; mc.style.background = big.style.background = B.lava ? '#c2480e' : B.deep;
  map0 = document.createElement('canvas'); map0.width = w; map0.height = h; const c = map0.getContext('2d'), im = c.createImageData(w, h), d = im.data;
  const rgb = v => { c.fillStyle = v; const n = parseInt(c.fillStyle.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, rock = rgb(B.rock), path = rgb(B.path), grass = B.grass.map(rgb), REGC = { home: '#7fa648', plains: '#c9ae50', forest: '#4c7434', coast: '#8fc060', marsh: '#5d6b42', mine: '#988468', frost: '#e4ecf2', heath: '#80605a', capital: '#6c5f76' }, lands = BIG ? S.terrain.regs.map(r => rgb(REGC[r.k])) : null;
  for (let x = 0; x < w; x++) { let was = 0; for (let y = 0; y < h; y++) { const X = x * 2 + 1 - HALF_X, Z = y * 2 + 1 - HALF_Z, H = S.terrain.height(X, Z), i = (y * w + x) * 4; if (H > -.35) { const k = clamp(1 + (H - was) * .09, .72, 1.25) * .82, q = H > 11 ? rock : S.terrain.laneDist(X, Z) < 4 ? path : lands ? lands[S.terrain.regionAt(X, Z)] : grass[Z * (S.flip ? -1 : 1) < 0 ? 1 : 0]; d[i] = q[0] * k; d[i + 1] = q[1] * k; d[i + 2] = q[2] * k; d[i + 3] = 255; } was = H; } }
  c.putImageData(im, 0, 0);
}
const MARK = { // alla tecken ritas runt origo, i skärmens bildpunkter
  poly(x, pts, fill, line = 2.5) { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = line * 2; x.stroke(); x.fillStyle = fill; x.fill(); },
  disc(x, r, fill) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.strokeStyle = INK; x.lineWidth = 4; x.stroke(); x.fillStyle = fill; x.fill(); },
  tower(x, c) { MARK.poly(x, [[-3.5, 6], [-3.5, -1], [-5, -2], [-5, -6.5], [-1.8, -6.5], [-1.8, -4.5], [1.8, -4.5], [1.8, -6.5], [5, -6.5], [5, -2], [3.5, -1], [3.5, 6]], c, 1.8); },
  fort(x, c) { MARK.poly(x, [[-7, -6], [0, -8], [7, -6], [6, 2], [0, 8], [-6, 2]], c, 2); },
  castle(x, c) { MARK.poly(x, [[-11, 8], [-11, -9], [-6, -9], [-6, -4], [-3, -4], [-3, -12], [3, -12], [3, -4], [6, -4], [6, -9], [11, -9], [11, 8]], c); x.fillStyle = INK; x.fillRect(-2.5, 1, 5, 7); },
  nest(x, c = '#ffd23f') { MARK.disc(x, 7, c); x.fillStyle = INK; x.beginPath(); x.ellipse(0, 0, 2.8, 3.8, 0, 0, 7); x.fill(); },
  lair(x, c) { MARK.poly(x, [[0, -8], [8, 7], [-8, 7]], c, 2); },
  hunter(x, c, k = 1) { MARK.poly(x, [[0, -7 * k], [6 * k, 0], [0, 7 * k], [-6 * k, 0]], c, 2); },
  chest(x, c) { x.lineCap = 'round'; for (const [w, s] of [[7, INK], [3.5, c]]) { x.lineWidth = w; x.strokeStyle = s; x.beginPath(); x.moveTo(-4.5, -4.5); x.lineTo(4.5, 4.5); x.moveTo(4.5, -4.5); x.lineTo(-4.5, 4.5); x.stroke(); } },
  shrine(x, c) { MARK.poly(x, [[0, -7], [4, 0], [0, 7], [-4, 0]], c, 1.6); },
  village(x, c) { MARK.poly(x, [[0, -5], [5, -1], [4, 5], [-4, 5], [-5, -1]], c, 1.5); },
  boss(x) { MARK.poly(x, [[0, -10], [3, -3.5], [10, -3.5], [4.5, 1], [6.5, 8.5], [0, 4], [-6.5, 8.5], [-4.5, 1], [-10, -3.5], [-3, -3.5]], '#7dffb0', 2); },
  alarm(x, bad, on = true) { MARK.disc(x, bad ? 9.5 : 8, bad ? on ? '#ff2d1f' : '#a81212' : '#ffd23f'); x.fillStyle = bad ? '#ffe9a8' : INK; x.fillRect(-1.6, -5.5, 3.2, 6.5); x.fillRect(-1.6, 2.6, 3.2, 3.2); },
  quest(x, c = '#fff27a') { MARK.disc(x, 6.5, c); x.fillStyle = INK; x.beginPath(); x.arc(0, 0, 2.4, 0, 7); x.fill(); },
  // draken: det enda vita på kartan
  you(x, a = 0, k = 1) { x.rotate(a); x.translate(0, 13 * k); /* spetsen är platsen */ MARK.poly(x, [[0, -13 * k], [9 * k, 10 * k], [0, 5 * k], [-9 * k, 10 * k]], '#fff', 2.6); x.beginPath(); x.moveTo(0, -5 * k); x.lineTo(3.8 * k, 4.6 * k); x.lineTo(0, 2.6 * k); x.lineTo(-3.8 * k, 4.6 * k); x.closePath(); x.fillStyle = '#e8321f'; x.fill(); },
};
const RED = '#a35be0', BLUE = '#3f8df0', col = s => s > 1 ? '#ffc928' : (S.flip ? 1 - s : s) ? RED : BLUE;
function fit(c, w, h) { const r = Math.min(3, devicePixelRatio || 1), W = Math.round(w * r), Hh = Math.round(h * r); if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh; } const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); return x; }
function paint(x, w, h, all) {
  const D = S.dragon, k = all ? w / (HALF_X * 2) : w / (BIG ? 560 : 400), mz = Math.max(0, HALF_Z - h / k / 2), mx = Math.max(0, HALF_X - w / k / 2), cx = all ? 0 : clamp(D.x, -mx, mx), cz = all ? 0 : clamp(D.z, -mz, mz), X = v => (v - cx) * k + w / 2, Y = v => (v - cz) * k + h / 2, pulse = performance.now() / 700 % 1, size = all ? 1 : .7; // tecknen är lite mindre på den lilla kartan
  x.imageSmoothingQuality = 'high'; x.drawImage(map0, X(-HALF_X), Y(-HALF_Z), HALF_X * 2 * k, HALF_Z * 2 * k);
  const put = (o, f, ...a) => { const px = X(o.x), py = Y(o.z); if (px < -14 || py < -14 || px > w + 14 || py > h + 14) return; x.save(); x.translate(px, py); x.scale(size, size); f(x, ...a); x.restore(); };
  // det som är viktigt syns i kanten när det ligger utanför, med en spets åt rätt håll
  const edge = (o, r, c, f, ...a) => { r *= size; const px = X(o.x), py = Y(o.z), m = r + 7, dx = px - w / 2, dy = py - h / 2, q = Math.min(1, (w / 2 - m) / (Math.abs(dx) || 1), (h / 2 - m) / (Math.abs(dy) || 1)); x.save(); x.translate(w / 2 + dx * q, h / 2 + dy * q); if (q < 1) { x.save(); x.rotate(Math.atan2(dx, -dy)); MARK.poly(x, [[0, -r - 6], [5, -r + 1], [-5, -r + 1]], c, 1.6); x.restore(); x.scale(.86, .86); } x.scale(size, size); f(x, ...a); x.restore(); };
  // frontlinjerna: varje sidas väg i sin färg, fram till de främsta trupperna
  const W = S.big, seen = o => !W || W.known(o.x, o.z), goalAt = W && !S.rival ? W.goal() : null; if (W) roads(x, X, Y, all);
  x.lineCap = 'butt'; if (!W) for (let l = 0; l < 3; l++) {
    let own = S.front(0, l), foe = S.front(1, l); for (const u of S.units) if (u.lane === l && !u.hold && !u.boss && u.type !== 'hunter' && u.type !== 'wagon') { if (u.side === 0 && u.z < own) own = u.z; if (u.side === 1 && u.z > foe) foe = u.z; }
    if (own < foe) own = foe = (own + foe) / 2;
    const road = (a, b) => { x.beginPath(); for (let i = 0; i <= 24; i++) { const z = a + (b - a) * i / 24; x.lineTo(X(S.terrain.laneX(l, z)), Y(z)); } };
    for (const [s, from, to] of [[0, 212, own], [1, -212, foe]]) { road(from, to); x.strokeStyle = INK + 'aa'; x.lineWidth = all ? 6 : 5; x.stroke(); x.strokeStyle = col(s); x.lineWidth = all ? 3.5 : 2.8; x.stroke(); }
    const mid = (own + foe) / 2; if (foe - own > -25) put({ x: S.terrain.laneX(l, mid), z: mid }, x => { x.fillStyle = INK; x.fillRect(-11, -3.5, 22, 7); x.fillStyle = '#ffd23f'; x.fillRect(-9, -1.5, 18, 3); });
  }
  if (W) x.drawImage(fogMap(), X(-HALF_X), Y(-HALF_Z), HALF_X * 2 * k, HALF_Z * 2 * k);
  for (const v of S.villages) if (seen(v)) put(v, MARK.village, col(v.side)); for (const p of S.pois) if (p.found && (p.kind !== 'chest' || all && p.taken)) put(p, p.kind === 'chest' ? MARK.chest : MARK.shrine, p.taken || p.cd > 0 ? '#8a97a0' : '#7fe6f5');
  for (const p of S.pois) if (p.found && p.kind === 'chest' && !p.taken) put(p, MARK.chest, '#ffe270');
  for (const b of S.buildings) if (b.kind === 'lair') { if (seen(b)) put(b, MARK.lair, b.hp > 0 ? '#ff8a1f' : '#77858c'); } else if (b.hp > 0 && b.kind !== 'house') { if (MARK[b.kind]) { if (seen(b) || b.kind !== 'tower') put(b, MARK[b.kind], col(b.side)); } else if (seen(b) || b.lane === W.here || b.lane === W.target) put(b, MARK.site, '#ff7a4a'); }
  NESTS.forEach((n, i) => { if (seen(n) || S.nests[i]) put(n, MARK.nest, S.nests[i] ? '#ffd23f' : '#8a97a0'); });
  for (const u of S.units) if (u.type === 'hunter' && !u.loot && !(u.chief >= 0)) put(u, MARK.hunter, '#ff8a1f');
  for (const u of S.units) if (u.rank > 1 && u.hp > 0 && !u.gone && S.foe(u)) put(u, MARK.elite, u.lord !== undefined || u.duel ? '#7dffb0' : '#ff5a3c'); for (const g of S.drops) if (g.it.r) put(g, MARK.drop, RARC[g.it.r]);
  if (all) { x.textAlign = 'center'; x.font = `700 ${w < 270 ? 13 : 15}px "Alegreya Sans", sans-serif`; x.lineJoin = 'round'; const name = (o, t, dy) => { const m = x.measureText(t).width / 2 + 5, a = clamp(X(o.x), m, w - m), b = Y(o.z) + dy; x.strokeStyle = INK; x.lineWidth = 4; x.strokeText(t, a, b); x.fillStyle = '#ffe9c4'; x.fillText(t, a, b); };
    const cap = s => s[0].toUpperCase() + s.slice(1); if (W) W.regs.forEach(r => name(r, regName(r.i).replace(/^The /, ''), r.i % 8 ? 20 : 25)); else S.castle.forEach((c, i) => name(c, cap(names()[i]), 23)); if (seen(S.lair)) name(S.lair, L('Jägarlägret', 'Hunters\' camp'), 21); if (!W) name(NESTS[0], L('Nästet', 'The nest'), 21); if (W && W.target) { const t = W.regs[W.target]; x.save(); x.translate(X(t.x), Y(t.z)); x.strokeStyle = '#fff27a'; x.lineWidth = 3; x.setLineDash([7, 5]); x.beginPath(); x.arc(0, 0, 17, 0, 7); x.stroke(); x.restore(); } if (S.rival && !S.rival.under) name(S.rival, bossName(), 24); }
  // bara det närmaste nästet får ta plats i kanten
  const near = home(); if (!all && near) { const px = X(near.x), py = Y(near.z); if (px < 7 || py < 7 || px > w - 7 || py > h - 7) edge(near, 7, '#ffd23f', MARK.nest); }
  if (goalAt?.at && !all && goalAt.k !== 'defend') edge(goalAt.at, 6, '#fff27a', MARK.aim);
  if (S.quest) edge(S.quest.at, 6.5, '#fff27a', MARK.quest);
  for (const u of S.units) if (u.type === 'hunter' && (u.loot || u.chief >= 0)) edge(u, 9, u.loot ? '#ffe270' : '#ff8a1f', MARK.hunter, u.loot ? '#ffe270' : '#ff8a1f', 1.4);
  if (S.rival && !S.rival.under) edge(S.rival, 10, '#7dffb0', MARK.boss);
  for (const a of S.alarms) edge(a, 9.5, a.lvl > 1 ? '#ff2d1f' : '#ffd23f', MARK.alarm, a.lvl > 1, pulse < .5);
  // du själv, överst, med en ljus kägla åt det håll du flyger
  x.save(); x.translate(X(D.x), Y(D.z)); const a = Math.PI - D.yaw, R = all ? 46 : 36, g = x.createRadialGradient(0, 0, 4, 0, 0, R); g.addColorStop(0, '#ffffffc0'); g.addColorStop(1, '#ffffff00'); x.save(); x.rotate(a); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, -Math.PI / 2 - .48, -Math.PI / 2 + .48); x.fill(); x.restore();
  if (all) { x.strokeStyle = `rgba(255,255,255,${1 - pulse})`; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 12 + pulse * 18, 0, 7); x.stroke(); } MARK.you(x, a, all ? 1 : .78); x.restore();
}
const RARC = ['#cfc8b8', '#5a9cff', '#ffd23f', '#ff7a1c'];
Object.assign(MARK, {
  site(x, c) { MARK.poly(x, [[0, -7], [6, 5], [-6, 5]], c, 2); x.fillStyle = INK; x.fillRect(-1.2, -2.5, 2.4, 5); },
  elite(x, c) { MARK.poly(x, [[-7, -7], [-2.5, -2], [2.5, -2], [7, -7], [5.5, 4], [0, 8], [-5.5, 4]], c, 1.8); },
  drop(x, c) { MARK.poly(x, [[0, -5], [4, 0], [0, 5], [-4, 0]], c, 1.4); },
  aim(x) { x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.stroke(); x.strokeStyle = '#fff27a'; x.lineWidth = 3; x.stroke(); },
});
// vägarna färgas efter vem som äger marken, i vardera änden
function roads(x, X, Y, all) { const own = i => S.big.regs[i].state === 3 ? S.both ? 2 : 0 : 1; x.lineCap = 'round'; for (const e of S.terrain.plan.roads) { const n = e.pts.length, h = n >> 1, line = (a, b) => { x.beginPath(); for (let i = a; i < b; i++) x.lineTo(X(e.pts[i].x), Y(e.pts[i].z)); }; line(0, n); x.strokeStyle = INK + 'aa'; x.lineWidth = all ? 6 : 4.5; x.stroke(); for (const [a, b, r] of [[0, h + 1, e.a], [h, n, e.b]]) { line(a, b); x.strokeStyle = col(own(r)); x.lineWidth = all ? 3.4 : 2.4; x.stroke(); } } }
let fogC = null, fogK = ''; function fogMap() { const W = S.big, key = S.seed + '_' + W.fogN + '_' + W.fog.length; if (key === fogK && fogC) return fogC; fogK = key; fogC = document.createElement('canvas'); fogC.width = W.FW; fogC.height = W.FH; const c = fogC.getContext('2d'), im = c.createImageData(W.FW, W.FH); for (let i = 0; i < W.fog.length; i++) { im.data[i * 4] = 18; im.data[i * 4 + 1] = 26; im.data[i * 4 + 2] = 34; im.data[i * 4 + 3] = W.fog[i] ? 0 : 175; } c.putImageData(im, 0, 0); return fogC; }
function drawMap() { const w = mc.clientWidth, h = mc.clientHeight; if (w) paint(fit(mc, w, h), w, h, false); }
function drawChart() {
  const wide = innerWidth > innerHeight, room = wide ? [innerWidth - 300, innerHeight - 28] : [innerWidth - 38, innerHeight - 290], k = Math.min(room[0] / HALF_X, room[1] / HALF_Z), w = Math.round(HALF_X * k), h = Math.round(HALF_Z * k); big.style.width = w + 'px'; big.style.height = h + 'px'; big.style.boxSizing = 'content-box'; paint(fit(big, w, h), w, h, true);
}
function chart() {
  go('chart'); $('keys').replaceChildren(...(S.big ? [regInfo()] : []), ...(S.big ? [
    [L('Näste', 'Nest'), MARK.nest], [L('Fort', 'Fort'), MARK.fort, col(1)], [L('Uppgift', 'Objective'), MARK.site, '#ff7a4a'], [L('Mästare', 'Champion'), MARK.elite, '#ff5a3c'], [L('Skattkista', 'Treasure chest'), MARK.chest, '#ffe270'], [L('Helgedom', 'Shrine'), MARK.shrine, '#7fe6f5'],
  ] : [
    [L('Du, och dit du flyger', 'You, and where you are heading'), (x, a, k) => { x.translate(0, -11); MARK.you(x, a, k); }, 0, .85], [L('Näste', 'Nest'), MARK.nest], [L('Torn', 'Tower'), MARK.tower, col(1)], [L('Fort', 'Fort'), MARK.fort, col(1)], [L('By', 'Village'), MARK.village, col(1)], [L('Skattkista', 'Treasure chest'), MARK.chest, '#ffe270'], [L('Helgedom', 'Shrine'), MARK.shrine, '#7fe6f5'],
    [L('Jägarläger', 'Hunters\' camp'), MARK.lair, '#ff8a1f'], [L('Drakjägare', 'Dragon hunter'), MARK.hunter, '#ff8a1f', 1.2], [L('Uppdrag', 'Quest'), MARK.quest], [L('Er sida är i underläge', 'Your side is outnumbered'), MARK.alarm, false], [L('Nära att falla', 'About to fall'), MARK.alarm, true],
  ]).map(([t, f, ...a]) => { const d = el('div'), c = document.createElement('canvas'); d.append(c, el('span', '', t)); const x = fit(c, 26, 26); x.translate(13, 13); f(x, ...a); return d; })); drawChart();
}
// det valda landskapet: vad som väntar och vad man får
function regInfo() { const W = S.big, r = W.regs[W.target], d = el('div', 'reg'), [k, v] = r.def.boon || []; d.append(el('b', '', regName(r.i) + ', ' + L('nivå ', 'level ') + Math.max(r.lvl, r.base)), el('span', '', r.state === 3 ? r.guard ? L(`Fritt. Garnison: ${r.guard}`, `Free. Garrison: ${r.guard}`) : L('Fritt', 'Free') : r.i === 8 && !W.open() ? L(`Skölden faller när fem landskap är fria, ${W.free()}/5`, `The shield falls once five lands are free, ${W.free()}/5`) : REGT[r.k][2] + '.')); if (k && r.state !== 3) d.append(el('em', '', L('Ger dig: ', 'Reward: ') + affix(k, v))); d.append(el('small', '', L('Tryck på ett landskap för att välja mål', 'Tap a land to choose your target'))); return d; }
big.addEventListener('click', e => { if (!S.big) return go('play'); const b = big.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width - .5) * HALF_X * 2, z = ((e.clientY - b.top) / b.height - .5) * HALF_Z * 2, r = S.big.regs.reduce((a, c) => Math.hypot(c.x - x, c.z - z) < Math.hypot(a.x - x, a.z - z) ? c : a); if (r.i) { S.big.target = r.i; chart(); } });
mc.addEventListener('click', () => { if (mode === 'play') chart(); }); mc.addEventListener('pointerdown', e => e.stopPropagation());
$('shut').onclick = () => go('play');

// ---- gränssnitt ----
let mapT = 0;
function hud(dt) {
  const D = S.dragon; width('hp', D.hp / D.maxHp); width('xp', D.level >= MAX_LEVEL ? 1 : D.xp / S.xpNeed()); text('lvl', D.level); set('hpbox', D.hp < D.maxHp * .3, (e, v) => e.classList.toggle('low', v));
  text('hpn', `${Math.ceil(D.hp)} / ${D.maxHp}`); text('dps', L('Eld ', 'Fire ') + Math.round(D.power * (D.ground ? 1.35 : 1)) + '/s'); hide('now', D.dps < 3); text('now', L('Gör ', 'Dealing ') + Math.round(D.dps) + '/s'); hide('lives', !S.both); text('lives', L('Liv ', 'Lives ') + S.lives); text('gold', D.gold); hide('goldbox', !D.gold); text('hoard', D.hoard);
  $('fire').style.setProperty('--p', D.breath / 100); set('fire', D.tired, (e, v) => e.classList.toggle('tired', v));
  $('dive').style.setProperty('--p', clamp(1 - D.diveCd / (D.ground ? 1.5 : D.diveMax), 0, 1)); text('divet', D.ground ? L('Svep', 'Sweep') : L('Dyk', 'Dive')); text('landt', D.ground ? L('Lyft', 'Fly') : L('Landa', 'Land')); text('grabt', D.held ? L('Kasta', 'Throw') : L('Grip', 'Grab')); hide('power', !D.path); $('power').style.setProperty('--p', clamp(1 - D.powCd / D.powMax, 0, 1)); const site = D.site > 0 && !S.nests[D.site]; hide('open', !((D.atNest || site) && D.y < 26) || mode !== 'play'); text('open', site ? L(`Bygg näste (${NESTS[D.site].cost} guld)`, `Build a nest (${NESTS[D.site].cost} gold)`) : L('Öppna nästet', 'Open the nest')); hide('buff', !S.buff); if (S.buff) text('buff', `${BUFF(S.buff.k)} ${Math.ceil(S.buff.t)} s`); hide('roar', !D.ups.roar); if (D.ups.roar) $('roar').style.setProperty('--p', clamp(1 - D.roarCd / (14 - D.ups.roar * 2), 0, 1));
  const [g, at] = goal(); noteT -= dt; text('goal', noteT > 0 ? note : g);
  hide('gearb', !D.bag.length && !Object.keys(D.gear).length); { const n = D.bag.filter(S.better).length; hide('gearn', !n); text('gearn', n); } toasts(dt);
  const w0 = wild(), f = S.rival || w0 || (S.focus?.hp > 0 && S.focus.kind !== 'house' && Math.hypot(S.focus.x - D.x, S.focus.z - D.z) < 40 ? S.focus : null); hide('foe', !f);
  if (f) { text('foename', (f === S.rival ? bossName() + (f.under ? L(' (under ytan)', ' (submerged)') : '') : f === w0 ? uName(f) + (f.lvl ? L(', nivå ', ', level ') + f.lvl : '') : f.kind === 'lair' ? L('Jägarnas läger', 'The hunters\' camp') : f.kind === 'fort' ? L('Fort', 'Fort') : f.kind === 'tower' ? L('Vakttorn', 'Watchtower') : SITET[f.kind] ? L(...SITET[f.kind]) : S.big && f.kind === 'castle' && !S.big.ward(f) ? L('Borgen', 'The castle') : S.rivalDead || !f.side ? L('Borgen', 'The castle') : L('Borgen, skyddad av skölden', 'The castle, shielded')) + ' · ' + Math.ceil(f.hp)); width('foehp', f.hp / f.maxHp); hide('foemut', !f.mut?.length); if (f.mut?.length) text('foemut', f.mut.map(m => MUTT[m]).join(', ')); set('foe', f.rank || 0, (e, v) => e.dataset.r = v); }
  let show = false; if (at) { const p = view.project(at.x, S.terrain.height(at.x, at.z) + 2, at.z), w = innerWidth, h = innerHeight; if (p.back || p.x < 0 || p.x > w || p.y < 0 || p.y > h) { let dx = at.x - D.x, dy = at.z - D.z; const k = Math.min((w / 2 - 34) / Math.max(1e-3, Math.abs(dx)), (h / 2 - 96) / Math.max(1e-3, Math.abs(dy))); show = true; $('arrow').style.transform = `translate(${w / 2 + dx * k}px,${h / 2 + dy * k}px) rotate(${Math.atan2(dx, -dy)}rad)`; } } hide('arrow', !show); hunt();
  if ((mapT -= dt) < 0) { mapT = .1; drawMap(); }
}
const SITET = { depot: ['Förråd', 'Supply depot'], den: ['Spindelbo', 'Spider den'], obelisk: ['Obelisk', 'Obelisk'], ship: ['Krigsskepp', 'Warship'], beacon: ['Frusen vårdkase', 'Frozen beacon'] };
// det du nyss plockat upp, i sällsynthetens färg
let loots = []; const lootMsg = (t, r, up) => { const e = el('div', 'r' + r, (up ? '▲ ' : '') + t); $('loot').append(e); loots.push({ e, t: r > 1 ? 6 : 3.5 }); if (loots.length > 4) loots.shift().e.remove(); };
function toasts(dt) { loots = loots.filter(l => (l.t -= dt) > 0 || (l.e.remove(), false)); }
// pilar i skärmkanten mot drakjägare utanför bild
const ha = [0, 1, 2, 3].map(() => { const e = document.createElement('div'); e.className = 'hunt'; e.hidden = true; $('hud').append(e); return e; });
function hunt() {
  const D = S.dragon, w = innerWidth, h = innerHeight, list = S.units.filter(u => u.loot || u.chief >= 0 && u.t > 0).sort((a, b) => Math.hypot(a.x - D.x, a.z - D.z) - Math.hypot(b.x - D.x, b.z - D.z)); let n = 0;
  for (const u of list) { if (n > 3) break; const p = view.project(u.x, u.y + 2, u.z); if (!p.back && p.x > 0 && p.x < w && p.y > 0 && p.y < h) continue; const dx = u.x - D.x, dy = u.z - D.z, k = Math.min((w / 2 - 26) / Math.max(1e-3, Math.abs(dx)), (h / 2 - 70) / Math.max(1e-3, Math.abs(dy))), e = ha[n++]; e.hidden = false; e.style.transform = `translate(${w / 2 + dx * k}px,${h / 2 + dy * k}px) rotate(${Math.atan2(dx, -dy)}rad)`; }
  for (; n < 4; n++) ha[n].hidden = true;
}
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const LINE = new Set(['wide', 'reach', 'roar', 'frost', 'winter', 'gale']);
const ICON = {
  heat: 'M12 1q1 5 5 8 4 4 4 8a9 7 0 0 1-18 0q0-5 4-9 0 3 2 4Q13 8 12 1zm0 12q-4 4-4 6a4 3 0 0 0 8 0q0-3-4-6z', wide: 'M12 21 3 6m9 15V3m0 18 9-15M3 6q1-3 4-3m14 3q-1-3-4-3', reach: 'M2 12h18m-6-7 7 7-7 7M2 7h7m-7 10h7',
  lungs: 'M11 2h2v7l2 2q0-5 3-5 5 3 5 13 0 4-4 3-5-1-5-5v-3l-2-2-2 2v3q0 4-5 5-4 1-4-3Q1 9 6 6q3 0 3 5l2-2z', scale: 'M12 1l5 5-5 6-5-6zM6 8l5 5-5 6-5-6zm12 0 5 5-5 6-5-6zm-6 6 5 5-5 4-5-4z', wings: 'M1 4q12-3 22 2-5 0-7 3 2 1 3 4-4-1-6 1 1 2 0 5-3-4-6-3-1-7-6-12z',
  jaws: 'M1 9q11-10 22 0l-3 1-1 4-2-4-2 5-2-5h-2l-2 5-2-5-2 4-1-4zM3 16l2 2 2-3 2 4 3-4 3 4 2-4 2 3 2-2q-9 11-18 0z', roar: 'M3 8v8l5-2V10zM12 8q3 4 0 8m4-11q5 7 0 14m4-17q7 10 0 20', storm: 'M14 1 4 14h7l-3 9 12-14h-7z', frost: 'M12 1v22M2.500 6.500l19 11m0-11-19 11M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4m15 5-4-1 1-4M3 14l4 1-1 4m15-5-4 1 1 4',
  magma: 'M9 9h6l7 13H2zM11 1h2v6h-2zM5 3l3 4-1 1-4-4zm14 0-3 4 1 1 4-4zM11 11l-2 5 2 1-1 4 5-5-2-1 1-4z', tyrant: 'M2 6l5 5 5-9 5 9 5-5-2 12H4zm2 14h16v3H4z', thunder: 'M6 12a5 5 0 0 1 0-9 7 7 0 0 1 12 0 5 5 0 0 1 1 9h-4l1-4-7 4zM13 10l-6 7h4l-2 6 8-8h-4z', gale: 'M2 9h13a3.500 3.500 0 1 0-3-5M2 14h17a3 3 0 1 1-3 4M4 19h7', winter: 'M12 2v20M3 7l18 10m0-10L3 17M12 7l4 2.500v5L12 17l-4-2.500v-5z', glacier: 'M12 1l4 7-1 14H9L8 8zM4 9l3 4v9H2l-1-7zm16 0-3 4v9h5l1-7z',
  crown: 'M2 20h20v3H2zM2 5l5 6 5-10 5 10 5-6-2 13H4z', heart: 'M12 23Q1 14 1 8q0-6 5.500-6Q10 2 12 6q2-4 5.500-4Q23 2 23 8q0 6-11 15zm0-6q4-3 2-8-1 3-3 3 0-2-1-3-3 5 2 8z', amulet: 'M4 1h3q0 9 5 9t5-9h3q0 10-6 12l3 5-5 6-5-6 3-5Q4 11 4 1z', claw: 'M4 2q5 7 3 20-6-9-3-20zm7-1q5 8 2 22-5-10-2-22zm7 1q5 9 0 20-3-10 0-20z', tail: 'M2 3q12 0 13 9 1 6 6 6l-3 5q-8-1-8-9Q10 7 2 7zM22 11l1 6-5-2z', travel: 'M12 1l4 6h-3v4h4V8l6 4-6 4v-3h-4v4h3l-4 6-4-6h3v-4H7v3l-6-4 6-4v3h4V7H8z',
  egg: 'M12 1c5 0 8 8 8 13a8 8 0 0 1-16 0C4 9 7 1 12 1zm-4 9 3 3-2 3 4 4-1-4 3-3-4-3 1-3z', hearth: 'M12 1q1 5 5 8 5 7-1 11 1-4-3-7-1 3-3 4-2 1-1 3-6-3-4-9 1-3 4-5 0 2 1 3Q13 6 12 1zM2 20h20v3H2z', armor: 'M7 1q5 4 10 0l5 3-2 6h-1v8q-3 4-7 6-4-2-7-6V9H4L2 4zm4 6v13l1 1 1-1V7zM7 11h2v2H7zm8 0h2v2h-2z', rite: 'M3 9h18q0 7-7 8v3h4v3H6v-3h4v-3Q3 16 3 9zm9-9q4 4 4 5a2 2 0 0 1-8 0q0-1 4-5z', troops: 'M5 2h15l-4 5 4 5H7v11H4V2z', repair: 'M4 2h9l5 4-3 3-3-2-1 1 10 11-3 3L8 10 6 12 2 8z',
  ember: 'M12 22 2 11q-1-8 5-8 4 0 5 4 1-4 5-4 6 0 5 8zm0-5q4-3 2-7-1 2-2 2 0-3-2-4 0 3-2 5-1 3 2 4z', gold: 'M12 1q8 10 8 15a8 8 0 0 1-16 0Q4 11 12 1zm0 9-4 6 4 5 4-5z', fang: 'M3 2h7q1 12-2 20Q2 14 3 2zm11 0h7q1 12-5 20-3-8-2-20z', feather: 'M22 2Q8 2 5 16l-3 6 2 1 3-5Q20 17 22 2zM8 15q3-6 9-9-6 5-9 9z', titan: 'M12 1l9 4v8q-2 7-9 10-7-3-9-10V5zm0 4L7 7v5q1 5 5 7z', hunger: 'M1 9q11-10 22 0l-3 1-1 4-2-4-2 5-2-5h-2l-2 5-2-5-2 4-1-4zM3 16l2 2 2-3 2 4 3-4 3 4 2-4 2 3 2-2q-9 11-18 0z', horn: 'M22 3q1 15-12 17-6 1-8-4l3-2q2 3 6 1 7-3 7-12zM2 18l3 4-3 1z', cutter: 'M3 3h7v3H6v5H3zm11 0h7v8h-3V6h-4zM3 13h3v5h4v3H3zm15 0h3v8h-7v-3h4zM8 11l8-2-4 7z', moon: 'M16 1A11 11 0 1 0 22 17 9 9 0 0 1 16 1zm2 6 1 3 3 1-3 1-1 3-1-3-3-1 3-1z', greed: 'M12 1a11 5 0 1 0 0 10 11 5 0 0 0 0-10zM1 9q11 7 22 0v4q-11 7-22 0zm0 7q11 7 22 0v3q-11 7-22 0z', glass: 'M12 4q8 0 11 8-3 8-11 8T1 12q3-8 11-8zm0 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm-1 1h2v8h-2z', clock: 'M4 1h16v3h-2q0 5-4 8 4 3 4 8h2v3H4v-3h2q0-5 4-8-4-3-4-8H4zm5 18h6q-1-3-3-4-2 1-3 4z', bane: 'M20 1l3 3L11 16l3 3-2 2-4-4-4 5-2-2 5-4-4-4 2-2 3 3z', thorn: 'M12 1l2 7 6-4-4 6 7 2-7 2 4 6-6-4-2 7-2-7-6 4 4-6-7-2 7-2-4-6 6 4z',
};
ICON.wing = ICON.wings;
const icon = k => { const n = 'http://www.w3.org/2000/svg', v = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[k]); p.setAttribute('fill-rule', 'evenodd'); v.append(p); return v; };
let tab = 'shop', relSel = null, itSel = null;
function shop(at) {
  const D = S.dragon, inNest = D.atNest; if (inNest) learn('shop'); if (mode !== 'nest') { go('nest'); tab = at || 'shop'; relSel = itSel = null; } if (!inNest && (tab === 'shop' || tab === 'trip')) tab = 'gear';
  $('hoardn').textContent = S.dragon.hoard; $('hoardt').textContent = L('100 guld ger 10 maxhälsa', '100 gold gives 10 max health'); $('tab-bag').textContent = L('Reliker', 'Relics'); $('tab-gear').textContent = L('Byten', 'Gear'); $('tab-trip').textContent = L('Res', 'Travel'); $('dent').textContent = inNest ? L('Nästet', 'The nest') : L('Utrustning', 'Gear'); $('leave').textContent = inNest ? L('Lyft igen', 'Take flight') : L('Flyg vidare', 'Fly on'); $('tab-shop').hidden = !inNest; $('tab-trip').hidden = !inNest || S.nests.filter(Boolean).length < 2; $('gearbox').hidden = tab !== 'gear'; $('trip').hidden = tab !== 'trip'; gearTab(); tripTab();
  for (const k of ['shop', 'gear', 'bag', 'trip']) { $('tab-' + k).setAttribute('aria-selected', k === tab); $('tab-' + k).onclick = () => { tab = k; shop(); }; } $('shop').hidden = tab !== 'shop'; $('bagbox').hidden = tab !== 'bag';
  $('shop').replaceChildren(...S.shop().map(o => { const [n, t0] = SHOPT[o.id], t = S.big && o.id === 'troops' ? L('En garnison i varje fritt landskap stoppar ett motanfall.', 'Each free land can stop one attack.') : t0, b = el('button', 'ware'); b.id = 'buy-' + o.id; b.append(icon(o.id), el('b', '', n), el('i', '', o.full ? L('Klart', 'Done') : o.cost), el('span', '', t)); if (o.max < 9) { const e = el('em'); for (let i = 0; i < o.max; i++) e.append(el('u', i < o.have ? 'f' : '')); b.append(e); } b.setAttribute('aria-label', `${n}. ${t} ${o.full ? L('Klart', 'Done') : o.cost + L(' guld', ' gold')}${o.max < 9 ? `, ${o.have}/${o.max}` : ''}`); b.disabled = !o.ok; b.onclick = () => { if (S.buy(o.id)) { events(); keep(); shop(); } }; return b; }));
  relSel ??= S.worn[0] || S.relics[0] || null; const on = S.worn.includes(relSel), full = !on && S.worn.length > 2;
  $('bag').replaceChildren(...RELICS.map(id => { const own = S.relics.includes(id), w = S.worn.includes(id), b = el(own ? 'button' : 'div', 'relic' + (w ? ' on' : '') + (own ? '' : ' none') + (id === relSel ? ' pick' : '')); b.append(icon(id)); if (own) { b.id = 'relic-' + id; b.setAttribute('aria-label', RELT[id][0] + (w ? L(', bärs', ', worn') : '')); b.onclick = () => { relSel = id; shop(); }; } else b.setAttribute('aria-hidden', 'true'); return b; }));
  $('relname').textContent = relSel ? RELT[relSel][0] : L('Inga reliker än', 'No relics yet'); $('reltext').textContent = relSel ? RELT[relSel][1] : L('Bossar, troll, vyverner och jägarledare kan bära på dem.', 'Bosses, trolls, wyverns and hunt leaders may carry them.');
  $('relwear').hidden = !relSel; $('relwear').disabled = full; $('relwear').textContent = on ? L('Ta av', 'Remove') : full ? L('Fullt, 3/3', 'Full, 3/3') : L('Bär', 'Wear'); $('relwear').onclick = () => { if (S.wear(relSel)) { keep(); shop(); } };
}
// utrustningen: sex platser, väskan och det valda föremålet jämfört med det du bär
function gearTab() {
  const D = S.dragon, cell = (it, id, s) => { const b = el(it ? 'button' : 'div', 'relic it' + (it ? ' r' + it.r : ' none') + (id === itSel ? ' pick' : '')); if (it || s) b.append(icon(it ? it.s : s)); if (it) { b.id = 'it-' + id; b.setAttribute('aria-label', `${itemName(it)}, ${RARITY[it.r]}`); b.onclick = () => { itSel = id; shop(); }; if (typeof id === 'number' && S.better(it)) b.append(el('i', 'up', '▲')); } else b.setAttribute('aria-hidden', 'true'); return b; };
  if (itSel === null || !(typeof itSel === 'number' ? D.bag[itSel] : D.gear[itSel])) { const i = D.bag.findIndex(S.better); itSel = i >= 0 ? i : D.bag.length ? 0 : SLOTS.find(s => D.gear[s]) ?? null; }
  $('worn').replaceChildren(...SLOTS.map(s => { const d = el('div'); d.append(cell(D.gear[s], s, s), el('small', '', SLOTT[s])); return d; })); $('sack').replaceChildren(...Array.from({ length: BAG }, (_, i) => cell(D.bag[i], i)));
  const inBag = typeof itSel === 'number', it = inBag ? D.bag[itSel] : D.gear[itSel], old = inBag && it ? D.gear[it.s] : null, info = $('itinfo'); info.replaceChildren();
  if (it) { const show = (q, t) => { const d = el('div', 'r' + q.r); d.append(el('b', '', itemName(q)), el('small', '', `${t}${RARITY[q.r]}, ${L('nivå ', 'level ')}${q.l}`)); for (const [k, v] of q.a) d.append(el('span', '', affix(k, v))); if (q.p) d.append(el('span', 'pw', RELT[q.p][1])); return d; }; info.append(show(it, inBag ? '' : L('Bärs. ', 'Worn. '))); if (old) info.append(show(old, L('Du bär: ', 'Wearing: '))); } else info.append(el('p', '', L('Fäll monster för att hitta magiska föremål. Mästare och herrar bär de bästa.', 'Slay monsters to find magic items. Champions and lords carry the best.')));
  $('itwear').hidden = $('itmelt').hidden = !inBag || !it; $('itall').hidden = !D.bag.some(q => !S.better(q) && q.r < 3); if (it && inBag) { $('itwear').textContent = L('Bär', 'Wear'); $('itmelt').textContent = L(`Smält: ${S.scrap(it)} guld`, `Melt: ${S.scrap(it)} gold`); } $('itall').textContent = L('Smält allt sämre', 'Melt all worse');
  const done = () => { events(); keep(); shop(); }; $('itwear').onclick = () => { if (S.equip(itSel)) { itSel = null; done(); } }; $('itmelt').onclick = () => { S.melt(itSel); itSel = null; done(); }; $('itall').onclick = () => { S.meltWorse(); itSel = null; done(); };
}
function tripTab() { $('trip').replaceChildren(...NESTS.map((n, i) => { if (!S.nests[i]) return null; const here = Math.hypot(n.x - S.dragon.x, n.z - S.dragon.z) < 20, b = el('button', 'ware'), r = S.big?.regs[i], bad = S.big?.attack?.reg === i; b.id = 'trip-' + i; b.append(icon('travel'), el('b', '', r ? regName(i) : i ? L(`Näste ${i + 1}`, `Nest ${i + 1}`) : L('Hemnästet', 'Home nest')), el('span', '', here ? L('Du är här', 'You are here') : bad ? L('Under attack!', 'Under attack!') : L('Flyg dit direkt', 'Fly there at once'))); b.disabled = here; b.onclick = () => { if (S.travel(i)) { events(); go('play'); } }; return b; }).filter(Boolean)); }
$('gearb').onclick = () => { learn('gear'); shop('gear'); }; $('gearb').addEventListener('pointerdown', e => e.stopPropagation()); $('pgear').onclick = () => shop('gear');
function sheet() {
  const D = S.dragon, rows = [[L('Nivå', 'Level'), D.level], [L('Hälsa', 'Health'), `${Math.ceil(D.hp)} / ${D.maxHp}`], [L('Eld per mål', 'Breath per target'), Math.round(D.power) + '/s'], [L('Eld från marken', 'Breath on the ground'), Math.round(D.power * 1.35) + '/s'], [L('Dyk', 'Dive'), S.biteDmg()], [L('Räckvidd', 'Reach'), Math.round(D.range) + ' m'], [L('Fart', 'Speed'), Math.round(D.vmax) + ' m/s'], [L('Minskad skada', 'Damage reduction'), Math.round((1 - D.guard) * 100) + ' %'], [L('Drakungar', 'Wyrmlings'), S.brood.length], [L('Besegrade', 'Defeated'), S.kills]];
  $('sheet').replaceChildren(...rows.map(([a, b]) => { const d = el('div'); d.append(el('span', '', a), el('b', '', b)); return d; }));
  $('ups').textContent = [D.path, D.path2].filter(Boolean).map(k => CARD[k][0]).concat(Object.keys(D.ups).map(k => `${CARD[k][0]} ${D.ups[k]}`)).join(', ');
  $('kin').textContent = [D.traits.length && L('Medfött: ', 'Inborn: ') + D.traits.map(k => TRAITT[k][0]).join(', '), S.worn.length && L('Reliker: ', 'Relics: ') + S.worn.map(k => RELT[k][0]).join(', '), S.mods.length && L('Riket: ', 'Realm: ') + S.mods.map(k => MODT[k][0]).join(', ')].filter(Boolean).join('. '); $('pname').textContent = D.name || L('Paus', 'Paused');
}
// Kortens värden före och efter
const GAIN = () => ({ heat: [L('eld', 'fire'), D => Math.round(D.power)], wide: [L('bredd', 'width'), D => Math.round(D.cone * 114.6), '°'], reach: [L('räckvidd', 'reach'), D => Math.round(D.range), ' m'], lungs: [L('eldtid', 'breath'), D => +(100 / 27 * (1 + .35 * (D.ups.lungs || 0))).toFixed(1), ' s'], scale: [L('hälsa', 'health'), D => D.maxHp], wings: [L('fart', 'speed'), D => Math.round(D.vmax), ' m/s'], jaws: [L('dyk', 'dive'), () => S.biteDmg()], roar: [L('räckvidd', 'reach'), D => D.ups.roar ? 20 + 4 * D.ups.roar : 0, ' m'] });
const num = v => getLang() === 'sv' ? String(v).replace('.', ',') : String(v);
function cards() {
  go('level'); const list = S.choices(), D = S.dragon; audio.play('level'); if (!list.length) { while (S.pending) S.choose(null); return go('play'); }
  const evo = !UPGRADES[list[0]], opened = performance.now(); $('cardtitle').textContent = evo ? L('Välj drakens väg', 'Choose your path') : L('Nivå ', 'Level ') + (D.level - S.pending + 1);
  $('cardsub').textContent = evo ? L('Valet är permanent', 'This choice is permanent') : S.pending > 1 ? L(`${S.pending} val kvar`, `${S.pending} choices left`) : L('Draken växer. Välj en styrka', 'Your dragon grows. Choose a strength');
  $('cards').className = ''; view.event({ t: 'levelup' });
  $('cards').replaceChildren(...list.map((k, i) => {
    const [n, t] = CARD[k], b = el('button', 'card ' + k), r = D.ups[k] || 0, sv = icon(k === 'ember' ? 'hearth' : k); if (LINE.has(k)) sv.setAttribute('class', 'line'); b.style.setProperty('--i', i); b.append(sv, el('b', '', n), el('span', '', t));
    if (!evo) { const f = el('footer'), v = el('i'), m = el('em'), [name, get, unit = ''] = GAIN()[k], was = get(D), now = S.peek(k, () => get(D)); v.append(was ? `${name} ${num(was)} → ` : name + ' ', el('strong', '', num(now) + unit)); for (let q = 0; q < UPGRADES[k]; q++) m.append(el('u', q < r ? 'on' : q === r ? 'new' : '')); m.setAttribute('role', 'img'); m.setAttribute('aria-label', L(`Steg ${r + 1} av ${UPGRADES[k]}`, `Rank ${r + 1} of ${UPGRADES[k]}`)); f.append(v, m); b.append(f); }
    b.onclick = () => { if (performance.now() - opened < 450 || $('cards').className) return; $('cards').className = 'done'; b.classList.add('won'); S.choose(k); audio.play('pick'); if (evo) audio.play('roar'); else view.event({ t: 'levelup' }); events(); keep(); setTimeout(() => { if (mode === 'level') S.pending ? cards() : go('play'); }, evo ? 1100 : 380); }; return b;
  }));
}
const keep = () => { if (!S.over) store(S.save()); };
function events() {
  for (const e of S.ev) {
    view.event(e); audio.play(e.t);
    if (e.t === 'fire') learn('fire'); if (e.t === 'bite') learn('dive'); if (e.t === 'grab') learn('grab'); if (e.t === 'power') learn('power');
    if (S.big || e.t === 'item' || e.t === 'melt') bigEvents(e);
    if (e.t === 'rival') say((S.big ? L('Borgen rasar. ', 'The castle crumbles. ') : L('Tornen har fallit. ', 'The towers have fallen. ')) + bossName() + L(' är här!', ' is here!'), 5); if (e.t === 'rivalDead' && !S.big) { say(REALM[S.node][1] + L(' är besegrad och skölden brister!', ' is defeated and the shield breaks!'), 5); keep(); }
    if (e.t === 'hunters') say(e.chief >= 0 ? CHIEF(e.chief) + L(' har hittat ditt spår!', ' has found your trail!') : L('Kungen kallar på sina jägare!', 'The king calls his hunters!'), 4);
    if (e.t === 'netted') say(L('Fast i ett nät! Du är tung en stund', 'Caught in a net! You are slowed'), 2); if (e.t === 'hooked') say(L('Harpunerad! Dyk för att slita dig loss', 'Harpooned! Dive to tear free'), 3); if (e.t === 'snap') say(L('Linan brast!', 'The line snaps!'), 1.6);
    if (e.t === 'chief') { say(CHIEF(e.chief) + L(' är fälld. Ta guldet!', ' is slain. Take the gold!'), 4); keep(); } if (e.t === 'huntEnd') say(L('Jaktlaget tappade spåret', 'The hunters lost your trail'), 2.5);
    if (e.t === 'buy' && e.id === 'armor') audio.play('forge');
    if (e.t === 'relic') { say(L('Relik: ', 'Relic: ') + RELT[e.id].join('. ').replace(/\.$/, '') + (e.on ? '' : L('. Byt reliker i nästet', '. Swap relics in the nest')), 6); keep(); } if (e.t === 'reborn') say(L('Månägget brister och du reser dig igen!', 'The moon egg shatters and you rise again!'), 4); if (e.t === 'twin') say(L('En till! Den andra herren är här', 'Another! The second master is here'), 5);
    if (e.t === 'raid') say(L('Tjuvar är på väg mot nästet', 'Thieves are heading for the nest'), 3); if (e.t === 'loot') say(L(`En tjuv flyr med ${e.n} guld. Fånga den och få mer tillbaka!`, `A thief flees with ${e.n} gold. Catch it and get more back!`), 4); if (e.t === 'gone') say(L('Tjuven kom undan', 'The thief got away'), 2); if (e.t === 'back') { say(L(`${e.n} stulet guld är tillbaka i nästet`, `${e.n} stolen gold is back in the nest`), 3); keep(); } if (e.t === 'saved') say(L('Tjuven är fast. Ta tillbaka guldet, med ränta!', 'Thief caught. Take the gold back, with interest!'), 3);
    if (e.t === 'lair') { say(L('Jägarnas läger brinner! Inga drakjägare på fem minuter', 'The hunters\' camp burns! No dragon hunters for five minutes'), 5); keep(); } if (e.t === 'lairUp') say(L('Drakjägarna har rest sitt läger igen', 'The dragon hunters have rebuilt their camp'), 3);
    if (e.t === 'hoard') { say(L(`${e.n} guld till skatten`, `${e.n} gold to the hoard`), 2.2); keep(); }
    if (e.t === 'collapse' && e.kind === 'tower') { say(e.side || S.both ? L('Ett vakttorn föll!', 'A watchtower fell!') : L('Ni förlorade ett torn!', 'You lost a tower!')); keep(); }
    if (e.t === 'nograb') say(L('Inget att gripa här', 'Nothing to grab here'), 1.4); if (e.t === 'erupt') say(L('Vulkanen får utbrott! Undvik de röda ringarna', 'The volcano erupts! Avoid the red rings'), 3);
    if (e.t === 'quest') say({ caravan: L('En karavan behöver ditt skydd', 'A caravan needs your protection'), gold: L('En guldtransport är på väg till borgen!', 'A gold wagon is heading for the castle!'), egg: L('Ett drakägg har stulits till en by!', 'A dragon egg was taken to a village!'), bounty: L('Prisjakt! Ett namngivet monster strövar i närheten', 'Bounty! A named monster roams nearby') }[e.kind], 4);
    if (e.t === 'questEnd') { say(!e.ok ? L('Uppdraget misslyckades', 'Mission failed') : e.kind === 'egg' ? S.nest.egg < 4 && S.brood.length ? L('Ägget är hemma. Din drakunge vaktar dig nu!', 'The egg is home. A wyrmling now guards you!') : '' : L('Uppdraget klart. Hämta guldet!', 'Mission complete. Grab the gold!'), 4); audio.play(e.ok ? 'level' : 'nograb'); keep(); }
    if (e.t === 'alarm') say(alarmText(e), 4);
    if (e.t === 'capture') { const ok = e.side === 2 || e.side === 0 && !S.both; say(ok ? L('Fortet är erövrat! Fronten flyttas framåt', 'Fort captured! The front moves forward') : L('Fienden har tagit ett fort', 'The enemy has taken a fort')); if (ok) keep(); }
    if (e.t === 'tribute') { say(L('Byn ger upp och betalar tribut till dig', 'The village yields and now pays you tribute'), 4); keep(); } if (e.t === 'income') say(L(`Byarna lämnar ${e.n} guld i nästet`, `Your villages bring ${e.n} gold to the nest`), 2.5);
    if (e.t === 'found') say(e.kind === 'chest' ? L('Du har hittat en gömd skatt', 'You found a hidden treasure') : L('Du har hittat en uråldrig helgedom', 'You found an ancient shrine')); if (e.t === 'guarded') say(L('Skatten är vaktad. Besegra väktaren först', 'The treasure is guarded. Defeat its keeper first'), 2.5); if (e.t === 'chest') { say(L('Kistan är öppen. Ta guldet!', 'The chest is open. Take the gold!')); keep(); }
    if (e.t === 'shrine') say(BUFF(e.k), 3.5); if (e.t === 'miniboss') say(UNITT[e.unit] + L(' är besegrad!', ' is slain!')); if (e.t === 'nest') { say(L('Ett nytt näste! Här kan du läka och lämna guld', 'A new nest! Heal and store gold here'), 4); keep(); }
    if (e.t === 'over') end();
  }
  S.ev.length = 0;
}
function bigEvents(e) {
  const n = e.reg !== undefined && S.big ? regName(e.reg) : '', r = S.big?.regs[e.reg];
  if (e.t === 'item') { lootMsg(itemName(e.it), e.it.r, e.up || e.worn); if (e.it.r > 1 || e.up || e.worn) keep(); if (e.up && !learned.gear) say(L('Bättre utrustning! Tryck på väskan bredvid kartan', 'Better gear! Tap the bag next to the map'), 5); }
  if (e.t === 'melt' && e.auto) lootMsg(L(`Väskan full, smält för ${e.n} guld`, `Bag full, melted for ${e.n} gold`), 0);
  if (e.t === 'enter') { say(r.state === 3 ? n : `${n}. ${L('Nivå ', 'Level ')}${e.lvl}`, 3); if (r.state < 3 && e.reg) S.big.target = e.reg; }
  if (e.t === 'site') say(e.n ? L(`Bra! ${e.n} kvar`, `Good! ${e.n} left`) : '', 2.5); if (e.t === 'beacon') say(L(`Vårdkase ${e.n} av ${e.of} brinner. Skynda till nästa!`, `Beacon ${e.n} of ${e.of} burns. Hurry to the next!`), 3.5); if (e.t === 'beaconOut') say(L('En vårdkase slocknade', 'A beacon went out'), 3);
  if (e.t === 'opened') { say(L('Fortets sköld brister!', 'The fort\'s shield shatters!'), 4); keep(); } if (e.t === 'lord') { say(REGT[r.k][1] + L(' stiger ur ruinerna!', ' rises from the ruins!'), 4.5); audio.play('rival'); }
  if (e.t === 'boon') boon = affix(e.k, e.v); if (e.t === 'freed') { say(n + (e.first ? L(' är fritt! Draken får ', ' is free! Your dragon gains ') + boon : L(' är fritt igen!', ' is free again!')), 7); keep(); if (S.big.free() === 5 && e.first) setTimeout(() => say(L('Fem landskap är fria. Skölden runt huvudborgen faller!', 'Five lands are free. The capital\'s shield falls!'), 6), 7000); }
  if (e.t === 'attack') say(L(`Motanfall! Fienden marscherar mot ${n}`, `Counterattack! The enemy marches on ${n}`), 5); if (e.t === 'battle') say(L(`Slaget om ${n} har börjat. Fäll kaptenen!`, `The battle for ${n} begins. Slay the captain!`), 4);
  if (e.t === 'held') { say(e.guard ? L(`Garnisonen höll ${n}`, `The garrison held ${n}`) : L(`${n} är räddat! Guld till skatten`, `${n} is saved! Gold for the hoard`), 4.5); keep(); } if (e.t === 'lost') { say(L(`${n} har fallit. Bränn fortet för att ta tillbaka det`, `${n} has fallen. Burn its fort to win it back`), 5); keep(); } if (e.t === 'homeHit') { say(L(`Hemborgen är skadad, ${Math.round(e.f * 100)} % kvar. Laga den i nästet`, `Your castle is damaged, ${Math.round(e.f * 100)}% left. Repair it at the nest`), 5); keep(); }
  if (e.t === 'convoy') say(L('Vagnarna rullar. Håll dem vid liv!', 'The wagons roll. Keep them alive!'), 4); if (e.t === 'ambush') say(L('Bakhåll!', 'Ambush!'), 2.5); if (e.t === 'convoyLost') say(L('Vagnarna är förstörda. Nya väntar snart där vägen börjar', 'The wagons are lost. New ones will wait where the road begins'), 5);
  if (e.t === 'woke') say(L('Något stort vaknar!', 'Something huge awakens!'), 3);
}
let boon = '';
function end() {
  const win = S.over === 'win', D = S.dragon, base = S.keep(), all = win && Object.keys(REALMS).every(k => k === S.node || base.done.includes(k)), last = win && S.node === 'volcano';
  $('endtitle').textContent = win ? L('Segern är din', 'Victory is yours') : L('Riket har fallit', 'The realm has fallen');
  $('endtext').textContent = (last ? L('Askkejsaren är borta och elden är din. Ingen minns hur kriget började, men alla kommer att minnas hur det slutade. ', 'The Ash Emperor is gone and the fire is yours. No one remembers how the war began, but all will remember how it ended. ') : win ? L(`${REALM[S.node][0]} tillhör dig nu. `, `${REALM[S.node][0]} is yours now. `) : (S.both ? L('Draken har fallit fem gånger och liven är slut. ', 'Your dragon fell five times and has no lives left. ') : L('Fienden förstörde er borg längst ner på kartan. ', 'The enemy destroyed your castle at the bottom of the map. ')) + L('Du får försöka igen med allt draken lärt sig. ', 'Try again with all your dragon has learned. ')) + (win && S.reward ? L(`Vändningarna gav ${S.reward} guld extra. `, `The twists earned you ${S.reward} extra gold. `) : '') + L(`Nivå ${D.level}, ${S.kills} besegrade, ${D.hoard} guld, ${Math.max(1, Math.round(S.time / 60))} minuter.`, `Level ${D.level}, ${S.kills} defeated, ${D.hoard} gold, ${Math.max(1, Math.round(S.time / 60))} minutes.`);
  const nx = { ...base, node: null, done: win && !base.done.includes(S.node) ? [...base.done, S.node] : base.done }; if (last) { nx.loop++; nx.done = []; } store(nx); profile = nx;
  if (last) nx.world = newWorld(); if (last) store(nx);
  $('next').textContent = last ? L('Kläck en arvtagare', 'Hatch an heir') : L('Till kartan', 'To the map'); $('next').onclick = () => last ? hatch() : campaign(); $('stay').hidden = !last; $('stay').onclick = () => campaign(); setTimeout(() => go('end'), 1600); mode = 'ending';
}

// ---- kampanjkartan ----
const SPOT = { green: [17, 74], snow: [35, 24], desert: [48, 78], isles: [68, 42], volcano: [87, 20] }, EDGE = [['green', 'snow'], ['green', 'desert'], ['snow', 'isles'], ['desert', 'isles'], ['isles', 'volcano']];
let profile = null, sel = 'green', stance = 'blue', diff = 'normal';
const fresh = () => ({ v: 3, node: null, done: [], loop: 0, diff: 'normal', stance: 'blue', level: 1, xp: 0, ups: {}, path: null, path2: null, hoard: 0, kills: 0, nest: {} });
function campaign() { view.show(null); if (!profile.world) { profile.world = newWorld(); store(profile); } go('map'); stance = profile.stance || 'blue'; diff = profile.diff || 'normal'; sel = Object.keys(REALMS).find(k => open(k, profile.done) && !profile.done.includes(k)) || 'green'; drawCampaign(); }
function drawCampaign() {
  const done = profile.done; $('roads').innerHTML = EDGE.map(([a, b]) => `<line x1="${SPOT[a][0]}" y1="${SPOT[a][1]}" x2="${SPOT[b][0]}" y2="${SPOT[b][1]}" class="${done.includes(a) ? 'on' : ''}"/>`).join('');
  $('nodes').replaceChildren(...Object.keys(REALMS).map(k => { const b = el('button', 'node ' + (done.includes(k) ? 'done ' : '') + (k === sel ? 'sel ' : ''), ''), ok = open(k, done); b.id = 'node-' + k; b.style.left = SPOT[k][0] + '%'; b.style.top = SPOT[k][1] + '%'; b.style.setProperty('--c', BIOME[k].grass[0]); b.disabled = !ok; b.append(el('span', '', REALM[k][0])); b.onclick = () => { sel = k; drawCampaign(); }; return b; }));
  const [n, boss, story] = REALM[sel]; $('rname').textContent = n + (profile.loop ? `, ${L('varv', 'loop')} ${profile.loop + 1}` : ''); $('rstory').textContent = story; $('rboss').textContent = L('Väntar vid borgen: ', 'Waiting at the castle: ') + boss + '. ' + twist(sel);
  const mods = modsFor(profile.world, sel, profile.loop, done.filter(k => k !== sel).length), extra = bonusOf(mods); $('rmods').textContent = mods.map(m => MODT[m][0] + ': ' + MODT[m][1]).join(' ') + (extra ? L(` Belöning: ${extra * 60} guld och ${extra * 10} % mer erfarenhet.`, ` Reward: ${extra * 60} gold and ${extra * 10}% more experience.`) : '');
  const seg = (id, opts, cur, cb) => $(id).replaceChildren(...opts.map(([v, t]) => { const b = el('button', v === cur ? 'on' : '', t); b.id = id + '-' + v; b.setAttribute('aria-pressed', v === cur); b.onclick = () => { cb(v); drawCampaign(); }; return b; }));
  seg('stance', [['blue', 'Nordvall'], ['shadow', L('Skuggriket', 'Shadow Realm')], ['both', L('Mot båda', 'Against both')]], stance, v => stance = v); seg('diff', [['easy', L('Lätt', 'Easy')], ['normal', 'Normal'], ['hard', L('Svår', 'Hard')]], diff, v => diff = v);
  $('stext').textContent = { blue: L('Du slåss för Nordvall i blått.', 'You fight for Nordvall in blue.'), shadow: L('Du slåss för Skuggriket i violett.', 'You fight for the Shadow Realm in purple.'), both: L('Alla är fiender. Bränn båda borgarna, med fem liv.', 'Everyone is an enemy. Burn both castles, with five lives.') }[stance];
}
$('fly').onclick = () => { audio.start(); if (mode !== 'map') return; go('load'); setTimeout(() => { begin({ ...profile, node: sel, stance, diff }); go('play'); keep(); say(REALM[sel][0]); if (S.pending) cards(); }, 60); };
$('backtitle').onclick = () => { $('cont').hidden = false; go('title'); words(); };
$('tomap').onclick = () => { profile = { ...S.keep(), node: null }; store(profile); campaign(); };
$('open').onclick = () => { const D = S.dragon; if (D.atNest) return shop(); if (D.site > 0 && !S.buildNest(D.site)) say(L(`Du behöver ${NESTS[D.site].cost} guld`, `You need ${NESTS[D.site].cost} gold`), 2); events(); }; $('leave').onclick = () => go('play');

// ---- kläckning och ättlingasal ----
const newWorld = () => 1 + (Math.random() * 1e6 | 0);
let hall = []; try { hall = JSON.parse(localStorage.getItem(KEY + '-hall')) || []; } catch { }
const saveHall = () => { try { localStorage.setItem(KEY + '-hall', JSON.stringify(hall)); } catch { } };
const card = p => ({ name: p.name, gen: p.gen || 1, dna: p.dna || S.dragon.dna, path: p.path, path2: p.path2, level: p.level, armor: p.nest?.armor || 0, kills: p.kills, hoard: p.hoard, traits: p.traits || [], relics: (p.relics || []).length, realms: (p.done || []).length + (p.loop || 0) * Object.keys(REALMS).length, champion: p.loop > 0, from: p.from });
const grown = p => p && p.level >= 3;
// de bästa får stanna när salen är full
const retire = p => { hall.push(card(p)); if (hall.length > 24) { const w = hall.slice(0, -1).reduce((a, b) => (a.champion - b.champion || a.level - b.level) <= 0 ? a : b); hall.splice(hall.indexOf(w), 1); } saveHall(); };
let brood3 = [], pickN = 0, mum = -1, dad = -1, at = 0;
const parents = () => { const c = load(); return grown(c) ? [...hall, card(c)] : hall; };
const bred = () => { const l = parents(); let n = 0; try { n = +localStorage.getItem(KEY + '-hatched') || 0; } catch { } brood3 = eggs(rng(n * 9176 + (mum + 2) * 131 + (dad + 2) * 17 + l.length * 7 + salt), l[mum], l[mum] && l[dad]); };
let salt = 0; try { salt = +localStorage.getItem(KEY + '-salt') || newWorld(); localStorage.setItem(KEY + '-salt', salt); } catch { }
const gener = n => L(`Generation ${n}`, `Generation ${n}`);
const traitRows = (list, own) => $('straits').replaceChildren(...list.map(k => { const d = el('div'); d.append(el('b', '', TRAITT[k][0]), el('span', '', TRAITT[k][1] + (own && k !== own ? L(', ärvt', ', inherited') : ''))); return d; }));
function hatch(m) {
  const l = parents(); if (m !== undefined) mum = m; else { mum = l.length - 1; for (let i = l.length - 1; i >= 0; i--) if (l[i].champion) { mum = i; break; } } dad = -1; pickN = 0; bred(); go('hatch'); drawHatch();
}
function drawHatch() {
  const l = parents(), e = brood3[pickN], c = load(), who = i => i < 0 ? L('vild drake', 'wild dragon') : l[i].name; view.show({ dna: e.dna, level: 6 });
  $('sname').textContent = e.name; $('sinfo').textContent = [gener(e.gen), looks(e.dna)].join('. '); const h = hidden(e.dna); $('shide').textContent = h ? L('Bär dolda anlag för ', 'Carries hidden genes for ') + h + '.' : ''; traitRows(e.traits, e.own);
  $('spick').replaceChildren(...brood3.map((b, i) => { const q = el('button', i === pickN ? 'on' : '', L('Ägg ', 'Egg ') + (i + 1)); q.id = 'egg-' + i; q.setAttribute('aria-pressed', i === pickN); q.onclick = () => { pickN = i; drawHatch(); }; return q; }));
  const turn = (i, other) => { do i = i + 1 >= l.length ? -1 : i + 1; while (i >= 0 && i === other); return i; };
  $('skin').hidden = !l.length; if (l.length) { $('mum').textContent = L('Mor: ', 'Mother: ') + who(mum); $('dad').textContent = L('Far: ', 'Father: ') + who(mum < 0 ? -1 : dad); $('dad').disabled = mum < 0 || l.length < 2; $('mum').onclick = () => { mum = turn(mum, -9); if (dad === mum) dad = -1; pickN = 0; bred(); drawHatch(); }; $('dad').onclick = () => { dad = turn(dad, mum); pickN = 0; bred(); drawHatch(); }; }
  $('snote').textContent = grown(c) ? L(`${c.name} går i pension i ättlingasalen när ägget kläcks.`, `${c.name} retires to the hall when the egg hatches.`) : '';
  $('sgo').textContent = L('Kläck ', 'Hatch ') + e.name; $('sgo').onclick = () => { if (grown(c)) retire(c); try { localStorage.setItem(KEY + '-hatched', (+localStorage.getItem(KEY + '-hatched') || 0) + 1); } catch { } profile = { ...fresh(), dna: e.dna, name: e.name, traits: e.traits, gen: e.gen, from: e.from, world: newWorld() }; store(profile); begin(profile); campaign(); };
}
function showHall(i = parents().length - 1) {
  const l = parents(); at = (i + l.length) % l.length; const p = l[at]; go('hall'); view.show(p);
  $('sname').textContent = p.name; $('sinfo').textContent = [gener(p.gen) + (p.champion ? L(', mästare', ', champion') : ''), L(`Nivå ${p.level}, ${p.kills} besegrade, ${p.realms} riken`, `Level ${p.level}, ${p.kills} defeated, ${p.realms} realms`), looks(p.dna)].join('. ');
  $('shide').textContent = p.from?.length ? L('Barn till ', 'Child of ') + p.from.join(L(' och ', ' and ')) + '.' : ''; traitRows(p.traits); $('skin').hidden = true;
  $('spick').replaceChildren(...[[-1, '‹', L('Förra', 'Previous')], [0, `${at + 1} / ${l.length}`], [1, '›', L('Nästa', 'Next')]].map(([d, t, a]) => { const q = el('button', d ? '' : 'on', t); if (a) q.setAttribute('aria-label', a); q.id = 'hall' + d; q.onclick = () => showHall(at + d); return q; }));
  $('snote').textContent = p.champion ? L('Mästare lämnar en egenskap i arv till sina ungar.', 'Champions pass a trait on to their young.') : L('Klara Askberget med en drake så ärver ungarna en av dess egenskaper.', 'Conquer Ashmount with a dragon and its young inherit one of its traits.');
  $('sgo').textContent = L('Kläck ägg efter ', 'Hatch an egg from ') + p.name; $('sgo').onclick = () => hatch(at);
}
$('sback').onclick = () => { view.show(null); go('title'); words(); }; $('hall').onclick = () => { wake(); showHall(); };
// Dra för att vrida draken i startmenyn, vid kläckningen och i ättlingasalen
{ let g = null; for (const id of ['title', 'show']) { const p = $(id);
  p.addEventListener('pointerdown', e => { if (g || e.target.closest('button,#sbox')) return; g = { id: e.pointerId, x: e.clientX, y: e.clientY }; p.setPointerCapture(e.pointerId); view.turn(0, 0, true); });
  p.addEventListener('pointermove', e => { if (e.pointerId !== g?.id) return; view.turn((e.clientX - g.x) * .011, (e.clientY - g.y) * .005, true); g.x = e.clientX; g.y = e.clientY; $('hint').className = 'used'; });
  for (const t of ['pointerup', 'pointercancel']) p.addEventListener(t, e => { if (e.pointerId === g?.id) { g = null; view.turn(0, 0, false); } }); }
  addEventListener('keydown', e => { const k = { ArrowLeft: -.25, ArrowRight: .25 }[e.key]; if (k && ['title', 'hatch', 'hall'].includes(mode)) view.turn(k, 0, false); }); }

const saved = load(); if (saved && !saved.name) { saved.name = nameOf(rng(salt)); if (saved.node == null) saved.world ||= newWorld(); store(saved); } profile = saved || fresh();
const wake = () => audio.start();
$('cont').onclick = () => { wake(); if (profile.node && !S.over && S.node === profile.node) { go('play'); if (S.pending) cards(); } else campaign(); };
$('new').onclick = () => { wake(); hatch(); };
$('pause').onclick = () => { sheet(); go('pause'); }; $('resume').onclick = () => { wake(); go('play'); };
let mutedNow = false; try { mutedNow = localStorage.getItem(KEY + '-mute') === '1'; } catch { }
let tunes = true; try { tunes = localStorage.getItem(KEY + '-music') !== '0'; } catch { }
$('mute').onclick = () => { mutedNow = !mutedNow; try { localStorage.setItem(KEY + '-mute', mutedNow ? '1' : '0'); } catch { } words(); };
$('tunes').onclick = () => { tunes = !tunes; try { localStorage.setItem(KEY + '-music', tunes ? '1' : '0'); } catch { } words(); };
let gfx = 'auto', fpsOn = false; try { gfx = localStorage.getItem(KEY + '-gfx') || 'auto'; fpsOn = localStorage.getItem(KEY + '-fps') === '1'; } catch { } if (gfx !== 'auto' && !QUALITY[gfx]) gfx = 'auto';
const setGfx = () => view.quality(gfx === 'auto' ? 'medium' : gfx, gfx === 'auto'); setGfx();
$('gfx').onclick = () => { gfx = { auto: 'low', low: 'medium', medium: 'high', high: 'auto' }[gfx]; try { localStorage.setItem(KEY + '-gfx', gfx); } catch { } setGfx(); words(); };
$('fpsb').onclick = () => { fpsOn = !fpsOn; try { localStorage.setItem(KEY + '-fps', fpsOn ? '1' : '0'); } catch { } words(); };
function words() {
  $('gfx').textContent = L('Grafik: ', 'Graphics: ') + { auto: L('automatisk', 'automatic'), low: L('låg', 'low'), medium: L('medel', 'medium'), high: L('hög', 'high') }[gfx]; $('fpsb').textContent = fpsOn ? L('Bilder/s: visas', 'FPS: shown') : L('Bilder/s: dolt', 'FPS: hidden'); $('fps').hidden = !fpsOn;
  audio.mute(mutedNow); audio.music(tunes);
  $('mute').textContent = mutedNow ? L('Ljud: av', 'Sound: off') : L('Ljud: på', 'Sound: on'); $('tunes').textContent = tunes ? L('Musik: på', 'Music: on') : L('Musik: av', 'Music: off');
  const has = !!load(); $('cont').hidden = !has; $('new').classList.toggle('second', has); $('hall').hidden = !parents().length; $('hall').textContent = L('Ättlingasalen', 'Hall of dragons'); $('new').replaceChildren(icon('egg'), L('Kläck en ny drake', 'Hatch a new dragon')); { const v = load() || {}, t = el('span'); t.append(el('b', '', L('Fortsätt', 'Continue')), el('small', '', [v.name, L('nivå ', 'level ') + (v.level || 1), CARD[v.path2 || v.path]?.[0]].filter(Boolean).join(', '))); $('cont').replaceChildren(icon('hearth'), t); } $('pause').setAttribute('aria-label', L('Pausa', 'Pause'));
}
const FS = document.documentElement; $('full').hidden = !FS.requestFullscreen; $('full').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : FS.requestFullscreen()).catch(() => { $('full').hidden = true; }); };
document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); if (document.hidden && mode === 'play') { keep(); sheet(); go('pause'); } });
addEventListener('resize', () => { view.resize(); mapT = 0; if (mode === 'chart') requestAnimationFrame(drawChart); });

// ---- loopen ----
begin(saved); go('title'); words(); $('msg').textContent = '';
if (self === top && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
let prev = performance.now(), fn = 0, ft = 0;
requestAnimationFrame(function loop(now) {
  requestAnimationFrame(loop); const raw = Math.max(0, now - prev) / 1000, real = Math.min(.1, raw), dt = Math.min(.05, real); prev = now; if (mode === 'load') return;
  fn++; if ((ft += raw) > .5) { if (fpsOn) $('fps').textContent = `${Math.round(fn / ft)} ${L('b/s', 'fps')} · ${{ low: L('låg', 'low'), medium: L('medel', 'medium'), high: L('hög', 'high') }[view.level()]}`; fn = ft = 0; }
  if (mode === 'play') { readInput(); S.step(dt); events(); if (S.pending && mode === 'play') cards(); if ((saveT += dt) > 10) { saveT = 0; keep(); } }
  const D = S.dragon, still = ['level', 'pause', 'end', 'nest', 'map', 'chart'].includes(mode);
  const flap = view.frame(still && mode !== 'nest' && mode !== 'level' ? 0 : dt, S, mode === 'nest' || mode === 'level' ? mode : ['title', 'hatch', 'hall'].includes(mode), mode === 'play' ? real : 0); if (flap && mode === 'play') audio.play('flap');
  audio.loops(mode === 'play' && (D.firing || S.rival?.firing), mode === 'play' ? D.speed : 0, D.element);
  audio.score(mode === 'play' ? S.rival ? 1 : clamp((D.calm < 4 ? .5 : 0) + (D.firing ? .4 : 0) + .15, 0, .9) : .05);
  if (!['title', 'map', 'hatch', 'hall'].includes(mode)) hud(dt);
});
