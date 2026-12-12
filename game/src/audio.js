// Tiny WebAudio sound effects, synthesized in code: no audio files needed.

let ctx = null;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, length, type, gainValue) {
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, ac.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + length + 0.02);
}

export function playStep() { tone(180, 0, 0.05, 'triangle', 0.05); }
export function playBump() { tone(90, 0, 0.09, 'square', 0.06); }
export function playKey() { tone(880, 0, 0.12, 'sine', 0.12); tone(1318, 0.09, 0.18, 'sine', 0.12); }
export function playGate() { tone(140, 0, 0.25, 'sawtooth', 0.08); tone(196, 0.12, 0.3, 'sawtooth', 0.07); }
export function playOil() { tone(520, 0, 0.1, 'sine', 0.1); tone(760, 0.07, 0.14, 'sine', 0.1); }
export function playWin() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.22, 'triangle', 0.12)); }
export function playLose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.13, 0.22, 'triangle', 0.1)); }
export function unlockAudio() { ensureContext(); }
