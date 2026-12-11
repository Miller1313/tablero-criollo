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

// Fondo del inicio y del login (rediseño): las ilustraciones de los mapas pasando una tras otra,
// con un acercamiento lento y el nombre del lugar abajo. Solo CSS (opacidad/transform): barato en teléfonos.
const SLIDES = [["canaima", "Salto Ángel"], ["playa", "Playa de Choroní"], ["maracaibo", "Maracaibo"], ["pico", "Pico Bolívar"], ["roques", "Los Roques"], ["delta", "Delta Amacuro"], ["tovar", "Colonia Tovar"], ["caracas", "Caracas"]];
export function mapsBg() {
  ambient.start();
  const n = SLIDES.length;
  return `<div class="mbg" style="--n:${n}">${SLIDES.map(([k], i) => `<div class="mbg-i" style="background-image:url(bg/mapas/${k}.jpg);--d:${i * 6}s"></div>`).join("")}
    <div class="mbg-tint"></div>
    <div class="mbg-cap">${SLIDES.map(([, t], i) => `<span style="--d:${i * 6}s"><i class="e">📍</i> ${t}</span>`).join("")}</div></div>`;
}
