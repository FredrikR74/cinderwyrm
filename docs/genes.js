// Drakarnas arv. Varje gen har två anlag: det första syns, det andra bärs dolt och kan dyka upp hos ungarna.
import { clamp } from './sim.js';
export const LOCI = {
  horns:   ['sweep', 'ram', 'crown', 'antler', 'bull', 'nose', 'stub'],
  snout:   ['classic', 'long', 'short', 'beak'],
  crest:   ['spikes', 'sail', 'plates', 'mane', 'smooth'],
  tail:    ['spade', 'club', 'thorns', 'fan', 'fork'],
  wings:   ['bat', 'swift', 'broad', 'ragged', 'round'],
  frill:   ['none', 'fan', 'beard', 'whiskers'],
  pattern: ['plain', 'stripes', 'spots', 'saddle', 'bands', 'mask', 'fade'],
  veil:    ['plain', 'bands', 'eyes', 'stars', 'rays', 'rim'],
  tone:    ['vivid', 'deep', 'dark', 'pale', 'earth'],
  finish:  ['scale', 'scale', 'matte', 'metal', 'pearl'],
  bone:    ['ivory', 'dark', 'gold', 'tint'],
};
// Mått: lägsta, högsta, vanligt värde
export const SIZE = { bulk: [.76, 1.32, 1], neck: [.78, 1.5, 1], tailLen: [.75, 1.4, 1], leg: [.8, 1.3, 1], head: [.84, 1.25, 1], hornSize: [.7, 1.6, 1], crestSize: [.6, 1.8, 1], span: [.86, 1.24, 1] };
const HUE = ['hue', 'wingHue', 'markHue', 'bellyHue', 'eyeHue'];
const pick = (l, R) => l[R() * l.length | 0], frac = v => (v % 1 + 1) % 1;
export const CLASSIC = { horns: ['sweep', 'ram'], snout: ['classic', 'long'], crest: ['spikes', 'sail'], tail: ['spade', 'club'], wings: ['bat', 'broad'], frill: ['none', 'fan'], pattern: ['plain', 'stripes'], veil: ['plain', 'eyes'], tone: ['vivid', 'pale'], finish: ['scale', 'metal'], bone: ['ivory', 'dark'], bulk: 1, neck: 1, tailLen: 1, leg: 1, head: 1, hornSize: 1, crestSize: 1, span: 1, hue: .995, wingHue: .045, markHue: .1, bellyHue: .1, eyeHue: .15 };

export function wild(R, hue = R()) {
  const d = {}; for (const k in LOCI) d[k] = [pick(LOCI[k], R), pick(LOCI[k], R)];
  for (const k in SIZE) { const [a, b, m] = SIZE[k], q = R() + R() - 1; d[k] = q < 0 ? m + (m - a) * q : m + (b - m) * q; }
  d.hue = frac(hue); const s = R(); d.wingHue = frac(d.hue + (s < .4 ? (R() - .5) * .14 : s < .75 ? .5 + (R() - .5) * .2 : R())); d.markHue = frac(d.hue + (R() < .5 ? .5 : .1) + (R() - .5) * .2); d.bellyHue = R() < .6 ? .09 + R() * .07 : frac(d.hue + .1 * (R() - .5)); d.eyeHue = R(); return d;
}
// En unge får ett anlag per gen från varje förälder. Ibland muterar något.
export function breed(a, b, R) {
  const d = {}; for (const k in LOCI) { const g = p => R() < .07 ? pick(LOCI[k], R) : p[k][R() < .62 ? 0 : 1], x = [g(a), g(b)]; d[k] = R() < .5 ? x : [x[1], x[0]]; }
  for (const k in SIZE) { const [lo, hi] = SIZE[k], q = R(); d[k] = clamp(a[k] * q + b[k] * (1 - q) + (R() - .5) * (hi - lo) * .3, lo, hi); }
  for (const k of HUE) d[k] = frac(R() < .1 ? R() : (R() < .5 ? a : b)[k] + (R() - .5) * .1); return d;
}

const hsl = (h, s, l) => { h = frac(h); s = clamp(s, 0, 1); l = clamp(l, 0, 1); const f = n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
const mix = (a, b, k) => { const p = (c, i) => parseInt(c.slice(i, i + 2), 16); return '#' + [1, 3, 5].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, '0')).join(''); };
const TONE = { vivid: [.62, .42, .6], deep: [.52, .3, .5], dark: [.28, .16, .52], pale: [.38, .74, .4], earth: [.36, .38, .4] };
// Utvecklingsvägarna färgar draken men lämnar kvar det den föddes med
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
  const g = d.dna || CLASSIC, [s, l, ws] = TONE[g.tone[0]], pale = g.tone[0] === 'pale', dark = g.tone[0] === 'dark';
  const p = { kind: d.path, main: hsl(g.hue, s, l), belly: hsl(g.bellyHue, pale ? .3 : .68, dark ? .5 : pale ? .9 : .7), wing: hsl(g.wingHue, ws, dark ? .38 : pale ? .74 : .5), mark: hsl(g.markHue, .6, l > .5 ? .34 : .6), eye: hsl(g.eyeHue, 1, .66) };
  p.horn = { ivory: '#f0dfba', dark: '#3b3036', gold: '#e8b23a', tint: hsl(g.markHue, .55, .7) }[g.bone[0]];
  for (const k in LOCI) p[k] = g[k][0]; for (const k in SIZE) p[k] = g[k];
  for (const q of [PATH[d.path], PATH[d.path2]]) if (q) { for (const k of ['main', 'belly', 'wing', 'horn', 'eye']) if (q[k]) p[k] = mix(p[k], q[k], k === 'eye' ? .8 : k === 'main' ? q.k : q.k + .15); for (const k in q.x) p[k] *= q.x[k]; }
  return { ...p, back: mix(p.main, '#120a14', .55), wingEdge: mix(p.wing, '#160a18', .62), ...d.over };
}
const SYL = [['Vor', 'Skar', 'Ash', 'Myr', 'Dra', 'Zeph', 'Kar', 'Isk', 'Thal', 'Bryn', 'Orm', 'Sael', 'Gri', 'Nyx', 'Ru', 'Fenn', 'Hal', 'Ty'], ['na', 'ga', 'ri', 'mo', 'the', 'va', 'lu', 'do', '', '', ''], ['x', 'th', 'ros', 'nir', 'dra', 'mir', 'gon', 'wyn', 'rax', 'lis', 'vane', 'dur']];
export const nameOf = R => SYL.map(l => pick(l, R)).join('');

// Medfödda egenskaper. En drake har en egen, och ärver en från varje mästare bland föräldrarna.
export const TRAITS = ['thick', 'hot', 'swift', 'lungs', 'greedy', 'roar', 'wise', 'mend', 'diver', 'hunter'];
export function eggs(R, mother, father) {
  const base = R(), out = []; for (let i = 0; i < 3; i++) {
    const dna = mother ? breed(mother.dna, father?.dna || wild(R), R) : wild(R, base + i / 3 + R() * .1), traits = [];
    for (const p of [mother, father]) if (p?.champion && p.traits?.length) { const t = pick(p.traits, R); if (!traits.includes(t)) traits.push(t); }
    const rest = TRAITS.filter(t => !traits.includes(t) && !out.some(o => o.own === t)), own = pick(rest, R); traits.push(own);
    out.push({ dna, traits, own, name: nameOf(R), gen: mother ? Math.max(mother.gen || 1, father?.gen || 1) + 1 : 1, from: [mother?.name, father?.name].filter(Boolean) });
  } return out;
}
