import "./styles.css";
import { h } from "./ui.js";
import { initBackend, backend } from "./net/backend.js";
import { app } from "./store.js";
import { loginScreen } from "./screens/login.js";
import { homeScreen } from "./screens/home.js";
import { listenInvites } from "./screens/friends.js";
import { injectDiceCss } from "./data/dice.js";
import { checkUpdate } from "./net/update.js";
injectDiceCss();

async function boot() {
  const root = document.getElementById("app");
  root.appendChild(h(`<div class="loading"><div class="spinner"></div>Cargando…</div>`));
  try {
    await initBackend();
  } catch (e) {
    root.innerHTML = `<div class="loading">No se pudo conectar: ${e.message}</div>`;
    return;
  }
  backend.onAuth(async (user) => {
    if (!user) { app.user = null; app.profile = null; loginScreen(); return; }
    app.user = user;
    let prof = await backend.getProfile(user.uid).catch(() => null);
    if (!prof || !prof.name) { prof = { ...(prof || {}), name: user.name }; await backend.saveProfile(user.uid, { name: user.name }).catch(() => {}); }
    if (prof.name) app.user.name = prof.name;
    app.profile = prof;
    homeScreen();
    listenInvites();
    if (!window.__updChecked) { window.__updChecked = true; setTimeout(() => checkUpdate(false), 4000); }
  });
}

// bloquear el menú del navegador al mantener presionado
document.addEventListener("contextmenu", (e) => e.preventDefault());
boot();
