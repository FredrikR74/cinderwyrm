// Färgfördelning: de flesta drakar ska vara enfärgade, med svart, blodrött och guld vanligast.
import { wild, full, lookOf, eggs, COAT } from '../docs/genes.js'; import { rng } from '../docs/sim.js'; import assert from 'assert';
const R = rng(7), n = 4000, c = {}; let plain = 0, same = 0; for (let i = 0; i < n; i++) { const d = wild(R); c[d.coat[0]] = (c[d.coat[0]] || 0) + 1; if (d.marks[0] === 'none') { plain++; const p = lookOf({ dna: d, path: ['ember', 'storm', 'frost', null][i % 4] }); assert(p.pattern === 'plain' && p.veil === 'plain'); if (d.under[0] === 'same') same++; } }
console.log(Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(v / n * 100) + '%').join(', '), '| enfärgade', Math.round(plain / n * 100) + '%, varav utan bukfärg', Math.round(same / plain * 100) + '%'); assert(plain / n > .85);
for (let i = 0; i < 300; i++) assert(new Set(eggs(R).map(e => e.dna.coat[0])).size === 3);
const old = wild(R); delete old.coat; delete old.under; delete old.marks; assert(full(old).coat[0] in COAT && full(old).marks[0] === 'none' && JSON.stringify(full(old)) === JSON.stringify(full(old))); console.log('ok');
