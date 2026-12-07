import { h, show, esc } from "../ui.js";
import { backend, isLocalMode } from "../net/backend.js";
import { menuBg } from "./common.js";
import { ambient } from "../fx/ambient.js";
import { logoFull } from "../render/logo.js";

export function loginScreen() {
  ambient.start(); // mismo ambiente sonoro que antes (lo encendía jungleBg)
  // Login (Fase 3): mismo diseño que el menú. La lógica, los IDs y las validaciones no cambian.
  const el = h(`<div class="login5">${menuBg()}
    <div class="l5-wrap">
      <section class="l5-brand">
        <img class="h5-logo" src="logo.png" alt="Cocotazo">
        <p class="h5-tag">El juego de mesa para jugar<br>con tus panas desde cualquier ciudad</p>
        ${isLocalMode() ? `<div class="l5-warn">Modo de prueba local: falta pegar la configuración de Firebase</div>` : ""}
      </section>
      <section class="l5-card login-card">
        <div class="l5-head"><b>Bienvenido</b><small>Entra para guardar tu progreso</small></div>
        <div class="tabs"><button class="on" data-t="in">Entrar</button><button data-t="up">Crear cuenta</button><button data-t="guest">Invitado</button></div>
        <label class="l5-field"><span class="e">👤</span><input id="name" placeholder="Nombre de usuario" maxlength="16" autocomplete="username"></label>
        <label class="l5-field" id="passRow"><span class="e">🔒</span><input id="pass" type="password" placeholder="Contraseña (mínimo 6)" maxlength="40" autocomplete="current-password"></label>
        <div class="err" id="err"></div>
        <button class="btn" id="go">ENTRAR</button>
        <div class="l5-or"><span>o continúa con</span></div>
        <div class="social"><button data-p="google"><span class="e">🟢</span> Gmail</button><button data-p="facebook"><span class="e">🔵</span> Facebook</button></div>
      </section>
    </div></div>`);
  let mode = "in";
  const pass = el.querySelector("#pass"), go = el.querySelector("#go"), err = el.querySelector("#err");
  el.querySelectorAll(".tabs button").forEach((b) => b.onclick = () => {
    mode = b.dataset.t;
    el.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("on", x === b));
    pass.style.display = mode === "guest" ? "none" : "";
    el.querySelector("#passRow").style.display = mode === "guest" ? "none" : "";
    go.textContent = mode === "in" ? "ENTRAR" : mode === "up" ? "CREAR CUENTA" : "JUGAR COMO INVITADO";
    err.textContent = "";
  });
  el.querySelectorAll(".social button").forEach((b) => b.onclick = async () => {
    try { await backend.signInProvider(b.dataset.p); } catch (e) { err.textContent = e.message; }
  });
  go.onclick = async () => {
    const name = el.querySelector("#name").value.trim();
    err.textContent = "";
    if (name.length < 3) { err.textContent = "El nombre debe tener al menos 3 letras"; return; }
    if (mode !== "guest" && pass.value.length < 6) { err.textContent = "La contraseña debe tener al menos 6 caracteres"; return; }
    go.disabled = true;
    try {
      if (mode === "in") await backend.signIn(name, pass.value);
      else if (mode === "up") await backend.signUp(name, pass.value);
      else await backend.signInGuest(name);
    } catch (e) { err.textContent = e.message; }
    go.disabled = false;
  };
  show(el);
}
