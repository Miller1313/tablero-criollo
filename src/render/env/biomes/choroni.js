// ============================================================================
// PLAYA DE CHORONÍ — el tablero y su entorno son la ilustración de Choroní (public/fondos/choroni-piso.jpg y
// choroni-entorno.jpg), enderezada para que la cámara inclinada del juego la vuelva a ver en perspectiva:
// el pueblo, los caminos de arena, el río, la playa, los muelles y el letrero "PLAYA DE CHORONÍ".
// Las casillas (mapa H) van por los caminos de arena y la grama; las que cruzan el río van sobre muelles.
// En 3D, con TUS modelos (public/models/caracas/modelos.json): palmeras (ranura "palmera") y árboles ("arbol").
// Más adelante: casitas coloniales y botecitos (se agregan igual, con su ranura).
// ============================================================================
import { slot } from "../models.js";

const PALMS = [[-11.86,-9.53,0.41],[-3.26,-9.49,0.42],[0.4,-9.35,0.55],[2.19,-9.4,0.55],[1.43,-9.42,0.55],[-0.22,-9.35,0.51],[0.9,-9.36,0.49],[3.07,-8.86,0.5],[2.53,-8.72,0.47],[3.07,-9.36,0.41],[3.65,-9.49,0.46],[6.17,-9.51,0.44],[10.97,-9.25,0.55],[8.74,-9.18,0.55],[7.56,-9.4,0.55],[6.81,-9.32,0.51],[8.06,-9.15,0.51],[-11.64,-8.88,0.54],[-12.19,-9.17,0.46],[-11.1,-8.79,0.42],[-8.15,-9.42,0.42],[5.61,-8.96,0.48],[6.11,-9.11,0.42],[3.47,-8.72,0.5],[-3.64,-8.76,0.42],[2.1,-8.89,0.41],[-2.44,-8.81,0.41],[0.99,-8.74,0.44],[-0.06,-8.74,0.44],[-11.43,-8.19,0.5],[11.93,-8.25,0.41],[-11.76,-8.01,0.42],[6.46,-7.26,0.45],[-8.82,-7.26,0.43],[-7.01,-7.01,0.47],[7.33,-7.17,0.46],[8.43,-7.07,0.44],[-0.22,-6.92,0.46],[2.61,-6.93,0.45],[-5.72,-7.0,0.47],[-1.35,-7.03,0.45],[7.08,-6.89,0.41],[-4.03,-6.76,0.42],[-7.68,-6.78,0.41],[1.47,-6.31,0.48],[9.49,-6.29,0.45],[9.35,-5.56,0.44],[9.31,-4.81,0.42],[11.35,-6.19,0.41],[-12.01,-5.94,0.44],[1.26,-6.04,0.42],[11.24,-5.12,0.49],[11.22,-5.68,0.43],[9.64,-5.94,0.42],[3.44,-5.92,0.41],[1.39,-5.67,0.41],[3.57,-5.08,0.43],[1.11,-5.26,0.43],[12.08,-5.14,0.55],[11.58,-5.25,0.43],[-3.03,-5.22,0.47],[6.08,-5.22,0.46],[9.72,-4.92,0.46],[-5.19,-4.88,0.48],[11.22,-4.36,0.48],[11.72,-4.64,0.42],[8.29,-3.54,0.47],[8.22,-4.07,0.45],[8.99,-3.71,0.41],[9.57,-4.12,0.53],[9.0,-4.18,0.44],[6.75,-3.62,0.49],[6.78,-4.12,0.44],[12.21,-4.06,0.44],[11.42,-3.83,0.47],[4.81,-3.24,0.5],[4.0,-3.04,0.43],[11.93,-3.54,0.55],[-11.56,-3.53,0.41],[-11.26,-3.6,0.41],[9.65,-3.62,0.45],[-2.01,-3.28,0.43],[-3.6,-2.96,0.44],[-1.43,-2.93,0.42],[-8.42,-2.72,0.44],[2.74,-2.61,0.42],[0.9,-2.47,0.46],[9.62,-2.31,0.45],[-0.47,-2.17,0.43],[8.9,-2.33,0.42],[2.78,-1.19,0.46],[2.68,-0.83,0.45],[9.76,-0.4,0.45],[0.08,-0.31,0.42],[-0.21,0.57,0.42],[-6.93,0.96,0.43],[0.86,1.11,0.41],[-0.68,1.29,0.43],[0.61,2.03,0.46],[12.0,3.0,0.41],[-1.08,5.32,0.44],[-2.57,5.4,0.41],[-2.58,5.96,0.44],[-8.22,8.86,0.41],[-5.19,8.85,0.41],[-5.48,-8.96,0.49],[-9.55,-6.04,0.44],[5.44,-3.78,0.45],[-6.77,-2.89,0.53],[-1.21,-1.65,0.46],[-10.49,-1.1,0.49],[-7.79,-1.05,0.52],[5.48,-0.5,0.51],[6.4,-0.64,0.5],[4.89,0.07,0.44],[-6.09,0.98,0.44],[-5.5,0.94,0.47],[-1.71,3.14,0.5],[-3.85,4.85,0.51],[-5.5,7.22,0.43],[-4.38,7.59,0.53],[-4.56,8.23,0.46],[-10.0,8.67,0.45],[-2.91,9.35,0.44]];
const TREES = [[-3.94,-9.5,0.46],[9.3,-9.4,0.51],[11.54,-9.44,0.45],[-1.14,-8.84,0.44],[0.48,-7.14,0.41],[11.57,-7.22,0.45],[-4.61,-5.07,0.46],[-4.02,-4.94,0.44],[-1.86,-4.88,0.52],[-1.14,-5.02,0.48],[-0.12,-5.12,0.39],[6.04,-3.91,0.51],[11.57,-2.68,0.41],[4.34,1.02,0.42],[6.56,5.56,0.52],[-1.3,5.96,0.42],[3.83,5.96,0.47],[5.35,5.98,0.51],[9.72,6.05,0.47]];
const WALK = [[-6.5,4,-6.5,3],[-6.5,3,-7.5,3],[-4.5,0,-4.5,1],[-4.5,1,-4.5,2],[3.5,-4,2.5,-4],[2.5,-4,1.5,-4]];
const WCELLS = [[-6.5,3],[-4.5,1],[2.5,-4]];

export default function choroni(k) {
  const { THREE, hash } = k;
  const HI = k.Q.terrain >= 150, ALTO = k.Q.fx >= 1;
  k.lights({ sky: "#e6f6ff", ground: "#d9c59a", hemi: 0.66, sun: "#fff4e0", sunI: 1.8, dir: [-10, 20, 8] });
  k.fog("#8fc3dc", 80, 180);
  const X0 = -12.6, X1 = 12.6, Z0 = -9.8, Z1 = 9.8;
  const hfn = () => -0.03;
  const KC = Object.assign({}, k, { biomeId: "caracas" });            // usa tu carpeta de modelos de Caracas

  // ---------------- la imagen: entorno (baja resolución) + tablero (alta resolución), colores tal cual
  const far = k.mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#1f7fae" })); far.position.y = -0.07;
  const plane = (url, ex0, ex1, ez0, ez1, y, ro) => {
    const m = new THREE.MeshBasicMaterial({ color: "#8fc3dc", toneMapped: false });
    const p = k.mesh(new THREE.PlaneGeometry(ex1 - ex0, ez1 - ez0).rotateX(-Math.PI / 2), m); p.position.set((ex0 + ex1) / 2, y, (ez0 + ez1) / 2); p.renderOrder = ro;
    new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.map = t; m.color.set("#ffffff"); m.needsUpdate = true; k.shadowsDirty && k.shadowsDirty(); });
  };
  plane("fondos/choroni-entorno.jpg", -60, 60, -80, 30, -0.05, -9);
  plane(HI ? "fondos/choroni-piso.jpg" : "fondos/choroni-piso-1k.jpg", -13.5, 13.5, -21, 11, -0.035, -8);
  if (k.Q.shadows) { const sh = k.mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.26 })); sh.position.y = -0.028; sh.receiveShadow = true; }
  const SCN = k.add(new THREE.Group()).parent, track = (fn) => { const n = SCN.children.length; fn(); return SCN.children.slice(n); };
  const clearBack = (x, z, half = 0.15) => { for (let t = 0.05; t <= 4; t += 0.05) { const zz = z - half - t; if (zz < Z0 - 0.5) return 9; if (k.distPath(x, zz) < 0.03 || k.distPath(x - half, zz) < 0.03 || k.distPath(x + half, zz) < 0.03) return t; } return 9; };
  const fit = (list, hk, max) => { const out = []; for (const [x, z, s0] of list) { if (!k.notReserved2([x, z]) || k.distPath(x, z) < 0.25) continue; const s = Math.min(s0, (clearBack(x, z) * 0.6 - 0.05) / hk); if (s >= 0.22) out.push([x, -0.03, z, s]); } return out.slice(0, max); };

  // ---------------- muelles de madera bajo las casillas que cruzan el río
  {
    const boards = [], posts = [];
    for (const [ax, az, bx, bz] of WALK) { const dx = bx - ax, dz = bz - az, ang = Math.atan2(dx, dz); for (let t = 0; t <= 1.0001; t += 0.25) boards.push([ax + dx * t, az + dz * t, ang]); }
    for (const [x, z] of WCELLS) for (const [ox, oz] of [[-0.55, -0.45], [0.55, -0.45], [-0.55, 0.45], [0.55, 0.45]]) posts.push([x + ox, z + oz]);
    k.inst(new THREE.BoxGeometry(1.16, 0.04, 0.21), new THREE.MeshLambertMaterial({ color: "#a8754a" }), boards, (o, [x, z, ang], i) => { o.position.set(x, -0.02, z); o.rotation.y = ang; return ["#ffffff", "#e8ddd0", "#d8cbbb"][i % 3]; }, { shadow: true, dens: false });
    k.inst(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 5).translate(0, -0.02, 0), new THREE.MeshLambertMaterial({ color: "#5e3f22" }), posts, (o, [x, z]) => { o.position.set(x, -0.03, z); }, { shadow: true, dens: false });
  }
  // ---------------- palmeras (tus modelos, ranura "palmera") y árboles (ranura "arbol"), sin tapar casillas
  {
    const palms = fit(PALMS, 2.4, ALTO ? 90 : HI ? 60 : 32);
    slot(KC, "palmera", palms.map(([x, y, z, s]) => ({ x, y, z, h: 2.4 * s, ry: hash(z, x) * 6 })), () => track(() => k.palms(palms)));
    const trees = fit(TREES, 1.0, ALTO ? 19 : HI ? 14 : 8);
    slot(KC, "arbol", trees.map(([x, y, z, s]) => ({ x, y, z, h: 1.0 * s, ry: hash(x, z) * 6 })), () => track(() => {
      k.inst(new THREE.IcosahedronGeometry(0.42, 1).translate(0, 0.62, 0), new THREE.MeshLambertMaterial({ color: "#ffffff" }), trees, (o, [x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); return ["#3d6a2c", "#4a7a34", "#35602a"][i % 3]; }, { shadow: true, dens: false });
    }));
  }
  const fitPts = [[-6, 0, -16]];                                      // la cámara deja ver el letrero
  k.particles({ count: HI ? 80 : 30, box: [-24, 24, 0.0, 0.05, -18, 13], color: "#ffffff", size: 0.1, drift: [0.15, 0, 0], wobble: 0.08, twinkle: 1, opacity: 0.7 });
  k.birds([{ sp: "gaviota", n: 6, c: [2, -3], r: [12, 8], y: 4.2, speed: 0.3, seed: 2 }, { sp: "pelicano", n: 3, c: [-4, 2], r: [13, 8], y: 3.4, speed: 0.16 }]);
  return { sky: "linear-gradient(#5fb2e0, #9fd4ee 60%, #d8eef6)", hfn, fitPts, look: { rail: "#9a6a3e", rungs: ["#c89a62", "#b08452"], tileRough: 0.85, faceRough: 0.8, tileDark: 0.42, glint: 0.1,
    cols: { T: "#9d3cff", P: "#00d9ff", B: "#ff8a00", R: "#19e8d0", X: "#ff2fa0", plus: "#ffcc12", minus: "#ff5a1f", pt: "#9cf01e", v: "#f4f1e6", start: "#ffffff", finish: "#ffd23d" } } };
}
