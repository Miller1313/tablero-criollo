// ============================================================================
// MÉDANOS DE CORO: el tablero y su entorno son la ilustración del tablero (public/fondos/medanosfoto-piso.jpg y
// medanosfoto-entorno.jpg), vista con la misma inclinación de la imagen. Las casillas (mapa I) van por los caminos.
// Lo común (planos de la imagen, pasarelas, vegetación con tus modelos) está en fotobase.js.
// ============================================================================
import { fotoBase } from "./fotobase.js";

export default function medanosfoto(k) {
  const { THREE, hash } = k;
  const b = fotoBase(k, {
    id: "medanosfoto", far: "#d8b679", fog: "#ead7ac", sign: [-5.16,-14.02], lights: { sky: "#fff4e0", ground: "#e2c48c", hemi: 0.7, sun: "#fff0d0", sunI: 1.9, dir: [-10, 20, 8] },
    walk: [], wcells: [],
    veg: [],
  });
  k.particles({ count: b.HI ? 90 : 35, box: [-24, 24, 0.02, 0.4, -18, 12], color: "#f3dcae", size: 0.06, drift: [0.9, 0, 0.1], wobble: 0.2, opacity: 0.55 });
  k.birds([{ sp: "zamuro", n: 4, c: [0, -2], r: [12, 8], y: 5, speed: 0.18, seed: 3 }]);
  return { sky: "linear-gradient(#6fb0dc, #b6d6ea 60%, #f0e2c2)", hfn: b.hfn, fitPts: b.fitPts, look: b.look };
}
