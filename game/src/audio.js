// Tiny WebAudio synth: no audio files, every sound is a few oscillators.

let context = null;
let enabled = true;

export function soundEnabled() {
  return enabled;
}

export function toggleSound() {
  enabled = !enabled;
  return enabled;
}

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, seconds, type, gain, slideTo) {
  if (!enabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export function playSound(name) {
  if (!enabled) return;
  switch (name) {
    case 'card': tone(520, 0.09, 'triangle', 0.08, 760); break;
    case 'hit': tone(160, 0.14, 'sawtooth', 0.12, 70); break;
    case 'bigHit': tone(110, 0.28, 'sawtooth', 0.16, 45); tone(330, 0.2, 'square', 0.06, 90); break;
    case 'block': tone(240, 0.12, 'square', 0.07, 180); break;
    case 'burn': tone(700, 0.22, 'sawtooth', 0.05, 240); break;
    case 'hurt': tone(220, 0.2, 'triangle', 0.13, 110); break;
    case 'gold': tone(880, 0.1, 'sine', 0.09); setTimeout(() => tone(1320, 0.14, 'sine', 0.09), 70); break;
    case 'draft': tone(440, 0.12, 'sine', 0.09); setTimeout(() => tone(660, 0.16, 'sine', 0.09), 90); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'triangle', 0.1), i * 120)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.1), i * 150)); break;
    case 'click': tone(640, 0.05, 'sine', 0.05); break;
    case 'turn': tone(392, 0.1, 'triangle', 0.07, 330); break;
    default: break;
  }
}
