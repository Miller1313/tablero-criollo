// ============================================================================
// BASE COMÚN DE LOS TABLEROS "DE FOTO" (Médanos, Páramo, Colonia Tovar, Canaima, Teleférico, Roraima, Llanos)
// El piso y el entorno son la ilustración del tablero (public/fondos/<id>-piso.jpg y <id>-entorno.jpg),
// enderezada para que la cámara inclinada del juego la vuelva a ver en perspectiva, como en la imagen original.
// Encima, en 3D: pasarelas de madera bajo las casillas que caen sobre agua y la vegetación con TUS modelos
// (public/models/caracas/modelos.json: ranuras "palmera" y "arbol"), sin tapar casillas ni fichas, y el agua
// animada de las cascadas que se ven en la imagen.
// ============================================================================
import { slot } from "../models.js";

export function fotoBase(k, o) {
  const { THREE, hash } = k;
  const HI = k.Q.terrain >= 150, ALTO = k.Q.fx >= 1;
  k.lights(o.lights || { sky: "#eef6ff", ground: "#c9b48a", hemi: 0.66, sun: "#fff4e0", sunI: 1.8, dir: [-10, 20, 8] });
  k.fog(o.fog, 80, 180);
  const X0 = -12.6, X1 = 12.6, Z0 = -9.8, Z1 = 9.8;
  const hfn = () => -0.03;
  const KC = Object.assign({}, k, { biomeId: "caracas" });            // tu carpeta de modelos (palmas y árboles)

  // ---------------- la imagen: entorno (baja resolución) + tablero (alta resolución), colores tal cual
  const far = k.mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: o.far })); far.position.y = -0.07;
  const plane = (url, ex0, ex1, ez0, ez1, y, ro) => {
    const m = new THREE.MeshBasicMaterial({ color: o.far, toneMapped: false });
    const p = k.mesh(new THREE.PlaneGeometry(ex1 - ex0, ez1 - ez0).rotateX(-Math.PI / 2), m); p.position.set((ex0 + ex1) / 2, y, (ez0 + ez1) / 2); p.renderOrder = ro;
    new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.map = t; m.color.set("#ffffff"); m.needsUpdate = true; k.shadowsDirty && k.shadowsDirty(); });
  };
  plane(`fondos/${o.id}-entorno.jpg`, -60, 60, -80, 30, -0.05, -9);
  plane(HI ? `fondos/${o.id}-piso.jpg` : `fondos/${o.id}-piso-1k.jpg`, -13.5, 13.5, -21, 11, -0.035, -8);
  if (k.Q.shadows) { const sh = k.mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.26 })); sh.position.y = -0.028; sh.receiveShadow = true; }
  const SCN = k.add(new THREE.Group()).parent, track = (fn) => { const n = SCN.children.length; fn(); return SCN.children.slice(n); };
  // altura libre detrás de un punto (para que nada tape las casillas que quedan atrás)
  const clearBack = (x, z, half = 0.15) => { for (let t = 0.05; t <= 4; t += 0.05) { const zz = z - half - t; if (zz < Z0 - 0.5) return 9; if (k.distPath(x, zz) < 0.03 || k.distPath(x - half, zz) < 0.03 || k.distPath(x + half, zz) < 0.03) return t; } return 9; };
  const fit = (list, hk, max) => { const out = []; for (const [x, z, s0] of list) { if (!k.notReserved2([x, z]) || k.distPath(x, z) < 0.25) continue; const s = Math.min(s0, (clearBack(x, z) * 0.6 - 0.05) / hk); if (s >= 0.22) out.push([x, -0.03, z, s]); } return out.slice(0, max); };
  const tier = (a) => (ALTO ? a[0] : HI ? a[1] : a[2]);

  // ---------------- pasarelas de madera bajo las casillas que caen sobre agua
  if (o.walk && o.walk.length) {
    const boards = [], posts = [];
    for (const [ax, az, bx, bz] of o.walk) { const dx = bx - ax, dz = bz - az, ang = Math.atan2(dx, dz); for (let t = 0; t <= 1.0001; t += 0.25) boards.push([ax + dx * t, az + dz * t, ang]); }
    for (const [x, z] of o.wcells) for (const [ox, oz] of [[-0.55, -0.45], [0.55, -0.45], [-0.55, 0.45], [0.55, 0.45]]) posts.push([x + ox, z + oz]);
    k.inst(new THREE.BoxGeometry(1.16, 0.04, 0.21), new THREE.MeshLambertMaterial({ color: "#a8754a" }), boards, (ob, [x, z, ang], i) => { ob.position.set(x, -0.02, z); ob.rotation.y = ang; return ["#ffffff", "#e8ddd0", "#d8cbbb"][i % 3]; }, { shadow: true, dens: false });
    k.inst(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 5).translate(0, -0.02, 0), new THREE.MeshLambertMaterial({ color: "#5e3f22" }), posts, (ob, [x, z]) => { ob.position.set(x, -0.03, z); }, { shadow: true, dens: false });
  }
  // ---------------- vegetación con tus modelos (palmeras / árboles); si no cargan, árboles hechos por código
  const veg = (name, list, hk, counts, shadow = true) => {
    const pts = fit(list, hk, tier(counts));
    if (!pts.length) return;
    slot(KC, name, pts.map(([x, y, z, s]) => ({ x, y, z, h: hk * s, ry: hash(z, x) * 6 })), () => track(() => {
      if (name === "palmera") k.palms(pts);
      else k.inst(new THREE.IcosahedronGeometry(0.42, 1).translate(0, 0.62, 0), new THREE.MeshLambertMaterial({ color: "#ffffff" }), pts, (ob, [x, y, z, s], i) => { ob.position.set(x, y, z); ob.scale.setScalar(s); return ["#3d6a2c", "#4a7a34", "#35602a"][i % 3]; }, { shadow, dens: false });
    }), { shadow });
  };
  // ---------------- agua cayendo sobre las cascadas pintadas: una cinta de agua que corre hacia abajo, con espuma al pie
  if (o.falls && o.falls.length) {
    const FALLS = o.falls;   // [x arriba, z arriba, x abajo, z abajo, ancho]
    const cv = document.createElement("canvas"); cv.width = 64; cv.height = 256; const g = cv.getContext("2d");
    for (let i = 0; i < 46; i++) { const x = hash(i, 2) * 60, y = hash(i, 5) * 256, h = 30 + hash(i, 9) * 70, w = 2 + hash(i, 7) * 5; const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, `rgba(255,255,255,${0.45 + hash(i, 1) * 0.5})`); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillRect(x, y - 256, w, h); }
    const c2 = document.createElement("canvas"); c2.width = 4; c2.height = 64; { const q = c2.getContext("2d"), gr = q.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#000"); gr.addColorStop(0.12, "#fff"); gr.addColorStop(0.85, "#fff"); gr.addColorStop(1, "#000"); q.fillStyle = gr; q.fillRect(0, 0, 4, 64); }
    const fade = new THREE.CanvasTexture(c2), maps = [], foams = [];
    FALLS.forEach(([ax, az, bx, bz, w], i) => {
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
      for (const [ww, op, sp, rep] of [[w, 0.85, 1.1, 0.9], [w * 0.55, 0.6, 1.6, 0.7]]) {
        const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1, L / rep);
        const m = new THREE.MeshBasicMaterial({ map: t, alphaMap: fade, color: "#e8f8ff", transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
        const p = k.mesh(new THREE.PlaneGeometry(ww, L).rotateX(-Math.PI / 2), m); p.position.set((ax + bx) / 2, -0.026, (az + bz) / 2); p.rotation.y = Math.atan2(dx, dz); p.renderOrder = -7; maps.push([t, sp]);
      }
      const f = k.mesh(new THREE.CircleGeometry(w * 0.9, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false })); f.position.set(bx, -0.024, bz); f.scale.z = 0.6; f.renderOrder = -6; foams.push([f, i]);
    });
    k.anim((tt) => { for (const [t, s] of maps) t.offset.y = tt * s; for (const [f, i] of foams) { const s = 1 + Math.sin(tt * 4 + i) * 0.12; f.scale.set(s, 1, 0.6 * s); f.material.opacity = 0.35 + Math.sin(tt * 3 + i * 2) * 0.12; } });
  }
  // ---------------- botes sobre el agua (ranura "bote" de tu carpeta de modelos; si no hay modelo, no se pone nada)
  if (o.boats && o.boats.length) slot(KC, "bote", o.boats.filter(([x, z]) => k.distPath(x, z) > 0.8).map(([x, z, ry]) => ({ x, y: -0.03, z, w: 0.75, h: 0.3, ry })), () => [], { fit: "w" });
  for (const v of o.veg || []) veg(v.slot, v.pts, v.slot === "palmera" ? 2.4 : 1.0, v.n, v.shadow !== false);

  const look = { rail: "#9a6a3e", rungs: ["#c89a62", "#b08452"], tileRough: 0.85, faceRough: 0.8, tileDark: 0.42, glint: 0.1,
    cols: { T: "#9d3cff", P: "#00d9ff", B: "#ff8a00", R: "#19e8d0", X: "#ff2fa0", plus: "#ffcc12", minus: "#ff5a1f", pt: "#9cf01e", v: "#f4f1e6", start: "#ffffff", finish: "#ffd23d" } };
  return { HI, ALTO, X0, X1, Z0, Z1, hfn, track, clearBack, tier, look, fitPts: o.fitPts || [[o.sign[0], 0, o.sign[1] - 0.3]] };
}
