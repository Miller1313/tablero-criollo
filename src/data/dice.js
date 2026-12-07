// Diseños de dado (se compran en la tienda)
export const DICE = [
  { id: "clasico", n: "Clásico", price: 0, face: "#f4f4f8", pip: "#151515" },
  { id: "negro", n: "Noche", price: 80, face: "#1d1d24", pip: "#ffffff" },
  { id: "rubi", n: "Rubí", price: 100, face: "#c8102e", pip: "#ffffff" },
  { id: "madera", n: "Madera", price: 100, face: "#b07a45", pip: "#3a2210" },
  { id: "hielo", n: "Hielo", price: 120, face: "#bfe9ff", pip: "#0b5a8a" },
  { id: "tricolor", n: "Tricolor", price: 150, face: "linear-gradient(#ffcc00 0 33%, #00247d 33% 66%, #cf142b 66%)", pip: "#ffffff" },
  { id: "neon", n: "Neón", price: 150, face: "#111", pip: "#39ff14" },
  { id: "coco", n: "Coco", price: 180, face: "#6b3f1d", pip: "#fff6e0" },
  { id: "oro", n: "Oro", price: 250, face: "linear-gradient(135deg,#fff1a8,#e0a91d 55%,#a8730a)", pip: "#5a3a00" },
  { id: "galaxia", n: "Galaxia", price: 300, face: "radial-gradient(circle at 30% 30%,#7b4fff,#1d0a4a 70%)", pip: "#ffffff" },
  // dados especiales 3D (gratis): modelo WebGL con material propio, estela, destello y sonido propio
  { id: "dorado", n: "Dado Dorado", price: 0, special: true, face: "linear-gradient(135deg,#fff6c8,#f2c040 45%,#9a6a08)", pip: "#3a2400" },
  { id: "electrico", n: "Dado Eléctrico", price: 0, special: true, face: "radial-gradient(circle at 35% 30%,#2a3a5a,#0a0e18 70%)", pip: "#5ff0ff" },
];
export const diceById = (id) => DICE.find((d) => d.id === id) || DICE[0];
// CSS de cada diseño (se inyecta una vez)
export function injectDiceCss() {
  if (document.getElementById("dice-skins")) return;
  const st = document.createElement("style");
  st.id = "dice-skins";
  st.textContent = DICE.map((d) => `.skin-${d.id} .dface{background:${d.face} !important}.skin-${d.id} .dface i.p{background:${d.pip} !important}`).join("\n");
  document.head.appendChild(st);
}
export function diceFaceHtml(d, size = 46) {
  return `<span class="dprev" style="width:${size}px;height:${size}px;background:${d.face}"><i style="background:${d.pip}"></i><i style="background:${d.pip}"></i><i style="background:${d.pip}"></i></span>`;
}
