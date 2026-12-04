import { h, show, toast, esc } from "../ui.js";
import { backend } from "../net/backend.js";
import { app } from "../store.js";
import { PAWNS, FIGS, OBJ3D, figById, pawnIcon, PAWN_DEFS, pawnSvg } from "../render/pawns.js";
import { wallet, buyItem } from "../game/progress.js";
import { jungleBg, topBar } from "./common.js";
import { homeScreen } from "./home.js";
import { sfx } from "../fx/sound.js";

async function savePawn(pawn) {
  app.profile = { ...(app.profile || {}), pawn };
  await backend.saveProfile(app.user.uid, { pawn });
}

export function pawnScreen() {
  const cur = (app.profile && app.profile.pawn) || { id: "rubi" };
  const el = h(`<div>${jungleBg()}<div class="page">
    <div class="glass col" style="flex:1.5;padding:12px;min-width:0">
      <div class="pawn-grid" id="grid"></div>
    </div>
    <div class="glass col" style="flex:1;padding:12px;align-items:center;justify-content:center;gap:10px" id="side"></div>
  </div></div>`);
  el.appendChild(topBar("MI FICHA", () => homeScreen(), `<div class="coins-chip" id="coins"><span class="e">🪙</span><b>${wallet().coins}</b></div>`));
  const owns = (id) => { const f = figById(id); return !f || !f.price || wallet().owned[id]; };
  const grid = el.querySelector("#grid"), side = el.querySelector("#side");
  let sel = cur;
  const custom = cur.id === "custom" ? cur : (app.profile && app.profile.customPawn) || null;

  function renderGrid() {
    const items = [...FIGS.map((f) => ({ id: f.id, n: f.n, sp: f.price > 0, price: f.price })), ...PAWNS.map((p) => ({ id: p.id, n: p.n, sp: p.sp })), ...(custom ? [{ id: "custom", n: "La mía", sp: 1 }] : [])];
    grid.innerHTML = `<div class="pg-title">FICHAS 3D</div>` + items.map((p, i) => (i === OBJ3D.length ? `<div class="pg-title">FIGURAS</div>` : i === FIGS.length ? `<div class="pg-title">PEONES 3D</div>` : "") + `<div class="pcard ${p.sp ? "sp" : ""} ${sel.id === p.id ? "sel" : ""} ${owns(p.id) ? "" : "locked"}" data-id="${p.id}">
      ${pawnIcon(p.id === "custom" ? custom : { id: p.id }, 52, 68)}<b>${esc(p.n)}</b>${owns(p.id) ? "" : `<span class="price"><span class="e">🪙</span>${p.price}</span>`}</div>`).join("") +
      `<div class="pcard" data-id="paint" style="justify-content:center;background:radial-gradient(circle at 50% 35%,#e8d9ff,#b99af0 60%,#7b4bc9)"><span class="e" style="font-size:34px">🖌️</span><b style="color:#2c1258">Pintar</b></div>`;
    grid.querySelectorAll(".pcard").forEach((c) => c.onclick = () => {
      if (c.dataset.id === "paint") return painter();
      sel = c.dataset.id === "custom" ? custom : { id: c.dataset.id };
      renderGrid(); renderSide();
    });
  }
  function renderSide() {
    const f = figById(sel.id);
    const name = sel.id === "custom" ? "Tu ficha pintada" : f ? f.n : (PAWNS.find((p) => p.id === sel.id) || {}).n;
    const locked = !owns(sel.id);
    side.innerHTML = `<div style="animation:float 3s ease-in-out infinite">${pawnIcon(sel, 120, 156)}</div>
      <div class="h2">${esc(name)}</div>
      ${locked ? `<div class="small muted" style="text-align:center">Cómprala con monedas 🪙. Ganas monedas con torneos, victorias y el premio diario.</div><button class="btn gold" id="buy"><span class="e">🪙</span> COMPRAR POR ${f.price}</button>` : `<button class="btn" id="use">USAR ESTA FICHA</button>`}`;
    if (locked) {
      side.querySelector("#buy").onclick = async () => {
        try { await buyItem(f.id, f.price); sfx.buy(); toast(`¡${f.n} es tuya!`); el.querySelector("#coins b").textContent = wallet().coins; renderGrid(); renderSide(); }
        catch (e) { toast(e.message); }
      };
      return;
    }
    side.querySelector("#use").onclick = async () => {
      await savePawn(sel);
      sfx.buy();
      toast("¡Ficha guardada!");
      homeScreen();
    };
  }

  function painter() {
    side.innerHTML = "";
    const W = 200, H = 264;
    const box = h(`<div class="col gap" style="align-items:center;width:100%">
      <div class="painter">
        <canvas width="${W}" height="${H}" style="width:${W * 0.78}px;height:${H * 0.78}px"></canvas>
        <div class="col gap" style="justify-content:center">
          <div class="swatches"></div>
          <div class="tools">
            <button class="tool on" data-s="6">Fino</button><button class="tool" data-s="14">Medio</button><button class="tool" data-s="28">Grueso</button>
          </div>
          <div class="tools">
            <button class="tool" data-a="erase"><span class="e">🧽</span></button><button class="tool" data-a="fill"><span class="e">🪣</span></button>
            <button class="tool" data-a="undo"><span class="e">↩️</span></button><button class="tool" data-a="clear"><span class="e">🗑️</span></button>
            <label class="tool"><span class="e">🎨</span><input type="color" style="width:0;height:0;opacity:0;position:absolute"></label>
          </div>
        </div>
      </div>
      <div class="row gap"><button class="btn ghost sm" id="cancel">Cancelar</button><button class="btn sm" id="ok">GUARDAR</button></div>
    </div>`);
    side.appendChild(box);
    const cv = box.querySelector("canvas"), ctx = cv.getContext("2d");
    const colors = ["#e8283a", "#ff7a1a", "#ffc414", "#18b04a", "#12c2c9", "#1f6fff", "#8a3ffc", "#ff5fb7", "#ffffff", "#9aa0a8", "#33333d", "#7a4a1e", "#0038a8", "#d21034", "#ffcc00", "#00e5a0", "#ffd9b3", "#000000"];
    let color = colors[0], size = 6, erase = false;
    const sw = box.querySelector(".swatches");
    sw.innerHTML = colors.map((c, i) => `<div class="sw ${i === 0 ? "on" : ""}" style="background:${c}" data-c="${c}"></div>`).join("");
    sw.querySelectorAll(".sw").forEach((s) => s.onclick = () => { color = s.dataset.c; erase = false; sw.querySelectorAll(".sw").forEach((x) => x.classList.toggle("on", x === s)); });
    box.querySelector("input[type=color]").oninput = (e) => { color = e.target.value; erase = false; };
    box.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => { size = +b.dataset.s; box.querySelectorAll("[data-s]").forEach((x) => x.classList.toggle("on", x === b)); });
    // silueta como guía
    const sx = W / 100, sy = H / 132;
    function silhouette(c) {
      c.save(); c.scale(sx, sy);
      c.beginPath();
      c.moveTo(10, 112); c.bezierCurveTo(10, 103, 90, 103, 90, 112); c.lineTo(90, 119); c.bezierCurveTo(90, 129, 10, 129, 10, 119); c.closePath();
      c.moveTo(20, 110); c.bezierCurveTo(30, 92, 37, 74, 39, 56); c.lineTo(61, 56); c.bezierCurveTo(63, 74, 70, 92, 80, 110); c.bezierCurveTo(68, 118, 32, 118, 20, 110); c.closePath();
      c.moveTo(69, 56); c.ellipse(50, 56, 19, 6.5, 0, 0, Math.PI * 2);
      c.moveTo(73, 34); c.arc(50, 34, 23, 0, Math.PI * 2);
      c.restore();
    }
    // capa de pintura separada
    const paint = document.createElement("canvas"); paint.width = W; paint.height = H;
    const pctx = paint.getContext("2d", { willReadFrequently: true });
    if (custom && custom.img) { const im = new Image(); im.onload = () => { pctx.drawImage(im, 0, 0, W, H); redraw(); }; im.src = custom.img; }
    else { pctx.fillStyle = "#e8283a"; pctx.fillRect(0, 0, W, H); }
    function redraw() {
      ctx.clearRect(0, 0, W, H);
      ctx.save(); silhouette(ctx); ctx.clip("nonzero"); ctx.drawImage(paint, 0, 0);
      const g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, "rgba(0,0,0,.35)"); g.addColorStop(.4, "rgba(255,255,255,.18)"); g.addColorStop(1, "rgba(0,0,0,.4)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
      ctx.save(); silhouette(ctx); ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
    const histP = [];
    const snapP = () => { histP.push(pctx.getImageData(0, 0, W, H)); if (histP.length > 20) histP.shift(); };
    let drawing = false, last = null;
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); snapP(); drawing = true; last = pt(e); stroke(last, last); };
    cv.onpointermove = (e) => { if (!drawing) return; const p = pt(e); stroke(last, p); last = p; };
    cv.onpointerup = cv.onpointercancel = () => { drawing = false; };
    function stroke(a, b) {
      pctx.save();
      pctx.globalCompositeOperation = erase ? "destination-out" : "source-over";
      pctx.strokeStyle = color; pctx.lineWidth = size; pctx.lineCap = "round"; pctx.lineJoin = "round";
      pctx.beginPath(); pctx.moveTo(a[0], a[1]); pctx.lineTo(b[0] + 0.01, b[1]); pctx.stroke();
      pctx.restore(); redraw();
    }
    box.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => {
      const a = b.dataset.a;
      if (a === "erase") { erase = !erase; b.classList.toggle("on", erase); }
      if (a === "fill") { snapP(); pctx.fillStyle = color; pctx.fillRect(0, 0, W, H); redraw(); }
      if (a === "undo" && histP.length) { pctx.putImageData(histP.pop(), 0, 0); redraw(); }
      if (a === "clear") { snapP(); pctx.fillStyle = "#ffffff"; pctx.fillRect(0, 0, W, H); redraw(); }
    });
    box.querySelector("#cancel").onclick = () => renderSide();
    box.querySelector("#ok").onclick = async () => {
      const out = document.createElement("canvas"); out.width = 100; out.height = 132;
      out.getContext("2d").drawImage(paint, 0, 0, 100, 132);
      const img = out.toDataURL("image/png");
      const pawn = { id: "custom", img };
      app.profile = { ...(app.profile || {}), customPawn: pawn };
      await backend.saveProfile(app.user.uid, { customPawn: pawn });
      await savePawn(pawn);
      sfx.buy();
      toast("¡Tu ficha pintada está lista!");
      pawnScreen();
    };
    redraw();
  }

  renderGrid(); renderSide();
  show(el);
}
