// Small synthesized sounds and a gentle music loop (no files). Silent until the first tap; sound and music each have a switch.
import { musicOn, soundOn } from '../prefs.js';

let ctx                      = null, streak = 0, lastPop = 0;

function tone(freq        , start        , length        , type                , volume        )       {
  if (!ctx) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain(), t0 = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

                                                                         

// A short buzz for big moments only, at most once every 3 s (pops no longer buzz: in fast games they never stopped).
let lastBuzz = -1e9;
function buzz()       {
  const now = performance.now();
  if (now - lastBuzz < 3000) return;
  lastBuzz = now; navigator.vibrate?.(25);
}

export function play(sound       )       {
  if (!soundOn()) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    if (sound === 'pop') {
      const now = performance.now(); streak = now - lastPop < 1200 ? Math.min(streak + 1, 8) : 0; lastPop = now;
      const up = 2 ** (streak / 12 * 2); // a whole tone higher for every quick pop in a row
      tone(880 * up, 0, 0.07, 'square', 0.05); tone(1320 * up, 0.05, 0.09, 'sine', 0.07);
    }
    else if (sound === 'clink') { // a coin on metal: bright inharmonic partials that die fast
      const f = 2200 + Math.random() * 500;
      tone(f, 0, 0.12, 'sine', 0.06); tone(f * 1.51, 0, 0.09, 'sine', 0.04); tone(f * 2.37, 0.005, 0.06, 'sine', 0.025);
    }
    else if (sound === 'pour') { tone(400, 0, 0.12, 'sine', 0.08); tone(520, 0.08, 0.14, 'sine', 0.07); }
    else if (sound === 'tap') tone(660, 0, 0.08, 'sine', 0.08);
    else if (sound === 'wrong') { tone(220, 0, 0.18, 'triangle', 0.1); tone(170, 0.12, 0.22, 'triangle', 0.1); }
    else { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'sine', 0.12)); buzz(); }
  } catch { /* no audio on this device: stay silent */ }
}

// ---- Background music: a soft pentatonic tune made of short notes, looped while the page is visible.
const TUNE = [0, 4, 7, 9, 7, 4, 2, 4, 0, 2, 4, 7, 9, 12, 9, 7];
const BASS = [0, 0, 5, 5, 7, 7, 5, 5];
let musicTimer = 0, beat = 0;
const note = (semi        )         => 392 * 2 ** (semi / 12);

function musicTick()       {
  if (!ctx || !musicOn() || document.hidden) return;
  tone(note(TUNE[beat % TUNE.length] ), 0, 0.28, 'triangle', 0.025);
  if (beat % 2 === 0) tone(note(BASS[(beat / 2) % BASS.length]  - 24), 0, 0.5, 'sine', 0.03);
  beat++;
}

/** Start or stop the loop to match the switch; call after any user tap (browsers need one before audio). */
export function syncMusic()       {
  if (musicOn()) {
    try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); } catch { return; }
    if (!musicTimer) musicTimer = window.setInterval(musicTick, 300);
  } else if (musicTimer) { clearInterval(musicTimer); musicTimer = 0; }
}
