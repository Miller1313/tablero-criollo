import { slot } from "../models.js";
// ============================================================================
// LOS ROQUES — el piso es la ilustración del archipiélago (public/fondos/roques-piso.jpg), enderezada para
// que la cámara inclinada del juego la vuelva a ver en perspectiva, igual que la referencia. Encima, en 3D:
// las casillas (mapa F, que sigue los islotes de la imagen), muelles de madera bajo las casillas que
// cruzan el agua, el letrero "LOS ROQUES" con la bandera, destellos en el agua y aves.
// Para cambiar el piso: reemplaza roques-piso.jpg (y roques-piso-1k.jpg para calidad baja).
// ============================================================================
const WALK = [[-8.5,7,-7.5,7],[-7.5,7,-6.5,7],[-4.5,6,-4.5,5],[-4.5,5,-5.5,5],[-5.5,5,-6.5,5],[-6.5,5,-7.5,5],[-7.5,5,-8.5,5],[-8.5,5,-8.5,4],[-8.5,4,-9.5,4],[-8.5,0,-8.5,-1],[-8.5,-1,-8.5,-2],[-8.5,-2,-8.5,-3],[-8.5,-3,-9.5,-3],[-9.5,-3,-10.5,-3],[-10.5,-3,-10.5,-4],[-5.5,-8,-4.5,-8],[-4.5,-8,-3.5,-8],[-3.5,-8,-2.5,-8],[-2.5,-8,-1.5,-8],[1.5,-7,2.5,-7],[2.5,-7,2.5,-8],[2.5,-8,3.5,-8],[3.5,-8,4.5,-8],[9.5,-8,10.5,-8],[10.5,-8,10.5,-7],[6.5,-5,5.5,-5],[5.5,-5,4.5,-5],[4.5,-5,3.5,-5],[3.5,-5,2.5,-5],[2.5,-5,1.5,-5],[1.5,-5,0.5,-5],[0.5,-5,-0.5,-5],[-0.5,-5,-0.5,-4],[1.5,-3,2.5,-3],[2.5,-3,3.5,-3],[3.5,-3,4.5,-3],[4.5,-3,5.5,-3],[5.5,-3,5.5,-2],[5.5,-2,5.5,-1],[5.5,-1,6.5,-1],[6.5,-1,7.5,-1],[7.5,-1,8.5,-1],[8.5,3,7.5,3],[7.5,3,7.5,4],[2.5,7,1.5,7],[1.5,7,0.5,7],[-1.5,3,-2.5,3],[-2.5,3,-3.5,3],[-5.5,3,-5.5,2],[-5.5,2,-5.5,1],[-1.5,-1,-0.5,-1],[-0.5,-1,0.5,-1],[2.5,2,1.5,2],[1.5,2,1.5,1],[1.5,1,0.5,1],[0.5,1,-0.5,1]];
const PALMS = [[-1.58,5.91],[-8.63,2.98],[9.49,0.13],[-13.55,4.45],[6.61,6.94],[-11.41,2.57],[8.98,2.03],[-9.36,-4.91],[0.6,10.09],[-11.47,2.89],[11.93,-1.95],[0.61,-4.04],[-11.59,10.51],[-12.06,1.98],[-8.57,10.36],[-10.12,8.94],[11.56,1.64],[-10.63,-7.45],[-0.03,-6.09],[11.95,-0.58],[-2.46,-2.46],[11.06,-2.07],[-6.41,-7.05],[-9.49,-9.99],[9.36,-6.56],[-4.56,-0.08],[-11.13,-9.04],[9.55,10.63],[8.41,7.08],[-9.11,1.37],[9.63,-9.63],[-11.53,3.41],[-13.56,0.96],[-9.13,-5.08],[3.64,8.52],[-11.95,-0.86],[10.01,9.14],[7.88,9.1],[0.43,-6.0],[-11.47,8.57],[-10.6,-8.14],[-11.65,9.08],[-9.06,8.86],[-8.09,10.41],[11.43,0.56],[8.07,7.01],[-9.09,-4.63],[9.62,1.41],[0.97,-9.38],[-9.48,10.51],[-1.12,4.1],[-6.86,-6.59],[10.91,4.41],[-10.96,8.95],[3.09,8.14],[-8.65,-6.89],[-8.12,-7.14],[-1.0,-9.47],[-10.6,9.04],[-6.62,-6.06],[-7.6,9.47],[-11.46,7.14],[0.07,5.95],[8.88,-6.14],[1.46,0.08],[6.44,5.08],[-7.59,9.97],[-10.94,-7.11],[-9.6,2.36],[-1.62,3.93],[6.42,10.45],[6.36,-2.65],[7.46,7.11],[-11.89,1.12],[-1.54,6.54],[-9.53,9.11],[-11.55,-1.53],[-8.89,2.86],[-1.15,6.1],[11.51,2.12],[7.05,7.15],[-1.91,10.37],[9.52,8.89],[0.51,-9.63],[-8.44,-5.99],[1.56,-7.95],[-8.04,-6.65],[8.15,-8.91],[8.37,10.61],[11.93,0.45],[7.56,-8.6],[-11.62,0.38],[2.44,-0.07],[-10.03,9.37],[-11.87,8.46],[-7.02,-7.07],[-11.89,-0.58],[5.56,6.98],[4.94,8.88],[11.13,-8.93],[3.42,6.98],[7.59,-8.02],[-9.01,10.51],[-8.41,-6.35],[-9.46,3.12],[5.95,6.65],[-12.43,7.4],[9.53,1.97],[8.53,-8.86],[6.44,-8.07],[-11.05,-7.39],[-3.36,-5.01],[3.63,7.61],[0.49,-8.11],[-10.91,10.49],[-12.07,1.61],[-2.36,-0.14],[8.98,9.12],[-0.56,-9.14],[-9.54,6.99],[-10.38,-7.09],[-9.42,1.09],[9.5,0.9],[-6.35,0.9],[9.54,-10.1],[-9.36,-4.64],[5.91,7.08],[-11.44,7.44],[-0.64,5.88],[10.41,10.51],[-1.64,7.0],[8.47,9.13],[-9.48,1.93],[7.58,10.36],[-11.08,-8.63],[-10.45,-9.36],[-11.39,8.0],[1.04,-8.12],[6.57,6.52],[9.13,10.49],[8.01,-5.91],[-10.58,10.52],[-9.5,1.6],[-2.57,0.65],[3.61,7.86],[8.5,1.94],[-8.95,1.04],[-7.44,-7.09],[8.91,1.61],[9.65,0.62],[-9.94,10.64]];
const WCELLS = [[-7.5,7],[-4.5,5],[-5.5,5],[-6.5,5],[-8.5,5],[-8.5,4],[-8.5,-1],[-8.5,-2],[-8.5,-3],[-9.5,-3],[-10.5,-3],[-4.5,-8],[-3.5,-8],[-2.5,-8],[2.5,-7],[2.5,-8],[3.5,-8],[10.5,-8],[5.5,-5],[4.5,-5],[2.5,-5],[1.5,-5],[-0.5,-5],[2.5,-3],[3.5,-3],[4.5,-3],[5.5,-2],[5.5,-1],[6.5,-1],[7.5,-1],[7.5,3],[1.5,7],[-2.5,3],[-5.5,2],[-0.5,-1],[1.5,2],[0.5,1],[-0.5,1]];

export default function roques(k) {
  const { THREE, hash } = k;
  const HI = k.Q.terrain >= 150;
  k.lights({ sky: "#e8f8ff", ground: "#d9c9a0", hemi: 0.7, sun: "#fff6e6", sunI: 1.6, dir: [-10, 20, 8] });
  k.fog("#247799", 70, 170);                                           // mismo azul del mar de la foto: sin cortes a los lados
  const X0 = -12.6, X1 = 12.6, Z0 = -9.8, Z1 = 9.8, WATER_Y = -0.03;
  const MC = new Map();
  const L = (color, o = {}) => { const key = color + JSON.stringify(o); if (!MC.has(key)) MC.set(key, new THREE.MeshLambertMaterial({ color, ...o })); return MC.get(key); };
  const hfn = (x, z) => -0.03;

  // ---------------- el piso: la imagen del archipiélago (colores tal cual, sin que la luz los cambie)
  const EX0 = -19, EX1 = 19, EZ0 = -17, EZ1 = 14;                   // zona del mundo que cubre la imagen
  const far = k.mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#247799" })); far.position.y = -0.06;
  // mar exterior (la misma foto, en baja resolución, que se funde con el azul): cubre los lados sin separación
  const marM = new THREE.MeshBasicMaterial({ color: "#247799", toneMapped: false });
  const mar = k.mesh(new THREE.PlaneGeometry(120, 85).rotateX(-Math.PI / 2), marM); mar.position.set(0, -0.045, (-60 + 25) / 2);
  new THREE.TextureLoader().load("fondos/roques-mar.jpg", (t) => { t.colorSpace = THREE.SRGBColorSpace; marM.map = t; marM.color.set("#ffffff"); marM.needsUpdate = true; });
  const pisoM = new THREE.MeshBasicMaterial({ color: "#247799", toneMapped: false, transparent: true, opacity: 0 });
  const piso = k.mesh(new THREE.PlaneGeometry(EX1 - EX0, EZ1 - EZ0).rotateX(-Math.PI / 2), pisoM); piso.position.set((EX0 + EX1) / 2, -0.035, (EZ0 + EZ1) / 2);
  new THREE.TextureLoader().load(HI ? "fondos/roques-piso.jpg" : "fondos/roques-piso-1k.jpg", (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; pisoM.map = t; pisoM.color.set("#ffffff"); pisoM.transparent = false; pisoM.opacity = 1; pisoM.needsUpdate = true; k.shadowsDirty && k.shadowsDirty();
  });
  // sombras de las casillas y objetos sobre el piso (capa transparente que solo pinta la sombra)
  if (k.Q.shadows) { const sh = k.mesh(new THREE.PlaneGeometry(X1 - X0 + 4, Z1 - Z0 + 4).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.28 })); sh.position.y = -0.026; sh.receiveShadow = true; sh.castShadow = false; }

  // ---------------- muelles de madera bajo las casillas que cruzan el agua (los "puentes" entre islotes)
  {
    const plank = L("#a8754a"), post = L("#5e3f22");
    const boards = [], posts = [];
    for (const [ax, az, bx, bz] of WALK) {
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
      for (let t = 0; t <= 1.0001; t += 0.25) boards.push([ax + dx * t, az + dz * t, ang]);
    }
    for (const [x, z] of WCELLS) for (const [ox, oz] of [[-0.55, -0.45], [0.55, -0.45], [-0.55, 0.45], [0.55, 0.45]]) posts.push([x + ox, z + oz]);
    k.inst(new THREE.BoxGeometry(1.16, 0.04, 0.21), plank, boards, (o, [x, z, ang], i) => { o.position.set(x, WATER_Y + 0.01, z); o.rotation.y = ang + (hash(i, 3) - 0.5) * 0.04; return ["#ffffff", "#e8ddd0", "#d8cbbb"][i % 3]; }, { shadow: true, dens: false });
    k.inst(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 5).translate(0, 0.02, 0), post, posts, (o, [x, z]) => { o.position.set(x, WATER_Y, z); }, { shadow: true, dens: false });
  }

  // ---------------- el letrero ORIGINAL de la imagen ("LOS ROQUES" con palmeras y bandera), recortado de la
  // foto y parado detrás del tablero, de frente a la cámara (public/fondos/roques-letrero.png)
  const TILT = Math.atan2(18, 16.5);
  const SB = new THREE.Vector3(0, WATER_Y, Z0 - 0.9), SW = 5.8, SH = SW * 174 / 472;
  const fitPts = [[0, SB.y + Math.cos(TILT) * SH + 0.1, SB.z - Math.sin(TILT) * SH]];   // la cámara deja ver el letrero completo
  {
    const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false, alphaTest: 0.02 });
    const sign = k.mesh(new THREE.PlaneGeometry(SW, SH).translate(0, SH / 2, 0), m); sign.rotation.x = -TILT; sign.position.copy(SB); sign.renderOrder = 4;
    new THREE.TextureLoader().load("fondos/roques-letrero.png", (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.map = t; m.opacity = 1; m.needsUpdate = true; });
    k.anim((tt) => { sign.position.y = SB.y + Math.sin(tt * 0.8) * 0.02; });           // se mece suave
  }

  // ---------------- palmeras reales (tus modelos de Caracas, ranura "palmera"), solo en la arena de los islotes
  // y con la altura limitada para que nunca tapen casillas ni fichas
  {
    const clearBack = (x, z, half = 0.15) => { for (let t = 0.05; t <= 4; t += 0.05) { const zz = z - half - t; if (zz < Z0 - 1.5) return 9; if (k.distPath(x, zz) < 0.03 || k.distPath(x - half, zz) < 0.03 || k.distPath(x + half, zz) < 0.03) return t; } return 9; };
    const P = [];
    for (const [x, z] of PALMS) {
      if (!k.notReserved2([x, z]) || P.some(([a, , b]) => Math.hypot(a - x, b - z) < 0.6)) continue;
      const s = Math.min(0.5, (clearBack(x, z) * 0.6 - 0.05) / 2.4);
      if (s < 0.22) continue;
      P.push([x, -0.03, z, s]);
    }
    const palms = P.slice(0, k.Q.fx >= 1 ? 70 : HI ? 48 : 26);
    slot(k, "palmera", palms.map(([x, y, z, s]) => ({ x, y, z, h: 2.4 * s, ry: hash(z, x) * 6 })), () => { const SCN = k.add(new THREE.Group()).parent, n = SCN.children.length; k.palms(palms); return SCN.children.slice(n); });
  }

  // ---------------- ambiente: destellos del sol sobre el agua y aves
  k.particles({ count: HI ? 120 : 50, box: [-24, 24, 0.0, 0.05, -18, 13], color: "#ffffff", size: 0.1, drift: [0.15, 0, 0], wobble: 0.08, twinkle: 1, opacity: 0.8 });
  k.birds([{ sp: "gaviota", n: 6, c: [2, -3], r: [12, 8], y: 4.2, speed: 0.3, seed: 2 }, { sp: "pelicano", n: 3, c: [-4, 2], r: [13, 8], y: 3.4, speed: 0.16 }]);
  return { sky: "linear-gradient(#247799, #2a82a4)", hfn, fitPts, look: { rail: "#9a6a3e", rungs: ["#c89a62", "#b08452"], tileRough: 0.85, faceRough: 0.8, tileDark: 0.42, glint: 0.1,
    cols: { T: "#9d3cff", P: "#00d9ff", B: "#ff8a00", R: "#19e8d0", X: "#ff2fa0", plus: "#ffcc12", minus: "#ff5a1f", pt: "#9cf01e", v: "#f4f1e6", start: "#ffffff", finish: "#ffd23d" } } };
}
