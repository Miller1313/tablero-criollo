import { h } from "../ui.js";
import { angelFallsScene } from "./scene.js";
import { ambient } from "../fx/ambient.js";

// Fotos reales de Venezuela (Wikimedia Commons, licencias CC BY-SA). Si no cargan, queda la escena animada.
const PHOTOS = ["roraima", "roques", "medanos", "canaima"];
export const PHOTO_CREDITS = [
  ["Salto Ángel", "Mr.Angelfish", "CC BY-SA 4.0"], ["Roraima", "Paolo Costa Baldi", "CC BY-SA 3.0"], ["Gran Roque", "Juan Valero", "CC BY-SA 3.0"],
  ["Médanos de Coro", "Rjcastillo", "CC BY-SA 3.0"], ["Laguna de Canaima", "María Eva Castillo", "CC BY-SA 3.0"],
];
let photoIdx = Math.floor(Math.random() * PHOTOS.length);
export function jungleBg(veil = true, photo = null) {
  ambient.start();
  const ph = photo || PHOTOS[photoIdx++ % PHOTOS.length];
  return `${angelFallsScene()}<div class="ph-bg" style="background-image:url(bg/${ph}.jpg)"></div>${veil ? '<div class="veil"></div>' : ""}`;
}

export function topBar(title, onBack, extra = "") {
  const el = h(`<div class="topbar">
    <button class="iconbtn" aria-label="Volver"><span class="e">⬅️</span></button>
    <div class="h2">${title}</div><div class="grow"></div>${extra}</div>`);
  el.querySelector("button").onclick = onBack;
  return el;
}
