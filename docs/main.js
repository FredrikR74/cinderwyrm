import { createSim, UPGRADES, MAX_LEVEL, HALF_X, HALF_Z, NEST, clamp } from './sim.js';
import { createView } from './view.js';
import * as audio from './audio.js';

const $ = i => document.getElementById(i), KEY = 'cinderwyrm-1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const store = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { } };

let view; try { view = createView($('c')); } catch (e) { $('msg').textContent = 'Spelet behöver WebGL, och det gick inte att starta i den här webbläsaren.'; throw e; }
let S, mode = 'title', shown = {}, saveT = 0, map0;
const set = (id, v, f) => { if (shown[id] !== v) { shown[id] = v; f($(id), v); } };
const text = (id, v) => set(id, v, (e, v) => e.textContent = v), width = (id, v) => set(id, Math.round(v * 200) / 2, (e, v) => e.style.transform = `scaleX(${v / 100})`);
const hide = (id, v) => { const k = id + '?'; if (shown[k] !== v) { shown[k] = v; $(id).hidden = v; } };

function begin(save) { S = createSim(save); view.build(S); drawLand(); if (location.hash === '#test') window.test = { S, view }; }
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
$('dive').addEventListener('pointerdown', e => { e.preventDefault(); if (mode === 'play') S.input.dive = true; });
$('roar').addEventListener('pointerdown', e => { e.preventDefault(); if (mode === 'play') S.input.roar = true; });
for (const t of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Escape' && (mode === 'play' || mode === 'pause')) return go(mode === 'play' ? 'pause' : 'play'); if (mode !== 'play') return; keys.add(e.code); if (e.code === 'ShiftLeft' || e.code === 'KeyF') S.input.dive = true; if (e.code === 'KeyE') S.input.roar = true; if (/Space|Arrow/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', release);
function readInput() {
  const k = (a, b) => (keys.has(a) || keys.has(b)) ? 1 : 0; let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), z = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); const l = Math.hypot(x, z);
  if (l) learn('fly'); S.input.x = l ? x / l : I.x; S.input.z = l ? z / l : I.z; S.input.fire = I.fire || keys.has('Space');
}

// ---- mål och tips ----
let learned = {}; try { learned = JSON.parse(localStorage.getItem(KEY + '-tips')) || {}; } catch { }
const learn = k => { if (!learned[k]) { learned[k] = 1; try { localStorage.setItem(KEY + '-tips', JSON.stringify(learned)); } catch { } } };
let note = '', noteT = 0; const say = (s, t = 3.5) => { note = s; noteT = t; };
function goal() {
  const D = S.dragon, n = S.towersLeft();
  if (D.dead) return ['Du är fälld. Du vaknar snart i nästet.'];
  if (!learned.fly) return ['Dra med vänster tumme för att flyga'];
  if (!learned.fire) return ['Håll in Eld när du är nära violetta trupper', near()];
  if (!learned.dive) return ['Tryck Dyk för att sluka soldater och få hälsa', near()];
  if (D.hp < D.maxHp * .3) return ['Flyg hem till nästet och hela dig', NEST];
  if (D.gold >= 60) return ['Bär hem guldet till nästet', NEST];
  if (S.rival) return ['Besegra skuggdraken', S.rival];
  if (!S.rivalDead) { if (D.level < 4) return ['Bränn trupper och hus för att växa', near()]; return [`Riv vakttornen, ${n} kvar`, tower()]; }
  return ['Skölden är borta. Bränn ner borgen!', S.castle[1]];
}
const closest = l => { let b = null, m = 1e9; for (const o of l) { const d = Math.hypot(o.x - S.dragon.x, o.z - S.dragon.z); if (d < m) { m = d; b = o; } } return b; };
const near = () => closest(S.units.filter(u => u.side)), tower = () => closest(S.buildings.filter(b => b.kind === 'tower' && b.side && b.hp > 0));

// ---- karta ----
const mc = $('map'), mx = mc.getContext('2d'), MS = 2; const MW = mc.width = 88 * MS, MH = mc.height = Math.round(88 * HALF_Z / HALF_X) * MS;
const px = x => (x / HALF_X + 1) / 2 * MW, pz = z => (z / HALF_Z + 1) / 2 * MH;
function drawLand() { map0 = document.createElement('canvas'); map0.width = MW; map0.height = MH; const c = map0.getContext('2d'); for (let y = 0; y < MH; y += 4) for (let x = 0; x < MW; x += 4) { const X = (x / MW * 2 - 1) * HALF_X, Z = (y / MH * 2 - 1) * HALF_Z, h = S.terrain.height(X, Z); if (h < 0) continue; c.fillStyle = S.terrain.laneDist(X, Z) < 3 ? '#d9bd86' : Z < -30 ? '#77706f' : '#6f9446'; c.fillRect(x, y, 4, 4); } }
function drawMap() {
  mx.clearRect(0, 0, MW, MH); mx.drawImage(map0, 0, 0); const dot = (x, z, r, c) => { mx.fillStyle = c; mx.beginPath(); mx.arc(px(x), pz(z), r, 0, 7); mx.fill(); };
  for (const u of S.units) dot(u.x, u.z, 2.4, u.type === 'hunter' ? '#ff7a4a' : u.side ? '#d9a8ff' : '#bfe0ff');
  for (const b of S.buildings) if (b.hp > 0 && b.kind !== 'house') { const r = b.kind === 'castle' ? 9 : 5; mx.fillStyle = '#16232b'; mx.fillRect(px(b.x) - r - 2, pz(b.z) - r - 2, r * 2 + 4, r * 2 + 4); mx.fillStyle = b.side ? '#a35be0' : '#4d95ee'; mx.fillRect(px(b.x) - r, pz(b.z) - r, r * 2, r * 2); }
  dot(NEST.x, NEST.z, 6, '#ffd23f'); const tri = (d, c, s) => { mx.save(); mx.translate(px(d.x), pz(d.z)); mx.rotate(Math.PI - d.yaw); mx.beginPath(); mx.moveTo(0, -s); mx.lineTo(s * .8, s * .8); mx.lineTo(-s * .8, s * .8); mx.closePath(); mx.fillStyle = c; mx.strokeStyle = '#16232b'; mx.lineWidth = 3; mx.stroke(); mx.fill(); mx.restore(); };
  if (S.rival) tri(S.rival, '#7dffb0', 11); tri(S.dragon, '#ff4a3a', 11);
}

// ---- gränssnitt ----
let mapT = 0;
function hud(dt) {
  const D = S.dragon; width('hp', D.hp / D.maxHp); width('xp', D.level >= MAX_LEVEL ? 1 : D.xp / S.xpNeed()); text('lvl', D.level); set('hpbox', D.hp < D.maxHp * .3, (e, v) => e.classList.toggle('low', v));
  text('gold', D.gold); hide('goldbox', !D.gold); text('hoard', D.hoard);
  $('fire').style.setProperty('--p', D.breath / 100); set('fire', D.tired, (e, v) => e.classList.toggle('tired', v));
  $('dive').style.setProperty('--p', clamp(1 - D.diveCd / 3, 0, 1)); hide('roar', !D.ups.roar); if (D.ups.roar) $('roar').style.setProperty('--p', clamp(1 - D.roarCd / (14 - D.ups.roar * 2), 0, 1));
  const [g, at] = goal(); noteT -= dt; text('goal', noteT > 0 ? note : g);
  const f = S.rival || (S.focus?.hp > 0 && S.focus.kind !== 'house' && Math.hypot(S.focus.x - D.x, S.focus.z - D.z) < 40 ? S.focus : null); hide('foe', !f);
  if (f) { text('foename', f === S.rival ? 'Skuggdraken' : f.kind === 'tower' ? 'Vakttorn' : S.rivalDead ? 'Skuggborgen' : 'Skuggborgen, skyddad av skölden'); width('foehp', f.hp / f.maxHp); }
  let show = false; if (at) { const p = view.project(at.x, S.terrain.height(at.x, at.z) + 2, at.z), w = innerWidth, h = innerHeight; if (p.back || p.x < 0 || p.x > w || p.y < 0 || p.y > h) { let dx = at.x - D.x, dy = at.z - D.z; const k = Math.min((w / 2 - 34) / Math.max(1e-3, Math.abs(dx)), (h / 2 - 96) / Math.max(1e-3, Math.abs(dy))); show = true; $('arrow').style.transform = `translate(${w / 2 + dx * k}px,${h / 2 + dy * k}px) rotate(${Math.atan2(dx, -dy)}rad)`; } } hide('arrow', !show);
  if ((mapT -= dt) < 0) { mapT = .1; drawMap(); }
}
function cards() {
  go('level'); const list = S.choices(); audio.play('level'); if (!list.length) { while (S.pending) S.choose(null); return go('play'); }
  $('cardtitle').textContent = `Nivå ${S.dragon.level - S.pending + 1}`;
  $('cards').replaceChildren(...list.map(k => { const u = UPGRADES[k], b = document.createElement('button'), r = S.dragon.ups[k] || 0; b.className = 'card ' + k; const h = document.createElement('b'), t = document.createElement('span'), p = document.createElement('i'); h.textContent = u.name; t.textContent = u.text; p.textContent = u.element ? 'Välj ett element, för gott' : r ? `Steg ${r + 1} av ${u.max}` : 'Ny'; b.append(h, t, p); b.onclick = () => { if (performance.now() - opened < 350) return; S.choose(k); audio.play('pick'); keep(); S.pending ? cards() : go('play'); }; return b; }));
  const opened = performance.now();
}
const keep = () => { if (!S.over) store(S.save()); };
function events() {
  for (const e of S.ev) {
    view.event(e); audio.play(e.t);
    if (e.t === 'fire') learn('fire'); if (e.t === 'bite') learn('dive');
    if (e.t === 'rival') say('Tornen har fallit. Skuggdraken lyfter från borgen!', 5); if (e.t === 'rivalDead') { say('Skuggdraken är besegrad och skölden brister!', 5); keep(); }
    if (e.t === 'hunters') say('Drakjägare rider mot ditt näste!', 4); if (e.t === 'hoard') { say(`${e.n} guld till skatten`, 2.2); keep(); } if (e.t === 'collapse' && e.kind === 'tower') { say(e.side ? 'Ett vakttorn föll!' : 'Nordvall förlorade ett torn!'); keep(); }
    if (e.t === 'over') end();
  }
  S.ev.length = 0;
}
function end() {
  const win = S.over === 'win', D = S.dragon; $('endtitle').textContent = win ? 'Skuggborgen har fallit' : 'Nordvall har fallit';
  $('endtext').textContent = `Nivå ${D.level}, ${S.kills} besegrade fiender, ${D.hoard} guld i nästet, ${Math.max(1, Math.round(S.time / 60))} minuter.` + (win ? ' Ett hårdare rike väntar, och draken följer med dig dit.' : ' Draken överlevde och får försöka igen med allt den lärt sig.');
  $('next').textContent = win ? `Flyg vidare till rike ${S.realm + 1}` : 'Försök igen';
  const nx = { realm: S.realm + (win ? 1 : 0), level: D.level, xp: D.xp, ups: D.ups, hoard: D.hoard, kills: S.kills }; store(nx);
  $('next').onclick = () => { begin(nx); go('play'); say(`Rike ${nx.realm}`); }; setTimeout(() => go('end'), 1600); mode = 'ending';
}
const saved = load();
$('cont').hidden = !saved; $('new').classList.toggle('second', !!saved); if (saved) $('cont').textContent = `Fortsätt, nivå ${saved.level}`;
const wake = () => { audio.start(); };
$('cont').onclick = () => { wake(); go('play'); };
let sure = false; $('new').onclick = () => { if (saved && !sure) { sure = true; $('new').textContent = 'Säkert? Den gamla draken försvinner'; return; } wake(); store(null); if (saved) begin(null); go('play'); };
$('pause').onclick = () => go('pause'); $('resume').onclick = () => { wake(); go('play'); };
let mutedNow = false; try { mutedNow = localStorage.getItem(KEY + '-mute') === '1'; } catch { }
const showMute = () => { audio.mute(mutedNow); $('mute').textContent = mutedNow ? 'Slå på ljudet' : 'Stäng av ljudet'; }; showMute();
$('mute').onclick = () => { mutedNow = !mutedNow; showMute(); try { localStorage.setItem(KEY + '-mute', mutedNow ? '1' : '0'); } catch { } };
const FS = document.documentElement; $('full').hidden = !FS.requestFullscreen; $('full').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : FS.requestFullscreen()).catch(() => { $('full').hidden = true; }); };
document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); if (document.hidden && mode === 'play') { keep(); go('pause'); } });
addEventListener('resize', () => view.resize());

// ---- loopen ----
begin(saved); go('title'); $('msg').textContent = '';
let prev = performance.now();
requestAnimationFrame(function loop(now) {
  requestAnimationFrame(loop); const real = Math.min(.1, (now - prev) / 1000), dt = Math.min(.05, real); prev = now;
  if (mode === 'play') { readInput(); S.step(dt); events(); if (S.pending && mode === 'play') cards(); if ((saveT += dt) > 10) { saveT = 0; keep(); } }
  const D = S.dragon, still = mode === 'level' || mode === 'pause' || mode === 'end';
  const flap = view.frame(still ? 0 : dt, S, mode === 'title'); if (flap && mode === 'play') audio.play('flap');
  audio.loops(mode === 'play' && (D.firing || S.rival?.firing), mode === 'play' ? D.speed : 0, D.element);
  if (mode !== 'title') hud(dt);
});
