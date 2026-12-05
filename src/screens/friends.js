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
  const el = h(`<div>${jungleBg()}<div class="page col fr-page">
    <div id="tb"></div>
    <div class="fr-wrap">
      <div class="fr-side">
        <div class="glass fr-card fr-code">
          <div class="fr-lbl">Tu código de amigo</div>
          <div class="fr-big">${friendCode()}</div>
          <button class="btn sm" id="share"><span class="e">📤</span> Compartir código</button>
        </div>
        <div class="glass fr-card">
          <div class="fr-lbl">Agregar a un pana</div>
          <div class="row gap" style="align-items:center">
            <input id="fc" maxlength="6" placeholder="CÓDIGO" class="fr-in">
            <button class="btn sm" id="add">➕</button>
          </div>
        </div>
      </div>
      <div class="glass fr-card fr-main">
        <div class="fr-head"><div class="fr-lbl" style="margin:0">Mis amigos <span id="cnt"></span></div><span class="small muted" id="hint">Toca a quién invitar</span></div>
        <div class="fr-list" id="list"><div class="muted small">Cargando…</div></div>
        <button class="btn gold fr-go" id="inv" disabled><span class="e">📨</span> <span id="invTxt">Invitar a jugar</span></button>
      </div>
    </div>
  </div></div>`);
  el.querySelector("#tb").replaceWith(topBar("AMIGOS", () => homeScreen()));
  const listEl = el.querySelector("#list"), invBtn = el.querySelector("#inv");
  let friends = [];
  const sel = new Set();
  const render = () => {
    const on = (f) => online(f.lastSeen);
    friends.sort((a, b) => (on(b) ? 1 : 0) - (on(a) ? 1 : 0));
    el.querySelector("#cnt").textContent = friends.length ? `(${friends.length})` : "";
    listEl.innerHTML = friends.length ? friends.map((f) => `<div class="fr-row ${sel.has(f.uid) ? "on" : ""}" data-u="${f.uid}">
      <div class="fr-av">${pawnIcon(f.pawn || { id: "rubi" }, 34, 44)}<i class="${on(f) ? "g" : ""}"></i></div>
      <div class="fr-nm"><b>${esc(f.name || "Amigo")}</b><small>${on(f) ? "En línea" : "Desconectado"}</small></div>
      <span class="fr-chk">${sel.has(f.uid) ? "✔" : ""}</span>
      <button class="fr-del" data-del="${f.uid}" aria-label="Quitar">🗑️</button></div>`).join("")
      : `<div class="fr-empty"><div class="e" style="font-size:42px">🤝</div><b>Todavía no tienes amigos</b><span class="small muted">Comparte tu código o escribe el de tu pana para agregarlo.</span></div>`;
    invBtn.disabled = !sel.size;
    el.querySelector("#invTxt").textContent = sel.size ? `Invitar a ${sel.size} amigo${sel.size > 1 ? "s" : ""}` : "Invitar a jugar";
    el.querySelector("#hint").hidden = !friends.length;
    listEl.querySelectorAll(".fr-row").forEach((r) => r.onclick = (e) => {
      if (e.target.closest("[data-del]")) return;
      const u = r.dataset.u; sel.has(u) ? sel.delete(u) : sel.add(u); render();
    });
    listEl.querySelectorAll("[data-del]").forEach((b) => b.onclick = async () => {
      const f = friends.find((x) => x.uid === b.dataset.del);
      const c = h(`<div class="col gap" style="align-items:center"><div class="m-text" style="margin:0">¿Quitar a <b>${esc((f && f.name) || "Amigo")}</b> de tus amigos?</div><div class="row gap"><button class="btn sm" id="y">Quitar</button><button class="btn ghost sm" id="n">Cancelar</button></div></div>`);
      const m = modal(c, { closable: true });
      c.querySelector("#n").onclick = () => m.close();
      c.querySelector("#y").onclick = async () => { m.close(); await backend.removeFriend(app.user.uid, b.dataset.del); sel.delete(b.dataset.del); friends = friends.filter((x) => x.uid !== b.dataset.del); render(); };
    });
  };
  loadFriends().then((f) => { friends = f; render(); }).catch(() => { listEl.innerHTML = '<div class="muted small">No se pudo cargar la lista</div>'; });
  el.querySelector("#share").onclick = async () => {
    const text = `¡Agrégame en Cocotazo! Mi código de amigo es ${friendCode()}`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(friendCode()); toast("Código copiado"); } } catch {}
  };
  el.querySelector("#add").onclick = async () => {
    const c = el.querySelector("#fc").value.trim().toUpperCase();
    if (c.length < 6) return toast("Escribe el código de 6 letras");
    const uid = await backend.resolveFriendCode(c).catch(() => null);
    if (!uid) return toast("No encontré ese código");
    const pub = await backend.getUserPublic(uid).catch(() => ({}));
    await addFriendByUid(uid, pub.name);
    el.querySelector("#fc").value = "";
    friends = await loadFriends(); render();
  };
  invBtn.onclick = async () => {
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
