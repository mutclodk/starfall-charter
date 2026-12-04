// WebAudio synth blips, fully guarded: if AudioContext is unavailable or
// the tab is muted, every call is a silent no-op. No audio assets.
export function makeAudio() {
  return { ctx: null, enabled: true };
}

function ensureCtx(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio.ctx = new AC();
    return audio.ctx;
  } catch {
    return null;
  }
}

export function blip(audio, freq, dur, type, gain) {
  if (!audio.enabled) return;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.05, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Audio must never break the game.
  }
}

export function sfx(audio, name) {
  if (name === 'scan') blip(audio, 880, 0.12, 'sine', 0.04);
  else if (name === 'found') {
    blip(audio, 660, 0.1, 'sine', 0.05);
    blip(audio, 990, 0.16, 'sine', 0.05);
  } else if (name === 'mine') blip(audio, 220, 0.08, 'square', 0.03);
  else if (name === 'hit') blip(audio, 110, 0.2, 'sawtooth', 0.06);
  else if (name === 'coin') blip(audio, 1320, 0.1, 'triangle', 0.05);
  else if (name === 'flare') blip(audio, 440, 0.3, 'sawtooth', 0.05);
  else if (name === 'win') {
    blip(audio, 523, 0.14, 'triangle', 0.05);
    blip(audio, 784, 0.2, 'triangle', 0.05);
  }
}
