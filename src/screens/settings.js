import { h, show, toast, confirmBox } from "../ui.js";
import { backend, isLocalMode } from "../net/backend.js";
import { app, settings, saveSettings } from "../store.js";
import { jungleBg, topBar } from "./common.js";
import { showManual } from "./manual.js";
import { checkUpdate } from "../net/update.js";
import { homeScreen } from "./home.js";
import { sfx } from "../fx/sound.js";
import { ambient } from "../fx/ambient.js";
import { APP_NAME } from "../config.js";
import { QUESTION_COUNT } from "../data/questions.js";

export function settingsScreen() {
  const sw = (k) => `<div class="switch ${settings[k] ? "on" : ""}" data-k="${k}"></div>`;
  const el = h(`<div>${jungleBg()}<div class="page">
    <div class="glass col" style="flex:1;padding:6px 20px;overflow:auto">
      <div class="set-row"><span><span class="e">🔊</span> Sonido (silenciar todo)</span>${sw("sound")}</div>
      <div class="set-row"><span><span class="e">🐦</span> Sonido ambiente (cascada y pájaros)</span>${sw("ambient")}</div>
      <div class="set-row"><span><span class="e">🎵</span> Música en la partida</span>${sw("music")}</div>
      <div class="set-row"><span><span class="e">🎚️</span> Volumen general</span><input type="range" min="0" max="1" step="0.05" value="${settings.volume}" id="vol"></div>
      <div class="set-row"><span><span class="e">🎶</span> Volumen de música y ambiente</span><input type="range" min="0" max="1" step="0.05" value="${settings.musicVol ?? 0.8}" id="mvol"></div>
      <div class="set-row"><span><span class="e">💥</span> Volumen de efectos</span><input type="range" min="0" max="1" step="0.05" value="${settings.sfxVol ?? 1}" id="svol"></div>
      <div class="set-row"><span><span class="e">📳</span> Vibración</span>${sw("vibrate")}</div>
      <div class="set-row"><span><span class="e">🔍</span> Zoom automático al mover</span>${sw("autoZoom")}</div>
      <div class="set-row"><span><span class="e">🥥</span> Escenario 3D (Cocotazo World)</span>${sw("board3d")}</div>
      <div class="set-row"><span><span class="e">🎮</span> Calidad gráfica 3D</span><div class="seg" id="q3d">${[["auto", "Auto"], ["bajo", "Baja"], ["medio", "Media"], ["alto", "Alta"]].map(([k, l]) => `<button data-q="${k}" class="${(settings.q3d || "auto") === k ? "on" : ""}">${l}</button>`).join("")}</div></div>
      <div class="set-row"><span><span class="e">🧊</span> Tablero inclinado (3D)</span>${sw("tilt3d")}</div>
      <div class="set-row"><span><span class="e">✨</span> Efectos especiales</span>${sw("effects")}</div>
    </div>
    <div class="glass col" style="flex:1;padding:12px 20px;gap:10px">
      <div class="set-row" style="border:none"><span>Nombre que ven los demás</span></div>
      <div class="row gap"><input id="nm" maxlength="16" value=""><button class="btn sm" id="saveName">Guardar</button></div>
      <div class="small muted" style="margin-top:6px">${APP_NAME} · versión 1.2 · ${QUESTION_COUNT}+ preguntas${isLocalMode() ? " · modo de prueba local" : ""}</div>
      <div class="grow"></div>
      <div class="row gap" style="flex-wrap:wrap"><button class="btn ghost sm" id="manual"><span class="e">📖</span> Cómo jugar</button><button class="btn gold sm" id="upd"><span class="e">⬇️</span> Buscar actualización</button></div>
      <button class="btn red sm" id="out">Cerrar sesión</button>
    </div>
  </div></div>`);
  el.appendChild(topBar("AJUSTES", () => homeScreen()));
  el.querySelector("#nm").value = app.user.name;
  el.querySelectorAll("#q3d button").forEach((b) => b.onclick = () => {
    saveSettings({ q3d: b.dataset.q });
    el.querySelectorAll("#q3d button").forEach((x) => x.classList.toggle("on", x === b));
    toast(b.dataset.q === "auto" ? "Calidad automática: se ajusta sola según cómo rinda tu teléfono" : "Se aplica en la próxima partida");
  });
  el.querySelectorAll(".switch").forEach((s) => s.onclick = () => {
    const k = s.dataset.k;
    saveSettings({ [k]: !settings[k] });
    s.classList.toggle("on", settings[k]);
    if (k === "sound" && settings.sound) sfx.coin();
    if (k === "ambient" || k === "sound") { if (settings.ambient && settings.sound) ambient.start(); else ambient.stop(); }
  });
  el.querySelector("#vol").oninput = (e) => { saveSettings({ volume: +e.target.value }); ambient.level(); };
  el.querySelector("#vol").onchange = () => sfx.coin();
  el.querySelector("#mvol").oninput = (e) => { saveSettings({ musicVol: +e.target.value }); ambient.level(); };
  el.querySelector("#svol").oninput = (e) => { saveSettings({ sfxVol: +e.target.value }); };
  el.querySelector("#svol").onchange = () => sfx.coin();
  el.querySelector("#saveName").onclick = async () => {
    const n = el.querySelector("#nm").value.trim();
    if (n.length < 3) return toast("Mínimo 3 letras");
    await backend.saveProfile(app.user.uid, { name: n });
    app.user.name = n; app.profile.name = n;
    toast("Nombre actualizado");
  };
  el.querySelector("#manual").onclick = () => showManual();
  el.querySelector("#upd").onclick = () => checkUpdate(true);
  el.querySelector("#out").onclick = async () => { if (await confirmBox("¿Cerrar sesión?")) backend.signOut(); };
  show(el);
}
