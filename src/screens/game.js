import { h, show, toast, esc, modal, confirmBox } from "../ui.js";
import { backend } from "../net/backend.js";
import { app, settings } from "../store.js";
import { boardImage, P, BW, BH, U, M, TUNNEL_SPOTS, ensureTunnelSpots, THEMES, useBoard } from "../render/board.js";
import { pawnSvg, PAWN_DEFS, pawnIcon, labelSvg } from "../render/pawns.js";
import { boosterIcon } from "../render/boosterArt.js";
import { applyAction, removePlayer, cellPos, checkAnswer, botAction } from "../game/engine.js";
import { GRID, BOOSTERS, BOOSTER_KEYS, CARDS, FINISH, cellType, CELL_NAMES, LOOTS, SHOP_ICON } from "../data/board.js";
import { unlock, addCoins, addTrophy } from "../game/progress.js";
import { music } from "../fx/music.js";
import { startMatch } from "./play.js";
import { showManual } from "./manual.js";
import { addFriendByUid } from "./friends.js";
import { nextQuestion } from "../data/questions.js";
import { sfx, vibrate } from "../fx/sound.js";
import { mountFx, fx, banner, shake, flash, rollDice3D } from "../fx/effects.js";
import { voice } from "../net/voice.js";
import { homeScreen } from "./home.js";
import { ambient } from "../fx/ambient.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CLIMAS = {
  niebla: { k: "niebla", storm: "Ventisca de páramo", icon: "🌨️", color: "#e6f2ff" },
  arena: { k: "arena", storm: "Tormenta de arena", icon: "🌪️", color: "#e0a850" },
  marea: { k: "marea", storm: "Ola gigante", icon: "🌊", color: "#3fc8f0" },
  viento: { k: "viento", storm: "Ventarrón llanero", icon: "🌪️", color: "#f0c060" },
  llovizna: { k: "llovizna", storm: "Aguacero caraqueño", icon: "⛈️", color: "#8fb8ff" },
  bruma: { k: "bruma", storm: "Crecida del manglar", icon: "🌊", color: "#7fe0c0" },
};
const CLIMA_DE = { andes: "niebla", pico: "niebla", tovar: "niebla", medanos: "arena", roques: "marea", playa: "marea", maracaibo: "marea", llanos: "viento", roraima: "viento", avila: "llovizna", caracas: "llovizna", selva: "llovizna", teleferico: "llovizna", morrocoy: "bruma", delta: "bruma", canaima: "bruma", coro: "arena" };
const climaOf = (th) => CLIMAS[CLIMA_DE[th] || "llovizna"];
const rollDie = () => 1 + Math.floor(Math.random() * 6);

// Normaliza lo que devuelve Firebase (borra listas y objetos vacíos)
function norm(s) {
  if (!s) return s;
  s.bananas = s.bananas ? Object.values(s.bananas) : [];
  s.projs = s.projs ? Object.values(s.projs) : [];
  s.traps = s.traps ? Object.values(s.traps) : [];
  s.pending = s.pending || {};
  s.log = s.log ? Object.values(s.log) : [];
  s.events = s.events ? Object.values(s.events) : [];
  s.order = s.order ? Object.values(s.order) : [];
  for (const u in s.players || {}) {
    const p = s.players[u];
    p.boosters = { ...Object.fromEntries(BOOSTER_KEYS.map((k) => [k, 0])), ...(p.boosters || {}) };
  }
  s.events.forEach((e) => { if (e.path) e.path = Object.values(e.path); if (e.hits) e.hits = Object.values(e.hits); else if (e.t === "coquito") e.hits = []; if (e.t === "coquito" && e.blocked) e.blocked = Object.values(e.blocked); if (e.cols) e.cols = Object.values(e.cols); if (e.lines) e.lines = Object.values(e.lines); if (e.from && typeof e.from === "object") e.from = Object.values(e.from); if (e.t === "climaStorm" && !e.hits) e.hits = []; if (e.t === "rain" && !e.hits) e.hits = []; });
  if (s.question && s.question.options) s.question.options = Object.values(s.question.options);
  return s;
}

const OFFS = [[34, 40], [-30, 40], [34, -2], [-30, -2], [2, 44], [2, -6], [34, 18], [-30, 18]];

export function gameScreen(code) {
  document.body.classList.toggle("lowfx", !settings.effects);
  const myUid = app.user.uid;
  ambient.stop();
  let wakeLock = null;
  const keepAwake = () => { try { if (navigator.wakeLock && document.visibilityState === "visible") navigator.wakeLock.request("screen").then((l) => { wakeLock = l; }).catch(() => {}); } catch {} };
  keepAwake();
  document.addEventListener("visibilitychange", keepAwake);
  try { localStorage.setItem("ultima_sala", code); } catch {}
  backend.updatePlayer(code, myUid, { online: true }).catch(() => {});
  const el = h(`<div class="game">
    <div class="board-vp">
      <canvas class="bcv"></canvas><svg class="ov" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BW} ${BH}" preserveAspectRatio="none">
        <defs>${PAWN_DEFS}
          <filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
          <radialGradient id="bubble" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#7fd8ff" stop-opacity=".18"/><stop offset="1" stop-color="#38c7ff" stop-opacity=".55"/></radialGradient>
          <radialGradient id="auraG"><stop offset="0" stop-color="#fff59a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd23d" stop-opacity="0"/></radialGradient>
          <radialGradient id="shadowG"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
        </defs>
        <g class="g-bananas"></g><g class="g-proj"></g><g class="g-fx"></g><g class="g-tokens"></g><g class="g-fx2"></g>
      </svg>
      <div class="loading"><div class="spinner"></div>Preparando el tablero…</div>
    </div>
    <div class="game-fg"></div>
    <div class="hud-left"><div id="turnbar"></div><div class="hud-stats" id="mystats"></div></div>
    <div class="hud-tr">
      <button class="fbtn" id="emoBtn" aria-label="Reacciones"><span class="e">😂</span></button>
      <button class="fbtn" id="chatBtn" aria-label="Chat"><span class="e">💬</span><span class="badge" hidden></span></button>
      <button class="fbtn off" id="mic" aria-label="Micrófono"><span class="e">🎙️</span></button>
      <button class="fbtn" id="spk" aria-label="Escuchar a los demás"><span class="e">🔊</span></button>
      <button class="fbtn" id="plBtn" aria-label="Jugadores"><span class="e">👥</span></button>
    </div>
    <div class="hud-bl">
      <div class="tray" id="tray" hidden></div>
      <div class="row" style="gap:8px;align-items:flex-end">
        <button class="fbtn big" id="bagBtn" aria-label="Boosters"><span class="e">🎒</span><span class="badge" hidden></span></button>
        <div class="zoom-mini"><button data-z="info" class="info-b">i</button><button data-z="in">＋</button><button data-z="out">－</button><button data-z="fit"><span class="e" style="font-size:13px">🗺️</span></button></div>
      </div>
    </div>
    <div class="hud-br"><button class="dice-btn" id="diceBtn" disabled>
      <svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" class="ring-bg"/><circle cx="50" cy="50" r="46" class="ring-fg" id="ringFg"/></svg>
      <div class="mini-die"><i></i><i></i><i></i><i></i><i></i></div><span id="diceLbl">TIRAR</span></button></div>
    <div class="side glass" id="side" hidden>
      <div class="side-h"><b>JUGADORES</b><span class="small muted" id="roomInfo"></span><button class="btn red sm" id="exit" style="padding:3px 8px;font-size:11px"><span class="e">🚪</span> Salir</button><button class="xbtn" id="sideClose">✕</button></div>
      <div class="plist2" id="plist"></div>
      <div class="side-h" style="margin-top:6px"><b>HISTORIAL</b></div>
      <div class="logbox" id="log"></div>
    </div>
    <div class="chat-feed" id="feed"></div>
    <div class="emo-zone" id="emoZone"></div>
    <div class="rainfx" id="rainfx" hidden><div class="rain-tag"><span class="e">🌧️</span> ¡LLUVIA DE COCOS!</div></div>
    <div class="storm" id="storm" hidden><div class="clouds"></div><div class="storm-tag"><span class="e">🦝</span> TIEMPO DE SAQUEO</div></div>
    <div class="emo-bar" id="emoBar" hidden></div>
  </div>`);

  const vp = el.querySelector(".board-vp"), cv = vp.querySelector(".bcv"), ov = vp.querySelector("svg");
  const ctx2 = cv.getContext("2d");
  const gTok = ov.querySelector(".g-tokens"), gFx = ov.querySelector(".g-fx"), gFx2 = ov.querySelector(".g-fx2"), gBan = ov.querySelector(".g-bananas"), gProj = ov.querySelector(".g-proj");
  let boardImg = null, boardReady = false, boardLoaded = false;
  let shown = null;          // estado que se está mostrando
  let latest = null;         // último estado recibido
  let busy = false;          // animando
  let room = null;
  let pickMode = null;       // modo elegir casilla (banana)
  let qModal = null, qShownFor = null;
  let ended = false, statsSaved = false;
  let unmountFx = null;

  // ---------- cámara ----------
  let cam = { s: 1, x: 0, y: 0 }, fitS = 1, userCam = false;
  function vpSize() { return [vp.clientWidth, vp.clientHeight]; }
  // El tablero se dibuja en un lienzo del tamaño de la pantalla (sin capas gigantes = sin parpadeos)
  let view = { s: 1, x: 0, y: 0 }, camAnim = 0, cvW = 0, cvH = 0, AX = 1;
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  // El lienzo cubre todo el ancho de la pantalla (el suelo del tablero se funde con el paisaje a los lados)
  let cvL = 0, boardSrc = null, groundRGB = null, sceneImg = null, sceneRect = null, fitCam = null;
  // ---------- escenario 3D (Cocotazo World) ----------
  // W3 es solo la representación: la cámara 2D del juego (view) dice dónde mirar y cuánto acercar.
  let W3 = null, w3p = null, w3Ready = false;
  function sizeW3() {
    if (!W3) return;
    W3.setSize(el.clientWidth, el.clientHeight, { x: vp.offsetLeft, y: vp.offsetTop, w: vp.clientWidth, h: vp.clientHeight });
  }
  function paint3d() {
    const [w, hh] = vpSize();
    if (!w || !hh || !W3) return;
    const z = view.s / (fitS || view.s);
    W3.setView((w / 2 - view.x) / view.s, (hh / 2 - view.y) / view.s, z);
    W3.render();
    // la capa de fichas/efectos (en unidades del tablero) se proyecta exacto sobre el suelo 3D
    const Hm = W3.homography();
    if (Hm) {
      const sx = BW / w, sy = BH / hh;
      const a = Hm[0] * sx, b = Hm[1] * sy, c = Hm[2], d = Hm[3] * sx, e = Hm[4] * sy, f = Hm[5], g = Hm[6] * sx, k = Hm[7] * sy;
      ov.setAttribute("viewBox", `0 0 ${BW} ${BH}`);
      ov.style.transformOrigin = "0 0";
      ov.style.transform = `matrix3d(${a},${d},0,${g},${b},${e},0,${k},0,0,1,0,${c},${f},0,1)`;
      // fichas y figuras "de pie": se deshace el aplastamiento de la perspectiva
      const cb = [(w / 2 - view.x) / view.s, (hh / 2 - view.y) / view.s];
      const p0 = W3.toLocal(cb[0], cb[1]), px = W3.toLocal(cb[0] + 10, cb[1]), py = W3.toLocal(cb[0], cb[1] + 10);
      const j11 = (px[0] - p0[0]) / 10, j21 = (px[1] - p0[1]) / 10, j12 = (py[0] - p0[0]) / 10, j22 = (py[1] - p0[1]) / 10;
      const det = j11 * j22 - j12 * j21;
      if (Math.abs(det) > 1e-9) {
        const s = Math.sqrt(Math.abs(det));
        const ia = (j22 / det) * s, ib = (-j21 / det) * s, ic = (-j12 / det) * s, id = (j11 / det) * s;
        ov.style.setProperty("--ua", ia.toFixed(4)); ov.style.setProperty("--ub", ib.toFixed(4));
        ov.style.setProperty("--uc", ic.toFixed(4)); ov.style.setProperty("--ud", id.toFixed(4));
      }
    }
  }
  // ---------- fichas y boosters 3D: el mundo 3D copia cada cuadro la posición de los elementos SVG ----------
  let pid = 0;
  function readTf(g) {
    const tr = g.getAttribute("transform") || "";
    if (g.__t && g.__t.str === tr) return g.__t;
    const m = /translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)/.exec(tr), r = /rotate\(([-\d.e]+)/.exec(tr), sc = /scale\(([-\d.e]+)/.exec(tr);
    return { x: m ? +m[1] : 0, y: m ? +m[2] : 0, lift: 0, spin: r ? +r[1] : 0, sc: sc ? +sc[1] : 1 };
  }
  const opOf = (g) => (g.style.opacity === "" ? 1 : +g.style.opacity);
  function proxies3d() {
    const out = [];
    for (const g of gTok.children) {
      if (!g.__pw) continue;
      const t = readTf(g), pw = g.__pw;
      out.push({ key: "t" + g.dataset.uid, sig: (pw.id || "") + (pw.img ? pw.img.length : "") + (pw.look ? JSON.stringify(pw.look) : ""), kind: "pawn", uid: g.dataset.uid, pawn: pw, x: t.x, y: t.y, lift: t.lift, spin: t.spin, sc: t.sc, scale: 0.52 * (g.__k || 1), active: g.__act, op: opOf(g), burnt: !!g.style.filter, trail: (g.__cos && g.__cos.trail) || "" });
    }
    for (const g of el.querySelectorAll("[data-b3]")) {
      const t = readTf(g), kind = g.dataset.b3;
      let spin = t.spin, heading = null;
      if (kind === "bachaquero") { const a = spin * Math.PI / 180; heading = Math.atan2(Math.cos(a), Math.sin(a)); spin = 0; }
      if ((kind === "coco" || kind === "coquito") && g.firstElementChild) { const r = /rotate\(([-\d.e]+)/.exec(g.firstElementChild.getAttribute("transform") || ""); if (r) spin = +r[1]; }
      const lootEl = kind === "bachaquero" ? g.querySelector(".loot") : null;
      const fin = g.getAttribute("data-f") || "";
      out.push({ key: "b" + (g.__id || (g.__id = ++pid)), sig: kind + fin, kind, finish: fin, x: t.x, y: t.y, lift: t.lift, spin, sc: t.sc, scale: +(g.dataset.s || 0.7), heading, op: opOf(g), loot: !!lootEl && lootEl.getAttribute("opacity") === "1" });
    }
    return out;
  }
  // acabado elegido por el dueño del booster (PERSONALIZAR BOOSTERS)
  const finOf = (u, k) => { const p = (shown || {}).players?.[u]; return (p && p.cos && p.cos.bskins && p.cos.bskins[k]) || ""; };
  const pop3 = (k, x, y, o = {}) => { try { if (!["hongo", "escudo", "estrella"].includes(k)) sfx.booster(k); if (W3 && W3.boosterPop) W3.boosterPop(k, x, y, { ...o, finish: o.u ? finOf(o.u, k) : "" }); } catch {} };
  // reacción de la ficha que recibe el booster de otro: su emote elegido (¡Qué dolor! o ¡Enfado!)
  const hitReact = (v) => {
    const p = (shown || {}).players?.[v]; if (!p) return;
    const em = (p.cos && p.cos.emote) === "enfado" ? "enfado" : "dolor";
    react3(v, em); sfx.voice(em);
    if (!W3) { try { const [x, y] = tokenPos(shown, v); floatText(x, y - 30, em === "dolor" ? "¡Ay!" : "¡Grrr!", em === "dolor" ? "#9fd8ff" : "#ff6a5a"); } catch {} }
  };
  const react3 = (u, type) => { try { if (W3 && W3.react) W3.react(u, type); } catch {} };
  function lost3D() {
    // el teléfono perdió el 3D: se vuelve al tablero de siempre sin cortar la partida
    try { W3 && W3.dispose(); } catch {}
    W3 = null; w3Ready = false;
    cv.style.display = ""; ov.style.transform = ""; ov.style.removeProperty("--ua"); ov.style.removeProperty("--ub"); ov.style.removeProperty("--uc"); ov.style.removeProperty("--ud");
    el.classList.remove("w3on");
    const th = shown && THEMES[shown.theme] ? shown.theme : "selva", sc = THEMES[th] && THEMES[th].scene, gc = (THEMES[th] && THEMES[th].ground) || "#3f7f3a";
    el.style.background = sc ? `url(${sc}) center 30% / cover no-repeat, ${gc}` : gc;
    cvW = 0; fit(null); if (shown && !busy) drawTokens(shown);
  }
  async function init3D(theme) {
    const mod = await import("../render/world3d.js");
    return mod.createWorld3D(el, { theme, quality: mod.pickQuality(settings.q3d), onLost: lost3D, onQuality: (q) => document.body.classList.toggle("lowfx", q === "bajo" || !settings.effects) });
  }
  function paint() {
    if (W3) { paint3d(); return; }
    const [w, hh] = vpSize();
    if (!w || !hh) return;
    const PW = (vp.offsetParent && vp.offsetParent.clientWidth) || w;
    const PX = Math.round(PW * 0.15), PT = Math.round(hh * 0.65);
    const L = (vp.offsetLeft || 0) + PX, W = Math.max(w, PW) + 2 * PX, H = hh + PT;
    if (cvW !== W || cvH !== H || cvL !== L) {
      cvW = W; cvH = H; cvL = L; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      cv.style.left = -L + "px"; cv.style.top = -PT + "px"; cv.style.width = W + "px"; cv.style.height = H + "px";
    }
    ctx2.setTransform(DPR, 0, 0, DPR, L * DPR, PT * DPR);
    ctx2.clearRect(-L, -PT, W, H);
    if (boardImg) {
      const bw = BW * view.s * AX, bh = BH * view.s;
      ctx2.imageSmoothingEnabled = true;
      if (sceneImg && sceneImg.naturalWidth && fitCam) {
        // el paisaje cubre toda la pantalla con la vista completa, y se mueve/acerca junto con el tablero
        if (!sceneRect) {
          const nw = sceneImg.naturalWidth, nh = sceneImg.naturalHeight, r = nw / nh;
          const x0 = -(vp.offsetLeft || 0), W0 = PW, H0 = hh;
          let sw = W0, sh = W0 / r; if (sh < H0) { sh = H0; sw = H0 * r; }
          sw *= 1.25; sh *= 1.25;
          const sx = x0 + (W0 - sw) / 2, sy = (H0 - sh) / 2;
          const fs = fitCam.s;
          sceneRect = { x: (sx - fitCam.x) / (fs * AX), y: (sy - fitCam.y) / fs, w: sw / (fs * AX), h: sh / fs };
        }
        ctx2.drawImage(sceneImg, view.x + sceneRect.x * view.s * AX, view.y + sceneRect.y * view.s, sceneRect.w * view.s * AX, sceneRect.h * view.s);
      }
      ctx2.drawImage(boardSrc || boardImg, view.x, view.y, bw, bh);
    }
    ov.setAttribute("viewBox", `${(-view.x / (view.s * AX)).toFixed(1)} ${(-view.y / view.s).toFixed(1)} ${(w / (view.s * AX)).toFixed(1)} ${(hh / view.s).toFixed(1)}`);
  }
  // suelo que continúa más allá del tablero y se desvanece en el paisaje
  function drawGround(x, y, bw, bh) {
    const [r, g, b] = groundRGB, c = (a) => `rgba(${r},${g},${b},${a})`;
    const ex = bw * 0.14, et = bh * 0.08, eb = bh * 0.4;
    const mk = (gr, st) => { st.forEach(([o, a]) => gr.addColorStop(o, c(a))); return gr; };
    const S = [[0, 1], [0.45, 0.8], [0.8, 0.25], [1, 0]], SB = [[0, 1], [1, 1]];
    const ctx = ctx2;
    ctx.fillStyle = c(1); ctx.fillRect(x, y, bw, bh);
    ctx.fillStyle = mk(ctx.createLinearGradient(0, y, 0, y - et), S); ctx.fillRect(x, y - et, bw, et + 1);
    ctx.fillStyle = mk(ctx.createLinearGradient(0, y + bh, 0, y + bh + eb), SB); ctx.fillRect(x - ex, y + bh - 1, bw + 2 * ex, eb + 1);
    ctx.fillStyle = mk(ctx.createLinearGradient(x, 0, x - ex, 0), S); ctx.fillRect(x - ex, y, ex + 1, bh);
    ctx.fillStyle = mk(ctx.createLinearGradient(x + bw, 0, x + bw + ex, 0), S); ctx.fillRect(x + bw - 1, y, ex + 1, bh);
    for (const [cx, sx] of [[x, -1], [x + bw, 1]]) {
      ctx.save(); ctx.translate(cx, y); ctx.scale(ex, et);
      ctx.fillStyle = mk(ctx.createRadialGradient(0, 0, 0, 0, 0, 1), S);
      ctx.fillRect(sx < 0 ? -1 : 0, -1, 1, 1); ctx.restore();
    }
  }
  // Prepara una copia del tablero con los bordes difuminados y averigua el color del suelo (una sola vez)
  function prepBoard(im) {
    try {
      const iw = im.naturalWidth, ih = im.naturalHeight;
      if (ih > iw) {
        // imagen doble: arriba los colores, abajo la transparencia (blanco = visible)
        const h = Math.round(ih / 2);
        const c = document.createElement("canvas"); c.width = iw; c.height = h;
        const x = c.getContext("2d"); x.drawImage(im, 0, 0, iw, h, 0, 0, iw, h);
        const m = document.createElement("canvas"); m.width = iw; m.height = h;
        const mx = m.getContext("2d"); mx.drawImage(im, 0, ih - h, iw, h, 0, 0, iw, h);
        const col = x.getImageData(0, 0, iw, h), md = mx.getImageData(0, 0, iw, h).data, d = col.data;
        for (let i = 3; i < d.length; i += 4) d[i] = md[i - 3];
        x.putImageData(col, 0, 0);
        boardSrc = c;
        return;
      }
      boardSrc = null;
    } catch {
      try { const iw = im.naturalWidth, h = im.naturalHeight > iw ? Math.round(im.naturalHeight / 2) : im.naturalHeight; const c = document.createElement("canvas"); c.width = iw; c.height = h; c.getContext("2d").drawImage(im, 0, 0, iw, h, 0, 0, iw, h); boardSrc = c; } catch { boardSrc = null; }
    }
  }
  function applyCam(mode = "anim") {
    cancelAnimationFrame(camAnim);
    const ms = mode === "anim" ? 650 : mode === "fast" ? 260 : 0;
    if (!ms) { view = { ...cam }; paint(); return; }
    const from = { ...view }, to = { ...cam }, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      view = { s: from.s + (to.s - from.s) * e, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
      paint();
      if (k < 1) camAnim = requestAnimationFrame(step);
    };
    camAnim = requestAnimationFrame(step);
  }
  function clampCam() {
    const [w, hh] = vpSize();
    const bw = BW * cam.s * AX, bh = BH * cam.s;
    cam.x = bw <= w ? (w - bw) / 2 : Math.min(0, Math.max(w - bw, cam.x));
    cam.y = bh <= hh ? (hh - bh) / 2 : Math.min(0, Math.max(hh - bh, cam.y));
  }
  // Tablero inclinado (3D): se inclina hacia atrás desde el borde de abajo, como una mesa vista de frente
  let TILT = 0, PERS = 1000;
  function setTilt() {
    const [, hh] = vpSize();
    TILT = W3 || settings.tilt3d === false ? 0 : 20 * Math.PI / 180;
    PERS = Math.max(600, hh * 2.3);
    vp.style.transformOrigin = "50% 100%";
    vp.style.transform = TILT ? `perspective(${PERS.toFixed(0)}px) rotateX(20deg)` : "";
  }
  function vpOrigin() { const r = vp.offsetParent ? vp.offsetParent.getBoundingClientRect() : { left: 0, top: 0 }; return [r.left + vp.offsetLeft, r.top + vp.offsetTop]; }
  // punto dentro del tablero (sin inclinar) -> pantalla
  function localToScreen(lx, ly) {
    const [ox, oy] = vpOrigin(), [w, hh] = vpSize();
    if (!TILT) return [ox + lx, oy + ly];
    const x = lx - w / 2, y = ly - hh, f = PERS / (PERS - y * Math.sin(TILT));
    return [ox + w / 2 + x * f, oy + hh + y * Math.cos(TILT) * f];
  }
  // pantalla -> punto dentro del tablero (sin inclinar)
  function screenToLocal(sx, sy) {
    const [ox, oy] = vpOrigin(), [w, hh] = vpSize();
    if (!TILT) return [sx - ox, sy - oy];
    const X0 = sx - ox - w / 2, Y0 = sy - oy - hh, s = Math.sin(TILT), c = Math.cos(TILT);
    const y = Y0 * PERS / (PERS * c + Y0 * s), f = PERS / (PERS - y * s);
    return [X0 / f + w / 2, y + hh];
  }
  function fit(mode = "anim") {
    setTilt();
    const [w, hh] = vpSize();
    // el tablero se estira a lo ancho (hasta 45%) para aprovechar la pantalla
    AX = W3 ? 1 : Math.max(1, Math.min(1.45, (w / hh) / (BW / BH)));
    sizeW3();
    fitS = Math.min(w / (BW * AX), hh / BH);
    cam.s = fitS; clampCam(); sceneRect = null; fitCam = { ...cam }; applyCam(mode); userCam = false;
    refreshTokens();
  }
  function focus(x, y, cells = 9, mode = "anim") {
    if (!settings.autoZoom) return;
    const [w, hh] = vpSize();
    cam.s = Math.max(fitS, Math.min(1.2, Math.min(w, hh * 1.4) / (cells * U)));
    cam.x = w / 2 - x * cam.s * AX; cam.y = hh / 2 - y * cam.s;
    clampCam(); applyCam(mode);
    refreshTokens();
  }
  function boardToScreen(x, y) {
    if (W3) { const [ox, oy] = vpOrigin(), [lx, ly] = W3.toLocal(x, y); return [ox + lx, oy + ly]; }
    return localToScreen(cam.x + x * cam.s * AX, cam.y + y * cam.s);
  }
  function screenToBoard(cx, cy) {
    if (W3) { const [ox, oy] = vpOrigin(); return W3.fromLocal(cx - ox, cy - oy); }
    const [lx, ly] = screenToLocal(cx, cy);
    return [(lx - cam.x) / (cam.s * AX), (ly - cam.y) / cam.s];
  }
  // gestos: arrastrar y pellizcar
  const pts = new Map(); let pinch = null, dragged = false;
  vp.addEventListener("pointerdown", (e) => { vp.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); dragged = false; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: cam.s, cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2 }; } });
  vp.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const [bx, by] = screenToBoard(pinch.cx, pinch.cy);
      cam.s = Math.max(fitS, Math.min(1.5, pinch.s * d / pinch.d));
      const [lx, ly] = screenToLocal(pinch.cx, pinch.cy);
      cam.x = lx - bx * cam.s * AX; cam.y = ly - by * cam.s;
      clampCam(); applyCam(null); userCam = true; dragged = true;
    } else if (pts.size === 1) {
      let dx, dy;
      if (W3) { const a = screenToBoard(prev[0], prev[1]), b = screenToBoard(e.clientX, e.clientY); dx = (b[0] - a[0]) * cam.s * AX; dy = (b[1] - a[1]) * cam.s; }
      else { const a = screenToLocal(prev[0], prev[1]), b = screenToLocal(e.clientX, e.clientY); dx = b[0] - a[0]; dy = b[1] - a[1]; }
      if (Math.abs(e.clientX - prev[0]) + Math.abs(e.clientY - prev[1]) > 2) dragged = true;
      cam.x += dx; cam.y += dy; clampCam(); applyCam(null); if (dragged) userCam = true;
    }
  });
  const up = (e) => {
    pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    if (pts.size === 0) refreshTokens();
    if (!dragged && pickMode && e.type === "pointerup") {
      const [bx, by] = screenToBoard(e.clientX, e.clientY);
      let best = null, bd = 1e9;
      for (let n = 1; n <= 154; n++) { const d = Math.hypot(P[n][0] - bx, P[n][1] - by); if (d < bd) { bd = d; best = n; } }
      if (best && bd < 60) pickMode(best);
    }
  };
  vp.addEventListener("pointerup", up); vp.addEventListener("pointercancel", up);
  el.querySelector(".zoom-mini").onclick = (e) => {
    const z = e.target.closest("button")?.dataset.z; if (!z) return;
    const [w, hh] = vpSize(); const [bx, by] = [(w / 2 - cam.x) / (cam.s * AX), (hh / 2 - cam.y) / cam.s];
    if (z === "info") return showManual();
    if (z === "fit") return fit();
    cam.s = Math.max(fitS, Math.min(1.5, cam.s * (z === "in" ? 1.5 : 1 / 1.5)));
    cam.x = w / 2 - bx * cam.s * AX; cam.y = hh / 2 - by * cam.s; clampCam(); applyCam(); userCam = true;
    refreshTokens();
  };
  window.addEventListener("resize", onResize);
  function onResize() { cvW = 0; fit(null); }

  // ---------- fichas en el tablero ----------
  function tokenPos(s, uid, override) {
    const pos = override ?? s.players[uid].pos;
    const same = s.order.filter((u) => s.players[u] && s.players[u].pos === pos);
    const k = Math.max(0, same.indexOf(uid));
    const [x, y] = P[Math.min(pos, FINISH)];
    const o = OFFS[k % OFFS.length];
    return [x + o[0], y + o[1]];
  }
  // con el tablero completo las fichas se dibujan más grandes para que se vean
  function tokScale() { return Math.max(1, Math.min(2.6, 0.42 / (cam.s || 1))); }
  let lastK = 1;
  function refreshTokens() { const k = tokScale(); if (Math.abs(k - lastK) > 0.05 && shown && !busy) { lastK = k; drawTokens(shown); } }
  function tokenEl(uid) { return gTok.querySelector(`[data-uid="${uid}"]`); }
  function drawTokens(s) {
    lastK = tokScale();
    gTok.innerHTML = "";
    const list = s.order.filter((u) => s.players[u]).map((u) => [u, tokenPos(s, u)]).sort((a, b) => a[1][1] - b[1][1]);
    for (const [u, [x, y]] of list) {
      const p = s.players[u];
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("data-uid", u);
      g.setAttribute("class", "tok");
      g.setAttribute("transform", `translate(${x} ${y})`);
      const aura = p.star > 0 ? `<ellipse cx="0" cy="-30" rx="46" ry="56" fill="url(#auraG)" opacity=".8"/>` : "";
      const shield = p.shield > 0 ? `<circle cx="0" cy="-30" r="44" fill="url(#bubble)" stroke="#bff0ff" stroke-width="2"/>` : "";
      const k = tokScale();
      g.innerHTML = `<g class="up"><g transform="scale(${k / AX} ${k})"><ellipse class="tk-shadow" cx="10" cy="2" rx="32" ry="12" fill="url(#shadowG)"/>${u === s.turnUid ? `<circle class="tk-halo" cx="0" cy="-30" r="58" fill="none" stroke="#fff27a" stroke-width="5" stroke-dasharray="22 12" stroke-linecap="round" opacity=".9"/>` : s.turnUid === myUid && u !== myUid ? `<circle cx="0" cy="-30" r="64" fill="#3df5ff" fill-opacity=".12" stroke="#3df5ff" stroke-width="14" stroke-opacity=".35"/><circle cx="0" cy="-30" r="60" fill="none" stroke="#b9fdff" stroke-width="4"/>` : ""}${aura}<g class="body">${pawnSvg(p.pawn, 0, 4, 0.56, { active: u === s.turnUid })}</g>${u === s.turnUid ? `<g transform="translate(0 -84.5) scale(.56) translate(-50 0)">${labelSvg(esc(p.name.slice(0, 8)), 0)}</g>` : ""}${shield}</g></g>`;
      g.__pw = p.pawn; g.__act = u === s.turnUid; g.__k = k; g.__cos = p.cos;   // datos para la ficha 3D
      gTok.appendChild(g);
    }
  }
  function drawProjs(s) {
    if (!gProj) return;
    const L = (s.projs || []).map((q) => {
      const X = (q.x - 1) * U + M + U / 2, Y = q.y * U + M + U / 2;
      const lines = [[M, Y, BW - M, Y], [X, M, X, BH - M]];
      return lines.map(([x1, y1, x2, y2], li) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ff7a1f" stroke-opacity=".55" stroke-width="10" stroke-dasharray="26 22" stroke-linecap="round"/>` +
        [0, 1, 2].map((k) => `<g class="pjc"><text font-size="40" text-anchor="middle" dominant-baseline="central" font-family="Noto Color Emoji">🥥</text><animateTransform attributeName="transform" type="translate" from="${x1} ${y1}" to="${x2} ${y2}" dur="${li ? 2.2 : 2.8}s" begin="${-k * (li ? 0.73 : 0.93)}s" repeatCount="indefinite"/></g>`).join("")).join("");
    }).join("");
    gProj.innerHTML = L;
    // en 3D los cocos de los proyectiles son modelos reales que recorren la fila y la columna
    try {
      if (W3 && W3.setProjs) W3.setProjs((s.projs || []).flatMap((q) => { const X = (q.x - 1) * U + M + U / 2, Y = q.y * U + M + U / 2, f = finOf(q.owner, "proyectil"); return [{ x1: M, y1: Y, x2: BW - M, y2: Y, dur: 2.8, finish: f }, { x1: X, y1: M, x2: X, y2: BH - M, dur: 2.2, finish: f }]; }));
    } catch {}
  }
  function drawBananas(s) {
    let tolls = "", ti = 0;
    for (let n = 1; n < FINISH; n++) if (P[n] && cellType(n) === "minus") {
      const pol = ti++ % 2 === 0;
      // policía (azul, gorra) o guardia (verde oliva, boina)
      const uni = pol ? "#1f3f8f" : "#4d5a2a", cap = pol ? `<rect x="-11" y="-38" width="22" height="7" rx="2" fill="#13265a"/><rect x="-13" y="-32" width="26" height="4" rx="2" fill="#0d1b40"/><circle cx="0" cy="-35" r="2.5" fill="#ffd23d"/>` : `<ellipse cx="2" cy="-34" rx="13" ry="6" fill="#7a1e1e"/><circle cx="-6" cy="-35" r="2.5" fill="#ffd23d"/>`;
      tolls += `<g class="toll2d" transform="translate(${P[n][0] + 32} ${P[n][1] - 26})"><g class="up"><ellipse cx="0" cy="22" rx="18" ry="5" fill="#000" opacity=".35"/>
        <rect x="-9" y="-12" width="18" height="24" rx="5" fill="${uni}" stroke="#000" stroke-width="1.5"/><rect x="-8" y="10" width="7" height="12" rx="2" fill="#1a1a1a"/><rect x="1" y="10" width="7" height="12" rx="2" fill="#1a1a1a"/>
        <circle cx="0" cy="-22" r="9" fill="#c98b5a" stroke="#000" stroke-width="1.5"/>${cap}<rect x="-6" y="-24" width="12" height="3" rx="1" fill="#111" opacity=".85"/>
        <rect x="9" y="-10" width="5" height="16" rx="2" fill="${uni}" transform="rotate(-35 11 -8)"/><circle cx="20" cy="-16" r="4" fill="#fff" stroke="#d43a2a" stroke-width="2"/>
        <text x="0" y="-46" font-size="12" text-anchor="middle" font-family="Archivo Black" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">ALCABALA</text></g></g>`;
    }
    gBan.innerHTML = tolls + (s.traps || []).map((c) => `<g data-b3="trampa" data-s="0.55" transform="translate(${P[c][0]} ${P[c][1] + 6})"><ellipse cx="0" cy="10" rx="40" ry="18" fill="#d9b25a" stroke="#a07a2a" stroke-width="4" opacity=".9"/><ellipse cx="0" cy="8" rx="22" ry="9" fill="#8a6420" opacity=".7"/><g class="up"><text y="6" font-size="34" text-anchor="middle" font-family="Noto Color Emoji">⏳</text></g></g>`).join("") +
      (s.bananas || []).map((c) => `<g data-b3="banana" data-s="0.55" transform="translate(${P[c][0] - 26} ${P[c][1] + 18})"><ellipse cx="4" cy="16" rx="22" ry="7" fill="#000" opacity=".4"/><g class="up"><text font-size="44" text-anchor="middle" font-family="Noto Color Emoji">🍌</text></g></g>`).join("");
  }
  function animTo(g, x1, y1, x2, y2, ms, { arc = 0, spin = 0, scale = null } = {}) {
    return new Promise((res) => {
      const t0 = performance.now();
      const frame = (t) => {
        const k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const x = x1 + (x2 - x1) * e, y = y1 + (y2 - y1) * e - Math.sin(Math.PI * k) * arc;
        const sc = scale ? scale(k) : 1;
        const tf = `translate(${x} ${y}) rotate(${spin * k}) scale(${sc})`;
        g.setAttribute("transform", tf);
        g.__t = { str: tf, x, y: y + Math.sin(Math.PI * k) * arc, lift: Math.sin(Math.PI * k) * arc, spin: spin * k, sc }; // para el modelo 3D: suelo + altura
        if (k < 1) requestAnimationFrame(frame); else res();
      };
      requestAnimationFrame(frame);
    });
  }
  function curXY(g) { const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(g.getAttribute("transform")); return m ? [+m[1], +m[2]] : [0, 0]; }
  function floatText(x, y, text, color = "#ffd23d") {
    const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t.setAttribute("x", x); t.setAttribute("y", y - 70); t.setAttribute("text-anchor", "middle");
    t.setAttribute("font-family", "Archivo Black"); t.setAttribute("font-size", "40"); t.setAttribute("fill", color);
    t.setAttribute("stroke", "#1a0c04"); t.setAttribute("stroke-width", "7"); t.setAttribute("paint-order", "stroke");
    t.textContent = text; gFx2.appendChild(t);
    t.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-60px)", opacity: 0 }], { duration: 1400, easing: "ease-out" }).onfinish = () => t.remove();
  }
  const name = (s, u) => (s.players[u] ? s.players[u].name : "Alguien");
  const isMe = (u) => u === myUid;

  // ---------- animación de eventos ----------
  async function playEvents(prev, s) {
    const work = JSON.parse(JSON.stringify(prev)); // estado intermedio para posiciones
    let evIdx = 0;
    for (const ev of s.events || []) {
      if (!document.body.contains(el)) return;
      const first = evIdx++ === 0;
      const u = ev.uid;
      const g = u ? tokenEl(u) : null;
      switch (ev.t) {
        case "turn": {
          const nm = name(s, u);
          if (!first) { await sleep(1000); fit(); await sleep(1000); }
          if (isMe(u)) { sfx.turn(); vibrate(60); banner("¡TU TURNO!", { icon: "🎲", color: "#7cff6b", ms: 1100 }); }
          else banner(`Turno de ${esc(nm)}`, { icon: "⏳", color: "#ffd23d", ms: 900 });
          work.turnUid = u; drawTokens(work);
          await sleep(isMe(u) ? 900 : 700);
          break;
        }
        case "dice":
          await sleep(1000);
          await rollDice3D(ev.v, { who: ev.x2 ? `${esc(name(s, u))} tira ×2` : ev.small ? `${esc(name(s, u))} intenta…` : `${esc(name(s, u))} lanza el dado`, color: ev.x2 ? "#8a3ffc" : "#e8283a", bonus: ev.bonus || 0, skin: (s.players[u] && s.players[u].dice) || "clasico" });
          if (ev.x2) { banner(`${ev.v} × 2 = ${ev.v * 2}`, { icon: "✖️", color: "#c9b6ff", ms: 1100 }); await sleep(900); }
          await sleep(1000);
          break;
        case "move": {
          const gg = tokenEl(u);
          for (let i = 0; i < ev.path.length; i++) {
            const prevPos = work.players[u].pos;
            work.players[u].pos = ev.path[i];
            const [x1, y1] = tokenPos(work, u, prevPos), [x2, y2] = tokenPos(work, u);
            if (settings.autoZoom) focus(P[ev.path[i]][0], P[ev.path[i]][1], 9, "fast");
            sfx.step(i);
            { const tr = work.players[u] && work.players[u].cos && work.players[u].cos.trail; if (tr) sfx.trail(tr); }
            if (gg) await animTo(gg, x1, y1, x2, y2, 230, { arc: 30 });
          }
          sfx.land();
          drawTokens(work);
          await sleep(1000);
          break;
        }
        case "jump": {
          const gg = tokenEl(u) || tokenEl(u);
          const from = work.players[u] ? work.players[u].pos : ev.from;
          const [x1, y1] = gg ? curXY(gg) : P[from];
          work.players[u].pos = ev.to;
          const [x2, y2] = tokenPos(work, u);
          if (!gg) { drawTokens(work); break; }
          if (ev.kind === "ladder") {
            focus((x1 + x2) / 2, (y1 + y2) / 2, 14);
            sfx.ladder(true);
            await animTo(gg, x1, y1, x2, y2, 1100, { arc: W3 ? W3.ladderArc(from, ev.to) * U * 0.92 : 0, scale: (k) => 1 + Math.sin(k * Math.PI * 6) * 0.06 });
            fx.sparkle(...boardToScreen(x2, y2 - 30), 20);
          } else if (ev.kind === "tunnel") {
            await tunnelTravel(gg, ev, x1, y1, x2, y2);
          } else if (ev.kind === "remolino") {
            await whirl(gg, x1, y1, x2, y2);
            floatText(x2, y2, `¡${ev.to}!`, "#7ff6ff");
            banner(`Casilla ${ev.to}`, { icon: "📍", color: "#7ff6ff", sub: `${esc(name(s, u))} cayó aquí por el remolino`, ms: 1600 });
            await sleep(1300);
          } else if (ev.kind === "bomb") {
            await animTo(gg, x1, y1, x2, y2, 1300, { arc: 420, spin: 1080, scale: (k) => 1 + Math.sin(k * Math.PI) * 0.5 });
            fx.smoke(...boardToScreen(x2, y2 - 20));
          } else if (ev.kind === "storm") {
            await animTo(gg, x1, y1, x2, y2, 900, { arc: 120, spin: 360 });
          } else if (ev.kind === "rain") {
            sfx.lose();
            await animTo(gg, x1, y1, x2, y2, 1000, { arc: 260, spin: 720 });
            fx.smoke(...boardToScreen(x2, y2 - 20));
          } else if (ev.kind === "killed") {
            await animTo(gg, x1, y1, x2, y2, 1100, { arc: 380, spin: 1080, scale: (k) => 1 + Math.sin(k * Math.PI) * 0.6 });
            fx.smoke(...boardToScreen(x2, y2 - 20));
          } else if (ev.kind === "start") {
            sfx.lose();
            await animTo(gg, x1, y1, x2, y2, 1100, { arc: 300, spin: 720 });
            fx.smoke(...boardToScreen(x2, y2 - 20));
          } else if (ev.kind === "swap") {
            await animTo(gg, x1, y1, x2, y2, 900, { arc: 160 });
          } else if (ev.kind === "banana") {
            sfx.slip();
            await animTo(gg, x1, y1, x2, y2, 900, { spin: -720, arc: 40 });
          } else {
            if (!userCam) focus(x2, y2, 10);
            await animTo(gg, x1, y1, x2, y2, 600, { arc: 40 });
          }
          drawTokens(work);
          await sleep(200);
          break;
        }
        case "money": {
          if (!work.players[u]) break;
          work.players[u].money += ev.d;
          const [x, y] = tokenPos(work, u);
          if (ev.d > 0) { sfx.coin(); fx.coins(...boardToScreen(x, y - 40), 12, "🪙"); floatText(x, y, `+${ev.d}$`, "#ffd23d"); react3(u, "win"); }
          else if (ev.d < 0) { sfx.lose(); fx.emojiBurst(...boardToScreen(x, y - 40), "💸", 7); floatText(x, y, `${ev.d}$`, "#ff6a5a"); react3(u, "lose"); }
          // alcabala: la barrera se levanta en 3D y un aviso corto (solo visual, el cobro ya lo hizo el motor)
          if (ev.d <= 0 && cellType(work.players[u].pos) === "minus") { try { W3 && W3.alcabala && W3.alcabala(work.players[u].pos); } catch {} banner("¡ALCABALA!", { icon: "🚧", color: "#ff7a5a", sub: `${esc(name(work, u))} paga ${Math.abs(ev.d)}$`, ms: 900 }); }
          renderHud(work);
          await sleep(650);
          break;
        }
        case "points": {
          work.players[u].points += ev.d;
          const [x, y] = tokenPos(work, u);
          sfx.points(); fx.sparkle(...boardToScreen(x, y - 40), 30, "#fff3a0"); fx.coins(...boardToScreen(x, y - 40), 6, "⭐");
          floatText(x, y, `+${ev.d} pts`, "#9dff7a"); react3(u, "win");
          renderHud(work);
          await sleep(700);
          break;
        }
        case "card": {
          sfx.card();
          const c = CARDS.find((x) => x.id === ev.card);
          const m = modal(`<div class="col" style="align-items:center;gap:8px"><div class="muted small">${esc(name(s, u))} saca una tarjeta</div><div class="cardbig"><div class="cb-face"><div class="cb-tag">SUERTE</div><div class="cb-med"><span class="e">${c.icon}</span></div><b>${esc(c.text)}</b><div class="cb-foot">COCOTAZO</div></div></div></div>`, { closable: false, cls: "plain gc-card" });
          await sleep(2000); m.close(); await sleep(200);
          break;
        }
        case "remolino":
          banner("¡REMOLINO!", { icon: "🌀", color: "#4ff0de", sub: `${esc(name(s, u))} sale volando a la casilla ${ev.to}`, ms: 1500 });
          await sleep(700);
          break;
        case "timeout":
          banner("¡SE ACABÓ EL TIEMPO!", { icon: "⏰", color: "#ff9a5a", sub: isMe(u) ? "Jugamos por ti" : `Se jugó automáticamente por ${esc(name(s, u))}`, ms: 1200 });
          await sleep(900);
          break;
        case "noMove":
          sfx.wrong();
          banner(`Necesita un ${ev.need} exacto`, { icon: "🎯", color: "#ffd23d", sub: `${esc(name(s, u))} sacó ${ev.steps} y no puede pasarse de la meta`, ms: 1700 });
          await sleep(1500);
          break;
        case "shieldBlock": {
          const [x, y] = tokenPos(work, u);
          sfx.shield(); fx.ring(...boardToScreen(x, y - 30), "#bff0ff", 18);
          banner("¡ESCUDO!", { icon: "🛡️", color: "#7fd8ff", sub: "El remolino no le hizo nada", ms: 1200 });
          await sleep(1200);
          break;
        }
        case "starBlock": {
          const [x, y] = tokenPos(work, u);
          sfx.star(); fx.sparkle(...boardToScreen(x, y - 30), 40, "#fff36a");
          banner("¡INVENCIBLE!", { icon: "⭐", color: "#ffe36a", ms: 1000 });
          await sleep(900);
          break;
        }
        case "question": sfx.question(); break;
        case "answer":
          if (ev.ok) { sfx.correct(); fx.confetti(innerWidth / 2, innerHeight / 3, 60); banner("¡CORRECTO!", { icon: "✅", color: "#7cff6b", ms: 1200 }); }
          else { sfx.wrong(); shake(vp, 400, 6); banner("¡INCORRECTO!", { icon: "❌", color: "#ff6a5a", sub: "Retrocede 3 casillas", ms: 1300 }); }
          closeQuestion();
          await sleep(1300);
          break;
        case "shop": sfx.shop(); break;
        case "bet":
          react3(u, ev.win ? "win" : "lose");
          if (ev.win) { sfx.coin(); fx.confetti(innerWidth / 2, innerHeight / 2, 50); banner(`¡GANÓ ${ev.amount * 2}$!`, { icon: "🎰", color: "#ffd23d", sub: `Sacó ${ev.v}`, ms: 1300 }); }
          else { sfx.wrong(); banner(`PERDIÓ ${ev.amount}$`, { icon: "🎰", color: "#ff6a5a", sub: `Sacó ${ev.v}`, ms: 1300 }); }
          await sleep(1100);
          break;
        case "buy": {
          sfx.buy();
          work.players[u].boosters[ev.b] += 1;
          const [x, y] = tokenPos(work, u);
          if (W3 && !(ev.b === "espejo" && !isMe(u))) pop3(ev.b, x, y, { u, ms: 1100 }); else fx.emojiBurst(...boardToScreen(x, y - 40), ev.b === "espejo" && !isMe(u) ? "🛍️" : BOOSTERS[ev.b].icon, 6);
          renderHud(work);
          await sleep(300);
          break;
        }
        case "gift": {
          sfx.buy();
          const [x, y] = tokenPos(work, u);
          if (W3) pop3(ev.b, x, y, { u, color: "#ffd23d" }); else fx.emojiBurst(...boardToScreen(x, y - 40), BOOSTERS[ev.b].icon, 10);
          banner(`¡Ganó ${BOOSTERS[ev.b].name}!`, { icon: boosterIcon(ev.b, 44), color: "#ffd23d", ms: 1000 });
          await sleep(900);
          break;
        }
        case "use": await useEffect(work, s, ev); break;
        case "banana": {
          work.bananas = [...(work.bananas || []), ev.cell];
          const [x1, y1] = tokenPos(work, u), [x2, y2] = P[ev.cell];
          focus((x1 + x2) / 2, (y1 + y2) / 2, 16);
          sfx.banana();
          const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
          t.setAttribute("font-size", "48"); t.setAttribute("text-anchor", "middle"); t.setAttribute("font-family", "Noto Color Emoji"); t.textContent = "🍌";
          const gg = document.createElementNS("http://www.w3.org/2000/svg", "g"); gg.setAttribute("data-b3", "banana"); gg.setAttribute("data-f", finOf(u, "banana")); gg.appendChild(t); gFx2.appendChild(gg);
          await animTo(gg, x1, y1 - 40, x2 - 26, y2 + 18, 800, { arc: 220, spin: 720 });
          sfx.splat();
          gg.remove(); drawBananas(work);
          break;
        }
        case "slip": {
          work.bananas = (work.bananas || []).filter((c) => c !== ev.cell);
          drawBananas(work);
          hitReact(u);
          banner("¡SE RESBALÓ!", { icon: "🍌", color: "#ffe36a", sub: "Retrocede 5", ms: 1100 });
          await sleep(600);
          break;
        }
        case "coquito": await coquito(work, s, ev); (ev.hits || []).forEach((h) => hitReact(h.uid || h)); break;
        case "cocoBomb": { const tg = ev.target; await cocoBomb(work, s, ev); if (tg) hitReact(tg); break; }
        case "proj": {
          work.projs = [...(work.projs || []).filter((q) => q.owner !== u), { owner: u, x: ev.x, y: ev.y }];
          fit(); sfx.throwCoco(); drawProjs(work); { const [px, py] = tokenPos(work, u); pop3("proyectil", px, py, { u, color: "#ff9a3d" }); }
          banner("¡PROYECTILES!", { icon: "🎯", color: "#ff9a3d", sub: `Quien cruce la fila o columna de ${esc(name(s, u))} retrocede 5`, ms: 1600 });
          await sleep(1500);
          break;
        }
        case "projEnd":
          work.projs = (work.projs || []).filter((q) => q.owner !== u); drawProjs(work);
          break;
        case "projHit": {
          const [x, y] = P[ev.cell];
          sfx.boom(); vibrate([50, 30, 80]); fx.explosion(...boardToScreen(x, y - 30), 0.7); hitReact(u);
          banner("¡LE DIO UN PROYECTIL!", { icon: "🎯", color: "#ff6a3d", sub: `${esc(name(s, u))} retrocede 5`, ms: 1200 });
          await sleep(900);
          break;
        }
        case "sling": {
          sfx.throwCoco(); vibrate(60);
          if (work.players[u]) { const pos = work.players[u].pos, [sx, sy] = tokenPos(work, u), nx = P[Math.min(FINISH, pos + 1)] || P[pos]; pop3("resortera", sx, sy, { u, color: "#7cff6b", dir: Math.atan2(nx[0] - P[pos][0], nx[1] - P[pos][1]) }); }
          banner("¡RESORTERA!", { icon: "🏹", color: "#7cff6b", sub: `${esc(name(s, u))} avanza 10 casillas`, ms: 1100 });
          await sleep(900);
          break;
        }
        case "rain": await coconutRain(work, s, ev); break;
        case "useSecret": {
          const p0 = work.players[u]; if (p0) p0.boosters[ev.b] = Math.max(0, p0.boosters[ev.b] - 1);
          if (isMe(u)) { const [mx, my] = tokenPos(work, u); pop3("espejo", mx, my, { u, color: "#c9f0ff" }); sfx.shield(); banner("ESPEJO ACTIVADO 🤫", { icon: "🪞", color: "#c9f0ff", sub: "Solo tú lo sabes", ms: 1300 }); await sleep(1000); }
          renderHud(work);
          break;
        }
        case "magnet": {
          const [x, y] = tokenPos(work, u);
          sfx.zap(); fx.ring(...boardToScreen(x, y - 40), "#ff5a7a", 18); pop3("iman", x, y, { u, color: "#ff6a8a" });
          for (const v of ev.from || []) { const [vx, vy] = tokenPos(work, v); fx.coins(...boardToScreen(vx, vy - 40), 6, "🪙"); hitReact(v); }
          banner("¡IMÁN!", { icon: "🧲", color: "#ff6a8a", sub: (ev.from || []).length ? `${esc(name(s, u))} atrae el dinero de los que están cerca` : "No había nadie cerca", ms: 1300 });
          await sleep(1100);
          break;
        }
        case "trapSet": {
          work.traps = [...(work.traps || []), ev.cell];
          const [x2, y2] = P[ev.cell]; focus(x2, y2, 14); sfx.banana(); drawBananas(work); pop3("trampa", x2, y2, { u, color: "#ffd27a", ms: 1100 });
          floatText(x2, y2, "¡Trampa!", "#ffd27a");
          await sleep(900);
          break;
        }
        case "trap": {
          work.traps = (work.traps || []).filter((c) => c !== ev.cell); drawBananas(work);
          const [x, y] = tokenPos(work, u);
          sfx.slip(); if (!W3) fx.emojiBurst(...boardToScreen(x, y - 30), "⏳", 8); hitReact(u);
          banner("¡TRAMPA DE ARENA!", { icon: "⏳", color: "#ffd27a", sub: `${esc(name(s, u))} pierde su próximo turno`, ms: 1400 });
          await sleep(1200);
          break;
        }
        case "turbo":
          sfx.mushroom();
          if (work.players[u]) { const [tx, ty] = tokenPos(work, u); pop3("turbo", tx, ty, { u, color: "#ffb34a" }); }
          banner(`🥤 ${ev.a} y ${ev.b}`, { icon: "🎲", color: "#ffb34a", sub: `Turbo de guarapo: usa el ${Math.max(ev.a, ev.b)}`, ms: 1400 });
          await sleep(1200);
          break;
        case "mirror": {
          const [x, y] = tokenPos(work, u);
          sfx.shield(); flash("#e8f8ff"); fx.ring(...boardToScreen(x, y - 40), "#c9f0ff", 20); pop3("espejo", x, y, { u, color: "#c9f0ff" }); fx.sparkle(...boardToScreen(x, y - 40), 40, "#ffffff");
          banner("¡ESPEJO!", { icon: "🪞", color: "#c9f0ff", sub: `${esc(name(s, u))} se lo devolvió a ${esc(name(s, ev.attacker))}`, ms: 1600 });
          await sleep(1400);
          break;
        }
        case "climaStorm": await climaStorm(work, s, ev); break;
        case "bachaco": await bachaco(work, s, ev); if (ev.target) hitReact(ev.target); break;
        case "swap":
          sfx.swap();
          if (ev.kind === "boosters") { banner("¡INTERCAMBIO!", { icon: "🎒", color: "#b48cff", sub: `${esc(name(s, ev.a))} ⇄ ${esc(name(s, ev.b))}`, ms: 1200 }); await sleep(1000); }
          break;
        case "pointsPick":
          banner(`${esc(name(s, u))} usó 3 puntos`, { icon: "🪙", color: "#9dff7a", sub: `${esc(name(s, ev.target))} saca una tarjeta`, ms: 1400 });
          await sleep(1300);
          break;
        case "ladderTry":
          if (!ev.ok) { sfx.ladder(false); banner("No pasó la escalera", { icon: "🪜", color: "#ff9a5a", sub: `Necesitaba 4, 5 o 6`, ms: 1100 }); await sleep(1000); }
          else { banner("¡A SUBIR!", { icon: "🪜", color: "#7cff6b", ms: 800 }); await sleep(500); }
          break;
        case "tunnel": break;
        case "win":
          sfx.win(); flash("#fff6c0");
          fx.confetti(innerWidth / 2, innerHeight / 3, 180);
          setTimeout(() => fx.confetti(innerWidth / 3, innerHeight / 2, 120), 600);
          setTimeout(() => fx.confetti((innerWidth * 2) / 3, innerHeight / 2, 120), 1100);
          await banner(`¡${esc(name(s, u))} GANÓ!`, { icon: "🏆", color: "#ffd23d", ms: 2600 });
          break;
        case "msg": if (!/salió de la partida/.test(ev.text || "")) toast(ev.text); break;
        case "kicked":
          banner("¡FUERA DE LA PARTIDA!", { icon: "🚪", color: "#ff7a5a", sub: `${esc(ev.name || "Un jugador")} no jugó 3 turnos seguidos`, ms: 1800 });
          await sleep(1400);
          break;
        case "chain":
          floatText(...tokenPos(work, u), `¡Casilla ${ev.cell}!`, "#ffe066");
          await sleep(500);
          break;
        case "skipTurn":
          banner(`${esc(name(s, u))} pierde el turno`, { icon: "😴", color: "#b48cff", ms: 1200 });
          await sleep(1000);
          break;
        case "lucky":
          fx.sparkle(innerWidth / 2, innerHeight / 2, 40, "#9dff7a");
          await sleep(300);
          break;
        case "loot": {
          storm(true);
          sfx.mystery();
          await banner("¡TIEMPO DE SAQUEO!", { icon: "🦝", color: "#c9b6ff", sub: `${esc(name(s, u))} puede: ${LOOTS[ev.kind].name.toLowerCase()} a alguien`, ms: 2200 });
          break;
        }
        case "lootDone": {
          if (work.players[u] && work.players[ev.target]) {
            const a = work.players[u], v = work.players[ev.target];
            if (ev.kind === "booster") { v.boosters[ev.b] = Math.max(0, v.boosters[ev.b] - 1); a.boosters[ev.b] += 1; }
            else if (ev.kind === "puntos") { a.points += ev.amount; v.points = 0; }
            else { a.money += ev.amount; v.money -= ev.amount; }
            const [x1, y1] = tokenPos(work, ev.target), [x2, y2] = tokenPos(work, u);
            const what = ev.kind === "booster" ? BOOSTERS[ev.b].icon : ev.kind === "puntos" ? "🪙" : "💰";
            const t = document.createElementNS("http://www.w3.org/2000/svg", "g");
            t.innerHTML = `<text font-size="70" text-anchor="middle" font-family="Noto Color Emoji">🦝</text><text x="34" y="-10" font-size="44" text-anchor="middle" font-family="Noto Color Emoji">${what}</text>`;
            gFx2.appendChild(t);
            focus((x1 + x2) / 2, (y1 + y2) / 2, 18);
            sfx.swap();
            await animTo(t, x1, y1 - 40, x2, y2 - 40, 1200, { arc: 200 });
            t.remove();
            floatText(x1, y1, ev.kind === "booster" ? "−" + what : ev.kind === "puntos" ? `−${ev.amount} pts` : `−${ev.amount}$`, "#ff6a5a");
            floatText(x2, y2, ev.kind === "booster" ? "+" + what : ev.kind === "puntos" ? `+${ev.amount} pts` : `+${ev.amount}$`, "#9dff7a");
            renderHud(work);
            banner(`${esc(name(s, u))} le robó a ${esc(name(s, ev.target))}`, { icon: "🦝", color: "#c9b6ff", sub: ev.kind === "booster" ? `${BOOSTERS[ev.b].icon} ${BOOSTERS[ev.b].name}` : ev.kind === "puntos" ? `${ev.amount} punto(s)` : `${ev.amount}$`, ms: 1600 });
            if (isMe(u)) track("loot");
          }
          await sleep(1400);
          storm(false);
          break;
        }
      }
      trackEvent(ev);
    }
  }

  async function tunnelTravel(gg, ev, x1, y1, x2, y2) {
    const key = Object.keys(TUNNEL_SPOTS).find((k) => k === `${ev.from}-${ev.to}`);
    const spot = key ? TUNNEL_SPOTS[key] : null;
    const a = spot && spot.in ? spot.in : [x1, y1], b = spot && spot.out ? spot.out : [x2, y2];
    const color = spot ? spot.color : "#ffb347";
    focus((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 18);
    sfx.tunnel();
    await animTo(gg, x1, y1, a[0], a[1] + 20, 450, { scale: (k) => 1 - k * 0.8 });
    gg.style.opacity = "0";
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + 120;
    path.setAttribute("d", `M${a[0]} ${a[1]} Q${mx} ${my} ${b[0]} ${b[1]}`);
    path.setAttribute("fill", "none"); path.setAttribute("stroke", color); path.setAttribute("stroke-width", "16");
    path.setAttribute("stroke-linecap", "round"); path.setAttribute("stroke-dasharray", "2 26"); path.setAttribute("filter", "url(#gl)");
    gFx.appendChild(path);
    const len = path.getTotalLength();
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("r", "18"); dot.setAttribute("fill", "#fff6c0"); dot.setAttribute("filter", "url(#gl)");
    gFx.appendChild(dot);
    await new Promise((res) => {
      const t0 = performance.now();
      const f = (t) => { const k = Math.min(1, (t - t0) / 1100); const p = path.getPointAtLength(len * k); dot.setAttribute("cx", p.x); dot.setAttribute("cy", p.y); if (k < 1) requestAnimationFrame(f); else res(); };
      requestAnimationFrame(f);
    });
    dot.remove(); path.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500 }).onfinish = () => path.remove();
    gg.style.opacity = "1";
    fx.smoke(...boardToScreen(b[0], b[1]));
    await animTo(gg, b[0], b[1] + 20, x2, y2, 500, { scale: (k) => 0.2 + k * 0.8, arc: 50 });
  }

  async function whirl(gg, x1, y1, x2, y2) {
    focus(x1, y1, 9);
    sfx.whirl();
    const sp = document.createElementNS("http://www.w3.org/2000/svg", "g");
    let d = ""; for (let a = 0; a <= 8 * Math.PI; a += 0.25) { const r = 4 + a * 5; d += (a ? "L" : "M") + (Math.cos(a) * r).toFixed(1) + " " + (Math.sin(a) * r * 0.6).toFixed(1); }
    sp.innerHTML = `<path d="${d}" fill="none" stroke="#7ff6ff" stroke-width="7" opacity=".85" filter="url(#gl)"/><path d="${d}" fill="none" stroke="#fff" stroke-width="3"/>`;
    sp.setAttribute("transform", `translate(${x1} ${y1})`);
    gFx.appendChild(sp);
    sp.animate([{ transform: `translate(${x1}px,${y1}px) rotate(0) scale(.3)` }, { transform: `translate(${x1}px,${y1}px) rotate(1080deg) scale(1.3)` }], { duration: 1300, easing: "ease-in" });
    await animTo(gg, x1, y1, x1, y1 - 30, 900, { spin: 1080, scale: (k) => 1 - k * 0.5 });
    sp.remove();
    focus((x1 + x2) / 2, (y1 + y2) / 2, 22);
    await animTo(gg, x1, y1 - 30, x2, y2, 1100, { arc: 420, spin: 720, scale: (k) => 0.5 + k * 0.5 });
    focus(x2, y2, 10);
    fx.sparkle(...boardToScreen(x2, y2 - 20), 26, "#7ff6ff");
  }

  async function useEffect(work, s, ev) {
    const u = ev.uid, p = work.players[u];
    p.boosters[ev.b] = Math.max(0, p.boosters[ev.b] - 1);
    const [x, y] = tokenPos(work, u);
    const scr = boardToScreen(x, y - 40);
    if (["hongo", "escudo", "estrella"].includes(ev.b)) pop3(ev.b, x, y, { u, color: ev.b === "hongo" ? "#ff8a7a" : ev.b === "escudo" ? "#9fd8ff" : "#fff36a" });
    if (ev.b === "hongo") { p.hongo = true; sfx.mushroom(); if (!W3) fx.emojiBurst(...scr, "🍄", 8); banner("¡HONGUITO!", { icon: boosterIcon("hongo", 48), color: "#ff6a5a", sub: "+1 al dado", ms: 1000 }); await sleep(900); }
    if (ev.b === "escudo") { p.shield = 1; sfx.shield(); drawTokens(work); fx.ring(...scr, "#bff0ff", 16); banner("¡ESCUDO ACTIVADO!", { icon: boosterIcon("escudo", 48), color: "#7fd8ff", ms: 1000 }); await sleep(900); }
    if (ev.b === "estrella") { p.star = 3; sfx.star(); drawTokens(work); fx.sparkle(...scr, 60, "#fff36a"); if (!W3) fx.emojiBurst(...scr, "⭐", 10); banner("¡INVENCIBLE 3 TURNOS!", { icon: boosterIcon("estrella", 48), color: "#ffe36a", ms: 1200 }); await sleep(1100); }
    renderHud(work);
  }

  // Coco con mecha lanzado a un jugador: silbido, explosión y ficha calcinada
  async function cocoBomb(work, s, ev) {
    const u = ev.uid, t = ev.target;
    const [x1, y1] = tokenPos(work, u), [x2, y2] = tokenPos(work, t);
    focus((x1 + x2) / 2, (y1 + y2) / 2, 18);
    await sleep(500);
    sfx.fuse(); sfx.whistle();
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.innerHTML = `<g><text y="22" font-size="70" text-anchor="middle" font-family="Noto Color Emoji">🥥</text><path d="M8 -26 q14 -18 30 -10" stroke="#5a3a1a" stroke-width="5" fill="none"/><circle cx="38" cy="-36" r="9" fill="#ffd23d"><animate attributeName="r" values="6;12;6" dur=".25s" repeatCount="indefinite"/></circle><circle cx="38" cy="-36" r="4" fill="#fff"/></g>`;
    g.setAttribute("data-f", finOf(u, "cocoDir")); g.setAttribute("data-b3", "cocoDir"); gFx2.appendChild(g);
    await animTo(g, x1, y1 - 60, x2, y2 - 30, 1300, { arc: 520, spin: 540 });
    if (ev.mirrored) {
      sfx.shield(); fx.ring(...boardToScreen(x2, y2 - 40), "#c9f0ff", 20);
      await animTo(g, x2, y2 - 30, x1, y1 - 30, 1100, { arc: 420, spin: -540 });
      g.remove();
      sfx.boom(); flash("#ffb347"); shake(vp, 600, 14); fx.explosion(...boardToScreen(x1, y1 - 30), 1.4);
      const ag = tokenEl(u); if (ag) ag.style.filter = "brightness(.22) sepia(1) saturate(2.5) hue-rotate(-25deg)";
      await sleep(900);
      return;
    }
    g.remove();
    sfx.boom(); flash("#ffb347"); vibrate([80, 40, 120]);
    shake(vp, 600, 14);
    fx.explosion(...boardToScreen(x2, y2 - 30), 1.4);
    fx.smoke(...boardToScreen(x2, y2 - 20));
    const tg = tokenEl(t);
    if (tg) tg.style.filter = "brightness(.22) sepia(1) saturate(2.5) hue-rotate(-25deg)";
    banner("¡BOOM!", { icon: boosterIcon("cocoDir", 48), color: "#ff7a1f", sub: `${esc(name(s, t))} retrocede 30 casillas`, ms: 1500 });
    await sleep(1400);
  }

  // Lluvia de cocos: cae en 3 columnas; a quien esté ahí lo manda a la SALIDA
  const rainEl = el.querySelector("#rainfx");
  async function coconutRain(work, s, ev) {
    fit();
    rainEl.hidden = false;
    sfx.rain(5); sfx.thunder();
    banner("¡LLUVIA DE COCOS!", { icon: "🌧️", color: "#9fd8ff", sub: "¡Cuidado con las columnas!", ms: 1600 });
    await sleep(1500);
    const cols = ev.cols || [], hits = ev.hits || [];
    const runs = cols.map((c, i) => new Promise((res) => setTimeout(async () => {
      const X = (c - 1) * U + M + U / 2;
      const col = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      col.setAttribute("x", X - 45); col.setAttribute("y", 0); col.setAttribute("width", 90); col.setAttribute("height", BH);
      col.setAttribute("fill", "#bfe6ff"); col.setAttribute("opacity", ".18"); gFx.appendChild(col);
      sfx.whistle();
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.innerHTML = `<g><text y="24" font-size="80" text-anchor="middle" font-family="Noto Color Emoji">🥥</text></g>`;
      g.setAttribute("data-b3", "coco"); g.setAttribute("data-s", "0.8"); gFx2.appendChild(g);
      const victims = hits.filter((h2) => work.players[h2] && cellPosOf(work.players[h2].pos)[0] === c);
      await animTo(g, X, -150, X, BH - M, 2800, { spin: 540 });
      g.remove();
      sfx.splat();
      victims.forEach((v) => { const [vx, vy] = tokenPos(work, v); sfx.boom(); fx.explosion(...boardToScreen(vx, vy - 30), 1); floatText(vx, vy, "¡A LA SALIDA!", "#ff5a3d"); });
      setTimeout(() => col.remove(), 400);
      res();
    }, i * 450)));
    await Promise.all(runs);
    await sleep(900);
    banner(hits.length ? "¡COCOTAZO DEL CIELO!" : "Se salvaron todos", { icon: hits.length ? "🥥" : "😅", color: "#ffd23d", sub: hits.length ? `${hits.map((x) => esc(name(s, x))).join(", ")} vuelve${hits.length > 1 ? "n" : ""} a la SALIDA` : "", ms: 1300 });
    await sleep(1200);
    rainEl.hidden = true;
  }
  // Tormenta del clima del tablero: barre 2 filas o columnas
  async function climaStorm(work, s, ev) {
    const c = climaOf(s.theme);
    fit();
    sfx.wind(); vibrate(80);
    banner(`¡${c.storm.toUpperCase()}!`, { icon: c.icon, color: c.color, sub: `Pasa por ${ev.axis === "col" ? "columnas" : "filas"}: quien esté ahí retrocede 5`, ms: 1800 });
    const runs = (ev.lines || []).map((v, i) => new Promise((res) => setTimeout(async () => {
      let x1, y1, x2, y2;
      if (ev.axis === "col") { const X = (v - 1) * U + M + U / 2; x1 = x2 = X; y1 = -200; y2 = BH + 200; }
      else { const Y = v * U + M + U / 2; y1 = y2 = Y; x1 = -200; x2 = BW + 200; }
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.innerHTML = `<ellipse cx="0" cy="10" rx="${ev.axis === "col" ? 90 : 220}" ry="${ev.axis === "col" ? 220 : 90}" fill="${c.color}" opacity=".45" style="filter:blur(18px)"/><ellipse cx="0" cy="10" rx="70" ry="70" fill="#fff" opacity=".25" style="filter:blur(14px)"/><text y="45" font-size="150" text-anchor="middle" font-family="Noto Color Emoji">${c.icon}</text>`;
      gFx2.appendChild(g);
      await animTo(g, x1, y1, x2, y2, 2600, { spin: 0 });
      g.remove();
      res();
    }, i * 500)));
    await sleep(1300);
    for (const v of ev.hits || []) { const [x, y] = tokenPos(work, v); fx.emojiBurst(...boardToScreen(x, y - 30), c.icon, 8); floatText(x, y, "-5 casillas", "#ffffff"); }
    await Promise.all(runs);
    await sleep(300);
  }
  // 🐜 bachaquero: camina por las casillas, roba y entrega la plata
  function antSvg() {
    const leg = (x, y, d, dl) => `<g transform="translate(${x} ${y})"><line x1="0" y1="0" x2="${d * 4}" y2="${d * 22}" stroke="#1a0c04" stroke-width="4" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" values="-28;28;-28" dur=".28s" begin="${dl}s" repeatCount="indefinite"/></line></g>`;
    return `<ellipse cx="0" cy="26" rx="44" ry="9" fill="#000" opacity=".3"/>
      ${leg(-8, 4, 1, 0)}${leg(2, 4, 1, -.14)}${leg(12, 4, 1, 0)}${leg(-8, -4, -1, -.14)}${leg(2, -4, -1, 0)}${leg(12, -4, -1, -.14)}
      <ellipse cx="-24" cy="0" rx="18" ry="13" fill="#8a2a10" stroke="#1a0c04" stroke-width="3"/><ellipse cx="-28" cy="-4" rx="6" ry="4" fill="#fff" opacity=".25"/>
      <ellipse cx="2" cy="0" rx="10" ry="8" fill="#a8321a" stroke="#1a0c04" stroke-width="3"/>
      <circle cx="22" cy="0" r="11" fill="#b53a1e" stroke="#1a0c04" stroke-width="3"/><circle cx="27" cy="-5" r="3" fill="#fff"/><circle cx="27" cy="5" r="3" fill="#fff"/><circle cx="28" cy="-5" r="1.6" fill="#000"/><circle cx="28" cy="5" r="1.6" fill="#000"/>
      <path d="M30 -6 Q42 -18 48 -12" stroke="#1a0c04" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M30 6 Q42 18 48 12" stroke="#1a0c04" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g class="loot" opacity="0"><text x="-26" y="-14" font-size="30" text-anchor="middle" font-family="Noto Color Emoji">💰</text></g>`;
  }
  function antWalk(g, pts, ms, k) {
    // recorre la polilínea a velocidad constante mirando hacia donde camina
    const seg = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
    if (!tot) return sleep(200);
    let lastStep = 0;
    return new Promise((res) => {
      const t0 = performance.now();
      const frame = (t) => {
        const q = Math.min(1, (t - t0) / ms); let d = q * tot, i = 0;
        while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
        const a = pts[i], b = pts[i + 1], f = seg[i] ? d / seg[i] : 1;
        const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
        g.setAttribute("transform", `translate(${x} ${y}) rotate(${ang}) scale(${k})`);
        if (t - lastStep > 260) { lastStep = t; sfx.step && sfx.step(); }
        if (q < 1) requestAnimationFrame(frame); else res();
      };
      requestAnimationFrame(frame);
    });
  }
  async function bachaco(work, s, ev) {
    const thief = ev.uid, vic = ev.target;
    if (!work.players[vic] || !work.players[thief]) return;
    const vp = work.players[vic].pos, tp = work.players[thief].pos;
    const path = (a, b) => { const r = []; const st = a <= b ? 1 : -1; for (let n = a; n !== b + st; n += st) r.push(P[Math.min(n, FINISH)]); return r; };
    fit();
    banner("¡BACHAQUERO!", { icon: "🐜", color: "#ff8a3d", sub: `El bachaco va por la plata de ${esc(name(s, vic))}`, ms: 1600 });
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.innerHTML = antSvg(); g.setAttribute("data-b3", "bachaquero"); g.setAttribute("data-f", finOf(thief, "bachaquero")); gFx2.appendChild(g);
    const k = Math.max(1, tokScale() * 0.9);
    const [vx, vy] = tokenPos(work, vic), [tx, ty] = tokenPos(work, thief);
    const p1 = [...path(0, vp), [vx - 40, vy + 10]];
    await antWalk(g, p1, Math.min(4800, 900 + vp * 45), k);
    // robo
    focus(vx, vy, 4);
    await sleep(700);
    const loot = g.querySelector(".loot");
    sfx.coin(); fx.coins(...boardToScreen(vx, vy - 40), 10, "🪙");
    floatText(vx, vy, ev.amount ? `-${ev.amount}$` : "¡Pelando!", "#ff6a5a");
    shake(tokenEl(vic) || g, 500, 6);
    await sleep(900);
    if (ev.amount) { loot.setAttribute("opacity", "1"); sfx.zap(); }
    await sleep(700);
    fit();
    const p2 = [[vx - 40, vy + 10], ...path(vp, tp), [tx - 40, ty + 10]];
    await antWalk(g, p2, Math.min(4200, 900 + Math.abs(vp - tp) * 45), k);
    // entrega
    focus(tx, ty, 4);
    await sleep(700);
    loot.setAttribute("opacity", "0");
    if (ev.amount) { sfx.coin(); fx.coins(...boardToScreen(tx, ty - 40), 12, "💵"); floatText(tx, ty, `+${ev.amount}$`, "#7cff6b"); }
    else floatText(tx, ty, "Nada…", "#ffd23d");
    await sleep(1600);
    g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400 }).onfinish = () => g.remove();
    await sleep(400);
    fit();
  }
  const cellPosOf = (n) => (n > 0 && GRID[n] ? GRID[n] : [-1, -1]);

  async function coquito(work, s, ev) {
    const u = ev.uid;
    const [cx, cy] = [ev.x, ev.y];
    const X = (cx - 1) * U + M + U / 2, Y = cy * U + M + U / 2;
    fit();
    pop3("coquito", X, Y, { u, color: "#ffd27a", ms: 1000 });
    await sleep(700);
    sfx.throwCoco();
    // un coco sale rodando en cada dirección (fila y columna)
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const ends = dirs.map(([dx, dy]) => [dx < 0 ? M : dx > 0 ? BW - M : X, dy < 0 ? M : dy > 0 ? BH - M : Y]);
    const speed = 1.5; // px de tablero por ms
    const hits = (ev.hits || []).map((h2) => ({ u: h2, pos: tokenPos(work, h2) }));
    const blocked = (ev.blocked || []).map((b) => ({ u: b, pos: tokenPos(work, b) }));
    const runs = dirs.map(([dx, dy], i) => {
      const [ex, ey] = ends[i], dist = Math.hypot(ex - X, ey - Y), ms = Math.max(300, dist / speed);
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.innerHTML = `<g><text y="22" font-size="64" text-anchor="middle" font-family="Noto Color Emoji">🥥</text></g>`;
      g.setAttribute("data-b3", "coquito"); g.setAttribute("data-f", finOf(u, "coquito")); gFx2.appendChild(g);
      const inner = g.firstChild;
      // impactos en esta dirección
      [...hits, ...blocked].forEach((hh) => {
        const [hx, hy] = hh.pos;
        const along = dx ? (hx - X) * dx : (hy - Y) * dy;
        const lateral = dx ? Math.abs(hy - Y) : Math.abs(hx - X);
        if (along > 0 && lateral < 90) setTimeout(() => {
          if (hits.includes(hh)) {
            sfx.boom(); sfx.kill(); vibrate([60, 30, 90]);
            fx.explosion(...boardToScreen(hx, hy - 30), 1);
            floatText(hx, hy, "¡FUERA!", "#ff5a3d");
          } else { sfx.star(); fx.sparkle(...boardToScreen(hx, hy - 30), 30, "#fff36a"); }
        }, along / speed);
      });
      return new Promise((res) => {
        const t0 = performance.now();
        const f = (t) => {
          const k = Math.min(1, (t - t0) / ms);
          g.setAttribute("transform", `translate(${X + (ex - X) * k} ${Y + (ey - Y) * k})`);
          inner.setAttribute("transform", `rotate(${(dx || dy) * k * dist * 0.9})`);
          if (k < 1) requestAnimationFrame(f); else { g.remove(); res(); }
        };
        requestAnimationFrame(f);
      });
    });
    sfx.roll && sfx.roll();
    await Promise.all(runs);
    await sleep(500);
    if (hits.length) await replay(hits[Math.floor(Math.random() * hits.length)], X, Y);
    if ((ev.hits || []).length) {
      await banner(`¡COCOTAZO!`, { icon: "🥥", color: "#ff7a1f", sub: `${(ev.hits || []).map((x) => esc(name(s, x))).join(", ")} vuelve${ev.hits.length > 1 ? "n" : ""} a la SALIDA`, ms: 1400 });
      if (isMe(u)) myKills += ev.hits.length;
    } else await banner("Nadie en la mira…", { icon: "🥥", color: "#ffd23d", ms: 1000 });
  }
  // repetición en cámara lenta del eliminado
  async function replay(hh, X, Y) {
    const [hx, hy] = hh.pos;
    const rp = h(`<div class="replay"><div class="rp-bar top"></div><div class="rp-bar bot"></div><div class="rp-tag">● REPETICIÓN</div></div>`);
    el.appendChild(rp);
    focus(hx, hy - 30, 5);
    await sleep(800);
    const dx = Math.sign(hx - X) * (Math.abs(hx - X) > Math.abs(hy - Y) ? 1 : 0), dy = dx ? 0 : Math.sign(hy - Y);
    const sx = hx - dx * U * 2.5, sy = hy - dy * U * 2.5;
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.innerHTML = `<g><text y="22" font-size="72" text-anchor="middle" font-family="Noto Color Emoji">🥥</text></g>`;
    gFx2.appendChild(g);
    const inner = g.firstChild;
    sfx.throwCoco();
    await new Promise((res) => {
      const t0 = performance.now(), ms = 1800;
      const f = (t) => {
        const k = Math.min(1, (t - t0) / ms);
        g.setAttribute("transform", `translate(${sx + (hx - sx) * k} ${sy + (hy - 30 - sy) * k})`);
        inner.setAttribute("transform", `rotate(${k * 260})`);
        if (k < 1) requestAnimationFrame(f); else res();
      };
      requestAnimationFrame(f);
    });
    g.remove();
    sfx.boom(); sfx.kill(); vibrate([80, 40, 120]);
    fx.explosion(...boardToScreen(hx, hy - 30), 1.4);
    floatText(hx, hy, "¡COCOTAZO!", "#ff5a3d");
    await sleep(1300);
    rp.classList.add("out");
    setTimeout(() => rp.remove(), 400);
    fit();
    await sleep(500);
  }
  let myKills = 0;

  // ---------- ambiente de saqueo ----------
  const stormEl = el.querySelector("#storm");
  let stormOn = false, boltIv = null;
  function storm(on) {
    if (on === stormOn) return;
    stormOn = on;
    stormEl.hidden = !on;
    el.classList.toggle("dark", on);
    music.mood(on ? "storm" : "normal");
    clearInterval(boltIv);
    if (on) boltIv = setInterval(() => { if (Math.random() < 0.4) sfx.thunder(); }, 3500);
  }

  // ---------- logros de esta partida ----------
  const T = { remolino: 0, answers: 0, ladders: 0, bets: 0, loot: 0, kills: 0 };
  const track = (k) => { T[k] = (T[k] || 0) + 1; checkAch(); };
  function trackEvent(ev) {
    if (ev.uid !== myUid) return;
    if (ev.t === "remolino") track("remolino");
    if (ev.t === "answer" && ev.ok) track("answers");
    if (ev.t === "ladderTry" && ev.ok) track("ladders");
    if (ev.t === "bet" && ev.win) track("bets");
    if (ev.t === "coquito" && (ev.hits || []).length) track("kills");
  }
  async function award(id) {
    const a = await unlock(id);
    if (a) { sfx.win(); banner(`¡LOGRO: ${a.name}!`, { icon: a.icon, color: "#ffd23d", sub: "+25 monedas 🪙", ms: 2200 }); }
  }
  function checkAch() {
    if (T.remolino >= 3) award("rey_remolino");
    if (T.answers >= 5) award("sabelotodo");
    if (T.ladders >= 4) award("escalador");
    if (T.bets >= 3) award("suertudo");
    if (T.loot >= 1) award("saqueador");
    if (T.kills >= 1) award("primer_cocotazo");
    const me = shown && shown.players[myUid];
    if (me && me.money >= 100) award("millonario");
  }

  // ---------- HUD ----------
  function statusText(s) {
    const t = s.turnUid, nm = esc(name(s, t));
    const me = isMe(t);
    switch (s.phase) {
      case "roll": return me ? "Usa un booster 🎒 si quieres y tira el dado" : `${nm} va a tirar el dado`;
      case "ladder": return me ? `¡Escalera hasta la ${s.pending.to}!` : `${nm} puede subir la escalera`;
      case "conduct": return me ? `Túnel hasta la ${s.pending.to}` : `${nm} decide si toma el túnel`;
      case "question": return me ? "¡Responde la pregunta!" : `${nm} responde una pregunta`;
      case "bet": return me ? "Casilla X$: ¿apuestas?" : `${nm} está apostando`;
      case "shop": return me ? "Armería: compra tus armas" : `${nm} está en la Armería`;
      case "pointsPick": return me ? "Elige quién saca tarjeta" : `${nm} elige quién saca tarjeta`;
      case "cardTarget": return me ? "Elige con quién intercambiar" : `${nm} elige con quién intercambiar`;
      case "cardDice": return me ? (s.pending.mode === "x2" ? "Tira el dado: avanzas el doble" : "¡Tira tu dado extra!") : `${nm} tira el dado de la tarjeta`;
      case "plomo": return me ? "¿Plomo o plata?" : `${nm} decide: plomo o plata`;
      case "loot": return me ? "🦝 ¡Elige a quién robarle!" : `🦝 ${nm} está saqueando`;
      case "ended": return "Partida terminada";
      default: return "";
    }
  }
  let sideOpen = localStorage.getItem("panel_jugadores") === "1";
  let trayOpen = false;
  const side = el.querySelector("#side"), tray = el.querySelector("#tray");
  function setSide(v) { sideOpen = v; side.hidden = !v; el.querySelector("#plBtn").classList.toggle("on", v); localStorage.setItem("panel_jugadores", v ? "1" : "0"); }
  el.querySelector("#plBtn").onclick = () => setSide(!sideOpen);
  el.querySelector("#sideClose").onclick = () => setSide(false);
  setSide(sideOpen);
  el.querySelector("#bagBtn").onclick = () => { trayOpen = !trayOpen; sfx.bag(); if (shown) renderTray(shown); if (trayOpen) pauseTurn(); else resumeTurn(); };

  let lastTbHtml = "", lastTbUid = null;
  function renderTray(s) {
    const me = s.players[myUid];
    tray.hidden = !trayOpen || !me;
    el.querySelector("#bagBtn").classList.toggle("on", trayOpen);
    if (!me || !trayOpen) return;
    const keys = [...BOOSTER_KEYS].sort((a, b) => (me.boosters[b] ? 1 : 0) - (me.boosters[a] ? 1 : 0));
    const nOwn = keys.filter((k) => me.boosters[k]).length;
    tray.innerHTML = `<div class="tray-h">🎒 ${nOwn ? "Tus boosters" : "No tienes boosters"}<small>${nOwn ? "toca para usar" : "cómpralos en la Armería"}</small></div><div class="tray-g">` + keys.map((k) => `<button class="bslot ${me.boosters[k] ? "on" : "off"}" data-b="${k}"><span class="bi">${boosterIcon(k, 40)}</span>${me.boosters[k] ? `<span class="cnt">${me.boosters[k]}</span>` : ""}<small>${BOOSTERS[k].name}</small></button>`).join("") + "</div>";
    tray.querySelectorAll(".bslot").forEach((b) => b.onclick = () => {
      const k = b.dataset.b;
      if (!me.boosters[k]) return toast(`${BOOSTERS[k].icon} ${BOOSTERS[k].name}: ${BOOSTERS[k].desc} Cómpralo en la Armería ${SHOP_ICON}`, 3200);
      const myTurn = s.turnUid === myUid && s.status === "playing" && !busy;
      if (!myTurn || s.phase !== "roll") return toast("Los boosters se usan en tu turno, antes de tirar");
      trayOpen = false; renderTray(s);
      resumeTurn();
      useBooster(k);
    });
  }

  function renderHud(s) {
    const me = s.players[myUid];
    const t = s.turnUid, tp = s.players[t];
    el.querySelector("#mystats").innerHTML = me
      ? `<div class="stat-chip"><span class="e">💰</span><b>${me.money}$</b></div><div class="stat-chip"><span class="e">🪙</span><b>${me.points}</b></div>${me.star > 0 ? `<div class="stat-chip"><span class="e">⭐</span><b>${me.star}</b></div>` : ""}${me.shield > 0 ? '<div class="stat-chip"><span class="e">🛡️</span></div>' : ""}${me.hongo ? '<div class="stat-chip"><span class="e">🍄</span><b>+1</b></div>' : ""}`
      : "";
    const ri = el.querySelector("#roomInfo"); if (ri) ri.textContent = `Sala ${code} · Ronda ${s.round || 1}`;
    if (tp) {
      const off = room && room.players && room.players[t] && room.players[t].online === false;
      // solo se redibuja si cambió algo (evita el parpadeo)
      const tbHtml = `<div class="turn-pill ${isMe(t) ? "mine" : ""}">${pawnIcon(tp.pawn, 24, 31)}<div class="tp-txt"><b>${s.status === "ended" ? "Fin de la partida" : isMe(t) ? "¡TU TURNO!" : "Turno de " + esc(tp.name)}</b><small>${off ? "⚠️ desconectado" : statusText(s)}</small></div><div class="tp-timer" id="tpTimer"></div></div>`;
      if (tbHtml !== lastTbHtml) {
        const tbEl = el.querySelector("#turnbar"), oldT = tbEl.querySelector("#tpTimer");
        const keep = oldT ? [oldT.textContent, oldT.className] : null;
        lastTbHtml = tbHtml; tbEl.innerHTML = tbHtml;
        if (keep && t === lastTbUid) { const nt = tbEl.querySelector("#tpTimer"); nt.textContent = keep[0]; nt.className = keep[1]; }
        lastTbUid = t;
      }
    }
    el.querySelector("#plist").innerHTML = s.order.filter((u) => s.players[u]).map((u) => {
      const p = s.players[u];
      const online = !room || !room.players || !room.players[u] || room.players[u].online !== false;
      const bs = BOOSTER_KEYS.filter((k) => p.boosters[k] > 0 && k !== "espejo").map((k) => `${BOOSTERS[k].icon}${p.boosters[k] > 1 ? p.boosters[k] : ""}`).join("");
      return `<div class="prow ${u === t ? "on" : ""} ${online ? "" : "off"}">${pawnIcon(p.pawn, 24, 31)}<div style="min-width:0;flex:1"><b>${esc(p.name)}${isMe(u) ? " (tú)" : ""}</b>${p.star > 0 ? ' <span class="e">⭐</span>' : ""}${p.shield > 0 ? ' <span class="e">🛡️</span>' : ""}${room && room.players && room.players[u] && room.players[u].voice ? ' <span class="e">🎙️</span>' : ""}<div><span class="e">💰</span>${p.money}$ · <span class="e">🪙</span>${p.points} · <span class="e">📍</span>${p.pos >= FINISH ? "META" : p.pos} <span class="e">${bs}</span></div></div>${!isMe(u) && !p.bot && !((app.profile && app.profile.friends) || {})[u] ? `<button class="xbtn addf" data-u="${u}" title="Agregar amigo">➕</button>` : ""}</div>`;
    }).join("");
    el.querySelectorAll("#plist .addf").forEach((b) => b.onclick = () => { const u = b.dataset.u; addFriendByUid(u, s.players[u].name); app.profile.friends = { ...(app.profile.friends || {}), [u]: { name: s.players[u].name } }; b.remove(); });
    el.querySelector("#log").innerHTML = (s.log || []).slice(-8).reverse().map((x) => `<div>${esc(x)}</div>`).join("");
    const total = me ? BOOSTER_KEYS.reduce((a, k) => a + (me.boosters[k] || 0), 0) : 0;
    const badge = el.querySelector("#bagBtn .badge");
    badge.hidden = !total; badge.textContent = total;
    // botón del dado
    const myTurn = me && s.turnUid === myUid && s.status === "playing" && !busy;
    const db = el.querySelector("#diceBtn");
    db.disabled = !(myTurn && s.phase === "roll");
    db.classList.toggle("ready", !db.disabled);
    el.querySelector("#diceLbl").textContent = me && me.hongo ? "TIRAR +1" : "TIRAR";
    renderTray(s);
    // decisiones en ventanas
    if (myTurn) {
      if (["ladder", "conduct", "bet", "cardDice", "plomo"].includes(s.phase)) openDecision(s);
      else closeDecision();
      if (s.phase === "shop") openShop(s); else closeShop();
      if (s.phase === "pointsPick" || s.phase === "cardTarget" || s.phase === "loot") openPick(s, s.phase); else closePick();
    } else { closeDecision(); closeShop(); closePick(); }
    if (!busy) storm(s.phase === "loot" && s.status === "playing");
    if (s.status === "ended") onEnded(s);
  }
  el.querySelector("#diceBtn").onclick = () => { if (shown && waitingOthers(shown)) return toast("Esperando que todos carguen el tablero"); act({ type: "roll", v: rollDie() }); };

  let decision = null, decisionKey = null;
  function closeDecision() { if (decision) { decision.close(); decision = null; decisionKey = null; } }
  function openDecision(s) {
    const key = s.phase + s.seq;
    if (decisionKey === key) return;
    closeDecision();
    decisionKey = key;
    const me = s.players[myUid];
    let content;
    if (s.phase === "ladder") {
      content = h(`<div class="col gap" style="align-items:center;width:min(80vw,420px)"><div class="gc-med"><span class="e">🪜</span></div><div class="m-title">¡ESCALERA!</div>
        <div class="m-text" style="margin:0">Puede llevarte hasta la casilla <b style="color:#ffd23d">${s.pending.to}</b>.<br>Tira el dado: con <b>4, 5 o 6</b> subes.</div>
        <div class="row gap"><button class="btn" id="a"><span class="e">🎲</span> INTENTAR</button><button class="btn ghost" id="b">Seguir</button></div></div>`);
      content.querySelector("#a").onclick = () => { closeDecision(); act({ type: "ladder", v: rollDie() }); };
      content.querySelector("#b").onclick = () => { closeDecision(); act({ type: "ladder", skip: true }); };
    } else if (s.phase === "conduct") {
      content = h(`<div class="col gap" style="align-items:center;width:min(80vw,420px)"><div class="gc-med"><span class="e">🚇</span></div><div class="m-title">TÚNEL</div>
        <div class="m-text" style="margin:0">Paga <b style="color:#ffd23d">${s.pending.cost}$</b> y sal en la casilla <b style="color:#ffd23d">${s.pending.to}</b>.<br><span class="small muted">Tienes ${me.money}$</span></div>
        <div class="row gap"><button class="btn blue" id="a">PAGAR ${s.pending.cost}$</button><button class="btn ghost" id="b">No, gracias</button></div></div>`);
      content.querySelector("#a").onclick = () => { closeDecision(); act({ type: "conduct", pay: true }); };
      content.querySelector("#b").onclick = () => { closeDecision(); act({ type: "conduct", pay: false }); };
    } else if (s.phase === "cardDice") {
      const x2 = s.pending.mode === "x2";
      content = h(`<div class="col gap" style="align-items:center;width:min(80vw,420px)"><div class="gc-med"><span class="e">${x2 ? "✖️" : "🎲"}</span></div><div class="m-title">${x2 ? "¡DADO POR DOS!" : "¡OTRO DADO!"}</div>
        <div class="m-text" style="margin:0">${x2 ? "Lo que saques se multiplica por 2." : "Tira de nuevo y avanza."}</div>
        <button class="btn gold" id="a"><span class="e">🎲</span> TIRAR</button></div>`);
      content.querySelector("#a").onclick = () => { closeDecision(); act({ type: "cardRoll", v: rollDie() }); };
    } else if (s.phase === "plomo") {
      content = h(`<div class="col gap" style="align-items:center;width:min(80vw,440px)"><div class="gc-med"><span class="e">💀</span></div><div class="m-title">¿PLOMO O PLATA?</div>
        <div class="m-text" style="margin:0">Paga <b style="color:#ffd23d">10$</b> o retrocede <b style="color:#ff6a5a">5 casillas</b>.<br><span class="small muted">Tienes ${me.money}$</span></div>
        <div class="row gap"><button class="btn gold" id="a"><span class="e">💵</span> PLATA (10$)</button><button class="btn red" id="b"><span class="e">💀</span> PLOMO (−5)</button></div></div>`);
      content.querySelector("#a").onclick = () => { closeDecision(); act({ type: "plomo", pay: true }); };
      content.querySelector("#b").onclick = () => { closeDecision(); act({ type: "plomo", pay: false }); };
    } else {
      let amount = 5;
      content = h(`<div class="col gap" style="align-items:center;width:min(84vw,460px)"><div class="gc-med"><span class="e">🎰</span></div><div class="m-title">CASILLA X$</div>
        <div class="small muted" style="text-align:center">Si sale 2 o 4 pierdes lo apostado. Con 1, 3, 5 o 6 ganas el doble.</div>
        <div class="row gap center"><button class="btn ghost sm" data-d="-5">−5</button><div class="title-font" style="font-size:30px;min-width:90px;text-align:center;color:#ffd23d" id="amt">${amount}$</div><button class="btn ghost sm" data-d="5">+5</button><button class="btn ghost sm" data-d="all">Todo</button></div>
        <div class="row gap"><button class="btn gold" id="a">APOSTAR Y TIRAR</button><button class="btn ghost" id="b">No apostar</button></div></div>`);
      content.querySelectorAll("[data-d]").forEach((b) => b.onclick = () => {
        amount = b.dataset.d === "all" ? Math.max(1, me.money) : Math.max(1, Math.min(100, amount + +b.dataset.d));
        content.querySelector("#amt").textContent = amount + "$";
      });
      content.querySelector("#a").onclick = () => { if (amount > me.money) return failTx(); closeDecision(); act({ type: "bet", amount, v: rollDie() }); };
      content.querySelector("#b").onclick = () => { closeDecision(); act({ type: "bet", amount: 0 }); };
    }
    content.appendChild(h(`<div class="timer"><div class="tbar" style="width:100%"></div></div>`));
    decision = modal(content, { closable: false, cls: `gc gc-${s.phase}` });
  }

  function useBooster(k) {
    if (k === "banana") {
      cancelPick();
      fit();
      const hint = h(`<div class="pick-hint"><span class="e">🍌</span> Toca la casilla donde quieres la banana <button class="btn ghost sm">Cancelar</button></div>`);
      el.appendChild(hint);
      hint.querySelector("button").onclick = cancelPick;
      pickMode = (cell) => { cancelPick(); act({ type: "use", booster: "banana", cell }); };
      return;
    }
    if (k === "cocoDir") {
      const s = latest;
      const list = s.order.filter((u) => u !== myUid && s.players[u]);
      const content = h(`<div class="col gap"><div class="gc-med">${boosterIcon("cocoDir", 64)}</div><div class="m-title">¿A quién le lanzas el coco?</div><div class="small muted" style="text-align:center">Explota y lo manda 30 casillas atrás</div><div class="pick-list">${list.map((u) => { const st = s.players[u].star > 0; return `<button class="pick" data-u="${u}" ${st ? "disabled" : ""}>${pawnIcon(s.players[u].pawn, 46, 60)}${esc(s.players[u].name)}<span class="small muted">${st ? "⭐ inmune" : "casilla " + s.players[u].pos}</span></button>`; }).join("")}</div><button class="btn ghost sm" id="nx">Cancelar</button></div>`);
      const m = modal(content, { closable: true, cls: "gc gc-pick gc-cocoDir" });
      content.querySelector("#nx").onclick = () => m.close();
      content.querySelectorAll(".pick").forEach((b) => b.onclick = () => { m.close(); act({ type: "use", booster: "cocoDir", target: b.dataset.u }); });
      return;
    }
    if (k === "bachaquero") {
      const s = latest;
      const list = s.order.filter((u) => u !== myUid && s.players[u]);
      const content = h(`<div class="col gap"><div class="gc-med">${boosterIcon("bachaquero", 64)}</div><div class="m-title">¿A quién le roba el bachaco?</div><div class="small muted" style="text-align:center">Le quita la mitad de su plata y te la trae</div><div class="pick-list">${list.map((u) => { const st = s.players[u].star > 0; return `<button class="pick" data-u="${u}" ${st ? "disabled" : ""}>${pawnIcon(s.players[u].pawn, 46, 60)}${esc(s.players[u].name)}<span class="small muted">${st ? "⭐ inmune" : "💵 " + s.players[u].money + "$"}</span></button>`; }).join("")}</div><button class="btn ghost sm" id="nx">Cancelar</button></div>`);
      const m = modal(content, { closable: true, cls: "gc gc-pick gc-bachaquero" });
      content.querySelector("#nx").onclick = () => m.close();
      content.querySelectorAll(".pick").forEach((b) => b.onclick = () => { m.close(); act({ type: "use", booster: "bachaquero", target: b.dataset.u }); });
      return;
    }
    if (k === "trampa") {
      cancelPick();
      fit();
      const hint = h(`<div class="pick-hint"><span class="e">⏳</span> Toca la casilla donde pones la trampa <button class="btn ghost sm">Cancelar</button></div>`);
      el.appendChild(hint);
      hint.querySelector("button").onclick = cancelPick;
      pickMode = (cell) => { cancelPick(); act({ type: "use", booster: "trampa", cell }); };
      return;
    }
    if (k === "espejo") {
      confirmBox("¿Activar el espejo en secreto? Nadie lo sabrá: el próximo ataque que te lancen le rebota al que lo lanzó.", "Activar", "No").then((y) => y && act({ type: "use", booster: k }));
      return;
    }
    if (k === "resortera") {
      confirmBox("¿Usar la resortera? Avanzas 10 casillas y se acaba tu tiro.", "¡Fuego!", "No").then((y) => y && act({ type: "use", booster: k }));
      return;
    }
    if (k === "proyectil") {
      confirmBox("¿Disparar proyectiles? Quien cruce tu fila o tu columna antes de tu próximo turno retrocede 5.", "¡Disparar!", "No").then((y) => y && act({ type: "use", booster: k }));
      return;
    }
    if (k === "coquito") {
      confirmBox(`¿Lanzar el coquito? Todos los que estén en tu misma fila o columna vuelven a la SALIDA.`, "¡Lanzar!", "No").then((y) => y && act({ type: "use", booster: k }));
      return;
    }
    act({ type: "use", booster: k });
  }
  function cancelPick() { pickMode = null; el.querySelector(".pick-hint")?.remove(); }

  // ---------- transacción fallida (saldo insuficiente): no se ejecuta nada ----------
  function failTx() {
    el.querySelector(".tx-fail")?.remove();
    const f = h(`<div class="tx-fail" role="alert"><div class="tx-card"><div class="tx-ico">✕</div><div class="tx-main">TRANSACCIÓN FALLIDA</div><div class="tx-sub">Saldo Insuficiente</div></div></div>`);
    el.appendChild(f); vibrate([40, 60, 40]); try { (sfx.wrong || sfx.zap).call(sfx); } catch {}
    const close = () => { f.classList.add("out"); setTimeout(() => f.remove(), 260); };
    f.onclick = close; setTimeout(close, 1900);
  }
  let shopModal = null, shopKey = null;
  function closeShop() { if (shopModal) { shopModal.close(); shopModal = null; shopKey = null; } }
  function openShop(s) {
    if (shopKey === s.seq) return;
    closeShop();
    shopKey = s.seq;
    const me = s.players[myUid];
    const content = h(`<div class="col gap" style="width:min(88vw,640px)"><div class="m-title"><span class="e">${SHOP_ICON}</span> ARMERÍA</div>
      <div class="small muted" style="text-align:center">Tienes <b style="color:#ffd23d">${me.money}$</b> · Los boosters se usan en tu turno antes de tirar</div>
      <div class="shop-grid">${BOOSTER_KEYS.map((k) => { const b = BOOSTERS[k]; return `<button class="shop-item ${me.money >= b.price ? "" : "no"}" data-b="${k}"><span class="bi">${boosterIcon(k, 52)}</span><b>${b.name}</b><span>${b.desc}</span><div class="price">${b.price}$</div></button>`; }).join("")}</div>
      <button class="btn" id="done">LISTO</button><div class="timer"><div class="tbar" style="width:100%"></div></div></div>`);
    shopModal = modal(content, { closable: false, cls: "gc gc-shop" });
    content.querySelectorAll(".shop-item").forEach((b) => b.onclick = () => {
      const k = b.dataset.b;
      if (me.money < BOOSTERS[k].price) return failTx();
      act({ type: "buy", booster: k });
    });
    content.querySelector("#done").onclick = () => { closeShop(); act({ type: "shopDone" }); };
  }

  let pickModal = null, pickKey = null;
  function closePick() { if (pickModal) { pickModal.close(); pickModal = null; pickKey = null; } }
  function openPick(s, kind) {
    if (pickKey === kind + s.seq) return;
    closePick();
    pickKey = kind + s.seq;
    let list = s.order.filter((u) => s.players[u]);
    if (kind === "cardTarget") list = list.filter((u) => u !== s.pending.drawer && !(s.players[u].star > 0));
    const L = kind === "loot" ? LOOTS[s.pending.loot] : null;
    if (kind === "loot") list = list.filter((u) => u !== myUid && !(s.players[u].star > 0) && (s.pending.loot === "booster" ? BOOSTER_KEYS.some((k) => k !== "espejo" && s.players[u].boosters[k] > 0) : s.pending.loot === "puntos" ? s.players[u].points > 0 : s.players[u].money > 0));
    const info = (u) => { const p = s.players[u]; if (kind !== "loot") return `casilla ${p.pos}`; if (s.pending.loot === "booster") return BOOSTER_KEYS.filter((k) => p.boosters[k] > 0 && k !== "espejo").map((k) => BOOSTERS[k].icon).join(" "); if (s.pending.loot === "puntos") return `🪙 ${p.points} pts`; return `💰 ${p.money}$`; };
    const title = kind === "loot" ? `<span class="e">🦝</span> ¡SAQUEO! ${L.name}` : kind === "pointsPick" ? "¡3 puntos! ¿Quién saca la tarjeta?" : (s.pending.card === 3 ? "¿Con quién cambias de lugar?" : "¿Con quién cambias boosters?");
    const content = h(`<div class="col gap ${kind === "loot" ? "loot-box" : ""}"><div class="m-title">${title}</div><div class="pick-list">${list.map((u) => `<button class="pick" data-u="${u}">${pawnIcon(s.players[u].pawn, 46, 60)}${esc(s.players[u].name)}${isMe(u) ? " (tú)" : ""}<span class="small muted">${info(u)}</span></button>`).join("")}</div><div class="timer"><div class="tbar" style="width:100%"></div></div></div>`);
    pickModal = modal(content, { closable: false, cls: `gc gc-pick gc-${kind}` });
    content.querySelectorAll(".pick").forEach((b) => b.onclick = () => { closePick(); act({ type: kind, target: b.dataset.u }); });
  }

  // ---------- pregunta visible para todos ----------
  function showQuestion(s) {
    const q = s.question;
    if (!q || s.phase !== "question") { closeQuestion(); return; }
    if (qShownFor === q.id + s.seq) return;
    closeQuestion();
    qShownFor = q.id + s.seq;
    const mine = q.asker === myUid;
    const content = h(`<div class="qbox"><div class="q-head"><div class="gc-med sm"><span class="e">❓</span></div><div class="m-title">PREGUNTA ${mine ? "PARA TI" : "PARA " + esc(name(s, q.asker)).toUpperCase()}</div></div>
      <div class="qtext">${esc(q.text)}</div>
      <div class="qopts">${q.options.map((o, i) => `<button class="qopt" data-i="${i}" style="--d:${i * 60}ms"><i>${"ABCD"[i] || i + 1}</i><span>${esc(o)}</span></button>`).join("")}</div>
      <div class="timer"><div class="tbar" style="width:100%"></div></div>
      ${mine ? "" : `<div class="small muted" style="text-align:center;margin-top:6px">Solo ${esc(name(s, q.asker))} puede responder</div>`}</div>`);
    qModal = modal(content, { closable: false, cls: "gc gc-q" });
    qAnswer = mine ? answer : null;
    if (mine) content.querySelectorAll(".qopt").forEach((b) => b.onclick = () => answer(+b.dataset.i));
    function answer(i) {
      if (!qModal || qAnswer !== answer) return;
      qAnswer = null;
      content.querySelectorAll(".qopt").forEach((b) => (b.onclick = null));
      const ok = i >= 0 && checkAnswer(q, i);
      let correct = -1;
      for (let j = 0; j < q.options.length; j++) if (checkAnswer(q, j)) correct = j;
      if (i >= 0) content.querySelector(`[data-i="${i}"]`).classList.add(ok ? "ok" : "bad");
      if (!ok && correct >= 0) content.querySelector(`[data-i="${correct}"]`).classList.add("ok");
      if (i < 0) toast("⏰ ¡Se acabó el tiempo!");
      setTimeout(() => act({ type: "answer", ok, choice: i }), 900);
    }
  }
  let qAnswer = null;
  function closeQuestion() {
    if (qModal) { qModal.close(); qModal = null; }
    qAnswer = null;
  }

  // ---------- acciones ----------
  let acting = false;
  async function act(action, asUid = myUid, quiet = false, tries = 0) {
    if (acting || busy || !latest) {
      // pausar/reanudar el tiempo no se puede perder: se reintenta en cuanto se pueda
      if (quiet && tries < 25) setTimeout(() => act(action, asUid, quiet, tries + 1), 250);
      return;
    }
    acting = true;
    try {
      const next = applyAction(latest, asUid, action, Math.random, () => nextQuestion());
      const ok = await backend.pushState(code, latest.seq, next);
      if (!ok) { if (quiet && tries < 25) { acting = false; setTimeout(() => act(action, asUid, quiet, tries + 1), 250); return; } toast("Hubo un cambio en la partida, intenta de nuevo"); }
      else enqueue(norm(JSON.parse(JSON.stringify(next))));
    } catch (e) { if (e.message === "SALDO_INSUFICIENTE") failTx(); else if (!quiet) toast(e.message); }
    acting = false;
  }

  // ---------- cola de estados ----------
  const queue = [];
  function enqueue(s) {
    if (!s) return;
    if (shown && s.seq <= shown.seq) return;
    if (queue.some((q) => q.seq === s.seq)) return;
    queue.push(s); queue.sort((a, b) => a.seq - b.seq);
    pump();
  }
  async function pump() {
    if (busy || !boardReady) return;
    busy = true;
    while (queue.length) {
      const s = queue.shift();
      if (shown && s.seq <= shown.seq) continue;
      latest = s;
      if (shown && s.seq === shown.seq + 1) {
        renderHud(shown);
        try { await playEvents(shown, s); } catch (e) { console.error(e); }
      }
      shown = s;
      drawTokens(s); drawBananas(s); drawProjs(s);
    }
    busy = false;
    if (settings.autoZoom && !userCam) fit();
    if (shown) { stampPhase(shown); renderHud(shown); showQuestion(shown); }
  }

  async function onEnded(s) {
    if (ended) return;
    ended = true;
    closeQuestion(); storm(false);
    const ranking = s.order.filter((u) => s.players[u]).sort((a, b) => (a === s.winner ? -1 : b === s.winner ? 1 : s.players[b].pos - s.players[a].pos));
    const me = s.players[myUid];
    const won = s.winner === myUid;
    const isHost = room && room.host === myUid;
    let tour = room && room.tour ? JSON.parse(JSON.stringify(room.tour)) : null;
    // el anfitrión anota la victoria del torneo (una sola vez por partida)
    if (tour && isHost && tour.counted !== s.gid && s.winner) {
      tour.wins = tour.wins || {};
      tour.wins[s.winner] = (tour.wins[s.winner] || 0) + 1;
      tour.counted = s.gid;
      tour.done = tour.n >= tour.total;
      await backend.updateRoom(code, { tour }).catch(() => {});
    } else if (tour && tour.counted !== s.gid && s.winner) {
      tour.wins = tour.wins || {}; tour.wins[s.winner] = (tour.wins[s.winner] || 0) + 1; tour.done = tour.n >= tour.total;
    }
    let coins = 0;
    if (me && !statsSaved) {
      statsSaved = true;
      const earned = me.earned || 0;
      const vsBots = s.order.some((u) => s.players[u] && s.players[u].bot);
      backend.addStats(myUid, { played: 1, won: won ? 1 : 0, lost: won ? 0 : 1, points: earned, xp: 20 + (won ? 100 : 0) + earned * 5, coquitos: myKills }).catch(() => {});
      coins = won ? 15 : 3;
      if (tour && tour.done) {
        const best = Math.max(...Object.values(tour.wins || {}));
        coins += (tour.wins[myUid] || 0) === best ? 150 : 20;
        if ((tour.wins[myUid] || 0) === best) award("campeon");
      }
      addCoins(coins);
      if (won) award("primera_victoria");
      if (won) addTrophy(s.theme).then((t) => t && setTimeout(() => { sfx.win(); banner(`¡ESTATUILLA: ${t.name}!`, { icon: t.icon, color: "#ffd23d", sub: "Mírala en Logros", ms: 2600 }); }, 2800));
      if (won && vsBots) award("vence_maquina");
      const st = (app.profile && app.profile.stats) || {};
      if ((st.played || 0) + 1 >= 20) award("veterano");
    }
    const names = (u) => (s.players[u] ? s.players[u].name : (room && room.players && room.players[u] ? room.players[u].name : "?"));
    const tourHtml = tour ? `<div class="tour-box"><div class="small muted">${tour.done ? "🏆 RESULTADO DEL TORNEO" : `TORNEO · partida ${tour.n} de ${tour.total}`}</div>
      ${Object.entries(tour.wins || {}).sort((a, b) => b[1] - a[1]).map(([u, w], i) => `<div class="prow" style="font-size:13px">${i === 0 && tour.done ? '<span class="e">👑</span>' : ""}<b class="grow">${esc(names(u))}</b><b style="color:#ffd23d">${w} ${w === 1 ? "victoria" : "victorias"}</b></div>`).join("")}</div>` : "";
    const champs = tour && tour.done ? Object.entries(tour.wins).filter(([, w]) => w === Math.max(...Object.values(tour.wins))).map(([u]) => u) : [];
    const title = tour && tour.done ? (champs.includes(myUid) ? "¡ERES EL CAMPEÓN!" : `Campeón: ${esc(champs.map(names).join(" y "))}`) : won ? "¡GANASTE!" : `¡Ganó ${esc(name(s, s.winner))}!`;
    const nextLbl = tour && !tour.done ? `SIGUIENTE PARTIDA (${tour.n + 1}/${tour.total})` : tour ? "NUEVO TORNEO" : "REVANCHA";
    const content = h(`<div class="col gap" style="align-items:center;min-width:min(84vw,${tour ? 640 : 460}px)"><div class="gc-med big"><span class="e">${tour && tour.done ? "👑" : won ? "🏆" : "🥥"}</span></div><div class="m-title">${title}</div>
      <div class="end-grid ${tour ? "two" : ""}"><div class="col" style="gap:4px;width:100%">${ranking.map((u, i) => `<div class="prow ${u === s.winner ? "on" : ""}" style="font-size:12px;padding:3px 8px"><b style="width:18px;text-align:center">${i + 1}</b>${pawnIcon(s.players[u].pawn, 22, 29)}<b class="grow">${esc(s.players[u].name)}</b><span>${s.players[u].pos >= FINISH ? "META" : "casilla " + s.players[u].pos}</span></div>`).join("")}</div>
      ${tourHtml}</div>
      ${me ? `<div class="small muted">+${20 + (won ? 100 : 0) + (me.earned || 0) * 5} XP · +${coins} 🪙</div>` : ""}
      <div class="row gap">${isHost ? `<button class="btn gold" id="again"><span class="e">🔁</span> ${nextLbl}</button>` : `<div class="small muted">${tour && !tour.done ? "Esperando la siguiente partida…" : "El anfitrión puede pedir revancha"}</div>`}
      <button class="btn ghost" id="menu">MENÚ</button></div></div>`);
    const m = modal(content, { closable: false, cls: `gc gc-end ${won || champs.includes(myUid) ? "win" : "lose"}` });
    content.querySelector("#menu").onclick = () => { m.close(); leaveGame(true); };
    const again = content.querySelector("#again");
    if (again) again.onclick = async () => {
      again.disabled = true;
      const r = await new Promise((res) => { const u = backend.watchRoom(code, (x) => { setTimeout(() => u && u(), 0); res(x); }); });
      try { await startMatch(code, r, !!(tour && tour.done), s.theme); } catch (e) { toast(e.message); again.disabled = false; }
    };
  }

  async function leaveGame(force) {
    if (!force && !(await confirmBox("¿Salir de la partida? Tu ficha saldrá del juego."))) return;
    voice.leave();
    try { localStorage.removeItem("ultima_sala"); } catch {}
    if (latest && latest.status === "playing" && latest.players[myUid]) {
      const next = removePlayer(latest, myUid);
      await backend.pushState(code, latest.seq, next).catch(() => {});
    }
    await backend.leaveRoom(code, myUid).catch(() => {});
    app.room = null;
    homeScreen();
  }
  el.querySelector("#exit").onclick = () => leaveGame(false);

  // voz: micrófono y altavoz separados
  const mic = el.querySelector("#mic"), spk = el.querySelector("#spk");
  const paintMic = () => {
    mic.classList.toggle("off", !voice.micOn);
    mic.innerHTML = `<span class="e">${voice.micOn ? "🎙️" : "🔇"}</span>${voice.active ? `<span class="badge g">${voice.peerCount()}</span>` : ""}`;
    spk.classList.toggle("off", !voice.speakerOn);
    spk.innerHTML = `<span class="e">${voice.speakerOn ? "🔊" : "🔈"}</span>`;
  };
  const offVoice = voice.onChange(paintMic);
  voice.join(code, myUid).catch(() => {});
  paintMic();
  mic.onclick = async () => {
    try { await voice.setMic(!voice.micOn, code, myUid); toast(voice.micOn ? "Micrófono encendido: los demás te escuchan" : "Micrófono apagado (sigues escuchando a los demás)"); }
    catch (e) { toast(e.message, 3000); }
    paintMic();
  };
  spk.onclick = () => {
    const s = latest || shown;
    const list = s ? s.order.filter((u) => u !== myUid && s.players[u] && !s.players[u].bot) : [];
    const content = h(`<div class="col gap mute-box"><div class="m-title"><span class="e">🔊</span> ¿A quién silencias?</div>
      <div class="mute-list">${list.length ? list.map((u) => `<button class="mute-row" data-u="${u}">${pawnIcon(s.players[u].pawn, 34, 44)}<b>${esc(s.players[u].name)}</b><span class="tg"></span></button>`).join("") : `<div class="small muted" style="text-align:center">No hay otros jugadores con voz</div>`}</div>
      <div class="row gap" style="justify-content:center"><button class="btn sm" id="all"></button><button class="btn ghost sm" id="ok">Listo</button></div></div>`);
    const paint = () => {
      content.querySelectorAll(".mute-row").forEach((r) => { const off = !voice.speakerOn || voice.isPeerMuted(r.dataset.u); r.classList.toggle("off", off); r.querySelector(".tg").textContent = off ? "🔇 Silenciado" : "🔊 Escuchando"; });
      content.querySelector("#all").textContent = voice.speakerOn ? "🔇 Silenciar a todos" : "🔊 Escuchar a todos";
      paintMic();
    };
    content.querySelectorAll(".mute-row").forEach((r) => r.onclick = () => {
      const u = r.dataset.u;
      if (!voice.speakerOn) { voice.setSpeaker(true); list.forEach((x) => voice.setPeerMuted(x, x !== u)); }
      else voice.setPeerMuted(u, !voice.isPeerMuted(u));
      paint();
    });
    content.querySelector("#all").onclick = () => { if (voice.speakerOn) voice.setSpeaker(false); else { list.forEach((x) => voice.setPeerMuted(x, false)); voice.setSpeaker(true); } paint(); };
    const m = modal(content, { closable: true });
    content.querySelector("#ok").onclick = () => m.close();
    paint();
  };

  // nadie juega hasta que todos tengan el tablero cargado (máximo 25 s de espera)
  const tLoad = performance.now();
  function waitingOthers(st) {
    if (!room || !room.players || st.round > 1 || performance.now() - tLoad > 25000) return false;
    const wait = Object.entries(room.players).some(([u, p]) => !p.bot && p.online !== false && st.players[u] && p.ready !== (st.gid || "1"));
    const tb = el.querySelector("#turnbar .tp-txt small");
    if (wait && tb && tb.textContent !== "Esperando que todos carguen el tablero…") tb.textContent = "Esperando que todos carguen el tablero…";
    el.querySelector("#diceBtn").disabled = wait || el.querySelector("#diceBtn").disabled;
    return wait;
  }
  // ---------- tiempo de turno ----------
  const LIMIT = 12, QLIMIT = 10, PAUSE_MAX = 120;
  let stamp = { seq: -1, t: performance.now() }, autoFired = -1, lastTick = -1;
  // al reanudar después del inventario se sigue desde el segundo exacto en que se pausó
  function stampPhase(st) { if (stamp.seq !== st.seq) stamp = { seq: st.seq, t: performance.now() - (st.resumeLeft != null && st.phase === "roll" ? (LIMIT - st.resumeLeft) * 1000 : 0) }; }
  let localPause = null, remotePause = null;   // localPause: mi inventario abierto; remotePause: el de otro jugador
  const leftNow = (st) => (st.phase === "question" ? QLIMIT : LIMIT) - (performance.now() - stamp.t) / 1000;
  function pauseTurn() {
    const st = shown;
    if (!st || st.status !== "playing" || st.turnUid !== myUid || st.phase !== "roll" || busy || localPause) return;
    const left = Math.max(1, Math.min(LIMIT, leftNow(st)));
    localPause = { left, at: performance.now(), turn: st.turnUid + ":" + st.round };
    act({ type: "pause", left: Math.ceil(left * 10) / 10 }, myUid, true);
  }
  function resumeTurn() {
    if (!localPause) return;
    const lp = localPause; localPause = null;
    const st = shown;
    stamp.t = performance.now() - (LIMIT - lp.left) * 1000;
    if (st && st.status === "playing" && st.turnUid === myUid && st.phase === "roll") act({ type: "resume", left: Math.ceil(lp.left * 10) / 10 }, myUid, true);
  }
  const timerIv = setInterval(() => {
    const st = shown;
    if (!st || st.status !== "playing") return;
    if (busy || acting || !boardReady || waitingOthers(st)) { stamp.t = performance.now(); return; }
    const limit = st.phase === "question" ? QLIMIT : LIMIT;
    // pausa por inventario: el tiempo no corre (con tope de seguridad para que nunca quede congelado)
    if (localPause && (st.turnUid !== myUid || st.phase !== "roll" || localPause.turn !== st.turnUid + ":" + st.round)) localPause = null;
    if (localPause && performance.now() - localPause.at > PAUSE_MAX * 1000) { trayOpen = false; renderTray(st); resumeTurn(); }
    const rp_ = st.pause && st.pause.uid === st.turnUid && st.pause.uid !== myUid ? st.pause : null;
    if (rp_ && (!remotePause || remotePause.seq !== st.seq)) remotePause = { seq: st.seq, at: performance.now() };
    if (!rp_) remotePause = null;
    const frozen = localPause ? localPause.left : rp_ && performance.now() - remotePause.at < PAUSE_MAX * 1000 ? rp_.left : null;
    if (frozen != null) {
      stamp.t = performance.now() - (limit - frozen) * 1000;
      const tt0 = el.querySelector("#tpTimer"); if (tt0) { tt0.textContent = "⏸"; tt0.classList.remove("hot"); }
      el.querySelector("#ringFg").style.strokeDashoffset = String(289 * (1 - frozen / limit));
      return;
    }
    const left = limit - (performance.now() - stamp.t) / 1000;
    const secs = Math.max(0, Math.ceil(left));
    const tt = el.querySelector("#tpTimer");
    if (tt && tt.textContent !== String(secs)) { tt.textContent = secs; tt.classList.toggle("hot", secs <= 5); }
    const k = Math.max(0, Math.min(1, left / limit));
    el.querySelector("#ringFg").style.strokeDashoffset = String(289 * (1 - k));
    document.querySelectorAll(".modal .tbar").forEach((b) => (b.style.width = k * 100 + "%"));
    if (st.phase === "question" && left > 0) { const half = Math.floor(left * 2); if (half !== lastTick) { lastTick = half; sfx.clock(half % 2 === 0); } }
    else if (st.turnUid === myUid && left <= 5 && left > 0 && Math.abs(left - Math.round(left)) < 0.13) sfx.tick();
    if (autoFired === st.seq) return;
    const rp0 = (room && room.players) || {};
    const isHostMe = room && (room.host === myUid || ((!rp0[room.host] || rp0[room.host].online === false || !st.players[room.host]) && st.order.find((u) => rp0[u] && !rp0[u].bot && rp0[u].online !== false && !st.players[u].bot) === myUid));
    const tp = st.players[st.turnUid];
    if (tp && tp.bot) {
      if (!isHostMe) return;
      const wait = st.phase === "question" ? 3.2 : st.phase === "roll" ? 1.0 : 1.6;
      if (limit - left < wait) return;
      autoFired = st.seq;
      const a = botAction(st);
      if (a) act(a, st.turnUid); else act({ type: "auto", v: rollDie() });
      return;
    }
    const myTurn = st.turnUid === myUid;
    const off = room && room.players && room.players[st.turnUid] && room.players[st.turnUid].online === false;
    // quién juega por los ausentes: el anfitrión, o si se fue, el primer jugador conectado
    const rp = (room && room.players) || {};
    const actor = rp[room && room.host] && rp[room.host].online !== false && st.players[room.host] ? room.host : st.order.find((u) => rp[u] && !rp[u].bot && rp[u].online !== false && !st.players[u].bot);
    if (myTurn && left <= 0) {
      autoFired = st.seq;
      closeDecision(); closeShop(); closePick();
      if (st.phase === "question" && qAnswer) qAnswer(-1);
      else act({ type: "auto", v: rollDie() });
    } else if (!myTurn && actor === myUid && (left <= -12 || (off && limit - left >= 4))) {
      autoFired = st.seq;
      act({ type: "auto", v: rollDie() });
    }
  }, 120);

  // ---------- chat ----------
  const QUICK = ["¡Juega rápido, chamo!", "¡No vale!", "¿Tas loco?", "Tú tienes que ser mrc", "¡Cállate, vale!", "¡Na' guará!", "¡Epa, chamo!", "¡Qué arrecho!", "¡Chévere!", "¡Qué ladilla!", "¡Échale bolas!", "¡Qué pavoso eres!", "Ni de vaina", "¡Ay, papá!", "¡Te voy a dar tu cocotazo! 🥥"];
  const chatLog = [];
  let chatModal = null, unread = 0;
  const feed = el.querySelector("#feed");
  let chatTo = "", replyTo = null; // "" = todos
  const visible = (m) => !m.to || m.to === myUid || m.uid === myUid;
  const shortTxt = (s) => { s = String(s || ""); return s.length > 60 ? s.slice(0, 58) + "…" : s; };
  const pname = (u) => (latest && latest.players[u] && latest.players[u].name) || (room && room.players && room.players[u] && room.players[u].name) || "Jugador";
  function privTag(m) {
    if (!m.to) return "";
    return m.uid === myUid ? `<span class="pv">🔒 a ${esc(pname(m.to))}</span>` : `<span class="pv">🔒 privado</span>`;
  }
  function quoteHtml(m) { return m.reply ? `<div class="rq"><b>${esc(m.reply.name)}</b>${esc(shortTxt(m.reply.text))}</div>` : ""; }
  function addBubble(m) {
    const b = h(`<div class="bubble ${m.uid === myUid ? "me" : ""} ${m.to ? "priv" : ""}"><b>${esc(m.name)} ${privTag(m)}</b>${quoteHtml(m)}${esc(m.text)}</div>`);
    feed.appendChild(b);
    while (feed.children.length > 3) feed.firstElementChild.remove();
    setTimeout(() => { b.classList.add("out"); setTimeout(() => b.remove(), 400); }, 4500);
  }
  function renderChatList() {
    if (!chatModal) return;
    const list = chatModal.querySelector("#chatList");
    const msgs = chatLog.filter(visible).slice(-50);
    list.innerHTML = msgs.map((m) => `<div class="cmsg ${m.uid === myUid ? "me" : ""} ${m.to ? "priv" : ""}" data-id="${esc(m.id || "")}"><div class="cm-h"><b>${esc(m.name)}</b>${privTag(m)}</div>${quoteHtml(m)}<div class="cm-t">${esc(m.text)}</div><button class="cm-r" aria-label="Responder">↩</button></div>`).join("") || '<div class="small muted" style="text-align:center;margin:auto">Todavía no hay mensajes</div>';
    list.querySelectorAll(".cmsg").forEach((r) => r.onclick = () => {
      const m = chatLog.find((x) => x.id && x.id === r.dataset.id); if (!m) return;
      replyTo = { id: m.id, name: m.name, text: shortTxt(m.text) };
      if (m.to && m.uid !== myUid) chatTo = m.uid; // responder un privado sigue en privado
      paintComposer(); chatModal.querySelector("#chatIn").focus();
    });
    list.scrollTop = list.scrollHeight;
  }
  function paintComposer() {
    if (!chatModal) return;
    const rb = chatModal.querySelector("#replyBar");
    rb.hidden = !replyTo;
    if (replyTo) rb.querySelector("span").innerHTML = `↩ <b>${esc(replyTo.name)}</b>: ${esc(replyTo.text)}`;
    chatModal.querySelectorAll(".to-chip").forEach((c) => c.classList.toggle("on", c.dataset.u === chatTo));
    chatModal.querySelector("#chatIn").placeholder = chatTo ? `Mensaje privado a ${pname(chatTo)}…` : "Mensaje para todos…";
  }
  function send(text) {
    text = String(text || "").trim().slice(0, 120);
    if (!text) return;
    const msg = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), uid: myUid, name: app.user.name, text, ts: Date.now() };
    if (chatTo) msg.to = chatTo;
    if (replyTo) msg.reply = replyTo;
    replyTo = null; paintComposer();
    backend.sendChat(code, msg).catch(() => toast("No se pudo enviar"));
  }
  const chatBadge = el.querySelector("#chatBtn .badge");
  function closeChat() { if (!chatModal) return; chatModal.remove(); chatModal = null; if (window.visualViewport) visualViewport.removeEventListener("resize", fitDrawer); }
  function fitDrawer() { if (chatModal && window.visualViewport) { chatModal.style.height = visualViewport.height + "px"; chatModal.style.top = visualViewport.offsetTop + "px"; } }
  el.querySelector("#chatBtn").onclick = () => {
    if (chatModal) return closeChat();
    unread = 0; chatBadge.hidden = true;
    const s = latest || shown;
    const others = s ? s.order.filter((u) => u !== myUid && s.players[u] && !s.players[u].bot) : [];
    // panel lateral: el tablero sigue a la vista y el teclado no tapa lo que escribes
    chatModal = h(`<div class="chat-drawer"><div class="cd-head"><b>💬 Chat</b><button class="xbtn" id="cx">✕</button></div>
      <div class="to-row"><span class="small muted">Para:</span><button class="to-chip" data-u="">👥 Todos</button>${others.map((u) => `<button class="to-chip" data-u="${u}">🔒 ${esc(s.players[u].name)}</button>`).join("")}</div>
      <div class="chat-list" id="chatList"></div>
      <div class="quick">${QUICK.map((q, i) => `<button class="qmsg" data-i="${i}">${esc(q)}</button>`).join("")}</div>
      <div class="reply-bar" id="replyBar" hidden><span></span><button class="xbtn" id="rx">✕</button></div>
      <div class="cd-in"><input id="chatIn" maxlength="120" enterkeyhint="send" autocomplete="off"><button class="btn sm" id="chatSend">➤</button></div></div>`);
    el.appendChild(chatModal);
    const inp = chatModal.querySelector("#chatIn");
    const go = () => { send(inp.value); inp.value = ""; };
    chatModal.querySelector("#chatSend").onclick = go;
    chatModal.querySelector("#cx").onclick = closeChat;
    chatModal.querySelector("#rx").onclick = () => { replyTo = null; paintComposer(); };
    inp.onkeydown = (e) => { if (e.key === "Enter") go(); };
    chatModal.querySelectorAll(".to-chip").forEach((c) => c.onclick = () => { chatTo = c.dataset.u; paintComposer(); });
    chatModal.querySelectorAll(".qmsg").forEach((b) => b.onclick = () => send(QUICK[+b.dataset.i]));
    if (window.visualViewport) { visualViewport.addEventListener("resize", fitDrawer); fitDrawer(); }
    if (chatTo && !others.includes(chatTo)) chatTo = "";
    paintComposer(); renderChatList();
  };
  const t0chat = Date.now() - 60000;
  // reacciones rápidas
  const EMOS = ["😂", "😡", "😱", "😎", "🥥", "🔥", "👏", "😭", "🤣", "💩", "🙏", "😴"];
  const emoBar = el.querySelector("#emoBar");
  const paintEmoBar = () => {
    emoBar.innerHTML = EMOS.map((e) => `<button class="emo" data-e="${e}"><span class="e">${e}</span></button>`).join("") +
      `<button class="emo soc" data-fx="fuegos" title="Fuegos artificiales"><span class="e">🎆</span></button><button class="emo soc" data-fx="cocos" title="Lluvia de cocos"><span class="e">🌧️</span></button>`;
    bindEmo();
  };
  el.querySelector("#emoBtn").onclick = () => { if (emoBar.hidden) paintEmoBar(); emoBar.hidden = !emoBar.hidden; };
  let lastEmo = 0, lastSoc = 0;
  const SOC_CD = 10000;   // espera entre efectos sociales del mismo jugador
  function bindEmo() {
    emoBar.querySelectorAll(".emo:not(.soc)").forEach((b) => b.onclick = () => {
      if (Date.now() - lastEmo < 1200) return;
      lastEmo = Date.now();
      emoBar.hidden = true;
      backend.sendChat(code, { uid: myUid, name: app.user.name, emoji: b.dataset.e, ts: Date.now() }).catch(() => {});
    });
    // efectos sociales: se elige a quién y se envía (no cambian el turno, el tiempo ni el resultado)
    emoBar.querySelectorAll(".soc").forEach((b) => b.onclick = () => {
      const left = SOC_CD - (Date.now() - lastSoc);
      if (left > 0) return toast(`Espera ${Math.ceil(left / 1000)} s para otro efecto`);
      const st = shown; if (!st) return;
      sfx.select();
      const kind = b.dataset.fx;
      emoBar.innerHTML = `<div class="soc-pick"><b>${kind === "fuegos" ? "🎆 Fuegos artificiales" : "🌧️ Lluvia de cocos"} para…</b>${st.order.filter((x) => st.players[x]).map((x) => `<button class="soc-to" data-u="${x}">${pawnIcon(st.players[x].pawn, 26, 34)}<span>${esc(st.players[x].name)}</span></button>`).join("")}<button class="soc-x">✕</button></div>`;
      emoBar.querySelector(".soc-x").onclick = () => paintEmoBar();
      emoBar.querySelectorAll(".soc-to").forEach((t) => t.onclick = () => {
        lastSoc = Date.now(); emoBar.hidden = true;
        backend.sendChat(code, { uid: myUid, name: app.user.name, fx: kind, target: t.dataset.u, emoji: kind === "fuegos" ? "🎆" : "🌧️", ts: Date.now() }).catch(() => {});
      });
    });
  }
  paintEmoBar();
  // recibir un efecto social: con protección contra excesos (máx. 2 a la vez y 1 por jugador cada 6 s)
  const socSeen = {}, socLive = [];
  function playSocial(m) {
    const now = Date.now();
    if ((m.ts || 0) < now - 8000) return;
    if (socSeen[m.uid] && now - socSeen[m.uid] < 6000) return;
    while (socLive.length && now - socLive[0] > 3500) socLive.shift();
    if (socLive.length >= 2) return;
    socSeen[m.uid] = now; socLive.push(now);
    const st = shown; if (!st || !st.players[m.target]) return;
    if (m.fx === "fuegos") sfx.fireworks(); else sfx.cocoRain();
    let ok = false;
    if (W3 && settings.socialFx !== false) { try { ok = W3.social(m.fx, m.target); } catch {} }
    if (!ok) { try { const [x, y] = tokenPos(st, m.target), sp = boardToScreen(x, y - 40); if (m.fx === "fuegos") fx.confetti(sp[0], sp[1], 60); else fx.emojiBurst(sp[0], sp[1], "🥥", 12); } catch {} }
    toast(`${esc(m.name || "")} ${m.fx === "fuegos" ? "lanzó fuegos artificiales" : "hizo llover cocos"} sobre ${esc(st.players[m.target].name)}`);
  }
  const emoZone = el.querySelector("#emoZone");
  function floatEmoji(m) {
    const d = h(`<div class="emo-float"><span class="e">${esc(m.emoji)}</span><b>${esc(m.name || "")}</b></div>`);
    d.style.left = (10 + Math.random() * 40) + "px";
    emoZone.appendChild(d);
    sfx.emo(m.emoji);
    setTimeout(() => d.remove(), 2600);
  }
  const unsubChat = backend.onChat(code, (m) => {
    if (m && m.fx && m.target) { playSocial(m); return; }
    if (m && m.emoji) { if ((m.ts || 0) >= Date.now() - 15000) floatEmoji(m); return; }
    if (!m || !m.text) return;
    if (!visible(m)) return;
    chatLog.push(m);
    renderChatList();
    if ((m.ts || 0) < t0chat) return;
    sfx.join();
    addBubble(m);
    if (!chatModal && m.uid !== myUid) { if (m.to) sfx.pop && sfx.pop(); unread++; chatBadge.hidden = false; chatBadge.textContent = unread; }
  });

  // ---------- arranque ----------
  backend.setPresence(code, myUid);
  // (se procesa después de montar la pantalla: Firebase a veces responde al instante)
  const unsub = backend.watchRoom(code, (r) => queueMicrotask(() => onRoom(r)));
  function onRoom(r) {
    if (!document.body.contains(el)) return;
    room = r;
    if (!r) { toast("La sala se cerró"); homeScreen(); return; }
    if (r.state && shown && r.state.gid && r.state.gid !== shown.gid) {
      // empezó otra partida en la sala (revancha o torneo)
      document.querySelectorAll(".modal-wrap").forEach((m) => m.remove());
      gameScreen(code);
      return;
    }
    if (r.state && shown && shown.players[myUid] && r.state.players && !r.state.players[myUid] && r.state.status === "playing") {
      toast("Saliste de la partida por no jugar 3 turnos seguidos", 4000);
      backend.leaveRoom(code, myUid).catch(() => {});
      try { localStorage.removeItem("ultima_sala"); } catch {}
      app.room = null; homeScreen(); return;
    }
    if (r.state) {
      const s = norm(r.state);
      if (!shown) { shown = s; latest = s; loadBoard(s.theme); stampPhase(s); drawTokens(s); drawBananas(s); drawProjs(s); renderHud(s); showQuestion(s); }
      else enqueue(s);
    }
    if (shown && !busy) renderHud(shown);
  }

  show(el, () => {
    try { W3 && W3.dispose(); } catch {} W3 = null;
    import("../fx/dice3d.js").then((m) => m.disposeDice3D()).catch(() => {});
    unsub && unsub(); offVoice(); closeQuestion(); clearInterval(timerIv); unsubChat && unsubChat();
    clearInterval(boltIv); music.stop();
    closeDecision(); closeShop(); closePick();
    window.removeEventListener("resize", onResize);
    unmountFx && unmountFx();
  });
  unmountFx = mountFx(document.body);
  requestAnimationFrame(() => fit(null));
  function loadBoard(theme) {
    if (boardLoaded) return;
    boardLoaded = true;
    const th = THEMES[theme] ? theme : "selva";
    useBoard(th);
    ensureTunnelSpots(th);
    music.start(th);
    const done = (im) => {
      if (boardReady || !document.body.contains(el)) return;
      if (settings.board3d !== false && !w3p) {
        let timedOut = false;
        w3p = Promise.race([
          init3D(th).then((w) => { if (timedOut || !document.body.contains(el)) { w.dispose(); return; } W3 = w; w3Ready = true; try { w.setProxies(proxies3d); if (shown) drawProjs(shown); } catch {} }),
          new Promise((r) => setTimeout(() => { timedOut = true; r(); }, 12000)),
        ]).catch(() => { W3 = null; });
      }
      if (w3p && !im._w3) { im._w3 = true; w3p.then(() => done(im)); return; }
      boardImg = im; boardReady = true; prepBoard(im);
      const gc = (THEMES[th] && THEMES[th].ground) || "#3f7f3a";
      const sc = THEMES[th] && THEMES[th].scene;
      el.style.background = sc ? `url(${sc}) center 30% / cover no-repeat, ${gc}` : `radial-gradient(ellipse at 50% 50%, ${gc} 0%, ${gc} 45%, rgba(0,0,0,.55) 130%), ${gc}`;
      if (W3) { el.classList.add("w3on"); cv.style.display = "none"; el.style.background = W3.sky; }
      if (sc && !W3) { const si = new Image(); si.onload = () => { sceneImg = si; paint(); }; si.src = sc; }
      if (shown) backend.updatePlayer(code, myUid, { ready: shown.gid || "1" }).catch(() => {});
      el.querySelector(".loading")?.remove();
      fit(null);
      stamp.t = performance.now();
      setTimeout(() => banner(THEMES[th].name, { icon: "🗺️", color: "#7ff6ff", sub: "Escenario de esta partida", ms: 1600 }), 300);
      pump();
    };
    let tries = 0;
    const tryJpg = () => {
      const im = new Image();
      im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => done(im));
      im.onerror = () => { if (++tries < 4) setTimeout(tryJpg, 600); else drawFallback(); };
      im.src = `boards/${th}.jpg${tries ? "?r=" + tries : ""}`;
    };
    // plan B: dibujar el tablero en el teléfono (como en la primera versión)
    const drawFallback = () => boardImage(th, true).then((url) => { const im = new Image(); im.onload = () => done(im); im.src = url; }).catch(() => {});
    tryJpg();
    setTimeout(() => { if (!boardReady) { tries = 0; tryJpg(); } }, 6000);
    setTimeout(() => { if (!boardReady) drawFallback(); }, 12000);
  }
}
