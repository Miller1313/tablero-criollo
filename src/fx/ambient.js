// Sonido ambiente de la naturaleza: cascada, pájaros y selva (sintetizado, sin archivos)
import { settings } from "../store.js";

let ctx = null, master = null, running = false, birdTimer = null, nodes = [];

function make() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return false;
  ctx = new C();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  // ruido "marrón" para la cascada
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
  }
  const water = ctx.createBufferSource(); water.buffer = buf; water.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900;
  const wg = ctx.createGain(); wg.gain.value = 0.55;
  water.connect(lp); lp.connect(wg); wg.connect(master);
  // brillo del agua
  const hiBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const hd = hiBuf.getChannelData(0);
  for (let i = 0; i < len; i++) hd[i] = Math.random() * 2 - 1;
  const hiss = ctx.createBufferSource(); hiss.buffer = hiBuf; hiss.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2400; bp.Q.value = 0.6;
  const hg = ctx.createGain(); hg.gain.value = 0.05;
  hiss.connect(bp); bp.connect(hg); hg.connect(master);
  water.start(); hiss.start();
  nodes = [water, hiss];
  return true;
}

function chirp(t0, f0, f1, dur, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  o.type = "sine";
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  if (p) { p.pan.value = Math.random() * 1.6 - 0.8; g.connect(p); p.connect(master); } else g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function bird() {
  if (!running) return;
  const t = ctx.currentTime + 0.05;
  const kind = Math.floor(Math.random() * 4);
  if (kind === 0) for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) chirp(t + i * 0.12, 2600 + Math.random() * 600, 3800 + Math.random() * 500, 0.08, 0.05);
  else if (kind === 1) { chirp(t, 1800, 2900, 0.18, 0.05); chirp(t + 0.22, 2900, 1700, 0.25, 0.045); }
  else if (kind === 2) for (let i = 0; i < 6; i++) chirp(t + i * 0.06, 4200, 3600, 0.045, 0.03);
  else { chirp(t, 900, 1300, 0.3, 0.04); chirp(t + 0.35, 1300, 800, 0.35, 0.035); }
  birdTimer = setTimeout(bird, 1800 + Math.random() * 4200);
}

export const ambient = {
  level() { if (ctx && running) master.gain.setTargetAtTime(0.32 * settings.volume * (settings.musicVol ?? 0.8), ctx.currentTime, 0.2); },
  start() {
    if (!settings.ambient || !settings.sound) return;
    if (!ctx && !make()) return;
    if (ctx.state === "suspended") ctx.resume();
    if (running) return;
    running = true;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.32 * settings.volume * (settings.musicVol ?? 0.8), ctx.currentTime + 1.5);
    bird();
  },
  stop() {
    if (!ctx || !running) return;
    running = false;
    clearTimeout(birdTimer);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
  },
};
