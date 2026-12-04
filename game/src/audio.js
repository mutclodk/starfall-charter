// STARFALL CHARTER — audio.js
// WebAudio synth blips only — no audio assets, no network. Everything is
// guarded: audio starts on the first user gesture and every call is safe
// before the context exists.

let ctx = null;
let master = null;
let enabled = true;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  } catch (err) {
    ctx = null;
  }
}

export function setAudioEnabled(v) {
  enabled = !!v;
}

export function audioOn() {
  return enabled && !!ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || !enabled) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch (err) { /* audio is cosmetic; never break the game */ }
}

export const sfx = {
  thrust() { tone(90, 0.08, 'sawtooth', 0.12, 140); },
  scanTick() { tone(880, 0.06, 'sine', 0.25); },
  scanDone() { tone(660, 0.12, 'sine', 0.4, 990); tone(990, 0.18, 'sine', 0.3, 1320); },
  mine() { tone(220, 0.07, 'square', 0.18, 330); },
  pickup() { tone(520, 0.1, 'triangle', 0.35, 780); },
  hit() { tone(140, 0.2, 'sawtooth', 0.5, 60); },
  alarm() { tone(440, 0.16, 'square', 0.3, 440); tone(330, 0.16, 'square', 0.3, 330); },
  contract() { tone(523, 0.1, 'triangle', 0.35); tone(784, 0.16, 'triangle', 0.3); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => tone(f, 0.25, 'triangle', 0.35), i * 140);
    });
  },
  lose() {
    [392, 311, 233].forEach((f, i) => {
      setTimeout(() => tone(f, 0.3, 'sawtooth', 0.25), i * 180);
    });
  },
};
