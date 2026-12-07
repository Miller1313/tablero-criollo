import { GRID, ESCALERAS as ESC, CONDUCTOS as CON, DINERO as MON, PUNTOS as PTS, cellType, TUNNEL_COLORS, setMap, mapOf, BLOCK_BOXES, ANCHORS, MAP_ID, SHOP_ICON } from "../data/board.js";
import { PAWN_DEFS } from "./pawns.js";
const ty = (n) => cellType(n);

export const THEMES = {
  selva: { isle: "#6fb24a", scene: "bg/s4_avila.jpg", name: "Selva del Ávila", ground: "#4f9a3a", frame: "#8a5326", road: ["#d9c49a", "#a98a5c"], pond: ["#5fd0e6", "#1d8fb0", "#0f5f78", "#8a7a55"], icons: { P: "🌴", T: "🌳", F: "🌺", L: "🌿", A: "🦜", p1: "🪷", p2: "🦆" } },
  playa: { isle: "#7cb84c", scene: "bg/s4_roques.jpg", name: "Playa de Choroní", ground: "#e3c98a", frame: "#6b4a2c", road: ["#b98a55", "#7a5530"], pond: ["#9ff4f0", "#2cc6c8", "#11808f", "#d9c08a"], icons: { P: "🌴", T: "⛱️", F: "🐚", L: "🦀", A: "🐢", p1: "🐠", p2: "🐚" } },
  andes: { isle: "#9cc27a", scene: "bg/s4_paramo.jpg", name: "Páramo de Mérida", ground: "#7ea86a", frame: "#5c4636", road: ["#dcd8cf", "#9b958a"], pond: ["#b9ecff", "#5aa9d6", "#2b6d99", "#9b958a"], icons: { P: "🌲", T: "🌲", F: "🌼", L: "🪨", A: "🐑", p1: "🦆", p2: "❄️" } },
  medanos: { isle: "#f0d49a", scene: "bg/s4_medanos.jpg", name: "Médanos de Coro", ground: "#e6c27a", frame: "#7a4f22", road: ["#c99a5a", "#8a6230"], pond: ["#9fe8e0", "#3ab3b0", "#1d6f6c", "#c99a5a"], icons: { P: "🌵", T: "🌵", F: "🌼", L: "🪨", A: "🐐", p1: "🦎", p2: "🦂" } },
  delta: { isle: "#5fa046", scene: "bg/s4_manglar.jpg", name: "Manglares del Delta", ground: "#3f7f3a", frame: "#5a3a1a", road: ["#c8b48a", "#8a7350"], pond: ["#7fc9b8", "#2f8a7a", "#16514a", "#6b5a3a"], icons: { P: "🌴", T: "🌳", F: "🌺", L: "🌿", A: "🐒", p1: "🛶", p2: "🐟" } },
  roraima: { isle: "#b5c06a", scene: "bg/s4_llanos.jpg", name: "Sabana de Roraima", like: "selva", ground: "#8f9b52", frame: "#5a4028", road: ["#d6c79a", "#9a8a60"], pond: ["#8fe0f0", "#2a9ab8", "#16607a", "#7a6a48"], icons: { P: "🌾", T: "🌳", F: "🌸", L: "🪨", A: "🦅", p1: "🐸", p2: "🪷" } },
  canaima: { isle: "#6cba5a", scene: "bg/s4_manglar.jpg", name: "Laguna Tropical", like: "delta", ground: "#3d8a46", frame: "#5a3a1a", road: ["#e0c8a0", "#a08860"], pond: ["#f0a0a8", "#c06070", "#7a3040", "#6b5a3a"], icons: { P: "🌴", T: "🌳", F: "🌺", L: "🌿", A: "🦜", p1: "🛶", p2: "🐟" } },
  roques: { isle: "#86c457", scene: "bg/s4_roques.jpg", name: "Archipiélago Los Roques", like: "playa", ground: "#f2e2b5", frame: "#2d6f8a", road: ["#c9a86a", "#8a6a3a"], pond: ["#b8fff8", "#3ad6d0", "#139096", "#e6d2a0"], icons: { P: "🌴", T: "⛵", F: "🦩", L: "🐚", A: "🐢", p1: "🐠", p2: "🐙" } },
  avila: { isle: "#88c060", scene: "bg/s4_avila.jpg", name: "Cerro El Ávila", like: "andes", ground: "#5f9a48", frame: "#4a3a2a", road: ["#d8d0c0", "#9a9080"], pond: ["#a8e4ff", "#4a9ad0", "#22608a", "#8a8070"], icons: { P: "🌳", T: "🌲", F: "🌼", L: "🪨", A: "🦜", p1: "🦆", p2: "🌸" } },
  morrocoy: { isle: "#7dbb4e", scene: "bg/s4_manglar.jpg", name: "Parque Morrocoy", like: "playa", ground: "#e9d59e", frame: "#6b4a2c", road: ["#b98a55", "#7a5530"], pond: ["#a6fff0", "#2ccaba", "#0f8a7f", "#d9c08a"], icons: { P: "🌴", T: "⛱️", F: "🐚", L: "🦀", A: "🐢", p1: "🐟", p2: "🦀" } },
  llanos: { isle: "#d0c066", scene: "bg/s4_llanos.jpg", name: "Llanos de Apure", ground: "#b4a24a", frame: "#7a4a1e", road: ["#e2c48c", "#9c7a44"], pond: ["#8fd6c8", "#3d9a8a", "#1f5e55", "#8a7046"], icons: { P: "🌳", T: "🐄", F: "🌾", L: "🌾", A: "🐎", p1: "🦩", p2: "🐊" } },
  caracas: { isle: "#95bd62", scene: "bg/s4_avila.jpg", name: "Caracas y El Ávila", like: "andes", ground: "#6a8a4a", frame: "#4a3a2a", road: ["#d8d0c0", "#9a9080"], pond: ["#a8e4ff", "#4a9ad0", "#22608a", "#8a8070"], icons: { P: "🌴", T: "🌳", F: "🌺", L: "🪨", A: "🦜", p1: "🦆", p2: "🌸" } },
  teleferico: { isle: "#74b850", scene: "bg/s4_avila.jpg", name: "Teleférico del Ávila", like: "selva", ground: "#3f8a3c", frame: "#5a3a1a", road: ["#e0c8a0", "#a08860"], pond: ["#8fe0f0", "#2a9ab8", "#16607a", "#7a6a48"], icons: { P: "🌴", T: "🌳", F: "🌺", L: "🌿", A: "🦜", p1: "🪷", p2: "🐸" } },
  maracaibo: { isle: "#e8a556", scene: "bg/s4_roques.jpg", name: "Costa Tropical", like: "playa", ground: "#cf7f36", frame: "#6b3a1c", road: ["#f0c890", "#a87840"], pond: ["#ffd4a8", "#c88ab8", "#6a4a8a", "#c07a3a"], icons: { P: "🌴", T: "⛵", F: "🌼", L: "🪨", A: "🦩", p1: "🐟", p2: "⛵" } },
  tovar: { isle: "#9bcd6a", scene: "bg/s4_tovar.jpg", name: "Colonia Tovar", like: "andes", ground: "#6aa04a", frame: "#5c3a22", road: ["#e2d2b0", "#a08a68"], pond: ["#b9ecff", "#5aa9d6", "#2b6d99", "#8a7a60"], icons: { P: "🌲", T: "🏡", F: "🌸", L: "🍓", A: "🐄", p1: "🦆", p2: "🌷" } },
  pico: { isle: "#aab884", scene: "bg/s4_paramo.jpg", name: "Pico Bolívar", like: "andes", ground: "#7d8a5e", frame: "#4a3a2e", road: ["#dcd8cf", "#9b958a"], pond: ["#b9ecff", "#5aa9d6", "#2b6d99", "#9b958a"], icons: { P: "🌲", T: "🌵", F: "🌼", L: "🪨", A: "🦅", p1: "❄️", p2: "🦆" } },
};
THEMES.coro = { ...THEMES.medanos, like: "medanos", name: "Coro Colonial", icons: { ...THEMES.medanos.icons, T: "⛪", A: "🐦" } };
export const THEME_KEYS = Object.keys(THEMES);
let TH = THEMES.selva;

export const U = 100, M = 80;
export const P = {};
export const BW = 22 * U + 2 * M, BH = 17 * U + 2 * M;
let OCC = new Set();
let curMap = null;
// Prepara todo para el escenario indicado (distribución + colores)
export function useBoard(theme = "selva") {
  TH = THEMES[theme] || THEMES.selva;
  setMap(mapOf(theme));
  if (curMap === MAP_ID) return;
  curMap = MAP_ID;
  GRID.forEach(([x, y], i) => { P[i] = [(x - 1) * U + M + U / 2, y * U + M + U / 2]; });
  OCC = new Set(GRID.map(([x, y]) => x + "," + y));
  for (const k in TUNNEL_SPOTS) delete TUNNEL_SPOTS[k];
  PIPE_CELLS.length = 0;
}

const STY = {
  T:     ["#9a6ee0", "#6a3fb8", "#3a1f6e"],
  P:     ["#5b97e6", "#2f62b8", "#16346e"],
  B:     ["#f2b552", "#d47a1c", "#7a3e08"],
  R:     ["#3fbfb8", "#17828a", "#0a4a50"],
  X:     ["#e0558f", "#a8235c", "#5e0f31"],
  plus:  ["#f3d877", "#c99b25", "#6e4f06"],
  minus: ["#e07563", "#b03a2e", "#5e1610"],
  pt:    ["#7cc96a", "#3f8f38", "#1c4d18"],
  v:     ["#fbf3e0", "#e3d0a6", "#8a6c3a"],
};
const ICON = { T: "🃏", P: "❓", B: SHOP_ICON, R: "🌀" };

function defs2() {
  let d = "";
  for (const k in STY) {
    const [a, b] = STY[k];
    d += `<linearGradient id="tg-${k}" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  }
  d += `
  <filter id="bevel" x="-10%" y="-10%" width="120%" height="120%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="5" result="b"/>
    <feSpecularLighting in="b" surfaceScale="6" specularConstant=".85" specularExponent="22" lighting-color="#fff" result="s"><feDistantLight azimuth="225" elevation="42"/></feSpecularLighting>
    <feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>
    <feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".75" k4="0"/>
  </filter>
  <filter id="bevelSoft" x="-10%" y="-10%" width="120%" height="120%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b"/>
    <feSpecularLighting in="b" surfaceScale="3" specularConstant=".6" specularExponent="16" lighting-color="#fff" result="s"><feDistantLight azimuth="225" elevation="50"/></feSpecularLighting>
    <feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>
    <feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".6" k4="0"/>
  </filter>
  <filter id="castS" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="castL" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="10"/></filter>
  <filter id="grass" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".008" numOctaves="4" seed="4" result="n"/>
    <feDiffuseLighting in="n" surfaceScale="5" lighting-color="#fff" result="l"><feDistantLight azimuth="225" elevation="62"/></feDiffuseLighting>
    <feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="2" seed="9" result="fine"/>
    <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.9 .6" result="fineA"/>
    <feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1.25" k2="0" k3="0" k4="0" result="lit"/>
    <feComposite in="fineA" in2="lit" operator="over"/>
  </filter>
  <filter id="isleF" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="6" result="n"/>
    <feDiffuseLighting in="n" surfaceScale="6" lighting-color="#fff" result="l"><feDistantLight azimuth="225" elevation="60"/></feDiffuseLighting>
    <feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1.2" k2="0" k3="0" k4="0" result="lit"/>
    <feComposite in="lit" in2="SourceAlpha" operator="in"/>
  </filter>
  <filter id="woodF" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".004 .09" numOctaves="3" seed="2" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .32  0 0 0 0 .17  0 0 0 0 .07  0 0 0 -1.6 1.1" result="grain"/>
    <feComposite in="grain" in2="SourceGraphic" operator="atop" result="g2"/>
    <feGaussianBlur in="SourceAlpha" stdDeviation="9" result="b"/>
    <feSpecularLighting in="b" surfaceScale="10" specularConstant=".7" specularExponent="18" lighting-color="#ffe6c0" result="s"><feDistantLight azimuth="225" elevation="40"/></feSpecularLighting>
    <feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>
    <feComposite in="g2" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".55" k4="0"/>
  </filter>
  <filter id="stone" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="7" result="n"/>
    <feDiffuseLighting in="n" surfaceScale="2.2" lighting-color="#fff" result="l"><feDistantLight azimuth="225" elevation="60"/></feDiffuseLighting>
    <feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1.1" k2="0" k3="0" k4="0" result="t"/>
    <feComposite in="t" in2="SourceAlpha" operator="in"/>
  </filter>
  <filter id="water" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="turbulence" baseFrequency=".02 .05" numOctaves="2" seed="3" result="n"/>
    <feDiffuseLighting in="n" surfaceScale="3" lighting-color="#e8fbff" result="l"><feDistantLight azimuth="225" elevation="65"/></feDiffuseLighting>
    <feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1.15" k2="0" k3="0" k4="0" result="t"/>
    <feComposite in="t" in2="SourceAlpha" operator="in"/>
  </filter>
  <linearGradient id="rail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3410"/><stop offset=".35" stop-color="#c98a48"/><stop offset=".6" stop-color="#e2ab6a"/><stop offset="1" stop-color="#6b3d14"/></linearGradient>
  <linearGradient id="pipeG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b4d1d"/><stop offset=".3" stop-color="#2fae4e"/><stop offset=".45" stop-color="#9af2ae"/><stop offset=".6" stop-color="#2fae4e"/><stop offset="1" stop-color="#0b4d1d"/></linearGradient>
  <linearGradient id="goldG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2b0"/><stop offset=".45" stop-color="#e9b632"/><stop offset="1" stop-color="#8c5c06"/></linearGradient>
  <radialGradient id="coinG" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fff7c8"/><stop offset=".5" stop-color="#efc03c"/><stop offset="1" stop-color="#9a6a08"/></radialGradient>
  <linearGradient id="cliff" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b3a2a"/><stop offset=".3" stop-color="#a7765a"/><stop offset=".55" stop-color="#c79a7a"/><stop offset="1" stop-color="#4b2c1e"/></linearGradient>
  <linearGradient id="fall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#d9f6ff" stop-opacity=".7"/></linearGradient>
  <radialGradient id="pondG" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#5fd0e6"/><stop offset=".7" stop-color="#1d8fb0"/><stop offset="1" stop-color="#0f5f78"/></radialGradient>
  <linearGradient id="startG2" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#7fd77a"/><stop offset="1" stop-color="#21883a"/></linearGradient>
  `;
  for (const k in COLC) {
    const [a, b, dk] = COLC[k];
    d += `<linearGradient id="tc-${k}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="side-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${dk}"/></linearGradient>`;
  }
  d += `<radialGradient id="ao" cx=".5" cy=".42" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>
  <filter id="grainF" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix type="saturate" values="0"/><feComposite in2="SourceAlpha" operator="in"/></filter>
  <filter id="bl2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
  <filter id="bl6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="bevelC" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="4" result="b"/><feSpecularLighting in="b" surfaceScale="7" specularConstant="1" specularExponent="20" lighting-color="#fff" result="s"><feDistantLight azimuth="235" elevation="45"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".8" k4="0"/></filter>`;
  return d;
}

export const gx = (x) => (x - 1) * U + M + U / 2, gy = (y) => y * U + M + U / 2;

const COLC = { T:["#b48cff","#7a4fd8","#3e1f80"], P:["#6fb0ff","#2f6fd8","#183c80"], B:["#ffc25a","#e07a12","#7a3e08"], R:["#5fe0d6","#14a0a8","#08545a"], X:["#ff6fa8","#d0266a","#6e0f38"], plus:["#ffe27a","#e0a820","#7a5406"], minus:["#ff8a72","#d43a2a","#6e1610"], pt:["#8fe07a","#3fa83a","#1c5a18"], v:["#fff8e6","#ecd9ac","#8a6c3a"] };
// Casilla estilo "caramelo 3D": costado grueso, bisel con brillo, textura fina y sombra sobre el suelo
function tile(n) {
  const [x, y] = P[n], t = ty(n), d = COLC[t][2], s = 84, h = 42;
  const F = `font-family="Archivo Black"`;
  let lab;
  if (t === "v") lab = `<text x="${x}" y="${y + 16}" text-anchor="middle" ${F} font-size="${n > 99 ? 42 : 48}" fill="#5a3c10" stroke="#fff" stroke-width="2" paint-order="stroke">${n}</text>`;
  else {
    const out = (txt, fs) => `<text x="${x}" y="${y + 14}" text-anchor="middle" ${F} font-size="${fs}" fill="#fff" stroke="${d}" stroke-width="7" paint-order="stroke">${txt}</text>`;
    let ev = "";
    if (ICON[t]) ev = `<text x="${x}" y="${y + 18}" text-anchor="middle" font-size="44" font-family="Noto Color Emoji">${ICON[t]}</text>`;
    if (t === "X") ev = out("X$", 34);
    if (t === "plus" || t === "minus") ev = out((t === "plus" ? "+" : "−") + Math.abs(MON[n]) + "$", Math.abs(MON[n]) >= 10 ? 27 : 32);
    if (t === "pt") ev = out("★+" + PTS[n], 28);
    const bw = n > 99 ? 34 : 28;
    lab = ev + `<rect x="${x - 40}" y="${y - 48}" width="${bw}" height="20" rx="10" fill="#000" fill-opacity=".55"/><text x="${x - 40 + bw / 2}" y="${y - 33}" text-anchor="middle" ${F} font-size="15" fill="#fff">${n}</text>`;
  }
  return `<g>
   <rect x="${x - h + 10}" y="${y - h + 26}" width="${s}" height="${s}" rx="18" fill="#000" opacity=".5" filter="url(#bl6)"/>
   <rect x="${x - h - 1}" y="${y - h + 17}" width="${s + 2}" height="${s}" rx="19" fill="#000" opacity=".45" filter="url(#bl2)"/>
   <rect x="${x - h}" y="${y - h + 16}" width="${s}" height="${s}" rx="18" fill="url(#side-${t})"/>
   <g filter="url(#bevelC)"><rect x="${x - h}" y="${y - h}" width="${s}" height="${s}" rx="18" fill="url(#tc-${t})"/></g>
   <rect x="${x - h}" y="${y - h}" width="${s}" height="${s}" rx="18" fill="url(#ao)"/>
   <rect x="${x - h}" y="${y - h}" width="${s}" height="${s}" rx="18" filter="url(#grainF)" opacity=".18"/>
   <path d="M${x - h + 9} ${y - h + 24} Q${x - h + 9} ${y - h + 7} ${x - h + 25} ${y - h + 7} L${x + h - 22} ${y - h + 7} Q${x + h - 10} ${y - h + 7} ${x + h - 12} ${y - h + 15} Q${x} ${y - h + 28} ${x - h + 9} ${y - h + 32} Z" fill="#fff" opacity=".42"/>
   <rect x="${x - h + 1.5}" y="${y - h + 1.5}" width="${s - 3}" height="${s - 3}" rx="17" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
   <rect x="${x - h}" y="${y - h}" width="${s}" height="${s + 16}" rx="18" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1.5"/>
   ${lab}</g>`;
}

function road() {
  let segs = "";
  for (let n = 0; n < 155; n++) {
    const [x1, y1] = P[n], [x2, y2] = P[n + 1];
    const w = 46, hx = Math.min(x1, x2), hy = Math.min(y1, y2);
    const horiz = y1 === y2;
    segs += horiz
      ? `<rect x="${hx}" y="${y1 - w / 2}" width="${Math.abs(x2 - x1)}" height="${w}" rx="6"/>`
      : `<rect x="${x1 - w / 2}" y="${hy}" width="${w}" height="${Math.abs(y2 - y1)}" rx="6"/>`;
  }
  return `<g opacity=".55" transform="translate(5 9)" filter="url(#castS)" fill="#081a05">${segs}</g>
  <g fill="${TH.road[1]}" transform="translate(0 5)">${segs}</g>
  <g fill="${TH.road[0]}" filter="url(#stone)">${segs}</g>`;
}

function ladder(a, b) {
  const [x1, y1] = P[a], [x2, y2] = P[b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const inset = (t) => {
    const ax = Math.abs(ux) > 1e-6 ? 40 / Math.abs(ux) : 1e9, ay = Math.abs(uy) > 1e-6 ? 40 / Math.abs(uy) : 1e9;
    return Math.min(ax, ay) - 8;
  };
  const s = inset(), e = L - inset();
  const pt = (t, o) => [x1 + ux * t + nx * o, y1 + uy * t + ny * o];
  const ang = Math.atan2(dy, dx) * 180 / Math.PI;
  const len = e - s, [cx, cy] = pt((s + e) / 2, 0);
  let rungs = "";
  for (let t = 14; t < len - 8; t += 22) rungs += `<rect x="${-len / 2 + t - 4}" y="-15" width="8" height="30" rx="3" fill="url(#rail)" transform="rotate(0)"/>`;
  const body = `${rungs}
    <rect x="${-len / 2}" y="-21" width="${len}" height="9" rx="4.5" fill="#6b3d14"/><rect x="${-len / 2}" y="-20" width="${len}" height="4" rx="2" fill="#e8b47a" opacity=".85"/>
    <rect x="${-len / 2}" y="12" width="${len}" height="9" rx="4.5" fill="#6b3d14"/><rect x="${-len / 2}" y="13" width="${len}" height="4" rx="2" fill="#e8b47a" opacity=".85"/>`;
  return `<g transform="translate(${cx + 7} ${cy + 11}) rotate(${ang})" opacity=".5" filter="url(#castS)" fill="#000">${body.replace(/fill="[^"]+"/g, 'fill="#0a1a05"')}</g>
  <g transform="translate(${cx} ${cy}) rotate(${ang})">${body}</g>`;
}

const inBox = (x, y) => BLOCK_BOXES.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);
const BLOCK = (x, y) => inBox(x, y) || x < 1 || x > 22 || y < 0 || y > 16;
const PIPE_CELLS = [];
function ladderNear(px, py) {
  for (const [a, b] of ESC) {
    const [x1, y1] = P[a], [x2, y2] = P[b], dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy;
    let t = ((px - x1) * dx + (py - y1) * dy) / L2; t = Math.max(0, Math.min(1, t));
    if (Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)) < 55) return true;
  }
  return false;
}
function pipeCell(n) {
  const [gxp, gyp] = GRID[n];
  for (const [ddx, ddy] of [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const cx = gxp + ddx, cy = gyp + ddy, k = cx + "," + cy;
    if (OCC.has(k) || BLOCK(cx, cy)) continue;
    if (PIPE_CELLS.some(([a, b]) => Math.abs(a - cx) + Math.abs(b - cy) <= 1)) continue;
    if ([[1,0],[-1,0],[0,1],[0,-1]].some(([u, v]) => { const j = GRID.findIndex(([p, q]) => p === cx + u && q === cy + v); return j >= 0 && j !== n && j !== 0; }) && false) continue;
    if (ladderNear(gx(cx), gy(cy))) continue;
    PIPE_CELLS.push([cx, cy]);
    return [cx, cy];
  }
  return null;
}
export const TUNNEL_SPOTS = {}; // "a-b": {in:[x,y], out:[x,y], color}
function tunnelMark(n, other, cost, kind, color) {
  const c = pipeCell(n);
  if (!c) return "";
  const key = kind === "in" ? `${n}-${other}` : `${other}-${n}`;
  TUNNEL_SPOTS[key] = TUNNEL_SPOTS[key] || { color };
  TUNNEL_SPOTS[key][kind] = [gx(c[0]), gy(c[1])];
  const px = gx(c[0]), py = gy(c[1]) + 10;
  const lab = kind === "in" ? `${n} → ${other} · ${cost}$` : `túnel de ${other}`;
  const w = lab.length * 9.4 + 24;
  return `<g transform="translate(${px} ${py})">
    <ellipse cx="8" cy="22" rx="46" ry="14" fill="#061505" opacity=".55" filter="url(#castS)"/>
    <path d="M-44 22 C-46 -2 -30 -26 0 -28 C30 -26 46 -2 44 22 Z" fill="#8c7c66" filter="url(#bevel)"/>
    <path d="M-44 22 C-46 -2 -30 -26 0 -28 C30 -26 46 -2 44 22 Z" fill="#8c7c66" filter="url(#stone)" opacity=".55"/>
    <path d="M-24 22 L-24 2 C-24 -14 24 -14 24 2 L24 22 Z" fill="${color}"/>
    <path d="M-18 22 L-18 4 C-18 -8 18 -8 18 4 L18 22 Z" fill="#0b0703"/>
    <path d="M-18 22 L-18 4 C-18 -8 18 -8 18 4 L18 22 Z" fill="url(#tunnelGlow)"/>
    <path d="M-12 22 L-6 8 M12 22 L6 8" stroke="#9a7a52" stroke-width="2.5"/>
    ${[12, 16, 20].map((y) => `<path d="M${-12 + (22 - y) * 0.4} ${y} H${12 - (22 - y) * 0.4}" stroke="#6b4a24" stroke-width="2"/>`).join("")}
    <g transform="translate(0 -44)"><rect x="${-w / 2}" y="-15" width="${w}" height="28" rx="14" fill="#1a1208" stroke="${color}" stroke-width="2.5"/><text x="0" y="5" text-anchor="middle" font-family="Archivo Black" font-size="15" fill="#fff3dc">${kind === "in" ? "🚇 " : ""}${lab}</text></g>
  </g>`;
}

function tree(x, y, s = 1, e = "🌴") {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="22" cy="10" rx="40" ry="13" fill="#061505" opacity=".5" filter="url(#castS)"/><text x="0" y="0" text-anchor="middle" font-size="86" font-family="Noto Color Emoji">${e}</text></g>`;
}

function rock(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="8" cy="18" rx="44" ry="14" fill="#061505" opacity=".5" filter="url(#castS)"/>
  <path d="M-40 14 C-44 -6 -26 -26 -4 -24 C18 -30 40 -12 40 8 C40 20 -30 24 -40 14Z" fill="#8a8a80" filter="url(#bevel)"/>
  <path d="M-40 14 C-44 -6 -26 -26 -4 -24 C18 -30 40 -12 40 8 C40 20 -30 24 -40 14Z" fill="#8a8a80" filter="url(#stone)" opacity=".6"/></g>`;
}

function tepuy(x, y) {
  return `<g transform="translate(${x} ${y})">
    <ellipse cx="30" cy="150" rx="260" ry="40" fill="#061505" opacity=".55" filter="url(#castL)"/>
    <path d="M-220 150 L-200 10 L-150 -30 L150 -40 L205 0 L230 150 Z" fill="url(#cliff)" filter="url(#bevel)"/>
    <path d="M-220 150 L-200 10 L-150 -30 L150 -40 L205 0 L230 150 Z" fill="url(#cliff)" filter="url(#stone)" opacity=".55"/>
    ${[-170, -120, -60, 0, 60, 120, 170].map((cx, i) => `<path d="M${cx} ${-20 + (i % 2) * 6} L${cx + 10} 150" stroke="#3b2216" stroke-width="3" opacity=".35"/>`).join("")}
    <path d="M-205 12 C-150 -40 -60 -55 0 -50 C80 -58 170 -48 208 2 C150 -14 60 -8 0 -12 C-80 -6 -150 -10 -205 12 Z" fill="#3d9a3a" filter="url(#bevelSoft)"/>
    <path d="M10 -12 C16 40 6 100 14 150 L46 150 C38 100 44 40 36 -12 Z" fill="url(#fall)"/>
    <ellipse cx="30" cy="150" rx="60" ry="16" fill="#e9fbff" opacity=".9" filter="url(#castS)"/>
    ${tree(-150, 120, .7, "🌴")}${tree(160, 130, .65, "🌴")}
  </g>`;
}

function deck(x, y, kind) {
  const isT = kind === "T";
  const g = isT ? "tg-T" : "tg-P", dk = isT ? "#3a1f6e" : "#16346e";
  let cards = "";
  for (let i = 0; i < 4; i++) {
    cards += `<g transform="translate(${-i * 3} ${-i * 7}) rotate(${(i - 1.5) * 4})"><rect x="-62" y="-82" width="124" height="164" rx="14" fill="${dk}"/><g filter="url(#bevel)"><rect x="-62" y="-88" width="124" height="164" rx="14" fill="url(#${g})"/></g>
    <rect x="-52" y="-78" width="104" height="144" rx="10" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.5"/>
    ${isT ? `<text x="0" y="12" text-anchor="middle" font-size="60" font-family="Noto Color Emoji">🃏</text>` : `<text x="0" y="22" text-anchor="middle" font-family="Archivo Black" font-size="86" fill="#fff" stroke="${dk}" stroke-width="7" paint-order="stroke">?</text>`}</g>`;
  }
  return `<g transform="translate(${x} ${y})">
    <ellipse cx="14" cy="112" rx="150" ry="30" fill="#061505" opacity=".6" filter="url(#castL)"/>
    <path d="M-140 70 L140 70 L128 112 L-128 112 Z" fill="#7a6a52"/>
    <g filter="url(#bevel)"><rect x="-150" y="46" width="300" height="34" rx="10" fill="#cdbb92"/></g>
    <rect x="-150" y="46" width="300" height="34" rx="10" fill="#cdbb92" filter="url(#stone)" opacity=".5"/>
    <g transform="translate(0 -24)">${cards}</g>
    <g transform="translate(0 64)"><rect x="-96" y="-17" width="192" height="34" rx="17" fill="${dk}" stroke="#f3d877" stroke-width="2.5"/><text x="0" y="8" text-anchor="middle" font-family="Archivo Black" font-size="20" fill="#f3d877" letter-spacing="2">${isT ? "TARJETAS" : "PREGUNTAS"}</text></g>
  </g>`;
}

function specials() {
  const [sx, sy] = P[0], [lx, ly] = P[155];
  const st = `<g>
    <rect x="${sx - 42 + 6}" y="${sy - 42 + 12}" width="84" height="84" rx="16" fill="#0b1f08" opacity=".55" filter="url(#castS)"/>
    <rect x="${sx - 42}" y="${sy - 35}" width="84" height="84" rx="16" fill="#145a24"/>
    <g filter="url(#bevel)"><rect x="${sx - 42}" y="${sy - 42}" width="84" height="84" rx="16" fill="url(#startG2)"/></g>
    <text x="${sx}" y="${sy + 4}" text-anchor="middle" font-size="34" font-family="Noto Color Emoji">🚩</text>
    <text x="${sx}" y="${sy + 32}" text-anchor="middle" font-family="Archivo Black" font-size="15" fill="#fff" stroke="#145a24" stroke-width="4" paint-order="stroke">SALIDA</text></g>`;
  const fin = `<g>
    <rect x="${lx - 46 + 6}" y="${ly - 46 + 12}" width="92" height="92" rx="18" fill="#0b1f08" opacity=".55" filter="url(#castS)"/>
    <rect x="${lx - 46}" y="${ly - 39}" width="92" height="92" rx="18" fill="#6e4f06"/>
    <g filter="url(#bevel)"><rect x="${lx - 46}" y="${ly - 46}" width="92" height="92" rx="18" fill="url(#goldG)"/></g>
    <text x="${lx}" y="${ly + 10}" text-anchor="middle" font-size="40" font-family="Noto Color Emoji">🏆</text>
    <text x="${lx}" y="${ly + 36}" text-anchor="middle" font-family="Archivo Black" font-size="14" fill="#fff" stroke="#6e4f06" stroke-width="4" paint-order="stroke">LLEGADA</text></g>`;
  return st + fin;
}

function shade(hex, t) {
  const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t);
  return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, "0")).join("");
}
// Islas de pasto que siguen el recorrido (las casillas quedan sobre "caminos" de tierra elevada)
function pathShadow() {
  const pts = GRID.map(([x, y]) => `${gx(x)},${gy(y)}`).join(" ");
  return `<polyline points="${pts}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="120" stroke-linejoin="round" stroke-linecap="round" transform="translate(6 14)" filter="url(#castL)"/>`;
}
function islands() {
  const c = TH.isle || shade(TH.ground, 0.25);
  const pts = GRID.map(([x, y]) => `${gx(x)},${gy(y)}`).join(" ");
  const pl = (st, w, extra = "") => `<polyline points="${pts}" fill="none" stroke="${st}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
  return `<g clip-path="url(#fieldClip)">
  ${pl("#000", 176, 'stroke-opacity=".38" transform="translate(10 26)" filter="url(#castL)"')}
  ${pl("#5a3a1e", 160, 'transform="translate(0 22)"')}
  ${pl("#7a5230", 160, 'transform="translate(0 14)"')}
  ${pl(shade(c, -0.35), 160, 'transform="translate(0 6)"')}
  ${pl(shade(c, 0.4), 158, 'transform="translate(0 -3)"')}
  <g filter="url(#isleF)">${pl(c, 154)}</g>
  </g>`;
}

function groundDecor() {
  const k = TH.like || Object.keys(THEMES).find((t) => THEMES[t] === TH);
  let r = 11, out = "";
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  if (k === "andes") {
    for (let i = 0; i < 26; i++) out += `<ellipse cx="${(rnd() * BW).toFixed(0)}" cy="${(rnd() * BH).toFixed(0)}" rx="${(60 + rnd() * 140).toFixed(0)}" ry="${(30 + rnd() * 60).toFixed(0)}" fill="#ffffff" opacity="${(0.25 + rnd() * 0.35).toFixed(2)}" filter="url(#castL)"/>`;
  } else if (k === "delta") {
    for (let i = 0; i < 30; i++) out += `<ellipse cx="${(rnd() * BW).toFixed(0)}" cy="${(rnd() * BH).toFixed(0)}" rx="${(50 + rnd() * 110).toFixed(0)}" ry="${(30 + rnd() * 50).toFixed(0)}" fill="#1f4f1c" opacity="${(0.25 + rnd() * 0.3).toFixed(2)}" filter="url(#castL)"/>`;
  } else if (k === "playa" || k === "medanos") {
    for (let i = 0; i < 40; i++) out += `<path d="M${(rnd() * BW).toFixed(0)} ${(rnd() * BH).toFixed(0)} q30 -12 60 0 q30 12 60 0" stroke="#fff6dc" stroke-width="5" fill="none" opacity=".35"/>`;
  } else if (k === "llanos") {
    for (let i = 0; i < 70; i++) { const x = rnd() * BW, y = rnd() * BH; out += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l-8 -26 M${(x + 6).toFixed(0)} ${y.toFixed(0)} l4 -30 M${(x + 12).toFixed(0)} ${y.toFixed(0)} l12 -22" stroke="#e8d27a" stroke-width="3" opacity=".55"/>`; }
  }
  return `<g clip-path="url(#fieldClip)">${out}</g>`;
}

function bigFeature(x, y) {
  const k = TH.like || Object.keys(THEMES).find((t) => THEMES[t] === TH);
  if (k === "selva") return tepuy(x, y);
  if (k === "playa") return `<g transform="translate(${x} ${y})">
    <ellipse cx="20" cy="70" rx="300" ry="120" fill="#d9c08a"/>
    <ellipse cx="20" cy="70" rx="280" ry="104" fill="url(#seaG)" filter="url(#water)"/>
    ${[-160, -60, 60, 170].map((dx, i) => `<path d="M${dx - 40} ${40 + (i % 2) * 40} q20 -10 40 0 q20 10 40 0" stroke="#ffffff" stroke-width="5" fill="none" opacity=".7"/>`).join("")}
    <text x="-120" y="70" font-size="70" text-anchor="middle" font-family="Noto Color Emoji">⛵</text>
    <text x="110" y="110" font-size="56" text-anchor="middle" font-family="Noto Color Emoji">🐬</text>
    <text x="210" y="40" font-size="40" text-anchor="middle" font-family="Noto Color Emoji">🐟</text>
    ${tree(-260, 150, .7, "🌴")}${tree(250, 170, .65, "🌴")}</g>`;
  if (k === "medanos") return `<g transform="translate(${x} ${y})">
    <ellipse cx="20" cy="150" rx="290" ry="40" fill="#5a3a10" opacity=".45" filter="url(#castL)"/>
    <path d="M-280 150 C-220 40 -140 20 -60 150 Z" fill="url(#duneG)" filter="url(#bevelSoft)"/>
    <path d="M-120 150 C-40 -40 80 -50 170 150 Z" fill="url(#duneG)" filter="url(#bevelSoft)"/>
    <path d="M90 150 C150 60 230 50 290 150 Z" fill="url(#duneG)" filter="url(#bevelSoft)"/>
    ${[-200, -20, 60, 200].map((dx, i) => `<path d="M${dx - 50} ${100 + (i % 2) * 20} q25 -10 50 0 q25 10 50 0" stroke="#fff3d0" stroke-width="4" fill="none" opacity=".55"/>`).join("")}
    <text x="-170" y="40" font-size="54" text-anchor="middle" font-family="Noto Color Emoji">🐪</text>
    <text x="40" y="-30" font-size="64" text-anchor="middle" font-family="Noto Color Emoji">☀️</text>
    ${tree(-260, 175, .8, "🌵")}${tree(250, 180, .75, "🌵")}${tree(150, 120, .5, "🦎")}</g>`;
  if (k === "delta") return `<g transform="translate(${x} ${y})">
    <path d="M-300 60 C-180 -20 -60 120 40 40 C140 -40 220 60 300 0 L300 110 C220 170 140 60 40 150 C-60 230 -180 90 -300 170 Z" fill="url(#seaG)" filter="url(#water)"/>
    <g transform="translate(-60 40)"><rect x="-70" y="-10" width="140" height="10" fill="#6b4422"/>${[-60, -20, 20, 60].map((px) => `<rect x="${px - 3}" y="0" width="6" height="50" fill="#5a3a1a"/>`).join("")}<path d="M-80 -10 L0 -70 L80 -10 Z" fill="#c9a15a" filter="url(#bevelSoft)"/><rect x="-50" y="-48" width="100" height="40" fill="#8a5a2a"/></g>
    <text x="150" y="110" font-size="60" text-anchor="middle" font-family="Noto Color Emoji">🛶</text>
    <text x="-220" y="140" font-size="44" text-anchor="middle" font-family="Noto Color Emoji">🐊</text>
    <text x="230" y="20" font-size="44" text-anchor="middle" font-family="Noto Color Emoji">🦜</text>
    ${tree(-260, 60, .8, "🌴")}${tree(260, 190, .8, "🌳")}${tree(-120, 200, .6, "🐒")}</g>`;
  if (k === "andes") return `<g transform="translate(${x} ${y})">
    <ellipse cx="20" cy="150" rx="280" ry="40" fill="#061505" opacity=".5" filter="url(#castL)"/>
    <path d="M-250 150 L-110 -40 L20 150 Z" fill="url(#rockG)" filter="url(#bevel)"/>
    <path d="M-120 150 L40 -90 L210 150 Z" fill="url(#rockG)" filter="url(#bevel)"/>
    <path d="M90 150 L190 10 L280 150 Z" fill="url(#rockG)" filter="url(#bevel)"/>
    <path d="M-110 -40 L-80 0 L-100 -5 L-120 10 L-140 -8 Z" fill="#ffffff"/>
    <path d="M40 -90 L85 -25 L60 -32 L40 -10 L15 -35 L0 -30 Z" fill="#ffffff"/>
    <path d="M190 10 L215 45 L195 40 L175 50 Z" fill="#ffffff"/>
    <path d="M-200 60 L240 -70" stroke="#333" stroke-width="2.5"/><text x="20" y="-5" font-size="34" text-anchor="middle" font-family="Noto Color Emoji">🚡</text>
    ${tree(-250, 175, .6, "🌲")}${tree(260, 180, .6, "🌲")}</g>`;
  return `<g transform="translate(${x} ${y})">
    <path d="M-290 120 C-180 40 -60 160 40 80 C140 0 220 90 300 40 L300 90 C220 140 140 50 40 130 C-60 210 -180 90 -290 170 Z" fill="url(#seaG)" filter="url(#water)"/>
    <text x="-150" y="70" font-size="54" text-anchor="middle" font-family="Noto Color Emoji">🐄</text>
    <text x="180" y="170" font-size="54" text-anchor="middle" font-family="Noto Color Emoji">🐎</text>
    <text x="40" y="20" font-size="40" text-anchor="middle" font-family="Noto Color Emoji">🦩</text>
    <text x="230" y="20" font-size="70" text-anchor="middle" font-family="Noto Color Emoji">🌞</text>
    ${tree(-250, 180, .9, "🌳")}${tree(-30, 200, .6, "🌴")}</g>`;
}

function pond(cx, cy) {
  const I = TH.icons, rim = TH.pond[3];
  return `<g>
    <ellipse cx="${cx}" cy="${cy}" rx="90" ry="110" fill="#0f3e2a" opacity=".6" transform="translate(6 10)" filter="url(#castS)"/>
    <ellipse cx="${cx}" cy="${cy}" rx="90" ry="110" fill="${rim}"/>
    <ellipse cx="${cx}" cy="${cy}" rx="78" ry="98" fill="url(#pondT)" filter="url(#water)"/>
    <text x="${cx - 46}" y="${cy + 40}" font-size="34" font-family="Noto Color Emoji">${I.p1}</text>
    <text x="${cx + 4}" y="${cy - 26}" font-size="30" font-family="Noto Color Emoji">${I.p2}</text></g>`;
}
// Árboles y adornos en los espacios libres (para las distribuciones nuevas)
function autoDecor() {
  const I = TH.icons, pool = [I.P, I.T, I.F, I.L, I.P, I.T, I.A];
  let r = 7 + curMap.charCodeAt(0);
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  const cells = [];
  for (let y = 1; y <= 16; y++) for (let x = 1; x <= 22; x++) {
    if (OCC.has(x + "," + y) || OCC.has(x + "," + (y - 1)) || inBox(x, y) || inBox(x, y - 1)) continue;
    if (PIPE_CELLS.some(([a, b]) => Math.abs(a - x) <= 1 && (y - b === 0 || y - b === 1 || b - y === 1))) continue;
    if (ladderNear(gx(x), gy(y)) || ladderNear(gx(x), gy(y) - 50)) continue;
    cells.push([x, y]);
  }
  const used = [];
  let out = "";
  for (const [x, y] of cells.sort(() => rnd() - 0.5)) {
    if (used.some(([a, b]) => Math.abs(a - x) <= 1 && Math.abs(b - y) <= 1)) continue;
    used.push([x, y]);
    const e = pool[Math.floor(rnd() * pool.length)];
    out += rnd() < 0.15 ? rock(gx(x), gy(y) + 10, 0.5) : tree(gx(x) + (rnd() - 0.5) * 20, gy(y) + 36, 0.5 + rnd() * 0.25, e);
    if (used.length > 34) break;
  }
  return out;
}

function scenery() {
  if (ANCHORS) return `${deck(gx(ANCHORS.deckT[0]), gy(ANCHORS.deckT[1]), "T")}${deck(gx(ANCHORS.deckP[0]), gy(ANCHORS.deckP[1]), "P")}`;
  return `${deck(gx(6.5), gy(2.4), "T")}${deck(gx(14.6), gy(10.6), "P")}`;
}

export function buildBoardSVG(fontCss = "", theme = "selva") {
  useBoard(theme);
  let tiles = "";
  for (let n = 1; n <= 154; n++) tiles += tile(n);
  const ladders = ESC.map((e) => ladder(...e)).join("");
  PIPE_CELLS.length = 0;
  const tunnels = CON.map(([a, b, c], i) => tunnelMark(a, b, c, "in", TUNNEL_COLORS[i]) + tunnelMark(b, a, c, "out", TUNNEL_COLORS[i])).join("");
  const scen = scenery();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BW} ${BH}" width="${BW}" height="${BH}">
  <defs>${fontCss ? `<style>${fontCss}</style>` : ""}${PAWN_DEFS}${defs2()}
  <radialGradient id="pondT" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="${TH.pond[0]}"/><stop offset=".7" stop-color="${TH.pond[1]}"/><stop offset="1" stop-color="${TH.pond[2]}"/></radialGradient>
  <radialGradient id="seaG" cx=".45" cy=".4" r=".8"><stop offset="0" stop-color="${TH.pond[0]}"/><stop offset=".6" stop-color="${TH.pond[1]}"/><stop offset="1" stop-color="${TH.pond[2]}"/></radialGradient>
  <linearGradient id="duneG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe2a8"/><stop offset=".5" stop-color="#e0aa5c"/><stop offset="1" stop-color="#a8702e"/></linearGradient>
  <linearGradient id="rockG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a9088"/><stop offset=".5" stop-color="#6e655e"/><stop offset="1" stop-color="#3e3832"/></linearGradient>
  <clipPath id="fieldClip"><rect x="0" y="0" width="${BW}" height="${BH}"/></clipPath>
  <radialGradient id="tunnelGlow" cx=".5" cy=".9" r=".7"><stop offset="0" stop-color="#ffb347" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
  ${pathShadow()}
  ${scen}
  ${tiles}
  ${specials()}
  ${ladders}
  ${tunnels}
</svg>`;
}

export function ensureTunnelSpots(theme) {
  if (theme) useBoard(theme);
  if (Object.keys(TUNNEL_SPOTS).length) return TUNNEL_SPOTS;
  PIPE_CELLS.length = 0;
  CON.forEach(([a, b, c], i) => { tunnelMark(a, b, c, "in", TUNNEL_COLORS[i]); tunnelMark(b, a, c, "out", TUNNEL_COLORS[i]); });
  return TUNNEL_SPOTS;
}

// Convierte el tablero en imagen una sola vez (mucho más fluido en el teléfono)
async function fontToCss(url, family) {
  try {
    const buf = await (await fetch(url)).arrayBuffer();
    let bin = "";
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return `@font-face{font-family:'${family}';src:url(data:font/ttf;base64,${btoa(bin)}) format('truetype');}`;
  } catch { return ""; }
}

const cache = {};
// El tablero viene ya dibujado como imagen dentro de la app (carga instantánea).
// Si por algo faltara, se dibuja en el teléfono como plan B.
export function boardImage(theme = "selva", draw = false) {
  if (!draw) return Promise.resolve(`boards/${theme}.jpg`);
  const key = "r_" + theme;
  if (!cache[key]) cache[key] = rasterize(theme);
  return cache[key];
}
async function rasterize(theme) {
  const css = await fontToCss("fonts/ArchivoBlack-Regular.ttf", "Archivo Black");
  const svg = buildBoardSVG(css, theme);
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const cv = document.createElement("canvas");
  cv.width = BW / 2; cv.height = BH / 2;
  cv.getContext("2d").drawImage(img, 0, 0, BW / 2, BH / 2);
  URL.revokeObjectURL(url);
  const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
  return URL.createObjectURL(blob);
}
