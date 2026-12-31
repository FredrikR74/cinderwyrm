import { BIG, RELICS, modsFor, bonusOf, rng, createSim, migrate, open, UPGRADES, REALMS, PATHS, UNITS, MAX_LEVEL, HALF_X, HALF_Z, NESTS, clamp } from './sim.js';
import { eggs, nameOf } from './genes.js';
import { stage, ROLES, LEVELS, level as kinLevel } from './kin.js';
import { SLOTS, BAG } from './items.js';
import { REGT, GIFT, GRIP, DUELN, MUTT, UNITT, foeName, RARITY, SLOTT, itemName, affix, MODT, RELT, TRAITT, looks, hidden, CHIEF, STAGET, ROLET, CARD, SHOPT, REALM, twist, SITET, STATT } from './text.js';
import { createView, BIOME, QUALITY } from './view.js';
import * as audio from './audio.js';
import * as Kit from './kit.js';

const $ = i => document.getElementById(i), KEY = 'cinderwyrm-1';
const load = () => { try { return migrate(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } };
const store = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { } };

let view; try { view = createView($('c')); } catch (e) { $('msg').textContent = 'Cinderwyrm needs WebGL, and your browser couldn\'t start it.'; throw e; }
let S, mode = 'title', shown = {}, saveT = 0, map0;
const set = (id, v, f) => { if (shown[id] !== v) { shown[id] = v; f($(id), v); } };
const text = (id, v) => set(id, v, (e, v) => e.textContent = v), width = (id, v) => set(id, Math.round(v * 200) / 2, (e, v) => e.style.transform = `scaleX(${v / 100})`);
const hide = (id, v) => { const k = id + '?'; if (shown[k] !== v) { shown[k] = v; $(id).hidden = v; } };

function begin(save) { S = createSim(save); view.build(S); document.body.classList.toggle('big', !!S.big); finds = []; aim = null; document.body.classList.toggle('dark', S.node === 'volcano' || S.mods.includes('night') || S.mods.includes('storm')); drawLand(); if (location.hash === '#test') window.test = { S, view, go }; }
function go(m) { if (m === 'play') kinView(0); mode = m; document.body.dataset.mode = m; if (m !== 'play') release(); }

// ---- styrning med tummarna ----
const I = { x: 0, z: 0, fire: false }; let stick = null; const RAD = 58;
const pad = $('pad'), knob = $('knob');
function release() { stick = null; I.x = I.z = 0; I.fire = false; pad.classList.remove('on'); $('fire').classList.remove('down'); keys.clear(); }
const keys = new Set();
// Webbläsaren skickar bara klick för det första fingret. Medan man flyger eller eldar måste övriga knappar ändå fungera
{ let last = -1e9; const held = new Map(), at = e => e.target.closest?.('button:not(#fire,#dive,#grab,#power,#roar),#map');
  addEventListener('pointerdown', e => { if (!e.isPrimary && e.pointerType === 'touch') held.set(e.pointerId, at(e)); }, true);
  addEventListener('pointerup', e => { const b = held.get(e.pointerId); held.delete(e.pointerId); if (b && !b.disabled && b.isConnected) { const r = b.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { b.click(); last = performance.now(); } } }, true);
  addEventListener('click', e => { if (e.isTrusted && performance.now() - last < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  addEventListener('pointercancel', e => held.delete(e.pointerId), true); }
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
for (const k of ['dive', 'roar', 'grab', 'power']) $(k).addEventListener('pointerdown', e => { e.preventDefault(); if (mode === 'play') S.input[k] = true; });
for (const t of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Escape' && (mode === 'nest' || mode === 'chart') || e.code === 'KeyM' && mode === 'chart') return go('play'); if (e.code === 'KeyM' && mode === 'play') return chart(); if (e.code === 'Escape' && (mode === 'play' || mode === 'pause')) return go(mode === 'play' ? 'pause' : 'play'); if (mode !== 'play') return; keys.add(e.code); if (e.code === 'ShiftLeft' || e.code === 'KeyF') S.input.dive = true; if (e.code === 'KeyE') S.input.power = true; if (e.code === 'KeyQ') S.input.grab = true; if (e.code === 'KeyR') S.input.roar = true; if (e.code === 'KeyC' && !$('open').hidden) $('open').click(); if (/Space|Arrow/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', release);
function readInput() {
  const k = (a, b) => (keys.has(a) || keys.has(b)) ? 1 : 0; let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), z = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); const l = Math.hypot(x, z);
  if (l) learn('fly'); S.input.x = l ? x / l : I.x; S.input.z = l ? z / l : I.z; S.input.fire = I.fire || keys.has('Space');
}

// ---- mål och tips ----
let learned = {}; try { learned = JSON.parse(localStorage.getItem(KEY + '-tips')) || {}; } catch { }
let reds = 0; const sites = {}; const learn = k => { if (!learned[k]) { learned[k] = 1; try { localStorage.setItem(KEY + '-tips', JSON.stringify(learned)); } catch { } } };
let note = '', noteT = 0; const say = (s, t = 3.5) => { note = s; noteT = t; };
const names = () => S.flip ? ['the Shadow Realm', 'Nordvall'] : ['Nordvall', 'the Shadow Realm'];
const SIDEQ = { caravan: 'Keep the caravan alive', gold: 'Stop the gold wagon', egg: 'Steal the dragon egg', bounty: 'Bounty' };
// Råd om vad draken behöver just nu. Uppdragen står för sig i spåraren
function hint() {
  const D = S.dragon, NEST = home();
  if (D.dead) return ['You\'re down. You\'ll wake up in your nest.'];
  if (!learned.fly) return ['Drag with your left thumb to fly. Drag just a little to turn on the spot.'];
  if (!learned.fire) return ['Hold Fire to burn what\'s in front of you.', near()];
  if (!learned.dive) return ['Tap Dive to crash into enemies and heal.', near()];
  if (S.big) { const s = S.big.regs[S.big.here].sites.find(b => b.hp > 0 && GRIP[b.kind] && Math.hypot(b.x - D.x, b.z - D.z) < 48); if (s && !learned['g-' + s.kind]) return [{ depot: 'Grab a boulder and throw it at the depot. Boom!', den: 'Dive into the den to cave it in.', ship: 'Get behind the ship. Its cannons are on the sides.', obelisk: 'Fly close to the obelisk, then slip away as the red circle appears.' }[s.kind], s]; }
  if (D.egg) return ['Bring the egg to your nest!', NEST];
  if (S.egg) return S.egg.held ? ['Bring the egg to your nest!', NESTS.filter((n, i) => S.nests[i]).sort((a, b) => Math.hypot(a.x - D.x, a.z - D.z) - Math.hypot(b.x - D.x, b.z - D.z))[0] || NEST] : ['Go back for the egg you dropped.', S.egg];
  if (D.hp < D.maxHp * .3) return ['Badly hurt! Rest in your nest to heal.', NEST];
  const al = S.alarms.find(a => a.lvl > 1); if (al && !S.big) return [alarmText(al), al];
  if (D.gold >= (S.big ? 300 : 60)) return [`You\'re carrying ${D.gold} gold. Drop it off at your nest.`];
  if (!learned.shop && D.hoard >= 120) return ['You can afford a wyrmling. Open your nest.', NEST];
  if (!learned.power && D.path && D.powCd <= 0) return ['Tap your new power button. It recharges on its own.'];
  if (!learned.roar && D.ups.roar && D.roarCd <= 0) return ['Tap Roar to scare enemies off. It also breaks a boss\'s gold ring.'];
  if (!learned.grab && D.level >= 2) return ['Tap Grab to pick up an enemy or a boulder. Tap again to throw.'];
  return [''];
}
const home = () => closest(NESTS.filter((n, i) => S.nests[i]));
const BUFF = k => ({ rage: 'Rage: +70% fire', wind: 'Tailwind: +40% speed', ward: 'Stoneskin: less damage' })[k];
// ---- det stora riket ----
const regName = i => { const k = S.big.regs[i].k; return k === 'capital' ? S.flip ? 'Northkeep' : 'Shadowkeep' : REGT[k][0]; };
const the = n => n.replace(/^The /, 'the ');
const TASKN = { lands: 'Free five lands to break the shield', walls: 'Tear down the castle towers', keep: 'Burn the castle' };
const stepText = (r, s) => s.k === 'task' ? REGT[r.k][2] : s.k === 'fort' ? 'Burn the fort' : s.k === 'lord' ? 'Kill ' + the(REGT[r.k][1]) : s.k === 'ruler' ? 'Kill ' + the(bossName()) : TASKN[s.k];
const targetReg = () => { const W = S.big, t = W.regs[W.target]; return S.rival || W.open() && t.i === 8 ? W.regs[8] : t.state === 3 || t.i === 8 ? W.next() : t; };
// Uppdraget just nu: rubrik, stegen med hur långt man kommit, och var det är
function quest() {
  if (S.big) { const r = targetReg(), g = S.rival ? { at: S.rival } : S.big.goal(); return { title: regName(r.i), lvl: Math.max(r.lvl, r.base), at: g.at, steps: S.big.steps(r).map(s => ({ ...s, t: stepText(r, s) })) }; }
  const of = S.buildings.filter(b => b.kind === 'tower' && b.side && (b.side !== 2)).length || 1, n = S.towersLeft(), c = S.castle[1].hp > 0 ? S.castle[1] : S.castle[0], f = o => 1 - clamp(o.hp / o.maxHp, 0, 1);
  return { title: REALM[S.node][0], at: S.rival || (S.rivalDead ? c : tower()), steps: [{ t: 'Tear down the watchtowers', n: Math.max(0, of - n), of, f: S.rival || S.rivalDead ? 1 : clamp(1 - n / of, 0, 1), done: !!(S.rival || S.rivalDead) }, { t: 'Kill ' + the(bossName()), f: S.rivalDead ? 1 : S.rival ? f(S.rival) : 0, done: S.rivalDead }, { t: 'Burn the castle', f: f(c), done: false }] };
}
const sideQuest = () => { const q = S.quest; if (!q) return null; const o = q.at; return { t: q.kind === 'bounty' ? 'Bounty: kill ' + foeName(o) : SIDEQ[q.kind], f: q.kind === 'caravan' ? clamp(o.hp / o.maxHp, 0, 1) : o.maxHp ? 1 - clamp(o.hp / o.maxHp, 0, 1) : 0, right: q.t < 1e4 ? Math.ceil(q.t) + ' s' : '' }; };
const raid = () => { const a = S.big?.attack; if (!a) return null; const n = a.reg ? regName(a.reg) : 'your castle'; return a.on ? { t: `Defend ${n}: kill the captain`, f: a.cap ? 1 - clamp(a.cap.hp / a.cap.maxHp, 0, 1) : 0, right: '' } : { t: `Defend ${n}`, f: 1 - a.t / 120, right: Math.ceil(a.t) + ' s' }; };
const qbar = (o, cls = '') => { const d = el('div', 'q ' + cls + (o.done ? ' ok' : '')), b = el('i'); b.style.setProperty('--f', clamp(o.f, 0, 1)); d.append(el('span', '', o.t), el('b', '', o.done ? 'Done' : o.right ?? (o.of ? `${o.n}/${o.of}` : Math.round(o.f * 100) + '%')), b); return d; };
let trackKey = '';
function track() {
  const q = quest(), i = q.steps.findIndex(s => !s.done), s = q.steps[i < 0 ? q.steps.length - 1 : i], a = raid(), x = sideQuest(), D = S.dragon, m = q.at ? Math.round(Math.hypot(q.at.x - D.x, q.at.z - D.z) / 10) * 10 : 0, free = S.big ? Math.min(5, S.big.free()) : 0;
  const key = JSON.stringify([q.title, i, s.t, s.n, Math.round(s.f * 100), a && [a.t, a.right, Math.round(a.f * 50)], x && [x.t, x.right, Math.round(x.f * 50)], m, free]); if (key === trackKey) return q; trackKey = key;
  const h = el('header'); h.append(el('b', '', q.title), (() => { const t = el('span'); t.append(el('u', 'stp', `Step ${(i < 0 ? q.steps.length - 1 : i) + 1} of ${q.steps.length}` + (m > 40 ? ' · ' : '')), m > 40 ? m + ' m' : ''); return t; })()); const l = [h, qbar(s)]; if (a) l.push(qbar(a, 'bad')); if (x) l.push(qbar(x, 'side'));
  if (S.big && !S.big.open()) { const p = el('div', 'pips'); p.append(el('span', '', 'Lands freed')); for (let k = 0; k < 5; k++) p.append(el('u', k < free ? 'on' : '')); l.push(p); }
  $('track').replaceChildren(...l); $('track').setAttribute('aria-label', `Quest: ${q.title}. ${s.t}. Open the quest log`); return q;
}
const uName = u => u.lord !== undefined ? REGT[S.big.regs[u.lord].k][1] : u.duel ? DUELN() : u.teach ? 'Drill Captain' : u.treasure ? UNITT[u.type] : u.chief >= 0 ? CHIEF(u.chief) : u.rank > 1 ? foeName(u) : UNITT[u.type];
const wild = () => S.units.filter(u => (u.type === 'troll' || u.type === 'wyvern' || u.chief >= 0 || u.rank) && u.hp > 0 && !u.gone && S.foe(u) && Math.hypot(u.x - S.dragon.x, u.z - S.dragon.z) < (u.lord !== undefined || u.duel ? 60 : u.rank === 1 ? 22 : 36)).sort((a, b) => rankOf(b) - rankOf(a))[0];
const rankOf = u => u.lord !== undefined || u.duel ? 9 : u.chief >= 0 ? 5 : u.rank || 3;
const alarmText = a => a.kind === 'region' ? regName(a.reg) + ' is under attack!' : a.kind === 'castle' ? 'Your castle is under attack!' : 'Your ' + ['left', 'middle', 'right'][a.l ?? a.lane] + (a.kind === 'fort' ? ' fort is about to fall!' : ' tower is about to fall!');
const bossName = () => S.flip && S.rival?.kind === 'shadow' ? 'The Dragon of Nordvall' : REALM[S.node][1];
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
// närmaste ägg: ett du har tappat, annars närmaste kista med en vyvern
const eggAt = () => S.egg ? S.egg.held ? null : S.egg : S.kin.length > 2 ? null : S.quest?.kind === 'egg' ? null : closest(S.pois.filter(p => p.guard === 'wyvern' && !p.taken));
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
  egg(x) { x.beginPath(); x.ellipse(0, 1, 6, 8, 0, 0, 7); x.strokeStyle = INK; x.lineWidth = 4; x.stroke(); x.fillStyle = '#ff7ad0'; x.fill(); x.fillStyle = INK; for (const [a, b, r] of [[-2, -1, 1.5], [2, 1.5, 1.7], [-1, 4.5, 1.2]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } },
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
  const egg = eggAt(); for (const p of S.pois) if (p.found && p.kind === 'chest' && !p.taken && p !== egg) put(p, MARK.chest, '#ffe270'); if (egg) edge(egg, 8, '#ff7ad0', MARK.egg);
  for (const b of S.buildings) if (b.kind === 'lair') { if (seen(b)) put(b, MARK.lair, b.hp > 0 ? '#ff8a1f' : '#77858c'); } else if (b.hp > 0 && b.kind !== 'house') { if (MARK[b.kind]) { if (seen(b) || b.kind !== 'tower') put(b, MARK[b.kind], col(b.side)); } else if (b.kind === 'camp' || b.kind === 'roost') { if (seen(b)) put(b, MARK.camp, '#c9484a'); } else if (seen(b) || b.lane === W.here || b.lane === W.target) put(b, MARK.site, '#ff7a4a'); }
  NESTS.forEach((n, i) => { if (seen(n) || S.nests[i]) put(n, MARK.nest, S.nests[i] ? '#ffd23f' : '#8a97a0'); });
  for (const u of S.units) if (u.type === 'hunter' && !u.loot && !(u.chief >= 0)) put(u, MARK.hunter, '#ff8a1f');
  for (const u of S.units) if (u.rank > 1 && u.hp > 0 && !u.gone && S.foe(u)) put(u, MARK.elite, u.lord !== undefined || u.duel ? '#7dffb0' : '#ff5a3c'); for (const g of S.drops) if (g.it.r) put(g, MARK.drop, RARC[g.it.r]);
  if (all) { x.textAlign = 'center'; x.font = `700 ${w < 270 ? 13 : 15}px "Alegreya Sans", sans-serif`; x.lineJoin = 'round'; const name = (o, t, dy) => { const m = x.measureText(t).width / 2 + 5, a = clamp(X(o.x), m, w - m), b = Y(o.z) + dy; x.strokeStyle = INK; x.lineWidth = 4; x.strokeText(t, a, b); x.fillStyle = '#ffe9c4'; x.fillText(t, a, b); };
    const cap = s => s[0].toUpperCase() + s.slice(1); if (W) W.regs.filter(r => w > 260 || r === targetReg()).forEach(r => name(r, regName(r.i).replace(/^The /, ''), r.i % 8 ? 20 : 25)); else S.castle.forEach((c, i) => name(c, cap(names()[i]), 23)); if (seen(S.lair)) name(S.lair, 'Hunters\' camp', 21); if (!W) name(NESTS[0], 'The nest', 21); if (W && targetReg()) { const t = targetReg(); x.save(); x.translate(X(t.x), Y(t.z)); x.strokeStyle = '#fff27a'; x.lineWidth = 3; x.setLineDash([7, 5]); x.beginPath(); x.arc(0, 0, 17, 0, 7); x.stroke(); x.restore(); } if (S.rival && !S.rival.under) name(S.rival, bossName(), 24); }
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
  camp(x, c) { MARK.poly(x, [[0, -7], [7, 6], [-7, 6]], c, 1.8); },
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
  // kartan och listan får exakt den yta som finns, så att stängknappen alltid syns
  const c = getComputedStyle($('chart')), W = innerWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - 6, H = innerHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom), side = innerWidth > 600;
  const room = side ? [W - 330, H - 6] : [W, H - (S.big ? 446 + (raid() ? 30 : 0) + (S.quest ? 30 : 0) : 270)], k = Math.max(.12, Math.min(room[0] / HALF_X, room[1] / HALF_Z)), w = Math.round(HALF_X * k), h = Math.round(HALF_Z * k); big.style.width = w + 'px'; big.style.height = h + 'px'; big.style.boxSizing = 'content-box'; $('cside').style.maxHeight = Math.floor(side ? H : H - h - 16) + 'px'; paint(fit(big, w, h), w, h, true);
}
function chart() {
  go('chart'); $('keys').replaceChildren(...(S.big ? [regInfo()] : []), ...(S.big ? [
    ['Nest', MARK.nest], ['Fort', MARK.fort, col(1)], ['Objective', MARK.site, '#ff7a4a'], ['Enemy camp', MARK.camp, '#c9484a'], ['Champion', MARK.elite, '#ff5a3c'], ...(eggAt() ? [['Dragon egg', MARK.egg]] : []), ['Treasure chest', MARK.chest, '#ffe270'], ['Shrine', MARK.shrine, '#7fe6f5'],
  ] : [
    ['You', (x, a, k) => { x.translate(0, -11); MARK.you(x, a, k); }, 0, .85], ['Nest', MARK.nest], ['Tower', MARK.tower, col(1)], ['Fort', MARK.fort, col(1)], ['Village', MARK.village, col(1)], ...(eggAt() ? [['Dragon egg', MARK.egg]] : []), ['Treasure chest', MARK.chest, '#ffe270'], ['Shrine', MARK.shrine, '#7fe6f5'],
    ['Hunters\' camp', MARK.lair, '#ff8a1f'], ['Dragon hunter', MARK.hunter, '#ff8a1f', 1.2], ['Quest', MARK.quest], ['Losing ground', MARK.alarm, false], ['About to fall', MARK.alarm, true],
  ]).map(([t, f, ...a]) => { const d = el('div'), c = document.createElement('canvas'); d.append(c, el('span', '', t)); const x = fit(c, 26, 26); x.translate(13, 13); f(x, ...a); return d; })); drawChart(); fitKeys();
}
// teckenförklaringen får bara vara med när allt annat ryms
function fitKeys() { const k = $('keys'), l = [...k.children].filter(e => !e.classList.contains('reg')); for (const e of l) e.style.display = ''; if (S.big && k.scrollHeight > k.clientHeight + 1) for (const e of l) e.style.display = 'none'; }
// uppdragsloggen: rikets mål, landskapet du valt steg för steg och alla landskap i en lista
function regInfo() {
  const W = S.big, t = W.regs[W.target], r = t.state === 3 && !W.look ? targetReg() : W.look ? W.regs[W.look] : t, d = el('div', 'reg' + (S.big.attack && S.quest ? ' busy' : '')), [k, v] = r.def.boon || [], a = raid(), x = sideQuest();
  const goal = W.open() ? 'Storm ' + regName(8) : 'Free five lands, then storm ' + regName(8); d.append(el('b', 'main', goal), qbar({ t: 'Lands freed', n: Math.min(5, W.free()), of: 5, f: W.free() / 5, done: W.open() })); if (a) d.append(qbar(a, 'bad')); if (x) d.append(qbar(x, 'side'));
  d.append(el('b', '', regName(r.i) + (r.state === 3 ? ' is free' : ', level ' + Math.max(r.lvl, r.base))));
  if (r.state === 3 && r.i) { const w = el('em', '', GIFT[r.k][0]); w.append(el('span', 'gd', ': ' + GIFT[r.k][1])); d.append(w); } if (r.state === 3) d.append(el('span', '', r.guard ? `Garrison of ${r.guard} standing guard.` : 'No garrison. Send reinforcements from your nest.'));
  else { d.append(...W.steps(r).map(s => qbar({ ...s, t: stepText(r, s) }))); if (k) { const w = el('em', '', `Reward: ${GIFT[r.k][0]}, ${affix(k, v)}`); w.append(el('span', 'gd', '. ' + GIFT[r.k][1])); d.append(w); } }
  if (r.camps?.length && r.i < 8) { const n = r.camps.filter(b => b.hp <= 0).length; d.append(qbar({ t: 'Optional: ' + REGT[r.k][4].toLowerCase(), n, of: r.camps.length, f: n / r.camps.length, done: n === r.camps.length }, 'side opt')); }
  const l = el('div', 'lands'); for (const q of W.regs) if (q.i && q.i < 8) { const b = el('button', (q.i === r.i ? 'on ' : '') + (q.state === 3 ? 'free' : '')); b.id = 'land-' + q.i; b.append(el('span', '', regName(q.i).replace(/^The /, '')), el('small', '', q.state === 3 ? 'Free' : 'Lv ' + Math.max(q.lvl, q.base))); b.onclick = () => pickLand(q.i); l.append(b); } d.append(l); return d;
}
function pickLand(i) { const W = S.big; W.look = i; if (W.regs[i].state < 3 && (i < 8 || W.open())) W.target = i; chart(); }
big.addEventListener('click', e => { if (!S.big) return go('play'); const b = big.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width - .5) * HALF_X * 2, z = ((e.clientY - b.top) / b.height - .5) * HALF_Z * 2, r = S.big.regs.reduce((a, c) => Math.hypot(c.x - x, c.z - z) < Math.hypot(a.x - x, a.z - z) ? c : a); if (r.i) pickLand(r.i); });
mc.addEventListener('click', () => { if (mode === 'play') { if (S.big) S.big.look = 0; chart(); } }); $('track').onclick = () => mc.click(); $('track').addEventListener('pointerdown', e => e.stopPropagation()); mc.addEventListener('pointerdown', e => e.stopPropagation());
$('shut').onclick = () => go('play');

// ---- gränssnitt ----
let mapT = 0, trackT = 0, aim = null;
// hjälpdrakarna: nivån i mitten, hälsan i ringen och nedräkning när de vilar
let kinPips = []; function kinHud() {
  const box = $('kinhud'), n = S.brood.length; if (kinPips.length !== n) { kinPips = S.brood.map(() => ({ e: el('div', 'kp') })); box.replaceChildren(...kinPips.map(q => q.e)); document.body.classList.toggle('kin', n > 0); }
  S.brood.forEach((b, i) => { const q = kinPips[i], out = b.out > 0, p = out ? 1 - b.out / 60 : clamp(b.hp / S.kinA.stat(b.k).hp, 0, 1), l = kinLevel(b.k), t = out ? Math.ceil(b.out) : l, c = out ? ' out' : p < .35 ? ' low' : '', f = Math.round(p * 50) / 50, sig = t + c + f; if (q.sig === sig) return; q.sig = sig; q.e.className = 'kp' + c; q.e.style.setProperty('--p', f); q.e.textContent = t; q.e.setAttribute('aria-label', `${b.k.name}, ` + (out ? `resting, back in ${t} seconds` : `level ${l}, health ${Math.round(p * 100)}%`)); if (q.l && l > q.l) q.e.animate?.([{ transform: 'scale(1.7)' }, { transform: 'none' }], 600); q.l = l; });
}
function hud(dt) {
  kinHud(); const D = S.dragon; width('hp', D.hp / D.maxHp); width('xp', D.level >= MAX_LEVEL ? 1 : D.xp / S.xpNeed()); text('lvl', D.level); set('hpbox', D.hp < D.maxHp * .3, (e, v) => e.classList.toggle('low', v));
  text('hpn', `${Math.ceil(D.hp)} / ${D.maxHp}`); text('dps', 'Fire dmg ' + Math.round(D.power) + '/s'); hide('now', D.dps < 3); text('now', 'Hitting for ' + Math.round(D.dps) + '/s'); hide('lives', !S.both); text('lives', 'Lives ' + S.lives); text('gold', D.gold); hide('goldbox', !D.gold); text('hoard', D.hoard);
  $('fire').style.setProperty('--p', D.breath / 100); set('fire', D.tired, (e, v) => e.classList.toggle('tired', v));
  $('dive').style.setProperty('--p', clamp(1 - D.diveCd / D.diveMax, 0, 1)); text('grabt', D.held ? 'Throw' : 'Grab'); hide('power', !D.path); $('power').style.setProperty('--p', clamp(1 - D.powCd / D.powMax, 0, 1)); const site = D.site > 0 && !S.nests[D.site]; hide('open', !((D.atNest || site) && D.y < 26) || mode !== 'play'); text('opent', site ? `Build ${NESTS[D.site].cost}` : 'Nest'); $('open').setAttribute('aria-label', site ? `Build a nest for ${NESTS[D.site].cost} gold` : 'Open the nest'); hide('buff', !S.buff); if (S.buff) text('buff', `${BUFF(S.buff.k)} ${Math.ceil(S.buff.t)} s`); hide('roar', !D.ups.roar); if (D.ups.roar) $('roar').style.setProperty('--p', clamp(1 - D.roarCd / (14 - D.ups.roar * 2), 0, 1));
  if ((trackT -= dt) < 0 || !aim) { trackT = .25; aim = track(); } const [g, ha0] = hint(), at = ha0 || (raid()?.right && S.big.attack.t < 45 ? S.big.regs[S.big.attack.reg] : S.big?.attack?.on ? S.big.attack : aim.at), msg = noteT > 0 ? note : g; noteT -= dt; S.mark = aim.at; hide('goal', !msg); text('goal', msg);
  hide('gearb', !D.bag.length && !Object.keys(D.gear).length); { const n = D.bag.filter(S.better).length; hide('gearn', !n); text('gearn', n); } toasts(dt);
  const w0 = wild(), f = S.rival || w0 || (S.focus?.hp > 0 && S.focus.kind !== 'house' && Math.hypot(S.focus.x - D.x, S.focus.z - D.z) < 40 ? S.focus : null); hide('foe', !f);
  { const w = f?.wind > 0 ? f.red ? 'red' : 'gold' : f?.daze > 0 ? 'daze' : '', can = w === 'gold' && D.diveCd <= 0 && Math.hypot(f.x - D.x, f.z - D.z) < D.vmax * 1.7; set('foetell', w, (e, v) => $('foe').dataset.w = v); set('divetell', can, (e, v) => $('dive').classList.toggle('now', v)); }
  if (f) { text('foename', (f === S.rival ? bossName() + (f.under ? ' (submerged)' : '') : f === w0 ? uName(f) + (f.lvl ? ' · Lv ' + f.lvl : '') : f.kind === 'lair' ? 'Hunters\' Camp' : f.kind === 'fort' ? 'Fort' : f.kind === 'tower' ? 'Watchtower' : SITET[f.kind] ? SITET[f.kind] : S.big && f.kind === 'castle' && !S.big.ward(f) ? 'The castle' : S.rivalDead || !f.side ? 'The castle' : 'The castle is shielded')); width('foehp', f.hp / f.maxHp); { const l = f.wind > 0 ? [f.red ? 'Get clear!' : 'Dive now!'] : f.daze > 0 ? ['Staggered: double damage'] : [GRIP[f.kind] && !(f.crack > 0) ? GRIP[f.kind] : f.crack > 0 ? 'Cracked open: burn it!' : f.teach ? 'Too tough for fire. Dive into the gold ring!' : f.shell ? 'Rock-hard. Throw a boulder at him!' : '', f.treasure ? f.type === 'wyvern' && wyvEgg() ? 'Optional: guards a dragon egg' : 'Optional: guards a treasure chest' : f.lord !== undefined || f.duel || f === S.rival ? 'Quest target' : '', (f.mut || []).map(m => MUTT[m]).join(', ')].filter(Boolean); hide('foemut', !l.length); if (l.length) text('foemut', l.join(' · ')); set('foeopt', !!f.treasure, (e, v) => $('foe').classList.toggle('opt', v)); } set('foe', f.rank || 0, (e, v) => e.dataset.r = v); }
  let show = false; if (at) { const p = view.project(at.x, S.terrain.height(at.x, at.z) + 2, at.z), w = innerWidth, h = innerHeight; if (p.back || p.x < 0 || p.x > w || p.y < 0 || p.y > h) { let dx = at.x - D.x, dy = at.z - D.z; const k = Math.min((w / 2 - 34) / Math.max(1e-3, Math.abs(dx)), (h / 2 - 96) / Math.max(1e-3, Math.abs(dy))); show = true; $('arrow').style.transform = `translate(${w / 2 + dx * k}px,${h / 2 + dy * k}px) rotate(${Math.atan2(dx, -dy)}rad)`; } } hide('arrow', !show); hunt();
  if ((mapT -= dt) < 0) { mapT = .1; drawMap(); }
}
// det du nyss plockat upp: ett kort i taget med egenskaper och skillnaden mot det du bär
let loots = []; const lootMsg = (t, r) => { const e = el('div', 'r' + r, t); $('loot').append(e); loots.push({ e, t: 3.5 }); if (loots.length > 3) loots.shift().e.remove(); };
let finds = [], findT = 0; const UNIT = { fire: '/s', guard: '%', speed: ' m/s', reach: ' m', breath: ' s', cool: '%', leech: '%', gold: '%', xp: '%', luck: '%' };
const diffs = it => { const a = S.stats(), b = S.stats(it); return Object.keys(STATT).filter(k => a[k] !== b[k]).map(k => ({ k, was: a[k], now: b[k], d: +(b[k] - a[k]).toFixed(1) })); };
const diffRow = q => { const d = el('div', 'df ' + (q.d > 0 ? 'up' : 'dn')); d.append(el('span', '', STATT[q.k]), el('b', '', `${q.d > 0 ? '+' : '−'}${Math.abs(q.d)}${UNIT[q.k] || ''}`)); return d; };
const swapPower = it => { const o = S.dragon.gear[it.s], l = []; if (it.p && it.p !== o?.p) l.push(el('div', 'pw', 'Gain: ' + RELT[it.p][1])); if (o?.p && o.p !== it.p) l.push(el('div', 'pw dn', 'Lose: ' + RELT[o.p][1])); return l; };
function drawFind() {
  finds = finds.filter(it => S.dragon.bag.includes(it)); const it = finds[0], f = $('find'); f.hidden = !it; document.body.classList.toggle('found', !!it); if (!it) return; findT = 14; f.className = 'r' + it.r;
  const old = S.dragon.gear[it.s], h = el('header'), t = el('div'), row = el('div', 'fr'), i = () => S.dragon.bag.indexOf(it), done = () => { finds.shift(); events(); keep(); drawFind(); }, btn = (id, t, fn, c) => { const b = el('button', c || '', t); b.id = id; b.onclick = fn; b.addEventListener('pointerdown', e => e.stopPropagation()); return b; };
  t.append(el('b', '', itemName(it)), el('small', '', `${RARITY[it.r]} ${SLOTT[it.s].toLowerCase()} · Lv ${it.l}` + (finds.length > 1 ? ` · ${finds.length - 1} more` : ''))); h.append(gear(it.s), t); const l = diffs(it); row.append(btn('fwear', old ? 'Swap' : 'Equip', () => { S.equip(i()); done(); }, 'yes'), btn('fkeep', 'Keep', done), btn('fmelt', `Melt +${S.scrap(it)}`, () => { S.melt(i()); done(); }));
  const u = el('u'); f.replaceChildren(h, el('small', 'vs', old ? 'Compared to your ' + itemName(old) : 'Nothing equipped here yet'), ...(l.length ? l.sort((a, b) => b.d - a.d).slice(0, 5).map(diffRow) : [el('div', 'df', 'No change')]), ...swapPower(it), row, u);
}
function toasts(dt) { loots = loots.filter(l => (l.t -= dt) > 0 || (l.e.remove(), false)); if (finds.length) { if ((findT -= dt) < 0) { finds.shift(); drawFind(); } $('find').style.setProperty('--left', clamp(findT / 14, 0, 1)); } }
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
  guardian: 'M12 1 3 4v8q0 7 9 11 9-4 9-11V4zm0 4 5 2v5q0 4-5 7z', hunter: 'M3 2q10 3 12 13l5-3q-1 7-8 11-7-4-8-11l5 3Q9 7 3 2zM19 1l3 5-5 1z', mystic: 'M12 1l2.500 7L22 11l-7.500 3L12 23l-2.500-9L2 11l7.500-3zM19 1l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
  heat: 'M12 1q1 5 5 8 4 4 4 8a9 7 0 0 1-18 0q0-5 4-9 0 3 2 4Q13 8 12 1zm0 12q-4 4-4 6a4 3 0 0 0 8 0q0-3-4-6z', wide: 'M12 21 3 6m9 15V3m0 18 9-15M3 6q1-3 4-3m14 3q-1-3-4-3', reach: 'M2 12h18m-6-7 7 7-7 7M2 7h7m-7 10h7',
  lungs: 'M11 2h2v7l2 2q0-5 3-5 5 3 5 13 0 4-4 3-5-1-5-5v-3l-2-2-2 2v3q0 4-5 5-4 1-4-3Q1 9 6 6q3 0 3 5l2-2z', scale: 'M12 1l5 5-5 6-5-6zM6 8l5 5-5 6-5-6zm12 0 5 5-5 6-5-6zm-6 6 5 5-5 4-5-4z', wings: 'M1 4q12-3 22 2-5 0-7 3 2 1 3 4-4-1-6 1 1 2 0 5-3-4-6-3-1-7-6-12z',
  jaws: 'M1 9q11-10 22 0l-3 1-1 4-2-4-2 5-2-5h-2l-2 5-2-5-2 4-1-4zM3 16l2 2 2-3 2 4 3-4 3 4 2-4 2 3 2-2q-9 11-18 0z', roar: 'M3 8v8l5-2V10zM12 8q3 4 0 8m4-11q5 7 0 14m4-17q7 10 0 20', storm: 'M14 1 4 14h7l-3 9 12-14h-7z', frost: 'M12 1v22M2.500 6.500l19 11m0-11-19 11M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4m15 5-4-1 1-4M3 14l4 1-1 4m15-5-4 1 1 4',
  magma: 'M9 9h6l7 13H2zM11 1h2v6h-2zM5 3l3 4-1 1-4-4zm14 0-3 4 1 1 4-4zM11 11l-2 5 2 1-1 4 5-5-2-1 1-4z', tyrant: 'M2 6l5 5 5-9 5 9 5-5-2 12H4zm2 14h16v3H4z', thunder: 'M6 12a5 5 0 0 1 0-9 7 7 0 0 1 12 0 5 5 0 0 1 1 9h-4l1-4-7 4zM13 10l-6 7h4l-2 6 8-8h-4z', gale: 'M2 9h13a3.500 3.500 0 1 0-3-5M2 14h17a3 3 0 1 1-3 4M4 19h7', winter: 'M12 2v20M3 7l18 10m0-10L3 17M12 7l4 2.500v5L12 17l-4-2.500v-5z', glacier: 'M12 1l4 7-1 14H9L8 8zM4 9l3 4v9H2l-1-7zm16 0-3 4v9h5l1-7z',
  crown: 'M2 20h20v3H2zM2 5l5 6 5-10 5 10 5-6-2 13H4z', heart: 'M12 23Q1 14 1 8q0-6 5.500-6Q10 2 12 6q2-4 5.500-4Q23 2 23 8q0 6-11 15zm0-6q4-3 2-8-1 3-3 3 0-2-1-3-3 5 2 8z', amulet: 'M4 1h3q0 9 5 9t5-9h3q0 10-6 12l3 5-5 6-5-6 3-5Q4 11 4 1z', claw: 'M4 2q5 7 3 20-6-9-3-20zm7-1q5 8 2 22-5-10-2-22zm7 1q5 9 0 20-3-10 0-20z', tail: 'M2 3q12 0 13 9 1 6 6 6l-3 5q-8-1-8-9Q10 7 2 7zM22 11l1 6-5-2z', travel: 'M12 1l4 6h-3v4h4V8l6 4-6 4v-3h-4v4h3l-4 6-4-6h3v-4H7v3l-6-4 6-4v3h4V7H8z',
  egg: 'M12 1c5 0 8 8 8 13a8 8 0 0 1-16 0C4 9 7 1 12 1zm-4 9 3 3-2 3 4 4-1-4 3-3-4-3 1-3z', hearth: 'M12 1q1 5 5 8 5 7-1 11 1-4-3-7-1 3-3 4-2 1-1 3-6-3-4-9 1-3 4-5 0 2 1 3Q13 6 12 1zM2 20h20v3H2z', armor: 'M7 1q5 4 10 0l5 3-2 6h-1v8q-3 4-7 6-4-2-7-6V9H4L2 4zm4 6v13l1 1 1-1V7zM7 11h2v2H7zm8 0h2v2h-2z', rite: 'M3 9h18q0 7-7 8v3h4v3H6v-3h4v-3Q3 16 3 9zm9-9q4 4 4 5a2 2 0 0 1-8 0q0-1 4-5z', troops: 'M5 2h15l-4 5 4 5H7v11H4V2z', repair: 'M4 2h9l5 4-3 3-3-2-1 1 10 11-3 3L8 10 6 12 2 8z',
  ember: 'M12 22 2 11q-1-8 5-8 4 0 5 4 1-4 5-4 6 0 5 8zm0-5q4-3 2-7-1 2-2 2 0-3-2-4 0 3-2 5-1 3 2 4z', gold: 'M12 1q8 10 8 15a8 8 0 0 1-16 0Q4 11 12 1zm0 9-4 6 4 5 4-5z', fang: 'M3 2h7q1 12-2 20Q2 14 3 2zm11 0h7q1 12-5 20-3-8-2-20z', feather: 'M22 2Q8 2 5 16l-3 6 2 1 3-5Q20 17 22 2zM8 15q3-6 9-9-6 5-9 9z', titan: 'M12 1l9 4v8q-2 7-9 10-7-3-9-10V5zm0 4L7 7v5q1 5 5 7z', hunger: 'M1 9q11-10 22 0l-3 1-1 4-2-4-2 5-2-5h-2l-2 5-2-5-2 4-1-4zM3 16l2 2 2-3 2 4 3-4 3 4 2-4 2 3 2-2q-9 11-18 0z', horn: 'M22 3q1 15-12 17-6 1-8-4l3-2q2 3 6 1 7-3 7-12zM2 18l3 4-3 1z', cutter: 'M3 3h7v3H6v5H3zm11 0h7v8h-3V6h-4zM3 13h3v5h4v3H3zm15 0h3v8h-7v-3h4zM8 11l8-2-4 7z', moon: 'M16 1A11 11 0 1 0 22 17 9 9 0 0 1 16 1zm2 6 1 3 3 1-3 1-1 3-1-3-3-1 3-1z', greed: 'M12 1a11 5 0 1 0 0 10 11 5 0 0 0 0-10zM1 9q11 7 22 0v4q-11 7-22 0zm0 7q11 7 22 0v3q-11 7-22 0z', glass: 'M12 4q8 0 11 8-3 8-11 8T1 12q3-8 11-8zm0 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm-1 1h2v8h-2z', clock: 'M4 1h16v3h-2q0 5-4 8 4 3 4 8h2v3H4v-3h2q0-5 4-8-4-3-4-8H4zm5 18h6q-1-3-3-4-2 1-3 4z', bane: 'M20 1l3 3L11 16l3 3-2 2-4-4-4 5-2-2 5-4-4-4 2-2 3 3z', thorn: 'M12 1l2 7 6-4-4 6 7 2-7 2 4 6-6-4-2 7-2-7-6 4 4-6-7-2 7-2-4-6 6 4z',
};
ICON.wing = ICON.wings; const gear = s => { const g = el('span', 'gpic'); g.style.backgroundPosition = SLOTS.indexOf(s) * 20 + '% 0'; g.setAttribute('aria-hidden', 'true'); return g; };
const icon = k => { const n = 'http://www.w3.org/2000/svg', v = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[k]); p.setAttribute('fill-rule', 'evenodd'); v.append(p); return v; };
let tab = 'shop', relSel = null, itSel = null;
function shop(at) {
  const D = S.dragon, inNest = D.atNest; if (inNest) learn('shop'); if (mode !== 'nest') { go('nest'); tab = at || 'shop'; relSel = itSel = null; } if (!inNest && (tab === 'shop' || tab === 'trip' || tab === 'kin')) tab = 'gear'; $('tab-kin').hidden = !inNest || !S.kin.length; $('kinbox').hidden = tab !== 'kin'; if (tab === 'kin') kinTab(); kinView(tab === 'kin');
  $('hoardn').textContent = S.dragon.hoard; $('hoardt').textContent = '+10 health per 100 gold'; $('tab-bag').textContent = 'Relics'; $('tab-gear').textContent = 'Gear'; $('tab-trip').textContent = 'Travel'; $('dent').textContent = inNest ? 'Your Nest' : 'Gear'; $('leave').textContent = inNest ? 'Take Off' : 'Resume'; $('tab-shop').hidden = !inNest; $('tab-trip').hidden = !inNest || S.nests.filter(Boolean).length < 2; $('gearbox').hidden = tab !== 'gear'; $('trip').hidden = tab !== 'trip'; gearTab(); tripTab();
  for (const k of ['shop', 'kin', 'gear', 'bag', 'trip']) { $('tab-' + k).setAttribute('aria-selected', k === tab); $('tab-' + k).onclick = () => { tab = k; shop(); }; } $('shop').hidden = tab !== 'shop'; $('bagbox').hidden = tab !== 'bag';
  $('shop').replaceChildren(...S.shop().map(o => { const [n, t0] = SHOPT[o.id], t = S.big && o.id === 'troops' ? 'A garrison in every free land.' : t0, b = el('button', 'ware'); b.id = 'buy-' + o.id; b.append(icon(o.id), el('b', '', n), el('i', '', o.full ? 'Done' : o.cost), el('span', '', t)); if (o.max < 9) { const e = el('em'); for (let i = 0; i < o.max; i++) e.append(el('u', i < o.have ? 'f' : '')); b.append(e); } b.setAttribute('aria-label', `${n}. ${t} ${o.full ? 'Done' : o.cost + ' gold'}${o.max < 9 ? `, ${o.have}/${o.max}` : ''}`); b.disabled = !o.ok; b.onclick = () => { if (S.buy(o.id)) { events(); keep(); shop(); } }; return b; }));
  relSel ??= S.worn[0] || S.relics[0] || null; const on = S.worn.includes(relSel), full = !on && S.worn.length > 2;
  $('bag').replaceChildren(...RELICS.map(id => { const own = S.relics.includes(id), w = S.worn.includes(id), b = el(own ? 'button' : 'div', 'relic' + (w ? ' on' : '') + (own ? '' : ' none') + (id === relSel ? ' pick' : '')); b.append(icon(id)); if (own) { b.id = 'relic-' + id; b.setAttribute('aria-label', RELT[id][0] + (w ? ', equipped' : '')); b.onclick = () => { relSel = id; shop(); }; } else b.setAttribute('aria-hidden', 'true'); return b; }));
  $('relname').textContent = relSel ? RELT[relSel][0] : 'No relics yet'; $('reltext').textContent = relSel ? RELT[relSel][1] : 'Dropped by bosses, trolls, wyverns and hunt leaders.';
  $('relwear').hidden = !relSel; $('relwear').disabled = full; $('relwear').textContent = on ? 'Take Off' : full ? 'All 3 slots full' : 'Equip'; $('relwear').onclick = () => { if (S.wear(relSel)) { keep(); shop(); } };
}
// utrustningen som en tabell: en kolumn per plats, det du bär överst och det i väskan under
function gearTab() {
  const D = S.dragon, col = s => D.bag.map((it, i) => ({ it, i })).filter(q => q.it.s === s).sort((a, b) => S.score(b.it) - S.score(a.it)), cols = SLOTS.map(col), rows = Math.max(1, ...cols.map(c => c.length));
  if (itSel === null || !(typeof itSel === 'number' ? D.bag[itSel] : D.gear[itSel])) { const gain = q => S.score(q) - S.score(D.gear[q.s]), i = D.bag.reduce((a, q, j) => a < 0 || gain(q) > gain(D.bag[a]) ? j : a, -1); itSel = i >= 0 ? i : SLOTS.find(s => D.gear[s]) ?? null; }
  const inBag = typeof itSel === 'number', it = inBag ? D.bag[itSel] : D.gear[itSel], old = inBag && it ? D.gear[it.s] : null, slot = it?.s;
  const cell = (it, id, s, on) => { const b = el(it ? 'button' : 'div', 'relic it' + (it ? ' r' + it.r : ' none') + (it && id === itSel ? ' pick' : '') + (on ? ' eq' : '') + (s === slot ? ' lane' : '')); if (it) b.append(gear(s)); else if (on) b.append(icon(s)); if (it) { b.id = 'it-' + id; b.setAttribute('aria-label', `${itemName(it)}, ${on ? 'equipped' : 'in bag'}`); b.onclick = () => { itSel = id; shop(); }; b.append(el('small', '', it.l)); if (!on && S.better(it)) b.append(el('i', 'up', '▲')); } return b; };
  $('worn').replaceChildren(el('h3', '', 'Equipped'), ...SLOTS.map(s => el('small', s === slot ? 'lane' : '', SLOTT[s])), ...SLOTS.map(s => cell(D.gear[s], s, s, 1)));
  const cells = []; for (let r = 0; r < rows; r++) for (const [n, s] of SLOTS.entries()) { const q = cols[n][r]; cells.push(cell(q?.it, q?.i, s)); } $('sack').replaceChildren(el('h3', '', D.bag.length ? 'In your bag' : 'Your bag is empty'), ...cells);
  const info = $('itinfo'); info.replaceChildren();
  if (it) {
    const a = el('div', 'r' + it.r); a.append(el('b', '', itemName(it)), el('small', '', `${RARITY[it.r]} ${SLOTT[it.s].toLowerCase()} · Lv ${it.l}`), ...it.a.map(([k, v]) => el('span', '', affix(k, v)))); if (it.p) a.append(el('span', 'pw', RELT[it.p][1])); info.append(a);
    const c = el('div', 'cmp'); if (inBag) { const l = diffs(it); c.append(el('small', '', old ? `If you swap out your ${itemName(old)}` : 'If you equip it'), ...(l.length ? l.sort((a, b) => b.d - a.d).map(q => { const d = diffRow(q); d.lastChild.textContent = `${q.was} → ${q.now}${UNIT[q.k] || ''}`; return d; }) : [el('span', '', 'No change')]), ...swapPower(it).filter(e => e.classList.contains('dn'))); } else c.append(el('small', 'tag', 'Equipped'), el('span', '', cols[SLOTS.indexOf(it.s)].length ? 'Tap an item below it to compare.' : 'Nothing else in your bag fits here.')); info.append(c);
  } else info.append(el('p', '', 'Kill monsters to find gear. The tougher they are, the better it gets.'));
  $('itwear').hidden = $('itmelt').hidden = !inBag || !it; $('itall').hidden = !D.bag.some(q => !S.better(q) && q.r < 3); if (it && inBag) { $('itwear').textContent = old ? 'Swap' : 'Equip'; $('itmelt').textContent = `Melt: +${S.scrap(it)} gold`; } $('itall').textContent = 'Melt Weaker';
  const done = () => { events(); keep(); shop(); }; $('itwear').onclick = () => { const s = it.s; if (S.equip(itSel)) { itSel = s; done(); } }; $('itmelt').onclick = () => { S.melt(itSel); itSel = null; done(); }; $('itall').onclick = () => { S.meltWorse(); itSel = null; done(); };
}
// hjälpdrakarna: välj en överst, se den i nästet och lägg guld på den
let kinSel = 0; function wyvEgg() { return S.kin.length < 3 && !S.egg; }
function kinTab() {
  const box = $('kinbox'), k = S.kin[kinSel] || S.kin[kinSel = 0]; box.replaceChildren(); if (!k) return; const s = stage(k), D = S.dragon, st = S.kinA.stat(k), lv = kinLevel(k), need = LEVELS[lv], from = LEVELS[lv - 1];
  const top = el('div'); top.id = 'kins'; for (const [i, q] of S.kin.entries()) { const b = el('button', '', q.name); b.id = 'kin-' + i; b.setAttribute('aria-pressed', i === kinSel); b.append(el('small', '', 'Lv ' + kinLevel(q) + ' · ' + (q.role ? ROLET[q.role][0] : STAGET[stage(q)]))); b.onclick = () => { kinSel = i; shop(); }; top.append(b); } box.append(top);
  const info = el('div'); info.id = 'kininfo'; info.append(el('b', '', 'Level ' + lv + ' ' + STAGET[s] + (k.role ? ', ' + ROLET[k.role][0] : '')));
  if (need) { const g = el('i', 'grow'), f = el('u'); f.style.width = clamp((k.xp - from) / (need - from), 0, 1) * 100 + '%'; g.append(f); info.append(g, el('small', '', `${Math.floor(k.xp - from)} / ${need - from} XP. ` + (s > 1 ? 'Levels up by fighting beside you.' : `Grows up at level ${s ? 12 : 5}.`))); } else info.append(el('small', '', 'Highest level'));
  info.append(el('span', '', k.role ? ROLET[k.role][s > 1 ? 2 : 1] : s ? 'Ready to choose a role.' : 'Chooses a role as a young drake.')); box.append(info);
  if (s && !k.role) { const b = el('button', 'go', 'Choose a Role'); b.id = 'kinrole'; b.onclick = () => roleCards(kinSel); info.append(b); }
  const grid = el('div'); grid.id = 'kinbuy'; const ware = (w, ic, name, val, have, max) => { const c = S.kinA.cost(kinSel, w), on = c === undefined, b = el('button', on ? 'done' : ''); b.id = 'kb-' + w; const sv = icon(ic); if (LINE.has(ic)) sv.setAttribute('class', 'line'); b.append(sv, el('b', '', name), el('small', '', val), el('i', '', on ? max ? 'Max' : 'Active' : c)); if (max) { const e = el('em'); for (let i = 0; i < max; i++) e.append(el('u', i < have ? 'f' : '')); b.append(e); } b.disabled = on || D.hoard < c; b.setAttribute('aria-label', `${name}, ${val}, ${on ? max ? 'maxed out' : 'active' : c + ' gold'}`); b.onclick = () => { if (S.kinA.buy(kinSel, w)) { events(); keep(); shop(); } }; grid.append(b); };
  ware('power', 'heat', 'Fire', Math.round(st.dps) + '/s', k.up.power, 5); ware('hp', 'scale', 'Health', st.hp, k.up.hp, 5); ware('speed', 'wings', 'Speed', Math.round(st.speed) + ' m/s', k.up.speed, 5); ware('armor', 'armor', 'Armor', ['None', 'Chest', 'Full'][k.armor], k.armor, 2);
  ware('fire', 'hearth', 'Flame', 'Burns'); ware('ice', 'frost', 'Ice', 'Slows'); ware('bolt', 'storm', 'Storm', 'Shocks'); box.append(grid);
}
const kinView = on => { const k = on && S.kin[kinSel], sig = k ? [kinSel, k.role, stage(k), k.el, k.armor].join() : ''; if (sig !== kinView.sig) { kinView.sig = sig; view.show(k ? { kin: k } : null); } };
function roleCards(i) {
  const k = S.kin[i], opened = performance.now(); kinSel = i; go('level'); kinView(1); audio.play('level'); $('cardtitle').textContent = k.name; $('cardsub').textContent = 'is a young drake now. Choose its role for good.'; $('cards').className = '';
  $('cards').replaceChildren(...ROLES.map((r, n) => { const b = el('button', 'card ' + r); b.style.setProperty('--i', n); b.append(icon(r), el('b', '', ROLET[r][0]), el('span', '', ROLET[r][1] + ' ' + ROLET[r][2])); b.onclick = () => { if (performance.now() - opened < 450 || $('cards').className) return; $('cards').className = 'done'; b.classList.add('won'); S.kinA.role(i, r); audio.play('pick'); kinView(1); view.event({ t: 'levelup' }); events(); keep(); setTimeout(() => { if (mode !== 'level') return; kinView(0); S.pending ? cards() : go('play'); }, 1300); }; return b; }));
}
function tripTab() { $('trip').replaceChildren(...NESTS.map((n, i) => { if (!S.nests[i]) return null; const here = Math.hypot(n.x - S.dragon.x, n.z - S.dragon.z) < 20, b = el('button', 'ware'), r = S.big?.regs[i], bad = S.big?.attack?.reg === i; b.id = 'trip-' + i; b.append(icon('travel'), el('b', '', r ? regName(i) : i ? `Nest ${i + 1}` : 'Home Nest'), el('span', '', here ? 'You are here' : bad ? 'Under attack!' : 'Fast travel here')); b.disabled = here; b.onclick = () => { if (S.travel(i)) { events(); go('play'); } }; return b; }).filter(Boolean)); }
$('gearb').onclick = () => { learn('gear'); shop('gear'); }; $('gearb').addEventListener('pointerdown', e => e.stopPropagation()); $('pgear').onclick = () => shop('gear');
function sheet() {
  const D = S.dragon, rows = [['Level', D.level], ['Health', `${Math.ceil(D.hp)} / ${D.maxHp}`], ['Fire damage', Math.round(D.power) + '/s'], ['Dive', S.biteDmg()], ['Range', Math.round(D.range) + ' m'], ['Speed', Math.round(D.vmax) + ' m/s'], ['Damage blocked', Math.round((1 - D.guard) * 100) + '%'], ['Brood', S.brood.length], ['Kills', S.kills], ['Hoard', D.hoard + ' gold']];
  $('sheet').replaceChildren(...rows.map(([a, b]) => { const d = el('div'); d.append(el('span', '', a), el('b', '', b)); return d; }));
  $('ups').textContent = [D.path, D.path2].filter(Boolean).map(k => CARD[k][0]).concat(Object.keys(D.ups).map(k => `${CARD[k][0]} ${D.ups[k]}`)).join(', ');
  $('kin').textContent = [D.traits.length && 'Inborn: ' + D.traits.map(k => TRAITT[k][0]).join(', '), S.worn.length && 'Relics: ' + S.worn.map(k => RELT[k][0]).join(', '), S.mods.length && 'Realm: ' + S.mods.map(k => MODT[k][0]).join(', ')].filter(Boolean).join('. '); $('pname').textContent = D.name || 'Paused';
}
// Kortens värden före och efter
const GAIN = () => ({ heat: ['fire', D => Math.round(D.power)], wide: ['width', D => Math.round(D.cone * 114.6), '°'], reach: ['reach', D => Math.round(D.range), ' m'], lungs: ['breath', D => +(100 / 27 * (1 + .35 * (D.ups.lungs || 0))).toFixed(1), ' s'], scale: ['health', D => D.maxHp], wings: ['speed', D => Math.round(D.vmax), ' m/s'], jaws: ['dive', () => S.biteDmg()], roar: ['reach', D => D.ups.roar ? 20 + 4 * D.ups.roar : 0, ' m'] });
const num = String;
function cards() {
  go('level'); const list = S.choices(), D = S.dragon; audio.play('level'); if (!list.length) { while (S.pending) S.choose(null); return go('play'); }
  const evo = !UPGRADES[list[0]], opened = performance.now(); $('cardtitle').textContent = evo ? 'Choose Your Path' : 'Level ' + (D.level - S.pending + 1);
  $('cardsub').textContent = evo ? 'You only get to choose once' : S.pending > 1 ? `${S.pending} choices left` : 'Pick an upgrade';
  $('cards').className = ''; view.event({ t: 'levelup' });
  $('cards').replaceChildren(...list.map((k, i) => {
    const [n, t] = CARD[k], b = el('button', 'card ' + k), r = D.ups[k] || 0, sv = icon(k === 'ember' ? 'hearth' : k); if (LINE.has(k)) sv.setAttribute('class', 'line'); b.style.setProperty('--i', i); b.append(sv, el('b', '', n), el('span', '', t));
    if (!evo) { const f = el('footer'), v = el('i'), m = el('em'), [name, get, unit = ''] = GAIN()[k], was = get(D), now = S.peek(k, () => get(D)); v.append(was ? `${name} ${num(was)} → ` : name + ' ', el('strong', '', num(now) + unit)); for (let q = 0; q < UPGRADES[k]; q++) m.append(el('u', q < r ? 'on' : q === r ? 'new' : '')); m.setAttribute('role', 'img'); m.setAttribute('aria-label', `Rank ${r + 1} of ${UPGRADES[k]}`); f.append(v, m); b.append(f); }
    b.onclick = () => { if (performance.now() - opened < 450 || $('cards').className) return; $('cards').className = 'done'; b.classList.add('won'); S.choose(k); audio.play('pick'); if (evo) audio.play('roar'); else view.event({ t: 'levelup' }); events(); keep(); setTimeout(() => { if (mode === 'level') S.pending ? cards() : go('play'); }, evo ? 1100 : 380); }; return b;
  }));
}
const keep = () => { if (!S.over) store(S.save()); };
function events() {
  for (const e of S.ev) {
    view.event(e); audio.play(e.t, e, S.dragon);
    if (e.t === 'windup' && !learned[e.red ? 'red' : 'gold']) say(e.red ? 'Red ring: you can\'t stop this one. Get clear!' : 'Gold ring: dive into it now to stagger it!', 3);
    if (e.t === 'stagger') { learn('gold'); say('Staggered! It takes double damage.', 2); } if (e.t === 'windup' && e.red) reds++ > 1 && learn('red');
    if (e.t === 'fire') learn('fire'); if (e.t === 'bite') learn('dive'); if (e.t === 'grab') learn('grab'); if (e.t === 'power') learn('power'); if (e.t === 'roar') learn('roar');
    if (S.big || e.t === 'item' || e.t === 'melt') bigEvents(e);
    if (e.t === 'rival') say(bossName() + ' is here!', 5); if (e.t === 'rivalDead' && !S.big) { say(bossName() + ' is dead. The castle is defenseless!', 5); keep(); }
    if (e.t === 'hunters') say(e.chief >= 0 ? CHIEF(e.chief) + ' is hunting you!' : 'The king calls his hunters!', 4);
    if (e.t === 'netted') say('Caught in a net! You\'re slowed.', 2); if (e.t === 'hooked') say('Harpooned! Dive to break free.', 3); if (e.t === 'snap') say('You broke free!', 1.6);
    if (e.t === 'chief') { say(CHIEF(e.chief) + ' is dead. Grab the gold!', 4); keep(); } if (e.t === 'huntEnd') say('The hunters lost your trail.', 2.5);
    if (e.t === 'buy' && e.id === 'armor') audio.play('forge');
    if (e.t === 'relic') { say(`Relic found: ${RELT[e.id][0]}. ${RELT[e.id][1]}` + (e.on ? '' : ' Swap relics in your nest.'), 6); keep(); } if (e.t === 'reborn') say('The Moon Egg shatters. You live!', 4); if (e.t === 'twin') say('It wasn\'t alone. Here comes the second one!', 5);
    if (e.t === 'raid') say('Thieves are after your hoard.', 3); if (e.t === 'loot') say(`A thief got away with ${e.n} gold. Catch it to earn it back, and then some!`, 4); if (e.t === 'gone') say('The thief escaped.', 2); if (e.t === 'back') { say(`${e.n} stolen gold is back in your hoard.`, 3); keep(); } if (e.t === 'saved') say('Got the thief! Grab your gold.', 3);
    if (e.t === 'lair') { say('The hunters\' camp is burning. They won\'t bother you for five minutes.', 5); keep(); } if (e.t === 'lairUp') say('The dragon hunters are back.', 3);
    if (e.t === 'hoard') { say(`${e.n} gold added to your hoard.`, 2.2); keep(); }
    if (e.t === 'collapse' && GRIP[e.kind] && !(S.dragon.dead)) { sites[e.kind] = (sites[e.kind] || 0) + 1; if (sites[e.kind] > 1) learn('g-' + e.kind); }
    if (e.t === 'collapse' && e.kind === 'tower') { say(e.side || S.both ? 'Watchtower down!' : 'You lost a tower!'); keep(); }
    if (e.t === 'nograb') say('Nothing to grab here.', 1.4); if (e.t === 'erupt') say('Eruption! Stay out of the red circles.', 3);
    if (e.t === 'quest') say({ caravan: 'Side quest: a friendly caravan is on the road. Keep it alive!', gold: 'Side quest: stop the gold wagon before it reaches the castle!', egg: 'Side quest: a village is hiding a dragon egg. Go get it!', bounty: `Side quest: there's a bounty on ${foeName(S.quest?.at || {})}.` }[e.kind], 5);
    if (e.t === 'questEnd') { say(!e.ok ? 'Side quest failed.' : e.kind === 'egg' && S.nest.egg < 4 && S.brood.length ? 'The egg has hatched. You have a new wyrmling!' : 'Side quest complete!', 4); audio.play(e.ok ? 'level' : 'nograb'); keep(); }
    if (e.t === 'alarm' && !S.big) say(alarmText(e), 4);
    if (e.t === 'capture') { const ok = e.side === 2 || e.side === 0 && !S.both; say(ok ? 'Fort captured!' : 'The enemy captured a fort.'); if (ok) keep(); }
    if (e.t === 'tribute') { say('The village surrenders and starts paying you gold.', 4); keep(); } if (e.t === 'income' && !S.big) say(`Your villages sent ${e.n} gold.`, 2.5);
    if (e.t === 'found') say(e.kind === 'chest' ? e.egg ? 'There\'s an egg here, and its mother.' : 'You found a treasure chest!' : 'You found an old shrine.'); if (e.t === 'guarded') say('Something is guarding this chest. Kill it first.', 2.5); if (e.t === 'chest') { say(e.egg ? 'There\'s a dragon egg in here! Bring it to your nest.' : 'It\'s open. Grab the gold!', e.egg ? 4 : 2.5); keep(); } if (e.t === 'hatch') { say(`The egg has hatched. Meet ${e.name}!`, 4); audio.play('level'); keep(); }
    if (e.t === 'shrine') say(BUFF(e.k), 3.5); if (e.t === 'miniboss') say(UNITT[e.unit] + ' slain!'); if (e.t === 'nest') { say('New nest built. You can heal and store gold here.', 4); keep(); }
    if (e.t === 'over') end();
  }
  S.ev.length = 0;
}
function bigEvents(e) {
  const n = e.reg !== undefined && S.big ? regName(e.reg) : '', r = S.big?.regs[e.reg];
  if (e.t === 'item') { finds.push(e.it); finds.sort((a, b) => b.r - a.r); if (finds.length > 4) finds.length = 4; drawFind(); keep(); }
  if (e.t === 'melt' && e.auto) lootMsg(`Bag full. Melted the weakest for ${e.n} gold`, 0);
  if (e.t === 'enter') say(r.state === 3 ? n : r.i === 8 && !S.big.open() ? `${n}. The castle is shielded until five lands are free.` : r === targetReg() && r.state === 0 ? `${n}. ${REGT[r.k][3]}` : `${n}, level ${e.lvl}`, r.state === 3 ? 2 : 5);
  if (e.t === 'site' && e.n) say(`${e.n} to go!`, 2.5); if (e.t === 'camp') { say(e.n ? `Camp destroyed. ${e.n} left in ${n}.` : `Every camp in ${n} is gone. Bonus loot!`, 3.5); keep(); } if (e.t === 'beacon') say(`Beacon lit, ${e.n} of ${e.of}. Get to the next one!`, 3.5); if (e.t === 'beaconOut') say('A beacon burned out!', 3);
  if (e.t === 'opened') { say('The fort is wide open. Burn it down!', 4); keep(); } if (e.t === 'lord') { say(REGT[r.k][1] + ' comes for you!', 4.5); audio.play('rival'); }
  if (e.t === 'kingrow') { say(e.stage > 1 ? `${e.name} is level 12 and fully grown!` : `${e.name} is level 5 and a young drake now!`, 4); audio.play('level'); } if (e.t === 'kinout') say(`${e.name} is hurt and heads home to rest.`, 3); if (e.t === 'kinback') say(`${e.name} is back.`, 2); if (e.t === 'kinblock') say('Your guardian took the hit!', 2); if (e.t === 'kinbuy') audio.play('forge'); if (e.t === 'taught') say('That\'s how you beat the big ones: wait for gold, then dive.', 5); if (e.t === 'crack') say(e.k === 'golem' ? 'His armor is cracked. Burn him now!' : 'The obelisk is cracked. Burn it now!', 2.5); if (e.t === 'mist') say('Mistform! Nothing can touch you for 3 seconds.', 3);
  if (e.t === 'freed') { say(e.first ? `${n} is free! New power: ${GIFT[r.k][0]}. ${GIFT[r.k][1]}` : n + ' is yours again!', 7); keep(); if (S.big.free() === 5 && e.first) setTimeout(() => say(`Five lands are free. The shield over ${regName(8)} is gone!`, 7), 7000); }
  if (e.t === 'attack') say(e.reg ? `Counterattack! An army is marching on ${n}.` : 'An army is marching on your castle!', 5); if (e.t === 'battle') say('They\'re here! Kill the captain and the rest will run.', 4);
  if (e.t === 'held') { say(e.guard ? `Your garrison held ${n}.` : (e.reg ? n : 'Your castle') + ' is safe!', 4.5); keep(); } if (e.t === 'lost') { say(`${n} has fallen. Burn its fort to take it back.` + (S.big.breach() ? ' Your castle is exposed!' : ''), 6); keep(); } if (e.t === 'homeHit') { say(`They broke through! Your castle is down to ${Math.round(e.f * 100)}%. Rebuild it from your nest.`, 6); keep(); }
  if (e.t === 'convoy') say('The wagons are rolling. Stay close!', 4); if (e.t === 'ambush') say('Ambush!', 2.5); if (e.t === 'convoyLost') say('You lost the wagons. More are on their way to the start of the road.', 5);
  if (e.t === 'woke') say('You woke a treasure guard. Fight it for ' + (wyvEgg() ? 'the egg' : 'the chest') + ', or fly on.', 3);
}
function end() {
  const win = S.over === 'win', D = S.dragon, base = S.keep(), all = win && Object.keys(REALMS).every(k => k === S.node || base.done.includes(k)), last = win && S.node === 'volcano';
  $('endtitle').textContent = win ? 'Victory!' : 'Defeat';
  $('endtext').textContent = (last ? 'The Ash Emperor is dead and the first fire is yours. Nobody remembers how the war began. Everyone will remember how it ended. ' : win ? `${REALM[S.node][0]} is yours now. ` : (S.both ? 'You\'re out of lives. ' : 'The enemy burned your castle to the ground. ') + 'You keep your level, gear and gold, so come back stronger. ') + (win && S.reward ? `Bonus for the hard conditions: ${S.reward} gold. ` : '') + `Level ${D.level}, ${S.kills} kills, ${D.hoard} gold, ${Math.max(1, Math.round(S.time / 60))} minutes.`;
  const nx = { ...base, node: null, done: win && !base.done.includes(S.node) ? [...base.done, S.node] : base.done }; if (last) { nx.loop++; nx.done = []; } store(nx); profile = nx;
  if (last) nx.world = newWorld(); if (last) store(nx);
  $('next').textContent = last ? 'Hatch an Heir' : 'Choose a Realm'; $('next').onclick = () => last ? hatch() : campaign(); $('stay').hidden = !last; $('stay').onclick = () => campaign(); setTimeout(() => go('end'), 1600); mode = 'ending';
}

// ---- kampanjkartan ----
const SPOT = { green: [25, 59], snow: [36, 23], desert: [57, 66], isles: [83, 73], volcano: [77, 33] }, EDGE = [['green', 'snow'], ['green', 'desert'], ['snow', 'isles'], ['desert', 'isles'], ['isles', 'volcano']];
let profile = null, sel = 'green', stance = 'blue', diff = 'normal';
const fresh = () => ({ v: 3, node: null, done: [], loop: 0, diff: 'normal', stance: 'blue', level: 1, xp: 0, ups: {}, path: null, path2: null, hoard: 0, kills: 0, nest: {} });
function campaign() { view.show(null); if (!profile.world) { profile.world = newWorld(); store(profile); } go('map'); stance = profile.stance || 'blue'; diff = profile.diff || 'normal'; sel = Object.keys(REALMS).find(k => open(k, profile.done) && !profile.done.includes(k)) || 'green'; drawCampaign(); }
function drawCampaign() {
  const done = profile.done; $('roads').innerHTML = EDGE.map(([a, b]) => `<line x1="${SPOT[a][0]}" y1="${SPOT[a][1]}" x2="${SPOT[b][0]}" y2="${SPOT[b][1]}" class="${done.includes(a) ? 'on' : ''}"/>`).join('');
  $('nodes').replaceChildren(...Object.keys(REALMS).map(k => { const b = el('button', 'node ' + (done.includes(k) ? 'done ' : '') + (k === sel ? 'sel ' : ''), ''), ok = open(k, done); b.id = 'node-' + k; b.style.left = SPOT[k][0] + '%'; b.style.top = SPOT[k][1] + '%'; b.style.setProperty('--c', BIOME[k].grass[0]); b.disabled = !ok; b.append(el('span', '', REALM[k][0])); b.onclick = () => { sel = k; drawCampaign(); }; return b; }));
  const [n, boss, story] = REALM[sel]; $('rname').textContent = n + (profile.loop ? `, ${'loop'} ${profile.loop + 1}` : ''); $('rstory').textContent = story; $('rboss').textContent = 'Boss: ' + boss + '. ' + twist(sel);
  const mods = modsFor(profile.world, sel, profile.loop, done.filter(k => k !== sel).length), extra = bonusOf(mods); $('rmods').textContent = mods.map(m => MODT[m][0] + ': ' + MODT[m][1]).join(' ') + (extra ? ` Reward: ${extra * 60} gold and ${extra * 10}% more experience.` : '');
  const seg = (id, opts, cur, cb) => $(id).replaceChildren(...opts.map(([v, t]) => { const b = el('button', v === cur ? 'on' : '', t); b.id = id + '-' + v; b.setAttribute('aria-pressed', v === cur); b.onclick = () => { cb(v); drawCampaign(); }; return b; }));
  seg('stance', [['blue', 'Nordvall'], ['shadow', 'Shadow Realm'], ['both', 'Against both']], stance, v => stance = v); seg('diff', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']], diff, v => diff = v);
  $('stext').textContent = { blue: 'Fight alongside Nordvall, in blue.', shadow: 'Fight alongside the Shadow Realm, in purple.', both: 'Fight everyone. You get five lives.' }[stance];
}
$('fly').onclick = () => { audio.start(); if (mode !== 'map') return; go('load'); setTimeout(() => { begin({ ...profile, node: sel, stance, diff }); keep(); brief(() => { go('play'); if (S.pending) cards(); }); }, 60); };
// Målet, vägen dit och hotet, i tre steg innan man lyfter
function brief(then) {
  const boss = bossName(), W = S.big, first = W && W.next(); let l;
  if (W) l = [[`Kill ${the(boss)}`, `It's holed up in ${regName(8)}, behind a shield nothing can burn through. Free five of the seven lands and the shield breaks.`],
    ['Free a land in three steps', 'Do the job it asks for, burn its fort, then kill the lord who comes out. Every land makes you stronger for good and gives you a new nest.'],
    S.both ? ['Hold what you take', 'You have no castle and no friends. The enemy will try to take lands back along your border, and you have five lives.'] : ['Hold what you take', 'The enemy will try to take lands back along your border. If one falls next to home, your castle is exposed. Lose the castle and you lose the war.']];
  else l = [['Break their defenses', 'Tear down the enemy watchtowers. Your troops push forward along the three roads when you help them.'], [`Kill ${the(boss)}`, 'It shows up when the towers have fallen, and the castle is shielded until it\'s dead.'], S.both ? ['Burn both castles', 'Everyone is your enemy, and you have five lives.'] : ['Burn the castle', 'Don\'t let the enemy reach yours. If your castle falls, you lose the realm.']];
  $('btitle').textContent = REALM[S.node][0]; $('blist').replaceChildren(...l.map(([a, b]) => { const e = el('li'); e.append(el('b', '', a), el('span', '', b)); return e; }));
  $('bnext').textContent = W ? W.free() ? '' : `Start with the ${regName(first.i).replace(/^The /, '')}. Follow the arrow and the beam of light.` : twist(S.node); $('bnext').hidden = !$('bnext').textContent; $('bgo').onclick = then; go('brief');
}
$('phow').onclick = () => brief(() => go('play'));
$('backtitle').onclick = () => { $('cont').hidden = false; go('title'); words(); };
$('tomap').onclick = () => { profile = { ...S.keep(), node: null }; store(profile); campaign(); };
$('open').onclick = () => { const D = S.dragon; if (D.atNest) return shop(); if (D.site > 0 && !S.buildNest(D.site)) say(`You need ${NESTS[D.site].cost} gold in your hoard.`, 2); events(); }; $('leave').onclick = () => go('play');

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
const gener = n => `Generation ${n}`;
const traitRows = (list, own) => $('straits').replaceChildren(...list.map(k => { const d = el('div'); d.append(el('b', '', TRAITT[k][0]), el('span', '', TRAITT[k][1] + (own && k !== own ? ', inherited' : ''))); return d; }));
function hatch(m) {
  const l = parents(); if (m !== undefined) mum = m; else { mum = l.length - 1; for (let i = l.length - 1; i >= 0; i--) if (l[i].champion) { mum = i; break; } } dad = -1; pickN = 0; bred(); go('hatch'); drawHatch();
}
function drawHatch() {
  const l = parents(), e = brood3[pickN], c = load(), who = i => i < 0 ? 'wild dragon' : l[i].name; view.show({ dna: e.dna, level: 6 });
  $('sname').textContent = e.name; $('sinfo').textContent = [gener(e.gen), looks(e.dna)].join('. '); const h = hidden(e.dna); $('shide').textContent = h ? 'Carries hidden genes for ' + h + '.' : ''; traitRows(e.traits, e.own);
  $('spick').replaceChildren(...brood3.map((b, i) => { const q = el('button', i === pickN ? 'on' : '', 'Egg ' + (i + 1)); q.id = 'egg-' + i; q.setAttribute('aria-pressed', i === pickN); q.onclick = () => { pickN = i; drawHatch(); }; return q; }));
  const turn = (i, other) => { do i = i + 1 >= l.length ? -1 : i + 1; while (i >= 0 && i === other); return i; };
  $('skin').hidden = !l.length; if (l.length) { $('mum').textContent = 'Mother: ' + who(mum); $('dad').textContent = 'Father: ' + who(mum < 0 ? -1 : dad); $('dad').disabled = mum < 0 || l.length < 2; $('mum').onclick = () => { mum = turn(mum, -9); if (dad === mum) dad = -1; pickN = 0; bred(); drawHatch(); }; $('dad').onclick = () => { dad = turn(dad, mum); pickN = 0; bred(); drawHatch(); }; }
  $('snote').textContent = grown(c) ? `${c.name} retires to the hall when the egg hatches.` : '';
  $('sgo').textContent = 'Hatch ' + e.name; $('sgo').onclick = () => { if (grown(c)) retire(c); try { localStorage.setItem(KEY + '-hatched', (+localStorage.getItem(KEY + '-hatched') || 0) + 1); } catch { } profile = { ...fresh(), dna: e.dna, name: e.name, traits: e.traits, gen: e.gen, from: e.from, world: newWorld() }; store(profile); begin(profile); campaign(); };
}
function showHall(i = parents().length - 1) {
  const l = parents(); at = (i + l.length) % l.length; const p = l[at]; go('hall'); view.show(p);
  $('sname').textContent = p.name; $('sinfo').textContent = [gener(p.gen) + (p.champion ? ', champion' : ''), `Level ${p.level}, ${p.kills} kills, ${p.realms} realms won`, looks(p.dna)].join('. ');
  $('shide').textContent = p.from?.length ? 'Child of ' + p.from.join(' and ') + '.' : ''; traitRows(p.traits); $('skin').hidden = true;
  $('spick').replaceChildren(...[[-1, '‹', 'Previous'], [0, `${at + 1} / ${l.length}`], [1, '›', 'Next']].map(([d, t, a]) => { const q = el('button', d ? '' : 'on', t); if (a) q.setAttribute('aria-label', a); q.id = 'hall' + d; q.onclick = () => showHall(at + d); return q; }));
  $('snote').textContent = p.champion ? 'Champions pass on a trait to their young.' : 'Win Ashmount with a dragon and its young will inherit one of its traits.';
  $('sgo').textContent = 'Hatch an egg from ' + p.name; $('sgo').onclick = () => hatch(at);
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
  $('gfx').textContent = 'Graphics: ' + { auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' }[gfx]; $('fpsb').textContent = fpsOn ? 'FPS: On' : 'FPS: Off'; $('fps').hidden = !fpsOn;
  audio.mute(mutedNow); audio.music(tunes);
  $('mute').textContent = mutedNow ? 'Sound: Off' : 'Sound: On'; $('tunes').textContent = tunes ? 'Music: On' : 'Music: Off';
  const has = !!load(); $('cont').hidden = !has; $('new').classList.toggle('second', has); $('hall').hidden = !parents().length; $('hall').textContent = 'Hall of Dragons'; $('new').replaceChildren(icon('egg'), 'New Dragon'); { const v = load() || {}, t = el('span'); t.append(el('b', '', 'Continue'), el('small', '', [v.name, 'level ' + (v.level || 1), CARD[v.path2 || v.path]?.[0]].filter(Boolean).join(', '))); $('cont').replaceChildren(icon('hearth'), t); } $('pause').setAttribute('aria-label', 'Pause');
}
const FS = document.documentElement; $('full').hidden = !FS.requestFullscreen; $('full').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : FS.requestFullscreen()).catch(() => { $('full').hidden = true; }); };
document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); if (document.hidden && mode === 'play') { keep(); sheet(); go('pause'); } });
addEventListener('resize', () => { view.resize(); mapT = 0; if (mode === 'chart') requestAnimationFrame(() => { drawChart(); fitKeys(); }); });

// ---- loopen ----
const old = location.search.includes('old'); if (!old) await Promise.race([Kit.load(), new Promise(r => setTimeout(r, 3000))]); if (!old && !Kit.ready()) Kit.whenReady(() => view.build(S));
begin(saved); go('title'); words(); $('msg').textContent = ''; { const s = $('splash'); setTimeout(() => { s.classList.add('off'); setTimeout(() => s.remove(), 900); }, Math.max(0, 1500 - performance.now())); }
if (self === top && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
let prev = performance.now(), fn = 0, ft = 0;
requestAnimationFrame(function loop(now) {
  requestAnimationFrame(loop); const raw = Math.max(0, now - prev) / 1000, real = Math.min(.1, raw), dt = Math.min(.05, real); prev = now; if (mode === 'load') return;
  fn++; if ((ft += raw) > .5) { if (fpsOn) $('fps').textContent = `${Math.round(fn / ft)} ${'fps'} · ${{ low: 'low', medium: 'medium', high: 'high' }[view.level()]}`; fn = ft = 0; }
  if (mode === 'play') { readInput(); S.step(dt); events(); if (S.pending && mode === 'play') cards(); if (mode === 'play' && !S.over && !S.rival && S.dragon.calm > 3 && !S.dragon.dead) { const i = S.kinA.wants(); if (i >= 0) roleCards(i); } if ((saveT += dt) > 10) { saveT = 0; keep(); } }
  const D = S.dragon, still = ['level', 'pause', 'end', 'nest', 'map', 'chart', 'brief'].includes(mode);
  const flap = view.frame(still && mode !== 'nest' && mode !== 'level' ? 0 : dt, S, mode === 'nest' || mode === 'level' ? mode : ['title', 'hatch', 'hall'].includes(mode), mode === 'play' ? real : 0); if (flap && mode === 'play') audio.play('flap');
  audio.loops(mode === 'play' && (D.firing || S.rival?.firing), mode === 'play' ? D.speed : 0, D.element, D.firing && D.dps > 3 ? D.dps / Math.max(1, D.power) : 0);
  audio.score(mode === 'play' ? S.rival ? 1 : clamp((D.calm < 4 ? .5 : 0) + (D.firing ? .4 : 0) + .15, 0, .9) : .05);
  if (!['title', 'map', 'hatch', 'hall'].includes(mode)) hud(dt);
});
