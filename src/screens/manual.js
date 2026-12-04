// Manual de cómo jugar (se abre con la "i" en la partida y desde Ajustes)
import { h, modal } from "../ui.js";
import { PHOTO_CREDITS } from "./common.js";
import { BOOSTERS, BOOSTER_KEYS, CARDS, LOOTS, SHOP_ICON } from "../data/board.js";

const SEC = [
  ["🎯", "Objetivo", "Llega primero a la casilla 155 (LLEGADA). Tienes que sacar el número <b>exacto</b>: si te pasas, no te mueves."],
  ["🎲", "Tu turno", "Toca <b>TIRAR</b>. Si en 20 segundos no juegas, el dado se lanza solo. Antes de tirar puedes usar un booster con el bolso 🎒."],
  ["🪜", "Escaleras", "Si caes al pie de una escalera puedes intentar subirla: necesitas sacar <b>4, 5 o 6</b>. También se ofrece si llegas a ella por una tarjeta, banana o remolino."],
  ["🕳️", "Túneles", "Al caer en la entrada de un túnel puedes pagar lo que indica la etiqueta para salir más adelante."],
  ["🌀", "Remolino", "Te manda a una casilla al azar del 1 al 154. Todos ven a dónde fuiste. El escudo 🛡️ te protege."],
  ["🃏", "Tarjeta", "Sacas una tarjeta con premio o castigo (ver lista abajo)."],
  ["❓", "Pregunta", "Tienes 10 segundos para responder. Si fallas, retrocedes 3. Los demás ven la pregunta pero no la respuesta."],
  [SHOP_ICON, "Armería", "Compra boosters con tu dinero."],
  ["💲", "X$ Apuesta", "Apuesta dinero y tira: si sale <b>2 o 4 pierdes</b>, con cualquier otro número ganas el doble."],
  ["💰", "Dinero", "Las casillas +$ te dan dinero y las −$ te lo quitan."],
  ["🪙", "Puntos", "Cada 3 puntos el juego se pausa y eliges quién saca una tarjeta (tú incluido). Los 3 puntos se gastan."],
  ["🦝", "Tiempo de saqueo", "Aparece al azar. El jugador de turno elige a quién robarle lo que diga el saqueo."],
  ["🔗", "Casillas en cadena", "Si una escalera, túnel, banana, tarjeta o remolino te deja en otra casilla especial, esa casilla también se activa."],
];
const BTNS = [
  ["😂", "Reacciones: manda un emoji con sonido"], ["💬", "Chat y mensajes rápidos"], ["🎙️", "Encender / apagar tu micrófono"],
  ["🔊", "Escuchar / silenciar a los demás"], ["👥", "Ver jugadores e historial"], ["🚪", "Salir de la partida"],
  ["ℹ️", "Este manual"], ["➕➖", "Acercar / alejar el tablero (también con dos dedos)"], ["🗺️", "Ver el tablero completo"], ["🎒", "Tus boosters"],
];

export function showManual() {
  const content = h(`<div class="manual">
    <div class="m-title"><span class="e">📖</span> CÓMO SE JUEGA</div>
    <div class="man-body">
      ${SEC.map(([i, t, d]) => `<div class="man-row"><span class="e">${i}</span><div><b>${t}</b><p>${d}</p></div></div>`).join("")}
      <div class="man-h">BOOSTERS</div>
      ${BOOSTER_KEYS.map((k) => `<div class="man-row"><span class="e">${BOOSTERS[k].icon}</span><div><b>${BOOSTERS[k].name} · ${BOOSTERS[k].price}$</b><p>${BOOSTERS[k].desc}</p></div></div>`).join("")}
      <div class="man-h">TARJETAS</div>
      <div class="man-cards">${CARDS.map((c) => `<div><span class="e">${c.icon}</span> ${c.text}</div>`).join("")}</div>
      <div class="man-h">TIEMPO DE SAQUEO</div>
      <div class="man-cards">${Object.values(LOOTS).map((l) => `<div><span class="e">${l.icon}</span> ${l.name}</div>`).join("")}</div>
      <div class="man-h">CRÉDITOS DE FOTOS</div>
      <div class="man-cards">${PHOTO_CREDITS.map(([a, b, c]) => `<div>📷 ${a}: ${b} (${c}, Wikimedia Commons)</div>`).join("")}</div>
      <div class="man-h">BOTONES</div>
      <div class="man-cards">${BTNS.map(([i, t]) => `<div><span class="e">${i}</span> ${t}</div>`).join("")}</div>
    </div>
    <button class="btn" id="ok">¡ENTENDIDO!</button>
  </div>`);
  const m = modal(content, { closable: true });
  content.querySelector("#ok").onclick = () => m.close();
}
