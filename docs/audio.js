// Allt ljud skapas i webbläsaren, så inga ljudfiler behövs.
let mus, musicOff = false, step = 0, nextT = 0, heat = 0, ac, out, noise, fireG, fireF, windG, muted = false, last = {};
export function start() {
  if (ac) { ac.resume?.(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : .7; const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
  mus = ac.createGain(); mus.gain.value = musicOff ? 0 : .5; mus.connect(out);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (type, f) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); return [g, b]; };
  [fireG, fireF] = loop('lowpass', 750); [windG] = loop('bandpass', 320);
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
export function loops(fire, speed, element) { if (!ac) return; const t = ac.currentTime; fireG.gain.setTargetAtTime(fire ? .5 : 0, t, .06); fireF.frequency.setTargetAtTime((element === 'ice' ? 2600 : element === 'bolt' ? 1700 : 700) + Math.random() * 300, t, .05); windG.gain.setTargetAtTime(speed * .004, t, .2); }
const hiss = (f, dur, vol, to = f, type = 'lowpass') => { const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur); };
const tone = (type, f, to, dur, vol, at = 0) => { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur); };
const roar = (k, v) => { tone('sawtooth', 150 * k, 55 * k, 1.3, .3 * v); tone('sawtooth', 163 * k, 48 * k, 1.2, .25 * v); tone('square', 78 * k, 34 * k, 1.4, .16 * v); hiss(1400 * k, 1.2, .5 * v, 240); };
const drumroll = () => [0, .09, .18, .3].forEach(t => tone('sine', 120, 45, .2, .4, t));
const S = {
  flap: () => hiss(300, .28, .22, 90), dive: () => hiss(300, .7, .4, 1500, 'bandpass'), bite: () => { hiss(900, .16, .5, 120); tone('triangle', 120, 45, .2, .4); },
  die: () => tone('triangle', 260 + Math.random() * 90, 90, .14, .1), ouch: () => { tone('square', 150, 70, .12, .14); hiss(600, .1, .2, 200); }, clash: () => tone('triangle', 1500 + Math.random() * 900, 900, .06, .025),
  coin: () => { tone('sine', 1180, 1180, .1, .13); tone('sine', 1770, 1770, .2, .12, .06); }, hoard: () => [0, .07, .14, .21].forEach((t, i) => tone('sine', 880 * 1.19 ** i, 880 * 1.19 ** i, .3, .13, t)),
  level: () => [392, 494, 587, 784].forEach((f, i) => tone('triangle', f, f, .6, .2, i * .09)), collapse: () => { hiss(500, 1.3, .9, 50); tone('sine', 90, 28, .9, .6); }, shoot: () => tone('triangle', 330, 120, .13, .09), arc: () => hiss(5000, .1, .22, 1500, 'highpass'),
  boom: () => { hiss(700, .7, .7, 60); tone('sine', 110, 32, .5, .5); }, strike: () => { hiss(6000, .5, .45, 200, 'lowpass'); tone('sawtooth', 700, 60, .18, .12); }, nova: () => { hiss(7000, .9, .4, 900, 'highpass'); [1320, 1760, 2200].forEach((f, i) => tone('sine', f, f * .5, .7, .07, i * .05)); }, stomp: () => { tone('sine', 80, 25, .6, .7); hiss(300, .4, .6, 60); }, surface: () => hiss(1600, 1.1, .6, 200),
  grab: () => { tone('triangle', 200, 90, .18, .3); hiss(500, .15, .25, 150); }, throw: () => hiss(400, .3, .35, 1400, 'bandpass'), nograb: () => tone('square', 140, 110, .1, .06), quest: () => [523, 659, 784].forEach((f, i) => tone('triangle', f, f, .35, .15, i * .13)), egg: () => S.hoard(), buy: () => { S.coin(); S.hoard(); },
  questEnd: () => {}, item: () => { tone('triangle', 660, 990, .16, .1); tone('sine', 1480, 1480, .18, .07, .08); }, equip: () => { tone('square', 1500, 500, .14, .05); hiss(2500, .12, .12, 600); }, melt: () => { hiss(900, .5, .25, 200); S.coin(); }, travel: () => hiss(200, .9, .5, 2200, 'bandpass'), site: () => S.collapse(), opened: () => { S.level(); hiss(6000, .8, .3, 400); }, freed: () => { S.level(); setTimeout(S.level, 380); }, attack: () => S.hunters(), battle: () => drumroll(), lost: () => { drumroll(); tone('sawtooth', 220, 82, 1.2, .16); }, homeHit: () => S.lost(), held: () => S.level(), ambush: () => drumroll(), woke: () => roar(.6, 1), beacon: () => { hiss(500, .8, .5, 1800); S.coin(); }, forge: () => { for (const t of [0, .16, .32]) setTimeout(() => tone('square', 1900, 620, .16, .05), t * 1000); }, relic: () => { S.level(); S.coin(); }, reborn: () => S.level(), twin: () => S.hunters(), raid: () => S.hunters(), netted: () => { hiss(1800, .3, .35, 300); tone('triangle', 260, 90, .25, .2); }, hooked: () => { hiss(3500, .2, .4, 500, 'highpass'); tone('sawtooth', 180, 420, .3, .14); }, snap: () => { tone('triangle', 900, 120, .18, .3); hiss(2500, .25, .5, 200); }, chief: () => { S.level(); S.hoard(); }, lair: () => S.level(), saved: () => S.hoard(), back: () => S.coin(), alarm: () => [0, .22].forEach(t => { tone('sawtooth', 330, 330, .18, .1, t); tone('sawtooth', 247, 247, .18, .08, t); }), capture: () => { drumroll(); [294, 392, 494].forEach((f, i) => tone('sawtooth', f, f, .5, .09, .1 + i * .12)); }, tribute: () => { S.capture(); S.hoard(); }, income: () => S.coin(), found: () => [659, 988, 1319].forEach((f, i) => tone('sine', f, f, .7, .1, i * .11)), guarded: () => S.nograb(), chest: () => { hiss(600, .3, .3, 200); S.hoard(); }, shrine: () => [523, 784, 1047, 1568].forEach((f, i) => tone('sine', f, f * 1.01, 1.2, .09, i * .08)), nest: () => { S.level(); hiss(400, .5, .3, 120); }, miniboss: () => { roar(.8, .8); S.level(); }, evolve: () => { roar(.9, 1); S.level(); }, erupt: () => { hiss(300, 2, .6, 40); tone('sine', 55, 26, 1.6, .5); },
  roar: () => roar(1, 1), rival: () => roar(.72, 1.1), warn: () => tone('sawtooth', 90, 230, .6, .16), rivalDead: () => { roar(.6, 1); S.collapse(); }, fall: () => roar(1.3, .8), hunters: () => { tone('sawtooth', 294, 294, .35, .11); tone('sawtooth', 392, 392, .6, .11, .32); }, loot: () => tone('square', 200, 140, .15, .06), pick: () => { tone('sine', 520, 780, .2, .18); },
};
const GAP = { boom: .08, strike: .06, stomp: .2, die: .05, clash: .13, ouch: .12, shoot: .08, arc: .07, coin: .04, collapse: .1, bite: .05 };
export function play(n) { if (!ac || muted || !S[n]) return; const t = ac.currentTime; if (t - (last[n] ?? -9) < (GAP[n] || 0)) return; last[n] = t; S[n](); }
