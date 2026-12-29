// Drakarnas arv. Varje gen har två anlag: det första syns, det andra bärs dolt och kan dyka upp hos ungarna.
import { clamp } from './sim.js';
export const LOCI = {
  horns:   ['sweep', 'ram', 'crown', 'antler', 'bull', 'nose', 'stub'],
  snout:   ['classic', 'long', 'short', 'beak'],
  teeth:   ['hidden', 'hidden', 'hidden', 'fangs', 'under', 'jagged'],
  jaw:     ['slim', 'heavy', 'chin'],
  crest:   ['spikes', 'sail', 'plates', 'mane', 'smooth'],
  tail:    ['whip', 'spade', 'thorns', 'scythe', 'fork'],
  wings:   ['bat', 'swift', 'broad', 'ragged', 'round'],
  frill:   ['none', 'fan', 'beard', 'whiskers'],
  pattern: ['plain', 'stripes', 'spots', 'saddle', 'bands', 'mask', 'fade'],
  veil:    ['plain', 'bands', 'eyes', 'stars', 'rays', 'rim'],
  tone:    ['vivid', 'deep', 'dark', 'pale', 'earth'],
  finish:  ['scale', 'scale', 'matte', 'metal', 'pearl'],
  bone:    ['ivory', 'dark', 'gold', 'tint'],
  // Upprepade namn är vanligare. De flesta drakar är enfärgade, ibland med annan färg på buken.
  coat:    ['black', 'black', 'black', 'black', 'black', 'blood', 'blood', 'blood', 'blood', 'blood', 'gold', 'gold', 'gold', 'green', 'green', 'green', 'bronze', 'bronze', 'blue', 'blue', 'silver', 'silver', 'brown', 'white', 'wine'],
  under:   ['same', 'same', 'same', 'same', 'cream', 'cream', 'ember', 'ash'],
  marks:   ['none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'marked'],
};
export const COAT = { black: '#1d1b20', blood: '#7a1012', gold: '#b5832a', green: '#2c5a35', bronze: '#7d4a22', blue: '#274a7d', silver: '#7d848c', brown: '#4a3325', white: '#cfcabd', wine: '#4a1428' };
const UNDER = { cream: '#c2a877', ember: '#a8451a', ash: '#5c5654' };
// Mått: lägsta, högsta, vanligt värde
export const SIZE = { bulk: [.8, 1.32, 1.03], neck: [.95, 1.55, 1.2], tailLen: [.9, 1.5, 1.18], leg: [.8, 1.3, 1], head: [.92, 1.28, 1.06], hornSize: [.7, 1.6, 1], crestSize: [.7, 1.5, 1], span: [.86, 1.24, 1] };
const HUE = ['hue', 'wingHue', 'markHue', 'bellyHue', 'eyeHue'];
const pick = (l, R) => l[R() * l.length | 0], frac = v => (v % 1 + 1) % 1;
export const CLASSIC = { horns: ['sweep', 'ram'], snout: ['classic', 'long'], teeth: ['hidden', 'fangs'], jaw: ['slim', 'heavy'], crest: ['spikes', 'sail'], tail: ['spade', 'scythe'], wings: ['bat', 'broad'], frill: ['none', 'fan'], pattern: ['plain', 'stripes'], veil: ['plain', 'eyes'], tone: ['vivid', 'pale'], finish: ['scale', 'metal'], bone: ['ivory', 'dark'], coat: ['blood', 'black'], under: ['cream', 'same'], marks: ['none', 'none'], bulk: 1, neck: 1.18, tailLen: 1.18, leg: 1, head: 1, hornSize: 1, crestSize: 1, span: 1, hue: .995, wingHue: .045, markHue: .1, bellyHue: .1, eyeHue: .15 };

// Äldre drakar saknar de nyaste generna. De får dem ur sin egen färg, så att de alltid blir desamma.
export const full = d => { let o = d, n = 0; for (const k in LOCI) { n++; if (!d[k]) { if (o === d) o = { ...d }; const l = LOCI[k], q = d.hue * 997 + n * 31 | 0; o[k] = k === 'coat' ? [near(d), l[q % l.length]] : k === 'marks' ? ['none', 'marked'] : [l[q % l.length], l[(q + 3) % l.length]]; } } return o; };
export function wild(R, hue = R()) {
  const d = {}; for (const k in LOCI) d[k] = [pick(LOCI[k], R), pick(LOCI[k], R)];
  for (const k in SIZE) { const [a, b, m] = SIZE[k], q = R() + R() - 1; d[k] = q < 0 ? m + (m - a) * q : m + (b - m) * q; }
  d.hue = frac(hue); const s = R(); d.wingHue = frac(d.hue + (s < .4 ? (R() - .5) * .14 : s < .75 ? .5 + (R() - .5) * .2 : R())); d.markHue = frac(d.hue + (R() < .5 ? .5 : .1) + (R() - .5) * .2); d.bellyHue = R() < .6 ? .09 + R() * .07 : frac(d.hue + .1 * (R() - .5)); d.eyeHue = R(); return d;
}
// En unge får ett anlag per gen från varje förälder. Ibland muterar något.
export function breed(a, b, R) {
  a = full(a); b = full(b); const d = {}; for (const k in LOCI) { const g = p => R() < .07 ? pick(LOCI[k], R) : p[k][R() < .62 ? 0 : 1], x = [g(a), g(b)]; d[k] = R() < .5 ? x : [x[1], x[0]]; }
  for (const k in SIZE) { const [lo, hi] = SIZE[k], q = R(); d[k] = clamp(a[k] * q + b[k] * (1 - q) + (R() - .5) * (hi - lo) * .3, lo, hi); }
  for (const k of HUE) d[k] = frac(R() < .1 ? R() : (R() < .5 ? a : b)[k] + (R() - .5) * .1); return d;
}

const hsl = (h, s, l) => { h = frac(h); if (h > .56 && h < .8) s *= .66; s = clamp(s, 0, 1); l = clamp(l, 0, 1); const f = n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
const mix = (a, b, k) => { const p = (c, i) => parseInt(c.slice(i, i + 2), 16); return '#' + [1, 3, 5].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, '0')).join(''); };
// Drakar från tiden före hudfärgerna får den drakfärg som ligger närmast deras gamla
const near = d => { const [s, l] = TONE[d.tone[0]], c = hsl(hide(d.hue), s, l), v = (a, i) => parseInt(a.slice(i, i + 2), 16), far = a => [1, 3, 5].reduce((t, i) => t + (v(a, i) - v(c, i)) ** 2, 0); return Object.keys(COAT).sort((a, b) => far(COAT[a]) - far(COAT[b]))[0]; };
const TONE = { vivid: [.58, .35, .5], deep: [.46, .25, .42], dark: [.2, .13, .4], pale: [.16, .66, .2], earth: [.34, .32, .34] };
// Utvecklingsvägarna färgar draken men lämnar kvar det den föddes med
// Rosa och lila dras mot vinrött och skiffer, så att färgerna känns som hud och inte godis
const hide = h => { h = frac(h); return h > .72 && h < .95 ? (h < .82 ? .68 + (h - .72) * .3 : .955 + (h - .82) * .2) : h; };
const PATH = {
  ember: { main: '#a81f1a', belly: '#ff9a2e', wing: '#ff6a1c', horn: '#ffcf87', eye: '#fff27a', k: .3, x: { hornSize: 1.2, crestSize: 1.2 } },
  storm: { main: '#2866c9', belly: '#ffe27a', wing: '#3fb4f0', horn: '#fff3b0', eye: '#ffffff', k: .34, x: { span: 1.1, hornSize: 1.1 } },
  frost: { main: '#dfeaf2', belly: '#ffffff', wing: '#8fdcf5', horn: '#bff1ff', eye: '#3affff', k: .4, x: { crestSize: 1.35 } },
  magma: { main: '#33110f', wing: '#ff5a10', k: .4, x: { hornSize: 1.2, crestSize: 1.3 } }, tyrant: { main: '#8d1238', wing: '#d8342c', k: .35, x: { hornSize: 1.4, bulk: 1.1 } },
  thunder: { main: '#3a35a8', wing: '#8b7bff', k: .35, x: { hornSize: 1.3 } }, gale: { main: '#2aa7a4', wing: '#a6f0dc', k: .35, x: { span: 1.14 } },
  winter: { main: '#b9c8f0', wing: '#b9a8f5', k: .35, x: { crestSize: 1.25, hornSize: 1.25 } }, glacier: { main: '#9fd8e6', wing: '#d9f6ff', k: .4, x: { bulk: 1.12, crestSize: 1.3 } },
};
// Allt som behövs för att rita en drake
export function lookOf(d) {
  const g = full(d.dna || CLASSIC), [s, l, ws] = TONE[g.tone[0]], pale = g.tone[0] === 'pale', dark = g.tone[0] === 'dark';
  const plain = g.marks[0] === 'none', shift = { vivid: ['#ffffff', 0], deep: ['#0b0709', .16], dark: ['#0b0709', .3], pale: ['#d8d0c0', .1], earth: ['#5a4632', .14] }[g.tone[0]], main = mix(COAT[g.coat[0]], ...shift), p = { kind: d.path, main, belly: mix(hsl(hide(g.bellyHue), pale ? .14 : .34, dark ? .3 : pale ? .74 : .5), main, .25), wing: mix(hsl(hide(g.wingHue), ws, dark ? .3 : pale ? .6 : .4), main, .3), mark: mix(hsl(hide(g.markHue), .42, l > .4 ? .2 : .4), main, .3), eye: ['#ff3b1f', '#ff7a1a', '#ffb52e', '#ffe15a', '#a8e04a', '#7fe8e0', '#dff4ff'][frac(g.eyeHue + .28) * 7 | 0] };
  p.horn = { ivory: '#cdbb97', dark: '#2b2427', gold: '#a8823e', tint: plain ? mix(main, '#cdbb97', .35) : mix(hsl(hide(g.markHue), .3, .4), '#8c7d68', .4) }[g.bone[0]];
  for (const k in LOCI) p[k] = g[k][0]; for (const k in SIZE) p[k] = g[k];
  p.tail = { club: 'scythe', fan: 'whip' }[p.tail] || p.tail; // anlag från äldre drakar
  if (plain) { p.pattern = p.veil = 'plain'; if (p.finish === 'pearl') p.finish = 'scale'; }
  for (const q of [PATH[d.path], PATH[d.path2]]) if (q) { for (const k of ['main', 'belly', 'wing', 'horn', 'eye']) if (q[k]) p[k] = mix(p[k], q[k], k === 'eye' ? .8 : k === 'main' ? q.k * (plain ? .45 : 1) : q.k + .15); for (const k in q.x) p[k] *= q.x[k]; }
  // Enfärgad: vingar, rygg och man är samma färg i mörkare ton, och bara buken får avvika
  if (plain) { const u = UNDER[g.under[0]]; p.wing = mix(p.main, '#0b0709', .12); p.mark = mix(p.main, '#0b0709', .35); p.belly = u ? mix(u, p.main, .2) : mix(p.main, '#d8c8a8', .1); }
  return { ...p, back: mix(p.main, '#0b0709', plain ? .4 : .6), wingEdge: mix(p.wing, '#0e070c', .7), armor: d.armor || 0, ...d.over };
}
// En hjälpdrake: arvet från din drake, färgad av sitt element och formad av sin roll
const EL = { fire: 'ember', ice: 'frost', bolt: 'storm' };
export function kinLook(k, D, st) {
  const p = lookOf({ dna: k.dna, path: k.el ? EL[k.el] : D.path, armor: k.armor }); p.kin = 1; if (k.el) { const c = PATH[EL[k.el]]; p.main = mix(p.main, c.main, .3); p.back = mix(p.back, c.main, .3); p.wing = mix(p.wing, c.wing, .35); }
  if (!st || !k.role) return p; const b = st > 1 ? 1.25 : 1;
  if (k.role === 'guardian') Object.assign(p, { bulk: 1.34 * b ** .5, leg: 1.2, neck: .95, span: .96, crest: 'plates', crestSize: 1.3 * b, hornSize: 1.25 * b, horns: st > 1 ? 'bull' : p.horns === 'stub' ? 'nose' : p.horns, frill: 'fan', jaw: 'heavy', wings: 'broad' });
  if (k.role === 'hunter') Object.assign(p, { bulk: .82, tailLen: 1.5, neck: 1.4, span: 1.24, head: .95, crest: 'spikes', crestSize: 1.1 * b, hornSize: 1.05 * b, horns: st > 1 ? 'sweep' : p.horns, snout: 'long', wings: 'swift', tail: 'scythe' });
  if (k.role === 'mystic') { const c = { fire: '#ffb04a', ice: '#7ff0ff', bolt: '#a99bff' }[k.el || { ember: 'fire', frost: 'ice', storm: 'bolt' }[D.path] || 'fire']; Object.assign(p, { glow: 1, veil: 'rays', mark: c, eye: c, belly: mix(p.belly, c, .55), bulk: .95, span: 1.1, crest: 'sail', crestSize: 1.2 * b, frill: 'whiskers', wings: 'round', horns: st > 1 ? 'antler' : p.horns, hornSize: b }); }
  return p;
}
const SYL = [['Vor', 'Skar', 'Ash', 'Myr', 'Dra', 'Zeph', 'Kar', 'Isk', 'Thal', 'Bryn', 'Orm', 'Sael', 'Gri', 'Nyx', 'Ru', 'Fenn', 'Hal', 'Ty'], ['na', 'ga', 'ri', 'mo', 'the', 'va', 'lu', 'do', '', '', ''], ['x', 'th', 'ros', 'nir', 'dra', 'mir', 'gon', 'wyn', 'rax', 'lis', 'vane', 'dur']];
export const nameOf = R => SYL.map(l => pick(l, R)).join('');

// Medfödda egenskaper. En drake har en egen, och ärver en från varje mästare bland föräldrarna.
export const TRAITS = ['thick', 'hot', 'swift', 'lungs', 'greedy', 'roar', 'wise', 'mend', 'diver', 'hunter'];
export function eggs(R, mother, father) {
  const base = R(), out = []; for (let i = 0; i < 3; i++) {
    const dna = mother ? breed(mother.dna, father?.dna || wild(R), R) : wild(R, base + i / 3 + R() * .1), traits = [];
    for (const p of [mother, father]) if (p?.champion && p.traits?.length) { const t = pick(p.traits, R); if (!traits.includes(t)) traits.push(t); }
    while (!mother && out.some(o => o.dna.coat[0] === dna.coat[0])) dna.coat[0] = pick(LOCI.coat, R);
    const rest = TRAITS.filter(t => !traits.includes(t) && !out.some(o => o.own === t)), own = pick(rest, R); traits.push(own);
    out.push({ dna, traits, own, name: nameOf(R), gen: mother ? Math.max(mother.gen || 1, father?.gen || 1) + 1 : 1, from: [mother?.name, father?.name].filter(Boolean) });
  } return out;
}
