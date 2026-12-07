import { h } from "../ui.js";
import { angelFallsScene } from "./scene.js";
import { ambient } from "../fx/ambient.js";

// Fondo caricaturesco (el arte de la pantalla de inicio, desenfocado)
export const PHOTO_CREDITS = [];
export function jungleBg(veil = true, photo = null) {
  ambient.start();
  return `${angelFallsScene()}<div class="ph-bg" style="background-image:url(bg/art_blur.jpg)"></div>${veil ? '<div class="veil"></div>' : ""}`;
}

// Fondo de los menús (Fase 3): el arte de inicio con paneo lento, viñeta, rayos de luz y motas flotantes.
// Solo CSS (transform/opacity): barato en teléfonos de gama baja.
export function menuBg() {
  const motes = Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${7 + (i * 5) % 9}s;--dl:-${(i * 13) % 9}s;--s:${0.5 + ((i * 7) % 5) / 6}"></i>`).join("");
  return `<div class="mbg"><div class="mbg-art" style="background-image:url(bg/s3_canaima.jpg)"></div><div class="mbg-rays"></div><div class="mbg-shade"></div><div class="mbg-motes">${motes}</div></div>`;
}

export function topBar(title, onBack, extra = "") {
  const el = h(`<div class="topbar">
    <button class="iconbtn" aria-label="Volver"><span class="e">⬅️</span></button>
    <div class="h2">${title}</div><div class="grow"></div>${extra}</div>`);
  el.querySelector("button").onclick = onBack;
  return el;
}
