import { h } from "../ui.js";

export function jungleBg() {
  return `<div class="jungle">
    <div class="leaf" style="left:-60px;top:-80px;font-size:220px;transform:rotate(25deg)">🌿</div>
    <div class="leaf" style="left:-80px;bottom:-110px;font-size:240px;transform:rotate(-30deg)">🌴</div>
    <div class="leaf" style="right:-90px;bottom:-110px;font-size:230px;transform:rotate(-140deg)">🌿</div>
    <div class="leaf" style="right:20%;top:-120px;font-size:190px;transform:rotate(160deg)">🌿</div>
  </div>`;
}

export function topBar(title, onBack, extra = "") {
  const el = h(`<div class="topbar">
    <button class="iconbtn" aria-label="Volver"><span class="e">⬅️</span></button>
    <div class="h2">${title}</div><div class="grow"></div>${extra}</div>`);
  el.querySelector("button").onclick = onBack;
  return el;
}
