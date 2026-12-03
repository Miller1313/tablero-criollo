import { h, show, esc, confirmBox } from "../ui.js";
import { backend } from "../net/backend.js";
import { app, levelFromXp } from "../store.js";
import { pawnIcon } from "../render/pawns.js";
import { jungleBg } from "./common.js";
import { logoFull } from "../render/logo.js";
import { playScreen } from "./play.js";
import { pawnScreen } from "./pawn.js";
import { recordsScreen } from "./records.js";
import { settingsScreen } from "./settings.js";

export function homeScreen() {
  const p = app.profile || {};
  const st = p.stats || {};
  const lv = levelFromXp(st.xp || 0);
  const el = h(`<div>${jungleBg(false)}<div class="veil soft"></div>
    <div class="home2">
      <div class="home2-left">
        <div class="logo-wrap">${logoFull(340)}</div>
        <div class="profile2 glass2">
          <div class="pf-pawn">${pawnIcon(p.pawn || { id: "rubi" }, 46, 60)}</div>
          <div class="pf-info"><b>${esc(app.user.name)}${app.user.guest ? ' <span class="muted small">(invitado)</span>' : ""}</b>
            <div class="small muted">Nivel ${lv.level} · ${st.won || 0} victorias</div>
            <div class="xpbar"><div style="width:${Math.round(lv.progress * 100)}%"></div></div></div>
          <div class="lvl">${lv.level}</div>
        </div>
      </div>
      <div class="home2-right">
        <button class="play-btn" id="b-play"><span class="shine"></span><span class="e">🎲</span><div><b>JUGAR</b><small>Crear o unirse a una partida</small></div></button>
        <div class="tiles">
          <button class="tile t1" id="b-pawn"><span class="ic e">🎨</span><b>Mi ficha</b><small>Elige o píntala</small></button>
          <button class="tile t2" id="b-rec"><span class="ic e">🏆</span><b>Récords</b><small>Victorias y nivel</small></button>
          <button class="tile t3" id="b-set"><span class="ic e">⚙️</span><b>Ajustes</b><small>Sonido y más</small></button>
          <button class="tile t4" id="b-out"><span class="ic e">🚪</span><b>Salir</b><small>Cerrar sesión</small></button>
        </div>
      </div>
    </div></div>`);
  el.querySelector("#b-play").onclick = () => playScreen();
  el.querySelector("#b-pawn").onclick = () => pawnScreen();
  el.querySelector("#b-rec").onclick = () => recordsScreen();
  el.querySelector("#b-set").onclick = () => settingsScreen();
  el.querySelector("#b-out").onclick = async () => { if (await confirmBox("¿Cerrar sesión?")) backend.signOut(); };
  show(el);
}
