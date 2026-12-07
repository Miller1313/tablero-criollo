import { h, show, esc } from "../ui.js";
import { backend, isLocalMode } from "../net/backend.js";
import { jungleBg } from "./common.js";
import { logoFull } from "../render/logo.js";

export function loginScreen() {
  const el = h(\`<div class="login5">
    \${jungleBg(false)}
    <div class="login5-shade"></div>
    <div class="login5-glow"></div>
    <div class="login5-layout">
      <section class="login5-brand">
        <div class="login5-logo"><img src="logo.png" alt="Cocotazo"></div>
        <div class="login5-eyebrow"><i></i> BIENVENIDO AL TABLERO</div>
        <h1>LA SUERTE<br>ES DE QUIEN<br><em>SE ATREVE.</em></h1>
        <p>Reúne a tus panas, lanza los dados y vive la aventura de Cocotazo desde cualquier ciudad.</p>
        <div class="login5-footnote">🥥 <span>UN JUEGO. MUCHAS HISTORIAS. CERO ABURRIMIENTO.</span></div>
        \${isLocalMode() ? \`<div class="small login5-local">Modo local: falta configurar Firebase</div>\` : ""}
      </section>
      <section class="glass2 login-card login5-card">
        <div class="login5-card-head"><span>ACCESO DE JUGADOR</span><b>¡QUÉ BUENO TENERTE AQUÍ!</b><small>Ingresa para continuar tu aventura.</small></div>
        <div class="tabs"><button class="on" data-t="in">Entrar</button><button data-t="up">Crear cuenta</button><button data-t="guest">Invitado</button></div>
        <label class="login5-label" for="name">NOMBRE DE USUARIO</label>
        <input id="name" placeholder="¿Cómo te llamas?" maxlength="16" autocomplete="username">
        <label class="login5-label" for="pass">CONTRASEÑA</label>
        <input id="pass" type="password" placeholder="Mínimo 6 caracteres" maxlength="40" autocomplete="current-password">
        <div class="err" id="err"></div>
        <button class="btn login5-submit" id="go">ENTRAR <span>→</span></button>
        <div class="login5-separator"><span>O CONTINÚA CON</span></div>
        <div class="social"><button data-p="google"><span class="e">🟢</span> Google</button><button data-p="facebook"><span class="e">🔵</span> Facebook</button></div>
      </section>
    </div>
  </div>\`);
  let mode = "in";
  const pass = el.querySelector("#pass"), go = el.querySelector("#go"), err = el.querySelector("#err");
  el.querySelectorAll(".tabs button").forEach((b) => b.onclick = () => {
    mode = b.dataset.t;
    el.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("on", x === b));
    pass.style.display = mode === "guest" ? "none" : "";
    el.querySelector('label[for="pass"]').style.display = mode === "guest" ? "none" : "";
    go.innerHTML = (mode === "in" ? "ENTRAR" : mode === "up" ? "CREAR CUENTA" : "JUGAR COMO INVITADO") + " <span>→</span>";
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
