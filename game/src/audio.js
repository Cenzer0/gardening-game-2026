// Taman Panen — tiny synthesised sounds (WebAudio, no audio files).
// One clear job: a blip for planting, a splash for watering, a chime for harvest.
let ctx = null;

function audioCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, when = 0) {
  const ac = audioCtx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, ac.currentTime + when);
    g.gain.exponentialRampToValueAtTime(gain, ac.currentTime + when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(ac.currentTime + when);
    osc.stop(ac.currentTime + when + dur + 0.05);
  } catch {
    // Sound is garnish: never break the game.
  }
}

export function playPlantSound() { tone(420, 0.09, 'triangle', 0.12); tone(640, 0.08, 'triangle', 0.08, 0.06); }
export function playWaterSound() { tone(900, 0.16, 'sine', 0.07); tone(620, 0.2, 'sine', 0.06, 0.08); }
export function playHarvestSound() { tone(660, 0.1, 'sine', 0.12); tone(880, 0.12, 'sine', 0.12, 0.09); tone(1320, 0.16, 'sine', 0.09, 0.18); }
export function playCoinSound() { tone(990, 0.09, 'square', 0.05); tone(1320, 0.14, 'square', 0.05, 0.08); }
export function playDaySound() { tone(523, 0.12, 'triangle', 0.1); tone(784, 0.18, 'triangle', 0.1, 0.1); }
export function playErrorSound() { tone(180, 0.15, 'sawtooth', 0.06); }
