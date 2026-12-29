// Drakjägarna: räder med och utan försvar, harpun som slits av med ett dyk, och lägret som ger lugn.
import { createSim, NESTS } from '../docs/sim.js'; import assert from 'assert';
const mk = (nest, level = 9, more) => createSim({ v: 3, node: 'green', done: [], level, hoard: 600, nest, stance: 'blue', ...more });
const run = (S, t, f) => { const c = {}; for (let i = 0; i < t * 30 && !S.over; i++) { f?.(S, i / 30); S.step(1 / 30); while (S.pending) S.choose(S.choices()[0]); for (const e of S.ev) c[e.t] = (c[e.t] || 0) + 1; S.ev.length = 0; } return c; };
for (const [name, nest] of Object.entries({ inget: {}, 'tre ungar': { egg: 3 }, 'en unge': { egg: 1 } })) {
  const S = mk(nest, 9, { node: 'snow' }); S.callRaid(); S.questT = 1e9; let min = 600; const c = run(S, 100, S => { S.dragon.x = 200; S.dragon.z = -20; S.dragon.hp = 1e5; S.dragon.landed = true; S.lair.hp = 520; min = Math.min(min, S.dragon.hoard); });
  console.log(name.padEnd(11), 'lägst', min, 'slut', S.dragon.hoard, JSON.stringify(Object.fromEntries(['raid', 'loot', 'back', 'gone'].map(k => [k, c[k] || 0])))); assert(min >= 600 * .85 - 3, 'högst 15 %');
}
{ // jaga ikapp en tjuv
  const S = mk({}, 9, { node: 'snow' }); S.callRaid(); const c = run(S, 70, S => { const D = S.dragon, u = S.units.find(u => u.loot); D.hp = 1e5; if (u) { D.x = u.x; D.z = u.z + 6; D.yaw = Math.PI; D.breath = 100; S.input.fire = true; } }); console.log('ikapp', JSON.stringify({ loot: c.loot, saved: c.saved }), 'bär', S.dragon.gold); assert(c.saved > 0); }
let snaps = 0, hooks = 0, len = 0; for (const lv of [6, 12, 18]) { const S = mk({}, lv, { path: 'ember', path2: 'magma' }); Object.assign(S.dragon, { x: 0, z: 60 }); S.callHunt(); const c = run(S, 60, S => { const D = S.dragon; D.hp = 1e5; if (D.hook) { len++; if (D.hook.t < 5.5) S.input.dive = true; } }); snaps += c.snap || 0; hooks += c.hooked || 0; assert(S.units.filter(u => u.type === 'hunter').length < 6); }
console.log({ hooks, snaps, sekPerHarpun: +(len / 30 / hooks).toFixed(1) }); assert(snaps === hooks && hooks);
{ const S = mk({}); S.lair.hp = 0; S.lair.dead = 0; S.callHunt(); S.callRaid(); const c = run(S, 290, S => { S.dragon.hp = 1e5; S.castle[0].hp = 4000; }); assert(!c.hunters && !c.raid); const d = run(S, 60, S => { S.castle[0].hp = 4000; S.dragon.hp = 1e5; S.dragon.x = 0; S.dragon.z = 60; }); console.log('läger nere: lugnt i 290 s, sedan', JSON.stringify({ lairUp: d.lairUp, hunters: d.hunters })); assert(d.lairUp === 1); }

{ const S = mk({}); S.callRaid(); const c = run(S, 30, S => { S.dragon.hp = 1e5; }); assert(!c.raid, 'inga tjuvar i det stora riket'); }
