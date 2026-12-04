import { h, show, esc } from "../ui.js";
import { backend, isLocalMode } from "../net/backend.js";
import { jungleBg } from "./common.js";
import { logoFull } from "../render/logo.js";

export function loginScreen() {
  const el = h(`<div>${jungleBg(false)}<div class="veil soft"></div>
    <div class="center-col"><div class="row gap" style="gap:4vw;align-items:center">
      <div class="col" style="align-items:center;gap:8px">
        <div class="logo-wrap"><img src="logo.png" alt="Cocotazo" style="width:min(30vw,300px);max-height:52vh;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,.45))"></div>
        <div class="small" style="text-align:center;color:#fff;text-shadow:0 2px 6px #000">El juego de mesa para jugar<br>con tus panas desde cualquier ciudad</div>
        ${isLocalMode() ? `<div class="small" style="color:#ffb98a;text-align:center;max-width:240px">Modo de prueba local: falta pegar la configuración de Firebase</div>` : ""}
      </div>
      <div class="glass2 login-card">
        <div class="tabs"><button class="on" data-t="in">Entrar</button><button data-t="up">Crear cuenta</button><button data-t="guest">Invitado</button></div>
        <input id="name" placeholder="Nombre de usuario" maxlength="16" autocomplete="username">
        <input id="pass" type="password" placeholder="Contraseña (mínimo 6)" maxlength="40" autocomplete="current-password">
        <div class="err" id="err"></div>
        <button class="btn" id="go">ENTRAR</button>
        <div class="social"><button data-p="google"><span class="e">🟢</span> Gmail</button><button data-p="facebook"><span class="e">🔵</span> Facebook</button></div>
      </div>
    </div></div></div>`);
  let mode = "in";
  const pass = el.querySelector("#pass"), go = el.querySelector("#go"), err = el.querySelector("#err");
  el.querySelectorAll(".tabs button").forEach((b) => b.onclick = () => {
    mode = b.dataset.t;
    el.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("on", x === b));
    pass.style.display = mode === "guest" ? "none" : "";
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
