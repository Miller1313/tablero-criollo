import { h, show, esc, confirmBox, modal } from "../ui.js";
import { wallet, claimDaily, DAILY } from "../game/progress.js";
import { sfx } from "../fx/sound.js";
import { fx, mountFx } from "../fx/effects.js";
import { backend } from "../net/backend.js";
import { app, levelFromXp } from "../store.js";
import { pawnIcon } from "../render/pawns.js";
import { menuBg } from "./common.js";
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
  const ach = Object.keys(p.ach || {}).length;
  // Menú principal (Fase 3): jerarquía clara — JUGAR protagonista, perfil y saldo arriba, accesos secundarios en un dock.
  const dock = [["b-cz", "🎨", "Personalizar"], ["b-shop", "🛒", "Tienda"], ["b-rec", "🏅", "Logros"], ["b-rank", "📊", "Ranking"], ["b-ev", "📅", "Eventos"], ["b-fr", "👥", "Amigos"]];
  const el = h(`<div class="home5">${menuBg()}
    <header class="h5-top">
      <button class="h5-prof" id="b-prof" aria-label="Perfil"><span class="h5-av">${pawnIcon(p.pawn || { id: "rubi" }, 40, 52)}</span>
        <span class="h5-id"><b>${esc(app.user.name)}</b><small>Nivel ${lv.level}</small><span class="h5-xp"><i style="width:${Math.round(lv.progress * 100)}%"></i></span></span></button>
      <div class="grow"></div>
      <button class="h5-pill" id="b-coins" aria-label="Monedas"><span class="e">🪙</span><b id="coins">${wallet().coins.toLocaleString("es")}</b><em>+</em></button>
      <button class="h5-pill" id="b-gems" aria-label="Logros"><span class="e">🏆</span><b>${ach}</b></button>
      <button class="h5-round" id="b-set" aria-label="Ajustes"><span class="e">⚙️</span></button>
    </header>
    <main class="h5-main">
      <section class="h5-hero">
        <img class="h5-logo" src="logo.png" alt="Cocotazo">
        <p class="h5-tag">El juego de mesa criollo, en línea con tus panas</p>
        <button class="h5-play" id="b-play"><span class="h5-play-in"><span class="e">🎲</span> JUGAR</span></button>
        <div id="resume" class="h5-resume"></div>
      </section>
      <section class="h5-show" aria-hidden="true"><div class="h5-stage"><div class="h5-glow"></div><div class="h5-ped"></div><div class="h5-pawn">${pawnIcon(p.pawn || { id: "rubi" }, 120, 156)}</div></div>
        <div class="h5-stats"><span><b>${st.won || 0}</b>victorias</span><span><b>${st.played || 0}</b>partidas</span></div></section>
    </main>
    <nav class="h5-dock">${dock.map(([id, ic, t], i) => `<button class="h5-dk" id="${id}" style="--i:${i}"><span class="h5-dk-ic"><span class="e">${ic}</span></span><small>${t}</small></button>`).join("")}</nav>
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
  el.querySelector("#b-cz").onclick = () => import("./custom.js").then((m) => m.customScreen());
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
    box.innerHTML = `<button class="h3-resume h5-res"><span class="e">⏯️</span> Volver a la partida ${esc(code)}</button>`;
    box.querySelector("button").onclick = async () => { await backend.updatePlayer(code, app.user.uid, { online: true }).catch(() => {}); gameScreen(code); };
  } catch {}
}

function eventsBox() {
  const content = h(`<div class="col gap" style="align-items:center;width:min(84vw,480px)"><div class="m-title"><span class="e">📅</span> EVENTOS</div>
    <div class="man-row"><span class="e">🎁</span><div><b>Premio diario</b><p>Entra cada día: el premio sube hasta 100 monedas el día 7.</p></div></div>
    <div class="man-row"><span class="e">🏆</span><div><b>Torneo de 5 partidas</b><p>Crea una sala y elige "Torneo". El campeón gana 150 monedas.</p></div></div>
    <div class="man-row"><span class="e">🦝</span><div><b>Tiempo de saqueo</b><p>Aparece al azar en cualquier partida.</p></div></div>
    <button class="btn" id="ok">CERRAR</button></div>`);
  const m = modal(content, { closable: true, cls: "gc gc-confirm" });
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
