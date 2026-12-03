import { h, show, esc, confirmBox } from "../ui.js";
import { backend } from "../net/backend.js";
import { app, levelFromXp } from "../store.js";
import { pawnIcon } from "../render/pawns.js";
import { jungleBg } from "./common.js";
import { APP_NAME } from "../config.js";
import { playScreen } from "./play.js";
import { pawnScreen } from "./pawn.js";
import { recordsScreen } from "./records.js";
import { settingsScreen } from "./settings.js";

export function homeScreen() {
  const p = app.profile || {};
  const st = p.stats || {};
  const lv = levelFromXp(st.xp || 0);
  const el = h(`<div>${jungleBg()}
    <div class="home">
      <div class="home-left">
        <div class="logo" style="font-size:calc(var(--u)*7.5)">${esc(APP_NAME)}</div>
        <div class="pedestal" style="animation:float 3s ease-in-out infinite">${pawnIcon(p.pawn || { id: "rubi" }, 130, 168)}</div>
        <div class="glass profile-chip">
          <div class="iconbtn" style="width:44px;height:44px;font-size:15px;font-family:'Archivo Black';color:#4a2e02">${lv.level}</div>
          <div><div class="title-font" style="font-size:calc(var(--u)*3.4)">${esc(app.user.name)}${app.user.guest ? ' <span class="muted small">(invitado)</span>' : ""}</div>
          <div class="muted small">Nivel ${lv.level} · ${st.won || 0} victorias</div><div class="xpbar"><div style="width:${Math.round(lv.progress * 100)}%"></div></div></div>
        </div>
      </div>
      <div class="menu-grid">
        <button class="menu-btn play" id="b-play"><span class="e">🎲</span>JUGAR<small style="font-size:calc(var(--u)*2.8)">Crear o unirse a una partida</small></button>
        <button class="menu-btn b1" id="b-pawn"><span class="e">🎨</span>MI FICHA<small>Elige o píntala</small></button>
        <button class="menu-btn b2" id="b-rec"><span class="e">🏆</span>RÉCORDS<small>Victorias y nivel</small></button>
        <button class="menu-btn b3" id="b-set"><span class="e">⚙️</span>AJUSTES<small>Sonido y más</small></button>
        <button class="menu-btn" id="b-out" style="background:rgba(0,0,0,.35);border-color:var(--line);box-shadow:none"><span class="e">🚪</span>SALIR<small>Cerrar sesión</small></button>
      </div>
    </div></div>`);
  el.querySelector("#b-play").onclick = () => playScreen();
  el.querySelector("#b-pawn").onclick = () => pawnScreen();
  el.querySelector("#b-rec").onclick = () => recordsScreen();
  el.querySelector("#b-set").onclick = () => settingsScreen();
  el.querySelector("#b-out").onclick = async () => { if (await confirmBox("¿Cerrar sesión?")) backend.signOut(); };
  show(el);
}
