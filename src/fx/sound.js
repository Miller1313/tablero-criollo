// Sonidos sintetizados con Web Audio (no necesitan archivos)
import { settings } from "../store.js";

let ctx = null, master = null, noiseBuf = null;

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
  master.gain.value = settings.sound ? settings.volume : 0;
  return ctx;
}

export function unlockAudio() { ac(); }
export function audioCtx() { return ac(); }

function tone(freq, t0, dur, { type = "sine", vol = 0.3, slide = 0, attack = 0.005 } = {}) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), c.currentTime + t0 + dur);
  g.gain.setValueAtTime(0.0001, c.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
  o.connect(g); g.connect(master);
  o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
}

function noise(t0, dur, { vol = 0.3, freq = 2000, q = 1, type = "bandpass", sweep = 0 } = {}) {
  const c = ac(); if (!c) return;
  const s = c.createBufferSource(); s.buffer = noiseBuf;
  const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, c.currentTime + t0);
  if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(30, freq * sweep), c.currentTime + t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, c.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(c.currentTime + t0, Math.random()); s.stop(c.currentTime + t0 + dur + 0.05);
}

export const sfx = {
  thunder() {
    noise(0, 0.25, { vol: 0.5, freq: 3000, q: 0.6, type: "highpass" });
    noise(0.05, 2.2, { vol: 0.7, freq: 400, q: 0.4, type: "lowpass", sweep: 0.15 });
    noise(0.4, 1.6, { vol: 0.45, freq: 160, q: 0.5, type: "lowpass" });
  },
  pop() { tone(520, 0, 0.08, { type: "sine", vol: 0.2, slide: 1.8 }); tone(900, 0.06, 0.08, { type: "triangle", vol: 0.12 }); },
  click() { tone(660, 0, 0.06, { type: "triangle", vol: 0.15 }); },
  dice() {
    // golpes de dado rodando sobre la mesa, cada vez más espaciados
    let t = 0;
    for (let i = 0; i < 14; i++) {
      noise(t, 0.05, { vol: 0.35 - i * 0.018, freq: 1800 + Math.random() * 1600, q: 3 });
      tone(180 + Math.random() * 120, t, 0.04, { type: "square", vol: 0.05 });
      t += 0.045 + i * 0.012;
    }
  },
  diceLand() { noise(0, 0.12, { vol: 0.4, freq: 900, q: 2 }); tone(140, 0, 0.12, { vol: 0.25 }); },
  step(i = 0) { tone(520 + (i % 6) * 40, 0, 0.07, { type: "triangle", vol: 0.12 }); noise(0, 0.04, { vol: 0.08, freq: 3000 }); },
  coin() { tone(988, 0, 0.09, { type: "square", vol: 0.1 }); tone(1319, 0.08, 0.25, { type: "square", vol: 0.1 }); },
  lose() { tone(392, 0, 0.18, { type: "sawtooth", vol: 0.1 }); tone(311, 0.16, 0.18, { type: "sawtooth", vol: 0.1 }); tone(233, 0.32, 0.35, { type: "sawtooth", vol: 0.1 }); },
  points() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.18, { type: "triangle", vol: 0.12 })); },
  ladder(ok = true) {
    if (ok) [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.14, { type: "triangle", vol: 0.13 }));
    else [392, 370, 349].forEach((f, i) => tone(f, i * 0.12, 0.16, { type: "triangle", vol: 0.12 }));
  },
  tunnel() { noise(0, 1.2, { vol: 0.35, freq: 400, q: 0.8, type: "lowpass", sweep: 5 }); tone(90, 0, 1.1, { vol: 0.2, slide: 2.2 }); },
  whirl() {
    const c = ac(); if (!c) return;
    noise(0, 1.6, { vol: 0.35, freq: 300, q: 4, sweep: 8 });
    for (let i = 0; i < 10; i++) tone(300 + i * 60, i * 0.13, 0.2, { type: "sine", vol: 0.06, slide: 1.6 });
  },
  card() { noise(0, 0.18, { vol: 0.25, freq: 5000, q: 0.7, type: "highpass" }); tone(880, 0.12, 0.2, { type: "triangle", vol: 0.1 }); },
  question() { [659, 784, 659, 988].forEach((f, i) => tone(f, i * 0.12, 0.14, { type: "triangle", vol: 0.1 })); },
  tick() { tone(1200, 0, 0.03, { type: "square", vol: 0.05 }); },
  correct() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.25, { type: "triangle", vol: 0.14 })); },
  wrong() { tone(220, 0, 0.35, { type: "sawtooth", vol: 0.13, slide: 0.6 }); tone(165, 0.25, 0.4, { type: "sawtooth", vol: 0.11, slide: 0.7 }); },
  shop() { [1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.05, 0.12, { type: "sine", vol: 0.12 })); },
  buy() { tone(1568, 0, 0.08, { type: "square", vol: 0.08 }); tone(2093, 0.07, 0.2, { type: "square", vol: 0.08 }); noise(0, 0.15, { vol: 0.1, freq: 6000 }); },
  throwCoco() { noise(0, 0.5, { vol: 0.3, freq: 800, q: 1, sweep: 3 }); tone(600, 0, 0.45, { type: "sine", vol: 0.08, slide: 0.4 }); },
  boom() {
    noise(0, 1.3, { vol: 0.9, freq: 1200, q: 0.6, type: "lowpass", sweep: 0.06 });
    tone(80, 0, 0.9, { vol: 0.6, slide: 0.35 });
    tone(45, 0.05, 1.1, { vol: 0.5, slide: 0.5 });
    noise(0.05, 0.5, { vol: 0.3, freq: 4000, q: 0.5, type: "highpass", sweep: 0.3 });
  },
  zap() { tone(1800, 0, 0.35, { type: "sawtooth", vol: 0.08, slide: 0.2 }); noise(0, 0.35, { vol: 0.15, freq: 3000, q: 2, sweep: 0.3 }); },
  slip() { tone(900, 0, 0.5, { type: "sine", vol: 0.15, slide: 0.25 }); noise(0.05, 0.3, { vol: 0.15, freq: 2500, q: 1 }); },
  star() { for (let i = 0; i < 12; i++) tone(1047 * Math.pow(1.122, i % 6), i * 0.06, 0.18, { type: "triangle", vol: 0.08 }); },
  shield() { tone(440, 0, 0.6, { type: "sine", vol: 0.15, slide: 2 }); tone(660, 0.05, 0.6, { type: "sine", vol: 0.1, slide: 2 }); noise(0, 0.4, { vol: 0.08, freq: 6000, q: 3 }); },
  mushroom() { [262, 392, 523, 784, 1047].forEach((f, i) => tone(f, i * 0.06, 0.12, { type: "square", vol: 0.08 })); },
  banana() { tone(500, 0, 0.12, { type: "triangle", vol: 0.12, slide: 1.5 }); noise(0.05, 0.12, { vol: 0.15, freq: 1500 }); },
  swap() { tone(400, 0, 0.4, { type: "sine", vol: 0.12, slide: 2.5 }); tone(1000, 0, 0.4, { type: "sine", vol: 0.12, slide: 0.4 }); },
  turn() { tone(784, 0, 0.1, { type: "sine", vol: 0.12 }); tone(1175, 0.1, 0.2, { type: "sine", vol: 0.12 }); },
  win() {
    const m = [523, 659, 784, 1047, 784, 1047, 1319, 1568];
    m.forEach((f, i) => { tone(f, i * 0.14, 0.3, { type: "square", vol: 0.08 }); tone(f / 2, i * 0.14, 0.3, { type: "triangle", vol: 0.08 }); });
    for (let i = 0; i < 16; i++) noise(1.2 + i * 0.07, 0.15, { vol: 0.12, freq: 3000 + Math.random() * 4000, q: 2 });
  },
  kill() { tone(1200, 0, 0.25, { type: "square", vol: 0.1, slide: 0.15 }); noise(0, 0.3, { vol: 0.2, freq: 2000, q: 1 }); },
  join() { tone(660, 0, 0.1, { type: "triangle", vol: 0.12 }); tone(990, 0.08, 0.15, { type: "triangle", vol: 0.12 }); },
};

export function vibrate(ms) {
  if (settings.vibrate && navigator.vibrate) try { navigator.vibrate(ms); } catch {}
}
