import { h, show, toast, esc, confirmBox } from "../ui.js";
import { backend } from "../net/backend.js";
import { app } from "../store.js";
import { pawnIcon } from "../render/pawns.js";
import { jungleBg, topBar } from "./common.js";
import { homeScreen } from "./home.js";
import { gameScreen } from "./game.js";
import { newGame } from "../game/engine.js";
import { THEME_KEYS } from "../render/board.js";
import { sfx } from "../fx/sound.js";
import { voice } from "../net/voice.js";

const me = () => ({ uid: app.user.uid, name: app.user.name, pawn: (app.profile && app.profile.pawn) || { id: "rubi" } });

export function playScreen() {
  const el = h(`<div>${jungleBg()}<div class="page" style="align-items:center;justify-content:center;gap:5vw">
    <div class="glass col" style="padding:22px;gap:12px;align-items:center;width:min(40vw,360px)">
      <span class="e" style="font-size:calc(var(--u)*12)">🏠</span>
      <div class="h2">NUEVA PARTIDA</div>
      <div class="muted small" style="text-align:center">Crea una sala y comparte el código con tus panas</div>
      <button class="btn" id="create">CREAR PARTIDA</button>
    </div>
    <div class="glass col" style="padding:22px;gap:12px;align-items:center;width:min(40vw,360px)">
      <span class="e" style="font-size:calc(var(--u)*12)">🔑</span>
      <div class="h2">UNIRSE</div>
      <input id="code" maxlength="5" placeholder="CÓDIGO" style="text-align:center;font-family:'Archivo Black';letter-spacing:6px;text-transform:uppercase">
      <button class="btn blue" id="join">ENTRAR A LA SALA</button>
    </div>
  </div></div>`);
  el.appendChild(topBar("JUGAR", () => homeScreen()));
  el.querySelector("#create").onclick = async (e) => {
    e.target.disabled = true;
    try { const code = await backend.createRoom(me()); lobbyScreen(code); }
    catch (err) { toast(err.message); e.target.disabled = false; }
  };
  el.querySelector("#join").onclick = async (e) => {
    const code = el.querySelector("#code").value.trim().toUpperCase();
    if (code.length !== 5) return toast("El código tiene 5 letras");
    e.target.disabled = true;
    try { await backend.joinRoom(code, me()); lobbyScreen(code); }
    catch (err) { toast(err.message); e.target.disabled = false; }
  };
  show(el);
}

export function lobbyScreen(code) {
  app.room = code;
  backend.setPresence(code, app.user.uid);
  const el = h(`<div>${jungleBg()}<div class="page">
    <div class="glass col" style="flex:.9;padding:16px;align-items:center;justify-content:center;gap:10px">
      <div class="muted small">Código de la sala</div>
      <div class="code-big">${code}</div>
      <div class="row gap"><button class="btn gold sm" id="share"><span class="e">📤</span> Compartir</button><button class="btn ghost sm" id="mic"><span class="e">🎙️</span> Voz</button></div>
      <div class="muted small" id="status" style="text-align:center">Esperando jugadores…</div>
      <button class="btn" id="start" style="display:none">¡EMPEZAR!</button>
    </div>
    <div class="glass col" style="flex:1.4;padding:14px;gap:8px;min-width:0">
      <div class="h2" style="font-size:calc(var(--u)*3.6)" id="count">JUGADORES</div>
      <div class="plist" id="plist"></div>
    </div>
  </div></div>`);
  let started = false, lastCount = 0;
  const leave = async () => {
    if (await confirmBox("¿Salir de la sala?")) { voice.leave(); await backend.leaveRoom(code, app.user.uid).catch(() => {}); app.room = null; homeScreen(); }
  };
  el.appendChild(topBar("SALA", leave));
  el.querySelector("#share").onclick = async () => {
    const text = `¡Juega conmigo! Abre la app y entra con el código ${code}`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(code); toast("Código copiado"); } }
    catch { try { await navigator.clipboard.writeText(code); toast("Código copiado"); } catch {} }
  };
  const mic = el.querySelector("#mic");
  mic.onclick = () => voice.toggle(code, app.user.uid).then(() => mic.classList.toggle("gold", voice.active)).catch((e) => toast(e.message));
  if (voice.active) mic.classList.add("gold");
  const unsub = backend.watchRoom(code, (room) => {
    if (!room) { toast("La sala ya no existe"); homeScreen(); return; }
    const players = Object.entries(room.players || {}).sort((a, b) => a[1].joinedAt - b[1].joinedAt);
    if (!room.players || !room.players[app.user.uid]) { if (!started) { toast("Saliste de la sala"); homeScreen(); } return; }
    if (players.length > lastCount && lastCount) sfx.join();
    lastCount = players.length;
    el.querySelector("#count").textContent = `JUGADORES · ${players.length}`;
    el.querySelector("#plist").innerHTML = players.map(([uid, p]) => `<div class="pitem ${p.online === false ? "off" : ""}">
      ${uid === room.host ? '<span class="host e">👑</span>' : ""}${pawnIcon(p.pawn, 54, 70)}<div>${esc(p.name)}${uid === app.user.uid ? " (tú)" : ""}</div>${p.voice ? '<span class="e small">🎙️</span>' : ""}</div>`).join("");
    const isHost = room.host === app.user.uid;
    const st = el.querySelector("#start");
    st.style.display = isHost ? "" : "none";
    el.querySelector("#status").textContent = isHost ? (players.length < 2 ? "Puedes empezar solo para probar, o esperar a tus panas" : "¡Todo listo! Empieza cuando quieras") : "Esperando a que el anfitrión empiece…";
    if (room.status === "playing" && room.state && !started) {
      started = true;
      unsub && unsub();
      gameScreen(code);
    }
  });
  el.querySelector("#start").onclick = async (e) => {
    e.target.disabled = true;
    const snapshot = await new Promise((res) => { const u = backend.watchRoom(code, (r) => { setTimeout(() => u && u(), 0); res(r); }); });
    const players = Object.entries(snapshot.players || {}).filter(([, p]) => p.online !== false).sort((a, b) => a[1].joinedAt - b[1].joinedAt).map(([uid, p]) => ({ uid, name: p.name, pawn: p.pawn }));
    await backend.startGame(code, newGame(players, Math.random, THEME_KEYS[Math.floor(Math.random() * THEME_KEYS.length)]));
  };
  show(el, () => unsub && unsub());
}
