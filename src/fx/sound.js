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
  master.gain.value = settings.sound ? settings.volume * (settings.sfxVol ?? 1) : 0;
  return ctx;
}
// límite de sonidos simultáneos: en teléfonos modestos demasiadas voces a la vez crujen y gastan batería
let voices = 0;
const MAXV = 36;
const busy = () => voices >= MAXV;
const track = (node) => { voices++; node.onended = () => { voices--; }; };

export function unlockAudio() { ac(); manifestP.then(preloadAll); }
export function audioCtx() { return ac(); }

function tone(freq, t0, dur, { type = "sine", vol = 0.3, slide = 0, attack = 0.005 } = {}) {
  const c = ac(); if (!c || busy()) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), c.currentTime + t0 + dur);
  g.gain.setValueAtTime(0.0001, c.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
  o.connect(g); g.connect(master); track(o);
  o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
}

function noise(t0, dur, { vol = 0.3, freq = 2000, q = 1, type = "bandpass", sweep = 0 } = {}) {
  const c = ac(); if (!c || busy()) return;
  const s = c.createBufferSource(); s.buffer = noiseBuf;
  const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, c.currentTime + t0);
  if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(30, freq * sweep), c.currentTime + t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, c.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
  s.connect(f); f.connect(g); g.connect(master); track(s);
  s.start(c.currentTime + t0, Math.random()); s.stop(c.currentTime + t0 + dur + 0.05);
}

// ---------- voz sintetizada (formantes): risas, llanto, quejas… sin archivos de audio de terceros ----------
// Cada sílaba es una fuente glotal (diente de sierra + aire) filtrada por 3 formantes de la vocal.
const VOW = { a: [800, 1200, 2500], e: [500, 1900, 2600], i: [320, 2300, 3000], o: [500, 900, 2400], u: [350, 700, 2300], ay: [700, 1600, 2600] };
function syl(t0, dur, { f0 = 220, f1 = null, vow = "a", vol = 0.22, breath = 0.25, vib = 0, hold = 0.6 } = {}) {
  const c = ac(); if (!c || busy()) return;
  const T = c.currentTime + t0, F = VOW[vow] || VOW.a;
  const src = c.createOscillator(); src.type = "sawtooth";
  src.frequency.setValueAtTime(f0, T);
  if (f1) src.frequency.exponentialRampToValueAtTime(Math.max(60, f1), T + dur);
  if (vib) { const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 6; lg.gain.value = vib; lfo.connect(lg); lg.connect(src.frequency); lfo.start(T); lfo.stop(T + dur + 0.05); }
  const env = c.createGain(); env.gain.setValueAtTime(0.0001, T); env.gain.exponentialRampToValueAtTime(vol, T + 0.025);
  env.gain.setValueAtTime(vol, T + dur * hold); env.gain.exponentialRampToValueAtTime(0.0001, T + dur);
  const mix = c.createGain(); mix.gain.value = 1;
  src.connect(mix);
  if (breath) { const n = c.createBufferSource(); n.buffer = noiseBuf; const ng = c.createGain(); ng.gain.value = breath; n.connect(ng); ng.connect(mix); n.start(T, Math.random()); n.stop(T + dur + 0.05); }
  F.forEach((fr, i) => { const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = fr * (f0 > 260 ? 1.12 : 1); bp.Q.value = 9 - i * 2; const g = c.createGain(); g.gain.value = [1, 0.6, 0.25][i]; mix.connect(bp); bp.connect(g); g.connect(env); });
  env.connect(master); track(src);
  src.start(T); src.stop(T + dur + 0.05);
}
// ---------- TUS PROPIOS SONIDOS ----------
// Pon tus archivos (.mp3, .ogg o .wav) en public/sonidos/ y anótalos en public/sonidos/sonidos.json:
//   { "risa": "mi-risa.mp3", "enojo": { "archivo": "grrr.mp3", "volumen": 0.7 } }
// Si un sonido está anotado, suena tu archivo; si no (o si el archivo falla), suena el sintetizado de siempre.
// La lista de nombres está en public/sonidos/LEEME.txt.
const FILES = {};
const VOLS = {};
const bufs = {};
const ALIAS = { "v-risa": "risa", "v-llanto": "llanto", "v-molesto": "enojo", "v-enfado": "enojo", "v-sorpresa": "sorpresa", "v-celebra": "aplausos", "v-dolor": "dolor", dice: "dado" };
const manifestP = fetch("sonidos/sonidos.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).then((j) => {
  for (const k in j) { const v = j[k]; if (!v) continue; FILES[k] = typeof v === "string" ? v : v.archivo; if (v && v.volumen != null) VOLS[k] = +v.volumen; }
  if (ctx) preloadAll();
}).catch(() => {});
function load(name) {
  const c = ctx; if (!c || !FILES[name] || bufs[name]) return;
  bufs[name] = "cargando";
  fetch(`sonidos/${FILES[name]}`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((b) => c.decodeAudioData(b)).then((d) => { bufs[name] = d; })
    .catch(() => { console.warn(`[sonidos] no se pudo cargar ${FILES[name]}`); delete FILES[name]; delete bufs[name]; });
}
function preloadAll() { for (const k in FILES) load(k); }
function file(name) {
  if (!FILES[name] && ALIAS[name] && FILES[ALIAS[name]]) name = ALIAS[name];
  if (!FILES[name]) return false;
  const c = ac(); if (!c) return false;
  const b = bufs[name];
  if (b && b !== "cargando") { const s = c.createBufferSource(), g = c.createGain(); g.gain.value = VOLS[name] ?? 1; s.buffer = b; s.connect(g); g.connect(master); s.start(); return true; }
  load(name);
  return false;
}
// golpes realistas de dado: rebotes que se acortan (física de caída), cuerpo del dado y la mesa, y el rodar final
function diceHits({ metal = 0, elec = 0, dur = 1.5 } = {}) {
  let t = 0, gap = 0.2, v = 0.5;
  for (let i = 0; i < 6 && t < dur * 0.55; i++) {                   // rebotes
    noise(t, 0.045, { vol: v, freq: 1400 + Math.random() * 1400, q: 2.5 });
    noise(t, 0.09, { vol: v * 0.7, freq: 260 + Math.random() * 80, q: 4 });          // golpe sordo de la mesa
    tone(180 + Math.random() * 60, t, 0.06, { vol: v * 0.25 });
    if (metal) [2.76, 5.4, 8.9].forEach((m, k) => tone(900 * m * (0.97 + Math.random() * 0.06), t, 0.5 - k * 0.12, { vol: 0.025 * metal * v * 2 }));
    if (elec) { tone(70, t, 0.12, { type: "sawtooth", vol: 0.05 * elec }); noise(t, 0.08, { vol: 0.12 * elec, freq: 5000 + Math.random() * 3000, q: 6 }); }
    t += gap; gap *= 0.62; v *= 0.72;
  }
  for (let i = 0; i < 9; i++) { noise(t, 0.03, { vol: 0.12 - i * 0.011, freq: 1800 + Math.random() * 1200, q: 3 }); t += 0.05 + i * 0.012; } // rodando sobre las aristas
}

export const sfx = {
  splat() { noise(0, 0.25, { vol: 0.6, freq: 700, q: 0.6, type: "lowpass", sweep: 0.3 }); tone(110, 0, 0.25, { vol: 0.45, slide: 0.4 }); noise(0.03, 0.15, { vol: 0.3, freq: 2000, q: 1.5 }); },
  roll() { for (let i = 0; i < 18; i++) noise(i * 0.08, 0.07, { vol: 0.18, freq: 250 + Math.random() * 150, q: 1.5 }); },
  mystery() { [220, 261.6, 311.1, 370].forEach((f, i) => tone(f, i * 0.35, 1.6, { type: "sine", vol: 0.09, attack: 0.3 })); tone(110, 0, 2.2, { type: "triangle", vol: 0.1, attack: 0.4 }); [740, 698, 659].forEach((f, i) => tone(f, 1.4 + i * 0.3, 0.5, { type: "triangle", vol: 0.04, attack: 0.05 })); },
  clock(tic) { tone(tic ? 2200 : 1600, 0, 0.025, { type: "square", vol: 0.06 }); noise(0, 0.02, { vol: 0.12, freq: tic ? 5000 : 3500, q: 4 }); },
  thunder() {
    noise(0, 0.25, { vol: 0.5, freq: 3000, q: 0.6, type: "highpass" });
    noise(0.05, 2.2, { vol: 0.7, freq: 400, q: 0.4, type: "lowpass", sweep: 0.15 });
    noise(0.4, 1.6, { vol: 0.45, freq: 160, q: 0.5, type: "lowpass" });
  },
  emo(e) {
    const nombre = { "😂": "risa", "🤣": "carcajada", "😡": "enojo", "😱": "sorpresa", "😎": "genial", "🥥": "coco", "🔥": "fuego", "👏": "aplausos", "😭": "llanto", "💩": "popo", "🙏": "gracias", "😴": "dormir" }[e];
    if (nombre && (file(nombre) || (nombre === "carcajada" && file("risa")))) return;
    switch (e) {
      case "😂": case "🤣": this.voice("risa"); break;
      case "😡": this.voice("molesto"); break;
      case "😱": this.voice("sorpresa"); break;
      case "😎": tone(392, 0, 0.25, { type: "triangle", vol: 0.12 }); tone(494, 0.12, 0.25, { type: "triangle", vol: 0.12 }); tone(587, 0.24, 0.45, { type: "triangle", vol: 0.12 }); break;
      case "🥥": tone(180, 0, 0.12, { vol: 0.35, slide: 0.5 }); noise(0, 0.08, { vol: 0.35, freq: 900, q: 1 }); tone(1200, 0.12, 0.25, { type: "sine", vol: 0.08, slide: 1.5 }); break;
      case "🔥": noise(0, 0.8, { vol: 0.25, freq: 600, q: 0.8, sweep: 3 }); for (let i = 0; i < 6; i++) noise(0.1 + i * 0.1, 0.02, { vol: 0.25, freq: 3000, q: 3 }); break;
      case "👏": this.voice("celebra"); break;
      case "😭": this.voice("llanto"); break;
      case "💩": tone(70, 0, 0.5, { type: "sawtooth", vol: 0.2, slide: 0.8 }); noise(0, 0.5, { vol: 0.15, freq: 180, q: 3 }); break;
      case "🙏": [784, 988, 1175].forEach((f, i) => tone(f, i * 0.1, 0.8, { type: "sine", vol: 0.08 })); break;
      case "😴": noise(0, 0.9, { vol: 0.15, freq: 250, q: 1, sweep: 0.6 }); noise(1.0, 0.8, { vol: 0.12, freq: 400, q: 1, sweep: 1.5 }); break;
      default: tone(520, 0, 0.08, { type: "sine", vol: 0.2, slide: 1.8 });
    }
  },
  pop() { tone(520, 0, 0.08, { type: "sine", vol: 0.2, slide: 1.8 }); tone(900, 0.06, 0.08, { type: "triangle", vol: 0.12 }); },
  click() { tone(660, 0, 0.06, { type: "triangle", vol: 0.15 }); },
  dice() { if (file("dice")) return; diceHits(); },     // dado: rebotes, golpes contra el tablero, rodar y detenerse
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
  throwCoco() { noise(0, 0.6, { vol: 0.45, freq: 600, q: 2.5, sweep: 6 }); noise(0.15, 0.5, { vol: 0.3, freq: 3500, q: 3, sweep: 0.3 }); tone(300, 0, 0.5, { type: "sine", vol: 0.06, slide: 2.5 }); },
  boom() {
    noise(0, 1.3, { vol: 0.9, freq: 1200, q: 0.6, type: "lowpass", sweep: 0.06 });
    tone(80, 0, 0.9, { vol: 0.6, slide: 0.35 });
    tone(45, 0.05, 1.1, { vol: 0.5, slide: 0.5 });
    noise(0.05, 0.5, { vol: 0.3, freq: 4000, q: 0.5, type: "highpass", sweep: 0.3 });
  },
  zap() { tone(1800, 0, 0.35, { type: "sawtooth", vol: 0.08, slide: 0.2 }); noise(0, 0.35, { vol: 0.15, freq: 3000, q: 2, sweep: 0.3 }); },
  slip() { tone(1400, 0, 0.55, { type: "sine", vol: 0.16, slide: 0.18 }); noise(0, 0.5, { vol: 0.18, freq: 2500, q: 0.8, sweep: 0.3 }); tone(160, 0.5, 0.25, { vol: 0.3, slide: 0.5 }); noise(0.5, 0.2, { vol: 0.35, freq: 500, q: 0.7, type: "lowpass" }); },
  star() { for (let i = 0; i < 16; i++) tone(1568 * Math.pow(1.06, (i * 7) % 12), i * 0.045, 0.3, { type: "sine", vol: 0.06 }); noise(0, 0.8, { vol: 0.08, freq: 9000, q: 4 }); },
  shield() { [1, 2.76, 5.4, 8.93].forEach((m, i) => tone(320 * m, 0, 0.9 - i * 0.15, { type: "sine", vol: 0.12 / (i + 1) })); noise(0, 0.08, { vol: 0.5, freq: 3000, q: 2 }); [1, 2.76, 5.4].forEach((m) => tone(260 * m, 0.22, 0.6, { type: "sine", vol: 0.06 })); noise(0.22, 0.06, { vol: 0.35, freq: 2500, q: 2 }); },
  mushroom() { noise(0, 0.7, { vol: 0.3, freq: 300, q: 3, sweep: 12 }); tone(200, 0, 0.6, { type: "sawtooth", vol: 0.06, slide: 6 }); [523, 784, 1047, 1568].forEach((f, i) => tone(f, 0.35 + i * 0.05, 0.1, { type: "square", vol: 0.06 })); },
  banana() { noise(0, 0.35, { vol: 0.25, freq: 1800, q: 1.2, sweep: 0.4 }); tone(700, 0, 0.3, { type: "sine", vol: 0.06, slide: 0.5 }); },
  swap() { tone(400, 0, 0.4, { type: "sine", vol: 0.12, slide: 2.5 }); tone(1000, 0, 0.4, { type: "sine", vol: 0.12, slide: 0.4 }); },
  turn() { tone(784, 0, 0.1, { type: "sine", vol: 0.12 }); tone(1175, 0.1, 0.2, { type: "sine", vol: 0.12 }); },
  win() {
    const m = [523, 659, 784, 1047, 784, 1047, 1319, 1568];
    m.forEach((f, i) => { tone(f, i * 0.14, 0.3, { type: "square", vol: 0.08 }); tone(f / 2, i * 0.14, 0.3, { type: "triangle", vol: 0.08 }); });
    for (let i = 0; i < 16; i++) noise(1.2 + i * 0.07, 0.15, { vol: 0.12, freq: 3000 + Math.random() * 4000, q: 2 });
  },
  kill() { tone(1200, 0, 0.25, { type: "square", vol: 0.1, slide: 0.15 }); noise(0, 0.3, { vol: 0.2, freq: 2000, q: 1 }); },
  whistle() { tone(2400, 0, 1.3, { type: "sine", vol: 0.13, slide: 0.35, attack: 0.05 }); tone(2420, 0, 1.3, { type: "sine", vol: 0.05, slide: 0.36, attack: 0.05 }); noise(0, 1.2, { vol: 0.08, freq: 3000, q: 3, sweep: 0.4 }); },
  fuse() { for (let i = 0; i < 10; i++) noise(i * 0.07, 0.05, { vol: 0.12, freq: 4000 + Math.random() * 2000, q: 4 }); },
  rain(sec = 4) {
    noise(0, sec, { vol: 0.35, freq: 2500, q: 0.4, type: "highpass" });
    noise(0, sec, { vol: 0.25, freq: 800, q: 0.5 });
    for (let i = 0; i < sec * 14; i++) noise(Math.random() * sec, 0.03, { vol: 0.12, freq: 3000 + Math.random() * 3000, q: 5 });
  },
  wind() { noise(0, 3, { vol: 0.4, freq: 300, q: 1.5, sweep: 4 }); noise(0.8, 2.2, { vol: 0.3, freq: 900, q: 2, sweep: 0.4 }); },
  join() { tone(660, 0, 0.1, { type: "triangle", vol: 0.12 }); tone(990, 0.08, 0.15, { type: "triangle", vol: 0.12 }); },
  // ---------- biblioteca ampliada ----------
  diceSkin(skin) { if (file("dice-" + skin)) return; diceHits({ metal: skin === "dorado" ? 1 : 0, elec: skin === "electrico" ? 1 : 0 }); if (skin === "electrico") { noise(0, 0.35, { vol: 0.16, freq: 3000, q: 1.5, sweep: 0.4 }); tone(55, 0, 0.4, { type: "sawtooth", vol: 0.05 }); } if (skin === "dorado") tone(2600, 0, 0.6, { vol: 0.03, slide: 1.2 }); },
  diceStop(skin) { noise(0, 0.08, { vol: 0.28, freq: 700, q: 2 }); tone(150, 0, 0.1, { vol: 0.18 }); if (skin === "dorado") [1, 2.76, 5.4].forEach((m, i) => tone(1320 * m, 0.02, 1.1 - i * 0.25, { vol: 0.05 / (i + 1) })); if (skin === "electrico") { tone(1400, 0, 0.25, { type: "sawtooth", vol: 0.06, slide: 0.25 }); for (let i = 0; i < 5; i++) noise(i * 0.04, 0.03, { vol: 0.2, freq: 6000, q: 5 }); } },
  hop() { noise(0, 0.04, { vol: 0.05, freq: 900, q: 2 }); },                                            // la ficha despega
  land() { noise(0, 0.06, { vol: 0.16, freq: 420, q: 2.2 }); tone(210, 0, 0.07, { vol: 0.08, slide: 0.7 }); }, // apoya en la casilla
  bag() { noise(0, 0.18, { vol: 0.12, freq: 1800, q: 0.8, sweep: 0.5 }); noise(0.12, 0.12, { vol: 0.09, freq: 900, q: 1.2 }); tone(330, 0.1, 0.08, { type: "triangle", vol: 0.05 }); },
  select() { tone(880, 0, 0.05, { type: "triangle", vol: 0.1 }); tone(1320, 0.04, 0.07, { type: "sine", vol: 0.06 }); },
  reward() { [659, 880, 1109, 1319].forEach((f, i) => tone(f, i * 0.06, 0.3, { type: "sine", vol: 0.08 })); noise(0, 0.3, { vol: 0.05, freq: 8000, q: 3 }); },
  // activación propia de cada booster
  booster(k) {
    if (file("b-" + k)) return;
    switch (k) {
      case "banana": noise(0, 0.12, { vol: 0.15, freq: 1200, q: 1.5 }); tone(500, 0.05, 0.2, { vol: 0.07, slide: 1.6 }); break;
      case "hongo": this.mushroom(); break;
      case "escudo": this.shield(); break;
      case "estrella": this.star(); break;
      case "coquito": noise(0, 0.25, { vol: 0.2, freq: 500, q: 1.2, sweep: 2 }); tone(260, 0, 0.18, { vol: 0.1, slide: 1.5 }); break;
      case "cocoDir": this.fuse(); break;
      case "proyectil": for (let i = 0; i < 3; i++) noise(i * 0.09, 0.12, { vol: 0.18, freq: 900, q: 2, sweep: 3 }); break;
      case "resortera": tone(120, 0, 0.25, { type: "triangle", vol: 0.12, slide: 3 }); noise(0.2, 0.25, { vol: 0.25, freq: 2000, q: 1, sweep: 0.3 }); break;
      case "iman": tone(60, 0, 0.7, { type: "sawtooth", vol: 0.06 }); tone(61.5, 0, 0.7, { type: "sawtooth", vol: 0.06 }); noise(0, 0.6, { vol: 0.06, freq: 1200, q: 6 }); break;
      case "trampa": for (let i = 0; i < 12; i++) noise(i * 0.05, 0.05, { vol: 0.08, freq: 5000 + Math.random() * 2000, q: 2 }); break;
      case "turbo": noise(0, 0.3, { vol: 0.15, freq: 900, q: 4, sweep: 0.5 }); for (let i = 0; i < 3; i++) tone(300 + i * 40, 0.25 + i * 0.12, 0.08, { vol: 0.08 }); tone(200, 0.65, 0.5, { type: "sawtooth", vol: 0.05, slide: 4 }); break;
      case "bachaquero": for (let i = 0; i < 10; i++) noise(i * 0.045, 0.02, { vol: 0.12, freq: 3500, q: 6 }); break;
      case "espejo": [1, 1.5, 2].forEach((m, i) => tone(1046 * m, i * 0.06, 0.9, { vol: 0.05 })); break;
      default: this.pop();
    }
  },
  // estela de la ficha (suena al moverse, muy suave)
  trail(kind) { if (kind === "fuego") { noise(0, 0.22, { vol: 0.07, freq: 500, q: 0.7, sweep: 1.8 }); noise(0.05, 0.05, { vol: 0.05, freq: 2500, q: 3 }); } else if (kind === "electrico") { tone(90, 0, 0.12, { type: "sawtooth", vol: 0.03 }); noise(0, 0.05, { vol: 0.07, freq: 6000, q: 6 }); } },
  // reacciones con voz (emotes)
  voice(kind) {
    if (file("v-" + kind)) return;
    const r = (a, b) => a + Math.random() * (b - a);
    switch (kind) {
      case "risa": for (let i = 0; i < 6; i++) syl(i * 0.16, 0.13, { f0: r(250, 280) - i * 8, f1: r(200, 230) - i * 8, vow: i % 2 ? "a" : "e", vol: 0.2 - i * 0.015, breath: 0.45 }); syl(0.98, 0.35, { f0: 230, f1: 160, vow: "a", vol: 0.12, breath: 0.6 }); break;
      case "llanto": syl(0, 0.55, { f0: 420, f1: 330, vow: "u", vol: 0.14, vib: 18 }); syl(0.62, 0.7, { f0: 450, f1: 300, vow: "a", vol: 0.15, vib: 22 }); syl(1.4, 0.3, { f0: 380, f1: 300, vow: "u", vol: 0.08, breath: 0.6 }); break;
      case "molesto": syl(0, 0.35, { f0: 120, f1: 105, vow: "u", vol: 0.18, breath: 0.5, vib: 10 }); syl(0.38, 0.28, { f0: 150, f1: 115, vow: "a", vol: 0.2, breath: 0.4 }); noise(0.05, 0.6, { vol: 0.05, freq: 180, q: 2 }); break;
      case "sorpresa": syl(0, 0.42, { f0: 210, f1: 330, vow: "o", vol: 0.2, hold: 0.4, breath: 0.3 }); break;
      case "celebra": syl(0, 0.18, { f0: 240, f1: 280, vow: "e", vol: 0.18 }); syl(0.17, 0.4, { f0: 300, f1: 240, vow: "ay", vol: 0.2 }); for (let i = 0; i < 6; i++) noise(0.35 + i * 0.12 + Math.random() * 0.03, 0.05, { vol: 0.3, freq: 1800, q: 1.2 }); break;
      case "dolor": syl(0, 0.32, { f0: 330, f1: 210, vow: "ay", vol: 0.22, hold: 0.3, breath: 0.35 }); break;
      case "enfado": syl(0, 0.24, { f0: 140, f1: 120, vow: "a", vol: 0.2, breath: 0.55 }); syl(0.26, 0.4, { f0: 125, f1: 95, vow: "o", vol: 0.18, breath: 0.6, vib: 12 }); noise(0.1, 0.5, { vol: 0.06, freq: 2000, q: 2, sweep: 2 }); break;
    }
  },
  // efectos sociales
  fireworks() { if (file("fuegos")) return; for (let k = 0; k < 3; k++) { const t = k * 0.35; tone(900, t, 0.9, { vol: 0.05, slide: 2.4, attack: 0.1 }); noise(t, 0.9, { vol: 0.06, freq: 3000, q: 4, sweep: 1.8 }); noise(t + 0.95, 0.9, { vol: 0.45, freq: 900, q: 0.5, type: "lowpass", sweep: 0.2 }); tone(70, t + 0.95, 0.5, { vol: 0.25, slide: 0.5 }); for (let i = 0; i < 10; i++) noise(t + 1.1 + Math.random() * 0.8, 0.03, { vol: 0.12, freq: 4000 + Math.random() * 4000, q: 4 }); } },
  cocoRain() { if (file("cocos")) return; for (let i = 0; i < 6; i++) { const t = 0.35 + i * 0.17 + Math.random() * 0.08; tone(170 + Math.random() * 50, t, 0.12, { vol: 0.25, slide: 0.55 }); noise(t, 0.07, { vol: 0.25, freq: 800, q: 1.2 }); tone(700 + i * 50, t + 0.02, 0.18, { type: "sine", vol: 0.05, slide: 1.6 }); } this.voice("sorpresa"); },
};

// nombre en español de cada efecto (el que se usa en sonidos.json)
const ES = { coin: "moneda", win: "victoria", lose: "perder", ladder: "escalera", tunnel: "tunel", whirl: "remolino", card: "tarjeta", question: "pregunta", correct: "correcto", wrong: "incorrecto",
  step: "paso", turn: "turno", join: "entra-jugador", click: "click", pop: "pop", select: "seleccionar", buy: "comprar", shop: "tienda", points: "puntos", thunder: "trueno", boom: "explosion",
  rain: "lluvia", wind: "viento", throwCoco: "lanzar-coco", splat: "golpe", kill: "eliminar", whistle: "pito", tick: "reloj", clock: "reloj", reward: "premio", land: "ficha-cae", hop: "ficha-salta",
  diceLand: "dado-cae", diceStop: "dado-cae", mystery: "misterio", zap: "rayo", slip: "resbalon", star: "estrella", shield: "escudo", mushroom: "hongo", banana: "cambur", swap: "cambio",
  fuse: "mecha", bag: "bolsa", roll: "rodar", fireworks: "fuegos", cocoRain: "cocos" };
for (const m of Object.keys(sfx)) {
  if (m === "emo" || m === "voice" || m === "booster" || m === "diceSkin" || m === "dice") continue;
  const orig = sfx[m], n = ES[m] || m;
  sfx[m] = function (...a) { if (FILES[n] && file(n)) return; return orig.apply(this, a); };
}

export function vibrate(ms) {
  if (settings.vibrate && navigator.vibrate) try { navigator.vibrate(ms); } catch {}
}
