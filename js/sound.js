// 効果音(その場で合成。音声ファイルは使わない)【仮】
let ac, out, noiseBuf;
export function initSound() {
  if (ac) { ac.resume?.(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); const c = ac.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 12; out = ac.createGain(); out.gain.value = .5; out.connect(c).connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ac.resume?.(); });
}
function tone(f, at, len, { type = 'square', v = .2, to, a = .005, det = 0 } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.detune.value = det;
  o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
function noise(at, len, { v = .3, f = 1200, to = f, type = 'bandpass', q = .8, a = .004 } = {}) {
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q;
  b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + len);
  s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + len + .02);
}
const hz = m => 440 * 2 ** ((m - 69) / 12);
const boom = at => { tone(150, at, .7, { type: 'sine', v: .9, to: 34 }); noise(at, .8, { v: .6, f: 2400, to: 90, type: 'lowpass' }); };
const SFX = {
  tap: () => tone(620, 0, .07, { v: .1, to: 880, type: 'triangle' }),
  mode: () => { noise(0, .28, { v: .16, f: 500, to: 4200 }); tone(hz(72), .05, .12, { v: .08 }); tone(hz(79), .12, .16, { v: .08 }); },
  coin: () => { tone(hz(83), 0, .06, { v: .05 }); tone(hz(88), .06, .2, { v: .05 }); },
  slot: () => { tone(hz(67), 0, .06, { v: .09, type: 'triangle' }); tone(hz(74), .05, .1, { v: .09, type: 'triangle' }); },
  wear: () => { noise(0, .16, { v: .16, f: 3000, to: 900 }); [76, 81, 88].forEach((m, i) => tone(hz(m), .05 + i * .05, .16, { v: .09, type: 'triangle' })); },
  nope: () => { tone(170, 0, .1, { v: .14 }); tone(130, .11, .2, { v: .14 }); },
  chain: () => { for (let i = 0; i < 5; i++) { noise(i * .045, .06, { v: .26, f: 5200 - i * 400, q: 9 }); tone(2100 + i * 190, i * .045, .05, { v: .035 }); } tone(105, .02, .16, { v: .2, type: 'triangle' }); },
  buy: () => { noise(0, .05, { v: .3, f: 6000, q: 5 }); [79, 84, 88, 91, 96].forEach((m, i) => { tone(hz(m), .04 + i * .065, .3, { v: .1 }); tone(hz(m - 12), .04 + i * .065, .3, { v: .1, type: 'triangle' }); }); tone(hz(100), .4, .6, { v: .06, type: 'triangle' }); },
  dest: () => { tone(900, 0, .3, { type: 'sine', v: .16, to: 220 }); tone(110, .3, .22, { type: 'sine', v: .5, to: 50 }); [79, 86, 91].forEach((m, i) => tone(hz(m), .42 + i * .07, .22, { v: .1, type: 'triangle' })); },
  // --- レベルアップ ---
  charge: () => { noise(0, 1.55, { v: .34, f: 180, to: 7000, a: 1.4 }); tone(70, 0, 1.55, { type: 'sawtooth', v: .15, to: 860, a: 1.3 }); tone(70, 0, 1.55, { type: 'sawtooth', v: .15, to: 870, a: 1.3, det: 14 }); let t = 0, g = .17; while (t < 1.45) { noise(t, .09, { v: .13 + t * .16, f: 230, to: 120, type: 'lowpass' }); t += g; g = Math.max(.045, g * .87); } },
  bang: () => { boom(0); noise(0, 2.2, { v: .34, f: 7500, to: 2200, type: 'highpass' }); },
  fanfare: () => {
    const lead = [[67, 0, .12], [67, .13, .12], [67, .26, .12], [72, .39, .4], [68, .8, .22], [70, 1.03, .22], [72, 1.26, .2], [70, 1.5, .1], [72, 1.62, 1.6]];
    for (const [m, t, l] of lead) { for (const [o, v] of [[0, .13], [12, .07]]) { tone(hz(m + o), t, l + .1, { type: 'sawtooth', v, det: -7 }); tone(hz(m + o), t, l + .1, { type: 'square', v: v * .7, det: 7 }); } }
    for (const [ch, t, l] of [[[48, 55, 64], .39, .5], [[44, 56, 63], .8, .3], [[46, 58, 65], 1.03, .5], [[48, 60, 64, 67], 1.62, 1.8]]) { ch.forEach(m => tone(hz(m), t, l, { type: 'sawtooth', v: .08 })); boom(t); }
    for (let i = 0; i < 22; i++) tone(hz([84, 88, 91, 96, 100, 103][i % 6] + (i > 11 ? 5 : 0)), 1.7 + i * .06, .24, { v: .035, type: 'triangle' });
  },
  stamp: () => { tone(210, 0, .16, { type: 'sine', v: .6, to: 60 }); noise(0, .12, { v: .3, f: 1800, to: 500 }); },
  reveal: i => { noise(0, .25, { v: .2, f: 900, to: 6500 }); [72, 76, 79, 84].forEach((m, k) => tone(hz(m + i * 2), .1 + k * .035, .4, { v: .08 })); },
  roar: () => { tone(95, 0, 1, { type: 'sawtooth', v: .4, to: 48, a: .1 }); tone(101, 0, 1, { type: 'square', v: .22, to: 52, a: .1 }); noise(0, 1, { v: .4, f: 700, to: 180, a: .12 }); },
  shot: () => tone(500, 0, .35, { type: 'sine', v: .05, to: 1500 }),
  pop: () => { noise(0, .4, { v: .2, f: 1500, to: 260, type: 'lowpass' }); for (let i = 0; i < 5; i++) noise(.1 + i * .05, .04, { v: .07, f: 6500, q: 4 }); },
};
export const sfx = (n, a) => { if (ac && ac.state === 'running') try { SFX[n](a); } catch {} };
export const buzz = p => { try { navigator.vibrate?.(p); } catch {} };
