// Servidor real: Firebase (Authentication + Realtime Database)
import { initializeApp } from "firebase/app";
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signInAnonymously, signOut, updateProfile,
} from "firebase/auth";
import {
  getDatabase, ref, get, set, update, onValue, runTransaction, onDisconnect, push, onChildAdded, remove, query, limitToLast,
} from "firebase/database";
import { firebaseConfig } from "../config.js";

let auth, db, pendingName = null;
const slug = (name) => name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9._-]/g, "_");
const emailOf = (name) => `${slug(name)}@tablerocriollo.app`;
const tr = (e) => {
  const c = e && e.code || "";
  if (c.includes("email-already-in-use")) return new Error("Ese nombre de usuario ya existe");
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found")) return new Error("Usuario o contraseña incorrectos");
  if (c.includes("weak-password")) return new Error("La contraseña debe tener al menos 6 caracteres");
  if (c.includes("network")) return new Error("Sin conexión a internet");
  if (c.includes("operation-not-allowed")) return new Error("Este método de inicio de sesión no está activado en Firebase");
  return new Error(e.message || "Error de conexión");
};

export const firebase = {
  name: "firebase",
  async init() {
    const appFb = initializeApp(firebaseConfig);
    auth = initializeAuth(appFb, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
    db = getDatabase(appFb);
  },
  onAuth(cb) {
    onAuthStateChanged(auth, async (u) => {
      if (!u) return cb(null);
      let name = u.displayName || pendingName;
      if (!name) {
        const s = await get(ref(db, "users/" + u.uid + "/name")).catch(() => null);
        name = s && s.val();
      }
      cb({ uid: u.uid, name: name || "Jugador", guest: u.isAnonymous });
    });
  },
  async signUp(name, pass) {
    pendingName = name;
    try {
      const c = await createUserWithEmailAndPassword(auth, emailOf(name), pass);
      await updateProfile(c.user, { displayName: name });
      await update(ref(db, "users/" + c.user.uid), { name, created: Date.now() });
    } catch (e) { throw tr(e); }
  },
  async signIn(name, pass) {
    try { await signInWithEmailAndPassword(auth, emailOf(name), pass); } catch (e) { throw tr(e); }
  },
  async signInGuest(name) {
    pendingName = name;
    try {
      const c = await signInAnonymously(auth);
      await updateProfile(c.user, { displayName: name });
      await update(ref(db, "users/" + c.user.uid), { name, guest: true, created: Date.now() });
    } catch (e) { throw tr(e); }
  },
  async signInProvider() {
    throw new Error("El inicio con Google y Facebook llegará en la próxima versión");
  },
  async signOut() { await signOut(auth); },
  async getProfile(uid) { const s = await get(ref(db, "users/" + uid)); return s.val(); },
  async saveProfile(uid, partial) { await update(ref(db, "users/" + uid), partial); },
  async addStats(uid, d) {
    await runTransaction(ref(db, "users/" + uid + "/stats"), (s) => {
      s = s || {};
      for (const k in d) s[k] = (s[k] || 0) + d[k];
      return s;
    });
  },
  async createRoom(me) {
    for (let i = 0; i < 20; i++) {
      const code = Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
      const r = await runTransaction(ref(db, "rooms/" + code), (cur) => {
        if (cur) return;
        return { code, host: me.uid, status: "lobby", created: Date.now(), players: { [me.uid]: { name: me.name, pawn: me.pawn, dice: me.dice || "clasico", ...(me.cos ? { cos: me.cos } : {}), joinedAt: Date.now(), online: true } } };
      });
      if (r.committed) return code;
    }
    throw new Error("No se pudo crear la sala, intenta de nuevo");
  },
  async joinRoom(code, me) {
    const s = await get(ref(db, "rooms/" + code));
    const r = s.val();
    if (!r) throw new Error("No existe una sala con ese código");
    const old = r.players && r.players[me.uid];
    if (r.status !== "lobby" && !old) throw new Error("Esa partida ya empezó");
    await update(ref(db, `rooms/${code}/players/${me.uid}`), { name: me.name, pawn: me.pawn, dice: me.dice || "clasico", ...(me.cos ? { cos: me.cos } : {}), joinedAt: old?.joinedAt || Date.now(), online: true });
  },
  async leaveRoom(code, uid) { await remove(ref(db, `rooms/${code}/players/${uid}`)); },
  watchRoom(code, cb) { return onValue(ref(db, "rooms/" + code), (s) => cb(s.val())); },
  async updatePlayer(code, uid, partial) { await update(ref(db, `rooms/${code}/players/${uid}`), partial); },
  async updateRoom(code, partial) { await update(ref(db, "rooms/" + code), partial); },
  async startGame(code, state) { await update(ref(db, "rooms/" + code), { status: "playing", state: JSON.parse(JSON.stringify(state)) }); },
  async pushState(code, prevSeq, newState) {
    newState = JSON.parse(JSON.stringify(newState));
    const r = await runTransaction(ref(db, `rooms/${code}/state`), (cur) => {
      if (cur && cur.seq !== prevSeq) return;
      return newState;
    }, { applyLocally: false });
    if (r.committed && newState.status === "ended") await update(ref(db, "rooms/" + code), { status: "ended" });
    return r.committed;
  },
  setPresence(code, uid) {
    const r = ref(db, `rooms/${code}/players/${uid}/online`);
    onDisconnect(r).set(false);
    set(r, true);
  },
  // amigos e invitaciones
  async setFriendCode(code, uid) { await set(ref(db, "friendCodes/" + code), uid).catch(() => {}); },
  async resolveFriendCode(code) { const s = await get(ref(db, "friendCodes/" + code)); return s.val(); },
  async getUserPublic(uid) { const s = await get(ref(db, "users/" + uid)); const v = s.val() || {}; return { name: v.name, pawn: v.pawn, lastSeen: v.lastSeen || 0 }; },
  async addFriend(me, fuid, name) { await set(ref(db, `users/${me}/friends/${fuid}`), { name, t: Date.now() }); },
  async removeFriend(me, fuid) { await remove(ref(db, `users/${me}/friends/${fuid}`)); },
  async sendInvite(to, inv) { await push(ref(db, `users/${to}/invites`), inv); },
  onInvites(uid, cb) {
    return onChildAdded(ref(db, `users/${uid}/invites`), (s) => { const v = s.val(); remove(s.ref).catch(() => {}); if (v) cb(v); });
  },
  async getRoom(code) { const s = await get(ref(db, "rooms/" + code)); return s.val(); },
  async sendChat(code, msg) { await push(ref(db, `rooms/${code}/chat`), msg); },
  onChat(code, cb) { return onChildAdded(query(ref(db, `rooms/${code}/chat`), limitToLast(30)), (s) => cb(s.val())); },
  async sendSignal(code, from, to, data) { await push(ref(db, `rooms/${code}/rtc/${to}`), { from, data: JSON.stringify(data) }); },
  onSignal(code, me, cb) {
    return onChildAdded(ref(db, `rooms/${code}/rtc/${me}`), (s) => {
      const v = s.val();
      remove(s.ref);
      try { cb(v.from, JSON.parse(v.data)); } catch {}
    });
  },
};
