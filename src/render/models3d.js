// ============================================================================
// Modelos 3D de Cocotazo (Three.js, geometría procedural, sin archivos externos):
// fichas, figuras, boosters y autoridades de las alcabalas.
// Cada modelo se "hornea" en 1–4 mallas (una por tipo de material) con colores por
// vértice, así una ficha cuesta 1–3 llamadas de dibujo y la geometría se comparte
// entre copias. Se usa en el tablero 3D y para renderizar los íconos 3D del menú.
// ============================================================================
import * as THREE from "three";
import { merge } from "./env/kit.js";
import { PAWNS, FIGS, CH_DEF, charIconKey } from "./pawns.js";
THREE.ColorManagement.enabled = false;

const C = new THREE.Color(), C2 = new THREE.Color(), M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), EE = new THREE.Euler(), VV = new THREE.Vector3(), SS = new THREE.Vector3();
let MATS = null;
export function sharedMats() {
  if (MATS) return MATS;
  MATS = {
    m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }),        // mate (tela, madera, piel)
    g: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.06 }),     // laca / plástico pulido
    k: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.78 }),      // metal
    e: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),                       // luces, ojos brillantes
    burnt: new THREE.MeshStandardMaterial({ color: new THREE.Color("#2a1608").convertSRGBToLinear(), roughness: 0.9 }),
  };
  return MATS;
}

// ---------------------------------------------------------------- primitivas compartidas
const GC = new Map();
const G = (k, f) => { let g = GC.get(k); if (!g) { g = f(); g.deleteAttribute("uv"); GC.set(k, g); } return g; };
const sph = (w = 14, h = 10) => G(`s${w}.${h}`, () => new THREE.SphereGeometry(1, w, h));
const hemi = (w = 14) => G(`h${w}`, () => new THREE.SphereGeometry(1, w, 7, 0, Math.PI * 2, 0, Math.PI / 2));
const cyl = (seg = 14, top = 1) => G(`c${seg}.${top}`, () => new THREE.CylinderGeometry(top, 1, 1, seg));
const box = () => G("b", () => new THREE.BoxGeometry(1, 1, 1));
const cone = (seg = 12) => G(`k${seg}`, () => new THREE.ConeGeometry(1, 1, seg));
const tor = (t = 0.25, seg = 18, arc = Math.PI * 2) => G(`t${t}.${seg}.${arc.toFixed(2)}`, () => new THREE.TorusGeometry(1, t, 6, seg, arc));
const lathe = (key, pts, seg = 18) => G(`l${key}${seg}`, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg));
const extr = (key, shape, depth, bev) => G(`x${key}`, () => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 10 }); g.center(); return g; });

// ---------------------------------------------------------------- constructor de modelos horneados
export class Baker {
  constructor() { this.p = { m: [], g: [], k: [], e: [] }; this.base = null; }
  // o: posición x,y,z · rotación rx,ry,rz · escala s/sx,sy,sz · mat m|g|k|e · grad [colorAbajo,colorArriba,y0,y1] o fn(x,y,z)->color
  add(geo, color, o = {}) {
    const g = geo.clone();
    EE.set(o.rx || 0, o.ry || 0, o.rz || 0); QQ.setFromEuler(EE);
    const s = o.s ?? 1; SS.set(o.sx ?? s, o.sy ?? s, o.sz ?? s); VV.set(o.x || 0, o.y || 0, o.z || 0);
    M4.compose(VV, QQ, SS); g.applyMatrix4(M4);
    const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3);
    C.set(color);
    C.convertSRGBToLinear(); // el color se escribe tal como se ve (sRGB); la salida del render lo vuelve a convertir
    for (let i = 0; i < n; i++) {
      if (o.fn) { o.fn(pos.getX(i), pos.getY(i), pos.getZ(i), C2); C2.convertSRGBToLinear(); col[i * 3] = C2.r; col[i * 3 + 1] = C2.g; col[i * 3 + 2] = C2.b; }
      else { col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b; }
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    if (this.base) g.applyMatrix4(this.base);
    this.p[o.mat || "m"].push(g);
    return this;
  }
  at(x, y, z, ry = 0, s = 1) { EE.set(0, ry, 0); QQ.setFromEuler(EE); SS.set(s, s, s); VV.set(x, y, z); this.base = new THREE.Matrix4().compose(VV, QQ, SS); return this; }
  reset() { this.base = null; return this; }
  build() {
    const grp = new THREE.Group(), M = sharedMats();
    for (const k of ["m", "g", "k", "e"]) if (this.p[k].length) { const mesh = new THREE.Mesh(merge(this.p[k]), M[k]); mesh.userData.mat = k; grp.add(mesh); }
    return grp;
  }
}
const eye = (b, x, y, z, r = 0.035) => { b.add(sph(10, 8), "#141018", { x, y, z, s: r, mat: "g" }); b.add(sph(6, 4), "#ffffff", { x: x + r * 0.35, y: y + r * 0.35, z: z + r * 0.6, s: r * 0.32, mat: "e" }); };
const pedestal = (b, c, r = 0.42) => { b.add(cyl(24), c, { y: 0.045, sx: r, sy: 0.09, sz: r, mat: "g" }); b.add(tor(0.18, 28), "#e2c37a", { y: 0.09, rx: Math.PI / 2, s: r * 0.97, sz: r * 0.97, mat: "k" }); };

// ---------------------------------------------------------------- FICHAS clásicas (las 16 del juego)
const PAWN_PROFILE = [[0, 0], [0.4, 0], [0.42, 0.03], [0.42, 0.1], [0.37, 0.13], [0.33, 0.14], [0.27, 0.19], [0.2, 0.3], [0.155, 0.45], [0.14, 0.53], [0.23, 0.555], [0.235, 0.59], [0.15, 0.615], [0.12, 0.63]];
const HEAD = (b, c, o = {}) => b.add(sph(18, 12), c, { y: 0.79, s: 0.2, ...o });
const bands = (cols, y0, y1) => (x, y, z, out) => { const t = Math.min(0.999, Math.max(0, (y - y0) / (y1 - y0))); out.set(cols[Math.floor(t * cols.length)]); };
const grad = (stops, y0, y1) => (x, y, z, out) => { const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(t)); out.set(stops[i]).lerp(C.set(stops[i + 1]), t - i); };
const SPECIAL = {
  oro: { mat: "k", c: "#f2b31a" }, plata: { mat: "k", c: "#cfd6de" },
  tricolor: { fn: bands(["#d21034", "#0038a8", "#ffcc00"], 0, 1) },
  arcoiris: { fn: grad(["#8f3bff", "#2f8cff", "#2fd15a", "#ffe01f", "#ff9a1f", "#ff3b3b"], 0, 1) },
  lava: { fn: (x, y, z, out) => { const t = Math.max(0, Math.min(1, y)); const n = Math.sin(x * 37 + y * 23) * Math.sin(z * 31 - y * 19); out.set("#4a0700").lerp(C.set("#ff5a00"), t * 0.8 + 0.2); if (n > 0.55) out.set("#ffd23d"); } },
  galaxia: { fn: grad(["#0a0424", "#3b1a8a", "#b061ff"], 0, 1) },
};
function classicPawn(def) {
  const b = new Baker(), sp = SPECIAL[def.id] || {}, mat = sp.mat || "g", c = sp.c || (String(def.c).startsWith("#") ? def.c : "#ffffff");
  const o = sp.fn ? { fn: sp.fn, mat } : { mat };
  b.add(lathe("pawn", PAWN_PROFILE, 22), c, o);
  HEAD(b, c, o);
  b.add(tor(0.22, 26), def.id === "oro" || def.id === "plata" ? "#fff6d0" : "#f3dc9a", { y: 0.03, rx: Math.PI / 2, s: 0.41, mat: "k" }); // filete metálico de la base
  if (def.id === "galaxia") for (let i = 0; i < 16; i++) { const a = i * 2.39, y = 0.08 + (i * 0.061) % 0.62; const r = y > 0.6 ? 0.2 : 0.42 - y * 0.42; b.add(sph(6, 4), "#ffffff", { x: Math.cos(a) * r, y, z: Math.sin(a) * r, s: 0.016, mat: "e" }); }
  if (def.id === "tricolor") for (let i = 0; i < 8; i++) { const a = Math.PI * (0.1 + i * 0.1); b.add(sph(6, 4), "#ffffff", { x: Math.cos(a) * 0.19, y: 0.4, z: Math.sin(a) * 0.19 * 0.7 + 0.07, s: 0.018, mat: "e" }); }
  return b.build();
}
// ficha pintada a mano: misma silueta, con el dibujo del jugador como textura
export function customPawn(img) {
  const grp = classicPawn({ id: "custom", c: "#ffffff" });
  const tex = new THREE.TextureLoader().load(img); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.LatheGeometry(PAWN_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 22);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
  const body = new THREE.Mesh(geo, mat); body.scale.setScalar(1.004);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), mat); head.position.y = 0.79;
  grp.add(body, head); grp.userData.own = [geo, head.geometry, mat, tex];
  return grp;
}

// ---------------------------------------------------------------- vehículos
function car(b, { body, roof = body, glass = "#9fd8ff", len = 0.8, wid = 0.42, h = 0.2, cab = 0.45, y0 = 0.1, wheel = 0.11, extra }) {
  b.add(box(), body, { y: y0 + h / 2 + 0.03, sx: len, sy: h, sz: wid, mat: "g" });
  b.add(box(), roof, { y: y0 + h + 0.1, x: -0.04, sx: len * cab, sy: 0.17, sz: wid * 0.86, mat: "g" });
  b.add(box(), glass, { y: y0 + h + 0.1, x: -0.04, sx: len * cab + 0.01, sy: 0.12, sz: wid * 0.88, mat: "g" });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.add(cyl(14), "#1c1c22", { x: sx * len * 0.32, y: wheel, z: sz * wid * 0.5, rx: Math.PI / 2, s: wheel, sy: 0.08 }); b.add(cyl(10), "#c9ced6", { x: sx * len * 0.32, y: wheel, z: sz * (wid * 0.5 + 0.042), rx: Math.PI / 2, s: wheel * 0.5, sy: 0.01, mat: "k" }); }
  for (const sz of [-1, 1]) { b.add(sph(8, 6), "#fff6c8", { x: len / 2, y: y0 + h * 0.6, z: sz * wid * 0.3, s: 0.04, mat: "e" }); b.add(box(), "#ff3030", { x: -len / 2, y: y0 + h * 0.6, z: sz * wid * 0.32, sx: 0.01, sy: 0.04, sz: 0.07, mat: "e" }); }
  if (extra) extra(b);
}
// ---------------------------------------------------------------- criaturas (estilo figura de colección: cabeza grande, cuerpo compacto)
function critter(b, { c, belly = c, head = 0.24, body = [0.24, 0.22, 0.3], hy = 0.62, ears, snout, tail, legs = c, quad = true }) {
  b.add(sph(), c, { y: 0.3, sx: body[0], sy: body[1], sz: body[2] });
  b.add(sph(), belly, { y: 0.28, z: 0.08, sx: body[0] * 0.75, sy: body[1] * 0.8, sz: body[2] * 0.75 });
  if (quad) for (const [x, z] of [[-0.13, 0.15], [0.13, 0.15], [-0.13, -0.15], [0.13, -0.15]]) b.add(cyl(10), legs, { x, y: 0.09, z, sx: 0.07, sy: 0.18, sz: 0.07 });
  b.add(sph(), c, { y: hy, z: 0.08, s: head });
  eye(b, -0.085, hy + 0.04, 0.08 + head * 0.9); eye(b, 0.085, hy + 0.04, 0.08 + head * 0.9);
  if (snout) snout(b, hy); if (ears) ears(b, hy); if (tail) tail(b);
}
function chibi(b, { skin, suit, hy = 0.66 }) { // personaje de pie
  b.add(cyl(14, 0.8), suit, { y: 0.22, sx: 0.2, sy: 0.38, sz: 0.17 });
  for (const x of [-0.08, 0.08]) b.add(cyl(8), suit, { x, y: 0.05, sx: 0.06, sy: 0.12, sz: 0.06 });
  for (const x of [-0.22, 0.22]) b.add(cyl(8), suit, { x, y: 0.28, rz: x > 0 ? -0.5 : 0.5, sx: 0.05, sy: 0.26, sz: 0.05 });
  b.add(sph(), skin, { y: hy, s: 0.24 });
}

// ---------------------------------------------------------------- objetos 3D (antes imágenes PNG) y figuras (antes emojis)
const MODELS = {
  "o-carro": (b) => car(b, { body: "#e8283a" }),
  "o-coco": (b) => { b.add(sph(18, 12), "#7a4a24", { y: 0.38, s: 0.36, sy: 0.38, fn: (x, y, z, o) => o.set(Math.sin(y * 60 + x * 9) > 0.6 ? "#5a3115" : "#7a4a24") }); for (const [x, y] of [[-0.09, 0.56], [0.09, 0.56], [0, 0.46]]) b.add(sph(8, 6), "#2e1608", { x, y, z: 0.31, s: 0.045 }); },
  "o-dado": (b) => { b.add(box(), "#ffffff", { y: 0.33, s: 0.6, mat: "g" }); const pip = (x, y, z) => b.add(sph(8, 6), "#e8283a", { x, y, z, s: 0.055, sz: 0.02, mat: "g" }); pip(0, 0.33, 0.3); for (const [x, y] of [[-0.15, 0.48], [0.15, 0.18]]) pip(x, y, 0.3); [[0.3, 0.48, -0.15], [0.3, 0.18, 0.15], [0.3, 0.33, 0]].forEach(([x, y, z]) => b.add(sph(8, 6), "#1b1040", { x, y, z, s: 0.055, sx: 0.02, mat: "g" })); },
  "o-trompo": (b) => { b.add(lathe("trompo", [[0, 0.05], [0.07, 0.12], [0.33, 0.45], [0.34, 0.52], [0.2, 0.6], [0.06, 0.62], [0.05, 0.75], [0, 0.76]], 20), "#e8283a", { fn: bands(["#ffc414", "#e8283a", "#1f6fff", "#e8283a", "#ffc414"], 0.1, 0.62), mat: "g" }); b.add(cone(8), "#c9ced6", { y: 0.05, s: 0.05, sy: -0.12, mat: "k" }); },
  "o-arepa": (b) => { b.add(cyl(22), "#e8b45a", { y: 0.14, sx: 0.42, sy: 0.24, sz: 0.42, fn: (x, y, z, o) => o.set(Math.sin(x * 41) * Math.sin(z * 37) > 0.7 ? "#a8642a" : "#e8b45a") }); b.add(cyl(20), "#3a2a1a", { y: 0.14, sx: 0.4, sy: 0.04, sz: 0.4 }); b.add(cyl(20), "#ffe9a8", { y: 0.165, sx: 0.36, sy: 0.03, sz: 0.36 }); },
  "o-maraca": (b) => { b.add(sph(16, 12), "#ff7a1a", { y: 0.55, s: 0.26, sy: 0.3, fn: bands(["#18b04a", "#ffc414", "#e8283a", "#ffc414", "#18b04a"], 0.3, 0.8), mat: "g" }); b.add(cyl(10), "#8a5a2a", { y: 0.15, sx: 0.06, sy: 0.32, sz: 0.06 }); },
  "o-tambor": (b) => { b.add(cyl(22), "#c8421e", { y: 0.3, sx: 0.36, sy: 0.5, sz: 0.36, mat: "g" }); for (const y of [0.06, 0.54]) b.add(tor(0.18, 26), "#f3dc9a", { y, rx: Math.PI / 2, s: 0.37, mat: "k" }); b.add(cyl(22), "#f6ead0", { y: 0.555, sx: 0.35, sy: 0.01, sz: 0.35 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.add(box(), "#fff6dc", { x: Math.cos(a) * 0.365, y: 0.3, z: Math.sin(a) * 0.365, ry: -a, rx: i % 2 ? 0.5 : -0.5, sx: 0.01, sy: 0.52, sz: 0.02 }); } },
  "o-helado": (b) => { b.add(cone(14), "#d9a05a", { y: 0.22, s: 0.17, sy: -0.44, fn: (x, y, z, o) => o.set(Math.sin(x * 60 + y * 40) * Math.sin(z * 60 - y * 40) > 0.3 ? "#b07a3a" : "#e0aa60") }); b.add(sph(), "#ff8ad8", { y: 0.5, s: 0.19 }); b.add(sph(), "#fff3dc", { y: 0.66, s: 0.16 }); b.add(sph(), "#7a4a24", { y: 0.78, s: 0.12 }); b.add(sph(8, 6), "#e8283a", { y: 0.92, s: 0.05, mat: "g" }); },
  "o-robot": (b) => robot(b, "#9aa4b2"),
  "o-cohete": (b) => rocket(b, "#e8283a"),
  "o-castillo": (b) => castle(b, "#c9b48a"),
  "o-corona": (b) => { b.add(cyl(26), "#f2b31a", { y: 0.2, sx: 0.36, sy: 0.3, sz: 0.36, mat: "k" }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.add(cone(4), "#f2b31a", { x: Math.cos(a) * 0.33, y: 0.45, z: Math.sin(a) * 0.33, s: 0.08, sy: 0.22, mat: "k" }); b.add(sph(8, 6), i % 2 ? "#e8283a" : "#1f6fff", { x: Math.cos(a) * 0.36, y: 0.22, z: Math.sin(a) * 0.36, s: 0.05, mat: "g" }); } b.add(cyl(26), "#7a1e1e", { y: 0.2, sx: 0.33, sy: 0.28, sz: 0.33 }); },
  // ---- figuras sobre su pedestal de color
  "f-carro": (b) => car(b, { body: "#e8283a", y0: 0.14 }),
  "f-bus": (b) => { b.add(box(), "#ffc414", { y: 0.38, sx: 0.85, sy: 0.42, sz: 0.4, mat: "g" }); for (let i = 0; i < 4; i++) b.add(box(), "#9fd8ff", { x: -0.3 + i * 0.19, y: 0.46, z: 0.205, sx: 0.14, sy: 0.13, sz: 0.01, mat: "g" }); b.add(box(), "#9fd8ff", { x: 0.43, y: 0.46, sx: 0.01, sy: 0.15, sz: 0.32, mat: "g" }); for (const x of [-0.27, 0.27]) for (const z of [-0.2, 0.2]) b.add(cyl(12), "#1c1c22", { x, y: 0.17, z, rx: Math.PI / 2, s: 0.09, sy: 0.07 }); },
  "f-moto": (b) => { b.add(box(), "#1f6fff", { y: 0.33, sx: 0.5, sy: 0.14, sz: 0.18, mat: "g" }); b.add(box(), "#1f6fff", { x: 0.2, y: 0.47, sx: 0.08, sy: 0.3, sz: 0.14, rz: -0.25, mat: "g" }); b.add(cyl(8), "#c9ced6", { x: 0.25, y: 0.64, rx: Math.PI / 2, sx: 0.02, sy: 0.3, sz: 0.02, mat: "k" }); b.add(box(), "#2a2a30", { x: -0.08, y: 0.42, sx: 0.22, sy: 0.05, sz: 0.16 }); for (const x of [-0.2, 0.25]) b.add(cyl(14), "#1c1c22", { x, y: 0.2, rx: Math.PI / 2, s: 0.1, sy: 0.07 }); },
  "f-tractor": (b) => { b.add(box(), "#18b04a", { x: 0.1, y: 0.33, sx: 0.4, sy: 0.2, sz: 0.28, mat: "g" }); b.add(box(), "#18b04a", { x: -0.15, y: 0.48, sx: 0.24, sy: 0.3, sz: 0.3, mat: "g" }); b.add(box(), "#9fd8ff", { x: -0.15, y: 0.53, sx: 0.25, sy: 0.15, sz: 0.31 }); b.add(cyl(8), "#333", { x: 0.2, y: 0.52, sx: 0.025, sy: 0.18, sz: 0.025, mat: "k" }); for (const z of [-0.2, 0.2]) { b.add(cyl(16), "#1c1c22", { x: -0.17, y: 0.26, z, rx: Math.PI / 2, s: 0.17, sy: 0.1 }); b.add(cyl(12), "#1c1c22", { x: 0.22, y: 0.18, z, rx: Math.PI / 2, s: 0.09, sy: 0.08 }); b.add(cyl(10), "#ffc414", { x: -0.17, y: 0.26, z: z * 1.28, rx: Math.PI / 2, s: 0.08, sy: 0.01 }); } },
  "f-patrulla": (b) => car(b, { body: "#f4f6fa", roof: "#1f3f8f", y0: 0.14, extra: (bb) => { bb.add(box(), "#1f3f8f", { y: 0.34, sx: 0.8, sy: 0.06, sz: 0.43, mat: "g" }); bb.add(box(), "#ff2a2a", { x: -0.1, y: 0.58, z: 0.08, sx: 0.08, sy: 0.05, sz: 0.12, mat: "e" }); bb.add(box(), "#2a6aff", { x: -0.1, y: 0.58, z: -0.08, sx: 0.08, sy: 0.05, sz: 0.12, mat: "e" }); } }),
  "f-formula": (b) => { b.add(box(), "#d21034", { y: 0.24, sx: 0.85, sy: 0.1, sz: 0.2, mat: "g" }); b.add(cone(4), "#d21034", { x: 0.45, y: 0.24, rz: -Math.PI / 2, ry: Math.PI / 4, s: 0.1, sy: 0.25, mat: "g" }); b.add(box(), "#1c1c22", { x: 0.52, y: 0.2, sx: 0.06, sy: 0.03, sz: 0.5 }); b.add(box(), "#1c1c22", { x: -0.4, y: 0.4, sx: 0.08, sy: 0.04, sz: 0.46 }); b.add(sph(10, 8), "#ffc414", { x: -0.05, y: 0.33, s: 0.08, mat: "g" }); for (const x of [-0.28, 0.3]) for (const z of [-0.2, 0.2]) b.add(cyl(14), "#1c1c22", { x, y: 0.2, z, rx: Math.PI / 2, s: 0.1, sy: 0.12 }); },
  "f-avion": (b) => { b.add(cyl(14), "#f4f6fa", { y: 0.42, rz: Math.PI / 2, sx: 0.1, sy: 0.8, sz: 0.1, mat: "g" }); b.add(sph(12, 8), "#f4f6fa", { x: 0.4, y: 0.42, s: 0.1, mat: "g" }); b.add(box(), "#5ab0ff", { y: 0.42, sx: 0.22, sy: 0.02, sz: 0.9, mat: "g" }); b.add(box(), "#5ab0ff", { x: -0.36, y: 0.55, sx: 0.12, sy: 0.24, sz: 0.02, mat: "g" }); b.add(box(), "#5ab0ff", { x: -0.36, y: 0.45, sx: 0.1, sy: 0.02, sz: 0.32, mat: "g" }); b.add(cyl(8), "#c9ced6", { y: 0.24, sx: 0.02, sy: 0.3, sz: 0.02, mat: "k" }); },
  "f-cohete": (b) => rocket(b, "#3b1a8a"),
  "f-robot": (b) => robot(b, "#9aa4b2"),
  "f-leon": (b) => critter(b, { c: "#e8a33a", belly: "#f6d89a", snout: (bb, hy) => { bb.add(sph(), "#f6d89a", { y: hy - 0.06, z: 0.3, s: 0.1, sy: 0.08 }); bb.add(sph(8, 6), "#3a2010", { y: hy - 0.02, z: 0.38, s: 0.03 }); }, ears: (bb, hy) => { bb.add(tor(0.45, 22), "#9a4a12", { y: hy, z: 0.06, s: 0.25, sz: 0.2 }); for (const x of [-0.17, 0.17]) bb.add(sph(8, 6), "#e8a33a", { x, y: hy + 0.2, z: 0.05, s: 0.07 }); }, tail: (bb) => { bb.add(cyl(6), "#e8a33a", { y: 0.38, z: -0.35, rx: -0.9, sx: 0.025, sy: 0.3, sz: 0.025 }); bb.add(sph(8, 6), "#9a4a12", { y: 0.52, z: -0.47, s: 0.05 }); } }),
  "f-tigre": (b) => critter(b, { c: "#ff9a1f", belly: "#fff3dc", snout: (bb, hy) => { bb.add(sph(), "#fff3dc", { y: hy - 0.06, z: 0.3, s: 0.1, sy: 0.08 }); bb.add(sph(8, 6), "#e86a8a", { y: hy - 0.02, z: 0.38, s: 0.03 }); for (const x of [-0.16, 0, 0.16]) bb.add(box(), "#1a1208", { x, y: hy + 0.17, z: 0.17, rz: x * 2, sx: 0.025, sy: 0.08, sz: 0.04 }); }, ears: (bb, hy) => { for (const x of [-0.16, 0.16]) bb.add(sph(8, 6), "#ff9a1f", { x, y: hy + 0.2, z: 0.05, s: 0.07 }); }, tail: (bb) => bb.add(cyl(6), "#ff9a1f", { y: 0.38, z: -0.35, rx: -0.9, sx: 0.03, sy: 0.35, sz: 0.03, fn: bands(["#ff9a1f", "#1a1208", "#ff9a1f", "#1a1208"], 0.25, 0.55) }) }),
  "f-rana": (b) => { b.add(sph(), "#2fd15a", { y: 0.26, sx: 0.32, sy: 0.24, sz: 0.3, mat: "g" }); b.add(sph(), "#c9f7a8", { y: 0.22, z: 0.12, sx: 0.24, sy: 0.17, sz: 0.2 }); for (const x of [-0.15, 0.15]) { b.add(sph(), "#2fd15a", { x, y: 0.5, z: 0.05, s: 0.11, mat: "g" }); eye(b, x, 0.53, 0.15, 0.05); b.add(sph(), "#2fd15a", { x: x * 1.8, y: 0.1, z: 0.12, sx: 0.12, sy: 0.06, sz: 0.16 }); } b.add(box(), "#1a5a2a", { y: 0.3, z: 0.3, sx: 0.2, sy: 0.015, sz: 0.01 }); },
  "f-tortuga": (b) => { b.add(hemi(18), "#3a7a2a", { y: 0.12, sx: 0.36, sy: 0.32, sz: 0.4, mat: "g", fn: (x, y, z, o) => o.set(Math.sin(x * 22) * Math.sin(z * 22) > 0.2 ? "#2a5a1a" : "#5a9a3a") }); b.add(cyl(20), "#c9a86a", { y: 0.12, sx: 0.37, sy: 0.04, sz: 0.41 }); b.add(sph(), "#9ac46a", { y: 0.24, z: 0.45, s: 0.13 }); eye(b, -0.06, 0.28, 0.56, 0.025); eye(b, 0.06, 0.28, 0.56, 0.025); for (const [x, z] of [[-0.25, 0.22], [0.25, 0.22], [-0.25, -0.22], [0.25, -0.22]]) b.add(sph(), "#9ac46a", { x, y: 0.08, z, s: 0.08 }); },
  "f-loro": (b) => { b.add(sph(), "#e8283a", { y: 0.38, sx: 0.2, sy: 0.3, sz: 0.2 }); b.add(sph(), "#e8283a", { y: 0.72, s: 0.17 }); b.add(sph(), "#fff6dc", { y: 0.72, z: 0.08, s: 0.1 }); b.add(cone(8), "#2a2a2a", { y: 0.68, z: 0.2, rx: Math.PI / 2 + 0.6, s: 0.05, sy: 0.12 }); eye(b, -0.08, 0.76, 0.13, 0.025); eye(b, 0.08, 0.76, 0.13, 0.025); for (const x of [-0.19, 0.19]) b.add(sph(), "#1f6fff", { x, y: 0.4, z: -0.02, sx: 0.06, sy: 0.24, sz: 0.15, fn: bands(["#ffc414", "#1f6fff", "#18b04a"], 0.18, 0.6) }); b.add(box(), "#1f6fff", { y: 0.12, z: -0.2, rx: 0.6, sx: 0.1, sy: 0.4, sz: 0.03, fn: bands(["#1f6fff", "#e8283a"], -0.1, 0.3) }); b.add(cyl(8), "#8a5a2a", { y: 0.12, rz: Math.PI / 2, sx: 0.025, sy: 0.4, sz: 0.025 }); },
  "f-mono": (b) => critter(b, { c: "#8a5a2a", belly: "#e6c49a", quad: false, hy: 0.6, body: [0.2, 0.24, 0.2], snout: (bb, hy) => bb.add(sph(), "#e6c49a", { y: hy - 0.02, z: 0.18, s: 0.16, sy: 0.15 }), ears: (bb, hy) => { for (const x of [-0.25, 0.25]) bb.add(sph(), "#e6c49a", { x, y: hy + 0.02, z: 0.06, s: 0.07, sz: 0.03 }); }, tail: (bb) => { bb.add(tor(0.2, 12, Math.PI * 1.3), "#8a5a2a", { x: 0, y: 0.32, z: -0.26, ry: Math.PI / 2, s: 0.14 }); for (const x of [-0.2, 0.2]) { bb.add(cyl(8), "#8a5a2a", { x, y: 0.3, rz: x > 0 ? -0.4 : 0.4, sx: 0.05, sy: 0.28, sz: 0.05 }); bb.add(cyl(8), "#8a5a2a", { x: x * 0.5, y: 0.06, sx: 0.06, sy: 0.14, sz: 0.06 }); } } }),
  "f-pulpo": (b) => { b.add(sph(18, 12), "#ff5fb7", { y: 0.55, sx: 0.28, sy: 0.32, sz: 0.28, mat: "g" }); eye(b, -0.1, 0.55, 0.25, 0.045); eye(b, 0.1, 0.55, 0.25, 0.045); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.add(tor(0.32, 10, Math.PI), "#ff5fb7", { x: Math.cos(a) * 0.24, y: 0.16, z: Math.sin(a) * 0.24, ry: -a, rx: 0, s: 0.09, mat: "g" }); } },
  "f-pinguino": (b) => { b.add(sph(), "#22222a", { y: 0.4, sx: 0.25, sy: 0.38, sz: 0.24, mat: "g" }); b.add(sph(), "#ffffff", { y: 0.36, z: 0.08, sx: 0.19, sy: 0.3, sz: 0.18 }); eye(b, -0.07, 0.64, 0.19, 0.03); eye(b, 0.07, 0.64, 0.19, 0.03); b.add(cone(8), "#ff9a1f", { y: 0.58, z: 0.24, rx: Math.PI / 2, s: 0.05, sy: 0.1 }); for (const x of [-0.25, 0.25]) b.add(sph(), "#22222a", { x, y: 0.4, sx: 0.04, sy: 0.2, sz: 0.1, rz: x > 0 ? 0.3 : -0.3 }); for (const x of [-0.1, 0.1]) b.add(sph(), "#ff9a1f", { x, y: 0.03, z: 0.08, sx: 0.08, sy: 0.03, sz: 0.11 }); },
  "f-caiman": (b) => { b.add(sph(), "#3f8f38", { y: 0.2, sx: 0.2, sy: 0.14, sz: 0.38, fn: (x, y, z, o) => o.set(y > 0.25 && Math.sin(z * 40) > 0 ? "#2f6a28" : "#3f8f38") }); b.add(box(), "#3f8f38", { y: 0.22, z: 0.42, sx: 0.2, sy: 0.08, sz: 0.36 }); b.add(box(), "#2f6a28", { y: 0.16, z: 0.42, sx: 0.18, sy: 0.05, sz: 0.34 }); for (const x of [-0.07, 0.07]) { b.add(sph(), "#3f8f38", { x, y: 0.3, z: 0.3, s: 0.06 }); eye(b, x, 0.33, 0.34, 0.03); } b.add(cone(8), "#3f8f38", { y: 0.18, z: -0.5, rx: -Math.PI / 2, s: 0.12, sy: 0.4 }); for (const [x, z] of [[-0.2, 0.18], [0.2, 0.18], [-0.2, -0.2], [0.2, -0.2]]) b.add(sph(), "#3f8f38", { x, y: 0.08, z, sx: 0.08, sy: 0.05, sz: 0.1 }); for (let i = 0; i < 5; i++) b.add(cone(4), "#ffffff", { x: i % 2 ? 0.09 : -0.09, y: 0.19, z: 0.3 + i * 0.06, rx: Math.PI, s: 0.015, sy: 0.04 }); },
  "f-perezoso": (b) => critter(b, { c: "#a8825a", belly: "#d9c09a", quad: false, hy: 0.58, snout: (bb, hy) => { bb.add(sph(), "#e6d2b0", { y: hy, z: 0.16, s: 0.16, sy: 0.12 }); for (const x of [-0.08, 0.08]) bb.add(sph(), "#5a3a1a", { x, y: hy + 0.04, z: 0.26, sx: 0.06, sy: 0.03, sz: 0.02, rz: x * 3 }); bb.add(sph(8, 6), "#2a1a0a", { y: hy - 0.02, z: 0.31, s: 0.025 }); }, tail: (bb) => { for (const x of [-0.24, 0.24]) bb.add(cyl(8), "#a8825a", { x, y: 0.38, z: 0.1, rx: -0.9, sx: 0.05, sy: 0.28, sz: 0.05 }); } }),
  "f-moai": (b) => { b.add(box(), "#7a7a72", { y: 0.45, sx: 0.36, sy: 0.82, sz: 0.3, fn: (x, y, z, o) => o.set(Math.sin(y * 50 + x * 13) > 0.8 ? "#6a6a62" : "#82827a") }); b.add(box(), "#6a6a62", { y: 0.66, z: 0.17, sx: 0.36, sy: 0.08, sz: 0.06 }); b.add(box(), "#7a7a72", { y: 0.5, z: 0.19, sx: 0.1, sy: 0.24, sz: 0.1 }); b.add(box(), "#5a5a52", { y: 0.33, z: 0.16, sx: 0.2, sy: 0.04, sz: 0.04 }); b.add(box(), "#7a7a72", { y: 0.24, z: 0.13, sx: 0.28, sy: 0.12, sz: 0.1 }); },
  "f-estadio": (b) => { b.add(cyl(26), "#2a9a5a", { y: 0.22, sx: 0.42, sy: 0.34, sz: 0.36, mat: "g" }); b.add(cyl(26), "#7cff6b", { y: 0.3, sx: 0.32, sy: 0.22, sz: 0.26 }); b.add(cyl(26), "#e8f0ff", { y: 0.42, sx: 0.44, sy: 0.04, sz: 0.38, mat: "g" }); for (const [x, z] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]]) { b.add(cyl(6), "#c9ced6", { x, y: 0.5, z, sx: 0.015, sy: 0.4, sz: 0.015, mat: "k" }); b.add(box(), "#fff6c8", { x, y: 0.72, z, sx: 0.08, sy: 0.05, sz: 0.03, mat: "e" }); } },
  "f-estatua": (b) => { b.add(box(), "#5a8a7a", { y: 0.1, sx: 0.3, sy: 0.2, sz: 0.3 }); b.add(cyl(14, 0.6), "#3aa89a", { y: 0.42, sx: 0.15, sy: 0.46, sz: 0.13 }); b.add(sph(), "#3aa89a", { y: 0.72, s: 0.1 }); for (let i = 0; i < 7; i++) b.add(cone(4), "#3aa89a", { x: Math.cos(i * 0.5 - 1.5) * 0.11, y: 0.8 + Math.sin(i * 0.5 - 1.5) * 0.04 + 0.04, s: 0.025, sy: 0.08 }); b.add(cyl(8), "#3aa89a", { x: 0.14, y: 0.78, rz: -0.25, sx: 0.035, sy: 0.32, sz: 0.035 }); b.add(cone(8), "#ffb03d", { x: 0.18, y: 0.98, s: 0.045, sy: 0.1, mat: "e" }); },
  "f-torre": (b) => { b.add(lathe("torre", [[0, 0], [0.32, 0], [0.3, 0.06], [0.13, 0.36], [0.12, 0.38], [0.15, 0.39], [0.06, 0.72], [0.07, 0.73], [0.02, 0.95], [0, 0.97]], 4), "#e0552a", { ry: Math.PI / 4, mat: "g", fn: bands(["#e0552a", "#ffffff", "#e0552a", "#ffffff", "#e0552a"], 0, 0.97) }); },
  "f-alien": (b) => { chibi(b, { skin: "#7cff6b", suit: "#c9ced6" }); b.add(sph(), "#7cff6b", { y: 0.72, s: 0.26, sy: 0.3 }); for (const x of [-0.1, 0.1]) b.add(sph(), "#101018", { x, y: 0.7, z: 0.2, sx: 0.07, sy: 0.1, sz: 0.04, rz: x * 3, mat: "g" }); for (const x of [-0.08, 0.08]) { b.add(cyl(6), "#5ac44a", { x, y: 1.02, rz: x * 3, sx: 0.012, sy: 0.14, sz: 0.012 }); b.add(sph(8, 6), "#fff36a", { x: x * 1.9, y: 1.1, s: 0.035, mat: "e" }); } },
  "f-castillo": (b) => castle(b, "#b9c2cc"),
  "f-trex": (b) => { b.add(sph(), "#3f9a3a", { y: 0.38, sx: 0.2, sy: 0.24, sz: 0.28, rx: 0.4 }); b.add(sph(), "#cfe6a8", { y: 0.35, z: 0.1, sx: 0.14, sy: 0.18, sz: 0.16, rx: 0.4 }); b.add(box(), "#3f9a3a", { y: 0.68, z: 0.15, sx: 0.22, sy: 0.18, sz: 0.34 }); b.add(box(), "#2f7a2a", { y: 0.6, z: 0.2, sx: 0.2, sy: 0.06, sz: 0.3 }); eye(b, -0.08, 0.74, 0.26, 0.03); eye(b, 0.08, 0.74, 0.26, 0.03); for (let i = 0; i < 5; i++) b.add(cone(4), "#fff", { x: -0.08 + i * 0.04, y: 0.6, z: 0.31, rx: Math.PI, s: 0.015, sy: 0.03 }); b.add(cone(8), "#3f9a3a", { y: 0.24, z: -0.42, rx: -Math.PI / 2 - 0.3, s: 0.12, sy: 0.45 }); for (const x of [-0.12, 0.12]) { b.add(cyl(8), "#3f9a3a", { x, y: 0.12, sx: 0.07, sy: 0.24, sz: 0.08 }); b.add(cyl(6), "#3f9a3a", { x: x * 1.2, y: 0.44, z: 0.2, rx: 1, sx: 0.025, sy: 0.1, sz: 0.025 }); } },
  "f-unicornio": (b) => critter(b, { c: "#ffffff", belly: "#fff6fc", legs: "#ffffff", snout: (bb, hy) => { bb.add(sph(), "#ffe6f4", { y: hy - 0.04, z: 0.3, s: 0.12, sy: 0.1 }); bb.add(cone(10), "#ffd23d", { y: hy + 0.3, z: 0.18, rx: 0.35, s: 0.04, sy: 0.24, mat: "k" }); }, ears: (bb, hy) => { for (const x of [-0.12, 0.12]) bb.add(cone(6), "#ffffff", { x, y: hy + 0.22, s: 0.05, sy: 0.12 }); bb.add(sph(), "#ff8ad8", { y: hy + 0.1, z: -0.12, sx: 0.08, sy: 0.24, sz: 0.2, fn: grad(["#8f3bff", "#ff8ad8", "#5ac8ff"], hy - 0.1, hy + 0.3) }); }, tail: (bb) => bb.add(sph(), "#ff8ad8", { y: 0.34, z: -0.35, sx: 0.07, sy: 0.18, sz: 0.1, rx: -0.6, fn: grad(["#8f3bff", "#ff8ad8"], 0.2, 0.5) }) }),
  "f-dragon": (b) => { critter(b, { c: "#f6b90c", belly: "#fff1a1", snout: (bb, hy) => { bb.add(box(), "#f6b90c", { y: hy - 0.04, z: 0.28, sx: 0.2, sy: 0.12, sz: 0.2 }); for (const x of [-0.05, 0.05]) bb.add(sph(6, 4), "#3a2a06", { x, y: hy, z: 0.38, s: 0.018 }); }, ears: (bb, hy) => { for (const x of [-0.1, 0.1]) bb.add(cone(6), "#e8283a", { x, y: hy + 0.24, z: -0.02, rx: -0.4, s: 0.04, sy: 0.16 }); }, tail: (bb) => bb.add(cone(8), "#f6b90c", { y: 0.24, z: -0.42, rx: -Math.PI / 2 - 0.2, s: 0.1, sy: 0.4 }) }); for (const x of [-1, 1]) b.add(box(), "#e8283a", { x: x * 0.26, y: 0.52, z: -0.05, ry: x * 0.4, rz: x * -0.5, sx: 0.3, sy: 0.02, sz: 0.22, mat: "g" }); },
};
function robot(b, c) { b.add(box(), c, { y: 0.3, sx: 0.36, sy: 0.32, sz: 0.26, mat: "k" }); b.add(box(), c, { y: 0.64, sx: 0.3, sy: 0.24, sz: 0.24, mat: "k" }); b.add(box(), "#1a2a3a", { y: 0.64, z: 0.12, sx: 0.24, sy: 0.12, sz: 0.01, mat: "g" }); for (const x of [-0.06, 0.06]) b.add(sph(8, 6), "#5af0ff", { x, y: 0.65, z: 0.13, s: 0.03, mat: "e" }); b.add(cyl(6), "#c9ced6", { y: 0.82, sx: 0.012, sy: 0.12, sz: 0.012, mat: "k" }); b.add(sph(8, 6), "#ff3a3a", { y: 0.9, s: 0.035, mat: "e" }); for (const x of [-0.23, 0.23]) b.add(cyl(8), c, { x, y: 0.3, sx: 0.05, sy: 0.26, sz: 0.05, mat: "k" }); for (const x of [-0.09, 0.09]) b.add(box(), "#5a6470", { x, y: 0.07, sx: 0.1, sy: 0.14, sz: 0.14, mat: "k" }); b.add(box(), "#ffc414", { y: 0.33, z: 0.131, sx: 0.12, sy: 0.08, sz: 0.01, mat: "e" }); }
function rocket(b, c) { b.add(lathe("rocket", [[0, 0.12], [0.13, 0.14], [0.17, 0.3], [0.17, 0.62], [0.12, 0.8], [0.05, 0.92], [0, 0.96]], 18), "#f4f6fa", { mat: "g", fn: (x, y, z, o) => o.set(y > 0.78 ? c : "#f4f6fa") }); b.add(cyl(14), "#9fd8ff", { y: 0.58, z: 0.16, rx: Math.PI / 2, s: 0.06, sy: 0.02, mat: "g" }); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; b.add(box(), c, { x: Math.cos(a) * 0.17, y: 0.2, z: Math.sin(a) * 0.17, ry: -a, sx: 0.14, sy: 0.18, sz: 0.02, mat: "g" }); } b.add(cone(10), "#ffb03d", { y: 0.06, s: 0.08, sy: -0.14, mat: "e" }); }
function castle(b, c) { b.add(box(), c, { y: 0.22, sx: 0.5, sy: 0.4, sz: 0.36, fn: (x, y, z, o) => o.set(Math.sin(y * 40) * Math.sin(x * 40 + z * 40) > 0.6 ? "#a8a090" : c) }); for (const [x, z] of [[-0.25, 0.18], [0.25, 0.18], [-0.25, -0.18], [0.25, -0.18]]) { b.add(cyl(12), c, { x, y: 0.3, z, sx: 0.1, sy: 0.6, sz: 0.1 }); b.add(cone(12), "#d21034", { x, y: 0.7, z, s: 0.12, sy: 0.22, mat: "g" }); } b.add(box(), "#5a3a1a", { y: 0.12, z: 0.181, sx: 0.12, sy: 0.2, sz: 0.01 }); b.add(cyl(6), "#c9ced6", { y: 0.88, sx: 0.008, sy: 0.18, sz: 0.008 }); b.add(box(), "#ffc414", { x: 0.05, y: 0.94, sx: 0.09, sy: 0.05, sz: 0.005 }); }

// ---------------------------------------------------------------- BOOSTERS (mismo diseño que su ícono original, ahora en 3D)
const BOOST = {
  banana: (b) => { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.38, 0.4, 0), new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0.38, 0.42, 0)); b.add(G("banana", () => { const g = new THREE.TubeGeometry(curve, 20, 0.1, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = i / p.count; } return g; }), "#ffd84a", { y: 0.12, mat: "g", fn: (x, y, z, o) => o.set(Math.abs(x) > 0.33 ? "#5a3a12" : x < -0.25 ? "#b8d03a" : "#ffd84a") }); b.add(cyl(6), "#5a3a12", { x: 0.4, y: 0.56, rz: -0.5, sx: 0.035, sy: 0.08, sz: 0.035 }); },
  hongo: (b) => { b.add(hemi(20), "#e8283a", { y: 0.42, sx: 0.4, sy: 0.32, sz: 0.4, mat: "g" }); for (const [a, e] of [[0, 0.5], [1.3, 0.7], [2.6, 0.45], [3.9, 0.7], [5.2, 0.5], [0.7, 1.25]]) { const r = Math.cos(e) * 0.4, y = 0.42 + Math.sin(e) * 0.32; b.add(sph(8, 6), "#ffffff", { x: Math.cos(a) * r, y, z: Math.sin(a) * r, s: 0.07, sy: 0.03 }); } b.add(cyl(16), "#fff1d6", { y: 0.22, sx: 0.17, sy: 0.4, sz: 0.17 }); b.add(cyl(16), "#f2dcb0", { y: 0.43, sx: 0.34, sy: 0.02, sz: 0.34 }); },
  escudo: (b) => { const s = new THREE.Shape(); s.moveTo(0, 0.5); s.quadraticCurveTo(0.22, 0.44, 0.4, 0.46); s.lineTo(0.38, 0.05); s.quadraticCurveTo(0.32, -0.3, 0, -0.5); s.quadraticCurveTo(-0.32, -0.3, -0.38, 0.05); s.lineTo(-0.4, 0.46); s.quadraticCurveTo(-0.22, 0.44, 0, 0.5); b.add(extr("escudo", s, 0.08, 0.04), "#aeb8c4", { y: 0.52, mat: "k" }); b.add(extr("escudo2", (() => { const t = new THREE.Shape(); t.moveTo(0, 0.42); t.quadraticCurveTo(0.18, 0.37, 0.32, 0.39); t.lineTo(0.3, 0.05); t.quadraticCurveTo(0.25, -0.24, 0, -0.41); t.quadraticCurveTo(-0.25, -0.24, -0.3, 0.05); t.lineTo(-0.32, 0.39); t.quadraticCurveTo(-0.18, 0.37, 0, 0.42); return t; })(), 0.04, 0.02), "#3a7fdc", { y: 0.52, z: 0.06, mat: "g" }); b.add(box(), "#e6ecf2", { y: 0.55, z: 0.1, sx: 0.08, sy: 0.55, sz: 0.03, mat: "k" }); b.add(box(), "#e6ecf2", { y: 0.66, z: 0.1, sx: 0.46, sy: 0.08, sz: 0.03, mat: "k" }); },
  estrella: (b) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.2 : 0.46; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); b.add(extr("estrella", s, 0.12, 0.06), "#ffd23d", { y: 0.5, mat: "k", fn: (x, y, z, o) => o.set(z > 0.07 ? "#ffe680" : "#f2b31a") }); },
  coquito: (b) => { // medio coco (su ícono 🥥) como pieza sólida: cáscara peluda con grosor, borde y pulpa blanca; boca hacia el frente
    b.add(HALF_COCO(), "#7a4a24", { y: 0.38, rx: Math.PI / 2, s: 0.36, fn: cocoPaint });
    b.add(sph(14, 10), "#7a4a24", { x: -0.32, y: 0.18, z: -0.2, s: 0.2, fn: (x, y, z, o) => o.set(Math.sin(y * 70 + z * 20) > 0.4 ? "#5a3115" : "#7a4a24") });
  },
  cocoDir: (b) => { b.add(sph(20, 14), "#26262e", { y: 0.38, s: 0.34, mat: "g" }); b.add(cyl(12), "#3a3a44", { x: 0.16, y: 0.7, rz: -0.6, sx: 0.1, sy: 0.12, sz: 0.1, mat: "k" }); b.add(G("fuse", () => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.22, 0.76, 0), new THREE.Vector3(0.34, 0.95, 0), new THREE.Vector3(0.44, 0.88, 0)), 8, 0.02, 5)), "#c8a060"); b.add(sph(8, 6), "#ffd23d", { x: 0.45, y: 0.89, s: 0.06, mat: "e" }); b.add(sph(8, 6), "#ff7a1a", { x: 0.45, y: 0.89, s: 0.1, mat: "e", sx: 0.1, sy: 0.04, sz: 0.1 }); },
  proyectil: (b) => { const rings = ["#ffffff", "#e8394a", "#ffffff", "#e8394a"]; rings.forEach((c, i) => b.add(cyl(28), c, { y: 0.45, z: i * 0.012, rx: Math.PI / 2, s: 0.42 - i * 0.1, sy: 0.06 + i * 0.012, mat: "g" })); b.add(cyl(18), "#e8394a", { y: 0.45, z: 0.06, rx: Math.PI / 2, s: 0.05, sy: 0.02, mat: "g" }); b.add(cyl(6), "#5a3a1a", { x: 0.12, y: 0.55, z: 0.22, rx: 1.2, rz: 0.4, sx: 0.015, sy: 0.4, sz: 0.015 }); b.add(cone(4), "#2f7fd8", { x: 0.2, y: 0.62, z: 0.38, rx: 1.2 + Math.PI, rz: 0.4, s: 0.05, sy: 0.1 }); b.add(cyl(10), "#7a5a3a", { y: 0.1, sx: 0.05, sy: 0.2, sz: 0.05 }); },
  resortera: (b) => { b.add(tor(0.06, 24, Math.PI), "#8a5a2a", { y: 0.45, rz: Math.PI / 2, s: 0.42, sz: 0.3 }); b.add(cyl(6), "#e8e2d0", { y: 0.45, sx: 0.008, sy: 0.84, sz: 0.008 }); b.add(cyl(6), "#7a5a3a", { x: 0.05, y: 0.45, rz: Math.PI / 2, sx: 0.015, sy: 0.74, sz: 0.015 }); b.add(cone(4), "#c9ced6", { x: 0.45, y: 0.45, rz: -Math.PI / 2, s: 0.05, sy: 0.12, mat: "k" }); for (const s of [-1, 1]) b.add(box(), "#e8394a", { x: -0.33, y: 0.45 + s * 0.03, rz: s * 0.4, sx: 0.08, sy: 0.005, sz: 0.04 }); },
  iman: (b) => { b.add(tor(0.32, 22, Math.PI), "#e8394a", { y: 0.38, rz: Math.PI, s: 0.24, sz: 0.24, mat: "g" }); for (const x of [-0.24, 0.24]) { b.add(cyl(12), "#e8394a", { x, y: 0.52, sx: 0.08, sy: 0.28, sz: 0.08, mat: "g" }); b.add(cyl(12), "#e6ecf2", { x, y: 0.72, sx: 0.08, sy: 0.12, sz: 0.08, mat: "k" }); } },
  trampa: (b) => { for (const y of [0.04, 0.86]) b.add(cyl(18), "#8a5a2a", { y, sx: 0.3, sy: 0.08, sz: 0.3 }); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; b.add(cyl(6), "#8a5a2a", { x: Math.cos(a) * 0.25, y: 0.45, z: Math.sin(a) * 0.25, sx: 0.025, sy: 0.82, sz: 0.025 }); } b.add(lathe("glass", [[0.02, 0.08], [0.21, 0.12], [0.22, 0.3], [0.04, 0.45], [0.22, 0.6], [0.21, 0.78], [0.02, 0.82]], 18), "#dff4ff", { mat: "g" }); b.add(cone(14), "#e0a43a", { y: 0.18, s: 0.19, sy: 0.18 }); b.add(cone(14), "#e0a43a", { y: 0.62, rx: Math.PI, s: 0.15, sy: 0.12 }); },
  turbo: (b) => { b.add(lathe("cup", [[0, 0], [0.2, 0], [0.26, 0.6], [0, 0.6]], 18), "#e8394a", { mat: "g", fn: (x, y, z, o) => o.set(y > 0.25 && y < 0.38 ? "#ffffff" : "#e8394a") }); b.add(cyl(18), "#f4f6fa", { y: 0.63, sx: 0.28, sy: 0.06, sz: 0.28, mat: "g" }); b.add(cyl(6), "#ffffff", { x: 0.06, y: 0.82, rz: -0.3, sx: 0.025, sy: 0.4, sz: 0.025, mat: "g", fn: bands(["#ffffff", "#e8394a", "#ffffff", "#e8394a"], 0.62, 1.02) }); },
  bachaquero: (b) => antBody(b),
  coco: (b) => { b.add(sph(16, 12), "#6a3e1c", { y: 0.3, s: 0.3, sy: 0.32, fn: (x, y, z, o) => o.set(Math.sin(y * 55 + x * 11) > 0.55 ? "#4a2a10" : "#7a4a24") }); for (const [x, y] of [[-0.07, 0.5], [0.07, 0.5], [0, 0.42]]) b.add(sph(8, 6), "#2e1608", { x, y, z: 0.25, s: 0.035 }); },
  espejo: (b) => { b.add(tor(0.12, 30), "#c9a24a", { y: 0.55, s: 0.3, sy: 0.38, mat: "k" }); b.add(cyl(30), "#d9f6ff", { y: 0.55, rx: Math.PI / 2, s: 0.29, sx: 0.29, sz: 0.37, sy: 0.02, mat: "k" }); b.add(cyl(10), "#c9a24a", { y: 0.12, sx: 0.04, sy: 0.24, sz: 0.04, mat: "k" }); b.add(cyl(18), "#8a6a2a", { y: 0.02, sx: 0.18, sy: 0.04, sz: 0.18, mat: "k" }); },
};
// medio coco hueco: perfil de revolución cerrado (fuera la cáscara, arriba el borde, dentro la pulpa)
const HALF_COCO = () => lathe("halfcoco", (() => { const p = [], R = 1, t = 0.16; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10) * (Math.PI / 2); p.push([Math.max(0.001, Math.cos(a) * R), Math.sin(a) * R * 0.9]); } p.push([R - t * 0.5, 0.04]); for (let i = 10; i >= 0; i--) { const a = -Math.PI / 2 + (i / 10) * (Math.PI / 2); p.push([Math.max(0.001, Math.cos(a) * (R - t)), Math.sin(a) * (R - t) * 0.9 + 0.02]); } return p; })(), 26);
// color del medio coco según la zona (en coordenadas ya transformadas: se decide por la distancia al centro del coco)
function cocoPaint(x, y, z, o) { const d = Math.hypot(x, y - 0.38, z) / 0.36; if (d < 0.86) o.set("#fbf6ea"); else if (d < 0.92 && z > 0.05) o.set("#e9dcc0"); else o.set(Math.sin(x * 60 + y * 40) * Math.sin(z * 50) > 0.25 ? "#5a3115" : "#7a4a24"); }
// bachaco: cuerpo de hormiga culona roja (patas aparte para poder animarlas)
function antBody(b, legs = true) {
  b.add(sph(14, 10), "#b5381a", { y: 0.3, z: -0.28, sx: 0.22, sy: 0.19, sz: 0.27, mat: "g" });
  b.add(sph(10, 8), "#c8421e", { y: 0.3, z: 0.02, sx: 0.12, sy: 0.11, sz: 0.15, mat: "g" });
  b.add(sph(12, 8), "#d24a22", { y: 0.34, z: 0.25, s: 0.14, mat: "g" });
  eye(b, -0.08, 0.38, 0.35, 0.035); eye(b, 0.08, 0.38, 0.35, 0.035);
  for (const x of [-1, 1]) { b.add(cyl(5), "#2a0e04", { x: x * 0.06, y: 0.5, z: 0.34, rx: 0.7, rz: -x * 0.35, sx: 0.012, sy: 0.18, sz: 0.012 }); b.add(cyl(5), "#2a0e04", { x: x * 0.12, y: 0.58, z: 0.46, rx: 1.5, rz: -x * 0.2, sx: 0.012, sy: 0.12, sz: 0.012 }); }
  for (const x of [-1, 1]) b.add(cone(5), "#2a0e04", { x: x * 0.04, y: 0.28, z: 0.4, rx: Math.PI / 2, rz: x * 0.6, s: 0.02, sy: 0.07 });
  if (legs) for (const z of [-0.06, 0.04, 0.14]) for (const x of [-1, 1]) b.add(cyl(5), "#2a0e04", { x: x * 0.18, y: 0.17, z, rz: x * 0.9, sx: 0.016, sy: 0.3, sz: 0.016 });
}
export function antModel() {
  const b = new Baker(); antBody(b, false); const grp = b.build();
  const lb = new Baker(); lb.add(cyl(5), "#2a0e04", { x: 0.12, y: -0.08, rz: 0.9, sx: 0.016, sy: 0.3, sz: 0.016 }); const leg = lb.build();
  const legs = [];
  for (const z of [-0.06, 0.04, 0.14]) for (const x of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(x * 0.07, 0.27, z); const l = leg.clone(); l.scale.x = x; piv.add(l); grp.add(piv); legs.push(piv); }
  const bag = new Baker(); bag.add(sph(10, 8), "#c9a24a", { y: 0, s: 0.12, sy: 0.14 }); bag.add(cyl(8), "#8a6a2a", { y: 0.12, sx: 0.05, sy: 0.05, sz: 0.05 }); bag.add(box(), "#2f8a3a", { y: 0, z: 0.1, sx: 0.08, sy: 0.06, sz: 0.01, mat: "e" });
  const loot = bag.build(); loot.position.set(0, 0.55, -0.25); loot.visible = false; grp.add(loot);
  grp.userData.legs = legs; grp.userData.loot = loot;
  return grp;
}

// ---------------------------------------------------------------- AUTORIDADES de las alcabalas
// police: policía (azul marino, gorra con visera) · gn: guardia nacional (verde oliva, boina roja)
// pose: vigila | saluda | revisa | senala
export function officer(b, kind, pose, skin = "#c98b5a") {
  const uni = kind === "gn" ? "#4f5b2c" : "#1f2f6a", dark = kind === "gn" ? "#3a4420" : "#141f48";
  b.add(box(), "#141414", { x: -0.035, y: 0.015, z: 0.015, sx: 0.05, sy: 0.03, sz: 0.08 }); b.add(box(), "#141414", { x: 0.035, y: 0.015, z: 0.015, sx: 0.05, sy: 0.03, sz: 0.08 });
  for (const x of [-0.035, 0.035]) b.add(cyl(8), dark, { x, y: 0.12, sx: 0.028, sy: 0.18, sz: 0.03 });
  b.add(box(), "#2a2016", { y: 0.215, sx: 0.13, sy: 0.02, sz: 0.085 }); b.add(box(), "#c9a24a", { y: 0.215, z: 0.043, sx: 0.025, sy: 0.018, sz: 0.004, mat: "k" });
  b.add(cyl(10, 0.92), uni, { y: 0.3, sx: 0.07, sy: 0.16, sz: 0.05 });
  b.add(box(), "#e0c060", { x: -0.035, y: 0.33, z: 0.05, sx: 0.022, sy: 0.026, sz: 0.004, mat: "k" }); // placa
  if (kind === "gn") b.add(box(), "#d21034", { x: 0.06, y: 0.35, sx: 0.015, sy: 0.03, sz: 0.05 }); else b.add(box(), "#f2f2f2", { x: 0.06, y: 0.35, sx: 0.015, sy: 0.03, sz: 0.05 });
  const arm = (side, rz, rx = 0, len = 0.15) => { const x = side * 0.085; b.add(cyl(8), uni, { x: x + Math.sin(rz) * len * 0.5 * side, y: 0.36 - Math.cos(rz) * len * 0.5 * Math.cos(rx), z: Math.sin(rx) * len * 0.5, rz: side * rz, rx: -rx, sx: 0.022, sy: len, sz: 0.022 }); b.add(sph(8, 6), skin, { x: x + Math.sin(rz) * len * side, y: 0.36 - Math.cos(rz) * len * Math.cos(rx), z: Math.sin(rx) * len, s: 0.022 }); };
  if (pose === "saluda") { arm(-1, 0.12); b.add(cyl(8), uni, { x: 0.11, y: 0.38, z: 0.02, rz: -1.2, sx: 0.022, sy: 0.08, sz: 0.022 }); b.add(cyl(8), uni, { x: 0.1, y: 0.44, z: 0.04, rz: 0.4, rx: -0.5, sx: 0.022, sy: 0.09, sz: 0.022 }); b.add(sph(8, 6), skin, { x: 0.065, y: 0.5, z: 0.06, s: 0.022 }); }
  else if (pose === "senala") { arm(-1, 0.12); arm(1, Math.PI / 2, 0, 0.16); b.add(box(), "#ffffff", { x: 0.26, y: 0.36, sx: 0.006, sy: 0.04, sz: 0.035, mat: "e" }); }
  else if (pose === "revisa") { arm(-1, 0.15, 0.9, 0.12); arm(1, 0.15, 0.9, 0.12); b.add(box(), "#6a4a2a", { y: 0.29, z: 0.12, rx: -0.5, sx: 0.08, sy: 0.1, sz: 0.008 }); b.add(box(), "#ffffff", { y: 0.295, z: 0.124, rx: -0.5, sx: 0.065, sy: 0.08, sz: 0.004 }); }
  else { arm(-1, 0.12); arm(1, 0.12); }
  b.add(cyl(8), skin, { y: 0.4, sx: 0.025, sy: 0.04, sz: 0.025 });
  b.add(sph(12, 10), skin, { y: 0.46, s: 0.055, sy: 0.062 });
  b.add(box(), "#141414", { y: 0.47, z: 0.05, sx: 0.07, sy: 0.016, sz: 0.01, mat: "g" }); // lentes oscuros
  if (kind === "gn") { b.add(sph(10, 6), "#8a1414", { x: 0.012, y: 0.505, z: -0.005, sx: 0.068, sy: 0.026, sz: 0.064, rz: -0.25 }); b.add(sph(6, 4), "#e0c060", { x: -0.03, y: 0.51, z: 0.04, s: 0.01, mat: "k" }); }
  else { b.add(cyl(12), dark, { y: 0.51, sx: 0.058, sy: 0.035, sz: 0.058 }); b.add(cyl(12), "#0a0e20", { y: 0.494, z: 0.03, sx: 0.06, sy: 0.006, sz: 0.05, mat: "g" }); b.add(sph(6, 4), "#e0c060", { y: 0.515, z: 0.058, s: 0.011, mat: "k" }); }
}
// garita sobre su base de concreto (con conos o sacos de arena según el sitio)
export function booth(b, kind, variant = 0) {
  const roof = kind === "gn" ? "#4f5b2c" : "#1f3f8f";
  b.add(box(), "#9a958a", { y: 0.02, sx: 0.48, sy: 0.04, sz: 0.4, fn: (x, y, z, o) => o.set(y > 0.035 ? "#aaa599" : "#86817a") });
  b.add(box(), "#ece8de", { x: -0.08, y: 0.24, sx: 0.26, sy: 0.4, sz: 0.24 });
  b.add(box(), roof, { x: -0.08, y: 0.13, sx: 0.265, sy: 0.05, sz: 0.245 });
  b.add(box(), roof, { x: -0.08, y: 0.465, sx: 0.34, sy: 0.05, sz: 0.32, mat: "g" });
  b.add(box(), "#9fd8ff", { x: -0.08, y: 0.33, z: 0.121, sx: 0.18, sy: 0.12, sz: 0.004, mat: "g" });
  b.add(box(), "#9fd8ff", { x: 0.051, y: 0.33, sx: 0.004, sy: 0.12, sz: 0.15, mat: "g" });
  b.add(box(), "#ffffff", { x: -0.08, y: 0.405, z: 0.121, sx: 0.2, sy: 0.04, sz: 0.004, mat: "e", fn: (x, y, z, o) => o.set(Math.abs(x + 0.08) < 0.07 ? (kind === "gn" ? "#d21034" : "#1f3f8f") : "#ffffff") });
  if (variant % 2) for (let i = 0; i < 3; i++) b.add(sph(8, 6), "#c8b48a", { x: 0.1 + (i % 2) * 0.06, y: 0.05 + Math.floor(i / 2) * 0.05, z: -0.12 + (i % 2) * 0.02, sx: 0.05, sy: 0.03, sz: 0.035 });
  else for (const [x, z] of [[0.17, 0.12], [0.2, -0.04]]) { b.add(cone(10), "#ff6a1a", { x, y: 0.07, z, s: 0.035, sy: 0.1, fn: bands(["#ff6a1a", "#ffffff", "#ff6a1a"], 0.02, 0.12) }); b.add(box(), "#2a2a2a", { x, y: 0.045, z, sx: 0.07, sy: 0.01, sz: 0.07 }); }
}

// ---------------------------------------------------------------- ACABADOS de los boosters (misma silueta, otro material)
export const FINISHES = [
  { id: "original", n: "Original" }, { id: "oro", n: "Dorado" }, { id: "cromo", n: "Cromado" }, { id: "metal", n: "Metálico" },
  { id: "cristal", n: "Cristal" }, { id: "diamante", n: "Diamante" }, { id: "neon", n: "Neón" }, { id: "electrico", n: "Eléctrico" },
];
let ENV = null;
// reflejo de ambiente pequeño y barato (cielo cálido arriba, suelo abajo y un sol): da brillo creíble al metal y al cristal
export function envTex() {
  if (ENV) return ENV;
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 64; const g = cv.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#9fd0ff"); gr.addColorStop(0.48, "#fff6e0"); gr.addColorStop(0.52, "#8a7a5a"); gr.addColorStop(1, "#3a2e22"); g.fillStyle = gr; g.fillRect(0, 0, 128, 64);
  const sun = g.createRadialGradient(40, 18, 1, 40, 18, 14); sun.addColorStop(0, "#ffffff"); sun.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = sun; g.fillRect(0, 0, 128, 64);
  ENV = new THREE.CanvasTexture(cv); ENV.mapping = THREE.EquirectangularReflectionMapping; ENV.colorSpace = THREE.SRGBColorSpace;
  return ENV;
}
const FM = {};
function finishMat(id) {
  if (FM[id]) return FM[id];
  const lin = (c) => new THREE.Color(c).convertSRGBToLinear(), env = envTex();
  let m;
  switch (id) {
    case "oro": m = new THREE.MeshStandardMaterial({ color: lin("#f4c242"), metalness: 1, roughness: 0.22, envMap: env, envMapIntensity: 1.3 }); break;
    case "cromo": m = new THREE.MeshStandardMaterial({ color: lin("#eef2f6"), metalness: 1, roughness: 0.08, envMap: env, envMapIntensity: 1.5 }); break;
    case "metal": m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.32, envMap: env, envMapIntensity: 1.1 }); break;
    case "cristal": m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.55, envMap: env, envMapIntensity: 1.6, depthWrite: false }); break;
    case "diamante": m = new THREE.MeshStandardMaterial({ color: lin("#dff8ff"), metalness: 0.35, roughness: 0.02, flatShading: true, transparent: true, opacity: 0.82, envMap: env, envMapIntensity: 2.2, emissive: lin("#3a6a8a"), emissiveIntensity: 0.25 }); break;
    case "neon": m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); break;
    case "electrico": m = new THREE.MeshStandardMaterial({ color: lin("#1a2440"), metalness: 0.7, roughness: 0.3, envMap: env, emissive: lin("#2fd8ff"), emissiveIntensity: 0.55 }); break;
    default: return null;
  }
  return (FM[id] = m);
}
// aplica un acabado a una copia del modelo (las geometrías se comparten; solo cambia el material)
export function applyFinish(obj, id) {
  const m = finishMat(id); if (!m) return obj;
  obj.traverse((o) => { if (o.isMesh && o.userData.mat) o.material = o.userData.mat === "e" && id !== "neon" ? o.material : m; });
  obj.userData.finish = id;
  return obj;
}

// ---------------------------------------------------------------- PERSONAJES humanos (fichas especiales personalizables)
// Todo se hornea en una sola pieza por combinación: gorras, lentes y ropa quedan pegados al cuerpo y se mueven con él.
export const CHAR_OPTS = {
  skin: [["#f1c9a5", "Clara"], ["#d9a374", "Trigueña"], ["#a8704a", "Morena"], ["#6e4428", "Oscura"]],
  hairM: [["corto", "Corto"], ["rizos", "Rizos"], ["rapado", "Rapado"], ["cresta", "Cresta"]],
  hairF: [["cola", "Cola"], ["largo", "Largo"], ["mono", "Moño"], ["rizos", "Rizos"]],
  hairC: [["#2a1a10", "Negro"], ["#5a3a1a", "Castaño"], ["#c9963a", "Rubio"], ["#8a2a1a", "Pelirrojo"]],
  hat: [["", "Ninguno"], ["gorra", "Gorra"], ["sombrero", "Sombrero llanero"], ["playero", "Sombrero de playa"]],
  glasses: [["", "Ninguno"], ["lentes", "Lentes"], ["sol", "Lentes de sol"]],
  top: [["franela", "Franela"], ["camisa", "Camisa"], ["chaqueta", "Chaqueta"], ["tropical", "Guayabera tropical"], ["deportiva", "Deportiva"]],
  bottom: [["pantalon", "Pantalón"], ["short", "Short"], ["deportivo", "Mono deportivo"], ["falda", "Falda"]],
  shoes: [["gomas", "Gomas"], ["zapatos", "Zapatos"], ["sandalias", "Sandalias"]],
  acc: [["", "Ninguno"], ["collar", "Collar"], ["morral", "Morral"], ["reloj", "Reloj"]],
  colors: ["#e8283a", "#1f6fff", "#18b04a", "#ffc414", "#ffffff", "#1c1c22", "#ff8ad8", "#8f3bff", "#ff7a1a", "#5ac8ff"],
};
export const CHAR_DEFAULT = CH_DEF;
export const charLook = (pawn) => ({ ...CHAR_DEFAULT[pawn.id], ...(pawn.look || {}) });
const isChar = (id) => id === "chico" || id === "chica";
function character(b, id, L) {
  const f = id === "chica", O = CHAR_OPTS, skin = O.skin[L.skin]?.[0] || O.skin[1][0], hc = O.hairC[L.hairC]?.[0] || "#2a1a10";
  const tc = O.colors[L.tc] ?? O.colors[0], bc = O.colors[L.bc] ?? O.colors[5], sc = O.colors[L.sc] ?? "#ffffff";
  const W = f ? 0.92 : 1;                                  // complexión
  // ---- piernas y calzado
  const legC = L.bottom === "short" || L.bottom === "falda" ? skin : bc;
  for (const x of [-0.07, 0.07]) {
    b.add(cyl(10), legC, { x: x * W, y: 0.2, sx: 0.05, sy: 0.3, sz: 0.055 });
    if (L.bottom === "short") b.add(cyl(10), bc, { x: x * W, y: 0.32, sx: 0.062, sy: 0.12, sz: 0.066 });
    if (L.bottom === "deportivo") b.add(box(), "#ffffff", { x: x * W + (x > 0 ? 0.05 : -0.05), y: 0.22, sx: 0.006, sy: 0.3, sz: 0.012 });
    if (L.shoes === "sandalias") { b.add(box(), "#8a5a2a", { x: x * W, y: 0.018, z: 0.02, sx: 0.08, sy: 0.02, sz: 0.15 }); b.add(box(), sc, { x: x * W, y: 0.04, z: 0.04, sx: 0.08, sy: 0.015, sz: 0.03 }); }
    else if (L.shoes === "zapatos") b.add(box(), "#2a1a10", { x: x * W, y: 0.03, z: 0.02, sx: 0.075, sy: 0.05, sz: 0.15, mat: "g" });
    else { b.add(box(), sc, { x: x * W, y: 0.035, z: 0.02, sx: 0.08, sy: 0.06, sz: 0.16, mat: "g" }); b.add(box(), "#ffffff", { x: x * W, y: 0.008, z: 0.02, sx: 0.085, sy: 0.016, sz: 0.165 }); }
  }
  if (L.bottom === "falda") b.add(cone(16), bc, { y: 0.33, s: 0.16 * W, sy: -0.2 });
  // ---- torso, brazos, manos
  const topC = L.top === "tropical" ? null : tc;
  const torso = (o) => b.add(cyl(14, 0.88), tc, { y: 0.52, sx: 0.15 * W, sy: 0.32, sz: 0.1, ...o });
  if (L.top === "tropical") torso({ fn: (x, y, z, o) => o.set((Math.sin(x * 90) * Math.sin(y * 70) > 0.45) ? "#ffffff" : Math.sin(x * 40 + y * 60) > 0.6 ? "#18b04a" : tc) });
  else if (L.top === "deportiva") torso({ fn: (x, y, z, o) => o.set(Math.abs(x) > 0.1 * W ? "#ffffff" : tc) });
  else torso();
  if (L.bottom !== "falda") b.add(cyl(14), L.bottom === "short" ? bc : bc, { y: 0.375, sx: 0.135 * W, sy: 0.06, sz: 0.095 });
  if (L.top === "camisa") { b.add(box(), "#ffffff", { y: 0.66, z: 0.06, rx: 0.3, sx: 0.1, sy: 0.04, sz: 0.04 }); for (let i = 0; i < 3; i++) b.add(sph(6, 4), "#ffffff", { y: 0.6 - i * 0.07, z: 0.1, s: 0.008 }); }
  if (L.top === "chaqueta") { for (const x of [-1, 1]) b.add(box(), tc === "#1c1c22" ? "#3a3a44" : "#1c1c22", { x: x * 0.055, y: 0.52, z: 0.095, sx: 0.04, sy: 0.3, sz: 0.012 }); b.add(box(), "#ffffff", { y: 0.52, z: 0.098, sx: 0.06, sy: 0.3, sz: 0.008 }); }
  if (L.top === "deportiva") b.add(box(), "#ffffff", { y: 0.55, z: 0.1, sx: 0.06, sy: 0.07, sz: 0.004 });
  for (const sd of [-1, 1]) {
    const arm = L.top === "franela" || L.top === "tropical" || L.top === "deportiva" ? skin : tc;
    b.add(sph(8, 6), tc, { x: sd * 0.16 * W, y: 0.65, s: 0.05 });
    b.add(cyl(8), tc, { x: sd * 0.175 * W, y: 0.6, rz: sd * 0.12, sx: 0.04, sy: 0.1, sz: 0.04 });
    b.add(cyl(8), arm, { x: sd * 0.19 * W, y: 0.47, rz: sd * 0.1, sx: 0.034, sy: 0.18, sz: 0.034 });
    b.add(sph(8, 6), skin, { x: sd * 0.2 * W, y: 0.37, s: 0.035 });
    if (sd > 0 && L.acc === "reloj") b.add(cyl(10), "#c9a24a", { x: 0.2 * W, y: 0.41, sx: 0.04, sy: 0.02, sz: 0.04, mat: "k" });
  }
  // ---- cuello y cabeza
  b.add(cyl(8), skin, { y: 0.7, sx: 0.04, sy: 0.05, sz: 0.04 });
  b.add(sph(16, 12), skin, { y: 0.82, sx: 0.115, sy: 0.13, sz: 0.115 });
  for (const x of [-0.042, 0.042]) { b.add(sph(8, 6), "#ffffff", { x, y: 0.835, z: 0.098, s: 0.022, sz: 0.012 }); b.add(sph(6, 4), "#2a1a10", { x, y: 0.835, z: 0.108, s: 0.012, sz: 0.006, mat: "g" }); }
  b.add(box(), f ? "#c8424a" : "#9a5a4a", { y: 0.77, z: 0.106, sx: 0.04, sy: 0.008, sz: 0.006 });
  b.add(sph(6, 4), skin, { y: 0.8, z: 0.115, s: 0.016 });
  for (const x of [-0.115, 0.115]) b.add(sph(6, 4), skin, { x, y: 0.82, s: 0.025, sx: 0.014 });
  // ---- peinado (pegado al cráneo; se omite la parte tapada por el sombrero)
  const hat = L.hat;
  const hair = L.hair;
  if (hair !== "rapado") b.add(sph(16, 10), hc, { y: 0.865, z: -0.01, sx: 0.122, sy: 0.115, sz: 0.125, fn: (x, y, z, o) => o.set(hc) });
  else b.add(sph(14, 8), hc, { y: 0.86, z: -0.012, sx: 0.118, sy: 0.11, sz: 0.12 });
  if (hair === "rizos") for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.add(sph(8, 6), hc, { x: Math.cos(a) * 0.1, y: 0.9 + (i % 2) * 0.03, z: Math.sin(a) * 0.1 - 0.01, s: 0.05 }); }
  if (hair === "cresta") b.add(box(), hc, { y: 0.97, sx: 0.025, sy: 0.06, sz: 0.18 });
  if (hair === "cola") { b.add(sph(10, 8), hc, { y: 0.86, z: -0.13, s: 0.045 }); b.add(cone(10), hc, { y: 0.75, z: -0.16, rx: 0.25, s: 0.05, sy: -0.2 }); }
  if (hair === "largo") b.add(box(), hc, { y: 0.74, z: -0.07, sx: 0.23, sy: 0.24, sz: 0.06 });
  if (hair === "mono") b.add(sph(12, 8), hc, { y: 0.98, z: -0.04, s: 0.065 });
  // ---- sombreros
  if (hat === "gorra") { b.add(sph(16, 8), tc === "#ffffff" ? "#1f6fff" : tc, { y: 0.89, sx: 0.126, sy: 0.08, sz: 0.128 }); b.add(cyl(16), tc === "#ffffff" ? "#1f6fff" : tc, { y: 0.885, z: 0.11, sx: 0.09, sy: 0.012, sz: 0.08, mat: "g" }); }
  if (hat === "sombrero") { b.add(cyl(18), "#d8b878", { y: 0.9, sx: 0.24, sy: 0.016, sz: 0.24 }); b.add(cyl(16, 0.85), "#d8b878", { y: 0.95, sx: 0.12, sy: 0.1, sz: 0.12 }); b.add(cyl(16), "#2a1a10", { y: 0.915, sx: 0.122, sy: 0.022, sz: 0.122 }); }
  if (hat === "playero") { b.add(cyl(18), "#f6e3a8", { y: 0.905, sx: 0.27, sy: 0.012, sz: 0.27 }); b.add(sph(14, 8), "#f6e3a8", { y: 0.9, sx: 0.125, sy: 0.08, sz: 0.125 }); b.add(cyl(16), "#e8283a", { y: 0.915, sx: 0.127, sy: 0.02, sz: 0.127 }); }
  // ---- lentes (apoyados en la nariz y las orejas)
  if (L.glasses) { const lc = L.glasses === "sol" ? "#141418" : "#dff4ff"; for (const x of [-0.045, 0.045]) { b.add(cyl(12), lc, { x, y: 0.835, z: 0.112, rx: Math.PI / 2, s: 0.033, sy: 0.006, mat: "g" }); b.add(tor(0.14, 14), "#1c1c22", { x, y: 0.835, z: 0.112, s: 0.033, mat: "g" }); } b.add(box(), "#1c1c22", { y: 0.84, z: 0.114, sx: 0.024, sy: 0.006, sz: 0.006 }); for (const x of [-0.1, 0.1]) b.add(box(), "#1c1c22", { x, y: 0.84, z: 0.05, sx: 0.006, sy: 0.006, sz: 0.12 }); }
  // ---- accesorios
  if (L.acc === "collar") for (let i = 0; i < 9; i++) { const a = Math.PI * (0.15 + i * 0.0875); b.add(sph(6, 4), i % 2 ? "#ffc414" : "#e8283a", { x: Math.cos(a) * 0.09, y: 0.665 - Math.sin(a) * 0.03, z: Math.sin(a) * 0.075 + 0.02, s: 0.014 }); }
  if (L.acc === "morral") { b.add(box(), "#2f6a3a", { y: 0.52, z: -0.13, sx: 0.2, sy: 0.24, sz: 0.08 }); for (const x of [-0.07, 0.07]) b.add(box(), "#1c3a22", { x, y: 0.56, z: 0.0, sx: 0.02, sy: 0.3, sz: 0.2 }); }
}
export const charKey = (pawn) => charIconKey(pawn);

// ---------------------------------------------------------------- catálogo
const TCACHE = new Map();
function template(key) {
  let t = TCACHE.get(key);
  if (t) return t;
  const b = new Baker();
  const pw = PAWNS.find((p) => p.id === key);
  if (pw) t = classicPawn(pw);
  else if (key.startsWith("h:")) { const [, id, ...rest] = key.split(":"); let L; try { L = JSON.parse(rest.join(":")); } catch { L = CHAR_DEFAULT[id] || CHAR_DEFAULT.chico; } pedestal(b, "#2a2a30", 0.3); b.at(0, 0.09, 0, 0, 1); character(b, id === "chica" ? "chica" : "chico", L); t = b.build(); }
  else if (key.startsWith("b:")) { if (key === "b:bachaquero") t = antModel(); else { (BOOST[key.slice(2)] || BOOST.coco)(b); t = b.build(); } }
  else { const f = FIGS.find((x) => x.id === key); const fn = MODELS[key]; if (f && fn) { if (key.startsWith("f-")) { pedestal(b, f.c); b.at(0, 0.09, 0, 0, 0.86); } fn(b); t = b.build(); } }
  if (!t) t = classicPawn(PAWNS[0]);
  t.userData.key = key; TCACHE.set(key, t);
  return t;
}
// copia lista para la escena (comparte geometría y materiales con la plantilla)
// ---------------------------------------------------------------- fichas con TU modelo .glb
// public/models/fichas/fichas.json  →  { "o-cohete": "cohete.glb", "rubi": { "archivo": "mi-ficha.glb", "girar": 90, "escala": 1.1 } }
// El modelo se centra y se ajusta solo al tamaño de una ficha. Si falla o pesa demasiado, queda la ficha original.
const GLB = new Map();
let glbV = 0;
export const glbVersion = () => glbV;
export const glbReady = (async () => {
  try {
    const r = await fetch("models/fichas/fichas.json", { cache: "no-cache" });
    if (!r.ok) return;
    const j = await r.json(), ids = Object.keys(j).filter((k) => j[k]);
    if (!ids.length) return;
    const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
    const L = new GLTFLoader();
    await Promise.all(ids.map(async (id) => {
      const o = typeof j[id] === "string" ? { archivo: j[id] } : j[id];
      try {
        const g = await L.loadAsync(`models/fichas/${o.archivo}`), root = g.scene || g.scenes[0];
        let tris = 0;
        root.traverse((m) => {
          if (!m.isMesh) return;
          const gg = m.geometry; tris += (gg.index ? gg.index.count : gg.attributes.position.count) / 3;
          m.castShadow = false;
          for (const mt of [].concat(m.material)) if (mt && mt.metalness != null) { mt.metalness = Math.min(mt.metalness, 0.45); mt.roughness = Math.max(mt.roughness ?? 0.5, 0.3); }
        });
        if (tris > 120000) { console.warn(`[fichas] ${o.archivo} tiene ${Math.round(tris)} triángulos (máx. 120.000): se usa la ficha original`); return; }
        const wrap = new THREE.Group(), inner = new THREE.Group(); inner.add(root); wrap.add(inner);
        inner.rotation.y = ((+o.girar || 0) * Math.PI) / 180;
        inner.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(inner), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
        const k = (1.0 / Math.max(sz.y, Math.max(sz.x, sz.z) * 1.2, 1e-6)) * (+o.escala || 1);
        inner.position.set(-c.x * k, -bb.min.y * k, -c.z * k); inner.scale.setScalar(k);
        GLB.set(id, wrap);
      } catch (e) { console.warn(`[fichas] no se pudo cargar ${o.archivo}`, e); }
    }));
    if (GLB.size) { glbV++; for (const id of GLB.keys()) TCACHE.delete(id); }
  } catch {}
})();

export function makeModel(key) {
  const [base, fin] = key.split("@");                        // "b:iman@oro" → modelo del imán con acabado dorado
  let o;
  const gid = base.startsWith("h:") ? base.split(":")[1] : base;   // el muñequito personalizable: "chico" o "chica"
  if (GLB.has(gid)) o = GLB.get(gid).clone();
  else if (base === "b:bachaquero") o = antModel(); else o = template(base).clone();
  if (fin) applyFinish(o, fin);
  return o;
}
export function pawnKey(pawn) { if (pawn && isChar(pawn.id)) return charKey(pawn); return pawn && pawn.id ? pawn.id : "rubi"; }
export const ALL_PIECES = [...PAWNS.map((p) => p.id), ...FIGS.map((f) => f.id)];
export function disposeModels() { for (const t of TCACHE.values()) t.traverse((o) => o.geometry && o.geometry.dispose()); TCACHE.clear(); }
