import { h, show, esc } from "../ui.js";
import { backend } from "../net/backend.js";
import { app, levelFromXp } from "../store.js";
import { pawnIcon } from "../render/pawns.js";
import { jungleBg, topBar } from "./common.js";
import { homeScreen } from "./home.js";
import { ACHIEVEMENTS, wallet, TROPHIES } from "../game/progress.js";

export async function recordsScreen() {
  const prof = (await backend.getProfile(app.user.uid).catch(() => null)) || app.profile || {};
  app.profile = { ...(app.profile || {}), ...prof };
  const s = prof.stats || {};
  const lv = levelFromXp(s.xp || 0);
  const played = s.played || 0, won = s.won || 0;
  const pct = played ? Math.round((won / played) * 100) : 0;
  const nTro = Object.keys(TROPHIES).filter((k) => prof.trophies && prof.trophies[k]).length, totTro = Object.keys(TROPHIES).length;
  const nAch = ACHIEVEMENTS.filter((a) => prof.ach && prof.ach[a.id]).length;
  const achs = [...ACHIEVEMENTS].sort((a, b) => ((prof.ach && prof.ach[b.id]) ? 1 : 0) - ((prof.ach && prof.ach[a.id]) ? 1 : 0));
  const stat = (v, l, c = "", ic = "") => `<div class="rc-stat"><span class="e">${ic}</span><b style="${c ? "color:" + c : ""}">${v}</b><small>${l}</small></div>`;
  const el = h(`<div>${jungleBg()}<div class="page rc-page">
    <div class="glass rc-prof">
      <div class="rc-av">${pawnIcon(prof.pawn || { id: "rubi" }, 70, 91)}<span class="rc-lv">${lv.level}</span></div>
      <div class="rc-who"><div class="title-font rc-name">${esc(app.user.name)}</div>
        <div class="small muted">Nivel ${lv.level} · ${s.xp || 0} / ${lv.next} XP</div>
        <div class="xpbar"><div style="width:${Math.round(lv.progress * 100)}%"></div></div>
        <div class="rc-mini"><span>🏆 ${won} ganadas</span><span>🪙 ${wallet().coins}</span><span>🗿 ${nTro}/${totTro}</span></div>
      </div>
    </div>
    <div class="glass rc-body">
      <div class="seg rc-tabs"><button data-t="st" class="on">📊 Estadísticas</button><button data-t="tr">🗿 Estatuillas ${nTro}/${totTro}</button><button data-t="ac">🏅 Logros ${nAch}/${ACHIEVEMENTS.length}</button></div>
      <div class="rc-tab" data-t="st"><div class="rc-stats">
        ${stat(played, "Partidas", "", "🎲")}${stat(won, "Ganadas", "#7fe07a", "🏆")}${stat(s.lost || 0, "Perdidas", "#ff8a7a", "💔")}${stat(pct + "%", "Efectividad", "", "🎯")}
        ${stat(s.points || 0, "Puntos ganados", "", "⭐")}${stat(s.coquitos || 0, "Rivales eliminados", "", "🥥")}${stat(wallet().coins, "Monedas", "#ffd23d", "🪙")}
      </div></div>
      <div class="rc-tab" data-t="tr" hidden><div class="small muted" style="text-align:center;margin-bottom:6px">Gana una partida en cada paisaje para conseguir su estatuilla</div>
        <div class="trophy-grid">${Object.entries(TROPHIES).map(([k, tr]) => { const n = (prof.trophies && prof.trophies[k]) || 0; return `<div class="trophy ${n ? "on" : ""}"><div class="statue"><span class="e">${tr.icon}</span></div><div class="base"></div><small>${esc(tr.name)}</small>${n > 1 ? `<b>×${n}</b>` : ""}</div>`; }).join("")}</div></div>
      <div class="rc-tab" data-t="ac" hidden><div class="small muted" style="text-align:center;margin-bottom:6px">Cada logro te da +25 🪙</div>
        <div class="rc-achs">${achs.map((a) => { const ok = prof.ach && prof.ach[a.id]; return `<div class="rc-ach ${ok ? "on" : ""}"><span class="e">${ok ? a.icon : "🔒"}</span><div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div>${ok ? '<i>✔</i>' : ""}</div>`; }).join("")}</div></div>
    </div>
  </div></div>`);
  el.querySelectorAll(".rc-tabs button").forEach((b) => b.onclick = () => {
    el.querySelectorAll(".rc-tabs button").forEach((x) => x.classList.toggle("on", x === b));
    el.querySelectorAll(".rc-tab").forEach((x) => (x.hidden = x.dataset.t !== b.dataset.t));
  });
  el.appendChild(topBar("RÉCORDS", () => homeScreen()));
  show(el);
}
