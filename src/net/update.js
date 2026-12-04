// Busca si hay una APK nueva en GitHub (solo en la app de Android)
import { h, modal } from "../ui.js";

const BUILD = typeof __BUILD__ !== "undefined" ? Number(__BUILD__) : 0;
const API = "https://api.github.com/repos/Miller1313/tablero-criollo/releases/latest";
export const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

export async function checkUpdate(manual = false) {
  if (!isNative() && !manual) return null;
  try {
    const r = await fetch(API, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) throw new Error();
    const rel = await r.json();
    const num = Number(String(rel.tag_name || "").split(".").pop()) || 0;
    const apk = (rel.assets || []).find((a) => a.name.endsWith(".apk"));
    if (!apk) return null;
    if (num <= BUILD && !manual) return null;
    const nueva = num > BUILD;
    const c = h(`<div class="col gap" style="align-items:center;width:min(80vw,440px)"><div class="m-title"><span class="e">⬇️</span> ${nueva ? "¡HAY UNA VERSIÓN NUEVA!" : "YA TIENES LA ÚLTIMA VERSIÓN"}</div>
      <div class="m-text" style="margin:0">${rel.name || rel.tag_name}${BUILD ? ` · tienes la ${BUILD}` : ""}</div>
      <div class="row gap">${nueva || manual ? `<button class="btn gold" id="dl">DESCARGAR E INSTALAR</button>` : ""}<button class="btn ghost" id="no">${nueva ? "Después" : "Cerrar"}</button></div>
      <div class="small muted" style="text-align:center">Se descarga la APK; ábrela para instalarla encima. No pierdes tus datos.</div></div>`);
    const m = modal(c, { closable: true });
    c.querySelector("#no").onclick = () => m.close();
    const dl = c.querySelector("#dl");
    if (dl) dl.onclick = () => { location.href = apk.browser_download_url; m.close(); };
    return num;
  } catch {
    if (manual) location.href = "https://github.com/Miller1313/tablero-criollo/releases/latest";
    return null;
  }
}
