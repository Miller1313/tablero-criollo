// ============================================================================
// PERSONALIZAR (todo gratis): fichas, personajes, boosters, dados, estelas y emotes.
// Cada sección tiene una vista previa 3D que se gira con el dedo. Lo elegido se guarda
// en el teléfono (ajustes) y, lo que afecta a la ficha, también en el perfil.
// ============================================================================
import { h, show, toast, esc } from "../ui.js";
import { app, settings, saveSettings } from "../store.js";
import { backend } from "../net/backend.js";
import { jungleBg, topBar } from "./common.js";
import { homeScreen } from "./home.js";
import { pawnScreen } from "./pawn.js";
import { sfx } from "../fx/sound.js";
import { PAWNS, FIGS, figById, pawnIcon, CH_DEF } from "../render/pawns.js";
import { BOOSTERS, BOOSTER_KEYS } from "../data/board.js";
import { boosterIcon } from "../render/boosterArt.js";
import { DICE, diceFaceHtml, injectDiceCss } from "../data/dice.js";
import { wallet } from "../game/progress.js";
import { rollDice3D, mountFx } from "../fx/effects.js";

const TABS = [["fichas", "♟️", "Fichas"], ["personajes", "🧍", "Personajes"], ["boosters", "🎒", "Boosters"], ["dados", "🎲", "Dados"], ["efectos", "✨", "Efectos"], ["emotes", "🎭", "Emotes y sonidos"]];
const FIN_LIST = [["original", "Original"], ["oro", "Dorado"], ["cromo", "Cromado"], ["metal", "Metálico"], ["cristal", "Cristal"], ["diamante", "Diamante"], ["neon", "Neón"], ["electrico", "Eléctrico"]];
// mismas opciones que los modelos 3D (render/models3d.js → CHAR_OPTS)
const CO = {
  skin: [["#f1c9a5", "Clara"], ["#d9a374", "Trigueña"], ["#a8704a", "Morena"], ["#6e4428", "Oscura"]],
  hairM: [["corto", "Corto"], ["rizos", "Rizos"], ["rapado", "Rapado"], ["cresta", "Cresta"]],
  hairF: [["cola", "Cola"], ["largo", "Largo"], ["mono", "Moño"], ["rizos", "Rizos"]],
  hairC: [["#2a1a10", "Negro"], ["#5a3a1a", "Castaño"], ["#c9963a", "Rubio"], ["#8a2a1a", "Pelirrojo"]],
  hat: [["", "Ninguno"], ["gorra", "Gorra"], ["sombrero", "Llanero"], ["playero", "De playa"]],
  glasses: [["", "Ninguno"], ["lentes", "Lentes"], ["sol", "De sol"]],
  top: [["franela", "Franela"], ["camisa", "Camisa"], ["chaqueta", "Chaqueta"], ["tropical", "Tropical"], ["deportiva", "Deportiva"]],
  bottom: [["pantalon", "Pantalón"], ["short", "Short"], ["deportivo", "Mono"], ["falda", "Falda"]],
  shoes: [["gomas", "Gomas"], ["zapatos", "Zapatos"], ["sandalias", "Sandalias"]],
  acc: [["", "Ninguno"], ["collar", "Collar"], ["morral", "Morral"], ["reloj", "Reloj"]],
  colors: ["#e8283a", "#1f6fff", "#18b04a", "#ffc414", "#ffffff", "#1c1c22", "#ff8ad8", "#8f3bff", "#ff7a1a", "#5ac8ff"],
};

async function savePawn(pawn) {
  app.profile = { ...(app.profile || {}), pawn };
  try { await backend.saveProfile(app.user.uid, { pawn }); } catch {}
}

export function customScreen(tab = "fichas") {
  const el = h(`<div>${jungleBg()}<div class="page cz">
    <nav class="cz-tabs">${TABS.map(([k, e, n]) => `<button data-t="${k}" class="${k === tab ? "on" : ""}"><span class="e">${e}</span><small>${n}</small></button>`).join("")}</nav>
    <section class="cz-stage glass"><div class="cz-pv" id="pv"><div class="cz-load">Preparando vista 3D…</div></div><div class="cz-hint">Arrastra para girar</div></section>
    <section class="cz-side glass" id="side"></section>
  </div></div>`);
  el.appendChild(topBar("PERSONALIZAR", () => homeScreen()));
  injectDiceCss();
  show(el);
  const unmountFx = mountFx(el);
  const side = el.querySelector("#side"), pvHost = el.querySelector("#pv");
  let pv = null, cur = tab;
  import("../render/preview3d.js").then((m) => m.createPreview(pvHost)).then((p) => { pv = p; const l = pvHost.querySelector(".cz-load"); if (l) l.remove(); if (!p) pvHost.innerHTML = `<div class="cz-load">Tu teléfono no permite vista 3D: se usan los dibujos de siempre.</div>`; paint(cur); }).catch(() => { pvHost.innerHTML = `<div class="cz-load">Vista 3D no disponible</div>`; });
  const preview = (k) => { try { pv && pv.show(k); } catch {} };
  el.querySelectorAll(".cz-tabs button").forEach((b) => b.onclick = () => { sfx.select(); el.querySelectorAll(".cz-tabs button").forEach((x) => x.classList.toggle("on", x === b)); cur = b.dataset.t; paint(cur); });
  // se libera la vista 3D al salir
  const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); try { pv && pv.dispose(); } catch {} try { unmountFx && unmountFx(); } catch {} } });
  obs.observe(document.body, { childList: true, subtree: true });

  const myPawn = () => (app.profile && app.profile.pawn) || { id: "rubi" };
  const owns = (id) => { const f = figById(id); return !f || !f.price || wallet().owned[id]; };

  function paint(t) {
    if (t === "fichas") return paintPawns();
    if (t === "personajes") return paintChars();
    if (t === "boosters") return paintBoosters();
    if (t === "dados") return paintDice();
    if (t === "efectos") return paintFx();
    if (t === "emotes") return paintEmotes();
  }
  // ---------------- FICHAS
  function paintPawns() {
    const items = [...FIGS.map((f) => ({ id: f.id, n: f.n })), ...PAWNS.map((p) => ({ id: p.id, n: p.n }))].filter((i) => owns(i.id));
    let sel = myPawn();
    side.innerHTML = `<div class="cz-h">Tus fichas</div><div class="cz-grid">${items.map((i) => `<button class="cz-it ${sel.id === i.id ? "on" : ""}" data-id="${i.id}">${pawnIcon({ id: i.id }, 44, 56)}<small>${esc(i.n)}</small></button>`).join("")}</div>
      <div class="cz-row"><button class="btn sm" id="use">Usar esta ficha</button><button class="btn ghost sm" id="more">Más fichas</button></div>`;
    preview(sel.id === "custom" ? sel : { id: sel.id });
    side.querySelectorAll(".cz-it").forEach((b) => b.onclick = () => { sfx.select(); sel = { id: b.dataset.id }; side.querySelectorAll(".cz-it").forEach((x) => x.classList.toggle("on", x === b)); preview(sel); });
    side.querySelector("#use").onclick = async () => { await savePawn(sel); sfx.reward(); toast("¡Ficha guardada!"); };
    side.querySelector("#more").onclick = () => pawnScreen();
  }
  // ---------------- PERSONAJES (gratis)
  function paintChars() {
    const p = myPawn();
    let who = p.id === "chica" ? "chica" : "chico";
    const saved = (app.profile && app.profile.chars) || {};
    const looks = { chico: { ...CH_DEF.chico, ...(saved.chico || {}), ...(p.id === "chico" ? p.look || {} : {}) }, chica: { ...CH_DEF.chica, ...(saved.chica || {}), ...(p.id === "chica" ? p.look || {} : {}) } };
    const row = (k, opts, label) => `<div class="cz-opt"><span>${label}</span><div class="cz-chips">${opts.map(([v, n], i) => `<button data-k="${k}" data-v="${typeof v === "string" && k !== "skin" && k !== "hairC" ? v : i}" class="${String(looks[who][k]) === String(typeof v === "string" && k !== "skin" && k !== "hairC" ? v : i) ? "on" : ""}">${k === "skin" || k === "hairC" ? `<i style="background:${v}"></i>` : ""}${esc(n)}</button>`).join("")}</div></div>`;
    const colors = (k, label) => `<div class="cz-opt"><span>${label}</span><div class="cz-chips">${CO.colors.map((c, i) => `<button data-k="${k}" data-v="${i}" class="sw ${+looks[who][k] === i ? "on" : ""}"><i style="background:${c}"></i></button>`).join("")}</div></div>`;
    const draw = () => {
      side.innerHTML = `<div class="cz-seg"><button data-w="chico" class="${who === "chico" ? "on" : ""}">🧍‍♂️ Él</button><button data-w="chica" class="${who === "chica" ? "on" : ""}">🧍‍♀️ Ella</button></div>
        <div class="cz-scroll">
        ${row("skin", CO.skin, "Piel")}${row("hair", who === "chica" ? CO.hairF : CO.hairM, "Peinado")}${row("hairC", CO.hairC, "Color de pelo")}
        ${row("hat", CO.hat, "Sombrero / gorra")}${row("glasses", CO.glasses, "Lentes")}
        ${row("top", CO.top, "Parte de arriba")}${colors("tc", "Color de arriba")}
        ${row("bottom", CO.bottom, "Parte de abajo")}${colors("bc", "Color de abajo")}
        ${row("shoes", CO.shoes, "Calzado")}${colors("sc", "Color del calzado")}${row("acc", CO.acc, "Accesorio")}
        </div><div class="cz-row"><button class="btn sm" id="use">Usar como mi ficha</button></div>`;
      preview({ id: who, look: looks[who] });
      side.querySelectorAll(".cz-seg button").forEach((b) => b.onclick = () => { sfx.select(); who = b.dataset.w; draw(); });
      side.querySelectorAll(".cz-chips button").forEach((b) => b.onclick = () => {
        sfx.select();
        const k = b.dataset.k, v = b.dataset.v;
        looks[who][k] = ["skin", "hairC", "tc", "bc", "sc"].includes(k) ? +v : v;
        b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
        preview({ id: who, look: looks[who] });
      });
      side.querySelector("#use").onclick = async () => {
        const chars = { ...(app.profile && app.profile.chars || {}), [who]: looks[who] };
        app.profile = { ...(app.profile || {}), chars };
        try { await backend.saveProfile(app.user.uid, { chars }); } catch {}
        await savePawn({ id: who, look: looks[who] }); sfx.reward(); toast("¡Personaje guardado como tu ficha!");
      };
    };
    draw();
  }
  // ---------------- BOOSTERS: acabados (misma silueta)
  function paintBoosters() {
    let k = BOOSTER_KEYS[0];
    const skins = { ...(settings.bskins || {}) };
    const draw = () => {
      side.innerHTML = `<div class="cz-h">Elige un booster</div><div class="cz-grid bs">${BOOSTER_KEYS.map((b) => `<button class="cz-it ${b === k ? "on" : ""}" data-b="${b}">${boosterIcon(b, 40, skins[b] && skins[b] !== "original" ? skins[b] : "")}<small>${esc(BOOSTERS[b].name)}</small></button>`).join("")}</div>
        <div class="cz-h">Acabado de ${esc(BOOSTERS[k].name)}</div><div class="cz-chips fin">${FIN_LIST.map(([f, n]) => `<button data-f="${f}" class="${(skins[k] || "original") === f ? "on" : ""}">${esc(n)}</button>`).join("")}</div>
        <div class="cz-row"><button class="btn sm" id="save">Guardar acabados</button></div>`;
      const f = skins[k] && skins[k] !== "original" ? "@" + skins[k] : "";
      preview("b:" + k + f);
      side.querySelectorAll(".cz-it").forEach((b) => b.onclick = () => { sfx.select(); k = b.dataset.b; draw(); });
      side.querySelectorAll(".fin button").forEach((b) => b.onclick = () => { sfx.select(); skins[k] = b.dataset.f; draw(); });
      side.querySelector("#save").onclick = () => { saveSettings({ bskins: skins }); sfx.reward(); toast("Acabados guardados: se ven en el arsenal y al usar cada booster"); };
    };
    draw();
  }
  // ---------------- DADOS
  function paintDice() {
    const mine = (app.profile && app.profile.dice) || "clasico";
    const list = DICE.filter((d) => d.special || !d.price || wallet().owned["d-" + d.id]);
    let sel = mine;
    const draw = () => {
      side.innerHTML = `<div class="cz-h">Tus dados</div><div class="cz-grid">${list.map((d) => `<button class="cz-it ${sel === d.id ? "on" : ""}" data-id="${d.id}">${diceFaceHtml(d, 40)}<small>${esc(d.n)}${d.special ? " ✨" : ""}</small></button>`).join("")}</div>
        <div class="small muted">Los dados son solo apariencia: los resultados siguen siendo los mismos.</div>
        <div class="cz-row"><button class="btn ghost sm" id="try">🎲 Probar lanzamiento</button><button class="btn sm" id="use">Usar este dado</button></div>`;
      preview("o-dado");
      side.querySelectorAll(".cz-it").forEach((b) => b.onclick = () => { sfx.select(); sel = b.dataset.id; draw(); });
      side.querySelector("#try").onclick = () => rollDice3D(1 + Math.floor(Math.random() * 6), { who: "Vista previa", skin: sel });
      side.querySelector("#use").onclick = async () => { app.profile = { ...(app.profile || {}), dice: sel }; try { await backend.saveProfile(app.user.uid, { dice: sel }); } catch {} sfx.reward(); toast("¡Dado guardado!"); };
    };
    draw();
  }
  // ---------------- EFECTOS de movimiento (estela)
  function paintFx() {
    let sel = settings.trail || "";
    const opts = [["", "🚫", "Sin estela", "Movimiento normal"], ["fuego", "🔥", "Estela de fuego", "Pequeñas llamas 3D que se apagan poco a poco"], ["electrico", "⚡", "Energía eléctrica", "Destellos y chispas que siguen a la ficha"]];
    const draw = () => {
      side.innerHTML = `<div class="cz-h">Efecto al mover tu ficha</div><div class="cz-list">${opts.map(([k, e, n, d]) => `<button class="cz-li ${sel === k ? "on" : ""}" data-k="${k}"><span class="e">${e}</span><div><b>${n}</b><small>${d}</small></div></button>`).join("")}</div>
        <div class="cz-row"><button class="btn ghost sm" id="demo">▶ Ver demostración</button><button class="btn ghost sm" id="snd">🔊 Escuchar</button><button class="btn sm" id="save">Guardar</button></div>`;
      preview(myPawn());
      side.querySelectorAll(".cz-li").forEach((b) => b.onclick = () => { sfx.select(); sel = b.dataset.k; draw(); if (sel && pv) pv.demoTrail(sel); });
      side.querySelector("#demo").onclick = () => { if (!sel) return toast("Elige una estela"); pv && pv.demoTrail(sel); for (let i = 0; i < 8; i++) setTimeout(() => sfx.trail(sel), i * 280); };
      side.querySelector("#snd").onclick = () => { if (!sel) return; for (let i = 0; i < 5; i++) setTimeout(() => sfx.trail(sel), i * 250); };
      side.querySelector("#save").onclick = () => { saveSettings({ trail: sel }); sfx.reward(); toast(sel ? "Estela guardada: se verá en tus partidas" : "Estela desactivada"); };
    };
    draw();
  }
  // ---------------- EMOTES y sonidos
  function paintEmotes() {
    let sel = settings.emote || "dolor";
    const draw = () => {
      side.innerHTML = `<div class="cz-h">Cuando otro jugador te ataca con un booster</div>
        <div class="cz-list">${[["dolor", "😵", "¡Qué dolor!", "Tu ficha se echa atrás, ve estrellitas y se queja"], ["enfado", "😤", "¡Enfado!", "Tu ficha tiembla de rabia y suelta vapor"]].map(([k, e, n, d]) => `<button class="cz-li ${sel === k ? "on" : ""}" data-k="${k}"><span class="e">${e}</span><div><b>${n}</b><small>${d}</small></div></button>`).join("")}</div>
        <div class="cz-row"><button class="btn ghost sm" id="demo">▶ Ver y escuchar</button><button class="btn sm" id="save">Guardar</button></div>
        <div class="cz-h">Sonidos de las reacciones</div>
        <div class="cz-chips">${[["risa", "😂 Risa"], ["llanto", "😭 Llanto"], ["molesto", "😡 Molesto"], ["sorpresa", "😱 Sorpresa"], ["celebra", "👏 Celebración"]].map(([k, n]) => `<button data-v="${k}">${n}</button>`).join("")}</div>
        <div class="cz-h">Efectos para usar en la partida</div>
        <div class="cz-chips"><button data-s="fuegos">🎆 Fuegos artificiales</button><button data-s="cocos">🌧️ Lluvia de cocos</button></div>
        <div class="small muted">Se lanzan desde la barra de reacciones 😀 sobre la ficha de cualquier jugador. No cambian el turno ni el tiempo.</div>
        <label class="cz-check"><input type="checkbox" id="soc" ${settings.socialFx !== false ? "checked" : ""}> Ver efectos de otros jugadores</label>`;
      preview(myPawn());
      side.querySelectorAll(".cz-li").forEach((b) => b.onclick = () => { sel = b.dataset.k; draw(); pv && pv.demoReact(sel); sfx.voice(sel); });
      side.querySelector("#demo").onclick = () => { pv && pv.demoReact(sel); sfx.voice(sel); };
      side.querySelector("#save").onclick = () => { saveSettings({ emote: sel }); sfx.reward(); toast("Reacción guardada"); };
      side.querySelectorAll("[data-v]").forEach((b) => b.onclick = () => sfx.voice(b.dataset.v));
      side.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => { if (b.dataset.s === "fuegos") sfx.fireworks(); else sfx.cocoRain(); });
      side.querySelector("#soc").onchange = (e) => saveSettings({ socialFx: e.target.checked });
    };
    draw();
  }
}
