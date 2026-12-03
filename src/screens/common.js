import { h } from "../ui.js";
import { angelFallsScene } from "./scene.js";
import { ambient } from "../fx/ambient.js";

export function jungleBg(veil = true) {
  ambient.start();
  return `${angelFallsScene()}${veil ? '<div class="veil"></div>' : ""}`;
}

export function topBar(title, onBack, extra = "") {
  const el = h(`<div class="topbar">
    <button class="iconbtn" aria-label="Volver"><span class="e">⬅️</span></button>
    <div class="h2">${title}</div><div class="grow"></div>${extra}</div>`);
  el.querySelector("button").onclick = onBack;
  return el;
}
