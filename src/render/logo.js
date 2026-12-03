// Logo de Cocotazo: un coco con un dado
import { diceSvg, PAWN_DEFS } from "./pawns.js";

export function cocoSvg(cx, cy, r) {
  let hairs = "";
  let seed = 3;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2, rr = r * (0.35 + rnd() * 0.6);
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.95;
    const l = r * (0.12 + rnd() * 0.18), ang = a + 1.2 + rnd() * 0.6;
    hairs += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(Math.cos(ang) * l * 0.5).toFixed(1)} ${(Math.sin(ang) * l * 0.5 - 3).toFixed(1)} ${(Math.cos(ang) * l).toFixed(1)} ${(Math.sin(ang) * l).toFixed(1)}" stroke="${rnd() > 0.5 ? "#a8743f" : "#5a3415"}" stroke-width="${(1.5 + rnd() * 2).toFixed(1)}" fill="none" stroke-linecap="round" opacity=".85"/>`;
  }
  return `<g>
    <ellipse cx="${cx + r * 0.15}" cy="${cy + r * 1.02}" rx="${r * 0.95}" ry="${r * 0.2}" fill="#000" opacity=".35"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#cocoG)"/>
    ${hairs}
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#cocoShade)"/>
    <g transform="translate(${cx - r * 0.18} ${cy - r * 0.45})">
      <ellipse cx="0" cy="0" rx="${r * 0.1}" ry="${r * 0.12}" fill="#2a1406"/>
      <ellipse cx="${r * 0.26}" cy="${r * 0.02}" rx="${r * 0.1}" ry="${r * 0.12}" fill="#2a1406"/>
      <ellipse cx="${r * 0.13}" cy="${r * 0.22}" rx="${r * 0.09}" ry="${r * 0.11}" fill="#2a1406"/>
    </g>
    <ellipse cx="${cx - r * 0.38}" cy="${cy - r * 0.42}" rx="${r * 0.22}" ry="${r * 0.12}" fill="#fff" opacity=".28" transform="rotate(-35 ${cx - r * 0.38} ${cy - r * 0.42})"/>
  </g>`;
}

export const LOGO_DEFS = `
  <radialGradient id="cocoG" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#b67a43"/><stop offset=".55" stop-color="#7a4a1f"/><stop offset="1" stop-color="#3b1f0b"/></radialGradient>
  <radialGradient id="cocoShade" cx=".35" cy=".3" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
  <linearGradient id="logoTxt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset=".55" stop-color="#ffc533"/><stop offset="1" stop-color="#e07a10"/></linearGradient>
  <filter id="logoGlow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#000" flood-opacity=".45"/></filter>`;

// Ícono cuadrado (coco + dado)
export function logoMark(size = 512, withBg = true, scale = 1) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}"><defs>${PAWN_DEFS}${LOGO_DEFS}
    <radialGradient id="bgL" cx=".4" cy=".3" r=".85"><stop offset="0" stop-color="#3fd0c9"/><stop offset=".5" stop-color="#1b8f8a"/><stop offset="1" stop-color="#0b3f45"/></radialGradient></defs>
    ${withBg ? `<rect width="512" height="512" fill="url(#bgL)"/><circle cx="256" cy="256" r="225" fill="none" stroke="#ffd23d" stroke-width="10" opacity=".75"/>` : ""}
    <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
      ${cocoSvg(215, 250, 135)}
      ${diceSvg(345, 330, 62, 5, 3, 2)}
    </g></svg>`;
}

// Logo con nombre (para el inicio)
export function logoFull(width = 420) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 260" width="${width}" style="overflow:visible"><defs>${PAWN_DEFS}${LOGO_DEFS}</defs>
    <g class="logo-coco">${cocoSvg(110, 120, 88)}${diceSvg(180, 175, 36, 5, 3, 2)}</g>
    <text x="420" y="148" text-anchor="middle" font-family="Archivo Black" font-size="74" fill="url(#logoTxt)" stroke="#5a2a05" stroke-width="10" paint-order="stroke" filter="url(#logoGlow)" letter-spacing="2">COCOTAZO</text>
    <text x="420" y="192" text-anchor="middle" font-family="Poppins" font-weight="500" font-size="21" fill="#fff6dc" letter-spacing="5" opacity=".9">EL JUEGO DE MESA CRIOLLO</text>
  </svg>`;
}
