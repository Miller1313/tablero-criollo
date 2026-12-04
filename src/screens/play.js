import { h, show, toast, esc, confirmBox, modal } from "../ui.js";
import { backend } from "../net/backend.js";
import { app } from "../store.js";
import { pawnIcon } from "../render/pawns.js";
import { jungleBg, topBar } from "./common.js";
import { homeScreen } from "./home.js";
import { gameScreen } from "./game.js";
import { newGame } from "../game/engine.js";
import { BOARD_KEYS } from "../data/board.js";
import { inviteFriends } from "./friends.js";
import { PAWNS, FIGS } from "../render/pawns.js";
import { sfx } from "../fx/sound.js";
import { voice } from "../net/voice.js";

const BOT_NAMES = ["Pedrito", "La Chama", "El Catire", "Doña Rosa", "Juancho", "Mariela", "El Gocho", "Yoli"];
export function makeBot(existing) {
  const used = new Set(Object.values(existing || {}).map((p) => p.name));
  const nm = "🤖 " + (BOT_NAMES.find((n) => !used.has("🤖 " + n)) || "Bot " + (Object.keys(existing || {}).length + 1));
  const pool = [...FIGS.filter((f) => !f.price), ...PAWNS];
  const pawn = { id: pool[Math.floor(Math.random() * pool.length)].id };
  return ["bot_" + Math.random().toString(36).slice(2, 9), { name: nm, pawn, joinedAt: Date.now(), online: true, bot: true }];
}
export const randomBoard = (not) => { const ks = BOARD_KEYS.filter((k) => k !== not); return ks[Math.floor(Math.random() * ks.length)]; };

export const myPlayer = () => me();
const me = () => ({ uid: app.user.uid, name: app.user.name, pawn: (app.profile && app.profile.pawn) || { id: "rubi" }, dice: (app.profile && app.profile.dice) || "clasico" });

export function playScreen() {
  const el = h(`<div>${jungleBg()}<div class="page" style="align-items:center;justify-content:center;gap:3vw">
    <div class="glass col" style="padding:18px;gap:10px;align-items:center;width:min(30vw,300px)">
      <span class="e" style="font-size:calc(var(--u)*10)">🏠</span>
      <div class="h2">NUEVA PARTIDA</div>
      <div class="muted small" style="text-align:center">Crea una sala y comparte el código con tus panas</div>
      <button class="btn" id="create">CREAR PARTIDA</button>
    </div>
    <div class="glass col" style="padding:18px;gap:10px;align-items:center;width:min(30vw,300px)">
      <span class="e" style="font-size:calc(var(--u)*10)">🤖</span>
      <div class="h2">VS. MÁQUINA</div>
      <div class="muted small" style="text-align:center">Juega contra bots. También puedes agregar bots en una sala con amigos</div>
      <button class="btn gold" id="bots">JUGAR CON BOTS</button>
    </div>
    <div class="glass col" style="padding:18px;gap:10px;align-items:center;width:min(30vw,300px)">
      <span class="e" style="font-size:calc(var(--u)*10)">🔑</span>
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
  el.querySelector("#bots").onclick = async (e) => {
    e.target.disabled = true;
    try {
      const code = await backend.createRoom(me());
      const add = {};
      for (let i = 0; i < 3; i++) { const [id, b] = makeBot(add); add[id] = b; }
      for (const id in add) await backend.updatePlayer(code, id, add[id]);
      lobbyScreen(code);
    } catch (err) { toast(err.message); e.target.disabled = false; }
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
      <div class="col gap" id="hostCtl" style="display:none;align-items:center;gap:8px">
        <div class="seg" id="mode"><button data-m="normal" class="on">Partida normal</button><button data-m="torneo"><span class="e">🏆</span> Torneo (5)</button></div>
        <div class="row gap"><button class="btn ghost sm" id="addBot"><span class="e">🤖</span> Agregar bot</button><button class="btn ghost sm" id="invF"><span class="e">📨</span> Invitar amigos</button></div>
      </div>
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
  voice.join(code, app.user.uid).catch(() => {});
  mic.onclick = () => voice.toggle(code, app.user.uid).then(() => { mic.classList.toggle("gold", voice.micOn); toast(voice.micOn ? "Micrófono encendido" : "Micrófono apagado"); }).catch((e) => toast(e.message));
  if (voice.micOn) mic.classList.add("gold");
  const unsub = backend.watchRoom(code, (room) => {
    if (!room) { toast("La sala ya no existe"); homeScreen(); return; }
    const players = Object.entries(room.players || {}).sort((a, b) => a[1].joinedAt - b[1].joinedAt);
    if (!room.players || !room.players[app.user.uid]) { if (!started) { toast("Saliste de la sala"); homeScreen(); } return; }
    if (players.length > lastCount && lastCount) sfx.join();
    lastCount = players.length;
    el.querySelector("#count").textContent = `JUGADORES · ${players.length}`;
    const isHost = room.host === app.user.uid;
    curRoom = room;
    el.querySelector("#plist").innerHTML = players.map(([uid, p]) => `<div class="pitem ${p.online === false ? "off" : ""}">
      ${uid === room.host ? '<span class="host e">👑</span>' : ""}${pawnIcon(p.pawn, 54, 70)}<div>${esc(p.name)}${uid === app.user.uid ? " (tú)" : ""}</div>${p.voice ? '<span class="e small">🎙️</span>' : ""}${p.bot && isHost ? `<button class="xbtn kick" data-k="${uid}">✕</button>` : ""}</div>`).join("");
    el.querySelectorAll(".kick").forEach((b) => b.onclick = () => backend.leaveRoom(code, b.dataset.k));
    const st = el.querySelector("#start");
    st.style.display = isHost ? "" : "none";
    el.querySelector("#hostCtl").style.display = isHost ? "flex" : "none";
    const mode = room.mode || "normal";
    el.querySelectorAll("#mode button").forEach((b) => b.classList.toggle("on", b.dataset.m === mode));
    if (!isHost) el.querySelector("#status").textContent = mode === "torneo" ? "🏆 Modo torneo: 5 partidas. ¡El que gane más es el campeón!" : "Esperando a que el anfitrión empiece…";
    if (isHost) el.querySelector("#status").textContent = players.length < 2 ? "Agrega bots 🤖 o espera a tus panas" : "¡Todo listo! Empieza cuando quieras";
    if (room.status === "playing" && room.state && !started) {
      started = true;
      unsub && unsub();
      gameScreen(code);
    }
  });
  let curRoom = null;
  el.querySelectorAll("#mode button").forEach((b) => b.onclick = () => backend.updateRoom(code, { mode: b.dataset.m }));
  el.querySelector("#invF").onclick = async () => {
    const prof = (await backend.getProfile(app.user.uid).catch(() => null)) || {};
    const fr = Object.entries(prof.friends || {});
    if (!fr.length) return toast("Agrega amigos en la pantalla AMIGOS");
    const c = h(`<div class="col gap" style="width:min(80vw,420px)"><div class="m-title">📨 Invitar amigos</div>${fr.map(([u, f]) => `<label class="prow"><input type="checkbox" value="${u}"> <b class="grow">${esc(f.name || "Amigo")}</b></label>`).join("")}<button class="btn" id="go">ENVIAR</button></div>`);
    const m = modal(c, { closable: true });
    c.querySelector("#go").onclick = () => { inviteFriends(code, [...c.querySelectorAll("input:checked")].map((x) => x.value)); m.close(); };
  };
  el.querySelector("#addBot").onclick = () => {
    const ps = (curRoom && curRoom.players) || {};
    if (Object.values(ps).filter((p) => p.bot).length >= 6) return toast("Máximo 6 bots");
    const [id, b] = makeBot(ps);
    backend.updatePlayer(code, id, b).catch((e) => toast(e.message));
  };
  el.querySelector("#start").onclick = async (e) => {
    e.target.disabled = true;
    const snapshot = await new Promise((res) => { const u = backend.watchRoom(code, (r) => { setTimeout(() => u && u(), 0); res(r); }); });
    await startMatch(code, snapshot, true);
  };
  show(el, () => unsub && unsub());
}

// Empieza una partida en la sala (también sirve para la revancha y la siguiente partida del torneo)
export async function startMatch(code, room, fresh = false, prevTheme = null) {
  const players = Object.entries(room.players || {}).filter(([, p]) => p.online !== false).sort((a, b) => a[1].joinedAt - b[1].joinedAt)
    .map(([uid, p]) => ({ uid, name: p.name, pawn: p.pawn, bot: !!p.bot, dice: p.dice || "clasico" }));
  const torneo = (room.mode || "normal") === "torneo";
  const tour = torneo ? (fresh || !room.tour || room.tour.done ? { total: 5, n: 1, wins: {} } : { ...room.tour, n: (room.tour.n || 1) + 1 }) : null;
  await backend.updateRoom(code, { tour: tour || null });
  await backend.startGame(code, newGame(players, Math.random, randomBoard(prevTheme)));
}
