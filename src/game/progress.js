// Monedas, compras, premio diario y logros del jugador (se guardan en su perfil)
import { app } from "../store.js";
import { backend } from "../net/backend.js";

const save = (partial) => backend.saveProfile(app.user.uid, partial).catch(() => {});

export function wallet() {
  const p = app.profile || {};
  return { coins: p.coins || 0, owned: p.owned || {} };
}

export async function addCoins(n) {
  if (!app.profile) app.profile = {};
  app.profile.coins = Math.max(0, (app.profile.coins || 0) + n);
  await save({ coins: app.profile.coins });
  return app.profile.coins;
}

export async function buyItem(id, price) {
  const w = wallet();
  if (w.owned[id]) return;
  if (w.coins < price) throw new Error(`Te faltan ${price - w.coins} monedas 🪙`);
  app.profile.coins = w.coins - price;
  app.profile.owned = { ...w.owned, [id]: true };
  await save({ coins: app.profile.coins, owned: app.profile.owned });
}

// ---------- premio diario ----------
export const DAILY = [20, 25, 30, 40, 50, 60, 100];
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export async function claimDaily() {
  if (!app.profile) return null;
  const today = dayKey();
  const d = app.profile.daily || {};
  if (d.last === today) return null;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const streak = d.last === dayKey(y) ? Math.min((d.streak || 0) + 1, DAILY.length) : 1;
  const amount = DAILY[streak - 1];
  app.profile.daily = { last: today, streak };
  app.profile.coins = (app.profile.coins || 0) + amount;
  await save({ daily: app.profile.daily, coins: app.profile.coins });
  return { amount, streak };
}

// ---------- estatuillas (una por cada paisaje donde ganas) ----------
export const TROPHIES = {
  selva: { icon: "🦜", name: "Guacamaya de la Selva" }, playa: { icon: "🐚", name: "Caracola de Choroní" },
  andes: { icon: "🦅", name: "Cóndor de los Andes" }, medanos: { icon: "🌵", name: "Cardón de Coro" },
  delta: { icon: "🛶", name: "Curiara del Delta" }, roraima: { icon: "⛰️", name: "Tepuy de Roraima" },
  canaima: { icon: "💧", name: "Salto de Canaima" }, roques: { icon: "🐠", name: "Pez de Los Roques" },
  avila: { icon: "🏔️", name: "Cumbre del Ávila" }, morrocoy: { icon: "🦩", name: "Flamenco de Morrocoy" },
  llanos: { icon: "🐂", name: "Toro Llanero" }, caracas: { icon: "🏙️", name: "Torres de Caracas" },
  teleferico: { icon: "🚡", name: "Teleférico del Ávila" }, maracaibo: { icon: "🌉", name: "Puente del Lago" },
  tovar: { icon: "🍓", name: "Fresa de la Colonia Tovar" }, pico: { icon: "❄️", name: "Pico Bolívar" },
  coro: { icon: "⛪", name: "Catedral de Coro" },
};
export async function addTrophy(theme) {
  const t = TROPHIES[theme];
  if (!app.profile || !t) return null;
  const cur = app.profile.trophies || {};
  app.profile.trophies = { ...cur, [theme]: (cur[theme] || 0) + 1 };
  await save({ trophies: app.profile.trophies });
  return t;
}

// ---------- logros ----------
export const ACHIEVEMENTS = [
  { id: "primera_victoria", icon: "🏆", name: "Primera victoria", desc: "Gana tu primera partida" },
  { id: "primer_cocotazo", icon: "🥥", name: "Primer cocotazo", desc: "Manda a alguien a la SALIDA con un coquito" },
  { id: "rey_remolino", icon: "🌀", name: "Rey del remolino", desc: "Cae en 3 remolinos en una misma partida" },
  { id: "saqueador", icon: "🦝", name: "Saqueador", desc: "Roba a alguien en el tiempo de saqueo" },
  { id: "millonario", icon: "💰", name: "Millonario", desc: "Junta 100$ en una partida" },
  { id: "sabelotodo", icon: "🧠", name: "Sabelotodo", desc: "Responde bien 5 preguntas en una partida" },
  { id: "escalador", icon: "🪜", name: "Escalador", desc: "Sube 4 escaleras en una partida" },
  { id: "suertudo", icon: "🍀", name: "Suertudo", desc: "Gana 3 apuestas en una partida" },
  { id: "vence_maquina", icon: "🤖", name: "Más vivo que la máquina", desc: "Gana una partida contra la máquina" },
  { id: "campeon", icon: "👑", name: "Campeón", desc: "Gana un torneo" },
  { id: "veterano", icon: "🎖️", name: "Veterano", desc: "Juega 20 partidas" },
];
export const ACH_REWARD = 25;
export const hasAch = (id) => !!(app.profile && app.profile.ach && app.profile.ach[id]);

// Devuelve el logro si es nuevo (y da 25 monedas), o null si ya lo tenía
export async function unlock(id) {
  if (!app.profile || hasAch(id)) return null;
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a) return null;
  app.profile.ach = { ...(app.profile.ach || {}), [id]: Date.now() };
  app.profile.coins = (app.profile.coins || 0) + ACH_REWARD;
  await save({ ach: app.profile.ach, coins: app.profile.coins });
  return a;
}
