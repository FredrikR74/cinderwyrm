// Bytet: föremål med slumpade magiska egenskaper, och mutationerna som gör monster till mästare.
export const SLOTS = ['crown', 'heart', 'amulet', 'wing', 'claw', 'tail'];
export const PER = 3, BAG = SLOTS.length * PER; // så många föremål av varje sort ryms i väskan
// Egenskaper: [värde på nivå 1, ökning per nivå, tak per föremål]
export const AFFIX = {
  fire: [4, .75, 60], hp: [10, 4.2, 260], armor: [2, .22, 13], speed: [2, .13, 9], reach: [3, .2, 13], crit: [2, .24, 14], dive: [8, 1.3, 90],
  breath: [5, .55, 35], leech: [.2, .022, 1.2], cool: [3, .24, 14], gold: [8, .9, 60], xp: [2, .22, 14], luck: [6, .7, 45],
};
const POOL = {
  crown: ['hp', 'armor', 'xp', 'luck', 'cool', 'crit'], heart: ['fire', 'fire', 'breath', 'crit', 'leech', 'reach'], amulet: ['fire', 'hp', 'leech', 'gold', 'luck', 'xp', 'cool'],
  wing: ['speed', 'speed', 'hp', 'breath', 'dive', 'armor'], claw: ['dive', 'dive', 'crit', 'fire', 'leech', 'gold'], tail: ['hp', 'armor', 'reach', 'speed', 'gold', 'cool'],
};
// Legendariska föremål bär dessutom en av relikernas krafter
const POWERS = { crown: ['clock', 'moon', 'titan'], heart: ['ember', 'glass', 'hunger'], amulet: ['fang', 'gold', 'thorn'], wing: ['feather', 'cutter'], claw: ['bane', 'fang', 'ember'], tail: ['thorn', 'titan', 'cutter'] };
const BOOST = [.85, 1, 1.2, 1.45], COUNT = [1, 2, 3, 4], round = (k, v) => k === 'leech' ? Math.max(.1, Math.round(v * 10) / 10) : Math.max(1, Math.round(v));

// src: 0 vanlig fiende, 1 mästare, 2 namngiven, 3 herre
export function rollRarity(R, src, luck = 0) {
  const k = 1 + luck / 100, [l, r, m] = [[.004, .05, .3], [.015, .16, .55], [.06, .45, .95], [.3, 1, 1]][src], v = R();
  return v < l * k ? 3 : v < r * k ? 2 : v < m * k ? 1 : 0;
}
export function rollItem(R, lvl, rar, slot = SLOTS[R() * SLOTS.length | 0]) {
  const pool = [...new Set(POOL[slot])], a = [], first = POOL[slot][0]; lvl = Math.max(1, Math.round(lvl));
  while (a.length < COUNT[rar] && pool.length) { const k = a.length === 0 && R() < .5 ? first : pool[R() * pool.length | 0]; if (!pool.includes(k)) continue; pool.splice(pool.indexOf(k), 1); const [b, p, max] = AFFIX[k]; a.push([k, round(k, Math.min(max, b + p * (lvl - 1)) * BOOST[rar] * (.72 + R() * .28))]); }
  return { s: slot, r: rar, l: lvl, a, n: R() * 1000 | 0, ...(rar === 3 ? { p: POWERS[slot][R() * POWERS[slot].length | 0] } : {}) };
}
// ett enda tal för jämförelser: varje egenskap räknas mot vad den brukar ge på nivå 10
const WORTH = { fire: 1.35, hp: 1.15, armor: 1.3, speed: .9, reach: .7, crit: 1.15, dive: .7, breath: .8, leech: 1.1, cool: .7, gold: .45, xp: .6, luck: .6 };
export const score = it => it ? Math.round(it.a.reduce((n, [k, v]) => n + v / (AFFIX[k][0] + AFFIX[k][1] * 9) * WORTH[k] * 10, 0) + (it.p ? 14 : 0)) : 0;
export const scrap = it => Math.round((4 + it.l * 1.3) * [1, 1.8, 3.6, 8][it.r]);
export const sum = gear => { const g = {}; for (const k in AFFIX) g[k] = 0; for (const s in gear) if (gear[s]) for (const [k, v] of gear[s].a) g[k] += v; g.armor = Math.min(45, g.armor); g.speed = Math.min(35, g.speed); g.cool = Math.min(45, g.cool); g.leech = Math.min(4, g.leech); g.crit = Math.min(75, g.crit); return g; };

// Mutationer. Flera åt gången på starkare monster
export const MUTS = ['swift', 'giant', 'molten', 'leech', 'armored', 'split', 'storm', 'frost', 'volley'];
export function mutate(R, u, rank, lvl) {
  const n = rank < 2 ? 1 : lvl < 8 ? 1 : lvl < 18 ? 2 : 3, pool = MUTS.filter(m => !(m === 'split' && rank > 1) && !(m === 'volley' && !u.shoots)); u.rank = rank; u.mut = [];
  while (u.mut.length < n) { const m = pool.splice(R() * pool.length | 0, 1)[0]; u.mut.push(m); }
  const has = m => u.mut.includes(m); u.hp = u.maxHp *= [1, 2.6, 7, 1][rank] * (has('giant') ? 1.8 : 1); u.k *= [1, 1.2, 1.45, 1][rank]; u.size = (u.size || 1) * [1, 1.3, 1.75, 1][rank] * (has('giant') ? 1.35 : 1); u.nm = R() * 1000 | 0; u.stormT = 3; return u;
}
// Hur monstren växer med nivån
export const grow = l => (1 + .1 * (l - 1)) * Math.pow(1.088, l - 1), bite = l => 1 + .12 * (l - 1) + .005 * (l - 1) * (l - 1), wit = l => 1 + .13 * (l - 1);
