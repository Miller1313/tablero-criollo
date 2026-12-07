// Servidor de prueba local (sin internet): guarda todo en el navegador y comunica pestañas.
// Sirve para probar el juego en una computadora abriendo varias pestañas.
const KEY = "local_db_v1";
const chan = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("tablero_local") : null;
const watchers = new Set();

function readDb() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } }
function writeDb(db) { localStorage.setItem(KEY, JSON.stringify(db)); notify(); if (chan) chan.postMessage("x"); }
function notify() { for (const w of watchers) w(); }
if (chan) chan.onmessage = notify;
window.addEventListener("storage", (e) => { if (e.key === KEY) notify(); });

const parts = (p) => p.split("/").filter(Boolean);
function getAt(db, path) { let o = db; for (const k of parts(path)) { if (o == null) return null; o = o[k]; } return o ?? null; }
function setAt(db, path, val) {
  const ks = parts(path); let o = db;
  for (let i = 0; i < ks.length - 1; i++) { o[ks[i]] = o[ks[i]] && typeof o[ks[i]] === "object" ? o[ks[i]] : {}; o = o[ks[i]]; }
  if (val === null || val === undefined) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = val;
}
const get = (path) => JSON.parse(JSON.stringify(getAt(readDb(), path)));
function set(path, val) { const db = readDb(); setAt(db, path, val); writeDb(db); }
function update(path, partial) { const db = readDb(); for (const k in partial) setAt(db, path + "/" + k, partial[k]); writeDb(db); }
function watch(path, cb) {
  let last;
  const f = () => { const v = JSON.stringify(getAt(readDb(), path)); if (v !== last) { last = v; cb(JSON.parse(v)); } };
  watchers.add(f); setTimeout(f, 0);
  return () => watchers.delete(f);
}

let authCb = null;
function currentUser() { try { return JSON.parse(sessionStorage.getItem("local_user") || "null"); } catch { return null; } }
function setUser(u) { sessionStorage.setItem("local_user", JSON.stringify(u)); if (authCb) authCb(u); }
const rid = () => Math.random().toString(36).slice(2, 10);

export const local = {
  name: "local",
  async init() {},
  onAuth(cb) { authCb = cb; setTimeout(() => cb(currentUser()), 0); },
  async signUp(name, pass) {
    const acc = get("accounts/" + name.toLowerCase());
    if (acc) throw new Error("Ese nombre de usuario ya existe");
    const uid = "u_" + rid();
    set("accounts/" + name.toLowerCase(), { pass, uid });
    set("users/" + uid, { name, created: Date.now() });
    setUser({ uid, name, guest: false });
  },
  async signIn(name, pass) {
    const acc = get("accounts/" + name.toLowerCase());
    if (!acc || acc.pass !== pass) throw new Error("Usuario o contraseña incorrectos");
    const prof = get("users/" + acc.uid) || {};
    setUser({ uid: acc.uid, name: prof.name || name, guest: false });
  },
  async signInGuest(name) {
    const uid = "g_" + rid();
    set("users/" + uid, { name, guest: true, created: Date.now() });
    setUser({ uid, name, guest: true });
  },
  async signInProvider() { throw new Error("Disponible en la versión con Firebase"); },
  async signOut() { sessionStorage.removeItem("local_user"); if (authCb) authCb(null); },
  async getProfile(uid) { return get("users/" + uid); },
  async saveProfile(uid, partial) { update("users/" + uid, partial); },
  async addStats(uid, d) {
    const s = get("users/" + uid + "/stats") || {};
    for (const k in d) s[k] = (s[k] || 0) + d[k];
    set("users/" + uid + "/stats", s);
  },
  async createRoom(me) {
    let code;
    do { code = Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join(""); } while (get("rooms/" + code));
    set("rooms/" + code, { code, host: me.uid, status: "lobby", created: Date.now(), players: { [me.uid]: { name: me.name, pawn: me.pawn, dice: me.dice || "clasico", ...(me.cos ? { cos: me.cos } : {}), joinedAt: Date.now(), online: true } } });
    return code;
  },
  async joinRoom(code, me) {
    const r = get("rooms/" + code);
    if (!r) throw new Error("No existe una sala con ese código");
    if (r.status !== "lobby" && !(r.players && r.players[me.uid])) throw new Error("Esa partida ya empezó");
    set("rooms/" + code + "/players/" + me.uid, { ...(r.players?.[me.uid] || {}), name: me.name, pawn: me.pawn, dice: me.dice || "clasico", ...(me.cos ? { cos: me.cos } : {}), joinedAt: r.players?.[me.uid]?.joinedAt || Date.now(), online: true });
  },
  async leaveRoom(code, uid) { set("rooms/" + code + "/players/" + uid, null); },
  watchRoom(code, cb) { return watch("rooms/" + code, cb); },
  async updatePlayer(code, uid, partial) { update("rooms/" + code + "/players/" + uid, partial); },
  async updateRoom(code, partial) { update("rooms/" + code, partial); },
  async startGame(code, state) { update("rooms/" + code, { status: "playing", state }); },
  async pushState(code, prevSeq, newState) {
    const cur = get("rooms/" + code + "/state");
    if (cur && cur.seq !== prevSeq) return false;
    set("rooms/" + code + "/state", newState);
    if (newState.status === "ended") update("rooms/" + code, { status: "ended" });
    return true;
  },
  setPresence() {},
  async setFriendCode(code, uid) { set("friendCodes/" + code, uid); },
  async resolveFriendCode(code) { return get("friendCodes/" + code); },
  async getUserPublic(uid) { const v = get("users/" + uid) || {}; return { name: v.name, pawn: v.pawn, lastSeen: v.lastSeen || 0 }; },
  async addFriend(me, fuid, name) { set(`users/${me}/friends/${fuid}`, { name, t: Date.now() }); },
  async removeFriend(me, fuid) { set(`users/${me}/friends/${fuid}`, null); },
  async sendInvite(to, inv) { set(`users/${to}/invites/${Date.now()}_${rid()}`, inv); },
  onInvites(uid, cb) {
    return watch(`users/${uid}/invites`, (v) => { if (!v) return; set(`users/${uid}/invites`, null); Object.values(v).forEach(cb); });
  },
  async getRoom(code) { return get("rooms/" + code); },
  async sendChat(code, msg) { set(`rooms/${code}/chat/${Date.now()}_${rid()}`, msg); },
  onChat(code, cb) {
    const seen = new Set();
    return watch(`rooms/${code}/chat`, (v) => { if (!v) return; Object.keys(v).sort().forEach((k) => { if (!seen.has(k)) { seen.add(k); cb(v[k]); } }); });
  },
  async sendSignal(code, from, to, data) { set(`rooms/${code}/rtc/${to}/${from}/${Date.now()}_${rid()}`, data); },
  onSignal(code, me, cb) {
    return watch(`rooms/${code}/rtc/${me}`, (v) => {
      if (!v) return;
      for (const from in v) for (const id in v[from]) { cb(from, v[from][id]); set(`rooms/${code}/rtc/${me}/${from}/${id}`, null); }
    });
  },
};
