import { GRID } from "./grid.js";

export { GRID };
export const LAST = 154;
export const FINISH = 155;

export const TARJETA = [2, 16, 32, 42, 51, 58, 65, 72, 78, 90, 100, 112, 123, 131, 144, 153];
export const PREGUNTA = [5, 13, 24, 36, 47, 62, 85, 103, 118, 128, 137, 147];
export const BOOSTER = [14, 17, 35, 45, 50, 56, 67, 77, 89, 99, 113, 120, 134, 143, 151];
export const REMOLINO = [4, 19, 27, 38, 43, 53, 59, 73, 87, 96, 108, 117, 126, 139, 154];
export const APUESTA = [9, 21, 30, 39, 48, 54, 63, 70, 83, 94, 104, 111, 121, 129, 138, 149];
export const DINERO = {
  3: 5, 12: 5, 18: 5, 31: 5, 41: 5, 66: 5, 69: 5, 84: 5, 98: 5, 135: 5, 148: 5,
  8: 10, 15: 10, 23: 10, 44: 10, 61: 10, 74: 10, 93: 10, 106: 10, 122: 10, 145: 10,
  10: -5, 20: -5, 26: -5, 55: -5, 76: -5, 102: -5, 109: -5, 124: -5, 140: -5,
  33: -10, 49: -10, 68: -10, 88: -10, 115: -10, 132: -10,
};
export const PUNTOS = {
  7: 1, 22: 1, 34: 1, 46: 1, 57: 1, 82: 1, 91: 1, 110: 1, 127: 1, 152: 1,
  11: 2, 52: 2, 71: 2, 95: 2, 119: 2, 141: 2,
  29: 3, 64: 3, 79: 3, 105: 3, 133: 3,
};

// Escaleras: se pasan sacando 4, 5 o 6
export const ESCALERAS = [[2, 37], [6, 14], [12, 18], [17, 24], [26, 30], [29, 36], [38, 80], [45, 59], [54, 64], [60, 75], [82, 113], [97, 110], [116, 138], [118, 136], [121, 130], [131, 143], [140, 150]];
// Conductos (túneles): se pasan pagando
export const CONDUCTOS = [[10, 41, 20], [40, 76, 30], [50, 55, 5], [55, 62, 10], [129, 144, 20]];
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
  start: "Salida", finish: "Llegada", T: "Tarjeta", P: "Pregunta", B: "Booster", R: "Remolino",
  X: "Apuesta X$", plus: "Dinero", minus: "Pierdes dinero", pt: "Puntos", v: "Casilla libre",
};

export const ladderFrom = (n) => ESCALERAS.find(([a]) => a === n);
export const conductFrom = (n) => CONDUCTOS.find(([a]) => a === n);

// Boosters
export const BOOSTERS = {
  banana: { name: "Banana", icon: "🍌", price: 5, desc: "Colócala en cualquier casilla: quien caiga retrocede 5." },
  hongo: { name: "Honguito", icon: "🍄", price: 5, desc: "Suma 1 a tu próximo dado." },
  escudo: { name: "Escudo", icon: "🛡️", price: 10, desc: "Te protege de los remolinos durante 1 turno." },
  estrella: { name: "Estrella", icon: "⭐", price: 20, desc: "Inmune a ataques y boosters durante 3 turnos." },
  coquito: { name: "Coquito", icon: "🥥", price: 20, desc: "Manda a la SALIDA a todos en tu fila y tu columna." },
};
export const BOOSTER_KEYS = Object.keys(BOOSTERS);

export const CARDS = [
  { id: 1, text: "Retrocede 3 casillas", icon: "⬅️" },
  { id: 2, text: "Avanza 1 casilla", icon: "➡️" },
  { id: 3, text: "Intercambio de jugador", icon: "🔄" },
  { id: 4, text: "Intercambio de boosters", icon: "🎒" },
  { id: 5, text: "¡Ganaste un booster!", icon: "🎁" },
  { id: 6, text: "Heredaste 20$", icon: "💰" },
  { id: 7, text: "Heredaste 10$", icon: "💵" },
  { id: 8, text: "Heredaste 5$", icon: "🪙" },
  { id: 9, text: "Retrocede hasta la SALIDA", icon: "🏁" },
];

export const START_MONEY = 20;
