// ============================================================================
// Iconografía propia de los boosters de Cocotazo: cada uno es un medallón con
// borde metálico de su color y su ilustración vectorial (nada de emojis genéricos).
// SVG puro: pesa poco, se ve nítido en cualquier pantalla y no carga imágenes.
// ============================================================================
const PAL = {
  banana: ["#ffd84a", "#c98a0e", "#3a2a06"], hongo: ["#ff5a4a", "#9e1a14", "#2a0806"], escudo: ["#6fb6ff", "#1f4f9e", "#0a1a38"],
  estrella: ["#ffe066", "#c99a0a", "#3a2a02"], coquito: ["#c58b5a", "#5a3115", "#1e1006"], cocoDir: ["#ff9a3d", "#8a3a0a", "#1a0e06"],
  proyectil: ["#ff6a6a", "#8a1a24", "#26060a"], resortera: ["#c9a06a", "#6b4420", "#1e1206"], iman: ["#ff6a5a", "#8e1e18", "#200606"],
  trampa: ["#ffc46a", "#a8681a", "#2a1806"], turbo: ["#9fe05a", "#3f8a1a", "#0e2206"], bachaquero: ["#ff7a4a", "#8a2a10", "#200a04"],
  espejo: ["#bff0ff", "#4f8fb0", "#0a2230"],
};
const GLYPH = {
  banana: `<path d="M17 37c6 11 24 13 32-1-2-2-4-2-6-2-5 7-16 9-23 2z" fill="#ffe25a" stroke="#7a5206" stroke-width="2" stroke-linejoin="round"/><path d="M22 38c7 5 16 4 21-3" stroke="#fff6b0" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/><rect x="45" y="29" width="4" height="7" rx="1.5" fill="#6b4420" transform="rotate(25 47 32)"/>`,
  hongo: `<path d="M15 34c0-12 34-12 34 0z" fill="#ff4a3a" stroke="#7a1410" stroke-width="2"/><circle cx="25" cy="27" r="3" fill="#fff"/><circle cx="36" cy="24" r="2.4" fill="#fff"/><circle cx="42" cy="30" r="2" fill="#fff"/><path d="M26 34h12v9c0 3-12 3-12 0z" fill="#fff1d6" stroke="#8a6a3a" stroke-width="2"/><circle cx="30" cy="39" r="1.2" fill="#3a2a1a"/><circle cx="34" cy="39" r="1.2" fill="#3a2a1a"/>`,
  escudo: `<path d="M32 13l14 5v12c0 10-7 16-14 20-7-4-14-10-14-20V18z" fill="#cfe6ff" stroke="#173a72" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 17l10 4v9c0 7-5 12-10 15z" fill="#4f8fe0"/><path d="M25 31l5 5 9-10" stroke="#173a72" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  estrella: `<path d="M32 12l5.9 12 13.1 1.9-9.5 9.3 2.3 13.1L32 42.1l-11.8 6.2 2.3-13.1-9.5-9.3 13.1-1.9z" fill="#ffe25a" stroke="#8a6206" stroke-width="2" stroke-linejoin="round"/><path d="M32 18l3.6 7.3" stroke="#fff6b0" stroke-width="2" stroke-linecap="round"/>`,
  coquito: `<circle cx="32" cy="33" r="14" fill="#7a4a24" stroke="#2e1608" stroke-width="2"/><path d="M22 27c3-4 6-5 9-5M27 44c4 2 9 1 12-2M40 25c2 2 3 4 3 6" stroke="#a8754a" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="28" cy="31" r="2" fill="#2e1608"/><circle cx="35" cy="30" r="2" fill="#2e1608"/><circle cx="31.5" cy="36" r="2" fill="#2e1608"/>`,
  cocoDir: `<circle cx="29" cy="37" r="12" fill="#2a2a30" stroke="#0a0a0e" stroke-width="2"/><ellipse cx="25" cy="33" rx="4" ry="2.5" fill="#fff" opacity=".35"/><rect x="35" y="22" width="6" height="5" rx="1" fill="#55555e" transform="rotate(40 38 24)"/><path d="M40 21c3-3 6-2 7-5" stroke="#c8a060" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M48 13l1.4 3 3.2.4-2.4 2.2.6 3.2-2.8-1.6-2.8 1.6.6-3.2-2.4-2.2 3.2-.4z" fill="#ffd23d" stroke="#ff7a1a" stroke-width="1"/>`,
  proyectil: `<circle cx="32" cy="33" r="15" fill="#fff" stroke="#7a1218" stroke-width="2"/><circle cx="32" cy="33" r="10.5" fill="#e8394a"/><circle cx="32" cy="33" r="6" fill="#fff"/><circle cx="32" cy="33" r="2.6" fill="#e8394a"/><path d="M48 17L33 32" stroke="#3a2a1a" stroke-width="2.4" stroke-linecap="round"/><path d="M45 15l5 0 0 5" stroke="#2f7fd8" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  resortera: `<path d="M32 50V34M32 34L22 18M32 34l10-16" stroke="#7a4a1e" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M32 34L22 18M32 34l10-16" stroke="#b07a3e" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M22 19c3 9 17 9 20 0" stroke="#e8394a" stroke-width="2.2" fill="none"/><circle cx="32" cy="27" r="3.4" fill="#5a3115" stroke="#2e1608" stroke-width="1.2"/>`,
  iman: `<path d="M20 16v15a12 12 0 0024 0V16h-8v15a4 4 0 01-8 0V16z" fill="#e8394a" stroke="#6e1010" stroke-width="2" stroke-linejoin="round"/><path d="M20 16h8v6h-8zM36 16h8v6h-8z" fill="#e6ecf2" stroke="#6e7a86" stroke-width="1.6"/><path d="M14 44l4-3M50 44l-4-3M32 51v-4" stroke="#ffd23d" stroke-width="2.2" stroke-linecap="round"/>`,
  trampa: `<path d="M21 13h22M21 51h22" stroke="#6b4420" stroke-width="3.4" stroke-linecap="round"/><path d="M23 14c0 10 9 13 9 18s-9 8-9 18h18c0-10-9-13-9-18s9-8 9-18z" fill="#fff3dc" fill-opacity=".55" stroke="#8a5a2a" stroke-width="2"/><path d="M27 22h10l-5 7zM25 49c2-5 5-7 7-7s5 2 7 7z" fill="#e0a43a"/>`,
  turbo: `<path d="M20 22h24l-3 28H23z" fill="#e8f6ff" fill-opacity=".6" stroke="#4f7a5a" stroke-width="2" stroke-linejoin="round"/><path d="M21.6 30h20.8l-2 19H23.6z" fill="#b9e05a"/><path d="M36 22l6-11" stroke="#e8394a" stroke-width="3" stroke-linecap="round"/><path d="M33 33l-5 7h4l-2 6 6-8h-4l2-5z" fill="#ffd23d" stroke="#8a6206" stroke-width="1"/>`,
  bachaquero: `<ellipse cx="22" cy="36" rx="7" ry="6" fill="#b5381a" stroke="#3a0e04" stroke-width="1.8"/><ellipse cx="33" cy="35" rx="4.4" ry="3.8" fill="#c8421e" stroke="#3a0e04" stroke-width="1.8"/><circle cx="42" cy="33" r="5" fill="#d24a22" stroke="#3a0e04" stroke-width="1.8"/><path d="M45 29c2-5 5-6 7-5M44 29c1-6 3-8 5-8" stroke="#3a0e04" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M30 38l-4 8M33 38l0 9M36 38l4 8M30 32l-4-7M33 32l0-8M36 32l4-7" stroke="#3a0e04" stroke-width="1.8" stroke-linecap="round"/><circle cx="44" cy="32" r="1.1" fill="#fff"/><rect x="14" y="22" width="9" height="6" rx="1.5" fill="#7cdc5a" stroke="#2f6a1e" stroke-width="1.2"/>`,
  espejo: `<ellipse cx="32" cy="26" rx="11" ry="13" fill="#d9f6ff" stroke="#3a6a86" stroke-width="2.4"/><path d="M26 21l6-5M26 28l11-9" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/><path d="M29 39h6l1 12h-8z" fill="#8a6a9a" stroke="#3a2a46" stroke-width="1.8" stroke-linejoin="round"/>`,
};
// medallón: borde metálico, fondo con volumen, brillo superior y la ilustración con sombra
export function boosterIcon(k, size = 48) {
  const p = PAL[k] || ["#ccc", "#666", "#222"], g = GLYPH[k] || "";
  return `<svg class="bicon" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><defs>
    <linearGradient id="br-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7e0"/><stop offset=".45" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient>
    <radialGradient id="bf-${k}" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="${p[0]}" stop-opacity=".55"/><stop offset=".55" stop-color="${p[1]}"/><stop offset="1" stop-color="${p[2]}"/></radialGradient></defs>
    <circle cx="32" cy="33.5" r="30" fill="#000" opacity=".28"/><circle cx="32" cy="32" r="30" fill="url(#br-${k})"/><circle cx="32" cy="32" r="25.5" fill="url(#bf-${k})" stroke="#000" stroke-opacity=".35" stroke-width="1"/>
    <ellipse cx="32" cy="17" rx="17" ry="7" fill="#fff" opacity=".16"/>
    <g transform="translate(1.2 1.8)" opacity=".35" style="filter:none">${g.replace(/fill="[^"]*"/g, 'fill="#000"').replace(/stroke="[^"]*"/g, 'stroke="#000"')}</g>${g}</svg>`;
}
