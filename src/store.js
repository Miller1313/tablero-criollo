// Estado global sencillo de la app
const SKEY = "ajustes_v1";
const defaults = { sound: true, volume: 0.8, vibrate: true, autoZoom: true, effects: true, ambient: true, music: true, tilt3d: false, board3d: true, q3d: "auto" };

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
