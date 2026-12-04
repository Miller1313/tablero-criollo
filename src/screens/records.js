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
  const el = h(`<div>${jungleBg()}<div class="page scroll-page">
    <div class="glass col" style="flex:.8;padding:14px;align-items:center;justify-content:center;gap:8px">
      ${pawnIcon(prof.pawn || { id: "rubi" }, 100, 130)}
      <div class="title-font" style="font-size:calc(var(--u)*4.4)">${esc(app.user.name)}</div>
      <div class="iconbtn" style="width:64px;height:64px;font-family:'Archivo Black';font-size:24px;color:#4a2e02">${lv.level}</div>
      <div class="muted small">Nivel ${lv.level}</div>
      <div class="xpbar" style="width:70%"><div style="width:${Math.round(lv.progress * 100)}%"></div></div>
      <div class="muted small">${s.xp || 0} / ${lv.next} XP</div>
    </div>
    <div class="col" style="flex:1.6;gap:10px">
      <div class="stats-grid">
        <div class="glass stat"><b>${played}</b><span>Partidas</span></div>
        <div class="glass stat"><b style="color:#7fe07a">${won}</b><span>Ganadas</span></div>
        <div class="glass stat"><b style="color:#ff8a7a">${s.lost || 0}</b><span>Perdidas</span></div>
        <div class="glass stat"><b>${pct}%</b><span>Efectividad</span></div>
        <div class="glass stat"><b>${s.points || 0}</b><span>Puntos ganados</span></div>
        <div class="glass stat"><b>${s.coquitos || 0}</b><span>Rivales eliminados 🥥</span></div>
        <div class="glass stat"><b style="color:#ffd23d">${wallet().coins}</b><span>Monedas 🪙</span></div>
      </div>
      <div class="glass col" style="padding:10px 12px;gap:6px"><b class="small">ESTATUILLAS · ${Object.keys(TROPHIES).filter((k) => prof.trophies && prof.trophies[k]).length}/${Object.keys(TROPHIES).length} <span class="muted">(gana en cada paisaje para conseguirlas)</span></b>
        <div class="trophy-grid">${Object.entries(TROPHIES).map(([k, t]) => { const n = (prof.trophies && prof.trophies[k]) || 0; return `<div class="trophy ${n ? "on" : ""}"><div class="statue"><span class="e">${t.icon}</span></div><div class="base"></div><small>${esc(t.name)}</small>${n > 1 ? `<b>×${n}</b>` : ""}</div>`; }).join("")}</div></div>
      <div class="glass col" style="padding:10px 12px;gap:6px"><b class="small">LOGROS · ${ACHIEVEMENTS.filter((a) => prof.ach && prof.ach[a.id]).length}/${ACHIEVEMENTS.length} <span class="muted">(cada uno da +25 🪙)</span></b>
        <div class="ach-grid">${ACHIEVEMENTS.map((a) => `<div class="ach ${prof.ach && prof.ach[a.id] ? "on" : ""}"><span class="e">${a.icon}</span><div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div></div>`).join("")}</div></div>
    </div>
  </div></div>`);
  el.appendChild(topBar("RÉCORDS", () => homeScreen()));
  show(el);
}
