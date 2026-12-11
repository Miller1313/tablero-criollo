// ============================================================================
// CARACAS (maqueta) — el tablero y su entorno son la ilustración de la maqueta (public/fondos/caracas-piso.jpg
// y caracas-entorno.jpg), enderezada para que la cámara inclinada del juego la vuelva a ver en perspectiva:
// el Ávila con el hotel y el teleférico, el mar de La Guaira detrás y la ciudad a los lados.
// Las casillas (mapa G) van por las calles sin pisar los monumentos.
// En 3D, con TUS modelos (public/models/caracas/modelos.json): los edificios de las orillas de adentro del
// tablero (ranura "edificio") y los árboles de adentro (ranura "arbol"); los pintados se borraron de la imagen.
// ============================================================================
import { slot } from "../models.js";

const TREES = [[-10.8,-9.56,0.47],[3.51,-9.4,0.65],[4.19,-9.41,0.65],[2.12,-9.25,0.61],[4.74,-9.35,0.52],[3.05,-9.26,0.5],[10.82,-9.14,0.51],[-3.66,-9.01,0.58],[-2.97,-9.01,0.46],[8.3,-8.68,0.62],[8.86,-8.36,0.54],[7.96,-7.82,0.53],[9.01,-8.82,0.45],[6.44,-8.0,0.57],[6.41,-7.12,0.54],[6.43,-8.46,0.5],[9.61,-8.29,0.5],[-0.95,-7.04,0.45],[9.54,-5.53,0.6],[9.45,-6.11,0.52],[9.4,-6.57,0.49],[6.57,-5.29,0.58],[0.19,-4.96,0.49],[10.29,-4.86,0.47],[-9.57,-4.2,0.47],[-1.3,-3.0,0.53],[0.78,-1.12,0.45],[-3.06,-1.2,0.52],[5.75,-1.07,0.45],[2.76,-0.77,0.49],[3.26,0.25,0.57],[2.8,1.4,0.5],[9.69,1.56,0.51],[7.44,1.64,0.53],[7.32,2.1,0.48],[5.21,3.82,0.58],[5.78,4.19,0.55],[6.57,3.73,0.46],[8.45,4.04,0.53],[8.82,4.56,0.49],[4.79,3.8,0.45],[5.0,4.31,0.5],[6.76,4.38,0.51],[0.64,5.26,0.5],[4.65,5.02,0.47],[9.46,5.16,0.46],[-10.55,5.44,0.65],[8.79,5.57,0.52],[4.57,5.61,0.54],[9.38,6.38,0.48],[5.51,6.68,0.47],[-10.27,7.2,0.58],[-10.4,6.59,0.53],[8.89,6.82,0.51],[4.82,7.01,0.47],[5.9,6.84,0.48],[7.1,7.27,0.54],[3.88,8.96,0.53],[3.29,8.73,0.5],[4.34,9.24,0.48],[5.84,9.32,0.58],[4.99,9.41,0.63],[4.51,9.48,0.46],[-6.06,-9.01,0.51],[8.63,-7.78,0.41],[0.31,-7.23,0.39],[-4.73,-4.86,0.5],[6.95,-4.86,0.55],[7.86,-4.77,0.46],[-8.98,-3.93,0.52],[-7.23,-4.03,0.41],[-3.18,-2.77,0.48],[-1.92,-2.77,0.52],[0.76,-2.76,0.41],[1.45,-2.73,0.41],[1.87,-2.3,0.52],[-2.29,-0.92,0.47],[8.74,-1.08,0.42],[9.83,-0.94,0.48],[3.5,1.94,0.53],[-0.54,2.39,0.45],[8.23,5.66,0.39],[8.59,6.21,0.44],[7.72,9.05,0.54]];                // [x, z, tamaño] de los árboles (donde estaban los pintados)

export default function caracasfoto(k) {
  const { THREE, hash } = k;
  const HI = k.Q.terrain >= 150, ALTO = k.Q.fx >= 1;
  k.lights({ sky: "#dcecff", ground: "#8a9a86", hemi: 0.62, sun: "#fff1dc", sunI: 1.9, dir: [-11, 20, 12] });
  k.fog("#5d8fb0", 80, 180);
  const X0 = -12.6, X1 = 12.6, Z0 = -9.8, Z1 = 9.8;
  const hfn = () => -0.03;
  const KC = Object.assign({}, k, { biomeId: "caracas" });            // usa la misma carpeta de modelos de Caracas

  // ---------------- la imagen: entorno (baja resolución) + tablero (alta resolución), colores tal cual
  const far = k.mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#2f6f95" })); far.position.y = -0.07;
  const plane = (url, ex0, ex1, ez0, ez1, y, ro) => {
    const m = new THREE.MeshBasicMaterial({ color: "#5d8fb0", toneMapped: false });
    const p = k.mesh(new THREE.PlaneGeometry(ex1 - ex0, ez1 - ez0).rotateX(-Math.PI / 2), m); p.position.set((ex0 + ex1) / 2, y, (ez0 + ez1) / 2); p.renderOrder = ro;
    new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.map = t; m.color.set("#ffffff"); m.needsUpdate = true; k.shadowsDirty && k.shadowsDirty(); });
  };
  plane("fondos/caracas-entorno.jpg", -60, 60, -80, 30, -0.05, -9);
  plane(HI ? "fondos/caracas-piso.jpg" : "fondos/caracas-piso-1k.jpg", -13.2, 13.2, -20, 11.2, -0.035, -8);
  if (k.Q.shadows) { const sh = k.mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.26 })); sh.position.y = -0.028; sh.receiveShadow = true; }
  const SCN = k.add(new THREE.Group()).parent, track = (fn) => { const n = SCN.children.length; fn(); return SCN.children.slice(n); };

  // ---------------- edificios de las orillas de adentro del tablero (tus modelos, ranura "edificio")
  {
    const B = [];
    for (let z = Z0 + 0.65; z <= Z1 - 0.45; z += 1.02) {
      B.push({ x: X0 + 0.8, y: -0.03, z, w: 0.86, h: 0.86 * (2.4 + hash(z, 1) * 2.2), ry: Math.PI / 2 });                       // izquierda: torres
      B.push({ x: X1 - 0.8, y: -0.03, z, w: 0.86, h: 0.86 * (z > 3 ? 1.1 + hash(z, 2) * 0.6 : 1.8 + hash(z, 3) * 1.8), ry: -Math.PI / 2 });   // derecha: más bajos hacia El Hatillo
    }
    slot(KC, "edificio", B, () => track(() => {
      const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
      k.inst(geo, mat, B, (o, b) => { o.position.set(b.x, b.y, b.z); o.scale.set(b.w, b.h, b.w * 0.9); return ["#efe8da", "#e3d6c2", "#d9dfe4"][Math.floor(hash(b.x, b.z) * 3)]; }, { shadow: true, dens: false });
    }), { fit: "w" });
  }
  // ---------------- árboles de adentro del tablero (tus modelos, ranura "arbol"), sin tapar casillas
  {
    const clearBack = (x, z, half = 0.15) => { for (let t = 0.05; t <= 4; t += 0.05) { const zz = z - half - t; if (zz < Z0 - 0.5) return 9; if (k.distPath(x, zz) < 0.03 || k.distPath(x - half, zz) < 0.03 || k.distPath(x + half, zz) < 0.03) return t; } return 9; };
    const T = [];
    for (const [x, z, s0] of TREES) {
      if (!k.notReserved2([x, z]) || k.distPath(x, z) < 0.25) continue;
      const s = Math.min(s0, clearBack(x, z) * 0.6 - 0.05);
      if (s >= 0.25) T.push([x, -0.03, z, s]);
    }
    const trees = T.slice(0, ALTO ? 84 : HI ? 60 : 34);
    slot(KC, "arbol", trees.map(([x, y, z, s]) => ({ x, y, z, h: 1.0 * s, ry: hash(x, z) * 6 })), () => track(() => {
      const crown = new THREE.IcosahedronGeometry(0.42, 1).translate(0, 0.62, 0);
      k.inst(new THREE.CylinderGeometry(0.04, 0.06, 0.4, 5).translate(0, 0.2, 0), new THREE.MeshLambertMaterial({ color: "#5a4030" }), trees, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, { shadow: true, dens: false });
      k.inst(crown, new THREE.MeshLambertMaterial({ color: "#ffffff" }), trees, (o, [x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); return ["#3d6a2c", "#4a7a34", "#35602a"][i % 3]; }, { shadow: true, dens: false });
    }));
  }
  // ---------------- el barco del Parque del Este (tu modelo, ranura "barco"); el pintado se borró de la imagen
  slot(KC, "barco", [{ x: 7.1, y: -0.03, z: 5.25, h: 0.85, ry: 0.5 }], () => []);
  const fitPts = [[4, 0, -18.4]];                                     // la cámara deja ver la montaña con el hotel
  k.birds([{ sp: "guacamaya", n: 5, c: [0, -6], r: [11, 6], y: 4.2, speed: 0.22, pairs: true, seed: 1 }, { sp: "gaviota", n: 4, c: [0, -16], r: [14, 4], y: 3.5, speed: 0.28, seed: 3 }]);
  return { sky: "linear-gradient(#3f7fa8, #6ea4c8 60%, #a8c8de)", hfn, fitPts, look: { rail: "#9a6a3e", rungs: ["#c89a62", "#b08452"], tileRough: 0.85, faceRough: 0.8, tileDark: 0.42, glint: 0.1,
    cols: { T: "#9d3cff", P: "#00d9ff", B: "#ff8a00", R: "#19e8d0", X: "#ff2fa0", plus: "#ffcc12", minus: "#ff5a1f", pt: "#9cf01e", v: "#f4f1e6", start: "#ffffff", finish: "#ffd23d" } } };
}
