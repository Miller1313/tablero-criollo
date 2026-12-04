// Tienda: dados y fichas
import { h, show, toast } from "../ui.js";
import { app } from "../store.js";
import { backend } from "../net/backend.js";
import { jungleBg, topBar } from "./common.js";
import { DICE, diceFaceHtml } from "../data/dice.js";
import { wallet, buyItem } from "../game/progress.js";
import { sfx } from "../fx/sound.js";
import { homeScreen } from "./home.js";
import { pawnScreen } from "./pawn.js";

export function shopScreen(tab = "dados") {
  const el = h(`<div>${jungleBg()}<div class="page col" style="gap:10px">
    <div id="tb"></div>
    <div class="seg" style="align-self:center"><button data-t="dados" class="on">🎲 Dados</button><button data-t="fichas">♟️ Fichas</button></div>
    <div class="glass dice-grid" id="grid"></div>
  </div></div>`);
  el.querySelector("#tb").replaceWith(topBar("TIENDA", () => homeScreen(), `<div class="coins-chip"><span class="e">🪙</span><b id="coins">${wallet().coins}</b></div>`));
  el.querySelectorAll(".seg button").forEach((b) => b.onclick = () => { if (b.dataset.t === "fichas") pawnScreen(); });
  const grid = el.querySelector("#grid");
  const render = () => {
    const mine = (app.profile && app.profile.dice) || "clasico";
    grid.innerHTML = DICE.map((d) => {
      const own = !d.price || wallet().owned["d-" + d.id];
      return `<button class="dcard ${mine === d.id ? "sel" : ""}" data-id="${d.id}">${diceFaceHtml(d, 54)}<b>${d.n}</b>
        <small>${mine === d.id ? "En uso" : own ? "Usar" : `🪙 ${d.price}`}</small></button>`;
    }).join("");
    grid.querySelectorAll(".dcard").forEach((b) => b.onclick = async () => {
      const d = DICE.find((x) => x.id === b.dataset.id);
      const own = !d.price || wallet().owned["d-" + d.id];
      try {
        if (!own) { await buyItem("d-" + d.id, d.price); sfx.buy(); toast(`¡Dado ${d.n} comprado!`); }
        app.profile.dice = d.id;
        await backend.saveProfile(app.user.uid, { dice: d.id });
        el.querySelector("#coins").textContent = wallet().coins;
        render();
      } catch (e) { toast(e.message); }
    });
  };
  render();
  show(el);
}
