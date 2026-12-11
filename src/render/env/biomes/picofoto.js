// ============================================================================
// PICO BOLÍVAR: el tablero y su entorno son la ilustración del tablero (public/fondos/picofoto-piso.jpg y
// picofoto-entorno.jpg), vista con la misma inclinación de la imagen. Las casillas (mapa R) van por los caminos.
// Lo común (planos de la imagen, pasarelas, vegetación con tus modelos) está en fotobase.js.
// ============================================================================
import { fotoBase } from "./fotobase.js";

export default function picofoto(k) {
  const { THREE, hash } = k;
  const b = fotoBase(k, {
    id: "picofoto", far: "#cfd8e0", fog: "#dfe7ee", sign: [-6.43,-15.25], lights: { sky: "#f2f7ff", ground: "#c8d0d8", hemi: 0.72, sun: "#ffffff", sunI: 1.7, dir: [-10, 20, 8] },
    walk: [[3.5,1,2.5,1],[2.5,1,2.5,2]], wcells: [[2.5,1]], falls: [[-5.36,8.08,-4.98,9.8,0.29]],
    veg: [],
  });
  // nieve cayendo, muy suave
  k.particles({ count: b.HI ? 160 : 70, box: [-17, 17, 0, 6.5, -16, 11], color: "#ffffff", size: 0.045, drift: [0.06, -0.32, 0.02], wobble: 0.22, opacity: 0.5 });
  k.birds([{ sp: "condor", n: 2, c: [0, -4], r: [13, 9], y: 5.8, speed: 0.12, seed: 5 }]);
  return { sky: "linear-gradient(#6aa6dc, #b4d4ec 60%, #eef3f6)", hfn: b.hfn, fitPts: b.fitPts, look: b.look };
}
