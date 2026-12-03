import { h, show, toast, esc, modal, confirmBox } from "../ui.js";
import { backend } from "../net/backend.js";
import { app, settings } from "../store.js";
import { renderBoardImage, P, BW, BH, U, TUNNEL_SPOTS, buildBoardSVG } from "../render/board.js";
import { pawnSvg, PAWN_DEFS, pawnIcon } from "../render/pawns.js";
import { applyAction, removePlayer, cellPos } from "../game/engine.js";
import { GRID, BOOSTERS, BOOSTER_KEYS, CARDS, FINISH, cellType, CELL_NAMES } from "../data/board.js";
import { nextQuestion } from "../data/questions.js";
import { sfx, vibrate } from "../fx/sound.js";
import { mountFx, fx, banner, shake, flash, rollDice3D } from "../fx/effects.js";
import { voice } from "../net/voice.js";
import { homeScreen } from "./home.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rollDie = () => 1 + Math.floor(Math.random() * 6);

// Normaliza lo que devuelve Firebase (borra listas y objetos vacíos)
function norm(s) {
  if (!s) return s;
  s.bananas = s.bananas ? Object.values(s.bananas) : [];
  s.pending = s.pending || {};
  s.log = s.log ? Object.values(s.log) : [];
  s.events = s.events ? Object.values(s.events) : [];
  s.order = s.order ? Object.values(s.order) : [];
  for (const u in s.players || {}) {
    const p = s.players[u];
    p.boosters = { ...Object.fromEntries(BOOSTER_KEYS.map((k) => [k, 0])), ...(p.boosters || {}) };
  }
  s.events.forEach((e) => { if (e.path) e.path = Object.values(e.path); if (e.hits) e.hits = Object.values(e.hits); else if (e.t === "coquito") e.hits = []; if (e.t === "coquito" && e.blocked) e.blocked = Object.values(e.blocked); });
  if (s.question && s.question.options) s.question.options = Object.values(s.question.options);
  return s;
}

const OFFS = [[34, 40], [-30, 40], [34, -2], [-30, -2], [2, 44], [2, -6], [34, 18], [-30, 18]];

export function gameScreen(code) {
  const myUid = app.user.uid;
  const el = h(`<div class="game">
    <div class="board-vp">
      <div class="world"><img alt=""><svg class="ov" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BW} ${BH}" width="${BW}" height="${BH}">
        <defs>${PAWN_DEFS}
          <filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
          <radialGradient id="bubble" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#7fd8ff" stop-opacity=".18"/><stop offset="1" stop-color="#38c7ff" stop-opacity=".55"/></radialGradient>
        </defs>
        <g class="g-bananas"></g><g class="g-fx"></g><g class="g-tokens"></g><g class="g-fx2"></g>
      </svg></div>
      <div class="loading"><div class="spinner"></div>Preparando el tablero…</div>
      <div class="zoom-btns"><button data-z="in">＋</button><button data-z="out">－</button><button data-z="fit"><span class="e" style="font-size:15px">🗺️</span></button></div>
    </div>
    <div class="hud">
      <div class="hud-top">
        <div class="chip"><small>SALA</small>${code}</div><div class="chip" id="round"><small>RONDA</small>1</div>
        <div class="grow"></div>
        <button class="mini-btn off" id="mic" aria-label="Voz"><span class="e">🎙️</span></button>
        <button class="mini-btn" id="exit" aria-label="Salir"><span class="e">🚪</span></button>
      </div>
      <div class="glass turn-card" id="turn"></div>
      <div class="glass action" id="action"></div>
      <div class="glass players" id="plist"></div>
      <div class="glass logline" id="log"></div>
    </div>
  </div>`);

  const vp = el.querySelector(".board-vp"), world = el.querySelector(".world"), img = world.querySelector("img"), ov = world.querySelector("svg");
  const gTok = ov.querySelector(".g-tokens"), gFx = ov.querySelector(".g-fx"), gFx2 = ov.querySelector(".g-fx2"), gBan = ov.querySelector(".g-bananas");
  img.style.width = BW + "px"; img.style.height = BH + "px";
  let shown = null;          // estado que se está mostrando
  let latest = null;         // último estado recibido
  let busy = false;          // animando
  let room = null;
  let pickMode = null;       // modo elegir casilla (banana)
  let qModal = null, qTimer = null, qShownFor = null;
  let ended = false, statsSaved = false;
  const answers = JSON.parse(sessionStorage.getItem("respuestas") || "{}");
  let unmountFx = null;

  // ---------- cámara ----------
  let cam = { s: 1, x: 0, y: 0 }, fitS = 1, userCam = false;
  function vpSize() { return [vp.clientWidth, vp.clientHeight]; }
  function applyCam(mode = "anim") {
    world.classList.remove("anim", "fast");
    if (mode) world.classList.add(mode);
    world.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.s})`;
  }
  function clampCam() {
    const [w, hh] = vpSize();
    const bw = BW * cam.s, bh = BH * cam.s;
    cam.x = bw <= w ? (w - bw) / 2 : Math.min(0, Math.max(w - bw, cam.x));
    cam.y = bh <= hh ? (hh - bh) / 2 : Math.min(0, Math.max(hh - bh, cam.y));
  }
  function fit(mode = "anim") {
    const [w, hh] = vpSize();
    fitS = Math.min(w / BW, hh / BH);
    cam.s = fitS; clampCam(); applyCam(mode); userCam = false;
  }
  function focus(x, y, cells = 9, mode = "anim") {
    if (!settings.autoZoom) return;
    const [w, hh] = vpSize();
    cam.s = Math.max(fitS, Math.min(1.2, Math.min(w, hh * 1.4) / (cells * U)));
    cam.x = w / 2 - x * cam.s; cam.y = hh / 2 - y * cam.s;
    clampCam(); applyCam(mode);
  }
  function boardToScreen(x, y) {
    const r = vp.getBoundingClientRect();
    return [r.left + cam.x + x * cam.s, r.top + cam.y + y * cam.s];
  }
  function screenToBoard(cx, cy) {
    const r = vp.getBoundingClientRect();
    return [(cx - r.left - cam.x) / cam.s, (cy - r.top - cam.y) / cam.s];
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
      const r = vp.getBoundingClientRect();
      cam.x = pinch.cx - r.left - bx * cam.s; cam.y = pinch.cy - r.top - by * cam.s;
      clampCam(); applyCam(null); userCam = true; dragged = true;
    } else if (pts.size === 1) {
      const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
      if (Math.abs(dx) + Math.abs(dy) > 2) dragged = true;
      cam.x += dx; cam.y += dy; clampCam(); applyCam(null); if (dragged) userCam = true;
    }
  });
  const up = (e) => {
    pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    if (!dragged && pickMode && e.type === "pointerup") {
      const [bx, by] = screenToBoard(e.clientX, e.clientY);
      let best = null, bd = 1e9;
      for (let n = 1; n <= 154; n++) { const d = Math.hypot(P[n][0] - bx, P[n][1] - by); if (d < bd) { bd = d; best = n; } }
      if (best && bd < 60) pickMode(best);
    }
  };
  vp.addEventListener("pointerup", up); vp.addEventListener("pointercancel", up);
  el.querySelector(".zoom-btns").onclick = (e) => {
    const z = e.target.closest("button")?.dataset.z; if (!z) return;
    const [w, hh] = vpSize(); const [bx, by] = [(w / 2 - cam.x) / cam.s, (hh / 2 - cam.y) / cam.s];
    if (z === "fit") return fit();
    cam.s = Math.max(fitS, Math.min(1.5, cam.s * (z === "in" ? 1.5 : 1 / 1.5)));
    cam.x = w / 2 - bx * cam.s; cam.y = hh / 2 - by * cam.s; clampCam(); applyCam(); userCam = true;
  };
  window.addEventListener("resize", onResize);
  function onResize() { fit(null); }

  // ---------- fichas en el tablero ----------
  function tokenPos(s, uid, override) {
    const pos = override ?? s.players[uid].pos;
    const same = s.order.filter((u) => s.players[u] && s.players[u].pos === pos);
    const k = Math.max(0, same.indexOf(uid));
    const [x, y] = P[Math.min(pos, FINISH)];
    const o = OFFS[k % OFFS.length];
    return [x + o[0], y + o[1]];
  }
  function tokenEl(uid) { return gTok.querySelector(`[data-uid="${uid}"]`); }
  function drawTokens(s) {
    gTok.innerHTML = "";
    const list = s.order.filter((u) => s.players[u]).map((u) => [u, tokenPos(s, u)]).sort((a, b) => a[1][1] - b[1][1]);
    for (const [u, [x, y]] of list) {
      const p = s.players[u];
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("data-uid", u);
      g.setAttribute("transform", `translate(${x} ${y})`);
      const aura = p.star > 0 ? `<ellipse cx="0" cy="-30" rx="40" ry="50" fill="#ffe36a" opacity=".55" filter="url(#gl)"><animate attributeName="opacity" values=".25;.7;.25" dur="1s" repeatCount="indefinite"/></ellipse>` : "";
      const shield = p.shield > 0 ? `<circle cx="0" cy="-30" r="44" fill="url(#bubble)" stroke="#bff0ff" stroke-width="2"/>` : "";
      g.innerHTML = `<ellipse cx="10" cy="2" rx="28" ry="10" fill="#000" opacity=".45" filter="url(#gl)"/>${aura}<g class="body">${pawnSvg(p.pawn, 0, 4, 0.56, { active: u === s.turnUid, label: u === s.turnUid ? p.name.slice(0, 8) : "" })}</g>${shield}`;
      gTok.appendChild(g);
    }
  }
  function drawBananas(s) {
    gBan.innerHTML = (s.bananas || []).map((c) => `<g transform="translate(${P[c][0] - 26} ${P[c][1] + 18})"><ellipse cx="4" cy="16" rx="22" ry="7" fill="#000" opacity=".4"/><text font-size="44" text-anchor="middle" font-family="Noto Color Emoji">🍌</text></g>`).join("");
  }
  function animTo(g, x1, y1, x2, y2, ms, { arc = 0, spin = 0, scale = null } = {}) {
    return new Promise((res) => {
      const t0 = performance.now();
      const frame = (t) => {
        const k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const x = x1 + (x2 - x1) * e, y = y1 + (y2 - y1) * e - Math.sin(Math.PI * k) * arc;
        const sc = scale ? scale(k) : 1;
        g.setAttribute("transform", `translate(${x} ${y}) rotate(${spin * k}) scale(${sc})`);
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
    for (const ev of s.events || []) {
      if (!document.body.contains(el)) return;
      const u = ev.uid;
      const g = u ? tokenEl(u) : null;
      switch (ev.t) {
        case "turn": {
          const nm = name(s, u);
          if (isMe(u)) { sfx.turn(); vibrate(60); banner("¡TU TURNO!", { icon: "🎲", color: "#7cff6b", ms: 1100 }); }
          else banner(`Turno de ${esc(nm)}`, { icon: "⏳", color: "#ffd23d", ms: 900 });
          work.turnUid = u; drawTokens(work);
          if (!userCam) { const [x, y] = tokenPos(work, u); focus(x, y, 11); }
          await sleep(isMe(u) ? 900 : 700);
          break;
        }
        case "dice":
          await rollDice3D(ev.v, { who: ev.small ? `${esc(name(s, u))} intenta…` : `${esc(name(s, u))} lanza el dado`, color: "#e8283a", bonus: ev.bonus || 0 });
          break;
        case "move": {
          const gg = tokenEl(u);
          for (let i = 0; i < ev.path.length; i++) {
            const prevPos = work.players[u].pos;
            work.players[u].pos = ev.path[i];
            const [x1, y1] = tokenPos(work, u, prevPos), [x2, y2] = tokenPos(work, u);
            if (settings.autoZoom) focus(P[ev.path[i]][0], P[ev.path[i]][1], 9, "fast");
            sfx.step(i);
            if (gg) await animTo(gg, x1, y1, x2, y2, 230, { arc: 30 });
          }
          drawTokens(work);
          await sleep(250);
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
            await animTo(gg, x1, y1, x2, y2, 1100, { scale: (k) => 1 + Math.sin(k * Math.PI * 6) * 0.06 });
            fx.sparkle(...boardToScreen(x2, y2 - 30), 20);
          } else if (ev.kind === "tunnel") {
            await tunnelTravel(gg, ev, x1, y1, x2, y2);
          } else if (ev.kind === "remolino") {
            await whirl(gg, x1, y1, x2, y2);
          } else if (ev.kind === "killed") {
            focus(x1, y1, 12);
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
          if (ev.d > 0) { sfx.coin(); fx.coins(...boardToScreen(x, y - 40), 12, "🪙"); floatText(x, y, `+${ev.d}$`, "#ffd23d"); }
          else if (ev.d < 0) { sfx.lose(); fx.emojiBurst(...boardToScreen(x, y - 40), "💸", 7); floatText(x, y, `${ev.d}$`, "#ff6a5a"); }
          renderHud(work);
          await sleep(650);
          break;
        }
        case "points": {
          work.players[u].points += ev.d;
          const [x, y] = tokenPos(work, u);
          sfx.points(); fx.sparkle(...boardToScreen(x, y - 40), 30, "#fff3a0"); fx.coins(...boardToScreen(x, y - 40), 6, "⭐");
          floatText(x, y, `+${ev.d} pts`, "#9dff7a");
          renderHud(work);
          await sleep(700);
          break;
        }
        case "card": {
          sfx.card();
          const c = CARDS.find((x) => x.id === ev.card);
          const m = modal(`<div class="col" style="align-items:center;gap:8px"><div class="muted small">${esc(name(s, u))} saca una tarjeta</div><div class="cardbig"><span class="e">${c.icon}</span><b>${esc(c.text)}</b></div></div>`, { closable: false, cls: "plain" });
          await sleep(2000); m.close(); await sleep(200);
          break;
        }
        case "remolino":
          banner("¡REMOLINO!", { icon: "🌀", color: "#4ff0de", sub: `${esc(name(s, u))} sale volando`, ms: 1100 });
          await sleep(500);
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
          if (ev.win) { sfx.coin(); fx.confetti(innerWidth / 2, innerHeight / 2, 50); banner(`¡GANÓ ${ev.amount * 2}$!`, { icon: "🎰", color: "#ffd23d", sub: `Sacó ${ev.v}`, ms: 1300 }); }
          else { sfx.wrong(); banner(`PERDIÓ ${ev.amount}$`, { icon: "🎰", color: "#ff6a5a", sub: `Sacó ${ev.v}`, ms: 1300 }); }
          await sleep(1100);
          break;
        case "buy": {
          sfx.buy();
          work.players[u].boosters[ev.b] += 1;
          const [x, y] = tokenPos(work, u);
          fx.emojiBurst(...boardToScreen(x, y - 40), BOOSTERS[ev.b].icon, 6);
          renderHud(work);
          await sleep(300);
          break;
        }
        case "gift": {
          sfx.buy();
          const [x, y] = tokenPos(work, u);
          fx.emojiBurst(...boardToScreen(x, y - 40), BOOSTERS[ev.b].icon, 10);
          banner(`¡Ganó ${BOOSTERS[ev.b].name}!`, { icon: BOOSTERS[ev.b].icon, color: "#ffd23d", ms: 1000 });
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
          const gg = document.createElementNS("http://www.w3.org/2000/svg", "g"); gg.appendChild(t); gFx2.appendChild(gg);
          await animTo(gg, x1, y1 - 40, x2 - 26, y2 + 18, 800, { arc: 220, spin: 720 });
          gg.remove(); drawBananas(work);
          break;
        }
        case "slip": {
          work.bananas = (work.bananas || []).filter((c) => c !== ev.cell);
          drawBananas(work);
          banner("¡SE RESBALÓ!", { icon: "🍌", color: "#ffe36a", sub: "Retrocede 5", ms: 1100 });
          await sleep(600);
          break;
        }
        case "coquito": await coquito(work, s, ev); break;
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
        case "msg": toast(ev.text); break;
      }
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
    if (ev.b === "hongo") { p.hongo = true; sfx.mushroom(); fx.emojiBurst(...scr, "🍄", 8); banner("¡HONGUITO!", { icon: "🍄", color: "#ff6a5a", sub: "+1 al dado", ms: 1000 }); await sleep(900); }
    if (ev.b === "escudo") { p.shield = 1; sfx.shield(); drawTokens(work); fx.ring(...scr, "#bff0ff", 16); banner("¡ESCUDO ACTIVADO!", { icon: "🛡️", color: "#7fd8ff", ms: 1000 }); await sleep(900); }
    if (ev.b === "estrella") { p.star = 3; sfx.star(); drawTokens(work); fx.sparkle(...scr, 60, "#fff36a"); fx.emojiBurst(...scr, "⭐", 10); banner("¡INVENCIBLE 3 TURNOS!", { icon: "⭐", color: "#ffe36a", ms: 1200 }); await sleep(1100); }
    renderHud(work);
  }

  async function coquito(work, s, ev) {
    const u = ev.uid;
    const [px, py] = tokenPos(work, u);
    fit();
    await sleep(500);
    sfx.throwCoco();
    // coquito volando
    const coco = document.createElementNS("http://www.w3.org/2000/svg", "g");
    coco.innerHTML = `<text font-size="70" text-anchor="middle" font-family="Noto Color Emoji">🥥</text>`;
    gFx2.appendChild(coco);
    await animTo(coco, px, py - 40, px, py - 40, 700, { arc: 260, spin: 720, scale: (k) => 1 + Math.sin(k * Math.PI) * 1.2 });
    coco.remove();
    // rayos en fila y columna
    const [cx, cy] = [ev.x, ev.y];
    const X = (cx - 1) * U + 80 + U / 2, Y = cy * U + 80 + U / 2;
    const beams = document.createElementNS("http://www.w3.org/2000/svg", "g");
    beams.innerHTML = `
      <rect x="0" y="${Y - 46}" width="${BW}" height="92" fill="#ff7a1f" opacity=".55" filter="url(#gl)"/>
      <rect x="${X - 46}" y="0" width="92" height="${BH}" fill="#ff7a1f" opacity=".55" filter="url(#gl)"/>
      <rect x="0" y="${Y - 14}" width="${BW}" height="28" fill="#fff6c0"/>
      <rect x="${X - 14}" y="0" width="28" height="${BH}" fill="#fff6c0"/>`;
    gFx.appendChild(beams);
    beams.animate([{ opacity: 0, transform: "scale(1,1)" }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 1300 });
    sfx.zap();
    flash("#ffcf8a", 400);
    shake(vp, 700, 14);
    vibrate([80, 40, 120]);
    await sleep(350);
    sfx.boom();
    fx.explosion(...boardToScreen(px, py - 30), 1.4);
    for (const h2 of ev.hits || []) {
      const [hx, hy] = tokenPos(work, h2);
      fx.explosion(...boardToScreen(hx, hy - 30), 1);
      floatText(hx, hy, "¡FUERA!", "#ff5a3d");
      sfx.kill();
      await sleep(180);
    }
    for (const b of ev.blocked || []) { const [bx, by] = tokenPos(work, b); fx.sparkle(...boardToScreen(bx, by - 30), 30, "#fff36a"); }
    await sleep(800);
    beams.remove();
    if ((ev.hits || []).length) {
      await banner(`¡COQUITAZO!`, { icon: "🥥", color: "#ff7a1f", sub: `${(ev.hits || []).map((x) => esc(name(s, x))).join(", ")} vuelve${ev.hits.length > 1 ? "n" : ""} a la SALIDA`, ms: 1400 });
      if (isMe(u)) myKills += ev.hits.length;
    } else await banner("Nadie en la mira…", { icon: "🥥", color: "#ffd23d", ms: 1000 });
  }
  let myKills = 0;

  // ---------- HUD ----------
  function statusText(s) {
    const t = s.turnUid, nm = esc(name(s, t));
    const me = isMe(t);
    switch (s.phase) {
      case "roll": return me ? "Usa un booster si quieres y tira el dado" : `${nm} va a tirar el dado`;
      case "ladder": return me ? `¡Escalera hasta la ${s.pending.to}! Saca 4, 5 o 6` : `${nm} puede intentar subir la escalera`;
      case "conduct": return me ? `Túnel hasta la ${s.pending.to} por ${s.pending.cost}$` : `${nm} decide si toma el túnel`;
      case "question": return me ? "¡Responde la pregunta!" : `${nm} está respondiendo una pregunta`;
      case "bet": return me ? "Casilla X$: ¿cuánto apuestas?" : `${nm} está apostando`;
      case "shop": return me ? "Estás en la tienda de boosters" : `${nm} está en la tienda`;
      case "pointsPick": return me ? "Tienes 3 puntos: elige quién saca tarjeta" : `${nm} elige quién saca tarjeta`;
      case "cardTarget": return me ? "Elige con quién intercambiar" : `${nm} elige con quién intercambiar`;
      case "ended": return "Partida terminada";
      default: return "";
    }
  }
  function renderHud(s) {
    el.querySelector("#round").innerHTML = `<small>RONDA</small>${s.round}`;
    const t = s.turnUid, tp = s.players[t];
    if (tp) el.querySelector("#turn").innerHTML = `${pawnIcon(tp.pawn, 40, 52)}<div style="min-width:0"><div class="who">${isMe(t) ? "¡TU TURNO!" : "Turno de " + esc(tp.name)}</div><div class="status">${statusText(s)}</div></div>`;
    const me = s.players[myUid];
    el.querySelector("#plist").innerHTML = s.order.filter((u) => s.players[u]).map((u) => {
      const p = s.players[u];
      const online = !room || !room.players || !room.players[u] || room.players[u].online !== false;
      const bs = BOOSTER_KEYS.filter((k) => p.boosters[k] > 0).map((k) => `${BOOSTERS[k].icon}${p.boosters[k] > 1 ? p.boosters[k] : ""}`).join("");
      return `<div class="prow ${u === t ? "on" : ""} ${online ? "" : "off"}">${pawnIcon(p.pawn, 26, 34)}<div style="min-width:0;flex:1"><b>${esc(p.name)}${isMe(u) ? " (tú)" : ""}</b>${p.star > 0 ? ' <span class="e">⭐</span>' : ""}${p.shield > 0 ? ' <span class="e">🛡️</span>' : ""}${room && room.players && room.players[u] && room.players[u].voice ? ' <span class="e">🎙️</span>' : ""}<div><span class="e">💰</span>${p.money}$ · <span class="e">🪙</span>${p.points} · <span class="e">📍</span>${p.pos >= FINISH ? "META" : p.pos} <span class="e">${bs}</span></div></div></div>`;
    }).join("");
    el.querySelector("#log").innerHTML = (s.log || []).slice(-2).map(esc).join("<br>");
    renderAction(s);
  }

  function renderAction(s) {
    const box = el.querySelector("#action");
    const me = s.players[myUid];
    const myTurn = s.turnUid === myUid && s.status === "playing" && !busy;
    box.innerHTML = "";
    if (!me) { box.innerHTML = `<div class="status small">Estás mirando la partida</div>`; return; }
    if (s.status === "ended") { box.innerHTML = `<button class="btn gold">VOLVER AL MENÚ</button>`; box.querySelector("button").onclick = () => leaveGame(true); return; }
    const boosterRow = h(`<div class="boost-row">${BOOSTER_KEYS.map((k) => `<button class="bslot ${me.boosters[k] ? "" : "off"}" data-b="${k}" title="${BOOSTERS[k].name}"><span class="e">${BOOSTERS[k].icon}</span>${me.boosters[k] ? `<span class="cnt">${me.boosters[k]}</span>` : ""}</button>`).join("")}</div>`);
    box.appendChild(boosterRow);
    boosterRow.querySelectorAll(".bslot").forEach((b) => b.onclick = () => {
      const k = b.dataset.b;
      if (!me.boosters[k]) return toast(`${BOOSTERS[k].icon} ${BOOSTERS[k].name}: ${BOOSTERS[k].desc} (cómpralo en una casilla 🎁)`, 3000);
      if (!myTurn || s.phase !== "roll") return toast("Los boosters se usan en tu turno, antes de tirar");
      useBooster(k, b);
    });
    if (!myTurn) {
      const t = s.players[s.turnUid];
      const off = room && room.players && room.players[s.turnUid] && room.players[s.turnUid].online === false;
      if (off && room.host === myUid) {
        const b = h(`<button class="btn red sm">Saltar turno de ${esc(t.name)} (desconectado)</button>`);
        b.onclick = () => act({ type: "skip" }, true);
        box.appendChild(b);
      } else box.appendChild(h(`<div class="status small" style="text-align:center;padding:4px">${busy ? "…" : "Espera tu turno"}</div>`));
      return;
    }
    const add = (html, fn) => { const b = h(html); b.onclick = fn; box.appendChild(b); return b; };
    switch (s.phase) {
      case "roll":
        add(`<button class="btn roll-btn"><span class="e">🎲</span> TIRAR DADO${me.hongo ? " +1🍄" : ""}</button>`, () => act({ type: "roll", v: rollDie() }));
        break;
      case "ladder": {
        const row = h(`<div class="row gap"></div>`); box.appendChild(row);
        const a = h(`<button class="btn sm grow"><span class="e">🪜</span> Intentar (4-6)</button>`); a.onclick = () => act({ type: "ladder", v: rollDie() });
        const b = h(`<button class="btn ghost sm">Seguir</button>`); b.onclick = () => act({ type: "ladder", skip: true });
        row.append(a, b);
        break;
      }
      case "conduct": {
        const row = h(`<div class="row gap"></div>`); box.appendChild(row);
        const a = h(`<button class="btn blue sm grow"><span class="e">🚇</span> Pagar ${s.pending.cost}$</button>`); a.onclick = () => act({ type: "conduct", pay: true });
        const b = h(`<button class="btn ghost sm">No</button>`); b.onclick = () => act({ type: "conduct", pay: false });
        row.append(a, b);
        break;
      }
      case "bet": {
        let amount = Math.min(5, me.money);
        const row = h(`<div class="col gap"><div class="row gap center"><button class="btn ghost sm" data-d="-5">−5</button><div class="title-font" style="font-size:22px;min-width:70px;text-align:center" id="amt">${amount}$</div><button class="btn ghost sm" data-d="5">+5</button><button class="btn ghost sm" data-d="all">Todo</button></div>
          <div class="row gap"><button class="btn gold sm grow" id="betgo"><span class="e">🎰</span> Apostar y tirar</button><button class="btn ghost sm" id="nobet">No</button></div>
          <div class="small muted" style="text-align:center">Si sale 2 o 4 pierdes lo apostado. Con otro número ganas el doble.</div></div>`);
        box.appendChild(row);
        row.querySelectorAll("[data-d]").forEach((b) => b.onclick = () => {
          amount = b.dataset.d === "all" ? me.money : Math.max(1, Math.min(me.money, amount + +b.dataset.d));
          row.querySelector("#amt").textContent = amount + "$";
        });
        row.querySelector("#betgo").onclick = () => act({ type: "bet", amount, v: rollDie() });
        row.querySelector("#nobet").onclick = () => act({ type: "bet", amount: 0 });
        break;
      }
      case "shop": add(`<button class="btn gold"><span class="e">🛒</span> Abrir tienda</button>`, () => openShop(s)); openShop(s); break;
      case "pointsPick": add(`<button class="btn gold"><span class="e">🪙</span> Elegir jugador</button>`, () => openPick(s, "pointsPick")); openPick(s, "pointsPick"); break;
      case "cardTarget": add(`<button class="btn gold"><span class="e">🔄</span> Elegir jugador</button>`, () => openPick(s, "cardTarget")); openPick(s, "cardTarget"); break;
      case "question": break;
    }
  }

  function useBooster(k, btn) {
    if (k === "banana") {
      if (pickMode) { cancelPick(); return; }
      btn.classList.add("armed");
      fit();
      const hint = h(`<div class="pick-hint"><span class="e">🍌</span> Toca la casilla donde quieres la banana <button class="btn ghost sm">Cancelar</button></div>`);
      vp.appendChild(hint);
      hint.querySelector("button").onclick = cancelPick;
      pickMode = (cell) => { cancelPick(); act({ type: "use", booster: "banana", cell }); };
      function cancelPick() { pickMode = null; hint.remove(); btn.classList.remove("armed"); }
      return;
    }
    const b = BOOSTERS[k];
    if (k === "coquito") {
      confirmBox(`¿Lanzar el coquito? Todos los que estén en tu misma fila o columna vuelven a la SALIDA.`, "¡Lanzar!", "No").then((y) => y && act({ type: "use", booster: k }));
      return;
    }
    act({ type: "use", booster: k });
  }
  function cancelPick() { if (pickMode) { pickMode = null; vp.querySelector(".pick-hint")?.remove(); } }

  let shopModal = null;
  function openShop(s) {
    if (shopModal) return;
    const me = s.players[myUid];
    const content = h(`<div class="col gap" style="width:min(86vw,620px)"><div class="m-title"><span class="e">🛒</span> TIENDA DE BOOSTERS</div>
      <div class="small muted" style="text-align:center">Tienes <b style="color:#ffd23d">${me.money}$</b> · Los boosters se usan en tu turno antes de tirar</div>
      <div class="shop-grid">${BOOSTER_KEYS.map((k) => { const b = BOOSTERS[k]; return `<button class="shop-item ${me.money >= b.price ? "" : "no"}" data-b="${k}"><span class="e">${b.icon}</span><b>${b.name}</b><span>${b.desc}</span><div class="price">${b.price}$</div></button>`; }).join("")}</div>
      <button class="btn" id="done">LISTO</button></div>`);
    shopModal = modal(content, { closable: false });
    content.querySelectorAll(".shop-item").forEach((b) => b.onclick = () => {
      const k = b.dataset.b;
      if (me.money < BOOSTERS[k].price) return toast("No te alcanza el dinero");
      shopModal.close(); shopModal = null;
      act({ type: "buy", booster: k });
    });
    content.querySelector("#done").onclick = () => { shopModal.close(); shopModal = null; act({ type: "shopDone" }); };
  }

  let pickModal = null;
  function openPick(s, kind) {
    if (pickModal) return;
    let list = s.order.filter((u) => s.players[u]);
    if (kind === "cardTarget") list = list.filter((u) => u !== s.pending.drawer && !(s.players[u].star > 0));
    const title = kind === "pointsPick" ? "¿Quién saca la tarjeta?" : (s.pending.card === 3 ? "¿Con quién cambias de lugar?" : "¿Con quién cambias boosters?");
    const content = h(`<div class="col gap"><div class="m-title">${title}</div><div class="pick-list">${list.map((u) => `<button class="pick" data-u="${u}">${pawnIcon(s.players[u].pawn, 46, 60)}${esc(s.players[u].name)}${isMe(u) ? " (tú)" : ""}<span class="small muted">casilla ${s.players[u].pos}</span></button>`).join("")}</div></div>`);
    pickModal = modal(content, { closable: false });
    content.querySelectorAll(".pick").forEach((b) => b.onclick = () => { pickModal.close(); pickModal = null; act({ type: kind, target: b.dataset.u }); });
  }

  // ---------- pregunta visible para todos ----------
  function showQuestion(s) {
    const q = s.question;
    if (!q || s.phase !== "question") { closeQuestion(); return; }
    if (qShownFor === q.id + s.seq) return;
    closeQuestion();
    qShownFor = q.id + s.seq;
    const mine = q.asker === myUid;
    const content = h(`<div class="qbox"><div class="m-title"><span class="e">❓</span> PREGUNTA ${mine ? "PARA TI" : "PARA " + esc(name(s, q.asker)).toUpperCase()}</div>
      <div class="qtext">${esc(q.text)}</div>
      <div class="qopts">${q.options.map((o, i) => `<button class="qopt" data-i="${i}">${esc(o)}</button>`).join("")}</div>
      <div class="timer"><div style="width:100%"></div></div>
      ${mine ? "" : `<div class="small muted" style="text-align:center;margin-top:6px">Solo ${esc(name(s, q.asker))} puede responder</div>`}</div>`);
    qModal = modal(content, { closable: false });
    let left = 25;
    const bar = content.querySelector(".timer div");
    qTimer = setInterval(() => {
      left -= 1; bar.style.width = (left / 25) * 100 + "%";
      if (left <= 5 && left > 0) sfx.tick();
      if (left <= 0) { clearInterval(qTimer); qTimer = null; if (mine) answer(-1); }
    }, 1000);
    if (mine) content.querySelectorAll(".qopt").forEach((b) => b.onclick = () => answer(+b.dataset.i));
    function answer(i) {
      if (!qModal) return;
      content.querySelectorAll(".qopt").forEach((b) => (b.onclick = null));
      const correct = answers[q.id];
      const ok = correct === undefined ? true : i === correct;
      if (i >= 0) content.querySelector(`[data-i="${i}"]`).classList.add(ok ? "ok" : "bad");
      if (!ok && correct !== undefined) content.querySelector(`[data-i="${correct}"]`).classList.add("ok");
      if (i < 0) toast("¡Se acabó el tiempo!");
      setTimeout(() => act({ type: "answer", ok, choice: i }), 900);
    }
  }
  function closeQuestion() {
    if (qTimer) { clearInterval(qTimer); qTimer = null; }
    if (qModal) { qModal.close(); qModal = null; }
  }

  // ---------- acciones ----------
  let acting = false;
  async function act(action, anyone = false) {
    if (acting || busy || !latest) return;
    acting = true;
    try {
      const picker = () => {
        const q = nextQuestion();
        answers[q.id] = q.answer;
        sessionStorage.setItem("respuestas", JSON.stringify(answers));
        return q;
      };
      const next = applyAction(latest, myUid, action, Math.random, picker);
      const ok = await backend.pushState(code, latest.seq, next);
      if (!ok) toast("Hubo un cambio en la partida, intenta de nuevo");
      else enqueue(norm(JSON.parse(JSON.stringify(next))));
    } catch (e) { toast(e.message); }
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
    if (busy) return;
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
      drawTokens(s); drawBananas(s);
    }
    busy = false;
    if (shown) { renderHud(shown); showQuestion(shown); if (shown.status === "ended") onEnded(shown); }
  }

  async function onEnded(s) {
    if (ended) return;
    ended = true;
    closeQuestion();
    const ranking = s.order.filter((u) => s.players[u]).sort((a, b) => (a === s.winner ? -1 : b === s.winner ? 1 : s.players[b].pos - s.players[a].pos));
    const me = s.players[myUid];
    if (me && !statsSaved) {
      statsSaved = true;
      const won = s.winner === myUid;
      const earned = me.earned || 0;
      backend.addStats(myUid, { played: 1, won: won ? 1 : 0, lost: won ? 0 : 1, points: earned, xp: 20 + (won ? 100 : 0) + earned * 5, coquitos: myKills }).catch(() => {});
    }
    const content = h(`<div class="col gap" style="align-items:center;min-width:min(80vw,460px)"><div class="m-title"><span class="e">🏆</span> ${s.winner === myUid ? "¡GANASTE!" : `¡Ganó ${esc(name(s, s.winner))}!`}</div>
      <div class="col" style="gap:6px;width:100%">${ranking.map((u, i) => `<div class="prow ${u === s.winner ? "on" : ""}" style="font-size:13px"><b style="width:22px;text-align:center">${i + 1}</b>${pawnIcon(s.players[u].pawn, 30, 40)}<b class="grow">${esc(s.players[u].name)}</b><span>${s.players[u].pos >= FINISH ? "META" : "casilla " + s.players[u].pos}</span></div>`).join("")}</div>
      ${me ? `<div class="small muted">+${20 + (s.winner === myUid ? 100 : 0) + (me.earned || 0) * 5} XP</div>` : ""}
      <button class="btn">VOLVER AL MENÚ</button></div>`);
    const m = modal(content, { closable: true });
    content.querySelector("button").onclick = () => { m.close(); leaveGame(true); };
  }

  async function leaveGame(force) {
    if (!force && !(await confirmBox("¿Salir de la partida? Tu ficha saldrá del juego."))) return;
    voice.leave();
    if (latest && latest.status === "playing" && latest.players[myUid]) {
      const next = removePlayer(latest, myUid);
      await backend.pushState(code, latest.seq, next).catch(() => {});
    }
    await backend.leaveRoom(code, myUid).catch(() => {});
    app.room = null;
    homeScreen();
  }
  el.querySelector("#exit").onclick = () => leaveGame(false);

  // voz
  const mic = el.querySelector("#mic");
  const paintMic = () => {
    mic.classList.toggle("off", !voice.active);
    mic.innerHTML = `<span class="e">${voice.active && voice.muted ? "🔇" : "🎙️"}</span>${voice.active ? `<span class="dot">${voice.peerCount()}</span>` : ""}`;
  };
  const offVoice = voice.onChange(paintMic);
  paintMic();
  mic.onclick = async () => {
    try {
      if (!voice.active) { await voice.join(code, myUid); toast("Chat de voz activado"); }
      else if (!voice.muted) { voice.setMuted(true); toast("Micrófono silenciado (toca de nuevo para salir de la voz)"); }
      else { voice.leave(); toast("Saliste del chat de voz"); }
    } catch (e) { toast(e.message, 3000); }
    paintMic();
  };

  // ---------- arranque ----------
  backend.setPresence(code, myUid);
  const unsub = backend.watchRoom(code, (r) => {
    room = r;
    if (!r) { toast("La sala se cerró"); homeScreen(); return; }
    if (r.state) {
      const s = norm(r.state);
      if (!shown) { shown = s; latest = s; drawTokens(s); drawBananas(s); renderHud(s); showQuestion(s); if (s.status === "ended") onEnded(s); }
      else enqueue(s);
    }
    if (shown && !busy) renderHud(shown);
  });

  show(el, () => {
    unsub && unsub(); offVoice(); closeQuestion();
    window.removeEventListener("resize", onResize);
    unmountFx && unmountFx();
  });
  unmountFx = mountFx(document.body);
  requestAnimationFrame(() => fit(null));
  renderBoardImage(1.5).then((url) => {
    img.src = url;
    el.querySelector(".loading").remove();
    fit(null);
  }).catch((e) => {
    console.error(e);
    // si falla la conversión a imagen, se usa el SVG directo
    const holder = document.createElement("div");
    holder.innerHTML = buildBoardSVG();
    const svg = holder.firstElementChild; svg.style.position = "absolute"; svg.style.left = "0"; svg.style.top = "0";
    world.insertBefore(svg, ov); img.remove();
    el.querySelector(".loading")?.remove();
  });
}
