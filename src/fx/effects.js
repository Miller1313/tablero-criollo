// Efectos visuales: partículas, carteles grandes, temblor de pantalla y dado 3D
import { h } from "../ui.js";
import { settings } from "../store.js";
import { sfx } from "./sound.js";

let cv = null, ctx = null, parts = [], raf = 0, layer = null;

export function mountFx(container) {
  layer = h(`<div class="fx-layer"><canvas class="fx-canvas"></canvas></div>`);
  container.appendChild(layer);
  cv = layer.querySelector("canvas");
  ctx = cv.getContext("2d");
  const resize = () => { const d = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  resize();
  window.addEventListener("resize", resize);
  parts = [];
  return () => { window.removeEventListener("resize", resize); cancelAnimationFrame(raf); raf = 0; layer.remove(); layer = null; };
}

function loop() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  const now = performance.now();
  parts = parts.filter((p) => now - p.t0 < p.life);
  for (const p of parts) {
    const k = (now - p.t0) / p.life;
    p.vx *= p.drag; p.vy = p.vy * p.drag + p.g;
    p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - Math.pow(k, 2));
    ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    const s = p.size * (p.grow ? 1 + k * p.grow : 1);
    if (p.emoji) { ctx.font = `${s}px "Noto Color Emoji", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.emoji, 0, 0); }
    else if (p.shape === "rect") { ctx.fillStyle = p.color; ctx.fillRect(-s / 2, -s / 4, s, s / 2); }
    else if (p.shape === "ring") { ctx.strokeStyle = p.color; ctx.lineWidth = 4 * (1 - k) + 1; ctx.beginPath(); ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.stroke(); }
    else { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s); g.addColorStop(0, p.color); g.addColorStop(1, p.color2 || "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  raf = parts.length ? requestAnimationFrame(loop) : 0;
}
function add(p) {
  if (!ctx || !settings.effects) return;
  parts.push({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0.97, rot: 0, vr: 0, size: 6, life: 900, t0: performance.now(), ...p });
  if (!raf) raf = requestAnimationFrame(loop);
}

const rnd = (a, b) => a + Math.random() * (b - a);

export const fx = {
  confetti(x = innerWidth / 2, y = innerHeight / 3, n = 120) {
    const cols = ["#ff4d6d", "#ffd23d", "#3dd6ff", "#7cff6b", "#b48cff", "#ff9a3d", "#fff"];
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), sp = rnd(3, 13);
      add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6, g: 0.28, drag: 0.985, shape: "rect", color: cols[i % cols.length], size: rnd(7, 14), vr: rnd(-0.3, 0.3), life: rnd(1400, 2600) });
    }
  },
  coins(x, y, n = 14, emoji = "🪙") {
    for (let i = 0; i < n; i++) add({ x, y, vx: rnd(-4, 4), vy: rnd(-11, -5), g: 0.45, drag: 0.99, emoji, size: rnd(16, 26), vr: rnd(-0.2, 0.2), life: rnd(900, 1300) });
  },
  sparkle(x, y, n = 26, color = "#fff6a0") {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), sp = rnd(1, 6);
      add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color, color2: "rgba(255,255,255,0)", size: rnd(3, 8), life: rnd(500, 1000), drag: 0.93 });
    }
  },
  ring(x, y, color = "#fff", size = 10) { add({ x, y, shape: "ring", color, size, grow: 6, life: 700 }); },
  explosion(x, y, scale = 1) {
    for (let i = 0; i < 46 * scale; i++) {
      const a = rnd(0, Math.PI * 2), sp = rnd(2, 12) * scale;
      add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color: ["#fff6c0", "#ffd23d", "#ff8a1f", "#ff3b1f"][i % 4], color2: "rgba(255,60,0,0)", size: rnd(6, 16) * scale, life: rnd(500, 1000), drag: 0.9 });
    }
    for (let i = 0; i < 18 * scale; i++) {
      const a = rnd(0, Math.PI * 2), sp = rnd(0.5, 3);
      add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, color: "rgba(60,50,45,.75)", color2: "rgba(60,50,45,0)", size: rnd(14, 26) * scale, grow: 1.5, life: rnd(1000, 1700), drag: 0.96 });
    }
    add({ x, y, shape: "ring", color: "#fff3c0", size: 12 * scale, grow: 7, life: 600 });
    for (let i = 0; i < 6; i++) add({ x, y, vx: rnd(-6, 6), vy: rnd(-12, -6), g: 0.5, emoji: "🥥", size: rnd(12, 20), vr: rnd(-0.4, 0.4), life: 1100 });
  },
  emojiBurst(x, y, emoji, n = 10) {
    for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), sp = rnd(2, 7); add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, g: 0.15, emoji, size: rnd(16, 28), vr: rnd(-0.2, 0.2), life: 1100 }); }
  },
  smoke(x, y) {
    for (let i = 0; i < 14; i++) add({ x, y, vx: rnd(-1.5, 1.5), vy: rnd(-2.5, -0.5), color: "rgba(230,230,230,.6)", color2: "rgba(230,230,230,0)", size: rnd(8, 16), grow: 2, life: rnd(700, 1200) });
  },
};

export function banner(text, { icon = "", color = "#ffd23d", sub = "", ms = 1500 } = {}) {
  if (!layer) return Promise.resolve();
  const b = h(`<div class="banner"><div class="banner-in" style="--c:${color}">${icon ? `<span class="e">${icon}</span>` : ""}<div><b>${text}</b>${sub ? `<small>${sub}</small>` : ""}</div></div></div>`);
  layer.appendChild(b);
  return new Promise((res) => setTimeout(() => { b.classList.add("out"); setTimeout(() => { b.remove(); res(); }, 300); }, ms));
}

export function shake(el, ms = 500, amp = 10) {
  if (!el || !settings.effects) return;
  const base = el.style.transform || "";
  el.animate(Array.from({ length: 10 }, (_, i) => ({ transform: `translate(${i === 9 ? 0 : rnd(-amp, amp)}px,${i === 9 ? 0 : rnd(-amp, amp)}px) ${base}` })), { duration: ms, easing: "linear" });
}

export function flash(color = "#fff", ms = 350) {
  return; // sin destellos de pantalla (evita parpadeos)
  const f = h(`<div class="flash" style="background:${color}"></div>`);
  layer.appendChild(f);
  f.animate([{ opacity: 0.8 }, { opacity: 0 }], { duration: ms, easing: "ease-out" }).onfinish = () => f.remove();
}

// ---------- Dado 3D gigante ----------
const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const FACE_ROT = { 1: [0, 0], 6: [0, 180], 2: [0, -90], 5: [0, 90], 3: [-90, 0], 4: [90, 0] };
function faceHtml(n, cls) {
  return `<div class="dface ${cls}">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n].includes(i + 1) ? "p" : ""} ${n === 1 ? "one" : ""}"></i>`).join("")}</div>`;
}

export function rollDice3D(value, { who = "", color = "#e8283a", bonus = 0, skin = "clasico" } = {}) {
  if (!layer) return Promise.resolve();
  const wrap = h(`<div class="dice-stage">
    <div class="dice-who">${who}</div>
    <div class="dice-shadow"></div>
    <div class="dice-move"><div class="dice-cube skin-${skin}" style="--pip:${color}">
      ${faceHtml(1, "f1")}${faceHtml(6, "f6")}${faceHtml(2, "f2")}${faceHtml(5, "f5")}${faceHtml(3, "f3")}${faceHtml(4, "f4")}
    </div></div>
    <div class="dice-result"></div>
  </div>`);
  layer.appendChild(wrap);
  const special = skin === "dorado" || skin === "electrico";
  if (special) sfx.diceSkin(skin); else sfx.dice();
  const cube = wrap.querySelector(".dice-cube"), mover = wrap.querySelector(".dice-move");
  if (special) {   // dado 3D especial (WebGL); si el teléfono no puede, se queda el dado de siempre con sus colores
    cube.style.visibility = "hidden";
    const tc = skin === "dorado" ? "#ffd86a" : "#8ff6ff";
    import("./dice3d.js").then((m) => m.rollSpecial(mover, value, skin, 1500, {
      onTrail: (x, y) => { if (settings.effects !== false) for (let i = 0; i < 3; i++) add({ x: x + rnd(-14, 14), y: y + rnd(-14, 14), vx: rnd(-1, 1), vy: rnd(-1, 1), color: tc, color2: "rgba(255,255,255,0)", size: rnd(3, 7), life: rnd(350, 650), drag: 0.92 }); },
      onLand: () => { const rc = mover.getBoundingClientRect(); fx.sparkle(rc.left + rc.width / 2, rc.top + rc.height / 2, 34, tc); fx.ring(rc.left + rc.width / 2, rc.top + rc.height / 2, tc, 16); },
    })).then((ok) => { if (!ok) cube.style.visibility = ""; }).catch(() => { cube.style.visibility = ""; });
  }
  const [fx_, fy] = FACE_ROT[value];
  const sx = 360 * (3 + Math.floor(Math.random() * 2)), sy = 360 * (2 + Math.floor(Math.random() * 2));
  const z0 = rnd(-180, 180);
  const dur = 1500;
  cube.animate([
    { transform: `rotateX(${rnd(0, 360)}deg) rotateY(${rnd(0, 360)}deg) rotateZ(${z0}deg)` },
    { transform: `rotateX(${fx_ + sx * 0.6}deg) rotateY(${fy + sy * 0.6}deg) rotateZ(${z0 / 2}deg)`, offset: 0.55 },
    { transform: `rotateX(${fx_ + sx}deg) rotateY(${fy + sy}deg) rotateZ(0deg)` },
  ], { duration: dur, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" });
  mover.animate([
    { transform: "translate(-38vw, 30vh) scale(.5)" },
    { transform: "translate(-12vw, -18vh) scale(1.1)", offset: 0.3 },
    { transform: "translate(6vw, 4vh) scale(1)", offset: 0.55 },
    { transform: "translate(0, -6vh) scale(1.05)", offset: 0.72 },
    { transform: "translate(0, 0) scale(1)", offset: 0.86 },
    { transform: "translate(0, -1.5vh) scale(1)", offset: 0.93 },
    { transform: "translate(0, 0) scale(1)" },
  ], { duration: dur, easing: "ease-out", fill: "forwards" });
  return new Promise((res) => {
    setTimeout(() => {
      if (special) sfx.diceStop(skin); else sfx.diceLand();
      const r = wrap.querySelector(".dice-result");
      r.innerHTML = `${value}${bonus ? ` <span class="e">🍄</span>+${bonus}` : ""}`;
      r.classList.add("show");
      cube.classList.add("land");
    }, dur);
    setTimeout(() => { wrap.classList.add("out"); setTimeout(() => { wrap.remove(); res(); }, 350); }, dur + 750);
  });
}
