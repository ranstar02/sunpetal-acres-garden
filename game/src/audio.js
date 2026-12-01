// Sunpetal Acres — WebAudio synth: tiny blips for plant, water, harvest, sell.
// No audio files, no network: every sound is an oscillator + gain envelope.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audioContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** One short tone: frequency slides from `from` to `to` over `seconds`. */
function blip(from, to, seconds, type, volume) {
  if (muted) return;
  const ac = audioContext();
  if (!ac) return;
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(from, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
  gain.gain.setValueAtTime(volume || 0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export function soundPlant() { blip(320, 520, 0.12, 'triangle', 0.14); }
export function soundWater() {
  blip(900, 300, 0.28, 'sine', 0.08);
  setTimeout(() => blip(700, 260, 0.2, 'sine', 0.06), 90);
}
export function soundHarvest() {
  blip(520, 780, 0.1, 'triangle', 0.14);
  setTimeout(() => blip(660, 990, 0.12, 'triangle', 0.12), 80);
}
export function soundSell() {
  blip(660, 660, 0.09, 'square', 0.06);
  setTimeout(() => blip(880, 880, 0.09, 'square', 0.06), 90);
  setTimeout(() => blip(1320, 1320, 0.16, 'square', 0.06), 180);
}
export function soundError() { blip(220, 140, 0.16, 'sawtooth', 0.06); }
export function soundDay() {
  blip(392, 392, 0.12, 'triangle', 0.1);
  setTimeout(() => blip(523, 523, 0.12, 'triangle', 0.1), 120);
  setTimeout(() => blip(659, 659, 0.2, 'triangle', 0.1), 240);
}
export function soundClick() { blip(600, 500, 0.05, 'sine', 0.05); }
