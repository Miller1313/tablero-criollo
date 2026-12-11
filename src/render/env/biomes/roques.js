// ============================================================================
// LOS ROQUES — el piso es la ilustración del archipiélago (public/fondos/roques-piso.jpg), enderezada para
// que la cámara inclinada del juego la vuelva a ver en perspectiva, igual que la referencia. Encima, en 3D:
// las casillas (mapa F, que sigue los islotes de la imagen), muelles de madera bajo las casillas que
// cruzan el agua, el letrero "LOS ROQUES" con la bandera, destellos en el agua y aves.
// Para cambiar el piso: reemplaza roques-piso.jpg (y roques-piso-1k.jpg para calidad baja).
// ============================================================================
const WALK = [[-8.5,7,-7.5,7],[-7.5,7,-6.5,7],[-4.5,6,-4.5,5],[-4.5,5,-5.5,5],[-5.5,5,-6.5,5],[-6.5,5,-7.5,5],[-7.5,5,-8.5,5],[-8.5,5,-8.5,4],[-8.5,4,-9.5,4],[-8.5,0,-8.5,-1],[-8.5,-1,-8.5,-2],[-8.5,-2,-8.5,-3],[-8.5,-3,-9.5,-3],[-9.5,-3,-10.5,-3],[-10.5,-3,-10.5,-4],[-5.5,-8,-4.5,-8],[-4.5,-8,-3.5,-8],[-3.5,-8,-2.5,-8],[-2.5,-8,-1.5,-8],[1.5,-7,2.5,-7],[2.5,-7,2.5,-8],[2.5,-8,3.5,-8],[3.5,-8,4.5,-8],[9.5,-8,10.5,-8],[10.5,-8,10.5,-7],[6.5,-5,5.5,-5],[5.5,-5,4.5,-5],[4.5,-5,3.5,-5],[3.5,-5,2.5,-5],[2.5,-5,1.5,-5],[1.5,-5,0.5,-5],[0.5,-5,-0.5,-5],[-0.5,-5,-0.5,-4],[1.5,-3,2.5,-3],[2.5,-3,3.5,-3],[3.5,-3,4.5,-3],[4.5,-3,5.5,-3],[5.5,-3,5.5,-2],[5.5,-2,5.5,-1],[5.5,-1,6.5,-1],[6.5,-1,7.5,-1],[7.5,-1,8.5,-1],[8.5,3,7.5,3],[7.5,3,7.5,4],[2.5,7,1.5,7],[1.5,7,0.5,7],[-1.5,3,-2.5,3],[-2.5,3,-3.5,3],[-5.5,3,-5.5,2],[-5.5,2,-5.5,1],[-1.5,-1,-0.5,-1],[-0.5,-1,0.5,-1],[2.5,2,1.5,2],[1.5,2,1.5,1],[1.5,1,0.5,1],[0.5,1,-0.5,1]];
const WCELLS = [[-7.5,7],[-4.5,5],[-5.5,5],[-6.5,5],[-8.5,5],[-8.5,4],[-8.5,-1],[-8.5,-2],[-8.5,-3],[-9.5,-3],[-10.5,-3],[-4.5,-8],[-3.5,-8],[-2.5,-8],[2.5,-7],[2.5,-8],[3.5,-8],[10.5,-8],[5.5,-5],[4.5,-5],[2.5,-5],[1.5,-5],[-0.5,-5],[2.5,-3],[3.5,-3],[4.5,-3],[5.5,-2],[5.5,-1],[6.5,-1],[7.5,-1],[7.5,3],[1.5,7],[-2.5,3],[-5.5,2],[-0.5,-1],[1.5,2],[0.5,1],[-0.5,1]];

export default function roques(k) {
  const { THREE, hash } = k;
  const HI = k.Q.terrain >= 150;
  k.lights({ sky: "#e8f8ff", ground: "#d9c9a0", hemi: 0.7, sun: "#fff6e6", sunI: 1.6, dir: [-10, 20, 8] });
  k.fog("#2f8fb5", 60, 140);
  const X0 = -12.6, X1 = 12.6, Z0 = -9.8, Z1 = 9.8, WATER_Y = -0.03;
  const MC = new Map();
  const L = (color, o = {}) => { const key = color + JSON.stringify(o); if (!MC.has(key)) MC.set(key, new THREE.MeshLambertMaterial({ color, ...o })); return MC.get(key); };
  const hfn = (x, z) => -0.03;

  // ---------------- el piso: la imagen del archipiélago (colores tal cual, sin que la luz los cambie)
  const EX0 = -19, EX1 = 19, EZ0 = -17, EZ1 = 14;                   // zona del mundo que cubre la imagen
  const far = k.mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#1b78a2" })); far.position.y = -0.06;
  const pisoM = new THREE.MeshBasicMaterial({ color: "#1b78a2", toneMapped: false });
  const piso = k.mesh(new THREE.PlaneGeometry(EX1 - EX0, EZ1 - EZ0).rotateX(-Math.PI / 2), pisoM); piso.position.set((EX0 + EX1) / 2, -0.035, (EZ0 + EZ1) / 2);
  new THREE.TextureLoader().load(HI ? "fondos/roques-piso.jpg" : "fondos/roques-piso-1k.jpg", (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; pisoM.map = t; pisoM.color.set("#ffffff"); pisoM.needsUpdate = true; k.shadowsDirty && k.shadowsDirty();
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

  // ---------------- el letrero de madera "LOS ROQUES" (arriba, en el centro), con palmeras y bandera
  const TILT = Math.atan2(18, 16.5);
  const SB = new THREE.Vector3(0, WATER_Y, Z0 - 0.9), SW = 4.4, SH = 1.35;
  const fitPts = [[0, SB.y + 0.45 + SH + 0.55, SB.z - 0.3]];             // la cámara deja ver el letrero completo
  {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 316; const g = cv.getContext("2d");
    const plank = (y, h, c) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(0, y, 1024, h); for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(40,20,8,${0.12 + hash(i, y) * 0.15})`; g.lineWidth = 1 + hash(i, 2) * 2; g.beginPath(); g.moveTo(0, y + hash(i, 3) * h); g.bezierCurveTo(300, y + hash(i, 4) * h, 700, y + hash(i, 5) * h, 1024, y + hash(i, 6) * h); g.stroke(); } };
    plank(0, 108, ["#9a6334", "#7a4a24"]); plank(104, 108, ["#8f5a2e", "#6e421f"]); plank(208, 108, ["#9a6334", "#764623"]);
    g.strokeStyle = "#4a2a12"; g.lineWidth = 14; g.strokeRect(7, 7, 1010, 302);
    for (const [x, y] of [[40, 40], [984, 40], [40, 276], [984, 276]]) { g.fillStyle = "#3a2410"; g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fill(); }
    g.font = 'bold 150px "Archivo Black",sans-serif'; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 16; g.strokeStyle = "#3a200c"; g.strokeText("LOS ROQUES", 512, 166);
    const tg = g.createLinearGradient(0, 90, 0, 240); tg.addColorStop(0, "#fff1b8"); tg.addColorStop(1, "#f2b532"); g.fillStyle = tg; g.fillText("LOS ROQUES", 512, 166);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const grp = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(SW, SH, 0.12), [L("#6e421f"), L("#6e421f"), L("#6e421f"), L("#6e421f"), new THREE.MeshLambertMaterial({ map: t }), L("#6e421f")]); board.position.y = 0.45 + SH / 2; grp.add(board);
    for (const dx of [-SW / 2 + 0.35, SW / 2 - 0.35]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.5 + SH + 0.15, 6), L("#5a3519")); p.position.set(dx, (0.5 + SH) / 2, -0.08); grp.add(p); }
    // bandera de Venezuela arriba
    const fcv = document.createElement("canvas"); fcv.width = 96; fcv.height = 64; const fg = fcv.getContext("2d");
    [["#ffcc00", 0], ["#0038a8", 1], ["#cf142b", 2]].forEach(([c, i]) => { fg.fillStyle = c; fg.fillRect(0, i * 21.3, 96, 21.4); }); fg.fillStyle = "#fff"; for (let i = 0; i < 8; i++) { const a = Math.PI * (0.15 + i * 0.1); fg.beginPath(); fg.arc(48 + Math.cos(a) * 16, 34 - Math.sin(a) * 9, 2.2, 0, Math.PI * 2); fg.fill(); }
    const ft = new THREE.CanvasTexture(fcv); ft.colorSpace = THREE.SRGBColorSpace;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 5), L("#d8d8d8")); pole.position.set(0, 0.45 + SH + 0.37, -0.05); grp.add(pole);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.33, 6, 1), new THREE.MeshLambertMaterial({ map: ft, side: THREE.DoubleSide })); fl.position.set(0.26, 0.45 + SH + 0.58, -0.05); grp.add(fl);
    grp.position.copy(SB); grp.rotation.x = -TILT * 0.35; k.add(grp);
    grp.traverse((o) => { if (o.isMesh) o.castShadow = k.Q.shadows; });
    const fp = fl.geometry.attributes.position, fx0 = Float32Array.from(fp.array);
    k.anim((tt) => { for (let i = 0; i < fp.count; i++) { const x = fx0[i * 3]; fp.setZ(i, Math.sin(x * 9 - tt * 5) * 0.03 * (x + 0.25)); } fp.needsUpdate = true; });
    // islote y palmeras del letrero
    k.palms([[-SW / 2 - 0.4, WATER_Y, SB.z + 0.1, 0.55], [SW / 2 + 0.4, WATER_Y, SB.z + 0.1, 0.55], [-SW / 2 - 0.9, WATER_Y, SB.z - 0.3, 0.45], [SW / 2 + 0.9, WATER_Y, SB.z - 0.3, 0.45]]);
  }

  // ---------------- ambiente: destellos del sol sobre el agua y aves
  k.particles({ count: HI ? 120 : 50, box: [-24, 24, 0.0, 0.05, -18, 13], color: "#ffffff", size: 0.1, drift: [0.15, 0, 0], wobble: 0.08, twinkle: 1, opacity: 0.8 });
  k.birds([{ sp: "gaviota", n: 6, c: [2, -3], r: [12, 8], y: 4.2, speed: 0.3, seed: 2 }, { sp: "pelicano", n: 3, c: [-4, 2], r: [13, 8], y: 3.4, speed: 0.16 }]);
  return { sky: "linear-gradient(#1f7fae, #2f95c0 55%, #46a9cc)", hfn, fitPts, look: { rail: "#9a6a3e", rungs: ["#c89a62", "#b08452"], tileRough: 0.55, faceRough: 0.5, tileDark: 0.72, glint: 0.18,
    cols: { T: "#c9a9f2", P: "#9cc3f2", B: "#f4d77c", R: "#8fdcd6", X: "#f39cc0", plus: "#f7e08c", minus: "#f6ae8c", pt: "#b8e39a", v: "#f6f2e6", start: "#ffffff", finish: "#ffd23d" } } };
}
