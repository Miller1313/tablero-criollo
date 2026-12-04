import { h } from "../ui.js";
import { angelFallsScene } from "./scene.js";
import { ambient } from "../fx/ambient.js";

// Fondo caricaturesco (el arte de la pantalla de inicio, desenfocado)
export const PHOTO_CREDITS = [];
export function jungleBg(veil = true, photo = null) {
  ambient.start();
  return `${angelFallsScene()}<div class="ph-bg" style="background-image:url(bg/art_blur.jpg)"></div>${veil ? '<div class="veil"></div>' : ""}`;
}

export function topBar(title, onBack, extra = "") {
  const el = h(`<div class="topbar">
    <button class="iconbtn" aria-label="Volver"><span class="e">⬅️</span></button>
    <div class="h2">${title}</div><div class="grow"></div>${extra}</div>`);
  el.querySelector("button").onclick = onBack;
  return el;
}
