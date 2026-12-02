// Little WebAudio bleeps, made on the spot — no sound files. The context is
// created on the first user gesture (browsers block audio before that) and
// every call is guarded, so a silent browser never breaks the game.
let context = null;
let muted = false;

export function setMuted(value) { muted = value; }

function audio() {
  if (muted) return null;
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

function beep(freq, seconds, type, when = 0) {
  const ctx = audio();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const start = ctx.currentTime + when;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  } catch {
    // A sound that cannot play is skipped, never thrown.
  }
}

export const sfx = {
  click() { beep(660, 0.07, 'triangle'); },
  steal() { beep(523, 0.1, 'triangle'); beep(784, 0.16, 'triangle', 0.09); },
  miss() { beep(196, 0.22, 'sawtooth'); beep(147, 0.3, 'sawtooth', 0.1); },
  lockpick() { beep(880, 0.06, 'square'); beep(1174, 0.08, 'square', 0.06); },
  win() { [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.18, 'triangle', i * 0.11)); },
};
