import { createSim, migrate, open, UPGRADES, REALMS, PATHS, UNITS, MAX_LEVEL, HALF_X, HALF_Z, NESTS, clamp } from './sim.js';
import { L, CHIEF, CARD, SHOPT, REALM, twist, getLang, setLang } from './text.js';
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

function begin(save) { S = createSim(save); view.build(S); document.body.classList.toggle('dark', S.node === 'volcano'); drawLand(); if (location.hash === '#test') window.test = { S, view, go }; }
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
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Escape' && mode === 'nest') return go('play'); if (e.code === 'Escape' && (mode === 'play' || mode === 'pause')) return go(mode === 'play' ? 'pause' : 'play'); if (mode !== 'play') return; keys.add(e.code); if (e.code === 'ShiftLeft' || e.code === 'KeyF') S.input.dive = true; if (e.code === 'KeyE') S.input.power = true; if (e.code === 'KeyQ') S.input.grab = true; if (e.code === 'KeyR') S.input.roar = true; if (e.code === 'KeyC') S.input.land = true; if (/Space|Arrow/.test(e.code)) e.preventDefault(); });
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
  if (q) { const t = q.kind === 'egg' ? ` (${Math.ceil(q.t)} s)` : ''; return [{ caravan: L('Skydda karavanen hela vägen fram', 'Protect the caravan all the way'), gold: L('Stoppa guldtransporten innan den når borgen', 'Stop the gold wagon before it reaches the castle'), egg: L('Rädda drakägget ur byn', 'Rescue the dragon egg from the village') }[q.kind] + t, q.at]; }
  const al = S.alarms.find(a => a.lvl > 1); if (al) return [alarmText(al), al];
  if (!learned.shop && D.hoard >= 120) return [L('Du har råd med ett ägg. Flyg hem och öppna nästet', 'You can afford an egg. Fly home and open the nest'), NEST];
  if (!learned.grab && D.level >= 2) return [L('Tryck Grip nära en fiende eller sten, och igen för att kasta', 'Tap Grab near an enemy or boulder, and again to throw'), near()];
  if (!S.rivalDead) { if (D.level < 4) return [L('Bränn trupper och hus för att växa', 'Burn troops and houses to grow'), near()]; return [L(`Riv vakttornen, ${n} kvar`, `Tear down the watchtowers, ${n} left`), tower()]; }
  const c = S.castle[1].hp > 0 ? S.castle[1] : S.castle[0]; return [L('Bränn ner borgen!', 'Burn down the castle!'), c];
}
const home = () => closest(NESTS.filter((n, i) => S.nests[i]));
const BUFF = k => ({ rage: L('Ursinne: starkare eld', 'Rage: stronger fire'), wind: L('Medvind: snabbare', 'Tailwind: faster'), ward: L('Stenskinn: tål mer', 'Stoneskin: tougher') })[k];
const wild = () => S.units.find(u => (u.type === 'troll' || u.type === 'wyvern' || u.chief >= 0) && u.hp > 0 && Math.hypot(u.x - S.dragon.x, u.z - S.dragon.z) < 36);
const alarmText = a => a.kind === 'castle' ? L('Din borg är under attack! Flyg dit', 'Your castle is under attack! Fly there') : [L('Vänstra', 'The left'), L('Mittersta', 'The middle'), L('Högra', 'The right')][a.l ?? a.lane] + (a.kind === 'fort' ? L(' fortet är nära att falla!', ' fort is about to fall!') : L(' tornet är nära att falla!', ' tower is about to fall!'));
const bossName = () => S.flip && S.rival?.kind === 'shadow' ? L('Nordvalls drake', 'The Dragon of Nordvall') : REALM[S.node][1];
const closest = l => { let b = null, m = 1e9; for (const o of l) { const d = Math.hypot(o.x - S.dragon.x, o.z - S.dragon.z); if (d < m) { m = d; b = o; } } return b; };
const near = () => closest(S.units.filter(S.foe)), tower = () => closest(S.buildings.filter(b => b.kind === 'tower' && b.side && b.hp > 0));

// ---- karta ----
const mc = $('map'), mx = mc.getContext('2d'), MS = 2; const MW = mc.width = 110 * MS, MH = mc.height = Math.round(110 * HALF_Z / HALF_X) * MS;
const px = x => (x / HALF_X + 1) / 2 * MW, pz = z => (z / HALF_Z + 1) / 2 * MH;
function drawLand() { mc.style.background = BIOME[S.node].lava ? '#c2480e' : BIOME[S.node].deep; map0 = document.createElement('canvas'); map0.width = MW; map0.height = MH; const c = map0.getContext('2d'); for (let y = 0; y < MH; y += 2) for (let x = 0; x < MW; x += 2) { const X = (x / MW * 2 - 1) * HALF_X, Z = (y / MH * 2 - 1) * HALF_Z, h = S.terrain.height(X, Z); if (h < -.35) continue; c.fillStyle = h > 11 ? BIOME[S.node].rock : S.terrain.laneDist(X, Z) < 4 ? BIOME[S.node].path : BIOME[S.node].grass[Z * (S.flip ? -1 : 1) < 0 ? 1 : 0]; c.fillRect(x, y, 2, 2); } }
function drawMap() {
  mx.clearRect(0, 0, MW, MH); mx.drawImage(map0, 0, 0); const dot = (x, z, r, c) => { mx.fillStyle = c; mx.beginPath(); mx.arc(px(x), pz(z), r, 0, 7); mx.fill(); };

  const disc = (x, y, r, c) => { mx.fillStyle = c; mx.beginPath(); mx.arc(x, y, r, 0, 7); mx.fill(); };
  const col = s => (S.flip ? 1 - s : s); for (const u of S.units) if (u.type !== 'hunter' && u.side < 2) dot(u.x, u.z, 2.2, col(u.side) ? '#d9a8ff' : '#bfe0ff');
  for (const v of S.villages) dot(v.x, v.z, 4, v.side === 2 ? '#ffc928' : col(v.side) ? '#6a35a0' : '#2f6fc4');
  for (const p of S.pois) if (p.found && !p.taken) { const x = px(p.x), y = pz(p.z); mx.fillStyle = p.kind === 'chest' ? '#ffe270' : p.cd > 0 ? '#8a97a0' : '#8ff0ff'; mx.strokeStyle = '#16232b'; mx.lineWidth = 3; mx.beginPath(); if (p.kind === 'chest') { mx.moveTo(x - 6, y - 6); mx.lineTo(x + 6, y + 6); mx.moveTo(x + 6, y - 6); mx.lineTo(x - 6, y + 6); mx.lineWidth = 7; mx.stroke(); mx.strokeStyle = '#ffe270'; mx.lineWidth = 4; mx.stroke(); } else { mx.moveTo(x, y - 8); mx.lineTo(x + 5, y); mx.lineTo(x, y + 8); mx.lineTo(x - 5, y); mx.closePath(); mx.stroke(); mx.fill(); } }
  for (const b of S.buildings) if (b.kind === 'lair') { const x = px(b.x), y = pz(b.z), k = b.hp > 0; mx.fillStyle = k ? '#ff8a1f' : '#77858c'; mx.strokeStyle = '#16232b'; mx.lineWidth = 4; mx.beginPath(); mx.moveTo(x, y - 10); mx.lineTo(x + 10, y + 8); mx.lineTo(x - 10, y + 8); mx.closePath(); mx.stroke(); mx.fill(); } else if (b.hp > 0 && b.kind !== 'house') { const r = b.kind === 'castle' ? 9 : b.kind === 'fort' ? 6 : 5; mx.fillStyle = '#16232b'; mx.fillRect(px(b.x) - r - 2, pz(b.z) - r - 2, r * 2 + 4, r * 2 + 4); mx.fillStyle = b.side > 1 ? '#ffc928' : col(b.side) ? '#a35be0' : '#4d95ee'; mx.fillRect(px(b.x) - r, pz(b.z) - r, r * 2, r * 2); if (b.kind === 'fort') { mx.fillStyle = '#16232b'; mx.fillRect(px(b.x) - 2, pz(b.z) - 2, 4, 4); } }
  NESTS.forEach((n, i) => { dot(n.x, n.z, 7, '#16232b'); dot(n.x, n.z, 5, S.nests[i] ? '#ffd23f' : '#77858c'); }); const tri = (d, c, s) => { mx.save(); mx.translate(px(d.x), pz(d.z)); mx.rotate(Math.PI - d.yaw); mx.beginPath(); mx.moveTo(0, -s); mx.lineTo(s * .8, s * .8); mx.lineTo(-s * .8, s * .8); mx.closePath(); mx.fillStyle = c; mx.strokeStyle = '#16232b'; mx.lineWidth = 3; mx.stroke(); mx.fill(); mx.restore(); };
  // drakjägarna: stora orange romber med en puls, ritade ovanpå allt annat
  const pulse = (performance.now() / 700) % 1; for (const u of S.units) if (u.type === 'hunter') { const x = px(u.x), y = pz(u.z); mx.strokeStyle = `rgba(255,120,30,${1 - pulse})`; mx.lineWidth = 4; mx.beginPath(); mx.arc(x, y, 7 + pulse * 17, 0, 7); mx.stroke(); mx.beginPath(); mx.moveTo(x, y - 11); mx.lineTo(x + 9, y); mx.lineTo(x, y + 11); mx.lineTo(x - 9, y); mx.closePath(); mx.fillStyle = u.loot ? '#ffe270' : '#ff8a1f'; mx.strokeStyle = '#16232b'; mx.lineWidth = 4; mx.stroke(); mx.fill(); }
  // strider som går dåligt: gult utropstecken vid underläge, rött och blinkande när något är nära att falla
  for (const a of S.alarms) { const x = clamp(px(a.x), 16, MW - 16), y = clamp(pz(a.z), 16, MH - 16), bad = a.lvl > 1, r = bad ? 15 : 11; if (bad) { mx.strokeStyle = `rgba(255,40,30,${1 - pulse})`; mx.lineWidth = 6; mx.beginPath(); mx.arc(x, y, r + pulse * 24, 0, 7); mx.stroke(); } disc(x, y, r + 3, '#16232b'); disc(x, y, r, bad ? pulse < .5 ? '#ff2d1f' : '#c01616' : '#ffd23f'); mx.fillStyle = bad ? '#fff' : '#16232b'; mx.fillRect(x - 2.5, y - r * .62, 5, r * .72); mx.fillRect(x - 2.5, y + r * .3, 5, 5); }
  if (S.quest) dot(S.quest.at.x, S.quest.at.z, 5 + pulse * 4, '#fff27a');
  if (S.rival && !S.rival.under) tri(S.rival, '#7dffb0', 13); tri(S.dragon, '#ff4a3a', 11);
}

mc.addEventListener('pointerdown', e => { e.preventDefault(); mc.classList.toggle('big'); });

// ---- gränssnitt ----
let mapT = 0;
function hud(dt) {
  const D = S.dragon; width('hp', D.hp / D.maxHp); width('xp', D.level >= MAX_LEVEL ? 1 : D.xp / S.xpNeed()); text('lvl', D.level); set('hpbox', D.hp < D.maxHp * .3, (e, v) => e.classList.toggle('low', v));
  text('hpn', `${Math.ceil(D.hp)} / ${D.maxHp}`); text('dps', L('Eld ', 'Fire ') + Math.round(D.power * (D.ground ? 1.35 : 1)) + '/s'); hide('now', D.dps < 3); text('now', L('Gör ', 'Dealing ') + Math.round(D.dps) + '/s'); hide('lives', !S.both); text('lives', L('Liv ', 'Lives ') + S.lives); text('gold', D.gold); hide('goldbox', !D.gold); text('hoard', D.hoard);
  $('fire').style.setProperty('--p', D.breath / 100); set('fire', D.tired, (e, v) => e.classList.toggle('tired', v));
  $('dive').style.setProperty('--p', clamp(1 - D.diveCd / (D.ground ? 1.5 : D.diveMax), 0, 1)); text('divet', D.ground ? L('Svep', 'Sweep') : L('Dyk', 'Dive')); text('landt', D.ground ? L('Lyft', 'Fly') : L('Landa', 'Land')); text('grabt', D.held ? L('Kasta', 'Throw') : L('Grip', 'Grab')); hide('power', !D.path); $('power').style.setProperty('--p', clamp(1 - D.powCd / D.powMax, 0, 1)); const site = D.site > 0 && !S.nests[D.site]; hide('open', !((D.atNest || site) && D.y < 26) || mode !== 'play'); text('open', site ? L(`Bygg näste (${NESTS[D.site].cost} guld)`, `Build a nest (${NESTS[D.site].cost} gold)`) : L('Öppna nästet', 'Open the nest')); hide('buff', !S.buff); if (S.buff) text('buff', `${BUFF(S.buff.k)} ${Math.ceil(S.buff.t)} s`); hide('roar', !D.ups.roar); if (D.ups.roar) $('roar').style.setProperty('--p', clamp(1 - D.roarCd / (14 - D.ups.roar * 2), 0, 1));
  const [g, at] = goal(); noteT -= dt; text('goal', noteT > 0 ? note : g);
  const w0 = wild(), f = S.rival || w0 || (S.focus?.hp > 0 && S.focus.kind !== 'house' && Math.hypot(S.focus.x - D.x, S.focus.z - D.z) < 40 ? S.focus : null); hide('foe', !f);
  if (f) { text('foename', (f === S.rival ? bossName() + (f.under ? L(' (under ytan)', ' (submerged)') : '') : f === w0 ? f.chief >= 0 ? CHIEF(f.chief) : f.type === 'troll' ? L('Bergatroll', 'Mountain troll') : L('Vild vyvern', 'Wild wyvern') : f.kind === 'lair' ? L('Jägarnas läger', 'The hunters\' camp') : f.kind === 'fort' ? L('Fort', 'Fort') : f.kind === 'tower' ? L('Vakttorn', 'Watchtower') : S.rivalDead || !f.side ? L('Borgen', 'The castle') : L('Borgen, skyddad av skölden', 'The castle, shielded')) + '  ' + Math.ceil(f.hp)); width('foehp', f.hp / f.maxHp); }
  let show = false; if (at) { const p = view.project(at.x, S.terrain.height(at.x, at.z) + 2, at.z), w = innerWidth, h = innerHeight; if (p.back || p.x < 0 || p.x > w || p.y < 0 || p.y > h) { let dx = at.x - D.x, dy = at.z - D.z; const k = Math.min((w / 2 - 34) / Math.max(1e-3, Math.abs(dx)), (h / 2 - 96) / Math.max(1e-3, Math.abs(dy))); show = true; $('arrow').style.transform = `translate(${w / 2 + dx * k}px,${h / 2 + dy * k}px) rotate(${Math.atan2(dx, -dy)}rad)`; } } hide('arrow', !show); hunt();
  if ((mapT -= dt) < 0) { mapT = .1; drawMap(); }
}
// pilar i skärmkanten mot drakjägare utanför bild
const ha = [0, 1, 2, 3].map(() => { const e = document.createElement('div'); e.className = 'hunt'; e.hidden = true; $('hud').append(e); return e; });
function hunt() {
  const D = S.dragon, w = innerWidth, h = innerHeight, list = S.units.filter(u => u.loot || u.chief >= 0 && u.t > 0).sort((a, b) => Math.hypot(a.x - D.x, a.z - D.z) - Math.hypot(b.x - D.x, b.z - D.z)); let n = 0;
  for (const u of list) { if (n > 3) break; const p = view.project(u.x, u.y + 2, u.z); if (!p.back && p.x > 0 && p.x < w && p.y > 0 && p.y < h) continue; const dx = u.x - D.x, dy = u.z - D.z, k = Math.min((w / 2 - 26) / Math.max(1e-3, Math.abs(dx)), (h / 2 - 70) / Math.max(1e-3, Math.abs(dy))), e = ha[n++]; e.hidden = false; e.style.transform = `translate(${w / 2 + dx * k}px,${h / 2 + dy * k}px) rotate(${Math.atan2(dx, -dy)}rad)`; }
  for (; n < 4; n++) ha[n].hidden = true;
}
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
function shop() {
  learn('shop'); if (mode !== 'nest') go('nest'); $('shopgold').textContent = L(`${S.dragon.hoard} guld i skatten. Varje 100 du sparar ger 10 maxhälsa.`, `${S.dragon.hoard} gold in the hoard. Every 100 you keep gives 10 max health.`);
  $('shop').replaceChildren(...S.shop().map(o => { const [n, t] = SHOPT[o.id], b = el('button', 'ware'); b.id = 'buy-' + o.id; b.append(el('b', '', n), el('span', '', t), el('i', '', o.full ? L('Klart', 'Done') : o.cost + L(' guld', ' gold') + (o.max < 9 ? ` (${o.have}/${o.max})` : ''))); b.disabled = !o.ok; b.onclick = () => { if (S.buy(o.id)) { events(); keep(); shop(); } }; return b; }));
}
function sheet() {
  const D = S.dragon, rows = [[L('Nivå', 'Level'), D.level], [L('Hälsa', 'Health'), `${Math.ceil(D.hp)} / ${D.maxHp}`], [L('Eld per mål', 'Breath per target'), Math.round(D.power) + '/s'], [L('Eld från marken', 'Breath on the ground'), Math.round(D.power * 1.35) + '/s'], [L('Dyk', 'Dive'), Math.round((42 + D.level * 5) * (1 + .35 * (D.ups.jaws || 0)) * (D.path2 === 'tyrant' ? 1.8 : 1))], [L('Räckvidd', 'Reach'), Math.round(D.range) + ' m'], [L('Fart', 'Speed'), Math.round(D.vmax) + ' m/s'], [L('Minskad skada', 'Damage reduction'), Math.round((1 - (1 - .12 * (D.ups.scale || 0)) * (D.path2 === 'glacier' ? .8 : 1)) * 100) + ' %'], [L('Drakungar', 'Wyrmlings'), S.brood.length], [L('Besegrade', 'Defeated'), S.kills]];
  $('sheet').replaceChildren(...rows.map(([a, b]) => { const d = el('div'); d.append(el('span', '', a), el('b', '', b)); return d; }));
  $('ups').textContent = [D.path, D.path2].filter(Boolean).map(k => CARD[k][0]).concat(Object.keys(D.ups).map(k => `${CARD[k][0]} ${D.ups[k]}`)).join(', ');
}
function cards() {
  go('level'); const list = S.choices(); audio.play('level'); if (!list.length) { while (S.pending) S.choose(null); return go('play'); }
  const evo = PATHS[list[0]] || !UPGRADES[list[0]]; $('cardtitle').textContent = evo ? L('Välj drakens väg', 'Choose your path') : L('Nivå ', 'Level ') + (S.dragon.level - S.pending + 1);
  $('cards').replaceChildren(...list.map(k => { const [n, t] = CARD[k], b = el('button', 'card ' + k), r = S.dragon.ups[k] || 0; b.append(el('b', '', n), el('span', '', t), el('i', '', evo ? L('Permanent val', 'Permanent choice') : r ? L(`Steg ${r + 1} av ${UPGRADES[k]}`, `Rank ${r + 1} of ${UPGRADES[k]}`) : L('Ny', 'New'))); b.onclick = () => { if (performance.now() - opened < 350) return; S.choose(k); audio.play('pick'); events(); keep(); S.pending ? cards() : go('play'); }; return b; }));
  const opened = performance.now();
}
const keep = () => { if (!S.over) store(S.save()); };
function events() {
  for (const e of S.ev) {
    view.event(e); audio.play(e.t);
    if (e.t === 'fire') learn('fire'); if (e.t === 'bite') learn('dive'); if (e.t === 'grab') learn('grab'); if (e.t === 'power') learn('power');
    if (e.t === 'rival') say(L('Tornen har fallit. ', 'The towers have fallen. ') + bossName() + L(' är här!', ' is here!'), 5); if (e.t === 'rivalDead') { say(REALM[S.node][1] + L(' är besegrad och skölden brister!', ' is defeated and the shield breaks!'), 5); keep(); }
    if (e.t === 'hunters') say(e.chief >= 0 ? CHIEF(e.chief) + L(' har hittat ditt spår!', ' has found your trail!') : L('Kungen kallar på sina jägare!', 'The king calls his hunters!'), 4);
    if (e.t === 'netted') say(L('Fast i ett nät! Du är tung en stund', 'Caught in a net! You are slowed'), 2); if (e.t === 'hooked') say(L('Harpunerad! Dyk för att slita dig loss', 'Harpooned! Dive to tear free'), 3); if (e.t === 'snap') say(L('Linan brast!', 'The line snaps!'), 1.6);
    if (e.t === 'chief') { say(CHIEF(e.chief) + L(' är fälld. Ta guldet!', ' is slain. Take the gold!'), 4); keep(); } if (e.t === 'huntEnd') say(L('Jaktlaget tappade spåret', 'The hunters lost your trail'), 2.5);
    if (e.t === 'raid') say(L('Tjuvar är på väg mot nästet', 'Thieves are heading for the nest'), 3); if (e.t === 'loot') say(L(`En tjuv flyr med ${e.n} guld. Fånga den och få mer tillbaka!`, `A thief flees with ${e.n} gold. Catch it and get more back!`), 4); if (e.t === 'gone') say(L('Tjuven kom undan', 'The thief got away'), 2); if (e.t === 'back') { say(L(`${e.n} stulet guld är tillbaka i nästet`, `${e.n} stolen gold is back in the nest`), 3); keep(); } if (e.t === 'saved') say(L('Tjuven är fast. Ta tillbaka guldet, med ränta!', 'Thief caught. Take the gold back, with interest!'), 3);
    if (e.t === 'lair') { say(L('Jägarnas läger brinner! Inga drakjägare på fem minuter', 'The hunters\' camp burns! No dragon hunters for five minutes'), 5); keep(); } if (e.t === 'lairUp') say(L('Drakjägarna har rest sitt läger igen', 'The dragon hunters have rebuilt their camp'), 3);
    if (e.t === 'hoard') { say(L(`${e.n} guld till skatten`, `${e.n} gold to the hoard`), 2.2); keep(); }
    if (e.t === 'collapse' && e.kind === 'tower') { say(e.side || S.both ? L('Ett vakttorn föll!', 'A watchtower fell!') : L('Ni förlorade ett torn!', 'You lost a tower!')); keep(); }
    if (e.t === 'nograb') say(L('Inget att gripa här', 'Nothing to grab here'), 1.4); if (e.t === 'erupt') say(L('Vulkanen får utbrott! Undvik de röda ringarna', 'The volcano erupts! Avoid the red rings'), 3);
    if (e.t === 'quest') say({ caravan: L('En karavan behöver ditt skydd', 'A caravan needs your protection'), gold: L('En guldtransport är på väg till borgen!', 'A gold wagon is heading for the castle!'), egg: L('Ett drakägg har stulits till en by!', 'A dragon egg was taken to a village!') }[e.kind], 4);
    if (e.t === 'questEnd') { say(!e.ok ? L('Uppdraget misslyckades', 'Mission failed') : e.kind === 'egg' ? S.nest.egg < 4 && S.brood.length ? L('Ägget är hemma. Din drakunge vaktar dig nu!', 'The egg is home. A wyrmling now guards you!') : '' : L('Uppdraget klart. Hämta guldet!', 'Mission complete. Grab the gold!'), 4); audio.play(e.ok ? 'level' : 'nograb'); keep(); }
    if (e.t === 'alarm') say(alarmText(e), 4);
    if (e.t === 'capture') { const ok = e.side === 2 || e.side === 0 && !S.both; say(ok ? L('Fortet är erövrat! Fronten flyttas framåt', 'Fort captured! The front moves forward') : L('Fienden har tagit ett fort', 'The enemy has taken a fort')); if (ok) keep(); }
    if (e.t === 'tribute') { say(L('Byn ger upp och betalar tribut till dig', 'The village yields and now pays you tribute'), 4); keep(); } if (e.t === 'income') say(L(`Byarna lämnar ${e.n} guld i nästet`, `Your villages bring ${e.n} gold to the nest`), 2.5);
    if (e.t === 'found') say(e.kind === 'chest' ? L('Du har hittat en gömd skatt', 'You found a hidden treasure') : L('Du har hittat en uråldrig helgedom', 'You found an ancient shrine')); if (e.t === 'guarded') say(L('Skatten är vaktad. Besegra väktaren först', 'The treasure is guarded. Defeat its keeper first'), 2.5); if (e.t === 'chest') { say(L('Kistan är öppen. Ta guldet!', 'The chest is open. Take the gold!')); keep(); }
    if (e.t === 'shrine') say(BUFF(e.k), 3.5); if (e.t === 'miniboss') say(e.unit === 'troll' ? L('Trollet är fällt!', 'The troll is slain!') : L('Vyvernen är fälld!', 'The wyvern is slain!')); if (e.t === 'nest') { say(L('Ett nytt näste! Här kan du läka och lämna guld', 'A new nest! Heal and store gold here'), 4); keep(); }
    if (e.t === 'over') end();
  }
  S.ev.length = 0;
}
function end() {
  const win = S.over === 'win', D = S.dragon, base = S.keep(), all = win && Object.keys(REALMS).every(k => k === S.node || base.done.includes(k)), last = win && S.node === 'volcano';
  $('endtitle').textContent = win ? L('Segern är din', 'Victory is yours') : L('Riket har fallit', 'The realm has fallen');
  $('endtext').textContent = (last ? L('Askkejsaren är borta och elden är din. Ingen minns hur kriget började, men alla kommer att minnas hur det slutade. ', 'The Ash Emperor is gone and the fire is yours. No one remembers how the war began, but all will remember how it ended. ') : win ? L(`${REALM[S.node][0]} tillhör dig nu. `, `${REALM[S.node][0]} is yours now. `) : (S.both ? L('Draken har fallit fem gånger och liven är slut. ', 'Your dragon fell five times and has no lives left. ') : L('Fienden förstörde er borg längst ner på kartan. ', 'The enemy destroyed your castle at the bottom of the map. ')) + L('Du får försöka igen med allt draken lärt sig. ', 'Try again with all your dragon has learned. ')) + L(`Nivå ${D.level}, ${S.kills} besegrade, ${D.hoard} guld, ${Math.max(1, Math.round(S.time / 60))} minuter.`, `Level ${D.level}, ${S.kills} defeated, ${D.hoard} gold, ${Math.max(1, Math.round(S.time / 60))} minutes.`);
  const nx = { ...base, node: null, done: win && !base.done.includes(S.node) ? [...base.done, S.node] : base.done }; if (last) { nx.loop++; nx.done = []; } store(nx); profile = nx;
  $('next').textContent = last ? L('Börja om, med hårdare motstånd', 'Begin again, against stronger foes') : L('Till kartan', 'To the map'); $('next').onclick = () => campaign(); setTimeout(() => go('end'), 1600); mode = 'ending';
}

// ---- kampanjkartan ----
const SPOT = { green: [17, 74], snow: [35, 24], desert: [48, 78], isles: [68, 42], volcano: [87, 20] }, EDGE = [['green', 'snow'], ['green', 'desert'], ['snow', 'isles'], ['desert', 'isles'], ['isles', 'volcano']];
let profile = null, sel = 'green', stance = 'blue', diff = 'normal';
const fresh = () => ({ v: 3, node: null, done: [], loop: 0, diff: 'normal', stance: 'blue', level: 1, xp: 0, ups: {}, path: null, path2: null, hoard: 0, kills: 0, nest: {} });
function campaign() { go('map'); stance = profile.stance || 'blue'; diff = profile.diff || 'normal'; sel = Object.keys(REALMS).find(k => open(k, profile.done) && !profile.done.includes(k)) || 'green'; drawCampaign(); }
function drawCampaign() {
  const done = profile.done; $('roads').innerHTML = EDGE.map(([a, b]) => `<line x1="${SPOT[a][0]}" y1="${SPOT[a][1]}" x2="${SPOT[b][0]}" y2="${SPOT[b][1]}" class="${done.includes(a) ? 'on' : ''}"/>`).join('');
  $('nodes').replaceChildren(...Object.keys(REALMS).map(k => { const b = el('button', 'node ' + (done.includes(k) ? 'done ' : '') + (k === sel ? 'sel ' : ''), ''), ok = open(k, done); b.id = 'node-' + k; b.style.left = SPOT[k][0] + '%'; b.style.top = SPOT[k][1] + '%'; b.style.setProperty('--c', BIOME[k].grass[0]); b.disabled = !ok; b.append(el('span', '', REALM[k][0])); b.onclick = () => { sel = k; drawCampaign(); }; return b; }));
  const [n, boss, story] = REALM[sel]; $('rname').textContent = n + (profile.loop ? `, ${L('varv', 'loop')} ${profile.loop + 1}` : ''); $('rstory').textContent = story; $('rboss').textContent = L('Väntar vid borgen: ', 'Waiting at the castle: ') + boss + '. ' + twist(sel);
  const seg = (id, opts, cur, cb) => $(id).replaceChildren(...opts.map(([v, t]) => { const b = el('button', v === cur ? 'on' : '', t); b.id = id + '-' + v; b.setAttribute('aria-pressed', v === cur); b.onclick = () => { cb(v); drawCampaign(); }; return b; }));
  seg('stance', [['blue', 'Nordvall'], ['shadow', L('Skuggriket', 'Shadow Realm')], ['both', L('Mot båda', 'Against both')]], stance, v => stance = v); seg('diff', [['easy', L('Lätt', 'Easy')], ['normal', 'Normal'], ['hard', L('Svår', 'Hard')]], diff, v => diff = v);
  $('stext').textContent = { blue: L('Du slåss för Nordvall i blått.', 'You fight for Nordvall in blue.'), shadow: L('Du slåss för Skuggriket i violett.', 'You fight for the Shadow Realm in purple.'), both: L('Alla är fiender. Bränn båda borgarna, med fem liv.', 'Everyone is an enemy. Burn both castles, with five lives.') }[stance];
}
$('fly').onclick = () => { audio.start(); if (mode !== 'map') return; go('load'); setTimeout(() => { begin({ ...profile, node: sel, stance, diff }); go('play'); keep(); say(REALM[sel][0]); if (S.pending) cards(); }, 60); };
$('backtitle').onclick = () => { $('cont').hidden = false; go('title'); words(); };
$('tomap').onclick = () => { profile = { ...S.keep(), node: null }; store(profile); campaign(); };
$('open').onclick = () => { const D = S.dragon; if (D.atNest) return shop(); if (D.site > 0 && !S.buildNest(D.site)) say(L(`Du behöver ${NESTS[D.site].cost} guld`, `You need ${NESTS[D.site].cost} gold`), 2); events(); }; $('leave').onclick = () => go('play');

const saved = load(); profile = saved || fresh();
const wake = () => audio.start();
$('cont').onclick = () => { wake(); if (profile.node && !S.over && S.node === profile.node) { go('play'); if (S.pending) cards(); } else campaign(); };
let sure = false; $('new').onclick = () => { if ((load() || saved) && !sure) { sure = true; words(); return; } sure = false; wake(); store(null); profile = fresh(); campaign(); };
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
  audio.mute(mutedNow); audio.music(tunes); document.documentElement.lang = getLang(); for (const e of document.querySelectorAll('[data-en]')) { e.dataset.sv ??= e.textContent; e.textContent = L(e.dataset.sv, e.dataset.en); }
  $('mute').textContent = mutedNow ? L('Ljud: av', 'Sound: off') : L('Ljud: på', 'Sound: on'); $('tunes').textContent = tunes ? L('Musik: på', 'Music: on') : L('Musik: av', 'Music: off');
  const has = !!load(); $('cont').hidden = !has; $('new').classList.toggle('second', has); $('new').textContent = sure ? L('Säkert? Den gamla draken försvinner', 'Sure? Your old dragon will be lost') : L('Kläck en ny drake', 'Hatch a new dragon'); $('cont').textContent = L('Fortsätt, nivå ', 'Continue, level ') + (load()?.level || 1); $('pause').setAttribute('aria-label', L('Pausa', 'Pause'));
}
for (const i of ['lang', 'lang2']) $(i).onclick = () => { setLang(getLang() === 'sv' ? 'en' : 'sv'); words(); if (mode === 'pause') sheet(); };
const FS = document.documentElement; $('full').hidden = !FS.requestFullscreen; $('full').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : FS.requestFullscreen()).catch(() => { $('full').hidden = true; }); };
document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); if (document.hidden && mode === 'play') { keep(); sheet(); go('pause'); } });
addEventListener('resize', () => view.resize());

// ---- loopen ----
begin(saved); go('title'); words(); $('msg').textContent = '';
if (self === top && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
let prev = performance.now(), fn = 0, ft = 0;
requestAnimationFrame(function loop(now) {
  requestAnimationFrame(loop); const raw = (now - prev) / 1000, real = Math.min(.1, raw), dt = Math.min(.05, real); prev = now; if (mode === 'load') return;
  fn++; if ((ft += raw) > .5) { if (fpsOn) $('fps').textContent = `${Math.round(fn / ft)} ${L('b/s', 'fps')} · ${{ low: L('låg', 'low'), medium: L('medel', 'medium'), high: L('hög', 'high') }[view.level()]}`; fn = ft = 0; }
  if (mode === 'play') { readInput(); S.step(dt); events(); if (S.pending && mode === 'play') cards(); if ((saveT += dt) > 10) { saveT = 0; keep(); } }
  const D = S.dragon, still = ['level', 'pause', 'end', 'nest', 'map'].includes(mode);
  const flap = view.frame(still ? 0 : dt, S, mode === 'title', mode === 'play' ? real : 0); if (flap && mode === 'play') audio.play('flap');
  audio.loops(mode === 'play' && (D.firing || S.rival?.firing), mode === 'play' ? D.speed : 0, D.element);
  audio.score(mode === 'play' ? S.rival ? 1 : clamp((D.calm < 4 ? .5 : 0) + (D.firing ? .4 : 0) + .15, 0, .9) : .05);
  if (mode !== 'title' && mode !== 'map') hud(dt);
});
