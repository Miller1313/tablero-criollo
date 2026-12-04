// Amigos: lista, agregar por código, invitar a jugar y ranking
import { h, show, toast, esc, modal } from "../ui.js";
import { app } from "../store.js";
import { backend } from "../net/backend.js";
import { jungleBg, topBar } from "./common.js";
import { pawnIcon } from "../render/pawns.js";
import { homeScreen } from "./home.js";
import { lobbyScreen, myPlayer } from "./play.js";

export const friendCode = () => (app.user.uid || "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase();
const online = (t) => Date.now() - (t || 0) < 3 * 60 * 1000;

async function loadFriends() {
  const prof = (await backend.getProfile(app.user.uid)) || {};
  app.profile = { ...(app.profile || {}), friends: prof.friends || {} };
  const list = Object.entries(prof.friends || {});
  const info = await Promise.all(list.map(([u]) => backend.getUserPublic(u).catch(() => ({}))));
  return list.map(([u, f], i) => ({ uid: u, name: info[i].name || f.name, pawn: info[i].pawn, lastSeen: info[i].lastSeen }));
}

export async function addFriendByUid(uid, name) {
  if (!uid || uid === app.user.uid) return;
  await backend.addFriend(app.user.uid, uid, name || "Amigo");
  toast(`${name || "Amigo"} agregado a tus amigos`);
}

export async function inviteFriends(code, uids) {
  for (const u of uids) await backend.sendInvite(u, { code, from: app.user.uid, name: app.user.name, ts: Date.now() }).catch(() => {});
  if (uids.length) toast("Invitación enviada");
}

export function friendsScreen() {
  const el = h(`<div>${jungleBg()}<div class="page col" style="gap:10px">
    <div id="tb"></div>
    <div class="row gap" style="flex-wrap:wrap;align-items:center">
      <div class="glass" style="padding:8px 12px">Tu código de amigo: <b style="color:#ffd23d;font-size:18px;letter-spacing:2px">${friendCode()}</b></div>
      <input id="fc" maxlength="6" placeholder="Código de tu pana" style="width:170px;text-transform:uppercase">
      <button class="btn sm" id="add">Agregar</button>
      <button class="btn gold sm" id="inv"><span class="e">📨</span> Invitar a jugar</button>
    </div>
    <div class="glass col" id="list" style="padding:10px;gap:6px;overflow:auto;flex:1"><div class="muted small">Cargando…</div></div>
  </div></div>`);
  el.querySelector("#tb").replaceWith(topBar("AMIGOS", () => homeScreen()));
  const listEl = el.querySelector("#list");
  let friends = [];
  const sel = new Set();
  const render = () => {
    listEl.innerHTML = friends.length ? friends.map((f) => `<div class="prow ${sel.has(f.uid) ? "on" : ""}" data-u="${f.uid}" style="cursor:pointer">
      ${pawnIcon(f.pawn || { id: "rubi" }, 30, 40)}<b class="grow">${esc(f.name || "Amigo")}</b>
      <span class="small" style="color:${online(f.lastSeen) ? "#7cff6b" : "#9aa"}">${online(f.lastSeen) ? "● en línea" : "○ desconectado"}</span>
      <span class="small muted">${sel.has(f.uid) ? "✔ invitar" : "tocar para invitar"}</span>
      <button class="xbtn" data-del="${f.uid}">✕</button></div>`).join("")
      : `<div class="muted small" style="text-align:center;padding:20px">Todavía no tienes amigos agregados.<br>Pásale tu código a tus panas, o agrégalos desde la lista de jugadores en una partida.</div>`;
    listEl.querySelectorAll(".prow").forEach((r) => r.onclick = (e) => {
      if (e.target.dataset.del) return;
      const u = r.dataset.u; sel.has(u) ? sel.delete(u) : sel.add(u); render();
    });
    listEl.querySelectorAll("[data-del]").forEach((b) => b.onclick = async () => { await backend.removeFriend(app.user.uid, b.dataset.del); friends = friends.filter((f) => f.uid !== b.dataset.del); render(); });
  };
  loadFriends().then((f) => { friends = f; render(); }).catch(() => { listEl.innerHTML = '<div class="muted small">No se pudo cargar la lista</div>'; });
  el.querySelector("#add").onclick = async () => {
    const c = el.querySelector("#fc").value.trim().toUpperCase();
    if (c.length < 6) return toast("Escribe el código de 6 letras");
    const uid = await backend.resolveFriendCode(c).catch(() => null);
    if (!uid) return toast("No encontré ese código");
    const pub = await backend.getUserPublic(uid).catch(() => ({}));
    await addFriendByUid(uid, pub.name);
    friends = await loadFriends(); render();
  };
  el.querySelector("#inv").onclick = async () => {
    if (!sel.size) return toast("Toca a los amigos que quieres invitar");
    try {
      const code = await backend.createRoom(myPlayer());
      await inviteFriends(code, [...sel]);
      lobbyScreen(code);
    } catch (e) { toast(e.message); }
  };
  show(el);
}

export async function rankingScreen() {
  const el = h(`<div>${jungleBg()}<div class="page col" style="gap:10px"><div id="tb"></div>
    <div class="glass col" id="list" style="padding:10px;gap:6px;overflow:auto;flex:1"><div class="muted small">Cargando…</div></div></div></div>`);
  el.querySelector("#tb").replaceWith(topBar("RANKING DE AMIGOS", () => homeScreen()));
  show(el);
  const fr = await loadFriends().catch(() => []);
  const ids = [app.user.uid, ...fr.map((f) => f.uid)];
  const rows = await Promise.all(ids.map(async (u) => { const p = (await backend.getProfile(u).catch(() => null)) || {}; const st = p.stats || {}; return { u, name: u === app.user.uid ? app.user.name + " (tú)" : p.name || "Amigo", pawn: p.pawn, won: st.won || 0, played: st.played || 0, xp: st.xp || 0 }; }));
  rows.sort((a, b) => b.won - a.won || b.xp - a.xp);
  el.querySelector("#list").innerHTML = rows.map((r, i) => `<div class="prow ${r.u === app.user.uid ? "on" : ""}"><b style="width:26px;text-align:center">${["🥇", "🥈", "🥉"][i] || i + 1}</b>${pawnIcon(r.pawn || { id: "rubi" }, 30, 40)}<b class="grow">${esc(r.name)}</b><span>${r.won} victorias</span><span class="small muted">${r.played} partidas</span></div>`).join("") + (fr.length ? "" : '<div class="muted small" style="text-align:center;padding:10px">Agrega amigos para competir con ellos</div>');
}

// invitaciones que llegan (se escucha siempre)
let offInv = null;
export function listenInvites() {
  if (offInv || !app.user) return;
  offInv = backend.onInvites(app.user.uid, (inv) => {
    if (!inv || Date.now() - (inv.ts || 0) > 10 * 60 * 1000) return;
    const c = h(`<div class="col gap" style="align-items:center;width:min(80vw,420px)"><div class="m-title"><span class="e">📨</span> ¡INVITACIÓN!</div>
      <div class="m-text" style="margin:0"><b>${esc(inv.name)}</b> te invita a jugar en la sala <b style="color:#ffd23d">${esc(inv.code)}</b></div>
      <div class="row gap"><button class="btn" id="y">¡VAMOS!</button><button class="btn ghost" id="n">Ahora no</button></div></div>`);
    const m = modal(c, { closable: true });
    c.querySelector("#n").onclick = () => m.close();
    c.querySelector("#y").onclick = async () => {
      m.close();
      try {
        await backend.joinRoom(inv.code, myPlayer());
        backend.addFriend(app.user.uid, inv.from, inv.name).catch(() => {});
        lobbyScreen(inv.code);
      } catch (e) { toast(e.message); }
    };
  });
}
