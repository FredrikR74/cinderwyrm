// Allt ljud skapas i webbläsaren, så inga ljudfiler behövs.
let ac, out, noise, fireG, fireF, windG, muted = false, last = {};
export function start() {
  if (ac) { ac.resume?.(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : .7; const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (type, f) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); return [g, b]; };
  [fireG, fireF] = loop('lowpass', 750); [windG] = loop('bandpass', 320);
}
export const mute = v => { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : .7, ac.currentTime, .05); };
export const sleep = v => { if (ac) v ? ac.suspend() : ac.resume(); };
export function loops(fire, speed, element) { if (!ac) return; const t = ac.currentTime; fireG.gain.setTargetAtTime(fire ? .5 : 0, t, .06); fireF.frequency.setTargetAtTime((element === 'ice' ? 2600 : element === 'bolt' ? 1700 : 700) + Math.random() * 300, t, .05); windG.gain.setTargetAtTime(speed * .004, t, .2); }
const hiss = (f, dur, vol, to = f, type = 'lowpass') => { const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur); };
const tone = (type, f, to, dur, vol, at = 0) => { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur); };
const roar = (k, v) => { tone('sawtooth', 150 * k, 55 * k, 1.3, .3 * v); tone('sawtooth', 163 * k, 48 * k, 1.2, .25 * v); tone('square', 78 * k, 34 * k, 1.4, .16 * v); hiss(1400 * k, 1.2, .5 * v, 240); };
const S = {
  flap: () => hiss(300, .28, .22, 90), dive: () => hiss(300, .7, .4, 1500, 'bandpass'), bite: () => { hiss(900, .16, .5, 120); tone('triangle', 120, 45, .2, .4); },
  die: () => tone('triangle', 260 + Math.random() * 90, 90, .14, .1), ouch: () => { tone('square', 150, 70, .12, .14); hiss(600, .1, .2, 200); }, clash: () => tone('triangle', 1500 + Math.random() * 900, 900, .06, .025),
  coin: () => { tone('sine', 1180, 1180, .1, .13); tone('sine', 1770, 1770, .2, .12, .06); }, hoard: () => [0, .07, .14, .21].forEach((t, i) => tone('sine', 880 * 1.19 ** i, 880 * 1.19 ** i, .3, .13, t)),
  level: () => [392, 494, 587, 784].forEach((f, i) => tone('triangle', f, f, .6, .2, i * .09)), collapse: () => { hiss(500, 1.3, .9, 50); tone('sine', 90, 28, .9, .6); }, shoot: () => tone('triangle', 330, 120, .13, .09), arc: () => hiss(5000, .1, .22, 1500, 'highpass'),
  roar: () => roar(1, 1), rival: () => roar(.72, 1.1), warn: () => tone('sawtooth', 90, 230, .6, .16), rivalDead: () => { roar(.6, 1); S.collapse(); }, fall: () => roar(1.3, .8), hunters: () => { tone('sawtooth', 294, 294, .35, .11); tone('sawtooth', 392, 392, .6, .11, .32); }, loot: () => tone('square', 200, 140, .15, .06), pick: () => { tone('sine', 520, 780, .2, .18); },
};
const GAP = { die: .05, clash: .13, ouch: .12, shoot: .08, arc: .07, coin: .04, collapse: .1, bite: .05 };
export function play(n) { if (!ac || muted || !S[n]) return; const t = ac.currentTime; if (t - (last[n] ?? -9) < (GAP[n] || 0)) return; last[n] = t; S[n](); }
