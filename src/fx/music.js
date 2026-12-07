// Música de fondo sintetizada: una melodía distinta para cada escenario.
// Durante el "tiempo de saqueo" cambia a un ambiente oscuro.
import { settings } from "../store.js";
import { audioCtx } from "./sound.js";

const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
// escala (notas MIDI), tempo (s por paso), timbre, patrón de bajo
const SONGS = {
  selva: { scale: [60, 62, 64, 67, 69, 72, 74], step: 0.28, wave: "triangle", bass: [48, 48, 55, 53], perc: true },
  llanos: { scale: [62, 64, 66, 67, 69, 71, 74], step: 0.22, wave: "triangle", bass: [50, 57, 50, 57], perc: true, harp: true },
  playa: { scale: [65, 67, 69, 72, 74, 77, 79], step: 0.3, wave: "sine", bass: [53, 53, 48, 50], perc: true },
  get coro() { return this.medanos; },
  medanos: { scale: [62, 63, 66, 67, 69, 70, 74], step: 0.34, wave: "sawtooth", bass: [50, 50, 51, 50], perc: false },
  andes: { scale: [57, 60, 62, 64, 67, 69, 72], step: 0.36, wave: "sine", bass: [45, 52, 50, 48], perc: false, flute: true },
  delta: { scale: [55, 58, 60, 62, 65, 67, 70], step: 0.3, wave: "triangle", bass: [43, 43, 46, 48], perc: true },
};
let timer = null, gain = null, song = null, beat = 0, mood = "normal", nextT = 0;

function note(c, f, t, dur, type, vol) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(gain); o.start(t); o.stop(t + dur + 0.05);
}
function hit(c, t, vol, freq) {
  const len = 0.08, b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; f.type = "bandpass"; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(gain); s.start(t);
}

function schedule() {
  const c = audioCtx(); if (!c || !song) return;
  const vol = settings.sound && settings.music !== false ? settings.volume * 0.5 * (settings.musicVol ?? 0.8) : 0;
  gain.gain.setTargetAtTime(vol, c.currentTime, 0.3);
  if (nextT < c.currentTime) nextT = c.currentTime + 0.05;
  while (nextT < c.currentTime + 0.6) {
    const t = nextT, b = beat++;
    if (mood === "storm") {
      const step = 0.5;
      if (b % 8 === 0) note(c, N(38), t, 3.8, "sawtooth", 0.08);
      if (b % 8 === 0) note(c, N(41), t, 3.8, "sawtooth", 0.05);
      if (b % 4 === 2) note(c, N([62, 63, 61, 66][(b >> 2) % 4]), t, 1.2, "sine", 0.05);
      if (b % 2 === 0) hit(c, t, 0.12, 120);
      nextT += step;
      continue;
    }
    const S = song, st = S.step;
    if (b % 8 === 0) note(c, N(S.bass[(b >> 3) % S.bass.length]), t, st * 7, "sine", 0.12);
    if (b % 8 === 4) note(c, N(S.bass[(b >> 3) % S.bass.length] + 7), t, st * 3, "sine", 0.06);
    // melodía: paseo aleatorio por la escala, con silencios
    if (Math.random() < 0.62) {
      melodyIdx = Math.max(0, Math.min(S.scale.length - 1, melodyIdx + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
      note(c, N(S.scale[melodyIdx] + (S.flute ? 12 : 0)), t, st * (Math.random() < 0.3 ? 2.5 : 1.3), S.wave, S.wave === "sawtooth" ? 0.025 : 0.06);
      if (S.harp && b % 2 === 0) note(c, N(S.scale[(melodyIdx + 2) % S.scale.length]), t + st / 2, st, "triangle", 0.03);
    }
    if (S.perc) { if (b % 4 === 0) hit(c, t, 0.18, 180); if (b % 4 === 2) hit(c, t, 0.08, 2500); }
    nextT += st;
  }
}
let melodyIdx = 3;

export const music = {
  start(theme) {
    const c = audioCtx(); if (!c) return;
    this.stop();
    song = SONGS[theme] || SONGS.selva;
    gain = c.createGain(); gain.gain.value = 0; gain.connect(c.destination);
    beat = 0; mood = "normal"; nextT = 0;
    timer = setInterval(schedule, 200);
  },
  mood(m) { mood = m; },
  stop() {
    clearInterval(timer); timer = null; song = null;
    if (gain) { const g = gain; try { g.gain.setTargetAtTime(0, g.context.currentTime, 0.2); } catch {} setTimeout(() => g.disconnect(), 800); gain = null; }
  },
};
