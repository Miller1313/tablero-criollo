import { MAPS, BOARDS } from "./maps.js";

export const LAST = 154;
export const FINISH = 155;

// Datos del tablero que se está jugando (cambian según el escenario de la partida)
export let MAP_ID = "A";
export let GRID, TARJETA, PREGUNTA, BOOSTER, REMOLINO, APUESTA, DINERO, PUNTOS, ESCALERAS, CONDUCTOS, BLOCK_BOXES, ANCHORS;

export function setMap(id) {
  const m = MAPS[id] || MAPS.A;
  MAP_ID = MAPS[id] ? id : "A";
  GRID = m.grid; TARJETA = m.T; PREGUNTA = m.P; BOOSTER = m.B; REMOLINO = m.R; APUESTA = m.X;
  DINERO = m.DIN; PUNTOS = m.PTS; ESCALERAS = m.ESC; CONDUCTOS = m.CON;
  BLOCK_BOXES = m.block; ANCHORS = m.anchors;
}
setMap("A");

export const BOARD_KEYS = Object.keys(BOARDS);
export const mapOf = (theme) => BOARDS[theme] || "A";

export const TUNNEL_COLORS = ["#ff8a3d", "#38c7ff", "#ff5fb7", "#b48cff", "#ffd23d"];

export function cellType(n) {
  if (n === 0) return "start";
  if (n >= FINISH) return "finish";
  if (TARJETA.includes(n)) return "T";
  if (PREGUNTA.includes(n)) return "P";
  if (BOOSTER.includes(n)) return "B";
  if (REMOLINO.includes(n)) return "R";
  if (APUESTA.includes(n)) return "X";
  if (DINERO[n] > 0) return "plus";
  if (DINERO[n] < 0) return "minus";
  if (PUNTOS[n]) return "pt";
  return "v";
}

export const CELL_NAMES = {
  start: "Salida", finish: "Llegada", T: "Tarjeta", P: "Pregunta", B: "Armería", R: "Remolino",
  X: "Apuesta X$", plus: "Dinero", minus: "Pierdes dinero", pt: "Puntos", v: "Casilla libre",
};

export const ladderFrom = (n) => ESCALERAS.find(([a]) => a === n);
export const conductFrom = (n) => CONDUCTOS.find(([a]) => a === n);

// Boosters (se compran en la Armería)
export const BOOSTERS = {
  banana: { name: "Banana", icon: "🍌", price: 5, desc: "Colócala en cualquier casilla: quien caiga retrocede 5." },
  hongo: { name: "Honguito", icon: "🍄", price: 5, desc: "Suma 1 a tu próximo dado." },
  escudo: { name: "Escudo", icon: "🛡️", price: 10, desc: "Te protege de los remolinos durante 1 turno." },
  estrella: { name: "Estrella", icon: "⭐", price: 20, desc: "Inmune a ataques y boosters durante 3 turnos." },
  coquito: { name: "Coquito", icon: "🥥", price: 20, desc: "Manda a la SALIDA a todos en tu fila y tu columna." },
  cocoDir: { name: "Coco dirigido", icon: "💣", price: 15, desc: "Le lanzas un coco con mecha a quien elijas: explota y retrocede 30 casillas." },
  proyectil: { name: "Proyectiles", icon: "🎯", price: 10, desc: "Disparas coquitos por tu fila y tu columna hasta tu próximo turno: quien los cruce retrocede 5." },
  resortera: { name: "Resortera", icon: "🏹", price: 10, desc: "Sales disparado 10 casillas hacia adelante." },
  iman: { name: "Imán", icon: "🧲", price: 10, desc: "Le robas 10$ a cada jugador que esté a 5 casillas o menos de ti." },
  trampa: { name: "Trampa de arena", icon: "⏳", price: 10, desc: "Pones una trampa en una casilla: quien caiga ahí pierde su próximo turno." },
  turbo: { name: "Turbo de guarapo", icon: "🥤", price: 10, desc: "En tu tiro lanzas dos dados y se usa el mejor." },
  bachaquero: { name: "Bachaquero", icon: "🐜", price: 15, desc: "Manda un bachaco que le roba la mitad de la plata a un jugador y te la trae." },
  espejo: { name: "Espejo", icon: "🪞", price: 15, desc: "Secreto: nadie sabe que lo tienes. Devuelve el próximo coco dirigido, coquito o proyectil a quien te lo lanzó." },
};
export const BOOSTER_KEYS = Object.keys(BOOSTERS);
export const SHOP_ICON = "⚔️";

export const CARDS = [
  { id: 1, text: "Retrocede 3 casillas", icon: "⬅️" },
  { id: 2, text: "Avanza 1 casilla, lento pero seguro", icon: "🐢" },
  { id: 3, text: "Cambia de jugador: intercambia tu lugar con alguien", icon: "🔄" },
  { id: 4, text: "Intercambio de boosters", icon: "🎒" },
  { id: 5, text: "¡Ganaste un booster!", icon: "🎁" },
  { id: 6, text: "Heredaste 20$", icon: "💰" },
  { id: 7, text: "Heredaste 10$", icon: "💵" },
  { id: 8, text: "Heredaste 5$", icon: "🪙" },
  { id: 9, text: "Retrocede hasta la SALIDA", icon: "🏁" },
  { id: 10, text: "Tira el dado y lo que salga multiplícalo por dos", icon: "✖️" },
  { id: 11, text: "Dirígete a la escalera más cercana", icon: "🪜" },
  { id: 12, text: "¡Libre! La suerte te acompaña", icon: "🍀" },
  { id: 13, text: "¡Estás de suerte! Ganaste otro dado", icon: "🎲" },
  { id: 14, text: "Avanza 3 casillas", icon: "⏩" },
  { id: 15, text: "Plomo o plata: paga 10$ o retrocede 5", icon: "💀" },
  { id: 16, text: "Pierdes el turno", icon: "😴" },
  { id: 17, text: "Ve a la Armería más cercana y reclama 1 booster", icon: SHOP_ICON },
];

// Tiempo de saqueo
export const LOOTS = {
  booster: { name: "Róbale un booster", icon: "🎒" },
  puntos: { name: "Quítale todos sus puntos", icon: "🪙" },
  dinero20: { name: "Quítale 20$", icon: "💵" },
  dinero: { name: "Quítale TODO su dinero", icon: "💰" },
};
export const LOOT_KEYS = Object.keys(LOOTS);

export const START_MONEY = 20;
