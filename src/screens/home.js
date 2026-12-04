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
  const el = h(`<div class="home3">
    <div class="h3-bg">${jungleBg(false, "home")}<div class="h3-photo"></div><div class="h3-shade"></div></div>
    <div class="h3-top">
      <button class="h3-prof" id="b-prof">
        <span class="h3-av">${pawnIcon(p.pawn || { id: "rubi" }, 44, 56)}</span>
        <span class="h3-pi"><b>${esc(app.user.name)}</b><small>Nivel ${lv.level}</small><span class="h3-xp"><i style="width:${Math.round(lv.progress * 100)}%"></i></span></span>
      </button>
      <span class="grow"></span>
      <button class="h3-coins" id="b-coins"><span class="h3-coin">$</span><b id="coins">${wallet().coins.toLocaleString("es")}</b><span class="h3-plus">+</span></button>
      <button class="h3-gear" id="b-set" aria-label="Ajustes"><span class="e">⚙️</span></button>
    </div>
    <div class="h3-center">
      <img class="h3-logo" src="logo.png" alt="Cocotazo">
      <div id="resume"></div>
      <button class="h3-play" id="b-play"><span class="tri"></span>JUGAR</button>
    </div>
    <div class="h3-bottom">
      <button class="h3-btn" id="b-shop"><span class="e">🏪</span>TIENDA</button>
      <button class="h3-btn" id="b-rec"><span class="e">🏆</span>LOGROS</button>
      <button class="h3-btn" id="b-rank"><span class="e">📊</span>RANKING</button>
      <button class="h3-btn" id="b-ev"><span class="e">📅</span>EVENTOS</button>
      <button class="h3-btn" id="b-fr"><span class="e">👥</span>AMIGOS</button>
    </div>
  </div>`);
  el.querySelector("#b-play").onclick = () => playScreen();
  el.querySelector("#b-prof").onclick = () => pawnScreen();
  el.querySelector("#b-shop").onclick = () => shopScreen();
  el.querySelector("#b-coins").onclick = () => shopScreen("dados");
  el.querySelector("#b-rec").onclick = () => recordsScreen();
  el.querySelector("#b-rank").onclick = () => rankingScreen();
  el.querySelector("#b-ev").onclick = () => eventsBox();
  el.querySelector("#b-fr").onclick = () => friendsScreen();
  el.querySelector("#b-set").onclick = () => settingsScreen();
  // foto de fondo (si existe)
  const ph = new Image();
  ph.onload = () => { const d = el.querySelector(".h3-photo"); if (d) { d.style.backgroundImage = "url(bg/home.jpg)"; d.classList.add("on"); } };
  ph.src = "bg/home.jpg";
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
