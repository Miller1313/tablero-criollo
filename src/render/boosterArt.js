// ============================================================================
// Ícono de cada booster: su propio diseño original (el mismo dibujo de siempre),
// mostrado como modelo 3D renderizado y con el acabado que el jugador eligió en
// PERSONALIZAR BOOSTERS. Mientras el 3D se prepara, o si el teléfono no tiene
// WebGL, se ve el dibujo original tal cual (nada de medallones ni placas).
// ============================================================================
import { BOOSTERS } from "../data/board.js";
import { settings } from "../store.js";
import { icon3d, startIcons3d } from "./icons3d.js";

export const boosterSkin = (k) => { const f = (settings.bskins || {})[k]; return f && f !== "original" ? f : ""; };
export function boosterIcon(k, size = 48, finish = boosterSkin(k)) {
  startIcons3d();
  const key = "b:" + k + (finish ? "@" + finish : "");
  const url = icon3d(key), b = BOOSTERS[k];
  const inner = url ? `<img src="${url}" alt="" draggable="false" style="width:100%;height:100%;object-fit:contain">` : `<span class="e" style="font-size:${Math.round(size * 0.78)}px;line-height:1">${b ? b.icon : "❔"}</span>`;
  return `<span class="bicon" data-i3="${key}" style="display:inline-flex;align-items:center;justify-content:center;width:${size}px;height:${size}px">${inner}</span>`;
}
