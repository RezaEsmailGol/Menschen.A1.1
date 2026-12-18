// Short feedback sounds, made with WebAudio so that no audio files are needed.
import { getMemory } from '../engine/store.js';

let ctx = null;
const TUNES = {
  tap: [[520, 0, 0.05]],
  right: [[659, 0, 0.1], [988, 0.09, 0.18]],
  wrong: [[220, 0, 0.14], [175, 0.12, 0.22]],
  done: [[523, 0, 0.12], [659, 0.11, 0.12], [784, 0.22, 0.12], [1047, 0.33, 0.32]],
};

export function play(name) {
  if (getMemory().settings.sound === false || typeof AudioContext === 'undefined') return;
  try {
    ctx ||= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    for (const [freq, at, len] of TUNES[name] || []) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      const t = ctx.currentTime + at;
      osc.type = name === 'wrong' ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.16, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t); osc.stop(t + len + 0.02);
    }
  } catch { /* no audio device */ }
}
