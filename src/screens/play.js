import { h, show, toast, esc, confirmBox, modal } from "../ui.js";
import { backend } from "../net/backend.js";
import { app, myCos } from "../store.js";
import { pawnIcon } from "../render/pawns.js";
import { jungleBg, topBar } from "./common.js";
import { homeScreen } from "./home.js";
import { gameScreen } from "./game.js";
import { newGame } from "../game/engine.js";
import { BOARD_KEYS } from "../data/board.js";
import { THEMES } from "../render/board.js";
import { inviteFriends } from "./friends.js";
import { PAWNS, FIGS } from "../render/pawns.js";
import { sfx } from "../fx/sound.js";
import { voice } from "../net/voice.js";
import { ambient } from "../fx/ambient.js";

const BOT_NAMES = ["Pedrito", "La Chama", "El Catire", "Doña Rosa", "Juancho", "Mariela", "El Gocho", "Yoli"];
export function makeBot(existing) {
  const used = new Set(Object.values(existing || {}).map((p) => p.name));
  const nm = "🤖 " + (BOT_NAMES.find((n) => !used.has("🤖 " + n)) || "Bot " + (Object.keys(existing || {}).length + 1));
  const pool = [...FIGS.filter((f) => !f.price), ...PAWNS];
  const pawn = { id: pool[Math.floor(Math.random() * pool.length)].id };
  return ["bot_" + Math.random().toString(36).slice(2, 9), { name: nm, pawn, joinedAt: Date.now(), online: true, bot: true }];
}
export const randomBoard = (not) => { const ks = BOARD_KEYS.filter((k) => k !== not); return ks[Math.floor(Math.random() * ks.length)]; };
// mapa elegido en la sala: "random" (o vacío) = aleatorio; si no, el escenario escogido por el anfitrión
const mapName = (k) => (THEMES[k] && THEMES[k].name) || k;
const MAP_OPTS = () => [["random", "🎲 Aleatorio"], ...BOARD_KEYS.map((k) => [k, mapName(k)]).sort((a, b) => a[1].localeCompare(b[1], "es"))];
const pickedMap = (room) => (room && room.map && room.map !== "random" && BOARD_KEYS.includes(room.map) ? room.map : null);

export const myPlayer = () => me();
const me = () => ({ uid: app.user.uid, name: app.user.name, pawn: (app.profile && app.profile.pawn) || { id: "rubi" }, dice: (app.profile && app.profile.dice) || "clasico", cos: myCos() });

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
  ambient.start();
  const SEATS = 8;
  // Sala (rediseño): fondo = la ilustración del mapa elegido; arriba el código; carrusel de mapas;
  // abajo los asientos de los jugadores (los vacíos sirven para agregar bots) y el panel para empezar.
  const el = h(`<div class="sala">
    <div class="sala-bg"><div class="sala-img a"></div><div class="sala-img b"></div><div class="sala-tint"></div></div>
    <header class="sala-top">
      <button class="sala-back" id="back" aria-label="Salir de la sala"><span class="e">⬅️</span></button>
      <div class="sala-tt"><small>SALA</small><b id="mapTitle">Elige el mapa</b></div>
      <button class="sala-code" id="share" aria-label="Compartir código"><small>CÓDIGO</small><b>${code}</b><span class="e">📤</span></button>
      <button class="sala-ic" id="mic" aria-label="Voz"><span class="e">🎙️</span></button>
    </header>
    <section class="sala-maps">
      <div class="sala-sec"><span>MAPA</span><div class="sala-mode" id="mode"><button data-m="normal" class="on">Partida normal</button><button data-m="torneo"><span class="e">🏆</span> Torneo · 5</button></div></div>
      <div class="sala-strip" id="strip">${MAP_OPTS().map(([k, n]) => `<button class="mcard" data-k="${k}">
        <i style="background-image:url(${k === "random" ? "bg/mapas/mini/canaima.jpg" : `bg/mapas/mini/${k}.jpg`})"></i>${k === "random" ? '<em class="e">🎲</em>' : ""}<span>${esc(k === "random" ? "Aleatorio" : n)}</span></button>`).join("")}</div>
    </section>
    <section class="sala-bottom">
      <div class="sala-seats" id="seats"></div>
      <aside class="sala-go">
        <div class="sala-sum"><b id="cnt">1/8</b><small>JUGADORES</small><span id="modeTxt">Partida normal</span></div>
        <div class="sala-status" id="status">Esperando jugadores…</div>
        <div class="sala-acts"><button class="sbtn" id="invF"><span class="e">📨</span> Invitar</button><button class="sbtn" id="addBot"><span class="e">🤖</span> Bot</button></div>
        <button class="sala-start" id="start" style="display:none"><span class="e">🎲</span> ¡EMPEZAR!</button>
      </aside>
    </section>
  </div>`);
  let started = false, lastCount = 0, curRoom = null, isHost = false, shownBg = null, flip = false;
  const leave = async () => {
    if (await confirmBox("¿Salir de la sala?")) { voice.leave(); await backend.leaveRoom(code, app.user.uid).catch(() => {}); app.room = null; homeScreen(); }
  };
  el.querySelector("#back").onclick = leave;
  // fondo: la ilustración del mapa elegido (con "Aleatorio" van pasando todos)
  const imgA = el.querySelector(".sala-img.a"), imgB = el.querySelector(".sala-img.b");
  const setBg = (k) => {
    if (k === shownBg) return; shownBg = k;
    const nxt = flip ? imgA : imgB, cur = flip ? imgB : imgA; flip = !flip;
    nxt.style.backgroundImage = `url(bg/mapas/${k}.jpg)`; nxt.classList.add("on"); cur.classList.remove("on");
  };
  let slide = 0, randomTimer = null;
  const randomShow = (on) => {
    if (on && !randomTimer) { const run = () => { const ks = BOARD_KEYS; setBg(ks[slide++ % ks.length]); }; run(); randomTimer = setInterval(run, 4500); }
    if (!on && randomTimer) { clearInterval(randomTimer); randomTimer = null; }
  };
  el.querySelector("#share").onclick = async () => {
    const text = `¡Juega conmigo! Abre la app y entra con el código ${code}`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(code); toast("Código copiado"); } }
    catch { try { await navigator.clipboard.writeText(code); toast("Código copiado"); } catch {} }
  };
  const mic = el.querySelector("#mic");
  voice.join(code, app.user.uid).catch(() => {});
  mic.onclick = () => voice.toggle(code, app.user.uid).then(() => { mic.classList.toggle("on", voice.micOn); toast(voice.micOn ? "Micrófono encendido" : "Micrófono apagado"); }).catch((e) => toast(e.message));
  if (voice.micOn) mic.classList.add("on");
  const addBot = () => {
    const ps = (curRoom && curRoom.players) || {};
    if (Object.keys(ps).length >= SEATS) return toast("La sala está llena");
    if (Object.values(ps).filter((p) => p.bot).length >= 6) return toast("Máximo 6 bots");
    const [id, b] = makeBot(ps);
    sfx.select && sfx.select();
    backend.updatePlayer(code, id, b).catch((e) => toast(e.message));
  };
  const unsub = backend.watchRoom(code, (room) => {
    if (!room) { toast("La sala ya no existe"); homeScreen(); return; }
    const players = Object.entries(room.players || {}).sort((a, b) => a[1].joinedAt - b[1].joinedAt);
    if (!room.players || !room.players[app.user.uid]) { if (!started) { toast("Saliste de la sala"); homeScreen(); } return; }
    if (players.length > lastCount && lastCount) sfx.join();
    lastCount = players.length;
    isHost = room.host === app.user.uid;
    curRoom = room;
    el.classList.toggle("host", isHost);
    // asientos
    const seats = [];
    for (let i = 0; i < Math.max(SEATS, players.length); i++) {
      const pl = players[i];
      if (pl) {
        const [uid, p] = pl;
        seats.push(`<div class="seat ${p.online === false ? "off" : ""} ${uid === app.user.uid ? "me" : ""} ${p.bot ? "bot" : ""}">
          ${uid === room.host ? '<span class="crown e">👑</span>' : ""}${p.voice ? '<span class="vc e">🎙️</span>' : ""}
          <div class="av">${pawnIcon(p.pawn, 46, 60)}</div><b>${esc(p.name)}</b><small>${uid === app.user.uid ? "Tú" : p.bot ? "Bot" : uid === room.host ? "Anfitrión" : p.online === false ? "Desconectado" : "Listo"}</small>
          ${p.bot && isHost ? `<button class="kick" data-k="${uid}" aria-label="Quitar bot">✕</button>` : ""}</div>`);
      } else seats.push(isHost ? `<button class="seat empty add" aria-label="Agregar bot"><span class="e">➕</span><small>Agregar bot</small></button>` : `<div class="seat empty"><span class="dots">•••</span><small>Libre</small></div>`);
    }
    el.querySelector("#seats").innerHTML = seats.join("");
    el.querySelectorAll(".kick").forEach((b) => b.onclick = (ev) => { ev.stopPropagation(); backend.leaveRoom(code, b.dataset.k); });
    el.querySelectorAll(".seat.add").forEach((b) => b.onclick = addBot);
    el.querySelector("#start").style.display = isHost ? "" : "none";
    el.querySelector(".sala-acts").style.display = isHost ? "" : "none";
    const mode = room.mode || "normal";
    el.querySelectorAll("#mode button").forEach((b) => { b.classList.toggle("on", b.dataset.m === mode); b.disabled = !isHost && b.dataset.m !== mode; });
    const pm = pickedMap(room), sel = pm || "random";
    el.querySelectorAll(".mcard").forEach((c) => { c.classList.toggle("on", c.dataset.k === sel); c.classList.toggle("lock", !isHost); });
    el.querySelector("#mapTitle").textContent = pm ? mapName(pm) : "🎲 Mapa aleatorio";
    if (pm) { randomShow(false); setBg(pm); } else randomShow(true);
    el.querySelector("#cnt").textContent = `${players.length}/${SEATS}`;
    el.querySelector("#modeTxt").textContent = mode === "torneo" ? "🏆 Torneo de 5 partidas" : "Partida normal";
    const st = el.querySelector("#status");
    if (!isHost) st.textContent = mode === "torneo" ? "🏆 Torneo: 5 partidas. ¡El que gane más es el campeón!" : "Esperando a que el anfitrión empiece…";
    else st.textContent = players.length < 2 ? "Toca un asiento libre para agregar un bot, o invita a tus panas" : `¡Todo listo! ${players.length} jugadores`;
    if (room.status === "playing" && room.state && !started) {
      started = true;
      unsub && unsub();
      randomShow(false);
      gameScreen(code);
    }
  });
  // centrar la tarjeta elegida la primera vez
  setTimeout(() => { const on = el.querySelector(".mcard.on"); if (on && on.scrollIntoView) on.scrollIntoView({ inline: "center", block: "nearest" }); }, 400);
  el.querySelectorAll("#mode button").forEach((b) => b.onclick = () => { if (isHost) backend.updateRoom(code, { mode: b.dataset.m }); });
  el.querySelectorAll(".mcard").forEach((c) => c.onclick = () => {
    if (!isHost) return toast("Solo el anfitrión elige el mapa");
    sfx.select && sfx.select();
    backend.updateRoom(code, { map: c.dataset.k }).catch((err) => toast(err.message));
  });
  el.querySelector("#invF").onclick = async () => {
    const prof = (await backend.getProfile(app.user.uid).catch(() => null)) || {};
    const fr = Object.entries(prof.friends || {});
    if (!fr.length) return toast("Agrega amigos en la pantalla AMIGOS");
    const inRoom = (curRoom && curRoom.players) || {};
    const pubs = await Promise.all(fr.map(([u]) => backend.getUserPublic(u).catch(() => ({}))));
    const on = (x) => Date.now() - ((x && x.lastSeen) || 0) < 3 * 60 * 1000;
    const rows = fr.map(([u, f], i) => ({ u, name: pubs[i].name || f.name || "Amigo", pawn: pubs[i].pawn, on: on(pubs[i]), here: !!inRoom[u] }))
      .sort((a, b) => (b.on ? 1 : 0) - (a.on ? 1 : 0));
    const sel = new Set();
    const c = h(`<div class="col gap inv-box"><div class="m-title"><span class="e">📨</span> Invitar a la sala</div>
      <div class="small muted" style="text-align:center">Toca a los panas que quieres invitar</div>
      <div class="fr-list inv-list">${rows.map((r) => `<div class="fr-row ${r.here ? "here" : ""}" data-u="${r.u}">
        <div class="fr-av">${pawnIcon(r.pawn || { id: "rubi" }, 34, 44)}<i class="${r.on ? "g" : ""}"></i></div>
        <div class="fr-nm"><b>${esc(r.name)}</b><small>${r.here ? "Ya está en la sala" : r.on ? "En línea" : "Desconectado"}</small></div>
        <span class="fr-chk">${r.here ? "✓" : ""}</span></div>`).join("")}</div>
      <div class="row gap" style="justify-content:center"><button class="btn gold" id="go" disabled>Invitar</button><button class="btn ghost sm" id="nx">Cancelar</button></div></div>`);
    const m = modal(c, { closable: true });
    const go = c.querySelector("#go");
    c.querySelectorAll(".fr-row:not(.here)").forEach((r) => r.onclick = () => {
      const u = r.dataset.u; sel.has(u) ? sel.delete(u) : sel.add(u);
      r.classList.toggle("on", sel.has(u)); r.querySelector(".fr-chk").textContent = sel.has(u) ? "✔" : "";
      go.disabled = !sel.size; go.textContent = sel.size ? `Invitar a ${sel.size}` : "Invitar";
    });
    c.querySelector("#nx").onclick = () => m.close();
    go.onclick = () => { inviteFriends(code, [...sel]); m.close(); };
  };
  el.querySelector("#addBot").onclick = addBot;
  el.querySelector("#start").onclick = async (e) => {
    e.currentTarget.disabled = true;
    const snapshot = await new Promise((res) => { const u = backend.watchRoom(code, (r) => { setTimeout(() => u && u(), 0); res(r); }); });
    await startMatch(code, snapshot, true);
  };
  show(el, () => { unsub && unsub(); randomShow(false); });
}

// Empieza una partida en la sala (también sirve para la revancha y la siguiente partida del torneo)
export async function startMatch(code, room, fresh = false, prevTheme = null) {
  const players = Object.entries(room.players || {}).filter(([, p]) => p.online !== false).sort((a, b) => a[1].joinedAt - b[1].joinedAt)
    .map(([uid, p]) => ({ uid, name: p.name, pawn: p.pawn, bot: !!p.bot, dice: p.dice || "clasico", ...(p.cos ? { cos: p.cos } : {}) }));
  const torneo = (room.mode || "normal") === "torneo";
  const tour = torneo ? (fresh || !room.tour || room.tour.done ? { total: 5, n: 1, wins: {} } : { ...room.tour, n: (room.tour.n || 1) + 1 }) : null;
  await backend.updateRoom(code, { tour: tour || null });
  await backend.startGame(code, newGame(players, Math.random, pickedMap(room) || randomBoard(prevTheme)));
}
