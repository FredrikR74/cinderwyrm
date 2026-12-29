// Allt ljud skapas i webbläsaren, så inga ljudfiler behövs. Stridsljuden byggs i lager: smäll, kropp, skräp och eko.
let mus, musicOff = false, step = 0, nextT = 0, heat = 0, ac, out, noise, brown, echo, loop = {}, muted = false, last = {}, vol = 1, crackT = 0, igniting = false;
const rnd = (a, b) => a + Math.random() * (b - a);
export function start(ctx) {
  if (ac) { ac.resume?.(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A && !ctx) return;
  ac = ctx || new A(); out = ac.createGain(); out.gain.value = muted ? 0 : .7; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6; comp.attack.value = .004; comp.release.value = .16; out.connect(comp); comp.connect(ac.destination);
  mus = ac.createGain(); mus.gain.value = musicOff ? 0 : .5; mus.connect(out);
  const buf = (sec, f) => { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i, d.length); return b; };
  noise = buf(2, () => Math.random() * 2 - 1); let b0 = 0; brown = buf(3, () => (b0 = (b0 + .02 * (Math.random() * 2 - 1)) / 1.02) * 3.5);
  // ekot är en kort, mörk utklingning, som ute i en dal
  let lp = 0; echo = ac.createConvolver(); echo.buffer = buf(1.3, (i, n) => (lp += (Math.random() * 2 - 1 - lp) * .22) * (1 - i / n) ** 2.6); const wet = ac.createGain(); wet.gain.value = .5; echo.connect(wet); wet.connect(out);
  const run = (src, type, f, q = .7) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = src; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); return { g: g.gain, f: b.frequency }; };
  loop = { rumble: run(brown, 'lowpass', 260), body: run(noise, 'bandpass', 620, .6), air: run(noise, 'highpass', 3200), sear: run(noise, 'bandpass', 2400, 1.4), wind: run(noise, 'bandpass', 320) };
}
export const mute = v => { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : .7, ac.currentTime, .05); };
export const music = on => { musicOff = !on; if (mus) mus.gain.setTargetAtTime(on ? .5 : 0, ac.currentTime, .3); };
// Musik: en liten sequencer. Trummorna växer när striden hårdnar.
const CH = [[0, 7, 12, 15], [-4, 3, 8, 12], [3, 10, 15, 19], [-2, 5, 10, 14], [0, 7, 12, 15], [5, 8, 12, 17], [-4, 3, 8, 15], [-5, 2, 7, 11]], hz = n => 110 * 2 ** (n / 12);
const TUNE = [12, -1, 15, 14, 12, -1, 7, -1, 8, -1, 12, 10, 8, -1, 7, -1, 15, -1, 19, 17, 15, -1, 14, -1, 10, -1, 14, 12, 10, -1, 7, -1, 12, -1, 15, 19, 24, -1, 22, -1, 20, -1, 17, 19, 20, -1, 17, -1, 15, -1, 12, 8, 15, -1, 14, -1, 11, -1, 14, 11, 7, -1, -1, -1];
function note(type, f, t, dur, vol, cut) { const o = ac.createOscillator(), g = ac.createGain(), b = ac.createBiquadFilter(); o.type = type; o.frequency.value = f; b.type = 'lowpass'; b.frequency.value = cut; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.12, dur * .2)); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(b); b.connect(g); g.connect(mus); o.start(t); o.stop(t + dur + .02); }
function drum(t, f, vol, dur) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .4, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(mus); o.start(t); o.stop(t + dur); }
export function score(intensity) {
  if (!ac || ac.state !== 'running') return; heat += (intensity - heat) * .02; if (nextT < ac.currentTime) nextT = ac.currentTime + .05; if (musicOff || muted) return;
  while (nextT < ac.currentTime + .25) {
    const t = nextT, s8 = .3 - heat * .04, bar = (step >> 3) % 8, c = CH[bar], k = step % 8, pass = (step >> 6) % 4;
    if (k === 0) { for (const n of c.slice(0, 3)) note('sawtooth', hz(n + 12), t, s8 * 8.4, .045, 520 + heat * 700); note('triangle', hz(c[0]), t, s8 * 8, .22, 400); }
    if (heat > .25 && k % 2 === 0) note('sawtooth', hz(c[0]), t, s8 * .8, .1 * heat, 420);
    if (k === 0 || k === 3 || k === 6 && heat > .4) drum(t, 92, .3 + heat * .5, .32); if (heat > .45 && (k === 2 || k === 5 || k === 7)) drum(t, 165, .28 * heat, .16);
    const m = TUNE[step % 64]; if (m >= 0 && (pass !== 1 || heat > .5)) note(pass === 3 ? 'square' : 'triangle', hz(m + 24), t, s8 * 1.7, pass === 3 ? .035 : .1, 1900);
    if (k % 2 && pass > 1) note('triangle', hz(c[(k >> 1) % 4] + 24), t, s8 * .9, .045, 2400);
    step++; nextT += s8;
  }
}
export const sleep = v => { if (ac) v ? ac.suspend() : ac.resume(); };
// Eldsprutan: muller, låga och väsande luft. När elden träffar något hörs det fräsa och spraka.
export function loops(fire, speed, element, hit = 0) {
  if (!ac) return; const t = ac.currentTime, ice = element === 'ice', bolt = element === 'bolt', set = (l, g, f, k = .06) => { l.g.setTargetAtTime(g, t, k); if (f) l.f.setTargetAtTime(f, t, .05); }, w = rnd(.82, 1.12);
  set(loop.rumble, fire ? (ice ? .3 : .55) * w : 0, 230 + rnd(0, 90), fire ? .05 : .14); set(loop.body, fire ? (ice ? .16 : bolt ? .16 : .3) * w : 0, (ice ? 1500 : bolt ? 1100 : 560) + rnd(-90, 160), fire ? .05 : .1); set(loop.air, fire ? ice ? .12 : bolt ? .07 : .035 : 0, ice ? 5200 : 3200);
  set(loop.sear, fire && hit > 0 ? .1 + .1 * Math.min(1, hit) : 0, ice ? 5200 : 2100 + rnd(0, 900), .05); set(loop.wind, speed * .004, 0, .2);
  if (fire && !igniting) { vol = 1; hiss(ice ? 5000 : 300, .4, .45, ice ? 1800 : 1500, 'bandpass'); thump(110, 42, .3, .45); } igniting = fire;
  if (fire && !muted && t > crackT) { crackT = t + (hit > 0 ? rnd(.025, .08) : rnd(.07, .2)); vol = 1; if (bolt) hiss(rnd(3000, 7000), .035, .2, 1200, 'highpass'); else snap(ice ? rnd(4500, 7500) : rnd(1300, 3800), (hit > 0 ? .3 : .16) * rnd(.5, 1.2)); }
}
const env = (g, t, v, dur, a = .003) => { v = Math.max(.0002, v * vol); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dur); };
const hiss = (f, dur, v, to = f, type = 'lowpass', at = 0, wet = 0, src = noise) => { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = src; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur); env(g, t, v * (type === 'bandpass' ? 2.6 : type === 'lowpass' ? 1.5 : 1), dur); s.connect(b); b.connect(g); g.connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(echo); } s.start(t, Math.random()); s.stop(t + dur + .05); };
const tone = (type, f, to, dur, v, at = 0, wet = 0, cut = 0) => { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); env(g, t, v, dur, .012); let n = o; if (cut) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = cut; o.connect(b); n = b; } n.connect(g); g.connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(echo); } o.start(t); o.stop(t + dur + .05); };
// byggstenar: duns, knäck, skräp som faller, metall
const thump = (f, to, dur, v, at = 0, wet = 0) => tone('sine', f, to, dur, v, at, wet), snap = (f, v, at = 0) => hiss(f, .022, v, f * .6, 'bandpass', at);
const debris = (n, over, v, lo = 500, hi = 2200) => { for (let i = 0; i < n; i++) { const a = .06 + Math.random() ** 1.5 * over; hiss(rnd(lo, hi), rnd(.03, .1), v * (1 - a / over * .6), 260, 'bandpass', a); } };
const metal = (f, dur, v, at = 0) => [1, 2.76, 5.4, 8.9].forEach((m, i) => tone('sine', f * m, f * m * .995, dur / (1 + i * .6), v / (1 + i), at, .4));
const roar = (k, v) => { const g = rnd(.94, 1.06) * k; tone('sawtooth', 92 * g, 44 * g, 1.5, .34 * v, 0, .7, 900); tone('sawtooth', 97 * g, 40 * g, 1.4, .3 * v, .02, .7, 700); tone('square', 47 * g, 27 * g, 1.6, .28 * v, 0, .3, 400); for (let i = 0; i < 9; i++) hiss(rnd(500, 1100) * k, .11, .34 * v * (1 - i / 14), 240, 'bandpass', .05 + i * .11, .5); hiss(1700 * k, 1.2, .3 * v, 260, 'lowpass', 0, .8); };
const boomS = (v = 1, size = 1) => { hiss(5200, .05, .6 * v, 900); thump(125 / size, 27, .75 * size, .95 * v, 0, .3); hiss(900, .55 * size, .8 * v, 70, 'lowpass', 0, .8); hiss(320, 1.2 * size, .7 * v, 45, 'lowpass', .05, .5, brown); debris(6, .7, .24 * v); };
const drumroll = () => [0, .09, .18, .3].forEach(t => tone('sine', 120, 45, .2, .4, t));
const S = {
  flap: () => { hiss(420, .26, .22, 90); thump(70, 38, .16, .12); }, dive: () => { hiss(260, .75, .5, 2300, 'bandpass'); hiss(900, .6, .16, 4200, 'highpass', .1); tone('sawtooth', 70, 150, .6, .08, 0, 0, 500); },
  // dyket biter: knäck, köttig duns och metall
  bite: () => { snap(2600, .8); snap(1500, .7, .025); snap(900, .6, .055); thump(150, 38, .34, 1.5, 0, .25); hiss(1300, .2, .6, 160, 'lowpass', 0, .4); metal(rnd(420, 620), .16, .07, .02); debris(4, .3, .2); },
  die: e => { const m = e?.unit === 'soldier' || e?.unit === 'archer' ? 1 : e?.unit === 'golem' || e?.unit === 'troll' || e?.unit === 'ballista' ? .55 : .8; thump(150 * m, 48, .16, .6); hiss(1500 * m, .09, .3, 300); if (Math.random() < .5) tone('sawtooth', rnd(190, 260) * m, 90 * m, .2, .07, .01, 0, 900); if (m > .9) metal(rnd(900, 1500), .1, .035, .06); else debris(5, .4, .25); },
  // du tar skada: ju hårdare slag desto mer tyngd, och draken morrar till när det gör riktigt ont
  ouch: (e, D) => { const k = Math.min(1, (e?.n || 5) / ((D?.maxHp || 100) * .12)); if (k < .12) return snap(700, .16); thump(130, 40, .16 + .22 * k, .5 + .9 * k); hiss(1600, .1 + .1 * k, .3 + .35 * k, 250); snap(2100, .3 + .3 * k, .01); if (k > .6) { tone('sawtooth', rnd(100, 125), 52, .5, .26, .03, .4, 700); hiss(700, .35, .25, 200, 'bandpass', .04); } },
  clash: () => { metal(rnd(700, 1500), .16, .07); snap(rnd(2500, 5000), .14); },
  coin: () => { tone('sine', 1180, 1180, .1, .13); tone('sine', 1770, 1770, .2, .12, .06); }, hoard: () => [0, .07, .14, .21].forEach((t, i) => tone('sine', 880 * 1.19 ** i, 880 * 1.19 ** i, .3, .13, t)),
  level: () => [392, 494, 587, 784].forEach((f, i) => tone('triangle', f, f, .6, .2, i * .09)),
  collapse: () => { boomS(.8, 1.3); debris(20, 1.7, .42, 220, 1500); hiss(240, 1.9, .8, 40, 'lowpass', .1, .6, brown); [.25, .55, .9].forEach(t => thump(rnd(70, 100), 32, .3, .4, t)); },
  shoot: e => { if (e?.kind === 'orb') { tone('sawtooth', 170, 420, .3, .1, 0, .5, 1300); hiss(900, .3, .22, 2600, 'bandpass', 0, .3); } else { snap(1900, .5); tone('triangle', 210, 85, .16, .3); hiss(3000, .2, .14, 900, 'bandpass', .02); } },
  zap: () => { hiss(2600, .16, .3, 400, 'bandpass'); thump(160, 60, .14, .25); }, arc: () => { hiss(6500, .07, .3, 1800, 'highpass'); snap(3500, .3, .03); },
  boom: e => boomS(Math.min(1, .55 + (e?.r || 4) * .05), Math.min(1.6, .7 + (e?.r || 4) * .07)),
  nova2: () => { thump(150, 32, .6, .7, 0, .4); hiss(500, .7, .5, 3200, 'bandpass', 0, .6); tone('sawtooth', 120, 300, .4, .14, 0, .5, 1200); },
  strike: e => { if (e?.soft) return S.arc(); hiss(8000, .04, 1, 2500, 'highpass'); [.03, .07, .13].forEach(t => snap(rnd(2500, 6000), .7, t)); hiss(1500, .5, .7, 90, 'lowpass', .02, 1); thump(95, 26, .9, .7, .03, .4); hiss(200, 1.6, .7, 45, 'lowpass', .15, .5, brown); },
  nova: () => { hiss(7000, .9, .4, 900, 'highpass', 0, .5); thump(140, 34, .6, .6); [1320, 1760, 2200].forEach((f, i) => tone('sine', f, f * .5, .7, .07, i * .05, .6)); debris(9, .6, .2, 3000, 7000); },
  stomp: () => { thump(92, 24, .8, 1, 0, .4); hiss(420, .5, .8, 55, 'lowpass', 0, .7); debris(9, .8, .3, 250, 1300); }, surface: () => { hiss(1600, 1.1, .6, 200, 'lowpass', 0, .5); thump(70, 28, .6, .5); },
  // bossen laddar: stigande ton i guld, dovt varningshorn i rött
  windup: e => { if (e?.red) { tone('sawtooth', 98, 82, .95, .3, 0, .6, 620); tone('sawtooth', 104, 87, .95, .24, 0, .6, 620); hiss(180, .95, .6, 700, 'lowpass', 0, 0, brown); } else { tone('triangle', 330, 880, .85, .3, 0, .5); tone('sine', 660, 1760, .85, .08, 0, .5); [.0, .22, .4, .54, .65].forEach(t => snap(4200, .16, t)); } },
  crack: () => { snap(1800, 1); metal(160, .8, .25); thump(110, 35, .5, .9, 0, .4); debris(14, .9, .4, 400, 2200); }, mist: () => hiss(500, 1.1, .5, 2400, 'bandpass', 0, .7), blink: () => { hiss(2400, .4, .4, 400, 'bandpass', 0, .7); tone('sine', 700, 200, .4, .15, 0, .6); }, taught: () => S.level(),
  stagger: () => { boomS(.8, .9); metal(210, 1.1, .34); metal(317, .8, .18, .02); snap(3200, .9); tone('sawtooth', 130, 48, .8, .25, .08, .6, 800); }, dodge: () => { hiss(1400, .22, .4, 5200, 'bandpass'); tone('sine', 990, 1480, .16, .1, .04, .4); }, rfire: () => { hiss(300, .7, .8, 1600, 'bandpass', 0, .5); thump(90, 30, .6, .7); },
  grab: () => { tone('triangle', 200, 90, .18, .3); hiss(500, .15, .25, 150); }, throw: () => hiss(400, .3, .35, 1400, 'bandpass'), nograb: () => tone('square', 140, 110, .1, .06), quest: () => [523, 659, 784].forEach((f, i) => tone('triangle', f, f, .35, .15, i * .13)), egg: () => S.hoard(), buy: () => { S.coin(); S.hoard(); },
  questEnd: () => {}, item: () => { tone('triangle', 660, 990, .16, .1); tone('sine', 1480, 1480, .18, .07, .08); }, equip: () => { tone('square', 1500, 500, .14, .05); hiss(2500, .12, .12, 600); }, melt: () => { hiss(900, .5, .25, 200); S.coin(); }, travel: () => hiss(200, .9, .5, 2200, 'bandpass'), site: () => S.collapse(), opened: () => { S.level(); hiss(6000, .8, .3, 400); }, freed: () => { S.level(); setTimeout(S.level, 380); }, attack: () => S.hunters(), battle: () => drumroll(), lost: () => { drumroll(); tone('sawtooth', 220, 82, 1.2, .16); }, homeHit: () => S.lost(), held: () => S.level(), ambush: () => drumroll(), woke: () => roar(.6, 1), beacon: () => { hiss(500, .8, .5, 1800); S.coin(); }, forge: () => { for (const t of [0, .16, .32]) setTimeout(() => tone('square', 1900, 620, .16, .05), t * 1000); }, relic: () => { S.level(); S.coin(); }, reborn: () => S.level(), twin: () => S.hunters(), raid: () => S.hunters(), netted: () => { hiss(1800, .3, .35, 300); tone('triangle', 260, 90, .25, .2); }, hooked: () => { hiss(3500, .2, .4, 500, 'highpass'); tone('sawtooth', 180, 420, .3, .14); }, snap: () => { tone('triangle', 900, 120, .18, .3); hiss(2500, .25, .5, 200); }, chief: () => { S.level(); S.hoard(); }, lair: () => S.level(), saved: () => S.hoard(), back: () => S.coin(), alarm: () => [0, .22].forEach(t => { tone('sawtooth', 330, 330, .18, .1, t); tone('sawtooth', 247, 247, .18, .08, t); }), capture: () => { drumroll(); [294, 392, 494].forEach((f, i) => tone('sawtooth', f, f, .5, .09, .1 + i * .12)); }, tribute: () => { S.capture(); S.hoard(); }, income: () => S.coin(), found: () => [659, 988, 1319].forEach((f, i) => tone('sine', f, f, .7, .1, i * .11)), guarded: () => S.nograb(), chest: () => { hiss(600, .3, .3, 200); S.hoard(); }, shrine: () => [523, 784, 1047, 1568].forEach((f, i) => tone('sine', f, f * 1.01, 1.2, .09, i * .08)), nest: () => { S.level(); hiss(400, .5, .3, 120); }, miniboss: () => { roar(.8, .8); S.level(); }, evolve: () => { roar(.9, 1); S.level(); }, erupt: () => { hiss(300, 2, .6, 40); tone('sine', 55, 26, 1.6, .5); },
  roar: () => roar(1, 1), rival: () => roar(.72, 1.1), warn: () => tone('sawtooth', 70, 130, .6, .2, 0, .6, 700), rivalDead: () => { roar(.6, 1); S.collapse(); }, fall: () => roar(1.3, .8), hunters: () => { tone('sawtooth', 294, 294, .35, .11); tone('sawtooth', 392, 392, .6, .11, .32); }, loot: () => tone('square', 200, 140, .15, .06), pick: () => { tone('sine', 520, 780, .2, .18); },
};
const GAP = { boom: .12, strike: .12, stomp: .2, die: .07, clash: .16, ouch: .14, zap: .1, dodge: .1, windup: .2, stagger: .3, shoot: .1, arc: .07, coin: .04, collapse: .35, bite: .09 };
// det som händer långt bort hörs svagare
const FAR = new Set(['die', 'clash', 'shoot', 'zap', 'boom', 'strike', 'stomp', 'collapse', 'arc', 'bite']);
export function play(n, e, D) {
  if (!ac || muted || !S[n]) return; const t = ac.currentTime; if (t - (last[n] ?? -9) < (GAP[n] || 0)) return;
  vol = FAR.has(n) && D && e?.x !== undefined ? 1 / (1 + (Math.max(0, Math.hypot(e.x - D.x, (e.z ?? D.z) - D.z) - 12) / 22) ** 2) : 1; if (vol < .04) return; last[n] = t; S[n](e, D); vol = 1;
}
