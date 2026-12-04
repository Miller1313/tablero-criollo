import { h, show, esc, confirmBox, modal } from "../ui.js";
import { wallet, claimDaily, DAILY } from "../game/progress.js";
import { sfx } from "../fx/sound.js";
import { fx, mountFx } from "../fx/effects.js";
import { backend } from "../net/backend.js";
import { app, levelFromXp } from "../store.js";
import { pawnIcon } from "../render/pawns.js";
import { jungleBg } from "./common.js";
import { playScreen } from "./play.js";
import { pawnScreen } from "./pawn.js";
import { recordsScreen } from "./records.js";
import { settingsScreen } from "./settings.js";
import { shopScreen } from "./shop.js";
import { friendsScreen, rankingScreen, friendCode } from "./friends.js";
import { gameScreen } from "./game.js";

export function homeScreen() {
  const p = app.profile || {};
  const st = p.stats || {};
  const lv = levelFromXp(st.xp || 0);
  // La pantalla de inicio es la imagen tal cual; encima van zonas táctiles en cada botón dibujado
  const pct = (x, y, w, hh) => `left:${(x / 16.72).toFixed(2)}%;top:${(y / 9.41).toFixed(2)}%;width:${(w / 16.72).toFixed(2)}%;height:${(hh / 9.41).toFixed(2)}%`;
  const ach = Object.keys(p.ach || {}).length;
  const el = h(`<div class="home4">
    <div class="h4-side" style="background-image:url(bg/home_art.jpg)"></div>
    <div class="h4-art">
      <img src="bg/home_art.jpg" alt="">
      <button class="hs" id="b-prof" style="${pct(50, 20, 410, 110)}" aria-label="Perfil"></button>
      <div class="h4-name" style="${pct(182, 32, 255, 80)}"><b>${esc(app.user.name)}</b><small>Nivel ${lv.level}</small><span class="h4-xp"><i style="width:${Math.round(lv.progress * 100)}%"></i></span></div>
      <div class="h4-av" style="${pct(68, 28, 95, 95)}">${pawnIcon(p.pawn || { id: "rubi" }, 40, 52)}</div>
      <div class="h4-num" style="${pct(918, 38, 125, 46)}" id="coins">${wallet().coins.toLocaleString("es")}</div>
      <div class="h4-num" style="${pct(1250, 38, 110, 46)}">${ach}</div>
      <button class="hs round" id="b-coins" style="${pct(840, 25, 285, 75)}" aria-label="Monedas"></button>
      <button class="hs round" id="b-gems" style="${pct(1165, 25, 280, 75)}" aria-label="Logros"></button>
      <button class="hs round" id="b-set" style="${pct(1543, 22, 95, 95)}" aria-label="Ajustes"></button>
      <div id="resume" class="h4-resume"></div>
      <button class="hs pill" id="b-play" style="${pct(530, 545, 615, 160)}" aria-label="Jugar"></button>
      <button class="hs" id="b-shop" style="${pct(178, 742, 228, 150)}" aria-label="Tienda"></button>
      <button class="hs" id="b-rec" style="${pct(452, 742, 228, 150)}" aria-label="Logros"></button>
      <button class="hs" id="b-rank" style="${pct(722, 742, 228, 150)}" aria-label="Ranking"></button>
      <button class="hs" id="b-ev" style="${pct(997, 742, 228, 150)}" aria-label="Eventos"></button>
      <button class="hs" id="b-fr" style="${pct(1272, 742, 228, 150)}" aria-label="Amigos"></button>
    </div>
  </div>`);
  el.querySelector("#b-gems").onclick = () => recordsScreen();
  el.querySelector("#b-play").onclick = () => playScreen();
  el.querySelector("#b-prof").onclick = () => pawnScreen();
  el.querySelector("#b-shop").onclick = () => shopScreen();
  el.querySelector("#b-coins").onclick = () => shopScreen("dados");
  el.querySelector("#b-rec").onclick = () => recordsScreen();
  el.querySelector("#b-rank").onclick = () => rankingScreen();
  el.querySelector("#b-ev").onclick = () => eventsBox();
  el.querySelector("#b-fr").onclick = () => friendsScreen();
  el.querySelector("#b-set").onclick = () => settingsScreen();
  show(el);
  dailyPopup(el);
  touchProfile();
  checkResume(el);
}

async function touchProfile() {
  try {
    const uid = app.user.uid;
    await backend.saveProfile(uid, { name: app.user.name, lastSeen: Date.now(), fcode: friendCode() });
    backend.setFriendCode(friendCode(), uid);
  } catch {}
}

// volver a una partida que quedó abierta
async function checkResume(el) {
  const code = localStorage.getItem("ultima_sala");
  if (!code) return;
  try {
    const r = await backend.getRoom(code);
    if (!r || r.status !== "playing" || !r.players || !r.players[app.user.uid] || !r.state || r.state.status !== "playing") { localStorage.removeItem("ultima_sala"); return; }
    const box = el.querySelector("#resume");
    if (!box) return;
    box.innerHTML = `<button class="h3-resume"><span class="e">⏯️</span> Volver a la partida ${esc(code)}</button>`;
    box.querySelector("button").onclick = async () => { await backend.updatePlayer(code, app.user.uid, { online: true }).catch(() => {}); gameScreen(code); };
  } catch {}
}

function eventsBox() {
  const content = h(`<div class="col gap" style="align-items:center;width:min(84vw,480px)"><div class="m-title"><span class="e">📅</span> EVENTOS</div>
    <div class="man-row"><span class="e">🎁</span><div><b>Premio diario</b><p>Entra cada día: el premio sube hasta 100 monedas el día 7.</p></div></div>
    <div class="man-row"><span class="e">🏆</span><div><b>Torneo de 5 partidas</b><p>Crea una sala y elige "Torneo". El campeón gana 150 monedas.</p></div></div>
    <div class="man-row"><span class="e">🦝</span><div><b>Tiempo de saqueo</b><p>Aparece al azar en cualquier partida.</p></div></div>
    <button class="btn" id="ok">CERRAR</button></div>`);
  const m = modal(content, { closable: true });
  content.querySelector("#ok").onclick = () => m.close();
}

let dailyAsked = false;
async function dailyPopup(el) {
  if (dailyAsked) return;
  dailyAsked = true;
  const r = await claimDaily().catch(() => null);
  if (!r) return;
  const days = DAILY.map((v, i) => `<div class="dday ${i < r.streak ? "got" : ""} ${i === r.streak - 1 ? "now" : ""}"><small>Día ${i + 1}</small><span class="e">${i === 6 ? "💎" : "🪙"}</span><b>${v}</b></div>`).join("");
  const content = h(`<div class="col gap" style="align-items:center;width:min(86vw,560px)"><div class="m-title"><span class="e">🎁</span> PREMIO DIARIO</div>
    <div class="days">${days}</div>
    <div class="m-text" style="margin:0">¡Ganaste <b style="color:#ffd23d">${r.amount} monedas</b>! Entra mañana para ganar más.</div>
    <button class="btn gold">¡CHÉVERE!</button></div>`);
  const m = modal(content, { closable: true });
  sfx.coin();
  if (!document.querySelector(".fx-layer")) mountFx(document.body);
  setTimeout(() => fx.coins(innerWidth / 2, innerHeight / 2, 24, "🪙"), 200);
  content.querySelector("button").onclick = () => m.close();
  const c = el.querySelector("#coins"); if (c) c.textContent = wallet().coins;
}
