// Estado global sencillo de la app
const SKEY = "ajustes_v1";
const defaults = { sound: true, volume: 0.8, vibrate: true, autoZoom: true, effects: true, ambient: true, music: true, tilt3d: false, board3d: true, q3d: "auto",
  musicVol: 0.8, sfxVol: 1,                                  // volumen de música y de efectos (además del volumen general)
  trail: "", emote: "dolor", bskins: {},                      // personalización: estela de la ficha, reacción al recibir un booster, acabado de cada booster
  socialFx: true };                                           // ver los efectos sociales (fuegos artificiales / lluvia de cocos)

function load() {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(SKEY) || "{}") }; } catch { return { ...defaults }; }
}
export const settings = load();
export function saveSettings(p) {
  Object.assign(settings, p);
  try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch {}
}

export const app = {
  user: null,      // {uid, name, guest}
  profile: null,   // {name, pawn, stats}
  room: null,      // código de sala actual
};

export function levelFromXp(xp = 0) {
  const level = Math.floor(Math.sqrt(xp / 60)) + 1;
  const cur = 60 * (level - 1) ** 2, next = 60 * level ** 2;
  return { level, progress: (xp - cur) / (next - cur), next };
}

// Personalización que viaja con el jugador a la partida (la ven todos)
export function myCos() {
  const b = {}; for (const [k, v] of Object.entries(settings.bskins || {})) if (v && v !== "original") b[k] = v;
  return { trail: settings.trail || "", emote: settings.emote || "dolor", ...(Object.keys(b).length ? { bskins: b } : {}) };
}
