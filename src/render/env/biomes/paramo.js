// ============================================================================
// PÁRAMO DE MÉRIDA: el tablero y su entorno son la ilustración del tablero (public/fondos/paramo-piso.jpg y
// paramo-entorno.jpg), vista con la misma inclinación de la imagen. Las casillas (mapa J) van por los caminos.
// Lo común (planos de la imagen, pasarelas, vegetación con tus modelos) está en fotobase.js.
// ============================================================================
import { fotoBase } from "./fotobase.js";

export default function paramo(k) {
  const { THREE, hash } = k;
  const b = fotoBase(k, {
    id: "paramo", far: "#6f7d4c", fog: "#c7d4da", sign: [-6.58,-14.61], lights: { sky: "#eef4ff", ground: "#9a9a70", hemi: 0.7, sun: "#fff6e8", sunI: 1.7, dir: [-10, 20, 8] },
    walk: [[1.5,-4,2.5,-4],[2.5,-4,3.5,-4]], wcells: [[2.5,-4]], falls: [[-7.28,-9.74,-6.86,-8.46,0.33],[0.68,-1.72,1.05,-0.38,0.44]],
    veg: [],
  });
  k.particles({ count: b.HI ? 50 : 20, box: [-26, 26, 0.6, 4, -24, 8], color: "#ffffff", size: 2.4, drift: [0.35, 0, 0.05], wobble: 0.5, opacity: 0.13 });
  k.birds([{ sp: "condor", n: 2, c: [-2, -4], r: [13, 9], y: 5.5, speed: 0.12, seed: 5 }]);
  return { sky: "linear-gradient(#6fa6d4, #bcd5e4 60%, #e6edf0)", hfn: b.hfn, fitPts: b.fitPts, look: b.look };
}
