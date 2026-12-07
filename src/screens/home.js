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
  const ach = Object.keys(p.ach || {}).length;
  const el = h(\`<div class="home5">
    \${jungleBg(false)}
    <div class="home5-shade"></div>
    <div class="home5-glow glow-a"></div><div class="home5-glow glow-b"></div>
    <header class="home5-header">
      <div class="home5-brand"><img src="logo.png" alt="Cocotazo"><span>EL JUEGO DE MESA<br><b>PARA JUGAR CON TUS PANAS</b></span></div>
      <div class="home5-account">
        <button class="home5-profile" id="b-prof" aria-label="Perfil">
          <span class="home5-avatar">\${pawnIcon(p.pawn || { id: "rubi" }, 34, 44)}</span>
          <span><b>\${esc(app.user.name)}</b><small>Nivel \${lv.level}</small></span>
        </button>
        <button class="home5-resource" id="b-coins"><span>🪙</span><b>\${wallet().coins.toLocaleString("es")}</b></button>
        <button class="home5-resource" id="b-gems"><span>🏆</span><b>\${ach}</b></button>
        <button class="home5-settings" id="b-set" aria-label="Ajustes">⚙</button>
      </div>
    </header>
    <main class="home5-main">
      <section class="home5-hero">
        <div class="home5-kicker"><i></i> EL TABLERO ESTÁ LISTO</div>
        <h1>¿LISTO PARA<br><em>EL COCOTAZO?</em></h1>
        <p>Reúne a tus panas, mueve tu ficha y demuestra quién manda en el tablero.</p>
        <button class="home5-play" id="b-play"><span class="home5-play-icon">▶</span><span><b>JUGAR AHORA</b><small>Elige tu partida y comienza la aventura</small></span><span class="home5-play-arrow">↗</span></button>
        <div id="resume" class="home5-resume"></div>
      </section>
      <section class="home5-menu" aria-label="Menú principal">
        <button class="home5-tile tile-shop" id="b-shop"><span class="home5-tile-icon">🛍️</span><span><b>TIENDA</b><small>Personaliza tu juego</small></span><i>↗</i></button>
        <button class="home5-tile tile-rank" id="b-rank"><span class="home5-tile-icon">🥇</span><span><b>RANKING</b><small>Los mejores jugadores</small></span><i>↗</i></button>
        <button class="home5-tile tile-rec" id="b-rec"><span class="home5-tile-icon">🏆</span><span><b>LOGROS</b><small>Tus victorias</small></span><i>↗</i></button>
        <button class="home5-tile tile-friends" id="b-fr"><span class="home5-tile-icon">👥</span><span><b>AMIGOS</b><small>Juega acompañado</small></span><i>↗</i></button>
        <button class="home5-tile tile-events" id="b-ev"><span class="home5-tile-icon">🎁</span><span><b>EVENTOS</b><small>Premios y novedades</small></span><i>↗</i></button>
      </section>
    </main>
    <div class="home5-footer"><span>COCOTAZO <i>•</i> HECHO PARA JUGAR ENTRE PANAS</span><span>LVL \${lv.level}</span></div>
  </div>\`);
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
